"""A textbook Elo on the same matches as the published model (review Dec 2026: "is v4 better than a basic Elo?").

One K for every match, one fixed home edge, every club starts at 1500: no goal margin, no league share, no
season pull, no club-specific home edge. K and the home edge are chosen on 2015-2020 only; the comparison is
on 2024-2026. The draw rule is the model's own, so only the ratings differ. (model v1 is NOT this: it already
had a club-specific home edge and a league share in European cups.)

Matches: the published archive (web/matches/clubs), home rows with a published estimate, both clubs with at
least 10 earlier matches; ties decided on penalties count with their score after extra time. Writes web/method/basic-elo.json.
Usage: python3 tools/basic_elo.py
"""
import glob, json, math, sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import CUPS, TOP10, probs, WEB  # noqa: E402

rows = {}
for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
    me = Path(f).stem
    for m in json.loads(Path(f).read_text()):
        if m[4] is None: continue
        h, a, gh, ga = (me, m[10], m[4], m[5]) if m[3] == 'H' else (m[10], me, m[5], m[4])
        k = (m[0][:10], h, a)
        if m[3] == 'H' or k not in rows: rows[k] = (gh, ga, m[8] if m[3] == 'H' else None, m[2])
games = sorted((d, h, a, *v) for (d, h, a), v in rows.items())
print(len(games), 'matches')


def replay(K, edge, lo, hi, keep=False):
    R, n = defaultdict(lambda: 1500.0), defaultdict(int)
    out = []
    for d, h, a, gh, ga, pub, comp in games:
        if d >= hi: break
        e = 1 / (1 + 10 ** (-(R[h] - R[a] + edge) / 400)); o = 0 if gh > ga else 1 if gh == ga else 2
        if lo <= d and pub is not None and n[h] >= 10 and n[a] >= 10: out.append((d, e, pub, o, comp))
        x = K * ((1, .5, 0)[o] - e); R[h] += x; R[a] -= x; n[h] += 1; n[a] += 1
    return out


def score(out, i):
    b = ll = hit = 0; bs = []
    for r in out:
        p = probs(r[0], r[i]); o = r[3]; q = sum((p[j] - (j == o)) ** 2 for j in range(3)); bs.append(q)
        b += q; ll -= math.log(max(p[o], 1e-9)); hit += p.index(max(p)) == o
    n = len(out); return {'brier': round(b / n, 5), 'logLoss': round(ll / n, 5), 'hitRate': round(hit / n, 4)}, bs


best = min(((score(replay(K, H, '2015', '2021'), 1)[0]['brier'], K, H) for K in (8, 10, 12, 14, 16, 20, 25) for H in (30, 40, 50, 65)))
print('chosen on 2015-2020:', best)
_, K, H = best
out = replay(K, H, '2024', '2100')
def gain(rs):
    b, bb = score(rs, 1); v, bv = score(rs, 2)
    d = [x - y for x, y in zip(bb, bv)]; mean = sum(d) / len(d); sd = math.sqrt(sum((x - mean) ** 2 for x in d) / len(d))
    return {'matches': len(rs), 'basic': b, 'v4': v, 'brierGain': round(mean, 5), 'ci95': round(1.96 * sd / math.sqrt(len(d)), 5), 'gainShare': round(mean / b['brier'], 4)}


res = {'period': '2024-2026', 'k': K, 'homeEdge': H, 'chosenOn': '2015-2020', **gain(out),
       'groups': {'top10': gain([r for r in out if r[4] in TOP10]), 'cups': gain([r for r in out if r[4] in CUPS])}}
(WEB / 'method/basic-elo.json').write_text(json.dumps(res, separators=(',', ':')))
print(json.dumps(res, indent=1))
