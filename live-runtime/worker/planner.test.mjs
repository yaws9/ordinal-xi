import test from 'node:test';import assert from 'node:assert/strict';
import {plan,settled,MIN,H,WIDE_LIVE} from './planner.mjs';import {isoDay} from './db.mjs';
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
// 25 Dec 2026: two matches the provider left in play (71' and 84') stayed "live" for days and were never asked again.
test('a match in play four hours after kickoff is shown as unconfirmed, its score untouched',()=>{
 const x={...m(322,'2H',now-5*H),goals:{home:1,away:0}};
 assert.equal(settled(x,now).status,'UNC');assert.deepEqual(settled(x,now).goals,{home:1,away:0});
 assert.equal(settled(m(322,'2H',now-2*H),now).status,'2H');assert.equal(settled(m(322,'FT',now-50*H),now).status,'FT');assert.equal(settled(m(322,'SUSP',now-5*H),now).status,'SUSP');
});
test('the day of such a match is asked for again, at most four times, six hours apart',()=>{
 const d='2026-12-19',job=x=>plan(state({overdue:[d],...x}),now,[]).job;
 assert.deepEqual(job({}),{type:'date',date:d,reason:'overdue'});
 assert.equal(job({overdueTries:{[d]:{n:1,at:now-H}}}).type,'spare');
 assert.equal(job({overdueTries:{[d]:{n:1,at:now-7*H}}}).reason,'overdue');
 assert.equal(job({overdueTries:{[d]:{n:4,at:now-90*H}}}).type,'spare');
});
