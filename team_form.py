"""Derive form totals at each Elo snapshot from the archived match deltas."""
import json
from bisect import bisect_right
from pathlib import Path

DIST = Path(__file__).parent / 'web'
WINDOWS = (5, 10, 20, 50, 100)


def build_forms(dist, modes=('clubs', 'nations')):
    for mode in modes:
        records = {}
        target = dist / 'form' / mode
        target.mkdir(parents=True, exist_ok=True)
        for source in sorted(dist.glob(f'{mode}-[0-9][0-9][0-9][0-9].json')):
            snapshot = json.loads(source.read_text())
            output = {}
            for row in (*snapshot['rows'], *snapshot.get('cupRatings', {}).values()):
                team_id = row[6]
                if team_id not in records:
                    history = json.loads((dist / 'matches' / mode / f'{team_id}.json').read_text())
                    records[team_id] = ([m[0] for m in history], [m[6] for m in history])
                days, deltas = records[team_id]
                end = bisect_right(days, snapshot['date'])
                if end:
                    totals = [round(sum(deltas[max(0, end - size):end]), 4) for size in WINDOWS]
                    output[team_id] = [min(end, WINDOWS[-1]), *totals]
            year = source.stem[-4:]
            (target / f'{year}.json').write_text(json.dumps(output, separators=(',', ':')))


if __name__ == '__main__':
    build_forms(DIST)
