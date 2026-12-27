const languages={en:'English',tr:'Türkçe',es:'Español',fr:'Français',ar:'العربية',pt:'Português',de:'Deutsch',it:'Italiano',nl:'Nederlands'};
const columns=['es','fr','ar','pt','de','it','nl'];
Object.assign(atlasMessages,{
 'Pre-match model':['Modelo prepartido','Modèle avant match','توقعات ما قبل المباراة','Modelo pré-jogo','Vor dem Spiel','Modello prepartita','Model vóór de wedstrijd'],
 'Fixtures':['Próximos partidos','Calendrier','جدول المباريات','Próximos jogos','Spielplan','Calendario','Speelschema'],
 'Fixture feed pending':['Los próximos partidos aparecerán al conectar el calendario.','Les rencontres à venir apparaîtront après la connexion du calendrier.','ستظهر المباريات القادمة بعد ربط مصدر الجدول.','Os próximos jogos aparecerão após a ligação ao calendário.','Die nächsten Spiele erscheinen nach Anbindung des Spielplans.','Le prossime partite appariranno dopo il collegamento al calendario.','Komende wedstrijden verschijnen zodra het speelschema is aangesloten.'],
 'Reconstructed':['Estimaciones retrospectivas con datos anteriores al partido. Orden: victoria del equipo, empate, derrota.','Estimations reconstituées avec les données antérieures au match. Victoire de l’équipe, nul, défaite.','تقديرات أعيد حسابها من بيانات ما قبل المباراة: فوز الفريق، تعادل، خسارة.','Estimativas reconstruídas com dados anteriores ao jogo: vitória da equipa, empate, derrota.','Rückblickende Modellwerte aus Daten vor dem Spiel: Sieg des Teams, Remis, Niederlage.','Stime ricostruite con dati precedenti alla partita: vittoria della squadra, pareggio, sconfitta.','Gereconstrueerd uit gegevens van vóór de wedstrijd: winst van het team, gelijkspel, verlies.'],
 'Estimates':['Estimaciones del modelo','Estimations du modèle','تقديرات النموذج','Estimativas do modelo','Modellschätzung','Stime del modello','Modelschatting'],
 'Confederation':['Confederación','Confédération','الاتحاد القاري','Confederação','Konföderation','Confederazione','Confederatie'],
 'No ranked clubs for this year':['No hay clubes clasificados para este año','Aucun club classé pour cette année','لا توجد أندية مصنفة لهذا العام','Nenhum clube classificado neste ano','Keine Vereine in der Rangliste für dieses Jahr','Nessun club in classifica per quest’anno','Geen clubs in de ranglijst voor dit jaar'],
 'Confederation rank':['Posición en la confederación','Classement dans la confédération','الترتيب في الاتحاد القاري','Posição na confederação','Platzierung in der Konföderation','Posizione nella confederazione','Positie in de confederatie'],
 'Wales':['Gales','Pays de Galles','ويلز','País de Gales','Wales','Galles','Wales'],
 'Northern Ireland':['Irlanda del Norte','Irlande du Nord','أيرلندا الشمالية','Irlanda do Norte','Nordirland','Irlanda del Nord','Noord-Ierland'],
 'Scotland':['Escocia','Écosse','اسكتلندا','Escócia','Schottland','Scozia','Schotland'],
 'No leagues in the archive':['No hay ligas en el archivo','Aucun championnat dans les archives','لا توجد دوريات في الأرشيف','Sem ligas no arquivo','Keine Ligen im Archiv','Nessun campionato in archivio','Geen competities in het archief'],
 'Language':['Idioma','Langue','اللغة','Idioma','Sprache','Lingua','Taal']
});
function preferredLanguage(){
 // A language in the address holds for the rest of the visit (review 26 Dec 2026: from the Turkish Daily a match
 // page opened in English): kept for this tab, and as the preference only where none was chosen in the menu.
 let pref=null,visit=null;const asked=new URLSearchParams(location.search).get('lang');
 try{if(Object.hasOwn(languages,asked))sessionStorage.setItem('elo-atlas:visit',asked);visit=sessionStorage.getItem('elo-atlas:visit')}catch{}
 try{pref=JSON.parse(localStorage.getItem('elo-atlas:lang'));if(!pref&&Object.hasOwn(languages,asked))localStorage.setItem('elo-atlas:lang',JSON.stringify(asked))}catch{}
 return [asked,visit,pref,...(navigator.languages||[])].map(v=>String(v||'').split('-')[0]).find(v=>Object.hasOwn(languages,v))||'en';
}
let atlasLocale=preferredLanguage();
// One line under every accuracy table: which evaluation it comes from (review 25 Dec 2026: a label kept an old
// match count). Every value is read from the evaluation file, never typed into a page.
function evaluationStamp(d,matches){
 const m=d.matchSet,t=atlasTranslate,int=x=>x.toLocaleString(atlasLocale),on=String(d.evaluated||d.date);
 return '<p class="evalStamp"><small>'+t('Evaluation ','Değerlendirme ')+on.replace(/-/g,'')+'-'+m.matches+' · '+t('model ','model ')+d.model+' · '+t('run on ','çalıştırma ')+on+' · '+t('data ','veri ')+m.from+' → '+m.through+' · '+int(matches??m.matches)+t(' matches',' maç')+' · '+
  t('left out: shoot-outs and clubs with fewer than ','dışarıda: penaltıyla bitenler ve arşivde ')+m.minEarlierMatches+t(' earlier matches',' maçtan az geçmişi olan kulüpler')+'</small></p>';
}
// A table wider than a narrow phone scrolls inside its own box, not the page (review 25 Dec 2026, 320 px).
function wrapTables(root){
 for(const b of root.querySelectorAll('table'))if(getComputedStyle(b.parentElement).overflowX==='visible'){const w=document.createElement('div');w.style.overflowX='auto';b.before(w);w.append(b)}
}
function atlasTranslate(en,tr){return atlasLocale==='tr'?tr:atlasLocale==='en'?en:atlasMessages[en]?.[columns.indexOf(atlasLocale)]??en}
function languageControl(){
 const s=document.getElementById('lang');document.documentElement.lang=atlasLocale;document.documentElement.dir=atlasLocale==='ar'?'rtl':'ltr';
 // Phones: the two-letter code (the full name did not fit: "Türk"); the full name stays in the tooltip.
 const narrow=matchMedia('(max-width:440px)').matches;
 s.replaceChildren(...Object.entries(languages).map(([code,name])=>{const o=new Option(narrow?code.toUpperCase():name,code);o.title=name;return o}));s.value=atlasLocale;s.title=languages[atlasLocale]||'';s.setAttribute('aria-label',atlasTranslate('Language','Dil'));
 s.onchange=()=>{const u=new URL(location.href);u.searchParams.set('lang',s.value);try{localStorage.setItem('elo-atlas:lang',JSON.stringify(s.value))}catch{}location.replace(u)};
 // Site-wide statistics filter, next to the language menu: every page that ranks clubs or coaches
 // reads statScope(). Kept per browser; ?scope= in a link overrides it.
 // Only on pages that read it (rankings, coaches, archive tables, peaks): elsewhere it did nothing but reload.
 const usesScope=!!document.querySelector('script[src*="atlas.js"],script[src*="coach-board.js"],script[src*="archive.js"]')||/^\/peaks\//.test(location.pathname);
 if(usesScope&&!document.getElementById('statScope')){
  const k=document.createElement('select');k.id='statScope';k.className='scopeSwitch';k.setAttribute('aria-label',atlasTranslate('Statistics filter','İstatistik filtresi'));
  k.append(new Option(atlasTranslate('All leagues','Tüm ligler'),'all'),...Object.keys(leagueGroups).map(c=>new Option(leagueGroupLabel(c),c)));k.value=statScope();
  k.onchange=()=>{try{localStorage.setItem('ordinal:scope',JSON.stringify(k.value))}catch{}const u=new URL(location.href);u.searchParams.delete('confederation');if(k.value==='all')u.searchParams.delete('scope');else u.searchParams.set('scope',k.value);location.replace(u)};
  s.before(k);
 }
}
function statScope(){
 const q=new URLSearchParams(location.search).get('scope');if(q==='all'||leagueGroups[q]){try{localStorage.setItem('ordinal:scope',JSON.stringify(q))}catch{}return q}
 try{const v=JSON.parse(localStorage.getItem('ordinal:scope'));if(leagueGroups[v])return v}catch{}
 return 'all';
}
// A club match counts for a league group when it is a top-flight match in one of the group's
// leagues, or a European club competition match of a club that played in one that season (±1 year).
const scopeInternational=new Set(['UEFA CL','UEFA EL','UEFA CONF L','UEFA SC','Fifa Club']);
function inLeagueScope(match,teamMatches,scope){
 if(!leagueGroups[scope])return true;
 const countries=leagueGroups[scope];if(countries.includes(match[2]))return true;
 if(!scopeInternational.has(match[2]))return false;
 const y=Number(match[0].slice(0,4));
 return (teamMatches||[]).some(m=>countries.includes(m[2])&&Math.abs(Number(m[0].slice(0,4))-y)<=1);
}
const englishRegions=new Intl.DisplayNames('en',{type:'region'});
const regionByName=new Map();
function normalizeCountry(name){return (name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[-’']/g,' ').replace(/\s+/g,' ').trim()}
for(let a=65;a<91;a++)for(let b=65;b<91;b++){
 const code=String.fromCharCode(a,b);
 if(new Intl.Locale('und-'+code).region!==code)continue;
 const name=englishRegions.of(code);
 if(name!==code)regionByName.set(normalizeCountry(name),code.toLowerCase());
}
Object.entries({
 england:'gb-eng',scotland:'gb-sct',wales:'gb-wls','northern ireland':'gb-nir',
 france:'fr',turkey:'tr','united states':'us',usa:'us','saudi arabia':'sa',
 'south korea':'kr','korea republic':'kr','north korea':'kp','korea dpr':'kp',
 'republic of ireland':'ie','ireland republic':'ie','ivory coast':'ci',iran:'ir','china pr':'cn',
 'czech republic':'cz','cape verde':'cv',russia:'ru','dr congo':'cd',congo:'cg',
 'chinese taipei':'tw',kosovo:'xk','bosnia herzegovina':'ba','bosnia and herzegovina':'ba',
 'west germany':'de',czechoslovakia:'cz',bonaire:'bq','hong kong':'hk',macau:'mo',myanmar:'mm',
 palestine:'ps','saint kitts and nevis':'kn','saint lucia':'lc','saint martin':'mf',
 'saint vincent and the grenadines':'vc',tahiti:'pf','united states virgin islands':'vi'
}).forEach(([name,code])=>regionByName.set(name,code));
function teamMark(country){
 const code=regionByName.get(normalizeCountry(country));
 if(!code)return document.createDocumentFragment();
 const image=document.createElement('img');
 image.className='flagMark';image.alt='';image.width=24;image.height=16;
 image.addEventListener('error',()=>image.remove(),{once:true});
 image.src='/flags/'+code+'.png';
 return image;
}
const clubCountryOverrides={
 '24bcdf7b1e67a5a9':'monaco',
 '74044dd2d69a0fb3':'new-zealand',
};
function clubCountry(id,country){return clubCountryOverrides[id]||country}
const confederations={
 uefa:'UEFA',conmebol:'CONMEBOL',concacaf:'Concacaf',afc:'AFC',caf:'CAF',ofc:'OFC',
};
const federationCountries={
 uefa:'albania andorra armenia austria azerbaijan belarus belgium bosnia-herzegovina bulgaria croatia cyprus czech-republic denmark england estonia faroe-islands finland france georgia germany gibraltar greece hungary iceland ireland-republic israel italy kazakhstan kosovo latvia liechtenstein lithuania luxembourg malta moldova monaco montenegro netherlands north-macedonia northern-ireland norway poland portugal romania russia san-marino scotland serbia slovakia slovenia spain sweden switzerland turkey ukraine wales',
 conmebol:'argentina bolivia brazil chile colombia ecuador paraguay peru uruguay venezuela',
 concacaf:'canada el-salvador mexico united-states',
 afc:'australia china-pr japan korea-republic saudi-arabia',
 caf:'egypt morocco south-africa',
 ofc:'new-zealand',
};
const federationsByCountry=new Map(Object.entries(federationCountries)
 .flatMap(([group,countries])=>countries.split(' ').map(country=>[country,group])));
function clubConfederation(id,country,year){
 const land=clubCountry(id,country);
 if(land==='australia'&&year<2006)return 'ofc';
 if(land==='kazakhstan'&&year<2002)return 'afc';
 return federationsByCountry.get(land);
}
// League groups by today's UEFA association ranking (5-year coefficient, November 2026):
// one list for the club board and the coach rankings (coach_rankings.py reads league-groups.json).
// League groups (UEFA country ranking, Nov 2026). Rest of Europe: every other UEFA league.
const TOP5=['england','italy','spain','germany','france'],SIX_TEN=['portugal','belgium','netherlands','turkey','greece'];
const leagueGroups={'top-5':TOP5,'top-10':[...TOP5,...SIX_TEN],'top-6-10':SIX_TEN,
 'rest-europe':'albania andorra armenia austria azerbaijan belarus bosnia-herzegovina bulgaria croatia cyprus czech-republic denmark estonia faroe-islands finland georgia gibraltar hungary iceland ireland-republic israel kazakhstan kosovo latvia liechtenstein lithuania luxembourg malta moldova montenegro north-macedonia northern-ireland norway poland romania russia san-marino scotland serbia slovakia slovenia sweden switzerland ukraine wales'.split(' ')};
const leagueGroupLabel=code=>({'top-5':atlasTranslate('Top 5 leagues','Top 5 lig'),'top-10':atlasTranslate('Top 10 leagues','Top 10 lig'),
 'top-6-10':atlasTranslate('Leagues 6–10','6–10. ligler'),'rest-europe':atlasTranslate('Rest of Europe','Avrupa\'nın geri kalanı')})[code]||code;
// Clubs in the top flight of every league of the group (foreign members such as Monaco included).
function leagueGroupRows(snapshot,code){
 const ids=new Set();for(const country of leagueGroups[code])for(const r of leagueRows(snapshot,country))ids.add(r[6]);
 return snapshot.rows.filter(r=>ids.has(r[6]));
}
function confederationRows(snapshot,group){
 const year=Number(snapshot.date.slice(0,4));
 const rows=new Map([...snapshot.rows,...Object.values(snapshot.cupRatings||{})].map(row=>[row[6],row]));
 return [...rows.values()].filter(row=>group==='world'||clubConfederation(row[6],row[1],year)===group)
  .sort(byElo);
}
// One ranking rule on every page: Elo as shown (one decimal) decides the place, equal shown ratings
// share it (39=) and are listed by name. The archive keeps ratings to one decimal, so a finer order
// between clubs that have not played since would be invented.
const eloKey=x=>Math.round(x*10);
function byElo(a,b){return eloKey(b[2])-eloKey(a[2])||a[0].localeCompare(b[0],'en')||String(a[6]).localeCompare(String(b[6]))}
function eloPlace(values,v){let above=0,same=0;const k=eloKey(v);for(const x of values){const y=eloKey(x);if(y>k)above++;else if(y===k)same++}return {place:above+1,tied:same>1,text:'#'+(above+1)+(same>1?'=':'')}}
// Expected score E equals P(win) + half P(draw). Scale draws with rating balance.
function wdl(e,drawRate){
 const d=4*drawRate*e*(1-e);return pct100([e-d/2,d,1-e-d/2]);
}
// Readable model name for a stored estimate. Live estimate names before v3: 'ordinal-live-v2' (rating
// model v1, until 18 Dec 2026) and 'ordinal-live-v3' (rating model v2, 18-20 Dec 2026).
// Every stored estimate names the model version and how it was made: 'archive' = from the weekly
// archive rating (matches before the live feed caught up), 'live' = from the live rating at kick-off.
function modelKind(m){return /archive/.test(m||'')?'archive':'live'}
function modelFullLabel(m){const v=modelLabel(m);return v==='—'?v:v+' · '+(modelKind(m)==='archive'?atlasTranslate('archive rating','arşiv puanı'):atlasTranslate('live rating','canlı puan'))}
function modelLabel(m){return /^ordinal-xi(-archive)?-v4/.test(m||'')?'model v4':/^ordinal-xi(-archive)?-v3/.test(m||'')?'model v3':m==='ordinal-live-v3'||/archive-v2/.test(m||'')?'model v2':m==='ordinal-live-v2'||/archive-v1|^ordinal-xi-archive$/.test(m||'')?'model v1':m||'—'}
// Three probabilities as whole percentages that add up to 100 (largest remainders).
function pct100(p){
 const pct=p.map(n=>Math.floor(n*100)),remaining=100-pct.reduce((a,b)=>a+b,0);
 const order=p.map((n,i)=>[n*100-pct[i],i]).sort((a,b)=>b[0]-a[0]);
 for(let i=0;i<remaining;i++)pct[order[i][1]]++;
 return pct;
}
function oddsBar(pct,labels){
 const wrap=document.createElement('span');wrap.className='odds';wrap.dir='ltr';
 pct.forEach((value,i)=>{const chip=document.createElement('span');chip.className='odd'+i;chip.textContent=value+'%';chip.title=labels[i]+' '+value+'%';wrap.append(chip)});
 wrap.setAttribute('aria-label',labels.map((l,i)=>l+' '+pct[i]+'%').join(', '));return wrap;
}
function fixtures(rows){
 const section=document.getElementById('fixtures');if(!section)return;
 section.replaceChildren();const title=document.createElement('h2');title.textContent=atlasTranslate('Fixtures','Fikstür');section.append(title);
 if(!rows.length){const link=document.createElement('a');link.href='/live/?lang='+atlasLocale;link.textContent=term('live')+' · '+atlasTranslate('Fixtures','Fikstür');section.append(link);return}
 for(const f of rows){const row=document.createElement('div');row.className='fixtureRow';const time=document.createElement('time');time.dateTime=f.kickoff;time.textContent=new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(f.kickoff));const name=document.createElement('strong');name.textContent=f.home+' – '+f.away;row.append(time,name);
 if(Number.isFinite(f.preMatchExpectedHome)&&Number.isFinite(f.preMatchDrawRate))row.append(oddsBar(wdl(f.preMatchExpectedHome,f.preMatchDrawRate),[atlasTranslate('Home win','Ev kazanır'),atlasTranslate('Draw','Beraberlik'),atlasTranslate('Away win','Deplasman kazanır')]));section.append(row)}
}

const archiveTerms = {
 live:['Live scores','Canlı skorlar','Resultados en directo','Scores en direct','نتائج مباشرة','Placares ao vivo','Live-Ergebnisse','Risultati in diretta','Live scores'],
 cups:['Cups','Kupalar','Copas','Coupes','البطولات','Copas','Pokale','Coppe','Bekers'],
 coaches:['Coaches','Teknik direktörler','Entrenadores','Entraîneurs','المدربون','Treinadores','Trainer','Allenatori','Trainers'],
 coach:['Head coach','Teknik direktör','Entrenador','Entraîneur','المدرب','Treinador','Trainer','Allenatore','Trainer'],
 libertadores:Array(9).fill('Copa Libertadores'),
 'champions-league':['UEFA Champions League','UEFA Şampiyonlar Ligi','Liga de Campeones','Ligue des champions','دوري أبطال أوروبا','Liga dos Campeões','Champions League','Champions League','Champions League'],
 'europa-league':['UEFA Europa League','UEFA Avrupa Ligi','Liga Europa','Ligue Europa','الدوري الأوروبي','Liga Europa','Europa League','Europa League','Europa League'],
 'conference-league':['UEFA Conference League','UEFA Konferans Ligi','Liga Conferencia','Ligue Conférence','دوري المؤتمر الأوروبي','Liga Conferência','Conference League','Conference League','Conference League'],
 'world-cup':['FIFA World Cup','FIFA Dünya Kupası','Copa Mundial','Coupe du monde','كأس العالم','Copa do Mundo','Weltmeisterschaft','Coppa del Mondo','Wereldkampioenschap'],
 euro:['UEFA European Championship','UEFA Avrupa Şampiyonası','Eurocopa','Championnat d’Europe','بطولة أمم أوروبا','Campeonato Europeu','Europameisterschaft','Campionato europeo','Europees kampioenschap'],
 scope:['World and continental championships, qualifiers and Nations Leagues','Dünya ve kıta şampiyonaları, elemeleri ve Uluslar Ligi maçları','Campeonatos mundiales y continentales, eliminatorias y Ligas de Naciones','Championnats mondiaux et continentaux, qualifications et Ligues des nations','بطولات العالم والقارات والتصفيات ودوريات الأمم','Campeonatos mundiais e continentais, eliminatórias e Ligas das Nações','Welt- und Kontinentalmeisterschaften, Qualifikation und Nations Leagues','Mondiali, tornei continentali, qualificazioni e Nations League','Wereld- en continentale kampioenschappen, kwalificaties en Nations Leagues'],
 period:['Calendar year','Takvim yılı','Año natural','Année civile','السنة الميلادية','Ano civil','Kalenderjahr','Anno solare','Kalenderjaar'],
 record:['Recorded matches','Arşivdeki maçlar','Partidos registrados','Matchs archivés','المباريات المسجلة','Partidas registradas','Erfasste Spiele','Partite registrate','Geregistreerde wedstrijden'],
 source:['Source','Kaynak','Fuente','Source','المصدر','Fonte','Quelle','Fonte','Bron'],
 pens:['Penalties','Penaltılar','Penaltis','Tirs au but','ركلات الترجيح','Pênaltis','Elfmeterschießen','Rigori','Strafschoppen']
};
function term(key){return archiveTerms[key][Object.keys(languages).indexOf(atlasLocale)]}
function archiveLink(label,href){const a=document.createElement('a');a.textContent=label;a.href=href;return a}
function coachAt(tenures,mode,id,day){return tenures.find(c=>c.mode===mode&&c.id===id&&c.start<=day&&day<=c.end)}
function coachLink(c){return archiveLink(c.name,'/coaches/'+c.slug+'/')}

Object.assign(archiveTerms,{
 teamPerformance:['Team performance','Takım bazında performans','Rendimiento por equipo','Bilan par équipe','الأداء حسب الفريق','Desempenho por equipe','Bilanz je Team','Rendimento per squadra','Prestaties per team'],
 allTeams:['All teams','Tüm takımlar','Todos los equipos','Toutes les équipes','جميع الفرق','Todas as equipes','Alle Teams','Tutte le squadre','Alle teams'],
 winRate:['Win rate','Galibiyet oranı','Porcentaje de victorias','Taux de victoires','نسبة الفوز','Taxa de vitórias','Siegquote','Percentuale di vittorie','Winstpercentage'],
 eloPower:['Elo power ranking','Elo güç sıralaması','Clasificación Elo','Classement Elo','ترتيب القوة حسب إيلو','Classificação Elo','Elo-Rangliste','Classifica Elo','Elo-ranglijst'],
 eloUnavailable:['Elo data unavailable for this year','Bu yıl için Elo verisi yok','No hay datos Elo para este año','Données Elo indisponibles pour cette année','بيانات إيلو غير متاحة لهذا العام','Sem dados Elo para este ano','Für dieses Jahr sind keine Elo-Daten verfügbar','Dati Elo non disponibili per questo anno','Geen Elo-gegevens voor dit jaar'],
 powerTeams:['teams','takım','equipos','équipes','فرق','equipes','Teams','squadre','teams'],
 eloForm:['Form','Form','Forma','Forme','الأداء','Forma','Form','Forma','Vorm'],
 leaguesCompare:['Compare leagues','Ligleri karşılaştır','Comparar ligas','Comparer les ligues','مقارنة الدوريات','Comparar ligas','Ligen vergleichen','Confronta i campionati','Vergelijk competities'],
 avgElo:['Average Elo','Ortalama Elo','Elo medio','Elo moyen','متوسط إيلو','Elo médio','Mittleres Elo','Elo medio','Gemiddelde Elo'],
 latestResult:['Latest league result','Son lig maçı','Último resultado de liga','Dernier résultat de ligue','آخر نتيجة في الدوري','Último resultado da liga','Letztes Ligaergebnis','Ultimo risultato di campionato','Laatste competitiewedstrijd'],
 leagueMethod:['Each club has equal weight. A league appears when it has recorded matches in the selected year. Club Elo values come from that year’s archive snapshot.','Her takım eşit ağırlıklıdır. Seçilen yılda maç kaydı bulunan ligler gösterilir. Takım Elo değerleri o yılın arşiv kapanışından alınır.','Cada club tiene el mismo peso. Se muestran ligas con partidos registrados en el año seleccionado. El Elo de los clubes procede de la instantánea de ese año.','Chaque club a le même poids. Seules les ligues avec des matchs archivés pour l’année choisie apparaissent. Les valeurs Elo proviennent de l’archive de cette année.','لكل نادٍ الوزن نفسه. تُعرض الدوريات التي لها مباريات مسجلة في السنة المحددة. تُستخدم قيم إيلو من أرشيف تلك السنة.','Cada clube tem o mesmo peso. São mostradas as ligas com jogos registados no ano escolhido. O Elo vem do arquivo desse ano.','Jeder Club hat dasselbe Gewicht. Angezeigt werden Ligen mit erfassten Spielen im gewählten Jahr. Die Elo-Werte stammen aus dem Jahresarchiv.','Ogni club ha lo stesso peso. Sono mostrati i campionati con partite registrate nell’anno selezionato. I valori Elo provengono dall’archivio di quell’anno.','Elke club telt even zwaar. Alleen competities met wedstrijden in het gekozen jaar worden getoond. De Elo-waarden komen uit het jaararchief.'],
 perMatch:['Per match','Maç başına','Por partido','Par match','لكل مباراة','Por jogo','Pro Spiel','A partita','Per wedstrijd'],
 leaguePhase:['League phase standings','Lig aşaması puan durumu','Clasificación de la fase liga','Classement de la phase de ligue','ترتيب مرحلة الدوري','Classificação da fase de liga','Ligaphasentabelle','Classifica fase campionato','Stand competitiefase'],
 played:['Played','Oynanan','Jugados','Joués','لعب','Jogos','Spiele','Giocate','Gespeeld'],
 goalsFor:['Goals for','Atılan gol','Goles a favor','Buts pour','له','Golos marcados','Tore','Gol fatti','Doelpunten voor'],
 goalsAgainst:['Goals against','Yenilen gol','Goles en contra','Buts contre','عليه','Golos sofridos','Gegentore','Gol subiti','Doelpunten tegen'],
 goalDifference:['Goal difference','Averaj','Diferencia de goles','Différence de buts','فارق الأهداف','Diferença de golos','Tordifferenz','Differenza reti','Doelsaldo'],
 qualificationZones:['1–8 round of 16 · 9–24 play-offs · 25–36 eliminated at league close','1–8 son 16 · 9–24 play-off · 25–36 lig sonunda elenir','1–8 octavos · 9–24 repesca · 25–36 eliminados al cierre','1–8 huitièmes · 9–24 barrages · 25–36 éliminés en fin de phase','١–٨ دور الـ١٦ · ٩–٢٤ الملحق · ٢٥–٣٦ الإقصاء','1–8 oitavos · 9–24 play-off · 25–36 eliminados no fim','1–8 Achtelfinale · 9–24 Play-offs · 25–36 am Ende ausgeschieden','1–8 ottavi · 9–24 spareggi · 25–36 eliminati a fine fase','1–8 achtste finales · 9–24 play-offs · 25–36 uitgeschakeld na de laatste ronde'],
 extra:['Points above expectation','Beklenti üstü puan','Puntos sobre lo esperado','Points au-dessus des attentes','النقاط فوق المتوقع','Pontos acima do esperado','Punkte über Erwartung','Punti oltre le attese','Punten boven verwachting'],
 actual:['Points','Puan','Puntos','Points','النقاط','Pontos','Punkte','Punti','Punten'],
 expected:['Expected points','Beklenen puan','Puntos esperados','Points attendus','النقاط المتوقعة','Pontos esperados','Erwartete Punkte','Punti attesi','Verwachte punten'],
 coverage:['Matches with an identified coach','Teknik direktörü belirlenen maçlar','Partidos con entrenador identificado','Matchs avec entraîneur identifié','مباريات بمدرب معروف','Jogos com treinador identificado','Spiele mit bekanntem Trainer','Partite con allenatore identificato','Wedstrijden met bekende trainer'],
 managed:['Teams coached','Çalıştırdığı takımlar','Equipos dirigidos','Équipes entraînées','الفرق التي دربها','Equipes treinadas','Trainierte Teams','Squadre allenate','Gecoachte teams'],
 searchCoach:['Search coaches','Teknik direktör ara','Buscar entrenadores','Chercher un entraîneur','ابحث عن مدرب','Buscar treinadores','Trainer suchen','Cerca allenatore','Zoek trainers'],
 career:['Career history','Kariyer geçmişi','Trayectoria','Parcours','المسيرة التدريبية','Carreira','Karriere','Carriera','Loopbaan'],
 observed:['First and last recorded match','İlk ve son kayıtlı maç','Primer y último partido registrado','Premier et dernier match archivé','أول وآخر مباراة مسجلة','Primeiro e último jogo registrado','Erstes und letztes erfasstes Spiel','Prima e ultima partita registrata','Eerste en laatste geregistreerde wedstrijd'],
 coachImpact:['Coach impact','Teknik direktör etki puanı','Impacto del entrenador','Impact de l’entraîneur','أثر المدرب','Impacto do treinador','Trainereinfluss','Impatto dell’allenatore','Trainersimpact'],
 teamEloChange:['Team Elo change','Takım Elo değişimi','Cambio Elo del equipo','Variation Elo de l’équipe','تغير إيلو الفريق','Variação Elo da equipe','Team-Elo-Änderung','Variazione Elo della squadra','Elo-verandering team'],
 coachImpactFormula:['Coach impact = the Elo his team gained above expectation. Clubs: 12 × (result − pre-match expected score) × goal-margin weight (1 up to one goal, 1.5 for two, (11 + n) ÷ 8 beyond). National teams: 32 × (result − expected score), at most ±20. A win counts 1, a draw 0.5, a loss 0.','Teknik direktör etki puanı = takımının beklentinin üstünde kazandığı Elo. Kulüpler: 12 × (sonuç − maç öncesi beklenen skor) × gol farkı ağırlığı (bir farka kadar 1, iki farkta 1,5, daha fazlasında (11 + n) ÷ 8). Millî takımlar: 32 × (sonuç − beklenen skor), en fazla ±20. Galibiyet 1, beraberlik 0,5, mağlubiyet 0 sayılır.'],
 nationalCap:['National teams can gain or lose up to 20 Elo points per match.','Millî takımlar maç başına en fazla 20 Elo puanı kazanabilir veya kaybedebilir.','Las selecciones pueden ganar o perder hasta 20 puntos Elo por partido.','Les sélections peuvent gagner ou perdre jusqu’à 20 points Elo par match.','يمكن للمنتخبات كسب أو خسارة حتى ٢٠ نقطة إيلو في المباراة.','As seleções podem ganhar ou perder até 20 pontos Elo por partida.','Nationalteams können pro Spiel bis zu 20 Elo-Punkte gewinnen oder verlieren.','Le nazionali possono guadagnare o perdere fino a 20 punti Elo a partita.','Landenteams kunnen per wedstrijd maximaal 20 Elo-punten winnen of verliezen.'],
 formula:['Points use 3 for a win and 1 for a draw across all competitions. Expected points = 3 × pre-match win probability + draw probability.','Her turnuvada galibiyet 3, beraberlik 1 puan sayılır. Beklenen puan = 3 × maç öncesi galibiyet olasılığı + beraberlik olasılığı.','Victoria: 3 puntos, empate: 1. Puntos esperados = 3 × probabilidad de victoria + probabilidad de empate.','Victoire : 3 points, nul : 1. Points attendus = 3 × probabilité de victoire + probabilité de nul.','الفوز ٣ نقاط والتعادل نقطة. النقاط المتوقعة = ٣ × احتمال الفوز قبل المباراة + احتمال التعادل.','Vitória: 3 pontos, empate: 1. Pontos esperados = 3 × probabilidade de vitória + probabilidade de empate.','Sieg: 3 Punkte, Remis: 1. Erwartete Punkte = 3 × Siegwahrscheinlichkeit + Remiswahrscheinlichkeit.','Vittoria: 3 punti, pareggio: 1. Punti attesi = 3 × probabilità di vittoria + probabilità di pareggio.','Winst: 3 punten, gelijkspel: 1. Verwachte punten = 3 × winstkans + kans op gelijkspel.']
});
function coachImpact(match){
 const outcome=Number(match[4]>match[5])+.5*Number(match[4]===match[5]);
 return 12*(outcome-match[8]);
}
function coachStats(matches,rates){
 let wins=0,draws=0,expected=0,impact=0;
 for(const m of matches){
  wins+=Number(m[4]>m[5]);draws+=Number(m[4]===m[5]);
  const e=m[8],draw=4*rates[m[0].slice(0,4)]*e*(1-e);
  expected+=3*e-draw/2;impact+=coachImpact(m);
 }
 const actual=3*wins+draws;
 return {n:matches.length,wins,draws,losses:matches.length-wins-draws,record:[wins,draws,matches.length-wins-draws].join(' / '),actual,expected,extra:actual-expected,impact};
}
function coachRateLabels(){return [term('extra')+' / '+term('perMatch'),term('coachImpact')+' / '+term('perMatch')]}
function coachRates(s){return [s.n?s.extra/s.n:null,s.n?s.impact/s.n:null]}
function statsLabels(){return [term('record'),atlasTranslate('Wins','Galibiyet'),atlasTranslate('Draws','Beraberlik'),atlasTranslate('Losses','Mağlubiyet'),term('actual'),term('expected'),term('extra'),term('coachImpact'),...coachRateLabels()]}
function metricNumber(value,digits=2,signed=true){
 if(value==null)return '—';
 return new Intl.NumberFormat(atlasLocale,{minimumFractionDigits:digits,maximumFractionDigits:digits,signDisplay:signed?'exceptZero':'auto'}).format(value);
}
function statsValues(s){return statsNumbers(s).map((value,i)=>i<5?value:metricNumber(value,i<8?1:2,i!==5))}
function coachPage(name,slug,teamId){
 const query=new URLSearchParams({id:slug,lang:atlasLocale});
 if(teamId)query.set('team',teamId);
 return archiveLink(name,'/coaches/?'+query);
}
function opponentProfile(match,mode,ids){
 const id=match[10];
 return id&&ids.has(id)?archiveLink(match[1],profileLink(mode,id,match[0].slice(0,4))):match[1];
}

const archiveCupNames={'Copa Lib':'libertadores','UEFA CL':'champions-league','UEFA EL':'europa-league','UEFA CONF L':'conference-league','FIFA World Cup':'world-cup','UEFA Euro':'euro'};
// The real league name of a snapshot league key (england-2 → Championship), shared by every page.
function leagueTitle(k){return ({england:'Premier League','england-2':'Championship','england-3':'League One','england-4':'League Two',spain:'LaLiga',italy:'Serie A',germany:'Bundesliga',france:'Ligue 1',turkey:'Süper Lig','turkey-2':'1. Lig',portugal:'Liga Portugal',netherlands:'Eredivisie',belgium:'Pro League',greece:'Super League',scotland:'Premiership'})[k]||competitionName(k)}
// Ordinal Index: a rating as a percentile of a club's own weekly closes, from 101 quantiles of those
// closes (×10 integers). The team page builds the quantiles from the weekly file and the Ordinal
// Index page reads the same ones from ordinal-index.json, so both show one value for one rating.
function ordinalQuantiles(closes10){const v=[...closes10].sort((a,b)=>a-b),n=v.length,q=[];for(let k=0;k<=100;k++)q.push(v[Math.floor(k*(n-1)/100+0.5)]);return q}
// 100.0 only above every weekly close (a club level with its best week shows at most 99.9).
function ordinalIndexOf(q,elo){const c=elo*10;if(c>q[100])return 100;if(c<=q[0])return 0;let k=0;while(k<99&&q[k+1]<c)k++;const span=q[k+1]-q[k];return Math.min(99.9,Math.round(10*(k+(span>0?(c-q[k])/span:1)))/10)}
// 100 = above every weekly close on record (the all-time high); review Dec 2026: 'Historic peak' at 99.4 read as a record.
const ORDINAL_BANDS=[[100,'All-time high','Tüm zamanların zirvesi'],[99,'Near historic peak','Tarihî zirveye yakın'],[95,'Exceptional','Olağanüstü'],[85,'Very strong','Çok güçlü'],[65,'Strong','Güçlü'],[35,'Typical','Olağan'],[15,'Below average','Ortalamanın altı'],[5,'Weak','Zayıf'],[0,'Historic low range','Tarihî dip bölgesi']];
function ordinalBand(pc){return ORDINAL_BANDS.find(b=>pc>=b[0])}
function competitionName(name){
 if(leagueGroups[name])return leagueGroupLabel(name);
 if(archiveCupNames[name])return term(archiveCupNames[name]);
 const regions={belgium:'BE',england:'GB-ENG',spain:'ES',france:'FR',brazil:'BR',italy:'IT',netherlands:'NL',germany:'DE',turkey:'TR',portugal:'PT',mexico:'MX','united-states':'US','saudi-arabia':'SA'};
 if(name==='england')return ['England','İngiltere','Inglaterra','Angleterre','إنجلترا','Inglaterra','England','Inghilterra','Engeland'][Object.keys(languages).indexOf(atlasLocale)];
 if(regions[name])return new Intl.DisplayNames(atlasLocale,{type:'region'}).of(regions[name]);
 const legacy={'england-3':'EFL League One','england-4':'EFL League Two','turkey-2':'Trendyol 1. Lig','england-2':'EFL Championship','ddr':'DDR-Oberliga','Copa Lib':'Copa Libertadores','Copa Sud':'Copa Sudamericana','UEFA ITC':'UEFA Intertoto Cup','UEFA SC':'UEFA Super Cup','Fifa Club':'FIFA Club World Cup','AFC CL':'AFC Champions League','AFC Pokal':'AFC Cup'};
 const homeNations={scotland:atlasTranslate('Scotland','İskoçya'),wales:atlasTranslate('Wales','Galler'),'northern-ireland':atlasTranslate('Northern Ireland','Kuzey İrlanda')};
 const slugCodes={'macedonia-fyr':'MK','north-macedonia':'MK','korea-republic':'KR','china-pr':'CN','czech-republic':'CZ','bosnia-herzegovina':'BA','ir-iran':'IR','usa':'US','cote-d-ivoire':'CI','congo-dr':'CD','russia':'RU','republic-of-ireland':'IE'};
 const historic={'serbia-and-montenegro':atlasTranslate('Serbia and Montenegro','Sırbistan ve Karadağ'),'yugoslavia':atlasTranslate('Yugoslavia','Yugoslavya'),'ussr':atlasTranslate('Soviet Union','Sovyetler Birliği'),'czechoslovakia':atlasTranslate('Czechoslovakia','Çekoslovakya'),'east-germany':atlasTranslate('East Germany','Doğu Almanya')};
 const code=slugCodes[name]||regionByName.get(normalizeCountry(name));
 // Never show a raw slug: unknown ones become "Words With Capitals".
 const pretty=String(name||'').includes('-')||/^[a-z]/.test(name||'')?String(name).split('-').map(w=>w==='and'||w==='of'?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' '):name;
 return legacy[name]||homeNations[name]||historic[name]||(code?.length===2?new Intl.DisplayNames(atlasLocale,{type:'region'}).of(code.toUpperCase()):pretty)||'—';
}
function orderByColumn(rows,state,get){
 if(state.col==null)return rows;
 const collator=new Intl.Collator(atlasLocale,{numeric:true,sensitivity:'base'});
 return rows.sort((a,b)=>{
  const x=get(a,state.col),y=get(b,state.col);
  if(x==null||y==null)return Number(x==null)-Number(y==null);
  return state.dir*(typeof x==='number'&&typeof y==='number'?x-y:collator.compare(x,y));
 });
}
function sortHeaders(head,state,defaults,update){
 // Each sortable heading keeps its own column key, so a column added later (the home page's Index)
 // does not shift the others.
 function sync(){head.querySelectorAll('th[data-sort-col]').forEach(th=>{const k=th.dataset.sortCol,c=/^\d+$/.test(k)?Number(k):k;th.setAttribute('aria-sort',state.col===c?(state.dir===1?'ascending':'descending'):'none')})}
 head.__sync=sync;
 ;[...head.cells].forEach((th,i)=>{
  if(!defaults[i])return;th.dataset.sortCol=i;
  const b=document.createElement('button');b.type='button';b.className='sortHead';b.textContent=th.textContent;
  b.onclick=()=>{state.dir=state.col===i?-state.dir:defaults[i];state.col=i;sync();update()};
  th.replaceChildren(b)
 });sync();
}
function sortTableBody(body,defaults,state={}){
 const table=body.closest('table'),head=table.tHead.rows[0];
 const update=()=>{
  const rows=orderByColumn([...body.rows],state,(r,i)=>{
   const c=r.cells[i];return c.hasAttribute('data-missing')?null:c.dataset.number!==undefined?Number(c.dataset.number):c.textContent;
  });body.append(...rows);
 };
 sortHeaders(head,state,defaults,update);
 return update;
}

function statsNumbers(s){return [s.n,s.wins,s.draws,s.losses,s.actual,s.expected,s.extra,s.impact,...coachRates(s)]}
function markStats(row,stats){statsNumbers(stats).forEach((v,i)=>{if(v===null)row.cells[i+2].setAttribute('data-missing','');else row.cells[i+2].dataset.number=v})}


const leagues={'england-3':'EFL League One','england-4':'EFL League Two','argentina':'Primera División','scotland':'Scottish Premiership','austria':'Austrian Bundesliga','switzerland':'Swiss Super League','denmark':'Danish Superliga','poland':'Ekstraklasa','greece':'Super League Greece','norway':'Eliteserien','sweden':'Allsvenskan','romania':'SuperLiga','japan':'J1 League','korea-republic':'K League 1','colombia':'Categoría Primera A','chile':'Chilean Primera División','uruguay':'Uruguayan Primera División','croatia':'HNL','czech-republic':'Czech First League','hungary':'Nemzeti Bajnokság I','ukraine':'Ukrainian Premier League','morocco':'Botola Pro','south-africa':'South African Premiership','egypt':'Egyptian Premier League','australia':'A-League Men','china-pr':'Chinese Super League','ecuador':'Ecuadorian Serie A',belgium:'Belgian Pro League','england-2':'EFL Championship','turkey-2':'Trendyol 1. Lig',england:'Premier League',spain:'La Liga',germany:'Bundesliga',italy:'Serie A',france:'Ligue 1',turkey:'Süper Lig',netherlands:'Eredivisie',portugal:'Primeira Liga',brazil:'Brasileirão',mexico:'Liga MX','united-states':'MLS','saudi-arabia':'Saudi Pro League'};
function leagueRows(snapshot,code){
 const membership=snapshot.leagueMembers?.[code];
 const secondTiers=snapshot.secondTiers||{};
 if(membership||/[-][234]$/.test(code)){
  const members=new Set(membership||secondTiers[code]);
  return snapshot.rows.filter(r=>members.has(r[6]));
 }
 const lower=new Set(Object.values(secondTiers).flat());
 return snapshot.rows.filter(r=>(r[1]===code||snapshot.foreignMembers?.[code]?.includes(r[6]))&&!lower.has(r[6]));
}

const formWindows=[5,10,20,50,100];
// "1 team" / "2 teams": English singular for counts; other languages use their own word as given.
// Home advantage of a match between two rated sides, as the model uses it (live-elo.mjs, model.py): 65 between clubs
// of two countries (a European tie) and for nations, the home club's own edge at home, 0 on neutral ground. Until
// 26 Dec 2026 the home page's match tool gave clubs of two countries no advantage at all.
const TIE_HOME=65;
const homeAdvantage=({neutral,cross,nations,edge})=>neutral?0:cross||nations?TIE_HOME:edge??TIE_HOME;
// The match to watch: the most important one in the next 24 hours, else in 7 days, else in 30 (review 26 Dec 2026: a
// match three weeks away stood on the home page on a day with matches).
const pickWatch=(list,now)=>{for(const [span,days] of [['day',1],['week',7],['month',30]]){const m=(list||[]).filter(x=>{const d=(Date.parse(x.date)-now)/864e5;return d>0&&d<=days}).sort((a,b)=>b.index-a.index)[0];if(m)return {span,m}}return null};
// Figures in the Daily's data are written in English ("1,582.4"): in the reader's own format.
const localFigure=v=>String(v??'').replace(/\d[\d,]*(?:\.\d+)?/g,x=>{const dec=(x.split('.')[1]||'').length;return Number(x.replace(/,/g,'')).toLocaleString(atlasLocale,{minimumFractionDigits:dec,maximumFractionDigits:dec})});
// One rounding rule for every page: a number is shown with one decimal, and a change is the difference of the two
// numbers as shown, so the arithmetic on screen adds up (25.3 to 24.7 is -0.6, not -0.5).
const show1=x=>x==null?null:Math.round(x*10)/10;
// Columns a row really shows: phones hide some, and a colspan that counts hidden columns takes width from the
// visible ones in a fixed table (27 Dec 2026: "Ars-ena-l" after a tap on a club).
const shownColumns=row=>[...row.cells].filter(c=>getComputedStyle(c).display!=='none').length||1;
const showPct=p=>p==null?null:Math.round(p*1000)/10;
const diff1=(from,to)=>from==null||to==null?null:Math.round((to-from)*10)/10;   // of two numbers already rounded
// Readable match states instead of provider codes (NS, FT, PST...).
function statusLabel(code,elapsed){
 const t=atlasTranslate,L={NS:t('Not started','Başlamadı'),TBD:t('Time to be confirmed','Saat belli değil'),'1H':t('1st half','1. yarı'),HT:t('Half-time','Devre arası'),'2H':t('2nd half','2. yarı'),ET:t('Extra time','Uzatma'),BT:t('Break','Ara'),P:t('Penalties','Penaltılar'),LIVE:t('Live','Canlı'),FT:t('Full time','Maç sonu'),AET:t('After extra time','Uzatmalar sonunda'),PEN:t('After penalties','Penaltılar sonunda'),UNC:t('Status unconfirmed','Durum doğrulanmadı'),PST:t('Postponed','Ertelendi'),CANC:t('Cancelled','İptal'),ABD:t('Abandoned','Yarıda kaldı'),SUSP:t('Suspended','Durduruldu'),INT:t('Interrupted','Ara verildi'),AWD:t('Awarded','Hükmen'),WO:t('Walkover','Hükmen')};
 const live=['1H','2H','ET','LIVE'].includes(code)&&elapsed!=null;
 return live?elapsed+'′':(L[code]||code);
}
const SINGULAR={teams:'team',leagues:'league',matches:'match',clubs:'club',coaches:'coach',seasons:'season'};
function countText(n,word){return n.toLocaleString(atlasLocale)+' '+(atlasLocale==='en'&&n===1&&SINGULAR[word]?SINGULAR[word]:word)}
function formLabel(size){return term('eloForm')+' · '+size}
function insertFormCells(row,series){
 formWindows.forEach((size,i)=>{
  const cell=row.insertCell();
  cell.classList.add('formColumn');cell.dataset.w=i;   // CSS picks form columns by window, not by position
  const value=series?.[i+1];
  if(value==null){
   cell.textContent='—';
   cell.setAttribute('data-missing','');
   return;
  }
  const count=Math.min(series[0],size);
  cell.textContent=metricNumber(value,1)+(count<size?' *':'');
  cell.title=formCount(count,size);
  cell.dataset.number=value;
  cell.classList.add(value>=0?'up':'down');
 });
}
function formCount(covered,total){if(atlasLocale==='tr'&&covered===total)return 'Son '+total+' maçın tamamı';return covered+' / '+total+' '+term('record').toLocaleLowerCase(atlasLocale)}

// Shared competition fixtures survive regenerated league and cup templates.
if(/^\/(leagues|cups)\/[^/]+/.test(location.pathname)){
 const fixturesScript=document.createElement('script');fixturesScript.src='/competition-fixtures.js';fixturesScript.defer=true;document.head.append(fixturesScript);
}
// Live Elo: the archive snapshot for the latest year (clubs-YYYY.json / nations-YYYY.json)
// is updated in place with provisional ratings replayed by the Worker from every
// finished match since the archive date. One hook here covers rankings, league,
// cup and team pages. Older years and the weekly history charts stay archival.
(()=>{
 const native=window.fetch.bind(window);let live=null;
 const liveElo=()=>live||(live=native('/api/elo/live').then(r=>r.ok?r.json():null).catch(()=>null));
 // Archive data files carry the deployed version, so a browser never mixes an old cached coach or
 // match file with a new one (which split merged coaches into two).
 let version=null;const dataVersion=()=>version||(version=native('/data-version.json',{cache:'no-store'}).then(r=>r.ok?r.json():{}).then(j=>j.v||'').catch(()=>''));
 window.fetch=async function(input,init){
  if(typeof input==='string'&&/(?:^|\/)(coach-data|matches|history)\//.test(input)&&!/[?&]v=/.test(input)){const v=await dataVersion();if(v)input+=(input.includes('?')?'&':'?')+'v='+v;}
  const url=typeof input==='string'?input:input?.url||'';
  const fm=url.match(/(?:^|\/)form\/clubs\/(\d{4})\.json(?:$|\?)/);
  if(fm){
   // Form columns: the archive's last-N Elo changes plus every live result since, exactly as the team page counts them.
   const response=await native(input,init);if(!response.ok)return response;
   try{
    const [forms,elo,tail]=await Promise.all([response.clone().json(),liveElo(),native('/form/clubs/tail.json').then(r=>r.ok?r.json():null).catch(()=>null)]);
    const run=elo?.clubs;if(!run?.applied?.length||!tail||String(tail.year)!==fm[1])return response;
    const extra=new Map();for(const a of [...run.applied].sort((x,y)=>x.date.localeCompare(y.date))){for(const [tid,d] of [[a.homeId,a.homeDelta],[a.awayId,a.awayDelta]]){if(!extra.has(tid))extra.set(tid,[]);extra.get(tid).push(d)}}
    for(const [tid,list] of extra){const base=tail.tails[tid];if(!base||!forms[tid])continue;
     const all=[...base.map(v=>v/tail.scale),...list];forms[tid]=[Math.min(100,all.length),...[5,10,20,50,100].map(n=>all.slice(-n).reduce((a,b)=>a+b,0))]}
    return new Response(JSON.stringify(forms),{status:200,headers:{'content-type':'application/json'}});
   }catch{return response}
  }
  const pm=url.match(/(?:^|\/)cups\/[^/]+\/power\.json(?:$|\?)/);
  if(pm){
   // Cup power tables: the latest season carries live Elo, like every other ranking.
   const response=await native(input,init);if(!response.ok)return response;
   try{
    const [power,elo]=await Promise.all([response.clone().json(),liveElo()]);const run=elo?.clubs;
    const year=Object.keys(power).sort().at(-1),cur=power[year];
    if(!run?.applied?.length||!cur||cur.date!==run.baselineDate)return response;
    const rating=new Map(run.rows.map(r=>[r[6],r[2]]));
    for(const r of cur.rows){const v=rating.get(r[1]);if(v!=null)r[2]=Math.round(v*10)/10}
    cur.rows.sort((a,b)=>b[2]-a[2]);cur.date=run.through;
    return new Response(JSON.stringify(power),{status:200,headers:{'content-type':'application/json'}});
   }catch{return response}
  }
  const m=url.match(/(?:^|\/)(clubs|nations)-(\d{4})\.json(?:$|\?)/);
  const response=await native(input,init);
  if(!m||!response.ok)return response;
  try{
   const [snap,elo]=await Promise.all([response.clone().json(),liveElo()]);
   const run=elo?.[m[1]];
   if(!run||run.baselineDate!==snap.date||!(run.through>snap.date)||!run.applied?.length)return response;
   const rating=new Map(run.rows.map(r=>[r[6],r[2]]));
   const patch=r=>{const v=rating.get(r[6]);if(v==null)return;const d=v-r[2];r[2]=Math.round(v*10)/10;if(typeof r[3]==='number')r[3]=Math.round((r[3]+d)*10)/10;};
   snap.rows.forEach(patch);Object.values(snap.cupRatings||{}).forEach(patch);
   snap.rows.sort((a,b)=>b[2]-a[2]);
   // Latest results: add every live final since the archive date, so a finished match shows at once.
   if(snap.latestResults){
    const name=new Map(run.rows.map(r=>[r[6],r[0]]));
    const KEY=PROVIDER_LEAGUE;
    const lr=snap.latestResults,seen=new Set(Object.values(lr).flat().map(x=>x[0]+'|'+x[1]+'|'+x[2]));
    for(const a of run.applied){
     const comp=KEY[a.league],h=name.get(a.homeId),w=name.get(a.awayId),[,,,gh,ga]=a.fingerprint.split('|');
     if(!comp||!h||!w||seen.has(a.date+'|'+h+'|'+w))continue;seen.add(a.date+'|'+h+'|'+w);
     const row=[a.date,h,w,+gh,+ga,comp],cups=['UEFA CL','UEFA EL','UEFA CONF L'];
     for(const k of ['all',cups.includes(comp)?null:comp])if(k){(lr[k]||=[]).push(row);lr[k].sort((x,y)=>x[0].localeCompare(y[0]));lr[k]=lr[k].slice(-8);}
    }
   }
   snap.archiveDate=snap.date;snap.date=run.through;snap.provisional={baseline:run.baselineDate,through:run.through,matches:run.applied.length};
   return new Response(JSON.stringify(snap),{status:200,headers:{'content-type':'application/json'}});
  }catch{return response}
 };
})();

// ---------------------------------------------------------------------------------------------
// Site chrome: one header (brand, six sections, search, language), one footer and a mobile tab bar
// on every page. A page's own #nav stays as a second row for page tools (compare, coverage...),
// minus links the main menu already has.
// ---------------------------------------------------------------------------------------------
const SLOGAN='Football, measured through time.';
const CONTACT='contact@ordinalxi.com';
// Official Ordinal XI accounts. Keep in step with SOCIAL in tools/build_seo.py (JSON-LD sameAs).
const SOCIAL=[
 ['Instagram','https://www.instagram.com/ordinal.xi/','<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/>'],
 ['X','https://x.com/ordinalxi','<path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
 ['TikTok','https://www.tiktok.com/@ordinal.xi','<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
 ['YouTube','https://www.youtube.com/@OrdinalXI','<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/>'],
 ['Facebook','https://www.facebook.com/ordinalxi','<path d="M14 21v-7.5h2.6l.4-3H14V8.6c0-.9.3-1.5 1.6-1.5H17V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8.3v3H11V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'],
 ['Threads','https://www.threads.com/@ordinal.xi','<circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.4 12v1.4a2.4 2.4 0 0 0 4.8 0V12a8.2 8.2 0 1 0-3.3 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>']
];
function socialLinks(){
 const box=chromeEl('div','footSocial');
 for(const [name,href,svg] of SOCIAL){const x=chromeEl('a');x.href=href;x.target='_blank';x.rel='me noopener';x.title=atlasTranslate('Ordinal XI on ','Ordinal XI hesabı: ')+name;x.setAttribute('aria-label',x.title);x.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">'+svg+'</svg>';if(box.childNodes.length)box.append(document.createTextNode(' '));box.append(x)}
 return box;
}
function siteMenu(){
 const t=atlasTranslate;
 return [
  [t('Rankings','Sıralamalar'),'/',[[t('The Daily Ordinal','The Daily Ordinal'),'/daily/'],[t('Match Impact','Maç etkisi'),'/match/'],[t('Clubs','Kulüpler'),'/'],[t('National teams','Millî takımlar'),'/nations/'],[t('Ordinal Index','Ordinal Endeksi'),'/ordinal-index/'],[t('Dynasties','Hanedanlar'),'/dynasties/'],[t('Time Machine','Zaman Makinesi'),'/time-machine/'],[t('All-time highs','Tüm zamanların zirveleri'),'/peaks/']]],
  [t('Matches','Maçlar'),'/live/',[[t('Live & results','Canlı ve sonuçlar'),'/live/'],[t('World football','Dünya futbolu'),'/world/']]],
  [t('Competitions','Ligler ve kupalar'),'/#directory',[[t('Leagues','Ligler'),'/#directory'],[t('European & world cups','Avrupa ve dünya kupaları'),'/cups/']]],
  [t('Coaches','Hocalar'),'/coaches/',[[t('Coach rankings','Teknik direktör sıralaması'),'/coaches/']]],
  [t('Analysis','Analizler'),'/sim/',[[t('Season simulation','Sezon simülasyonu'),'/sim/'],[t('Compare teams across years','Takımları yıllar arası karşılaştır'),'/compare/'],[t('All-time highs','Tüm zamanların zirveleri'),'/peaks/']]],
  [t('Method','Yöntem'),'/method/',[[t('Model & accuracy','Model ve isabet'),'/method/'],[t('Live model performance','Canlı model performansı'),'/performance/'],[t('Model changelog','Model değişiklik geçmişi'),'/changelog/'],[t('Data coverage','Veri kapsamı'),'/coverage/'],[t('About','Hakkında'),'/about/']]]
 ];
}
// Provider league id -> our competition page (/leagues/<slug>/).
const PROVIDER_LEAGUE={39:'england',40:'england-2',41:'england-3',42:'england-4',140:'spain',135:'italy',78:'germany',61:'france',203:'turkey',94:'portugal',88:'netherlands',144:'belgium',179:'scotland',262:'mexico',71:'brazil',128:'argentina',307:'saudi-arabia',233:'egypt',345:'czech-republic',119:'denmark',106:'poland',207:'switzerland',197:'greece',218:'austria',103:'norway',113:'sweden',292:'korea-republic',253:'united-states',188:'australia',210:'croatia',271:'hungary',283:'romania',333:'ukraine',286:'serbia',239:'colombia',242:'ecuador',383:'israel',318:'cyprus',172:'bulgaria',332:'slovakia',373:'slovenia',265:'chile',281:'peru',268:'uruguay',250:'paraguay',344:'bolivia',299:'venezuela',2:'UEFA CL',3:'UEFA EL',848:'UEFA CONF L'};
// Elo club id -> profile slug, from /slugs.json (built at deploy).
let clubSlugs=null;const loadClubSlugs=()=>clubSlugs||(clubSlugs=fetch('/slugs.json').then(r=>r.ok?r.json():{}).then(j=>j.clubs||{}).catch(()=>({})));
// Turkish suffixes after a number depend on how it is read aloud (2018 'den, 1976 'dan, %96,4 'ünden):
// the last spoken word decides, by vowel harmony and a hard final consonant.
const TR_UNITS=['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],TR_TENS=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
function trLastWord(text){const m=String(text).match(/(\d[\d.]*)(?:,(\d+))?\D*$/);if(!m)return 'bir';
 if(m[2]!=null){const d=m[2].replace(/0+$/,'');if(!d)return 'sıfır';return d.length>=2&&d.at(-1)==='0'?TR_TENS[+d.at(-2)]:TR_UNITS[+d.at(-1)]||'sıfır'}
 const n=m[1].replace(/\./g,'');if(/^0+$/.test(n))return 'sıfır';const r=n.split('').reverse();
 if(+r[0])return TR_UNITS[+r[0]];if(+r[1])return TR_TENS[+r[1]];if(+r[2])return 'yüz';if(n.length<=6)return 'bin';return 'milyon'}
const trVowel=w=>(w.match(/[aeıioöuü]/g)||['e']).at(-1);
// ablative: 2018'den, 1976'dan, 2013'ten
function trFrom(text){const w=trLastWord(text),v=trVowel(w),hard=/[fsştkçhp]$/.test(w);return "'"+(hard?'t':'d')+('eiöü'.includes(v)?'en':'an')}
// possessive + ablative: %96,4'ünden, %96,0'ından, %50'sinden
function trOfFrom(text){const w=trLastWord(text),v=trVowel(w),vow=/[aeıioöuü]$/.test(w),h={a:'ı',ı:'ı',o:'u',u:'u',e:'i',i:'i',ö:'ü',ü:'ü'}[v];return "'"+(vow?'s':'')+h+'n'+('eiöü'.includes(v)?'den':'dan')}
// %1'lik, %3'lük, %6'lık, %10'luk: the derivational suffix by the last spoken word's vowel.
function trLik(text){const v=trVowel(trLastWord(text));return "'l"+({a:'ı',ı:'ı',o:'u',u:'u',e:'i',i:'i',ö:'ü',ü:'ü'}[v])+'k'}
// One rounding for every Elo change on the site (one decimal, the same for gains and losses; raw values
// are never rounded twice). Review Dec 2026: +11.4 on Live, +11.5 elsewhere for the same match.
const eloStep=x=>x==null||!isFinite(x)?x:Math.sign(x)*Math.round(Math.abs(x)*10+1e-9)/10;
const withLang=href=>{if(atlasLocale==='en')return href;const u=new URL(href,location.origin);u.searchParams.set('lang',atlasLocale);return u.pathname+u.search+u.hash};
function chromeEl(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function buildChrome(){
 if(document.body.dataset.chrome)return;document.body.dataset.chrome='1';
 if(!document.querySelector('link[href="/chrome.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/chrome.css';document.head.append(l)}
 const t=atlasTranslate,path=location.pathname;
 let header=document.querySelector('body>header');if(!header){header=document.createElement('header');document.body.prepend(header)}
 const oldTop=header.querySelector('.top'),lang=document.getElementById('lang')||Object.assign(document.createElement('select'),{id:'lang'});
 const pageNav=document.getElementById('nav')||Object.assign(document.createElement('nav'),{id:'nav'});
 const top=chromeEl('div','top siteTop');
 const brand=chromeEl('a','brand');brand.href=withLang('/');
 const img=document.createElement('img');img.src='/brand/ordinal-xi.png';img.alt='';img.width=44;img.height=44;
 const bt=chromeEl('span','brandText');bt.lang='en';bt.append(chromeEl('span','brandName','Ordinal XI'),chromeEl('small','',SLOGAN));brand.append(img,bt);
 const menu=chromeEl('nav','mainnav');menu.id='mainnav';menu.setAttribute('aria-label',t('Main','Ana menü'));
 const list=chromeEl('ul');
 const here=p=>p!=='/'&&!p.startsWith('/#')&&path.startsWith(p.split('#')[0]);
 for(const [label,href,items] of siteMenu()){
  const li=chromeEl('li'),a=chromeEl('a','',label);a.href=withLang(href);
  const active=items.some(([,h])=>here(h))||(href==='/'&&(path==='/'||path.startsWith('/team/')||path.startsWith('/leagues/')||path==='/nations/'));
  if(active)a.setAttribute('aria-current','page');li.append(a);
  if(items.length>1){const sub=chromeEl('ul','submenu');for(const [l,h] of items){const s=chromeEl('li'),x=chromeEl('a','',l);x.href=withLang(h);s.append(x);sub.append(s)}li.append(sub)}
  list.append(li);
 }
 menu.append(list);
 const search=chromeEl('button','searchButton');search.type='button';search.title=t('Search clubs, coaches and leagues (press /)','Kulüp, hoca ve lig ara (/ tuşu)');search.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>'+t('Search','Ara')+'</span>';search.onclick=()=>openSearch();
 const burger=chromeEl('button','menuButton');burger.type='button';burger.setAttribute('aria-controls','mainnav');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label',t('Menu','Menü'));burger.innerHTML='<span></span><span></span><span></span>';
 burger.onclick=()=>{const open=document.body.classList.toggle('menuOpen');burger.setAttribute('aria-expanded',String(open))};
 const tools=chromeEl('div','siteTools');const scope=document.getElementById('statScope');tools.append(search);if(scope)tools.append(scope);tools.append(lang,burger);
 top.append(brand,menu,tools);
 // Keep every page element the old header held (e.g. the team page's #back link) in the page row.
 if(oldTop){for(const n of oldTop.querySelectorAll('nav:not(#nav)'))pageNav.append(...n.childNodes);for(const el of oldTop.querySelectorAll('[id]'))if(el!==lang&&el!==pageNav&&!pageNav.contains(el)&&!el.closest('.brand'))pageNav.append(el)}
 if(oldTop)oldTop.replaceWith(top);else header.prepend(top);
 header.classList.add('siteHeader');
 // The page's own links: second row, without what the main menu already offers.
 pageNav.classList.add('subnav');header.append(pageNav);
 const mainPaths=new Set(siteMenu().flatMap(([,h,items])=>[h,...items.map(i=>i[1])]).map(h=>h.split('#')[0]).filter(h=>h!=='/'));
 mainPaths.add('/nations/');
 const tidy=()=>{for(const a of pageNav.querySelectorAll('a')){let p;try{p=new URL(a.getAttribute('href'),location.href).pathname}catch{continue}
   const href=a.getAttribute('href')||'',dup=a.id!=='back'&&(mainPaths.has(p)||(p==='/'&&!/[#?]/.test(href.replace(/[?&]lang=[a-z]+/,'').replace(/^\/\?$/,'/')))||href==='#directory');a.hidden=dup}   // the team page's back link is filled in later; its row stays
  pageNav.hidden=![...pageNav.children].some(c=>!c.hidden)};
 tidy();new MutationObserver(tidy).observe(pageNav,{childList:true,subtree:true});
 buildFooter();buildTabBar();modelNotice();
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!/input|textarea|select/i.test(document.activeElement?.tagName||'')){e.preventDefault();openSearch()}});
}
// For two weeks after a model change: one line saying ratings were recalculated, with the changelog.
const MODEL_NOTICE={id:'v4',until:'2027-01-03'};
function modelNotice(){
 const t=atlasTranslate;if(new Date().toISOString().slice(0,10)>MODEL_NOTICE.until||location.pathname.startsWith('/changelog/'))return;
 try{if(localStorage.getItem('ordinal:notice')===MODEL_NOTICE.id)return}catch{}
 const bar=chromeEl('div','modelNotice');bar.setAttribute('role','note');
 const txt=chromeEl('span','',t('Model v4 released · ','Model v4 yayında · '));txt.title=t('20 Dec 2026: all ratings recalculated','20 Ara 2026: bütün puanlar yeniden hesaplandı');
 const a=chromeEl('a','',t('See changes','Değişiklikler'));a.href=withLang('/changelog/');
 const x=chromeEl('button','',  '×');x.type='button';x.setAttribute('aria-label',t('Close','Kapat'));x.onclick=()=>{bar.remove();try{localStorage.setItem('ordinal:notice',MODEL_NOTICE.id)}catch{}};
 // On a phone the line is shown once: the first screen belongs to the ranking.
 if(matchMedia('(max-width:740px)').matches)try{localStorage.setItem('ordinal:notice',MODEL_NOTICE.id)}catch{}
 bar.append(txt,a,x);document.querySelector('body>header')?.after(bar);
}
function buildFooter(){
 const t=atlasTranslate;let f=document.querySelector('body>footer');if(!f){f=document.createElement('footer');document.body.append(f)}
 f.className='siteFooter';f.replaceChildren();
 const a=(label,href)=>{const x=chromeEl('a','',label);x.href=href.startsWith('http')||href.startsWith('mailto')?href:withLang(href);return x};
 const col1=chromeEl('div','footBrand');col1.append(chromeEl('strong','','Ordinal XI'),document.createTextNode(' '),chromeEl('span','',SLOGAN));col1.firstChild.lang='en';col1.lastChild.lang='en';
 const updated=chromeEl('span','footUpdated');col1.append(document.createTextNode(' '),socialLinks(),document.createTextNode(' '),updated);
 const col2=chromeEl('div','footLinks');col2.append(a(t('Method & accuracy','Yöntem ve isabet'),'/method/'),a(t('Live model performance','Canlı model performansı'),'/performance/'),a(t('Model changelog','Model değişiklik geçmişi'),'/changelog/'),a(t('Data coverage','Veri kapsamı'),'/coverage/'),a(t('About','Hakkında'),'/about/'),a(t('Privacy','Gizlilik'),'/privacy/'),a(t('Terms','Koşullar'),'/terms/'),a(t('Contact','İletişim'),'mailto:'+CONTACT));
 // Spaces between the links, so copied text and text-only readers do not run them together.
 for(const el of [...col2.children].slice(1))el.before(document.createTextNode(' '));
 const col3=chromeEl('div','footSources');col3.append(chromeEl('span','',t('Data: ','Veri: ')),a('schochastics/football-data (ODC-By)','https://github.com/schochastics/football-data'),document.createTextNode(' · '),a(t('International results (CC0)','Milli maç sonuçları (CC0)'),'https://github.com/martj42/international_results'),document.createTextNode(' · '),a(t('Coach data (CC BY-SA 4.0)','Teknik direktör verileri (CC BY-SA 4.0)'),'/coach-data/SOURCES.txt'),document.createTextNode(' · API-Football'));
 f.append(col1,col2,col3);
 const fmt=d=>new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium'}).format(new Date(d+'T12:00:00Z'));
 Promise.all([fetch('/data-version.json',{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({})),fetch('/api/db/status').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([v,s])=>{
  const parts=[];if(/^\d{4}-\d{2}-\d{2}$/.test(v.archive||''))parts.push(t('Archive: ','Arşiv: ')+fmt(v.archive));
  if(s.lastSuccess)parts.push(t('results feed: ','sonuç akışı: ')+new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(s.lastSuccess)));
  updated.textContent=parts.join(' · ');
 });
}
function buildTabBar(){
 const t=atlasTranslate,bar=chromeEl('nav','tabBar');bar.setAttribute('aria-label',t('Quick links','Hızlı erişim'));
 const icon={home:'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',rank:'<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"/>',live:'<circle cx="12" cy="12" r="4"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2"/>',search:'<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',fav:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'};
 // Rankings and favourites are tabs of the home page itself; this bar adds the other places instead of
 // repeating them (review Dec 2026: two navigations on one screen).
 icon.daily='<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2h-1z"/><path d="M7 8h7M7 11h7M7 14h5" stroke="#fff" stroke-width="1.5"/>';
 const items=[['home',t('Home','Ana sayfa'),'/'],['live',t('Live','Canlı'),'/live/'],['rank',t('Simulations','Simülasyon'),'/sim/'],['daily',t('Daily','Günlük'),'/daily/'],['search',t('Search','Ara'),null]];
 for(const [k,label,href] of items){
  const el=chromeEl(href?'a':'button');if(href)el.href=withLang(href);else{el.type='button';el.onclick=()=>openSearch()}
  el.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">'+icon[k]+'</svg>';el.append(chromeEl('span','',label));
  if(href&&(href==='/'?location.pathname==='/':location.pathname.startsWith(href)))el.setAttribute('aria-current','page');
  bar.append(el);
 }
 document.body.append(bar);document.body.classList.add('hasTabBar');
}

// ---------------------------------------------------------------------------------------------
// Search: clubs, national teams, coaches and leagues, with common short names (GS, Man Utd, Barça).
// ---------------------------------------------------------------------------------------------
const SEARCH_ALIASES={gs:'Galatasaray',cimbom:'Galatasaray',fb:'Fenerbahçe',fener:'Fenerbahçe',bjk:'Beşiktaş',bjk:'Beşiktaş',ts:'Trabzonspor',ibfk:'İstanbul Başakşehir','man utd':'Manchester United','man united':'Manchester United',mufc:'Manchester United',mu:'Manchester United','man city':'Manchester City',mcfc:'Manchester City',city:'Manchester City',barca:'FC Barcelona',barça:'FC Barcelona',fcb:'FC Barcelona',psg:'PSG','paris saint germain':'PSG','paris sg':'PSG',bayern:'Bayern München','bayern munich':'Bayern München',fcbayern:'Bayern München',juve:'Juventus FC',inter:'Inter','inter milan':'Inter',internazionale:'Inter','ac milan':'Milan',acm:'Milan',spurs:'Tottenham Hotspur',thfc:'Tottenham Hotspur',bvb:'Borussia Dortmund',dortmund:'Borussia Dortmund',gladbach:"Borussia M'gladbach",rma:'Real Madrid',real:'Real Madrid',atleti:'Atlético Madrid',atm:'Atlético Madrid','atletico':'Atlético Madrid',lfc:'Liverpool',cfc:'Chelsea',afc:'Arsenal FC',gunners:'Arsenal FC',wolves:'Wolverhampton Wanderers',toon:'Newcastle United',nufc:'Newcastle United',whu:'West Ham United',om:'Olympique Marseille',marseille:'Olympique Marseille',ol:'Olympique Lyon',lyon:'Olympique Lyon',leverkusen:'Bayer Leverkusen',b04:'Bayer Leverkusen',leipzig:'RB Leipzig',rbl:'RB Leipzig',scp:'Sporting CP',sporting:'Sporting CP',slb:'Benfica',fcp:'Porto',olympiacos:'Olympiakos Piraeus',ajax:'Ajax',psv:'PSV',feyenoord:'Feyenoord',celtic:'Celtic',rangers:'Rangers'};
const SEARCH_LEAGUES=['argentina','australia','austria','belgium','brazil','chile','china-pr','colombia','croatia','czech-republic','denmark','ecuador','egypt','england','england-2','england-3','england-4','france','germany','greece','hungary','italy','japan','korea-republic','mexico','morocco','netherlands','norway','poland','portugal','romania','saudi-arabia','scotland','south-africa','spain','sweden','switzerland','turkey','turkey-2','ukraine','united-states','uruguay'];
const LEAGUE_NAMES={england:'Premier League','england-2':'EFL Championship','england-3':'EFL League One','england-4':'EFL League Two',spain:'LaLiga',italy:'Serie A',germany:'Bundesliga',france:'Ligue 1',turkey:'Süper Lig','turkey-2':'1. Lig',portugal:'Liga Portugal',netherlands:'Eredivisie',belgium:'Pro League',greece:'Super League',scotland:'Premiership','united-states':'MLS','saudi-arabia':'Saudi Pro League',brazil:'Série A',argentina:'Liga Profesional',mexico:'Liga MX'};
const searchFold=s=>String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
let searchData=null;
async function loadSearchData(){
 if(searchData)return searchData;
 const j=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
 const [clubs,nations,coaches]=await Promise.all([j('/history/clubs/teams.json'),j('/history/nations/teams.json'),j('/coach-data/index.json')]);
 const year=new Date().getFullYear();
 const items=[];
 for(const [id,name,c] of clubs||[])items.push({kind:'club',name:(window.displayName||(x=>x))(name),sub:competitionName(c),href:profileLinkGlobal('clubs',id,year),key:searchFold(name)});
 for(const [id,name] of nations||[])items.push({kind:'nation',name:atlasTranslate(name,name),sub:atlasTranslate('National team','Millî takım'),href:profileLinkGlobal('nations',id,year),key:searchFold(name)});
 for(const [slug,name] of Object.entries(coaches?.names||{}))items.push({kind:'coach',name,sub:atlasTranslate('Coach','Teknik direktör'),href:'/coaches/?'+new URLSearchParams({id:slug,lang:atlasLocale}),key:searchFold(name)});
 for(const slug of SEARCH_LEAGUES){const country=competitionName(slug),name=(LEAGUE_NAMES[slug]?LEAGUE_NAMES[slug]+' · ':'')+country;items.push({kind:'league',name,sub:atlasTranslate('League','Lig'),href:withLang('/leagues/'+slug+'/'),key:searchFold(name+' '+slug)})}
 for(const [slug,name] of [['champions-league','UEFA Champions League'],['europa-league','UEFA Europa League'],['conference-league','UEFA Conference League'],['libertadores','Copa Libertadores'],['world-cup','FIFA World Cup'],['euro','UEFA Euro']])items.push({kind:'league',name,sub:atlasTranslate('Cup','Kupa'),href:withLang('/cups/'+slug+'/'),key:searchFold(name+' '+slug+(slug==='champions-league'?' ucl cl sampiyonlar ligi':slug==='europa-league'?' uel avrupa ligi':''))});
 return searchData=items;
}
function profileLinkGlobal(mode,id,year){return '/team/?'+new URLSearchParams({type:mode,id,year,lang:atlasLocale})}
function searchRank(items,q){
 const f=searchFold(q);if(!f)return [];
 const alias=SEARCH_ALIASES[f]||SEARCH_ALIASES[f.replace(/ /g,'')],aliasKey=alias&&searchFold(alias);
 const words=f.split(' ');
 const scored=[];
 for(const it of items){
  let s=0;
  if(aliasKey&&it.key===aliasKey&&it.kind==='club')s=1000;
  else if(it.key===f)s=900;
  else if(it.key.startsWith(f))s=700;
  else if(it.key.split(' ').some(w=>w.startsWith(f)))s=500;
  else if(words.length>1&&words.every(w=>it.key.split(' ').some(k=>k.startsWith(w))))s=400;
  else if(f.length>=3&&it.key.includes(f))s=200;
  if(!s)continue;
  s+=it.kind==='club'?30:it.kind==='league'?25:it.kind==='nation'?20:10;s-=it.key.length/100;
  scored.push([s,it]);
 }
 return scored.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
}
function suggestions(items,q){
 // Nearest names by edit distance on the first word, for typos ("galatsaray").
 const f=searchFold(q);if(f.length<4)return [];
 const d=(a,b)=>{const m=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]};
 return items.filter(i=>i.kind!=='coach'||true).map(i=>[d(f,i.key.slice(0,f.length+1)),i]).filter(([x])=>x<=2).sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1]);
}
function openSearch(){
 const t=atlasTranslate;let dlg=document.getElementById('siteSearch');
 if(!dlg){
  dlg=document.createElement('dialog');dlg.id='siteSearch';dlg.setAttribute('aria-label',t('Search','Ara'));
  const box=chromeEl('div','searchBox');const input=document.createElement('input');input.type='search';input.placeholder=t('Club, coach or league — e.g. GS, Man Utd, Okan Buruk','Kulüp, hoca veya lig — ör. GS, Man Utd, Okan Buruk');input.setAttribute('aria-label',input.placeholder);input.autocomplete='off';
  const close=chromeEl('button','searchClose','×');close.type='button';close.setAttribute('aria-label',t('Close','Kapat'));close.onclick=()=>dlg.close();
  const out=chromeEl('div','searchResults');out.setAttribute('role','listbox');out.setAttribute('aria-live','polite');
  box.append(input,close);dlg.append(box,out);document.body.append(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  const labels={club:t('Clubs','Kulüpler'),nation:t('National teams','Millî takımlar'),coach:t('Coaches','Teknik direktörler'),league:t('Leagues & cups','Ligler ve kupalar')};
  const render=async()=>{
   const items=await loadSearchData(),q=input.value;out.replaceChildren();
   if(!searchFold(q)){out.append(chromeEl('p','searchHint',t('Type a name. Short forms work: GS, FB, BJK, Man Utd, Barça, PSG. Press / anywhere to search.','Bir isim yaz. Kısaltmalar da çalışır: GS, FB, BJK, Man Utd, Barça, PSG. Her sayfada / tuşuyla arama açılır.')));return}
   const hits=searchRank(items,q),f=searchFold(q),alias=SEARCH_ALIASES[f]||SEARCH_ALIASES[f.replace(/ /g,'')],best=alias&&hits.find(h=>h.kind==='club'&&h.key===searchFold(alias));
   if(best){out.append(chromeEl('h3','',t('Best match','En iyi eşleşme')));const a=resultLink(best);a.classList.add('bestHit');out.append(a);hits.splice(hits.indexOf(best),1)}
   if(!hits.length){
    const near=suggestions(items,q);out.append(chromeEl('p','searchHint',t('Nothing found for “','“')+q+t('”.','” için sonuç yok.')));
    if(near.length){out.append(chromeEl('p','searchHint',t('Did you mean:','Bunu mu demek istedin:')));for(const it of near)out.append(resultLink(it))}
    return;
   }
   for(const kind of ['club','league','coach','nation']){
    const group=hits.filter(h=>h.kind===kind).slice(0,kind==='club'?8:5);if(!group.length)continue;
    out.append(chromeEl('h3','',best&&kind==='club'?t('Other clubs','Diğer kulüpler'):labels[kind]));for(const it of group)out.append(resultLink(it));
   }
  };
  const resultLink=it=>{const a=chromeEl('a','searchHit');a.href=it.href;a.setAttribute('role','option');a.append(chromeEl('strong','',it.name),chromeEl('small','',it.sub));return a};
  input.addEventListener('input',render);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){const first=out.querySelector('a');if(first)location.href=first.href}
   if(e.key==='ArrowDown'){e.preventDefault();out.querySelector('a')?.focus()}});
  out.addEventListener('keydown',e=>{const links=[...out.querySelectorAll('a')],i=links.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();links[i+1]?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(links[i-1]||input).focus()}});
  render();
 }
 dlg.showModal();dlg.querySelector('input').focus();dlg.querySelector('input').select();
}

// ---------------------------------------------------------------------------------------------
// One display name per club: archive and provider spellings differ (Arsenal FC / Arsenal,
// BB Erzurumspor / Erzurumspor FK). Data keeps its own names; only the text shown changes.
// ---------------------------------------------------------------------------------------------
const DISPLAY_NAMES={'Arsenal FC':'Arsenal','Bfc Dynamo':'BFC Dynamo','FC Barcelona':'Barcelona','Juventus FC':'Juventus','Acf Fiorentina':'Fiorentina','Sassuolo Calcio':'Sassuolo','BB Erzurumspor':'Erzurumspor','Erzurumspor FK':'Erzurumspor','İstanbul Başakşehir':'Başakşehir','Istanbul Basaksehir':'Başakşehir','Amed':'Amedspor','Genclerbirligi':'Gençlerbirliği','Gençlerbirliği S.K.':'Gençlerbirliği','Fatih Karaguemruek SK':'Fatih Karagümrük','Fatih Karagümrük SK':'Fatih Karagümrük','Sariyer SK':'Sarıyer','Umraniyespor':'Ümraniyespor','Istanbulspor':'İstanbulspor','Iğdır FK':'Iğdır','Bodrum FK':'Bodrum','Lillestroem SK':'Lillestrøm','1 FC Koeln':'1. FC Köln','Se Palmeiras':'Palmeiras','EC Bahia':'Bahia','Sbv Excelsior':'Excelsior','Aep Iraklis FC':'Iraklis','Paris Saint Germain':'Paris Saint-Germain','PSG':'Paris Saint-Germain','PSV':'PSV Eindhoven','Bayern Munich':'Bayern München','Manchester United FC':'Manchester United','Brighton & Hove Albion':'Brighton','Wolverhampton Wanderers':'Wolverhampton','Olympiakos Piraeus':'Olympiakos','Sporting Braga':'Braga','CS Maritimo':'Marítimo','Academico Viseu':'Académico de Viseu','Vitória Guimarães':'Vitória SC','Lillestrom SK':'Lillestrøm','Bodø / Glimt':'Bodø/Glimt','Waasland Beveren':'Beveren','SV Zulte Waregem':'Zulte Waregem','Sint-Truiden':'Sint-Truiden','EC Vitoria Ba':'Vitória','Atletico Paranaense':'Athletico Paranaense','Clube do Remo':'Remo','Kayserispor':'Kayserispor','Gaziantep FK':'Gaziantep FK','Middlesbrough FC':'Middlesbrough','AFC Bournemouth':'Bournemouth','Sunderland AFC':'Sunderland','Burnley FC':'Burnley','Millwall FC':'Millwall','Watford FC':'Watford','Portsmouth FC':'Portsmouth','Wrexham FC':'Wrexham','Le Mans FC':'Le Mans','FC Lorient':'Lorient','FC Metz':'Metz','FC Twente':'Twente','Fc Cincinnati':'FC Cincinnati','Fc Juarez':'FC Juárez','FC Schalke 04':'Schalke 04','SC Paderborn 07':'Paderborn','Levante Ud':'Levante','Elche CF':'Elche','Malaga CF':'Málaga','US Cremonese':'Cremonese','Pisa SC':'Pisa','Frosinone Calcio':'Frosinone','Deportivo La Coruna':'Deportivo La Coruña','Estac Troyes':'Troyes','Angers SCO':'Angers','Club Brugge KV':'Club Brugge','Union St. Gilloise':'Union Saint-Gilloise'};
(()=>{
 const names=Object.keys(DISPLAY_NAMES).filter(k=>DISPLAY_NAMES[k]!==k).sort((a,b)=>b.length-a.length);
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const re=new RegExp('(^|[^\\p{L}\\p{N}])('+names.map(esc).join('|')+')(?![\\p{L}\\p{N}])','gu');
 const fix=node=>{
  const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest('script,style,textarea,input,select,option,[contenteditable],svg,code,pre,[data-raw]')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const todo=[];while(walk.nextNode()){const n=walk.currentNode;if(displayText(n.data)!==n.data)todo.push(n)}
  // Idempotent: a name already shown in full (PSV Eindhoven) is left alone. Before this, 'PSV' inside
  // 'PSV Eindhoven' was replaced again each time the page changed ('PSV Eindhoven Eindhoven…').
  for(const n of todo){re.lastIndex=0;const v=displayText(n.data);if(v!==n.data)n.data=v}
 };
 // Turkish numbers wherever a page built them the English way: 80.5% → %80,5, 79.0 → 79,0,
 // <0.1% → <%0,1. Only one- or two-decimal numbers that are not part of a date or a thousands group.
 const trNum=str=>str.replace(/(?<![\d.,])(\d+)\.(\d{1,2})(?![\d.])/g,'$1,$2').replace(/([<>]?)(\d+(?:,\d+)?)\s?%/g,(m,sign,v)=>sign+'%'+v);
 function displayText(str){re.lastIndex=0;const v=str.replace(re,(m,pre,name,off,all)=>DISPLAY_NAMES[name].length>name.length&&all.startsWith(DISPLAY_NAMES[name],off+pre.length)?m:pre+DISPLAY_NAMES[name]);return atlasLocale==='tr'?trNum(v):v}
 window.displayText=displayText;
 window.displayName=n=>DISPLAY_NAMES[n]||n;
 const start=()=>{const root=document.querySelector('main')||document.body;fix(root);
  const tt=()=>{const v=displayText(document.title);if(v!==document.title)document.title=v};tt();const te=document.querySelector('title');if(te)new MutationObserver(tt).observe(te,{childList:true});new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType===1)fix(n);else if(n.nodeType===3&&n.parentNode)fix(n.parentNode)}}).observe(root,{childList:true,subtree:true,characterData:false})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',buildChrome);else buildChrome();
// Phones: wide tables inside .scrollTable become one card per row (each cell labelled with its
// column), so nothing needs sideways scrolling.
(()=>{
 const label=table=>{
  const heads=[...(table.tHead?.rows[0]?.cells||[])].map(c=>c.textContent.trim());if(!heads.length)return;
  table.classList.add('cardify');
  for(const tb of table.tBodies)for(const tr of tb.rows){const own=[...tr.cells].filter(td=>!td.classList.contains("ppg"));if(own.length!==heads.length)continue;own.forEach((td,i)=>{if(heads[i])td.dataset.label=heads[i];else td.removeAttribute("data-label")})}
 };
 const scan=()=>document.querySelectorAll('.scrollTable table').forEach(label);
 const start=()=>{scan();let q=false;new MutationObserver(()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;scan()})}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

// Search-engine summaries baked into coach pages are English; other languages get the page's own text.
document.addEventListener('DOMContentLoaded',()=>{if(atlasLocale!=='en')document.querySelectorAll('.seoStatic').forEach(e=>e.remove())});
// Pages written in English with the Turkish kept on each phrase (data-tr): the Turkish site shows it.
document.addEventListener('DOMContentLoaded',()=>{if(atlasLocale!=='tr')return;for(const e of document.querySelectorAll('[data-tr]'))e.textContent=e.dataset.tr;if(location.pathname.startsWith('/coverage/'))document.title='Veri kapsamı · Ordinal XI'});

// One URL per club: links built as /team/?type=clubs&id=… anywhere on the site are rewritten to the
// club's permanent page /teams/<slug>/ (slugs.json, written at deploy), other parameters kept.
(()=>{
 let slugs=null;
 const fix=root=>{if(!slugs)return;for(const a of (root.querySelectorAll?root.querySelectorAll('a[href*="/team/?"]'):[])){
  const u=new URL(a.getAttribute('href'),location.origin);if(u.pathname!=='/team/'||u.origin!==location.origin)continue;
  const kind=u.searchParams.get('type')||'clubs',id=u.searchParams.get('id'),s=slugs[kind]?.[id];if(!s)continue;
  u.searchParams.delete('type');u.searchParams.delete('id');a.setAttribute('href',(kind==='nations'?'/nations/':'/teams/')+s+'/'+(u.search||'')+u.hash)}};
 fetch('/slugs.json').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;slugs=d;fix(document);
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches?.('a[href*="/team/?"]'))fix(n.parentNode||n);else fix(n)}}).observe(document.documentElement,{childList:true,subtree:true})}).catch(()=>{});
})();
