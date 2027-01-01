// One pitch: the ball is the rating gap. It rolls into the half of the weaker club; a counter keeps the changes of the lead.
const C=[{n:'BOCA',c:'#123C9C',s:'#F7C61B',t:'#F7C61B'},{n:'RIVER',c:'#F4F4F0',s:'#D9202E',t:'#D9202E'}],PX=90,PY=470,PW=900,PH=860,MID=PY+PH/2;
function pitch(){for(let i=0;i<10;i++){x.fillStyle=i%2?'#1F7A41':'#1B6E3A';x.fillRect(PX,PY+i*PH/10,PW,PH/10)}x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=6;x.strokeRect(PX,PY,PW,PH);x.beginPath();x.moveTo(PX,MID);x.lineTo(PX+PW,MID);x.stroke();x.beginPath();x.arc(540,MID,120,0,7);x.stroke();for(const s of[0,1]){const y=s?PY+PH-130:PY;x.strokeRect(540-250,y,500,130);x.strokeRect(540-120,s?PY+PH-50:PY,240,50)}}
function ball(X,Y,r,a){x.save();x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(X+10,Y+r*.9,r,r*.35,0,0,7);x.fill();x.translate(X,Y);x.fillStyle='#fff';x.beginPath();x.arc(0,0,r,0,7);x.fill();x.save();x.clip();x.rotate(a);x.fillStyle='#14211C';const P=(u,v,q)=>{x.beginPath();for(let k=0;k<5;k++)x.lineTo(u+q*Math.cos(k*1.2566),v+q*Math.sin(k*1.2566));x.fill()};P(0,0,r*.36);for(let k=0;k<5;k++)P(r*.86*Math.cos(k*1.2566+.63),r*.86*Math.sin(k*1.2566+.63),r*.3);x.restore();x.strokeStyle='#14211C';x.lineWidth=3;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.restore()}
const gapY=g=>MID-Math.max(-1,Math.min(1,g/142))*(PH/2-75),wob=t=>540+230*Math.sin(t*1.25)+90*Math.sin(t*2.9+1);
window.VIDEO={bg:'rgba(30,70,190,.34)',get foot(){return 'Ordinal XI rating gap · half-year average · to '+D.asof},raw(t){
 const r0=D.key[0][0],run=t>=r0,w=weekAt(t),[p,q,e]=stepAt(D.steps,w),fin=t>=D.end,now=D.now&&t>=D.now,G=D.reigns.filter(r=>r[1]<=w+.5),L=G.length?G[G.length-1][0]:0,ch=Math.max(0,G.length-1);
 const at=s=>{const v=weekAt(s),[a,b,k]=stepAt(D.steps,v);return s<r0?MID+(PH/2-120)*Math.sin(s*3.6):lerp(MID+(PH/2-120)*Math.sin(r0*3.6),gapY(lerp(a[1],b[1],k)),ez3((s-r0)/.5))};
 pitch();
 // the half of the club on top lights up; top half is River's, bottom half is Boca's
 [[1,PY],[0,MID]].forEach(([s,y])=>{const hot=run&&L===s;x.save();x.globalAlpha*=run?(hot?.92:.28):.8;x.fillStyle=C[s].c;x.fillRect(PX+3,y+3,PW-6,PH/2-6);x.fillStyle=C[s].s;if(s)for(let k=0;k<1;k++){x.beginPath();x.moveTo(PX+3,y+PH/2-130);x.lineTo(PX+PW-3,y+30);x.lineTo(PX+PW-3,y+130);x.lineTo(PX+3,y+PH/2-30);x.fill()}else x.fillRect(PX+3,y+PH/4-118,PW-6,236);x.restore();
  T(C[s].n,540,y+PH/4+74,210,s?(hot||!run?'#111':'#fff'):(hot||!run?'#0B2A70':'#fff'),'center',0,800,run&&!hot?.55:1)});
 x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=6;x.strokeRect(PX,PY,PW,PH);x.beginPath();x.moveTo(PX,MID);x.lineTo(PX+PW,MID);x.stroke();
 if(!(now&&t>D.now+.4)){for(let k=16;k>0;k--){const s=Math.max(0,t-k*.035);x.fillStyle=`rgba(255,225,77,${.05+.5*(1-k/16)})`;x.beginPath();x.arc(wob(s),at(s),44*(1-k/20),0,7);x.fill()}}ball(wob(t),at(t),54,t*5);
 if(now)[[1,PY],[0,MID]].forEach(([s,y])=>pop(t-D.now-.3-s*.1,874,y+PH/4,()=>{RR(776,y+PH/4-72,196,150,24,'#07130F');T(aNr(D.rate[s]),874,y+PH/4+14,80,'#fff','center',0,176);T('rating today',874,y+PH/4+54,28,K.mut,'center',600)}));
 if(!run){T('BOCA OR RIVER?',540,290,150,'#fff','center',0,912);T('50 YEARS. 30+ LEAD CHANGES',540,430,120,K.hot,'center',0,912)}
 else if(fin){T('WHO TURNS IT NEXT?',540,280,130,'#fff','center',0,912);T('KNOW A BOCA FAN?',540,415,130,K.hot,'center',0,912)}
 else{T(now?'ON TOP TODAY':'ON TOP',84,250,56,'#fff');T(C[L].n,84,400,150,K.gold,'left',0,430);T(String(now?D.asof.slice(-4):day(w).getUTCFullYear()),996,400,200,K.hot,'right')}
 if(run&&!fin){const cd=D.cards.some(c=>t>=c[0]&&t<c[0]+3.2);if(!cd)T('LEAD CHANGES',540,1440,56,K.ink,'right');const last=ch?D.key&&G[G.length-1][1]:0,f=ch&&w-last<12?1.18:1;if(!cd){x.save();x.translate(640,1420);x.scale(f,f);RR(-72,-62,144,112,22,K.hot);T(String(ch),0,36,100,'#0b1a14','center');x.restore()}const S=D.steps[D.steps.length-1][0],X=v=>84+912*(v-51)/(S-51);x.fillStyle=K.line;x.fillRect(84,1346,912,16);for(const[l,a,b]of G){x.fillStyle=l?C[1].s:C[0].s;x.fillRect(X(a),1346,Math.max(2,X(Math.min(b+1,w))-X(a)),16)}}
 if(fin)pop(t-D.end-.3,540,1440,()=>{RR(190,1380,700,112,56,K.hot);T('SEND THEM THIS',540,1464,84,'#0b1a14','center',0,620)});
 if(!now)slimCard(t,1385)}};
