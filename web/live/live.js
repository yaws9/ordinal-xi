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
el('headline').textContent=t[0];el('privacy').textContent=t[1];el('explain').textContent=t[12];el('refresh').textContent=t[13];el('search').placeholder=t[14];el('search').setAttribute('aria-label',t[14]);el('date').setAttribute('aria-label',t[11]+' (UTC)');el('date').title='UTC';el('league').setAttribute('aria-label',t[6]);el('status').setAttribute('aria-label',t[2]);
el('status').replaceChildren(...['all','live','finished','upcoming'].map((v,i)=>new Option(t[i+2],v)));
const day=()=>new Date().toISOString().slice(0,10); // Date buckets use UTC; kickoff times use your local timezone.
const errorLabels={provider_quota_exhausted:'API günlük istek limiti doldu.',provider_rate_limited:'API kısa süreli yoğun; birkaç dakika içinde yeniden denenecek.',provider_auth_failed:'API erişim anahtarı kabul edilmedi.',provider_plan_restricted:'API planı bu veriye erişim vermiyor.',provider_timeout:'Veri sağlayıcısı zamanında yanıt vermedi.',provider_unavailable:'Veri sağlayıcısına erişilemiyor.'};
el('date').value=day();el('date').max=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
let matches=[],lastData=null,inflight=false;
const live=new Set(['1H','HT','2H','ET','BT','P','LIVE']),finished=new Set(['FT','AET','PEN']),priority=[2,3,848,39,140,135,78,61,203,13];
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function teamCell(t,cls){const s=node('span','',cls);const a=document.createElement('a');a.href='/world/team/?id='+t.id+(atlasLocale==='en'?'':'&lang='+atlasLocale);a.textContent=t.name;s.append(a);return s}
function render(){
 const status=el('status').value,league=el('league').value,q=el('search').value.trim().toLocaleLowerCase(atlasLocale);
 const rows=matches.filter(m=>(!league||String(m.league.id)===league)&&(!q||[m.home.name,m.away.name,m.league.name,m.league.country].join(' ').toLocaleLowerCase(atlasLocale).includes(q))&&(status==='all'||(status==='live'?live.has(m.status):status==='finished'?finished.has(m.status):m.status==='NS')));
 rows.sort((a,b)=>{const rank=m=>priority.includes(m.league.id)?priority.indexOf(m.league.id):100;return rank(a)-rank(b)||a.league.country.localeCompare(b.league.country)||a.league.id-b.league.id||a.date.localeCompare(b.date)});
 const groups=new Map();for(const m of rows){if(!groups.has(m.league.id))groups.set(m.league.id,[]);groups.get(m.league.id).push(m)}
 el('scores').replaceChildren();
 for(const list of groups.values()){
  const section=node('section','','live-group');const h=node('h2');const la=document.createElement('a');la.href='/world/league/?id='+list[0].league.id+(atlasLocale==='en'?'':'&lang='+atlasLocale);la.textContent=list[0].league.country+' · '+list[0].league.name;h.append(la);section.append(h);
  for(const m of list){const row=node('div','','live-row');const isLive=live.has(m.status);row.append(node('span',isLive?statusLabel(m.status,m.elapsed):(m.status==='NS'?new Intl.DateTimeFormat(atlasLocale,{hour:'2-digit',minute:'2-digit'}).format(new Date(m.date)):statusLabel(m.status)),'match-status'+(isLive?' is-live':'')),teamCell(m.home,'home'),node('strong',(m.goals.home??'–')+' : '+(m.goals.away??'–'),'score'),teamCell(m.away,'away'));if(m.score?.penalty?.home!=null)row.append(node('small','PEN '+m.score.penalty.home+' : '+m.score.penalty.away,'penalties'));if(m.prediction){const p=m.prediction;row.append(oddsBar(wdl(p.expectedHome,p.drawRate),[m.home.name,atlasTranslate('Draw','Beraberlik'),m.away.name]));if(m.status!=='NS')row.append(node('small',atlasTranslate('Pre-match probabilities','Maç öncesi olasılıklar'),'prematch-note'));if(m.status!=='NS'&&m.goals.home!=null&&!['PST','CANC','ABD'].includes(m.status)){
 // Elo if the match ended now: the same update as the live table (K=12; in European cups a tenth goes to the leagues).
 const out=m.goals.home>m.goals.away?1:m.goals.home===m.goals.away?.5:0,share=[2,3,848].includes(m.league.id)?.9:1,gd=Math.abs(m.goals.home-m.goals.away),g=12*(out-p.expectedHome)*share*(gd<=1?1:gd===2?1.5:(11+gd)/8),f=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1);
 row.append(node('small',(isLive?atlasTranslate('If it ends like this: ','Bu skorla biterse: '):atlasTranslate('Elo change: ','Elo değişimi: '))+m.home.name+' '+f(g)+' · '+m.away.name+' '+f(-g),'elo-swing'));}}if(!m.prediction&&[39,140,135,78,61,203,94,88,144,197,2,3,848].includes(m.league.id))row.append(node('small',atlasTranslate('No estimate: one of the clubs has no rating yet, or none was available before kickoff.','Tahmin yok: kulüplerden biri henüz puanlanmadı ya da başlama saatinden önce tahmin hesaplanamadı.'),'prematch-note'));section.append(row)}
  el('scores').append(section);
 }
 if(!rows.length)el('scores').append(node('p',t[10]));
}
async function refresh(){
 if(inflight||document.hidden)return;inflight=true;el('refresh').disabled=true;
 try{const r=await fetch('/api/fixtures?date='+el('date').value);if(!r.ok)throw Error();const d=await r.json();lastData=d;matches=d.fixtures||[];
 const selected=el('league').value;const leagues=[...new Map(matches.map(m=>[m.league.id,m.league])).values()].sort((a,b)=>a.country.localeCompare(b.country)||a.name.localeCompare(b.name));
 el('league').replaceChildren(new Option(t[6],''),...leagues.map(l=>new Option(l.country+' · '+l.name,l.id)));if(leagues.some(l=>String(l.id)===selected))el('league').value=selected;
 el('state').textContent=d.updatedAt?t[7]+': '+new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(d.updatedAt)):t[8];
 el('warning').textContent=d.error||d.stale?t[9]+(atlasLocale==='tr'&&d.error?' '+(errorLabels[d.error]||d.error):''):'';el('state').textContent+=atlasLocale==='tr'?' · Maç günü: UTC; saatler: yerel':' · Match date: UTC; times: local';render();
 }catch{el('warning').textContent=t[9]}finally{inflight=false;el('refresh').disabled=false}
}
for(const id of ['search','league','status'])el(id).addEventListener('input',render);
el('date').onchange=()=>{matches=[];render();refresh()};el('refresh').onclick=refresh;
// Poll on the server's schedule (nextAttempt), not every minute; pause while the tab is hidden.
let pollTimer;function schedule(){clearTimeout(pollTimer);const next=lastData?.nextAttempt?Math.max(60000,Math.min(15*60000,lastData.nextAttempt-Date.now()+20000)):5*60000;pollTimer=setTimeout(async()=>{await refresh();schedule()},next)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh().then(schedule)}});refresh().then(schedule);
