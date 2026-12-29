// The border moves 13 px for every win ahead; time slows down for 2019 to 2025.
const N0=23,ez=e=>{e=cl(e);return e*e*(3-2*e)};
const idx=t=>t<3.4?-1:t<5?lerp(0,N0,(t-3.4)/1.6):t<7.2?N0:t<14.4?lerp(N0,D.i19,(t-7.2)/7.2):t<15.7?D.i19:t<20?lerp(D.i19,D.i25,(t-15.7)/4.3):t<22?D.i25:lerp(D.i25,D.steps.length-1,cl((t-22)/1.4));
window.VIDEO={bg:'rgba(200,40,40,.3)',foot:'European Cup and Champions League to 9 Dec 2026, scores after extra time',raw(t){
 const q=idx(t),i=Math.max(0,Math.floor(q)),s=q<0?['1957',0,0,0]:D.steps[i],z=D.steps[Math.min(i+1,D.steps.length-1)],ld=q<0?0:lerp(s[1]-s[3],z[1]-z[3],q-i),X=540+ld*13,y0=480,H=920;
 if(t<3.4){T('ENGLAND V SPAIN',540,300,150,'#fff','center',0,912);T('EVERY EUROPEAN CUP MATCH',540,430,120,K.hot,'center',0,912)}
 else if(t<24.4){T(s[0].slice(0,4),84,390,230,K.hot);T(`${i+1} MATCHES`,996,300,84,'#fff','right');T(`${s[2]} draws`,996,372,48,K.ink,'right',600)}
 else{T('SPAIN LEAD BY 3',540,300,150,K.hot,'center',0,912);T('after 239 matches',540,390,56,K.ink,'center',600)}
 x.save();x.beginPath();x.rect(0,y0,X,H);x.clip();x.fillStyle='#F6F6F6';x.fillRect(0,y0,1080,H);x.fillStyle='#CE1124';x.fillRect(0,y0+H/2-45,1080,90);x.fillRect(X/2-45,y0,90,H);x.restore();
 x.save();x.beginPath();x.rect(X,y0,1080-X,H);x.clip();x.fillStyle='#C60B1E';x.fillRect(0,y0,1080,H);x.fillStyle='#FFC400';x.fillRect(0,y0+H/4,1080,H/2);x.restore();
 x.fillStyle='#07130F';x.fillRect(X-6,y0,12,H);
 const box=(cx,w,n,v,on)=>{RR(cx-w/2,y0+H/2-190,w,380,40,'rgba(7,19,15,.9)');T(n,cx,y0+H/2-90,86,on?K.hot:'#fff','center',0,w-40);T(String(v),cx,y0+H/2+130,230,on?K.hot:'#fff','center',0,w-40)};
 const wl=Math.min(400,X-40),wr=Math.min(400,1080-X-40);box(X/2,wl,'ENGLAND',s[1],s[1]>s[3]);box((X+1080)/2,wr,'SPAIN',s[3],s[3]>s[1]);
 const tag=(a,b,m)=>{if(t>a&&t<b)pop(t-a,540,1480,()=>{RR(130,1425,820,120,60,K.hot);T(m,540,1512,80,'#0b1a14','center',0,760)},.2)};
 tag(5,7.2,'8 WINS EACH');tag(14.4,15.8,'SPAIN 19 CLEAR');tag(20,22,'ENGLAND IN FRONT!');tag(26,40,'WHO WINS IT NEXT?');if(t>5&&t<7.2||t>14.4&&t<15.8||t>20&&t<22||t>26);else T('wins',540,1480,52,K.ink,'center',600)}};
