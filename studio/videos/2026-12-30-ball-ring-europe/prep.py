"""Last club in the ring: random ball draw. python3 prep.py  -> data.json. ARCHIVE=<main clone>. Ball size = archive rating.
Takes the first seed whose length and rhythm fit; who wins is not part of the choice."""
import json,math,random
from pathlib import Path
H=Path(__file__).parent
import os
W=Path(os.environ['ARCHIVE'])/'web';ids={r[1]:r[0] for r in sorted(json.load(open(W/'peaks-clubs.json'))['rows'],key=lambda r:r[3])}
C=[('Real Madrid','RMA'),('Barcelona','BAR'),('Bayern','BAY'),('Liverpool','LIV'),('Inter','INT'),('Juventus','JUV'),('Dortmund','BVB'),('Galatasaray','GAL')]
A=dict(zip([c[0] for c in C],['Real Madrid','FC Barcelona','Bayern München','Liverpool','Inter','Juventus FC','Borussia Dortmund','Galatasaray']))
E=[json.load(open(W/f'history/clubs/{ids[A[n]]}.json'))[-1][1]/10 for n,_ in C];lo,hi=min(E),max(E);RAD=[50+24*(e-lo)/(hi-lo) for e in E]
CX,CY,R=540,900,440;SUB=8;DT=1/30/SUB;G=420;START=1.0;OPEN=3.0;W=.7;HW=.33
SC=[261.6,293.7,329.6,392,440,523.3,587.3,659.3,784,880]
def run(seed):
    r=random.Random(seed);order=list(range(8));r.shuffle(order);P=[[0]*4 for _ in C]
    for k,i in enumerate(order):
        a=k*math.pi/4;v=r.uniform(0,6.283);P[i]=[250*math.cos(a),250*math.sin(a),620*math.cos(v),620*math.sin(v)]
    F=[];outs=[];inside=set(range(8));gone=set();notes=[];last=-1;f=0
    while f<40*30:
        t=f/30;F.append([round(q) for p in P for q in p[:2]])
        if len(inside)==1: return F,outs,notes,next(iter(inside))
        for s in range(SUB if t>=START else 0):
            tt=t+s*DT;gap=-math.pi/2+W*(tt-START)
            for i,p in enumerate(P):
                p[3]+=G*DT*(3 if i not in inside else 1);p[0]+=p[2]*DT;p[1]+=p[3]*DT
                if i not in inside: continue
                sp=math.hypot(p[2],p[3]);k=1 if 480<sp<900 else (480/sp if sp<=480 else 900/sp);p[2]*=k;p[3]*=k
                d=math.hypot(p[0],p[1])
                if d+RAD[i]>R:
                    a=math.atan2(p[1],p[0]);da=abs((a-gap+math.pi)%(2*math.pi)-math.pi)
                    if tt>=OPEN and da<HW-RAD[i]/R*.75:
                        if d>R-8: inside.discard(i);outs.append([round(tt,2),i]);
                        continue
                    nx,ny=p[0]/d,p[1]/d;vn=p[2]*nx+p[3]*ny
                    if vn>0:
                        p[2]-=2*vn*nx;p[3]-=2*vn*ny
                        if tt-last>.07: notes.append([round(tt,3),SC[r.randrange(5)],.05]);last=tt
                    p[0]=nx*(R-RAD[i]);p[1]=ny*(R-RAD[i])
            L=sorted(inside)
            for a in range(len(L)):
                for b in range(a+1,len(L)):
                    i,j=L[a],L[b];p,q=P[i],P[j];dx,dy=q[0]-p[0],q[1]-p[1];d=math.hypot(dx,dy) or 1;m=RAD[i]+RAD[j]
                    if d<m:
                        nx,ny=dx/d,dy/d;mi,mj=RAD[i]**2,RAD[j]**2;o=(m-d);p[0]-=nx*o*mj/(mi+mj);p[1]-=ny*o*mj/(mi+mj);q[0]+=nx*o*mi/(mi+mj);q[1]+=ny*o*mi/(mi+mj)
                        vn=(p[2]-q[2])*nx+(p[3]-q[3])*ny
                        if vn>0:
                            k=2*vn/(mi+mj);p[2]-=k*mj*nx;p[3]-=k*mj*ny;q[2]+=k*mi*nx;q[3]+=k*mi*ny
                            if tt-last>.07: notes.append([round(tt,3),SC[5+r.randrange(5)],.07]);last=tt
        f+=1
for seed in range(1,3000):
    z=run(seed)
    if not z: continue
    F,outs,notes,win=z;ts=[o[0] for o in outs];g=[b-a for a,b in zip([OPEN]+ts,ts)]
    if 20<ts[-1]<27 and ts[0]<6.5 and max(g[:-1])<5 and 2.5<g[-1]<7 and min(g)>.5: break
else: raise SystemExit('no seed')
end=ts[-1]+.0
json.dump({'lines':[{'dur':round(end+5.7,2)}],'stills':['0.10',f'{OPEN+2:.2f}',f'{ts[3]+.4:.2f}',f'{ts[-2]+1:.2f}',f'{end+.5:.2f}',f'{end+3:.2f}'],'notes':notes,
 'cues':[['impact',t,.9] for t in ts]+[['tick',OPEN-.05,1],['ding',end+.35,1.3]],
 'data':{'frames':F,'outs':outs,'win':win,'end':end,'rad':RAD,'clubs':C,'elo':[round(e) for e in E],'open':OPEN,'start':START,'w':W,'hw':HW,'seed':seed}},open(H/'data.json','w'))
print('seed',seed,'winner',C[win],'end',end,[(t,C[i][1]) for t,i in outs],list(zip([c[1] for c in C],[round(e) for e in E])))
