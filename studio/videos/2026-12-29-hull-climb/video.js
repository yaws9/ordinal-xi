// A tower of league places; the camera follows Hull. Times (s) of the beats, matched to the narrator:
const B={fall:3.4,up:8.3,shot:10.6,now:13.0,leeds:17.0,odds:19.4,win:23.8,ask:27.0},ez=e=>{e=cl(e);return e*e*(3-2*e)},AM='#F5A12D';
const PLY=k=>k*120,CHY=k=>2660+k*120;
const POS=[[0,PLY(9)],[B.fall,PLY(9)],[B.fall+1.5,CHY(21)],[B.up,CHY(21)],[B.up+1.8,CHY(6)],[B.shot,CHY(6)],[B.shot+1,PLY(20)],[B.now,PLY(20)],[B.now+1.3,PLY(9)],[99,PLY(9)]];
const wy=t=>{let i=0;while(POS[i+1][0]<t)i++;const[a,p]=POS[i],[b,q]=POS[i+1];return lerp(p,q,ez((t-a)/(b-a)))};
function ballAt(X,Y,r,c,s,tc){x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=26;x.shadowOffsetY=10;x.fillStyle=c;x.beginPath();x.arc(X,Y,r,0,7);x.fill();x.restore();const g=x.createRadialGradient(X-r*.4,Y-r*.5,0,X-r*.4,Y-r*.5,r*1.6);g.addColorStop(0,'rgba(255,255,255,.45)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,7);x.fill();T(s,X,Y+r*.24,r*.66,tc,'center')}
function rung(y,k,name,pts,o){if(y<330||y>1500)return;RR(84,y-50,650,100,16,o.bg||'rgba(247,243,232,.1)');T(String(k),146,y+24,64,o.k||K.mut,'center');if(name)T(name,206,y+19,50,o.c||'#fff','left',800,400);if(pts!==undefined)T(String(pts),710,y+25,66,o.p||K.gold,'right')}
window.VIDEO={bg:'rgba(200,120,20,.32)',foot:'League table and our model, 29 Dec 2026',raw(t){
 const w=wy(t),cam=w-880-ez((t-B.leeds+.3)/.8)*190,S=y=>y-cam,hop=ez((t-B.win-.5)/.8);
 // the track
 x.fillStyle='rgba(247,243,232,.1)';x.beginPath();x.roundRect(868,S(60),24,CHY(24)+110,12);x.fill();
 // Premier League
 for(const[k,n,p]of D.table){let y=S(PLY(k)),o={},kk=k,pp=p;const h=n==='Hull City',L=n==='Leeds';
  if(hop>0&&k>=6&&k<9){y=S(lerp(PLY(k),PLY(k+1),hop));if(hop>.5)kk=k+1}
  if(h){y=S(lerp(PLY(9),PLY(6),hop));if(hop>.5){kk=6;pp=28}}
  if(h&&(t<B.fall+.2||t>B.now+1))o={bg:AM,k:'#1a1204',c:'#1a1204',p:'#1a1204'};else if(L&&t>B.leeds)o={bg:'#F4F4F4',k:'#1D428A',c:'#1D428A',p:'#1D428A'};
  const old=t>B.fall+.8&&t<B.now+.2;rung(y,kk,old?'':n,old?undefined:pp,o)}
 const zy=S(2530);if(zy>300&&zy<1500){T('CHAMPIONSHIP',84,zy+34,92,K.hot)}
 for(let k=1;k<=24;k++)rung(S(CHY(k)),k,k===21&&t>B.fall&&t<B.up+1?'Hull City':k===6&&t>B.up+1.2&&t<B.shot+.6?'Hull City':k===22&&t<B.up+1?'relegated':k>22&&t<B.up+1?'relegated':'',undefined,k===21&&t>B.fall+.8&&t<B.up+.3||k===6&&t>B.up+1.6&&t<B.shot+.3?{bg:AM,k:'#1a1204',c:'#1a1204'}:k>21?{bg:'rgba(255,90,78,.28)'}:{});
 const ly=S(CHY(24)+160);if(ly<1560)T('THIRD TIER',84,ly+40,92,K.down);
 const by=S(lerp(w,PLY(6),t>B.win?hop:0)),sq=Math.abs(wy(t+.03)-wy(t-.03));if(sq>14)for(let i=1;i<6;i++){x.globalAlpha=.16-.025*i;x.fillStyle=AM;x.beginPath();x.arc(880,by-(wy(t+.03)-wy(t-.03))*i*.5,92-i*8,0,7);x.fill()}x.globalAlpha=1;
 if(t>B.leeds){const a=eo(u0(t,B.leeds),.5),LY=S(lerp(PLY(6),PLY(7),hop));x.globalAlpha=a;ballAt(lerp(1200,880,a),LY,64,'#F4F4F4','LEE','#1D428A');x.globalAlpha=1}
 ballAt(880,by+(t<B.fall?Math.sin(t*4)*8:0),92,AM,'HULL','#1a1204');
 // top and bottom shade
 let g=x.createLinearGradient(0,0,0,560);g.addColorStop(0,'#0c1a13');g.addColorStop(.8,'#0c1a13');g.addColorStop(1,'rgba(12,26,19,0)');x.fillStyle=g;x.fillRect(0,0,1080,560);
 g=x.createLinearGradient(0,1330,0,1500);g.addColorStop(0,'rgba(7,15,11,0)');g.addColorStop(1,'#070f0b');x.fillStyle=g;x.fillRect(0,1330,1080,590);
 const H=[[0,'HULL CITY ARE 9TH','How did that happen?'],[B.fall+.3,'MAY 2025','Safe on goal difference'],[B.up,'MAY 2026','Promoted in the 95th minute'],[B.now,'NOW: 9TH','Unbeaten at home: 3 wins, 6 draws'],[B.leeds,'TONIGHT','Hull v Leeds'],[B.odds,'OUR MODEL','Chance to win tonight (draw: 29%)'],[B.win,'IF HULL WIN','28 points, above Leeds, at least 6th'],[B.ask,'DO YOU BELIEVE?','Tell us below']];
 let i=0;H.forEach((h,k)=>{if(t>=h[0])i=k});const u=t-H[i][0];const hd=()=>{T(H[i][1],540,330,170,i===6||i===7?K.hot:'#fff','center',0,912);T(H[i][2],540,412,52,AM,'center',800,912)};i?pop(u,540,300,hd,.25):hd();
 if(t>B.odds&&t<B.win){RR(60,1150,960,360,30,'#070f0b');[['HULL',24,AM,'#1a1204',.5],['LEEDS',46,'#F4F4F4','#1D428A',1]].forEach(([n,v,c,tc,d],j)=>{const a=eo(t-B.odds-d,.6),Y=1180+j*166;x.save();x.globalAlpha=cl(a*3);RR(84,Y,912,146,22,'#13241b');RR(84,Y,Math.max(330,912*v/50)*lerp(.4,1,a),146,22,c);T(n,120,Y+106,88,tc);T(v+'%',Math.max(330,912*v/50)*lerp(.4,1,a)+64,Y+112,104,tc,'right',0,150+j*200);x.restore()})}
}};
function u0(t,a){return Math.max(0,t-a)}
