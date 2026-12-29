// A skyline: one tower per coach, as high as his strongest team stood above the elite of its time.
for(const[k,g]of[['R',()=>D.rows],['N',()=>D.rows.length]])Object.defineProperty(window,k,{get:g}); // data arrives after this file
const S0=4.1,T0=3.3,P=2.4,GY=1400,ez=e=>{e=cl(e);return e*e*(3-2*e)};
const tower=(i,h)=>{const r=D.rows[i],X=i*330,H=r.v*S0*h,[c,q]=r.c;x.fillStyle=c;x.fillRect(X,GY-H,300,H);x.fillStyle='rgba(0,0,0,.16)';x.fillRect(X+240,GY-H,60,H);
 x.save();x.beginPath();x.rect(X,GY-H,300,H);x.clip();for(let y=GY-60;y>GY-H+260;y-=74)for(let k=0;k<4;k++){x.fillStyle=(i*7+k*5+Math.round(y))%3?'rgba(255,240,170,.5)':'rgba(0,0,0,.22)';x.fillRect(X+28+k*66,y,40,40)}x.restore();
 if(H>250){T('+'+Math.round(r.v),X+150,GY-H+130,130,q,'center',0,270);T(r.s,X+150,GY-H+200,62,q,'center',0,270)}};
window.VIDEO={bg:'rgba(60,80,200,.4)',foot:'Best week of each coach’s club in our rating · coaches with 100+ matches',raw(t){
 const k=Math.floor((t-T0)/P),u=t-T0-k*P,end=T0+N*P,z=t>end?ez((t-end)/.9):0,i=Math.min(N-1,Math.max(0,k)),cx=lerp(t<T0?-1:i-1,i,ez(u/.5));
 for(let s=0;s<46;s++){x.fillStyle=`rgba(255,255,255,${.15+.35*((s*37)%10)/10})`;x.fillRect((s*197)%1080,200+(s*131)%900,4,4)}
 const sc=lerp(1,.36,z),fx=lerp(cx*330+150,N*330/2-15,z);x.save();x.translate(540,GY);x.scale(sc,sc);x.translate(-fx,-GY);
 if(t<T0)D.rows.forEach((r,j)=>{x.fillStyle='rgba(247,243,232,.10)';x.fillRect(j*330-900+150,GY-(500+j*45),300,500+j*45)});
 else for(let j=0;j<=i;j++)tower(j,j===k?ez(u/.65):1);
 x.restore();x.fillStyle='#0B1A14';x.fillRect(0,GY,1080,12);T('0 = the 20 best clubs of that year, on average',540,1448,32,K.mut,'center',600);
 if(t<T0){T('WHICH COACH HAD THE',540,310,130,'#fff','center',0,912);T('STRONGEST TEAM?',540,450,150,K.hot,'center',0,912);T('?',540,1130,520,K.hot,'center')}
 else if(t<end){const r=D.rows[i];pop(u,540,340,()=>{T('#'+(N-i),84,390,170,K.hot);T(r.n,310,330,130,'#fff','left',0,686);T(r.t,310,400,54,K.ink,'left',600,686)},.25)}
 else{const v=t-end;T(v<.95?D.rows[N-1].n:'NO FERGUSON?',540,310,140,'#fff','center',0,912);if(v>1.2)pop(v-1.2,540,410,()=>T('HE IS 12TH: +154',540,440,110,K.hot,'center',0,912));
  if(z>.95)D.rows.forEach((r,j)=>{const X=540+(j*330+150-fx)*sc;x.save();x.translate(X,GY-r.v*S0*sc-22);x.rotate(-Math.PI/2);T(r.n,0,18,56,'#fff');x.restore()});
  if(v>3.7)pop(v-3.7,540,1500,()=>{RR(190,1460,700,96,48,K.hot);T('WHO IS MISSING?',540,1532,72,'#0b1a14','center')})}
}};
