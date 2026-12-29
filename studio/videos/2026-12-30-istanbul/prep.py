"""Who has the highest rating in Istanbul at each time (half-year average, so one result does not flip the city).
ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
END=2659;C=['Fenerbahçe','Galatasaray','Beşiktaş'];R=[weekly(ID[c][0],END) for c in C]
avg=lambda r,w:sum(r[k] for k in range(max(51,w-13),min(END,w+13)+1))/(min(END,w+13)-max(51,w-13)+1)
A=[[avg(r,w) for r in R] for w in range(51,END+1)];L=[max(range(3),key=lambda j:a[j]) for a in A];runs=[]
for i,l in enumerate(L):
    if runs and runs[-1][0]==l: runs[-1][2]=i
    else: runs.append([l,i,i])
m=[]
for l,a,b in runs:          # reigns under 10 weeks belong to the one before
    if m and (b-a<9 or m[-1][0]==l): m[-1][2]=b
    else: m.append([l,a,b])
now=[r[END] for r in R];A[-1]=now
live=json.load(open(H.parents[2]/'live/api_db_sim_203.json'));T={t['name']:t['elo'] for t in live['teams']};assert all(abs(T[c]-n)<.06 for c,n in zip(C,now)),(T,now)
json.dump({'data':{'steps':[[51+i,*[round(v,1) for v in A[i]]] for i in range(0,len(A)-4,4)]+[[END,*now]],'reigns':[[l,51+a,51+b] for l,a,b in m],'now':now}},open(H/'data.json','w'))
print([(C[l][:4],iso(51+a),b-a+1) for l,a,b in m],now,'live',live['generatedAt'])
