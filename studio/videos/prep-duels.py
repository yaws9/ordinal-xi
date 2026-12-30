"""Data for the short duels (13-14 s). ./live.sh /api/elo/live, then ARCHIVE=<main clone> python3 videos/prep-duels.py"""
import json,sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parent));from hist import *
def duel(a,b):
    A,B=weekly(ID[a][0],NOW),weekly(ID[b][0],NOW);W=[w for w in range(51,NOW+1) if w in A and w in B];assert len(W)==NOW-50,'gap in a curve'
    g=[A[w]-B[w] for w in W];assert 0 not in g;return W,g,A,B
def put(s,d): json.dump({'data':{**d,'asof':ASOF}},open(H/s/'data.json','w'))
W,g,A,B=duel('Galatasaray','Fenerbahçe');n=len(W);sm=[sum(g[max(0,i-13):i+14])/len(g[max(0,i-13):i+14]) for i in range(n)]
p=round(100*sum(v>0 for v in g)/n);now=[rating(ID[c][0]) for c in('Galatasaray','Fenerbahçe')];assert p<50 and now[0]>now[1];print('GS-FB',p,100-p,now)
put('2027-01-02-gala-fener',{'steps':[[W[i],round(sm[i],1)] for i in range(0,n,4)],'pct':[p,100-p],'now':[round(v) for v in now]})
W,g,A,B=duel('Real Madrid','FC Barcelona');D={}
for w,v in zip(W,g): D.setdefault(iso(w)[:3],[]).append(v>0)
r=[[k+'0s',round(100*sum(v)/len(v))] for k,v in D.items()];assert all(x[1]!=50 for x in r);s=[sum(x[1]>50 for x in r),sum(x[1]<50 for x in r)];p=round(100*sum(v>0 for v in g)/len(g));print('Clasico',r,s,p);assert s==[2,4]
put('2027-01-03-clasico-decades',{'rows':r,'score':s,'pct':[p,100-p]})
W,g,A,B=duel('Manchester United','Liverpool');u=l=0;S=[]
for w,v in zip(W,g):
    u+=v>0;l+=v<0;S.append([w,u,l])
print('United-Liverpool',u,l,l-u,'level or lead changes',sum((S[i][1]-S[i][2])*(S[i-1][1]-S[i-1][2])<0 for i in range(1,len(S))),'largest United lead',max((x[1]-x[2],iso(x[0])) for x in S),'Liverpool',max((x[2]-x[1],iso(x[0])) for x in S))
put('2027-01-04-united-liverpool',{'steps':[S[i] for i in range(0,len(S),4)]+[S[-1]],'end':[u,l]})
