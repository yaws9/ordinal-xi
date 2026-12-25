import test from 'node:test';
import assert from 'node:assert/strict';
import {refresh,liveRoute} from './live.mjs';
import {Bucket,D1,provider} from './test-helpers.mjs';
import {LIMIT,RESERVE} from './planner.mjs';
const M=60000,H=3600000,DAY=86400000;
const T=d=>Date.parse(d);
// A busy Saturday in the target leagues (UTC kickoffs) plus worldwide noise.
const ko={39:['12:30','15:00','15:00','15:00','15:00','15:00','17:30'],140:['13:00','15:15','17:30','20:00'],135:['11:30','14:00','17:00','19:45'],78:['14:30','14:30','14:30','14:30','14:30','17:30'],61:['16:00','18:00','20:05'],203:['10:30','13:00','16:00','19:00']};
function saturday(date='2026-12-12',world=400){
 const out=[];let id=1,team=1;
 for(const [l,times] of Object.entries(ko))for(const t of times)out.push({id:id++,date:date+'T'+t+':00Z',league:Number(l),home:team++,away:team++});
 for(let i=0;i<world;i++)out.push({id:10000+i,date:date+'T'+String(8+i%14).padStart(2,'0')+':00:00Z',league:1000+i%120,home:50000+2*i,away:50001+2*i});
 return out;
}
async function runDay(env,api,start,end,step=5*M){
 const wakes=[];
 for(let t=start;t<end;t+=step){
  const before=api.calls.length,q=env.DB?.queries||0,ops=env.BUCKET.ops;
  await refresh(env,t,u=>api.fetcher(u,t));
  wakes.push({t,calls:api.calls.length-before,queries:(env.DB?.queries||0)-q,ops:env.BUCKET.ops-ops});
 }
 return wakes;
}
test('busy Saturday: quota respected, every result final, goals seen within minutes',async()=>{
 const sched=saturday(),api=provider(sched),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};
 const start=T('2026-12-12T00:00:00Z'),wakes=await runDay(env,api,start,start+DAY);
 const requests=api.calls.length;
 assert.ok(requests<=LIMIT-RESERVE,'requests '+requests);
 assert.ok(wakes.every(w=>w.calls<=1),'one provider job per wake');
 assert.ok(wakes.every(w=>w.queries<=20),'D1 queries per wake '+Math.max(...wakes.map(w=>w.queries)));
 assert.ok(wakes.every(w=>w.ops<60),'R2 operations per wake '+Math.max(...wakes.map(w=>w.ops)));
 // Every target result is final in R2 (site features) and every fixture worldwide in D1.
 const r2=env.BUCKET.read('football/days/2026-12-12.json').fixtures;
 assert.equal(r2.length,28);assert.ok(r2.every(m=>m.status==='FT'),r2.filter(m=>m.status!=='FT').map(m=>m.id+':'+m.status).join());
 assert.equal(env.DB.db.prepare("SELECT COUNT(*) n FROM fixtures WHERE day='2026-12-12'").get().n,sched.length);
 assert.equal(env.DB.db.prepare("SELECT COUNT(*) n FROM fixtures WHERE day='2026-12-12' AND league_id IN (39,140,135,78,61,203) AND status<>'FT'").get().n,0);
 // Freshness: average wait between a live minute and the next provider poll.
 const polls=wakes.filter(w=>w.calls).map(w=>w.t),live=t=>sched.some(f=>f.id<1000&&t>=T(f.date)&&t<T(f.date)+110*M);
 let total=0,n=0;for(let t=start;t<start+DAY;t+=M)if(live(t)){total+=(polls.find(p=>p>=t)??start+DAY)-t;n++}
 const avg=total/n/M;console.log('Saturday: requests',requests,'avg delay min',avg.toFixed(1),'live polls',api.calls.filter(u=>u.includes('live=all')).length);
 assert.ok(avg<6,'average delay '+avg.toFixed(1));
});
test('quiet day: spare quota collects coaches, then history going backwards',async()=>{
 const sched=[...saturday('2026-12-05',20),{id:9001,date:'2026-12-15T19:00:00Z',league:2,home:1,away:2}];
 const api=provider(sched,{historyFrom:'2026-11-20'}),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};
 // Seed the target-league teams (as if seen last week), then run a day with one late match.
 await runDay(env,api,T('2026-12-05T00:00:00Z'),T('2026-12-05T00:10:00Z'));
 const quiet=[{id:9002,date:'2026-12-16T20:00:00Z',league:2,home:3,away:4}];sched.push(...quiet);
 api.calls.length=0;const start=T('2026-12-16T00:00:00Z');await runDay(env,api,start,start+DAY);
 const coach=api.calls.filter(u=>u.includes('coachs')).length,history=api.calls.filter(u=>/date=2026-12-0[0-8]|date=2026-11/.test(u)).length;
 console.log('Quiet day: requests',api.calls.length,'coach',coach,'history',history);
 assert.ok(api.calls.length<=LIMIT-RESERVE);assert.ok(coach>=15,'coach '+coach);assert.ok(history>=5,'history '+history);
 const c=env.BUCKET.read('football/control.json');assert.ok(c.backfill.cursor<'2026-12-08');
 assert.ok(env.DB.count('coaches')>=15);
});
test('history stops cleanly when the plan does not cover older seasons',async()=>{
 const api=provider([{id:1,date:'2026-12-16T20:00:00Z',league:2,home:3,away:4}],{historyFrom:'2026-12-07'});
 const env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};
 const start=T('2026-12-16T00:00:00Z');await runDay(env,api,start,start+DAY);
 const c=env.BUCKET.read('football/control.json');
 assert.equal(c.backfill.blocked.date,'2026-12-06');assert.equal(c.backfill.blocked.code,'provider_plan_restricted');
 assert.equal(api.calls.filter(u=>u.includes('2026-12-06')).length,1,'blocked date tried once');
});
test('quota exhaustion stops all calls until the UTC reset',async()=>{
 const env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};let n=0;
 const fail=async()=>{n++;return Response.json({errors:{requests:'You have reached the request limit for the day'}})};
 const t=T('2026-12-12T10:00:00Z');
 assert.equal((await refresh(env,t,fail)).error,'provider_quota_exhausted');
 for(let i=1;i<20;i++)await refresh(env,t+i*5*M,fail);assert.equal(n,1);
 const api=provider([{id:1,date:'2026-12-13T12:00:00Z',league:39,home:1,away:2}]);
 const r=await refresh(env,T('2026-12-13T00:00:00Z'),u=>api.fetcher(u,T('2026-12-13T00:00:00Z')));assert.equal(r.error,null);
});
test('daily budget is never exceeded, even with manual refreshes',async()=>{
 const env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'},api=provider(saturday());
 const t=T('2026-12-12T16:00:00Z');for(let i=0;i<120;i++)await refresh(env,t+i*1000,u=>api.fetcher(u,t),{manual:true});
 assert.equal(api.calls.length,LIMIT);
});
test('works without a database (R2 only) and keeps only target leagues in R2',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'k'},api=provider(saturday());
 await refresh(env,T('2026-12-12T09:00:00Z'),u=>api.fetcher(u,T('2026-12-12T09:00:00Z')));
 assert.equal(env.BUCKET.read('football/days/2026-12-12.json').fixtures.length,28);
});
test('visitor reads: worldwide day from D1, week from one object, no provider calls',async()=>{
 const env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'},api=provider(saturday());
 const t=Date.now();const sched=saturday(new Date(t).toISOString().slice(0,10));const p=provider(sched);
 await refresh(env,t,u=>p.fetcher(u,t));
 const orig=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('no')};
 try{
  const day=await (await liveRoute(new Request('https://x.test/api/fixtures'),env)).json();
  assert.equal(day.fixtures.length,sched.length);assert.ok(day.fixtures.every(m=>'prediction' in m));
  const r=await liveRoute(new Request('https://x.test/api/fixtures?window=week'),env);
  assert.match(r.headers.get('cache-control'),/max-age=60/);const w=await r.json();assert.equal(w.days.length,8);assert.equal(w.fixtures.length,28);
  assert.equal((await liveRoute(new Request('https://x.test/api/fixtures?date=2026-02-30'),env)).status,400);
  assert.equal((await liveRoute(new Request('https://x.test/api/fixtures',{method:'POST'}),env)).status,405);
  assert.equal(calls,0);
 }finally{globalThis.fetch=orig}
});
test('pre-kickoff estimates follow the ratings, then freeze at kickoff',async()=>{
 const clubs=(await import('./ratings.mjs')).default,eng=clubs.rows.filter(r=>r[1]==='england');
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'k'};
 const t0=T(clubs.date+'T00:00:00Z')+2*DAY,d1=new Date(t0+DAY).toISOString().slice(0,10),d2=new Date(t0+2*DAY).toISOString().slice(0,10);
 const sched=[{id:77,date:d1+'T18:00:00Z',league:39,home:1,away:2,homeName:eng[0][0],awayName:eng[1][0]}];
 const api=provider(sched);
 await runDay(env,api,t0,t0+6*H);
 const idx=env.BUCKET.read('football/predictions-index.json');assert.ok(idx[77],'estimate frozen');
 sched[0].date=d2+'T18:00:00Z';await runDay(env,api,T(d2+'T00:00:00Z'),T(d2+'T19:00:00Z'));
 const p=env.BUCKET.read('football/days/'+d2+'.json').fixtures[0].prediction;
 assert.ok(p.frozen,'frozen at kickoff');assert.equal(p.homeElo,idx[77].homeElo);assert.equal(p.awayElo,idx[77].awayElo);
 assert.ok(env.BUCKET.read('football/predictions-index.json')[77].frozen,'index keeps the frozen estimate');
});
test('a failing database never stops the score feed',async()=>{
 const db=new D1();db.prepare=()=>{throw new Error('D1_ERROR: too many rows written')};db.batch=async()=>{throw new Error('D1_ERROR: too many rows written')};
 const env={BUCKET:new Bucket(),DB:db,API_FOOTBALL_KEY:'k'},api=provider(saturday());
 const t=T('2026-12-12T16:00:00Z'),r=await refresh(env,t,u=>api.fetcher(u,t));
 assert.equal(r.error,null);assert.equal(env.BUCKET.read('football/days/2026-12-12.json').fixtures.length,28);
 const c=env.BUCKET.read('football/control.json');assert.match(c.dbError.message,/too many rows/);assert.equal(c.dbBlockedDay,'2026-12-12');
});
test('Elo replays every finished match since the archive baseline, including filled gap days',async()=>{
 const clubs=(await import('./ratings.mjs')).default,eng=clubs.rows.filter(r=>r[1]==='england');
 const base=clubs.date,d=n=>new Date(Date.parse(base)+n*DAY).toISOString().slice(0,10);
 // Two finals on gap days (never in the 7-day R2 window at migration time) and one today.
 const sched=[{id:501,date:d(2)+'T15:00:00Z',league:39,home:1,away:2,homeName:eng[0][0],awayName:eng[1][0],goals:3},
  {id:502,date:d(3)+'T15:00:00Z',league:39,home:3,away:1,homeName:eng[2][0],awayName:eng[0][0],goals:2},
  {id:503,date:d(6)+'T12:00:00Z',league:39,home:2,away:3,homeName:eng[1][0],awayName:eng[2][0],goals:1}];
 const api=provider(sched),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};
 const start=T(d(6)+'T00:00:00Z');await runDay(env,api,start,start+DAY);
 assert.ok([d(2),d(3)].every(x=>api.calls.some(u=>u.endsWith('date='+x))),'gap days fetched');
 const elo=env.BUCKET.read('football/live-elo.json').clubs;
 const {MANUAL_RESULTS}=await import('./manual-results.mjs'),manual=new Set(MANUAL_RESULTS.map(m=>m.id));
 assert.deepEqual(elo.applied.map(a=>a.id).filter(id=>!manual.has(id)).sort(),[501,502,503]);assert.ok(elo.through>=d(6));
 const before=eng[0][2],after=elo.rows.find(r=>r[6]===eng[0][6])[2];assert.notEqual(after,before);
});

test('a plan or rate-limit error never shuts the feed for the day', async()=>{
 const {providerError}=await import('./live.mjs');
 const r=(errors,status=200)=>providerError({status},{errors});
 assert.equal(r({plan:'Free plans do not have access to this date, try from 2026-12-14 to 2026-12-16.'}),'provider_plan_restricted');
 assert.equal(r({rateLimit:'Too many requests. Your rate limit is 10 requests per minute.'}),'provider_rate_limited');
 assert.equal(r({},429),'provider_rate_limited');
 assert.equal(r({rateLimit:'Too many requests. You have exceeded the limit of requests per minute of your subscription.'}),'provider_rate_limited');
 assert.equal(r({requests:'You have reached the request limit for the day'}),'provider_quota_exhausted');
 assert.equal(r({token:'Error/Missing application key.'}),'provider_auth_failed');
});
test('a paid plan, read from the status endpoint, reopens backed-off jobs and raises the budget',async()=>{
 const env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k',PLAN_CHECK:'1'};
 env.BUCKET.items.set('football/control.json',{etag:'e0',value:JSON.stringify({day:'2026-12-15',plan:'Free',coachBlockedUntil:T('2026-12-20T00:00:00Z'),backfill:{cursor:'2026-12-05',blocked:{date:'2026-12-06',code:'provider_plan_restricted'}},gapDone:{'2026-12-07':'denied'}})});
 const api=provider(saturday('2026-12-16',0));let statusCalls=0;
 const fetcher=(u,t)=>{if(u.endsWith('/status')){statusCalls++;return Response.json({errors:[],response:{subscription:{plan:'Pro',active:true},requests:{current:3,limit_day:7500}}})}return api.fetcher(u,t)};
 const t=T('2026-12-16T09:00:00Z');await refresh(env,t,u=>fetcher(u,t));await refresh(env,t+5*M,u=>fetcher(u,t+5*M));
 const c=env.BUCKET.read('football/control.json');
 assert.equal(statusCalls,1,'status read at most every 6 hours');assert.equal(c.plan,'Pro');assert.equal(c.dailyLimit,7500);
 assert.equal(c.coachBlockedUntil,undefined);assert.equal(c.backfill.blocked,undefined);assert.notEqual(c.gapDone['2026-12-07'],'denied');
 const {limitOf}=await import('./planner.mjs');assert.equal(limitOf(c),270);assert.equal(limitOf({}),LIMIT);
});
test('a recovered result and the provider fixture for the same match count once',async()=>{
 const {replay}=await import('./live-elo.mjs');const clubs=(await import('./ratings.mjs')).default;
 const base={id:-1,archiveGap:true,date:'2026-12-13T15:00:00Z',status:'FT',league:{id:39,name:''},home:{id:null,name:'Arsenal'},away:{id:null,name:'Chelsea'},goals:{home:2,away:1},score:{extratime:{home:null,away:null}}};
 const r=replay([base,{...base,id:987654,date:'2026-12-13T16:30:00Z',home:{id:42,name:'Arsenal'},away:{id:49,name:'Chelsea'}}],clubs,'clubs');
 assert.equal(r.applied.length,1);assert.equal(r.skipped.filter(s=>s.reason==='duplicate').length,1);
});

test('archive-split seasons take spare requests first, once each, then spare work resumes',async()=>{
 const sched=[...saturday('2026-12-05',20)];
 const api=provider(sched),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k',ARCHIVE_SOURCE:'1'};
 const start=T('2026-12-16T00:00:00Z');await runDay(env,api,start,start+DAY);
 const {SOURCE_SEASONS}=await import('./archive-source.mjs'),n=SOURCE_SEASONS.length;
 const seasons=api.calls.filter(u=>SOURCE_SEASONS.some(([l,y])=>u.includes('fixtures?league='+l+'&season='+y)));
 assert.equal(seasons.length,n);assert.equal(new Set(seasons).size,n);
 const c=env.BUCKET.read('football/control.json');assert.equal(Object.keys(c.sourceDone).length,n);
 assert.ok(env.BUCKET.read('archive-source/262-2015.json').fixtures);
 assert.ok(api.calls.filter(u=>u.includes('coachs')).length>0,'spare work resumes');
});

test('season simulation inputs: fixtures and table once a day per followed league, R2 only',async()=>{
 const sched=[...saturday('2026-12-05',20)];
 const api=provider(sched),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k',SEASON_SIM:'1'};
 env.DB.db.prepare("INSERT INTO leagues(id,name,season,updated_at) VALUES(39,'Premier League',2026,0),(203,'Süper Lig',2026,0)").run();
 const start=T('2026-12-16T00:00:00Z');await runDay(env,api,start,start+DAY);
 const sim=api.calls.filter(u=>/(fixtures|standings)\?league=\d+&season=2026/.test(u));
 assert.ok(sim.length>=4);assert.equal(new Set(sim).size,sim.length,'each once');
 for(const l of [39,203])for(const w of ['fixtures','standings'])assert.ok(sim.some(u=>u.includes(w+'?league='+l+'&season=2026')),w+' '+l);
 assert.ok(env.BUCKET.read('sim-source/39.json').fixturesAt);assert.ok(env.BUCKET.read('sim-source/203.json').standingsAt);
 assert.ok(api.calls.filter(u=>u.includes('coachs')).length>0,'spare work resumes');
});
// 25 Dec 2026: a match from 23:00 UTC was fetched once at 00:30, still in play, and never again.
test('a match that ends after UTC midnight gets its result; one the provider never ends is rechecked and shown as unconfirmed',async()=>{
 const sched=[{id:1,date:'2026-12-20T23:00:00Z',league:322,home:1,away:2},{id:2,date:'2026-12-20T23:05:00Z',league:322,home:3,away:4}];
 const api=provider(sched),env={BUCKET:new Bucket(),DB:new D1(),API_FOOTBALL_KEY:'k'};
 await env.BUCKET.put('football/control.json',JSON.stringify({plan:'Pro',dailyLimit:7500}));
 // the provider freezes match 2 at 71 minutes
 const frozen=async(u,t)=>{const r=await (await api.fetcher(u,t)).json();r.response=(r.response||[]).filter(x=>!(u.includes('live=all')&&x.fixture?.id===2&&t>T('2026-12-21T00:20:00Z')));
  for(const x of r.response)if(x.fixture?.id===2&&t>T('2026-12-21T00:20:00Z'))x.fixture.status={short:'2H',elapsed:71};return Response.json(r)};
 const get=async()=>env.DB.db.prepare('SELECT id,status FROM fixtures ORDER BY id').all().map(r=>r.status);
 const start=T('2026-12-20T22:00:00Z');
 for(let t=start;t<T('2026-12-21T02:00:00Z');t+=5*M)await refresh(env,t,u=>frozen(u,t));
 assert.deepEqual(await get(),['FT','2H']);
 const before=api.calls.filter(u=>u.includes('date=2026-12-20')).length;
 for(let t=T('2026-12-21T02:00:00Z');t<T('2026-12-23T12:00:00Z');t+=5*M)await refresh(env,t,u=>frozen(u,t));
 const again=api.calls.filter(u=>u.includes('date=2026-12-20')).length-before;
 assert.ok(again>=4&&again<=20,'asked again '+again+' times');
 const res=await (await liveRoute(new Request('https://x/api/fixtures?date=2026-12-20'),env,{publicMode:true})).json();
 assert.deepEqual(res.fixtures.map(m=>m.status),['FT','UNC']);
});
