Object.assign(archiveTerms,{
 allScopes:['Clubs and national teams','Kulüp ve millî takımlar','Clubes y selecciones','Clubs et sélections','الأندية والمنتخبات','Clubes e seleções','Klubs und Nationalteams','Club e nazionali','Clubs en nationale teams'],
 allCompetitions:['All competitions','Tüm ligler ve kupalar','Todas las competiciones','Toutes les compétitions','جميع المسابقات','Todas as competições','Alle Wettbewerbe','Tutte le competizioni','Alle competities'],
 leaders:['Coach rankings','Teknik direktör sıralaması','Clasificación de entrenadores','Classement des entraîneurs','ترتيب المدربين','Ranking de treinadores','Trainerrangliste','Classifica allenatori','Trainerranglijst'],
 minimum:['Minimum matches','En az maç','Partidos mínimos','Matchs minimum','الحد الأدنى للمباريات','Mínimo de jogos','Mindestspiele','Partite minime','Minimumwedstrijden'],
 year1:['Last year','Son 1 yıl','Último año','Dernière année','آخر سنة','Último ano','Letztes Jahr','Ultimo anno','Laatste jaar'],
 year5:['Last 5 years','Son 5 yıl','Últimos 5 años','5 dernières années','آخر ٥ سنوات','Últimos 5 anos','Letzte 5 Jahre','Ultimi 5 anni','Laatste 5 jaar'],
 form20:['Last 20 matches per coach','Her hocanın son 20 maçı','Últimos 20 partidos por entrenador','20 derniers matchs par entraîneur','آخر ٢٠ مباراة لكل مدرب','Últimos 20 jogos por treinador','Letzte 20 Spiele je Trainer','Ultime 20 partite per allenatore','Laatste 20 wedstrijden per trainer'],
 until:['Archive through','Arşiv kapanışı','Archivo hasta','Archives au','الأرشيف حتى','Arquivo até','Archivstand','Archivio al','Archief tot'],
 lastGame:['Last match','Son maç','Último partido','Dernier match','آخر مباراة','Último jogo','Letztes Spiel','Ultima partita','Laatste wedstrijd']
});
async function showCoachBoard(registry){
 const [clubs,nations,combined]=await Promise.all(['clubs','nations','combined'].map(mode=>json('/coach-data/ranking-'+mode+'.json')));
 // Nationality (Wikidata) is optional: the board works without it.
 const nat=await json('/coach-data/nationality.json').catch(()=>({countries:{},coaches:{}}));
 const panel=node('section','');panel.className='board lower';directory.before(panel);
 const h=node('h2',term('leaders')),controls=node('div','');controls.className='coachFilters';
 const mode=node('select',''),period=node('select',''),minimum=node('input',''),search=node('input','');
 const scopes={clubs,nations,combined};
 const competition=node('select','');competition.setAttribute('aria-label',term('allCompetitions'));
 mode.append(new Option(term('allScopes'),'combined'),new Option(tr('Clubs','Kulüpler'),'clubs'),new Option(tr('National teams','Millî takımlar'),'nations'));
 period.append(new Option(term('year1'),'year'),new Option(term('year5'),'five'),new Option(tr('All','Tümü'),'all'),new Option(term('form20'),'form'));
 period.value='all';
 minimum.type='number';minimum.min=1;minimum.step=1;search.type='search';search.placeholder=term('searchCoach');
 mode.setAttribute('aria-label',term('managed'));period.setAttribute('aria-label',term('leaders'));search.setAttribute('aria-label',term('searchCoach'));
 const nationality=node('select','');nationality.setAttribute('aria-label',tr('Nationality','Uyruk'));
 const tally={};for(const q of Object.values(nat.coaches))tally[q]=(tally[q]||0)+1;
 const countryName=q=>(nat.countries[q]||[])[atlasLocale==='tr'?2:1]||q;
 nationality.append(new Option(tr('All nationalities','Tüm uyruklar'),''));
 for(const q of Object.keys(tally).sort((a,b)=>countryName(a).localeCompare(countryName(b),atlasLocale)))nationality.append(new Option(countryName(q),q));
 nationality.hidden=!Object.keys(tally).length;
 const threshold=node('label',term('minimum'));threshold.append(minimum);controls.append(mode,competition,period,nationality,threshold,search);
 const detail=node('p',''),wrap=node('div',''),tbl=node('table','');wrap.className='scrollTable';wrap.append(tbl);
 const head=tbl.createTHead().insertRow(),body=tbl.createTBody(),more=node('button','＋');
 more.setAttribute('aria-label',tr('Show more teams','Daha fazla göster'));
 panel.append(h,controls,detail,wrap,more,node('p',term('formula')+' '+term('coachImpactFormula')));
 // Compact table: one record column (W-D-L), points with expectation, and the per-match rates side by side.
 // Full names stay in the header tooltips; the coach column is frozen while the rest scrolls.
 const cols=[[term('coach'),term('coach')],[tr('Matches','Maç'),term('record')],[tr('W-D-L','G-B-M'),tr('Wins - draws - losses','Galibiyet - beraberlik - mağlubiyet')],
  [tr('Pts (exp.)','Puan (bek.)'),term('actual')+' ('+term('expected')+')'],[tr('+Exp.','+Beklenti'),term('extra')],
  [tr('Impact','Etki'),tr('Career impact: Elo points the teams gained above the model\'s expectation','Kariyer katkısı: takımların modelin beklentisinin üstünde kazandığı Elo puanı')],
  [tr('Impact/m*','Etki/maç*'),tr('Impact per match, adjusted for sample size: impact ÷ (matches + 30), so a short spell cannot top the list by luck','Maç başına etki, örneklem büyüklüğüne göre düzeltilmiş: etki ÷ (maç + 30); kısa bir görev şansla listenin başına çıkamaz')],
  [tr('Development','Gelişim'),tr('Team development: how much stronger his teams were when he left than when he arrived, measured against the 20 best teams of each year','Takımı geliştirme: ayrıldığında takımın, geldiği zamana göre ne kadar güçlendiği; her yılın en iyi 20 takımına göre ölçülür')],
  [tr('Level','Seviye'),tr('Sustained excellence: the average strength of his teams during his matches, against the 20 best teams of each year (0 = top-20 average)','Zirvede kalma: maçları boyunca takımlarının ortalama gücü, her yılın en iyi 20 takımına göre (0 = ilk 20 ortalaması)')],
  [tr('Last','Son maç'),term('lastGame')]];
 const labels=cols.map(c=>c[0]);
 cols.forEach(([short,full])=>{const th=node('th',short);th.title=full;head.append(th)});
 wrap.classList.add('coachTable');
 let limit=30;const state={col:5,dir:-1};
 const number=new Intl.NumberFormat(atlasLocale,{maximumFractionDigits:2});
 const searchTerms=coachSearchTerms(registry);
 let data=combined;
 const cache=new Map();
 function fillCompetitions(){
  competition.replaceChildren(new Option(term('allCompetitions'),''));
  for(const key of (mode.value==='combined'?['clubs','nations']:[mode.value])){
   const group=document.createElement('optgroup');
   group.label=mode.options[key==='clubs'?1:2].text;
   const entries=Object.entries(scopes[key].competitions).map(([raw,file])=>[competitionName(raw),file]);
   // League groups (Top 5 / Top 10) first, then every competition by name.
   const groupFiles=Object.keys(leagueGroups).map(k=>scopes[key].competitions[k]).filter(Boolean);
   entries.sort((a,b)=>(groupFiles.includes(b[1])-groupFiles.includes(a[1]))||(groupFiles.includes(a[1])?groupFiles.indexOf(a[1])-groupFiles.indexOf(b[1]):a[0].localeCompare(b[0],atlasLocale)));
   for(const [name,file] of entries)group.append(new Option(name,file));
   competition.append(group);
  }
 }
 let request=0;
 async function choose(){
  const ticket=++request,file=competition.value;
  data=null;body.replaceChildren();more.hidden=true;detail.textContent='…';
  try{
   if(file&&!cache.has(file))cache.set(file,json('/coach-data/'+file));
   const result=file?await cache.get(file):scopes[mode.value];
   if(ticket!==request)return;
   data=result;reset();
  }catch(error){cache.delete(file);if(ticket===request)detail.textContent=String(error)}
 }
 function render(){
  if(!data)return;
  const needle=coachSearchKey(search.value);
  const from=nationality.value;
  const rows=data.rows[period.value].filter(([slug,n])=>n>=Math.max(1,minimum.valueAsNumber||1)&&searchTerms.get(slug)?.includes(needle)&&(!from||nat.coaches[slug]===from)).map(([slug,n,w,d,exp,impact,last,dev,level])=>{
   const actual=3*w+d,extra=actual-exp,adjusted=impact/(n+30);
   // Sort keys per column; the W-D-L column sorts by points per match.
   return {slug,w,d,l:n-w-d,exp,values:[registry.names[slug],n,n?actual/n:0,actual,extra,impact,adjusted,dev??null,level??null,last]};
  }).sort((a,b)=>a.values[0].localeCompare(b.values[0],atlasLocale));
  orderByColumn(rows,state,(r,i)=>r.values[i]);body.replaceChildren();
  const sign=v=>v<0?'down':'up';
  for(const r0 of rows.slice(0,limit)){
   const v=r0.values,r=body.insertRow();r.insertCell().append(coachPage(v[0],r0.slug));
   const cells=[[number.format(v[1])],[r0.w+'-'+r0.d+'-'+r0.l],[number.format(v[3])+' ('+number.format(Math.round(r0.exp))+')'],
    [metricNumber(v[4],0),sign(v[4])],[metricNumber(v[5],0),sign(v[5])],[metricNumber(v[6],2),sign(v[6])],[v[7]==null?'—':metricNumber(v[7],0),v[7]==null?'':sign(v[7])],[v[8]==null?'—':metricNumber(v[8],0),v[8]==null?'':sign(v[8])],[v[9]]];
   for(const [text,cls] of cells){const c=r.insertCell();c.textContent=text;if(cls)c.className=cls}
  }
  detail.textContent=term('until')+' · '+data.through+'　|　'+term('coaches')+' · '+rows.length;more.hidden=limit>=rows.length;
  if(mode.value==='combined'&&!competition.value)detail.textContent+='　|　'+mode.options[1].text+' · '+clubs.through+' / '+mode.options[2].text+' · '+nations.through;
  if(!rows.length){const empty=body.insertRow().insertCell();empty.colSpan=labels.length;empty.textContent=term('coaches')+' · 0'}
 }
 function reset(){limit=30;minimum.value=({combined:{year:15,five:50,all:100,form:20},clubs:{year:15,five:50,all:100,form:20},nations:{year:5,five:15,all:30,form:20}})[competition.value.includes('-nations-')?'nations':mode.value][period.value];minimum.disabled=period.value==='form';render()}
 sortHeaders(head,state,[1,-1,-1,-1,-1,-1,-1,-1,-1,-1],()=>{limit=30;syncKind();render()});
 // Four rankings, one table: the buttons sort by the column that measures each.
 const kinds=[[5,tr('Career impact','Kariyer katkısı')],[6,tr('Impact per match','Maç başına katkı')],[7,tr('Team development','Takımı geliştirme')],[8,tr('Sustained excellence','Zirvede kalma')]];
 const kindBar=node('div','');kindBar.className='rankKinds';kindBar.setAttribute('role','group');kindBar.setAttribute('aria-label',tr('Ranking','Sıralama'));
 const syncKind=()=>{for(const b of kindBar.children)b.setAttribute('aria-pressed',String(Number(b.dataset.col)===state.col&&state.dir===-1))};
 for(const [col,label] of kinds){const b=node('button',label);b.type='button';b.dataset.col=col;b.onclick=()=>{state.col=col;state.dir=-1;limit=30;syncKind();render();const u=new URL(location.href);u.searchParams.set('rank',col);history.replaceState(null,'',u)};kindBar.append(b)}
 controls.before(kindBar);
 const wantedKind=Number(new URLSearchParams(location.search).get('rank'));if(kinds.some(k=>k[0]===wantedKind))state.col=wantedKind;syncKind();
 mode.onchange=()=>{fillCompetitions();choose()};competition.onchange=choose;period.onchange=reset;minimum.oninput=search.oninput=nationality.onchange=()=>{limit=30;render();const u=new URL(location.href);if(nationality.value)u.searchParams.set('nationality',nationality.value);else u.searchParams.delete('nationality');history.replaceState(null,'',u)};more.onclick=()=>{limit+=50;render()};fillCompetitions();
 // The site-wide filter (Top 5 / Top 10) opens the board on that league group's club ranking.
 const scope=statScope();if(scope!=='all'&&clubs.competitions[scope]){mode.value='clubs';fillCompetitions();competition.value=clubs.competitions[scope];}
 const wanted=new URLSearchParams(location.search).get('nationality');if(wanted&&tally[wanted])nationality.value=wanted;
 choose();
}
