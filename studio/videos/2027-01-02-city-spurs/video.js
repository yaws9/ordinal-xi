// Every match is a ball: it flies into the goal of the side that won and stays there. Draws stay on the halfway line.
const SK='#6CABDD',NV='#132257',ez=e=>{e=cl(e);return e*e*(3-2*e)};
const TM_=k=>k<9?9.5+k*.3:14.1+(k-9)*.335; // film time of match k
function pitch(){for(let i=0;i<8;i++){x.fillStyle=i%2?'#1E7A43':'#23874B';x.fillRect(0,470+i*115,1080,116)}x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=6;x.beginPath();x.moveTo(0,930);x.lineTo(1080,930);x.stroke();x.beginPath();x.arc(540,930,130,0,7);x.stroke()}
function net(y,c,q){RR(100,y,880,250,16,c);x.strokeStyle=q;x.globalAlpha=.22;x.lineWidth=2;for(let a=130;a<980;a+=40){x.beginPath();x.moveTo(a,y);x.lineTo(a,y+250);x.stroke()}for(let b=y+30;b<y+250;b+=40){x.beginPath();x.moveTo(100,b);x.lineTo(980,b);x.stroke()}x.globalAlpha=1;x.lineWidth=12;x.strokeStyle='#fff';x.strokeRect(100,y,880,250)}
function ball(X,Y,r,a=0){x.save();x.translate(X,Y);x.rotate(a);x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(4,7,r,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,0,r,0,7);x.fill();x.lineWidth=3;x.strokeStyle='#111';x.stroke();x.fillStyle='#111';x.beginPath();for(let i=0;i<5;i++){const q=i*1.2566-1.57;x.lineTo(Math.cos(q)*r*.42,Math.sin(q)*r*.42)}x.fill();for(let i=0;i<5;i++){const q=i*1.2566-1.57;x.beginPath();x.moveTo(Math.cos(q)*r*.42,Math.sin(q)*r*.42);x.lineTo(Math.cos(q)*r,Math.sin(q)*r);x.stroke()}x.restore()}
window.VIDEO={bg:'rgba(60,130,220,.4)',foot:'League and Champions League, 2016 to 2026 · favourite by our model',raw(t){
 const M=D.m;
 if(t<5.1){const g=t>=3.6;x.fillStyle=SK;x.fillRect(0,470,1080,920);x.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<6;i++)x.fillRect(i*200,470,100,920);T('GUARDIOLA’S MAN CITY',540,290,124,'#fff','center',0,912);T('HAD A PROBLEM',540,420,130,K.hot,'center',0,912);
  if(!g){const b=1+.04*Math.sin(t*6);ball(540,930,270*b,t*.8);RR(340,830,400,220,30,NV);T('WHO?',540,1002,160,'#fff','center')}
  else pop(t-3.6,540,930,()=>{RR(60,700,960,460,40,'#F4F6FB');T('TOTTENHAM',540,1010,250,NV,'center',0,880)},.3);return}
 if(t<9.4){const u=t-5.1,n=M.filter(m=>m[5]>.5).length;T(M.length+' MATCHES',540,270,130,'#fff','center');T('CITY WERE FAVOURITES IN '+n,540,390,104,K.hot,'center',0,912);T('Premier League and Champions League, 2016 to 2026',540,450,36,K.ink,'center',600);
  M.forEach((m,i)=>{const X=165+(i%5)*187.5,Y=570+Math.floor(i/5)*180,a=cl((u-.1-i*.05)/.2),fv=m[5]>.5,b=cl((u-1.7-i*.06)/.2);if(!a)return;x.save();x.globalAlpha=a;x.fillStyle=b>0&&fv?SK:b>0?'#F4F6FB':'rgba(247,243,232,.2)';x.beginPath();x.arc(X,Y,74,0,7);x.fill();T(m[0],X,Y+16,46,b>0?(fv?'#fff':NV):'#fff','center');x.restore()});
  if(u>1.7){RR(84,1450,40,40,20,SK);T('City favourites',140,1484,40,K.ink,'left',600);RR(560,1450,40,40,20,'#F4F6FB');T('Not favourites',616,1484,40,K.ink,'left',600)}return}
 let c=0,s=0,d=0,cur=-1;pitch();net(470,'#EDF1F8',NV);net(1140,SK,'#fff');
 M.forEach((m,i)=>{const u=(t-TM_(i))/.3;if(u<0)return;cur=i;const w=m[4],j=w>0?c++:w<0?s++:d++,X=w?160+(j%9)*95:330+j*140,Y=w>0?1330:w<0?665:930,e=ez(u),Y0=930;if(u<1||w||1)ball(lerp(540,X,e),lerp(Y0,Y,e),lerp(60,w?42:38,e),u*3)});
 T('SPURS',130,590,96,NV);T('MAN CITY',130,1258,96,'#fff');
 const fl=(n,X,Y,col)=>T(String(n),X,Y,150,col,'right');const land=cur>=0&&t<TM_(cur)+.25?M[cur][4]:0;fl(s-(land<0),950,614,NV);fl(c-(land>0),950,1282,'#fff');
 if(t<18.5&&cur>=0){const m=M[cur],h=m[1]==='H',sc=h?`CITY ${m[2]} - ${m[3]} SPURS`:`SPURS ${m[3]} - ${m[2]} CITY`;T(m[0],84,412,176,K.hot);T('MATCH '+(cur+1),996,270,70,K.mut,'right');T(sc,996,400,96,'#fff','right',0,520)}
 else if(t<21){T('GUARDIOLA’S CITY v SPURS',540,270,84,'#fff','center',0,912);pop(t-18.55,540,370,()=>T('9 WINS EACH',540,428,150,K.hot,'center',0,912))}
 else{T('NEXT: SUNDAY, 3 JANUARY',540,270,96,'#fff','center',0,912);T('MAN CITY v TOTTENHAM',540,412,124,K.hot,'center',0,912)}
 if(t<9.6||t>=24)pop(t-24,540,1480,()=>{RR(190,1424,700,112,56,K.hot);T('WHO WINS IT?',540,1508,84,'#0b1a14','center')});else T(d+(d===1?' DRAW':' DRAWS'),540,1490,60,K.ink,'center');
}};
