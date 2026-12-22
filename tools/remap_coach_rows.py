"""Carry coach assignments across an archive rebuild.

Coach tables point at row positions in web/matches/<mode>/<id>.json. A rebuild that inserts
or removes rows (backfilled results, a club split) shifts them. This maps every old row to the
new row with the same fingerprint (date, opponent id, venue, score) and rewrites
web/coach-data/teams/*.json and web/coach-data/people/*.json.

Usage: python tools/remap_coach_rows.py OLD_MATCHES_DIR [--moves club-splits-moves.json]
OLD_MATCHES_DIR holds the pre-rebuild web/matches tree. --moves lists rows that changed team
in a split: {"<old team id>": {"<old row>": "<new team id>"}} is computed automatically when
a fingerprint is missing from the old team's new file but present in exactly one split target.
"""
import json, sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
fp = lambda m: (m[0], m[10], m[3], m[4], m[5])

def index(rows):
    seen, out = defaultdict(int), {}
    for i, m in enumerate(rows):
        k = fp(m); out[k + (seen[k],)] = i; seen[k] += 1
    return out

def keys(rows):
    seen, out = defaultdict(int), []
    for m in rows:
        k = fp(m); out.append(k + (seen[k],)); seen[k] += 1
    return out

def main(old_dir, splits=None):
    old_dir = Path(old_dir)
    splits = splits or {}          # old team id -> [new team ids that may receive its rows]
    cache = {}
    def new_index(mode, tid):
        if (mode, tid) not in cache:
            p = WEB / 'matches' / mode / f'{tid}.json'
            cache[mode, tid] = index(json.loads(p.read_text())) if p.exists() else {}
        return cache[mode, tid]
    teams_dir, people_dir = WEB / 'coach-data' / 'teams', WEB / 'coach-data' / 'people'
    old_rows = defaultdict(set)    # new rows that existed before the rebuild
    moved = defaultdict(dict)       # (old team, old row) -> (new team, new row)
    lost = kept = 0
    for mode in ('clubs', 'nations'):
        for f in (old_dir / mode).glob('*.json'):
            tid = f.stem
            old_keys = keys(json.loads(f.read_text()))
            new = new_index(mode, tid)
            for i, k in enumerate(old_keys):
                if k in new: moved[tid][i] = (tid, new[k]); old_rows[tid].add(new[k]); kept += 1; continue
                hits = [(t, new_index(mode, t)[k]) for t in splits.get(tid, []) if k in new_index(mode, t)]
                if len(hits) == 1: moved[tid][i] = hits[0]; old_rows[hits[0][0]].add(hits[0][1]); kept += 1
                else: lost += 1
    # Team tables: row -> coach slug.
    tables = defaultdict(dict)
    new_rows = {}
    for f in teams_dir.glob('*.json'):
        for row, slug in json.loads(f.read_text()).items():
            dst = moved.get(f.stem, {}).get(int(row))
            if dst: tables[dst[0]][str(dst[1])] = slug
    # Rows the rebuild added after a team's last assigned row (newly archived finals): the coach
    # the site already showed for them while pending — a dated change from changes.json, else the
    # previous coach carried forward up to 60 days (web/profile.js coachOf).
    from datetime import date, timedelta
    changes = json.loads((WEB / 'coach-data' / 'changes.json').read_text()).get('teams', {})
    added = 0
    for tid, table in tables.items():
        p = WEB / 'matches' / 'clubs' / f'{tid}.json'
        if not p.exists() or not table: continue
        rows = json.loads(p.read_text())
        last = max(int(r) for r in table)
        slug, since = table[str(last)], rows[last][0]
        for i in range(last + 1, len(rows)):
            day = rows[i][0]
            if i in old_rows[tid]: continue      # already in the old archive without a coach: leave it
            change = [c for c in changes.get(tid, []) if since < c[0] <= day]
            if change: slug, since = change[-1][1], change[-1][0]
            # 60 days from the last known coach (not from the previous match: rows of the old
            # archive without a coach are skipped above and must not extend the carry).
            elif (date.fromisoformat(day[:10]) - date.fromisoformat(since[:10])).days > 60: break
            table[str(i)] = slug; added += 1
            new_rows.setdefault(slug, {}).setdefault(tid, []).append(i)
    for f in teams_dir.glob('*.json'):
        if f.stem not in tables: f.unlink()
    for tid, table in tables.items():
        (teams_dir / f'{tid}.json').write_text(json.dumps(dict(sorted(table.items(), key=lambda x: int(x[0]))), ensure_ascii=False, separators=(',', ':')))
    # People files: team id -> [mode, name, rows].
    names = {}
    for mode in ('clubs', 'nations'):
        p = WEB / f'{mode}-{max(json.loads((WEB/"meta.json").read_text())[mode])}.json'
        if p.exists():
            for r in json.loads(p.read_text())['rows']: names[r[6]] = r[0]
    for f in people_dir.glob('*.json'):
        d = json.loads(f.read_text()); out = {}
        for tid, (mode, name, rows) in d.get('teams', {}).items():
            if not rows: out.setdefault(tid, [mode, name, []])
            for r in rows:
                dst = moved.get(tid, {}).get(r)
                if not dst: continue
                e = out.setdefault(dst[0], [mode, name if dst[0] == tid else names.get(dst[0], name), []]); e[2].append(dst[1])
        for tid, rows in new_rows.get(f.stem, {}).items():
            e = out.setdefault(tid, ['clubs', names.get(tid, tid), []]); e[2].extend(r for r in rows if r not in e[2])
        for e in out.values(): e[2].sort()
        d['teams'] = out
        f.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    # Changes now inside the archive are carried by the team tables: drop them, keep their names.
    cpath = WEB / 'coach-data' / 'changes.json'; cdata = json.loads(cpath.read_text())
    meta = json.loads((WEB / 'meta.json').read_text())
    archived = json.loads((WEB / f"clubs-{meta['clubs'][-1]}.json").read_text())['date']
    ipath = WEB / 'coach-data' / 'index.json'; idx = json.loads(ipath.read_text())
    pruned = 0
    for tid in list(cdata.get('teams', {})):
        keep = [c for c in cdata['teams'][tid] if c[0] > archived]
        # A coach whose only games so far are not in the archive (a domestic cup) is in no table yet: his
        # change stays, dated the day after the archive, or the page would go back to his predecessor.
        due = [c for c in cdata['teams'][tid] if c[0] <= archived]
        if due and tables.get(tid) and tables[tid][max(tables[tid], key=int)] != due[-1][1]:
            keep = [[str(date.fromisoformat(archived) + timedelta(1)), *due[-1][1:]]] + keep
        for c in cdata['teams'][tid]:
            if c[0] <= archived:
                pruned += 1
                if c[1] not in idx['names']: idx['names'][c[1]] = cdata.get('names', {}).get(c[1], c[1])
        if keep: cdata['teams'][tid] = keep
        else: del cdata['teams'][tid]
    used = {c[1] for l in cdata.get('teams', {}).values() for c in l}
    cdata['names'] = {k: v for k, v in cdata.get('names', {}).items() if k in used}
    cpath.write_text(json.dumps(cdata, ensure_ascii=False, indent=1)); ipath.write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')))
    print(f'coach changes now archived and removed from changes.json: {pruned}')
    print(f'rows kept {kept}, rows without a match in the new archive {lost}, new rows assigned {added}')

if __name__ == '__main__':
    a = sys.argv[1:]
    splits = json.loads(Path(a[a.index('--splits') + 1]).read_text()) if '--splits' in a else {}
    main(a[0], splits)
