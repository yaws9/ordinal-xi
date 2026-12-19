"""Export the latest archived rating inputs, never recompute or change Elo."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
meta = json.loads((root / 'web/meta.json').read_text())
year = meta['clubs'][-1]
snapshot = json.loads((root / f'web/clubs-{year}.json').read_text())
rates = json.loads((root / 'web/draw-clubs.json').read_text())
rows = {r[6]: r for r in snapshot['rows'] + list(snapshot.get('cupRatings', {}).values())}
data = {'date': snapshot['date'], 'drawRate': rates[year], 'rows': list(rows.values()), 'leagueLevels': snapshot.get('leagueLevels', {}), 'divisions': snapshot.get('divisions', {}), 'clubDivision': snapshot.get('clubDivision', {})}
(root / 'live-runtime/worker/ratings.mjs').write_text('export default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
