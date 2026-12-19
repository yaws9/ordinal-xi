// Season simulation: the rest of each Top 10 league season played N times from today's live Elo.
// node tools/simulate.mjs OUT_DIR [N] [BASE]   -> OUT_DIR/<league>.json (served at /api/db/sim/<league>)
// Inputs from the live site: /api/db/sim-source/<league> (season fixtures + official table, daily)
// and /api/elo/live. Each run updates ratings as it goes (K=12, the archive's club K), so a team on
// a streak in one simulated season carries it forward. Points ties: goal difference, then a coin.
import fs from 'node:fs';
import {lookupClub} from '../live-runtime/worker/live-elo.mjs';
import ratings from '../live-runtime/worker/ratings.mjs';
import {SIM_LEAGUES} from '../live-runtime/worker/sim-source.mjs';

const [OUT = 'sim-out', N = '20000', BASE = 'https://ordinal-xi.yaws99.workers.dev'] = process.argv.slice(2);
const RUNS = Number(N), K = 12, FINAL = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']), DEAD = new Set(['CANC', 'ABD']);
const get = async p => { const r = await fetch(BASE + p, {headers: {'cache-control': 'no-cache'}}); if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/\b(fc|afc|cf)\b/g, '').replace(/[^a-z0-9]/g, '');
// Small, fast, seeded generator so a day's numbers can be reproduced.
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const live = await get('/api/elo/live');
const rows = live.clubs.rows, index = new Map();
for (const r of rows) { const k = norm(r[0]); if (!index.has(k)) index.set(k, []); index.get(k).push(r); }
const drawRate = live.clubs.drawRate ?? ratings.drawRate;
fs.mkdirSync(OUT, {recursive: true});
const summary = {};
for (const league of SIM_LEAGUES) {
  let src; try { src = await get('/api/db/sim-source/' + league); } catch { continue; }
  const table = (src.standings || [])[0];
  if (!table?.length || !src.fixtures?.length) continue;
  const teams = table.map(r => {
    const hit = lookupClub(rows, index, r.team.name, league);
    return {providerId: r.team.id, name: r.team.name, archiveId: hit.length === 1 ? hit[0][6] : null,
            elo: hit.length === 1 ? hit[0][2] : null, home: hit.length === 1 ? hit[0][5] : null,
            points: r.points, played: r.played, gd: r.goalsDiff, rank: r.rank, zone: r.description};
  });
  // Clubs the archive does not rate yet (promoted): the league's weakest rated level.
  const rated = teams.filter(t => t.elo != null).map(t => t.elo).sort((a, b) => a - b);
  const floor = rated.length ? rated[Math.floor(rated.length * 0.1)] : 1500;
  const homes = teams.filter(t => t.home != null).map(t => t.home), avgHome = homes.length ? homes.reduce((a, b) => a + b) / homes.length : 60;
  for (const t of teams) { t.estimated = t.elo == null; t.elo ??= floor; t.home ??= avgHome; }
  const pos = new Map(teams.map((t, i) => [t.providerId, i]));
  const open = src.fixtures.filter(m => !FINAL.has(m.status) && !DEAD.has(m.status) && pos.has(m.home.id) && pos.has(m.away.id))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const left = open.map(m => [pos.get(m.home.id), pos.get(m.away.id)]);
  const n = teams.length, counts = teams.map(() => new Array(n).fill(0)), pts = new Float64Array(n);
  const rand = rng(league * 1000003 + Number(src.fixturesAt?.slice(0, 10).replace(/-/g, '') || 0));
  for (let run = 0; run < RUNS; run++) {
    const p = teams.map(t => t.points), g = teams.map(t => t.gd), e = teams.map(t => t.elo);
    for (const [h, a] of left) {
      const ex = 1 / (1 + 10 ** (-(e[h] - e[a] + teams[h].home) / 400)), d = 4 * drawRate * ex * (1 - ex), u = rand();
      const out = u < ex - d / 2 ? 1 : u < ex + d / 2 ? 0.5 : 0;
      const margin = out === 0.5 ? 0 : 1 + (rand() < 0.4) + (rand() < 0.15);
      if (out === 1) { p[h] += 3; g[h] += margin; g[a] -= margin; } else if (out === 0) { p[a] += 3; g[a] += margin; g[h] -= margin; } else { p[h]++; p[a]++; }
      const delta = K * (out - ex); e[h] += delta; e[a] -= delta;
    }
    const order = [...teams.keys()].map(i => [p[i], g[i], rand(), i]).sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2]);
    order.forEach(([, , , i], place) => { counts[i][place]++; });
    for (let i = 0; i < n; i++) pts[i] += p[i];
  }
  // Zones from the official table: ranks sharing a description (title, Europe, relegation...).
  const zones = [];
  for (const t of [...teams].sort((a, b) => a.rank - b.rank)) {
    if (!t.zone) continue;
    const z = zones.find(z => z.label === t.zone); if (z) z.ranks.push(t.rank); else zones.push({label: t.zone, ranks: [t.rank]});
  }
  // Title odds over time: one entry per day, carried from the previous run (for the weekly change).
  let history = [];
  try { const prev = await get('/api/db/sim/' + league); if (prev.season === src.season) history = (prev.history || []).filter(h => h.date !== new Date().toISOString().slice(0, 10)); } catch {}
  history.push({date: new Date().toISOString().slice(0, 10), title: Object.fromEntries(teams.map((t, i) => [t.providerId, Math.round(counts[i][0] / RUNS * 10000) / 10000]).filter(([, v]) => v > 0))});
  history = history.slice(-120);
  const result = {league, season: src.season, generatedAt: new Date().toISOString(), runs: RUNS, remaining: left.length, drawRate, K, history,
    // The matches still to play, so the page can rerun the season with results a visitor picks.
    fixtures: open.map(m => [m.home.id, m.away.id, m.date, m.round]),
    inputs: {fixturesAt: src.fixturesAt, standingsAt: src.standingsAt, eloThrough: live.clubs.through}, zones,
    teams: teams.map((t, i) => ({...t, expectedPoints: Math.round(pts[i] / RUNS * 10) / 10,
      positions: counts[i].map(c => Math.round(c / RUNS * 10000) / 10000),
      zoneOdds: Object.fromEntries(zones.map(z => [z.label, Math.round(z.ranks.reduce((s, r) => s + counts[i][r - 1], 0) / RUNS * 10000) / 10000]))}))
      .sort((a, b) => b.expectedPoints - a.expectedPoints)};
  fs.writeFileSync(`${OUT}/${league}.json`, JSON.stringify(result));
  summary[league] = {season: src.season, remaining: left.length, unrated: teams.filter(t => t.estimated).map(t => t.name),
    leader: result.teams[0].name, titleOdds: result.teams[0].positions[0],
    table: [...teams].sort((a, b) => a.rank - b.rank).slice(0, 3).map(t => `${t.name} ${t.points}p/${t.played} Elo ${Math.round(t.elo)}`)};
}
console.log(JSON.stringify(summary, null, 1));
