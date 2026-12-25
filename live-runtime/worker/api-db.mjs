// Read-only world database API. Every response is browser-cacheable; nothing here
// can spend provider quota.
import {settled} from './planner.mjs';
import {league,team,search,dayFixtures,currentCoaches} from './db.mjs';
import {MODEL_LIVE,MODEL_ARCHIVE,archiveClubId} from './predictions.mjs';
const json=(data,status=200,cache='public, max-age=300')=>Response.json(data,{status,headers:{'Cache-Control':cache}});
// Brier (3-way), log loss and hit rate of logged forecasts, overall, per model, per month, with calibration.
// `current` names the models scored on their own as the model in use now (v4, live and archive-date).
// The same scored matches under simple rules (review Dec 2026: "60.9% against what?"). Plain Elo: the same two
// ratings with a fixed home edge of 65 and the same draw rule. Archive average: the archive's home/draw/away
// shares since 1976 for every match. Always the home side. Equal thirds.
export const ARCHIVE_SHARES=[0.4399,0.2565,0.3036];
export function baselines(rows){
 const score=(name,f,pick)=>{let n=0,b=0,ll=0,h=0,llOk=true;for(const r of rows){const o=r.hg>r.ag?0:r.hg===r.ag?1:2,p=f(r);if(!p)continue;n++;
   b+=p.reduce((s,x,i)=>s+(x-(i===o))**2,0);if(p[o]<=0)llOk=false;else ll-=Math.log(p[o]);h+=(pick?pick(p):p.indexOf(Math.max(...p)))===o?1:0}
  return {name,matches:n,hitRate:n&&!(pick&&pick([1,0,0])==null)?+(h/n).toFixed(4):null,brier:n?+(b/n).toFixed(4):null,logLoss:n&&llOk?+(ll/n).toFixed(4):null}};
 const elo=r=>{if(r.he==null||r.ae==null||r.dr==null)return null;const e=1/(1+10**(-(r.he-r.ae+65)/400)),d=4*r.dr*e*(1-e);return [e-d/2,d,1-e-d/2]};
 return [score('ordinal',r=>[r.ph,r.pd,r.pa]),score('plainElo',elo),score('archiveAverage',()=>ARCHIVE_SHARES),score('alwaysHome',()=>[1,0,0]),score('thirds',()=>[1/3,1/3,1/3],()=>null)];
}
export function scoreForecasts(rows,current=[MODEL_LIVE,MODEL_ARCHIVE]){
 const blank=()=>({matches:0,brier:0,logLoss:0,hits:0});
 const add=(a,b,ll,hit)=>{a.matches++;a.brier+=b;a.logLoss+=ll;a.hits+=hit};
 const bins=()=>Array.from({length:10},()=>({matches:0,predicted:0,actual:0}));
 const all=blank(),now=blank(),models={},months={},cal=bins(),calNow=bins();
 for(const r of rows){
  const p=[r.ph,r.pd,r.pa],o=r.hg>r.ag?0:r.hg===r.ag?1:2;
  const b=p.reduce((s,x,i)=>s+(x-(i===o))**2,0),ll=-Math.log(Math.max(p[o],1e-9)),hit=p.indexOf(Math.max(...p))===o?1:0;
  add(all,b,ll,hit);add(models[r.model]??=blank(),b,ll,hit);add(months[r.day.slice(0,7)]??=blank(),b,ll,hit);
  const isNow=current.includes(r.model);if(isNow)add(now,b,ll,hit);
  const e=r.ph+r.pd/2,bin=Math.min(9,Math.floor(e*10));for(const c of isNow?[cal[bin],calNow[bin]]:[cal[bin]]){c.matches++;c.predicted+=e;c.actual+=o===0?1:o===1?.5:0}
 }
 const fin=a=>a.matches?{matches:a.matches,brier:+(a.brier/a.matches).toFixed(4),logLoss:+(a.logLoss/a.matches).toFixed(4),hitRate:+(a.hits/a.matches).toFixed(4)}:{matches:0};
 const calOut=k=>k.map((c,i)=>({bucket:i,matches:c.matches,predicted:c.matches?+(c.predicted/c.matches).toFixed(4):null,actual:c.matches?+(c.actual/c.matches).toFixed(4):null}));
 return {currentModels:current,current:{...fin(now),calibration:calOut(calNow)},overall:fin(all),models:Object.fromEntries(Object.entries(models).map(([k,v])=>[k,fin(v)])),months:Object.fromEntries(Object.entries(months).sort().map(([k,v])=>[k,fin(v)])),
  calibration:calOut(cal)};
}
const id=v=>/^\d{1,9}$/.test(v||'')?Number(v):null;
const FINAL=new Set(['FT','AET']),INPLAY=new Set(['1H','HT','2H','ET','BT','P','LIVE','INT','SUSP']);
// Current model from the R2 day files: one row per match with a frozen estimate.
async function currentMatches(bucket,now){
 const CUR=[MODEL_LIVE,MODEL_ARCHIVE],rows=[],DAY=86400000;
 for(let t=Date.parse('2026-12-17T00:00:00Z');t<=now+DAY;t+=DAY){
  const d=new Date(t).toISOString().slice(0,10),o=await bucket.get('football/days/'+d+'.json').catch(()=>null);if(!o)continue;
  const snap=await o.json().catch(()=>null);
  for(const m of snap?.fixtures||[]){const p=m.prediction;if(!p||!CUR.includes(p.model)||p.expectedHome==null)continue;
   const e=p.expectedHome,dr=4*p.drawRate*e*(1-e),pr=[e-dr/2,dr,1-e-dr/2];
   // Only an estimate that existed before kickoff is scored; a later one is listed as late (review Dec 2026).
   const ok=p.verified??(!!p.capturedAt&&Date.parse(p.capturedAt)<=Date.parse(m.date));
   const st=m.status!=='NS'&&m.status!=='TBD'&&!ok?'late':FINAL.has(m.status)&&m.goals?.home!=null?'scored':m.status==='PEN'?'penalties':INPLAY.has(m.status)?'inPlay':m.status==='NS'||m.status==='TBD'?(Date.parse(m.date)<=now?'awaiting':'published'):'other';
   rows.push({id:m.id,day:String(m.date).slice(0,10),date:m.date,lg:m.league?.id,league:m.league?.name,country:m.league?.country,home:m.home?.name,away:m.away?.name,model:p.model,ph:pr[0],pd:pr[1],pa:pr[2],hg:m.goals?.home,ag:m.goals?.away,he:p.homeElo,ae:p.awayElo,dr:p.drawRate,st,published:p.publishedAt||p.capturedAt||null,locked:p.lockedAt||null});}
 }
 return rows;
}
async function performanceReport(env){
 const now=Date.now(),matches=await currentMatches(env.BUCKET,now);
 const scored=matches.filter(r=>r.st==='scored'),cur=scoreForecasts(scored);
 const states={published:0,inPlay:0,awaiting:0,scored:scored.length,penalties:0,late:0};for(const r of matches)if(states[r.st]!=null&&r.st!=='scored')states[r.st]++;
 // Earlier models: the forecast log in D1, every 3 hours; kept in R2 so a database outage changes nothing.
 const KEY='cache/performance-db-v2.json';let db=await env.BUCKET.get(KEY).then(o=>o&&o.json()).catch(()=>null);
 if(!db||Date.now()-Date.parse(db.generatedAt)>3*3600000){
  try{const {results:all}=await env.DB.prepare(`SELECT l.model,l.p_home ph,l.p_draw pd,l.p_away pa,l.captured_at at,f.kickoff ko,f.day,f.status st,f.home_goals hg,f.away_goals ag,f.league_id lg
    FROM forecast_log l JOIN fixtures f ON f.id=l.fixture_id`).all();
   // One rule for every table (review Dec 2026): only an estimate recorded before kickoff is scored. The rest of
   // the finished matches are counted as late, per model, and kept out of every figure.
   const done=all.filter(r=>FINAL.has(r.st)&&r.hg!=null),ok=r=>!!r.at&&!!r.ko&&Date.parse(r.at)<=r.ko;
   const late={};for(const r of done)if(!ok(r))late[r.model]=(late[r.model]||0)+1;
   db={generatedAt:new Date().toISOString(),rule:'captured-before-kickoff',shootouts:done.filter(r=>r.st==='PEN'&&ok(r)).length,late,...scoreForecasts(done.filter(ok))};
   await env.BUCKET.put(KEY,JSON.stringify(db),{httpMetadata:{contentType:'application/json'}}).catch(()=>{});
  }catch{}
 }
 // Waiting for a result: only matches not finished yet (published, in play, finished but not in yet); late ones are not.
 const pendingByModel={};for(const r of matches)if(r.st==='published'||r.st==='inPlay'||r.st==='awaiting')pendingByModel[r.model]=(pendingByModel[r.model]||0)+1;
 const list=matches.filter(r=>r.st==='scored').map(r=>{const o=r.hg>r.ag?0:r.hg===r.ag?1:2,p=[r.ph,r.pd,r.pa];return {day:r.day,lg:r.lg,league:r.league,country:r.country,home:r.home,away:r.away,score:r.hg+'–'+r.ag,p:p.map(x=>Math.round(x*1000)/1000),hit:p.indexOf(Math.max(...p))===o,brier:Math.round(p.reduce((s,x,i)=>s+(x-(i===o))**2,0)*1000)/1000}});
 return {generatedAt:new Date(now).toISOString(),earlierModelsAt:db?.generatedAt||null,pending:Object.values(pendingByModel).reduce((a,n)=>a+n,0),pendingByModel,states,shootouts:db?.shootouts||0,
  ...(db?{overall:db.overall,models:db.models,months:db.months,calibration:db.calibration,lateByModel:db.late||{},rule:db.rule}:{}),currentModels:cur.currentModels,current:cur.current,baselines:baselines(scored),matches:list,
  // Every current-model estimate with its state, so a reader can see which matches are scored, waiting or left out, and why.
  log:matches.map(r=>({id:r.id,date:r.date,league:r.league,country:r.country,home:r.home,away:r.away,st:r.st,score:r.hg!=null?r.hg+'–'+r.ag:null,published:r.published,locked:r.locked,p:[r.ph,r.pd,r.pa].map(x=>Math.round(x*1000)/1000)}))};
}
// A D1 failure (free-plan limit, outage) answers 503 JSON, never Cloudflare's error page.
export async function dbRoute(request,env){
 try{return await route(request,env)}catch(e){return json({error:'database_unavailable',message:String(e?.message||e).slice(0,160)},503,'public, max-age=60')}
}
async function route(request,env){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/db/'))return null;
 if(request.method!=='GET')return json({error:'method_not_allowed'},405,'no-store');
 if(!env.DB||!env.BUCKET)return json({error:'database_not_configured'},503,'no-store');
 const [,,,kind,arg]=url.pathname.split('/');
 if(kind==='status'){
  const c=(await (await env.BUCKET.get('football/control.json'))?.json())||{};
  const kick=(await (await env.BUCKET.get('state/kick.json'))?.json().catch(()=>null))||null;   // Worker-started simulations (kick.mjs)
  return json({kick:kick&&{tokenStatus:kick.tokenStatus??null,checked:kick.checked?new Date(kick.checked).toISOString():null,lastKick:kick.at?new Date(kick.at).toISOString():null,lastKickStatus:kick.status??null},counts:c.counts||null,requestsToday:c.requests||0,dbWritesToday:c.dbWrites||0,nextAttempt:c.nextAttempt||null,lastSuccess:c.lastSuccess||null,
   history:c.backfill||null,coachesChecked:c.coachesChecked||0,sourceDone:c.sourceDone||null,sim:c.sim||null,error:c.error||null,providerError:c.lastProviderError||null,databaseError:c.dbError||null,plan:c.plan||null,gapDone:c.gapDone||null,gapTries:c.gapTries||null,gapRetry:c.gapRetry||null,future:c.future||null,futureDenied:c.futureDenied||null,coachBlockedUntil:c.coachBlockedUntil||null,accountRequests:c.accountRequests||null,rateLimitedAt:c.rateLimitedAt||null,dailyLimit:c.dailyLimit||null,planCheckedAt:c.planAt||null},200,'public, max-age=60');
 }
 // Archive-split source seasons (temporary; removed once the split is built).
 if(kind==='source'){
  if(!/^\d{1,4}-\d{4}$/.test(arg||''))return json({error:'invalid_id'},400);
  const o=await env.BUCKET.get('archive-source/'+arg+'.json');
  return o?json(await o.json(),200,'public, max-age=600'):json({error:'not_found'},404,'public, max-age=60');
 }
 // Season simulation: inputs (fixtures + table, compact) and the latest simulated outcome.
 // The Daily Ordinal: headlines and movers, written by the season-sim workflow (tools/daily.mjs).
 if(kind==='daily'){
  // /api/db/daily/dates: the days kept; /api/db/daily/<YYYY-MM-DD>: that day's last edition.
  if(arg==='dates'){const out=[];let cursor;do{const l=await env.BUCKET.list({prefix:'daily/',cursor});for(const o of l.objects){const m=o.key.match(/^daily\/(\d{4}-\d{2}-\d{2})\.json$/);if(m)out.push(m[1])}cursor=l.truncated?l.cursor:null}while(cursor);return json({dates:out.sort().reverse()},200,'public, max-age=300')}
  if(arg){if(!/^\d{4}-\d{2}-\d{2}$/.test(arg))return json({error:'invalid_id'},400);const o=await env.BUCKET.get('daily/'+arg+'.json');return o?json(await o.json(),200,'public, max-age=3600'):json({error:'not_found'},404,'public, max-age=60')}
  const o=await env.BUCKET.get('daily.json');
  return o?json(await o.json(),200,'public, max-age=300'):json({error:'not_found'},404,'public, max-age=60');
 }
 // Ready-to-post images from The Daily Ordinal (tools/social_images.py, season-sim workflow).
 if(kind==='social'){
  const f=arg||'index.json';if(!/^(index\.json|\d{1,2}(-story|-x)?\.png)$/.test(f))return json({error:'invalid_id'},400);
  const o=await env.BUCKET.get('social/'+f);if(!o)return json({error:'not_found'},404,'public, max-age=60');
  return new Response(o.body,{headers:{'Content-Type':f.endsWith('.png')?'image/png':'application/json','Cache-Control':'public, max-age=600'}});
 }
 if(kind==='impacts'){
  // Every Match Impact record of a league, kept for good (the simulation file keeps the last 21 days).
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  const o=await env.BUCKET.get('sim/impacts-'+lid+'.json');
  return o?json(await o.json(),200,'public, max-age=120'):json({league:lid,impacts:[]},200,'public, max-age=60');
 }
 if(kind==='sim'||kind==='sim-source'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  const o=await env.BUCKET.get((kind==='sim'?'sim/':'sim-source/')+lid+'.json');
  // Two minutes: a simulation rerun after a finished match should reach visitors quickly.
  return o?json(await o.json(),200,'public, max-age=120'):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='leagues'){
  const o=await env.BUCKET.get('football/db/leagues.json');
  return o?json(await o.json(),200,'public, max-age=3600'):json({leagues:[]},200,'public, max-age=60');
 }
 if(kind==='league'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  const season=id(url.searchParams.get('season'));
  const data=await league(env.DB,lid,season);if(data)data.fixtures=data.fixtures.map(m=>settled(m,Date.now()));return data?json(data):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='coaches'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  return json({league:lid,teams:await currentCoaches(env.DB,lid,Date.now())},200,'public, max-age=600');
 }
 if(kind==='team'){
  const tid=id(arg);if(!tid)return json({error:'invalid_id'},400);
  const data=await team(env.DB,tid,Date.now());if(data)data.recent=data.recent.map(m=>settled(m,Date.now()));if(data)try{data.eloId=archiveClubId(data.team.name,[...new Set(data.recent.map(m=>m.league?.id).filter(Boolean))])}catch{}
  return data?json(data,200,'public, max-age=120'):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='search'){
  const q=(url.searchParams.get('q')||'').slice(0,60);
  return json({results:await search(env.DB,q)},200,'public, max-age=600');
 }
 // Forecast log: estimates fixed at kickoff, never changed afterwards, with the result when known.
 if(kind==='forecasts'){
  if(!/^[0-9a-f]{16}$/.test(arg||''))return json({error:'invalid_id'},400);
  const {results}=await env.DB.prepare(`SELECT l.fixture_id id,l.model,l.p_home ph,l.p_draw pd,l.p_away pa,l.home_key hk,l.away_key ak,l.home_elo he,l.away_elo ae,l.captured_at at,
    f.day,f.kickoff ko,f.status,f.home_goals hg,f.away_goals ag FROM forecast_log l JOIN fixtures f ON f.id=l.fixture_id WHERE l.home_key=?1 OR l.away_key=?1 ORDER BY f.kickoff DESC LIMIT 400`).bind(arg).all();
  return json({team:arg,forecasts:results},200,'public, max-age=300');
 }
 if(kind==='performance'){
  // The current model is scored from R2 alone: every estimate is frozen at kickoff in the day files,
  // next to the final score. The database only adds the earlier models (from the forecast log, every
  // 3 hours); if it is unavailable the last good figures are used. The endpoint always answers with
  // the last good report rather than an error (21 Dec 2026: "could not be loaded" all evening).
  const LAST='cache/performance-last.json';
  try{
   const out=await performanceReport(env);
   await env.BUCKET.put(LAST,JSON.stringify(out),{httpMetadata:{contentType:'application/json'}}).catch(()=>{});
   return json(out,200,'public, max-age=300');
  }catch(e){
   const o=await env.BUCKET.get(LAST).catch(()=>null);
   if(o)return json({...(await o.json()),stale:true,staleReason:String(e?.message||e).slice(0,120)},200,'public, max-age=120');
   throw e;
  }
 }
 if(kind==='day'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(arg||''))return json({error:'invalid_date'},400);
  const data=await dayFixtures(env.DB,arg);
  return json({...data,fixtures:data.fixtures.map(m=>settled(m,Date.now()))},200,'public, max-age=120');
 }
 return json({error:'not_found'},404);
}
