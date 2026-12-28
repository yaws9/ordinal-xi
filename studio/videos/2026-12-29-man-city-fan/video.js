const B=[[0,'1976-06-07','BASED ON REAL NUMBERS',.1],[3.4,'1977-11-14','LIFE IS GOOD',.75],[6.4,'1998-12-14','THIRD TIER. ROCK BOTTOM',-1],[10.3,'1999-06-07','UP. ON PENALTIES',.5],[13.3,'2008-09-15','WAIT. WE’RE RICH?',.8],[16.8,'2012-05-21','CHAMPIONS. IN STOPPAGE TIME',.95],[20.6,'2023-06-12','THE TREBLE',1],[23.5,'2026-12-14','4 POINTS BEHIND ARSENAL',-.25]],C='#7CC0F2',ez=e=>e*e*(3-2*e);
window.VIDEO={bg:'rgba(70,150,220,.45)',foot:'Our rating, to 14 Dec 2026 · league table 28 Dec 2026',raw(t){const h=D['Manchester City'];let i=0;B.forEach((b,k)=>{if(t>=b[0])i=k});const u=t-B[i][0],a=B[Math.max(0,i-1)],e=i?ez(cl(u/1.1)):1,w=i?lerp(wk(a[1]),wk(B[i][1]),e):wk(B[0][1]),m=i?lerp(a[3],B[i][3],ez(cl((u-.5)/.5))):B[0][3],v=at(h,w);
 T('BEING A',84,240,76);T('MAN CITY FAN',84,392,146,C,'left',0,912);
 const w0=0,w1=wk('2026-12-14'),bx=[84,1150,880,290],[X,Y]=curve(h,w0,w1,Math.max(w,30),bx,1440,2170,C,11);x.fillStyle='#fff';x.beginPath();x.arc(X,Y,18,0,7);x.fill();
 for(const y of[1980,1990,2000,2010,2020])T(String(y),84+wk(y+'-01-01')/w1*880,1500,30,K.mut,'center',600);
 const sh=i===2&&u<1.6?Math.sin(t*60)*9*(1-u/1.6):0;face(540+sh,625+Math.sin(t*5)*6,170,m);
 if(i===7&&t>27)pop(t-27,540,900,()=>{RR(150,835,780,130,65,K.hot);T('HOW ARE YOU FEELING?',540,930,84,'#0b1a14','center',0,700)});else pop(i?u-.35:1,540,900,()=>T(B[i][2],540,925,104,K.hot,'center',0,912),.25);
 T(String(day(w).getUTCFullYear()),84,1060,80,K.gold);T(Math.round(v).toLocaleString('en-US'),996,1060,80,'#fff','right');T('rating',996,1100,30,K.mut,'right',600)}};
