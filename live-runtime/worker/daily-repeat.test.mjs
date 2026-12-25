import test from 'node:test';import assert from 'node:assert/strict';
import {splitRepeats} from '../../tools/daily-repeat.mjs';
const rec=(v,x={})=>({kind:'RECORD',id:'koc',href:'/team/?id=koc',figure:{value:v},title:{en:'The strongest Kocaelispor'},...x});
// 22-25 Dec 2026: the same Kocaelispor record was the lead of four editions.
test('a story told the day before is not a headline again; it continues, with the day it was first told',()=>{
 const eds=[{date:'2026-12-24',allHeadlines:[rec('1,571.3')]},{date:'2026-12-23',allHeadlines:[rec('1,571.3')]},{date:'2026-12-22',allHeadlines:[rec('1,571.3')]}];
 const r=splitRepeats([rec('1,571.3')],eds);assert.equal(r.fresh.length,0);assert.equal(r.continuing[0].since,'2026-12-22');
 const next=splitRepeats([rec('1,571.3')],[{date:'2026-12-25',allHeadlines:[],continuing:r.continuing}]);assert.equal(next.continuing[0].since,'2026-12-22');
});
test('a new record, another upset or another club is news',()=>{
 assert.equal(splitRepeats([rec('1,575.0')],[{date:'2026-12-24',allHeadlines:[rec('1,571.3')]}]).fresh.length,1);
 assert.equal(splitRepeats([rec('1,575.0')],[{date:'2026-12-24',continuing:[rec('1,571.3',{since:'2026-12-20'})]}]).fresh.length,1);
 const up=f=>({kind:'UPSET',id:'a',figure:{value:'13%',fixture:f}});assert.equal(splitRepeats([up(2)],[{date:'d',allHeadlines:[up(1)]}]).fresh.length,1);assert.equal(splitRepeats([up(1)],[{date:'d',allHeadlines:[up(1)]}]).fresh.length,0);
 assert.equal(splitRepeats([rec('1,571.3',{id:'bes'})],[{date:'d',allHeadlines:[rec('1,571.3')]}]).fresh.length,1);
});
