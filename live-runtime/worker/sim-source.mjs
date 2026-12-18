// Season simulation inputs: once a day per Top 10 league, the whole season's fixtures and the
// official table (its zone descriptions say which ranks are title, Europe, relegation).
// Two spare requests per league per day; R2 only (no D1 writes).
export const SIM_LEAGUES=[39,140,135,78,61,94,88,144,203,197];
export async function simSeasons(db){
 const {results}=await db.prepare(`SELECT id,season FROM leagues WHERE id IN (${SIM_LEAGUES.join(',')}) AND season IS NOT NULL`).all();
 return Object.fromEntries(results.map(r=>[r.id,r.season]));
}
export function nextSim(state,day,seasons){
 for(const league of SIM_LEAGUES){
  if(!seasons[league])continue;
  const s=state.sim?.[league]||{};
  if(s.retry>Date.now())continue;
  if(s.fixtures!==day)return {type:'sim',league,season:seasons[league],what:'fixtures'};
  if(s.standings!==day)return {type:'sim',league,season:seasons[league],what:'standings'};
 }
 return null;
}
export const compactFixtures=list=>list.filter(m=>m?.fixture&&m.teams).map(m=>({id:m.fixture.id,date:m.fixture.date,status:m.fixture.status?.short,round:m.league?.round||null,
 home:{id:m.teams.home.id,name:m.teams.home.name},away:{id:m.teams.away.id,name:m.teams.away.name},goals:m.goals}));
export const compactStandings=list=>(list[0]?.league?.standings||[]).map(group=>group.map(r=>({rank:r.rank,team:{id:r.team.id,name:r.team.name},points:r.points,
 played:r.all?.played,goalsDiff:r.goalsDiff,goalsFor:r.all?.goals?.for,description:r.description||null,group:r.group||null})));
