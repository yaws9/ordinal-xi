// Add current finalized results without inventing historical Elo or moving coach indices.
const key=m=>[m[0],m[2],m[3],m[10]||m[1]].join('|');
export function fixtureRow(f,teamId){
 const home=f.home.archiveId===teamId,away=f.away.archiveId===teamId;
 if((!home&&!away)||!['FT','AET','PEN'].includes(f.status))return null;
 const goals=f.status==='AET'?f.score?.extratime||f.goals:f.goals;
 if(!Number.isInteger(goals?.home)||!Number.isInteger(goals?.away))return null;
 const opponent=home?f.away:f.home;
 const delta=typeof f.eloDelta==='number'?f.eloDelta:null;
 return [f.date.slice(0,10),opponent.name,f.competitionKey||f.league.name,home?'H':'A',home?goals.home:goals.away,home?goals.away:goals.home,delta,null,typeof f.expected==='number'?f.expected:null,0,opponent.archiveId||null,{fixtureId:f.id,source:f.source,sourceLabel:f.sourceLabel||'API-Football',pendingElo:delta==null,liveElo:delta!=null,eloAfter:f.eloAfter??null,status:f.status}];
}
export function mergeProfileMatches(archive,fixtures,teamId,year){
 const rows=new Map(archive.map(m=>[key(m),m]));
 for(const f of fixtures){
  const m=fixtureRow(f,teamId);if(!m||m[0].slice(0,4)!==String(year))continue;
  const old=rows.get(key(m));
  // Keep exact archived calculations when a feed merely repeats a result.
  if(old&&old[4]===m[4]&&old[5]===m[5])continue;
  rows.set(key(m),m);
 }
 return [...rows.values()].sort((a,b)=>a[0].localeCompare(b[0])||key(a).localeCompare(key(b)));
}
