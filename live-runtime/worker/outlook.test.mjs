import test from 'node:test';import assert from 'node:assert/strict';
import {prepare,seedOf,play,share,exact} from '../../web/sim-engine.mjs';import {outlook,measuresOf} from '../../tools/outlook.mjs';
const teams=[[1,30,1800],[2,28,1790],[3,20,1600],[4,10,1500],[5,8,1450],[6,7,1440]].map(([providerId,points,elo])=>({providerId,points,elo,gd:0,home:65}));
const pairs=[[1,2],[3,4],[5,6],[2,3],[4,5],[6,1],[1,3],[2,5],[4,6]],now=Date.parse('2026-12-26T12:00:00Z');
const fixtures=pairs.map(([home,away],k)=>({k,home,away,date:new Date(now+(1+7*Math.floor(k/3))*864e5).toISOString()}));
const zones=[{label:'Promotion - Champions League (League phase)',ranks:[1]},{label:'Promotion - Europa League (Qualification)',ranks:[2,3]},{label:'Relegation - 1. Lig',ranks:[6]}];
const prep=prepare(teams,pairs),run=fixed=>play(prep,{runs:4000,fixed,drawRate:.29,seed:seedOf(1,pairs)}),base=run({}),odds=new Map([0,1,2,3,4,5].map(k=>[k,[1,.5,0].map(r=>run({[k]:r}))]));
const clubs=teams.map(t=>({i:prep.at.get(t.providerId),pid:t.providerId}));
const history=[{date:'2026-12-18',title:{1:.5}},{date:'2026-12-25',title:{1:.6}}],o=outlook({base,odds,clubs,fixtures,zones,history,now});
test('each club gets the measure that matters to it, and a win never hurts',()=>{
 assert.equal(o[1].key,'title');assert.equal(o[6].key,'relegation');assert.equal(o[3].key,'europe');
 assert.ok(o[1].next.win>o[1].next.draw&&o[1].next.draw>o[1].next.loss);assert.ok(o[6].next.win<o[6].next.loss);
});
test('the figures are those of the same scenario on the simulation page',()=>{
 const i=prep.at.get(6);assert.equal(o[6].next.win,exact(share(run({2:0}),i,[6])));assert.equal(o[6].now,exact(share(base,i,[6])));
 assert.deepEqual([o[1].next.home,o[1].next.away],[1,2]);
});
test('helpful results are other clubs\' matches, before or around the next one, and they do help',()=>{
 for(const [pid,x] of Object.entries(o))for(const h of x.helps){assert.ok(h.home!=pid&&h.away!=pid);assert.ok(Date.parse(h.date)<=Date.parse(x.next.date)+3*864e5);assert.ok(x.key==='relegation'?h.p<x.now:h.p>x.now)}
 assert.ok(Object.values(o).some(x=>x.helps.length));
});
test('a week ago is a stored figure or nothing, never a guess',()=>{assert.deepEqual(o[1].was,{date:'2026-12-18',p:.5});assert.equal(o[6].was,null)});
test('a league that splits is measured by its groups',()=>{assert.deepEqual(measuresOf([{label:'Promotion - Super League (Championship Group)',ranks:[1,2,3,4]},{label:'Super League (Relegation Group)',ranks:[9,10]}]).map(m=>m.key),['title','top-group','relegation-group']);
 assert.deepEqual(measuresOf([{label:'Promotion - Europa League (Qualification)',ranks:[3]},{label:'Promotion - Eredivisie (Conference League - Play Offs)',ranks:[4,5,6,7]}]).map(m=>[m.key,m.ranks]),[['title',[1]],['europe-direct',[3]]]);
});
