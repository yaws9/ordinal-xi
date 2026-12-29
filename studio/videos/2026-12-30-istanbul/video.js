// Three bands: share of weeks so far as the city's highest rated club. The film waits on the 2003 tie.
const CC=[['#0B1F5C','#FFED00'],['#A90432','#FDB912'],['#F4F4F4','#111111']],NN=['FENERBAHÇE','GALATASARAY','BEŞİKTAŞ'],ez=e=>{e=cl(e);return e*e*(3-2*e)},TIE=wk('2003-06-02');
const when=t=>t<13.9?lerp(51,TIE,cl((t-3.2)/10.7)):t<15.9?TIE:lerp(TIE,2659,cl((t-15.9)/8.9));
window.VIDEO={bg:'rgba(90,60,200,.35)',foot:'Weeks as the city’s top club in our rating, Dec 1976 to 14 Dec 2026',raw(t){
 const w=when(t),S=D.steps;let i=0;while(i<S.length-2&&S[i+1][0]<=w)i++;const e=cl((w-S[i][0])/(S[i+1][0]-S[i][0])),k=ez((t-3)/1),sh=[0,1,2].map(j=>lerp(1/3,lerp(S[i][1][j],S[i+1][1][j],e),k)),lead=S[i+(e>.5?1:0)][2],end=t>25.2;
 if(t<3){T('ONE CITY. THREE CLUBS.',540,300,120,'#fff','center',0,912);T('WHO RULES ISTANBUL?',540,430,130,K.hot,'center',0,912)}
 else if(end){T('OVER 50 YEARS',540,300,120,'#fff','center',0,912);pop(t-25.4,540,400,()=>T('IT’S FENERBAHÇE',540,440,146,K.hot,'center',0,912))}
 else{T('WHO RULES ISTANBUL?',84,300,92,'#fff','left',0,520);T(String(day(w).getUTCFullYear()),996,330,170,K.hot,'right');T('On top now:',84,390,44,K.ink,'left',600);T(NN[lead],345,392,62,K.gold,'left',0,330)}
 let y=500;for(let j=0;j<3;j++){const H=900*sh[j],[c,q]=CC[j];x.fillStyle=c;x.fillRect(0,y,1080,H+1);if(H>46){const s=Math.min(130,H*.62),m=y+H/2;T(NN[j],60,m+s*.36,s,q,'left',0,500);if(t>3.6)T(Math.round(100*sh[j])+'%',1020,m+Math.min(190,H*.72)*.36,Math.min(190,H*.72),q,'right',0,430);}y+=H}
 if(t>14&&t<16)pop(t-14,540,1480,()=>{RR(190,1425,700,120,60,K.hot);T('3-WAY TIE!',540,1518,100,'#0b1a14','center')},.2);else if(t>3.6&&t<28.9)T('share of all weeks as the city’s top club',540,1470,44,K.ink,'center',600);
 if(t>28.9)pop(t-28.9,540,1480,()=>{RR(190,1425,700,120,60,K.hot);T('WHICH CITY NEXT?',540,1512,80,'#0b1a14','center')});
}};
