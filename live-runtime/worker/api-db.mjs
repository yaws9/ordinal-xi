// Read-only world database API. Every response is browser-cacheable; nothing here
// can spend provider quota.
import {league,team,search,dayFixtures,currentCoaches} from './db.mjs';
const json=(data,status=200,cache='public, max-age=300')=>Response.json(data,{status,headers:{'Cache-Control':cache}});
const id=v=>/^\d{1,9}$/.test(v||'')?Number(v):null;
export async function dbRoute(request,env){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/db/'))return null;
 if(request.method!=='GET')return json({error:'method_not_allowed'},405,'no-store');
 if(!env.DB||!env.BUCKET)return json({error:'database_not_configured'},503,'no-store');
 const [,,,kind,arg]=url.pathname.split('/');
 if(kind==='status'){
  const c=(await (await env.BUCKET.get('football/control.json'))?.json())||{};
  return json({counts:c.counts||null,requestsToday:c.requests||0,dbWritesToday:c.dbWrites||0,nextAttempt:c.nextAttempt||null,lastSuccess:c.lastSuccess||null,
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
  const o=await env.BUCKET.get('daily.json');
  return o?json(await o.json(),200,'public, max-age=300'):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='sim'||kind==='sim-source'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  const o=await env.BUCKET.get((kind==='sim'?'sim/':'sim-source/')+lid+'.json');
  return o?json(await o.json(),200,'public, max-age=900'):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='leagues'){
  const o=await env.BUCKET.get('football/db/leagues.json');
  return o?json(await o.json(),200,'public, max-age=3600'):json({leagues:[]},200,'public, max-age=60');
 }
 if(kind==='league'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  const season=id(url.searchParams.get('season'));
  const data=await league(env.DB,lid,season);return data?json(data):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='coaches'){
  const lid=id(arg);if(!lid)return json({error:'invalid_id'},400);
  return json({league:lid,teams:await currentCoaches(env.DB,lid,Date.now())},200,'public, max-age=600');
 }
 if(kind==='team'){
  const tid=id(arg);if(!tid)return json({error:'invalid_id'},400);
  const data=await team(env.DB,tid,Date.now());return data?json(data,200,'public, max-age=120'):json({error:'not_found'},404,'public, max-age=60');
 }
 if(kind==='search'){
  const q=(url.searchParams.get('q')||'').slice(0,60);
  return json({results:await search(env.DB,q)},200,'public, max-age=600');
 }
 if(kind==='day'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(arg||''))return json({error:'invalid_date'},400);
  return json(await dayFixtures(env.DB,arg),200,'public, max-age=120');
 }
 return json({error:'not_found'},404);
}
