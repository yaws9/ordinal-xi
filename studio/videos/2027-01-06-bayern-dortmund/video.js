// A motorway from above: two cars, and the distance between them is the rating gap. Gantry signs carry the year and the events.
const C=[{n:'BAYERN',c:'#DC1636',s:'#fff',t:'#fff',l:'#FF4257'},{n:'DORTMUND',c:'#FDE100',s:'#111',t:'#111',l:'#FDE100'}],RT=470,RB=1330,RH=RB-RT,BLUE='#0B4EA2';
function road(t,sp){x.save();x.beginPath();x.rect(0,RT,1080,RH);x.clip();x.fillStyle='#2C6B3F';x.fillRect(0,RT,1080,RH);const o=(t*sp)%240;
 for(let i=-1;i<5;i++){x.fillStyle='rgba(0,0,0,.10)';x.fillRect(0,RT+i*240+o,1080,120)}
 for(const s of[0,1])for(let i=-1;i<5;i++){const X=s?1000:80,Y=RT+i*240+o+(s?60:160);x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.arc(X+10,Y+12,52,0,7);x.fill();x.fillStyle='#1E5230';x.beginPath();x.arc(X,Y,50,0,7);x.fill();x.fillStyle='#3C8A54';x.beginPath();x.arc(X-12,Y-14,28,0,7);x.fill()}
 x.fillStyle='#3A3F45';x.fillRect(170,RT,740,RH);x.fillStyle='#fff';x.fillRect(192,RT,10,RH);x.fillRect(878,RT,10,RH);const d=(t*sp)%160;for(let i=-1;i<7;i++)x.fillRect(534,RT+i*160+d,12,90);
 for(const X of[176,896]){x.fillStyle='#B9C0C6';x.fillRect(X,RT,8,RH);}x.restore()}
function car(X,Y,c,t,lead){x.save();x.translate(X+2.5*Math.sin(t*5+X),Y);const W=170,H=300;
 x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.roundRect(-W/2+12,-H/2+14,W,H,46);x.fill();
 for(let i=0;i<5;i++){x.fillStyle=`rgba(255,255,255,${(lead?.22:.1)*(1-i/5)})`;x.fillRect(-60+i*28,H/2+14+(t*900+i*53)%60,6,46)}
 x.fillStyle='#111';for(const sx of[-1,1])for(const sy of[-88,92]){x.beginPath();x.roundRect(sx*W/2-14,sy-32,28,64,8);x.fill()}
 x.fillStyle=c.c;x.beginPath();x.roundRect(-W/2,-H/2,W,H,46);x.fill();x.fillStyle=c.s;x.fillRect(-16,-H/2+4,32,H-8);
 x.fillStyle='#16242C';x.beginPath();x.moveTo(-62,-62);x.quadraticCurveTo(0,-92,62,-62);x.lineTo(52,-14);x.lineTo(-52,-14);x.fill();x.beginPath();x.moveTo(-52,78);x.lineTo(52,78);x.lineTo(60,106);x.quadraticCurveTo(0,120,-60,106);x.fill();x.fillStyle=c.c;x.beginPath();x.roundRect(-54,-16,108,96,12);x.fill();x.fillStyle=c.s;x.fillRect(-16,-16,32,96);
 x.fillStyle='#FFF6C8';for(const s of[-1,1]){x.beginPath();x.ellipse(s*56,-H/2+18,17,10,s*.4,0,7);x.fill()}x.fillStyle='#C81020';for(const s of[-1,1]){x.beginPath();x.roundRect(s*54-20,H/2-15,40,10,4);x.fill()}
 x.restore()}
function gantry(){const Y=488;x.fillStyle='#AEB6BC';x.fillRect(176,Y+28,16,120);x.fillRect(888,Y+28,16,120);x.fillRect(176,Y+22,728,14)}
window.VIDEO={bg:'rgba(20,70,160,.34)',get foot(){return 'Ordinal XI rating gap · half-year average · to '+D.asof},raw(t){
 const r0=D.key[0][0],run=t>=r0,w=weekAt(t),[p,q,e]=stepAt(D.steps,w),fin=t>=D.end,now=D.now&&t>=D.now,G=D.reigns.filter(r=>r[1]<=w+.5),L=G.length?G[G.length-1][0]:0;
 const gp=s=>{const v=weekAt(s),[a,b,k]=stepAt(D.steps,v),g=lerp(a[1],b[1],k),z=Math.sign(g)*(18+232*Math.min(1,Math.abs(g)/205));const o=90*Math.sin(s*2.1);return s<r0?o:lerp(90*Math.sin(r0*2.1),z,ez3((s-r0)/.7))};
 let g=0;for(let i=0;i<5;i++)g+=gp(t-i*.07)/5;const mid=905;
 road(t,620);
 const ya=mid-g,yb=mid+g;
 if(run&&!now&&Math.abs(g)>30){x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=5;x.setLineDash([14,12]);for(const y of[ya,yb]){x.beginPath();x.moveTo(206,y-150);x.lineTo(874,y-150);x.stroke()}x.setLineDash([])}
 car(365,ya,C[0],t,g>0);car(715,yb,C[1],t,g<0);
 [[365,ya,0],[715,yb,1]].forEach(([X,y,i])=>{RR(X-135,y+172,270,74,16,'#07130F');T(C[i].n,X,y+230,58,C[i].l,'center',0,240)});
 if(now)[[365,ya,0],[715,yb,1]].forEach(([X,y,i])=>pop(t-D.now-.3-i*.15,X,y,()=>{RR(X-125,y-70,250,150,22,'#07130F');T(aNr(D.rate[i]),X,y+18,96,'#fff','center',0,220);T('rating today',X,y+60,32,K.mut,'center',600)}));
 if(!run){T('BAYERN OR DORTMUND?',540,290,150,'#fff','center',0,912);T('ONE COACH WON EUROPE WITH BOTH',540,430,120,K.hot,'center',0,912)}
 else if(fin){T('WHEN DO DORTMUND',540,280,130,'#fff','center',0,912);T('GO PAST AGAIN?',540,415,130,K.hot,'center',0,912)}
 else{T(now?'IN FRONT TODAY':'IN FRONT',84,250,56,'#fff');T(C[L].n,84,400,150,K.gold,'left',0,440);T(String(now?D.asof.slice(-4):day(w).getUTCFullYear()),996,400,200,K.hot,'right')}
 const S=D.steps[D.steps.length-1][0],X=v=>84+912*(v-51)/(S-51);x.fillStyle=K.line;x.fillRect(84,1346,912,20);if(run)for(const[l,a,b]of G){x.fillStyle=C[l].l;x.fillRect(X(a),1346,Math.max(3,X(Math.min(b+1,w))-X(a)),20)}
 const cd=D.cards.some(c=>t>=c[0]&&t<c[0]+3.2);if(run&&!fin&&!cd){T('1976',84,1420,40,K.mut);T('WHO WAS IN FRONT',540,1420,44,K.ink,'center');T('TODAY',996,1420,40,K.mut,'right')}
 if(fin)pop(t-D.end-.3,540,1450,()=>{RR(190,1394,700,112,56,K.hot);T('ASK A DORTMUND FAN',540,1476,76,'#0b1a14','center',0,620)});
 if(!now)slimCard(t,1388)}};
