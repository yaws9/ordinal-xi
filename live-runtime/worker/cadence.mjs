const MIN=60000,DAY=86400000;
export const CLUB_LEAGUES=new Set([39,140,135,78,61,203,2,3,848]);
// Senior national competitions only; provider IDs, not country-name heuristics.
export const NATIONAL_LEAGUES=new Set([1,4,5,6,7,9,29,30,31,32,33,34]);
export const relevant=m=>CLUB_LEAGUES.has(m.league.id)||NATIONAL_LEAGUES.has(m.league.id);
export function nextRefresh(fixtures,now,requests,limit=88){
 const selected=fixtures.filter(relevant),midnight=(Math.floor(now/DAY)+1)*DAY;
 const active=selected.filter(m=>['1H','HT','2H','ET','BT','P','INT','LIVE'].includes(m.status)||(['NS','TBD'].includes(m.status)&&Date.parse(m.date)<=now+30*MIN&&Date.parse(m.date)>now-4*3600000));
 const upcoming=selected.filter(m=>['NS','TBD'].includes(m.status)&&Date.parse(m.date)>now).map(m=>Date.parse(m.date));
 let interval=active.length>=4?15*MIN:active.length?20*MIN:60*MIN;
 if(upcoming.length)interval=Math.min(interval,Math.max(15*MIN,Math.min(...upcoming)-now-30*MIN));
 // Reserve four calls for corrections/discovery; slow down when budget is tight.
 const remaining=Math.max(0,limit-requests-4);
 if(!remaining)return midnight;
 const minimumBudgetInterval=Math.ceil((midnight-now)/remaining);
 return Math.min(midnight,now+Math.max(interval,minimumBudgetInterval));
}
