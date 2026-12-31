"""Which London club has the highest rating at each time (half-year average; reigns under 10 weeks belong to the one before).
ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
END=NOW;C=['Arsenal FC','Chelsea','Tottenham Hotspur','West Ham United','Queens Park Rangers','Crystal Palace','Fulham','Charlton Athletic','Brentford','Millwall FC','Wimbledon','Afc Wimbledon']
R=[weekly(ID[c][0],END) for c in C]
def avg(r,w):
    v=[r[k] for k in range(max(51,w-13),min(END,w+13)+1) if k in r];return sum(v)/len(v) if len(v)>8 else 0
A=[[avg(r,w) for r in R] for w in range(51,END+1)];runs=[]
for i,a in enumerate(A):
    l=a.index(max(a))
    if runs and runs[-1][0]==l: runs[-1][2]=i
    else: runs.append([l,i,i])
m=[]
for l,a,b in runs:
    if m and (b-a<9 or m[-1][0]==l): m[-1][2]=b
    else: m.append([l,a,b])
assert max(l for l,_,_ in m)<10
now=[r.get(END,0) for r in R];s=sorted(now,reverse=True);assert now[0]==s[0]
print([(C[l],iso(51+a),b-a+1) for l,a,b in m]);print('now lead of Arsenal over the next London club',round(s[0]-s[1],1))
S=H.parents[2]/'live/api_db_sim_39.json'   # a second look, only when it was fetched
if S.exists(): live={t['archiveId']:t['elo'] for t in json.load(open(S))['teams']};print('live',[(c,round(live[ID[c][0]],1)) for c in C if ID[c][0] in live])
json.dump({'data':{'asof':ASOF,'steps':[[51+i,*[round(v,1) for v in A[i][:10]]] for i in sorted({*range(0,len(A),4),len(A)-1})],'reigns':[[l,51+a,51+b] for l,a,b in m]}},open(H/'data.json','w'))
