// A stadium scoreboard with one number missing; three seconds to answer, then the digits stop.
const QS=[3.4,8.8,14.4,20.2,25.6],RE=[7.0,12.4,18.0,23.8,29.4],EN=31.0,ez=e=>{e=cl(e);return e*e*(3-2*e)};
// which side is hidden: 0 home, 1 away, 2 both
const HI=[1,1,1,1,0],LED='#FFC23C';
function board(Y,H){x.fillStyle='#23302B';x.fillRect(250,Y-90,26,90);x.fillRect(804,Y-90,26,90);RR(48,Y,984,H,34,'#2E3D37');RR(66,Y+18,948,H-36,22,'#0A0F0D')}
function grid(Y,H){x.save();x.beginPath();x.roundRect(66,Y+18,948,H-36,22);x.clip();x.fillStyle='rgba(10,15,13,.34)';for(let q=66;q<1016;q+=9)x.fillRect(q,Y,2.5,H);for(let q=Y;q<Y+H;q+=9)x.fillRect(66,q,948,2.5);x.restore()}
window.VIDEO={bg:'rgba(40,90,220,.4)',foot:'Final scores from the Ordinal XI match archive',raw(t){
 for(const s of[0,1]){const X=s?1080:0,g=x.createLinearGradient(X,150,540,1300);g.addColorStop(0,'rgba(255,255,230,.30)');g.addColorStop(1,'rgba(255,255,230,0)');x.fillStyle=g;x.beginPath();x.moveTo(X,150);x.lineTo(s?300:780,1400);x.lineTo(s?760:320,1400);x.fill()}
 const Q=D.q;
 if(t<QS[0]){T('5 FAMOUS SCORES',540,330,140,'#fff','center',0,912);T('CAN YOU FINISH THEM?',540,470,118,K.hot,'center',0,912);board(600,700);T('8',330,1130,440,LED,'center');T('-',540,1080,240,LED,'center');T('?',760,1130,Math.round(440+16*Math.sin(t*7)),'#fff','center');grid(600,700);return}
 if(t>=EN){const u=t-EN;T('HOW MANY DID YOU GET?',540,330,120,K.hot,'center',0,912);board(420,980);Q.forEach((q,i)=>{const a=eo(u-i*.09,.3),y=560+i*178;x.save();x.globalAlpha*=a;T(q.h,420,y+36,62,'#fff','right',0,330);T(q.s[0]+' - '+q.s[1],540,y+44,92,LED,'center',0,220);T(q.a,660,y+36,62,'#fff','left',0,330);T(q.l+' · '+q.y,540,y+92,30,K.mut,'center',600);x.restore()});pop(u-.5,540,1490,()=>{RR(190,1432,700,104,52,K.hot);T('5 OUT OF 5?',540,1510,78,'#0b1a14','center')});return}
 let k=0;while(k<4&&t>=QS[k+1])k++;const q=Q[k],u=t-QS[k],r=t-RE[k],rev=r>=0,h=HI[k],c=cl(1-(t-QS[k]-1.1)/(RE[k]-QS[k]-1.1));
 T(`${k+1} OF 5`,84,270,84,K.mut);T(k===4?'THE HARD ONE':'FINISH THE SCORE',996,270,84,K.hot,'right',0,620);T(q.l+' · '+q.y,540,372,64,'#fff','center',0,912);
 board(460,860);const hid=j=>h===2||j===h;
 for(const j of[0,1]){const y=490+j*404,n=j?q.a:q.h,sp=!rev&&hid(j),hot=hid(j)&&rev;if(hot){x.fillStyle=`rgba(255,194,60,${.16+.5*cl(1-r/.35)})`;x.fillRect(66,y-6+j*8,948,398)}T(n,110,y+230,130,hot?'#fff':'#EDE7D3','left',0,q.s[0]>9?500:560);
  const tx=sp?(u<.9?'?':String(Math.floor(t*14)%10)):String(q.s[j]);if(sp&&u>=.9){x.save();x.globalAlpha=.28;f(330);x.fillStyle=LED;x.textAlign='center';x.fillText(tx,850,y+316);x.restore();T('?',850,y+300,300,'#fff','center')}else if(sp)T('?',850,y+300,300,'#fff','center');else if(hot)pop(r,850,y+190,()=>T(tx,850,y+316,330,K.hot,'center',0,285),.25);else T(tx,850,y+316,330,LED,'center',0,320)}
 x.fillStyle='#2E3D37';x.fillRect(66,884,948,12);grid(460,860);
 if(!rev){RR(84,1370,912,46,23,'rgba(247,243,232,.14)');RR(84,1370,912*c,46,23,c<.34?K.down:K.hot);T('YOUR ANSWER?',540,1500,72,'#fff','center')}
 else pop(r-.05,540,1450,()=>T(`${q.h} ${q.s[0]} - ${q.s[1]} ${q.a}`,540,1480,96,'#fff','center',0,912),.25);
}};
