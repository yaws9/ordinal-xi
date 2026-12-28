// Ordinal XI data audit: every class of error found by hand so far, checked automatically.
// node tools/audit.mjs [baseUrl]   -> prints a Markdown report, writes audit-report.json,
// exits 1 when any check fails (CI opens an issue). Read-only: never calls the football provider.
import fs from 'node:fs';
import {MANUAL_RESULTS} from '../live-runtime/worker/manual-results.mjs';
import permanent from '../live-runtime/worker/permanent.mjs';
import ratings from '../live-runtime/worker/ratings.mjs';
import {lookupClub} from '../live-runtime/worker/live-elo.mjs';

const BASE = process.argv[2] || 'https://ordinal-xi.yaws99.workers.dev';
const DAY = 86400000, now = Date.now(), iso = t => new Date(t).toISOString().slice(0, 10);
const LEAGUES = {39: 'england', 140: 'spain', 135: 'italy', 78: 'germany', 61: 'france', 203: 'turkey'};
const CUPS = {2: 'UEFA CL', 3: 'UEFA EL', 848: 'UEFA CONF L'};
const FINAL = new Set(['FT', 'AET', 'PEN']);
const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
// The live site can refuse a burst of requests (503/429, or a dropped connection): retry with
// back-off instead of failing the whole audit on one busy moment.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async path => {
  let last;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await sleep(2000 * 2 ** (attempt - 1));
    try {
      const r = await fetch(BASE + path, {headers: {'cache-control': 'no-cache'}});
      if (r.ok) return r.json();
      last = Error(path + ' ' + r.status);
      if (r.status < 500 && r.status !== 429) throw last;
    } catch (e) { last = e; if (/ 4\d\d$/.test(e.message) && !/ 429$/.test(e.message)) throw e; }
  }
  throw last;
};
// A crash must still leave a report, or the workflow cannot update the issue.
const crashReport = e => {
  const md = `# Ordinal XI audit — ${new Date().toISOString().slice(0, 16)}Z\n\nBase: ${BASE}\n\n- ❌ **Audit could not finish** — ${e.message}\n`;
  fs.writeFileSync('audit-report.md', md); fs.writeFileSync('audit-report.json', JSON.stringify({at: new Date().toISOString(), base: BASE, error: e.message}));
  console.log(md); process.exit(1);
};
process.on('uncaughtException', crashReport); process.on('unhandledRejection', crashReport);
const checks = [];
const check = (name, problems, note = '') => checks.push({name, ok: !problems.length, problems: problems.slice(0, 50), total: problems.length, note});

const [status, elo] = await Promise.all([get('/api/db/status'), get('/api/elo/live')]);
const clubs = elo.clubs, baseline = permanent.clubs.date;

// 1. Feed health: the provider is reached, no stuck error, recent success.
const feed = [];
if (status.error) feed.push('feed error: ' + status.error + (status.providerError ? ' — ' + status.providerError.detail : ''));
if (!status.lastSuccess || now - status.lastSuccess > 8 * 3600000) feed.push('no successful provider call for ' + Math.round((now - status.lastSuccess) / 3600000) + ' h');
if (status.databaseError) { const e = status.databaseError; feed.push('database error: ' + (typeof e === 'object' ? `${e.message || JSON.stringify(e)}${e.at ? ' (' + new Date(e.at).toISOString().slice(0, 16) + 'Z)' : ''}` : e)); }
check('Feed reaches the provider', feed);

// 2. Elo replay: recent, nothing skipped (a skip = a team name that matches no archive club).
const replay = [];
if (now - Date.parse(elo.updatedAt) > 26 * 3600000) replay.push('live Elo not recomputed since ' + elo.updatedAt);
for (const s of clubs.skipped.filter(s => s.core !== false)) replay.push(`skipped ${s.date.slice(0, 10)} ${s.home} – ${s.away} (${s.league}): ${s.reason}`);
check('Every final reaches the Elo replay', replay);

// 3. Completeness per day since the archive date: finished target matches in the day files must be
//    in the replay; matches that kicked off more than 4 h ago must not still be unfinished.
const applied = new Set(clubs.applied.map(a => String(a.id)));
const pairKey = new Set(clubs.applied.map(a => a.date + '|' + a.homeId + '|' + a.awayId));
const nindex = new Map(); const nn = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/\b(fc|afc|cf)\b/g, '').replace(/[^a-z0-9]/g, '');
for (const r of ratings.rows) { const k = nn(r[0]); if (!nindex.has(k)) nindex.set(k, []); nindex.get(k).push(r); }
const club = (name, league) => { const r = lookupClub(ratings.rows, nindex, name, league); return r.length === 1 ? r[0][6] : null; };
const inElo = (d, f) => applied.has(String(f.id)) || pairKey.has(d + '|' + club(f.home.name, f.league.id) + '|' + club(f.away.name, f.league.id));
const days = [], missing = [], unresolved = [];
for (let t = Date.parse(baseline) + DAY; t <= now - DAY; t += DAY) days.push(iso(t));
for (const d of days) {
  let feedDay; try { feedDay = await get('/api/fixtures?date=' + d); } catch { continue; }
  for (const f of feedDay.fixtures || []) {
    if (!LEAGUES[f.league.id] && !CUPS[f.league.id]) continue;
    if (['FT', 'AET'].includes(f.status) && !inElo(d, f)) missing.push(`${d} ${f.home.name} – ${f.away.name} (${f.league.name}) final but not in Elo`);
    if (['NS', 'TBD', '1H', 'HT', '2H', 'ET', 'BT', 'P'].includes(f.status) && now - Date.parse(f.date) > 4 * 3600000 && !inElo(d, f))
      unresolved.push(`${d} ${f.home.name} – ${f.away.name} (${f.league.name}) still "${f.status}" — result never arrived`);
  }
}
check('Finished matches are in Elo', missing);
check('No match left without a result', unresolved, 'A match stuck in NS/live after kickoff means its result never arrived: recover it (manual-results.mjs) or wait for the feed.');

// 4. Weekend coverage per league: every weekend since the archive's last match must have finals
//    (catches the "archive ends earlier than its date" and "feed down all weekend" gaps).
const teams = read('web/history/clubs/teams.json'), country = Object.fromEntries(teams.map(t => [t[0], t[2]]));
const byDay = {};
for (const a of clubs.applied) for (const id of [a.homeId]) (byDay[a.date] ||= new Set()).add(country[id]);
const lastArchive = {};
for (const [id, , c] of teams) if (Object.values(LEAGUES).includes(c)) {
  const m = read(`web/matches/clubs/${id}.json`).filter(x => x[2] === c);
  if (m.length) lastArchive[c] = [lastArchive[c], m.at(-1)[0]].filter(Boolean).sort().at(-1);
}
// Published breaks only, each with its source: [first day, last day] without a matchday.
const BREAKS = {
  france: [['2026-12-14', '2027-01-01']],  // LFP: break after matchday 14 (12 Dec), back the weekend of 2 Jan — https://ligue1.com/fr/articles/l1_article_5284-ligue-1-mcdonald-s-le-calendrier-de-la-saison-26-27
  // Read in the press, 28 Dec 2026 (the leagues' own pages did not load):
  germany: [['2026-12-21', '2027-01-07']], // back 8 Jan — https://ca.sports.yahoo.com/news/kick-off-winter-break-relegation-110400414.html
  italy: [['2026-12-21', '2027-01-01']],   // back 2 Jan — https://www.cornertv.it/serie-a-pausa-natalizia-quando-riparte/
  spain: [['2026-12-22', '2027-01-01']],   // back 2 Jan — https://www.footgoal.co/blog-posts-es/calendario-laliga-2026-27-las-38-jornadas-fechas-paron-navideno-clasicos-copa-del-rey-supercopa
  turkey: [['2026-12-22', '2027-01-14']],  // back 15 Jan — https://www.haberts.com/tff-2026-2027-sezon-takvimini-acikladi
};
const weekend = [];
for (const c of Object.values(LEAGUES)) {
  for (let t = Date.parse(lastArchive[c]) + DAY; t <= now - DAY; t += DAY) {
    const d = new Date(t); if (d.getUTCDay() !== 0) continue; // check each Sat+Sun pair on its Sunday
    const sat = iso(t - DAY), sun = iso(t);
    if ((BREAKS[c] || []).some(([from, to]) => sat >= from && sun <= to)) continue;
    if (!(byDay[sat]?.has(c) || byDay[sun]?.has(c))) weekend.push(`${c}: no finals on ${sat}/${sun} (archive ends ${lastArchive[c]})`);
  }
}
check('Every league weekend is covered', weekend, 'Winter breaks are legitimate; anything else is a gap.');

// 5. Team pages: every recent final between two rated clubs shows its Elo change (an unrated
// opponent, e.g. a promoted club the archive has no rating for, has none by design).
const ids = new Set(); for (const a of clubs.applied) { ids.add(a.homeId); ids.add(a.awayId); }
const names = Object.fromEntries(clubs.rows.map(r => [r[6], r[0]]));
const page = [], unreachable = [], teamElo = new Map();
for (const id of ids) {
  await sleep(100);
  let t; try { t = await get('/api/fixtures/team/clubs/' + id); } catch (e) { unreachable.push(`${names[id] || id}: ${e.message}`); continue; }
  if (t.live?.elo != null) teamElo.set(id, t.live.elo);
  for (const f of t.fixtures) if (f.date.slice(0, 10) > baseline && ['FT', 'AET'].includes(f.status) && f.eloDelta == null && f.home.archiveId && f.away.archiveId)
    page.push(`${names[id]}: ${f.date.slice(0, 10)} ${f.home.name} – ${f.away.name} shows no Elo change`);
}
check('Team pages show Elo for recent results', page);
check('Team pages load', unreachable, 'Still failing after 5 tries with back-off: the Worker refused the page (503 = resource limit or deploy in progress).');

// 6. Coaches: one key per person, every reference resolves, no unreviewed duplicate spelling.
const index = read('web/coach-data/index.json'), coach = [];
for (const [from, to] of Object.entries(index.aliases)) {
  if (!index.names[to]) coach.push(`alias ${from} → ${to}: target is not a coach`);
  if (index.names[from]) coach.push(`${from} is both a coach and an alias`);
}
for (const team of index.teams) {
  for (const [i, slug] of Object.entries(read(`web/coach-data/teams/${team}.json`)))
    if (!index.names[slug]) coach.push(`team ${team} match ${i}: coach key ${slug} has no entry`);
}
const reviewed = read('coach-merges.json');
const keep = new Set(['diego-flores|rodolfo-diego-flores', 'dusan-uhrin|dusan-uhrin-jr', 'paulo-bento|paulo-sergio-bento-brito', 'joao-pereira|joao-pereira-maritimo']);  // Marítimo's João Pereira is 34 (A Bola, RTP), not the 1984-born ex-Sporting coach
try {
  const {execFileSync} = await import('node:child_process');
  const pairs = JSON.parse(execFileSync('python3', ['tools/coach_duplicates.py', '-'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}));
  for (const p of pairs) if (!keep.has(p.a.slug + '|' + p.b.slug) && !reviewed.full[p.a.slug] && !reviewed.full[p.b.slug])
    coach.push(`possible duplicate coach: ${p.a.name} (${p.a.matches}) / ${p.b.name} (${p.b.matches})`);
} catch (e) { coach.push('duplicate scan failed: ' + e.message); }
let changes = {teams: {}}; try { changes = read('web/coach-data/changes.json'); } catch {}
const teamIds = new Set(read('web/history/clubs/teams.json').map(t => t[0]));
for (const [team, list] of Object.entries(changes.teams || {})) for (const [from, slug, source] of list) {
  if (!teamIds.has(team)) coach.push(`coach change for unknown team ${team}`);
  if (!index.names[slug]) coach.push(`coach change ${team} ${from}: key ${slug} has no entry`);
  if (!(from > baseline)) coach.push(`coach change ${team} ${slug}: ${from} is not after the archive date`);
  if (!/^https?:\/\//.test(source || '')) coach.push(`coach change ${team} ${slug} ${from}: no source`);
}
// Scraped placeholders ('Image TBD', a Wikidata blank node, 'X 1986–1987 with Y') are not people.
for (const [slug, name] of Object.entries(index.names))
  if (/^https?:|\bTB[AD]\b|\bimage\b|\d{4}|\bwith\b|\bvacant\b|\bunknown\b/i.test(name)) coach.push(`coach key ${slug}: "${name}" is not a person's name`);
check('One key per coach', coach);

// 6b. One head coach at a time: two keys alternating at one team (A, B, A, B…) is either one person
// under two spellings or a wrong fill. Fix with coach-merges.json (full/team, or a sourced span).
const splits = read('archive-splits.json').ids;
const flipsAt = [];
for (const team of index.teams) {
  if (splits[team]) continue; // two clubs under one ID: their coaches alternate by construction
  let all; try { all = read(`web/matches/clubs/${team}.json`); } catch { continue; }
  const seq = Object.entries(read(`web/coach-data/teams/${team}.json`)).filter(([i]) => all[+i]).map(([i, s]) => [all[+i][0], s]).sort((x, y) => x[0].localeCompare(y[0]));
  const flips = {};
  for (let i = 1; i < seq.length - 1; i++) if (seq[i - 1][1] === seq[i + 1][1] && seq[i][1] !== seq[i - 1][1]) { const k = [seq[i][1], seq[i - 1][1]].sort().join(' | '); flips[k] = (flips[k] || 0) + 1; }
  for (const [k, n] of Object.entries(flips)) if (n >= 5) flipsAt.push(`${names[team] || team}: ${k.split(' | ').map(x => index.names[x] || x).join(' / ')} alternate ${n}×`);
}
check('One head coach at a time', flipsAt.sort((x, y) => +y.match(/(\d+)×/)[1] - +x.match(/(\d+)×/)[1]), 'Same person under two spellings → coach-merges.json full/team; different people → a sourced span in coach-merges.json spans; then python3 tools/merge_coaches.py.');

// 7. Current coach known: each target-league club's latest result has a coach (archive, a recorded change, or carried forward ≤ 60 days).
const nocoach = [];
for (const [id, , c] of teams) if (Object.values(LEAGUES).includes(c) && ids.has(id)) {
  let assigned = {}; try { assigned = read(`web/coach-data/teams/${id}.json`); } catch {}
  const all = read(`web/matches/clubs/${id}.json`), keys = Object.keys(assigned).map(Number);
  const last = keys.length ? all[Math.max(...keys)]?.[0] : null;
  const latest = [...clubs.applied].filter(a => a.homeId === id || a.awayId === id).map(a => a.date).sort().at(-1);
  const recorded = (changes.teams?.[id] || []).filter(x => x[0] <= latest).length > 0;
  if (latest && !recorded && (!last || Date.parse(latest) - Date.parse(last) > 60 * DAY)) nocoach.push(`${names[id] || id}: latest result ${latest}, last known coach ${last || 'never'}`);
}
check('Current coach known for every club', nocoach);

// 7b. Current coach matches the provider: for every Top 10 league club, the coach the site shows now
// (archive, recorded change, or carried forward) has the surname of the coach API-Football lists as
// current. A mismatch is either a change we have not recorded (add it to changes.json with two
// sources) or a provider lag (add the team to coach-merges.json "providerLag" with a source).
const TOP10 = {39: 'england', 140: 'spain', 135: 'italy', 78: 'germany', 61: 'france', 94: 'portugal', 88: 'netherlands', 144: 'belgium', 203: 'turkey', 197: 'greece'};
// Same person when any full name part matches (initials ignored): 'E. Terzić' / 'Edin Terzić', 'Michel' / 'Míchel Sánchez'.
const parts = n => new Set(String(n || '').split(/[\s.-]+/).map(nn).filter(x => x.length > 2));
const samePerson = (a, b) => { const x = parts(a); return [...parts(b)].some(p => x.has(p)); };
const lag = read('coach-merges.json').providerLag || {};   // provider shows a stale/misspelt name we checked
const coachMismatch = [], coachUnchecked = [];
for (const [lid] of Object.entries(TOP10)) {
  let list; try { list = (await get('/api/db/coaches/' + lid)).teams; } catch (e) { coachUnchecked.push(`league ${lid}: ${e.message}`); continue; }
  for (const t of list) {
    const id = club(t.name, +lid);
    if (!id) continue;
    if (!t.checked_at) { coachUnchecked.push(`${t.name}: provider coach list not fetched yet`); continue; }
    if (!t.coach) continue;   // provider names no current coach
    if (lag[id]?.provider === t.coach) continue;
    let assigned = {}; try { assigned = read(`web/coach-data/teams/${id}.json`); } catch {}
    const keys = Object.keys(assigned).map(Number), ours0 = keys.length ? assigned[Math.max(...keys)] : null;
    const ours = (changes.teams?.[id] || []).slice().sort((a, b) => a[0].localeCompare(b[0])).at(-1)?.[1] || ours0;
    const name = ours ? (index.names[ours] || changes.names?.[ours] || ours) : null;
    if (!name || !samePerson(name, t.coach)) coachMismatch.push(`${t.name}: site ${name || 'none'}, provider ${t.coach}${t.start ? ' (since ' + t.start + ')' : ''}`);
  }
}
check('Current coach matches the provider (Top 10 leagues)', coachMismatch);

// 7c. Season simulation: every club of a Top 10 league table is a rated archive club.
const simUnrated = [];
for (const lid of Object.keys(TOP10)) {
  try { const sim = await get('/api/db/sim/' + lid); for (const t of sim.teams || []) if (t.estimated) simUnrated.push(`league ${lid}: ${t.name} not matched to an archive club (add an alias in live-elo.mjs)`); } catch {}
}
check('Season simulation: every club rated', simUnrated);
if (coachUnchecked.length) console.log(`\n_Coach check pending for ${coachUnchecked.length} clubs (provider lists still being collected)._`);

// 8. Club identity: one archive ID per club (reviewed successor clubs excepted).
const norm = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(fc|cf|afc|sc|ac|fk|sk|cd|ud|club|calcio|sv|ssc|as)\b/g, '').replace(/[^a-z0-9]/g, '');
const successors = new Set(['beerschot', 'csepel', 'universitateacraiova', 'wimbledon', 'lommel', 'riga', 'guarani', 'atromitos']); // reviewed: successor clubs, or splits queued for an archive merge
const seen = new Map(), twins = [];
for (const [id, name, c] of teams) { const k = c + '|' + norm(name); if (seen.has(k) && ![...successors].some(s => k.includes(s))) twins.push(`${name} (${id}) and ${seen.get(k)} in ${c}`); else seen.set(k, `${name} (${id})`); }
check('One ID per club', twins, 'New pairs only; reviewed successor clubs and the queued Guarani/Atromitos merge are excepted.');

// 9. One club per archive ID: two matches a day apart in the same league, or a club playing itself,
// means two clubs (or duplicated records) share an ID. Reviewed ones are queued for an archive split.
const merged = [], queued = [];
for (const [id, name, c] of teams) {
  let all; try { all = read(`web/matches/clubs/${id}.json`); } catch { continue; }
  let close = 0, self = 0;
  for (let i = 0; i < all.length; i++) { if (all[i][10] === id) self++; if (i && all[i][2] === c && all[i - 1][2] === c && Date.parse(all[i][0].slice(0, 10)) - Date.parse(all[i - 1][0].slice(0, 10)) <= DAY) close++; }
  if (self || close >= 40) (splits[id] ? queued : merged).push(`${name} (${c}, ${id}): ${close} matches a day apart, ${self} against itself`);
}
check('One club per archive ID', merged, `Queued for an archive split (archive-splits.json): ${queued.length} — ${queued.map(q => q.split(' (')[0]).join(', ')}.`);

// 10. Match estimates: every not-started fixture of a rated league in the 8-day window has a
// pre-match estimate, made from the current live Elo (not an older table).
const unpredicted = [], stalePred = [];
{
  const week = await get('/api/fixtures?window=week'), idx = new Map();
  for (const r of clubs.rows) { const k = r[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/\b(fc|afc|cf)\b/g, '').replace(/[^a-z0-9]/g, ''); if (!idx.has(k)) idx.set(k, []); idx.get(k).push(r); }
  for (const m of week.fixtures || []) {
    if (m.status !== 'NS' || Date.parse(m.date) <= now || !(TOP10[m.league.id] || CUPS[m.league.id])) continue;
    const label = `${m.date.slice(0, 10)} ${m.league.name}: ${m.home.name} – ${m.away.name}`;
    if (!m.prediction) {
      const why = ['home', 'away'].filter(s => lookupClub(clubs.rows, idx, m[s].name, m.league.id).length !== 1).map(s => m[s].name);
      unpredicted.push(label + (why.length ? ` — no single rated club for ${why.join(', ')} (alias in live-elo.mjs, or an unrated promoted club)` : ' — names resolve: estimate not computed yet'));
    } else if (m.prediction.ratingDate < clubs.through) stalePred.push(`${label} — Elo of ${m.prediction.ratingDate}, live Elo is through ${clubs.through}`);
  }
}
check('Every upcoming match has an estimate (Top 10 leagues, UEFA cups)', unpredicted);
check('Estimates use the current Elo', stalePred, 'Estimates are recomputed after each Elo update until kickoff.');

// 11. Cup pages name the coaches the team pages name (last 120 days of UEFA cup results).
const cupNoCoach = [];
for (const slug of ['champions-league', 'europa-league', 'conference-league']) {
  const staff = read(`web/coach-data/cups/${slug}.json`), since = iso(now - 120 * DAY);
  for (const [date, h, a] of read(`web/cups/${slug}/results.json`)) if (date >= since) for (const [x, y] of [[h, a], [a, h]]) if (!staff[`${date}|${x}|${y}`]) cupNoCoach.push(`${slug} ${date}: ${x} (v ${y})`);
}
check('Cup pages show both coaches', cupNoCoach, 'Run tools/build_cup_coaches.py (part of the archive rebuild); a remaining gap means the team page has no coach either.');

// 12. One Elo everywhere: the season simulation uses the live Elo of the same day.
const eloDrift = [];
{
  const live = new Map(clubs.rows.map(r => [r[6], r[2]]));
  for (const lid of Object.keys(TOP10)) {
    let sim; try { sim = await get('/api/db/sim/' + lid); } catch { continue; }
    const lag = Date.parse(elo.updatedAt) - Date.parse(sim.generatedAt);
    if (lag > 3 * 3600000) { eloDrift.push(`league ${lid}: simulation is ${Math.round(lag / 3600000)} h older than the live Elo`); continue; }
    if (lag > 0) continue; // a final arrived after this run: the next run (≤ 2 h) picks it up
    for (const t of sim.teams || []) if (t.archiveId && live.has(t.archiveId) && Math.abs(live.get(t.archiveId) - t.elo) > 0.05) eloDrift.push(`league ${lid}: ${t.name} ${t.elo.toFixed(1)} in the simulation, ${live.get(t.archiveId).toFixed(1)} live`);
  }
}
check('Simulation Elo matches the live Elo', eloDrift, 'The simulation runs every 2 hours; a newer final in between shows here until the next run.');

// 13. Simulation integrity: odds add up, nothing finished is simulated again, results are recent.
const simBad = [];
{
  const done = new Set((clubs.applied || []).map(a => a.homeId + '|' + a.awayId));
  for (const lid of Object.keys(TOP10)) {
    let s; try { s = await get('/api/db/sim/' + lid); } catch { simBad.push(`league ${lid}: no simulation`); continue; }
    const title = s.teams.reduce((a, t) => a + (t.positions?.[0] || 0), 0);
    if (Math.abs(title - 1) > 0.002) simBad.push(`league ${lid}: title odds add up to ${(title * 100).toFixed(1)}%`);
    // Every zone holds as many clubs as it has places: the odds of a zone add up to its places.
    for (const z of s.zones || []) { const sum = s.teams.reduce((a, t) => a + (t.zoneOdds?.[z.label] || 0), 0); if (Math.abs(sum - z.ranks.length) > 0.003 * z.ranks.length) simBad.push(`league ${lid}: "${z.label}" odds add up to ${(sum * 100).toFixed(1)}% for ${z.ranks.length} place(s)`); }
    if (s.checks?.duplicates?.length) simBad.push(`league ${lid}: fixtures listed twice: ${s.checks.duplicates.join(', ')}`);
    const arch = new Map(s.teams.map(t => [t.providerId, t.archiveId]));
    for (const [h, a, date] of s.fixtures || []) if (Date.parse(date) < Date.parse(s.generatedAt) - 3 * 3600000 && done.has(arch.get(h) + '|' + arch.get(a))) simBad.push(`league ${lid}: a finished match (${date.slice(0, 10)}) is still simulated`);
    if (now - Date.parse(s.generatedAt) > 6 * 3600000) simBad.push(`league ${lid}: simulation is ${Math.round((now - Date.parse(s.generatedAt)) / 3600000)} h old`);
  }
  try { const d = await get('/api/db/daily'); if (now - Date.parse(d.generatedAt) > 6 * 3600000) simBad.push('The Daily Ordinal is more than 6 h old');
    // "Match of the week" is a match of the next 7 days; a later one (to 30 days) is "the biggest upcoming match".
    for (const h of [...(d.allHeadlines || d.headlines || []), ...(d.continuing || [])]) if (h.kind === 'BIG MATCH' && h.figure?.date) { const days = (Date.parse(h.figure.date) - Date.parse(d.generatedAt)) / 864e5;
      if (/match of the week/i.test(h.en) ? days > 7 : days > 30) simBad.push(`The Daily Ordinal: "${h.title.en}" is ${days.toFixed(0)} days ahead`); }
    // The edition includes every result the ratings have, unless it is younger than an hour (the next
    // edition follows within ~30 minutes of a result).
    if (d.resultsThrough?.ids) { const known = new Set(d.resultsThrough.ids), lv = await get('/api/elo/live'), miss = ((lv.clubs || lv).applied || []).filter(a => !known.has(a.id) && a.date >= (d.resultsThrough.last?.date || ''));
      if (miss.length && now - Date.parse(d.generatedAt) > 60 * 60000) simBad.push(`The Daily Ordinal misses ${miss.length} result(s) the ratings already have, ${Math.round((now - Date.parse(d.generatedAt)) / 60000)} min after its edition`); }
    // One Elo change per match on every page: the Daily's figure is the live ratings' change, rounded once.
    { const lv = await get('/api/elo/live'), raw = new Map(((lv.clubs || lv).applied || []).map(a => [a.id, a])), r1 = x => Math.sign(x) * Math.round(Math.abs(x) * 10 + 1e-9) / 10;
      for (const m of d.impacts || d.matchImpacts || []) { const a = raw.get(m.id); if (!a) continue;
        for (const [side, dl] of [['home', a.homeDelta], ['away', a.awayDelta]]) if (m[side]?.delta != null && m[side].delta !== r1(dl)) simBad.push(`Elo change differs for match ${m.id} (${side}): Daily ${m[side].delta}, ratings ${r1(dl)}`); } }
    // The list of matches that decide the most is in order, across leagues.
    const imp = d.importance || []; if (imp.some((m, i) => i && m.index > imp[i - 1].index)) simBad.push('The Daily Ordinal: "matches that decide the most" is not in order of importance'); } catch { simBad.push('The Daily Ordinal is missing'); }
}
check('Season simulation is consistent and fresh', simBad);

// 13b. Season rules (web/league-rules.json) against the provider's table: same number of clubs, and
// the relegation, relegation play-off and European play-off places where the rules list them.
const ruleBad = [];
{
  const {zoneKind} = await import('../web/sim-engine.mjs');
  const rules = JSON.parse(fs.readFileSync(new URL('../web/league-rules.json', import.meta.url))).leagues;
  for (const [lid, r] of Object.entries(rules)) {
    let s; try { s = await get('/api/db/sim/' + lid); } catch { continue; }
    if (s.teams.length !== r.teams) ruleBad.push(`${r.name}: ${s.teams.length} clubs in the table, the rules say ${r.teams}`);
    const ranksOf = k => (s.zones || []).filter(z => zoneKind(z.label) === k).flatMap(z => z.ranks).sort((a, b) => a - b).join(',');
    for (const [key, kind] of [['relegation', 'relegation'], ['relegationPlayoff', 'relegation-playoff'], ['europePlayoff', 'europe-playoff']])
      if (r[key] && r.format !== 'split' && ranksOf(kind) !== r[key].join(',')) ruleBad.push(`${r.name}: ${kind} places ${ranksOf(kind) || 'none'} in the table, ${r[key].join(',')} in the rules`);
  }
}
check('Season rules match the league tables', ruleBad, 'web/league-rules.json holds each league\'s format for the season, with its source; update it when a league changes format.');

// 14. Records: a club above its best weekly close holds a new all-time high. Every club shown as a
// record or near-record must agree with the live Elo and the archive peak.
const recordBad = [];
try {
  const d = await get('/api/db/daily'), peaks = new Map((await get('/peaks-clubs.json')).rows.map(p => [p[0], p[3]]));
  const live = new Map((clubs.rows || []).map(r => [r[6], r[2]]));
  for (const p of d.nearPeaks || []) {
    const elo = live.get(p.id), peak = peaks.get(p.id);
    if (elo == null || peak == null) continue;
    const gap = Math.round((peak - elo) * 10) / 10;
    if (Math.abs(gap - p.gap) > 0.6) recordBad.push(`${p.name}: daily says ${p.gap} below the peak, live Elo says ${gap}`);
  }
  for (const h of [...(d.headlines || []), ...(d.continuing || [])]) if (h.kind === 'RECORD') {
    const id = h.id;
    if (id && peaks.has(id) && live.get(id) <= peaks.get(id)) recordBad.push(`${h.title?.en || h.en}: live Elo ${live.get(id).toFixed(1)} is not above the peak ${peaks.get(id).toFixed(1)}`);
  }
} catch (e) { recordBad.push('Records could not be checked: ' + e.message); }
check('Records agree with the live Elo', recordBad, 'The team page shows max(archive peak, live Elo) as the all-time high; the daily lists use the same numbers.');
// A Daily probability is the published one (review Dec 2026: the upset story printed the expected score, 23.2%,
// where the pages showed a 13% chance of winning, from an estimate recorded after kickoff). The figure must be
// the winner's 1X2 share of the stored estimate, rounded as the pages round it, and that estimate verified.
const dailyProbBad = [];
try {
  const d = await get('/api/db/daily');
  for (const h of [...(d.headlines || []), ...(d.continuing || [])].filter(h => h.kind === 'UPSET')) {
    const fx = h.figure?.fixture, label = h.title?.en || h.en;
    if (!fx) { dailyProbBad.push(`${label}: no match behind the figure`); continue; }
    const day = (h.figure.date || '').slice(0, 10);
    let m = null;
    for (let k = 0; k < 9 && !m; k++) { const t = new Date(Date.now() - k * 86400000).toISOString().slice(0, 10); if (day && t !== day) continue;
      try { m = ((await get('/api/fixtures?date=' + t)).fixtures || []).find(x => x.id === fx) || null; } catch {} }
    if (!m?.prediction) { dailyProbBad.push(`${label}: match ${fx} or its estimate not found`); continue; }
    const p = m.prediction, e = p.expectedHome, dd = 4 * p.drawRate * e * (1 - e), pr = [e - dd / 2, dd, 1 - e - dd / 2];
    const q = pr.map(n => Math.floor(n * 100)), rest = 100 - q.reduce((a, b) => a + b, 0);
    pr.map((n, i) => [n * 100 - q[i], i]).sort((a, b) => b[0] - a[0]).slice(0, rest).forEach(([, i]) => q[i]++);
    const shown = m.goals.home > m.goals.away ? q[0] : q[2];
    if (p.verified !== true) dailyProbBad.push(`${label}: the estimate was not locked before kickoff`);
    if (String(h.figure.value) !== shown + '%') dailyProbBad.push(`${label}: Daily says ${h.figure.value}, the match pages show ${shown}%`);
  }
} catch (e) { dailyProbBad.push('Daily probabilities could not be checked: ' + e.message); }
check('Daily probabilities match the pages and were locked before kickoff', dailyProbBad, 'Chance of winning = the 1X2 share of the stored estimate, never the expected score.');

// 15. One Elo per club on every page: the team page, the rankings (live snapshot), the Ordinal Index
// (same quantiles as the team page) and the daily stories must show the same rating.
const crossBad = [];
try {
  const live = new Map((clubs.rows || []).map(r => [r[6], r[2]]));
  for (const [id, v] of teamElo) if (live.has(id) && Math.abs(live.get(id) - v) > 0.05) crossBad.push(`${names[id] || id}: team page ${v.toFixed(1)}, rankings ${live.get(id).toFixed(1)}`);
  const oi = await get('/ordinal-index.json'), daily = await get('/api/db/daily');
  const sample = new Set([...(daily.headlines || []).map(h => h.id).filter(Boolean), ...[...(clubs.rows || [])].sort((a, b) => b[2] - a[2]).slice(0, 15).map(r => r[6])]);
  for (const c of oi.clubs.filter(c => sample.has(c.id))) {
    const hist = await get(`/history/clubs/${c.id}.json`), v = hist.map(p => p[1]).sort((a, b) => a - b), n = v.length;
    let acc = c.q[0]; const q = c.q.map((d, i) => i ? (acc += d) : acc);
    for (let k = 0; k <= 100; k++) if (q[k] !== v[Math.floor(k * (n - 1) / 100 + 0.5)]) { crossBad.push(`${c.name}: Ordinal Index table differs from the weekly file the team page reads`); break; }
  }
  // The daily runs every 2 hours: a club that played since it was written moves on in between.
  const since = String(daily.generatedAt || '').slice(0, 10), playedSince = new Set(clubs.applied.filter(a => a.date.slice(0, 10) >= since).flatMap(a => [a.homeId, a.awayId]));
  for (const h of [...(daily.headlines || []), ...(daily.continuing || [])]) {
    const v = parseFloat(String(h.figure?.value ?? '').replace(/,/g, ''));
    if (h.kind === 'RECORD' && h.id && live.has(h.id) && !playedSince.has(h.id) && Number.isFinite(v) && Math.abs(v - live.get(h.id)) > 0.05)
      crossBad.push(`${h.title?.en || h.id}: daily shows ${v}, live Elo ${live.get(h.id).toFixed(1)}`);
  }
} catch (e) { crossBad.push('Cross-page check could not run: ' + e.message); }
check('One Elo per club on every page', crossBad, 'Team page, rankings, Ordinal Index and the daily stories read the same live rating.');

// 16. Performance figures add up (review Dec 2026: late estimates were in the all-model table): one rule for
// every table, the total is the sum of the models, the v4 list is exactly its scored matches, and 'waiting for a
// result' holds only matches that have not ended.
const perfBad = [];
try {
  const d = await get('/api/db/performance'), S = d.states || {};
  if (d.overall && d.rule !== 'captured-before-kickoff') perfBad.push(`all-model table not built with the before-kickoff rule (rule: ${d.rule || 'none'})`);
  if (d.overall && d.models) { const sum = Object.values(d.models).reduce((a, m) => a + (m.matches || 0), 0);
    if (sum !== d.overall.matches) perfBad.push(`all-model total ${d.overall.matches} ≠ sum of the models ${sum}`); }
  if ((d.current?.matches || 0) !== (d.matches || []).length) perfBad.push(`v4 headline ${d.current?.matches || 0} matches, list ${(d.matches || []).length}`);
  if ((d.current?.matches || 0) !== (S.scored || 0)) perfBad.push(`v4 headline ${d.current?.matches || 0}, scored state ${S.scored || 0}`);
  const open = (S.published || 0) + (S.inPlay || 0) + (S.awaiting || 0);
  if ((d.pendingByModel?.['ordinal-xi-v4-live'] || 0) !== open) perfBad.push(`v4 waiting ${d.pendingByModel?.['ordinal-xi-v4-live'] || 0} ≠ not-ended ${open}`);
} catch (e) { perfBad.push('Performance check could not run: ' + e.message); }
check('Performance figures add up, late estimates excluded', perfBad, 'Only estimates recorded before kickoff are scored, in every table.');

// 17 and 18. World pages for the clubs and leagues of the last three days: at most one current coach and no
// overlapping spells; every team and league endpoint answers with content.
const coachSpellBad = [], linkBad = [];
try {
  const days = [0, 1, 2].map(k => new Date(Date.now() - k * 86400000).toISOString().slice(0, 10));
  const fx = (await Promise.all(days.map(d => get('/api/fixtures?date=' + d).catch(() => ({fixtures: []}))))).flatMap(x => x.fixtures || []);
  const teams = [...new Map(fx.filter(m => m.prediction).flatMap(m => [[m.home.id, m.home.name], [m.away.id, m.away.name]])).entries()].slice(0, 40);
  const leagues = [...new Set(fx.filter(m => m.prediction).map(m => m.league.id))].slice(0, 15);
  for (const [id, nm] of teams) {
    try { const t = await get('/api/db/team/' + id);
      if (!t.team?.name) linkBad.push(`team ${nm} (${id}): empty answer`);
      const cur = (t.coaches || []).filter(c => c.current);
      if (cur.length > 1) coachSpellBad.push(`${nm}: ${cur.length} current coaches (${cur.map(c => c.name).join(', ')})`);
      const cs = t.coaches || []; for (let i = 1; i < cs.length; i++) { const c = cs[i], nx = cs[i - 1]; if (c.end && nx.start && c.end > nx.start && c.id !== nx.id) coachSpellBad.push(`${nm}: ${c.name}'s spell (to ${c.end}) runs past ${nx.name}'s start (${nx.start})`); }
    } catch (e) { linkBad.push(`team ${nm} (${id}): ${e.message}`); }
  }
  for (const id of leagues) { try { const l = await get('/api/db/league/' + id); if (!l.league?.name) linkBad.push(`league ${id}: empty answer`); } catch (e) { linkBad.push(`league ${id}: ${e.message}`); } }
} catch (e) { linkBad.push('World check could not run: ' + e.message); }
check('One current coach, no overlapping spells (world pages)', coachSpellBad, 'Spells without an end date end where the next coach starts; only the newest can be current.');
check('Team and league links return content', linkBad);

const failed = checks.filter(c => !c.ok);
const md = [`# Ordinal XI audit — ${new Date().toISOString().slice(0, 16)}Z`, '', `Base: ${BASE} · archive date ${baseline} · live Elo through ${clubs.through}`, '',
  ...checks.map(c => `- ${c.ok ? '✅' : '❌'} **${c.name}**${c.ok ? '' : ` — ${c.total} problem(s)`}`),
  ...failed.flatMap(c => ['', `## ${c.name}`, c.note && `_${c.note}_`, ...c.problems.map(p => '- ' + p), c.total > c.problems.length && `- … ${c.total - c.problems.length} more`].filter(Boolean))].join('\n');
fs.writeFileSync('audit-report.json', JSON.stringify({at: new Date().toISOString(), base: BASE, checks}, null, 1));
fs.writeFileSync('audit-report.md', md);
console.log(md);
process.exit(failed.length ? 1 : 0);
