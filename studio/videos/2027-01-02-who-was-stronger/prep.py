"""Five pairs of clubs in one month: which had the higher rating? The lines are fixed; this stops when the data disagrees."""
import json,sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parent.parent));from hist import *
P=[('PSG','Olympique Lyon','2005-05-16','PSG','LYON','PSG or Lyon?','It was Lee-on. And by far.',1),('Blackburn Rovers','Arsenal FC','1995-01-02','BLACKBURN','ARSENAL','Blackburn or Arsenal?','It was Blackburn.',0),
('Bayern München','Hamburger SV','1983-05-16','BAYERN','HAMBURG','Bayern or Hamburg?','Hamburg!',1),('Bolton Wanderers','Tottenham Hotspur','2005-05-16','BOLTON','TOTTENHAM','Bolton or Tottenham?','Bolton. Yes, Bolton!',0),
('Leicester City','Chelsea','2016-05-16','LEICESTER','CHELSEA','And the hard one. Leicester or Chelsea?','Chelsea! Even then.',1)]
q=[]
for a,b,d,A,B,s,r,w in P:
    v=[round(weekly(ID[n][0],NOW)[wk(d)]) for n in(a,b)];assert (v[1]>v[0])==bool(w) and abs(v[0]-v[1])>=15,(a,b,v)
    q.append(dict(a=A,b=B,v=v,d=date.fromisoformat(d).strftime('%B %Y').upper()));print(a,b,d,v)
QS=[4.4,10.0,15.6,21.2,26.8];RE=[8.0,13.6,19.2,24.8,31.4];EN=34.2
n=[[.1,'Which club was stronger? You have three seconds.']]
for i,p in enumerate(P): n+=[[QS[i],p[5]],[RE[i],p[6]]]
n+=[[EN,'How many did you get? Send it to a friend.']]
json.dump({'data':dict(q=q,QS=QS,RE=RE,EN=EN)},open(H/'data.json','w'),ensure_ascii=False)
json.dump(dict({'try':['Leeon! And by far.','PSG or Lee-on?']},title='Which club was stronger?',type='scale quiz',voice='aiden',caption='Which club was stronger back then? 5 pairs, 3 seconds each. Send it to a friend who knows it all 👇 #football #footballquiz',lines=[dict(dur=38.0)],narr=n,
 facts=[dict(values=[f'{x:,}' for x in p['v']]+[p['d'].split()[-1]],what=f"weekly rating of {p['a']} and {p['b']}, {z[2]}",source='web/history/clubs; prep.py') for p,z in zip(q,P)],
 stills=[f'{x:.2f}' for x in [.1,2.5]+[t for i in range(5) for t in(QS[i]+1.5,RE[i]+1.6)]+[EN+2.5]],cues=[c for i in range(5) for c in([['whoosh',QS[i]-.1,.5]]+[['tick',RE[i]-.6*(3-j)-.0,.8] for j in range(3)]+[['impact',RE[i],1]])]+[['whoosh',EN-.1,.5]],allow=['5'],anyRating=True,counts=True,music=[55,49,43.65,41.2]),open(H/'script.json','w'),ensure_ascii=False,indent=1)
