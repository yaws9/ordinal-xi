import permanent from './permanent.mjs';
import {MANUAL_RESULTS} from './manual-results.mjs';
import {COVERAGE_END} from './coverage-ends.mjs';
import {reconcile} from './reconcile.mjs';
import clubs from './ratings.mjs';
import nations from './nation-ratings.mjs';
import {ELO_CLUB_LEAGUES as CLUB_LEAGUES,NATIONAL_LEAGUES,ELO_DOMESTIC,CORE_ELO_LEAGUES} from './cadence.mjs';
export const aliases={'U.N.A.M. - Pumas':'Pumas UNAM','Dundee Utd':'Dundee United','KV Mechelen':'Mechelen','Vitória SC':'Vitória Guimarães','Zulte Waregem':'SV Zulte Waregem','SK Beveren':'Waasland Beveren','Lommel United':'Lommel SK','Iraklis 1908':'Aep Iraklis FC','Austria Vienna':'Austria Wien','Ried':'SV Ried','TSV Hartberg':'Hartberg','Independiente del Valle':'Independiente Valle','LDU de Quito':'LDU Quito','Sheffield Utd':'Sheffield United','Wolves':'Wolverhampton Wanderers','QPR':'Queens Park Rangers','Cardiff':'Cardiff City','Swansea':'Swansea City','Start':'Ik Start','Slask Wroclaw':'Śląsk Wrocław','Al Taawon':'Al Taawoun','CFR 1907 Cluj':'CFR Cluj','Başakşehir':'İstanbul Başakşehir','Sabah FA':'Sabah','Club Brugge KV':'Club Brugge','Kairat Almaty':'FK Kairat','Jagiellonia':'Jagiellonia Białystok','FK Crvena Zvezda':'Crvena zvezda','Plzen':'Viktoria Plzeň','Ferencvarosi TC':'Ferencváros','Lillestrom':'Lillestroem SK','Union St. Gilloise':'Union Saint-Gilloise','Aarhus':'AGF','Brighton':'Brighton & Hove Albion','HNK Hajduk Split':'Hajduk Split','FC Nordsjaelland':'Nordsjælland','Heart Of Midlothian':'Hearts','Mjallby AIF':'Mjällby','St. Truiden':'Sint-Truiden','Al-Qadisiyah FC':'Al-Qadsiah','SC Heerenveen':'Heerenveen','Nashville SC':'Nashville Mls','Charlotte FC':'Charlotte Mls','Gouna FC':'El Gouna','Gouna':'El Gouna','Wadi Degla':'Wady Degla','Ittihad of Alexandria':'Al Ittihad','Ahly':'Al Ahly','Abu Qir Fertilizers':'Abou Qir Fertilizers','NBE Club':'National Bank of Egypt','Masry':'Al Masry','Arab Contractors':'Al Mokawloon','Canal SC':'Al Qanah','Talae El-Geish':'El Geish','Talae El Gaish':'El Geish','Ghazl El Mahallah':'Ghazl El Mehalla','Ghazl El-Mahallah':'Ghazl El Mehalla','Suez-Petrojet':'Petrojet','WS Wanderers':'Western Sydney Wanderers','Western Sydney':'Western Sydney Wanderers','FK Pardubice':'Pardubice','SK Artis Brno':'Artis Brno','FK Teplice':'Teplice','FK Zlin':'FC Fastav Zlin','FC Zlin':'FC Fastav Zlin','FK Jablonec':'Jablonec','HNK Rijeka':'Rijeka','NK Varaždin':'Varaždin','NK Varazdin':'Varaždin','FK Bodo/Glimt':'Bodø / Glimt','Bodo/Glimt':'Bodø / Glimt','Bodø/Glimt':'Bodø / Glimt','Lillestrom SK':'Lillestroem SK','Lillestrøm':'Lillestroem SK','SK Brann':'Brann','Aalesund FK':'Aalesunds FK','Aalesund':'Aalesunds FK','Olympiakos Pireus':'Olympiakos Piraeus','Olympiacos':'Olympiakos Piraeus','Iraklis Salonica':'Aep Iraklis FC','Iraklis':'Aep Iraklis FC','Panetolikos':'Panaitolikos','OFI Creta':'OFI','WSG Tirol':'WSG Wattens','RB Salzburg':'Salzburg','Red Bull Salzburg':'Salzburg','SCR Altach':'Rheindorf Altach','BSC Young Boys':'Young Boys','Wisła Kraków':'Wisla Krakow','Wisła Płock':'Wisla Plock','FC Copenhagen':'København','Copenhagen':'København','FC Kobenhavn':'København','Vitoria':'EC Vitoria Ba','Vitória':'EC Vitoria Ba','Athletico Paranaense':'Atletico Paranaense','Athletico-PR':'Atletico Paranaense','Palmeiras':'Se Palmeiras','Bahia':'EC Bahia','Remo':'Clube do Remo','KRC Genk':'Genk','Oud-Heverlee Leuven':'OH Leuven','KSV Beveren':'Waasland Beveren','Beveren':'Waasland Beveren','KV Kortrijk':'Kortrijk','La Louvière':'RAAL La Louvière','Royal Antwerp':'Antwerp','KVC Westerlo':'Westerlo','KAA Gent':'Gent','Sint-Truidense VV':'Sint-Truiden','Sint-Truidense':'Sint-Truiden','RSC Anderlecht':'Anderlecht','Sporting de Charleroi':'Sporting Charleroi','Charleroi':'Sporting Charleroi','Al Diraiyah FC':'Al Diriyah','Al Diraiyah':'Al Diriyah','Al Hilal':'Al Hilal FC','Sporting Lisbon':'Sporting CP','Maritimo':'CS Maritimo','Braga':'Sporting Braga','SC Braga':'Sporting Braga','Vitoria de Guimaraes':'Vitória Guimarães','Vitoria Guimaraes':'Vitória Guimarães','Guimaraes':'Vitória Guimarães','Académico de Viseu':'Academico Viseu','Academico de Viseu':'Academico Viseu','AZ Alkmaar':'AZ','PSV Eindhoven':'PSV','Telstar':'SC Telstar','Excelsior':'Sbv Excelsior','Cambuur Leeuwarden':'SC Cambuur','Cambuur':'SC Cambuur','Lyon':'Olympique Lyon','Marseille':'Olympique Marseille','Stade Brestois 29':'Brest','SC Freiburg':'Freiburg','VfB Stuttgart':'Stuttgart','1899 Hoffenheim':'Hoffenheim','FSV Mainz 05':'Mainz 05','Borussia Mönchengladbach':"Borussia M'gladbach",'1. FC Köln':'1 FC Koeln','AS Roma':'Roma','Alaves':'Deportivo Alavés','Erzurumspor FK':'BB Erzurumspor','Celta Vigo':'Celta de Vigo','AC Milan':'Milan','Inter Milan':'Inter','Rizespor':'Rizespor','Çaykur Rizespor':'Rizespor','Basaksehir':'İstanbul Başakşehir','Istanbul Basaksehir':'İstanbul Başakşehir','Lask Linz':'LASK','LASK Linz':'LASK','Fiorentina':'Acf Fiorentina','Sassuolo':'Sassuolo Calcio','Bayern Munich':'Bayern München','Paris Saint Germain':'PSG','Atletico Madrid':'Atlético Madrid','Athletic Club':'Athletic Bilbao','Fenerbahce':'Fenerbahçe','Besiktas':'Beşiktaş','USA':'United States','Türkiye':'Turkey','Korea Republic':'South Korea'};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\b(fc|afc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
const DOMESTIC=ELO_DOMESTIC,UEFA_CUPS=new Set([2,3,848]);
const DOMESTIC_COUNTRIES=new Set(Object.values(ELO_DOMESTIC));
const OUTSIDE_UEFA=new Set(['brazil','argentina','uruguay','ecuador','colombia','chile','peru','paraguay','bolivia','venezuela','mexico','united-states','canada','saudi-arabia','egypt','korea-republic','australia','new-zealand']);
// Archive rows for a provider team name: exact archive name, then the alias, then (within one
// country) a unique archive club whose name begins with the provider's short form or vice versa.
// Same rules as model.py: cup home edge and goal-margin weight for clubs.
export const CUP_HOME=65;
// Model v4: at its first league match of a new season (each league's own calendar), a club's rating
// moves 10% of the way toward its division's average (Premier League, Championship... separately).
export const SEASON_PULL=.1;
export const leagueSeason=(d,brk)=>{const y=+d.slice(0,4),m=+d.slice(5,7);return m>brk?y:y-1};
const LOWER_DIVISION={40:'england-2',41:'england-3',42:'england-4'};
export const divisionOf=league=>LOWER_DIVISION[league]||DOMESTIC[league]||null;
export const marginWeight=(h,a)=>{const g=Math.abs(h-a);return g<=1?1:g===2?1.5:(11+g)/8};
export function resolveRows(rows,index,name,country){
 let all=index.get(norm(name))||(aliases[name]&&index.get(norm(aliases[name])))||[];
 if(!all.length&&country){const k=norm(name);if(k.length>=4){const hits=rows.filter(r=>r[1]===country&&(norm(r[0]).startsWith(k)||k.startsWith(norm(r[0]))&&norm(r[0]).length>=4));if(hits.length===1)all=hits;}}
 return all;
}
// Bump when Elo inputs change in code (recovered results, name rules): the next idle wake recomputes.
export const ELO_INPUTS='rules-4:leagues-2:gaps-2:aliases-'+Object.keys(aliases).length+':manual-'+MANUAL_RESULTS.length+':base-'+clubs.date;
// One club lookup for the Elo replay and the team pages: archive name, alias, unique prefix in the
// league's country; same-name clubs (Liverpool, Nacional...) settled by league country, and for
// UEFA competitions by dropping clubs outside UEFA.
export function lookupClub(rows,index,name,league){
 const country=DOMESTIC[league];
 const all=resolveRows(rows,index,name,country);
 // A lone match from another country that has its own rated league is a namesake (Cyprus 'Aris' is not
 // Aris Thessaloniki, Romania's 'Rapid' is not Rapid Wien); clubs from countries without one (Wales,
 // Liechtenstein, Canada, New Zealand) keep playing in their neighbour's league.
 if(all.length===1&&country&&all[0][1]!==country&&DOMESTIC_COUNTRIES.has(all[0][1]))return [];
 if(all.length<2)return all;
 return all.filter(r=>country?r[1]===country:UEFA_CUPS.has(league)?!OUTSIDE_UEFA.has(r[1]):true);
}
export function replay(fixtures,base,mode){
 const rows=structuredClone(base.rows),index=new Map();
 // Normalise each archive name once; identical matching to filtering rows by norm().
 for(const r of rows){const k=norm(r[0]);if(!index.has(k))index.set(k,[]);index.get(k).push(r);}
 // Same club name in two countries (Liverpool, Nacional, Al Ittihad...): use the
 // league's country, and for UEFA competitions drop non-European candidates.
 const lookup=(name,league)=>lookupClub(rows,index,name,league);
 const skipped=[],applied=[],seen=new Map();
 const divisions=base.divisions||{},clubDiv=new Map(Object.entries(base.clubDivision||{}));
 // Replay from immutable archive on each pass: corrections replace, never add twice.
 const unique=new Map(fixtures.map(m=>[m.id,m]));
 const games=[...unique.values()].filter(m=>(mode==='clubs'?CLUB_LEAGUES:NATIONAL_LEAGUES).has(m.league.id)&&(m.date.slice(0,10)>base.date||m.archiveGap)).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
 for(const m of games){
  if(!['FT','AET'].includes(m.status))continue; // PEN excluded, matching archive convention
  const h=lookup(m.home.name,m.league.id),a=lookup(m.away.name,m.league.id);
  if(h.length!==1||a.length!==1||h[0][6]===a[0][6]){skipped.push({id:m.id,home:m.home.name,away:m.away.name,league:m.league.name,leagueId:m.league.id,date:m.date,reason:'unmapped_or_ambiguous_team',core:CORE_ELO_LEAGUES.has(m.league.id)});continue;}
  // One match, two records (a recovered result and the provider's own fixture): count it once.
  const pair=h[0][6]+'|'+a[0][6],day=Date.parse(m.date.slice(0,10));
  if((seen.get(pair)||[]).some(d=>Math.abs(d-day)<=86400000)){skipped.push({id:m.id,home:m.home.name,away:m.away.name,league:m.league.name,leagueId:m.league.id,date:m.date,reason:'duplicate',core:false});continue;}
  const goals=m.status==='AET'?m.score?.extratime:m.goals;
  if(!Number.isInteger(goals?.home)||!Number.isInteger(goals?.away))continue;
  // National neutral venue is not supplied by the compact feed: do not assume home advantage.
  if(mode==='nations'&&typeof m.neutral!=='boolean'){skipped.push({id:m.id,home:m.home.name,away:m.away.name,league:m.league.name,date:m.date,reason:'neutral_venue_unknown'});continue;}
  const div=mode==='clubs'?divisionOf(m.league.id):null;
  if(div)for(const r of [h[0],a[0]]){
   const sid=leagueSeason(m.date,divisions[div]?.[1]??6),known=clubDiv.get(r[6]),T=divisions[div]?.[0];
   if(known&&known[1]!=null&&sid!==known[1]&&T!=null)r[2]=T+(1-SEASON_PULL)*(r[2]-T);
   clubDiv.set(r[6],[div,sid]);
  }
  const home=h[0],away=a[0],international=[2,3,848].includes(m.league.id);
  // Clubs: 65 in European cups (home and away ties), the club's own edge at home; 0 on neutral ground.
  const advantage=mode==='nations'?(m.neutral?0:65):m.neutral===true?0:international?CUP_HOME:home[5];
  const e=1/(1+10**(-(home[2]-away[2]+advantage)/400));
  const outcome=goals.home>goals.away?1:goals.home===goals.away?.5:0;
  const gain=mode==='nations'?Math.max(-20,Math.min(20,32*(outcome-e))):12*(outcome-e)*marginWeight(goals.home,goals.away);
  const cross=international&&home[1]!==away[1],shared=cross?gain*.1:0;
  home[2]+=gain-shared;away[2]-=gain-shared;
  if(cross)for(const r of rows){if(r[1]===home[1])r[2]+=shared;if(r[1]===away[1])r[2]-=shared;}
  seen.set(pair,[...(seen.get(pair)||[]),day]);
  applied.push({id:m.id,date:m.date.slice(0,10),league:m.league.id,fingerprint:[m.date.slice(0,10),home[6],away[6],goals.home,goals.away].join('|'),homeId:home[6],awayId:away[6],gain,expectedHome:e,homeDelta:gain-shared,awayDelta:-(gain-shared),homeAfter:home[2],awayAfter:away[2]});
 }
 rows.sort((a,b)=>b[2]-a[2]);return {mode,through:applied.length?applied.at(-1).date:base.date,baselineDate:base.date,model:'ordinal-live-sequential-v4',provisional:true,rows,applied,skipped};
}
// Every finished target-competition match after the archive baseline, from the world
// database. The R2 ledger alone only ever saw the last seven days.
export const baselineDate=()=>[permanent.clubs.date,permanent.nations.date].sort()[0];
// Archive gaps older than this are left to the archive rebuild (keeps each replay small).
export const GAP_FLOOR='2026-01-01';
export const gapFloor=()=>[baselineDate(),...Object.values(COVERAGE_END).filter(d=>d>=GAP_FLOOR)].sort()[0];
export const clubBaseline=()=>permanent.clubs.date;
export async function databaseFinals(db,after){
 const ids=[...CLUB_LEAGUES,...NATIONAL_LEAGUES].join(',');
 const {results}=await db.prepare(`SELECT f.id,f.kickoff,f.status,f.league_id,f.home_id,f.away_id,f.home_goals,f.away_goals,f.et_home,f.et_away,l.name AS league,h.name AS home,a.name AS away
  FROM fixtures f JOIN teams h ON h.id=f.home_id JOIN teams a ON a.id=f.away_id LEFT JOIN leagues l ON l.id=f.league_id
  WHERE f.league_id IN (${ids}) AND f.day>?1 AND f.status IN ('FT','AET','PEN')`).bind(after).all();
 return results.map(r=>({id:r.id,date:new Date(r.kickoff).toISOString(),status:r.status,league:{id:r.league_id,name:r.league||''},home:{id:r.home_id,name:r.home},away:{id:r.away_id,name:r.away},
  goals:{home:r.home_goals,away:r.away_goals},score:{extratime:{home:r.et_home,away:r.et_away}}}));
}
export async function updateElo(bucket,db=null){
 const get=async key=>{const o=await bucket.get(key);return o?await o.json():null};
 const last=await get('football/elo-ledger.json')||{};
 const control=await get('football/control.json');
 const day=control?.day;if(!day)return;
 // Provider finals from the database. A club final on or before the archive date counts when it is
 // after the archive's last match in that competition (COVERAGE_END): the archive does not have it.
 if(db){try{for(const m of await databaseFinals(db,gapFloor())){
  const d=m.date.slice(0,10);
  if(d<=permanent.clubs.date&&CLUB_LEAGUES.has(m.league.id)){if(!(COVERAGE_END[m.league.id]&&d>COVERAGE_END[m.league.id]&&d>=GAP_FLOOR))continue;m.archiveGap=true;}
  last[m.id]=last[m.id]?{...last[m.id],...m,neutral:last[m.id].neutral}:m;}}catch{/* R2 days still apply */}}
 // All known post-baseline finals retained; fresh snapshots replace by provider fixture ID.
 for(let offset=0;offset<=7;offset++){
  const date=new Date(Date.parse(day)-offset*86400000).toISOString().slice(0,10);
  const snap=await get('football/days/'+date+'.json');
  for(const m of snap?.fixtures||[])last[m.id]=m;
 }
 for(const m of MANUAL_RESULTS)last[m.id]=m;
 // Re-derive the archive-gap flag on every pass from the CURRENT archive: after a rebuild, a final
 // that was a gap (or a recovered result) is in the archive itself and must not be applied twice.
 const floor=baselineDate();
 for(const [id,m] of Object.entries(last)){
  const d=String(m.date).slice(0,10);
  if(CLUB_LEAGUES.has(m.league?.id)&&d<=permanent.clubs.date){
   if(COVERAGE_END[m.league.id]&&d>COVERAGE_END[m.league.id]&&d>=GAP_FLOOR)last[id]={...m,archiveGap:true};
   else delete last[id];
  }else if(d<=floor&&!m.archiveGap)delete last[id];
 }
 await bucket.put('football/elo-ledger.json',JSON.stringify(last));
 const fixtures=Object.values(last);
 const previous=await get('football/live-elo.json');
 const reconciliation={};
 for(const mode of ['clubs','nations']){
  reconciliation[mode]=reconcile(previous?.[mode],permanent[mode]);
  if(previous?.[mode]&&permanent[mode].date>previous[mode].baselineDate){
   // Retain an audit copy even on a verified match. No destructive deletes.
   await bucket.put('football/elo-audit/'+mode+'/'+previous[mode].baselineDate+'-'+permanent[mode].date+'.json',JSON.stringify({temporary:previous[mode],comparison:reconciliation[mode],permanentDate:permanent[mode].date}));
  }
 }
 // Persistent unresolved comparisons remain available after the active baseline changes.
 const priorReport=await get('football/elo-reconciliation.json')||{};
 for(const mode of ['clubs','nations'])if(!['waiting_permanent','no_previous','nothing_to_compare'].includes(reconciliation[mode].status))priorReport[mode]=reconciliation[mode];
 await bucket.put('football/elo-reconciliation.json',JSON.stringify(priorReport));
 const out={updatedAt:new Date().toISOString(),reconciliation:priorReport,clubs:replay(fixtures,clubs,'clubs'),nations:replay(fixtures,nations,'nations')};
 await bucket.put('football/live-elo.json',JSON.stringify(out));
 return out;
}
