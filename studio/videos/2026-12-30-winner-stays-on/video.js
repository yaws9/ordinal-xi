// Champion on top, challenger below; the higher best-week rating keeps the top half.
const CC={'FC Barcelona':['#1A3E8C','#FFD23F','BARCELONA'],'Bayern München':['#C8102E','#ffffff','BAYERN'],'Manchester United':['#E0301E','#FFE14D','MAN UNITED'],'Real Madrid':['#F4F2EA','#2B2A6B','REAL MADRID'],'Juventus FC':['#151515','#ffffff','JUVENTUS'],'Liverpool':['#A80F1C','#ffffff','LIVERPOOL'],'Arsenal FC':['#D3202F','#ffffff','ARSENAL'],'Manchester City':['#7CC0F2','#0B2A4A','MAN CITY']},T0=3.2,R=3.05,nr=v=>Math.round(v).toLocaleString('en-US'),ez=e=>{e=cl(e);return e*e*(3-2*e)};
function half(tm,y,h,show,a=1,dx=0){const[n,v,yr]=D.teams[tm],[c,q,s]=CC[n];x.save();x.globalAlpha*=a;x.translate(dx,0);x.fillStyle=c;x.fillRect(0,y,1080,h);T(s,60,y+h*.45,140,q,'left',0,h>500?960:900);T('IN '+yr,60,y+h*.45+90,70,q);T(show?nr(v):'?',1020,y+h-50,show?200:230,q,'right');x.restore()}
window.VIDEO={bg:'rgba(200,150,40,.28)',foot:'Best weekly Ordinal XI rating of each club, Dec 1976 to 14 Dec 2026',raw(t){
 const k=Math.floor((t-T0)/R),u=t-T0-k*R;
 if(t<T0){T('GREATEST TEAM SINCE 1976',540,300,110,'#fff','center',0,912);T('WINNER STAYS ON',540,430,140,K.hot,'center',0,912);half(0,480,450,true);x.fillStyle='#10241C';x.fillRect(0,942,1080,450);T('WHO CAN BEAT THEM?',540,1210,120,'#fff','center',0,912);return}
 if(k>=D.rounds.length){const v=t-T0-R*D.rounds.length,h=lerp(450,912,ez(v/.6));T('NOBODY BEATS',540,300,120,'#fff','center',0,912);T('MAN CITY 2024',540,430,150,K.hot,'center',0,912);x.fillStyle='#7CC0F2';x.fillRect(0,480,1080,h);if(v<.35)half(7,480,450,true);else{pop(v-.35,540,900,()=>T('MAN CITY',540,900,260,'#0B2A4A','center',0,960));T('2,137',540,1270,330,'#0B2A4A','center')}if(v>1.6)pop(v-1.6,540,1480,()=>{RR(170,1425,740,120,60,K.hot);T('WHO BEATS THIS CITY?',540,1510,76,'#0b1a14','center',0,680)});return}
 const[a,b,w]=D.rounds[k],rev=u>1.6,mv=w?ez((u-2.35)/.55):0;
 T('WINNER STAYS ON',84,300,100,'#fff','left',0,620);T(`ROUND ${k+1} OF 7`,84,390,70,K.hot);T('best rating ever',996,390,42,K.ink,'right',600);
 half(a,480-mv*0,450,true,rev&&w?1-.75*cl((u-1.6)/.4):1);
 half(b,942-462*mv,450,rev,rev&&!w?1-.75*cl((u-1.6)/.4):1,1080*(1-out(u/.4)));
 if(w&&mv>0){x.fillStyle='#07130F';x.fillRect(0,942,1080,450*mv>0?450:0);half(b,942-462*mv,450,true)}
 if(mv===0){x.fillStyle='#07130F';x.beginPath();x.arc(540,936,72,0,7);x.fill();T('VS',540,968,84,K.hot,'center')}
 if(rev&&mv<.3)pop(u-1.6,540,w?1310:850,()=>{const Y=w?1270:808;RR(60,Y,330,96,48,K.hot);T(k===5?'BY 0.4!':w?'NEW WINNER':'STAYS ON',225,Y+70,60,'#0b1a14','center',0,300)});
 if(rev&&u<1.72){x.fillStyle=`rgba(255,255,255,${.6*(1-(u-1.6)/.12)})`;x.fillRect(0,480,1080,912)}
}};
