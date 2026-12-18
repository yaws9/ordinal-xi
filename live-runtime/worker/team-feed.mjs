import clubs from './ratings.mjs';
import nations from './nation-ratings.mjs';
import verified from './verified-results.mjs';
import {ELO_CLUB_LEAGUES as CLUB_LEAGUES,NATIONAL_LEAGUES,ELO_DOMESTIC} from './cadence.mjs';
import {lookupClub} from './live-elo.mjs';
const domestic=ELO_DOMESTIC;
// Archive competition labels: English tiers 2-4 are england-2..4 there (ELO_DOMESTIC maps them to the country).
const competition={...domestic,40:'england-2',41:'england-3',42:'england-4',2:'UEFA CL',3:'UEFA EL',848:'UEFA CONF L'};
const aliases={'Lask Linz':'LASK','LASK Linz':'LASK','Fiorentina':'Acf Fiorentina','Sassuolo':'Sassuolo Calcio','Bayern Munich':'Bayern München','Paris Saint Germain':'PSG','Paris Saint-Germain':'PSG','Atletico Madrid':'Atlético Madrid','Athletic Club':'Athletic Bilbao','Istanbul Basaksehir':'İstanbul Başakşehir','Başakşehir':'İstanbul Başakşehir','USA':'United States','Türkiye':'Turkey','Korea Republic':'South Korea'};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\b(fc|afc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
// Rating tables are immutable module data: build a normalised-name index once per table.
const indexes=new WeakMap();
function nameIndex(data){let i=indexes.get(data);if(!i){i=new Map();for(const r of data.rows){const k=norm(r[0]);if(!i.has(k))i.set(k,[]);i.get(k).push(r);}indexes.set(data,i);}return i;}
export function canonicalFixture(f,mode){
 if(!f.home||!f.away||!f.league||!(mode==='clubs'?CLUB_LEAGUES:NATIONAL_LEAGUES).has(f.league.id))return null;
 const data=mode==='clubs'?clubs:nations,country=mode==='clubs'?domestic[f.league.id]:null;
 const team=t=>{
  if(t.archiveId)return t;
  const rows=mode==='clubs'?lookupClub(data.rows,nameIndex(data),t.name,f.league.id):(nameIndex(data).get(norm(aliases[t.name]||t.name))||[]);
  return rows.length===1?{...t,name:rows[0][0],archiveId:rows[0][6]}:t;
 };
 return {...f,home:team(f.home),away:team(f.away),competitionKey:f.competitionKey||competition[f.league.id]||f.league.name};
}
export function selectTeamFixtures(fixtures,mode,id){
 const unique=new Map();
 for(const f of fixtures){
  const m=canonicalFixture(f,mode);if(!m||!(m.home.archiveId===id||m.away.archiveId===id))continue;
  const key=[m.date.slice(0,10),m.league.id,m.home.archiveId||m.home.id,m.away.archiveId||m.away.id].join('|');
  unique.set(key,m);
 }
 return [...unique.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
// Same result as selectTeamFixtures for every team at once: each fixture is matched to archive clubs
// once, not once per team page request.
export function indexTeamFixtures(fixtures,mode){
 const byTeam=new Map();
 for(const f of fixtures){
  const m=canonicalFixture(f,mode);if(!m)continue;
  const key=[m.date.slice(0,10),m.league.id,m.home.archiveId||m.home.id,m.away.archiveId||m.away.id].join('|');
  for(const t of new Set([m.home.archiveId,m.away.archiveId]))if(t){if(!byTeam.has(t))byTeam.set(t,new Map());byTeam.get(t).set(key,m);}
 }
 const out=new Map();for(const [t,u] of byTeam)out.set(t,[...u.values()].sort((a,b)=>b.date.localeCompare(a.date)));
 return out;
}
// One snapshot per isolate for up to a minute (the route's own cache age): the stored files are
// large, and parsing them plus matching every fixture on each team-page request exceeded the
// Worker's limits under load (intermittent 503s).
const SNAPSHOT_MS=60000;let snapshot=null;
async function loadSnapshot(env){
 const now=Date.now();
 if(snapshot&&snapshot.bucket===env.BUCKET&&now-snapshot.at<SNAPSHOT_MS)return snapshot;
 const get=async key=>{const obj=await env.BUCKET?.get(key);return obj?obj.json():null};
 const [ledger,latest,control,elo]=await Promise.all([get('football/elo-ledger.json'),get('football/latest.json'),get('football/control.json'),get('football/live-elo.json')]);
 snapshot={bucket:env.BUCKET,at:now,ledger,latest,control,elo,teams:{},applied:{}};
 return snapshot;
}
export async function teamFeed(env,mode,id){
 const s=await loadSnapshot(env),{control,elo}=s;
 // Read cached scores only: opening multiple team pages never spends provider quota.
 s.teams[mode]||=indexTeamFixtures([...Object.values(s.ledger||{}),...(s.latest?.fixtures||[]),...verified.fixtures],mode);
 const fixtures=(s.teams[mode].get(id)||[]).map(f=>({...f}));
 // Live Elo per match for this team: the replay's own result, matched by date and archive IDs.
 const run=elo?.[mode];
 if(!s.applied[mode]){const m=new Map();for(const a of run?.applied||[])for(const t of new Set([a.homeId,a.awayId])){if(!m.has(t))m.set(t,new Map());m.get(t).set([a.date,a.homeId,a.awayId].join('|'),a);}s.applied[mode]=m;}
 const byKey=s.applied[mode].get(id)||new Map();
 // The Elo record can carry the recovered result's date, a day off the provider's (kick-off near midnight UTC).
 const near=(d,h,w)=>{for(const k of [0,-1,1]){const x=new Date(Date.parse(d)+k*86400000).toISOString().slice(0,10);const a=byKey.get([x,h,w].join('|'));if(a)return a;}return null;};
 for(const f of fixtures){const a=near(f.date.slice(0,10),f.home.archiveId,f.away.archiveId);if(a){const home=a.homeId===id;f.eloDelta=home?a.homeDelta??a.gain:a.awayDelta??-a.gain;f.eloAfter=home?a.homeAfter:a.awayAfter;if(typeof a.expectedHome==='number')f.expected=home?a.expectedHome:1-a.expectedHome;}}
 const row=run?.rows?.find(r=>r[6]===id);
 const live=row&&run?{elo:row[2],through:run.through,baselineDate:run.baselineDate,provisional:true}:null;
 return {fixtures,live,updatedAt:control?.lastSuccess?new Date(control.lastSuccess).toISOString():null,verifiedAt:verified.verifiedAt,error:control?.error||null,stale:!control?.lastSuccess||Date.now()-control.lastSuccess>2*3600000};
}
