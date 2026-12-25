'use strict';
languageControl();
const el=id=>document.getElementById(id);
const copy={
 en:['Live & latest matches','Scores refresh automatically: every 5–15 minutes while matches in the major leagues are live, and every match worldwide is kept in the database.','All matches','Live','Finished','Upcoming','All competitions','Last successful update','Waiting for the first update','The feed is delayed. The last saved scores remain visible.','No matches match these filters.','Today','Recent results are stored automatically. Elo rankings update through a separate calculation.','Refresh','Search team or competition'],
 tr:['Canlı ve son maçlar','Skorlar otomatik güncellenir: büyük liglerde maç oynanırken 5–15 dakikada bir. Dünyadaki bütün maçlar veritabanında saklanır.','Tüm maçlar','Canlı','Biten','Başlamayan','Tüm turnuvalar','Son başarılı güncelleme','İlk güncelleme bekleniyor','Akış gecikiyor. Son kaydedilen skorlar gösteriliyor.','Bu filtrelere uygun maç yok.','Bugün','Sonuçlar otomatik saklanır. Elo sıralamaları ayrı bir hesaplama süreciyle güncellenir.','Yenile','Takım veya turnuva ara'],
 es:['En directo y últimos partidos','Actualización automática aproximadamente cada 5–15 minutos.','Todos','En directo','Finalizados','Próximos','Todas las competiciones','Última actualización','Esperando actualización','Retraso en la fuente. Se muestran los últimos resultados guardados.','Sin partidos para estos filtros.','Hoy','Los resultados se guardan automáticamente. El cálculo Elo es independiente.','Actualizar','Buscar equipo o competición'],
 fr:['Direct et derniers matchs','Actualisation automatique environ toutes les 5 à 15 minutes.','Tous','En direct','Terminés','À venir','Toutes les compétitions','Dernière actualisation','En attente','Source retardée. Les derniers scores enregistrés restent visibles.','Aucun match pour ces filtres.','Aujourd’hui','Les résultats sont enregistrés automatiquement. Le calcul Elo est séparé.','Actualiser','Rechercher une équipe ou compétition'],
 ar:['المباريات المباشرة والأخيرة','تحديث تلقائي كل 5–15 دقيقة.','الكل','مباشر','انتهت','القادمة','كل البطولات','آخر تحديث ناجح','بانتظار التحديث','تأخر المصدر. تظهر آخر النتائج المحفوظة.','لا توجد مباريات بهذه المرشحات.','اليوم','تُحفظ النتائج تلقائيًا. حساب إيلو منفصل.','تحديث','ابحث عن فريق أو بطولة'],
 pt:['Ao vivo e últimos jogos','Atualização automática aproximadamente a cada 5–15 minutos.','Todos','Ao vivo','Terminados','Próximos','Todas as competições','Última atualização','Aguardando atualização','Fonte atrasada. Os últimos resultados salvos continuam visíveis.','Nenhum jogo para estes filtros.','Hoje','Resultados salvos automaticamente. O cálculo Elo é separado.','Atualizar','Buscar equipe ou competição'],
 de:['Live und letzte Spiele','Automatische Aktualisierung etwa alle 5–15 Minuten.','Alle','Live','Beendet','Bevorstehend','Alle Wettbewerbe','Letzte Aktualisierung','Warte auf Aktualisierung','Datenquelle verzögert. Letzte gespeicherte Ergebnisse bleiben sichtbar.','Keine Spiele für diese Filter.','Heute','Ergebnisse werden automatisch gespeichert. Elo wird separat berechnet.','Aktualisieren','Team oder Wettbewerb suchen'],
 it:['Diretta e ultime partite','Aggiornamento automatico ogni 5–15 minuti circa.','Tutte','Live','Concluse','In programma','Tutte le competizioni','Ultimo aggiornamento','In attesa','Fonte in ritardo. Restano visibili gli ultimi risultati salvati.','Nessuna partita per questi filtri.','Oggi','I risultati vengono salvati automaticamente. Elo viene calcolato separatamente.','Aggiorna','Cerca squadra o competizione'],
 nl:['Live en laatste wedstrijden','Automatische update ongeveer elke 5–15 minuten.','Alle','Live','Afgelopen','Komend','Alle competities','Laatste update','Wachten op update','Bron vertraagd. De laatst opgeslagen scores blijven zichtbaar.','Geen wedstrijden voor deze filters.','Vandaag','Resultaten worden automatisch opgeslagen. Elo wordt afzonderlijk berekend.','Vernieuwen','Zoek team of competitie']};
const t=copy[atlasLocale]||copy.en;
el('headline').textContent=t[0];document.title=t[0]+' | Ordinal XI';el('privacy').textContent=t[1];el('explain').textContent=t[12];el('refresh').textContent=t[13];el('search').placeholder=t[14];el('search').setAttribute('aria-label',t[14]);el('date').setAttribute('aria-label',t[11]);el('date').title='UTC';el('league').setAttribute('aria-label',t[6]);el('status').setAttribute('aria-label',t[2]);
el('status').replaceChildren(...['all','live','finished','upcoming'].map((v,i)=>new Option(t[i+2],v)));
// Dates and times both in the visitor's time zone: a local day spans one or two UTC days.
const localDay=d=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const day=()=>localDay(new Date());
const errorLabels={provider_quota_exhausted:'API günlük istek limiti doldu.',provider_rate_limited:'API kısa süreli yoğun; birkaç dakika içinde yeniden denenecek.',provider_auth_failed:'API erişim anahtarı kabul edilmedi.',provider_plan_restricted:'API planı bu veriye erişim vermiyor.',provider_timeout:'Veri sağlayıcısı zamanında yanıt vermedi.',provider_unavailable:'Veri sağlayıcısına erişilemiyor.'};
// Date, state and competition live in the address (?date=, ?status=, ?league=), so the list on screen can be shared,
// reloaded or bookmarked (review 25 Dec 2026: "Live" was lost on reload). "Live" has no date: it is always now.
let wantLeague=(new URLSearchParams(location.search).get('league')||'').replace(/\D/g,'');
function address(){
 const u=new URL(location.href),p=u.searchParams,put=(k,v)=>v?p.set(k,v):p.delete(k),s=el('status').value;
 put('date',s==='live'||el('date').value===day()?'':el('date').value);put('status',s==='all'?'':s);put('league',wantLeague);history.replaceState(null,'',u);
}
{const s=new URLSearchParams(location.search).get('status');if(['live','finished','upcoming'].includes(s))el('status').value=s}
{const q=new URLSearchParams(location.search).get('date');el('date').value=/^\d{4}-\d{2}-\d{2}$/.test(q||'')?q:day();}el('date').max=localDay(new Date(Date.now()+7*86400000));
const leagueNames=new Map();
let matches=[],liveNow=[],lastData=null,inflight=false;
const live=new Set(['1H','HT','2H','ET','BT','P','LIVE']),finished=new Set(['FT','AET','PEN']),priority=[2,3,848,39,140,135,78,61,203,13];
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
// Clubs in the Elo archive open their standard profile; other teams the world page (review Dec 2026).
let slugMap={};loadClubSlugs().then(m=>{slugMap=m;if(typeof matches!=='undefined'&&matches.length)render()});
const lq=(atlasLocale==='en'?'':'lang='+atlasLocale);
function teamHref(t,eloId){const s=eloId&&slugMap[eloId];return s?'/teams/'+s+'/'+(lq?'?'+lq:''):'/world/team/?id='+t.id+(lq?'&'+lq:'')}
// What is known about when an estimate was made (review Dec 2026): published, locked, kickoff, model, and
// whether the locked version existed before kickoff. Only those count in the model's record.
const hm=x=>x?new Intl.DateTimeFormat(atlasLocale,{hour:'2-digit',minute:'2-digit'}).format(new Date(x)):'—';
function forecastNote(m,p){
 const t=atlasTranslate,kick=Date.parse(m.date),ok=p.verified??(!!p.capturedAt&&Date.parse(p.capturedAt)<=kick),started=m.status!=='NS';
 const pub=p.publishedAt||p.capturedAt;let text;
 if(!started)text=(p.frozen?t('Locked ','Kilitlendi ')+hm(p.lockedAt)+' · ':'')+t('published ','yayın ')+hm(pub)+' · '+t('locks 15 min before kickoff','başlamadan 15 dk önce kilitlenir');
 else if(ok)text='✓ '+t('Locked before kickoff','Maçtan önce kilitlendi')+' · '+t('published ','yayın ')+hm(pub)+' · '+t('kickoff ','başlama ')+hm(m.date);
 else text=t('Recorded after kickoff','Maç başladıktan sonra kaydedildi')+' ('+hm(p.capturedAt)+', '+t('kickoff ','başlama ')+hm(m.date)+') · '+t('not scored','puanlanmaz');
 const n=node('small',text+' · '+modelLabel(p.model),'prematch-note'+(started&&!ok?' late':''));
 n.title=[t('Ratings computed','Puanlar hesaplandı')+': '+(p.ratedAt?new Date(p.ratedAt).toLocaleString(atlasLocale):'—'),t('This estimate computed','Bu tahmin hesaplandı')+': '+(p.capturedAt?new Date(p.capturedAt).toLocaleString(atlasLocale):'—'),
  t('First published','İlk yayın')+': '+(pub?new Date(pub).toLocaleString(atlasLocale):'—'),t('Locked','Kilitlendi')+': '+(p.lockedAt?new Date(p.lockedAt).toLocaleString(atlasLocale):'—'),t('Scheduled kickoff','Planlanan başlama')+': '+new Date(m.date).toLocaleString(atlasLocale)].join('\n');
 return n;
}
function teamCell(t,cls,eloId){const s=node('span','',cls);const a=document.createElement('a');a.href=teamHref(t,eloId);a.textContent=t.name;s.append(a);return s}
function render(){
 const status=el('status').value,league=el('league').value,q=el('search').value.trim().toLocaleLowerCase(atlasLocale);
 // "Live" is the current live list and nothing else (review 25 Dec 2026: a stuck match of the chosen past day
 // appeared in it, though the list said none was on).
 const pool=status==='live'?liveNow:matches;
 const rows=pool.filter(m=>(!league||String(m.league.id)===league)&&(!q||[m.home.name,m.away.name,m.league.name,m.league.country].join(' ').toLocaleLowerCase(atlasLocale).includes(q))&&(status==='all'||(status==='live'?live.has(m.status):status==='finished'?finished.has(m.status):m.status==='NS')));
 rows.sort((a,b)=>{const rank=m=>priority.includes(m.league.id)?priority.indexOf(m.league.id):100;return rank(a)-rank(b)||a.league.country.localeCompare(b.league.country)||a.league.id-b.league.id||a.date.localeCompare(b.date)});
 const groups=new Map();for(const m of rows){if(!groups.has(m.league.id))groups.set(m.league.id,[]);groups.get(m.league.id).push(m)}
 el('scores').replaceChildren();
 for(const list of groups.values()){
  const section=node('section','','live-group');const h=node('h2');const la=document.createElement('a');{const lg=PROVIDER_LEAGUE[list[0].league.id],CUP={'UEFA CL':'champions-league','UEFA EL':'europa-league','UEFA CONF L':'conference-league'},LEAGUE_PAGES=new Set(SEARCH_LEAGUES);la.href=CUP[lg]?'/cups/'+CUP[lg]+'/'+(lq?'?'+lq:''):LEAGUE_PAGES.has(lg)?'/leagues/'+lg+'/'+(lq?'?'+lq:''):'/world/league/?id='+list[0].league.id+(lq?'&'+lq:'')}la.textContent=list[0].league.country+' · '+list[0].league.name;h.append(la);section.append(h);
  for(const m of list){const row=node('div','','live-row');const isLive=live.has(m.status);row.append(node('span',isLive?statusLabel(m.status,m.elapsed):(m.status==='NS'?new Intl.DateTimeFormat(atlasLocale,{hour:'2-digit',minute:'2-digit'}).format(new Date(m.date)):statusLabel(m.status)),'match-status'+(isLive?' is-live':'')),teamCell(m.home,'home',m.prediction?.homeId),node('strong',(m.goals.home??'–')+' : '+(m.goals.away??'–'),'score'),teamCell(m.away,'away',m.prediction?.awayId));if(m.score?.penalty?.home!=null)row.append(node('small','PEN '+m.score.penalty.home+' : '+m.score.penalty.away,'penalties'));if(m.prediction){const p=m.prediction;row.append(oddsBar(wdl(p.expectedHome,p.drawRate),[m.home.name,atlasTranslate('Draw','Beraberlik'),m.away.name]));row.append(forecastNote(m,p));if(m.status!=='NS'&&m.goals.home!=null&&!['PST','CANC','ABD'].includes(m.status)){
 // Elo if the match ended now: the same update as the live table (K=12; in European cups a tenth goes to the leagues).
 const out=m.goals.home>m.goals.away?1:m.goals.home===m.goals.away?.5:0,share=[2,3,848].includes(m.league.id)?.9:1,gd=Math.abs(m.goals.home-m.goals.away),g=12*(out-p.expectedHome)*share*(gd<=1?1:gd===2?1.5:(11+gd)/8),f=v=>{const r=eloStep(v);return (r>=0?'+':'−')+Math.abs(r).toFixed(1)};
 const ap=!isLive&&m.eloApplied;row.append(node('small',ap?atlasTranslate('Elo change applied: ','Uygulanan Elo değişimi: ')+m.home.name+' '+f(ap.home)+' · '+m.away.name+' '+f(ap.away):(isLive?atlasTranslate('If it ends like this: ','Bu skorla biterse: '):atlasTranslate('Elo change (estimate): ','Elo değişimi (tahmini): '))+m.home.name+' '+f(g)+' · '+m.away.name+' '+f(-g),'elo-swing'));}}if(!m.prediction&&(m.noEstimate||[39,140,135,78,61,203,94,88,144,197,2,3,848].includes(m.league.id)))row.append(node('small',({not_stored:atlasTranslate('No estimate: none was stored before kickoff.','Tahmin yok: başlama saatinden önce tahmin kaydedilmedi.'),unmatched:atlasTranslate('No estimate: team identification pending (a club name did not match the ratings).','Tahmin yok: takım eşleştirmesi bekleniyor (bir kulüp adı puanlarla eşleşmedi).'),no_rating:atlasTranslate('No estimate: awaiting a rating update.','Tahmin yok: puan güncellemesi bekleniyor.')})[m.noEstimate]||atlasTranslate('No estimate: one of the clubs has no rating yet, or none was available before kickoff.','Tahmin yok: kulüplerden biri henüz puanlanmadı ya da başlama saatinden önce tahmin hesaplanamadı.'),'prematch-note'));section.append(row)}
  el('scores').append(section);
 }
 if(!rows.length)el('scores').append(node('p',t[10]));
}
// The UTC days that can hold a match in play now: today and yesterday.
const nowUtc=()=>[0,1].map(d=>new Date(Date.now()-d*86400000).toISOString().slice(0,10));
async function refresh(){
 if(inflight||document.hidden)return;inflight=true;el('refresh').disabled=true;
 try{const [Y,M,D]=el('date').value.split('-').map(Number),start=new Date(Y,M-1,D).getTime(),utc=[...new Set([new Date(start).toISOString().slice(0,10),new Date(start+86399999).toISOString().slice(0,10)])];
 // The Live filter is not tied to the chosen date (review Dec 2026: after midnight a match that began the day
 // before vanished): the UTC days that can hold a match in play right now are always read as well.
 const nowDays=nowUtc().filter(u=>!utc.includes(u));
 const [parts,extra]=await Promise.all([Promise.all(utc.map(u=>fetch('/api/fixtures?date='+u).then(r=>{if(!r.ok)throw Error();return r.json()}))),
  Promise.all(nowDays.map(u=>fetch('/api/fixtures?date='+u).then(r=>r.ok?r.json():null).catch(()=>null)))]);
 {const nowSet=new Set(nowUtc());nowUpdated=[...utc.map((u,i)=>nowSet.has(u)?parts[i]:null),...extra].filter(Boolean).map(x=>x.updatedAt).filter(Boolean).sort().at(-1)||null;}
 {const seenNow=new Set();const nowSet=new Set(nowUtc());liveNow=[...utc.map((u,i)=>nowSet.has(u)?parts[i]:null),...extra].flatMap(x=>x?.fixtures||[]).filter(m=>live.has(m.status)&&!seenNow.has(m.id)&&seenNow.add(m.id));
  const o=el('status').querySelector('option[value="live"]');if(o)o.textContent=t[3]+(liveNow.length?' ('+liveNow.length+')':'');
  for(const a of document.querySelectorAll('.tabBar a[href^="/live/"]')){let b=a.querySelector('.liveCount');if(!b){b=document.createElement('span');b.className='liveCount';a.append(b)}b.textContent=liveNow.length?String(liveNow.length):'';b.setAttribute('aria-label',liveNow.length+' '+(atlasLocale==='tr'?'canlı maç':'live'))}}
 const seen=new Set(),want=el('date').value,d={...parts[0],updatedAt:parts.map(x=>x.updatedAt).filter(Boolean).sort().at(-1)||null,stale:parts.some(x=>x.stale),error:parts.find(x=>x.error)?.error||null};
 d.fixtures=parts.flatMap(x=>x.fixtures||[]).filter(m=>!seen.has(m.id)&&seen.add(m.id)&&localDay(new Date(m.date))===want);lastData=d;matches=d.fixtures;
 const leagues=[...new Map([...matches,...liveNow].map(m=>[m.league.id,m.league])).values()].sort((a,b)=>a.country.localeCompare(b.country)||a.name.localeCompare(b.name));
 el('league').replaceChildren(new Option(t[6],''),...leagues.map(l=>new Option(l.country+' · '+l.name,l.id)));
 // A competition from the address with no match in this list stays chosen (an empty list, not everyone's matches).
 if(wantLeague&&!leagues.some(l=>String(l.id)===wantLeague))el('league').append(new Option(leagueNames.get(wantLeague)||t[6]+' #'+wantLeague,wantLeague));for(const l of leagues)leagueNames.set(String(l.id),l.country+' · '+l.name);el('league').value=wantLeague;
 stateLine();
 render();
 }catch{el('warning').textContent=t[9]}finally{inflight=false;el('refresh').disabled=false}
}
// The status line describes what is on screen (review Dec 2026: with "Live" chosen it still showed the chosen
// day's update time and coverage). In "Live now" the date picker is off, the time is the live feed's own
// update, coverage counts the matches in play, and an update older than 15 minutes is flagged.
let nowUpdated=null;
function stateLine(){
 const d=lastData;if(!d)return;const isLive=el('status').value==='live',tr=atlasLocale==='tr';
 el('date').disabled=isLive;el('date').hidden=isLive;el('headline').textContent=isLive?(tr?'Şu an canlı':'Live now'):t[0];
 const upd=isLive?nowUpdated:d.updatedAt,fmt=x=>new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(x));
 el('state').textContent=upd?t[7]+': '+fmt(upd):t[8];
 // Only when something is being played: with no match on, an older update time is normal.
 const playing=liveNow.length||matches.some(m=>m.status==='NS'&&Date.parse(m.date)<Date.now()-10*60000&&Date.parse(m.date)>Date.now()-4*3600000);
 const today=playing&&(isLive||el('date').value===day()),late=today&&upd&&Date.now()-Date.parse(upd)>20*60000;
 el('warning').textContent=d.error||d.stale?t[9]+(tr&&d.error?' '+(errorLabels[d.error]||d.error):''):late?(tr?'Son güncelleme '+Math.round((Date.now()-Date.parse(upd))/60000)+' dakika önce: skorlar gecikmeli olabilir.':'Last update '+Math.round((Date.now()-Date.parse(upd))/60000)+' minutes ago: scores may be behind.'):'';
 el('state').textContent+=' · '+(tr?'Tarih ve saatler senin saat diliminde':'Dates and times in your time zone')+' ('+Intl.DateTimeFormat().resolvedOptions().timeZone+')';
 // Coverage of the matches shown: estimates computed, verified as locked before kickoff among the started
 // matches, and recorded after kickoff (shown, not scored).
 const shown=isLive?liveNow:matches,rated=shown.filter(m=>m.prediction||m.noEstimate),cov=rated.filter(m=>m.prediction).length;
 if(rated.length){const started=shown.filter(m=>m.prediction&&m.status!=='NS'),
  ver=started.filter(m=>m.prediction.verified??(!!m.prediction.capturedAt&&Date.parse(m.prediction.capturedAt)<=Date.parse(m.date))).length;
  el('state').textContent+=' · '+(tr?'Tahmin: ':'Estimates: ')+cov+'/'+rated.length+(tr?' puanlı maç':' rated matches')+
   (started.length?' · '+(tr?'maçtan önce kilitlendiği doğrulanan: ':'verified as locked before kickoff: ')+ver+'/'+started.length+(started.length-ver?' · '+(tr?'geç, puanlanmaz: ':'late, not scored: ')+(started.length-ver):''):'');}
}
el('search').addEventListener('input',render);
el('league').addEventListener('input',()=>{wantLeague=el('league').value;address();render()});
for(const ev of ['input','change'])el('status').addEventListener(ev,()=>{address();stateLine();render()});
el('date').onchange=()=>{address();matches=[];render();refresh()};el('refresh').onclick=refresh;
// Poll on the server's schedule (nextAttempt), not every minute; pause while the tab is hidden.
let pollTimer;function schedule(){clearTimeout(pollTimer);const next=lastData?.nextAttempt?Math.max(60000,Math.min(15*60000,lastData.nextAttempt-Date.now()+20000)):5*60000;pollTimer=setTimeout(async()=>{await refresh();schedule()},next)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh().then(schedule)}});refresh().then(schedule);
