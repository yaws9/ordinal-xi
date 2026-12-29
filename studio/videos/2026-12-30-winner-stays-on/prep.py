"""Best weekly rating of each club since 1976, played as winner stays on. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
L=['FC Barcelona','Bayern München','Manchester United','Real Madrid','Juventus FC','Liverpool','Arsenal FC','Manchester City'];P=[]
for n in L:
    d=raw(ID[n][0]);w=max(d,key=lambda k:d[k]);P.append([n,round(d[w],1),iso(w)[:4]])
best=max(ROWS,key=lambda r:r[3]);assert best[1]=='Manchester City',best
k=0;R=[]
for i in range(1,8):
    a,b=P[k],P[i];w=0 if a[1]>b[1] else 1;R.append([k,i,w]);k=k if w==0 else i
print(P,R,'last archive week',iso(max(raw(ID[L[0]][0]))));json.dump({'data':{'teams':P,'rounds':R}},open(H/'data.json','w'),ensure_ascii=False)
