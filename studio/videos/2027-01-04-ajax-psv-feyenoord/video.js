// Three towers as high as the ratings; the crown jumps to the highest one.
const NM=['AJAX','PSV','FEYENOORD'],CO=['#FFFFFF','#E8202C','#8C98A4'],BW=288,BX=i=>84+i*312,BASE=1200;
function tower(i,Y){const X=BX(i),H=BASE-Y;x.save();x.beginPath();x.roundRect(X,Y,BW,H,[24,24,0,0]);x.clip();
 if(i===0){x.fillStyle='#F6F6F2';x.fillRect(X,Y,BW,H);x.fillStyle='#D2122E';x.fillRect(X+84,Y,120,H)}
 else if(i===1){for(let k=0;k<7;k++){x.fillStyle=k%2?'#F6F6F2':'#E8202C';x.fillRect(X+k*BW/7,Y,BW/7+1,H)}}
 else{x.fillStyle='#D2122E';x.fillRect(X,Y,BW/2,H);x.fillStyle='#F6F6F2';x.fillRect(X+BW/2,Y,BW/2,H);x.fillStyle='#111';x.fillRect(X,BASE-110,BW,110)}x.restore()}
function crown(X,Y,s){x.save();x.translate(X,Y);x.scale(s,s);x.fillStyle=K.hot;x.strokeStyle='#07130F';x.lineWidth=6;x.beginPath();x.moveTo(-70,0);x.lineTo(-82,-78);x.lineTo(-38,-40);x.lineTo(0,-98);x.lineTo(38,-40);x.lineTo(82,-78);x.lineTo(70,0);x.closePath();x.fill();x.stroke();x.restore()}
function card2(t,Y,hold=3.2){const c=D.cards.filter(c=>t>=c[0]).pop();if(c===D.cards[0])hold=1.6;if(!c||t>c[0]+hold)return;const u=t-c[0],o=1-cl((u-hold+.3)/.3);x.save();x.globalAlpha*=o;pop(u,540,Y+80,()=>{RR(84,Y,912,150,28,'#07130F');x.strokeStyle=K.hot;x.lineWidth=5;x.beginPath();x.roundRect(84,Y,912,150,28);x.stroke();T(c[1],540,Y+88,80,K.hot,'center',0,850);T(c[2],540,Y+132,35,'#fff','center',600,850)},.25);x.restore()}
window.VIDEO={bg:'rgba(200,90,20,.34)',get foot(){return 'Ordinal XI rating · on top = half-year average · to '+D.asof},raw(t){
 const run=t>=D.key[0][0],w=weekAt(t),[p,q,e]=stepAt(D.steps,w),v=[1,2,3].map(j=>lerp(p[j],q[j],e)),fin=t>=D.end,now=D.now&&t>=D.now,G=D.reigns.filter(r=>r[1]<=w+.5),L=G.length?G[G.length-1][0]:0;
 // the axis follows the three clubs, so that the order can always be read
 const mx=Math.max(...v),h=v.map((z,i)=>run?Math.max(150,590-(mx-z)*2.1):420+60*Math.sin(t*3.4+i*2.1)),k=run?ez3((t-D.key[0][0])/.5):1,Y=h.map((z,i)=>BASE-(run?lerp(420+60*Math.sin(D.key[0][0]*3.4+i*2.1),z,k):z));
 [0,1,2].forEach(i=>{tower(i,Y[i]);RR(BX(i),BASE,BW,84,0,'#07130F');T(NM[i],BX(i)+BW/2,BASE+64,66,'#fff','center',0,BW-24);if(run){RR(BX(i)+44,Y[i]+24,200,78,18,'rgba(7,19,15,.88)');T(aNr(now?D.rate[i]:v[i]),BX(i)+BW/2,Y[i]+84,58,'#fff','center')}});
 if(!run)crown(540,570+14*Math.sin(t*5),1.1);else{// the crown jumps when the lead changes; the jump is timed in weeks, so it also shows in fast stretches
  const r=G[G.length-1],o=G.length>1?G[G.length-2][0]:r[0],j=cl((w-r[1]+.5)/8),jj=j>=1||o===r[0]?1:ez3(j),X=lerp(BX(o)+BW/2,BX(L)+BW/2,jj);crown(X,lerp(Y[o],Y[L],jj)-12-70*Math.sin(Math.PI*jj)*(o===r[0]?0:1),1)}
 const N=D.steps[D.steps.length-1][0],PX=z=>84+912*(z-51)/(N-51);x.fillStyle=K.line;x.fillRect(84,1306,912,28);if(run)for(const[l,a,b]of G){x.fillStyle=CO[l];x.fillRect(PX(a),1306,Math.max(2,PX(Math.min(b+1,w))-PX(a)),28)}
 T('1976',84,1370,34,K.mut);T('2026',996,1370,34,K.mut,'right');[0,1,2].forEach(i=>{const X=330+i*150;x.fillStyle=CO[i];x.beginPath();x.arc(X,1359,11,0,7);x.fill();T(['Ajax','PSV','Feyenoord'][i],X+20,1369,28,K.ink,'left',600)});
 if(!run){T('AJAX, PSV OR FEYENOORD?',540,280,110,'#fff','center',0,912);T('ONE CROWN, 50 YEARS',540,410,110,K.hot,'center',0,912)}
 else if(fin){T('KNOW A FEYENOORD FAN?',540,280,110,'#fff','center',0,912);T('SEND THEM THIS',540,410,120,K.hot,'center',0,912)}
 else{T(now?'ON TOP TODAY':'ON TOP',84,250,56,'#fff');T(NM[L],84,400,140,K.gold,'left',0,480);T(String(now?2026:day(w).getUTCFullYear()),996,400,200,K.hot,'right')}
 card2(t,1396)}};
