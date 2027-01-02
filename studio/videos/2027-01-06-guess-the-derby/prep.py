"""Four derbies as two rating lines. Run again after a live refresh: python3 videos/2027-01-06-guess-the-derby/prep.py
A value is the mean of a quarter of a year; weeks in which one of the two has no rating (lower divisions) are a gap in its line."""
import sys,json;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parent.parent))
from hist import *;from narrate import key;import subprocess
R=[('Liverpool','Everton','ONE CITY IN ENGLAND','RED AGAINST BLUE'),('Roma','Lazio','ONE CITY IN ITALY','DARK RED AGAINST SKY BLUE'),('Sevilla','Real Betis','ONE CITY IN SPAIN','RED AGAINST GREEN'),('Newcastle United','Sunderland AFC','TWO CITIES IN ENGLAND','A FEW MILES APART')]
s=json.load(open(H/'script.json'));N=[n[1] for n in s['narr']];SAY=json.load(open(H/'say.json')) if (H/'say.json').exists() else {}
N=[SAY.get(n,n) for n in N]
def dur(t):
    f=H/'voice'/f'{key(t)}.flac'
    return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f)],capture_output=True,text=True).stdout) if f.exists() else len(t)*.066+.4
TH=3.2;t=.1;T=[t];t+=dur(N[0])+.5;Q=[];facts=[]
for i,(a,b,c1,c2) in enumerate(R):
    q=t;T.append(round(q+.1,2));r=q+.1+max(dur(N[1+2*i]),2.6)+.25;e=r+TH;T.append(round(e+.35,2));t=e+.35+dur(N[2+2*i])+1.5   # question, thinking time, answer
    A,B=weekly(ID[a][0],NOW),weekly(ID[b][0],NOW);w=[x for x in range(51,NOW+1) if x in A and x in B and round(A[x],1)!=round(B[x],1)];k=sum(A[x]>B[x] for x in w);p=int(100*k/len(w)+.5)
    av=lambda d,x:(lambda v:round(sum(v)/len(v),1) if len(v)>6 else None)([d[y] for y in range(x-6,x+7) if y in d])
    Q.append(dict(a=a,b=b,c=[c1,c2],at=round(q,2),th=round(r,2),re=round(e,2),pa=p,pb=100-p,l=[[x,av(A,x),av(B,x)] for x in range(51,NOW+1,6)]));facts.append(dict(values=[f'{p}%',f'{100-p}%'],what=f'share of weeks since Dec 1976 with {a} above {b} and the other way round ({len(w)} weeks in which both have a rating and are not level)',source='hist.weekly'));print(a,b,p,len(w))
T.append(round(t+.1,2));end=round(t+max(dur(N[-1])+.7,4.2),1)
s.update(lines=[{'dur':end}],narr=[[x,n] for x,n in zip(T,N)],facts=facts+[dict(values=['1976','2026'],what='the archive starts in Dec 1976 here',source='hist.py'),dict(values=['1','2','3','4'],what='rounds; seconds left',source='film')],allow=[ASOF.split()[0],'2027','1980','1990','2000','2010','2020'],stills=[f'{x:.2f}' for x in sorted([.3]+[q['at']+1.2 for q in Q]+[q['re']-.6 for q in Q]+[q['re']+1.3 for q in Q]+[t+2,end-.5])],
 cues=[c for q in Q for c in (['whoosh',q['at'],.7],['impact',q['re'],.8])],notes=[[round(q['re']-j,2),660,.05] for q in Q for j in (3,2,1)],music=[49,58.27,55,43.65]);s.pop('try',None)
json.dump(s,open(H/'script.json','w'),ensure_ascii=False,indent=1);json.dump({'data':dict(q=Q,EN=round(t,2),last=NOW,asof=ASOF)},open(H/'data.json','w'),ensure_ascii=False);print(end,'s',T)
