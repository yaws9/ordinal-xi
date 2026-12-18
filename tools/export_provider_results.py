"""Write provider finals that the live Elo already applied into provider-results.csv, so the next
archive rebuild makes them permanent (and moves the live baseline forward).

Usage: python tools/export_provider_results.py live-elo.json games.parquet [--until YYYY-MM-DD]
live-elo.json is GET /api/elo/live. Only rows the live replay applied are exported: both clubs
are rated archive clubs, the score is final (extra time included, shoot-outs excluded).
A match already in the parquet or any update CSV (same day ±1, same two clubs) is skipped.
"""
import csv, json, re, sys
from datetime import date, timedelta
from hashlib import sha1
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'provider-results.csv'
FIELDS = ['date', 'competition', 'home_ident', 'away_ident', 'home', 'away', 'home_country', 'away_country', 'gh', 'ga', 'full_time', 'source']
UPDATES = ['club-results-update.csv', 'uefa-results-2026.csv', 'tier-two-results.csv', 'belgium-results-update.csv',
           'england-lower-results.csv', 'league-results-2026.csv', 'libertadores-results-update.csv',
           'historical-results-backfill.csv', 'verified-current-results.csv', 'provider-results.csv']

def competitions():
    text = (ROOT / 'live-runtime/worker/cadence.mjs').read_text()
    body = re.search(r'ELO_DOMESTIC=\{(.*?)\};', text, re.S).group(1)
    out = {int(k): v for k, v in re.findall(r"(\d+):'([^']+)'", body)}
    out.update({40: 'england-2', 41: 'england-3', 42: 'england-4', 204: 'turkey-2', 2: 'UEFA CL', 3: 'UEFA EL', 848: 'UEFA CONF L'})
    return out

def main(live_path, parquet, until=None):
    import duckdb
    con = duckdb.connect()
    idents = {}
    rows = con.execute(f"""select home_ident, home, lower(home_country) from read_parquet('{parquet}')
        union select away_ident, away, lower(away_country) from read_parquet('{parquet}')""").fetchall()
    for name in UPDATES:
        p = ROOT / name
        if p.exists():
            for r in csv.DictReader(p.open()):
                rows += [(r['home_ident'], r['home'], r.get('home_country', '').lower()), (r['away_ident'], r['away'], r.get('away_country', '').lower())]
    for ident, name, country in rows:
        if ident: idents.setdefault(sha1(ident.encode()).hexdigest()[:16], (ident, name, country))
    known = set()
    def mark(d, a, b): 
        for k in (-1, 0, 1): known.add((str(date.fromisoformat(str(d)[:10]) + timedelta(k)), *sorted((a, b))))
    for d, h, a in con.execute(f"select date, home_ident, away_ident from read_parquet('{parquet}') where date>='2025-06-01'").fetchall(): mark(d, h, a)
    for name in UPDATES:
        p = ROOT / name
        if p.exists():
            for r in csv.DictReader(p.open()): mark(r['date'], r['home_ident'], r['away_ident'])
    comp = competitions()
    until = until or str(date.today() - timedelta(days=2))
    live = json.loads(Path(live_path).read_text())['clubs']
    new, missing = [], 0
    for m in live['applied']:
        d, hid, aid, gh, ga = m['fingerprint'].split('|')
        if d > until or m.get('league') not in comp: continue
        if hid not in idents or aid not in idents: missing += 1; continue
        (hi, hn, hc), (ai, an, ac) = idents[hid], idents[aid]
        if (d, *sorted((hi, ai))) in known: continue
        mark(d, hi, ai)
        new.append({'date': d, 'competition': comp[m['league']], 'home_ident': hi, 'away_ident': ai, 'home': hn, 'away': an,
                    'home_country': hc, 'away_country': ac, 'gh': gh, 'ga': ga, 'full_time': 'F',
                    'source': f"API-Football fixture {m['id']}"})
    old = list(csv.DictReader(OUT.open())) if OUT.exists() else []
    with OUT.open('w', newline='') as f:
        w = csv.DictWriter(f, FIELDS); w.writeheader(); w.writerows(sorted(old + new, key=lambda r: (r['date'], r['competition'], r['home_ident'])))
    print(f'provider-results.csv: {len(new)} new finals (through {until}), {missing} with an unknown archive id')

if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0], a[1], a[a.index('--until') + 1] if '--until' in a else None)
