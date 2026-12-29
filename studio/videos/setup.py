import json
from pathlib import Path
H=Path(__file__).parent
json.dump({'data':{'foot':'League and Champions League matches of 2026, to 28 Dec','rows':[
 dict(t='NUMBER ONE, ALL YEAR',n='ARSENAL',v='52 WEEKS',l='top of our world ranking',c=['#D3202F','#ffffff']),
 dict(t='GOAL MACHINE',n='BARCELONA',v='153 GOALS',l='in 50 matches',c=['#1A3E8C','#FFD23F']),
 dict(t='HARDEST TO BEAT',n='AL HILAL',v='1 DEFEAT',l='in 34 matches',c=['#0B4FB3','#ffffff']),
 dict(t='GIANT KILLERS',n='BODØ/GLIMT',v='BEAT CITY',l='and Atlético, Inter and Dortmund',c=['#FFE100','#111111']),
 dict(t='A YEAR TO FORGET',n='BURNLEY',v='3 WINS',l='in 42 matches',c=['#6C1D45','#99D6EA'])]}},open(H/'2026-12-31-awards-2026/data.json','w'),ensure_ascii=False)
F=lambda v,w,s:[dict(values=v,what=w,source=s)]
A={
'2026-12-31-strongest-teams-by-coach':dict(d=29.6,cap='Which coach had the strongest team since 1976? Who is missing? 👇 #football #ChampionsLeague',st=[.1,4.6,7,9.4,14.2,16.6,21.8,24,28.8],cu=[['whoosh',3.2+i*2.4,.45] for i in range(8)]+[['impact',20.3,1],['whoosh',22.4,.6]],f=F(['100','20'],'strongest weekly rating of a coach’s club during his spell, minus the average of that year’s 20 best clubs','web/coach-data/ranking-clubs.json, best; prep-newyear.py')),
'2026-12-31-shocks-2026':dict(d=28.6,cap='The 5 biggest shocks of 2026. Which one did you see coming? 👇 #football #ChampionsLeague',st=[.6,4.9,6,10.6,14,19.5,22.8,24.5,27.8],cu=[['whoosh',3.3+i*4.4,.6] for i in range(5)]+[['impact',5.3+i*4.4,1] for i in range(5)],f=F(['5','20'],'lowest chance before kick-off that still won, top 5 leagues and Champions League, 2026 to 20 Dec','web/matches/clubs field 8; prep-newyear.py')),
'2026-12-31-up-or-down':dict(d=30.2,cap='2026: did your club go up or down? 👇 #PremierLeague #LaLiga #football',st=[.1,4,5.6,8.6,11.2,17,20,25.9,29.4],cu=[['tick',4.75+i*2.9,1] for i in range(8)]+[['impact',25.2,1]],f=F(['1','29','2026'],'rating on 1 Jan 2026 against the live rating on 29 Dec 2026','web/history/clubs, /api/db/sim teams[].elo; prep-newyear.py')),
'2026-12-31-awards-2026':dict(d=29,cap='The 2026 club awards, by numbers. Who is your club of the year? 👇 #football #2026',st=[.6,3.7,5.6,10,14.5,18.8,23.2,28],cu=[['whoosh',4.35+i*4.4,.6] for i in range(5)]+[['ding',4.8+i*4.4,1] for i in range(5)]+[['impact',25.3,1]],f=F(['153','50','1','34','3','42','52'],'league and Champions League matches from 1 Jan to 28 Dec 2026; Arsenal top of the weekly rating in every week','web/matches/clubs, web/history/clubs, plus Al Riyadh 0-4 Al Hilal (21 Dec) and Bolton 2-1 Burnley (26 Dec) from /api/fixtures')),
'2027-01-01-champions-2027':dict(d=28.4,cap='Happy New Year! Who wins the league in 2027? Save this and check in May 👇 #HappyNewYear #football',st=[.5,2.5,4,7,9.5,12.3,15.1,20.8,27.4],cu=[['tick',0,1.2],['tick',1,1.2],['tick',2,1.2],['impact',3,1.2]]+[['whoosh',7.8+i*2.8,.5] for i in range(6)],f=F(['2027','1','2','3','29','30','31'],'title chances from the season simulation','/api/db/sim/<league> teams[].positions[0]; prep-newyear.py'))}
for k,a in A.items():
    p=H/k/'script.json';s=json.load(open(p));s.update(lines=[{'dur':a['d']}],caption=a['cap'],stills=[f'{v:.2f}' for v in a['st']],cues=a['cu'],facts=a['f'],allow=['2026','2027','28'],anyRating=True,counts=True,music=[49,58.27,55,43.65]);json.dump(s,open(p,'w'),ensure_ascii=False,indent=1)
