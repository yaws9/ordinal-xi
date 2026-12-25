// Ordinal XI season simulation engine: one file for the daily server run (tools/simulate.mjs) and the
// visitor's scenario on /sim/ (loaded as a module worker), so the same inputs give the same numbers.
//
// Inputs are the published simulation file: teams (points, gd, elo, home edge, providerId) and the
// open fixtures in published order. Clubs are indexed in providerId order, the seed comes from the
// league and the fixture list, and every match draws its three random numbers whether or not its
// result is pinned (common random numbers): pinning one result changes nothing else.

export const RUNS = 20000;

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Clubs in providerId order and fixtures as index pairs into it.
export function prepare(teams, fixtures) {
  const canon = [...teams].sort((a, b) => a.providerId - b.providerId), at = new Map(canon.map((t, i) => [t.providerId, i]));
  const pairs = fixtures.map(f => [at.get(f[0]), at.get(f[1])]);
  return {canon, at, pairs};
}

export function seedOf(league, fixtures) {
  let s = league | 0;
  for (const f of fixtures) s = Math.imul(s ^ (f[0] * 31 + f[1]), 0x9E3779B1) | 0;
  return s;
}

// Plays the rest of the season `runs` times. fixed: {fixtureIndex: 1 | 0.5 | 0}.
// Returns the final place (1-based) and points of every club in every run, run-major.
export function play({canon, pairs}, {runs = RUNS, fixed = {}, drawRate, K = 12, seed}) {
  const n = canon.length, rand = rng(seed), place = new Uint8Array(runs * n), points = new Uint16Array(runs * n);
  const P0 = canon.map(t => t.points), G0 = canon.map(t => t.gd), E0 = canon.map(t => t.elo), H = canon.map(t => t.home);
  const p = new Array(n), g = new Array(n), e = new Array(n), order = new Array(n);
  for (let run = 0; run < runs; run++) {
    for (let i = 0; i < n; i++) { p[i] = P0[i]; g[i] = G0[i]; e[i] = E0[i]; }
    for (let k = 0; k < pairs.length; k++) {
      const [h, a] = pairs[k];
      const ex = 1 / (1 + 10 ** (-(e[h] - e[a] + H[h]) / 400)), d = 4 * drawRate * ex * (1 - ex);
      const u = rand(), m1 = rand(), m2 = rand();
      let out = fixed[k];
      if (out == null) out = u < ex - d / 2 ? 1 : u < ex + d / 2 ? 0.5 : 0;
      const margin = out === 0.5 ? 0 : 1 + (m1 < 0.4) + (m2 < 0.15);
      if (out === 1) { p[h] += 3; g[h] += margin; g[a] -= margin; } else if (out === 0) { p[a] += 3; g[a] += margin; g[h] -= margin; } else { p[h]++; p[a]++; }
      const delta = K * (out - ex) * (margin <= 1 ? 1 : margin === 2 ? 1.5 : (11 + margin) / 8); e[h] += delta; e[a] -= delta;
    }
    for (let i = 0; i < n; i++) order[i] = [p[i], g[i], rand(), i];
    order.sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2]);
    for (let pl = 0; pl < n; pl++) { const i = order[pl][3]; place[run * n + i] = pl + 1; points[run * n + i] = p[i]; }
  }
  return {place, points, runs, n};
}

// The table's zones grouped as the page shows them: the title (1st place) first, then Champions
// League, Europa League, Conference League, relegation play-off and relegation, each with all its
// places (the provider labels 1st and 2nd as two Champions League zones, for example).
// One reading of the provider's zone descriptions for every page. Qualifying rounds and play-offs are
// kept apart from the places they may lead to: a club in a "Conference League play-off" place has not
// qualified for the Conference League, and "Eredivisie (Relegation)" (16th) plays a relegation
// play-off, while "Relegation - Eerste Divisie" goes down directly.
export function zoneKind(label) {
  const s = String(label).toLowerCase().trim();
  if (s.includes('group')) return 'group:' + label;
  const qual = /qualif/.test(s), play = /play/.test(s);
  if (s.includes('relegation')) return play || !s.startsWith('relegation') ? 'relegation-playoff' : 'relegation';
  if (s.includes('conference')) return play ? 'europe-playoff' : qual ? 'conference-q' : 'conference';
  if (s.includes('champions league')) return qual ? 'champions-q' : 'champions';
  if (s.includes('europa league')) return qual ? 'europa-q' : 'europa';
  if (play) return 'europe-playoff';
  if (qual) return 'europe-q';
  if (s.includes('champion')) return 'title';
  return label;
}
export const ZONE_NAMES = {
  title: ['Title', 'Şampiyonluk'], champions: ['Champions League', 'Şampiyonlar Ligi'], 'champions-q': ['CL qualifying', 'ŞL ön eleme'],
  europa: ['Europa League', 'Avrupa Ligi'], 'europa-q': ['EL qualifying', 'AL ön eleme'],
  conference: ['Conference League', 'Konferans Ligi'], 'conference-q': ['UECL qualifying', 'KL ön eleme'],
  'europe-playoff': ['European play-offs', 'Avrupa play-off'], 'europe-q': ['European qualifying', 'Avrupa ön eleme'],
  'relegation-playoff': ['Relegation play-off', 'Düşme play-off'], relegation: ['Relegation', 'Küme düşme']};

export function zoneGroups(zones) {
  const out = [{key: 'title', ranks: [1]}];
  for (const z of zones) { const k = zoneKind(z.label); if (k === 'title') continue; const g = out.find(x => x.key === k); if (g) g.ranks.push(...z.ranks); else out.push({key: k, ranks: [...z.ranks]}); }
  return out;
}

// Share of runs in which club i finished in any of `ranks`.
export function share(res, i, ranks) {
  const R = new Set(ranks); let c = 0;
  for (let run = 0; run < res.runs; run++) if (R.has(res.place[run * res.n + i])) c++;
  return c / res.runs;
}

// A share is a whole number of runs over RUNS (20,000): five decimals keep it exact. With four, a published
// 0.6845 stood for 0.68445 and pages showed 68.5% where the visitor's scenario showed 68.4% (review 25 Dec 2026).
// A probability as the pages show it: per cent with one decimal, halves up (global.js showPct is the same rule).
// toFixed cut 56.65 to 56.6 where the tables show 56.7 (review 26 Dec 2026).
export const shownPct = p => Math.round(p * 1000) / 10;
export const exact = x => Math.round(x * 1e5) / 1e5;

// One match pinned to a home win, draw and away win: the title chance of each club index in `clubs`.
export const titleAfter = (results, clubs) => clubs.map(i => results.map(res => exact(share(res, i, [1]))));

// What a match decides. hw/aw: the season with a home win and with an away win. total: the largest share of a
// zone that changes hands; top: the club and zone that move most. On a tie the earlier zone wins, so where the
// only Champions League place is 1st the zone is the title.
export function matchStakes(hw, aw, zones) {
  let total = 0, zone = null, top = null;
  const byZone = {};
  for (const z of zones) {
    let moved = 0;
    for (let i = 0; i < hw.n; i++) {
      const a = share(hw, i, z.ranks), b = share(aw, i, z.ranks), swing = exact(a - b);
      moved += Math.abs(swing);
      if (!top || Math.abs(swing) > Math.abs(top.swing)) top = {i, zone: z.key, swing, ifHomeWin: exact(a), ifAwayWin: exact(b)};
    }
    byZone[z.key] = Math.round(moved / 2 * 1000) / 1000;
    if (moved / 2 > total) { total = moved / 2; zone = z.key; }
  }
  return {total, zone, byZone, top};
}

// Visitor scenario in the browser: the same simulation without and with the picked results.
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') {
  self.onmessage = e => {
    const {teams, fixtures, fixed, drawRate, K, league, runs, cols} = e.data;
    const prep = prepare(teams, fixtures), seed = seedOf(league, fixtures);
    const base = play(prep, {runs, drawRate, K, seed}), scen = play(prep, {runs, fixed, drawRate, K, seed});
    const byTeam = teams.map(t => prep.at.get(t.providerId));
    const out = byTeam.map(i => cols.map(ranks => {
      const R = new Set(ranks); let b = 0, s = 0, b10 = 0, b01 = 0;
      for (let run = 0; run < runs; run++) { const x = R.has(base.place[run * base.n + i]), y = R.has(scen.place[run * scen.n + i]); b += x; s += y; if (y && !x) b10++; if (x && !y) b01++; }
      const dd = (b10 - b01) / runs, v = ((b10 + b01) / runs - dd * dd) / runs;
      return [b / runs, s / runs, 1.96 * Math.sqrt(Math.max(v, 0))];
    }));
    const avg = (res, i) => { let s = 0; for (let run = 0; run < runs; run++) s += res.points[run * res.n + i]; return s / runs; };
    self.postMessage({cols: out, points: byTeam.map(i => avg(scen, i)), basePoints: byTeam.map(i => avg(base, i))});
  };
}
