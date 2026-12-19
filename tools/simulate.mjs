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
const summary = {}, failed = [];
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
  // Bring the table up to date: a result the provider's daily table does not have yet (a match
  // finished after the table was fetched, or still listed as open in the fixtures) is added from
  // the fixtures or the live Elo feed, so it is never simulated again.
  const liveFinal = new Map();
  for (const a of live.clubs.applied || []) {
    if (a.league !== league) continue;
    const [day, hId, aId, gh, ga] = a.fingerprint.split('|');
    liveFinal.set(hId + '|' + aId, {day, gh: +gh, ga: +ga});
  }
  const byArchive = new Map(teams.map((t, i) => [t.archiveId, i]));
  const finals = [], open = [], adjusted = [];
  for (const m of src.fixtures) {
    if (!pos.has(m.home.id) || !pos.has(m.away.id) || DEAD.has(m.status)) continue;
    const h = pos.get(m.home.id), a = pos.get(m.away.id);
    if (FINAL.has(m.status) && Number.isInteger(m.goals?.home)) { finals.push({h, a, gh: m.goals.home, ga: m.goals.away, date: m.date}); continue; }
    if (FINAL.has(m.status)) continue;
    const lf = teams[h].archiveId && teams[a].archiveId ? liveFinal.get(teams[h].archiveId + '|' + teams[a].archiveId) : null;
    if (lf && Math.abs(Date.parse(lf.day) - Date.parse(String(m.date).slice(0, 10))) <= 2 * 86400000) { finals.push({h, a, gh: lf.gh, ga: lf.ga, date: m.date, live: true}); continue; }
    open.push(m);
  }
  open.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // Per team: finals the table has not counted yet (its played count is behind) are added, latest first.
  for (let i = 0; i < teams.length; i++) {
    const mine = finals.filter(f => f.h === i || f.a === i).sort((x, y) => String(x.date).localeCompare(String(y.date)));
    const missing = mine.length - teams[i].played;
    if (missing <= 0) continue;
    for (const f of mine.slice(-missing)) {
      const home = f.h === i, gf = home ? f.gh : f.ga, ga = home ? f.ga : f.gh;
      teams[i].points += gf > ga ? 3 : gf === ga ? 1 : 0; teams[i].gd += gf - ga; teams[i].played += 1;
      adjusted.push(`${teams[i].name}: ${teams[f.h].name} ${f.gh}-${f.ga} ${teams[f.a].name}`);
    }
  }
  const left = open.map(m => [pos.get(m.home.id), pos.get(m.away.id)]);
  const n = teams.length;
  const seed = league * 1000003 + Number(src.fixturesAt?.slice(0, 10).replace(/-/g, '') || 0);
  // One simulation of the rest of the season; `fixed` pins results (1 / 0.5 / 0) by fixture index.
  function play(runs, fixed = {}, s = seed) {
    const rand = rng(s), counts = teams.map(() => new Array(n).fill(0)), pts = new Float64Array(n), hist = teams.map(() => new Map());
    for (let run = 0; run < runs; run++) {
      const p = teams.map(t => t.points), g = teams.map(t => t.gd), e = teams.map(t => t.elo);
      for (let k = 0; k < left.length; k++) {
        const [h, a] = left[k];
        const ex = 1 / (1 + 10 ** (-(e[h] - e[a] + teams[h].home) / 400)), d = 4 * drawRate * ex * (1 - ex);
        // Every match draws the same random numbers whether or not its result is pinned, so runs with
        // different pinned results share everything else (common random numbers).
        const u = rand(), m1 = rand(), m2 = rand();
        let out = fixed[k];
        if (out == null) out = u < ex - d / 2 ? 1 : u < ex + d / 2 ? 0.5 : 0;
        const margin = out === 0.5 ? 0 : 1 + (m1 < 0.4) + (m2 < 0.15);
        if (out === 1) { p[h] += 3; g[h] += margin; g[a] -= margin; } else if (out === 0) { p[a] += 3; g[a] += margin; g[h] -= margin; } else { p[h]++; p[a]++; }
        const delta = K * (out - ex) * (margin <= 1 ? 1 : margin === 2 ? 1.5 : (11 + margin) / 8); e[h] += delta; e[a] -= delta;
      }
      const order = [...teams.keys()].map(i => [p[i], g[i], rand(), i]).sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2]);
      order.forEach(([, , , i], place) => { counts[i][place]++; });
      for (let i = 0; i < n; i++) { pts[i] += p[i]; hist[i].set(p[i], (hist[i].get(p[i]) || 0) + 1); }
    }
    return {counts, pts, hist};
  }
  const {counts, pts, hist} = play(RUNS);
  // Final points: most likely value, median, 50% and 90% ranges.
  const spread = h => {
    const xs = [...h.entries()].sort((a, b) => a[0] - b[0]), q = f => { let c = 0; for (const [v, k] of xs) { c += k; if (c >= f * RUNS) return v; } return xs.at(-1)[0]; };
    return {mode: xs.reduce((a, b) => b[1] > a[1] ? b : a)[0], p5: q(0.05), p25: q(0.25), p50: q(0.5), p75: q(0.75), p95: q(0.95)};
  };
  // Checks before publishing: odds add up, no fixture twice, every club's season adds up.
  const titleSum = counts.reduce((s, c) => s + c[0], 0) / RUNS;
  const pairs = new Map(); for (const m of open) { const k = m.home.id + '-' + m.away.id; pairs.set(k, (pairs.get(k) || 0) + 1); }
  const duplicates = [...pairs].filter(([, c]) => c > 1).map(([k]) => k);
  const remainingByTeam = teams.map((t, i) => left.filter(([h, a]) => h === i || a === i).length);
  const seasonLength = teams.map((t, i) => t.played + remainingByTeam[i]);
  const uneven = new Set(seasonLength).size > 1 ? teams.map((t, i) => `${t.name} ${t.played}+${remainingByTeam[i]}`) : [];
  const checks = {titleSum: Math.round(titleSum * 10000) / 10000, duplicates, uneven, adjusted, liveResultsUsed: finals.filter(f => f.live).length};
  if (Math.abs(titleSum - 1) > 0.001 || duplicates.length) { console.error(`league ${league}: checks failed`, JSON.stringify(checks)); failed.push(league); continue; }
  // Key matches: the next two rounds' matches of the title contenders, each result pinned in turn.
  const contenders = teams.map((t, i) => [i, counts[i][0] / RUNS]).filter(([, p]) => p >= 0.02).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([i]) => i);
  const rounds = [...new Set(open.filter(m => Date.parse(m.date) > Date.now()).map(m => m.round).filter(Boolean))].slice(0, 2);
  const keyMatches = [];
  open.forEach((m, k) => {
    if (Date.parse(m.date) <= Date.now() || (rounds.length && !rounds.includes(m.round))) return;
    const [h, a] = left[k];
    const watch = contenders.filter(i => i === h || i === a);
    if (!watch.length) return;
    const odds = [1, 0.5, 0].map(r => play(4000, {[k]: r}, seed + k + 1).counts);
    keyMatches.push({home: m.home.id, away: m.away.id, date: m.date, round: m.round,
      title: Object.fromEntries(contenders.map(i => [teams[i].providerId, odds.map(c => Math.round(c[i][0] / 4000 * 1000) / 1000)]))});
  });
  // Zones from the official table: ranks sharing a description (title, Europe, relegation...).
  const zones = [];
  for (const t of [...teams].sort((a, b) => a.rank - b.rank)) {
    if (!t.zone) continue;
    const z = zones.find(z => z.label === t.zone); if (z) z.ranks.push(t.rank); else zones.push({label: t.zone, ranks: [t.rank]});
  }
  // Match importance: for every match of the next two rounds, how much the season's outcome depends
  // on it. Each result is pinned in turn with the same random numbers. For each zone (title, each
  // European place, relegation) the share of that zone that changes hands between a home win and an
  // away win is summed over all clubs and halved; the index is the largest of these, in percentage
  // points (0-100), and names its zone.
  const zoneSets = [{label: 'Title', ranks: [1]}, ...zones];
  const importance = [];
  open.forEach((m, k) => {
    if (Date.parse(m.date) <= Date.now() || (rounds.length && !rounds.includes(m.round))) return;
    const [hw, , aw] = [1, 0.5, 0].map(r => play(3000, {[k]: r}, seed + 7919).counts);
    const share = (c, i, z) => z.ranks.reduce((s, r) => s + c[i][r - 1], 0) / 3000;
    let total = 0, zoneMax = null, top = null;
    const byZone = {};
    for (const z of zoneSets) {
      let moved = 0;
      for (let i = 0; i < n; i++) { const dlt = share(hw, i, z) - share(aw, i, z); moved += Math.abs(dlt); if (!top || Math.abs(dlt) > Math.abs(top.swing)) top = {team: teams[i].providerId, name: teams[i].name, zone: z.label, swing: Math.round(dlt * 1000) / 1000}; }
      byZone[z.label] = Math.round(moved / 2 * 1000) / 1000; if (moved / 2 > total) { total = moved / 2; zoneMax = z.label; }
    }
    importance.push({home: m.home.id, away: m.away.id, homeName: teams[left[k][0]].name, awayName: teams[left[k][1]].name, homeArchive: teams[left[k][0]].archiveId, awayArchive: teams[left[k][1]].archiveId,
      date: m.date, round: m.round, index: Math.round(total * 1000) / 10, zone: zoneMax, byZone, top: top && {...top, archiveId: teams.find(t => t.providerId === top.team)?.archiveId}});
  });
  importance.sort((a, b) => b.index - a.index);
  // Title odds over time: one entry per day, carried from the previous run (for the weekly change).
  let history = [];
  try { const prev = await get('/api/db/sim/' + league); if (prev.season === src.season) history = (prev.history || []).filter(h => h.date !== new Date().toISOString().slice(0, 10)); } catch {}
  history.push({date: new Date().toISOString().slice(0, 10), title: Object.fromEntries(teams.map((t, i) => [t.providerId, Math.round(counts[i][0] / RUNS * 10000) / 10000]).filter(([, v]) => v > 0))});
  history = history.slice(-120);
  const result = {league, season: src.season, generatedAt: new Date().toISOString(), runs: RUNS, remaining: left.length, drawRate, K, history,
    // The matches still to play, so the page can rerun the season with results a visitor picks.
    fixtures: open.map(m => [m.home.id, m.away.id, m.date, m.round]),
    inputs: {fixturesAt: src.fixturesAt, standingsAt: src.standingsAt, eloThrough: live.clubs.through}, zones,
    checks, keyMatches, importance: importance.slice(0, 12),
    teams: teams.map((t, i) => ({...t, expectedPoints: Math.round(pts[i] / RUNS * 10) / 10, pointsRange: spread(hist[i]),
      positions: counts[i].map(c => Math.round(c / RUNS * 10000) / 10000),
      zoneOdds: Object.fromEntries(zones.map(z => [z.label, Math.round(z.ranks.reduce((s, r) => s + counts[i][r - 1], 0) / RUNS * 10000) / 10000]))}))
      .sort((a, b) => b.expectedPoints - a.expectedPoints)};
  fs.writeFileSync(`${OUT}/${league}.json`, JSON.stringify(result));
  summary[league] = {season: src.season, remaining: left.length, checks: {titleSum: checks.titleSum, liveResultsUsed: checks.liveResultsUsed, adjusted: adjusted.length, uneven: uneven.length}, unrated: teams.filter(t => t.estimated).map(t => t.name),
    leader: result.teams[0].name, titleOdds: result.teams[0].positions[0],
    table: [...teams].sort((a, b) => a.rank - b.rank).slice(0, 3).map(t => `${t.name} ${t.points}p/${t.played} Elo ${Math.round(t.elo)}`)};
}
console.log(JSON.stringify(summary, null, 1));
if (failed.length) console.error('Not published (checks failed, previous result kept): ' + failed.join(', '));
