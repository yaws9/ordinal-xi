// Season simulation: the rest of each Top 10 league season played N times from today's live Elo.
// node tools/simulate.mjs OUT_DIR [N] [BASE]   -> OUT_DIR/<league>.json (served at /api/db/sim/<league>)
// Inputs from the live site: /api/db/sim-source/<league> (season fixtures + official table, daily)
// and /api/elo/live. Each run updates ratings as it goes (K=12, the archive's club K), so a team on
// a streak in one simulated season carries it forward. Points ties: goal difference, then a coin.
import fs from 'node:fs';
import {lookupClub} from '../live-runtime/worker/live-elo.mjs';
import ratings from '../live-runtime/worker/ratings.mjs';
import {SIM_LEAGUES} from '../live-runtime/worker/sim-source.mjs';
import {readPrevious} from './previous-sim.mjs';
import {outlook} from './outlook.mjs';
import {prepare, seedOf, play as engine, zoneGroups, share, exact, titleAfter, matchStakes} from '../web/sim-engine.mjs';
// Same rounding as web/global.js eloStep: one decimal, symmetric for gains and losses.
const eloStep = x => x == null || !isFinite(x) ? x : Math.sign(x) * Math.round(Math.abs(x) * 10 + 1e-9) / 10;

const [OUT = 'sim-out', N = '20000', BASE = 'https://ordinal-xi.yaws99.workers.dev'] = process.argv.slice(2);
const RULES = JSON.parse(fs.readFileSync(new URL('../web/league-rules.json', import.meta.url), 'utf8'));
const RUNS = Number(N), K = 12, FINAL = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']), DEAD = new Set(['CANC', 'ABD']);
const get = async p => { const r = await fetch(BASE + p, {headers: {'cache-control': 'no-cache'}}); if (!r.ok) throw Object.assign(Error(p + ' ' + r.status), {status: r.status}); return r.json(); };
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
  // The shared engine (web/sim-engine.mjs): the page's scenario tool reproduces these numbers exactly.
  const pubFixtures = open.map(m => [m.home.id, m.away.id]);
  const prep = prepare(teams, pubFixtures), seed = seedOf(league, pubFixtures), ci = teams.map(t => prep.at.get(t.providerId));
  const run = fixed => engine(prep, {runs: RUNS, fixed, drawRate, K, seed});
  const tally = res => {
    const counts = teams.map(() => new Array(n).fill(0)), pts = new Float64Array(n), hist = teams.map(() => new Map());
    for (let r = 0; r < res.runs; r++) for (let i = 0; i < n; i++) { const j = r * n + ci[i], pl = res.place[j], p = res.points[j]; counts[i][pl - 1]++; pts[i] += p; hist[i].set(p, (hist[i].get(p) || 0) + 1); }
    return {counts, pts, hist};
  };
  const base = run({}), {counts, pts, hist} = tally(base);
  // European play-offs (web/league-rules.json europePlayoff, e.g. the Eredivisie's 4th-7th): played
  // in every simulated season, 4th v 7th and 5th v 6th, then the final, each tie decided on the
  // current Elo without home advantage (two legs, or a neutral final); the winner takes the play-off's
  // European place. A cup winner moving the places is not modelled.
  const rule = RULES.leagues?.[league], po = rule?.format === 'league' && rule.europePlayoff?.length === 4 ? rule.europePlayoff : null;
  const poWin = new Float64Array(n);
  if (po) {
    let st = (seedOf(league, pubFixtures) ^ 0x5bd1e995) >>> 0; const rnd = () => { st = (st + 0x6D2B79F5) >>> 0; let x = st; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    const at = new Array(n), tie = (a, b) => rnd() < 1 / (1 + 10 ** (-(teams[a].elo - teams[b].elo) / 400)) ? a : b;
    for (let r = 0; r < base.runs; r++) {
      for (let i = 0; i < n; i++) at[base.place[r * n + ci[i]] - 1] = i;
      const [p4, p5, p6, p7] = po.map(rk => at[rk - 1]);
      poWin[tie(tie(p4, p7), tie(p5, p6))]++;
    }
  }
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
  const checks = {titleSum: exact(titleSum), duplicates, uneven, adjusted, liveResultsUsed: finals.filter(f => f.live).length};
  if (Math.abs(titleSum - 1) > 0.001 || duplicates.length) { console.error(`league ${league}: checks failed`, JSON.stringify(checks)); failed.push(league); continue; }
  // Key matches: the next two rounds' matches of the title contenders, each result pinned in turn.
  const contenders = teams.map((t, i) => [i, counts[i][0] / RUNS]).filter(([, p]) => p >= 0.02).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([i]) => i);
  const rounds = [...new Set(open.filter(m => Date.parse(m.date) > Date.now()).map(m => m.round).filter(Boolean))].slice(0, 2);
  // Every match of these rounds, and every club's next match, played with each result: once, for the key matches, the
  // importance index and the club pages' outlook.
  const ahead = m => Date.parse(m.date) > Date.now(), nextOf = new Set(teams.map((t, i) => left.findIndex(([h, a], k) => (h === i || a === i) && ahead(open[k]))).filter(k => k >= 0));
  const pinned = new Map(); open.forEach((m, k) => { if (ahead(m) && (nextOf.has(k) || !rounds.length || rounds.includes(m.round))) pinned.set(k, [1, 0.5, 0].map(r => run({[k]: r}))); });
  const keyMatches = [];
  open.forEach((m, k) => {
    if (Date.parse(m.date) <= Date.now() || (rounds.length && !rounds.includes(m.round))) return;
    const [h, a] = left[k];
    const watch = contenders.filter(i => i === h || i === a);
    if (!watch.length) return;
    const odds = pinned.get(k);
    const title = titleAfter(odds, contenders.map(i => ci[i]));
    keyMatches.push({home: m.home.id, away: m.away.id, date: m.date, round: m.round,
      title: Object.fromEntries(contenders.map((i, j) => [teams[i].providerId, title[j]])),
      swing: Object.fromEntries(contenders.map((i, j) => [teams[i].providerId, exact(Math.max(...title[j]) - Math.min(...title[j]))]))});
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
  // Zones grouped as the page shows them (1st and 2nd are both "Champions League", not two zones).
  const zoneSets = zoneGroups(zones);
  const importance = [];
  open.forEach((m, k) => {
    if (Date.parse(m.date) <= Date.now() || (rounds.length && !rounds.includes(m.round))) return;
    const [hw, , aw] = pinned.get(k);
    const {total, zone: zoneMax, byZone, top: most} = matchStakes(hw, aw, zoneSets), tm = most && teams[ci.indexOf(most.i)];
    const top = most && {team: tm.providerId, name: tm.name, zone: most.zone, swing: most.swing, ifHomeWin: most.ifHomeWin, ifAwayWin: most.ifAwayWin};
    importance.push({home: m.home.id, away: m.away.id, homeName: teams[left[k][0]].name, awayName: teams[left[k][1]].name, homeArchive: teams[left[k][0]].archiveId, awayArchive: teams[left[k][1]].archiveId,
      date: m.date, round: m.round, index: Math.round(total * 1000) / 10, zone: zoneMax, byZone, top: top && {...top, archiveId: teams.find(t => t.providerId === top.team)?.archiveId}});
  });
  importance.sort((a, b) => b.index - a.index);
  // Title odds over time: one entry per day, carried from the previous run (for the weekly change).
  let history = [], prevSim = null;
  let prev; try { prev = await readPrevious(get, '/api/db/sim/' + league); } catch (e) { console.error(`league ${league}: previous simulation unreadable (${e.message})`); failed.push(league); continue; }
  if (prev?.season === src.season) { prevSim = prev; history = (prev.history || []).filter(h => h.date !== new Date().toISOString().slice(0, 10)); }
  history.push({date: new Date().toISOString().slice(0, 10), title: Object.fromEntries(teams.map((t, i) => [t.providerId, exact(counts[i][0] / RUNS)]).filter(([, v]) => v > 0)),
    // Every other place of the table too, by zone label, since 26 Dec 2026 (the chart of the chosen measure).
    zones: Object.fromEntries(zones.map(z => [z.label, Object.fromEntries(teams.map((t, i) => [t.providerId, Math.round(z.ranks.reduce((s, r) => s + counts[i][r - 1], 0) / RUNS * 1000) / 1000]).filter(([, v]) => v > 0))]))});
  history = history.slice(-120);
  const result = {league, season: src.season, generatedAt: new Date().toISOString(), runs: RUNS, remaining: left.length, drawRate, K, history,
    // The matches still to play, so the page can rerun the season with results a visitor picks.
    fixtures: open.map(m => [m.home.id, m.away.id, m.date, m.round]),
    inputs: {fixturesAt: src.fixturesAt, standingsAt: src.standingsAt, eloThrough: live.clubs.through,
      // The latest result in this simulation, shown on the page ("includes results through ...").
      lastResult: (f => f && {date: f.date, home: teams[f.h].name, away: teams[f.a].name, homeArchive: teams[f.h].archiveId, awayArchive: teams[f.a].archiveId, score: f.gh + '–' + f.ga})(finals.slice().sort((x, y) => String(x.date).localeCompare(String(y.date))).at(-1))}, zones,
    outlook: outlook({base, odds: pinned, clubs: teams.map((t, i) => ({i: ci[i], pid: t.providerId})), fixtures: open.map((m, k) => ({k, home: m.home.id, away: m.away.id, date: m.date})), zones, history}),
    checks, keyMatches, importance: importance.slice(0, 24),
    teams: teams.map((t, i) => ({...t, expectedPoints: Math.round(pts[i] / RUNS * 10) / 10, pointsRange: spread(hist[i]),
      positions: counts[i].map(c => exact(c / RUNS)),
      ...(po ? {europePlayoffWin: exact(poWin[i] / RUNS)} : {}),
      zoneOdds: Object.fromEntries(zones.map(z => [z.label, exact(z.ranks.reduce((s, r) => s + counts[i][r - 1], 0) / RUNS)]))}))
      .sort((a, b) => b.expectedPoints - a.expectedPoints)};
  // Match impact: a match the previous simulation still played and this one counts as a result. Both
  // clubs' table, expected points and place odds before and after, as published. Results that came in
  // together share the change; they are named with it ("together with").
  {
    const was = new Set((prevSim?.fixtures || []).map(f => f[0] + '|' + f[1]));
    // Only matches of the last few days: a long-postponed fixture that the feed marks final late (a
    // September date on 20 Dec) moved nothing and is not a result of this round.
    const fresh = finals.filter(f => was.has(teams[f.h].providerId + '|' + teams[f.a].providerId) && Date.parse(f.date) > Date.now() - 4 * 864e5);
    const P = new Map((prevSim?.teams || []).map(t => [t.providerId, t])), N = new Map(result.teams.map(t => [t.providerId, t]));
    const snap = t => t && {points: t.points, played: t.played, elo: Math.round(t.elo * 10) / 10, expectedPoints: t.expectedPoints, zoneOdds: t.zoneOdds, title: t.positions?.[0],
      likely: (t.positions || []).reduce((m, v, i, a) => v > a[m] ? i : m, 0) + 1};
    // This result alone: the season played again from just before it (its points, goal difference and
    // Elo change taken back, everything else as now), once with the result fixed and once open, on the
    // same random numbers. Other results that came in at the same time stay as they are.
    const appliedBy = new Map((live.clubs.applied || []).map(a => [a.homeId + '|' + a.awayId + '|' + a.date, a]));
    const alone = f => {
      const H0 = teams[f.h], A0 = teams[f.a], ap = appliedBy.get(H0.archiveId + '|' + A0.archiveId + '|' + String(f.date).slice(0, 10));
      if (!ap) return null;
      const tm = teams.map(t => ({...t})), H = tm[f.h], A = tm[f.a], o = f.gh > f.ga ? 1 : f.gh === f.ga ? 0.5 : 0;
      H.points -= o === 1 ? 3 : o === 0.5 ? 1 : 0; A.points -= o === 0 ? 3 : o === 0.5 ? 1 : 0;
      H.gd -= f.gh - f.ga; A.gd += f.gh - f.ga; H.played -= 1; A.played -= 1; H.elo -= ap.homeDelta; A.elo -= ap.awayDelta;
      const fx = [[H.providerId, A.providerId], ...pubFixtures], pr = prepare(tm, fx), sd = seedOf(league, fx);
      const r1 = engine(pr, {runs: RUNS, fixed: {0: o}, drawRate, K, seed: sd}), r0 = engine(pr, {runs: RUNS, drawRate, K, seed: sd});
      const view = (r, pid) => { const i = pr.at.get(pid); let pts = 0; for (let k = 0; k < r.runs; k++) pts += r.points[k * r.n + i];
        return {title: share(r, i, [1]), expectedPoints: Math.round(pts / r.runs * 10) / 10, zoneOdds: Object.fromEntries(zones.map(z => [z.label, exact(share(r, i, z.ranks))]))}; };
      return {[H.providerId]: {without: view(r0, H.providerId), with: view(r1, H.providerId)}, [A.providerId]: {without: view(r0, A.providerId), with: view(r1, A.providerId)}};
    };
    // Fixed at the time of the match, never recomputed later (review 21 Dec 2026: ranks shown with
    // today's ratings of other clubs would change the past): Elo, rank in Europe and in the country
    // and the Ordinal Index, before and after, among the ratings of this moment.
    const G = fs.readFileSync(new URL('../web/global.js', import.meta.url), 'utf8');
    const uefa = new Set((G.match(/uefa:'([a-z -]+)'/) || [, ''])[1].split(' '));
    const over = Object.fromEntries([...(G.match(/clubCountryOverrides=\{([^}]*)\}/)?.[1] || '').matchAll(/'?([0-9a-f]{16})'?:'([a-z-]+)'/g)].map(m => [m[1], m[2]]));
    const land = r => over[r[6]] || r[1], rowsNow = live.clubs.rows || [];
    let oiq = null; try { const oi = await get('/ordinal-index.json'); oiq = new Map(oi.clubs.map(x => { let v = x.q[0]; return [x.id, x.q.map((d, i) => i ? (v += d) : v)]; })); } catch {}
    const oIdx = (q, elo) => { const c = elo * 10; if (c > q[100]) return 100; if (c <= q[0]) return 0; let k = 0; while (k < 99 && q[k + 1] < c) k++; const sp = q[k + 1] - q[k]; return Math.min(99.9, Math.round(10 * (k + (sp > 0 ? (c - q[k]) / sp : 1))) / 10); };
    const placeOf = (arch, elo, pick) => { const k = Math.round(elo * 10); return 1 + rowsNow.filter(r => r[6] !== arch && pick(r) && Math.round(r[2] * 10) > k).length; };
    const atTime = (arch, delta) => { const me = rowsNow.find(r => r[6] === arch); if (!me || delta == null) return null;
      const after = me[2], before = after - delta, ctry = land(me), q = oiq?.get(arch), inEu = r => uefa.has(land(r)), inC = r => land(r) === ctry;
      const v = e => ({elo: Math.round(e * 10) / 10, europe: uefa.has(ctry) ? placeOf(arch, e, inEu) : null, country: placeOf(arch, e, inC), index: q ? oIdx(q, e) : null});
      return {before: v(before), after: v(after), change: eloStep(delta)}; };
    const made = fresh.map(f => { const H = teams[f.h], A = teams[f.a];
      return {date: String(f.date).slice(0, 10), home: H.providerId, away: A.providerId, homeName: H.name, awayName: A.name, homeArchive: H.archiveId, awayArchive: A.archiveId,
        score: f.gh + '–' + f.ga, before: prevSim.generatedAt, after: result.generatedAt,
        together: fresh.filter(g => g !== f).map(g => teams[g.h].name + ' ' + g.gh + '–' + g.ga + ' ' + teams[g.a].name),
        clubs: {[H.providerId]: {before: snap(P.get(H.providerId)), after: snap(N.get(H.providerId))}, [A.providerId]: {before: snap(P.get(A.providerId)), after: snap(N.get(A.providerId))}},
        alone: (() => { try { return alone(f); } catch { return null; } })(),
        fixed: (() => { try { const ap = appliedBy.get(H.archiveId + '|' + A.archiveId + '|' + String(f.date).slice(0, 10));
          return {model: live.clubs.model || null, computedAt: result.generatedAt, [H.providerId]: atTime(H.archiveId, ap?.homeDelta), [A.providerId]: atTime(A.archiveId, ap?.awayDelta)}; } catch { return null; } })()}; });
    const key = m => m.date + '|' + m.home + '|' + m.away, keep = new Set(made.map(key)), cutoff = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);
    const recent = m => Date.parse(m.date) > Date.parse(m.after || m.date) - 4 * 864e5;   // drops the late postponed records already kept
    result.impacts = [...made, ...(prevSim?.impacts || []).filter(m => !keep.has(key(m)) && recent(m) && String(m.after || m.date).slice(0, 10) >= cutoff)].slice(0, 300);
    // Kept for good in a file of its own (served at /api/db/impacts/<league>).
    let archive = [];
    try { archive = (await readPrevious(get, '/api/db/impacts/' + league))?.impacts || []; } catch (e) { console.error(`league ${league}: match impact archive unreadable (${e.message})`); failed.push(league); continue; }
    const all = [...made, ...archive.filter(m => !keep.has(key(m)) && recent(m)), ...(prevSim?.impacts || []).filter(m => !keep.has(key(m)) && recent(m))];
    // Records from before the values were fixed (20-21 Dec 2026): fixed once now, and marked as such.
    for (const m of all) if (!m.fixed) try { const ap = appliedBy.get(m.homeArchive + '|' + m.awayArchive + '|' + m.date);
      if (ap) m.fixed = {model: live.clubs.model || null, computedAt: result.generatedAt, late: true, [m.home]: atTime(m.homeArchive, ap.homeDelta), [m.away]: atTime(m.awayArchive, ap.awayDelta)}; } catch {}
    const seen = new Set(), merged = all.filter(m => !seen.has(key(m)) && seen.add(key(m))).sort((x, y) => String(y.after || y.date).localeCompare(String(x.after || x.date)));
    fs.writeFileSync(`${OUT}/impacts-${league}.json`, JSON.stringify({league, updatedAt: result.generatedAt, impacts: merged.slice(0, 5000)}));
  }
  fs.writeFileSync(`${OUT}/${league}.json`, JSON.stringify(result));
  summary[league] = {season: src.season, remaining: left.length, checks: {titleSum: checks.titleSum, liveResultsUsed: checks.liveResultsUsed, adjusted: adjusted.length, uneven: uneven.length}, unrated: teams.filter(t => t.estimated).map(t => t.name),
    leader: result.teams[0].name, titleOdds: result.teams[0].positions[0],
    table: [...teams].sort((a, b) => a.rank - b.rank).slice(0, 3).map(t => `${t.name} ${t.points}p/${t.played} Elo ${Math.round(t.elo)}`)};
}
console.log(JSON.stringify(summary, null, 1));
if (failed.length) console.error('Not published (previous result kept): ' + failed.join(', '));
