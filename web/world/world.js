'use strict';
// World football pages: directory + search (/world/), league (/world/league/?id=), team (/world/team/?id=).
languageControl();
const tr=(en,t)=>atlasTranslate(en,t),$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const LIVE=new Set(['1H','HT','2H','ET','BT','P','LIVE','INT','SUSP']),DONE=new Set(['FT','AET','PEN','AWD','WO']);
const lang=atlasLocale==='en'?'':'?lang='+atlasLocale,worldLink=(path,params='')=>path+(params?'?'+params:'')+(atlasLocale==='en'?'':(params?'&':'?')+'lang='+atlasLocale);
const teamUrl=id=>worldLink('/world/team/','id='+id),leagueUrl=id=>worldLink('/world/league/','id='+id);
function logo(src){if(!src)return null;const i=node('img',null,'world-logo');i.src=src;i.alt='';i.loading='lazy';i.width=24;i.height=24;i.referrerPolicy='no-referrer';return i}
function link(text,href,img){const a=node('a');a.href=href;if(img)a.append(img);a.append(node('span',text));return a}
const fmt=(d,o)=>new Intl.DateTimeFormat(atlasLocale,o).format(new Date(d));
async function api(path){const r=await fetch(path);if(!r.ok)throw Object.assign(new Error(r.status),{status:r.status});return r.json()}
function nav(){
 // Elements of the static header and footer may have been replaced by the shared ones (build, global.js).
 if($('nav'))$('nav').append(link(tr('Clubs','Kulüpler'),'/'+lang),link(tr('National teams','Millî takımlar'),'/nations/'+lang),link(tr('World football','Dünya futbolu'),'/world/'+lang),link(tr('Live','Canlı'),'/live/'+lang));
 $('nav')?.children[2]?.classList.add('current');
 let credit=$('credit');if(!credit){credit=node('p','','world-meta');credit.id='credit';document.querySelector('main')?.append(credit)}
 credit.textContent=tr('Fixtures, teams and coaches: API-Football. Collected automatically since December 2026 and extended backwards day by day.','Maç, takım ve hoca verisi: API-Football. Aralık 2026’dan beri otomatik toplanıyor ve geriye doğru her gün genişliyor.');
}
// A fixture row reused on league and team pages.
function row(m,{showLeague=false,team=null}={}){
 const r=node('div','','live-row'),live=LIVE.has(m.status);
 const when=live?(m.elapsed==null?m.status:m.elapsed+'′'):m.status==='NS'||m.status==='TBD'?fmt(m.date,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):fmt(m.date,{day:'numeric',month:'short',year:'2-digit'});
 const side=(t,cls)=>{const s=node('span','',cls);const a=link(t.name,teamUrl(t.id));if(team===t.id)a.style.fontWeight='700';s.append(a);return s};
 r.append(node('span',when,'match-status'+(live?' is-live':'')),side(m.home,'home'),node('strong',(m.goals.home??'–')+' : '+(m.goals.away??'–'),'score'),side(m.away,'away'));
 const extra=[];
 if(!live&&!DONE.has(m.status)&&m.status!=='NS'&&m.status!=='TBD')extra.push(m.status);
 if(m.score?.penalty?.home!=null)extra.push(tr('Pens','Pen.')+' '+m.score.penalty.home+':'+m.score.penalty.away);
 if(showLeague)extra.push(m.league.country+' · '+m.league.name);
 if(m.venue)extra.push(m.venue+(m.city?', '+m.city:''));
 if(extra.length){const meta=node('small','','meta');if(showLeague){meta.textContent='';meta.append(link(extra.join(' · '),leagueUrl(m.league.id)))}else meta.textContent=extra.join(' · ');r.append(meta)}
 return r;
}
async function directory(){
 document.title=tr('World football','Dünya futbolu')+' · Ordinal XI';
 $('scope').textContent=tr('Every league, team and match the feed has seen','Kaynağın gördüğü bütün lig, takım ve maçlar');$('headline').textContent=tr('World football','Dünya futbolu');
 $('searchLabel').textContent=tr('Find a team or league','Takım veya lig ara');$('q').placeholder=tr('e.g. Galatasaray, J1 League, Boca','örn. Galatasaray, J1 League, Boca');
 $('dirTitle').textContent=tr('Leagues by country','Ülkelere göre ligler');$('filter').placeholder=tr('Filter countries or leagues','Ülke veya lig süz');$('filter').setAttribute('aria-label',$('filter').placeholder);
 let timer;$('q').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(search,220)});
 async function search(){
  const v=$('q').value.trim();$('results').replaceChildren();if(v.length<2)return;
  try{const {results}=await api('/api/db/search?q='+encodeURIComponent(v));
   if(!results.length)$('results').append(node('p',tr('No matches yet. The database grows every day.','Henüz sonuç yok. Veritabanı her gün büyüyor.')));
   for(const h of results){const a=link(h.name,h.kind==='team'?teamUrl(h.id):leagueUrl(h.id));a.append(node('small',(h.kind==='team'?tr('Team','Takım'):tr('League','Lig'))+(h.country?' · '+h.country:'')));$('results').append(a)}
  }catch{$('results').append(node('p',tr('Search is unavailable right now.','Arama şu anda kullanılamıyor.')))}
 }
 try{
  const s=await api('/api/db/status');
  if(s.counts){const n=v=>new Intl.NumberFormat(atlasLocale).format(v||0);
   $('stats').textContent=tr('In the database: ','Veritabanında: ')+n(s.counts.fixtures)+' '+tr('matches','maç')+' · '+n(s.counts.teams)+' '+tr('teams','takım')+' · '+n(s.counts.leagues)+' '+tr('leagues','lig')+
    (s.history?.last?' · '+tr('history reaches back to ','geçmiş şu tarihe kadar uzanıyor: ')+fmt(s.history.last,{dateStyle:'medium'}):'')+(s.history?.blocked?' ('+tr('older seasons need a higher API plan','daha eski sezonlar için daha üst API planı gerekiyor')+')':'');}
 }catch{}
 let leagues=[];
 try{leagues=(await api('/api/db/leagues')).leagues||[]}catch{}
 function draw(){
  const f=$('filter').value.trim().toLocaleLowerCase(atlasLocale),box=$('directory');box.replaceChildren();
  const groups=new Map();for(const l of leagues){if(f&&!(l.name+' '+(l.country||'')).toLocaleLowerCase(atlasLocale).includes(f))continue;const c=l.country||tr('International','Uluslararası');if(!groups.has(c))groups.set(c,[]);groups.get(c).push(l)}
  for(const [country,list] of [...groups].sort((a,b)=>a[0].localeCompare(b[0],atlasLocale))){
   const d=node('details','','world-country');if(f)d.open=true;const s=node('summary');if(list[0].flag)s.append(logo(list[0].flag));s.append(node('span',country),node('small',countText(list.length,tr('leagues','lig'))));
   const inner=node('div');for(const l of list)inner.append(link(l.name,leagueUrl(l.id),logo(l.logo)));d.append(s,inner);box.append(d);
  }
  if(!box.children.length)box.append(node('p',leagues.length?tr('Nothing matches this filter.','Bu süzgece uyan bir şey yok.'):tr('The directory fills as matches are collected.','Maçlar toplandıkça liste dolacak.')));
 }
 $('filter').addEventListener('input',draw);draw();
}
// Leagues and clubs in the Elo archive have one standard page; the world pages are for the rest (review Dec 2026).
const langQ=()=>(typeof atlasLocale!=='undefined'&&atlasLocale!=='en')?'?lang='+atlasLocale:'';
async function leaguePage(){
 const id=q.get('id');let data;
 {const lg=typeof PROVIDER_LEAGUE!=='undefined'&&PROVIDER_LEAGUE[id];if(lg&&typeof SEARCH_LEAGUES!=='undefined'&&SEARCH_LEAGUES.includes(lg)&&!q.has('world')){location.replace('/leagues/'+lg+'/'+langQ());return}}
 try{data=await api('/api/db/league/'+encodeURIComponent(id)+(q.get('season')?'?season='+encodeURIComponent(q.get('season')):''))}
 catch(e){unavailable(e.status===404?tr('League not found','Lig bulunamadı'):tr('League unavailable','Lig yüklenemedi'));return}
 const l=data.league;document.title=l.name+' · Ordinal XI';$('headline').textContent=l.name;$('scope').textContent=(l.country||'')+' · '+tr('World football','Dünya futbolu');
 if(l.logo){$('logo').src=l.logo;$('logo').hidden=false}
 $('seasonLabel').textContent=tr('Season','Sezon');$('season').replaceChildren(...data.seasons.map(s=>new Option(s+(String(s).length===4?'/'+String(s+1).slice(2):''),s)));$('season').value=data.season;
 $('season').onchange=()=>{const u=new URL(location.href);u.searchParams.set('season',$('season').value);location.href=u};
 $('tableTitle').textContent=tr('Table from collected results','Toplanan sonuçlardan puan durumu');
 $('tableNote').textContent=tr('Calculated from the finished matches in the database: 3 points for a win. Group or split stages are combined; official tables may differ until the season is fully collected.','Veritabanındaki biten maçlardan hesaplanır: galibiyet 3 puan. Grup veya bölünmüş aşamalar birleştirilir; sezon tamamen toplanana kadar resmî tablodan farklı olabilir.');
 const t=$('table');t.replaceChildren();
 if(data.table.length){
  const h=node('tr');for(const c of ['#',tr('Team','Takım'),tr('P','O'),tr('W','G'),tr('D','B'),tr('L','M'),tr('GD','Av.'),tr('Pts','P'),tr('Form','Form')])h.append(node('th',c));const th=node('thead');th.append(h);t.append(th);const b=node('tbody');t.append(b);
  data.table.forEach((r,i)=>{const tr_=node('tr');const name=node('td');name.append(link(r.team.name,teamUrl(r.team.id),logo(r.team.logo)));const form=node('td');const fs=node('span','','form');for(const x of r.form)fs.append(node('b',x==='W'?tr('W','G'):x==='D'?tr('D','B'):tr('L','M'),x));form.append(fs);
   tr_.append(node('td',i+1),name,node('td',r.played),node('td',r.won),node('td',r.drawn),node('td',r.lost),node('td',(r.diff>0?'+':'')+r.diff),node('td',r.points));tr_.lastChild.style.fontWeight='700';tr_.append(form);b.append(tr_)});
 }else $('tableBox').hidden=true;
 $('fixturesTitle').textContent=tr('Matches','Maçlar');const box=$('fixtures');let round=null;
 const list=[...data.fixtures].sort((a,b)=>a.date.localeCompare(b.date)),upcomingFirst=list.findIndex(m=>!DONE.has(m.status));
 for(const m of list){if(m.round!==round){round=m.round;box.append(node('h3',round||'',' world-round'))}box.append(row(m))}
 if(!list.length)box.append(node('p',tr('No matches collected for this season yet.','Bu sezon için henüz maç toplanmadı.')));
 // Open at the next unplayed round.
 if(upcomingFirst>0)requestAnimationFrame(()=>box.querySelectorAll('.live-row')[upcomingFirst]?.scrollIntoView({block:'center'}));
}
async function teamPage(){
 const id=q.get('id');let data;
 try{data=await api('/api/db/team/'+encodeURIComponent(id))}
 catch(e){unavailable(e.status===404?tr('Team not found','Takım bulunamadı'):tr('Team unavailable','Takım yüklenemedi'));return}
 if(data.eloId&&!q.has('world')){const slugs=await loadClubSlugs();if(slugs[data.eloId]){location.replace('/teams/'+slugs[data.eloId]+'/'+langQ());return}}
 const t=data.team;document.title=t.name+' · Ordinal XI';$('headline').textContent=t.name;$('scope').textContent=(t.country||tr('International','Uluslararası'))+' · '+tr('World football','Dünya futbolu');
 if(t.logo){$('logo').src=t.logo;$('logo').hidden=false}
 $('coachTitle').textContent=tr('Coaches','Teknik direktörler');
 const cb=$('coaches');
 for(const c of data.coaches){const d=node('div','','coach'+(c.current?' current':''));const img=node('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';if(c.photo)img.src=c.photo;
  const info=node('div');info.append(node('strong',c.name),node('span',[c.nationality,(c.start?fmt(c.start,{year:'numeric',month:'short'}):'?')+' – '+(c.current?tr('present','günümüz'):c.end?(c.endInferred?'~':'')+fmt(c.end,{year:'numeric',month:'short'}):tr('end date unknown','bitiş tarihi bilinmiyor'))+(c.endInferred?' '+tr('(end estimated from the next coach)','(bitiş bir sonraki hocadan tahmin)'):'')].filter(Boolean).join(' · ')));d.append(img,info);cb.append(d)}
 if(!data.coaches.length)cb.append(node('p',data.coachCheckedAt?tr('The source lists no coach for this team.','Kaynak bu takım için hoca kaydı vermiyor.'):tr('Coach records are collected for the major competitions first; this team is not covered yet.','Teknik direktör kayıtları önce büyük turnuvalar için toplanıyor; bu takım henüz kapsamda değil.'),'world-meta'));
 $('nextTitle').textContent=tr('Upcoming','Yaklaşan maçlar');$('recentTitle').textContent=tr('Results','Sonuçlar');
 for(const m of data.upcoming)$('upcoming').append(row(m,{showLeague:true,team:t.id}));
 if(!data.upcoming.length)$('upcoming').append(node('p',tr('No scheduled matches collected yet.','Henüz toplanmış planlı maç yok.'),'world-meta'));
 const done=data.recent.filter(m=>DONE.has(m.status)||LIVE.has(m.status));let w=0,d=0,l=0;
 for(const m of done.filter(m=>DONE.has(m.status))){const home=m.home.id===t.id,f=home?m.goals.home:m.goals.away,a=home?m.goals.away:m.goals.home;if(f>a)w++;else if(f===a)d++;else l++}
 $('record').textContent=done.length?tr('Collected record: ','Toplanan karne: ')+w+tr('W ','G ')+d+tr('D ','B ')+l+tr('L','M'):'';
 for(const m of data.recent)$('recent').append(row(m,{showLeague:true,team:t.id}));
 if(!data.recent.length)$('recent').append(node('p',tr('No results collected yet.','Henüz sonuç toplanmadı.'),'world-meta'));
}
nav();
const page=location.pathname.replace(/\/+$/,'/');
(page.endsWith('/world/league/')?leaguePage:page.endsWith('/world/team/')?teamPage:directory)().catch(()=>unavailable(tr('Unavailable','Yüklenemedi')));
// A page that cannot load says so, with a retry and another way in (review Dec 2026: empty pages).
function unavailable(title){$('headline').textContent=title;const p=node('p','','worldError');
 p.append(tr('This page could not load. ','Bu sayfa yüklenemedi. '));const r=node('button',tr('Try again','Tekrar dene'));r.type='button';r.onclick=()=>location.reload();
 const a=node('a',tr('Search clubs and leagues','Kulüp ve lig ara'));a.href='#';a.onclick=e=>{e.preventDefault();if(typeof openSearch==='function')openSearch()};
 p.append(r,' · ',a);document.querySelector('main').append(p)}
