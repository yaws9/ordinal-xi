'use strict';
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search),P=window.ORDINAL_PAGE||{}, mode=(P.type||q.get('type'))==='nations'?'nations':'clubs', national=mode==='nations', id=P.id||((mode==='clubs'&&q.get('id')==='11749bcc1c167f86')?'1c0494cfc987fbe2':q.get('id'));
const epoch=Date.UTC(1975,11,29), weekMs=604800000;
const weekDate=w=>new Date(epoch+w*weekMs).toISOString().slice(0,10);
const signed=(v,p=1)=>(v>=0?'+':'')+v.toFixed(p);
const text=(id,value)=>$(id).textContent=value;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const starKey='elo-atlas:'+mode+':stars',stars=new Set(read(starKey,[]));
let snapshotContext=null,recentFixtures=[],mergeProfileMatches=null,feedState=null,liveAppended=false,liveWeek=null;
// Archive rows plus recent finals; recent ones carry the live (provisional) Elo change when known.
const shownRows=()=>mergeProfileMatches&&matches?mergeProfileMatches(matches,recentFixtures,id,$('year').value):matches||[];
// Coach for a recent result that the archive has not assigned yet: the coach of the team's latest
// archived match, carried forward for up to 60 days (a change of coach shows once the archive catches up).
// A recorded change of coach (coach-data/changes.json) wins over the carry-forward from its date on.
function coachOf(m){
 const slug=matchCoaches.get(m);if(slug||!m?.[11])return slug;
 let last=null;for(const [match,s] of matchCoaches)if(!last||match[0]>last[0][0])last=[match,s];
 const day=m[0].slice(0,10),change=coachChanges.filter(c=>c[0]<=day&&(!last||c[0]>last[0][0].slice(0,10))).at(-1);
 if(change)return change[1];
 return last&&Date.parse(m[0])-Date.parse(last[0][0])<=60*86400000&&m[0]>=last[0][0]?last[1]:undefined;
}
const coachName=slug=>coachCatalog?.names[slug]||coachChangeNames[slug]||null;
const latestYear=()=>$('year').value===String(meta[mode].at(-1));
let opponentIds,coachCatalog=null,coachChanges=[],coachChangeNames={},matchCoaches=new Map(),rates,range=5,limit=25,team,historyData,allMatches,meta,matches,points,asOf,graphInfo,rankText,rankScope,revision=0;
if([1,5,10,50].includes(Number(q.get('range'))))range=Number(q.get('range'));
const t=(en,tu)=>atlasTranslate(en,tu);
const outcome=m=>Math.sign(m[4]-m[5]);
const venue=v=>({N:t('Neutral','Tarafsız'),H:t('Home','İç saha'),A:t('Away','Deplasman')})[v];
const formatScore=m=>m[4]+'–'+m[5];
function element(tag,className,content){const n=document.createElement(tag);n.className=className;n.textContent=content;return n}
function fact(label,value,detail,cls='fact'){const box=element('div',cls,'');box.append(element('small','',label),element('strong','',value),element('span','',detail));return box}
async function get(path){const r=await fetch(path);if(!r.ok)throw Error('Missing data');return r.json()}
function showStar(){text('favorite',(stars.has(id)?'★ ':'☆ ')+(stars.has(id)?t('Saved','Favorilerde'):t('Save team','Favorilere ekle')));$('favorite').setAttribute('aria-pressed',stars.has(id))}
function labels(){
 languageControl();document.title=team[1]+' | Ordinal XI';
 text('teamName',team[1]);shareButton();splitNote();$('teamName').prepend(teamMark(national?team[1]:clubCountry(id,team[2])));if(!national)clubMonogram();text('context',national?t('National team archive','Millî takım arşivi'):t('Club archive','Kulüp arşivi')+' / '+competitionName(clubCountry(id,team[2])));
 $('back').href=national?'/nations/':'/leagues/'+team[2]+'/';text('back',national?t('National rankings','Millî sıralama'):t('League rankings','Lig sıralaması'));
 text('chartTitle',t('Elo timeline','Elo geçmişi'));text('yearText',t('Archive year','Arşiv yılı'));text('recordTitle',t('Match record','Maç bilançosu'));text('splitTitle',t('Record by venue','Sahaya göre sonuçlar'));text('matchesTitle',t('Match history','Maç geçmişi'));text('more',t('Show more matches','Daha fazla maç'));text('impactTitle',t('Contribution to league Elo','Lig Elo’suna katkı'));text('impactExplain',t('Bars show the net contribution by calendar year. Only matches between clubs from different countries transfer 10% of the match change to each league.','Çubuklar takvim yılına göre net katkıyı gösterir. Farklı ülkelerden kulüplerin maçlarında değişimin %10’u her takımın kendi ligine yazılır.'));
 text('caveat',t('Statistics cover recorded matches from 1976 through the selected archive date. Ratings use weekly closes. Club shootouts and matches labelled as national friendlies are excluded; domestic cup coverage is partial. Club H/A follows fixture designation; neutral venues are not identified in the club archive.','İstatistikler 1976’dan seçili arşiv tarihine kadar kayıtlı maçları kapsar. Puanlar haftalık kapanış değerleridir. Penaltılı kulüp maçları ve hazırlık olarak etiketlenen millî maçlar dışarıdadır; ulusal kupaların kapsamı kısmidir. Kulüplerde ev/deplasman fikstürdeki sıraya göredir; tarafsız saha bilgisi arşivde yoktur.'));
 $('search').placeholder=t('Opponent or competition','Rakip veya turnuva');$('search').setAttribute('aria-label',$('search').placeholder);
 $('kind').setAttribute('aria-label',t('Match type','Maç türü'));$('result').setAttribute('aria-label',t('Result','Sonuç'));
 $('kind').replaceChildren(new Option(t('All matches','Tüm maçlar'),''),...(national?[]:[new Option(t('League contributions','Lig katkısı olan maçlar'),'cross')]),...['H','A','N'].filter(v=>national||v!=='N').map(v=>new Option(venue(v),v)));
 $('result').replaceChildren(new Option(t('All results','Tüm sonuçlar'),''),...[[1,t('Wins','Galibiyet')],[0,t('Draws','Beraberlik')],[-1,t('Losses','Mağlubiyet')]].map(([v,s])=>new Option(s,v)));
 const headings=[t('Date','Tarih'),t('Opponent','Rakip'),t('Competition','Turnuva'),t('Venue','Saha'),t('Score','Skor'),t('Team Δ','Takım Δ')];if(!national)headings.push(t('League Δ','Lig Δ'));headings.push(t('Pre-match model','Maç öncesi model')+' · '+t('Wins / draws / losses','Galibiyet / beraberlik / mağlubiyet'));text('probTitle',t('How are the estimates made?','Tahminler nasıl hesaplanıyor?'));text('probNote',t('Estimates recalculated with the current model ('+MODEL_NOTICE.id+') from results known before each match. Order: the selected team wins, draw, the selected team loses. For matches since 20 December 2026 the estimate published before kickoff is shown as it was, with the recalculation below it.','Tahminler, her maçtan önce bilinen sonuçlarla güncel modelle ('+MODEL_NOTICE.id+') yeniden hesaplandı. Sıra: seçili takım kazanır, beraberlik, seçili takım kaybeder. 20 Aralık 2026\'dan sonraki maçlarda maçtan önce yayımlanan tahmin olduğu gibi gösterilir; yeniden hesaplama altında yer alır.'));
 headings.push(term('coach'));if(national)text('caveat',term('scope'));
 const row=document.createElement('tr');row.append(...headings.map(s=>element('th','',s)));$('head').replaceChildren(row);sortHeaders(row,matchOrder,[-1,1,1,1,-1,-1,...(national?[]:[-1]),-1,1],()=>{limit=25;renderMatches()});$('impact').hidden=national;showStar();
}
async function selectYear(){
 const v=++revision;const snap=await get(mode+'-'+$('year').value+'.json');if(v!==revision)return;
 const group=national?null:clubConfederation(id,team[2],Number(snap.date.slice(0,4)));
 const rankings=national?snap.rows:group?confederationRows(snap,group):[];
 const position=rankings.findIndex(r=>r[6]===id),placed=position<0?null:eloPlace(rankings.map(r=>r[2]),rankings[position][2]);
 rankText=position<0?'—':placed.text+' / '+rankings.length;
 snapshotContext={snap,rankings,position,group};
 rankScope=national?t('National teams','Millî takımlar'):confederations[group]||'';
 if(group){
  $('back').href='/?'+new URLSearchParams({confederation:group,year:$('year').value,lang:atlasLocale});
  text('back',confederations[group]+' · '+t('Club rankings','Kulüp sıralaması'));
 }
 asOf=snap.date;const end=Math.floor((Date.parse(asOf)-epoch)/weekMs);
 matches=allMatches.filter(m=>m[0]<=asOf);points=historyData.filter(([w])=>w<=end||latestYear());
 const url=new URL(location.href);url.searchParams.set('year',$('year').value);history.replaceState(null,'',url);
 limit=matchMedia("(max-width:740px)").matches?10:25;
 if(feedPending&&feedState?.live&&latestYear()&&!liveAppended&&historyData?.length){const w=Math.floor((Date.parse(feedState.live.through)-epoch)/weekMs);if(w>historyData.at(-1)[0]){historyData.push([w,Math.round(feedState.live.elo*10)]);liveAppended=true;liveWeek=w;points=historyData.filter(([x])=>x<=end||latestYear())}}
 renderGraph();renderSummary();renderStaff();renderMatches();
 if(feedPending){feedPending=false;feedDone(feedFailed)}
 if(!latestYear())feedDone(false);
}
let snapPromise=null;
// The team's own last match and the ratings' update are two dates. One place writes them, for the summary card
// and the records (review Dec 2026: the update was shown as the last match, first on the card, then here).
const longDate=x=>x?new Date(x.slice(0,10)+'T12:00:00Z').toLocaleDateString(atlasLocale,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'—';
function matchDates(through){
 const last=shownRows().filter(m=>m[4]!=null).at(-1)?.[0];
 return (last?t('Last match · ','Son maç · ')+longDate(last)+' · ':'')+(through?t('ratings updated ','veri güncellemesi · ')+longDate(through):t('archive ','arşiv · ')+longDate(asOf));
}
// A weekly close stands for Monday to Sunday: both ends are named, so its date is not read as a match date.
const weekSpan=w=>new Intl.DateTimeFormat(atlasLocale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).formatRange(new Date(weekDate(w)),new Date(Date.parse(weekDate(w))+6*86400000));
function renderSummary(){
 snapPromise=renderSnapshot();
 const metrics=$('metrics');metrics.replaceChildren();
 if(points.length){
 const last=points.filter(p=>p[0]!==liveWeek).at(-1)||points.at(-1),highest=points.reduce((a,b)=>b[1]>a[1]?b:a),lowest=points.reduce((a,b)=>b[1]<a[1]?b:a);
 const live=latestYear()&&feedState?.live;
 if(live)metrics.append(fact(t('Current Elo (live)','Güncel Elo (canlı)'),live.elo.toFixed(1),matchDates(live.through),'metric'));
 for(const [label,p] of [[t(live?'Last weekly close':'Last recorded Elo',live?'Son haftalık kapanış':'Son kayıtlı Elo'),last],[t(live?'Highest weekly close':'Highest Elo',live?'En yüksek haftalık kapanış':'En yüksek Elo'),highest],[t('Lowest Elo','En düşük Elo'),lowest]])metrics.append(fact(label,(p[1]/10).toFixed(1),weekSpan(p[0]),'metric'));
 for(const window of formWindows){
  const recent=shownRows().filter(m=>m[6]!=null).slice(-window);
  const result=recent.length?recent.reduce((total,match)=>total+match[6],0):null;
  metrics.append(fact(formLabel(window),metricNumber(result,1),formCount(recent.length,window),'metric'));
 }
 }
 const counts=items=>[1,0,-1].map(r=>items.filter(m=>outcome(m)===r).length),all=shownRows();const totals=counts(all);
 const record=$('record');record.replaceChildren(element('strong','',all.length+t(' recorded matches',' kayıtlı maç')));
 const bar=element('div','recordbar','');totals.forEach((n,i)=>{const b=document.createElement('i');b.style.width=100*n/(all.length||1)+'%';b.style.background=['#356f54','#b4bfad','#a56350'][i];bar.append(b)});record.append(bar,element('div','recordkey',totals.map((n,i)=>n+' '+[t('wins','galibiyet'),t('draws','beraberlik'),t('losses','mağlubiyet')][i]).join(' · ')));
 const scored=all.reduce((s,m)=>s+m[4],0),conceded=all.reduce((s,m)=>s+m[5],0);let run=0,best=0;for(const m of all){run=outcome(m)<0?0:run+1;best=Math.max(best,run)}
 $('milestones').replaceChildren(fact(national?t('Archive rank','Arşiv sırası'):t('Confederation rank','Konfederasyon sırası'),rankText,rankScope),fact(t('Goals for / against','Atılan / yenilen gol'),scored+' / '+conceded,''),fact(t('Longest unbeaten run','En uzun yenilmezlik'),best+t(' matches',' maç'),t('Covered fixtures','Kapsanan maçlar')));
 $('splits').replaceChildren();for(const k of (national?['H','A','N']:['H','A'])){const items=all.filter(m=>m[3]===k);const line=element('div','split','');line.append(element('span','',venue(k)),element('strong','',counts(items).join(' / ')));$('splits').append(line)}
 $('splits').prepend(element('small','',t('Wins / draws / losses','Galibiyet / beraberlik / mağlubiyet')));
 if(national)return;
 const cross=matches.filter(m=>m[9]);const sum=cross.reduce((s,m)=>s+m[7],0);text('impactSum',signed(sum,2)+' Elo');
 const annual=new Map();for(const m of cross){const y=m[0].slice(0,4);annual.set(y,(annual.get(y)||0)+m[7])}
 const graphic=$('annual');graphic.replaceChildren();
 if(annual.size){const years=[...annual.keys()],first=Number(years[0]),last=Number(years.at(-1));const bars=element('div','years',''),scale=Math.max(...[...annual.values()].map(Math.abs),.01);
 for(let y=first;y<=last;y++){const value=annual.get(String(y))||0,col=document.createElement('div'),b=element('i',value>=0?'positive':'negative','');b.style.height=(47*Math.abs(value)/scale)+'%';col.title=y+' · '+signed(value,2);col.append(b);bars.append(col)}graphic.append(bars);const axis=element('div','axis','');axis.append(element('span','',first),element('span','',last));graphic.append(axis)}
 const records=$('impactRecords');records.replaceChildren();
 const gains=cross.filter(m=>m[7]>0),loss=cross.filter(m=>m[7]<0);
 for(const [label,items] of [[t('Points earned','Kazandırdığı puan'),gains],[t('Points lost','Kaybettirdiği puan'),loss]]){
 const total=items.reduce((s,m)=>s+m[7],0);const top=items.reduce((a,b)=>!a||Math.abs(b[7])>Math.abs(a[7])?b:a,null);
 records.append(fact(label,signed(total,2),top?t('Largest: ','En büyük: ')+signed(top[7],2)+' · '+top[1]+' · '+top[0]:'—'))}
}
// Summary card: what a fan wants first, from data already on the page plus the all-time high and
// the season simulation. Only for the latest year of a club.
let peakRows=null,simCache={};
const SIM_LEAGUE={england:39,spain:140,italy:135,germany:78,france:61,portugal:94,netherlands:88,belgium:144,turkey:203,greece:197};
const leagueLabel=leagueTitle;
// Each render has a token (review Dec 2026: switching to 2000 kept a line about today, written by a render that
// started before the switch and finished after it). A render that is no longer the latest writes nothing, and
// the lines about today exist only in the current year.
let snapToken=0;
async function renderSnapshot(){
 const box=$('snapshot');if(!box)return;const tok=++snapToken,stale=()=>tok!==snapToken||!latestYear();
 document.getElementById('strongestLine')?.remove();window.__oxiShareStory=null;
 if(national||!latestYear()||!snapshotContext){box.hidden=true;$('profileTabs').hidden=true;delete document.body.dataset.tab;$('recentFive')?.remove();$('clubWeek')?.remove();return}
 box.hidden=false;profileTabs();
 const {snap,rankings,position}=snapshotContext,row=snap.rows.find(r=>r[6]===id);
 const live=feedState?.live,elo=live?.elo??(row?row[2]:null);if(elo==null){box.hidden=true;return}
 const lg=Object.keys(snap.leagueMembers||{}).find(k=>snap.leagueMembers[k].includes(id)),eloOf=new Map(snap.rows.map(r=>[r[6],r[2]])),domestic=lg?[...snap.leagueMembers[lg]]:[],dRank=domestic.indexOf(id),dPlace=dRank<0?null:eloPlace(domestic.map(i=>eloOf.get(i)??-1e9),eloOf.get(id));
 const last10=shownRows().filter(m=>m[6]!=null).slice(-10).reduce((a,m)=>a+m[6],0);
 const cells=[[t('Current Elo','Güncel Elo'),elo.toFixed(1),matchDates(live?.through)]];
 if(dRank>=0)cells.push([t('League rank','Lig sırası'),dPlace.text,t('of ','')+countText(domestic.length,t('clubs','kulüp'))+t(' in ',' · ')+leagueLabel(lg)]);
 if(position>=0)cells.splice(1,0,[snapshotContext.group==='uefa'?t('Rank in Europe','Avrupa sıralaması'):t('Rank in ','Sıralama: ')+(confederations[snapshotContext.group]||t('confederation','konfederasyon')),eloPlace(rankings.map(r=>r[2]),rankings[position][2]).text,countText(rankings.length,term('powerTeams'))]);
 cells.push([t('Last 10 matches','Son 10 maç'),(last10>=0?'+':'')+last10.toFixed(1),t('Elo change','Elo değişimi')]);
 // Ordinal Index: today's rating against every weekly close of the club since 1976.
 const weeks=(historyData||[]).filter(p=>p[0]!==liveWeek).map(p=>p[1]/10);
 if(weeks.length>=52){const pc=ordinalIndexOf(ordinalQuantiles(weeks.map(v=>Math.round(v*10))),elo),band=ordinalBand(pc),pcs=pc.toLocaleString(atlasLocale,{minimumFractionDigits:1,maximumFractionDigits:1});
  const since=weekDate(Math.max(1,historyData[0][0])).slice(0,4),nW=weeks.length.toLocaleString(atlasLocale);
  // A line worth sharing: the last week the club stood this high, when it is long ago (or never).
  const prior=(historyData||[]).filter(p=>p[0]!==liveWeek&&p[1]/10>=elo).at(-1),name0=(window.displayName||(n=>n))(row?.[0]||'');
  document.getElementById('strongestLine')?.remove();
  if(pc>=95){const ln=document.createElement('p');ln.id='strongestLine';ln.className='strongestLine';
   if(!prior)ln.textContent=t('The strongest '+name0+' in the archive: no week since '+since+' closed higher.',name0+', arşivdeki en yüksek Elo seviyesinde: '+since+trFrom(since)+' bu yana hiçbir hafta daha yüksek kapanmadı.');
   else{const d=weekDate(prior[0]),yrs=(Date.now()-Date.parse(d))/(365.25*864e5),best=Math.max(...historyData.filter(p=>p[0]!==liveWeek).map(p=>p[1]))/10;
    if(Math.round(best*10)===Math.round(elo*10))ln.textContent=t('Level with the strongest '+name0+' on record (week of '+d+').','Kayıtlardaki en güçlü '+name0+' ile aynı seviyede ('+d+' haftası).');else ln.textContent=yrs>=1?t('The strongest '+name0+' since '+new Date(d).toLocaleDateString(atlasLocale,{month:'long',year:'numeric'})+'.',name0+', '+new Date(d).toLocaleDateString(atlasLocale,{month:'long',year:'numeric'})+trFrom(d.slice(0,4))+' bu yana en yüksek Elo seviyesinde.'):''}
   if(ln.textContent&&!ln.isConnected){box.before(ln);
    // A shareable card of the same line (canvas, brand colours), shared or downloaded as PNG.
    const kick=!prior?t('The strongest in '+(new Date().getFullYear()-+since)+' years of records','Kayıtlı '+(new Date().getFullYear()-+since)+' yılın en güçlüsü'):Math.round(Math.max(...historyData.filter(p=>p[0]!==liveWeek).map(p=>p[1])))===Math.round(elo*10)?t('Level with its best ever','Tarihinin zirvesiyle aynı seviyede'):t('Strongest since '+new Date(weekDate(prior[0])).toLocaleDateString(atlasLocale,{month:'long',year:'numeric'}),new Date(weekDate(prior[0])).toLocaleDateString(atlasLocale,{month:'long',year:'numeric'})+trFrom(weekDate(prior[0]).slice(0,4))+' bu yana en güçlü');
    // One share control (review Dec 2026): the button by the club name shares this line's card while it exists.
    window.__oxiShareStory=()=>shareCard({name:name0,kick,elo,pc,date:(feedState?.live?.through||'')})}}
  // The index as a sentence: high in its own history while far down Europe's list (review Dec 2026).
  const euPlace=position>=0&&snapshotContext?.group==='uefa'?+String(eloPlace(rankings.map(r=>r[2]),rankings[position][2]).text).replace(/\D/g,''):0;
  if(pc>=90&&euPlace>=30){const top=Math.max(1,Math.ceil(100-pc)),rk=euPlace;
   let ln=document.getElementById('strongestLine');if(!ln){ln=document.createElement('p');ln.id='strongestLine';ln.className='strongestLine';box.before(ln)}
   ln.append((ln.textContent?' ':'')+t('No. '+rk+' in Europe, but in the strongest '+top+'% of its own weeks since '+since+'.',(ln.textContent?'':name0+', ')+since+trFrom(since)+' bu yana en güçlü %'+top+trLik(String(top))+' döneminde; Avrupa\'da '+rk+'. sırada.'))}

  cells.push(Object.assign([t('Ordinal Index','Ordinal Endeksi'),pcs+' · '+t(band[1],band[2]),pc>=100?t('Above every weekly close since '+since+' ('+nW+' weeks)',since+trFrom(since)+' bu yana kayıtlı her haftalık kapanışın üstünde ('+nW+' hafta)'):t('Stronger than '+pcs+'% of its '+nW+' weeks since '+since,since+trFrom(since)+' bu yana kayıtlı '+nW+' haftanın %'+pcs+trOfFrom(pcs)+' daha yüksek')],{index:pc}));}
 const peakCell=['—','—',''],titleCell=[t('Title chance','Şampiyonluk ihtimali'),'…',''];
 cells.push(peakCell);const lid=SIM_LEAGUE[row?.[1]];if(lid)cells.splice(4,0,titleCell);
 const short=new Map([[cells[0],'Elo']]);for(const c of cells){if(/Europe|Avrupa/.test(c[0]))short.set(c,t('Europe','Avrupa'));if(c[0]===t('League rank','Lig sırası'))short.set(c,t('League','Lig'));if(c[0]===t('Last 10 matches','Son 10 maç'))short.set(c,t('Last 10','Son 10'))}
 const draw=()=>{box.replaceChildren();const grid=element('div','snapGrid','');for(const c of cells){const [l,v,d]=c,f=fact(l,v,d,'snapFact'+(c.index!=null?' snapIndex':'')),sm=f.querySelector('small');if(sm&&short.has(c)){const full=sm.textContent;sm.replaceChildren(element('span','lblFull',full),element('span','lblShort',short.get(c)));sm.title=full}if(c.index!=null)f.style.setProperty('--index',c.index+'%');grid.append(f)}box.append(grid);box.append(sparkline())};
 draw();
 try{
  peakRows??=await get('/peaks-clubs.json');if(stale())return;const p=(peakRows.rows||peakRows).find(r=>r[0]===id);
  // The all-time high includes the live rating: a club above its best weekly close holds a new record.
  // Clubs whose archive starts after 1976 get "highest recorded": the record may not cover their whole history.
  const firstYear=historyData?.length?weekDate(Math.max(1,historyData[0][0])).slice(0,4):'1976',partial=firstYear>'1976';
  // Compared at the shown precision: a rating level with the record to 0.1 is no new record (it showed '+0.0').
  if(p){const gap=Math.round((p[3]-elo)*10)/10;peakCell[0]=partial?t('Highest recorded Elo (since '+firstYear+')','Kayıtlı en yüksek Elo ('+firstYear+trFrom(firstYear)+' beri)'):t('All-time high','Tüm zamanların zirvesi');peakCell[1]=Math.max(p[3],elo).toFixed(1);
   peakCell[2]=gap<0?t('New record · previous ','Yeni rekor · önceki ')+p[3].toFixed(1)+' ('+p[4]+'), +'+(-gap).toFixed(1):gap===0?t('Level with its best (week of '+p[4]+')','Zirvesiyle aynı seviyede ('+p[4]+' haftası)'):t('Week of ','Hafta: ')+p[4]+' · '+gap.toFixed(1)+t(' below',' puan geride');
   const line=gap<0?team[1]+t(' is at its highest Elo ever.',' tarihinin en yüksek Elo seviyesinde.'):gap===0?team[1]+t(' is level with its all-time high.',' tarihinin en yüksek Elo seviyesiyle aynı yerde.'):gap<10?team[1]+t(' is only '+gap.toFixed(1)+' points below its all-time high.',' tarihinin en yüksek Elo seviyesinin yalnızca '+gap.toFixed(1)+' puan gerisinde.'):'';
   box.dataset.headline=line;}
 }catch{}
 if(lid){try{simCache[lid]??=await get('/api/db/sim/'+lid);if(stale())return;const s=simCache[lid],me=(s.teams||[]).find(x=>x.archiveId===id);
  if(me){const p=me.positions?.[0]||0;titleCell[1]=p>=.999?'>99.9%':p<.001?'<0.1%':(p*100).toFixed(1)+'%';titleCell[2]=t('Season simulation','Sezon simülasyonu');
   // A match of this club that should be over by now but the simulation still plays: say so beside the odds.
   if((s.fixtures||[]).some(f=>(f[0]===me.providerId||f[1]===me.providerId)&&Date.parse(f[2])+135*60000<Date.now()))titleCell[2]=t('Season simulation · last match not yet included, being recalculated','Sezon simülasyonu · son maç henüz dahil değil, yeniden hesaplanıyor');
   if(lid===197){titleCell[0]=t('1st after regular season','Normal sezon 1.');titleCell[2]=t('Title decided in play-offs (not simulated)','Şampiyon play-off\'ta belirlenir (simüle edilmez)')}}else cells.splice(cells.indexOf(titleCell),1);}catch{cells.splice(cells.indexOf(titleCell),1)}}
 draw();if(box.dataset.headline)box.prepend(element('p','snapHeadline',box.dataset.headline));renderRecentFive();renderWeek(lid,stale);
}
// "What changed this week?" (review 26 Dec 2026): the club's own week and what its next match can change, from the
// season simulation (tools/outlook.mjs). Only in the ten simulated leagues and the current year.
async function renderWeek(lid,stale){
 let box=$('clubWeek');const s=simCache[lid],me=(s?.teams||[]).find(x=>x.archiveId===id),o=me&&s.outlook?.[me.providerId];
 if(!o){box?.remove();return}
 const daily=await get('/api/db/daily').catch(()=>null);if(stale())return;
 if(!box||!box.isConnected){box=element('section','clubWeek','');box.id='clubWeek';$('profileTabs').after(box)}
 const nm=pid=>{const x=s.teams.find(v=>v.providerId===pid);return x?(window.displayName||(n=>n))(x.name):''},split=lid===197;
 const pct=p=>p>=.9995?'>99.9%':p<.0005?'<0.1%':showPct(p).toFixed(1)+'%',sg=d=>(d>0?'+':'−')+Math.abs(d).toFixed(1);
 const NAME={title:split?['Chance of 1st after the regular season','Normal sezonu 1. bitirme ihtimali']:['Title chance','Şampiyonluk ihtimali'],europe:['Chance of a European place','Avrupa kupalarına gitme ihtimali'],
  'europe-direct':['Chance of a European place without the play-offs','Play-off\'suz Avrupa bileti ihtimali'],relegation:['Relegation risk','Küme düşme riski'],'top-group':['Chance of the championship group','Şampiyonluk grubuna kalma ihtimali'],'relegation-group':['Risk of the relegation group','Düşme grubuna kalma riski']};
 const bad=o.key.startsWith('relegation'),name=t(...NAME[o.key]),tone=d=>!d?'':(d>0)!==bad?'up':'down',day=d=>new Date(d).toLocaleDateString(atlasLocale,{day:'numeric',month:'short'});
 const item=(label,value,delta,cls)=>{const d=element('div','cwItem','');d.append(element('small','',label),element('strong','',value));if(delta)d.append(element('span',cls||'',delta));return d};
 const facts=element('div','cwFacts',''),since=new Date(Date.now()-7*864e5).toISOString().slice(0,10),week=shownRows().filter(m=>m[0]>since&&m[6]!=null),elo=week.reduce((a,m)=>a+m[6],0),mv=daily?.rankMoves?.[id];
 facts.append(item(t('Elo · 7 days','Elo · 7 gün'),week.length?sg(Math.round(elo*10)/10||0).replace('−0.0','0.0'):t('no match','maç yok'),week.length?t(week.length+(week.length===1?' match':' matches'),week.length+' maç'):''));
 if(mv)facts.append(item(t('Place in Europe','Avrupa sırası'),'#'+mv[1],mv[0]===mv[1]?t('same as a week ago','bir hafta önceyle aynı'):t('a week ago #','bir hafta önce #')+mv[0],mv[0]>mv[1]?'up':mv[0]<mv[1]?'down':''));
 {const d=o.was&&diff1(showPct(o.was.p),showPct(o.now));facts.append(item(name,pct(o.now),o.was?(d?sg(d)+t(' points since '+day(o.was.date+'T12:00:00Z'),' puan · '+day(o.was.date+'T12:00:00Z')+' gününe göre'):t('unchanged in a week','bir haftada değişmedi')):'',tone(d)))}
 const home=o.next.home===me.providerId,opp=nm(home?o.next.away:o.next.home);
 const nextHead=element('p','cwNext','');nextHead.append(element('strong','',t('Next match: ','Sıradaki maç: ')+opp+(home?t(' (home)',' (iç saha)'):t(' (away)',' (deplasman)'))),document.createTextNode(' · '+day(o.next.date)));
 const outs=element('div','cwOuts','');for(const [k,en,tr] of [['win','Win','Kazanırsa'],['draw','Draw','Berabere kalırsa'],['loss','Defeat','Kaybederse']]){const d=diff1(showPct(o.now),showPct(o.next[k]));outs.append(item(t(en,tr),pct(o.next[k]),d?sg(d):'0.0',tone(d)))}
 box.replaceChildren(element('h2','',t('What changed this week?','Bu hafta ne değişti?')),facts,nextHead,element('p','cwWhat',name+t(' after each result',', sonuca göre')),outs);
 if(o.helps.length){const ul=element('ul','cwHelps','');for(const h of o.helps){const d=diff1(showPct(o.now),showPct(h.p)),li=element('li','','');
   li.append(document.createTextNode(h.result==='X'?nm(h.home)+' – '+nm(h.away)+t(', a draw:',': berabere biterse'):t(nm(h.result==='1'?h.home:h.away)+' beat '+nm(h.result==='1'?h.away:h.home)+':',nm(h.home)+' – '+nm(h.away)+': '+nm(h.result==='1'?h.home:h.away)+' kazanırsa')),element('strong','',' '+pct(h.p)+' '),element('span',tone(d),d?'('+sg(d)+')':''));ul.append(li)}
  box.append(element('p','cwWhat',t('Results elsewhere that help most','Diğer maçlarda en çok işine yarayan sonuçlar')),ul)}
 // The same picks on the simulation page: the club wins and the helpful results come in.
 const picks=[[o.next.home,o.next.away,home?'1':'2'],...o.helps.map(h=>[h.home,h.away,h.result])].map(p=>p.join('-')).join('_'),a=element('a','cwLink',t('Play this scenario: a win and these results →','Bu senaryoyu dene: galibiyet ve bu sonuçlar →'));
 a.href=withLang('/sim/?league='+lid+(bad&&!split?'&metric=relegation':'')+'&picks='+picks);box.append(a);
}
// Club monogram in the club's own colours (no crest: crests are trademarks).
async function clubMonogram(){
 try{const colors=(await get('/club-colors.json'))[id];if(!colors?.length)return;
  const words=team[1].replace(/\b(FC|AFC|CF|SC|SK|FK|AC|AS|SS|SV|1\.?|FC\.)\b/gi,'').trim().split(/\s+/).filter(Boolean);
  const initials=(words.length>1?words[0][0]+words[1][0]:words[0].slice(0,2)).toLocaleUpperCase(atlasLocale==='tr'?'tr':'en');
  const [a,b]=[colors[0],colors[1]||colors[0]],light=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*299+((n>>8&255)*587)+(n&255)*114)/1000>150};
  const m=document.createElement('span');m.className='monogram';m.setAttribute('aria-hidden','true');m.dataset.mono=initials;// drawn by CSS (::before), so the heading's text is only the club's name
  m.style.background='linear-gradient(135deg,'+a+' 0 50%,'+b+' 50% 100%)';m.style.color=light(a)&&light(b)?'#173b32':'#fff';
  if(light(a)!==light(b))m.style.textShadow='0 0 3px rgba(0,0,0,.55)';
  $('teamName').querySelector('.monogram')?.remove();$('teamName').prepend(m);
 }catch{}
}
// Real tabs on a club's current page: each tab shows its own sections and hides the rest
// (body[data-tab], profile.css). The address keeps the tab (#matches), so a link opens it.
const TABS=[['overview',['Overview','Genel']],['history',['Rating history','Elo geçmişi']],['matches',['Matches','Maçlar']],['coaches',['Coaches','Teknik direktörler']],['records',['Records','Rekorlar']]];
const TAB_SHORT={history:['Chart','Grafik'],coaches:['Coaches','Hocalar']};   // phones: five tabs on one line
const OLD_TARGETS={snapshot:'overview',ratingHistory:'history',matchesSection:'matches',coachesSection:'coaches',records:'records'};
function showTab(key,push){
 if(!TABS.some(([k])=>k===key))key='overview';
 document.body.dataset.tab=key;
 for(const b of $('profileTabs').querySelectorAll('[role=tab]')){const on=b.dataset.tab===key;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1}
 if(push)history.replaceState(null,'',location.pathname+location.search+'#'+key);
 if(key==='history'&&typeof renderGraph==='function')renderGraph();
}
function profileTabs(){
 // Back from an archive year the tabs exist already but are hidden and no tab is chosen (review 25 Dec 2026).
 const nav=$('profileTabs'),fromHash=()=>{const h=location.hash.slice(1);showTab(OLD_TARGETS[h]||h||'overview',false)};nav.hidden=false;if(nav.childElementCount){if(!document.body.dataset.tab)fromHash();return}nav.setAttribute('role','tablist');nav.setAttribute('aria-label',t('Sections','Bölümler'));
 for(const [key,[en,tr]] of TABS){
  const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.dataset.tab=key;if(TAB_SHORT[key])for(const [c,l] of [['tabLong',[en,tr]],['tabShort',TAB_SHORT[key]]])b.append(Object.assign(document.createElement('span'),{className:c,textContent:t(...l)}));else b.textContent=t(en,tr);
  b.onclick=()=>{showTab(key,true);nav.scrollIntoView({block:'nearest'})};
  b.onkeydown=e=>{const i=TABS.findIndex(([k])=>k===key),n=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(n){const k=TABS[(i+n+TABS.length)%TABS.length][0];showTab(k,true);nav.querySelector('[data-tab="'+k+'"]').focus()}};
  nav.append(b);
 }
 fromHash();
}
// Overview: the last five results under the summary card.
// Phones (review Dec 2026: the chart was pushed far down by text): the last 12 months of Elo as a small line
// in the first screen, opening the rating history tab.
function sparkline(){
 const wrap=element('a','sparkLink','');wrap.href='#history';wrap.onclick=e=>{e.preventDefault();if(typeof showTab==='function')showTab('history',true);$('profileTabs')?.scrollIntoView({block:'start'})};
 const last=(historyData||[]).at(-1);if(!last)return wrap;
 const pts=historyData.filter(([w])=>w>=last[0]-52);if(pts.length<2)return wrap;
 const v=pts.map(p=>p[1]/10),lo=Math.min(...v),hi=Math.max(...v),W=300,H=40,x=i=>(i/(pts.length-1)*W).toFixed(1),y=e=>(H-3-(hi===lo?.5:(e-lo)/(hi-lo))*(H-6)).toFixed(1);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',v.map((e,i)=>x(i)+','+y(e)).join(' '));svg.append(pl);
 const d=v.at(-1)-v[0],r=eloStep(d);
 const f1=v=>v.toLocaleString(atlasLocale,{minimumFractionDigits:1,maximumFractionDigits:1}),d0=weekDate(pts[0][0]),d1=weekDate(pts.at(-1)[0]);
 const delta=element('span','sparkDelta '+(d>=0?'up':'down'),(r>=0?'+':'−')+Math.abs(r).toFixed(1).replace('.',atlasLocale==='tr'?',':'.'));
 // Start and end values with their weeks (review Dec 2026: only the change was shown).
 const range=element('span','sparkRange',f1(v[0])+' → '+f1(v.at(-1)));range.title=d0+' → '+d1;
 const side=element('span','sparkSide','');side.append(delta,range);
 wrap.append(element('span','sparkLabel',t('Elo, last 12 months','Elo, son 12 ay')),svg,side);
 wrap.setAttribute('aria-label',t('Elo over the last 12 months: ','Son 12 ayda Elo: ')+(r>=0?'+':'−')+Math.abs(r).toFixed(1));
 return wrap;
}
function renderRecentFive(){
 let box=$('recentFive');
 if(!box){box=element('section','recentFive','');box.id='recentFive';$('snapshot').after(box)}
 const rows=shownRows().slice(-5).reverse();box.replaceChildren(element('h2','',t('Last five matches','Son beş maç')));
 const ul=element('ul','recentList','');
 for(const m of rows){const li=element('li','','');const o=m[4]>m[5]?'W':m[4]<m[5]?'L':'D';
  li.append(element('span','res res'+o,t(o,o==='W'?'G':o==='D'?'B':'M')),element('span','recDate',m[0]),element('span','recOpp',(m[3]==='A'?'@ ':'')+(m[1]||'—')),element('span','recScore',m[4]+'–'+m[5]),element('span','recDelta '+(m[6]>=0?'up':'down'),m[6]==null?'—':signed(m[6],1)));ul.append(li)}
 // Phones: the five results as one row of chips (review Dec 2026: the chart should follow at once).
 const chips=element('div','formChips','');for(const m of rows){const o=m[4]>m[5]?'W':m[4]<m[5]?'L':'D',c=element('span','chip res'+o,'');c.title=m[0]+' · '+(m[3]==='A'?'@ ':'')+(m[1]||'—');
  c.append(element('b','',t(o,o==='W'?'G':o==='D'?'B':'M')),element('small','',m[4]+'–'+m[5]),element('i','',oppCode((window.displayName||(n=>n))(m[1]||''))));chips.append(c)}
 const more=element('button','moreButton',t('All matches','Tüm maçlar'));more.type='button';more.onclick=()=>showTab('matches',true);
 box.append(ul,chips,more);
}
const matchOrder={col:0,dir:-1};
function renderMatches(){const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');const searchTerm=norm($('search').value),kind=$('kind').value,res=$('result').value;
 const displayed=mergeProfileMatches?mergeProfileMatches(matches,recentFixtures,id,$('year').value):matches;
 const pending=displayed.filter(m=>m[11]?.pendingElo).length,liveCount=displayed.filter(m=>m[11]?.liveElo).length;
 if(liveCount&&!pending){text('freshness',t('Latest results included with live Elo: ','Güncel sonuçlar canlı Elo ile eklendi: ')+liveCount+t('. Weekly archive through ','. Haftalık arşiv: ')+asOf+'.');}else
 text('freshness',pending?t('Latest results included: ','Güncel sonuç eklendi: ')+pending+t('. Elo, form and chart remain calculated through ','. Elo, form ve grafik hesaplaması şu tarihe kadar: ')+asOf+'.':t('Archive calculated through ','Arşiv hesaplama tarihi: ')+asOf+'.');
 if(feedState?.error||feedState?.stale)$('freshness').textContent+=' '+t('Automatic feed delayed; saved and verified results remain visible.','Otomatik akış gecikiyor; kayıtlı ve doğrulanmış sonuçlar gösteriliyor.');
 const list=displayed.filter(m=>(!searchTerm||norm(m[1]+' '+m[2]+' '+competitionName(m[2])).includes(searchTerm))&&(!kind||(kind==='cross'?m[9]:m[3]===kind))&&(res===''||outcome(m)===Number(res))).slice().reverse();
 orderByColumn(list,matchOrder,(m,i)=>{
  const fields=[m[0],m[1]||'—',competitionName(m[2]),venue(m[3]),m[4]-m[5],m[6]];
  if(!national)fields.push(m[9]?m[7]:null);
  fields.push(m[8],coachName(coachOf(m)));return fields[i];
 });
 text('count',list.length);$('matches').removeAttribute('data-static');$('matches').replaceChildren();for(const m of list.slice(0,limit)){const row=$('matches').insertRow();const fields=[m[0],m[1],competitionName(m[2]),venue(m[3]),formatScore(m),m[6]==null?'—':signed(m[6],2)];if(!national)fields.push(m[9]?signed(m[7],2):'—');fields.forEach((f,i)=>{const c=row.insertCell();c.textContent=f;if(i===0&&m[11]?.source){const a=document.createElement('a');a.href=m[11].source;a.textContent=f;a.target='_blank';a.rel='noopener';a.title=m[11].sourceLabel;c.replaceChildren(a);}if(i===1)c.replaceChildren(opponentProfile(m,mode,opponentIds));if(i===2){const cups={'Copa Lib':'libertadores','FIFA World Cup':'world-cup','UEFA Euro':'euro','UEFA CL':'champions-league','UEFA EL':'europa-league','UEFA CONF L':'conference-league'};if(cups[m[2]])c.replaceChildren(archiveLink(f,'/cups/'+cups[m[2]]+'/?year='+m[0].slice(0,4)))}if(i>=5&&f!=='—')c.className=f.startsWith('-')?'down':'up'});const modelCell=row.insertCell(),labels=[t('Wins','Galibiyet'),t('Draw','Beraberlik'),t('Losses','Mağlubiyet')],pub=published.get(m[0]+'|'+m[10]);
  if(pub){modelCell.append(element('small','probTag'+(pub.ok?'':' late'),(pub.ok?t('Published before kickoff','Maçtan önce yayımlandı'):t('Recorded after the match began · not counted in performance','Maç başladıktan sonra kaydedildi · performans hesabına dahil edilmedi'))+' · '+modelLabel(pub.model)),oddsBar(pct100(pub.p),labels));modelCell.title=modelLabel(pub.model)+' · '+new Date(pub.at).toLocaleString(atlasLocale);
   if(m[8]!=null){const r=wdl(m[8],rates[m[0].slice(0,4)]);modelCell.append(element('small','probRecalc',t('Recalculated with the current model ('+MODEL_NOTICE.id+'): ','Güncel modelle ('+MODEL_NOTICE.id+') yeniden hesaplandı: ')+r.join(' / ')))}}
  else if(m[8]==null)modelCell.textContent=t('Calculation pending','Hesaplama bekleniyor');else modelCell.append(oddsBar(wdl(m[8],rates[m[0].slice(0,4)]),labels));const slug=coachOf(m);row.insertCell().append(slug?coachPage(coachCatalog.names[slug],slug,id):'—')}
 $('more').hidden=limit>=list.length;
}
// Coach eras for the chart: consecutive matches under one coach (gaps of a few matches without a
// recorded coach do not split an era). Weeks are the chart's x axis.
let eraCache=null;
function coachEras(){
 if(eraCache)return eraCache;const eras=[];
 for(const m of allMatches||[]){const slug=matchCoaches.get(m);if(!slug)continue;const w=Math.floor((Date.parse(m[0])-epoch)/weekMs);
  const last=eras.at(-1);if(last&&last.slug===slug)last.end=w;else eras.push({slug,start:w,end:w});}
 return eraCache=eras.filter(e=>e.end>e.start);
}
// Chart tools: the weekly series as CSV, the chart as a PNG, and full screen.
function chartTools(){
 if($('chartTools'))return;
 const bar=element('div','chartTools','');bar.id='chartTools';
 const mk=(label,fn)=>{const b=element('button','',label);b.type='button';b.onclick=fn;bar.append(b)};
 const file=ext=>($('teamName').textContent.trim().replace(/[^\p{L}\p{N}]+/gu,'-')||'team')+'-elo-ordinal-xi.'+ext;
 const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 mk('CSV',()=>{const rows=['week_start,elo',...historyData.map(([w,v])=>weekDate(w)+','+(v/10).toFixed(1))];save(new Blob([rows.join('\n')+'\n'],{type:'text/csv'}),file('csv'))});
 mk(t('Image','Görsel'),()=>{const svg=$('plot'),box=svg.getBoundingClientRect(),clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',box.width);clone.setAttribute('height',box.height);
  const css=getComputedStyle(svg);clone.style.background='#122b23';clone.style.color=css.color;
  // Stylesheet colours do not travel with the SVG: copy each element's computed paint inline.
  const src=[svg,...svg.querySelectorAll('*')],dst=[clone,...clone.querySelectorAll('*')];
  src.forEach((e,i)=>{const c=getComputedStyle(e);dst[i].setAttribute('style',['fill','stroke','stroke-width','stroke-dasharray','opacity','font-size','font-family','font-weight','text-anchor'].map(k=>k+':'+c.getPropertyValue(k)).join(';'))});
  const img=new Image(),scale=2;img.onload=()=>{const c=document.createElement('canvas');c.width=box.width*scale;c.height=(box.height+40)*scale;const g=c.getContext('2d');g.scale(scale,scale);g.fillStyle='#122b23';g.fillRect(0,0,box.width,box.height+40);g.drawImage(img,0,0,box.width,box.height);g.fillStyle='#e8efe9';g.font='14px Georgia, serif';g.fillText($('teamName').textContent.trim()+' · Elo · '+$('periodText').textContent,12,box.height+26);g.textAlign='right';g.fillText('ordinalxi.com',box.width-12,box.height+26);c.toBlob(b=>save(b,file('png')))};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone))});
 if(document.fullscreenEnabled)mk(t('Full screen','Tam ekran'),()=>{const sec=$('ratingHistory');document.fullscreenElement?document.exitFullscreen():sec.requestFullscreen().then(()=>setTimeout(renderGraph,100))});
 document.addEventListener('fullscreenchange',()=>setTimeout(renderGraph,100));
 $('ranges').after(bar);
}
function renderGraph(){
 chartTools();
 const el=$('plot'),cutoff=Math.max(Math.floor((Date.parse(asOf)-epoch)/weekMs),points.at(-1)?.[0]||0);
 const bounds=historyWindow([points],cutoff,range),{start,end}=bounds||{start:cutoff,end:cutoff};
 const series=weeklySeries(historyData,start,end,true);graphInfo=null;$('tip').hidden=true;
 text('periodText',bounds?weekDate(start)+' — '+weekDate(end):'—');text('elo',points.length?(points.at(-1)[1]/10).toFixed(1)+' Elo':'—');
 $('ranges').replaceChildren();for(const n of [1,5,10,50]){const b=element('button',n===range?'active':'',n===50?t('All','Tümü'):n+t('Y',' yıl'));b.onclick=()=>{range=n;const url=new URL(location.href);url.searchParams.set('range',n);history.replaceState(null,'',url);renderGraph()};$('ranges').append(b)}
 const width=Math.max(300,el.getBoundingClientRect().width),height=230,L=42,R=14;el.setAttribute('viewBox','0 0 '+width+' '+height);el.setAttribute('aria-label',t('Weekly Elo. Use left and right arrows.','Haftalık Elo. Yön tuşlarıyla incele.'));
 if(!series.length){el.innerHTML='<text x="50%" y="50%" fill="white" text-anchor="middle">'+t('No ratings in this period','Bu dönemde puan kaydı yok')+'</text>';return}
 const vals=series.map(p=>p[1]/10),lo=Math.floor((Math.min(...vals)-3)/10)*10,hi=Math.ceil((Math.max(...vals)+3)/10)*10;
 const X=w=>L+(w-start)*(width-L-R)/Math.max(1,end-start),Y=v=>196-(v-lo)*175/(hi-lo);
 let svg='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);svg+='<text x="2" y="'+(y+3)+'">'+Math.round(v)+'</text><path d="M'+L+' '+y+'H'+(width-R)+'" stroke="#506a5d" stroke-dasharray="3 5"/>'}
 for(const w of historyTicks(start,end,4)){svg+='<text x="'+X(w)+'" y="222" text-anchor="'+(w===start?'start':w===end?'end':'middle')+'">'+historyTickLabel(weekDate(w),end-start)+'</text>'}
 let bands='';
 if(!national){let k=0;for(const e of coachEras()){if(e.end<start||e.start>end)continue;const x1=X(Math.max(start,e.start)),x2=X(Math.min(end,e.end+1)),wpx=x2-x1;k++;
  bands+='<rect x="'+x1+'" y="12" width="'+Math.max(1,wpx)+'" height="184" fill="'+(k%2?'#2a5547':'#21493d')+'" opacity=".85"><title>'+(coachName(e.slug)||e.slug).replace(/</g,'')+' · '+weekDate(e.start)+' — '+weekDate(e.end)+'</title></rect>';
  const nm=(coachName(e.slug)||'').split(' ').at(-1);if(wpx>nm.length*6.5+8)bands+='<text x="'+(x1+4)+'" y="24" fill="#d8c6a0" font-size="11" font-family="Source Sans 3, sans-serif">'+nm.replace(/</g,'')+'</text>';}}
 let prev=null,d='';for(const [w,v] of series){d+=(prev===null||w!==prev+1?'M'+X(w)+' '+Y(v/10):'H'+X(w)+'V'+Y(v/10));prev=w}
 el.innerHTML=bands+'<g fill="#c6d9cc" font-family="Source Sans 3, sans-serif" font-size="12">'+svg+'</g><path d="'+d+'" stroke="#e0c894" stroke-width="2.7" fill="none"/><circle cx="'+X(end)+'" cy="'+Y(series.at(-1)[1]/10)+'" r="3" fill="#e0c894"/><line id="marker" visibility="hidden" y1="12" y2="198" stroke="white" stroke-dasharray="3 3"/>';
 graphInfo={end,start,width,L,R,X,at:end,values:new Map(series)};
}
function inspect(w){const g=graphInfo;if(!g)return;w=Math.max(g.start,Math.min(g.end,w));g.at=w;const marker=$('marker');marker.setAttribute('visibility','visible');marker.setAttribute('x1',g.X(w));marker.setAttribute('x2',g.X(w));const era=national?null:coachEras().find(e=>w>=e.start&&w<=e.end);text('tip',t('Week of ','Hafta ')+weekDate(w)+' · '+(g.values.has(w)?(g.values.get(w)/10).toFixed(1)+' Elo':'—')+(era?' · '+(coachName(era.slug)||''):''));$('tip').hidden=false;$('tip').style.left=Math.max(0,Math.min(g.X(w),g.width-$('tip').offsetWidth))+'px'}
$('plot').onpointermove=e=>{const g=graphInfo;if(g)inspect(Math.round(g.start+(e.clientX-$('plot').getBoundingClientRect().left-g.L)*(g.end-g.start)/(g.width-g.L-g.R)))};
$('plot').onkeydown=e=>{if(graphInfo&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspect(graphInfo.at+(e.key==='ArrowLeft'?-1:1))}};
$('plot').onpointerleave=$('plot').onblur=()=>{$('tip').hidden=true;$('marker')?.setAttribute('visibility','hidden')};
$('favorite').onclick=()=>{if(stars.has(id))stars.delete(id);else stars.add(id);write(starKey,[...stars]);showStar()};
$('year').onchange=selectYear;for(const k of ['search','kind','result'])$(k).oninput=()=>{limit=25;renderMatches()};$('more').onclick=()=>{limit+=50;renderMatches()};
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(asOf)renderGraph()},150)});
(async()=>{if(!/^[a-f0-9]{16}$/.test(id||''))throw Error('Invalid ID');let catalog;
 [meta,catalog,historyData,allMatches,rates]=await Promise.all([get('meta.json'),get('history/'+mode+'/teams.json'),get('history/'+mode+'/'+id+'.json'),get('matches/'+mode+'/'+id+'.json'),get('draw-'+mode+'.json')]);
 try{
  const registry=await get('coach-data/index.json');
  if(registry.teams.includes(id)){
   const assigned=await get('coach-data/teams/'+id+'.json');
   matchCoaches=new Map(Object.entries(assigned).map(([i,slug])=>[allMatches[i],slug]));
  }
  coachCatalog=registry;
 }catch{coachCatalog=null}
 try{const changes=await get('coach-data/changes.json');coachChanges=(changes.teams[id]||[]).slice().sort((a,b)=>a[0].localeCompare(b[0]));coachChangeNames=changes.names||{}}catch{coachChanges=[]}
 opponentIds=new Set(catalog.map(r=>r[0]));
 team=catalog.find(r=>r[0]===id);if(!team)throw Error('No team');
 ({mergeProfileMatches}=await import('/profile-matches.mjs'));
 try{recentFixtures=(await get('/verified-results.json')).fixtures||[]}catch{}
 labels();
 $('year').replaceChildren(...meta[mode].slice().reverse().map(y=>new Option(y,y)));if(meta[mode].includes(q.get('year')))$('year').value=q.get('year');if(!national&&String($('year').value)===String(meta[mode].at(-1)))feedWait();refreshTeamFeed();await selectYear();if(mode==='clubs')loadPublishedForecasts();setInterval(()=>{if(!document.hidden)refreshTeamFeed()},5*60000)})().catch(()=>{text('teamName',t('Profile unavailable','Takım profili bulunamadı'));$('back').href='/';text('back','Ordinal XI')});

function renderStaff(){
 text('staffTitle',term('coaches'));text('staffNote',term('formula')+' '+term('coachImpactFormula'));
 const groups=new Map();let known=0;
const rowsAll=shownRows();
 for(const m of rowsAll){const slug=coachOf(m);if(!slug)continue;known++;
  if(!groups.has(slug))groups.set(slug,[]);groups.get(slug).push(m)}
 text('staffCoverage',term('coverage')+' · '+(coachCatalog?known+' / '+rowsAll.length+(rowsAll.length?' ('+Math.round(known/rowsAll.length*100)+'%)':''):'—'));
 // Two views (review Dec 2026: Şenol Güneş's spells at one club were one row): the career total per coach, or
 // each spell apart. A spell ends when another coach's match comes in between, or after 180 days with no match
 // of the club whose coach is known.
 let view=$('staffView');
 if(!view){view=element('div','staffView','');view.id='staffView';view.setAttribute('role','group');
  for(const [k,en,tr] of [['career','Career total','Kariyer toplamı'],['spells','Recorded match periods','Kayıtlı maç dönemleri']]){const b=element('button','',t(en,tr));b.type='button';b.dataset.view=k;b.onclick=()=>{staffView=k;renderStaff()};view.append(b)}
  $('staffCoverage').after(view)}
 for(const b of view.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.view===staffView));
 let vn=$('staffViewNote');if(!vn){vn=element('p','staffViewNote','');vn.id='staffViewNote';view.after(vn)}
 vn.hidden=staffView!=='spells';vn.textContent=t('Periods drawn from the matches with a recorded coach, not official appointment dates. A stand-in for up to 5 matches within 60 days is listed as interim and does not split the head coach\'s period; a period ends after 180 days without a match.','Dönemler resmî görev tarihlerinden değil, hocası kayıtlı maçlardan çıkarılır. 60 gün içinde en fazla 5 maçlık bir vekâlet "geçici" diye ayrı gösterilir ve asıl hocanın dönemini bölmez; 180 gün maç olmazsa dönem biter.');
 if(staffView==='spells'){groups.clear();
  // Recorded match periods (review Dec 2026: a few matches under a stand-in split Sergen Yalçın's tenure in four).
  // Runs of one coach's consecutive matches; a run of at most 5 matches within 60 days between two runs of the
  // same coach is a stand-in: it is listed as interim and does not split that coach's period. A period also
  // ends after 180 days without a match of the club whose coach is known.
  const asc=[...rowsAll].sort((a,b)=>a[0].localeCompare(b[0])).map(m=>[m,coachOf(m)]).filter(x=>x[1]);const DAY=864e5;let runs=[];
  for(const [m,slug] of asc){const r=runs.at(-1);if(r&&r.slug===slug&&Date.parse(m[0])-Date.parse(r.games.at(-1)[0])<=180*DAY)r.games.push(m);else runs.push({slug,games:[m]})}
  for(let changed=true;changed;){changed=false;
   for(let i=1;i<runs.length-1;i++){const a=runs[i-1],b=runs[i],c=runs[i+1];
    if(a.slug===c.slug&&b.slug!==a.slug&&b.games.length<=5&&Date.parse(b.games.at(-1)[0])-Date.parse(b.games[0][0])<=60*DAY&&Date.parse(c.games[0][0])-Date.parse(a.games.at(-1)[0])<=120*DAY){
     b.interim=true;a.games.push(...c.games);a.standIns=(a.standIns||0)+b.games.length+(c.standIns||0);runs.splice(i+1,1);changed=true;break}}}
  const n=new Map();
  for(const r of runs){if(r.interim){const key=r.slug+'#i'+r.games[0][0];groups.set(key,Object.assign(r.games,{interim:true}));continue}
   const k=(n.get(r.slug)||0)+1;n.set(r.slug,k);groups.set(r.slug+'#'+k,Object.assign(r.games,{standIns:r.standIns||0}))}
  for(const [key,g] of groups){if(g.interim)continue;const [slug,k]=key.split('#');if(n.get(slug)>=2)g.spell=+k}}
 const head=document.createElement('tr');for(const label of [term('coach'),term('observed'),...statsLabels()])head.append(element('th','',label));
 $('staffHead').replaceChildren(head);$('staffBody').replaceChildren();
 for(const [slug,games] of [...groups].sort((a,b)=>b[1].at(-1)[0].localeCompare(a[1].at(-1)[0]))){
  const base=slug.split('#')[0],row=$('staffBody').insertRow(),c0=row.insertCell();c0.append(coachPage(coachName(base)||base,base,id));
  if(games.spell)c0.append(element('small','spellTag',' · '+t(ordinalEn(games.spell)+' period',games.spell+'. dönem')));if(games.interim)c0.append(element('small','spellTag',' · '+t('interim','geçici')));if(games.standIns)c0.append(element('small','spellTag',' · '+t(games.standIns+' matches under a stand-in inside this period','bu dönem içinde '+games.standIns+' maçta yerine başkası')));
  const stats=coachStats(games,rates);for(const v of [games[0][0]+' — '+games.at(-1)[0],...statsValues(stats)])row.insertCell().textContent=v;markStats(row,stats);
  // Phones (review Dec 2026: 35 coaches as long cards): matches, points per match, points above expected and
  // coach impact first; the rest opens with a tap on the card.
  {const pts=games.reduce((a,m)=>a+(m[4]>m[5]?3:m[4]===m[5]?1:0),0),c=row.insertCell();c.className='ppg';c.dataset.label=t('Points per match','Maç başına puan');c.textContent=games.length?(pts/games.length).toLocaleString(atlasLocale,{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
   row.classList.add('staffCard');row.onclick=e=>{if(e.target.closest('a'))return;row.classList.toggle('open')}}
 }
 sortTableBody($('staffBody'),[1,1,...statsLabels().map(()=>-1)]);
 // Phones: the five most recent coaches, the rest on request.
 const body=$('staffBody'),phone=matchMedia('(max-width:740px)').matches;let more=$('staffMore');
 if(phone&&body.rows.length>5&&!staffAll){[...body.rows].slice(5).forEach(r=>r.hidden=true);if(!more){more=element('button','moreButton',t('Show all coaches','Tüm hocaları göster'));more.id='staffMore';more.onclick=()=>{staffAll=true;renderStaff()};body.closest('.scrollTable').after(more)}more.hidden=false}else if(more)more.hidden=true;
}
let staffAll=false,staffView='career';
const ordinalEn=n=>n+(n%10===1&&n%100!==11?'st':n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th');

// Estimates published before kickoff (forecast log, since 20 Dec 2026): shown as they were, next to
// the current model's recalculation. Keyed by date and opponent archive id.
let published=new Map();
async function loadPublishedForecasts(){
 try{const r=await fetch('/api/db/forecasts/'+id);if(!r.ok)return;const d=await r.json();
  published=new Map(d.forecasts.map(f=>{const home=f.hk===id;return [f.day+'|'+(home?f.ak:f.hk),{p:home?[f.ph,f.pd,f.pa]:[f.pa,f.pd,f.ph],model:f.model,at:f.at,ok:!f.ko||Date.parse(f.at)<=f.ko}]}));
  if(published.size&&matches)renderMatches();}catch{}
}
// First load (review Dec 2026): the archive's figures (last match, Son 10, form chips) were drawn and then
// replaced by the live ones a moment later. In the current year the figures that the live feed changes stay
// hidden, with their space kept, until the feed answers; if it does not within 8 s, they show with the date
// of the data they come from.
let waitingFeed=false,feedTimer=null,feedPending=false,feedFailed=false;
function feedWait(){waitingFeed=true;document.body.classList.add('feedWait');feedTimer=setTimeout(()=>feedDone(true),8000)}
function feedDone(failed){
 if(!waitingFeed)return;waitingFeed=false;clearTimeout(feedTimer);
 // the snapshot's later rows (title odds, all-time high) come from further files: reveal when they are in, 2 s at most
 Promise.race([Promise.resolve(snapPromise).catch(()=>{}),new Promise(r=>setTimeout(r,2000))]).then(()=>document.body.classList.remove('feedWait'));
 if(failed&&!feedState?.live&&!$('feedNote')&&asOf){const n=element('p','feedNote',t('Live data unavailable: figures as of ','Canlı veri alınamadı: rakamlar şu tarihe göre: ')+new Date(asOf).toLocaleDateString(atlasLocale,{day:'numeric',month:'long',year:'numeric'})+'.');n.id='feedNote';$('snapshot').before(n)}
}
async function refreshTeamFeed(){
 try{
  const response=await fetch('/api/fixtures/team/'+mode+'/'+id);
  if(!response.ok)throw Error('Feed unavailable');
  feedState=await response.json();recentFixtures=feedState.fixtures||recentFixtures;
  const live=feedState.live;
  if(live&&!liveAppended&&historyData?.length){const w=Math.floor((Date.parse(live.through)-epoch)/weekMs);if(w>historyData.at(-1)[0]){historyData.push([w,Math.round(live.elo*10)]);liveAppended=true;liveWeek=w;}}
  if(matches){if(live&&latestYear()){points=historyData.filter(([w])=>w<=Math.floor((Date.parse(asOf)-epoch)/weekMs)||latestYear());renderGraph();renderSummary();}renderMatches();renderStaff();document.getElementById('feedNote')?.remove();feedDone(false)}
  else feedPending=true;
 }catch{feedState={error:'unavailable'};if(matches){renderMatches();feedDone(true)}else{feedPending=true;feedFailed=true}}
}

// Three letters for an opponent on the phone chips (review Dec 2026): the first distinctive word, so Bayer
// Leverkusen is LEV and Gaziantep FK is GAZ, in the page language's capitals (RİZ in Turkish).
function oppCode(name){const skip=/^(fc|afc|cf|ac|as|ss|sc|sk|fk|bk|if|ik|cd|ud|rc|rcd|sd|sv|vfb|vfl|tsg|bsc|real|club|sporting|atletico|athletic|bayer|borussia|olympique|stade|racing|union|inter|dynamo|dinamo|1\.)$/i;
 const w=String(name).replace(/[.'’]/g,' ').split(/\s+/).filter(Boolean),k=w.find(x=>!skip.test(x)&&x.length>2)||w[0]||'';return k.slice(0,3).toLocaleUpperCase(atlasLocale==='tr'?'tr-TR':atlasLocale)}
// Share: the phone's share sheet with the club card (drawn at deploy), else download the card.
function shareButton(){
 if(national||document.getElementById('shareCard'))return;
 const card='/cards/clubs/'+id+'.png',b=document.createElement('button');b.id='shareCard';b.type='button';b.className='shareCard';
 b.title=t('Share this club','Bu kulübü paylaş');b.setAttribute('aria-label',b.title);b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3" stroke="currentColor" stroke-width="1.8"/></svg>';
 b.onclick=async()=>{
  if(window.__oxiShareStory)return window.__oxiShareStory();
  const url=location.origin+'/team/?type=clubs&id='+id,title=$('teamName').textContent;
  try{
   const blob=await (await fetch(card)).blob(),file=new File([blob],title.replace(/[^\p{L}\p{N}]+/gu,'-')+'-ordinal-xi.png',{type:'image/png'});
   if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title,url});return;}
   if(navigator.share){await navigator.share({title,url});return;}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch(e){if(e?.name!=='AbortError')window.open(card,'_blank');}
 };
 document.querySelector('.intro .year').after(b);
}

// Clubs the source archive spelled as one (split from mid-2016 with provider fixtures; see Method).
function splitNote(){
 const notes={
  'b566ef8bf1e1f8ed':t('Before June 2016 the source archive records Guadalajara and Atlas under one name, so earlier matches here include Atlas games.','Haziran 2016 öncesinde kaynak arşiv Guadalajara ile Atlas\'ı tek isimle kaydediyor; buradaki önceki maçlar Atlas maçlarını da içerir.'),
  'f9426e08b8575b9e':t('Before June 2016 the source archive records Tigres and Pumas UNAM under one name, so earlier matches here include Pumas games.','Haziran 2016 öncesinde kaynak arşiv Tigres ile Pumas UNAM\'ı tek isimle kaydediyor; buradaki önceki maçlar Pumas maçlarını da içerir.'),
  'ea3a4a714ba55e0e':t('Atlas has its own record from June 2016; earlier games sit with Guadalajara in the source archive.','Atlas\'ın ayrı kaydı Haziran 2016\'da başlar; önceki maçlar kaynak arşivde Guadalajara ile birlikte.'),
  '53dc52f3c081cb09':t('Pumas UNAM has its own record from June 2016; earlier games sit with Tigres in the source archive.','Pumas UNAM\'ın ayrı kaydı Haziran 2016\'da başlar; önceki maçlar kaynak arşivde Tigres ile birlikte.')};
 if(national||!notes[id]||document.getElementById('splitNote'))return;
 const p=document.createElement('p');p.id='splitNote';p.className='splitNote';p.textContent=notes[id];
 $('teamName').parentElement.append(p);
}


// 1080×1350 card in the site's colours: club, the record line, Elo and Ordinal Index.
async function shareCard({name,kick,elo,pc,date}){
 const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d'),serif=getComputedStyle(document.querySelector('h1')).fontFamily,sans=getComputedStyle(document.body).fontFamily;
 try{await document.fonts.ready}catch{}
 g.fillStyle='#173b32';g.fillRect(0,0,1080,1350);g.strokeStyle='#d8c6a0';g.lineWidth=3;g.strokeRect(48,48,984,1254);
 g.fillStyle='#d8c6a0';g.textAlign='center';g.font='600 34px '+sans;g.fillText('ORDINAL XI',540,150);
 const fit=(txt,size,font,maxW)=>{let s=size;do{g.font=font.replace('{s}',s);s-=4}while(g.measureText(txt).width>maxW&&s>30);return g.font};
 g.fillStyle='#ffffff';g.font=fit(name.toUpperCase(),110,'600 {s}px '+serif,900);g.fillText(name.toUpperCase(),540,430);
 g.fillStyle='#d8c6a0';g.font=fit(kick.toUpperCase(),48,'500 {s}px '+sans,900);g.fillText(kick.toUpperCase(),540,520);
 g.fillStyle='#ffffff';g.font='600 150px '+serif;g.fillText(elo.toFixed(1),540,780);g.font='500 36px '+sans;g.fillStyle='#d8c6a0';g.fillText('ELO',540,840);
 g.fillStyle='#ffffff';g.font='600 110px '+serif;g.fillText(pc.toFixed(1),540,1020);g.font='500 36px '+sans;g.fillStyle='#d8c6a0';g.fillText('ORDINAL INDEX',540,1075);
 g.font='400 28px '+sans;g.fillText('ordinalxi.com'+(date?' · '+date:''),540,1230);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));const file=new File([blob],name.replace(/[^\p{L}\p{N}]+/gu,'-')+'-ordinal-xi.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file],title:name,text:kick+' · ordinalxi.com'});return}catch{}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
