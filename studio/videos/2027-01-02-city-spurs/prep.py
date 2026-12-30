"""League and Champions League matches of Man City v Tottenham with Guardiola in charge. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
i=ID['Manchester City'][0];m=json.load(open(W/f'matches/clubs/{i}.json'));c=json.load(open(W/f'coach-data/teams/{i}.json'))
g=[x for k,x in enumerate(m) if x[1]=='Tottenham Hotspur' and c.get(str(k))=='pep-guardiola']
assert len(g)==len([x for x in m if x[1]=='Tottenham Hotspur' and '2016-07'<x[0]])  # none since he left
O=[[x[0][:4],x[3],x[4],x[5],1 if x[4]>x[5] else -1 if x[4]<x[5] else 0,round(x[8],3)] for x in g]
print(len(O),'City',sum(o[4]>0 for o in O),'draws',sum(o[4]==0 for o in O),'Spurs',sum(o[4]<0 for o in O),'City favourite',sum(o[5]>.5 for o in O))
for k in range(1,len(O)+1): print(k,O[k-1],sum(o[4]>0 for o in O[:k]),sum(o[4]<0 for o in O[:k]))
f=[x for x in json.load(open(H.parents[2]/'live/api_fixtures_date_2027-01-03.json'))['fixtures'] if x['home']['name']=='Manchester City'];print(f[0]['date'],f[0]['venue'],f[0]['away']['name'],f[0]['round'])
json.dump({'data':{'m':O}},open(H/'data.json','w'))
