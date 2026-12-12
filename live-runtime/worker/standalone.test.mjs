import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './standalone.mjs';
class Bucket{
 constructor(){this.items=new Map();this.seq=0;this.ops=0}
 async get(k){this.ops++;const o=this.items.get(k);return o?{etag:o.etag,json:async()=>JSON.parse(o.value)}:null}
 async put(k,value,options={}){this.ops++;const o=this.items.get(k),c=options.onlyIf;if(c?.etagMatches&&o?.etag!==c.etagMatches)return null;if(c?.etagDoesNotMatch==='*'&&o)return null;const next={value,etag:String(++this.seq)};this.items.set(k,next);return next}
}
const env=()=>({BUCKET:new Bucket(),API_FOOTBALL_KEY:'test',REFRESH_TOKEN:'s3cret'});
test('visitor GET never triggers a provider call',async()=>{
 const e=env();let calls=0;const orig=globalThis.fetch;globalThis.fetch=async()=>{calls++;throw new Error('no')};
 try{const r=await worker.fetch(new Request('https://x.test/api/fixtures'),e);assert.equal(r.status,200);assert.equal(calls,0);}
 finally{globalThis.fetch=orig}
});
test('refresh POST requires the operator token',async()=>{
 const e=env();
 assert.equal((await worker.fetch(new Request('https://x.test/api/fixtures/refresh',{method:'POST'}),e)).status,401);
 assert.equal((await worker.fetch(new Request('https://x.test/api/fixtures/refresh',{method:'POST',headers:{Authorization:'Bearer wrong'}}),e)).status,401);
 assert.equal((await worker.fetch(new Request('https://x.test/api/fixtures/refresh',{method:'POST',headers:{Authorization:'Bearer s3cret'}}),{BUCKET:new Bucket()})).status,401);
});
test('cron tick is free while nextAttempt is in the future',async()=>{
 const e=env();const now=Date.parse('2026-12-12T12:00:00Z');
 await e.BUCKET.put('football/control.json',JSON.stringify({schemaVersion:3,day:'2026-12-12',requests:5,nextAttempt:now+3600000}));
 await e.BUCKET.put('football/live-elo.json','{}');
 let calls=0;const orig=globalThis.fetch;globalThis.fetch=async()=>{calls++;throw new Error('no')};
 const pending=[];
 try{await worker.scheduled({scheduledTime:now},e,{waitUntil:p=>pending.push(p)});await Promise.all(pending);assert.equal(calls,0);}
 finally{globalThis.fetch=orig}
});
test('a busy match day refresh stays within the free subrequest budget',async()=>{
 const e=env();const now=Date.parse('2026-12-12T12:00:00Z');
 // 267 fixtures (the largest day seen), of which 20 are in predictable competitions.
 const fx=(id,league)=>({fixture:{id,date:'2026-12-12T18:00:00Z',status:{short:'NS',elapsed:null}},league:{id:league,name:'L',country:'C',season:2026},teams:{home:{id:id*2,name:'H'+id},away:{id:id*2+1,name:'A'+id}},goals:{home:null,away:null},score:{}});
 const day=[...Array.from({length:20},(_,i)=>fx(i+1,39)),...Array.from({length:247},(_,i)=>fx(1000+i,999))];
 const orig=globalThis.fetch;globalThis.fetch=async()=>Response.json({errors:[],response:day});
 const pending=[];const t=process.cpuUsage();
 try{await worker.scheduled({scheduledTime:now},e,{waitUntil:p=>pending.push(p)});await Promise.all(pending);}
 finally{globalThis.fetch=orig}
 const cpu=process.cpuUsage(t);console.log('R2 operations',e.BUCKET.ops,'cpu ms',((cpu.user+cpu.system)/1000).toFixed(1));
 // First tick fetches today + catch-up + one future date: 3 provider calls.
 assert.ok(e.BUCKET.ops<1000,'internal service subrequests');
});
test('pre-match prediction stays frozen when the fixture moves to another date',async()=>{
 const {refresh}=await import('./live.mjs');const clubs=(await import('./ratings.mjs')).default;
 const eng=clubs.rows.filter(r=>r[1]==='england');const e=env();
 const t0=Date.parse(clubs.date+'T00:00:00Z')+2*86400000;
 const d1=new Date(t0+86400000).toISOString().slice(0,10),d2=new Date(t0+2*86400000).toISOString().slice(0,10);
 const m=(date,st)=>({fixture:{id:77,date:date+'T18:00:00Z',status:{short:st,elapsed:null}},league:{id:39,name:'Premier League',country:'England',season:2026},teams:{home:{id:1,name:eng[0][0]},away:{id:2,name:eng[1][0]}},goals:{home:null,away:null},score:{}});
 // First sighting before kickoff on d1 creates the estimate.
 await refresh(e,t0,async u=>Response.json({errors:[],response:u.includes(d1)?[m(d1,'NS')]:[]}));
 const idx=JSON.parse(e.BUCKET.items.get('football/predictions-index.json').value);
 assert.ok(idx[77],'estimate frozen');
 // Postponed to d2 and later seen live: the original estimate is reused, never recomputed.
 const later=Date.parse(d2+'T18:30:00Z');
 await refresh(e,later,async u=>Response.json({errors:[],response:u.includes(d2)?[m(d2,'1H')]:[]}));
 const day=JSON.parse(e.BUCKET.items.get('football/days/'+d2+'.json').value);
 assert.deepEqual(day.fixtures[0].prediction,idx[77]);
});
