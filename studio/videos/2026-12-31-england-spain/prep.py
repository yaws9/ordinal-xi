"""Every European Cup / Champions League match between an English and a Spanish club. ARCHIVE=<main clone> python3 prep.py -> data.json
Score after extra time; shoot-outs do not count. Names are read as the club with the higher peak (two clubs are called Liverpool)."""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
N={n:r[2] for n,r in ID.items()};w=[0,0,0];S=[]
for m in sorted(json.load(open(W/'cups/champions-league/results.json'))):
    a,b=N.get(m[1]),N.get(m[2])
    if {a,b}!={'england','spain'}: continue
    d=(m[3]-m[4])*(1 if a=='england' else -1);w[0 if d>0 else 2 if d<0 else 1]+=1;S.append([m[0],*w])
q=[s for s in S if s[0]>='1992-08'];b=S[len(S)-len(q)-1];x=q[132];print('133 matches from 1992-93:',x[0],[x[i]-b[i] for i in(1,2,3)],'(the18.com counted 39 English wins, 44 draws, 50 Spanish)')
f=lambda y:[s for s in S if s[0]<=f'{y}-12-31'][-1];print(len(S),S[-1],f(1999),f(2019),f(2025),'max lead',max((s[3]-s[1],s[0]) for s in S))
json.dump({'data':{'steps':S,'i19':S.index(f(2019)),'i25':S.index(f(2025))}},open(H/'data.json','w'))
