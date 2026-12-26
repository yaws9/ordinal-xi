import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {CUP_HOME} from './live-elo.mjs';import {oneStoryPerClub,sameMatch} from '../../tools/daily-repeat.mjs';
const read=p=>readFileSync(new URL('../../web/'+p,import.meta.url),'utf8'),src=read('global.js');
const rules=new Function('atlasLocale',src.match(/const TIE_HOME=[\s\S]*?const localFigure=[^\n]*/)[0]+'\n'+src.match(/function wdl\([\s\S]*?\n}/)[0]+'\n'+src.match(/function pct100\([\s\S]*?\n}/)[0]+'\nreturn {homeAdvantage,pickWatch,localFigure,wdl}');
const R=rules('tr'),E=(a,b,h)=>1/(1+10**(-(a-b+h)/400));
// 26 Dec 2026: Arsenal - Barcelona gave 39% at home and 39% on neutral ground.
test('home advantage: own edge in one country, the model\'s 65 between two, 0 on neutral ground',()=>{
 assert.equal(R.homeAdvantage({neutral:false,cross:false,edge:71.4}),71.4);
 assert.equal(R.homeAdvantage({neutral:false,cross:true,edge:71.4}),CUP_HOME);assert.equal(R.homeAdvantage({nations:true}),65);
 for(const cross of [true,false])assert.equal(R.homeAdvantage({neutral:true,cross,edge:71.4}),0);
 const [w]=R.wdl(E(2079.8,2054.7,R.homeAdvantage({cross:true,edge:70})),.29),[n]=R.wdl(E(2079.8,2054.7,0),.29);assert.ok(w>n+5,`${w} at home, ${n} neutral`);
 assert.match(read('atlas.js'),/h=homeAdvantage\(/);
});
test('on neutral ground the order of the teams does not matter',()=>{
 for(const [a,b] of [[2079.8,2054.7],[1815,2008],[1500,1500],[1718,1540]]){const x=R.wdl(E(a,b,0),.29),y=R.wdl(E(b,a,0),.29).reverse();x.forEach((v,i)=>assert.ok(Math.abs(v-y[i])<=1,x+' / '+y));}
});
test('the match to watch: today first, then the week, then the month',()=>{
 const now=Date.parse('2026-12-26T12:00:00Z'),m=(d,index)=>({date:new Date(now+d*864e5).toISOString(),index});
 assert.equal(R.pickWatch([m(22,32.3),m(.2,4),m(.4,6),m(3,20)],now).m.index,6);assert.equal(R.pickWatch([m(22,32.3),m(3,20)],now).span,'week');
 assert.equal(R.pickWatch([m(22,32.3),m(-.1,50)],now).span,'month');assert.equal(R.pickWatch([m(40,32)],now),null);
});
test('figures of the Daily in the reader\'s format',()=>{assert.equal(R.localFigure('1,582.4'),'1.582,4');assert.equal(rules('en').localFigure('1,582.4'),'1,582.4')});
test('one story per club, and one story for one match',()=>{
 const h=(kind,id,clubs)=>({kind,id,clubs});
 assert.deepEqual(oneStoryPerClub([h('RISING','twe',['twe','fey']),h('DECLINING','fey'),h('RISING','atl'),h('OVERTAKE','atl'),h('TITLE RACE',null)]).map(x=>x.kind+x.id),['RISINGtwe','RISINGatl','TITLE RACEnull']);
 assert.ok(sameMatch({key:'k',d:11},{key:'k',d:-11},11.5,-11.5));assert.ok(!sameMatch({key:'k',d:11},{key:'j',d:-11},11.5,-11.5));assert.ok(!sameMatch({key:'k',d:5},{key:'k',d:-5},11.5,-5.5));
});
