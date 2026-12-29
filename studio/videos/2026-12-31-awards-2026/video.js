// Award night: spotlights, an envelope opens, the winner's card rises out of it.
for(const[k,g]of[['R',()=>D.rows],['N',()=>D.rows.length]])Object.defineProperty(window,k,{get:g}); // data arrives after this file
const T0=3.2,P=4.4,ez=e=>{e=cl(e);return e*e*(3-2*e)};
function stage(t){for(const[i,s]of[[0,1],[1,-1],[2,1]]){const X=180+i*360,a=Math.sin(t*.9+i*2)*.22;x.save();x.translate(X,170);x.rotate(a);const g=x.createLinearGradient(0,0,0,1300);g.addColorStop(0,'rgba(255,225,120,.34)');g.addColorStop(1,'rgba(255,225,120,0)');x.fillStyle=g;x.beginPath();x.moveTo(-24,0);x.lineTo(24,0);x.lineTo(230,1300);x.lineTo(-230,1300);x.closePath();x.fill();x.restore()}
 for(let i=0;i<40;i++){const y=(i*173+t*(70+i%5*22))%1250+180;x.save();x.globalAlpha=.5;x.translate((i*211)%1080+Math.sin(t*2+i)*20,y);x.rotate(t*2+i);x.fillStyle=['#FFE14D','#E9C46A','#FFFFFF','#FF5A4E'][i%4];x.fillRect(-7,-4,14,8);x.restore()}}
function env(o,r,u){const Y=lerp(0,-400,ez((u-1.25)/.5));if(u>1.1){const[c,q]=r.c;x.save();x.beginPath();x.rect(0,440,1080,870);x.clip();x.translate(0,lerp(420,0,ez((u-1.15)/.5)));RR(114,470,852,640,34,c);T(r.n,540,690,190,q,'center',0,780);T(r.v,540,930,230,q,'center',0,780);T(r.l,540,1030,56,q,'center',600,780);x.restore()}
 x.fillStyle='#D9B45A';x.beginPath();x.moveTo(84,1060);x.lineTo(540,1230);x.lineTo(996,1060);x.lineTo(996,1400);x.lineTo(84,1400);x.closePath();x.fill();x.strokeStyle='#A8842F';x.lineWidth=6;x.beginPath();x.moveTo(84,1400);x.lineTo(430,1190);x.moveTo(996,1400);x.lineTo(650,1190);x.stroke();
 const f=1-2*ez((u-.8)/.35);if(f>0||u<1.15){x.fillStyle=f>0?'#C99A35':'#B78A2C';x.beginPath();x.moveTo(84,1060);x.lineTo(996,1060);x.lineTo(540,1060+230*Math.max(f,-1));x.closePath();x.fill()}
 if(u<.8){x.fillStyle='#B3202A';x.beginPath();x.arc(540,1240,58,0,7);x.fill();T('XI',540,1262,60,'#fff','center')}}
window.VIDEO={bg:'rgba(180,120,20,.42)',get foot(){return D.foot},raw(t){stage(t);const k=Math.floor((t-T0)/P),u=t-T0-k*P;
 if(t<T0){T('THE 2026',540,285,130,'#fff','center');T('CLUB AWARDS',540,480,180,K.hot,'center',0,912);pop(t+.35,540,950,()=>cup(540,950,1.25));return}
 if(k>=R.length){const v=t-T0-P*R.length;T('CLUB OF THE YEAR?',540,320,150,'#fff','center',0,912);pop(v,540,820,()=>cup(540,800,1.1));if(v>1.5)pop(v-1.5,540,1330,()=>{RR(130,1240,820,170,85,K.hot);T('YOU CHOOSE',540,1366,130,'#0b1a14','center')});return}
 const r=R[k];T(r.t,540,360,150,K.hot,'center',0,912);T(`award ${k+1} of ${R.length}`,540,425,40,K.ink,'center',600);
 if(u<1.1&&u<.8){}env(0,r,u)}};
