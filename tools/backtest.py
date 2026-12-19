"""Out-of-sample check of the archive Elo: every pre-match expectation stored in web/matches was
computed from earlier results only. Writes web/method/backtest.json for the method page.
1X2 from the expectation: draw = 4*rate*E*(1-E) with the year's fitted draw rate (README)."""
import glob, json, math
from collections import defaultdict
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
draw = json.loads((WEB / 'draw-clubs.json').read_text())
TOP5 = {'england', 'spain', 'germany', 'italy', 'france'}
TOP10 = TOP5 | {'portugal', 'belgium', 'netherlands', 'turkey', 'greece'}
EUROPE = {'UEFA CL', 'UEFA EL', 'UEFA CONF L'}
FROM = '2015-01-01'
def wdl(e, r): d = 4 * r * e * (1 - e); return [e - d / 2, d, 1 - e - d / 2]
seen, games, every = set(), [], set()
for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
    me = Path(f).stem
    for m in json.loads(Path(f).read_text()):
        day, comp, gf, ga, e, opp = m[0], m[2], m[4], m[5], m[8], m[10]
        every.add((day,) + tuple(sorted((me, opp))))
        if day < FROM or e is None: continue
        k = (day,) + tuple(sorted((me, opp)))
        if k in seen: continue
        seen.add(k)
        if m[3] == 'A': gf, ga, e = ga, gf, 1 - e       # home side's view, so base rates mean home/draw/away
        games.append((day, comp, e, 0 if gf > ga else 1 if gf == ga else 2, 1 if gf > ga else .5 if gf == ga else 0))
base = defaultdict(lambda: [0, 0, 0])
for _, _, _, o, _ in games: base['n'][o] += 1
total = len(games); prior = [x / total for x in base['n']]
def score(rows):
    n = len(rows); hit = brier = ll = naive = 0
    for day, comp, e, o, s in rows:
        p = wdl(e, draw.get(day[:4], .26))
        hit += max(range(3), key=lambda i: p[i]) == o
        brier += sum((p[i] - (i == o)) ** 2 for i in range(3)); ll -= math.log(max(p[o], 1e-9))
        naive += sum((prior[i] - (i == o)) ** 2 for i in range(3))
    return {'matches': n, 'hitRate': round(hit / n, 4), 'brier': round(brier / n, 4), 'baselineBrier': round(naive / n, 4), 'logLoss': round(ll / n, 4)}
groups = {'all': games, 'recent': [g for g in games if g[0] >= '2024-01-01'], 'top10': [g for g in games if g[1] in TOP10], 'top5': [g for g in games if g[1] in TOP5], 'europe': [g for g in games if g[1] in EUROPE]}
buckets = defaultdict(lambda: [0, 0., 0.])
for _, _, e, _, s in games:
    b = buckets[min(9, int(e * 10))]; b[0] += 1; b[1] += e; b[2] += s
years = defaultdict(list)
for g in games: years[g[0][:4]].append(g)
out = {'from': FROM, 'through': max(g[0] for g in games), 'baseline': [round(x, 4) for x in prior],
       'groups': {k: score(v) for k, v in groups.items()},
       'calibration': [{'bucket': k, 'matches': v[0], 'predicted': round(v[1] / v[0], 4), 'actual': round(v[2] / v[0], 4)} for k, v in sorted(buckets.items())],
       'drawRate': {'predicted': round(sum(wdl(e, draw.get(d[:4], .26))[1] for d, _, e, _, _ in games) / total, 4), 'actual': round(base['n'][1] / total, 4)},
       'years': {y: score(v) for y, v in sorted(years.items())},
       'archive': {'clubMatches': len(every), 'clubs': len(glob.glob(str(WEB / 'matches/clubs/*.json'))), 'firstYear': 1976}}
(WEB / 'method').mkdir(exist_ok=True)
(WEB / 'method' / 'backtest.json').write_text(json.dumps(out, separators=(',', ':')))
print(json.dumps(out['groups']), out['drawRate'])
