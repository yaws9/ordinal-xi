// World football database (Cloudflare D1). Writes are batched into a handful of
// statements (one JSON parameter each, expanded by SQLite's json_each) so a whole
// day of worldwide fixtures stays inside the Workers Free per-invocation limits.
// ON CONFLICT ... WHERE fingerprint differs: unchanged rows cost no D1 writes.
const n=v=>Number.isInteger(v)?v:null, s=v=>typeof v==='string'&&v?v:null;
export const isoDay=t=>new Date(t).toISOString().slice(0,10);

// Provider fixture (API-Football v3) -> compact row arrays.
export function rows(source,now){
 const fixtures=[],teams=new Map(),leagues=new Map();
 for(const m of source){
  const f=m?.fixture,l=m?.league,h=m?.teams?.home,a=m?.teams?.away;
  if(!Number.isInteger(f?.id)||!Number.isInteger(l?.id)||!Number.isInteger(h?.id)||!Number.isInteger(a?.id))continue;
  const kickoff=Date.parse(f.date);if(!Number.isFinite(kickoff))continue;
  const sc=m.score||{},g=m.goals||{};
  const row=[f.id,kickoff,isoDay(kickoff),s(f.status?.short)||'TBD',n(f.status?.elapsed),l.id,n(l.season),s(l.round),h.id,a.id,
   n(g.home),n(g.away),n(sc.halftime?.home),n(sc.halftime?.away),n(sc.extratime?.home),n(sc.extratime?.away),
   n(sc.penalty?.home),n(sc.penalty?.away),s(f.venue?.name),s(f.venue?.city),s(f.referee)];
  row.push(row.slice(1).join('|'));fixtures.push(row);
  const country=l.country&&l.country!=='World'?l.country:null;
  for(const t of [h,a])if(typeof t.name==='string'&&t.name)teams.set(t.id,[t.id,t.name,s(t.logo),country]);
  if(typeof l.name==='string'&&l.name)leagues.set(l.id,[l.id,l.name,s(l.country),s(l.logo),s(l.flag),n(l.season)]);
 }
 return {fixtures,teams:[...teams.values()],leagues:[...leagues.values()],now};
}

const F=['id','kickoff','day','status','elapsed','league_id','season','round','home_id','away_id','home_goals','away_goals','ht_home','ht_away','et_home','et_away','pen_home','pen_away','venue','city','referee','fp'];
const pick=cols=>cols.map((c,i)=>`json_extract(value,'$[${i}]')`).join(',');
const FIXTURE_SQL=`INSERT INTO fixtures (${F.join(',')},updated_at) SELECT ${pick(F)},?2 FROM json_each(?1) WHERE true
 ON CONFLICT(id) DO UPDATE SET ${F.slice(1).map(c=>c+'=excluded.'+c).join(',')},updated_at=excluded.updated_at WHERE fixtures.fp IS NOT excluded.fp`;
const TEAM_SQL=`INSERT INTO teams (id,name,logo,country,updated_at) SELECT ${pick(['id','name','logo','country'])},?2 FROM json_each(?1) WHERE true
 ON CONFLICT(id) DO UPDATE SET name=excluded.name,logo=COALESCE(excluded.logo,teams.logo),country=COALESCE(teams.country,excluded.country),updated_at=excluded.updated_at
 WHERE teams.name IS NOT excluded.name OR (excluded.logo IS NOT NULL AND teams.logo IS NOT excluded.logo) OR (teams.country IS NULL AND excluded.country IS NOT NULL)`;
const LEAGUE_SQL=`INSERT INTO leagues (id,name,country,logo,flag,season,updated_at) SELECT ${pick(['id','name','country','logo','flag','season'])},?2 FROM json_each(?1) WHERE true
 ON CONFLICT(id) DO UPDATE SET name=excluded.name,country=COALESCE(excluded.country,leagues.country),logo=COALESCE(excluded.logo,leagues.logo),flag=COALESCE(excluded.flag,leagues.flag),season=MAX(COALESCE(leagues.season,0),COALESCE(excluded.season,0)),updated_at=excluded.updated_at
 WHERE leagues.name IS NOT excluded.name OR (excluded.logo IS NOT NULL AND leagues.logo IS NOT excluded.logo) OR COALESCE(excluded.season,0)>COALESCE(leagues.season,0)`;
const NEW_SQL=table=>`SELECT COUNT(*) AS n FROM json_each(?1) WHERE json_extract(value,'$[0]') NOT IN (SELECT id FROM ${table} WHERE id IN (SELECT json_extract(value,'$[0]') FROM json_each(?1)))`;

// Returns {written, added:{fixtures,teams,leagues}}.
export async function store(db,data){
 const now=data.now,out={written:0,added:{fixtures:0,teams:0,leagues:0}};
 if(!db||!data.fixtures.length)return out;
 const parts=[['leagues',data.leagues,LEAGUE_SQL],['teams',data.teams,TEAM_SQL],['fixtures',data.fixtures,FIXTURE_SQL]];
 const counts=await db.batch(parts.map(([t,list])=>db.prepare(NEW_SQL(t)).bind(JSON.stringify(list))));
 parts.forEach(([t],i)=>out.added[t]=counts[i].results?.[0]?.n||0);
 const results=await db.batch(parts.map(([,list,sql])=>db.prepare(sql).bind(JSON.stringify(list),now)));
 for(const r of results)out.written+=r.meta?.rows_written??r.meta?.changes??0;
 return out;
}
export async function recordDay(db,day,count,source,now){
 if(!db)return 0;const r=await db.prepare('INSERT INTO sync_days(day,fetched_at,fixtures,source) VALUES(?1,?2,?3,?4) ON CONFLICT(day) DO UPDATE SET fetched_at=excluded.fetched_at,fixtures=excluded.fixtures,source=excluded.source').bind(day,now,count,source).run();
 return r.meta?.rows_written??1;
}

// Coaches: provider /coachs?team=ID response.
export async function storeCoaches(db,teamId,list,now){
 const coaches=[],career=[];let current=null;
 for(const c of list||[]){
  if(!Number.isInteger(c?.id)||!c.name)continue;
  coaches.push([c.id,c.name,s(c.firstname),s(c.lastname),s(c.nationality),s(c.birth?.date),s(c.photo)]);
  for(const j of c.career||[])if(Number.isInteger(j?.team?.id)){
   career.push([c.id,j.team.id,s(j.team.name),s(j.start)||'',s(j.end)]);
   if(j.team.id===teamId&&!j.end)current=c.id;
  }
 }
 const stmts=[];
 if(coaches.length)stmts.push(db.prepare(`INSERT INTO coaches (id,name,firstname,lastname,nationality,birth_date,photo,updated_at) SELECT ${pick(['id','name','f','l','n','b','p'])},?2 FROM json_each(?1) WHERE true
  ON CONFLICT(id) DO UPDATE SET name=excluded.name,firstname=excluded.firstname,lastname=excluded.lastname,nationality=excluded.nationality,birth_date=excluded.birth_date,photo=excluded.photo,updated_at=excluded.updated_at
  WHERE coaches.name IS NOT excluded.name OR coaches.photo IS NOT excluded.photo OR coaches.nationality IS NOT excluded.nationality`).bind(JSON.stringify(coaches),now));
 if(career.length)stmts.push(db.prepare(`INSERT INTO coach_career (coach_id,team_id,team_name,start,"end") SELECT ${pick(['c','t','n','s','e'])} FROM json_each(?1) WHERE true
  ON CONFLICT(coach_id,team_id,start) DO UPDATE SET team_name=excluded.team_name,"end"=excluded."end" WHERE coach_career."end" IS NOT excluded."end" OR coach_career.team_name IS NOT excluded.team_name`).bind(JSON.stringify(career)));
 stmts.push(db.prepare('INSERT INTO coach_sync(team_id,checked_at,coach_id) VALUES(?1,?2,?3) ON CONFLICT(team_id) DO UPDATE SET checked_at=excluded.checked_at,coach_id=excluded.coach_id').bind(teamId,now,current));
 let written=0;for(const r of await db.batch(stmts))written+=r.meta?.rows_written??r.meta?.changes??0;
 return {written,coaches:coaches.length,current};
}
// Next team in the target competitions whose coach record is missing or older than a week.
export async function coachDue(db,leagueIds,now){
 const ids=[...leagueIds].join(',');
 const r=await db.prepare(`SELECT t.id FROM (SELECT home_id AS id FROM fixtures WHERE league_id IN (${ids}) AND kickoff>?1 UNION SELECT away_id FROM fixtures WHERE league_id IN (${ids}) AND kickoff>?1) t
  LEFT JOIN coach_sync s ON s.team_id=t.id WHERE s.checked_at IS NULL OR s.checked_at<?2 ORDER BY COALESCE(s.checked_at,0) LIMIT 1`).bind(now-150*86400000,now-7*86400000).first();
 return r?.id??null;
}

// ---- Read side -------------------------------------------------------------
const SELECT=`SELECT f.id,f.kickoff,f.day,f.status,f.elapsed,f.league_id,f.season,f.round,f.home_id,f.away_id,f.home_goals,f.away_goals,
 f.ht_home,f.ht_away,f.et_home,f.et_away,f.pen_home,f.pen_away,f.venue,f.city,f.referee,
 l.name AS league_name,l.country AS league_country,l.logo AS league_logo,l.flag AS league_flag,
 h.name AS home_name,h.logo AS home_logo,a.name AS away_name,a.logo AS away_logo
 FROM fixtures f LEFT JOIN leagues l ON l.id=f.league_id LEFT JOIN teams h ON h.id=f.home_id LEFT JOIN teams a ON a.id=f.away_id`;
// Same shape the site has always used for /api/fixtures, plus logos, round and venue.
export function fixtureView(r){
 return {id:r.id,date:new Date(r.kickoff).toISOString(),status:r.status,elapsed:r.elapsed,round:r.round,venue:r.venue,city:r.city,referee:r.referee,
  league:{id:r.league_id,name:r.league_name||'',country:r.league_country||'',season:r.season,logo:r.league_logo,flag:r.league_flag},
  home:{id:r.home_id,name:r.home_name||String(r.home_id),logo:r.home_logo},away:{id:r.away_id,name:r.away_name||String(r.away_id),logo:r.away_logo},
  goals:{home:r.home_goals,away:r.away_goals},
  score:{halftime:{home:r.ht_home,away:r.ht_away},extratime:{home:r.et_home,away:r.et_away},penalty:{home:r.pen_home,away:r.pen_away}}};
}
export async function dayFixtures(db,day){
 const {results}=await db.prepare(SELECT+' WHERE f.day=?1 ORDER BY f.kickoff,f.id').bind(day).all();
 const sync=await db.prepare('SELECT fetched_at FROM sync_days WHERE day=?1').bind(day).first();
 return {fixtures:results.map(fixtureView),fetchedAt:sync?.fetched_at??null};
}
// Days since `from` holding a match that is still in play long after its kickoff (reads the day index only).
export async function overdueDays(db,from,before){
 const {results}=await db.prepare("SELECT DISTINCT day FROM fixtures WHERE day>=?1 AND day<=?2 AND kickoff<=?3 AND status IN ('1H','HT','2H','ET','BT','P','INT','LIVE') ORDER BY day DESC").bind(from,isoDay(before),before).all();
 return results.map(r=>r.day);
}
const FINAL=new Set(['FT','AET','PEN','AWD','WO']);
export function table(fixtures){
 const t=new Map(),row=x=>{if(!t.has(x.id))t.set(x.id,{team:{id:x.id,name:x.name,logo:x.logo},played:0,won:0,drawn:0,lost:0,for:0,against:0,points:0,form:[]});return t.get(x.id)};
 for(const m of [...fixtures].sort((a,b)=>a.date.localeCompare(b.date))){
  if(!FINAL.has(m.status)||m.goals.home==null||m.goals.away==null)continue;
  const h=row(m.home),a=row(m.away),hg=m.goals.home,ag=m.goals.away;
  for(const [x,f,g] of [[h,hg,ag],[a,ag,hg]]){x.played++;x.for+=f;x.against+=g;const r=f>g?'W':f===g?'D':'L';x[r==='W'?'won':r==='D'?'drawn':'lost']++;x.points+=r==='W'?3:r==='D'?1:0;x.form.push(r);}
 }
 return [...t.values()].map(x=>({...x,diff:x.for-x.against,form:x.form.slice(-5)})).sort((a,b)=>b.points-a.points||b.diff-a.diff||b.for-a.for||a.team.name.localeCompare(b.team.name));
}
export async function league(db,id,season){
 const info=await db.prepare('SELECT id,name,country,logo,flag,season FROM leagues WHERE id=?1').bind(id).first();
 if(!info)return null;
 const {results:seasons}=await db.prepare('SELECT DISTINCT season FROM fixtures WHERE league_id=?1 AND season IS NOT NULL ORDER BY season DESC').bind(id).all();
 const list=seasons.map(r=>r.season),chosen=list.includes(season)?season:list[0]??null;
 const {results}=await db.prepare(SELECT+' WHERE f.league_id=?1 AND f.season IS ?2 ORDER BY f.kickoff,f.id').bind(id,chosen).all();
 const fixtures=results.map(fixtureView);
 return {league:info,seasons:list,season:chosen,fixtures,table:table(fixtures)};
}
// Coach spells as the source gives them often have no end date; read as 'present' they gave a club four coaches
// at once (review Dec 2026). Newest first: the newest spell is current only when the source names that coach as
// the current one (or names none); an older spell without an end ends where the next one starts (endInferred);
// a spell that runs past the start of the next one is marked overlap.
export function settleCoachSpells(rows,currentId){
 const list=[...rows].sort((a,b)=>String(b.start||'').localeCompare(String(a.start||'')));
 return list.map((c,i)=>{const next=i>0?list[i-1]:null,o={...c};
  if(!o.end){if(i===0&&(currentId==null||o.id===currentId))o.current=true;
   else if(next?.start){o.end=next.start;o.endInferred=true}else o.endUnknown=true}
  // Provider end dates often run past the next coach's start (a caretaker in between): the spell ends where
  // the next one begins, marked as estimated, and the provider's date is kept as providerEnd.
  if(next?.start&&o.end&&o.end>next.start&&o.id!==next.id){o.providerEnd=o.end;o.end=next.start;o.endInferred=true}
  return o});
}
export async function team(db,id,now){
 const info=await db.prepare('SELECT id,name,logo,country FROM teams WHERE id=?1').bind(id).first();
 if(!info)return null;
 const part=(col,op,dir,limit)=>db.prepare(SELECT+` WHERE f.${col}=?1 AND f.kickoff${op}?2 ORDER BY f.kickoff ${dir} LIMIT ${limit}`).bind(id,now);
 const [hp,ap,hn,an,coaches]=await db.batch([part('home_id','<=','DESC',60),part('away_id','<=','DESC',60),part('home_id','>','ASC',15),part('away_id','>','ASC',15),
  db.prepare(`SELECT c.id,c.name,c.nationality,c.photo,c.birth_date,cc.start,cc."end" FROM coach_career cc JOIN coaches c ON c.id=cc.coach_id WHERE cc.team_id=?1 ORDER BY cc.start DESC LIMIT 40`).bind(id)]);
 const recent=[...hp.results,...ap.results].sort((a,b)=>b.kickoff-a.kickoff).slice(0,60).map(fixtureView);
 const upcoming=[...hn.results,...an.results].sort((a,b)=>a.kickoff-b.kickoff).slice(0,15).map(fixtureView);
 const sync=await db.prepare('SELECT checked_at,coach_id FROM coach_sync WHERE team_id=?1').bind(id).first();
 return {team:info,recent,upcoming,coaches:settleCoachSpells(coaches.results,sync?.coach_id??null),coachCheckedAt:sync?.checked_at??null,currentCoachId:sync?.coach_id??null};
}
// Each team of a league (seen in the last 150 days) with the coach the provider lists as current.
export async function currentCoaches(db,leagueId,now){
 // The provider leaves old spells open (no end date); the latest open spell is the current coach.
 const {results}=await db.prepare(`SELECT t.id,t.name,s.checked_at,
   (SELECT c.name FROM coach_career cc JOIN coaches c ON c.id=cc.coach_id WHERE cc.team_id=t.id AND cc."end" IS NULL ORDER BY cc.start DESC LIMIT 1) AS coach,
   (SELECT cc.start FROM coach_career cc WHERE cc.team_id=t.id AND cc."end" IS NULL ORDER BY cc.start DESC LIMIT 1) AS start
  FROM teams t JOIN (SELECT home_id AS id FROM fixtures WHERE league_id=?1 AND kickoff>?2 UNION SELECT away_id FROM fixtures WHERE league_id=?1 AND kickoff>?2) f ON f.id=t.id
  LEFT JOIN coach_sync s ON s.team_id=t.id ORDER BY t.name`).bind(leagueId,now-150*86400000).all();
 return results;
}
export async function leagueDirectory(db){
 const {results}=await db.prepare('SELECT id,name,country,logo,flag,season FROM leagues ORDER BY country,name').all();
 return results;
}
// FTS5 prefix search on every word; returns teams and leagues.
export async function search(db,q){
 const words=String(q||'').normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0,6);
 if(!words.length||words.join('').length<2)return [];
 const match=words.map(w=>'"'+w.replace(/"/g,'')+'"*').join(' ');
 const {results}=await db.prepare('SELECT kind,ref AS id,name,country FROM search WHERE search MATCH ?1 ORDER BY rank LIMIT 30').bind(match).all();
 return results;
}
