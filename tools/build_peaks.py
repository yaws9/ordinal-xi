"""All-time highs: each club's best weekly Elo close in the archive, the week it came, and the
match that took it there (the club's last match before that weekly close).
Writes web/peaks-clubs.json for /peaks/. Run after model.py (tools/rebuild_archive.sh)."""
import json
from datetime import date, timedelta
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
EPOCH = date(1975, 12, 29)          # week 0 of web/history; a point's date is the Monday the week closes

def main():
    rows = []
    for cid, name, country in json.loads((WEB / 'history/clubs/teams.json').read_text()):
        h = WEB / f'history/clubs/{cid}.json'; m = WEB / f'matches/clubs/{cid}.json'
        if not h.exists() or not m.exists(): continue
        hist, matches = json.loads(h.read_text()), json.loads(m.read_text())
        if len(matches) < 100 or not hist: continue
        week, best = max(hist, key=lambda p: (p[1], -p[0]))          # earliest week at the maximum
        close = EPOCH + timedelta(weeks=week)
        before = [x for x in matches if x[0] < close.isoformat()]
        last = before[-1] if before else None
        rows.append([cid, name, country, best / 10, close.isoformat(), hist[-1][1] / 10, (EPOCH + timedelta(weeks=hist[-1][0])).isoformat(),
                     [last[0], last[1], last[2], last[3], last[4], last[5]] if last else None, len(matches)])
    rows.sort(key=lambda r: -r[3])
    (WEB / 'peaks-clubs.json').write_text(json.dumps({'note': 'weekly closes; date = Monday the week closed',
                                                     'rows': rows}, ensure_ascii=False, separators=(',', ':')))
    print(len(rows), 'clubs; top', rows[0][1], rows[0][3], rows[0][4])

if __name__ == '__main__':
    main()
