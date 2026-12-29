"""Archive helpers for prep.py files. ARCHIVE=<main clone>. Weeks count from Mon 29 Dec 1975."""
import json,os
from datetime import date,timedelta
from pathlib import Path
W=Path(os.environ['ARCHIVE'])/'web';ROWS=json.load(open(W/'peaks-clubs.json'))['rows'];ID={}
for r in sorted(ROWS,key=lambda r:-r[3]): ID.setdefault(r[1],r)
iso=lambda w:(date(1975,12,29)+timedelta(weeks=w)).isoformat()
wk=lambda s:(date.fromisoformat(s)-date(1975,12,29)).days//7
def raw(cid): return {a[0]:a[1]/10 for a in json.load(open(W/f'history/clubs/{cid}.json'))}
def weekly(cid,last=None,age=30):
    """Rating per week, carried forward for at most `age` weeks."""
    d=raw(cid);o={};v=q=None
    for w in range(min(d),(last or max(d))+1):
        if w in d: v,q=d[w],w
        if w-q<age: o[w]=v
    return o
