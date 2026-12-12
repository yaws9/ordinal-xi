import {teamFeed} from './team-feed.mjs';
import {nextRefresh} from './cadence.mjs';
import {updateElo} from './live-elo.mjs';
import {prediction,predictable} from './predictions.mjs';
// Shared server feed. All provider credentials stay in the Worker environment.
export const INTERVAL = 20 * 60 * 1000;
const META = 'football/control.json';
const PREDICTIONS = 'football/predictions-index.json';
export const isoDay = n => new Date(n).toISOString().slice(0,10);
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function read(bucket,key){const o=await bucket.get(key);return o ? {data:await o.json(),etag:o.etag} : {data:null,etag:null};}
export function compact(m){return {id:m.fixture.id,date:m.fixture.date,status:m.fixture.status.short,elapsed:m.fixture.status.elapsed,league:{id:m.league.id,name:m.league.name,country:m.league.country,season:m.league.season},home:{id:m.teams.home.id,name:m.teams.home.name},away:{id:m.teams.away.id,name:m.teams.away.name},goals:m.goals,score:m.score};}
export function providerError(response,data){
 const errors=JSON.stringify(data?.errors||{}).toLowerCase();
 if(response.status===429||/rate.?limit|quota|request limit|requests limit/.test(errors))return 'provider_quota_exhausted';
 if(response.status===401||response.status===403||/token|api.key|authentication/.test(errors))return 'provider_auth_failed';
 if(/subscription|plan|access|season/.test(errors))return 'provider_plan_restricted';
 return 'provider_unavailable';
}
export async function refresh(env,now=Date.now(),fetcher=fetch,requestedDate=null){
 const b=env.BUCKET;
 if(!b||!env.API_FOOTBALL_KEY)return {error:'feed_not_configured'};
 const old=await read(b,META), state=old.data||{}, day=isoDay(now);
 if(state.schemaVersion===3&&state.nextAttempt>now&&!await b.get('football/live-elo.json'))await updateElo(b);
 if(state.schemaVersion===3&&state.nextAttempt>now)return {cached:true,nextAttempt:state.nextAttempt,error:state.error||null};
 const count=state.day===day?(state.requests||0):0;
 if(count>=88)return {error:'daily_budget_reached',nextAttempt:Date.parse(day)+86400000};
 // Conditional R2 write is the global lock: concurrent visitors share one upstream request.
 const lease={...state,schemaVersion:3,day,requests:count+1,nextAttempt:now+INTERVAL,lastAttempt:now,error:null,warnings:[],eloError:null};
 const claim=await b.put(META,JSON.stringify(lease),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
 if(!claim)return {cached:true};
 const dates=[day];
 // Prioritize a selected recent date; never let arbitrary dates drain the quota.
 if(requestedDate&&requestedDate!==day&&Math.abs(Date.parse(requestedDate)-Date.parse(day))<=7*86400000&&count<60){
  const requested=await read(b,'football/days/'+requestedDate+'.json');
  if(!requested.data?.updatedAt||now-Date.parse(requested.data.updatedAt)>=3*3600000)dates.push(requestedDate);
 }
 // Revisit a recent day every three hours to catch postponed/late-corrected results.
 if(now-(state.backfillAt||0)>=3*3600000 && count<87){
  const offset=(state.backfillOffset||0)%7+1;dates.push(isoDay(now-86400000),isoDay(now-offset*86400000));lease.backfillOffset=offset;
 }
 // Warm the next seven dates gradually, at most one extra request per refresh.
 // Stop optional work at 60 requests to reserve the rest for today's scores.
 if(count<60){
  const future=state.future||{};
  for(let offset=1;offset<=7;offset++){
   const date=isoDay(now+offset*86400000);
   if((!future[date]||now-future[date]>=24*3600000)&&!(state.futureDenied?.[date]>now)){dates.push(date);break;}
  }
 }
 let completed=0,attempted=0;let leaseEtag=claim.etag;
 const frozen={items:(await read(b,PREDICTIONS)).data||{},changed:false};
 try{
  for(const date of [...new Set(dates)]){
   if(lease.requests>=88&&attempted)break;
   try{
   if(attempted){lease.requests++;const reservation=await b.put(META,JSON.stringify(lease),{onlyIf:{etagMatches:leaseEtag}});if(!reservation)throw new Error('lease_lost');leaseEtag=reservation.etag;}
   attempted++;
   const response=await fetcher('https://v3.football.api-sports.io/fixtures?date='+date,{headers:{'x-apisports-key':env.API_FOOTBALL_KEY},signal:AbortSignal.timeout(20000)});
   const data=await response.json();
   if(!response.ok||Object.keys(data.errors||{}).length||!Array.isArray(data.response)){
    throw new Error(providerError(response,data));
   }
   const previous=await read(b,'football/days/'+date+'.json');
   const oldFixtures=new Map((previous.data?.fixtures||[]).map(m=>[m.id,m]));
   const fixtures=[];
   for(const source of data.response){
    const m=compact(source), saved=oldFixtures.get(m.id);
    // Fixture-level records preserve pre-kickoff predictions if its date changes.
    // Prior estimates are frozen before kickoff. One shared index (read once per
    // refresh) replaces per-fixture objects to stay inside the Workers Free
    // subrequest budget; it still survives a fixture moving to another date.
    const prior=saved?.prediction||(predictable(m)?frozen.items[m.id]:null);
    m.prediction=prior?.homeProviderId===m.home.id&&prior?.awayProviderId===m.away.id?prior:null;
    if(!m.prediction){
     const estimate=prediction(m,now);
     if(estimate){m.prediction={...estimate,homeProviderId:m.home.id,awayProviderId:m.away.id};frozen.items[m.id]=m.prediction;frozen.changed=true;}
    }
    fixtures.push(m);
   }
   const snapshot={date,updatedAt:new Date(now).toISOString(),fixtures};
   await b.put('football/days/'+date+'.json',JSON.stringify(snapshot));
   if(date===day){await b.put('football/latest.json',JSON.stringify(snapshot));lease.lastSuccess=now;}
   if(date>day)lease.future={...lease.future,[date]:now};
   if(date<day)lease.backfillAt=now;
   completed++;
   }catch(error){
    const code=['provider_quota_exhausted','provider_auth_failed','provider_plan_restricted','provider_unavailable','lease_lost'].includes(error.message)?error.message:error.name==='TimeoutError'?'provider_timeout':'provider_unavailable';
    lease.warnings.push({date,code});
    if(date>day&&code==='provider_plan_restricted')lease.futureDenied={...lease.futureDenied,[date]:now+24*3600000};
    if(date===day)lease.error=code;
    if(['provider_quota_exhausted','provider_auth_failed','lease_lost'].includes(code)){lease.error=code;break;}
   }
  }
  const current=await read(b,'football/days/'+day+'.json');
  lease.nextAttempt=lease.error==='provider_quota_exhausted'?Date.parse(day)+86400000:lease.error?now+INTERVAL:nextRefresh(current.data?.fixtures||[],now,lease.requests);
 }catch{lease.error=lease.error||'provider_unavailable';}
 if(frozen.changed){
  // Keep the index small: estimates for fixtures more than 45 days old are no longer needed.
  for(const [id,p] of Object.entries(frozen.items))if(now-Date.parse(p.capturedAt)>45*86400000)delete frozen.items[id];
  try{await b.put(PREDICTIONS,JSON.stringify(frozen.items));}catch{lease.warnings.push({code:'prediction_index_write_failed'});}
 }
 try{await updateElo(b);}catch{lease.eloError='elo_update_failed';}
 await b.put(META,JSON.stringify(lease),{onlyIf:{etagMatches:leaseEtag}});
 return {updated:completed,nextAttempt:lease.nextAttempt,error:lease.error,warnings:lease.warnings};
}
// Constant-time comparison for the operator refresh token.
function sameSecret(a,b){if(typeof a!=='string'||typeof b!=='string'||!b)return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;}
// publicMode (standalone Cloudflare): visitors only read; the cron trigger or an
// operator holding REFRESH_TOKEN is the sole caller that may spend provider quota.
export async function liveRoute(request,env,{publicMode=false}={}){
 const url=new URL(request.url);
 const teamPath=url.pathname.match(/^\/api\/fixtures\/team\/(clubs|nations)\/([a-f0-9]{16})$/);
 if(teamPath){if(request.method!=='GET')return json({error:'method_not_allowed'},405);return json(await teamFeed(env,teamPath[1],teamPath[2]));}
 if(url.pathname==='/api/elo/live'){if(request.method!=='GET')return json({error:'method_not_allowed'},405);const snapshot=env.BUCKET?await read(env.BUCKET,'football/live-elo.json'):null;return json(snapshot?.data||{error:'not_generated'},snapshot?.data?200:503);}
 if(url.pathname!=='/api/fixtures'&&url.pathname!=='/api/fixtures/refresh')return null;
 if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405);
 if(url.pathname.endsWith('/refresh')&&request.method!=='POST')return json({error:'method_not_allowed'},405);
 // The Site remains owner-private; Sites dispatch authenticates visitors and unattended jobs.
 const requestedDate=url.searchParams.get('date');
 if(requestedDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)||!Number.isFinite(Date.parse(requestedDate))||isoDay(Date.parse(requestedDate))!==requestedDate))return json({error:'invalid_date'},400);
 if(request.method==='POST'&&!url.pathname.endsWith('/refresh'))return json({error:'method_not_allowed'},405);
 let result={};
 if(!publicMode)result=await refresh(env,Date.now(),fetch,requestedDate);
 else if(request.method==='POST'){
  const token=(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if(!sameSecret(token,env.REFRESH_TOKEN))return json({error:'unauthorized'},401);
  result=await refresh(env,Date.now(),fetch,requestedDate);
  return json(result,result.error==='feed_not_configured'?503:200);
 }
 if(!env.BUCKET)return json(result,503);
 if(url.searchParams.get('window')==='week'){
  const days=await Promise.all(Array.from({length:8},(_,i)=>isoDay(Date.now()+i*86400000)).map(async date=>{
   const snap=await read(env.BUCKET,'football/days/'+date+'.json');
   return snap.data||{date,updatedAt:null,fixtures:[]};
  }));
  const control=await read(env.BUCKET,META);
  return json({days,fixtures:days.flatMap(d=>d.fixtures),missingDates:days.filter(d=>!d.updatedAt).map(d=>d.date),error:result.error||control.data?.error||null});
 }
 const date=url.searchParams.get('date')||isoDay(Date.now());
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return json({error:'invalid_date'},400);
 const snap=await read(env.BUCKET,'football/days/'+date+'.json');
 const control=await read(env.BUCKET,META);
 const data=snap.data||{date,updatedAt:null,fixtures:[]};
 return json({...data,source:'API-Football',dateTimezone:'UTC',warnings:control.data?.warnings||[],eloError:control.data?.eloError||null,intervalSeconds:INTERVAL/1000,nextAttempt:control.data?.nextAttempt||null,stale:!data.updatedAt||(date===isoDay(Date.now())&&Date.now()-Date.parse(data.updatedAt)>INTERVAL*2),error:result.error||control.data?.error||null,eloStatus:'Results feed; historical Elo rebuild is separate.'});
}
