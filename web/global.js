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
 let pref;try{pref=JSON.parse(localStorage.getItem('elo-atlas:lang'))}catch{}
 return [new URLSearchParams(location.search).get('lang'),pref,...(navigator.languages||[])].map(v=>String(v||'').split('-')[0]).find(v=>Object.hasOwn(languages,v))||'en';
}
let atlasLocale=preferredLanguage();
function atlasTranslate(en,tr){return atlasLocale==='tr'?tr:atlasLocale==='en'?en:atlasMessages[en]?.[columns.indexOf(atlasLocale)]??en}
function languageControl(){
 const s=document.getElementById('lang');document.documentElement.lang=atlasLocale;document.documentElement.dir=atlasLocale==='ar'?'rtl':'ltr';
 s.replaceChildren(...Object.entries(languages).map(([code,name])=>new Option(name,code)));s.value=atlasLocale;s.setAttribute('aria-label',atlasTranslate('Language','Dil'));
 s.onchange=()=>{const u=new URL(location.href);u.searchParams.set('lang',s.value);try{localStorage.setItem('elo-atlas:lang',JSON.stringify(s.value))}catch{}location.replace(u)};
 // Site-wide statistics filter, next to the language menu: every page that ranks clubs or coaches
 // reads statScope(). Kept per browser; ?scope= in a link overrides it.
 if(!document.getElementById('statScope')){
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
 return [...rows.values()].filter(row=>clubConfederation(row[6],row[1],year)===group)
  .sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0],'en')||a[6].localeCompare(b[6]));
}
// Expected score E equals P(win) + half P(draw). Scale draws with rating balance.
function wdl(e,drawRate){
 const d=4*drawRate*e*(1-e),p=[e-d/2,d,1-e-d/2];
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
 coverage:['Matches with an identified coach','Hocası belirlenen maçlar','Partidos con entrenador identificado','Matchs avec entraîneur identifié','مباريات بمدرب معروف','Jogos com treinador identificado','Spiele mit bekanntem Trainer','Partite con allenatore identificato','Wedstrijden met bekende trainer'],
 managed:['Teams coached','Çalıştırdığı takımlar','Equipos dirigidos','Équipes entraînées','الفرق التي دربها','Equipes treinadas','Trainierte Teams','Squadre allenate','Gecoachte teams'],
 searchCoach:['Search coaches','Teknik direktör ara','Buscar entrenadores','Chercher un entraîneur','ابحث عن مدرب','Buscar treinadores','Trainer suchen','Cerca allenatore','Zoek trainers'],
 career:['Career history','Kariyer geçmişi','Trayectoria','Parcours','المسيرة التدريبية','Carreira','Karriere','Carriera','Loopbaan'],
 observed:['First and last recorded match','İlk ve son kayıtlı maç','Primer y último partido registrado','Premier et dernier match archivé','أول وآخر مباراة مسجلة','Primeiro e último jogo registrado','Erstes und letztes erfasstes Spiel','Prima e ultima partita registrata','Eerste en laatste geregistreerde wedstrijd'],
 coachImpact:['Coach impact','Hoca etki puanı','Impacto del entrenador','Impact de l’entraîneur','أثر المدرب','Impacto do treinador','Trainereinfluss','Impatto dell’allenatore','Trainersimpact'],
 teamEloChange:['Team Elo change','Takım Elo değişimi','Cambio Elo del equipo','Variation Elo de l’équipe','تغير إيلو الفريق','Variação Elo da equipe','Team-Elo-Änderung','Variazione Elo della squadra','Elo-verandering team'],
 coachImpactFormula:['Coach impact = 12 × (result − pre-match expected score). A win counts as 1, a draw as 0.5 and a loss as 0. The same scale applies to club and national-team matches.','Hoca etki puanı = 12 × (sonuç − maç öncesi Elo beklentisi). Galibiyet 1, beraberlik 0,5 ve mağlubiyet 0 sayılır. Kulüp ve millî takım maçlarında ölçek aynıdır.','Impacto = 12 × (resultado − puntuación Elo esperada antes del partido). Victoria 1, empate 0,5, derrota 0. Misma escala para clubes y selecciones.','Impact = 12 × (résultat − score Elo attendu avant le match). Victoire 1, nul 0,5, défaite 0. Même échelle pour les clubs et les sélections.','أثر المدرب = ١٢ × (النتيجة − درجة إيلو المتوقعة قبل المباراة). الفوز ١، والتعادل ٠٫٥، والخسارة ٠. المقياس نفسه للأندية والمنتخبات.','Impacto = 12 × (resultado − pontuação Elo esperada antes do jogo). Vitória 1, empate 0,5, derrota 0. Mesma escala para clubes e seleções.','Trainereinfluss = 12 × (Ergebnis − Elo-Erwartungswert vor dem Spiel). Sieg 1, Remis 0,5, Niederlage 0. Gleiche Skala für Klubs und Nationalteams.','Impatto = 12 × (risultato − punteggio Elo atteso prima della partita). Vittoria 1, pareggio 0,5, sconfitta 0. Stessa scala per club e nazionali.','Impact = 12 × (resultaat − verwachte Elo-score vóór de wedstrijd). Winst 1, gelijkspel 0,5, verlies 0. Dezelfde schaal voor clubs en landenteams.'],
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
function competitionName(name){
 if(leagueGroups[name])return leagueGroupLabel(name);
 if(archiveCupNames[name])return term(archiveCupNames[name]);
 const regions={belgium:'BE',england:'GB-ENG',spain:'ES',france:'FR',brazil:'BR',italy:'IT',netherlands:'NL',germany:'DE',turkey:'TR',portugal:'PT',mexico:'MX','united-states':'US','saudi-arabia':'SA'};
 if(name==='england')return ['England','İngiltere','Inglaterra','Angleterre','إنجلترا','Inglaterra','England','Inghilterra','Engeland'][Object.keys(languages).indexOf(atlasLocale)];
 if(regions[name])return new Intl.DisplayNames(atlasLocale,{type:'region'}).of(regions[name]);
 const legacy={'england-3':'EFL League One','england-4':'EFL League Two','turkey-2':'Trendyol 1. Lig','england-2':'EFL Championship','ddr':'DDR-Oberliga','Copa Lib':'Copa Libertadores','Copa Sud':'Copa Sudamericana','UEFA ITC':'UEFA Intertoto Cup','UEFA SC':'UEFA Super Cup','Fifa Club':'FIFA Club World Cup','AFC CL':'AFC Champions League','AFC Pokal':'AFC Cup'};
 const homeNations={scotland:atlasTranslate('Scotland','İskoçya'),wales:atlasTranslate('Wales','Galler'),'northern-ireland':atlasTranslate('Northern Ireland','Kuzey İrlanda')};
 const code=regionByName.get(normalizeCountry(name));
 return legacy[name]||homeNations[name]||(code?.length===2?new Intl.DisplayNames(atlasLocale,{type:'region'}).of(code.toUpperCase()):name)||'—';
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
 function sync(){[...head.cells].forEach((th,i)=>{if(defaults[i])th.setAttribute('aria-sort',state.col===i?(state.dir===1?'ascending':'descending'):'none')})}
 ;[...head.cells].forEach((th,i)=>{
  if(!defaults[i])return;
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
function formLabel(size){return term('eloForm')+' · '+size}
function insertFormCells(row,series){
 formWindows.forEach((size,i)=>{
  const cell=row.insertCell();
  cell.classList.add('formColumn');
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
function formCount(covered,total){return covered+' / '+total+' '+term('record').toLocaleLowerCase(atlasLocale)}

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
    const KEY={39:'england',40:'england-2',41:'england-3',42:'england-4',140:'spain',135:'italy',78:'germany',61:'france',203:'turkey',94:'portugal',88:'netherlands',144:'belgium',179:'scotland',262:'mexico',71:'brazil',128:'argentina',307:'saudi-arabia',233:'egypt',345:'czech-republic',119:'denmark',106:'poland',207:'switzerland',197:'greece',218:'austria',103:'norway',113:'sweden',292:'korea-republic',253:'united-states',188:'australia',210:'croatia',271:'hungary',283:'romania',333:'ukraine',286:'serbia',239:'colombia',242:'ecuador',383:'israel',318:'cyprus',172:'bulgaria',332:'slovakia',373:'slovenia',265:'chile',281:'peru',268:'uruguay',250:'paraguay',344:'bolivia',299:'venezuela',2:'UEFA CL',3:'UEFA EL',848:'UEFA CONF L'};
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
