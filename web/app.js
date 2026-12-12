const el=id=>document.getElementById(id);
let tr=false, mode='clubs', meta, data, limit=30, serial=0;
const t=(a,b)=>tr?b:a;
const txt=(id,a,b)=>el(id).textContent=t(a,b);
const option=(value,label)=>new Option(label,value);
const sign=n=>(n>=0?'+':'')+n.toFixed(1);
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
function labels(){
 document.documentElement.lang=tr?'tr':'en';
 txt('title','Football power rankings','Futbol güç sıralaması');txt('sub','Explore team strength across seasons and competitions.','Sezonlara ve liglere göre takımların gücünü keşfet.');
 txt('clubs','Clubs','Kulüpler');txt('nations','National teams','Millî takımlar');txt('yearlabel','Archive year','Arşiv yılı');txt('team','Team','Takım');txt('form','Form · 20','Form · 20');txt('more','Show more','Daha fazla');txt('sim','Match scenario','Maç senaryosu');txt('neutralText','Neutral ground','Tarafsız saha');txt('method','Model and validation','Model ve test sonuçları');txt('lang','Türkçe','English');
 el('search').placeholder=t('Search teams','Takım ara'); for(const m of ['clubs','nations'])el(m).className=m===mode?'active':'';
 txt('desc','Archive replay uses calendar weeks. Club K = 12, national K = 32. Form sums the last 20 team changes. Teams with fewer than 20 matches carry *. Clubs shown cover 12 leagues; cross-country matches split changes 90/10. Domestic home adjustment is capped at ±30 around 65. International club venues are unknown and treated as neutral. National friendlies and club shootouts are excluded. Cup coverage is partial. Active means a recorded match within 365 days for clubs or 730 for nations.','Arşiv takvim haftalarıyla hesaplanır. Kulüp K=12, millî K=32. Form, son 20 takım değişiminin toplamıdır. 20 maça ulaşmayan takımlar * ile gösterilir. Kulüp tablosu 12 ligi gösterir. Ülkeler arası kulüp maçında pay %90/%10. Yerel saha avantajı 65 etrafında ±30 ile sınırlı. Uluslararası kulüp maçlarında saha bilgisi eksik olduğundan tarafsız varsayıldı. Millî hazırlık maçları ve penaltılı kulüp maçları dışarıda. Kupa kapsamı kısmi. Son 365 günde maçı olan kulüpler ve son 730 günde maçı olan millî takımlar gösterilir.');
 el('result').replaceChildren(option(1,t('Home win','Ev kazanır')),option(.5,t('Draw','Beraberlik')),option(0,t('Away win','Deplasman kazanır')));
}
async function loadData(reset){
 labels(); const id=++serial;
 if(reset)el('year').replaceChildren(...meta[mode].slice().reverse().map(y=>option(y,y)));
 const resp=await fetch(mode+'-'+el('year').value+'.json');if(!resp.ok)throw Error('Archive unavailable');
 const snapshot=await resp.json();if(id!==serial)return;data=snapshot;limit=30;
 const leagues=[...new Set(data.rows.map(r=>r[1]).filter(Boolean))].sort();
 el('league').replaceChildren(option('',t('All leagues','Tüm ligler')),...leagues.map(v=>option(v,v)));el('league').hidden=mode==='nations';
 for(const k of ['home','away'])el(k).replaceChildren(...data.rows.map((r,i)=>option(i,r[0])));
 el('away').selectedIndex=Math.min(1,data.rows.length-1);draw();scenario();
 el('tests').textContent=t('International fixtures, 2020–23. Mean squared error (lower is better), adaptive home model: ','Uluslararası maçlar, 2020–23. Dinamik saha modelinde ortalama karesel hata (düşük daha iyi): ')+meta.tests.filter(x=>x[0]).map(x=>(100*x[1])+'% = '+x[3].toFixed(5)).join(' · ');
}
function draw(){
 const filtered=data.rows.map((r,i)=>[r,i]).filter(([r])=>(!el('league').value||r[1]===el('league').value)&&fold(r[0]).includes(fold(el('search').value)));
 el('date').textContent=t('Archive through ','Arşiv tarihi ')+data.date+' · '+filtered.length+t(' teams',' takım');
 el('rows').replaceChildren(...filtered.slice(0,limit).map(([r,i])=>{
 const row=document.createElement('tr');for(const v of [i+1,r[0]+(r[4]<20?' *':''),r[2].toFixed(1),sign(r[3])])row.insertCell().textContent=v;
 const small=document.createElement('small');small.textContent=r[1];row.cells[1].append(small);row.cells[3].className=r[3]>=0?'up':'down';return row;
 }));el('more').hidden=limit>=filtered.length;el('more').style.display=limit>=filtered.length?'none':'block';
}
function scenario(){const a=data.rows[+el('home').value],b=data.rows[+el('away').value];if(!a||!b||a===b){el('out').textContent=t('Select two different teams','İki farklı takım seç');return;}
 const cross=mode==='clubs'&&a[1]!==b[1];const h=(el('neutral').checked||cross)?0:(a[5]??65);
 const exp=1/(1+10**(-(a[2]-b[2]+h)/400)),delta=(mode==='clubs'?12:32)*(Number(el('result').value)-exp);
 el('out').textContent=a[0]+' '+sign(delta)+' Elo · '+b[0]+' '+sign(-delta)+' Elo'+(cross?t(' · Home league ',' · Ev sahibi ligi ')+sign(delta*.1):'');}
el('lang').onclick=()=>{tr=!tr;loadData(false)};for(const m of ['clubs','nations'])el(m).onclick=()=>{mode=m;el('search').value='';loadData(true)};
el('year').onchange=()=>loadData(false);for(const k of ['league','search'])el(k).oninput=()=>{limit=30;draw()};el('more').onclick=()=>{limit+=50;draw()};for(const k of ['home','away','neutral','result'])el(k).onchange=scenario;
fetch('meta.json').then(r=>r.json()).then(x=>{meta=x;return loadData(true)}).catch(()=>el('date').textContent='Archive unavailable');
