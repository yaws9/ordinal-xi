"""World No.1 since 1976, from the archive. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import json,os,collections
from datetime import date,timedelta
from pathlib import Path
H=Path(__file__).parent;W=Path(os.environ['ARCHIVE'])/'web';P=[r for r in json.load(open(W/'peaks-clubs.json'))['rows'] if r[3]>=1780]
assert len({r[1] for r in P})==len(P),'two clubs with one name'
iso=lambda i:(date(1975,12,29)+timedelta(weeks=i)).isoformat()
A={r[1]:{a[0]:a[1]/10 for a in json.load(open(W/f'history/clubs/{r[0]}.json'))} for r in P};last=max(max(h) for h in A.values())
cur={};wk=collections.Counter();S=[]
steps=set(range(51,last,13))|{last}
for w in range(51,last+1):
    for n,h in A.items():
        if w in h: cur[n]=(h[w],w)
    L=sorted(((v,n) for n,(v,q) in cur.items() if w-q<30),reverse=True);wk[L[0][1]]+=1
    if w in steps: S.append([w,iso(w),[[n,round(v,1)] for v,n in L[:14]],dict(wk)])
C=json.load(open(W/'club-colors.json'));ids={r[1]:r[0] for r in P};names={z[0] for s in S for z in s[2][:9]}
col={n:C.get(ids[n],C.get(n)) for n in names}
T0,PER=2.2,.118;run=(len(S)-1)*PER;cues=[];prev=S[0][2][0][0];lt=0
for i,s in enumerate(S):
    n=s[2][0][0]
    if n!=prev:
        t=T0+(i-.45)*PER
        if t-lt>.6: cues.append(['ding',round(t,2),.55]);lt=t
        prev=n
end=T0+run
json.dump({'lines':[{'dur':round(end+5.2,2)}],'stills':['0.10','6.00','12.00','19.00',f'{end:.2f}',f'{end+2.5:.2f}',f'{end+4.5:.2f}'],'cues':cues+[['impact',end+.5,1]]+[['tick',end+.8+i*.25,.8] for i in range(5)],
 'data':{'race':S,'t0':T0,'per':PER,'end':end,'colors':col,'top':wk.most_common(5),'weeks':last-50}},open(H/'data.json','w'),ensure_ascii=False)
print(len(S),'steps end',end,wk.most_common(6),sum(wk.values()),last-50,list(col.items())[:5])
