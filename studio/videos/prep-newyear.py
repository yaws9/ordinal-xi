"""Data for the five films of 31 Dec 2026. ARCHIVE=<main clone> python3 videos/prep-newyear.py (live/ must hold the six league sims)."""
import json,sys,os;ASOF=os.environ.get('ASOF','28 Dec 2026') # last matchday inside the live numbers
import json;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parent));from hist import *
live=lambda n:json.load(open(H.parents[1]/f'live/api_db_sim_{n}.json'));put=lambda s,d:json.dump({'data':d},open(H/s/'data.json','w'),ensure_ascii=False)
C={'Real Madrid':['#F4F2EA','#2B2A6B'],'FC Barcelona':['#1A3E8C','#FFD23F'],'Liverpool':['#A80F1C','#ffffff'],'Bayern München':['#C8102E','#ffffff'],'Arsenal FC':['#D3202F','#ffffff'],'Manchester United':['#B8180F','#FFE14D'],'Chelsea':['#0B3FB8','#ffffff'],'Leeds United':['#F4F4F4','#1D428A'],'Napoli':['#1296D8','#ffffff'],'Hull City':['#F5A12D','#151515'],'Inter':['#0A3D9E','#ffffff'],'PSG':['#0B2458','#ffffff'],'Galatasaray':['#A90432','#FDB912']}
# 1 coaches: strongest team above that year's top-20 average, 100+ matches
rk=sorted([r for r in json.load(open(W/'coach-data/ranking-clubs.json'))['rows']['all'] if r[1]>=100 and r[10] is not None],key=lambda r:-r[10])
I={'pep-guardiola':('GUARDIOLA','Barcelona, 2012','FC Barcelona','BARCELONA'),'luis-enrique':('LUIS ENRIQUE','Barcelona, 2016','FC Barcelona','BARCELONA'),'jose-mourinho':('MOURINHO','Real Madrid, 2012','Real Madrid','REAL MADRID'),'jurgen-klopp':('KLOPP','Liverpool, 2020','Liverpool','LIVERPOOL'),'kenny-dalglish':('DALGLISH','Liverpool, 1990','Liverpool','LIVERPOOL'),'ernesto-valverde':('VALVERDE','Barcelona, 2019','FC Barcelona','BARCELONA'),'zinedine-zidane':('ZIDANE','Real Madrid, 2017','Real Madrid','REAL MADRID'),'carlo-ancelotti':('ANCELOTTI','Real Madrid, 2015','Real Madrid','REAL MADRID')}
print([(i+1,r[0],r[10]) for i,r in enumerate(rk[:13])])
top=[r for r in rk[:8]];top.sort(key=lambda r:(r[10],r[0]=='ernesto-valverde'));assert rk[11][0]=='alex-ferguson'
put('2026-12-31-strongest-teams-by-coach',{'rows':[dict(n=I[r[0]][0],t=I[r[0]][1],c=C[I[r[0]][2]],s=I[r[0]][3],v=r[10]) for r in top]})
# 2 shocks
U=[];X=('england','spain','italy','germany','france','UEFA CL')
for r in ROWS:
    if r[3]<1500: continue
    for g in json.load(open(W/f'matches/clubs/{r[0]}.json')):
        if g[0][:4]=='2026' and g[4]<g[5] and g[8]>.8 and g[2] in X: U.append((1-g[8],g[0],r[1],g[1],g[3],g[4],g[5]))
U=sorted(U)[:5];print(U);NM={'Bayern München':'BAYERN MUNICH','Sporting CP':'SPORTING CP','Deportivo Alavés':'ALAVÉS','Slavia Praha':'SLAVIA PRAGUE'};u=lambda s:NM.get(s,s.upper());MO='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
assert all(z[4]=='H' for z in U)
put('2026-12-31-shocks-2026',{'rows':[dict(h=u(z[2]),a=u(z[3]),s=f'{z[5]}-{z[6]}',r=f'{z[6]}-{z[5]}',p=round(z[0]*100),m=MO[int(z[1][5:7])-1],d=str(int(z[1][8:]))) for z in U[::-1]]})
# 3 up or down: 4 Jan (a weekly value is the rating at the END of its week, here the week of 29 Dec 2025) against the live rating
E={};
for n in(39,140,135,78,61,203):
    for t in live(n)['teams']: E[t['archiveId']]=t['elo']
a=wk('2025-12-29');rows=[]
for n,s in(('Liverpool','LIVERPOOL'),('FC Barcelona','BARCELONA'),('Manchester United','MAN UNITED'),('Real Madrid','REAL MADRID'),('Chelsea','CHELSEA'),('Leeds United','LEEDS'),('Napoli','NAPOLI'),('Hull City','HULL CITY')):
    i=ID[n][0];h=weekly(i,2659);L=[[w,h[w]] for w in range(a,2660)]+[[2661,round(E[i],1)]];rows.append(dict(n=s,c=C[n],h=L,d=round(E[i]-h[a]),big=n=='Hull City'))
best=max((E[i]-weekly(i,2659).get(a,9e9),i) for i in E if (W/f'history/clubs/{i}.json').exists());print('biggest climb',best)
print([(r['n'],r['d']) for r in rows]);put('2026-12-31-up-or-down',{'rows':rows,'asof':ASOF})
# 5 champions
def pc(p): return '>99%' if p>.995 else '<1%' if p<.005 else f'{round(p*100)}%'
S=[];N={'Paris Saint Germain':('PARIS SG','PSG'),'Barcelona':('BARCELONA','FC Barcelona'),'Arsenal':('ARSENAL','Arsenal FC'),'Bayern München':('BAYERN','Bayern München'),'Inter':('INTER','Inter'),'Galatasaray':('GALATASARAY','Galatasaray')}
for n,l in((39,'ENGLAND'),(140,'SPAIN'),(78,'GERMANY'),(135,'ITALY'),(61,'FRANCE'),(203,'TURKEY')):
    d=live(n);t=sorted(d['teams'],key=lambda t:-t['positions'][0]);q=N[t[0]['name']];S.append(dict(lg=l,n=q[0],c=C[q[1]],v=t[0]['positions'][0],p=pc(t[0]['positions'][0]),n2=t[1]['name'],p2=pc(t[1]['positions'][0])))
g=d['generatedAt'];put('2027-01-01-champions-2027',{'rows':S,'asof':ASOF});print([(s['n'],s['p'],s['n2'],s['p2']) for s in S],g)
