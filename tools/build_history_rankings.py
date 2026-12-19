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
    top20, leader = {}, {}
    for w, vals in by_week.items():
        vals.sort(reverse=True)
        best = vals[:20]
        top20[w] = sum(v for v, _ in best) / len(best)
        leader[w] = vals[0][1]
    last_week = max(by_week)
    # Ordinal Index for clubs rated now (52+ weekly closes).
    index = []
    for tid, r in current.items():
        s = series.get(tid)
        if not s or len(s) < 52:
            continue
        vals = sorted(s.values()); now = r[2]
        below = sum(1 for v in vals if v < now)
        pct = int(100 * below / len(vals))
        peak_w = max(s, key=s.get)
        year_ago = s.get(max((w for w in s if w <= last_week - 52), default=None)) if any(w <= last_week - 52 for w in s) else None
        index.append({'id': tid, 'name': show(r[0]), 'country': country.get(tid, r[1]), 'elo': round(now, 1), 'pct': pct, 'band': band_of(pct),
                      'weeks': len(vals), 'since': wk(max(1, min(s)))[:4], 'peak': round(s[peak_w], 1), 'peakWeek': wk(peak_w),
                      'fromPeak': round(now - s[peak_w], 1), 'yearChange': round(now - year_ago, 1) if year_ago is not None else None})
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
            top, run, q = None, 0.0, []
            for w, a in adj:
                q.append((w, a)); run += a
                while q[0][0] <= w - n:
                    run -= q.pop(0)[1]
                if len(q) >= 0.9 * n and (top is None or run / len(q) > top[0]):
                    top = (run / len(q), q[0][0], w)
            if top:
                best.append({'id': tid, 'name': names[tid], 'country': country[tid], 'vsElite': round(top[0], 1), 'from': wk(top[1]), 'to': wk(top[2])})
        best.sort(key=lambda x: -x['vsElite'])
        dyn[str(years)] = best[:30]
    weeks_no1 = defaultdict(int)
    for w, tid in leader.items():
        weeks_no1[tid] += 1
    number_one = sorted(({'id': t, 'name': names[t], 'country': country[t], 'weeks': n} for t, n in weeks_no1.items()), key=lambda x: -x['weeks'])[:20]
    out = {'through': wk(last_week), 'bands': BANDS, 'index': sorted(index, key=lambda x: -x['pct']), 'dynasties': dyn, 'numberOne': number_one}
    (WEB / 'history-rankings.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f"history rankings: {len(index)} clubs indexed, dynasties {[len(v) for v in dyn.values()]}, {len(number_one)} number ones")


if __name__ == '__main__':
    main()
