"""Read-only export: proof of matches actually included by the permanent pipeline."""
import json
from pathlib import Path
root=Path(__file__).resolve().parent
meta=json.loads((root/'web/meta.json').read_text());result={}
for mode in ('clubs','nations'):
 year=max(meta[mode],key=int);snap=json.loads((root/f'web/{mode}-{year}.json').read_text())
 rows=list({r[6]:r for r in snap['rows']+list(snap.get('cupRatings',{}).values())}.values())
 matches=set()
 for row in rows:
  p=root/f'web/matches/{mode}/{row[6]}.json'
  if not p.exists():continue
  for m in json.loads(p.read_text()):
   if m[0][:4]!=year or m[0]>snap['date']:continue
   matches.add('|'.join(map(str,[m[0],row[6],m[10],m[4],m[5]])))
 result[mode]={'date':snap['date'],'rows':rows,'matches':sorted(matches)}
(root/'live-runtime/worker/permanent.mjs').write_text('export default '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n')
