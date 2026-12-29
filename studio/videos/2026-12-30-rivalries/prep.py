"""Weeks with the higher rating in five rivalries since Dec 1976. ARCHIVE=<main clone> python3 prep.py -> data.json
A week counts only when both clubs have a rating no older than 30 weeks (Rangers are missing in the lower divisions)."""
import json,os
from datetime import date,timedelta
from pathlib import Path
H=Path(__file__).parent;W=Path(os.environ['ARCHIVE'])/'web'
ids={}
for r in sorted(json.load(open(W/'peaks-clubs.json'))['rows'],key=lambda r:-r[3]): ids.setdefault(r[1],r[0])
def h(n):
    d={a[0]:a[1] for a in json.load(open(W/f'history/clubs/{ids[n]}.json'))};o={};v=q=None
    for w in range(max(d)+1):
        if w in d: v,q=d[w],w
        if v is not None and w-q<30: o[w]=v
    return o
D=[('Ajax','Feyenoord'),('Celtic','Rangers'),('Galatasaray','Fenerbahçe'),('Milan','Inter'),('Real Madrid','FC Barcelona')];out=[]
for a,b in D:
    A,B=h(a),h(b);n=[0,0];S=[];K=[w for w in range(51,max(max(A),max(B))+1) if w in A and w in B]
    for i,w in enumerate(K):
        if A[w]!=B[w]: n[A[w]<B[w]]+=1
        if i%13==0 or w==K[-1]: S.append([w,round(n[0]/max(1,sum(n)),4)])
    p=100*n[0]/sum(n);out.append({'a':a,'b':b,'weeks':n,'pct':[round(p),100-round(p)],'steps':S})
    print(a,b,n,round(p,2),'weeks used',len(K),'of',max(max(A),max(B))-50,(date(1975,12,29)+timedelta(weeks=K[-1])),'now',A[K[-1]],B[K[-1]])
json.dump({'data':{'derbies':out}},open(H/'data.json','w'),ensure_ascii=False)
