// "What changed this week?" on a club's page: one measure that matters to the club (title, a European place or
// relegation), where it stood a week ago, what the next match does to it and which results elsewhere help most.
// Built from the same runs as the simulation page (same random numbers), so the figures agree with a scenario there.
import {share, exact, zoneKind} from '../web/sim-engine.mjs';

const EUROPE = /^(champions|europa|conference|europe)(-q|-playoff)?$/;
// The measures of a league from its official table. Leagues that split use their groups instead.
export function measuresOf(zones) {
  const list = [{key: 'title', labels: null, ranks: [1]}], pick = f => zones.filter(f), add = (key, zs) => zs.length && list.push({key, labels: zs.map(z => z.label), ranks: zs.flatMap(z => z.ranks)});
  const groups = pick(z => zoneKind(z.label).startsWith('group:'));
  if (groups.length) { add('top-group', groups.filter(z => z.ranks.includes(1))); add('relegation-group', groups.filter(z => /relegation/i.test(z.label))); }
  else {
    // Places that only lead to a domestic play-off (the Eredivisie's 4th to 7th) are not a European place yet.
    const eu = pick(z => EUROPE.test(zoneKind(z.label))), direct = eu.filter(z => !(zoneKind(z.label) === 'europe-playoff' && z.ranks.length > 1));
    add(direct.length < eu.length ? 'europe-direct' : 'europe', direct); add('relegation', pick(z => zoneKind(z.label) === 'relegation'));
  }
  return list;
}

// base: the season as published. odds: fixture index -> the season with a home win, a draw and an away win.
// clubs: [{i: index in the runs, pid}]. fixtures: [{k, home, away, date}] still to play, by date.
export function outlook({base, odds, clubs, fixtures, zones, history = [], now = Date.now()}) {
  const measures = measuresOf(zones), at = new Map(clubs.map(c => [c.pid, c.i])), DAY = 864e5, out = {};
  const old = history.filter(h => Date.parse(h.date) <= now - 6.5 * DAY).at(-1);
  for (const {i, pid} of clubs) {
    const next = fixtures.find(f => (f.home === pid || f.away === pid) && Date.parse(f.date) > now && odds.has(f.k));
    if (!next) continue;
    const home = next.home === pid, after = (k, m) => odds.get(k).map(r => share(r, i, m.ranks)), [h, d, a] = [0, 1, 2];
    const spread = m => { const v = after(next.k, m); return Math.abs(v[h] - v[a]); };
    // The title from 5% up; else whichever of the others the next match moves more.
    const m = share(base, i, [1]) >= 0.05 ? measures[0] : measures.slice(1).sort((x, y) => spread(y) - spread(x))[0] || measures[0];
    const bad = m.key.startsWith('relegation'), p = share(base, i, m.ranks), v = after(next.k, m);
    const was = !old ? null : m.labels ? (old.zones ? m.labels.reduce((s, l) => s + (old.zones[l]?.[pid] || 0), 0) : null) : old.title[pid] || 0;
    const helps = fixtures.filter(f => f.k !== next.k && odds.has(f.k) && f.home !== pid && f.away !== pid && Date.parse(f.date) > now && Date.parse(f.date) <= Date.parse(next.date) + 3 * DAY)
      .map(f => { const w = after(f.k, m), best = w.reduce((b, x, j) => (bad ? x < w[b] : x > w[b]) ? j : b, 0); return {home: f.home, away: f.away, date: f.date, result: '1X2'[best], p: exact(w[best]), gain: bad ? p - w[best] : w[best] - p}; })
      .filter(x => x.gain >= 0.005).sort((x, y) => y.gain - x.gain).slice(0, 2).map(({gain, ...x}) => x);
    out[pid] = {key: m.key, now: exact(p), was: was == null ? null : {date: old.date, p: exact(was)},
      next: {home: next.home, away: next.away, date: next.date, win: exact(v[home ? h : a]), draw: exact(v[d]), loss: exact(v[home ? a : h])}, helps};
  }
  return out;
}
