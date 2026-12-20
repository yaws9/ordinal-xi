"""Ordinal Index and dynasty rankings from every club's weekly closes (web/history/clubs).

Ordinal Index: a club's latest rating as a percentile of all its own weekly closes since 1976.
Dynasties: each club's strongest 1, 3, 5 and 10-year spells, era-adjusted (a week's rating minus the
average of the 20 best clubs that week), and the weeks each club spent as the world's number one.
Written to web/history-rankings.json at deploy (not committed).
Usage: python tools/build_history_rankings.py
"""
import json
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
EPOCH = date(1975, 12, 29)
wk = lambda w: (EPOCH + timedelta(weeks=w)).isoformat()
BANDS = [(99, 'Historic peak'), (95, 'Exceptional'), (80, 'Strong'), (50, 'Above average'), (20, 'Below average'), (5, 'Weak'), (0, 'Historic low')]


import re
_src = (WEB / 'global.js').read_text()
DISPLAY = json.loads(re.search(r'const DISPLAY_NAMES=(\{.*?\});', _src, re.S).group(1).replace("'", '"'))
show = lambda n: DISPLAY.get(n, n)


def band_of(p):
    for floor, label in BANDS:
        if p >= floor:
            return label
    return BANDS[-1][1]


def main():
    catalog = json.loads((WEB / 'history/clubs/teams.json').read_text())
    meta = json.loads((WEB / 'meta.json').read_text())
    snap = json.loads((WEB / f"clubs-{meta['clubs'][-1]}.json").read_text())
    current = {r[6]: r for r in snap['rows']}
    series, names, country = {}, {}, {}
    for tid, name, land in catalog:
        f = WEB / 'history/clubs' / f'{tid}.json'
        if f.exists():
            series[tid] = {w: v / 10 for w, v in json.loads(f.read_text())}
            names[tid], country[tid] = show(name), land
    # Per week: the 20 best ratings (era level) and the number one.
    by_week = defaultdict(list)
    for tid, s in series.items():
        for w, v in s.items():
            by_week[w].append((v, tid))
    top20, leader, rank_of = {}, {}, defaultdict(dict)
    for w, vals in by_week.items():
        vals.sort(reverse=True)
        best = vals[:20]
        top20[w] = sum(v for v, _ in best) / len(best)
        leader[w] = vals[0][1]
        for i, (_, tid) in enumerate(vals):
            rank_of[tid][w] = i + 1
    last_week = max(by_week)
    # Ordinal Index for clubs rated now (52+ weekly closes). The rating today is live and changes between
    # deploys, so the index itself is worked out in the browser (global.js ordinalIndexOf) from each
    # club's 101 weekly-close quantiles: the team page builds the same quantiles from the same weekly
    # file, so both pages show the same value for the same live rating.
    index = []
    for tid, r in current.items():
        s = series.get(tid)
        if not s or len(s) < 52:
            continue
        raw = sorted(round(v * 10) for v in s.values()); n = len(raw)
        q = [raw[int(k * (n - 1) / 100 + 0.5)] for k in range(101)]
        peak_w = max(s, key=s.get)
        ago = [w for w in s if w <= last_week - 52]
        month = [w for w in s if w <= last_week - 4]
        index.append({'id': tid, 'name': show(r[0]), 'country': country.get(tid, r[1]), 'weeks': n, 'since': wk(max(1, min(s)))[:4],
                      'peak': round(s[peak_w], 1), 'peakWeek': wk(peak_w), 'yearAgo': round(s[max(ago)], 1) if ago else None, 'monthAgo': round(s[max(month)], 1) if month else None,
                      'q': [q[0]] + [q[k] - q[k - 1] for k in range(1, 101)]})
    # Dynasties: best rolling average of era-adjusted strength per club and window (needs 90% coverage).
    dyn = {}
    for years in (1, 3, 5, 10):
        n = 52 * years
        best = []
        for tid, s in series.items():
            weeks = sorted(s)
            if len(weeks) < n:
                continue
            adj = [(w, s[w] - top20[w]) for w in weeks]
            # Every window with enough coverage is a candidate; a club keeps up to three eras that
            # overlap each other by less than a quarter of the window (Barcelona's Guardiola and MSN teams).
            cands, run, q = [], 0.0, []
            for w, a in adj:
                q.append((w, a)); run += a
                while q[0][0] <= w - n:
                    run -= q.pop(0)[1]
                if len(q) >= 0.9 * n:
                    cands.append((run / len(q), q[0][0], w))
            cands.sort(key=lambda c: -c[0])
            eras = []
            for c in cands:
                if all(min(c[2], e[2]) - max(c[1], e[1]) < n / 4 for e in eras):
                    eras.append(c)
                    if len(eras) == 3: break
            for era_no, top in enumerate(eras, 1):
                spell_w = [(w, a) for w, a in adj if top[1] <= w <= top[2]]
                spell = [a for _, a in spell_w]
                mean = sum(spell) / len(spell)
                ranks = [rank_of[tid].get(w) for w, _ in spell_w if rank_of[tid].get(w)]
                share = lambda k: round(100 * sum(1 for r in ranks if r <= k) / len(ranks), 1) if ranks else 0
                best.append({'id': tid, 'name': names[tid], 'country': country[tid], 'era': era_no, 'vsElite': round(top[0], 1), 'from': wk(top[1]), 'to': wk(top[2]),
                             'weeksAbove': round(100 * sum(1 for a in spell if a > 0) / len(spell), 1), 'peak': round(max(spell), 1), 'low': round(min(spell), 1),
                             'sd': round((sum((a - mean) ** 2 for a in spell) / len(spell)) ** .5, 1), 'coverage': round(100 * len(spell) / n, 1),
                             'top10': share(10), 'top20': share(20), 'top50': share(50), 'bestRank': min(ranks) if ranks else None,
                             'avgRank': round(sum(ranks) / len(ranks), 1) if ranks else None})
        best.sort(key=lambda x: -x['vsElite'])
        firsts = [x for x in best if x['era'] == 1][:400]
        more = [x for x in best if x['era'] > 1 and x['vsElite'] >= firsts[min(len(firsts), 150) - 1]['vsElite']]
        dyn[str(years)] = firsts + more
    weeks_no1 = defaultdict(int)
    for w, tid in leader.items():
        weeks_no1[tid] += 1
    number_one = sorted(({'id': t, 'name': names[t], 'country': country[t], 'weeks': n} for t, n in weeks_no1.items()), key=lambda x: -x['weeks'])
    # By decade: weeks at No. 1 per country, and how many clubs of each country the archive rates
    # that decade (coverage changes over time, so a country's share is read against it).
    decades, rated = defaultdict(lambda: defaultdict(int)), defaultdict(lambda: defaultdict(set))
    for w, tid in leader.items():
        decades[str(int(wk(w)[:4]) // 10 * 10)][country[tid]] += 1
    for tid, s in series.items():
        for w in s:
            rated[str(int(wk(w)[:4]) // 10 * 10)][country[tid]].add(tid)
    by_decade = {d: {'numberOne': dict(sorted(v.items(), key=lambda kv: -kv[1])),
                     'clubsRated': {c: len(rated[d][c]) for c in ('england', 'spain', 'italy', 'germany', 'france', 'netherlands', 'portugal', 'turkey', 'brazil', 'argentina')}}
                 for d, v in sorted(decades.items())}
    out = {'through': wk(last_week), 'bands': BANDS, 'dynasties': dyn, 'numberOne': number_one, 'numberOneByDecade': by_decade}
    (WEB / 'history-rankings.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    # Football Time Machine: the 100 best clubs of every week, one file per year.
    tm = WEB / 'weekly-top'; tm.mkdir(exist_ok=True)
    per_year = defaultdict(dict)
    for w, vals in by_week.items():
        per_year[wk(w)[:4]][wk(w)] = [[tid, round(v, 1)] for v, tid in vals[:100]]
    for y, weeks_ in per_year.items():
        (tm / f'{y}.json').write_text(json.dumps(dict(sorted(weeks_.items())), separators=(',', ':')))
    (WEB / 'elite-weekly.json').write_text(json.dumps({'first': min(top20), 'top20': [round(top20.get(w, 0), 1) for w in range(min(top20), last_week + 1)]}, separators=(',', ':')))
    (WEB / 'ordinal-index.json').write_text(json.dumps({'through': wk(last_week), 'bands': BANDS, 'clubs': index}, ensure_ascii=False, separators=(',', ':')))
    print(f"history rankings: {len(index)} clubs indexed, dynasties {[len(v) for v in dyn.values()]}, {len(number_one)} number ones")


if __name__ == '__main__':
    main()
