'use strict';
const $=id=>document.getElementById(id);
const path=location.pathname.split('/').filter(Boolean), place=path[0]==='leagues'?path[1]:'', mode=path[0]==='nations'?'nations':'clubs';
const url=new URL(location.href), params=url.searchParams, key='elo-atlas:'+mode, colors=['#e0c894','#91c3c0','#e5a78d','#b9b2d9','#d8ddd1','#d89bb1'];
const federationBoard=mode==='clubs'&&!place;
let federation=params.get('confederation')==='world'||Object.hasOwn(confederations,params.get('confederation'))||Object.hasOwn(leagueGroups,params.get('confederation'))?params.get('confederation'):statScope()!=='all'?statScope():'uefa';
let scenarioRows=[];
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stored(key,other){try{return JSON.parse(localStorage.getItem(key))??other}catch{return other}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
let forms={};
let rates, schedule, favorites=new Set(stored(key+':stars',[])), selected=[], range=Number(params.get('range')||5), limit=15, archive, catalog, meta, filtered, graphState, loadToken=0, chartToken=0;
if(![1,5,10,50].includes(range))range=5;
const t=(en,tu)=>atlasTranslate(en,tu), fmt=n=>(n>=0?'+':'')+n.toFixed(1), fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const epoch=Date.UTC(1975,11,29),weekMs=604800000,weekDate=i=>new Date(epoch+i*weekMs),weekISO=i=>weekDate(i).toISOString().slice(0,10);
const memory=new Map(), tracks=new Map();
async function json(path){if(!memory.has(path))memory.set(path,fetch(path).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{memory.delete(path);throw e}));return memory.get(path)}
function put(id,text){$(id).textContent=text}
function names(id){return catalog.get(id)?.[1]||''}
function opt(v,s){return new Option(s,v)}
function btn(label,fn,cls=''){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b}
function reflect(){url.searchParams.set('year',$('year').value);url.searchParams.set('range',range);url.searchParams.set('teams',selected.join(','));if(federationBoard)url.searchParams.set('confederation',federation);history.replaceState(null,'',url)}
const leagueRegions=[
 ['150',{austria:'AT',belgium:'BE',croatia:'HR','czech-republic':'CZ',denmark:'DK',england:'',france:'FR',germany:'DE',greece:'GR',hungary:'HU',italy:'IT',netherlands:'NL',norway:'NO',poland:'PL',portugal:'PT',romania:'RO',scotland:'',spain:'ES',sweden:'SE',switzerland:'CH',turkey:'TR',ukraine:'UA'}],
 ['142',{'china-pr':'CN',japan:'JP','korea-republic':'KR','saudi-arabia':'SA'}],
 ['002',{egypt:'EG',morocco:'MA','south-africa':'ZA'}],
 ['003',{mexico:'MX','united-states':'US'}],
 ['005',{argentina:'AR',brazil:'BR',chile:'CL',colombia:'CO',ecuador:'EC',uruguay:'UY'}],
 ['009',{australia:'AU'}],
];

Object.assign(archiveTerms,{
 '150':['Europe','Avrupa','Europa','Europe','أوروبا','Europa','Europa','Europa','Europa'],
 '142':['Asia','Asya','Asia','Asie','آسيا','Ásia','Asien','Asia','Azië'],
 '002':['Africa','Afrika','África','Afrique','أفريقيا','África','Afrika','Africa','Afrika'],
 '003':['North America','Kuzey Amerika','América del Norte','Amérique du Nord','أمريكا الشمالية','América do Norte','Nordamerika','America del Nord','Noord-Amerika'],
 '005':['South America','Güney Amerika','América del Sur','Amérique du Sud','أمريكا الجنوبية','América do Sul','Südamerika','America del Sud','Zuid-Amerika'],
 '009':['Oceania','Okyanusya','Oceanía','Océanie','أوقيانوسيا','Oceania','Ozeanien','Oceania','Oceanië'],
 AQ:['Antarctica','Antarktika','Antártida','Antarctique','القارة القطبية الجنوبية','Antártida','Antarktika','Antartide','Antarctica']
});

function compareLeaguesLink(){
 const link=archiveLink(term('leaguesCompare'),'/leagues/?lang='+atlasLocale);
 link.dataset.leagueComparison='';
 return link;
}

function renderLeagueDirectory(){
 const directory=$('directory');
 const regions=new Intl.DisplayNames(atlasLocale,{type:'region'});
 const collator=new Intl.Collator(atlasLocale);
 const activeCountry=place.replace(/-[234]$/,'');
 const leagueIdsByCountry=new Map();
 for(const id of Object.keys(leagues)){
  const country=id.replace(/-[234]$/,'');
  if(!leagueIdsByCountry.has(country))leagueIdsByCountry.set(country,[]);
  leagueIdsByCountry.get(country).push(id);
 }
 directory.replaceChildren(compareLeaguesLink());
 for(const [region,countries] of leagueRegions){
  const continent=document.createElement('details');
  continent.className='leagueContinent';
  continent.open=Object.hasOwn(countries,activeCountry);
  const summary=document.createElement('summary');
  summary.textContent=term(region);
  continent.append(summary);
  const entries=Object.entries(countries).map(([id,code])=>[
   id,code?regions.of(code):id==='england'?competitionName('england'):t('Scotland','İskoçya')
  ]).sort((a,b)=>collator.compare(a[1],b[1]));
  for(const [country,label] of entries){
   const group=document.createElement('details');
   group.className='leagueCountry';
   group.open=country===activeCountry;
   const heading=document.createElement('summary');
   heading.append(teamMark(country),label);
   group.append(heading);
   for(const id of (leagueIdsByCountry.get(country)||[]).sort()){
    const link=archiveLink(leagues[id],'/leagues/'+id+'/?lang='+atlasLocale);
    if(id===place){
     link.className='current';
     link.setAttribute('aria-current','page');
    }
    group.append(link);
   }
   continent.append(group);
  }
  if(!entries.length){
   const empty=document.createElement('p');
   empty.textContent=t('No leagues in the archive','Arşivde lig bulunmuyor');
   continent.append(empty);
  }
  directory.append(continent);
 }
 directory.append(archiveLink(t('Data coverage','Veri kapsamı ve eksikler'),'/coverage/'+(place?'#league-'+place:'')));
}
function labels(){
 languageControl();
 const national=mode==='nations';put('scope',t('Football archive','Futbol arşivi')+' / '+(national?t('National teams','Millî takımlar'):t('Clubs','Kulüpler')));
 put('headline',place?leagues[place]:national?t('National team rankings','Millî takım sıralaması'):t('Club rankings','Kulüp sıralaması'));
 document.title=$('headline').textContent+' | Ordinal XI';
 $('period').firstElementChild.textContent=t('Archive year','Arşiv yılı');
 if(national)$('scope').textContent=term('scope');
 $('nav').innerHTML='<a href="/" class="'+(!national?'current':'')+'">'+t('Clubs','Kulüpler')+'</a><a href="/nations/" class="'+(national?'current':'')+'">'+t('National teams','Millî takımlar')+'</a><a href="/sim/">'+t('Season simulation','Sezon simülasyonu')+'</a><a href="/peaks/">'+t('All-time highs','Tüm zamanların zirveleri')+'</a><a href="#directory">'+t('Leagues','Ligler')+'</a>';
 $('nav').lastChild.onclick=e=>{e.preventDefault();$('directory').scrollIntoView({behavior:'smooth'})};
 $('nav').append(archiveLink(term('cups'),'/cups/'),archiveLink(term('coaches'),'/coaches/'),archiveLink(term('live'),'/live/'),archiveLink(atlasTranslate('World football','Dünya futbolu'),'/world/'));
 put('chartTitle',t('Elo timeline','Elo geçmişi'));put('rankTitle',term('eloPower'));put('team',t('Team','Takım'));$('home').setAttribute('aria-label',t('Home club','Ev sahibi'));$('away').setAttribute('aria-label',t('Away club','Deplasman'));$('result').setAttribute('aria-label',t('Result','Sonuç'));$('homeStrip')?.setAttribute('aria-label',t('Today in the ratings','Puanlarda bugün'));document.querySelector('.boardLinks')?.setAttribute('aria-label',t('More rankings','Diğer sıralamalar'));put('leagueTitle',t('League directory','Ligler'));put('favTitle',t('My favorites','Favorilerim'));put('more',t('Show more teams','Daha fazla takım'));put('simTitle',t('Match scenario','Maç senaryosu'));put('neutralText',t('Neutral ground','Tarafsız saha'));put('method',t('Method and archive coverage','Yöntem ve arşiv kapsamı'));put('add',t('+ Compare teams','+ Takım karşılaştır'));
 $('search').placeholder=matchMedia('(max-width:440px)').matches?t('Search','Ara'):t('Search ranking','Sıralamada ara');$('search').setAttribute('aria-label',$('search').placeholder);$('findTeam').placeholder=t('Search all archive teams','Tüm arşivde takım ara');$('findTeam').setAttribute('aria-label',$('findTeam').placeholder);
 renderLeagueDirectory();
 const table=$('rows').closest('table');
 const scroll=document.createElement('div');
 scroll.className='rankingScroll';
 table.before(scroll);scroll.append(table);table.classList.add('rankingTable');mobileFormPicker();
 $('form').replaceWith(...formWindows.map((size,w)=>{
  const header=document.createElement('th');
  header.scope='col';header.className='formColumn';header.dataset.w=w;header.textContent=formLabel(size);
  return header;
 }));
 // Favourite stars: a JavaScript-only column, so its header is added here, not in the static page.
 if(!table.querySelector('th.favColumn')){const fh=document.createElement('th');fh.scope='col';fh.className='favColumn';fh.innerHTML='<span class="sr-only">'+t('Favourite','Favori')+'</span>';table.tHead.rows[0].append(fh)}
 (document.getElementById('moreToggle')||document.querySelector('.chartcard')).before(document.querySelector('.layout'));   // phones: the ranking stays above the timeline button
 homeIntro();
 if(!place&&!national){
  const shortcuts=document.createElement('nav');
  shortcuts.className='competitionShortcuts';
  shortcuts.setAttribute('aria-label',t('Featured competitions','Öne çıkan ligler ve kupalar'));
  const links=[
   ...['england','spain','italy','germany','france','turkey'].map(id=>[leagues[id],'/leagues/'+id+'/']),
   ...['champions-league','europa-league','conference-league','libertadores'].map(id=>[term(id),'/cups/'+id+'/'])
  ];
  shortcuts.append(compareLeaguesLink(),...links.map(([label,href])=>archiveLink(label,href+'?lang='+atlasLocale)));
  const filters=document.createElement('nav');
  filters.id='federationFilters';
  filters.className='federationFilters';
  filters.setAttribute('aria-label',t('Confederation','Konfederasyon'));
  for(const [code,label] of [['world',t('World','Dünya')],...Object.keys(leagueGroups).map(code=>[code,leagueGroupLabel(code)]),...Object.entries(confederations)]){
   const button=btn(label,()=>changeFederation(code));
   button.dataset.federation=code;
   if(leagueGroups[code])button.className='leagueGroup';
   filters.append(button);
  }
  // The home page holds a static, empty panel in place (no layout shift); other pages get a new one.
  const panel=document.querySelector('main .filterPanel')||document.createElement('details');panel.className='filterPanel';
  const sum=panel.querySelector('summary')||document.createElement('summary');sum.id='filterSummary';sum.textContent=t('Filters & competitions','Filtreler ve ligler');
  panel.append(sum,filters,shortcuts);const bh=document.body.classList.contains('mtabs')&&document.querySelector('#rankings .boardhead');if(bh){sum.textContent=t('Filters','Filtre');bh.append(panel)}else document.querySelector('.intro').after(panel);
  updateFederationHeading();
 } else document.querySelector('main .filterPanel')?.remove();

 put('desc',t('Weekly archive replay. Club K=12, national K=32. Form sums each team’s own Elo changes over the selected number of matches. Cross-country club changes are split 90/10. Domestic home advantage is 65 with a team adjustment capped at ±30. Between clubs of two countries it is the standard 65; 0 on neutral ground. Coverage of domestic cups is partial. Club shootouts and matches labelled as national friendlies are excluded. * marks a sample smaller than the selected window. The rankings include clubs active in the previous 365 days and nations in the previous 730. Between observations the chart carries the last recorded rating forward; lead changes use weekly closing values.','Arşiv takvim haftalarıyla hesaplanır. Kulüp K=12, millî K=32. Form, seçilen maçlarda takımın Elo değişimlerinin toplamıdır. Ülkeler arası kulüp maçlarında pay %90/%10. Yerel saha avantajı 65, takıma özel düzeltme en fazla ±30. Farklı ülkelerin kulüpleri arasında standart 65; tarafsız sahada 0. Ulusal kupa kapsamı kısmi. Penaltılı kulüp maçları ve hazırlık olarak etiketlenen millî maçlar dışarıda. * Seçilen aralıktan daha az maç bulunduğunu gösterir. Son 365 günde oynayan kulüpler ve 730 günde oynayan millîler gösterilir. Grafik iki kayıt arasındaki boş haftalarda son kayıtlı puanı taşır. Geçişler haftalık kapanışları gösterir.')+' '+term('nationalCap'));
 put('tests',t('Validation · 2020–23 MSE by league share: ','Test · 2020–23 lig payına göre hata: ')+meta.tests.filter(x=>x[0]).map(x=>100*x[1]+'% = '+x[3].toFixed(5)).join(' / '));
}
function updateFederationHeading(){
 const label=federation==='world'?t('World','Dünya'):leagueGroups[federation]?leagueGroupLabel(federation):confederations[federation];
 put('headline',t('Club rankings','Kulüp sıralaması')+' · '+label);
 put('rankTitle',term('eloPower')+' · '+label);$('rankTitle').classList.add('sr-only');
 document.title=$('headline').textContent+' | Ordinal XI';
 for(const button of $('federationFilters').children)button.setAttribute('aria-pressed',button.dataset.federation===federation);
}
function inFederation(id){
 if(federation==='world')return true;
 if(leagueGroups[federation])return leagueGroupRows(archive,federation).some(r=>r[6]===id);
 return clubConfederation(id,catalog.get(id)?.[2],Number(archive.date.slice(0,4)))===federation;
}
function selectRanking(){
 filtered=place?leagueRows(archive,place):federationBoard?(leagueGroups[federation]?leagueGroupRows(archive,federation):confederationRows(archive,federation)):archive.rows;
 limit=initialLimit();
}
function fillScenario(){
 scenarioRows=federationBoard?filtered:archive.rows;
 for(const k of ['home','away'])$(k).replaceChildren(...scenarioRows.map((r,i)=>opt(i,r[0])));
 if(filtered.length){
  $('home').value=scenarioRows.indexOf(filtered[0]);
  $('away').value=scenarioRows.indexOf(filtered[1]||filtered[0]);
 }
}
function changeFederation(code){
 if(code===federation||!archive)return;
 federation=code;url.searchParams.delete('match');{const u=new URL(location.href);u.searchParams.delete('match');history.replaceState(null,'',u)}
 updateFederationHeading();
 $('search').value='';
 $('findTeam').value='';
 selectRanking();
 selected=filtered.slice(0,3).map(r=>r[6]);
 fillScenario();
 renderBoard();renderRecent();renderFav();picker();scenario();graph();
}
async function loadYear(first=false){
 const token=++loadToken;
 const year=$('year').value;
 const [data,readForms]=await Promise.all([json(mode+'-'+year+'.json'),json('/form/'+mode+'/'+year+'.json')]);
 if(token!==loadToken)return;
 archive=data;forms=readForms;selectRanking();dailyOrdinal();
 for(const link of document.querySelectorAll('[data-league-comparison]'))link.href='/leagues/?'+new URLSearchParams({lang:atlasLocale,year});
 if(first){
  const incoming=params.has('teams')?params.get('teams').split(','):null;
  selected=incoming?incoming.filter(id=>catalog.has(id)&&(!federationBoard||inFederation(id))).slice(0,6):filtered.slice(0,3).map(r=>r[6]);
 }else if(federationBoard){
  const before=selected.length;
  selected=selected.filter(inFederation);
  if(before&&!selected.length)selected=filtered.slice(0,3).map(r=>r[6]);
 }
 fillScenario();
 $('result').replaceChildren(opt(1,t('Home win','Ev kazanır')),opt(.5,t('Draw','Beraberlik')),opt(0,t('Away win','Deplasman kazanır')));
 const shared=first&&restoreMatch();
 renderBoard();renderRecent();renderFav();picker();scenario();await graph();
 // Opened from a link with a match: to the tool, once (not on a reload, which keeps its own place).
 if(shared&&performance.getEntriesByType('navigation')[0]?.type!=='reload')$('simTitle').scrollIntoView();
}
function renderRecent(){
 let section=$('recentResults');
 if(!section){section=document.createElement('section');section.id='recentResults';section.className='board lower';$('fixtures').before(section)}
 // The board's filter applies here too: a UEFA board lists UEFA leagues and European cups only.
 const cupOf={'UEFA CL':'uefa','UEFA EL':'uefa','UEFA CONF L':'uefa','UEFA SC':'uefa','Copa Lib':'conmebol','Copa Sud':'conmebol'};
 const inScope=c=>{const base=String(c).replace(/-[234]$/,'');if(leagueGroups[federation])return leagueGroups[federation].includes(base)||(cupOf[c]==='uefa');return (cupOf[c]||federationsByCountry.get(base))===federation};
 const rows=(archive.latestResults?.[place||'all']||[]).filter(r=>place||!federationBoard||inScope(r[5]));
 section.replaceChildren();section.hidden=!rows.length;
 if(!rows.length)return;
 const heading=document.createElement('h2');heading.textContent=({en:'Latest results',tr:'Son maç sonuçları',es:'Últimos resultados',fr:'Derniers résultats',ar:'آخر النتائج',pt:'Últimos resultados',de:'Letzte Ergebnisse',it:'Ultimi risultati',nl:'Laatste uitslagen'})[atlasLocale];section.append(heading);
 for(const [day,home,away,gh,ga,competition] of [...rows].reverse()){
  const line=document.createElement('div');line.className='fixtureRow';
  const time=document.createElement('time');time.dateTime=day;time.textContent=day;
  const score=document.createElement('strong');score.textContent=home+'　'+gh+' – '+ga+'　'+away;
  line.append(time,score);if(!place){const name=document.createElement('span');name.textContent=competitionName(competition);line.append(name)}section.append(line);
 }
}
function choose(id){if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<6)selected.push(id);else return;picker();renderFav();renderBoard();graph()}
function star(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);save(key+':stars',[...favorites]);renderBoard();renderFav();picker()}
function starButton(id){const saved=favorites.has(id);const b=btn(saved?'★':'☆',()=>star(id),'star'+(saved?' on':''));b.setAttribute('aria-label',(saved?t('Unfavorite ','Favorilerden çıkar '):t('Favorite ','Favorilere ekle '))+names(id));b.setAttribute('aria-pressed',saved);return b}
const boardOrder={col:2,dir:-1};
function initialLimit(){return place?36:15}
// Desktop: the Ordinal Index beside the form columns (the site's own measure, review Dec 2026).
let oiData=null,oiLoading=false;const oiSince=new Map();
const oiOf=r=>{const q=oiNow()&&oiData?.get(r[6]);return q?ordinalIndexOf(q,r[2]):null};
const oiNow=()=>mode==='clubs'&&!matchMedia('(max-width:740px)').matches&&$('year').value===String(meta?.[mode]?.at(-1));
function oiHead(){const tr=$('rows').closest('table').tHead.rows[0];let th=tr.querySelector('.oiCol');if(!th){th=document.createElement('th');th.className='oiCol';th.scope='col';th.dataset.sortCol='oi';
  const b=document.createElement('button');b.type='button';b.className='sortHead';b.textContent=t('Index','Endeks');b.onclick=()=>{boardOrder.dir=boardOrder.col==='oi'?-boardOrder.dir:-1;boardOrder.col='oi';tr.__sync?.();limit=initialLimit();renderBoard()};
  const i=document.createElement('a');i.className='oiInfo';i.href='/ordinal-index/';i.textContent='ⓘ';i.title=t('Ordinal Index: today\'s Elo against the club\'s own weekly ratings since its first season (0–100; 100 = higher than ever). Click for the full table.','Ordinal Endeksi: bugünkü Elo, kulübün ilk sezonundan beri haftalık puanlarına göre (0–100; 100 = hiç olmadığı kadar yüksek). Tam tablo için tıkla.');
  th.append(b,i);tr.cells[2].after(th);tr.__sync?.()}}
function loadOI(){if(oiData||oiLoading||!oiNow())return;oiLoading=true;json('ordinal-index.json').then(d=>{oiData=new Map(d.clubs.map(x=>{oiSince.set(x.id,x.since);let v=x.q[0];return [x.id,x.q.map((dv,i)=>i?(v+=dv):v)]}));renderBoard()}).catch(()=>{})}
// Phones: one line per club in the ranking (review Dec 2026: Manchester City, Bayern München and
// Paris Saint-Germain took two or three lines). The full name stays in the tooltip and on the club page.
const PHONE_SHORT={'Manchester City':'Man City','Manchester United':'Man United','Bayern München':'Bayern','Paris Saint-Germain':'PSG','Borussia Dortmund':'Dortmund','Bayer Leverkusen':'Leverkusen','Atlético Madrid':'Atlético','Nottingham Forest':'Nott\'m Forest','Tottenham Hotspur':'Tottenham','Newcastle United':'Newcastle','Brighton & Hove Albion':'Brighton','Wolverhampton Wanderers':'Wolves','Union Saint-Gilloise':'Union SG','Eintracht Frankfurt':'Frankfurt','West Ham United':'West Ham','Olympique Lyonnais':'Lyon','Olympique de Marseille':'Marseille','Borussia Mönchengladbach':'Gladbach','VfB Stuttgart':'Stuttgart','Sporting Braga':'Braga','RB Leipzig':'Leipzig'};
function renderBoard(){oiHead();loadOI();
 // Same short names as the site search (GS, Man Utd, Barça): an exact short name shows that club only.
 const q=fold($('search').value).trim(),alias=typeof SEARCH_ALIASES!=='undefined'&&(SEARCH_ALIASES[q]||SEARCH_ALIASES[q.replace(/ /g,'')]);
 const shown=n=>fold((window.displayName||(x=>x))(n));
 // Equal ratings share a place (shown as 28=): the rating is the only order the table claims.
 const place1=[];filtered.sort(byElo);filtered.forEach((r,i)=>place1.push(i&&eloKey(filtered[i-1][2])===eloKey(r[2])?place1[i-1]:i+1));
 const tied=new Set(place1.filter((p,i)=>place1.indexOf(p)!==i));
 const rows=filtered.map((r,i)=>[r,place1[i]]).filter(([r])=>alias?fold(r[0])===fold(alias):fold(r[0]).includes(q)||shown(r[0]).includes(q));
 orderByColumn(rows,boardOrder,([r,pos],i)=>i==='oi'?oiOf(r):i<3?[pos,r[0],r[2]][i]:forms[r[6]]?.[i-2]);
 const phoneUI=matchMedia('(max-width:740px)').matches;
 put('date',archive.date+' · '+countText(rows.length,term('powerTeams'))+(phoneUI&&archive.provisional?' · '+t('live','canlı'):'')+(!phoneUI&&archive.provisional?' · '+t('live Elo: ','canlı Elo: ')+archive.provisional.matches+' '+t('matches added since the ','maç eklendi, arşiv tarihi: ')+archive.provisional.baseline+t(' archive',''):''));$('rows').removeAttribute('data-static');$('rows').replaceChildren();
 window.__eloDate=' · '+t('Elo ','Elo ')+new Intl.DateTimeFormat(atlasLocale,{day:'numeric',month:'short'}).format(new Date(archive.date+'T12:00:00Z'))+(archive.provisional?', '+t('live','canlı'):'');if($('introDate'))$('introDate').textContent=window.__eloDate.slice(3);
 for(const [r,pos] of rows.slice(0,limit)){
 const row=$('rows').insertRow(),rc=row.insertCell();rc.textContent=pos+(tied.has(pos)?'=':'');if(tied.has(pos))rc.title=t('Same Elo to one decimal: shared place, listed by name','Bir ondalığa kadar aynı Elo: ortak sıra, isme göre sıralı');
 const mv=federation==='uefa'&&!place&&$('year').value===String(meta[mode].at(-1))&&dailyCache?.rankMoves?.[r[6]];
 if(mv&&mv[0]!==mv[1]){const up=mv[0]>mv[1],s=document.createElement('small');s.className='rankMove '+(up?'up':'down');s.textContent=(up?'▲':'▼')+Math.abs(mv[0]-mv[1]);s.title=t('Place a week ago: ','Bir hafta önceki sıra: ')+mv[0];rc.append(s)}
 const cell=row.insertCell(),name=document.createElement('a');name.className='name';name.textContent=r[0];if(phoneUI){const full=(window.displayName||(x=>x))(r[0]),sh=PHONE_SHORT[full];if(sh){name.textContent=sh;name.dataset.raw='';name.title=full}}name.prepend(teamMark(mode==='nations'?r[0]:clubCountry(r[6],r[1])));name.href=profileLink(mode,r[6],$('year').value);cell.append(name);
 if(!place&&r[1]){const small=document.createElement('small');small.textContent=leagues[r[1]]||competitionName(clubCountry(r[6],r[1]));cell.append(small)}
 row.insertCell().textContent=r[2].toFixed(1);
 {const oc=row.insertCell(),v=oiOf(r);oc.className='oiCol';if(v!=null){oc.textContent=v.toFixed(1);if(v>=99)oc.classList.add('oiTop');const nm=window.displayName?displayName(r[0]):r[0],since=oiSince.get(r[6])||1976;
  oc.title=v>=100?t(nm+' is stronger today than in any week on record since '+since,nm+' bugün '+since+trFrom(since)+' beri kayıtlı bütün haftalarından güçlü'):t(nm+' is stronger today than in '+v.toFixed(1)+'% of its weeks on record since '+since,nm+' bugün '+since+trFrom(since)+' beri kayıtlı haftalarının %'+v.toFixed(1).replace('.',',')+trOfFrom(v.toFixed(1).replace('.',','))+' daha güçlü')}}
 insertFormCells(row,forms[r[6]]);
 {const fc=row.insertCell();fc.className='favColumn';fc.append(starButton(r[6]))}
 row.classList.add('rankRow');row.onclick=e=>{if(e.target.closest('a,button')||!matchMedia('(max-width:740px)').matches)return;toggleRankDetail(row,r,forms[r[6]])};
 }
 if(!rows.length&&filtered.length&&q){
  // Nothing under this filter: say so, and offer the whole ranking (review 26 Dec 2026: an empty table).
  const c=$('rows').insertRow().insertCell();c.colSpan=shownColumns($('rows').closest('table').tHead.rows[0]);c.className='noHit';
  const wide=federationBoard&&federation!=='world'?archive.rows.filter(r=>alias?fold(r[0])===fold(alias):fold(r[0]).includes(q)).length:0;
  c.textContent=wide?t('Not in this filter. ','Bu filtrede yok. '):t('No matches','Takım bulunamadı');
  if(wide){const text=$('search').value;c.append(btn(t('Show in all leagues','Tüm liglerde göster')+' ('+wide+')',()=>{changeFederation('world');$('search').value=text;renderBoard()},'noHitAll'))}
 }
 if(federationBoard&&!filtered.length){
  const empty=$('rows').insertRow().insertCell();
  empty.colSpan=shownColumns($('rows').closest('table').tHead.rows[0]);
  empty.textContent=t('No ranked clubs for this year','Bu yılda sıralamaya giren kulüp yok');
 }
 $('more').hidden=rows.length<=limit;
 if(rows.length>limit)$('more').textContent=t('Show more','Daha fazla göster')+' ('+(limit+1)+'–'+Math.min(rows.length,limit+30).toLocaleString(atlasLocale)+t(' of ',' / ')+rows.length.toLocaleString(atlasLocale)+')';
}
// Phone: one form column (chosen in a menu); a tap on a row opens every form window and the star.
function toggleRankDetail(row,r,series){
 const next=row.nextElementSibling;if(next?.classList.contains('rankDetail')){next.remove();row.removeAttribute('aria-expanded');return}
 const d=document.createElement('tr');d.className='rankDetail';const c=d.insertCell();c.colSpan=shownColumns(row);
 const grid=document.createElement('div');grid.className='rankDetailGrid';
 formWindows.forEach((size,i)=>{const v=series?.[i+1];const b=document.createElement('div');b.innerHTML='<small></small><strong></strong>';b.firstChild.textContent=formLabel(size);b.lastChild.textContent=v==null?'—':(v>0?'+':'')+v.toFixed(1);if(v!=null)b.lastChild.className=v>0?'up':v<0?'down':'';grid.append(b)});
 const fav=document.createElement('div');fav.append(starButton(r[6]));grid.append(fav);
 c.append(grid);row.after(d);row.setAttribute('aria-expanded','true');
}
function mobileFormPicker(){
 if(document.getElementById('formPick'))return;
 const sel=document.createElement('select');sel.id='formPick';sel.className='formPick';sel.setAttribute('aria-label',t('Change over','Değişim aralığı'));
 formWindows.forEach((size,i)=>sel.append(new Option(formLabel(size),String(i))));
 let saved=1;try{saved=JSON.parse(localStorage.getItem('ordinal:formPick'))??1}catch{}
 const table=$('rows').closest('table');const apply=()=>{table.dataset.form=sel.value;try{localStorage.setItem('ordinal:formPick',sel.value)}catch{}};
 sel.value=String(saved);sel.onchange=apply;apply();
 document.querySelector('.boardhead').append(sel);
 // Desktop: form over 5, 10 and 20 matches by default; 50 and 100 behind one button.
 const all=document.createElement('button');all.type='button';all.className='allForms';
 let wide=false;try{wide=localStorage.getItem('ordinal:allForms')==='1'}catch{}
 const lab=()=>{table.classList.toggle('allForms',wide);all.textContent=wide?t('− Form · 50 · 100','− Form · 50 · 100'):t('+ Form · 50 · 100','+ Form · 50 · 100')};
 all.onclick=()=>{wide=!wide;try{localStorage.setItem('ordinal:allForms',wide?'1':'0')}catch{};lab()};lab();
 document.querySelector('.boardhead').append(all);
}
// The Daily Ordinal: headlines and movers (tools/daily.mjs, refreshed with the simulation every 2 hours).
// The Daily Ordinal sits at the top of the side column (after the ranking on phones). For the latest
// year it shows the day's stories; for an archive year, a review of that year from its snapshots.
const DAILY_KIND={RECORD:['Record','Rekor'],UPSET:['Upset','Sürpriz'],'TITLE RACE':['Title race','Şampiyonluk'],RISING:['Rising','Yükseliş'],DECLINING:['Declining','Düşüş'],MILESTONE:['Milestone','Zirve'],OVERTAKE:['Overtake','Sıralama'],LOW:['Low point','Dip'],'BIG MATCH':['Big match','Haftanın maçı']};
let dailyCache=null;const fixtureDays=new Map();
async function dailyOrdinal(){
 const aside=document.querySelector('.layout aside');if(!aside||place||mode!=='clubs'){document.querySelector('.dailySlot')?.remove();document.getElementById('homeStrip')?.remove();return}
 const token=loadToken;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const a=(text,href)=>{const x=el('a','',text);x.href=href+(href.includes('?')?'&':'?')+'lang='+atlasLocale;return x};
 const tr=atlasLocale==='tr',year=$('year').value,latest=year===String(meta[mode].at(-1));
 const side=(title,items,cls='')=>{if(!items.length)return null;const s=el('section','side dailySide dailyGen '+cls);s.append(el('h2','',title));const ol=el('ol','dailyRows');for(const it of items)ol.append(it);s.append(ol);return s};
 const row=(label,href,value,cls)=>{const li=el('li');li.append(a(label,href),el('span','dailyVal'+(cls?' '+cls:''),value));return li};
 const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
 const card=(kind,title,text,href)=>{const li=el('li','dailyCard');const tag=el('span','dailyKind k'+kind.replace(/\s/g,''),(DAILY_KIND[kind]||[kind,kind])[tr?1:0]);const h=a(title,href);h.className='dailyTitle';li.append(tag,h);if(text)li.append(el('p','dailyText',text));return li};
 const blocks=[];
 if(latest){
  try{dailyCache??=await fetch('/api/db/daily').then(r=>r.ok?r.json():null)}catch{}
  const d=dailyCache;if(!d)document.getElementById('homeStrip')?.remove();if(!d||token!==loadToken)return;
  if(d.rankMoves&&federation==='uefa')renderBoard();
  homeStrip(d,el,tr);
  // Phones: one line under the heading that leads to the day's stories further down.
  document.getElementById('dailyStrip')?.remove();
  const h0=d.headlines?.[0]||d.continuing?.[0],going=!d.headlines?.length;if(h0&&matchMedia('(max-width:740px)').matches){const strip=el('a','dailyStrip');strip.id='dailyStrip';strip.href='/daily/';strip.classList.add('dailyCard');strip.append(el('b','',going?t('Still going','Sürüyor'):t('Story of the day','Günün hikâyesi')),el('span','',' '+(h0.title?h0.title[tr?'tr':'en']:(tr?h0.tr:h0.en))+' →'));strip.href='/daily/'+(tr?'?lang=tr':'');{const row=document.getElementById('introLine')?.closest('.intro');if(row)row.after(strip)}}
  if(d.headlines?.length||d.continuing?.length){const box=el('section','side dailyBox dailyGen');box.id='daily';{const h=el('h2','');const a=el('a','','The Daily Ordinal');a.href='/daily/';a.lang='en';h.append(a,el('small','',' · '+t('full edition and archive →','tam sayı ve arşiv →')));box.append(h)}const ul=el('ul','dailyCards');
   for(const h of d.headlines.length?d.headlines:d.continuing.slice(0,3))ul.append(h.title?card(h.kind,h.title[tr?'tr':'en'],h.text[tr?'tr':'en'],h.href||'/'):card('MILESTONE',tr?h.tr:h.en,'',h.href||'/'));
   if(!d.headlines.length)box.append(el('p','dailyText',t('No new story today; still going:','Bugün yeni bir haber yok; sürenler:')));
   box.append(ul,el('small','dailyStamp',t('Updated ','Güncelleme: ')+new Intl.DateTimeFormat(atlasLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(d.generatedAt))));blocks.push(box)}
  blocks.push(side(t('Biggest risers · 7 days','En çok yükselenler · 7 gün'),(d.risers||[]).map(m=>row(m.name,m.href,sg(m.change),'up'))));
  blocks.push(side(t('Biggest fallers · 7 days','En çok düşenler · 7 gün'),(d.fallers||[]).map(m=>row(m.name,m.href,sg(m.change),'down'))));
  blocks.push(side(t('Near their all-time high','Zirvesine yakın'),(d.nearPeaks||[]).map(p=>row(p.name,p.href,Math.round(p.gap*10)<0?t('new record','yeni rekor'):Math.round(p.gap*10)===0?t('level with best','zirveyle aynı'):'−'+p.gap.toFixed(1)))));
  // Matches ahead: status from the live feed, so a match that has started is shown as live or finished.
  const big=d.bigMatches||[];
  for(const day of new Set(big.map(m=>m.date.slice(0,10)))){if(!fixtureDays.has(day))fixtureDays.set(day,fetch('/api/fixtures?date='+day).then(r=>r.ok?r.json():{fixtures:[]}).catch(()=>({fixtures:[]})))}
  const feeds=await Promise.all([...new Set(big.map(m=>m.date.slice(0,10)))].map(d=>fixtureDays.get(d)));if(token!==loadToken)return;
  const all=feeds.flatMap(f=>f.fixtures||[]),find=m=>all.find(f=>f.id===m.id)||all.find(f=>f.home.name===m.home&&f.away.name===m.away);
  const liveSet=new Set(['1H','HT','2H','ET','BT','P','LIVE','INT']),doneSet=new Set(['FT','AET','PEN','AWD','WO']);
  const items=big.map(m=>{const f=find(m),st=f?.status||'NS',li=el('li','bigMatch');
   const state=liveSet.has(st)?'live':doneSet.has(st)?'done':'ahead';li.dataset.state=state;
   li.append(el('span','bigTeams',m.home+' – '+m.away));
   const meta=el('small','bigMeta');
   if(state==='ahead')meta.textContent=new Intl.DateTimeFormat(atlasLocale,{weekday:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(m.date));
   else meta.textContent=(state==='live'?(statusLabel?statusLabel(st,f.elapsed):t('Live','Canlı')):t('Full time','Maç sonu'))+' · '+(f.goals.home??'–')+'–'+(f.goals.away??'–');
   if(state==='live')meta.classList.add('is-live');
   li.append(meta,oddsBar(m.probs,[m.home,t('Draw','Beraberlik'),m.away]));return li});
  blocks.push(side(t('Biggest matches · today and tomorrow','Öne çıkan maçlar · bugün ve yarın'),items,'bigMatches'));
  blocks.push(side(t('Title races','Şampiyonluk yarışları'),(d.titleRaces||[]).sort((x,y)=>x.p-y.p).slice(0,6).map(r=>row(r.name+' · '+r.leader,'/sim/?league='+r.league,(r.p*100).toFixed(r.p>=.995?0:1)+'%')),'titleRaces'));
 }else{
  // Year in review from the year-end snapshot and the one before it.
  const prev=await json(mode+'-'+(+year-1)+'.json').catch(()=>null);if(token!==loadToken)return;
  const rows=archive.rows.filter(r=>!federationBoard||inFederation(r[6])),before=new Map((prev?.rows||[]).map(r=>[r[6],r[2]]));
  const deltas=rows.filter(r=>before.has(r[6])&&r[2]>=1500).map(r=>[r,r[2]-before.get(r[6])]).sort((x,y)=>y[1]-x[1]);
  const box=el('section','side dailyBox dailyGen');box.append(el('h2','',t('The Ordinal · '+year+' in review','The Ordinal · '+year+' değerlendirmesi')));const ul=el('ul','dailyCards');
  const href=id=>profileLink(mode,id,year),nm=r=>names(r[6])||r[0];
  if(rows[0])ul.append(card('MILESTONE',t('Strongest club: ','En güçlü kulüp: ')+nm(rows[0]),rows[0][2].toFixed(1)+' Elo'+(rows[1]?t(' at the end of the year, ',' ile yılı kapattı; ')+(rows[0][2]-rows[1][2]).toFixed(1)+t(' ahead of ',' puan önünde: ')+nm(rows[1]):''),href(rows[0][6])));
  if(deltas[0])ul.append(card('RISING',t('Climber of the year: ','Yılın yükseleni: ')+nm(deltas[0][0]),'+'+deltas[0][1].toFixed(1)+t(' Elo over the year, to ',' Elo; yıl sonunda ')+deltas[0][0][2].toFixed(1)+'.',href(deltas[0][0][6])));
  const fall=deltas.at(-1);if(fall&&fall[1]<0)ul.append(card('DECLINING',t('Biggest fall: ','En büyük düşüş: ')+nm(fall[0]),'−'+(-fall[1]).toFixed(1)+t(' Elo over the year.',' Elo kaybetti.'),href(fall[0][6])));
  const lv=archive.leagueLevels;if(lv){const scope=Object.entries(lv).filter(([c])=>!federationBoard||!federationCountries[federation]||federationCountries[federation].split(' ').includes(c)).sort((x,y)=>y[1]-x[1]);
   if(scope[0])ul.append(card('MILESTONE',t('Strongest league: ','En güçlü lig: ')+competitionName(scope[0][0]),t('League level ','Lig seviyesi ')+scope[0][1].toFixed(1)+(scope[1]?t(', ahead of ',', ardından ')+competitionName(scope[1][0])+' ('+scope[1][1].toFixed(1)+')':'')+'.','/leagues/'+scope[0][0]+'/?year='+year))}
  box.append(ul,el('small','dailyStamp',t('Year-end ratings, ','Yıl sonu puanları, ')+archive.date+'. '+t('Today\'s stories return when you pick ','Günün haberleri için şu yılı seç: ')+meta[mode].at(-1)+'.'));blocks.push(box);
  blocks.push(side(t('Biggest climbers of '+year,year+' yılının en çok yükselenleri'),deltas.slice(0,5).map(([r,v])=>row(nm(r),href(r[6]),sg(v),'up'))));
  blocks.push(side(t('Biggest fallers of '+year,year+' yılının en çok düşenleri'),deltas.slice(-5).reverse().filter(([,v])=>v<0).map(([r,v])=>row(nm(r),href(r[6]),sg(v),'down'))));
 }
 if(token!==loadToken)return;
 for(const old of aside.querySelectorAll('.dailyGen'))old.remove();
 // Into the static slot at the top of the column, which holds the space until now (no layout shift).
 const slot=aside.querySelector('.dailySlot'),got=blocks.filter(Boolean);if(slot)slot.replaceWith(...got);else aside.prepend(...got);
}
// Three reasons to come back, above the ranking (review Dec 2026): the newest club record, the biggest climb in
// Europe this week and the match that decides the most. From the Daily; phones show it in the Today tab.
function homeStrip(d,el,tr){
 const box=document.getElementById('homeStrip');if(!box)return;
 const L=o=>o?o[tr?'tr':'en']:'',rec=[...(d.allHeadlines||d.headlines||[]),...(d.continuing||[])].find(h=>h.kind==='RECORD'),mv=d.mover,near=(d.nearPeaks||[])[0];
 const item=(kick,name,href,fig)=>{const a=el('a','hsItem');a.href=href+(href.includes('?')?'&':'?')+'lang='+atlasLocale;a.append(el('small','',kick),el('strong','',name),el('span','',fig));return a};
 const items=[];
 if(rec)items.push(item(t('Club record','Kulüp rekoru'),rec.figure?.name||'',rec.href||'/daily/',localFigure(rec.figure?.value)+' Elo'));
 else if(near)items.push(item(t('Near its record','Rekoruna yakın'),near.name,near.href,'−'+Math.abs(near.gap).toLocaleString(atlasLocale,{maximumFractionDigits:1})+' Elo'));
 if(mv)items.push(item(t('Biggest climb · 7 days','En çok yükselen · 7 gün'),mv.name,mv.href,'#'+mv.from+' → #'+mv.to+' '+t('in Europe','Avrupa\'da')));
 const w=pickWatch(d.watch||d.importance,Date.now());
 if(w)items.push(item(w.span==='day'?t('Match of the day','Günün en önemli maçı'):w.span==='week'?t('Match of the week','Haftanın en önemli maçı'):t('Key match · next 30 days','Kritik maç · önümüzdeki 30 gün'),w.m.homeName+' – '+w.m.awayName,'/sim/?league='+w.m.league,t('importance ','önem ')+w.m.index.toLocaleString(atlasLocale,{maximumFractionDigits:1})+' · '+new Date(w.m.date).toLocaleString(atlasLocale,w.span==='day'?{weekday:'short',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short'})));
 if(!items.length){box.remove();return}
 box.replaceChildren(...items);
}
function homeIntro(){
 let p=document.getElementById('introLine');
 if(!p){p=document.createElement('p');p.id='introLine';p.className='introLine';document.getElementById('headline').after(p)}
 fetch('/method/backtest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{
  const a=d?.archive;const n=x=>x.toLocaleString(atlasLocale);
  p.textContent=mode==='nations'?t('National teams in World Cups, continental championships and Nations Leagues. Updated after every match.','Dünya Kupası, kıta şampiyonaları ve Uluslar Ligi\'nden millî takımlar. Her maçtan sonra güncellenir.')
   :!a?t('Elo ratings since 1976, updated after every result.','1976\'dan bu yana Elo puanları, her sonuçtan sonra güncellenir.'):t(n(a.clubs)+' clubs, '+n(a.clubMatches)+' matches since '+a.firstYear+'. Updated after every result.',n(a.clubs)+' kulüp, '+a.firstYear+trFrom(a.firstYear)+' bu yana '+n(a.clubMatches)+' maç. Her sonuçtan sonra güncellenir.');
  // Phones: one line, the date and the day's Daily headline (review Dec 2026); the club count stays on wider screens.
  if(matchMedia('(max-width:740px)').matches&&a&&mode!=='nations')p.textContent=t(n(a.clubs)+' clubs since '+a.firstYear,n(a.clubs)+' kulüp, '+a.firstYear+trFrom(a.firstYear)+' bu yana');
  // Phones: the table's date line moves up here (one line less above the first club).
  if(matchMedia('(max-width:740px)').matches&&mode!=='nations'){const rest=document.createElement('span');rest.className='introCount';rest.textContent=' · '+p.textContent;p.replaceChildren(rest);const sp=document.createElement('span');sp.id='introDate';p.prepend(sp);if(window.__eloDate)sp.textContent=window.__eloDate.slice(3)}   // the date first: a cut line loses the club count, not the date
  document.getElementById('readTable')?.remove();   // the static copy is replaced by the translated one
  if(mode!=='nations'){const det=document.createElement('details');det.id='readTable';det.className='readTable';const sm=document.createElement('summary');sm.textContent=t('How to read the table','Tablo nasıl okunur');const body=document.createElement('p');body.textContent=t('Every club started at 1500; today\'s best clubs are around 2000–2080. A 100-point gap gives the stronger side an expected score of 0.64. Form = Elo change over the last N matches (choose N in the column heading). ▲▼ = places gained or lost in Europe this week.','Her kulüp 1500\'den başladı; bugünün en iyi kulüpleri 2000–2080 civarında. 100 puan fark, güçlü tarafa 0,64 beklenen skor verir. Form = son N maçtaki Elo değişimi (N\'yi sütun başlığından seç). ▲▼ = bu hafta Avrupa sıralamasında kazanılan ya da kaybedilen sıra.');const more=document.createElement('a');more.href=withLang('/method/');more.textContent=' '+t('Method & accuracy','Yöntem ve isabet')+' →';body.append(more);det.append(sm,document.createTextNode(' '),body);const fp=document.querySelector('.filterPanel');if(matchMedia('(max-width:740px)').matches&&fp)fp.append(det);else p.after(det)}
 }).catch(()=>{});
}
function renderFav(){
 const list=$('favList');list.replaceChildren();
 for(const id of favorites){if(!catalog.has(id))continue;const row=document.createElement('div');row.className='favrow';const b=btn((selected.includes(id)?'✓ ':'+ ')+names(id),()=>choose(id));b.disabled=selected.length>=6&&!selected.includes(id);row.append(b,starButton(id));list.append(row)}
 favFinder(!list.children.length);
 myWeek();
}
// Follow a team without leaving the panel (review 26 Dec 2026: the empty panel sent phone readers to a star they
// could not see): a search over every ranked team, and with no favourite yet the strongest clubs to start from.
function favFinder(empty){
 let box=$('favFinder');
 if(!box){box=document.createElement('div');box.id='favFinder';box.append(document.createElement('p'));
  const i=document.createElement('input');i.type='search';i.id='favSearch';i.placeholder=t('Find a team and add it','Takım ara ve ekle');i.setAttribute('aria-label',i.placeholder);i.oninput=()=>favFinder(!favorites.size);
  const l=document.createElement('div');l.className='favAdds';box.append(i,l);$('favList').before(box)}
 box.firstChild.hidden=!empty;box.firstChild.textContent=t('Follow your team: its Elo, title chance and next match on one screen. The star ☆ in the ranking does the same.','Takımını takip et: Elo değişimi, şampiyonluk ihtimali ve sıradaki maçı tek ekranda. Sıralamadaki ☆ yıldızı da aynı işi yapar.');
 const q=fold($('favSearch').value).trim(),alias=typeof SEARCH_ALIASES!=='undefined'&&(SEARCH_ALIASES[q]||SEARCH_ALIASES[q.replace(/ /g,'')]),all=archive.rows.filter(r=>!favorites.has(r[6]));
 const home=atlasLocale==='tr'&&mode==='clubs'?all.filter(r=>r[1]==='turkey'):filtered.filter(r=>!favorites.has(r[6]));
 const show=q?all.filter(r=>alias?fold(r[0])===fold(alias):fold(r[0]).includes(q)).sort((x,y)=>y[2]-x[2]).slice(0,6):empty?[...home].sort((x,y)=>y[2]-x[2]).slice(0,4):[];
 box.lastChild.replaceChildren(...show.map(r=>{const b=btn(names(r[6])+' ＋',()=>{$('favSearch').value='';star(r[6])},'favAdd');b.setAttribute('aria-label',t('Follow ','Takip et: ')+names(r[6]));return b}));
 if(q&&!show.length)box.lastChild.textContent=t('No matches','Takım bulunamadı');
}
// "My week": for each favourite club, its rating, recent form, place move in Europe, title chance and
// next match with the pre-match estimate. Only for the current year of the club ranking.
const SIM_OF={england:39,spain:140,italy:135,germany:78,france:61,portugal:94,netherlands:88,belgium:144,turkey:203,greece:197};
let weekFeed=null;const simFeeds={};
async function myWeek(){
 let box=document.getElementById('myWeek');
 const favs=[...favorites].filter(id=>catalog.has(id)).slice(0,6);
 if(mode!=='clubs'||place||!archive||$('year').value!==String(meta[mode].at(-1))||!favs.length){box?.remove();return}
 if(!box){box=document.createElement('section');box.id='myWeek';box.className='side myWeek';$('favList').closest('section')?.after(box)}
 weekFeed??=fetch('/api/fixtures?window=week').then(r=>r.ok?r.json():{fixtures:[]}).catch(()=>({fixtures:[]}));
 const feed=await weekFeed,now=Date.now(),row=new Map(archive.rows.map(r=>[r[6],r]));
 const items=await Promise.all(favs.map(async id=>{
  const r=row.get(id),f5=forms?.[id]?.[1],mv=dailyCache?.rankMoves?.[id],lg=SIM_OF[r?.[1]];
  let title=null;if(lg){simFeeds[lg]??=fetch('/api/db/sim/'+lg).then(x=>x.ok?x.json():null).catch(()=>null);const sim=await simFeeds[lg];const me=sim?.teams?.find(x=>x.archiveId===id);if(me)title=me.positions?.[0]}
  const next=(feed.fixtures||[]).filter(m=>m.status==='NS'&&Date.parse(m.date)>now&&m.prediction&&(m.prediction.homeId===id||m.prediction.awayId===id)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  return {id,r,f5,mv,title,next};
 }));
 const sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1);
 box.innerHTML='<h2>'+t('My week','Haftam')+'</h2>'+items.map(({id,r,f5,mv,title,next})=>{
  const bits=[];if(r)bits.push(r[2].toFixed(1)+' Elo');if(f5!=null)bits.push(t('last 5: ','son 5: ')+sg(f5));if(mv&&mv[0]!==mv[1])bits.push((mv[0]>mv[1]?'▲':'▼')+Math.abs(mv[0]-mv[1])+t(' in Europe',' Avrupa\'da'));if(title!=null&&title>=0.001)bits.push(t('title ','şampiyonluk ')+(title*100).toFixed(1)+'%');
  let nx='';if(next){const p=next.prediction,home=p.homeId===id,e=p.expectedHome,d=4*p.drawRate*e*(1-e),w=Math.round(100*(home?e-d/2:1-e-d/2));nx='<small>'+t('Next: ','Sıradaki: ')+(home?next.away.name:'@ '+next.home.name)+' · '+new Intl.DateTimeFormat(atlasLocale,{weekday:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(next.date))+' · '+t('win ','galibiyet ')+w+'%</small>'}
  return '<div class="weekRow"><a href="'+profileLink(mode,id,$('year').value)+'">'+names(id)+'</a><span>'+bits.join(' · ')+'</span>'+nx+'</div>'}).join('');
}
function picker(){
 const s=fold($('findTeam').value);const items=[...catalog.values()].filter(([id,n,c])=>fold(n).includes(s)&&(!federationBoard||inFederation(id))&&(s||!place||c===place||(archive?.secondTiers?.[place]||[]).includes(id))).sort((a,b)=>Number(favorites.has(b[0]))-Number(favorites.has(a[0]))||a[1].localeCompare(b[1])).slice(0,24);
 $('choices').replaceChildren(...items.map(([id,n,c])=>{const b=btn((selected.includes(id)?'✓ ':'+ ')+n,()=>choose(id));b.disabled=selected.length===6&&!selected.includes(id);b.title=leagues[c]||n;const group=document.createElement('span');group.className='pickgroup';const a=document.createElement('a');a.href=profileLink(mode,id,$('year').value);a.textContent=t('Profile','Profil');a.setAttribute('aria-label',n+' '+a.textContent);group.append(b,a);return group}));
 if(!items.length)put('choices',t('No matches','Takım bulunamadı'));
}
function scenario(){
 const a=scenarioRows[$('home').value],b=scenarioRows[$('away').value];if(!a||!b||a===b){$('scenarioOdds').replaceChildren();put('out',t('Select two different teams','İki farklı takım seç'));return}
 const cross=mode==='clubs'&&a[1]!==b[1],h=homeAdvantage({neutral:$('neutral').checked,cross,nations:mode==='nations',edge:a[5]}),e=1/(1+10**(-(a[2]-b[2]+h)/400)),residual=Number($('result').value)-e;
 const d=mode==='nations'?Math.max(-20,Math.min(20,32*residual)):12*residual;
 const labs=[t('Home win','Ev kazanır'),t('Draw','Beraberlik'),t('Away win','Deplasman kazanır')];
 $('scenarioOdds').replaceChildren(document.createTextNode(labs.join(' / ')+'  '),oddsBar(wdl(e,rates[archive.date.slice(0,4)]),labs));
 put('out',a[0]+' '+fmt(d)+' Elo · '+b[0]+' '+fmt(-d)+' Elo'+(cross?t(' · Home league ',' · Ev sahibi ligi ')+fmt(d*.1):''));
 let u=$('simUsed');if(!u){u=document.createElement('p');u.id='simUsed';u.className='simUsed';$('scenarioOdds').after(u)}
 u.textContent=t('Home advantage used: ','Kullanılan saha avantajı: ')+(h?'+'+h.toLocaleString(atlasLocale,{maximumFractionDigits:1}):'0')+' Elo · '+($('neutral').checked?t('neutral ground','tarafsız saha'):cross?t('clubs of two countries: the standard of European ties','farklı ülkelerin kulüpleri: Avrupa maçlarının standardı'):mode==='nations'?t('the standard for national teams','millî takımların standardı'):t(a[0]+"'s own home edge",a[0]+' kulübünün kendi saha avantajı'));
}
// The match tool lives in the address (?match=<home id>-<away id>-<1|X|2>[-n]), like a season scenario.
const MATCH_SIGN=[[1,'1'],[.5,'X'],[0,'2']];
function shareMatch(){const a=scenarioRows[$('home').value],b=scenarioRows[$('away').value];if(!a||!b||a===b)return;
 const v=[a[6],b[6],MATCH_SIGN.find(x=>x[0]===Number($('result').value))[1],...($('neutral').checked?['n']:[])].join('-');url.searchParams.set('match',v);
 const now=new URL(location.href);now.searchParams.set('match',v);history.replaceState(null,'',now)}
function restoreMatch(){const p=(params.get('match')||'').split('-'),at=id=>scenarioRows.findIndex(r=>r[6]===id),h=at(p[0]),a=at(p[1]),s=MATCH_SIGN.find(x=>x[1]===p[2]);if(h<0||a<0||!s)return false;
 $('home').value=h;$('away').value=a;$('result').value=s[0];$('neutral').checked=p[3]==='n';return true}
async function graph(){
 const token=++chartToken;reflect();$('tip').hidden=true;graphState=null;
 const ranges=$('ranges');ranges.replaceChildren(...[1,5,10,50].map(n=>{const b=btn(n===50?t('All','Tümü'):n+t('Y','Y'),()=>{range=n;graph()},range===n?'active':'');b.setAttribute('aria-pressed',range===n);return b}));
 $('chips').replaceChildren(...selected.map((id,i)=>{const b=btn(names(id)+' ×',()=>choose(id),'chip');const dot=document.createElement('i');dot.style.background=colors[i];b.prepend(dot);b.title=t('Remove from chart','Grafikten çıkar');return b}));
 if(selected.length===1){const a=document.createElement('a');a.href=profileLink(mode,selected[0],$('year').value);a.className='profileOpen';a.textContent=t('View team profile','Takım profilini aç');$('chips').append(a)}
 const cutoff=Math.floor((Date.parse(archive.date)-epoch)/weekMs);
 const all=await Promise.all(selected.map(id=>json('history/'+mode+'/'+id+'.json')));if(token!==chartToken)return;
 const bounds=historyWindow(all,cutoff,range),{start,end}=bounds||{start:cutoff,end:cutoff};
 const lines=all.map((series,i)=>({id:selected[i],points:weeklySeries(series,start,end,true)}));
 const plot=$('plot'), width=Math.max(320,plot.getBoundingClientRect().width),height=240,L=39,R=10,T=15,B=27;
 plot.setAttribute('viewBox','0 0 '+width+' '+height);plot.setAttribute('aria-label',t('Weekly Elo comparison. Use left and right arrows to explore.','Haftalık Elo karşılaştırması. Haftaları yön tuşlarıyla incele.'));
 put('periodText',bounds?weekISO(start)+' — '+weekISO(end):'—');
 const points=lines.flatMap(l=>l.points),ins=$('insights');ins.replaceChildren();
 if(!points.length){plot.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="white">'+t('No teams with data in this period','Bu dönemde gösterilecek takım verisi yok')+'</text>';return}
 const values=points.map(p=>p[1]/10);const low=Math.floor((Math.min(...values)-5)/25)*25,high=Math.ceil((Math.max(...values)+5)/25)*25;
 const X=w=>L+(width-L-R)*(w-start)/Math.max(1,end-start),Y=v=>T+(height-B-T)*(high-v)/(high-low);
 let svg='';for(let j=0;j<=4;j++){const v=low+(high-low)*j/4,y=Y(v);svg+='<line x1="'+L+'" x2="'+(width-R)+'" y1="'+y+'" y2="'+y+'" stroke="#395548" stroke-dasharray="3 5"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end">'+Math.round(v)+'</text>'}
 for(const w of historyTicks(start,end,width<500?3:5)){const label=historyTickLabel(weekISO(w),end-start);svg+='<text x="'+X(w)+'" y="'+(height-5)+'" text-anchor="'+(w===start?'start':w===end?'end':'middle')+'">'+label+'</text>'}
 for(const [i,line] of lines.entries()){let prev=null;const path=line.points.map(([w,v])=>{const move=prev===null||w-prev>1;prev=w;return (move?'M'+X(w).toFixed(1)+' '+Y(v/10).toFixed(1):'H'+X(w).toFixed(1)+'V'+Y(v/10).toFixed(1))}).join('');svg+='<path d="'+path+'" fill="none" stroke="'+colors[i]+'" stroke-width="2.5" stroke-linejoin="round"/>';if(line.points.length){const [w,v]=line.points.at(-1);svg+='<circle cx="'+X(w)+'" cy="'+Y(v/10)+'" r="3" fill="'+colors[i]+'"/>'}}
 plot.innerHTML='<g font-family="Source Sans 3, sans-serif" font-size="11" fill="#bfd0c3">'+svg+'</g><line id="cursor" visibility="hidden" y1="'+T+'" y2="'+(height-B)+'" stroke="white" stroke-dasharray="3 3"/>';
 const map=lines.map(l=>new Map(l.points));graphState={start,end,L,R,width,map,lines,X,at:end};
 const events=[];for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){let old=0,prev=null;for(const [w,val] of lines[i].points){const other=map[j].get(w);if(other===undefined)continue;if(prev!==w-1)old=0;prev=w;const d=Math.sign(val-other);if(d&&old&&d!==old)events.push([w,lines[d>0?i:j].id,lines[d>0?j:i].id]);if(d)old=d;}}
 events.sort((a,b)=>b[0]-a[0]);
 function metric(label,name,detail){const box=document.createElement('div');box.className='metric';box.innerHTML='<small>'+escapeText(label)+'</small><strong>'+escapeText(name)+'</strong><span>'+escapeText(detail)+'</span>';ins.append(box)}
 const peak=lines.flatMap(l=>l.points.length?[[l.id,l.points.reduce((a,b)=>a[1]>=b[1]?a:b)]]:[]).sort((a,b)=>b[1][1]-a[1][1])[0];
 metric(t('Period peak','Dönem zirvesi'),names(peak[0]),(peak[1][1]/10).toFixed(1)+' Elo · '+weekISO(peak[1][0]));
 const gain=lines.filter(l=>l.points.length>=2).map(l=>[l.id,(l.points.at(-1)[1]-l.points[0][1])/10]).sort((a,b)=>b[1]-a[1])[0];
 metric(t('Largest net change','En yüksek net değişim'),gain?names(gain[0]):'—',gain?fmt(gain[1])+' Elo · '+t('first to last point','ilk ve son kayıt'):'');
 const recent=events[0];metric(t('Latest overtake','Son geçiş'),recent?names(recent[1]):'—',recent?names(recent[2])+' · '+t('week of ','hafta ')+weekISO(recent[0]):t('No crossover in this selection','Bu seçimde geçiş yok'));
 if(events.length){const details=document.createElement('details');details.className='crossings';const sum=document.createElement('summary');sum.textContent=t('Weekly lead changes','Haftalık sıra değişimleri')+' ('+events.length+')';details.append(sum);details.ontoggle=()=>{if(!details.open||details.children.length>1)return;const ul=document.createElement('ul');for(const [w,a,b] of events){const li=document.createElement('li');li.textContent=weekISO(w)+' · '+names(a)+' > '+names(b);ul.append(li)}details.append(ul)};ins.append(details)}
}
function inspect(w){
 const s=graphState;if(!s)return;w=Math.max(s.start,Math.min(s.end,w));s.at=w;
 const tip=$('tip'),line=$('cursor');tip.hidden=false;line.setAttribute('visibility','visible');line.setAttribute('x1',s.X(w));line.setAttribute('x2',s.X(w));
 tip.textContent=t('Week of ','Hafta ')+weekISO(w)+'\n'+s.lines.map((l,i)=>names(l.id)+'  '+(s.map[i].has(w)?(s.map[i].get(w)/10).toFixed(1):'—')).join('\n');
 tip.style.left=Math.max(0,Math.min(s.X(w)+12,s.width-tip.offsetWidth))+'px';
}
$('plot').onpointermove=e=>{const s=graphState;if(s)inspect(Math.round(s.start+(e.clientX-$('plot').getBoundingClientRect().left-s.L)*(s.end-s.start)/(s.width-s.L-s.R)))};
function hideTip(){$('tip').hidden=true;$('cursor')?.setAttribute('visibility','hidden')}
$('plot').onpointerleave=hideTip;$('plot').onblur=hideTip;$('plot').onkeydown=e=>{if(graphState&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();inspect(graphState.at+(e.key==='ArrowRight'?1:-1))}};
$('year').onchange=()=>loadYear();$('search').oninput=()=>{limit=initialLimit();renderBoard()};$('more').onclick=()=>{limit+=30;renderBoard()};
$('add').onclick=()=>{$('picker').hidden=!$('picker').hidden;if(!$('picker').hidden){picker();$('findTeam').focus()}};
$('findTeam').oninput=picker;for(const k of ['home','away','neutral','result'])$(k).onchange=()=>{scenario();shareMatch()};
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(archive)graph()},150)});
(async()=>{const [m,teams,cal,feed]=await Promise.all([json('meta.json'),json('history/'+mode+'/teams.json'),json('draw-'+mode+'.json'),json('fixtures.json')]);rates=cal;schedule=feed;meta=m;catalog=new Map(teams.map(r=>[r[0],r]));labels();sortHeaders($('rows').closest('table').tHead.rows[0],boardOrder,[1,1,-1,...formWindows.map(()=>-1),null],()=>{limit=initialLimit();renderBoard()});fixtures(schedule.filter(f=>f.mode===mode&&(!place||f.league===place)));
 const years=meta.leagueYears?.[place]?.length?meta.leagueYears[place]:meta[mode];
 $('year').replaceChildren(...years.slice().reverse().map(y=>opt(y,y)));if(years.includes(params.get('year')))$('year').value=params.get('year');await loadYear(true)})().catch(e=>{put('date',t('Archive could not load. Refresh to retry.','Arşiv yüklenemedi. Sayfayı yenileyin.'));console.error(e)});

// Phones: the home page in four tabs (Rankings / Today / Predictions / Favourites) instead of one
// 6,000 px column. Desktop keeps the full page. Tab kept in the URL (?tab=today).
(()=>{
 if(!document.getElementById('rankings')||!document.querySelector('.layout'))return;
 const mq=matchMedia('(max-width:740px)'),TABS=[['rankings','Rankings','Sıralama'],['today','Today','Bugün'],['predict','Predictions','Tahminler'],['favs','Favourites','Favoriler']];
 const tabOf=e=>e.matches('#daily,.dailySide:not(.titleRaces),#recentResults,#fixtures,#homeStrip')?'today':e.matches('.titleRaces,#predictLink')||e.querySelector?.(':scope>#simTitle')?'predict':e.matches('#favorites,#myWeek')?'favs':'rankings';
 const main=document.querySelector('main');
 const classify=()=>{for(const e of [...main.children,...document.querySelector('.layout').children,...(document.querySelector('.layout aside')?.children||[])])if(!e.matches('.intro,.layout,aside,.mTabs'))e.dataset.m=tabOf(e)};
 let bar=null;
 const set=k=>{document.body.dataset.mtab=k;for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.k===k));const u=new URL(location.href);k==='rankings'?u.searchParams.delete('tab'):u.searchParams.set('tab',k);history.replaceState(null,'',u)};
 const setup=()=>{
  if(!mq.matches){document.body.classList.remove('mtabs');return}
  document.body.classList.add('mtabs');
  if(!bar){bar=document.createElement('nav');bar.className='mTabs';bar.setAttribute('aria-label',atlasTranslate('Home sections','Ana sayfa bölümleri'));
   for(const [k,en,tr] of TABS){const b=document.createElement('button');b.type='button';b.dataset.k=k;b.textContent=atlasTranslate(en,tr);b.onclick=()=>{set(k);scrollTo({top:0})};bar.append(b)}
   // The tabs come first, then one compact title row; the ranking follows directly (review Dec 2026:
   // first club at 526-578 px on a 390x844 phone, aim about 320 px).
   document.querySelector('main').prepend(bar);
   // Rankings tab: the chart, its insights and the league directory fold behind one button.
   const chart=document.querySelector('main>.chartcard');if(chart&&!document.getElementById('moreToggle')){const b2=document.createElement('button');b2.type='button';b2.id='moreToggle';b2.className='moreToggle';
    const lab=()=>b2.textContent=document.body.classList.contains('showMore')?atlasTranslate('Hide the Elo timeline and league directory','Elo geçmişini ve lig dizinini gizle'):atlasTranslate('Show the Elo timeline and league directory','Elo geçmişini ve lig dizinini göster');
    document.getElementById('leagueTitle')?.closest('section')?.classList.add('leagueDirectory');b2.onclick=()=>{document.body.classList.toggle('showMore');lab();if(document.body.classList.contains('showMore'))window.dispatchEvent(new Event('resize'))};lab();
    // Below the ranking, not above it: the timeline and directory are for a second look.
    const layout=document.querySelector('main>.layout');layout.after(b2);b2.after(chart);const ins=document.getElementById('insights');if(ins)chart.after(ins)}
   // Filters sit in the ranking's own search row (one short button) instead of a row of their own.
   const fp=document.querySelector('main>.filterPanel'),bh=document.querySelector('#rankings .boardhead');if(fp&&bh){bh.append(fp);const sm=fp.querySelector('summary');if(sm)sm.textContent=atlasTranslate('Filters','Filtre')}
   // Predictions tab: a way into the season simulations.
   const aside=document.querySelector('.layout aside');if(aside&&!document.getElementById('predictLink')){const s=document.createElement('section');s.className='side';s.id='predictLink';s.innerHTML='<h2>'+atlasTranslate('Season simulations','Sezon simülasyonları')+'</h2><p><a href="/sim/">'+atlasTranslate('Who finishes where in ten leagues, 20,000 seasons each →','On ligde kim nerede bitirir, her biri 20.000 sezon →')+'</a></p>';aside.prepend(s)}
  }
  classify();archiveMode();const k=new URLSearchParams(location.search).get('tab');set(TABS.some(x=>x[0]===k)?k:'rankings')};
 // A past year is its own mode: "Today" becomes the year in review, "Predictions" the match simulator,
 // and live scores, fixtures, title races and the current simulations are hidden (review Dec 2026).
 const PAST={today:['Year review','Yıl özeti'],predict:['Match simulator','Maç simülatörü']};
 function archiveMode(){const y=document.getElementById('year'),past=!!(y&&y.options.length&&y.value!==y.options[0].value);document.body.classList.toggle('pastYear',past);
  if(bar)for(const b of bar.children){const d=TABS.find(x=>x[0]===b.dataset.k),p=past&&PAST[b.dataset.k];const want=atlasTranslate(...(p||[d[1],d[2]]));if(b.textContent!==want)b.textContent=want}}
 document.getElementById('year')?.addEventListener('change',archiveMode);
 new MutationObserver(()=>{if(document.body.classList.contains('mtabs')){classify();archiveMode()}}).observe(main,{childList:true,subtree:true});
 mq.addEventListener('change',setup);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
