// Quick quiz: the club, the question, then its real curve of 2026 and a big arrow.
for(const[k,g]of[['R',()=>D.rows],['N',()=>D.rows.length]])Object.defineProperty(window,k,{get:g}); // data arrives after this file
const T0=3.3,P=2.9,ez=e=>{e=cl(e);return e*e*(3-2*e)};
function arrow(X,Y,s,up,c){x.save();x.translate(X,Y);x.scale(s,up?s:-s);x.fillStyle=c;x.beginPath();x.moveTo(0,-150);x.lineTo(140,10);x.lineTo(60,10);x.lineTo(60,150);x.lineTo(-60,150);x.lineTo(-60,10);x.lineTo(-140,10);x.closePath();x.fill();x.restore()}
window.VIDEO={bg:'rgba(40,120,200,.35)',get foot(){return 'Ordinal XI rating, 1 Jan to '+D.asof},raw(t){
 const k=Math.floor((t-T0)/P),u=t-T0-k*P;
 if(t<T0){T('YOUR CLUB IN 2026',540,275,115,'#fff','center',0,912);T('UP OR DOWN?',540,440,160,K.hot,'center',0,912);x.fillStyle='#1F9D5B';x.fillRect(0,500,540,900);x.fillStyle='#D8362C';x.fillRect(540,500,540,900);const b=Math.sin(t*7)*36;arrow(270,930-b,1.5,true,'#fff');arrow(810,930+b,1.5,false,'#fff');T('UP',270,1330,150,'#fff','center');T('DOWN',810,1330,150,'#fff','center');return}
 if(k>=R.length){const v=t-T0-P*R.length;T('2026',540,290,140,'#fff','center');T('AND YOUR CLUB?',540,420,130,K.hot,'center',0,912);R.map(r=>r).sort((a,b)=>b.d-a.d).forEach((r,i)=>{const e=eo(v-i*.07,.3),y=480+i*114,up=r.d>0;x.save();x.globalAlpha*=e;x.translate((1-e)*160,0);RR(84,y,912,102,20,up?'#1F9D5B':'#D8362C');arrow(150,y+51,.24,up,'#fff');T(r.n,220,y+78,72,'#fff','left',0,520);T((up?'+':'−')+Math.abs(r.d),960,y+80,80,'#fff','right');x.restore()});return}
 const r=R[k],up=r.d>0,[c,q]=r.c,rv=u>1.5;x.fillStyle=c;x.fillRect(0,480,1080,920);
 T(`${k+1} OF ${R.length}`,84,390,90,K.hot);T('2026',996,390,90,'#fff','right');
 if(!rv){T(r.n,540,820,250,q,'center',0,960);const b=Math.sin(u*9)*24;arrow(300,1130-b,.95,true,q);arrow(780,1130+b,.95,false,q);T('OR',540,1170,110,q,'center')}
 else{const v=u-1.5;x.fillStyle=up?'#1F9D5B':'#D8362C';x.save();x.beginPath();x.arc(540,940,1200*ez(v/.35),0,7);x.clip();x.save();x.beginPath();x.rect(0,480,1080,920);x.clip();x.fillRect(0,480,1080,920);
  T(r.n,540,620,120,'#fff','center',0,960);const h=r.h,w0=h[0][0],w1=h[h.length-1][0],lo=Math.min(...h.map(a=>a[1])),hi=Math.max(...h.map(a=>a[1])),w=lerp(w0,w1,ez(v/.75));x.globalAlpha=.55;curve(h,w0,w1,w,[70,1040,940,300],lo,hi,'#fff',14);x.globalAlpha=1;
  pop(v-.1,540,850,()=>{arrow(270,850,.95,up,'#fff');T((up?'+':'−')+Math.abs(r.d),690,950,300,'#fff','center',0,480)},.2);x.restore();x.restore()}
 if(r.big&&u>2)pop(u-2,540,1480,()=>{RR(110,1425,860,110,55,K.hot);T('BIGGEST CLIMB, TOP 5 LEAGUES',540,1503,66,'#0b1a14','center',0,790)})
}};
