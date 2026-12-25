import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {shownPct,matchStakes,titleAfter,exact,share,zoneGroups} from '../../web/sim-engine.mjs';
const src=readFileSync(new URL('../../web/global.js',import.meta.url),'utf8');
const rule=new Function(src.match(/const show1=[\s\S]*?const diff1=[^\n]*/)[0]+'\nreturn {show1,showPct,diff1}')();
// A season file: club i finishes 1st in `wins[i]` of the runs, everyone else after it.
const season=(wins)=>{const n=wins.length,runs=wins.reduce((a,b)=>a+b),place=new Uint8Array(runs*n);let r=0;wins.forEach((w,c)=>{for(let k=0;k<w;k++,r++)for(let i=0;i<n;i++)place[r*n+i]=i===c?1:i<c?i+2:i+1});return {place,runs,n}};
// 25 Dec 2026: 13,689 of 20,000 runs is 0.68445; published as 0.6845 the page showed 68.5% and the scenario 68.4%.
test('the published key-match chance shows the same figure as the visitor\'s scenario',()=>{
 const s=season([13689,6311]);assert.equal(titleAfter([s],[0])[0][0],0.68445);
 assert.equal(rule.showPct(titleAfter([s],[0])[0][0]),rule.showPct(share(s,0,[1])));assert.equal(rule.showPct(share(s,0,[1])),68.4);
});
test('where the only Champions League place is first place, the match is about the title',()=>{
 for(const a of [13689,13691,15158,17053]){const hw=season([a,20000-a]),aw=season([10323,9677]);
  const z=zoneGroups([{label:'Champions League (League phase)',ranks:[1]},{label:'Champions League (Qualification)',ranks:[2]}]);
  const r=matchStakes(hw,aw,z);assert.equal(r.top.zone,'title');assert.equal(r.zone,'title');assert.equal(r.top.swing,exact(r.top.ifHomeWin-r.top.ifAwayWin));}
});
test('a change is the difference of the two numbers shown',()=>{
 assert.equal(rule.diff1(rule.showPct(.25349),rule.showPct(.24651)),-.6);assert.equal(rule.diff1(25.3,24.7),-.6);assert.equal(rule.diff1(null,1),null);
});
// 26 Dec 2026: one Daily story said 56.6% where its table said 56.7%.
test('the Daily rounds a probability as the pages do',()=>{for(let k=0;k<=20000;k++)assert.equal(shownPct(k/20000),rule.showPct(k/20000));assert.equal(shownPct(.5665),56.7)});
