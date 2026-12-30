// Two counters race: weeks with the higher rating. 14 s.
const ez=e=>{e=cl(e);return e*e*(3-2*e)},nr=v=>Math.round(v).toLocaleString('en-US'),yr=w=>day(w).getUTCFullYear();
function send(v,s){pop(v,540,1450,()=>{RR(110,1420,860,120,60,K.hot);T(s,540,1508,84,'#0b1a14','center',0,780)})}
function at2(S,w){let i=0;while(i<S.length-2&&S[i+1][0]<=w)i++;const e=cl((w-S[i][0])/(S[i+1][0]-S[i][0]));return S[i].map((v,k)=>lerp(v,S[i+1][k],e))}
const T0=2.1,T1=8.2,A=['#DA291C','#FFE500','MAN UNITED'],B=['#F1EFE6','#C8102E','LIVERPOOL'];
window.VIDEO={bg:'rgba(190,30,40,.42)',get foot(){return 'Weeks with the higher Ordinal XI rating, Dec 1976 to '+D.asof},raw(t){
 const S=D.steps,e=cl((t-T0)/(T1-T0)),[w,u,l]=at2(S,lerp(S[0][0],S[S.length-1][0],e)),end=t>8.4,run=t>T0,U=Math.round(end?D.end[0]:u),L=Math.round(end?D.end[1]:l);
 const bar=(X,v,c,n)=>{const H=run?120+v*.52:lerp(420,380,.5+.5*Math.sin(t*5+X)),Y=1390-H;x.fillStyle=c[0];x.beginPath();x.roundRect(X,Y,470,H,[30,30,0,0]);x.fill();x.save();x.beginPath();x.rect(X,Y,470,H);x.clip();if(run)T(nr(v),X+235,Y+(H>260?170:104),H>260?170:100,c[1],'center',0,430);else T('?',X+235,Y+260,250,c[1],'center');x.restore();T(n,X+235,Y-24,84,'#fff','center',0,450)};
 bar(60,U,A,A[2]);bar(550,L,B,B[2]);x.fillStyle=K.line;x.fillRect(0,1390,1080,8);
 if(!run){T('UNITED OR LIVERPOOL?',540,290,140,'#fff','center',0,912);T('MORE WEEKS ON TOP?',540,425,120,K.hot,'center',0,912)}
 else if(!end){T(String(yr(w)),540,400,220,K.hot,'center');T('weeks on top so far',540,460,44,K.ink,'center',600)}
 else{T('50 YEARS.',540,270,120,'#fff','center');pop(t-8.5,540,370,()=>T(`${D.end[1]-D.end[0]} WEEKS APART!`,540,420,150,K.hot,'center',0,912))}
 send(t-11.9,'SEND THIS TO YOUR RIVAL')}};
