import ratings from './ratings.mjs';
import {lookupClub,CUP_HOME} from './live-elo.mjs';
import {ELO_CLUB_LEAGUES} from './cadence.mjs';
// International club cups: the standard home edge (CUP_HOME), as in the archive model.
const cups=new Set([2,3,848,13]);
// Model names shown with every estimate. v4 (20 Dec 2026): v2 plus a 10% pull to the division average at each league's season start.
export const MODEL_LIVE='ordinal-xi-v4-live',MODEL_ARCHIVE='ordinal-xi-archive-v4';
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\b(fc|afc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
// Every rated club competition can receive a pre-match estimate; callers use this to skip lookups.
export const predictable=m=>ELO_CLUB_LEAGUES.has(m.league.id)||cups.has(m.league.id);
// Rating tables are immutable per snapshot: build a normalised-name index once per table.
const indexes=new WeakMap();
function nameIndex(rows){let i=indexes.get(rows);if(!i){i=new Map();for(const r of rows){const k=norm(r[0]);if(!i.has(k))i.set(k,[]);i.get(k).push(r);}indexes.set(rows,i);}return i;}
// The rating table a prediction is made from: the live Elo snapshot (archive + every final since),
// or the archive table when no snapshot exists yet. `date` is the last match day included and
// `ratedAt` the moment the table was computed.
export function ratingTable(live){
 const c=live?.clubs;
 if(c?.rows?.length)return {date:c.through||c.baselineDate,ratedAt:live.updatedAt||null,drawRate:ratings.drawRate,rows:c.rows,source:'live'};
 return {date:ratings.date,ratedAt:null,drawRate:ratings.drawRate,rows:ratings.rows,source:'archive'};
}
// Pre-match estimate from the latest ratings. Before kickoff it is recomputed whenever the ratings
// change; `atKickoff` freezes it as the match starts (the two clubs' ratings cannot have moved
// since: neither has finished a match in between).
export function prediction(m,now,data=ratingTable(null),{atKickoff=false}={}){
 const kickoff=Date.parse(m.date),day=m.date.slice(0,10);
 if(!atKickoff&&(m.status!=='NS'||kickoff<=now))return null;
 if(data.date>day||kickoff-Date.parse(data.date)>30*86400000)return null;
 if(!predictable(m))return null;
 const index=nameIndex(data.rows);
 const h=lookupClub(data.rows,index,m.home.name,m.league.id),a=lookupClub(data.rows,index,m.away.name,m.league.id);
 if(h.length!==1||a.length!==1||h[0][6]===a[0][6])return null;
 const homeAdvantage=m.neutral===true?0:cups.has(m.league.id)?CUP_HOME:h[0][5];
 const round=x=>Math.round(x*10)/10;
 const expected=1/(1+10**(-(h[0][2]-a[0][2]+homeAdvantage)/400));
 return {expectedHome:expected,drawRate:data.drawRate,homeElo:round(h[0][2]),awayElo:round(a[0][2]),homeId:h[0][6],awayId:a[0][6],homeAdvantage,
  ratingDate:data.date,ratedAt:data.ratedAt,capturedAt:new Date(now).toISOString(),frozen:atKickoff||undefined,model:data.source==='live'?MODEL_LIVE:MODEL_ARCHIVE};
}
// Why a rated competition's fixture has no estimate (audit): which side did not resolve.
export function unresolved(m,data){
 const index=nameIndex(data.rows);
 return ['home','away'].filter(s=>lookupClub(data.rows,index,m[s].name,m.league.id).length!==1).map(s=>m[s].name);
}
// Locking (review Dec 2026: estimates were recomputed after kickoff and still shown as published before it).
// An estimate is locked LOCK_BEFORE ahead of kickoff and never recomputed afterwards. Times kept per estimate:
// ratedAt (ratings computed), capturedAt (this version computed), publishedAt (first estimate shown for the
// match), lockedAt (locked), verified (the locked version existed before kickoff; only those are scored).
export const LOCK_BEFORE=15*60000;
export const withPublished=(e,prior)=>e&&({...e,publishedAt:prior?.publishedAt||prior?.capturedAt||e.capturedAt});
export const lockNow=(p,now)=>({...p,frozen:true,lockedAt:new Date(now).toISOString(),verified:true});
// At or after kickoff: keep a locked estimate; lock one made before kickoff as it was; otherwise record a
// late one (compute()) that is shown as such and left out of scoring.
export function lockAtStart(prior,m,now,compute){
 const kickoff=Date.parse(m.date);
 if(prior?.frozen)return prior.verified==null?{...prior,verified:!!prior.capturedAt&&Date.parse(prior.capturedAt)<=kickoff}:prior;
 if(prior?.capturedAt&&Date.parse(prior.capturedAt)<=kickoff)return {...prior,frozen:true,lockedAt:new Date(now).toISOString(),verified:true};
 const e=compute();
 return e?{...e,publishedAt:e.capturedAt,frozen:true,lockedAt:new Date(now).toISOString(),verified:false}:null;
}
// The archive club behind a provider team, by the same name lookup the estimates use (world pages send clubs
// that are in the archive to their standard profile). Archive rows ship with the worker: no storage read.
export function archiveClubId(name,leagueIds=[]){
 const data=ratingTable(null),index=nameIndex(data.rows);
 for(const lg of [...leagueIds,null]){const h=lookupClub(data.rows,index,name,lg);if(h.length===1)return h[0][6]}
 return null;
}
