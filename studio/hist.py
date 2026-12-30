"""Archive helpers for prep.py files. ARCHIVE=<main clone>. Weeks count from Mon 29 Dec 1975."""
import json,os
from datetime import date,timedelta
from pathlib import Path
W=Path(os.environ['ARCHIVE'])/'web';ROWS=json.load(open(W/'peaks-clubs.json'))['rows'];ID={}
for r in sorted(ROWS,key=lambda r:-r[3]): ID.setdefault(r[1],r)
iso=lambda w:(date(1975,12,29)+timedelta(weeks=w)).isoformat()
wk=lambda s:(date.fromisoformat(s)-date(1975,12,29)).days//7
# The archive is rebuilt once a month; every match after it comes from the live feed. Always the newest data:
#   ./live.sh /api/elo/live     then   from hist import *   ->  raw(), weekly(cid, NOW), rating(cid), ASOF
# A week's value is the rating at its END, so never print iso(week) as the date of the data: print ASOF.
def _live():
    from datetime import datetime,timezone
    f=Path(__file__).resolve().parent.parent/'live/api_elo_live.json'
    if not f.exists(): raise SystemExit('no live ratings: run ./live.sh /api/elo/live first')
    d=json.load(open(f));h=(datetime.now(timezone.utc)-datetime.fromisoformat(d['updatedAt'].replace('Z','+00:00'))).total_seconds()/3600
    if h>24 and not os.environ.get('OLD_OK'): raise SystemExit(f'live ratings are {h:.0f} hours old: run ./live.sh /api/elo/live again')
    c=d['clubs'];o={}
    for m in sorted(c['applied'],key=lambda m:m['date']):
        for k in('home','away'): o.setdefault(m[k+'Id'],{})[wk(m['date'])]=m[k+'After']
    cur={r[6]:r[2] for r in c['rows']};n=max(wk(c['through']),wk(c['baselineDate']))
    for i,v in cur.items(): o.setdefault(i,{})[n]=v
    return c['through'],n,o,cur
THROUGH,NOW,LIVE,CURRENT=_live();ASOF=date.fromisoformat(THROUGH).strftime('%-d %b %Y')
def raw(cid):
    d={a[0]:a[1]/10 for a in json.load(open(W/f'history/clubs/{cid}.json'))};d.update(LIVE.get(cid,{}));return d
rating=lambda cid:CURRENT[cid]
def weekly(cid,last=None,age=30):
    """Rating per week, carried forward for at most `age` weeks."""
    d=raw(cid);o={};v=q=None
    for w in range(min(d),(last or NOW)+1):
        if w in d: v,q=d[w],w
        if w-q<age: o[w]=v
    return o
