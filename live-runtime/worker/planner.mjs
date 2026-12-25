// Quota planner. The cron wakes every 5 minutes; each wake runs at most ONE provider
// job, so CPU per invocation stays bounded. Priority order:
//   1. today's schedule (first call of the UTC day, and after matches finish)
//   2. live target matches: the remaining budget is spread over the remaining
//      in-play time, never more often than every 5 minutes
//      On a paid plan every other match shown on the live page is polled every 10 minutes while in
//      play (22 Dec 2026: with no target match on, scores stood still for up to 3 hours while the page
//      listed them as live; 34 of 270 requests had been used). The wakes in between do jobs 3 and 4.
//   3. today's rediscovery every 3 hours, yesterday's late corrections once a day,
//      the next 7 days' schedule every 48 hours
//      missing days between the archive baseline and yesterday (Elo needs them)
//   4. spare requests only (would otherwise expire at UTC midnight): coach records
//      for the target competitions, then historical dates going backwards
import {relevant} from './cadence.mjs';
import {isoDay} from './db.mjs';
export const LIMIT=88,RESERVE=3,MAX_JOBS=270,MIN=60000,H=3600000,DAY=86400000;
export const WIDE_LIVE=10*MIN;   // paid plan: how often the other shown matches in play are polled
export const LIVE_MIN=5*MIN,DISCOVERY=3*H,FUTURE_DAYS=7,FUTURE_STALE=48*H,MATCH=130*MIN,STALL=4*H;
export const INPLAY=new Set(['1H','HT','2H','ET','BT','P','INT','LIVE','SUSP']);
const PENDING=new Set(['NS','TBD']);
const kick=m=>Date.parse(m.date);
// The provider sometimes stops updating a match (review 25 Dec 2026: two matches stood "in play" at 71' and 84'
// for days). Four hours after kickoff such a match is no longer live: readers get the status UNC ("status
// unconfirmed") with the last score received, never a guessed result, and its day is asked for again.
export const OVERDUE_SCAN=2*H,OVERDUE_CHECK=6*H,OVERDUE_DAYS=14,OVERDUE_TRIES=4;
// A match that starts late in the UTC day ends after midnight: yesterday is asked again until none is in play.
export const YESTERDAY_AGAIN=15*MIN,YESTERDAY_OPEN=5*H;
export const overdue=(m,now)=>INPLAY.has(m.status)&&m.status!=='SUSP'&&kick(m)<=now-STALL;
export const settled=(m,now)=>overdue(m,now)?{...m,status:'UNC'}:m;
export const inPlay=(m,now)=>INPLAY.has(m.status)||(PENDING.has(m.status)&&kick(m)<=now&&kick(m)>now-STALL);
// Milliseconds between now and UTC midnight during which a target match is expected in play.
export function liveLeft(fixtures,now){
 const midnight=(Math.floor(now/DAY)+1)*DAY,spans=[];
 for(const m of fixtures.filter(relevant)){
  const k=kick(m);
  if(INPLAY.has(m.status))spans.push([now,Math.max(k+MATCH,now+15*MIN)]);
  else if(PENDING.has(m.status)&&k+MATCH>now&&k>now-STALL)spans.push([Math.max(now,k),k+MATCH]);
 }
 spans.sort((a,b)=>a[0]-b[0]);let total=0,end=now;
 for(const [a,b] of spans){const s=Math.max(a,end),e=Math.min(b,midnight);if(e>s){total+=e-s;end=e}}
 return total;
}
// Daily request budget: the plan's own daily limit when the provider reported it (PLAN_CHECK),
// less a safety margin, capped by what one job per 5-minute wake can use; the free plan otherwise.
export function limitOf(state){const d=state?.dailyLimit;return d>100?Math.min(d-12,MAX_JOBS):LIMIT}
export function used(state,now){return state.day===isoDay(now)?state.requests||0:0}
export function futureDates(state,now){
 const out=[];for(let i=1;i<=FUTURE_DAYS;i++){const d=isoDay(now+i*DAY);if(!(now-(state.future?.[d]||0)<FUTURE_STALE)&&!(state.futureDenied?.[d]>now))out.push(d)}
 return out;
}
// -> {job:{type,date?}|null, spare, live, nextAttempt}
export function plan(state,now,fixtures,gaps=[]){
 const day=isoDay(now),midnight=(Math.floor(now/DAY)+1)*DAY;
 const remaining=limitOf(state)-RESERVE-used(state,now);
 const target=fixtures.filter(relevant),live=target.some(m=>inPlay(m,now));
 const left=liveLeft(target,now),liveNeed=Math.ceil(left/LIVE_MIN);
 const discoveryNeed=Math.ceil((midnight-now)/DISCOVERY),future=futureDates(state,now);
 const spare=remaining-liveNeed-discoveryNeed-future.length-gaps.length-1;
 const out=(job,next)=>({job,spare,live,nextAttempt:next});
 if(remaining<=0)return out(null,midnight);
 const todayAt=state.todayDay===day?state.todayAt||0:0;
 if(!todayAt||state.finishPending)return out({type:'date',date:day,reason:todayAt?'finished':'discovery'},now+LIVE_MIN);
 if(live){
  const interval=Math.max(LIVE_MIN,left/Math.max(1,remaining-Math.min(discoveryNeed,2)));
  const due=(state.liveAt||0)+interval;
  if(now>=due-30000)return out({type:'live'},now+interval);
 }
 // Shown matches outside the target competitions, once the rest of the day's needs are covered.
 const wide=limitOf(state)>LIMIT&&remaining>liveNeed+discoveryNeed+future.length+gaps.length+5,others=state.othersDay===day?state.others||[]:[],
  wideOn=wide&&!live&&(fixtures.some(m=>inPlay(m,now))||others.some(k=>k<=now&&now<k+MATCH));
 // others: kickoff times of the day's shown matches that are only in the database (the R2 day file, which
 // `fixtures` is, keeps the followed leagues). Written by every fetch of today's schedule; missing = fetch it.
 if(wide&&!live&&state.othersDay!==day)return out({type:'date',date:day,reason:'rediscovery'},now+LIVE_MIN);
 if(wideOn&&now>=(state.liveAt||0)+WIDE_LIVE-30000)return out({type:'live',wide:true},now+LIVE_MIN);
 // Missing finished days since the archive baseline: needed for Elo, fetched once each.
 if(gaps.length&&(!live||remaining>liveNeed+discoveryNeed+gaps.length))return out({type:'date',date:gaps[0],reason:'gap'},now+LIVE_MIN);
 if(!live&&now-todayAt>=DISCOVERY)return out({type:'date',date:day,reason:'rediscovery'},now+LIVE_MIN);
 if(state.yesterdayDay!==day&&now>=Date.parse(day)+30*MIN&&now-(state.yesterdayAt||0)>=YESTERDAY_AGAIN-30000)return out({type:'date',date:isoDay(now-DAY),reason:'yesterday'},now+LIVE_MIN);
 // state.overdue: past days that still hold a match the provider left in play (found by refresh), a few tries each.
 const stuck=!live&&(state.overdue||[]).find(d=>d!==day&&(state.overdueTries?.[d]?.n||0)<OVERDUE_TRIES&&now-(state.overdueTries?.[d]?.at||0)>=OVERDUE_CHECK);
 if(stuck&&remaining>discoveryNeed)return out({type:'date',date:stuck,reason:'overdue'},now+LIVE_MIN);
 if(future.length&&(remaining>liveNeed+discoveryNeed||!live))return out({type:'date',date:future[0],reason:'future'},now+LIVE_MIN);
 if(spare>0&&!live)return out({type:'spare'},now+LIVE_MIN);
 // Nothing due: next live poll, next kickoff or next rediscovery, whichever is first.
 const next=(wide?fixtures:target).filter(m=>PENDING.has(m.status)&&kick(m)>now).map(kick).concat(wide?others.filter(k=>k>now):[]);
 const wake=live?(state.liveAt||now)+Math.max(LIVE_MIN,left/Math.max(1,remaining)):Math.min(wideOn?(state.liveAt||0)+WIDE_LIVE:Infinity,todayAt+DISCOVERY,...next,midnight);
 return out(null,Math.max(now+LIVE_MIN,wake));
}
