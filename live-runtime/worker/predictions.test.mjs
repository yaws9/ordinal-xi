import test from 'node:test';
import assert from 'node:assert/strict';
import {prediction} from './predictions.mjs';
const now=Date.parse('2026-12-08T12:00:00Z');
const data={date:'2026-12-06',drawRate:.26,rows:[['Arsenal FC','england',1800,0,0,65,'a'],['Chelsea','england',1800,0,0,65,'b']]};
const fixture={date:'2026-12-08T20:00:00Z',status:'NS',league:{id:39},home:{name:'Arsenal'},away:{name:'Chelsea'}};
test('domestic advantage per club, the standard edge in European cups, none on neutral ground',()=>{
 const p=prediction(fixture,now,data);assert.ok(p.expectedHome>.5);assert.equal(p.homeId,'a');
 const cup=prediction({...fixture,league:{id:2}},now,data);assert.equal(cup.homeAdvantage,65);assert.ok(cup.expectedHome>.5);
 assert.equal(prediction({...fixture,league:{id:2},neutral:true},now,data).expectedHome,.5);
 const draw=4*p.drawRate*p.expectedHome*(1-p.expectedHome);assert.ok(p.expectedHome-draw/2>=0);assert.ok(1-p.expectedHome-draw/2>=0);
});
test('missing, ambiguous, stale and post-kickoff inputs never fabricate estimates',()=>{
 assert.equal(prediction({...fixture,status:'1H'},now,data),null);
 assert.equal(prediction(fixture,Date.parse(fixture.date),data),null);
 assert.equal(prediction(fixture,now,{...data,date:'2026-12-09'}),null);
 assert.equal(prediction(fixture,now,{...data,date:'2026-01-01'}),null);
 assert.equal(prediction(fixture,now,{...data,rows:[...data.rows,data.rows[0]]}),null);
 assert.equal(prediction({...fixture,away:{name:'Unknown'}},now,data),null);
});
test('estimates follow the live table and freeze at kickoff',async()=>{
 const {ratingTable}=await import('./predictions.mjs');
 const live={updatedAt:'2026-12-08T10:00:00Z',clubs:{through:'2026-12-07',baselineDate:'2026-12-01',rows:[['Arsenal FC','england',1900,0,0,65,'a'],['Chelsea','england',1700,0,0,65,'b']]}};
 const t=ratingTable(live);assert.equal(t.source,'live');assert.equal(t.date,'2026-12-07');
 const p=prediction(fixture,now,t);assert.equal(p.homeElo,1900);assert.equal(p.ratedAt,'2026-12-08T10:00:00Z');assert.equal(p.model,'ordinal-live-v3');
 assert.equal(prediction({...fixture,status:'1H'},Date.parse(fixture.date)+60000,t),null);
 const f=prediction({...fixture,status:'1H'},Date.parse(fixture.date)+60000,t,{atKickoff:true});assert.ok(f.frozen);assert.equal(f.homeElo,1900);
 assert.equal(ratingTable(null).source,'archive');
});
test('provider names resolve through the shared live-Elo aliases',()=>{
 const data={date:'2026-12-06',drawRate:.26,rows:[['İstanbul Başakşehir','turkey',1700,0,0,60,'x'],['BB Erzurumspor','turkey',1620,0,0,60,'y']]};
 const p=prediction({date:'2026-12-08T17:00:00Z',status:'NS',league:{id:203},home:{name:'Basaksehir'},away:{name:'Erzurumspor FK'}},now,data);
 assert.ok(p&&p.homeId==='x'&&p.awayId==='y');
});
