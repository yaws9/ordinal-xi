"""Split archive IDs that hold two clubs, using provider fixtures with team IDs.

The source parquet spells two Mexican pairs the same way: 'Guadalajara (Mexico)' is Chivas and
Atlas, 'Tigres UANL (Mexico)' is Tigres and Pumas UNAM. Each archive row of those idents is matched
to an API-Football fixture (same day ±1, same score, opponent name) from /api/db/source/<league>-<season>
(Liga MX 262, CONCACAF Champions 16, Club World Cup 15). Matched rows of the second club get its own
ident in club-splits.csv, which results_archive.py applies. Rows the provider does not cover stay
under the original ident (it keeps the first club: Chivas, Tigres); pages say so.

Usage: python tools/split_clubs.py games.parquet [BASE]   -> club-splits.csv + a report on stdout
"""
import csv, json, re, sys, unicodedata, urllib.request
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[2] if len(sys.argv) > 2 else 'https://ordinal-xi.yaws99.workers.dev'
# Archive ident -> [(provider name test, new ident or None to keep, display name)]
SPLITS = {
    'Guadalajara (Mexico)': [(lambda n: 'chivas' in n or n == 'guadalajara', None, 'Guadalajara'), (lambda n: n.startswith('atlas'), 'Atlas (Mexico)', 'Atlas')],
    'Tigres UANL (Mexico)': [(lambda n: 'tigres' in n, None, 'Tigres UANL'), (lambda n: 'pumas' in n or n == 'unam', 'Pumas UNAM (Mexico)', 'Pumas UNAM')],
}
def which(ident, pname):
    hits = [(t, d) for test, t, d in SPLITS[ident] if test(norm(pname))]
    return hits[0] if len(hits) == 1 else None
SOURCES = [(262, y) for y in range(1995, 2027)] + [(16, y) for y in range(2016, 2027)] + [(15, y) for y in (2018, 2019, 2020)]
UPDATES = ['club-results-update.csv', 'uefa-results-2026.csv', 'tier-two-results.csv', 'belgium-results-update.csv',
           'england-lower-results.csv', 'league-results-2026.csv', 'libertadores-results-update.csv',
           'historical-results-backfill.csv', 'verified-current-results.csv', 'provider-results.csv']
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower())
STOP = {'club', 'fc', 'cf', 'deportivo', 'cd', 'de', 'la', 'el', 'mexico', 'unam', 'uanl', 'atletico'}
words = lambda s: {w for w in re.findall(r'[a-z]+', unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()) if len(w) > 2 and w not in STOP}

def get(path):
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + path, headers={'cache-control': 'no-cache', 'user-agent': 'ordinal-xi-split'}), timeout=60) as r:
            return json.loads(r.read())
    except Exception:
        return None

def main(parquet):
    import duckdb
    fixtures = defaultdict(list)       # day -> provider fixtures with a split team
    watched = lambda name: any(which(i, name) for i in SPLITS)
    for league, season in SOURCES:
        data = get(f'/api/db/source/{league}-{season}')
        for f in (data or {}).get('fixtures', []):
            fid, when, status, rnd, hid, hname, aid, aname, gh, ga = f
            if gh is None or ga is None or not (watched(hname) or watched(aname)): continue
            fixtures[when[:10]].append(dict(home=(hid, hname), away=(aid, aname), gh=gh, ga=ga, id=fid))
    print('provider fixtures with a split club:', sum(map(len, fixtures.values())))
    con = duckdb.connect()
    rows = con.execute(f"""select date::varchar, competition, home_ident, away_ident, home, away, gh, ga from read_parquet('{parquet}')
        where home_ident in ('Guadalajara (Mexico)','Tigres UANL (Mexico)') or away_ident in ('Guadalajara (Mexico)','Tigres UANL (Mexico)')""").fetchall()
    for name in UPDATES:
        p = ROOT / name
        if p.exists():
            for r in csv.DictReader(p.open()):
                if r['home_ident'] in SPLITS or r['away_ident'] in SPLITS:
                    rows.append((r['date'], r['competition'], r['home_ident'], r['away_ident'], r['home'], r['away'], int(r['gh']), int(r['ga'])))
    out, stats = [], defaultdict(lambda: defaultdict(int))
    for day, comp, hi, ai, hn, an, gh, ga in rows:
        cands = []
        for k in (0, -1, 1):
            d = str(date.fromisoformat(day) + timedelta(k))
            for f in fixtures.get(d, []):
                # Same orientation and score; the merged side(s) must be one of the split's teams.
                if (f['gh'], f['ga']) != (gh, ga): continue
                ok = True; score = -abs(k)
                for ident, (pid, pname), other in ((hi, f['home'], an), (ai, f['away'], hn)):
                    if ident in SPLITS:
                        ok &= which(ident, pname) is not None
                    else:
                        score += 2 * len(words(ident) & words(pname)) + (norm(ident.split(' (')[0]) == norm(pname))
                if ok: cands.append((score, f))
        cands.sort(key=lambda c: -c[0])
        merged = [x for x in (hi, ai) if x in SPLITS]
        decade = day[:4]
        if not cands or (len(cands) > 1 and cands[0][0] == cands[1][0]):
            for m in merged: stats[m]['unmatched ' + decade] += 1
            continue
        f = cands[0][1]
        new = {}
        for side, ident in (('home', hi), ('away', ai)):
            if ident in SPLITS:
                target, disp = which(ident, f[side][1])
                stats[ident][disp] += 1
                if target: new[side] = (target, disp)
        if new:
            out.append({'date': day, 'competition': comp, 'home_ident': hi, 'away_ident': ai, 'gh': gh, 'ga': ga,
                        'new_home_ident': new.get('home', (hi,))[0], 'new_home': new.get('home', (None, hn))[1],
                        'new_away_ident': new.get('away', (ai,))[0], 'new_away': new.get('away', (None, an))[1],
                        'source': f"API-Football fixture {f['id']}"})
    old = list(csv.DictReader((ROOT / 'club-splits.csv').open())) if (ROOT / 'club-splits.csv').exists() else []
    if len(out) < 0.95 * len(old):   # provider sources partly unreachable: keep the last full split
        print(f'only {len(out)} rows matched, {len(old)} before: club-splits.csv kept'); return
    with (ROOT / 'club-splits.csv').open('w', newline='') as fh:
        w = csv.DictWriter(fh, ['date', 'competition', 'home_ident', 'away_ident', 'gh', 'ga', 'new_home_ident', 'new_home', 'new_away_ident', 'new_away', 'source'])
        w.writeheader(); w.writerows(sorted(out, key=lambda r: r['date']))
    for ident, s in stats.items():
        un = {k: v for k, v in s.items() if k.startswith('unmatched')}
        print(ident, {k: v for k, v in s.items() if not k.startswith('unmatched')}, 'unmatched by year:', dict(sorted(un.items())))
    print(len(out), 'rows reassigned')

if __name__ == '__main__':
    main(sys.argv[1])
