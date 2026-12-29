// Five split screens; the border shows the share of weeks on top so far, year by year.
const T0=4.3,R=4.8,REV=3.0,N=5,ez=e=>{e=cl(e);return e*e*(3-2*e)};
const CC=[['#D2122E','#fff','#F2F2F2','#C8102E'],['#0E8A4A','#fff','#1B458F','#fff'],['#FDB912','#A90432','#0B1F5C','#FFED00'],['#C4162A','#fff','#1261B5','#fff'],['#F5F2E8','#2A2F6B','#A50044','#FFD23F']],NAME=s=>({'FC Barcelona':'Barcelona'}[s]||s).toUpperCase();
function half(X0,X1,c){x.fillStyle=c;x.fillRect(X0,470,X1-X0,900)}
window.VIDEO={bg:'rgba(90,60,200,.4)',foot:'Weeks with the higher Ordinal XI rating, Dec 1976 to 14 Dec 2026',raw(t){
 const k=Math.floor((t-T0)/R),u=t-T0-k*R;
 if(t<T0){const q=ez((t-1.2)/1.6);for(let i=0;i<N;i++){const Y=790+i*130,s=.5+.07*Math.sin(t*3+i*1.4),[a,,b]=CC[i];x.save();x.beginPath();x.roundRect(84,Y,912,112,22);x.clip();x.fillStyle=a;x.fillRect(84,Y,912,112);x.fillStyle=b;x.fillRect(84+912*s,Y,912,112);x.restore();const d=D.derbies[i];T(NAME(d.a),112,Y+76,54,CC[i][1],'left',0,350);T(NAME(d.b),968,Y+76,54,CC[i][3],'right',0,350)}
  T('5 RIVALRIES. 50 YEARS.',540,420,130,'#fff','center',0,912);T('WHO’S BEEN',540,580,150,K.hot,'center',0,912);T('ON TOP LONGER?',540,730,150,K.hot,'center',0,912);return}
 if(k>=N){const v=t-T0-N*R;T('WHICH ONE',540,300,150,'#fff','center',0,912);T('DO YOU DISAGREE WITH?',540,424,106,K.hot,'center',0,912);T('Share of weeks with the higher rating',540,482,40,K.ink,'center',600);
  D.derbies.forEach((d,i)=>{const e=eo(v-.1-i*.12,.4),Y=510+i*178,W=912*d.pct[0]/100*e+456*(1-e),[a,ta,b,tb]=CC[i];x.save();x.globalAlpha=cl(e*2);x.beginPath();x.roundRect(84,Y,912,160,26);x.save();x.clip();x.fillStyle=b;x.fillRect(84,Y,912,160);x.fillStyle=a;x.fillRect(84,Y,W,160);x.restore();
   const l=d.pct[0]>d.pct[1],nw=l?W-190:W-24,X=84+W;T(d.pct[0]+'%',112,Y+146,72,ta,'left');T(NAME(d.a),112,Y+66,50,ta,'left',0,Math.max(120,W-50));T(d.pct[1]+'%',968,Y+146,72,tb,'right',0,Math.max(90,912-W-40));T(NAME(d.b),968,Y+66,50,tb,'right',0,Math.max(100,912-W-40));x.restore()});return}
 const d=D.derbies[k],S=d.steps,p=cl((u-.7)/(REV-.8)),q=p*(S.length-1),i=Math.floor(q),A=S[i],Z=S[Math.min(i+1,S.length-1)],raw=lerp(A[1],Z[1],q-i),mixin=ez((u-.7)/.5),s=u<.7?.5:lerp(.5,raw,mixin),X=1080*s,[a,ta,b,tb]=CC[k],rev=u>=REV,win=d.pct[0]>d.pct[1]?0:1;
 half(0,X,a);half(X,1080,b);x.fillStyle='#07130F';x.fillRect(X-6,470,12,900);
 T(`${k+1} OF 5`,84,250,60,K.mut);T('WHO’S BEEN ON TOP?',84,390,118,'#fff','left',0,912);
 const yr=day(lerp(A[0],Z[0],q-i)).getUTCFullYear();T(String(u<.7?1976:yr),996,250,90,K.hot,'right');
 const big=(n,j,c)=>{const cx=j?(X+1080)/2:X/2,wd=(j?1080-X:X)-56;if(rev&&j!==win&&wd<200){x.save();x.translate(cx+22,920);x.rotate(-Math.PI/2);T(NAME(n)+'  '+d.pct[j]+'%',0,0,84,c,'center',0,840);x.restore();return}if(!rev&&wd<330){x.save();x.translate(cx+22,920);x.rotate(-Math.PI/2);if(wd>40)T(NAME(n),0,0,Math.min(110,wd*.62+20),c,'center',0,840);x.restore();return}T(NAME(n),cx,rev?760:940,rev&&j===win?130:110,c,'center',0,wd);if(rev)pop(u-REV,cx,1000,()=>T(d.pct[j]+'%',cx,1040,j===win?270:190,c,'center',0,wd),.3)};
 big(d.a,0,ta);big(d.b,1,tb);
 if(rev&&u<REV+.12){x.fillStyle=`rgba(255,255,255,${.7*(1-(u-REV)/.12)})`;x.fillRect(0,470,1080,900)}
 if(rev)pop(u-REV-.15,540,1470,()=>{T(NAME(win?d.b:d.a)+' ON TOP',540,1510,104,K.hot,'center',0,912)});else T('weeks with the higher rating',540,1450,46,K.ink,'center',600);
 if(k===1&&rev)T('Weeks without a current Rangers rating are left out',540,1345,34,'rgba(255,255,255,.92)','center',600);
}};
