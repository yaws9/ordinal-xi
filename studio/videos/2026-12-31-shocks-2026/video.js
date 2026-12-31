// A desk calendar: the pages of 2026 tear off, each stops at a shock.
for(const[k,g]of[['R',()=>D.rows],['N',()=>D.rows.length]])Object.defineProperty(window,k,{get:g}); // data arrives after this file
const T0=3.4,P=4.4,ez=e=>{e=cl(e);return e*e*(3-2*e)};
function page(m,d,body){RR(94,470,892,930,36,'#FBF7EC');x.save();x.beginPath();x.roundRect(94,470,892,930,36);x.clip();x.fillStyle='#D9252B';x.fillRect(94,470,892,150);x.restore();T(m,150,586,104,'#fff');T(d,930,586,104,'#fff','right');for(const X of[300,540,780]){x.fillStyle='#07130F';x.beginPath();x.arc(X,470,20,0,7);x.fill();RR(X-9,410,18,74,9,'#C9CED2')}if(body)body()}
function body(r,u){const c='#14211B';T(r.h,540,740,110,c,'center',0,800);T('AT HOME TO',540,805,46,'#7A8078','center',600);T(r.a,540,925,110,c,'center',0,800);
 if(u<1.9){T('CHANCE OF AN AWAY WIN',540,1010,46,'#7A8078','center',600);const p=out((u-.3)/.7);T(Math.round(lerp(50,r.p,p))+'%',540,1290,290,'#D9252B','center');RR(174,1320,732,28,14,'#E3DDCB');RR(174,1320,732*lerp(.5,r.p/100,p),28,14,'#D9252B')}
 else pop(u-1.9,540,1190,()=>{x.save();x.translate(540,1180);x.rotate(-.05);RR(-330,-160,660,320,34,'#14211B');T(r.s,0,112,300,K.hot,'center',0,600);x.restore()},.22)}
window.VIDEO={bg:'rgba(200,40,40,.32)',foot:'Our model’s chance · top 5 leagues and Champions League, to 30 Dec',raw(t){
 const k=Math.floor((t-T0)/P),u=t-T0-k*P;
 if(t<T0){T('THE 5 BIGGEST',540,270,120,'#fff','center',0,912);T('SHOCKS OF 2026',540,385,130,K.hot,'center',0,912);const M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],j=Math.min(11,Math.floor(t/.26)),q=(t/.26)%1;page(M[j],'2026',()=>T(M[j],540,1160,420,'#14211B','center',0,800));if(j<11&&t>.3){x.save();x.translate(-1100*q,0);x.rotate(-.06*q);x.globalAlpha=1-q;page(M[Math.max(0,j-1)],'2026');x.restore()}return}
 if(k>=R.length){const v=t-T0-P*R.length;T('WHICH ONE',540,280,130,'#fff','center',0,912);T('DID YOU SEE COMING?',540,400,120,K.hot,'center',0,912);[...R].reverse().forEach((r,i)=>{const e=eo(v-.1-i*.12,.35),y=490+i*182;x.save();x.globalAlpha*=e;x.translate((1-e)*200,0);RR(84,y,912,164,26,i?'rgba(247,243,232,.10)':'#D9252B');T(String(i+1),130,y+118,104,K.hot);T(r.a+' '+r.r,220,y+76,62,'#fff','left',0,540);T('at '+r.h,220,y+134,44,K.ink,'left',600,540);T(r.p+'%',960,y+118,100,'#fff','right');x.restore()});return}
 const r=R[k];T('#'+(5-k),84,390,190,K.hot);T(u<1.9?'CAN THEY WIN?':'THEY DID IT!',996,360,110,u<1.9?'#fff':K.up,'right',0,640);page(r.m,r.d,()=>body(r,u));
 if(u<.5){const q=ez(u/.5);x.save();x.translate(-200*q,-1500*q);x.rotate(-.25*q);page(k?R[k-1].m:'DEC',k?R[k-1].d:'2026');x.restore()}
}};
