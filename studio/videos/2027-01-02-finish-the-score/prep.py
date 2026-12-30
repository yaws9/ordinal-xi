"""Five famous scores, read from the archive. ARCHIVE=<main clone> python3 prep.py -> data.json"""
import sys;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parents[1]))
from hist import *
Q=[('Manchester United','Arsenal FC','2011-08','MAN UNITED','ARSENAL','PREMIER LEAGUE'),('FC Barcelona','Bayern München','2020-08','BARCELONA','BAYERN MUNICH','CHAMPIONS LEAGUE'),('Southampton','Leicester City','2019-10','SOUTHAMPTON','LEICESTER','PREMIER LEAGUE'),('Real Madrid','FC Barcelona','2009-05','REAL MADRID','BARCELONA','LA LIGA'),("Borussia M'gladbach",'Borussia Dortmund','1978-04','GLADBACH','DORTMUND','BUNDESLIGA')];O=[]
for a,b,d,x,y,l in Q:
    g=[m for m in json.load(open(W/f'matches/clubs/{ID[a][0]}.json')) if m[1]==b and m[0].startswith(d)];assert len(g)==1 and g[0][3]=='H',g
    O.append(dict(h=x,a=y,s=g[0][4:6],y=g[0][0][:4],l=l,d=g[0][0]));print(O[-1])
json.dump({'data':{'q':O}},open(H/'data.json','w'))
