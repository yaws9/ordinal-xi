// Finished matches that a published season simulation still plays: the result is already in the live
// Elo, the simulation was made before it. Prints {"stale": [...]} and exits 0; the health check starts
// the season simulation when the list is not empty.
// node tools/sim-stale.mjs [BASE]
const BASE = process.argv[2] || 'https://ordinal-xi.yaws99.workers.dev';
const LEAGUES = [39, 140, 135, 78, 61, 94, 88, 144, 203, 197];
const get = async p => { const r = await fetch(BASE + p, {headers: {'cache-control': 'no-cache'}}); if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); };
const live = await get('/api/elo/live');
const done = new Map();
for (const a of live.clubs.applied || []) { const [day, h, w, gh, ga] = a.fingerprint.split('|'); done.set(h + '|' + w, {day, score: gh + '–' + ga, league: a.league}); }
const stale = [];
for (const l of LEAGUES) {
  let s; try { s = await get('/api/db/sim/' + l); } catch { continue; }
  const arch = new Map(s.teams.map(t => [t.providerId, t]));
  for (const [h, a, date] of s.fixtures || []) {
    const H = arch.get(h), A = arch.get(a), f = H?.archiveId && A?.archiveId && done.get(H.archiveId + '|' + A.archiveId);
    if (f && Math.abs(Date.parse(f.day) - Date.parse(String(date).slice(0, 10))) <= 2 * 864e5)
      stale.push({league: l, match: `${H.name} ${f.score} ${A.name}`, date: f.day, simulatedAt: s.generatedAt});
  }
}
console.log(JSON.stringify({stale}));
