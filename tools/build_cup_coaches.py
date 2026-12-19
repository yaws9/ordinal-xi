"""Fill cup-page coach keys from the team coach tables.

web/coach-data/cups/<slug>.json maps 'date|team|opponent' (cup results names) to a coach slug.
It was built once; matches added since (new rounds) had no entry, so the cup page showed '—'
while the team page, which reads web/coach-data/teams/<id>.json, named the coach. This reads the
same team tables, so both pages always agree. Existing entries are kept (verified cup data wins).

Usage: python tools/build_cup_coaches.py
"""
import json
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
rd = lambda p: json.loads(Path(p).read_text())


def main():
    total = 0
    for cup_dir in sorted((WEB / 'cups').iterdir()):
        if not (cup_dir / 'results.json').exists():
            continue
        slug = cup_dir.name
        mode = 'nations' if slug in ('world-cup', 'euro') else 'clubs'
        out_path = WEB / 'coach-data' / 'cups' / f'{slug}.json'
        staff = rd(out_path) if out_path.exists() else {}
        catalog = rd(WEB / 'history' / mode / 'teams.json')
        ids = {}
        for tid, name, *_ in catalog:
            ids[name] = None if name in ids else tid
        power = rd(cup_dir / 'power.json') if (cup_dir / 'power.json').exists() else {}
        rows_cache, table_cache = {}, {}

        def team_rows(tid):
            if tid not in rows_cache:
                p = WEB / 'matches' / mode / f'{tid}.json'
                rows_cache[tid] = rd(p) if p.exists() else []
            return rows_cache[tid]

        def table(tid):
            if tid not in table_cache:
                p = WEB / 'coach-data' / 'teams' / f'{tid}.json'
                table_cache[tid] = rd(p) if p.exists() else {}
            return table_cache[tid]

        added = 0
        for date, home, away, *_ in rd(cup_dir / 'results.json'):
            year = date[:4]
            participants = {}
            for name, tid, *_ in power.get(year, {}).get('rows', []):
                participants[name] = None if name in participants else tid
            team_id = lambda n: ids.get(n) or participants.get(n)
            for name, opp in ((home, away), (away, home)):
                key = f'{date}|{name}|{opp}'
                if key in staff:
                    continue
                tid, oid = team_id(name), team_id(opp)
                if not tid:
                    continue
                rows = team_rows(tid)
                # Same day; with the opponent id when known (two matches on one day are rare but possible).
                hits = [i for i, m in enumerate(rows) if m[0] == date and (not oid or m[10] == oid)]
                if len(hits) != 1:
                    continue
                coach = table(tid).get(str(hits[0]))
                if coach:
                    staff[key] = coach
                    added += 1
        if added:
            out_path.write_text(json.dumps(staff, ensure_ascii=False, separators=(',', ':')))
        print(f'{slug}: +{added} coach entries ({len(staff)} total)')
        total += added
    print('added', total)


if __name__ == '__main__':
    main()
