// One colour per club, one beat per year; the list at the end is there for whoever missed his year.
const CC={'Liverpool':['#A80F1C','#fff','LIVERPOOL'],'Everton':['#14408F','#fff','EVERTON'],'Arsenal FC':['#E3263A','#fff','ARSENAL'],'Manchester United':['#C81E12','#FFE14D','MAN UNITED'],'Chelsea':['#0B3FB8','#fff','CHELSEA'],'FC Barcelona':['#1A3E8C','#FFD23F','BARCELONA']},T0=3.3,P=.55;
window.VIDEO={bg:'rgba(40,110,80,.45)',foot:'Most weeks as the world’s No.1 in our rating that year · data to 2012',raw(t){
 const Y=D.years,k=Math.floor((t-T0)/P);
 if(t<T0){const c=['#A80F1C','#C81E12','#0B3FB8','#1A3E8C'][Math.floor(t/.82)%4];x.fillStyle=c;x.fillRect(0,480,1080,920);T('WHAT YEAR',540,300,140,'#fff','center',0,912);T('WERE YOU BORN?',540,440,140,K.hot,'center',0,912);T('19??',540,1080,480,'#fff','center',0,960);T('Find the best club in the world that year',540,1290,48,'#fff','center',700,960);return}
 if(k>=Y.length){const v=t-T0-P*Y.length;T('WHICH CLUB',540,280,130,'#fff','center',0,912);T('DID YOU GET?',540,410,140,K.hot,'center',0,912);D.eras.forEach(([a,b,n],i)=>{const e=eo(v-.05-i*.07,.3),[c,q,s]=CC[n],y=450+i*106;x.save();x.globalAlpha*=e;x.translate((1-e)*160,0);RR(84,y,912,96,18,c);T(a===b?String(a):a+'–'+b,120,y+72,64,q);T(s,960,y+72,68,q,'right');x.restore()});if(v>3.2)pop(v-3.2,540,1480,()=>{RR(190,1425,700,120,60,K.hot);T('COMMENT YOUR YEAR',540,1510,78,'#0b1a14','center',0,640)});return}
 const[y,n]=Y[k],[c,q,s]=CC[n],u=t-T0-k*P,nw=!k||Y[k-1][1]!==n;let r=1;while(k-r>=0&&Y[k-r][1]===n)r++;
 T('BORN IN',540,330,170,'#fff','center');x.fillStyle=c;x.fillRect(0,480,1080,920);if(nw&&u<.14){x.fillStyle=`rgba(255,255,255,${.55*(1-u/.14)})`;x.fillRect(0,480,1080,920)}
 const z=1+.05*(1-cl(u/.18));x.save();x.translate(540,860);x.scale(z,z);T(String(y),0,120,470,'#fff','center',0,980);x.restore();T('THE BEST CLUB IN THE WORLD WAS',540,1110,64,q,'center',0,880);T(s,540,1310,200,q,'center',0,960);
 if(r>1)T(r+' YEARS IN A ROW',540,1376,48,q,'center');
 x.fillStyle='rgba(247,243,232,.25)';x.fillRect(84,1440,912,10);x.fillStyle=K.hot;x.fillRect(84,1440,912*(k+cl(u/P))/Y.length,10);T('1977',84,1500,40,K.mut);T('2012',996,1500,40,K.mut,'right')}};
