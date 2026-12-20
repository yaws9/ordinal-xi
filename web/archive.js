'use strict';
languageControl();
const getEl=id=>document.getElementById(id);
const cupIds=['champions-league','europa-league','conference-league','libertadores','world-cup','euro'];
const [section,pathSlug]=location.pathname.split('/').filter(Boolean);
const cupPage=section==='cups';
const requestedSlug=pathSlug||(!cupPage&&new URLSearchParams(location.search).get('id'));
const heading=getEl('heading'),content=getEl('content'),directory=getEl('directory');
const tr=(en,tu)=>atlasTranslate(en,tu);
async function json(path){const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()}
function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n}
function title(value){heading.textContent=value;document.title=value+' | Ordinal XI'}
function table(labels,parent=content){
 const wrap=node('div','');wrap.className='scrollTable';const table=document.createElement('table');
 const head=table.createTHead().insertRow();labels.forEach(label=>head.append(node('th',label)));
 wrap.append(table);parent.append(wrap);return table.createTBody()
}
function row(body,values){const r=body.insertRow();values.forEach(value=>r.insertCell().append(value));return r}
let clubCountries=new Map();
function teamLink(c,year){
 const link=archiveLink(c.team,profileLink(c.mode,c.id,year));
 link.prepend(teamMark(c.mode==='nations'?c.team:clubCountry(c.id,clubCountries.get(c.id))));
 return link;
}
const leaguePhaseCups=new Set(['champions-league','europa-league','conference-league']);
function renderCupPower(power,year,mode,season,forms){
 const label=term('eloPower')+(season?' · '+season:'');
 content.append(node('h2',label));
 if(!power){content.append(node('p',term('eloUnavailable')));return}
 const note=node('p',power.date+' · '+power.rows.length+' '+term('powerTeams'));
 content.append(note);
 const body=table(['#',tr('Team','Takım'),'Elo',...formWindows.map(formLabel)]);
 const tableElement=body.closest('table');
 tableElement.setAttribute('aria-label',label);
 for(const header of [...tableElement.tHead.rows[0].cells].slice(3)){
  header.className='formColumn';
  header.scope='col';
 }
 for(const [i,[name,id,elo]] of power.rows.entries()){
  const team=id?teamLink({team:name,mode,id},year):name;
  const item=row(body,[elo===null?'—':i+1,team,(elo==null?"—":elo.toFixed(1))]);
  if(elo===null){
   item.cells[0].setAttribute('data-missing','');item.cells[2].setAttribute('data-missing','');
  }else{
   item.cells[0].dataset.number=i+1;item.cells[2].dataset.number=elo;
  }
  insertFormCells(item,forms[id]);
 }
 sortTableBody(body,[1,1,-1,...formWindows.map(()=>-1)],{col:2,dir:-1});
}
function renderCupStandings(standings,side){
 const label=term('leaguePhase')+' · '+standings.season;
 const details=node('details','');details.className='officialStandings';
 const note=node('p',standings.through+' · ');
 note.append(archiveLink('UEFA',standings.source),' · '+term('qualificationZones'));
 details.append(node('summary',label),note);
 content.append(details);
 const labels=['#',tr('Team','Takım'),term('played'),tr('Wins','Galibiyet'),tr('Draws','Beraberlik'),
  tr('Losses','Mağlubiyet'),term('goalsFor'),term('goalsAgainst'),term('goalDifference'),term('actual')];
 const body=table(labels,details);
 body.closest('table').setAttribute('aria-label',label);
 for(const [rank,name,...stats] of standings.rows){
  const item=row(body,[rank,side(name),...stats]);
  item.className=rank<=8?'cupDirect':rank<=24?'cupPlayoff':'';
  [rank,...stats].forEach((value,i)=>{item.cells[i===0?0:i+1].dataset.number=value});
 }
 sortTableBody(body,[1,1,-1,-1,-1,-1,-1,-1,-1,-1]);
}
Object.assign(archiveTerms,{
 compareCoaches:['Compare coaches','Teknik direktörleri karşılaştır','Comparar entrenadores','Comparer les entraîneurs','قارن المدربين','Comparar treinadores','Trainer vergleichen','Confronta allenatori','Trainers vergelijken'],
 chooseCoaches:['Choose 2 to 4 coaches.','2 ila 4 hoca seç.','Elige de 2 a 4 entrenadores.','Choisissez 2 à 4 entraîneurs.','اختر من مدربين إلى أربعة.','Escolha de 2 a 4 treinadores.','Wähle 2 bis 4 Trainer.','Scegli da 2 a 4 allenatori.','Kies 2 tot 4 trainers.'],
 noCoachFound:['No matching coaches.','Eşleşen hoca bulunamadı.','No se encontraron entrenadores.','Aucun entraîneur trouvé.','لم يتم العثور على مدربين.','Nenhum treinador encontrado.','Keine passenden Trainer gefunden.','Nessun allenatore trovato.','Geen passende trainers gevonden.'],
 matchType:['Match type','Maç türü','Tipo de partido','Type de match','نوع المباراة','Tipo de jogo','Spieltyp','Tipo di partita','Wedstrijdtype'],
 removeCoach:['Remove','Kaldır','Quitar','Retirer','إزالة','Remover','Entfernen','Rimuovi','Verwijder'],
 bestCoachMatches:['Biggest positive coach impacts','Teknik direktör etki puanı en yüksek maçlar','Mayor impacto positivo','Plus forts impacts positifs','أكبر أثر إيجابي للمدرب','Maiores impactos positivos','Größte positive Trainereinflüsse','Maggiori impatti positivi','Grootste positieve trainersimpact'],
 worstCoachMatches:['Biggest negative coach impacts','Teknik direktör etki puanı en düşük maçlar','Mayor impacto negativo','Plus forts impacts négatifs','أكبر أثر سلبي للمدرب','Maiores impactos negativos','Größte negative Trainereinflüsse','Maggiori impatti negativi','Grootste negatieve trainersimpact'],
 noCoachMatches:['No matches for this selection.','Bu seçimde maç yok.','No hay partidos para esta selección.','Aucun match pour cette sélection.','لا توجد مباريات لهذا الاختيار.','Não há jogos para esta seleção.','Keine Spiele für diese Auswahl.','Nessuna partita per questa selezione.','Geen wedstrijden voor deze selectie.']
});
function coachComparisonUrl(selected){
 return '/coaches/?'+new URLSearchParams({compare:selected.join(','),lang:atlasLocale});
}
function canonicalCoachId(registry,id){
 const aliases=registry.aliases||{};
 return Object.hasOwn(aliases,id)?aliases[id]:id;
}
function coachSearchKey(text){
 return text.toLocaleLowerCase(atlasLocale).replaceAll('ı','i').normalize('NFKD')
  .replace(/\p{M}/gu,'').replaceAll('-',' ').replace(/\s+/g,' ').trim();
}
function coachSearchTerms(registry){
 const terms=new Map(Object.entries(registry.names).map(([id,name])=>[id,coachSearchKey(name+' '+id)]));
 for(const [alias,id] of Object.entries(registry.aliases||{})){
  if(terms.has(id))terms.set(id,terms.get(id)+' '+coachSearchKey(alias));
 }
 return terms;
}
function coachMatchLabels(){
 return [tr('Date','Tarih'),tr('Team','Takım'),tr('Opponent','Rakip'),tr('Competition','Turnuva'),tr('Score','Skor')];
}
function coachMatchCells(c,m,ids){
 return [m[0],teamLink(c,m[0].slice(0,4)),opponentProfile(m,c.mode,ids[c.mode]),leagues[m[2]]||competitionName(m[2]),m[4]+'–'+m[5]];
}
function renderCoachExtremes(parent,games,ids){
 parent.replaceChildren();
 const scored=games.map(game=>({...game,impact:coachImpact(game.m)}));
 for(const [label,sign] of [['bestCoachMatches',1],['worstCoachMatches',-1]]){
  parent.append(node('h2',term(label)));
  const best=scored.filter(({impact})=>sign*impact>0)
   .sort((a,b)=>sign*(b.impact-a.impact)||b.m[0].localeCompare(a.m[0])).slice(0,10);
  if(!best.length){parent.append(node('p',term('noCoachMatches')));continue}
  const body=table([...coachMatchLabels(),term('coachImpact'),term('teamEloChange')],parent);
  body.closest('table').setAttribute('aria-label',term(label));
  for(const {c,m,impact} of best){
   const values=[impact,m[6]];
   const entry=row(body,[...coachMatchCells(c,m,ids),...values.map(v=>metricNumber(v))]);
   values.forEach((value,i)=>{entry.cells[5+i].dataset.number=value;entry.cells[5+i].className=value<0?'down':'up'});
  }
  sortTableBody(body,[-1,1,1,1,-1,-1,-1],{col:5,dir:-sign});
 }
}
async function showCoachComparison(registry){
 const url=new URL(location.href);
 const selected=[...new Set(url.searchParams.get('compare').split(',').map(id=>canonicalCoachId(registry,id)))]
  .filter(id=>Object.hasOwn(registry.names,id)).slice(0,4);
 const terms=coachSearchTerms(registry);
 const names=Object.entries(registry.names).sort((a,b)=>a[1].localeCompare(b[1],atlasLocale))
  .map(([id,name])=>({id,name,key:coachSearchKey(name)}));
 const pending=new Map();
 function cached(path){
  if(!pending.has(path))pending.set(path,json(path).catch(error=>{pending.delete(path);throw error}));
  return pending.get(path);
 }
 const summary=getEl('summary'),results=node('section',''),chips=node('div','');
 chips.className='coachFilters';
 const picker=node('div',''),filters=node('div','');picker.className='coachPicker';filters.className='coachFilters';
 const search=node('input',''),suggestions=node('ul',''),status=node('p','');
 search.type='search';search.placeholder=term('searchCoach');search.setAttribute('aria-label',term('searchCoach'));
 search.setAttribute('autocomplete','off');
 suggestions.className='coachSuggestions';suggestions.id='coachSuggestions';
 search.setAttribute('aria-controls',suggestions.id);status.setAttribute('role','status');
 picker.append(search,suggestions,status);
 const mode=node('select',''),period=node('select',''),competition=node('select','');
 mode.append(new Option(term('allScopes'),'all'),new Option(tr('Clubs','Kulüpler'),'clubs'),new Option(tr('National teams','Millî takımlar'),'nations'));
 period.append(new Option(tr('All','Tümü'),'all'),new Option(term('year1'),'year'),new Option(term('year5'),'five'),new Option(term('form20'),'form'));
 mode.setAttribute('aria-label',term('managed'));period.setAttribute('aria-label',term('period'));
 competition.setAttribute('aria-label',term('allCompetitions'));
 const label=(name,control)=>{const el=node('label',name);el.append(control);return el};
 filters.append(label(term('managed'),mode),label(term('period'),period),label(tr('Competition','Turnuva'),competition));
 for(const [key,el] of [['scope',mode],['period',period]]){
  if([...el.options].some(o=>o.value===url.searchParams.get(key)))el.value=url.searchParams.get(key);
 }
 content.append(picker,chips,filters,results);
 results.setAttribute('aria-live','polite');
 function sync(){
  url.searchParams.set('compare',selected.join(','));
  for(const [key,value] of [['scope',mode.value],['period',period.value],['competition',competition.value]]){
   if(value&&value!=='all')url.searchParams.set(key,value);else url.searchParams.delete(key);
  }
  history.replaceState(null,'',url);
 }
 function addCoach(id){
  if(selected.length===4||selected.includes(id))return;
  selected.push(id);
  search.value='';
  update();
  if(!search.disabled)search.focus();
  else chips.lastElementChild?.querySelector('button').focus();
 }
 function findNames(){
  const query=coachSearchKey(search.value);
  const tokens=query.split(/\s+/);
  search.disabled=selected.length===4;
  const choices=query&&!search.disabled?names
   .filter(({id})=>!selected.includes(id)&&tokens.every(token=>terms.get(id).includes(token)))
   .sort((a,b)=>Number(b.key===query)-Number(a.key===query)||Number(b.key.startsWith(query))-Number(a.key.startsWith(query)))
   .slice(0,12):[];
  suggestions.replaceChildren(...choices.map(({id,name})=>{
   const li=node('li',''),button=node('button',name);button.type='button';
   button.onclick=()=>addCoach(id);li.append(button);return li;
  }));
  suggestions.hidden=!choices.length;
  status.textContent=query&&!choices.length&&!search.disabled?term('noCoachFound'):'';
  status.hidden=!status.textContent;
 }
 let revision=0;
 let data=[],rates={},windows;
 function render(){
  sync();results.replaceChildren();
  if(selected.length<2){summary.textContent=term('chooseCoaches');return}
  const window=windows.scopes?.[mode.value]||windows;
  summary.textContent=term('until')+' · '+window.through;
  const min=window.after[period.value]||'';
  const labels=[...statsLabels(),term('winRate'),term('lastGame')];
  const all=data.map(({id,games})=>{
   const matches=games.filter(({mode:m,m:game})=>(mode.value==='all'||mode.value===m)&&(!competition.value||game[2]===competition.value)&&game[0]>min);
   const scoped=period.value==='form'?matches.slice(0,20):matches;
   const totals={n:0,wins:0,draws:0,losses:0,actual:0,expected:0,extra:0,impact:0};
   for(const m of ['clubs','nations']){
    const stats=coachStats(scoped.filter(x=>m===x.mode).map(x=>x.m),rates[m]);
    for(const k of Object.keys(totals))totals[k]+=stats[k];
   }
   const win=totals.n?new Intl.NumberFormat(atlasLocale,{style:'percent',maximumFractionDigits:1}).format(totals.wins/totals.n):'—';
   return {id,values:[...(totals.n?statsValues(totals):[0,...Array(statsLabels().length-1).fill('—')]),win,scoped[0]?.m[0]||'—']};
  });
  const body=table(['',...all.map(({id})=>registry.names[id])],results);
  body.closest('table').setAttribute('aria-label',term('compareCoaches'));
  for(let i=0;i<labels.length;i++){
   const entry=row(body,[labels[i],...all.map(({values})=>values[i])]);
   const header=node('th',labels[i]);header.scope='row';entry.cells[0].replaceWith(header);
  }
  results.append(node('p',term('formula')+' '+term('coachImpactFormula')));
 }
 function fillCompetitions(value){
  const list=new Set(data.flatMap(({games})=>games.filter(g=>mode.value==='all'||mode.value===g.mode).map(({m})=>m[2])));
  const choices=[...list].map(k=>[k,leagues[k]||competitionName(k)]).sort((a,b)=>a[1].localeCompare(b[1],atlasLocale));
  competition.replaceChildren(new Option(term('allCompetitions'),''),...choices.map(([k,n])=>new Option(n,k)));
  competition.value=list.has(value)?value:'';
 }
 async function update(){
  const ticket=++revision;
  const preserved=competition.value||url.searchParams.get('competition');
  chips.replaceChildren();
  for(const id of selected){
   const remove=node('button','×');remove.type='button';remove.setAttribute('aria-label',term('removeCoach')+' '+registry.names[id]);
   remove.onclick=()=>{selected.splice(selected.indexOf(id),1);update();search.focus()};
   const chip=node('span','');chip.className='coachChip';chip.append(coachPage(registry.names[id],id),remove);chips.append(chip);
  }
  findNames();filters.hidden=selected.length<2;
  data=[];results.replaceChildren();
  if(selected.length<2){
   if(!competition.options.length)competition.append(new Option(term('allCompetitions'),''));
   sync();summary.textContent=term('chooseCoaches');return;
  }
  summary.textContent='…';
  try{
   const [[clubs,nations,combined],matches]=await Promise.all([
    Promise.all([cached('/draw-clubs.json'),cached('/draw-nations.json'),cached('/coach-data/ranking-combined.json')]),
    Promise.all(selected.map(async id=>{
     const {teams}=await cached('/coach-data/people/'+id+'.json');
     const groups=await Promise.all(Object.entries(teams).map(async ([team,[mode,,indices]])=>{
      if(!indices.length)return [];
      const all=await cached('/matches/'+mode+'/'+team+'.json');
      return indices.filter(i=>all[i]).map(i=>({mode,team,index:Number(i),m:all[i]}));
     }));
     return {id,games:groups.flat().sort((a,b)=>b.m[0].localeCompare(a.m[0])||b.team.localeCompare(a.team)||b.index-a.index)};
    }))
   ]);
   if(ticket!==revision)return;
   windows=combined;rates={clubs,nations};data=matches;
   fillCompetitions(preserved);render();
  }catch(error){
   if(ticket===revision)summary.textContent=tr('Profile unavailable','Sayfa yüklenemedi');
  }
 }
 search.oninput=findNames;
 picker.onkeydown=event=>{
  const options=[...suggestions.querySelectorAll('button')];
  const index=options.indexOf(event.target);
  if(event.key==='Escape'&&options.length){
   event.preventDefault();search.value='';findNames();search.focus();
  }else if(event.key==='Enter'&&event.target===search&&options.length){
   event.preventDefault();options[0].click();
  }else if(event.key==='ArrowDown'&&options.length){
   event.preventDefault();options[Math.min(index+1,options.length-1)].focus();
  }else if(event.key==='ArrowUp'&&index>=0){
   event.preventDefault();(options[index-1]||search).focus();
  }
 };
 mode.onchange=()=>{if(data.length){fillCompetitions(competition.value);render()}};
 period.onchange=competition.onchange=()=>{if(data.length)render()};
 await update();
}

async function start(){
 const [registry,clubs]=await Promise.all([
  json('/coach-data/index.json'),
  json('/history/clubs/teams.json').catch(()=>[]),
 ]);
 clubCountries=new Map(clubs.map(([id,,country])=>[id,country]));
 const slug=cupPage?requestedSlug:canonicalCoachId(registry,requestedSlug);
 if(!cupPage&&slug!==requestedSlug){
  const url=new URL(location.href);
  url.pathname='/coaches/';
  url.searchParams.set('id',slug);
  history.replaceState(null,'',url);
 }
 const group=term(section);title(group);
 getEl('nav').append(archiveLink(term('cups'),'/cups/'),archiveLink(term('coaches'),'/coaches/'));
 if(!cupPage){
  const compare=archiveLink(term('compareCoaches'),coachComparisonUrl(registry.names[slug]?[slug]:[]));
  getEl('nav').append(compare);
  if(new URLSearchParams(location.search).has('compare')&&!slug){
   compare.setAttribute('aria-current','page');
   title(term('compareCoaches'));
   return showCoachComparison(registry);
  }
 }
 const entries=cupPage?cupIds.map(id=>[id,term(id)]):Object.entries(registry.names).sort((a,b)=>a[1].localeCompare(b[1],atlasLocale));
 if(cupPage){for(const [id,name] of entries){const link=archiveLink(name,'/cups/'+id+'/');if(id===slug)link.setAttribute('aria-current','page');directory.append(link)}}
 else if(!slug){
  await showCoachBoard(registry);
  const search=node('input','');search.type='search';search.placeholder=term('searchCoach');search.setAttribute('aria-label',term('searchCoach'));directory.before(search);
  const more=node('button',atlasTranslate('Show more teams','Daha fazla göster'));directory.after(more);let limit=60;
  const terms=coachSearchTerms(registry);
  const render=()=>{directory.replaceChildren();const filtered=entries.filter(([id])=>terms.get(id).includes(coachSearchKey(search.value)));
   getEl('summary').textContent=filtered.length+' / '+entries.length;for(const [id,name] of filtered.slice(0,limit))directory.append(coachPage(name,id));more.hidden=filtered.length<=limit};
  more.textContent='＋';more.setAttribute('aria-label',atlasTranslate('Show more matches','Daha fazla göster'));more.onclick=()=>{limit+=100;render()};search.oninput=()=>{limit=60;render()};render()
 }
 if(!slug)return;
 title(entries.find(e=>e[0]===slug)[1]);
 if(cupPage){
  if(slug==='champions-league')getEl('nav').append(archiveLink(tr('Data coverage','Veri kapsamı'),'/coverage/#champions-league'));
  const [fixtures,staff,standings,power]=await Promise.all([
   json('/cups/'+slug+'/results.json'),json('/coach-data/cups/'+slug+'.json'),
   leaguePhaseCups.has(slug)?json('/cups/'+slug+'/standings.json'):null, json('/cups/'+slug+'/power.json')
  ]);const games=fixtures.reverse();
  const years=[...new Set(games.map(m=>m[0].slice(0,4)))];
  const select=getEl('year');getEl('period').hidden=false;getEl('yearText').textContent=term('period');
  select.replaceChildren(...years.map(y=>new Option(y,y)));
  const chosen=new URLSearchParams(location.search).get('year');if(years.includes(chosen))select.value=chosen;
  const nat=['world-cup','euro'].includes(slug), mode=nat?'nations':'clubs';
  const catalog=await json('/history/'+mode+'/teams.json'), ids=new Map();
  for(const [id,name] of catalog)ids.set(name,ids.has(name)?null:id);
  let revision=0;
  const show=async()=>{
   const ticket=++revision,year=select.value;
   const forms=power[year]?await json('/form/'+mode+'/'+year+'.json'):{};
   if(ticket!==revision)return;
   const list=games.filter(m=>m[0].startsWith(year));content.replaceChildren();
   getEl('summary').textContent=term('record')+' · '+list.length+'  |  '+list.at(-1)[0]+' — '+list[0][0];
   const participants=new Map();
   for(const [name,id] of power[year]?.rows||[])participants.set(name,participants.has(name)?null:id);
   const side=n=>{const id=ids.get(n)||participants.get(n);return id&&Number(year)>=1976?teamLink({team:n,mode,id},year):n};
   const season=standings?.year===year?standings.season:null;
   renderCupPower(power[year],year,mode,season,forms);
   if(season)renderCupStandings(standings,side);
   content.append(node('h2',tr('Match history','Maç geçmişi')));
   const body=table([tr('Date','Tarih'),tr('Team','Takım'),tr('Score','Skor'),tr('Opponent','Rakip'),term('coaches')]);
   for(const [date,h,a,x,y,end,shootout] of list){
    const managers=node('span','');[h,a].forEach((name,i)=>{if(i)managers.append(' / ');const who=staff[date+'|'+name+'|'+(i?h:a)];managers.append(who?coachPage(registry.names[who],who):'—')});
    const score=end==='P'?(x==null?'':x+'–'+y+' · ')+term('pens')+(shootout?' '+shootout:''):x+'–'+y;
    row(body,[date,side(h),end==='A'?score+' · '+tr('Awarded','Hükmen'):score,side(a),managers])
   }
   sortTableBody(body,[-1,1,-1,1,1]);
  };
  select.onchange=()=>{const u=new URL(location.href);u.searchParams.set('year',select.value);history.replaceState(null,'',u);show().catch(()=>title(tr('Profile unavailable','Sayfa yüklenemedi')))};await show();
 }else{
  const [detail,clubsRates,nationsRates,verified,changes]=await Promise.all([json('/coach-data/people/'+slug+'.json').catch(()=>({teams:{}})),json('/draw-clubs.json'),json('/draw-nations.json'),json('/coaches.json'),json('/coach-data/changes.json').catch(()=>({teams:{},names:{}}))]);
  // Recorded changes of coach after the archive date: [fromDate, coachKey, source] per team.
  const spans=new Map();for(const [team,list] of Object.entries(changes.teams||{})){const sorted=list.slice().sort((a,b)=>a[0].localeCompare(b[0]));sorted.forEach((c,i)=>{if(c[1]===slug)spans.set(team,[c[0],sorted[i+1]?.[0]||'9999'])});spans.set(team+'#next',sorted)}
  for(const [team] of spans)if(!team.includes('#')&&!detail.teams[team])detail.teams[team]=['clubs',(await json('/history/clubs/teams.json').catch(()=>[])).find(r=>r[0]===team)?.[1]||team,[]];
  const compare=archiveLink(term('compareCoaches'),coachComparisonUrl([slug]));
  directory.append(compare);
  content.append(node('h2',term('managed')));
  const teamTable=table([tr('Team','Takım'),term('observed'),...statsLabels()]);
  const groups=await Promise.all(Object.entries(detail.teams).map(async ([id,[mode,name,indices]])=>{
   const all=await json('/matches/'+mode+'/'+id+'.json');const matches=indices.map(i=>all[i]);
   // Results after the archive date: the same carry-forward the team page uses. If this coach has
   // the team's latest archived match, the team's later finals (live Elo) are his, up to 60 days on.
   if(mode==='clubs')try{
    const assigned=await json('/coach-data/teams/'+id+'.json').catch(()=>({}));
    const lastIndex=Object.keys(assigned).length?Math.max(...Object.keys(assigned).map(Number)):-1;
    const span=spans.get(id),later=(spans.get(id+'#next')||[]).filter(c=>c[1]!==slug);
    if(span||(assigned[lastIndex]===slug&&all[lastIndex])){
     const since=all[lastIndex]?.[0]||'',{fixtureRow}=await import('/profile-matches.mjs');
     const feed=await (await fetch('/api/fixtures/team/clubs/'+id)).json();
     const seen=new Set(all.map(m=>m[0]+'|'+m[10]));
     // A recorded span decides; otherwise the 60-day carry-forward, cut at the next recorded coach.
     const cut=later.find(c=>c[0]>since.slice(0,10))?.[0]||'9999';
     const mine=m=>span?m[0].slice(0,10)>=span[0]&&m[0].slice(0,10)<span[1]:m[0].slice(0,10)<cut&&Date.parse(m[0])-Date.parse(since)<=60*86400000;
     const recent=(feed.fixtures||[]).map(f=>fixtureRow(f,id)).filter(m=>m&&m[0]>since&&m[6]!=null&&!seen.has(m[0]+'|'+m[10])&&mine(m));
     matches.push(...recent.sort((a,b)=>a[0].localeCompare(b[0])));
    }
   }catch{}
   // Site-wide filter: only top-flight matches in the group's leagues and those clubs' European matches.
   const scope=statScope();
   if(scope!=='all')return {c:{id,mode,team:name},matches:mode==='clubs'?matches.filter(m=>inLeagueScope(m,all,scope)):[]};
   return {c:{id,mode,team:name},matches}
  }));
  if(statScope()!=='all')content.append(node('p',atlasTranslate('Filter: ','Filtre: ')+leagueGroupLabel(statScope())+atlasTranslate(' — top-flight matches in these leagues and those clubs’ European matches.',' — bu liglerdeki birinci lig maçları ve bu kulüplerin Avrupa kupası maçları.')));
  for(const {c,matches} of groups.filter(g=>g.matches.length).sort((a,b)=>(b.matches.at(-1)?.[0]||'').localeCompare(a.matches.at(-1)?.[0]||''))){
   const start=matches[0]?.[0],end=matches.at(-1)?.[0];
   const stats=coachStats(matches,c.mode==='clubs'?clubsRates:nationsRates);
   const entry=row(teamTable,[teamLink(c,end?.slice(0,4)||''),start?start+' — '+end:'—',...statsValues(stats)]);markStats(entry,stats);
   const filter=coachPage(term('teamPerformance'),slug,c.id);
   entry.cells[0].append(' · ',filter);
  }
  sortTableBody(teamTable,[1,1,...statsLabels().map(()=>-1)]);
  content.append(node('p',term('formula')+' '+term('coachImpactFormula')));
  for(const c of verified.filter(c=>canonicalCoachId(registry,c.slug)===slug)){
   const spell=node('p','');spell.append(teamLink(c,c.end.slice(0,4)),' · '+c.start+' — '+(c.ongoing?'…':c.end)+' · ');
   c.sources.forEach((url,i)=>spell.append(archiveLink(term('source')+' '+(i+1),url),' '));content.append(spell);
  }
  if(detail.career.length){content.append(node('h2',term('career')));const list=node('ul','');for(const [years,name] of detail.career)list.append(node('li',years+' · '+name));content.append(list);
   if(detail.wiki)content.append(archiveLink('Wikipedia','https://en.wikipedia.org/wiki/'+encodeURIComponent(detail.wiki.replaceAll(' ','_'))))}
  const [clubCatalog,nationCatalog]=await Promise.all(
   ['clubs','nations'].map(mode=>json('/history/'+mode+'/teams.json'))
  );
  const ids={clubs:new Set(clubCatalog.map(r=>r[0])),nations:new Set(nationCatalog.map(r=>r[0]))};
  const filter=node('label',term('teamPerformance')+' ');
  const select=node('select','');
  select.append(new Option(term('allTeams'),''));
  for(const {c} of groups)select.append(new Option(c.team,c.id));
  filter.append(select);
  const performance=node('section','');
  performance.className='coachPerformance';
  const extremes=node('section',''),scopeLabel=node('label',term('matchType')+' '),scope=node('select','');
  scope.append(new Option(term('allScopes'),'all'),new Option(tr('Clubs','Kulüpler'),'clubs'),new Option(tr('National teams','Millî takımlar'),'nations'));
  scopeLabel.className='coachEloScope';scopeLabel.append(scope);
  content.append(filter,performance,scopeLabel,extremes,node('h2',tr('Match history','Maç geçmişi')));
  const url=new URL(location.href);
  const initial=url.searchParams.get('team');
  if(groups.some(({c})=>c.id===initial))select.value=initial;
  const initialScope=url.searchParams.get('eloScope');
  if(['clubs','nations'].includes(initialScope))scope.value=initialScope;
  let games=[];
  let body;
  function renderExtremes(){
   renderCoachExtremes(extremes,games.filter(({c})=>scope.value==='all'||c.mode===scope.value),ids);
  }
  function renderPerformance(){
   body?.closest('.scrollTable').remove();
   performance.replaceChildren();
   const group=groups.find(({c})=>c.id===select.value);
   games=(group?[group]:groups).flatMap(({c,matches})=>matches.map(m=>({c,m})))
     .sort((a,b)=>b.m[0].localeCompare(a.m[0]));
   const count=test=>games.filter(({m})=>test(m[4]-m[5])).length;
   const record=[count(x=>x>0),count(x=>x===0),count(x=>x<0)].join(' / ');
   getEl('summary').textContent=term('record')+' · '+games.length+'  |  '+tr('Wins / draws / losses','Galibiyet / beraberlik / mağlubiyet')+' · '+record;
   if(group){
    const {c,matches}=group;
    const stats=coachStats(matches,c.mode==='clubs'?clubsRates:nationsRates);
    const winRate=new Intl.NumberFormat(atlasLocale,{style:'percent',maximumFractionDigits:1}).format(stats.n?stats.wins/stats.n:0);
    const statsList=node('dl','');
    const values=statsValues(stats);
    for(const [label,value] of statsLabels().map((label,i)=>[label,values[i]]).concat([[term('winRate'),winRate]])){
     const metric=node('div','');metric.append(node('dt',label),node('dd',value));statsList.append(metric);
    }
    const dates=node('p',matches[0]?.[0]+' — '+matches.at(-1)?.[0]);
    performance.append(node('h2',c.team),dates,statsList);
   }
   renderExtremes();
   body=table([...coachMatchLabels(),...coachRateLabels(),term('teamEloChange')]);
   for(const {c,m} of games){
    const values=[...coachRates(coachStats([m],c.mode==='clubs'?clubsRates:nationsRates)),m[6]];
    const entry=row(body,[m[0],teamLink(c,m[0].slice(0,4)),opponentProfile(m,c.mode,ids[c.mode]),competitionName(m[2]),m[4]+'–'+m[5],...values.map(v=>metricNumber(v))]);
    values.forEach((v,i)=>{entry.cells[5+i].dataset.number=v;entry.cells[5+i].className=v<0?'down':'up'});
   }
   sortTableBody(body,[-1,1,1,1,-1,-1,-1,-1]);
  }
  select.onchange=()=>{
   if(select.value)url.searchParams.set('team',select.value);
   else url.searchParams.delete('team');
   history.replaceState(null,'',url);
   renderPerformance();
  };
  scope.onchange=()=>{
   if(scope.value==='all')url.searchParams.delete('eloScope');
   else url.searchParams.set('eloScope',scope.value);
   history.replaceState(null,'',url);
   renderExtremes();
  };
  renderPerformance();
 }
}
start().catch(()=>title(tr('Profile unavailable','Sayfa yüklenemedi')));
