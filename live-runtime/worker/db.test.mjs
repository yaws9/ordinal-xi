import test from 'node:test';
import assert from 'node:assert/strict';
import {D1,provider} from './test-helpers.mjs';
import {rows,store,storeCoaches,coachDue,dayFixtures,league,team,search,table} from './db.mjs';
const now=Date.parse('2026-12-12T20:00:00Z');
const sched=[{id:1,date:'2026-12-12T15:00:00Z',league:203,country:'Turkey',home:10,away:11,homeName:'Fenerbahçe',awayName:'Beşiktaş',goals:3},
 {id:2,date:'2026-12-12T17:00:00Z',league:203,country:'Turkey',home:11,away:12,homeName:'Beşiktaş',awayName:'Galatasaray'},
 {id:3,date:'2026-12-12T12:00:00Z',league:98,country:'Japan',home:30,away:31}];
const day=async t=>(await (await provider(sched).fetcher('https://x/fixtures?date=2026-12-12',t)).json()).response;
test('every worldwide fixture, team and league is stored once',async()=>{
 const db=new D1(),r=await store(db,rows(await day(now),now));
 assert.deepEqual(r.added,{fixtures:3,teams:5,leagues:2});
 assert.equal(db.count('fixtures'),3);assert.equal(db.count('teams'),5);
 const f=db.db.prepare('SELECT * FROM fixtures WHERE id=1').get();
 assert.equal(f.status,'FT');assert.equal(f.home_goals,3);assert.equal(f.venue,'Ground 1');assert.equal(f.round,'Round 1');
 assert.equal(db.db.prepare('SELECT country FROM teams WHERE id=10').get().country,'Turkey');
});
test('unchanged rows cost no writes; changed rows are rewritten',async()=>{
 const db=new D1();await store(db,rows(await day(now-6*3600000),now));
 const same=await store(db,rows(await day(now-6*3600000),now+1));assert.equal(same.written,0);
 const later=await store(db,rows(await day(now),now+2));assert.equal(later.written,2);assert.deepEqual(later.added,{fixtures:0,teams:0,leagues:0});
});
test('a large worldwide day is a fixed number of statements',async()=>{
 const big=Array.from({length:1500},(_,i)=>({id:100+i,date:'2026-12-12T12:00:00Z',league:500+(i%300),home:10000+2*i,away:10001+2*i}));
 const db=new D1(),src=(await (await provider(big).fetcher('https://x/fixtures?date=2026-12-12',now)).json()).response;
 const before=db.queries;await store(db,rows(src,now));
 assert.equal(db.queries-before,6);assert.equal(db.count('fixtures'),1500);
});
test('search is accent-insensitive and prefix based',async()=>{
 const db=new D1();await store(db,rows(await day(now),now));
 const hits=await search(db,'fenerbahce');assert.equal(hits[0].name,'Fenerbahçe');assert.equal(hits[0].kind,'team');
 assert.equal((await search(db,'besik'))[0].id,11);
 assert.ok((await search(db,'league 20')).some(h=>h.kind==='league'&&h.id===203));
 assert.deepEqual(await search(db,'"'),[]);
});
test('league view returns seasons, fixtures and a results table',async()=>{
 const db=new D1();await store(db,rows(await day(now),now));
 const l=await league(db,203);assert.equal(l.season,2026);assert.equal(l.fixtures.length,2);
 assert.equal(l.table[0].team.name,'Fenerbahçe');assert.equal(l.table[0].points,3);
 assert.equal(await league(db,1),null);
});
test('team view splits results and fixtures and lists coaches',async()=>{
 const db=new D1();await store(db,rows(await day(now-3*3600000),now));
 await storeCoaches(db,11,[{id:5,name:'S. Coach',nationality:'Turkey',career:[{team:{id:11,name:'Beşiktaş'},start:'2025-06-01',end:null},{team:{id:7,name:'Other'},start:'2020-01-01',end:'2025-05-01'}]}],now);
 const t=await team(db,11,now-3*3600000);
 assert.equal(t.team.name,'Beşiktaş');assert.equal(t.recent.length+t.upcoming.length,2);assert.equal(t.currentCoachId,5);
 assert.equal(t.coaches[0].name,'S. Coach');
});
test('coach queue covers target-competition teams and skips recently checked ones',async()=>{
 const db=new D1();await store(db,rows(await day(now),now));
 const first=await coachDue(db,new Set([203]),now);assert.ok([10,11,12].includes(first));
 for(const id of [10,11,12])await storeCoaches(db,id,[],now);
 assert.equal(await coachDue(db,new Set([203]),now),null);
 assert.ok(await coachDue(db,new Set([203]),now+8*86400000));
});
test('results table ignores unfinished matches',()=>{
 const m=(h,a,hg,ag,st)=>({date:'2026-01-01',status:st,home:{id:h,name:'T'+h},away:{id:a,name:'T'+a},goals:{home:hg,away:ag}});
 const t=table([m(1,2,2,0,'FT'),m(2,1,1,1,'FT'),m(1,2,5,0,'2H')]);
 assert.equal(t[0].team.id,1);assert.equal(t[0].points,4);assert.equal(t[0].played,2);assert.deepEqual(t[0].form,['W','D']);
});
test('day view keeps the site fixture shape',async()=>{
 const db=new D1();await store(db,rows(await day(now),now));
 const d=await dayFixtures(db,'2026-12-12');assert.equal(d.fixtures.length,3);
 const f=d.fixtures.find(x=>x.id===1);assert.equal(f.home.name,'Fenerbahçe');assert.equal(f.league.country,'Turkey');assert.equal(f.goals.home,3);
});

import {settleCoachSpells} from './db.mjs';
test('coach spells: one current coach, open spells end where the next begins', () => {
 const rows=[{id:1,name:'Hami',start:'2016-01-01',end:null},{id:2,name:'Hüseyin',start:'2020-01-01',end:null},{id:3,name:'Fatih',start:'2025-03-01',end:null},{id:4,name:'Thomas',start:'2026-10-01',end:null}];
 const s=settleCoachSpells(rows,4);
 assert.deepEqual(s.filter(c=>c.current).map(c=>c.name),['Thomas']);
 assert.equal(s.find(c=>c.name==='Fatih').end,'2026-10-01');assert.equal(s.find(c=>c.name==='Fatih').endInferred,true);
 assert.equal(s.find(c=>c.name==='Hami').end,'2020-01-01');
 const t=settleCoachSpells([{id:9,start:'2025-08-01',end:null},{id:8,start:'2017-09-01',end:null}],7);
 assert.equal(t.some(c=>c.current),false);assert.equal(t[0].endUnknown,true);assert.equal(t[1].end,'2025-08-01');
 { const r=settleCoachSpells([{id:1,start:'2020-01-01',end:'2021-06-01'},{id:2,start:'2021-01-01',end:null}],2).find(c=>c.id===1); assert.equal(r.end,'2021-01-01'); assert.equal(r.endInferred,true); assert.equal(r.providerEnd,'2021-06-01'); }
});
