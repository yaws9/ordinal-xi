import test from 'node:test';import assert from 'node:assert/strict';
import {plan,MIN,H,WIDE_LIVE} from './planner.mjs';import {isoDay} from './db.mjs';
const now=Date.parse('2026-12-22T13:00:00Z'),day=isoDay(now);
const m=(league,status,kick,id=1)=>({id,league:{id:league},status,date:new Date(kick).toISOString()});
const future=Object.fromEntries([1,2,3,4,5,6,7].map(i=>[isoDay(now+i*24*H),now]));
const state=x=>({day,requests:34,dailyLimit:7500,todayDay:day,todayAt:now-30*MIN,yesterdayDay:day,future,othersDay:day,others:[],...x});
// 22 Dec 2026: matches in play outside the target competitions waited for the 3-hour rediscovery.
test('paid plan: any shown match in play is polled every 10 minutes',()=>{
 const p=plan(state({liveAt:now-WIDE_LIVE}),now,[m(9999,'2H',now-H)]);
 assert.equal(p.job.type,'live');assert.equal(p.job.wide,true);assert.ok(p.nextAttempt<=now+10*MIN);
});
test('between two wide polls the spare jobs still run',()=>assert.equal(plan(state({liveAt:now-5*MIN}),now,[m(9999,'2H',now-H)]).job.type,'spare'));
test('a target match keeps the 5-minute poll',()=>{const p=plan(state({liveAt:now-5*MIN}),now,[m(203,'2H',now-H)]);assert.equal(p.job.type,'live');assert.equal(p.job.wide,undefined)});
test('free plan: other matches never spend the live budget',()=>assert.notEqual(plan(state({dailyLimit:0,requests:10,liveAt:now-H}),now,[m(9999,'2H',now-H)]).job?.type,'live'));
test('budget nearly gone: wide polls stop first',()=>assert.notEqual(plan(state({requests:262,liveAt:now-H}),now,[m(9999,'2H',now-H)]).job?.type,'live'));
// The R2 day file does not hold these matches: only their kickoff times are known (state.others).
test('matches known only from the database are polled too',()=>{
 assert.equal(plan(state({others:[now-H],liveAt:now-WIDE_LIVE}),now,[]).job.type,'live');
 assert.notEqual(plan(state({others:[now-3*H],liveAt:now-WIDE_LIVE}),now,[]).job.type,'live');
});
test('without the day\'s kickoff list the schedule is fetched first',()=>assert.equal(plan(state({othersDay:null,others:undefined}),now,[]).job.type,'date'));
