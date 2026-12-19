import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './standalone.mjs';
import {refresh} from './live.mjs';
import {Bucket,D1,provider} from './test-helpers.mjs';
const env=(db=true)=>({BUCKET:new Bucket(),DB:db?new D1():undefined,API_FOOTBALL_KEY:'test',REFRESH_TOKEN:'s3cret'});
async function noProvider(fn){const orig=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('no')};try{await fn()}finally{globalThis.fetch=orig}return calls}
const get=(e,p)=>worker.fetch(new Request('https://x.test'+p),e);
test('visitor GETs never trigger a provider call',async()=>{
 const e=env();
 const calls=await noProvider(async()=>{
  for(const p of ['/api/fixtures','/api/fixtures?window=week','/api/db/status','/api/db/leagues','/api/db/search?q=ars','/api/db/day/2026-12-12'])assert.equal((await get(e,p)).status,200,p);
  assert.equal((await get(e,'/api/db/team/1')).status,404);assert.equal((await get(e,'/api/db/league/abc')).status,400);
  assert.equal((await worker.fetch(new Request('https://x.test/api/db/status',{method:'POST'}),e)).status,405);
 });
 assert.equal(calls,0);
});
test('refresh POST requires the operator token',async()=>{
 const e=env(),post=h=>worker.fetch(new Request('https://x.test/api/fixtures/refresh',{method:'POST',headers:h}),e);
 assert.equal((await post({})).status,401);assert.equal((await post({Authorization:'Bearer wrong'})).status,401);
 assert.equal((await worker.fetch(new Request('https://x.test/api/fixtures/refresh',{method:'POST',headers:{Authorization:'Bearer s3cret'}}),{BUCKET:new Bucket()})).status,401);
});
test('idle cron wakes are free',async()=>{
 const e=env(false),now=Date.parse('2026-12-12T03:00:00Z'),api=provider([{id:1,date:'2026-12-12T20:00:00Z',league:39,home:1,away:2}]);
 await refresh(e,now,u=>api.fetcher(u,now));// today's schedule
 for(let i=1;i<=15;i++)await refresh(e,now+i*5*60000,u=>api.fetcher(u,now));// Elo gap days, yesterday, 7 future dates
 const before=api.calls.length;
 const calls=await noProvider(async()=>{const pending=[];await worker.scheduled({scheduledTime:now+90*60000},e,{waitUntil:p=>pending.push(p)});await Promise.all(pending);});
 assert.equal(calls,0);assert.equal(api.calls.length,before);
});
test('database API serves league, team, search and status from stored fixtures',async()=>{
 const e=env(),now=Date.now(),day=new Date(now).toISOString().slice(0,10);
 const api=provider([{id:1,date:day+'T00:01:00Z',league:203,country:'Turkey',home:10,away:11,homeName:'Galatasaray',awayName:'Fenerbahçe'}]);
 await refresh(e,now,u=>api.fetcher(u,now));
 await noProvider(async()=>{
  const l=await (await get(e,'/api/db/league/203')).json();assert.equal(l.fixtures.length,1);assert.equal(l.league.country,'Turkey');
  const t=await (await get(e,'/api/db/team/11')).json();assert.equal(t.team.name,'Fenerbahçe');
  const s=await (await get(e,'/api/db/search?q=fener')).json();assert.equal(s.results[0].id,11);
  const st=await (await get(e,'/api/db/status')).json();assert.equal(st.counts.fixtures,1);assert.equal(st.requestsToday,1);
  const dir=await (await get(e,'/api/db/leagues')).json();assert.equal(dir.leagues[0].id,203);
 });
});
import {readableAddress} from './standalone.mjs';
test('old team addresses move to readable ones, keeping year and language',async()=>{
 const env={ASSETS:{fetch:async()=>new Response(JSON.stringify({clubs:{abc:'galatasaray'},nations:{n1:'turkey'}}))}};
 const r=await readableAddress(new Request('https://x.test/team/?type=clubs&id=abc&year=2020&lang=tr'),env);
 assert.equal(r.status,301);assert.equal(r.headers.get('location'),'https://x.test/teams/galatasaray/?year=2020&lang=tr');
 assert.equal((await readableAddress(new Request('https://x.test/team/?type=nations&id=n1'),env)).headers.get('location'),'https://x.test/nations/turkey/');
 assert.equal(await readableAddress(new Request('https://x.test/team/?type=clubs&id=zzz'),env),null);
 assert.equal(await readableAddress(new Request('https://x.test/live/'),env),null);
});
