"""What year is it? The top five of the club ranking in the week of 20 May, five rounds.
python3 prep.py words  -> script.json (push, the narrate workflow records it);  ARCHIVE=<main clone> python3 prep.py -> times and data.json"""
import json,sys,subprocess;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
Y=[2009,2016,1995,2004,1981]
IN='What year is it? You see the five best clubs in the world.'
RULE='Two years off still counts.'
Q=['Four of them are English.','Madrid twice. But Barcelona on top.','Manchester United first. And Blackburn second!','Arsenal on top. And Valencia third.','And the hard one. Liverpool, Aston Villa, Ipswich.']
A=['Two thousand and nine.','Twenty sixteen.','Nineteen ninety-five.','Two thousand and four.','Nineteen eighty-one!']
END='How many did you get? Send it to a friend.'
p=H/'script.json'
if sys.argv[1:]==['words']:
    L=[IN,RULE]+[x for q in zip(Q,A) for x in q]+[END]
    json.dump(dict(title='What year is it?',type='year quiz',voice='aiden',caption='5 top fives. 5 years. Can you name them all? Send it to a friend who thinks they can 👇 #football #footballquiz',lines=[{'dur':60}],narr=[[i*5+.1,x] for i,x in enumerate(L)],**{'try':['Two thousand nine.']}),open(p,'w'),ensure_ascii=False,indent=1);sys.exit()
from hist import *;from narrate import key
ln=lambda x:float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(H/'voice'/f'{key(x)}.flac')],capture_output=True,text=True,check=True).stdout)
R={r[0]:weekly(r[0],NOW) for r in ROWS if r[3]>=1700};nm={r[0]:r[1] for r in ROWS};O=[];facts=[]
for y in Y:
    w=wk(f'{y}-05-20');v=sorted(((d[w],i) for i,d in R.items() if w in d),reverse=True)[:6];assert v[4][0]-v[5][0]>=1 and all(a[0]-b[0]>=.5 for a,b in zip(v,v[1:])),(y,v)
    O.append(dict(y=y,top=[[nm[i],round(x)] for x,i in v[:5]]));print(y,O[-1]['top'],'next',nm[v[5][1]],round(v[5][0],1))
    facts.append(dict(values=[str(y)]+[f'{round(x):,}' for x,_ in v[:5]],what=f'five highest club ratings in the week of 20 May {y}',source='web/history/clubs; prep.py'))
en={r[1] for r in ROWS if r[2]=='england'};assert sum(n in en for n,_ in O[0]['top'])==4 and [n for n,_ in O[2]['top']][:2]==['Manchester United','Blackburn Rovers'] and O[3]['top'][2][0]=='Valencia' and [n for n,_ in O[4]['top']][:3]==['Liverpool','Aston Villa','Ipswich Town'] and O[1]['top'][0][0]=='FC Barcelona' and sum('Madrid' in n for n,_ in O[1]['top'])==2
t=.1;N=[[t,IN]];t+=ln(IN)+.15;N.append([round(t,2),RULE]);t+=ln(RULE)+.45;QS=[];RE=[];THINK=3.0;cu=[]
for q,a in zip(Q,A):
    QS.append(round(t,2));N.append([round(t+.5,2),q]);t+=.5+max(ln(q),1.6)+THINK;RE.append(round(t,2));N.append([round(t+.35,2),a]);t+=.35+max(ln(a),1.5)+.9
    cu+=[['whoosh',QS[-1]-.1,.5]]+[['tick',round(RE[-1]-THINK+.15+i*.95,2),.8] for i in range(3)]+[['impact' if q==Q[-1] else 'ding',RE[-1],1]]
EN=round(t,2);N.append([round(t+.2,2),END]);t+=.2+ln(END)+1.3;cu.append(['whoosh',EN-.1,.5])
s=json.load(open(p));s.pop('try',None);s.update(lines=[{'dur':round(t,1)}],narr=N,facts=facts,cues=cu,allow=['5','2','1','3','4','20'],counts=True,anyRating=True,music=[55,49,43.65,41.2],stills=['0.10']+[f'{x:.2f}' for a,b in zip(QS,RE) for x in(b-.6,b+1.2)]+[f'{QS[0]+.6:.2f}',f'{t-.5:.2f}'])
json.dump(s,open(p,'w'),ensure_ascii=False,indent=1);json.dump({'data':dict(q=O,QS=QS,RE=RE,EN=EN,TH=THINK)},open(H/'data.json','w'),ensure_ascii=False);print(round(t,1),'s')
