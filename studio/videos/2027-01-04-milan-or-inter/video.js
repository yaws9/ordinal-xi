// One stadium seen from above: the seats change colour with the rating gap of the two clubs that share it.
const MI={n:'MILAN',c:'#E0202E',t:'#fff'},IN={n:'INTER',c:'#2B7BEA',t:'#fff'},CX=540,CY=790,SEATS=[];
for(let r=0;r<8;r++){const a=300+r*24,b=196+r*19,n=Math.round(52+r*5);for(let i=0;i<n;i++){const g=(i+.5*(r%2))/n*Math.PI*2;if([0,.5,1,1.5].some(q=>Math.abs(((g/Math.PI-q+3)%2)-1)<.018))continue;SEATS.push([CX+a*Math.cos(g),CY+b*Math.sin(g),Math.abs(Math.atan2(Math.sin(g),-Math.cos(g)))/Math.PI,(i*7+r*13)%17])}}
function card2(t,Y,hold=3.1){const c=D.cards.filter(c=>t>=c[0]).pop();if(c===D.cards[0])hold=1.6;if(!c||t>c[0]+hold)return;const u=t-c[0],o=1-cl((u-hold+.3)/.3);x.save();x.globalAlpha*=o;pop(u,540,Y+80,()=>{RR(84,Y,912,158,28,'#07130F');x.strokeStyle=K.hot;x.lineWidth=5;x.beginPath();x.roundRect(84,Y,912,158,28);x.stroke();T(c[1],540,Y+92,82,K.hot,'center',0,850);T(c[2],540,Y+138,36,'#fff','center',600,850)},.25);x.restore()}
window.VIDEO={bg:'rgba(120,30,90,.38)',get foot(){return 'Ordinal XI rating · leader by half-year average · to '+D.asof},raw(t){
 const w=weekAt(t),run=t>=D.key[0][0],[p,q,e]=stepAt(D.steps,w),g=lerp(p[1],q[1],e),fin=t>=D.end,G=D.reigns.filter(r=>r[1]<=w+.5),L=G.length?G[G.length-1][0]:0;
 const s=run?.5+Math.max(-.36,Math.min(.36,(g/330+(g>0?.05:-.05)*cl(Math.abs(g)/6))))*ez3((t-D.key[0][0])/.5):.5+.1*Math.sin(t*3.2);
 // the bowl
 x.save();x.fillStyle='#0C1512';x.beginPath();x.ellipse(CX,CY,492,352,0,0,7);x.fill();x.strokeStyle='rgba(247,243,232,.28)';x.lineWidth=5;x.stroke();
 for(const[X,Y,d,k]of SEATS){const m=d<s,b=.72+.28*Math.sin(t*5+k*1.3);x.globalAlpha=b;x.fillStyle=m?MI.c:IN.c;x.beginPath();x.arc(X,Y,8.6,0,7);x.fill()}x.globalAlpha=1;
 x.fillStyle='#2F8B4B';x.beginPath();x.roundRect(CX-196,CY-124,392,248,8);x.fill();x.fillStyle='#2A7F44';for(let i=0;i<4;i++)x.fillRect(CX-196+i*98,CY-124,49,248);
 x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=4;x.strokeRect(CX-184,CY-112,368,224);x.beginPath();x.moveTo(CX,CY-112);x.lineTo(CX,CY+112);x.stroke();x.beginPath();x.arc(CX,CY,44,0,7);x.stroke();for(const k of[-1,1])x.strokeRect(k<0?CX-184:CX+132,CY-58,52,116);x.restore();
 if(run&&!fin){RR(CX-150,CY-84,300,168,24,'rgba(7,19,15,.82)');T(String(D.now&&t>=D.now?2026:day(w).getUTCFullYear()),CX,CY+62,166,K.hot,'center')}else if(!run)T('?',CX,CY+84,230,'#fff','center');
 // plates
 [[MI,84,0],[IN,552,1]].forEach(([S,X,i])=>{const on=run&&L===i;x.save();if(run&&!on)x.globalAlpha=.42;RR(X,1172,444,104,20,S.c);x.restore();const now=D.now&&t>=D.now;T(S.n,now?X+28:X+222,1250,74,'#fff',now?'left':'center');if(now)T(aNr(D.rate[i]),X+416,1250,74,'#fff','right');if(on){x.strokeStyle='#fff';x.lineWidth=6;x.beginPath();x.roundRect(X,1172,444,104,20);x.stroke()}});
 // reigns so far
 const N=D.steps[D.steps.length-1][0],PX=v=>84+912*(v-51)/(N-51);x.fillStyle=K.line;x.fillRect(84,1300,912,30);if(run)for(const[l,a,b]of G){x.fillStyle=l?IN.c:MI.c;x.fillRect(PX(a),1300,Math.max(2,PX(Math.min(b+1,w))-PX(a)),30)}
 T('1976',84,1370,36,K.mut);T('2026',996,1370,36,K.mut,'right');T('who was on top',540,1370,32,K.ink,'center',600);
 if(!run){T('WHO RULES MILAN?',540,290,140,'#fff','center',0,912);T('ONE CITY · ONE STADIUM',540,412,92,K.hot,'center',0,912)}
 else if(fin){T('KNOW A MILAN FAN?',540,290,130,'#fff','center',0,912);T('SEND THEM THIS',540,420,120,K.hot,'center',0,912)}
 else{T(D.now&&t>=D.now?'ON TOP TODAY':'ON TOP IN THE CITY',540,250,54,'#fff','center');const r=G[G.length-1];T([MI,IN][L].n,540,412,176,L?'#6FAEFF':'#FF5A62','center')}
 card2(t,1384);
 if(fin)pop(t-D.end-.3,540,1480,()=>{RR(190,1424,700,104,52,K.hot);T('OR AN INTER FAN',540,1502,74,'#0b1a14','center',0,640)})}};
