// Six decades flip over one by one; the score counts who was on top in each. 14 s.
const ez=e=>{e=cl(e);return e*e*(3-2*e)},nr=v=>Math.round(v).toLocaleString('en-US'),yr=w=>day(w).getUTCFullYear();
function send(v,s){pop(v,540,1450,()=>{RR(110,1420,860,120,60,K.hot);T(s,540,1508,84,'#0b1a14','center',0,780)})}
function at2(S,w){let i=0;while(i<S.length-2&&S[i+1][0]<=w)i++;const e=cl((w-S[i][0])/(S[i+1][0]-S[i][0]));return S[i].map((v,k)=>lerp(v,S[i+1][k],e))}
const T0=2.7,P=1.1,A=['#F5F2E8','#2A2F6B','REAL MADRID'],B=['#A50044','#FFD23F','BARCELONA'];
window.VIDEO={bg:'rgba(60,70,190,.42)',get foot(){return 'More weeks with the higher Ordinal XI rating, Dec 1976 to '+D.asof},raw(t){
 const R=D.rows,done=R.filter((_,i)=>t>T0+i*P+.5),a=done.filter(r=>r[1]>50).length,b=done.length-a,end=t>9.5;
 if(t<T0-.4){T('REAL OR BARÇA?',540,290,150,'#fff','center',0,912);T('DECADE BY DECADE',540,430,130,K.hot,'center',0,912)}
 else if(!end){x.fillStyle=A[0];x.beginPath();x.roundRect(84,230,440,210,26);x.fill();x.fillStyle=B[0];x.beginPath();x.roundRect(556,230,440,210,26);x.fill();T('REAL',120,370,90,A[1],'left',0,230);T('BARÇA',960,370,90,B[1],'right',0,240);T(String(a),490,400,180,A[1],'right');T(String(b),592,400,180,B[1])}
 else{pop(t-9.5,540,340,()=>T('BARCELONA WIN IT 4–2',540,350,140,K.hot,'center',0,912));T(`${D.pct[1]}% of all weeks on top`,540,430,50,K.ink,'center',600)}
 R.forEach((r,i)=>{const u=t-T0-i*P,y=478+i*152,f=ez(u/.45),win=r[1]>50?A:B,sy=u<=0?1:Math.abs(Math.cos(f*Math.PI)),on=f>.5;x.save();x.translate(0,y+70);x.scale(1,Math.max(.02,sy));x.translate(0,-(y+70));RR(84,y,912,140,20,on?win[0]:'rgba(247,243,232,.10)');T(r[0],120,y+104,96,on?win[1]:'#fff');if(on)T(win[2],960,y+104,96,win[1],'right',0,520);else T('?',960,y+104,96,K.mut,'right');x.restore();if(u>.45&&u<.6){x.fillStyle=`rgba(255,255,255,${.5*(1-(u-.45)/.15)})`;x.beginPath();x.roundRect(84,y,912,140,20);x.fill()}});
 send(t-11.9,'SEND THIS TO A MADRID FAN')}};
