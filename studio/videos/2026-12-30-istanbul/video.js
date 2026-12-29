// The club with the highest rating of the time takes over the screen; the strip below keeps the reigns.
const CC=[['#0B1F5C','#FFED00'],['#A90432','#FDB912'],['#F4F4F4','#111111']],NN=['FENERBAHÇE','GALATASARAY','BEŞİKTAŞ'],T0=3.2,T1=23.2,ez=e=>{e=cl(e);return e*e*(3-2*e)},nr=v=>Math.round(v).toLocaleString('en-US');
function crown(X,Y,s,c){x.fillStyle=c;x.beginPath();x.moveTo(X-s,Y+s*.7);x.lineTo(X-s*1.1,Y-s*.5);x.lineTo(X-s*.5,Y+s*.05);x.lineTo(X,Y-s*.8);x.lineTo(X+s*.5,Y+s*.05);x.lineTo(X+s*1.1,Y-s*.5);x.lineTo(X+s,Y+s*.7);x.closePath();x.fill()}
window.VIDEO={bg:'rgba(90,60,200,.35)',foot:'Highest Ordinal XI rating at the time · half-year average · now: 29 Dec 2026',raw(t){
 const w=lerp(51,2659,cl((t-T0)/(T1-T0))),S=D.steps;let i=0;while(i<S.length-2&&S[i+1][0]<=w)i++;const e=cl((w-S[i][0])/(S[i+1][0]-S[i][0])),v=[1,2,3].map(j=>lerp(S[i][j],S[i+1][j],e)),q=v.map(z=>Math.exp((z-Math.max(...v))/16)),sum=q.reduce((a,b)=>a+b),k=ez((t-T0+.2)/.8),h=q.map(z=>lerp(1/3,.15+.55*z/sum,k)),rg=D.reigns.find(r=>w<=r[2]+.99)||D.reigns[D.reigns.length-1],L=rg[0],age=(w-rg[1])/(1608*0+2608/(T1-T0)),end=t>T1+.4;
 if(t<T0-.2){T('ONE CITY. THREE CLUBS.',540,300,120,'#fff','center',0,912);T('WHO RULES ISTANBUL?',540,430,130,K.hot,'center',0,912)}
 else if(end){T('RIGHT NOW',540,290,120,'#fff','center');pop(t-T1-.5,540,390,()=>T('IT’S GALATASARAY',540,436,146,K.hot,'center',0,912))}
 else{T(String(day(w).getUTCFullYear()),996,370,200,K.hot,'right');T('ISTANBUL IS RULED BY',84,246,58,'#fff','left',0,480);T(NN[L],84,390,118,K.gold,'left',0,470)}
 let y=480;for(let j=0;j<3;j++){const H=880*h[j],[c,p]=CC[j],on=t>T0&&j===L,m=y+H/2,z=Math.min(150,H*.5);x.fillStyle=c;x.fillRect(0,y,1080,H+1);if(on&&age<.12&&!end&&rg[2]-rg[1]>40){x.fillStyle=`rgba(255,255,255,${.6*(1-age/.12)})`;x.fillRect(0,y,1080,H)}
  if(on){crown(120,y+76,44,p);if(H>300)T('RULER',190,y+100,64,p)}T(NN[j],60,m+z*.36+(on?30:0),z,p,'left',0,t>T0?530:900);if(t>T0)T(nr(v[j]),1020,m+Math.min(190,H*.55)*.36+(on?30:0),Math.min(190,H*.55),p,'right',0,370);y+=H}
 if(t>T0-.2){const X=u=>84+912*(u-51)/2608;x.fillStyle=K.line;x.fillRect(84,1386,912,34);for(const[l,a,b]of D.reigns){if(a>w)break;x.fillStyle=CC[l][0]==='#0B1F5C'?'#2447C9':CC[l][0];x.fillRect(X(a),1386,X(Math.min(b+1,w))-X(a),34)}if(!(t>26.8)){T('1976',84,1470,40,K.mut);T('the reigns so far',540,1470,40,K.ink,'center',600);T('2026',996,1470,40,K.mut,'right')}}
 if(t>26.8)pop(t-26.8,540,1500,()=>{RR(190,1446,700,110,55,K.hot);T('WHICH CITY NEXT?',540,1528,78,'#0b1a14','center')});
}};
