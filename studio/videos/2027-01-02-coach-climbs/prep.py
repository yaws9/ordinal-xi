"""Rating of a club from the week before the coach's first league or European match to his last one.
ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys,math;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
Q=[('jurgen-klopp','Liverpool','KLOPP','LIVERPOOL',['#A80F1C','#ffffff']),('howard-kendall','Everton','KENDALL','EVERTON',['#1F4FC4','#ffffff']),('thomas-frank','Brentford','FRANK','BRENTFORD',['#E30613','#ffffff']),('gian-piero-gasperini','Atalanta','GASPERINI','ATALANTA',['#1E71B8','#ffffff']),('kevin-keegan','Newcastle United','KEEGAN','NEWCASTLE',['#F2F2F2','#111111']),('eddie-howe','AFC Bournemouth','HOWE','BOURNEMOUTH',['#DA291C','#ffffff'])];O=[]
for c,n,N,T,col in Q:
    i=ID[n][0];m=json.load(open(W/f'matches/clubs/{i}.json'));k=sorted(int(a) for a,b in json.load(open(W/f'coach-data/teams/{i}.json')).items() if b==c);sp=[[k[0]]]
    for a in k[1:]:
        if (date.fromisoformat(m[a][0])-date.fromisoformat(m[sp[-1][-1]][0])).days>200: sp.append([a])
        else: sp[-1].append(a)
    s=max(sp,key=len);d0,d1=m[s[0]][0],m[s[-1]][0];r=weekly(i,2659);a,b=wk(d0)-1,wk(d1)
    gaps=[x for x in range(s[0],s[-1]+1) if x not in s]
    h=[[w,round(r[w]-r[a],1)] for w in range(a,b+1)];g=math.floor(h[-1][1]+.5);print(N,d0,d1,len(s),'matches, others in between',len(gaps),r[a],r[b],g,'first league',m[s[0]][2],'last',m[s[-1]][2],'low',min(v for _,v in h),'peak',max(v for _,v in h))
    O.append(dict(n=N,t=T,c=col,h=h,g=g,a=d0[:4],b=d1[:4]))
assert [o['g'] for o in O]==sorted(o['g'] for o in O)
json.dump({'data':{'rows':O}},open(H/'data.json','w'))
