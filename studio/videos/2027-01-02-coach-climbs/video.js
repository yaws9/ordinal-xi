// Each coach climbs his own mountain: the ridge is the real rating curve of his club, all at one scale.
const T0=4.1,P=2.8,ST=[4.1,6.9,9.7,12.5,15.3,18.1],EN=25.0,GY=1390,S=2.28,ez=e=>{e=cl(e);return e*e*(3-2*e)};
function flag(X,Y,c,q,s=1){x.fillStyle='#F7F3E8';x.fillRect(X-4*s,Y-150*s,8*s,150*s);x.fillStyle=c;x.beginPath();x.moveTo(X+4*s,Y-150*s);x.lineTo(X+112*s,Y-118*s);x.lineTo(X+4*s,Y-84*s);x.fill();x.strokeStyle=q;x.lineWidth=4*s;x.stroke()}
function sky(){const g=x.createLinearGradient(0,440,0,GY);g.addColorStop(0,'#16305E');g.addColorStop(1,'#E58A5B');x.fillStyle=g;x.fillRect(0,440,1080,GY-440);x.fillStyle='rgba(20,34,64,.45)';x.beginPath();x.moveTo(0,GY);[[0,1120],[140,980],[260,1090],[420,900],[590,1060],[760,940],[900,1070],[1080,960],[1080,GY]].forEach(p=>x.lineTo(...p));x.fill()}
function ridge(h,p,c,X0,X1){const n=h.length-1,m=p*n,X=i=>lerp(X0,X1,i/n),Y=v=>GY-60-v*S,i=Math.floor(m),v=lerp(h[i][1],h[Math.min(n,i+1)][1],m-i),pt=[];for(let q=0;q<=i;q+=2)pt.push([X(q),Y(h[q][1])]);pt.push([X(m),Y(v)]);
 const path=()=>{x.beginPath();x.moveTo(X0,GY);pt.forEach(a=>x.lineTo(...a));x.lineTo(X(m),GY);x.closePath()};path();const g=x.createLinearGradient(0,GY-800,0,GY);g.addColorStop(0,'#F4F7FB');g.addColorStop(.4,'#8C9BB4');g.addColorStop(1,'#2A3550');x.fillStyle=g;x.fill();
 x.strokeStyle=c;x.lineWidth=12;x.lineJoin='round';x.beginPath();pt.forEach((a,j)=>j?x.lineTo(...a):x.moveTo(...a));x.stroke();return[X(m),Y(v),v]}
window.VIDEO={bg:'rgba(60,80,200,.35)',foot:'Ordinal XI rating of the club, first match to last · league and Europe',raw(t){
 const R=D.rows;sky();
 if(t<T0){const Q=[[150,300],[320,470],[490,360],[660,620],[830,440],[960,720]];Q.forEach(([X,H],i)=>{const e=ez((t+.9-i*.07)/.7);x.fillStyle=['#33415F','#3E4E70','#2C3854'][i%3];x.beginPath();x.moveTo(X-190,GY);x.lineTo(X,GY-H*e);x.lineTo(X+190,GY);x.fill();x.fillStyle='#F4F7FB';x.beginPath();x.moveTo(X-38,GY-H*e+H*.2);x.lineTo(X,GY-H*e);x.lineTo(X+38,GY-H*e+H*.2);x.fill();flag(X,GY-H*e,R[i].c[0],R[i].c[1],.8)});
  T('6 COACHES. 6 REBUILDS.',540,290,124,'#fff','center',0,912);T('WHOSE CLIMB WAS BIGGEST?',540,412,112,K.hot,'center',0,912);return}
 if(t>=EN){const u=t-EN;R.forEach((r,i)=>{const X=105+i*174,H=r.g*S*.98*ez((u+.25-i*.05)/.5);x.fillStyle=i%2?'#3E4E70':'#2C3854';x.beginPath();x.moveTo(X-120,GY);x.lineTo(X,GY-H);x.lineTo(X+120,GY);x.fill();x.fillStyle='#F4F7FB';x.beginPath();x.moveTo(X-22,GY-H+H*.18);x.lineTo(X,GY-H);x.lineTo(X+22,GY-H+H*.18);x.fill();flag(X,GY-H,r.c[0],r.c[1],.62)});
  R.forEach((r,i)=>{const X=105+i*174;T('+'+r.g,X,GY-150,70,'#fff','center');T(r.n,X,GY-92,46,K.hot,'center',0,164);T(r.t,X,GY-46,30,'#fff','center',800,164)});
  T('WHO DID WE',540,270,120,'#fff','center');T('LEAVE OUT?',540,410,140,K.hot,'center');pop(u-.4,540,1480,()=>{RR(190,1424,700,110,55,K.hot);T('TELL US BELOW',540,1507,78,'#0b1a14','center')});return}
 let k=0;while(k<5&&t>=ST[k+1])k++;const r=R[k],u=t-ST[k],D1=k===5?4.6:2.0,p=ez(u/D1*.98+.02);
 for(let j=0;j<k;j++){const Y=GY-60-R[j].g*S;x.save();x.setLineDash([16,12]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=3;x.beginPath();x.moveTo(0,Y);x.lineTo(1080,Y);x.stroke();x.restore()}
 x.save();x.beginPath();x.rect(0,440,1080,GY-440);x.clip();const[X,Y,v]=ridge(r.h,p,r.c[0]==='#F2F2F2'?'#111':r.c[0],0,900);x.restore();flag(X,Y,r.c[0],r.c[1]);
 if(k){const Yb=GY-60-R[k-1].g*S;const s=`${R[k-1].n} +${R[k-1].g}`;x.font='800 32px InterX';const W=x.measureText(s).width;RR(20,Yb-46,W+32,42,12,'rgba(7,19,15,.72)');T(s,36,Yb-14,32,'#fff','left',800)}
 T(`${k+1}/6`,84,266,80,K.mut);T(`${r.a} – ${r.b}`,996,266,80,K.mut,'right');T(r.n,84,412,140,'#fff','left',0,500);T(r.t,996,398,84,K.gold,'right',0,390);
 const done=p>=.995,val=done?r.g:Math.max(0,Math.round(v));RR(84,1412,912,128,26,done?K.hot:'rgba(247,243,232,.12)');T((done?'+'+r.g:'+'+val)+' POINTS',540,1510,100,done?'#0b1a14':'#fff','center');
}};
