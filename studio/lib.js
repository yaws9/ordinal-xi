// Drawing library for Ordinal XI short videos (1080x1920 canvas). A video file sets window.VIDEO.
// VIDEO={bg:'rgba(..)', tag:'TOP LINE', foot:'source line', scenes:[u=>{...}, ...]}: one scene per spoken line,
// u = seconds since that line began. Every number drawn must be in the script's "facts" (make.py checks it).
const cv=document.getElementById('c'),x=cv.getContext('2d',{alpha:false});
const K={bg:'#07130F',ink:'#F7F3E8',gold:'#E9C46A',hot:'#FFE14D',up:'#3DDC84',down:'#FF5A4E',mut:'rgba(247,243,232,.66)',line:'rgba(247,243,232,.14)'};
let D,TM;const drawn=new Set();
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),out=t=>1-Math.pow(1-cl(t),4),lerp=(a,b,t)=>a+(b-a)*t;
const col={'Liverpool':'#D3222F','Manchester United':'#E0321F','Arsenal FC':'#EF3340','Chelsea':'#2A5BD7','Manchester City':'#79B8EA','FC Barcelona':'#A6224E','Real Madrid':'#F2EFE6','Bayern München':'#DC1636','Juventus FC':'#CFCFCF','Milan':'#C4162A','Inter':'#2467C9','Everton':'#2F55B8','PSG':'#30509E','Leeds United':'#FFD84A','Nottingham Forest':'#CF2030','Ajax':'#D2122E','Atlético Madrid':'#D0342C','Tottenham Hotspur':'#D8DEEA','Galatasaray':'#F6A21B','Fenerbahçe':'#FFE14D'};
const nm=n=>({'Arsenal FC':'Arsenal','FC Barcelona':'Barcelona','Bayern München':'Bayern Munich','Juventus FC':'Juventus','Olympiakos Piraeus':'Olympiacos','Olympique Lyon':'Lyon','Bfc Dynamo':'BFC Dynamo',"Borussia M'gladbach":'Gladbach','Queens Park Rangers':'QPR','West Bromwich Albion':'West Brom','Brighton & Hove Albion':'Brighton','Bodø / Glimt':'Bodø/Glimt','Wolverhampton Wanderers':'Wolves','Union Saint-Gilloise':'Union SG'}[n]||n);
const f=(s,w)=>x.font=w?`${w} ${s}px InterX`:`${s}px Anton`;
function T(s,X,Y,size,c=K.ink,al='left',w=0,max=0,op=1){x.save();x.globalAlpha*=op;x.fillStyle=c;x.textAlign=al;x.textBaseline='alphabetic';f(size,w);if(max){while(x.measureText(s).width>max&&size>14)f(--size,w)}if(op>.6&&x.globalAlpha>.6)drawn.add(String(s));x.fillText(s,X,Y);const W=x.measureText(s).width;x.restore();return W}
function RR(X,Y,W,H,r,c){x.fillStyle=c;x.beginPath();x.roundRect(X,Y,Math.max(W,1),H,r);x.fill()}
function bg(){const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#0E2A20');g.addColorStop(.55,K.bg);g.addColorStop(1,'#050D0A');x.globalAlpha=1;x.fillStyle=g;x.fillRect(0,0,1080,1920)}
function foot(s='Club Elo since 1976 · data to 14 Dec 2026'){T('ORDINALXI.COM',84,1592,34,K.gold);T(s,84,1636,27,K.mut,'left',600)}
const day=w=>new Date(Date.UTC(1975,11,29)+w*6048e5),wk=s=>Math.round((Date.parse(s)-Date.UTC(1975,11,29))/6048e5);
const at=(h,w)=>{let a=0,b=h.length-1;while(a<b){const m=(a+b+1)>>1;h[m][0]<=w?a=m:b=m-1}return h[a][1]};
const lt=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)>140};
function curve(h,w0,w1,w,bx,lo,hi,c,lw=9){const X=v=>bx[0]+(v-w0)/(w1-w0)*bx[2],Y=v=>bx[1]+bx[3]-(v-lo)/(hi-lo)*bx[3];
 x.save();x.strokeStyle=c;x.lineWidth=lw;x.lineJoin='round';x.lineCap='round';x.beginPath();let s=0;for(const[a,b]of h){if(a<w0||a>w)continue;s++?x.lineTo(X(a),Y(b)):x.moveTo(X(a),Y(b))}x.lineTo(X(w),Y(at(h,w)));x.stroke();x.restore();return[X(w),Y(at(h,w)),X,Y]}
function face(X,Y,R,m){x.save();x.translate(X,Y);const g=x.createRadialGradient(-R*.3,-R*.4,R*.1,0,0,R);g.addColorStop(0,'#fff');g.addColorStop(1,m>0?'#FFE9A0':'#C9D6E6');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();x.lineWidth=R*.05;x.strokeStyle='#0b1a14';x.stroke();
 x.fillStyle='#0b1a14';for(const s of[-1,1]){x.beginPath();x.ellipse(s*R*.34,-R*.14,R*.1,R*(m>.6?.05:.14),0,0,7);x.fill();x.lineWidth=R*.075;x.lineCap='round';x.beginPath();x.moveTo(s*R*.2,-R*(.42-m*-.04)+ (m<0?R*.02:0)-(m<0?R*.12*-m:0));x.lineTo(s*R*.52,-R*.42+(m<0?R*.13*-m:-R*.03));x.stroke()}
 x.lineWidth=R*.085;x.beginPath();x.moveTo(-R*.4,R*.36-m*R*.1);x.quadraticCurveTo(0,R*.36+m*R*.5,R*.4,R*.36-m*R*.1);if(m>.45){x.closePath();x.fill()}x.stroke();
 if(m<-.45){x.fillStyle='#5BB8F0';x.beginPath();x.ellipse(R*.4,R*.18,R*.08,R*.15,0,0,7);x.fill()}x.restore()}
const eo=(u,d=.5)=>out(u/d),num=(a,b,u,d=.9)=>Math.round(lerp(a,b,out(u/d)));
function back(c){bg();const g=x.createRadialGradient(540,760,60,540,760,980);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,1080,1920)}
function pop(u,cx,cy,fn,d=.35){const a=cl(u/d),s=a<=0?0:lerp(1.35,1,out(a));if(a<=0)return;x.save();x.globalAlpha*=cl(a*2);x.translate(cx,cy);x.scale(s,s);x.translate(-cx,-cy);fn();x.restore()}
function table(rows,Y,u,hi,c){rows.forEach((r,i)=>{const a=eo(u-i*.12,.4),y=Y+i*142,h=r[1]===hi;x.save();x.globalAlpha*=a;x.translate((1-a)*120,0);RR(84,y,912,124,20,h?c:'rgba(247,243,232,.08)');T(String(r[0]),160,y+86,66,h?'#fff':K.mut,'center');T(r[1],236,y+80,54,'#fff','left',800,520);T(String(r[2]),962,y+88,74,h?'#fff':K.gold,'right');x.restore()});T('points',962,Y-18,28,K.mut,'right',600)}
function dots(n,u,c,Y=440){for(let i=0;i<100;i++){const X=138+(i%10)*89.5,y=Y+Math.floor(i/10)*66,on=i<n,a=cl((u-.25-i*.011)/.18);x.globalAlpha=1;x.fillStyle=on&&a>0?c:'rgba(247,243,232,.15)';x.beginPath();x.arc(X,y,on&&a>0?lerp(34,27,a):25,0,7);x.fill()}x.globalAlpha=1}
function three(rows,u,tag){T(tag,540,470,52,K.ink,'center');rows.forEach((r,i)=>{const a=eo(u-r[4],.45),y=530+i*250;x.save();x.globalAlpha*=.25+.75*a;RR(84,y,912,220,26,'rgba(247,243,232,.07)');RR(84,y,912*(.3+.7*a)*r[2]/r[5],220,26,r[3]);T(r[0],126,y+142,92,'#fff');T(num(r[6],r[1],u-r[4])+'%',954,y+158,136,'#fff','right');x.restore()})}
function odds(a,u,L,q){pop(u,540,560,()=>{T(L[0],540,560,L[2]||96,'#fff','center',0,900);T(L[1],540,660,58,K.mut,'center')});const w=912,p=eo(u-.4,.8);let X=84;const C=a.map((v,i)=>[v,L[3][i],['WIN','DRAW','LOSE'][i]]);for(const[v,c,s]of C){const W=w*v/100*p;RR(X,760,Math.max(W-8,1),190,18,c);if(p>.7){T(v+'%',X+W/2-4,874,v<15?56:84,'#fff','center');T(s,X+W/2-4,1008,36,K.ink,'center')}X+=W}pop(u-q,540,1200,()=>{RR(150,1110,780,150,75,K.hot);T('YOUR CALL?',540,1218,96,'#0b1a14','center')})}
function cup(X,Y,s){x.save();x.translate(X,Y);x.scale(s,s);x.strokeStyle='#C99A35';x.lineWidth=34;for(const k of[-1,1]){x.beginPath();x.ellipse(k*165,-90,80,100,0,0,7);x.stroke()}const g=x.createLinearGradient(-180,0,180,0);g.addColorStop(0,'#B98524');g.addColorStop(.35,'#FFE9A0');g.addColorStop(1,'#B07C1E');x.fillStyle=g;x.beginPath();x.moveTo(-180,-230);x.lineTo(180,-230);x.bezierCurveTo(180,40,80,110,34,130);x.lineTo(34,210);x.lineTo(-34,210);x.lineTo(-34,130);x.bezierCurveTo(-80,110,-180,40,-180,-230);x.fill();x.beginPath();x.roundRect(-130,205,260,64,14);x.fill();x.restore()}
function words(L,t){const[s,d,txt]=L,w=txt.split(' '),len=w.map(q=>q.replace(/[^\w%]/g,'').length+2+(/[.,?!]$/.test(q)?3:0)),tot=len.reduce((a,b)=>a+b,0);let c=0;const st=len.map(l=>{const q=s+d*c/tot;c+=l;return q});const G=[];let g=[];w.forEach((q,i)=>{g.push(i);if(g.map(j=>w[j]).join(' ').length>17||/[.?!]$/.test(q)){G.push(g);g=[]}});if(g.length)G.push(g);let k=0;G.forEach((q,i)=>{if(t>=st[q[0]]-.05)k=i});const q=G[k];x.save();f(64,800);const W=q.map(i=>x.measureText(w[i]).width),sp=18,all=W.reduce((a,b)=>a+b,0)+sp*(q.length-1);const z=Math.min(1,900/all);x.translate(540,1452);x.scale(z,z);let X=-all/2;q.forEach((i,j)=>{x.lineJoin='round';x.lineWidth=14;x.strokeStyle='rgba(5,13,10,.9)';x.textAlign='left';x.strokeText(w[i],X,0);x.fillStyle=t>=st[i]-.03?K.hot:'#fff';x.fillText(w[i],X,0);X+=W[j]+sp});x.restore()}

// One club's rating line. D holds the curves that make.py puts in data.json: D['Club name']=[[week,elo],...]
function clubLine(name,u,w0,w1,d,o={}){const h=D[name],bx=o.box||[84,560,880,700],A=o.from??w0,B=o.to??w1,lo=o.lo??1400,hi=o.hi??2100,w=lerp(w0,w1,cl(u/d)),[X,Y,fx,fy]=curve(h,A,B,w,bx,lo,hi,o.color||'#FF4B38',12);x.fillStyle='#fff';x.beginPath();x.arc(X,Y,20,0,7);x.fill();return{X,Y,fx,fy,week:w,elo:at(h,w),year:day(w).getUTCFullYear()}}
// The profile grid shows only y 240-1680 of the first frame: the opening starts 96 px lower and then glides to its place.
const cover=t=>{const e=cl((t-1.1)/.4);return 96*(1-e*e*(3-2*e))};
// The address; for the last 2.6 seconds a reason to follow (30 Dec-1 Jan: 4,371 viewers, 19 profile visits, 4 followers).
function brand(t){const u=t-(TM.dur-2.6);if(u<0||window.VIDEO.noFollow)return T('ORDINALXI.COM',84,1592,34,K.gold);pop(u,384,1582,()=>{RR(84,1558,600,50,25,K.gold);T('FOLLOW: YOUR CLUB COULD BE NEXT',384,1597,38,'#0b1a14','center',0,560)})}
window.draw=t=>{const V=window.VIDEO,L=TM.lines;let i=0;L.forEach((l,k)=>{if(t>=l[0]-.14)i=k});back(V.bg);if(V.raw){x.save();x.translate(0,cover(t));V.raw(t);x.restore();brand(t);T(V.foot,84,1634,26,K.mut,'left',600);return}const u=t-(L[i][0]-.14)+(i?0:.75);x.save();const z=1+Math.min(u,6)*.004;x.translate(540,860);x.scale(z,z);x.translate(-540,-860);V.scenes[i](u);x.restore();if(i&&u<.13){x.fillStyle=`rgba(247,243,232,${.5*(1-u/.13)})`;x.fillRect(0,0,1080,1920)}
 T(V.tag,84,300,42,K.gold);RR(84,322,912*cl(t/TM.dur),6,3,K.hot);words(L[i],t);brand(t);T(V.foot,84,1634,26,K.mut,'left',600)};
window.shot=t=>{draw(t);return cv.toDataURL('image/jpeg',.92)};
window.ready=(async()=>{D=await(await fetch('out/data.json')).json();TM=await(await fetch('out/timing.json')).json();await Promise.all(['80px Anton','600 30px InterX','800 30px InterX'].map(q=>document.fonts.load(q,'Aşğ1')))})();

// ---- Long films told in acts (videos/acts.py lays out the time). D.key=[[second,week],...], D.cards=[[second,big,small],...]
const ez3=e=>{e=cl(e);return e*e*(3-2*e)},aNr=v=>Math.round(v).toLocaleString('en-US');
// the last week shows the year of the data, not of the Monday on which that week began (28 Dec 2026)
const yearOn=w=>D.asof&&w>D.steps[D.steps.length-1][0]-.5?+D.asof.slice(-4):day(w).getUTCFullYear();
function weekAt(t){const Q=D.key;if(t<=Q[0][0])return Q[0][1];let i=0;while(i<Q.length-2&&Q[i+1][0]<=t)i++;return lerp(Q[i][1],Q[i+1][1],cl((t-Q[i][0])/(Q[i+1][0]-Q[i][0])))}
function stepAt(S,w){let a=0,b=S.length-2;while(a<b){const m=(a+b+1)>>1;S[m][0]<=w?a=m:b=m-1}return[S[a],S[a+1],cl((w-S[a][0])/(S[a+1][0]-S[a][0]))]}
function actCard(t,Y,hold=2.9){const c=D.cards.filter(c=>t>=c[0]).pop();if(!c||t>c[0]+hold)return;const u=t-c[0],o=1-cl((u-hold+.3)/.3);x.save();x.globalAlpha*=o;pop(u,540,Y+110,()=>{RR(84,Y,912,220,34,'#07130F');x.strokeStyle=K.hot;x.lineWidth=6;x.beginPath();x.roundRect(84,Y,912,220,34);x.stroke();T(c[1],540,Y+(/Ç/.test(c[1])?104:118),/Ç/.test(c[1])?100:118,K.hot,'center',0,850);T(c[2],540,Y+(/Ç/.test(c[1])?190:182),46,'#fff','center',600,850)},.25);x.restore()}
// Two rivals: the border follows the rating gap, below it both rating curves and the reigns so far.
function duelFilm(t,o){const[A,B]=o.sides,w=weekAt(t),run=t>=D.key[0][0],[p,q,e]=stepAt(D.steps,w),g=lerp(p[1],q[1],e),fin=t>=D.end,G=D.reigns.filter(r=>r[1]<=w+1),L=G.length?G[G.length-1][0]:0;
 const s=run?.5+Math.max(-.33,Math.min(.33,g/o.scale))*ez3((t-D.key[0][0])/.5):.5+.05*Math.sin(t*4),X=1080*s,Y=470,H=560;
 x.fillStyle=A.c;x.fillRect(0,Y,X,H);x.fillStyle=B.c;x.fillRect(X,Y,1080-X,H);x.fillStyle='#07130F';x.fillRect(X-6,Y,12,H);
 for(const[S,cx,wd]of[[A,X/2,X],[B,(X+1080)/2,1080-X]]){if(wd<330&&!(D.now&&t>=D.now)){x.save();x.translate(cx+28,Y+150);x.rotate(-Math.PI/2);T(S.n,0,0,Math.min(100,wd*.5),S.t,'center',0,264);x.restore()}else T(S.n,cx,Y+190,150,S.t,'center',0,wd-60)}
 if(D.now&&t>=D.now)[[A,X/2,X,D.rate[0]],[B,(X+1080)/2,1080-X,D.rate[1]]].forEach(([S,cx,wd,v])=>pop(t-D.now-.2,cx,Y+350,()=>{T(aNr(v),cx,Y+400,200,S.t,'center',0,wd-70);T('rating today',cx,Y+470,42,S.t,'center',600)}));
 // curves
 const x0=84,ww=912,y0=1070,hh=250,lo=o.lo,hi=o.hi,PX=v=>x0+ww*(v-51)/(D.steps[D.steps.length-1][0]-51),PY=v=>y0+hh-hh*(v-lo)/(hi-lo);RR(60,1050,960,350,24,'rgba(247,243,232,.06)');
 if(run)for(const[i,S]of[[2,A],[3,B]]){x.strokeStyle=S.l;x.lineWidth=6;x.lineJoin='round';x.beginPath();let n=0;for(const r of D.steps){if(r[0]>w)break;n++?x.lineTo(PX(r[0]),PY(r[i])):x.moveTo(PX(r[0]),PY(r[i]))}const v=lerp(p[i],q[i],e);x.lineTo(PX(w),PY(v));x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(PX(w),PY(v),11,0,7);x.fill();x.fillStyle=S.l;x.beginPath();x.arc(PX(w),PY(v),7,0,7);x.fill()}
 x.fillStyle=K.line;x.fillRect(84,1350,912,30);for(const[l,a,b]of G){x.fillStyle=[A,B][l].l;x.fillRect(PX(a),1350,Math.max(3,PX(Math.min(b+1,w))-PX(a)),30)}
 if(!run){T(o.h1,540,290,130,'#fff','center',0,912);T(o.h2,540,430,130,K.hot,'center',0,912)}
 else if(fin){T(o.e1,540,290,120,'#fff','center',0,912);T(o.e2,540,430,130,K.hot,'center',0,912)}
 else{T(t>=(D.now??1e9)?'ON TOP TODAY':'ON TOP',84,260,56,'#fff');T([A,B][L].n,84,410,130,K.gold,'left',0,470);T(String(yearOn(w)),996,410,200,K.hot,'right')}
 actCard(t,775);T('1976',84,1440,38,K.mut);T(D.asof.slice(-4),996,1440,38,K.mut,'right');T('both ratings, and who was on top',540,1440,34,K.ink,'center',600);
 if(fin)pop(t-D.end-.3,540,1500,()=>{RR(190,1462,700,86,43,K.hot);T(o.pill,540,1528,66,'#0b1a14','center',0,640)})}
// Top ten in half-year steps: the rows glide to their new places, then rest. A step = [week, [[club, rating] x12], coach of the first]
function raceFilm(t,o){const run=t>=D.key[0][0],w=weekAt(t),S=D.steps,fin=t>=D.end;let i=0;while(i<S.length-1&&S[i+1][0]<=w+.01)i++;
 const tw=k=>{const Q=D.key;for(let j=0;j<Q.length-1;j++)if(Q[j+1][1]>k||j===Q.length-2){const[a,b]=Q[j],[c,d]=Q[j+1];return d===b?a:lerp(a,c,cl((k-b)/(d-b)))}},t0=tw(S[i][0]),t1=i<S.length-1?tw(S[i+1][0]):t0+1,e=i?ez3((t-t0)/Math.min(.34,Math.max(.12,(t1-t0)*.55))):1,A=S[Math.max(0,i-1)][1],B=S[i][1],pa={},pb={};
 A.forEach(([c,v],r)=>pa[c]=[r,v]);B.forEach(([c,v],r)=>pb[c]=[r,v]);const rows=[...new Set([...Object.keys(pa),...Object.keys(pb)])].map(c=>{const a=pa[c]||[12.5,pb[c][1]],b=pb[c]||[12.5,pa[c][1]];return[c,lerp(a[1],b[1],e),lerp(a[0],b[0],e),b[0]<a[0]]}).sort((a,b)=>(a[3]-b[3])||b[2]-a[2]),mx=lerp(A[0][1],B[0][1],e),lo=mx-(o.span||330),y0=470,rh=92;
 for(let r=0;r<10;r++)T(String(r+1),42,y0+r*rh+66,46,K.mut,'center');
 x.save();x.beginPath();x.rect(0,y0-6,1080,rh*10+4);x.clip();for(const[c,z,r]of rows){if(r>10.2)continue;const n=D.names[c],[bg,k]=o.col[n]||['#3A4B57','#fff'],Y=y0+r*rh,W=Math.max(400,912*Math.min(1,(z-lo)/(mx-lo)));x.save();if(!run)x.globalAlpha=.3;RR(84,Y+5,run?W:912*(1-r*.05),rh-10,16,'#07130F');RR(84,Y+5,run?W:912*(1-r*.05),rh-10,16,bg);if(run){T(o.short[n]||nm(n).toUpperCase(),112,Y+68,60,k,'left',0,W-210);T(aNr(z),84+W-24,Y+66,52,k,'right')}else T('?',112,Y+68,60,k);x.restore()}x.restore();
 if(!run){T(o.h1,540,290,130,'#fff','center',0,912);T(o.h2,540,430,130,K.hot,'center',0,912)}
 else if(fin){T(o.e1,540,290,120,'#fff','center',0,912);T(o.e2,540,430,130,K.hot,'center',0,912)}
 else{const n=D.names[B[0][0]];let j=i;while(j>0&&S[j-1][1][0][0]===B[0][0])j--;const u=t-tw(S[j][0]);T(String(yearOn(w)),996,420,220,K.hot,'right');T('NUMBER ONE',84,250,52,'#fff');pop(j?u+.02:1,300,350,()=>T(o.short[n]||nm(n).toUpperCase(),84,355,108,K.gold,'left',0,440),.25);T(S[i][2],84,420,48,'#fff','left',600,440)}
 if(fin)pop(t-D.end-.3,540,1470,()=>{RR(150,1420,780,110,55,K.hot);T(o.pill,540,1500,78,'#0b1a14','center',0,720)})}
// The slimmer card: 150 px high, for films whose picture needs the room
function slimCard(t,Y,hold=3.2){const c=D.cards.filter(c=>t>=c[0]).pop();if(!c||t>c[0]+hold)return;const u=t-c[0],o=1-cl((u-hold+.3)/.3);x.save();x.globalAlpha*=o;pop(u,540,Y+80,()=>{RR(84,Y,912,150,28,'#07130F');x.strokeStyle=K.hot;x.lineWidth=5;x.beginPath();x.roundRect(84,Y,912,150,28);x.stroke();const q=/[ŞÇ]/.test(c[1]);T(c[1],540,Y+(q?78:88),q?68:80,K.hot,'center',0,850);T(c[2],540,Y+(/[ŞÇ]/.test(c[1])?136:132),35,'#fff','center',600,850)},.25);x.restore()}
