import test from 'node:test';import assert from 'node:assert/strict';
import {nextRefresh} from './cadence.mjs';import {replay} from './live-elo.mjs';
const now=Date.parse('2026-12-08T12:00:00Z');
const match={id:1,date:'2026-12-08T12:00:00Z',league:{id:39},status:'FT',home:{name:'A'},away:{name:'B'},goals:{home:1,away:0}};
const base={date:'2026-12-06',rows:[['A','england',1500,0,10,65,'a'],['B','england',1500,0,10,65,'b']]};
test('busy games get 15 minutes',()=>assert.equal(nextRefresh(Array.from({length:5},()=>({...match,status:'1H'})),now,0)-now,900000));
test('quiet days rediscover fixtures hourly',()=>assert.equal(nextRefresh([],now,0),now+3600000));
test('budget exhaustion waits until reset',()=>assert.equal(nextRefresh([{...match,status:'1H'}],now,88),Date.parse('2026-12-09')));
test('replay deduplicates and corrects from baseline',()=>{
 const once=replay([match],base,'clubs'),twice=replay([match,match],base,'clubs');assert.deepEqual(once,twice);
 const corrected=replay([match,{...match,goals:{home:0,away:2}}],base,'clubs');assert.ok(corrected.rows.find(r=>r[6]==='a')[2]<1500);assert.equal(base.rows[0][2],1500);
});
test('in-progress and old games never affect Elo',()=>assert.equal(replay([{...match,status:'1H'},{...match,date:'2026-12-06T12:00:00Z'}],base,'clubs').applied.length,0));
test('unknown national venue is held',()=>assert.equal(replay([{...match,league:{id:1}}],base,'nations').skipped[0].reason,'neutral_venue_unknown'));

import {reconcile} from './reconcile.mjs';
test('permanent equality requires match proof and same cutoff',()=>{
 const previous={baselineDate:'2026-12-06',through:'2026-12-08',rows:[['A','england',1501.04,0,0,65,'a']],applied:[{id:1,fingerprint:'proof'}]};
 const permanent={date:'2026-12-08',rows:[['A','england',1501,0,0,65,'a']],matches:['proof']};
 assert.equal(reconcile(previous,permanent).cleanupEligible,true);
 assert.equal(reconcile(previous,{...permanent,matches:[]}).cleanupEligible,false);
 assert.equal(reconcile(previous,{...permanent,date:'2026-12-09'}).cleanupEligible,false);
 assert.equal(reconcile(previous,{...permanent,rows:[['A','england',1502,0,0,65,'a']]}).status,'review_required');
});

 test('Asian club competition is never replayed as national teams',()=>{
 assert.equal(replay([{...match,league:{id:17,name:'AFC Champions League Elite'}}],base,'nations').skipped.length,0);
 });
 test('provider Italian club names map to verified archive aliases',()=>{
 const italian={date:'2026-12-06',rows:[['Acf Fiorentina','italy',1500,0,0,65,'f'],['Sassuolo Calcio','italy',1500,0,0,65,'s']]};
 const result=replay([{...match,league:{id:135},home:{name:'Fiorentina'},away:{name:'Sassuolo'}}],italian,'clubs');
 assert.equal(result.applied.length,1);assert.equal(result.skipped.length,0);
 });
