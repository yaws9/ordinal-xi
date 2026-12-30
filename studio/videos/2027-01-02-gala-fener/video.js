// Tug of war: the border follows the rating gap through fifty years. 14 s.
const ez=e=>{e=cl(e);return e*e*(3-2*e)},nr=v=>Math.round(v).toLocaleString('en-US'),yr=w=>day(w).getUTCFullYear();
function send(v,s){pop(v,540,1450,()=>{RR(110,1420,860,120,60,K.hot);T(s,540,1508,84,'#0b1a14','center',0,780)})}
function at2(S,w){let i=0;while(i<S.length-2&&S[i+1][0]<=w)i++;const e=cl((w-S[i][0])/(S[i+1][0]-S[i][0]));return S[i].map((v,k)=>lerp(v,S[i+1][k],e))}
const T0=1.9,T1=7.2,A=['#FDB912','#A90432'],B=['#0B1F5C','#FFED00'];
window.VIDEO={bg:'rgba(90,60,200,.4)',get foot(){return 'Ordinal XI rating, Dec 1976 to '+D.asof},raw(t){
 const S=D.steps,w=lerp(S[0][0],S[S.length-1][0],cl((t-T0)/(T1-T0))),g=at2(S,w)[1],res=t>=7.3,now=t>=9.4;
 let s=t<T0?.5+.05*Math.sin(t*6):.5+Math.max(-.36,Math.min(.36,g/420))*ez((t-T0)/.4);if(res)s=lerp(s,D.pct[0]/100,ez((t-7.3)/.35));if(now)s=lerp(D.pct[0]/100,.62,ez((t-9.4)/.35));
 const X=1080*s;x.fillStyle=A[0];x.fillRect(0,470,X,910);x.fillStyle=B[0];x.fillRect(X,470,1080-X,910);
 const side=(n,cx,wd,c,big)=>{if(wd<400&&!res){x.save();x.translate(cx+30,925);x.rotate(-Math.PI/2);T(n,0,0,Math.min(120,wd*.7),c,'center',0,840);x.restore()}else T(n,cx,big?700:960,130,c,'center',0,wd-50)};
 side('GALATASARAY',X/2,X,A[1],res);side('FENERBAHÇE',(X+1080)/2,1080-X,B[1],res);
 // the rope and its knot
 if(!res){x.strokeStyle='#E8D3A0';x.lineWidth=20;x.beginPath();for(let i=0;i<=54;i++){const px=i*20;x[i?'lineTo':'moveTo'](px,1210+Math.sin(px*.03+t*14)*5)}x.stroke();x.strokeStyle='rgba(90,60,20,.55)';x.lineWidth=4;for(let px=-20;px<1080;px+=26){x.beginPath();x.moveTo(px,1220);x.lineTo(px+16,1200);x.stroke()}x.fillStyle='#D9252B';x.beginPath();x.moveTo(X-34,1180);x.lineTo(X+34,1180);x.lineTo(X,1310);x.closePath();x.fill()}
 x.fillStyle='#07130F';x.fillRect(X-6,470,12,910);
 if(t<T0){T('WHO’S BEEN',540,290,140,'#fff','center',0,912);T('ON TOP LONGER?',540,430,140,K.hot,'center',0,912)}
 else if(!res){T('WHO’S ON TOP?',84,400,110,'#fff','left',0,470);T(String(yr(w)),996,400,190,K.hot,'right')}
 else if(!now){T('50 YEARS LATER',540,290,110,'#fff','center');pop(t-7.4,540,390,()=>T('FENERBAHÇE',540,418,140,K.hot,'center',0,912));for(const[i,cx,c]of[[0,X/2,A[1]],[1,(X+1080)/2,B[1]]])pop(t-7.3,cx,1000,()=>T(D.pct[i]+'%',cx,1010,i?280:200,c,'center',0,i?540:420));T('of the weeks',(X+1080)/2,1100,50,B[1],'center',600);T('of the weeks',X/2,1100,50,A[1],'center',600)}
 else{T('BUT RIGHT NOW?',540,290,110,'#fff','center');pop(t-10,540,390,()=>T('GALATASARAY',540,430,150,K.hot,'center',0,912));for(const[i,cx,c]of[[0,X/2,A[1]],[1,(X+1080)/2,B[1]]])pop(t-9.6,cx,1000,()=>{T(nr(D.now[i]),cx,1010,i?170:240,c,'center',0,i?350:600);T('rating today',cx,1100,46,c,'center',600)})}
 send(t-11.9,'SEND THIS TO YOUR RIVAL')}};
