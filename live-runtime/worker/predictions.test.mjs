import test from 'node:test';
import assert from 'node:assert/strict';
import {prediction} from './predictions.mjs';
const now=Date.parse('2026-12-08T12:00:00Z');
const data={date:'2026-12-06',drawRate:.26,rows:[['Arsenal FC','england',1800,0,0,65,'a'],['Chelsea','england',1800,0,0,65,'b']]};
const fixture={date:'2026-12-08T20:00:00Z',status:'NS',league:{id:39},home:{name:'Arsenal'},away:{name:'Chelsea'}};
test('domestic advantage and neutral international assumption follow archive model',()=>{
 const p=prediction(fixture,now,data);assert.ok(p.expectedHome>.5);assert.equal(p.homeId,'a');
 const cup=prediction({...fixture,league:{id:2}},now,data);assert.equal(cup.expectedHome,.5);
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
