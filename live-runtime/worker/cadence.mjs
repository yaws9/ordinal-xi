const MIN=60000,DAY=86400000;
export const CLUB_LEAGUES=new Set([39,140,135,78,61,203,2,3,848]);
// Live Elo covers every league the archive rates (provider league ID -> archive country). Only
// CLUB_LEAGUES are polled live; the others arrive with the daily date fetch, at no extra quota.
// CORE: the archive holds every club of these leagues, so an unmatched name there is an error.
export const ELO_DOMESTIC={39:'england',40:'england',41:'england',42:'england',140:'spain',135:'italy',78:'germany',61:'france',203:'turkey',
 94:'portugal',88:'netherlands',144:'belgium',179:'scotland',262:'mexico',71:'brazil',128:'argentina',307:'saudi-arabia',233:'egypt',
 345:'czech-republic',119:'denmark',106:'poland',207:'switzerland',197:'greece',218:'austria',103:'norway',113:'sweden',292:'korea-republic',
 253:'united-states',188:'australia',210:'croatia',271:'hungary',283:'romania',333:'ukraine',286:'serbia',239:'colombia',242:'ecuador',
 383:'israel',318:'cyprus',172:'bulgaria',332:'slovakia',373:'slovenia',265:'chile',281:'peru',268:'uruguay',250:'paraguay',344:'bolivia',299:'venezuela'};
export const ELO_CLUB_LEAGUES=new Set([...CLUB_LEAGUES,...Object.keys(ELO_DOMESTIC).map(Number)]);
// Leagues whose every current club is rated in the archive snapshot: an unmatched name there is an
// error. Elsewhere promoted clubs are not rated yet, so their matches are skipped by design.
// Coach records are collected for the Top 10 leagues (UEFA ranking) and the UEFA cups.
export const COACH_LEAGUES=new Set([...CLUB_LEAGUES,94,88,144,197]);
export const CORE_ELO_LEAGUES=new Set([39,140,135,78,61,203,2,3,848]);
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
