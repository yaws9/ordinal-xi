// A map of London. The land takes the colour of the club with the highest rating of the time; the colour spreads from its ground.
const CC=[['#C8102E','#fff'],['#0B3FB8','#fff'],['#F1F3F8','#132257'],['#7A263A','#F3D459'],['#3E8FE0','#fff'],['#1B458F','#fff'],['#ddd','#111'],['#D4021D','#fff'],['#E30613','#fff'],['#2A3B6B','#fff']],
NN=['ARSENAL','CHELSEA','TOTTENHAM','WEST HAM','QPR','PALACE','FULHAM','CHARLTON','BRENTFORD','MILLWALL'],
// longitude, latitude of each ground (West Ham: Upton Park until 2016, then Stratford)
PO=[[-.1084,51.5549],[-.191,51.4817],[-.0665,51.6035],[.0394,51.5319],[-.2321,51.5093],[-.0855,51.3983],[-.2217,51.475],[.0364,51.4865],[-.302,51.488],[-.0509,51.4859]],
TH=[[-.36,51.47],[-.327,51.452],[-.303,51.462],[-.287,51.482],[-.262,51.472],[-.25,51.486],[-.231,51.489],[-.222,51.471],[-.205,51.464],[-.186,51.463],[-.172,51.482],[-.13,51.485],[-.122,51.502],[-.108,51.509],[-.085,51.507],[-.062,51.502],[-.04,51.508],[-.027,51.497],[-.012,51.484],[-.001,51.496],[.004,51.507],[.014,51.495],[.04,51.496],[.066,51.494],[.11,51.512]],
MX=l=>(l+.34)/.425*1080,MY=b=>1400-(b-51.376)*3700,nr=v=>Math.round(v).toLocaleString('en-US'),ez=e=>{e=cl(e);return e*e*(3-2*e)};
// film time -> week: short reigns get more time than long ones
const KEY=[[3.4,51],[6.3,86],[8.4,374],[10.15,518],[10.65,531],[12.6,567],[13.0,614],[16.7,1515],[18.9,1897],[21.6,2190],[23.2,2266],[24.1,2444],Object.defineProperty([25.8,0],1,{get:()=>D.steps[D.steps.length-1][0]})],
WK=t=>{let i=0;while(i<KEY.length-2&&KEY[i+1][0]<=t)i++;const[a,b]=KEY[i],[c,d]=KEY[i+1];return lerp(b,d,cl((t-a)/(c-a)))},TW=w=>{let i=0;while(i<KEY.length-2&&KEY[i+1][1]<=w)i++;const[a,b]=KEY[i],[c,d]=KEY[i+1];return lerp(a,c,cl((w-b)/(d-b)))};
function crown(X,Y,s,c){x.fillStyle=c;x.beginPath();x.moveTo(X-s,Y+s*.7);x.lineTo(X-s*1.1,Y-s*.5);x.lineTo(X-s*.5,Y+s*.05);x.lineTo(X,Y-s*.8);x.lineTo(X+s*.5,Y+s*.05);x.lineTo(X+s*1.1,Y-s*.5);x.lineTo(X+s,Y+s*.7);x.closePath();x.fill()}
window.VIDEO={bg:'rgba(90,60,200,.35)',get foot(){return 'Highest Ordinal XI rating at the time · half-year average · to '+D.asof},raw(t){
 const w=WK(t),on=t>=3.4,end=t>24.1,G=D.reigns;let k=0;while(k<G.length-1&&G[k+1][1]<=w)k++;const L=G[k][0],P=k?G[k-1][0]:-1,age=t-TW(G[k][1]);
 let i=0;while(i<D.steps.length-2&&D.steps[i+1][0]<=w)i++;const A=D.steps[i],B=D.steps[i+1],e=cl((w-A[0])/(B[0]-A[0])),v=NN.map((_,j)=>lerp(A[j+1],B[j+1],e)),mx=Math.max(...v);
 const pos=j=>{const p=j===3&&w>2118?[-.0166,51.5386]:PO[j];return[MX(p[0]),MY(p[1])]};
 x.save();x.beginPath();x.rect(0,440,1080,960);x.clip();x.fillStyle=on&&P>=0?CC[P][0]:'#1B3A2E';x.fillRect(0,440,1080,960);
 if(on){const[X,Y]=pos(L);x.fillStyle=CC[L][0];x.beginPath();x.arc(X,Y,1500*ez(age/.55)+1,0,7);x.fill()}
 x.fillStyle='rgba(0,0,0,.10)';for(let q=0;q<1080;q+=90)x.fillRect(q,440,2,960);for(let q=440;q<1400;q+=90)x.fillRect(0,q,1080,2);
 const river=(c,l)=>{x.strokeStyle=c;x.lineWidth=l;x.lineJoin=x.lineCap='round';x.beginPath();TH.forEach((p,n)=>{const X=MX(p[0]),Y=MY(p[1]);if(!n)return x.moveTo(X,Y);const q=TH[n-1];x.quadraticCurveTo(MX(q[0]),MY(q[1]),(X+MX(q[0]))/2,(Y+MY(q[1]))/2)});x.stroke()};river('rgba(7,19,15,.55)',44);river('#8FC7EE',32);
 [6,7,8,9,5,4,3,2,1,0].filter(j=>!on||j!==L).concat(on?[L]:[]).forEach(j=>{const[X,Y]=pos(j),r=on?(j===L?lerp(60,96,ez(age/.4)):22+44*Math.exp((v[j]-mx)/70)):44+6*Math.sin(t*4+j);x.fillStyle='rgba(7,19,15,.45)';x.beginPath();x.arc(X,Y+5,r+9,0,7);x.fill();x.fillStyle=on&&j===L?CC[j][1]:'#fff';x.beginPath();x.arc(X,Y,r+6,0,7);x.fill();x.fillStyle=CC[j][0];x.beginPath();x.arc(X,Y,r,0,7);x.fill();
  if(on&&j===L)crown(X,Y,46,CC[j][1]);else if(!on)T('?',X,Y+22,60,CC[j][1],'center')});
 if(on){const[X,Y]=pos(L),up=Y>640;x.font='110px Anton';const W=x.measureText(NN[L]).width+50,nx=Math.max(W/2+30,Math.min(1050-W/2,X)),by=up?Y-250:Y+118;RR(nx-W/2,by,W,132,20,CC[L][1]);T(NN[L],nx,by+108,110,CC[L][0],'center')}
 x.restore();
 if(!on){T('ONE CITY. SO MANY CLUBS.',540,280,120,'#fff','center',0,912);T('WHO RULES LONDON?',540,415,130,K.hot,'center',0,912)}
 else if(end){T('RIGHT NOW',540,270,110,'#fff','center');pop(t-24.6,540,360,()=>T('IT’S ARSENAL',540,412,140,K.hot,'center',0,912))}
 else{T('LONDON IS RULED BY',84,250,56,'#fff','left',0,520);T(NN[L],84,392,126,K.gold,'left',0,540);T(String(day(w).getUTCFullYear()),996,392,190,K.hot,'right')}
 if(on&&t<27){const X=u=>84+912*(u-51)/2608;x.fillStyle=K.line;x.fillRect(84,1424,912,34);for(const[l,a,b]of G){if(a>w)break;x.fillStyle=CC[l][0];x.fillRect(X(a),1424,Math.max(3,X(Math.min(b+1,w))-X(a)),34)}T('1976',84,1510,42,K.mut);T('2026',996,1510,42,K.mut,'right');T('the reigns so far',540,1508,38,K.ink,'center',600)}
 if(t>=27)pop(t-27,540,1480,()=>{RR(150,1424,780,112,56,K.hot);T('WHO RULES IT NEXT?',540,1508,80,'#0b1a14','center')});
}};
