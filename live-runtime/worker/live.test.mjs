import test from 'node:test';
import assert from 'node:assert/strict';
import {refresh,INTERVAL,liveRoute} from './live.mjs';
class Bucket{
 constructor(){this.items=new Map();this.seq=0}
 async get(k){const o=this.items.get(k);return o?{etag:o.etag,json:async()=>JSON.parse(o.value)}:null}
 async put(k,value,options={}){const o=this.items.get(k),c=options.onlyIf;if(c?.etagMatches&&o?.etag!==c.etagMatches)return null;if(c?.etagDoesNotMatch==='*'&&o)return null;const next={value,etag:String(++this.seq)};this.items.set(k,next);return next}
}
const now=Date.parse('2026-12-05T12:00:00Z');
const fixture={fixture:{id:1,date:'2026-12-05T12:00:00Z',status:{short:'1H',elapsed:15}},league:{id:2,name:'Champions League',country:'World',season:2026},teams:{home:{id:1,name:'A'},away:{id:2,name:'B'}},goals:{home:1,away:0},score:{}};
const response=()=>Response.json({errors:[],response:[fixture]});
test('concurrent visitors share one refresh, then cache across requests',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};let calls=0;const f=async()=>{calls++;return response()};
 await Promise.all(Array.from({length:12},()=>refresh(env,now,f)));assert.equal(calls,3); // today + one catch-up day + one future date
 await refresh(env,now+1000,f);assert.equal(calls,3);
 await refresh(env,now+INTERVAL,f);assert.equal(calls,5);
 assert.equal((await (await env.BUCKET.get('football/control.json')).json()).requests,5);
});
test('provider failures retain saved scores, throttle retries',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};await refresh(env,now,async()=>response());
 let n=0;const fail=async()=>{n++;return Response.json({errors:{requests:'quota'}},{status:429})};
 const result=await refresh(env,now+INTERVAL,fail);assert.equal(result.error,'provider_quota_exhausted');
 await refresh(env,now+INTERVAL*2,fail);assert.equal(n,1);
 assert.equal((await (await env.BUCKET.get('football/latest.json')).json()).fixtures[0].goals.home,1);
});
test('empty successful feed replaces finished old live records',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};await refresh(env,now,async()=>response());
 await refresh(env,now+INTERVAL,async()=>Response.json({errors:[],response:[]}));
 assert.deepEqual((await (await env.BUCKET.get('football/latest.json')).json()).fixtures,[]);
});
test('daily budget guards upstream and resets on UTC day boundary',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};await env.BUCKET.put('football/control.json',JSON.stringify({day:'2026-12-05',requests:88}));let calls=0;
 await refresh(env,now,async()=>{calls++;return response()});assert.equal(calls,0);
 await refresh(env,now+86400000,async()=>{calls++;return response()});assert.equal(calls,3);
});
test('missing secret fails closed and refresh needs POST',async()=>{
 assert.equal((await refresh({BUCKET:new Bucket()},now)).error,'feed_not_configured');
 const r=await liveRoute(new Request('https://example.test/api/fixtures/refresh'),{});assert.equal(r.status,405);
});

test('optional future warming cannot consume the live-score reserve',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};
 await env.BUCKET.put('football/control.json',JSON.stringify({day:'2026-12-05',requests:87,backfillAt:now}));
 let calls=0;await refresh(env,now,async()=>{calls++;return response()});
 assert.equal(calls,1);assert.equal((await (await env.BUCKET.get('football/control.json')).json()).requests,88);
});
test('invalid dates and wrong methods do not consume provider requests',async()=>{
 for(const [path,method,status] of [['/api/fixtures?date=2026-02-30','GET',400],['/api/fixtures','POST',405]]){
  const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};
  assert.equal((await liveRoute(new Request('https://example.test'+path,{method}),env)).status,status);
  assert.equal(await env.BUCKET.get('football/control.json'),null);
 }
});

test('pre-kickoff estimates survive score updates and date changes',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'}, t=Date.parse('2026-12-08T12:00:00Z');
 const m=structuredClone(fixture);m.fixture.date='2026-12-08T20:00:00Z';m.fixture.status.short='NS';m.teams.home.name='Arsenal';m.teams.away.name='Chelsea';m.league.id=39;
 await refresh(env,t,async()=>Response.json({errors:[],response:[m]}));
 const saved=(await (await env.BUCKET.get('football/latest.json')).json()).fixtures[0].prediction;
 assert.ok(saved);m.fixture.status.short='FT';m.goals.home=3;m.fixture.date='2026-12-09T20:00:00Z';
 await refresh(env,t+86400000,async()=>Response.json({errors:[],response:[m]}));
 const next=(await (await env.BUCKET.get('football/latest.json')).json()).fixtures[0];
 assert.deepEqual(next.prediction,saved);assert.equal(next.goals.home,3);
});

test('failed optional date does not report a successful current feed as failed',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};
 const result=await refresh(env,now,async url=>url.endsWith('2026-12-05')?response():Response.json({errors:{plan:'Subscription does not allow this season'}}));
 assert.equal(result.error,null);assert.equal(result.updated,1);assert.equal(result.warnings.length,2);
 const state=await (await env.BUCKET.get('football/control.json')).json();
 assert.equal(state.requests,3);assert.equal(state.lastSuccess,now);assert.equal(state.warnings[0].code,'provider_plan_restricted');
});
test('successful retry clears previous provider errors',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};
 await refresh(env,now,async()=>{throw new Error('offline')});
 const r=await refresh(env,now+INTERVAL,async()=>response());assert.equal(r.error,null);
});
test('selected recent missing date is fetched before optional discovery',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};const urls=[];
 await refresh(env,now,async url=>{urls.push(url);return response()},'2026-12-03');
 assert.ok(urls[1].endsWith('2026-12-03'));assert.ok(await env.BUCKET.get('football/days/2026-12-03.json'));
});
test('successful final quota response is retained; HTTP 200 quota errors are classified',async()=>{
 const env={BUCKET:new Bucket(),API_FOOTBALL_KEY:'test'};
 const r=await refresh(env,now,async()=>Response.json({errors:{requests:'You have reached the request limit for the day'}}));
 assert.equal(r.error,'provider_quota_exhausted');
});
