"""The club with most weeks as the highest rated in the world, per calendar year. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys,collections;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
A={r[1]:weekly(r[0],2659) for r in ROWS if r[3]>=1780};Y=[]
for y in range(1977,2013):
    l=collections.Counter()
    for w in range(max(51,wk(f'{y}-01-01')+1),wk(f'{y}-12-31')+1): l[max((h[w],n) for n,h in A.items() if w in h)[1]]+=1
    t=l.most_common(2);assert len(t)<2 or t[0][1]>t[1][1];Y.append([y,t[0][0]])
E=[]
for y,n in Y:
    if E and E[-1][2]==n: E[-1][1]=y
    else: E.append([y,y,n])
print(E);json.dump({'data':{'years':Y,'eras':E}},open(H/'data.json','w'),ensure_ascii=False)
