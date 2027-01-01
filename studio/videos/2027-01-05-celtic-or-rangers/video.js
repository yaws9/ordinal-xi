// Fifty years knitted into one scarf: it grows from the needles, every stretch in the colour of the club on top; at the end the camera shows all of it.
const C=[{n:'CELTIC',c:'#0E8F47',s:'#F4F4EC',t:'#fff'},{n:'RANGERS',c:'#1C4FC4',s:'#E03A3A',t:'#fff'}],SX=230,SW=620,TOP=470,LEN=900,Z1=1.55;let PT;
function knit(){if(PT)return PT;const c=document.createElement('canvas');c.width=20;c.height=16;const g=c.getContext('2d');g.lineWidth=5;g.lineCap='round';for(const y of[-16,0,16]){g.strokeStyle='rgba(0,0,0,.20)';g.beginPath();g.moveTo(1,y+1);g.lineTo(10,y+13);g.lineTo(19,y+1);g.stroke();g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(3,y);g.lineTo(10,y+9);g.lineTo(17,y);g.stroke();g.lineWidth=5}return PT=x.createPattern(c,'repeat')}
function wool(X,Y,W,H){x.fillStyle=knit();x.save();x.translate(X,Y);x.fillRect(0,0,W,H);x.restore()}
function sides(X,Y,W,H){const g=x.createLinearGradient(X,0,X+W,0);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(.07,'rgba(0,0,0,0)');g.addColorStop(.93,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.42)');x.fillStyle=g;x.fillRect(X,Y,W,H)}
function fringe(Y,d,c,t){x.lineWidth=9;x.lineCap='round';for(let i=0;i<26;i++){const X=SX+13+i*(SW-26)/25;x.strokeStyle=i%2?c.c:c.s;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+6*Math.sin(t*2+i),Y+d*26,X+9*Math.sin(t*2.3+i*.7),Y+d*52);x.stroke()}}
window.VIDEO={bg:'rgba(70,90,160,.34)',get foot(){return 'Higher Ordinal XI rating · half-year average · to '+D.asof},raw(t){
 const r0=D.key[0][0],run=t>=r0,N=D.steps[D.steps.length-1][0],w=weekAt(t),fin=t>=D.end,now=D.now&&t>=D.now,G=D.reigns.filter(r=>r[1]<=w+.5),L=G.length?G[G.length-1][0]:0;
 if(!run){// the hook: one scarf, two halves
  x.save();x.translate(540,900);x.rotate(-.10+.02*Math.sin(t*2.4));for(const s of[0,1]){const X=s?0:-640;for(let k=0;k<32;k++){const q=X+k*20,y=-190+16*Math.sin(t*3+q*.008);x.fillStyle=C[s].c;x.fillRect(q,y,21,380);x.fillStyle=C[s].s;x.fillRect(q,y+34,21,22);x.fillRect(q,y+324,21,22);x.fillStyle=knit();x.fillRect(q,y,21,380)}T(C[s].n,s?262:-262,62,170,'#fff','center',0,430)}x.restore();
  T('CELTIC OR RANGERS?',540,290,140,'#fff','center',0,912);T('50 YEARS, ONE SCARF',540,430,130,K.hot,'center',0,912);T('THE COLOUR = THE CLUB ON TOP',540,1440,84,'#fff','center',0,912);return}
 const e=D.now?ez3((t-D.now)/1.5):0,z=lerp(Z1,LEN/(N-51),e),edge=Math.min(TOP+(w-51)*z,lerp(1180,TOP+LEN,e)),Y=v=>edge-(w-v)*z;
 x.save();x.beginPath();x.rect(0,TOP-56,1080,1556-TOP+56);x.clip();
 fringe(Y(51),-1,C[0],t);
 for(const[l,a,b]of D.reigns){if(a>w)break;const y=Math.max(Y(a),TOP-70),q=Y(Math.min(b+1,w));if(q<TOP-70)continue;x.fillStyle=C[l].c;x.fillRect(SX,y,SW,q-y+.5)}
 // one thin stripe a year
 for(let y=1977;y<2027;y++){const v=(Date.UTC(y,0,1)-Date.UTC(1975,11,29))/6048e5;if(v>w)break;const q=Y(v);if(q<TOP-70)continue;const l=(D.reigns.find(r=>v<=r[2]+1)||D.reigns[0])[0];x.save();x.globalAlpha*=1-.72*e;x.fillStyle=C[l].s;x.fillRect(SX,q,SW,Math.max(3,8*z));x.restore();if(q>TOP-20&&(y%10===0||(e<.5&&y%5===0)))T(String(y),SX-28,q+18,44,'rgba(247,243,232,.85)','right',0,150)}
 wool(SX,edge-1600,SW,1600);sides(SX,TOP-70,SW,edge-TOP+70);
 if(Y(51)<TOP-56){const g=x.createLinearGradient(0,TOP-56,0,TOP+60);g.addColorStop(0,'rgba(12,32,30,1)');g.addColorStop(1,'rgba(12,32,30,0)');x.fillStyle=g;x.fillRect(SX-4,TOP-56,SW+8,116)}
 if(e<1){// needles and the ball of wool
  x.save();x.globalAlpha*=1-e;const j=10*Math.sin(t*16);x.lineCap='round';for(const s of[-1,1]){x.strokeStyle='#07130F';x.lineWidth=24;x.beginPath();x.moveTo(540-s*400,edge+66+s*j);x.lineTo(540+s*260,edge-4);x.stroke();x.strokeStyle='#E9C46A';x.lineWidth=15;x.stroke();x.fillStyle='#E9C46A';x.beginPath();x.arc(540-s*400,edge+66+s*j,20,0,7);x.fill()}
  const bx=955,by=edge+178;x.strokeStyle=C[L].c;x.lineWidth=9;x.beginPath();x.moveTo(SX+SW-20,edge);x.bezierCurveTo(930,edge+10,860,edge+150,bx,by);x.stroke();x.fillStyle=C[L].c;x.beginPath();x.arc(bx,by,66,0,7);x.fill();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=5;for(let k=0;k<5;k++){x.beginPath();x.ellipse(bx,by,62,14+k*11,t*3+k*.6,0,7);x.stroke()}x.restore()}
 else fringe(edge,1,C[L],t);
 x.restore();
 if(fin){T('WHAT COLOUR IS',540,270,120,'#fff','center',0,912);T('THE NEXT ROW?',540,405,130,K.hot,'center',0,912)}
 else{T(now?'ON TOP TODAY':'ON TOP',84,250,56,'#fff');RR(84,278,26,122,8,C[L].c);T(C[L].n,130,394,136,K.gold,'left',0,430);T(String(now?D.asof.slice(-4):day(w).getUTCFullYear()),996,400,200,K.hot,'right')}
 if(now)for(const s of[0,1])pop(t-D.now-1-s*.15,965,750+s*230,()=>{const y=655+s*230;RR(876,y,180,190,22,C[s].c);T(C[s].n,966,y+58,44,'#fff','center',0,150);T(aNr(D.rate[s]),966,y+146,78,'#fff','center',0,156)});
 if(fin)pop(t-D.end-.4,540,1490,()=>{RR(150,1440,780,104,52,K.hot);T('SEND IT TO GLASGOW',540,1518,74,'#0b1a14','center',0,690)});
 if(!now)slimCard(t,1385)}};
