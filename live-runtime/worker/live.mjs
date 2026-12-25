import {relevant,COACH_LEAGUES,CLUB_LEAGUES,ELO_CLUB_LEAGUES,NATIONAL_LEAGUES} from './cadence.mjs';
import {teamFeed} from './team-feed.mjs';
import {updateElo,clubBaseline,gapFloor,ELO_INPUTS} from './live-elo.mjs';
import {prediction,predictable,ratingTable,unresolved,LOCK_BEFORE,withPublished,lockNow,lockAtStart} from './predictions.mjs';
import {plan,used,inPlay,limitOf,settled,DAY,MIN,STALL,INPLAY,LIMIT,OVERDUE_SCAN,OVERDUE_DAYS,YESTERDAY_OPEN} from './planner.mjs';
import {nextSource,sourceKey,compactSeason} from './archive-source.mjs';
import {nextSim,simSeasons,compactFixtures,compactStandings} from './sim-source.mjs';
import {rows,store,recordDay,storeCoaches,coachDue,dayFixtures,overdueDays,leagueDirectory,isoDay} from './db.mjs';
export {isoDay};
// Provider credentials stay in the Worker environment. Visitors only read.
export const INTERVAL=5*MIN;            // cron period; live polls are 5-20 minutes apart
const META='football/control.json',PREDICTIONS='football/predictions-index.json',WEEK='football/week.json',LEAGUES='football/db/leagues.json';
const API='https://v3.football.api-sports.io/';
// D1 free plan: 100k rows written/day (indexes count). A new worldwide day costs ~12-15k,
// so spare history work stops at 60k to leave room for today's live updates.
export const WRITE_BUDGET=60000;
const HOUR=3600000;
const json=(data,status=200,cache='no-store')=>Response.json(data,{status,headers:{'Cache-Control':cache}});
async function read(bucket,key){const o=await bucket.get(key);return o?{data:await o.json(),etag:o.etag}:{data:null,etag:null};}
export function compact(m){return {id:m.fixture.id,date:m.fixture.date,status:m.fixture.status.short,elapsed:m.fixture.status.elapsed,league:{id:m.league.id,name:m.league.name,country:m.league.country,season:m.league.season,logo:m.league.logo??null},home:{id:m.teams.home.id,name:m.teams.home.name,logo:m.teams.home.logo??null},away:{id:m.teams.away.id,name:m.teams.away.name,logo:m.teams.away.logo??null},goals:m.goals,score:m.score,round:m.league.round??null};}
// R2 day files keep only what the existing features use (target competitions and the
// leagues that receive pre-match estimates). The full worldwide record lives in D1.
const kept=m=>relevant(m)||predictable(m);
export function providerError(response,data){
 const errors=JSON.stringify(data?.errors||{}).toLowerCase();
 // Order matters: a plan/date restriction must never be read as a spent daily quota.
 if(/per minute|ratelimit|rate.?limit|too many requests/.test(errors)||response.status===429)return 'provider_rate_limited';
 if(response.status===401||response.status===403||/token|api.?key|authentication/.test(errors))return 'provider_auth_failed';
 if(/subscription|plan|access|season|this date|try from/.test(errors))return 'provider_plan_restricted';
 if(/"requests"|for the day|daily|request limit|requests limit|quota/.test(errors))return 'provider_quota_exhausted';
 return 'provider_unavailable';
}
const KNOWN=['provider_quota_exhausted','provider_rate_limited','provider_auth_failed','provider_plan_restricted','provider_unavailable','lease_lost','database_unavailable'];
// A per-minute rejection on a paid plan is short-lived (the provider counts it per edge, not our
// one request per wake): wait and try again twice within the same wake before giving up.
// The provider's per-minute counter appears to be shared per egress address (rejections never reach
// the account's daily count), so a Worker on a busy Cloudflare edge is refused in bursts: back off
// for up to ~40 s within the wake. Waiting costs no CPU time.
const RETRY_WAITS=[2500,6000,12000,20000];
async function call(fetcher,env,path,waits=RETRY_WAITS,sleep=ms=>new Promise(r=>setTimeout(r,ms))){
 let response,data;
 for(let i=0;;i++){
  response=await fetcher(API+path,{headers:{'x-apisports-key':env.API_FOOTBALL_KEY},signal:AbortSignal.timeout(20000)});
  data=await response.json();
  const limited=response.status===429||/per minute|rate.?limit/i.test(JSON.stringify(data?.errors||{}));
  if(!limited||i>=waits.length)break;
  await sleep(waits[i]);
 }
 if(!response.ok||Object.keys(data.errors||{}).length||!Array.isArray(data.response)){const e=new Error(providerError(response,data));e.detail=JSON.stringify(data?.errors||{}).slice(0,300);e.path=path.split('?')[0]+'?'+(path.split('?')[1]||'').replace(/key=[^&]*/,'');throw e;}
 return data.response;
}
let appliedCache={at:0,map:new Map()};
async function appliedById(b,now){
 if(now-appliedCache.at<60000)return appliedCache.map;
 const d=(await read(b,'football/live-elo.json')).data,map=new Map();
 for(const a of d?.clubs?.applied||[])map.set(a.id,{home:+a.homeDelta.toFixed(4),away:+a.awayDelta.toFixed(4),model:d.clubs.model});
 appliedCache={at:now,map};return map;
}
// Every estimate fixed at kickoff goes once into the permanent forecast log (never updated).
export async function logForecasts(db,frozen,now){
 if(!db)return 0;
 const fresh=Object.entries(frozen.items).filter(([,p])=>p?.frozen&&!p.logged);
 if(!fresh.length)return 0;
 const st=db.prepare('INSERT OR IGNORE INTO forecast_log (fixture_id,model,expected_home,p_home,p_draw,p_away,home_key,away_key,home_elo,away_elo,home_advantage,rating_date,captured_at,logged_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)');
 const rows=fresh.map(([id,p])=>{const e=p.expectedHome,d=p.drawRate*4*e*(1-e);return st.bind(+id,p.model||'unknown',e,e-d/2,d,1-e-d/2,p.homeId||null,p.awayId||null,p.homeElo??null,p.awayElo??null,p.homeAdvantage??null,p.ratingDate||null,p.capturedAt,now)});
 for(let i=0;i<rows.length;i+=50)await db.batch(rows.slice(i,i+50));
 for(const [,p] of fresh)p.logged=true;
 frozen.changed=true;return fresh.length;
}
// Pre-kickoff estimates: recomputed from the latest ratings until the match starts, then frozen
// (the shared index keeps the frozen estimate when a day file is rebuilt).
const same=(a,b)=>a&&b&&a.homeElo===b.homeElo&&a.awayElo===b.awayElo&&a.homeAdvantage===b.homeAdvantage&&a.ratingDate===b.ratingDate;
function withPredictions(list,previous,frozen,now,table){
 const old=new Map((previous||[]).map(m=>[m.id,m]));
 return list.map(m=>{
  const saved=old.get(m.id),prior0=saved?.prediction||(predictable(m)?frozen.items[m.id]:null);
  const prior=prior0?.homeProviderId===m.home.id&&prior0?.awayProviderId===m.away.id?prior0:null;
  const started=m.status!=='NS'||Date.parse(m.date)<=now;
  // Before kickoff: recomputed from the latest ratings until locked. From kickoff: locked, never recomputed.
  let p=started?(prior?lockAtStart(prior,m,now,()=>prior):null):(prior?.frozen?prior:withPublished(prediction(m,now,table),prior));
  if(started&&!prior&&saved?.status==='NS')p=lockAtStart(null,m,now,()=>prediction(m,now,table,{atKickoff:true}));
  if(!p&&!started)p=prior;
  if(p&&!p.homeProviderId)p={...p,homeProviderId:m.home.id,awayProviderId:m.away.id};
  if(p&&!same(p,frozen.items[m.id])||p?.frozen&&!frozen.items[m.id]?.frozen){frozen.items[m.id]=p;frozen.changed=true;}
  m.prediction=p||null;
  // Why a rated competition's match has no estimate: a club the ratings cannot identify, or a match
  // that started before any estimate was stored.
  if(!p&&predictable(m))m.noEstimate=started?'not_stored':unresolved(m,table).length?'unmatched':'no_rating';else delete m.noEstimate;
  return m;
 });
}
// After the ratings change, bring every not-started estimate in the 8-day window up to date.
async function refreshPredictions(b,now,frozen,table){
 let changed=false;
 for(let i=0;i<8;i++){
  const date=isoDay(now+i*DAY),key='football/days/'+date+'.json',snap=(await read(b,key)).data;
  if(!snap?.fixtures?.length)continue;
  let dirty=false;
  const fixtures=snap.fixtures.map(m=>{
   if(m.status!=='NS'||Date.parse(m.date)<=now||!predictable(m)||m.prediction?.frozen)return m;
   const e=prediction(m,now,table);if(!e||same(e,m.prediction))return m;
   dirty=true;const p={...withPublished(e,m.prediction),homeProviderId:m.home.id,awayProviderId:m.away.id};frozen.items[m.id]=p;frozen.changed=true;return {...m,prediction:p};
  });
  if(!dirty)continue;
  const out={...snap,fixtures};await b.put(key,JSON.stringify(out));changed=true;
  if(i===0)await b.put('football/latest.json',JSON.stringify(out));
 }
 return changed;
}
// Every run (5 min): lock the estimates of matches starting within LOCK_BEFORE, in the day files and the index.
export async function lockUpcoming(b,now){
 const idx=(await read(b,PREDICTIONS)).data||{};let locked=0;
 for(const d of new Set([isoDay(now),isoDay(now+LOCK_BEFORE)])){
  const key='football/days/'+d+'.json',snap=(await read(b,key)).data;if(!snap?.fixtures?.length)continue;let dirty=false;
  const fixtures=snap.fixtures.map(m=>{const p=m.prediction,k=Date.parse(m.date);
   if(!p||p.frozen||m.status!=='NS'||!(k>now&&k-now<=LOCK_BEFORE))return m;
   const q=lockNow(p,now);idx[m.id]=q;dirty=true;locked++;return {...m,prediction:q};});
  if(!dirty)continue;
  const out={...snap,fixtures};await b.put(key,JSON.stringify(out));if(d===isoDay(now))await b.put('football/latest.json',JSON.stringify(out));
 }
 if(locked)await b.put(PREDICTIONS,JSON.stringify(idx));
 return locked;
}
const liveTable=async b=>ratingTable((await read(b,'football/live-elo.json')).data);
async function rebuildWeek(b,now){
 const days=await Promise.all(Array.from({length:8},(_,i)=>isoDay(now+i*DAY)).map(async date=>(await read(b,'football/days/'+date+'.json')).data||{date,updatedAt:null,fixtures:[]}));
 await b.put(WEEK,JSON.stringify({builtAt:new Date(now).toISOString(),days}));
}
// One wake of the scheduler (or one operator refresh). Runs at most one provider job.
export async function refresh(env,now=Date.now(),fetcher=fetch,{manual=false}={}){
 const b=env.BUCKET,db=env.DB||null;
 if(!b||!env.API_FOOTBALL_KEY)return {error:'feed_not_configured'};
 try{await lockUpcoming(b,now);}catch{}
 const old=await read(b,META),state={...(old.data||{})},day=isoDay(now);
 if(state.day!==day){state.day=day;state.requests=0;state.dbWrites=0;if(['provider_quota_exhausted','provider_rate_limited','provider_plan_restricted'].includes(state.error))state.error=null;}
 delete state.quotaDay;if(state.error==='provider_quota_exhausted'&&state.dailyLimitDay!==day)state.error=null;
 if(state.dailyLimitDay===day)return {cached:true,error:'provider_quota_exhausted',nextAttempt:Date.parse(day)+DAY};
 // Every 6 hours: read the subscription (the status endpoint is not counted in the daily quota).
 // A paid plan lifts the free plan's date window, so every job that backed off is opened again.
 if(env.PLAN_CHECK&&!(now-(state.planAt||0)<6*HOUR)){
  state.planAt=now;state.planDirty=true;
  try{const r=await fetcher(API+'status',{headers:{'x-apisports-key':env.API_FOOTBALL_KEY},signal:AbortSignal.timeout(20000)});const s=(await r.json())?.response;
   const name=s?.subscription?.plan,limit=Number(s?.requests?.limit_day);
   if(s?.requests)state.accountRequests={current:Number(s.requests.current)||0,at:now,ours:used(state,now)};
   if(name&&!/free/i.test(name)){ // paid: long free-plan back-offs no longer apply
    for(const k of ['gapRetry','futureDenied'])if(state[k])for(const [d,t] of Object.entries(state[k]))if(t>now+30*MIN)delete state[k][d];
    delete state.gapTries;}
   if(name){const upgraded=!/free/i.test(name)&&(!state.plan||/free/i.test(state.plan));state.plan=name;state.dailyLimit=limit||null;
    if(upgraded){delete state.coachBlockedUntil;delete state.futureDenied;delete state.gapRetry;delete state.gapTries;if(state.backfill)delete state.backfill.blocked;
     if(state.gapDone)for(const d of Object.keys(state.gapDone))if(state.gapDone[d]==='denied')delete state.gapDone[d];}}
  }catch{/* keep the last known plan */}
 }
 const today=(await read(b,'football/days/'+day+'.json')).data;
 // Dates the Elo replay needs (after the archive baseline, before yesterday) that were never fetched.
 if(state.gapDone)for(const [d,v] of Object.entries(state.gapDone))if(v==='denied'&&!state.gapTries?.[d])delete state.gapDone[d];
 const gaps=[];for(let t=Date.parse(clubBaseline())+DAY;t<=now-2*DAY&&gaps.length<40;t+=DAY){const d=isoDay(t);if(!state.gapDone?.[d]&&!(state.gapRetry?.[d]>now))gaps.push(d);}
 // Every few hours: which past days hold a match the provider left in play. A day that is settled drops out.
 if(db&&state.dbBlockedDay!==day&&!(now-(state.overdueAt||0)<OVERDUE_SCAN))try{
  state.overdue=await overdueDays(db,isoDay(now-OVERDUE_DAYS*DAY),now-STALL);state.overdueAt=now;state.planDirty=true;
  state.overdueTries=Object.fromEntries(Object.entries(state.overdueTries||{}).filter(([d])=>state.overdue.includes(d)));
 }catch{/* the feed never waits for this */}
 const p=plan(state,now,today?.fixtures||[],gaps);
 let job=p.job;
 if(!job&&manual&&limitOf(state)-used(state,now)>0)job={type:'date',date:day,reason:'manual'};
 // Spare requests: decide the concrete target before reserving quota.
 if(job?.type==='spare'){
  // Archive-split seasons write only to R2, so they run even when D1's daily budget is spent.
  const season=env.ARCHIVE_SOURCE==="1"&&nextSource(state);
  const sim=env.SEASON_SIM==="1"&&!season&&db?nextSim(state,day,await simSeasons(db).catch(()=>({}))):null;
  if(season)job={type:'season',season};
  else if(sim)job={...sim,simSeason:sim.season,season:undefined};
  else if(!db||state.dbBlockedDay===day||(state.dbWrites||0)>WRITE_BUDGET)job=null;
  else{
   // Alternate coach records and history so neither starves the other.
   // Walk back only as far as the oldest archive gap the replay applies (gapFloor); older days add nothing.
   const cursor=state.backfill?.cursor||clubBaseline();
   const history=state.backfill?.blocked||cursor<gapFloor()?null:{type:'date',date:cursor,reason:'history'};
   // A refused read (e.g. the free plan's daily row-read limit) must not stop the run: on 20 Dec 2026
   // it did, and live scores and live Elo froze until D1 came back. Spare work waits for the next day.
   let team=null,dbDown=false;
   if(!(state.coachBlockedUntil>now||(history&&state.spareTurn==='coach')))try{team=await coachDue(db,COACH_LEAGUES,now)}catch(e){dbDown=true;state.dbError={at:now,job:'coachDue',message:String(e?.message||e).slice(0,200)};state.dbBlockedDay=day}
   job=dbDown?null:team?{type:'coach',team}:history;
   if(job)state.spareTurn=job.type;
  }
 }
 if(!job&&state.eloInputs!==ELO_INPUTS){
  // Elo inputs changed in code (recovered results, name rules): recompute once, no provider call.
  let live=null;try{live=await updateElo(b,db);state.eloError=null;state.eloInputs=ELO_INPUTS;}catch{state.eloError='elo_update_failed';}
  try{const fz={items:(await read(b,PREDICTIONS)).data||{},changed:false};if(live&&await refreshPredictions(b,now,fz,ratingTable(live)))await rebuildWeek(b,now);try{await logForecasts(db,fz,now);}catch{}if(fz.changed)await b.put(PREDICTIONS,JSON.stringify(fz.items));}catch{}
  await b.put(META,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
  return {cached:true,elo:'recomputed',nextAttempt:p.nextAttempt};
 }
 if(!job){
  // Free work while idle: copy already-saved R2 days into the database once.
  if(db&&!state.seeded){
   for(let i=-1;i<=8;i++){const d=isoDay(now-i*DAY),snap=(await read(b,'football/days/'+d+'.json')).data;
    if(snap?.fixtures?.length)await store(db,rows(snap.fixtures.map(m=>({fixture:{id:m.id,date:m.date,status:{short:m.status,elapsed:m.elapsed}},league:m.league,teams:{home:m.home,away:m.away},goals:m.goals,score:m.score})),now));}
   state.seeded=true;state.nextAttempt=p.nextAttempt;await b.put(META,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
   return {cached:true,seeded:true,nextAttempt:p.nextAttempt};
  }
  // Once: estimates already published on finished matches of the last 45 days (kept in the day
  // files) go into the forecast log, so team pages can show them. Never overwrites a logged row.
  if(db&&!state.forecastBackfill){
   let n=0;
   for(let i=0;i<=45;i++){const snap=(await read(b,'football/days/'+isoDay(now-i*DAY)+'.json')).data;
    const items={};for(const m of snap?.fixtures||[])if(m.prediction&&m.status!=='NS'&&m.prediction.capturedAt&&Date.parse(m.prediction.capturedAt)<=Date.parse(m.date))items[m.id]={...m.prediction,frozen:true,logged:false};
    if(Object.keys(items).length)n+=await logForecasts(db,{items,changed:false},now).catch(()=>0);}
   state.forecastBackfill=n||-1;await b.put(META,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
   return {cached:true,forecastBackfill:n,nextAttempt:p.nextAttempt};
  }
  if(state.planDirty||(state.nextAttempt!==p.nextAttempt&&Math.abs((state.nextAttempt||0)-p.nextAttempt)>MIN)){
   delete state.planDirty;
   state.nextAttempt=p.nextAttempt;await b.put(META,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
  }
  return {cached:true,nextAttempt:p.nextAttempt,error:state.error||null};
 }
 if(job.reason==='overdue')state.overdueTries={...state.overdueTries,[job.date]:{n:(state.overdueTries?.[job.date]?.n||0)+1,at:now}};
 // Reserve the request durably before contacting the provider (global lock).
 delete state.planDirty;
 state.requests=used(state,now)+1;state.lastAttempt=now;state.warnings=[];
 const claim=await b.put(META,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
 if(!claim)return {cached:true};
 const result={job:job.type+(job.league?':'+job.league+':'+job.what:'')+(job.season?':'+job.season.join('-'):'')+(job.date?':'+job.date:'')+(job.reason?':'+job.reason:''),updated:0,error:null};
 const frozen={items:(await read(b,PREDICTIONS)).data||{},changed:false};
 let touchedWindow=false;
 try{
  if(job.type==='season'){
   const key=sourceKey(job.season),list=await call(fetcher,env,'fixtures?league='+job.season[0]+'&season='+job.season[1]);
   await b.put('archive-source/'+key+'.json',JSON.stringify({league:job.season[0],season:job.season[1],fetchedAt:new Date(now).toISOString(),fixtures:compactSeason(list)}));
   state.sourceDone={...state.sourceDone,[key]:list.length||'empty'};result.updated=list.length;
  }else if(job.type==='sim'){
   const season=job.simSeason;
   const list=await call(fetcher,env,(job.what==='fixtures'?'fixtures':'standings')+'?league='+job.league+'&season='+season);
   const key='sim-source/'+job.league+'.json',prev=(await read(b,key)).data||{};
   const data={...prev,league:job.league,season,[job.what]:job.what==='fixtures'?compactFixtures(list):compactStandings(list),[job.what+'At']:new Date(now).toISOString()};
   await b.put(key,JSON.stringify(data));
   state.sim={...state.sim,[job.league]:{...(state.sim?.[job.league]||{}),[job.what]:day}};result.updated=list.length;
  }else if(job.type==='coach'){
   const list=await call(fetcher,env,'coachs?team='+job.team);
   let r;try{r=await storeCoaches(db,job.team,list,now)}catch(e){state.dbError={at:now,job:result.job,message:String(e?.message||e).slice(0,200)};state.dbBlockedDay=day;throw new Error('database_unavailable')}
   state.dbWrites=(state.dbWrites||0)+r.written;
   state.coachesChecked=(state.coachesChecked||0)+1;result.updated=r.coaches;
  }else{
   const source=await call(fetcher,env,job.type==='live'?'fixtures?live=all':'fixtures?date='+job.date);
   // The database never blocks the score feed: a D1 failure (e.g. the free plan's
   // daily write limit) is reported and the R2 feed below still updates.
   if(db)try{
    // Past days (history, gaps) keep only the competitions the ratings follow: a worldwide day costs
    // ~13k rows of D1's 100k daily writes, the followed leagues about a tenth of that.
    const followed=job.reason==='history'||job.reason==='gap'?source.filter(m=>ELO_CLUB_LEAGUES.has(m?.league?.id)||NATIONAL_LEAGUES.has(m?.league?.id)):source;
    const data=rows(followed,now),r=await store(db,data);
    state.dbWrites=(state.dbWrites||0)+r.written;
    const c=state.counts||{fixtures:0,teams:0,leagues:0};for(const k in r.added)c[k]=(c[k]||0)+r.added[k];state.counts=c;
    if(job.type==='date')state.dbWrites+=await recordDay(db,job.date,data.fixtures.length,job.reason,now);
    if(r.added.leagues||!(now-(state.leaguesBuiltAt||0)<DAY)){await b.put(LEAGUES,JSON.stringify({builtAt:new Date(now).toISOString(),leagues:await leagueDirectory(db)}));state.leaguesBuiltAt=now;}
    state.dbError=null;
   }catch(e){state.dbError={at:now,job:result.job,message:String(e?.message||e).slice(0,200)};state.dbBlockedDay=day;if(job.reason==='history')throw new Error('database_unavailable');}
   const list=source.filter(m=>m?.fixture&&m.league&&m.teams).map(compact).filter(kept);
   if(job.type==='live'){
    state.liveAt=now;
    // Other shown matches that left the live list have ended: refresh today's schedule, at most every 10 minutes.
    if(job.wide&&db&&now-(state.todayAt||0)>=10*MIN){const on=new Set(source.map(m=>m?.fixture?.id));
     try{if((await dayFixtures(db,day)).fixtures.some(m=>inPlay(m,now-10*MIN)&&!on.has(m.id)))state.finishPending=true}catch{}}
    if(today){
     const fresh=new Map(list.map(m=>[m.id,m]));let changed=false;
     let table=null;
     const fixtures=[];
     for(const m of today.fixtures){const f=fresh.get(m.id);if(!f){fixtures.push(m);continue;}changed=true;
      let p=m.prediction||null;
      // Kickoff: freeze the estimate from the ratings the match started with.
      if(f.status!=='NS'&&!p?.frozen&&predictable(m)){table??=await liveTable(b);const t=table;const e=lockAtStart(p,m,now,()=>prediction(m,now,t,{atKickoff:true}));if(e){p={...e,homeProviderId:m.home.id,awayProviderId:m.away.id};frozen.items[m.id]=p;frozen.changed=true;}}
      fixtures.push({...m,status:f.status,elapsed:f.elapsed,goals:f.goals,score:f.score,prediction:p});}
     // An expected in-play target match missing from the live list has finished,
     // been postponed or not started: refresh today's schedule on the next wake.
     const flagged=new Set(state.flagged||[]);
     for(const m of today.fixtures)if(relevant(m)&&inPlay(m,now-10*MIN)&&!fresh.has(m.id)&&!flagged.has(m.id)){state.finishPending=true;flagged.add(m.id);}
     state.flagged=[...flagged];
     if(changed){const snap={...today,updatedAt:new Date(now).toISOString(),fixtures};await b.put('football/days/'+day+'.json',JSON.stringify(snap));await b.put('football/latest.json',JSON.stringify(snap));touchedWindow=true;}
    }
    result.updated=list.length;
   }else{
    const date=job.date,inWindow=Math.abs(Date.parse(date)-Date.parse(day))<=7*DAY;
    if(inWindow){
     const previous=(await read(b,'football/days/'+date+'.json')).data;
     const snapshot={date,updatedAt:new Date(now).toISOString(),fixtures:withPredictions(list,previous?.fixtures,frozen,now,await liveTable(b))};
     await b.put('football/days/'+date+'.json',JSON.stringify(snapshot));touchedWindow=true;
     if(date===day){await b.put('football/latest.json',JSON.stringify(snapshot));state.todayDay=day;state.todayAt=now;state.finishPending=false;state.othersDay=day;state.others=[...new Set(source.filter(m=>m?.fixture&&m.league&&m.teams&&['NS','TBD','1H','HT','2H','ET','BT','P','LIVE'].includes(m.fixture.status?.short)&&!kept(compact(m))).map(m=>Date.parse(m.fixture.date)))].sort((a,b)=>a-b);if(state.flaggedDay!==day){state.flagged=[];state.flaggedDay=day;}}
    }
    if(job.reason==='yesterday'){
     state.yesterdayAt=now;
     const open=limitOf(state)>LIMIT&&now<Date.parse(day)+YESTERDAY_OPEN&&source.some(m=>INPLAY.has(m?.fixture?.status?.short));
     if(!open)state.yesterdayDay=day;
    }
    if(job.reason==='gap'||job.reason==='history')state.gapDone={...state.gapDone,[date]:true};
    if(job.reason==='future')state.future={...state.future,[date]:now};
    if(job.reason==='history'){state.backfill={...state.backfill,cursor:isoDay(Date.parse(date)-DAY),days:(state.backfill?.days||0)+1,last:date};}
    result.updated=source.length;
   }
   state.lastSuccess=now;
  }
 }catch(error){
  const code=KNOWN.includes(error.message)?error.message:error.name==='TimeoutError'?'provider_timeout':'provider_unavailable';
  result.error=code;state.warnings=[{date:job.date||null,job:job.type,code}];
  // On a paid plan the per-minute message is a real, short-lived rate limit (shared key): retry in
  // 10 minutes and read the account's usage. On the free plan it also answers out-of-window dates.
  const paid=!!state.plan&&!/free/i.test(state.plan);
  const denied=code==='provider_plan_restricted'||(!paid&&code==='provider_rate_limited');
  if(paid&&code==='provider_rate_limited'){state.rateLimitedAt=[...(state.rateLimitedAt||[]).slice(-19),now];state.planAt=0;}
  state.lastProviderError={at:now,job:job.type,date:job.date||null,code,detail:error.detail||null,path:error.path||null};
  if(code==='provider_quota_exhausted'){state.dailyLimitDay=day;state.error=code;}
  else if(paid&&code==='provider_rate_limited'&&['gap','future','history'].includes(job.reason)){
   if(job.reason==='gap')state.gapRetry={...state.gapRetry,[job.date]:now+10*MIN};
   else if(job.reason==='future')state.futureDenied={...state.futureDenied,[job.date]:now+10*MIN};
  }
  else if(job.reason==='gap'&&(code==='provider_plan_restricted'||code==='provider_rate_limited')){
   // A gap day that fails waits 6 hours, so it never blocks yesterday or live jobs; after 4 tries it is given up.
   const tries=(state.gapTries?.[job.date]||0)+1;state.gapTries={...state.gapTries,[job.date]:tries};
   if(tries>=4)state.gapDone={...state.gapDone,[job.date]:'denied'};else state.gapRetry={...state.gapRetry,[job.date]:now+6*HOUR};
  }
  // On this plan an out-of-window request is answered with either a plan or a per-minute error:
  // both mean "not on this plan" for history, future and coach jobs, so they back off instead of retrying every wake.
  else if(denied&&job.reason==='history')state.backfill={...state.backfill,blocked:{date:job.date,code,at:now}};
  else if(denied&&job.reason==='future')state.futureDenied={...state.futureDenied,[job.date]:now+DAY};
  else if(job.type==='season'){const key=sourceKey(job.season);if(denied)state.sourceDone={...state.sourceDone,[key]:'denied'};else state.sourceRetry={...state.sourceRetry,[key]:now+10*MIN};}
  else if(job.type==='sim')state.sim={...state.sim,[job.league]:{...(state.sim?.[job.league]||{}),retry:now+(denied?DAY:10*MIN)}};
  else if(denied&&job.type==='coach')state.coachBlockedUntil=now+7*DAY;
  else if(job.type==='live'||job.date===day)state.error=code;
 }
 if(!result.error&&(job.type==='live'||job.date===day))state.error=null;
 if(touchedWindow){
  try{await rebuildWeek(b,now);}catch{state.warnings.push({code:'week_build_failed'});}
  let live=null;try{live=await updateElo(b,db);state.eloError=null;state.eloInputs=ELO_INPUTS;}catch{state.eloError='elo_update_failed';}
  try{if(live&&await refreshPredictions(b,now,frozen,ratingTable(live)))await rebuildWeek(b,now);}catch{state.warnings.push({code:'prediction_refresh_failed'});}
 }
 try{await logForecasts(db,frozen,now);}catch{state.warnings.push({code:'forecast_log_failed'});}
 if(frozen.changed){
  for(const [id,p] of Object.entries(frozen.items))if(now-Date.parse(p.capturedAt)>45*DAY&&(p.logged||!p.frozen))delete frozen.items[id];
  try{await b.put(PREDICTIONS,JSON.stringify(frozen.items));}catch{state.warnings.push({code:'prediction_index_write_failed'});}
 }
 const after=(await read(b,'football/days/'+day+'.json')).data;
 state.nextAttempt=state.dailyLimitDay===day?Date.parse(day)+DAY:plan(state,now,after?.fixtures||[],gaps.filter(d=>!state.gapDone?.[d])).nextAttempt;
 await b.put(META,JSON.stringify(state),{onlyIf:{etagMatches:claim.etag}});
 return {...result,nextAttempt:state.nextAttempt,requests:state.requests,warnings:state.warnings};
}
// Constant-time comparison for the operator refresh token.
function sameSecret(a,b){if(typeof a!=='string'||typeof b!=='string'||!b)return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;}
const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&isoDay(Date.parse(d))===d;
// Browser cache lifetimes: live data briefly, settled history for longer.
export function cacheFor(date,now=Date.now()){
 const age=Date.parse(day0(now))-Date.parse(date);
 return age>2*DAY?'public, max-age=3600':age>0?'public, max-age=600':'public, max-age=60';
}
const day0=now=>isoDay(now);
// publicMode (standalone Cloudflare): visitors only read; the cron trigger or an
// operator holding REFRESH_TOKEN is the sole caller that may spend provider quota.
export async function liveRoute(request,env,{publicMode=true}={}){
 const url=new URL(request.url);
 const teamPath=url.pathname.match(/^\/api\/fixtures\/team\/(clubs|nations)\/([a-f0-9]{16})$/);
 if(teamPath){if(request.method!=='GET')return json({error:'method_not_allowed'},405);return json(await teamFeed(env,teamPath[1],teamPath[2]),200,'public, max-age=60');}
 if(url.pathname==='/api/elo/live'){if(request.method!=='GET')return json({error:'method_not_allowed'},405);const snapshot=env.BUCKET?await read(env.BUCKET,'football/live-elo.json'):null;return json(snapshot?.data||{error:'not_generated'},snapshot?.data?200:503,'public, max-age=300');}
 if(url.pathname!=='/api/fixtures'&&url.pathname!=='/api/fixtures/refresh')return null;
 if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405);
 if(url.pathname.endsWith('/refresh')&&request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(request.method==='POST'&&!url.pathname.endsWith('/refresh'))return json({error:'method_not_allowed'},405);
 const requestedDate=url.searchParams.get('date');
 if(requestedDate&&!validDay(requestedDate))return json({error:'invalid_date'},400);
 if(request.method==='POST'){
  const token=(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if(!publicMode||!sameSecret(token,env.REFRESH_TOKEN))return json({error:'unauthorized'},401);
  const result=await refresh(env,Date.now(),fetch,{manual:true});
  return json(result,result.error==='feed_not_configured'?503:200);
 }
 if(!env.BUCKET)return json({error:'feed_not_configured'},503);
 const control=(await read(env.BUCKET,META)).data||{},now=Date.now();
 const meta={source:'API-Football',dateTimezone:'UTC',nextAttempt:control.nextAttempt||null,error:control.error||null,warnings:control.warnings||[],eloError:control.eloError||null,intervalSeconds:INTERVAL/1000};
 if(url.searchParams.get('window')==='week'){
  let week=(await read(env.BUCKET,WEEK)).data;
  const first=isoDay(now);
  if(!week||week.days?.[0]?.date!==first){await rebuildWeek(env.BUCKET,now);week=(await read(env.BUCKET,WEEK)).data;}
  return json({...meta,days:week.days,fixtures:week.days.flatMap(d=>d.fixtures).map(m=>settled(m,now)),missingDates:week.days.filter(d=>!d.updatedAt).map(d=>d.date)},200,'public, max-age=60');
 }
 const date=requestedDate||isoDay(now);
 const saved=(await read(env.BUCKET,'football/days/'+date+'.json')).data;
 let fixtures=saved?.fixtures||[],updatedAt=saved?.updatedAt||null;
 if(env.DB){
  // Worldwide record from D1; frozen estimates and live merges come from the R2 day file.
  // D1 unavailable (limit reached): the R2 day file alone still serves the followed competitions.
  let world={fixtures:[]};try{world=await dayFixtures(env.DB,date)}catch{}
  const extra=new Map(fixtures.map(m=>[m.id,m]));
  if(world.fixtures.length){
   fixtures=world.fixtures.map(m=>{const r=extra.get(m.id);return r?{...m,status:r.status,elapsed:r.elapsed,goals:r.goals,score:{...m.score,...r.score},prediction:r.prediction||null}:{...m,prediction:null}});
   const fetched=world.fetchedAt?new Date(world.fetchedAt).toISOString():null;
   updatedAt=[updatedAt,fetched].filter(Boolean).sort().at(-1)||null;
  }
 }
 // A live poll refreshes every match in play, in the database too: today's scores are as new as the last one.
 if(date===isoDay(now)&&control.liveAt&&isoDay(control.liveAt)===date){const at=new Date(control.liveAt).toISOString();if(!updatedAt||at>updatedAt)updatedAt=at;}
 // Finished matches: the Elo change the live table actually applied (same model, ratings of that moment).
 try{const applied=await appliedById(env.BUCKET,now);fixtures=fixtures.map(m=>{const a=applied.get(m.id);return a?{...m,eloApplied:a}:m});}catch{}
 fixtures=fixtures.map(m=>settled(m,now));
 const stale=!updatedAt||(date===isoDay(now)&&control.nextAttempt&&now>control.nextAttempt+20*MIN);
 return json({...meta,date,updatedAt,fixtures,stale,eloStatus:'Results feed; historical Elo rebuild is separate.'},200,cacheFor(date,now));
}
