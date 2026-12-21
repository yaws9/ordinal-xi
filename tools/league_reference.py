"""Per-league Brier of the model against a reference without look-ahead (review Dec 2026).

The reference predicts each league's own home/draw/away shares, counted only from that league's matches
played BEFORE the match being scored (from the league's first archived season, one added match per outcome).
The earlier table took the shares from the whole 2015-2026 period, so a 2016 match was judged with results
up to 2026.

Reads the published archive (web/matches/clubs/*.json, home rows: day, comp, expected score, goals), so it
needs no source rebuild; the model's probabilities are the published ones (evaluate.probs). Writes
outcomes.leagueBrier and outcomes.leagueReference in web/method/backtest.json.
Usage: python3 tools/league_reference.py
"""
import glob
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import TOP10, probs, WEB  # noqa: E402

rows = []
for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
    for m in json.loads(Path(f).read_text()):
        if m[3] == 'H' and m[2] in TOP10 and m[8] is not None and m[4] is not None:
            rows.append((m[0], m[2], m[8], 0 if m[4] > m[5] else 1 if m[4] == m[5] else 2))
rows.sort()
seen, by = defaultdict(lambda: [1, 1, 1]), defaultdict(list)
for day, comp, e, o in rows:
    n = seen[comp]
    if day >= '2015': by[comp].append((day, e, o, [x / sum(n) for x in n]))
    n[o] += 1
leagues = []
for comp, r in by.items():
    br = sum(sum((probs(d, e)[i] - (i == o)) ** 2 for i in range(3)) for d, e, o, _ in r) / len(r)
    rb = sum(sum((ref[i] - (i == o)) ** 2 for i in range(3)) for _, _, o, ref in r) / len(r)
    leagues.append({'comp': comp, 'matches': len(r), 'brier': round(br, 5), 'reference': round(rb, 5), 'skill': round(1 - br / rb, 4)})
leagues.sort(key=lambda x: x['brier'])
p = WEB / 'method/backtest.json'
bt = json.loads(p.read_text())
bt['outcomes']['leagueBrier'] = leagues
bt['outcomes']['leagueReference'] = {'rule': 'shares-before-each-match', 'from': 'first archived season', 'prior': 'one match per outcome', 'source': 'published archive, home rows'}
p.write_text(json.dumps(bt, separators=(',', ':')))
for x in leagues: print(f"{x['comp']:12} {x['matches']:5} model {x['brier']:.3f} ref {x['reference']:.3f} skill {x['skill']*100:.1f}%")
