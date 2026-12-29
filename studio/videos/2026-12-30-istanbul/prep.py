"""Weeks as Istanbul's highest rated club, cumulative share per year. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys,collections;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
C=['Fenerbahçe','Galatasaray','Beşiktaş'];R={c:weekly(ID[c][0],2659) for c in C};n=collections.Counter();S=[]
for w in range(51,2660):
    n[max((R[c][w],c) for c in C)[1]]+=1
    if w%13==0 or w==2659: S.append([w,[round(n[c]/sum(n.values()),4) for c in C],C.index(max((R[c][w],c) for c in C)[1])])
print({c:round(100*n[c]/sum(n.values()),1) for c in C},'now',{c:R[c][2659] for c in C},[ (iso(s[0]),s[1]) for s in S if iso(s[0])[:4]=='2003'])
json.dump({'data':{'clubs':C,'steps':S,'pct':[round(100*n[c]/sum(n.values())) for c in C]}},open(H/'data.json','w'),ensure_ascii=False)
