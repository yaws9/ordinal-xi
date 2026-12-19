'use strict';
(async()=>{
 const ids={england:39,spain:140,italy:135,germany:78,france:61,turkey:203,netherlands:88,portugal:94,belgium:144,'england-2':40,'turkey-2':204,'champions-league':2,'europa-league':3,'conference-league':848,libertadores:13};
 const path=location.pathname.split('/').filter(Boolean), id=ids[path[1]];
 if(!id||!['leagues','cups'].includes(path[0]))return;
 const tr=(en,t)=>atlasTranslate(en,t), n=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
 const section=n('section','','board lower competition-fixtures');
 const heading=n('h2',tr('Live & upcoming fixtures','Canlı ve yaklaşan maçlar'));
 const intro=n('p',tr('Today and the next 7 days · local kickoff times. 1 / X / 2: home win / draw / away win.','Bugün ve önümüzdeki 7 gün · saatler yerel saatinde. 1 / X / 2: ev galibiyeti / beraberlik / deplasman galibiyeti.'));
 const status=n('p','');status.setAttribute('aria-live','polite');
 const list=n('div','');const button=n('button',tr('Refresh','Yenile'));button.type='button';
 section.append(heading,intro,status,button,list);
 const anchor=document.getElementById('simTitle')?.closest('section');
 if(anchor)anchor.before(section);else document.querySelector('main').append(section);
 let inflight=false;
 function predictionNote(p){
  const at=p.ratedAt?new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(p.ratedAt)):p.ratingDate;
  return (p.frozen?tr('Pre-match estimate, fixed at kickoff','Maç öncesi tahmin, başlama anında sabitlendi'):tr('Pre-match estimate','Maç öncesi tahmin'))+' · '+tr('Elo as of ','Elo zamanı: ')+at+' · Elo '+Number(p.homeElo).toFixed(1)+' / '+Number(p.awayElo).toFixed(1);
 }
 async function update(){
  if(inflight||document.hidden)return;inflight=true;button.disabled=true;
  try{
   const r=await fetch('/api/fixtures?window=week');if(!r.ok)throw Error();const data=await r.json();
   const rows=data.fixtures.filter(m=>m.league.id===id).sort((a,b)=>a.date.localeCompare(b.date));
   list.replaceChildren();
   const missing=data.missingDates||[];
   status.textContent=data.error?tr('The source is delayed; saved fixtures are shown.','Kaynak gecikiyor; kayıtlı fikstür gösteriliyor.'):(missing.length?tr('Schedule coverage is still loading: ','Fikstür kapsamı henüz yükleniyor: ')+missing.join(', '):tr('All 8 dates loaded.','8 günün tamamı yüklendi.'));
   const updated=data.days.filter(d=>d.updatedAt).map(d=>d.updatedAt).sort()[0];
   if(updated)status.append(' · '+tr('Oldest update: ','En eski güncelleme: ')+new Intl.DateTimeFormat(atlasLocale,{dateStyle:'short',timeStyle:'short'}).format(new Date(updated)));
   for(const m of rows){
    const card=n('article','','fixture-card');const time=n('time',new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(m.date)));time.dateTime=m.date;
    card.append(time,n('strong',m.home.name+' — '+m.away.name),n('span',(m.goals.home??'–')+' : '+(m.goals.away??'–')+' · '+m.status+(m.elapsed!=null?' '+m.elapsed+'′':''),['1H','HT','2H','ET','BT','P','LIVE'].includes(m.status)?'is-live':''));
    if(m.prediction){const p=m.prediction;card.append(oddsBar(wdl(p.expectedHome,p.drawRate),['1 · '+m.home.name,'X · '+tr('Draw','Beraberlik'),'2 · '+m.away.name]));card.append(n('small',predictionNote(p)));}
    else card.append(n('small',tr('Pre-match estimate unavailable: no verified pre-kickoff rating match.','Maç öncesi tahmin yok: başlangıçtan önce doğrulanmış puan eşleşmesi bulunmuyor.')));
    list.append(card);
   }
   if(!rows.length)list.append(n('p',missing.length?tr('No fixtures in the loaded dates yet. Unloaded dates are not evidence of no matches.','Yüklenen günlerde henüz maç yok. Yüklenmemiş tarihlerde maç olmadığı anlamına gelmez.'):tr('No fixtures listed in this 8-day window.','Bu 8 günlük aralıkta listelenmiş maç yok.')));
  }catch{status.textContent=tr('Fixtures could not be loaded. Please retry.','Fikstür yüklenemedi. Tekrar deneyebilirsin.');}finally{inflight=false;button.disabled=false;}
 }
 // Live fixtures in this competition: poll every 5 minutes; otherwise every 30. Hidden tabs do not poll.
 const tick=async()=>{await update();setTimeout(tick,list.querySelector('.is-live')?5*60000:30*60000)};
 button.onclick=update;tick();document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
})();
