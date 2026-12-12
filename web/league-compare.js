'use strict';
languageControl();
const get=id=>document.getElementById(id);
const tableBody=get('rows'),yearSelect=get('year'),status=get('status');
const title=term('leaguesCompare');
get('heading').textContent=title;
document.title=title+' | Ordinal XI';
get('yearText').textContent=term('period');
get('method').textContent=term('leagueMethod');
get('nav').append(archiveLink(atlasTranslate('Clubs','Kulüpler'),'/?lang='+atlasLocale),archiveLink(term('cups'),'/cups/?lang='+atlasLocale));

const head=get('head');
for(const label of ['#',atlasTranslate('League','Lig'),term('avgElo'),term('powerTeams'),term('latestResult')]){
 const cell=document.createElement('th');
 cell.scope='col';
 cell.textContent=label;
 head.append(cell);
}
const sort={col:2,dir:-1};
let rows=[], revision=0;
function render(){
 orderByColumn(rows,sort,(row,i)=>[row.rank,leagues[row.code],row.average,row.teams,row.last][i]);
 tableBody.replaceChildren();
 for(const {rank,code,average,teams,last} of rows){
  const row=tableBody.insertRow();
  row.insertCell().textContent=rank;
  const query=new URLSearchParams({year:yearSelect.value,lang:atlasLocale});
  row.insertCell().append(archiveLink(leagues[code],'/leagues/'+code+'/?'+query));
  row.insertCell().textContent=metricNumber(average,1,false);
  row.insertCell().textContent=teams;
  row.insertCell().textContent=last;
 }
}
sortHeaders(head,sort,[1,1,-1,-1,-1],render);
async function read(path){
 const response=await fetch(path);
 if(!response.ok)throw new Error(path);
 return response.json();
}
async function load(){
 const ticket=++revision,year=yearSelect.value;
 try{
  const snapshot=await read('/clubs-'+year+'.json');
  if(ticket!==revision)return;
  rows=Object.keys(leagues).flatMap(code=>{
   const last=snapshot.latestResults?.[code]?.at(-1)?.[0];
   if(!last?.startsWith(year))return [];
   const teams=leagueRows(snapshot,code);
   if(!teams.length)return [];
   const average=teams.reduce((total,team)=>total+team[2],0)/teams.length;
   return [{code,average,teams:teams.length,last}];
  }).sort((a,b)=>b.average-a.average||leagues[a.code].localeCompare(leagues[b.code],atlasLocale));
  rows.forEach((row,i)=>{row.rank=i+1});
  status.textContent=snapshot.date;
  render();
  const url=new URL(location.href);
  url.searchParams.set('year',year);
  history.replaceState(null,'',url);
 }catch{
  if(ticket!==revision)return;
  rows=[];render();
  status.textContent=term('eloUnavailable');
 }
}
read('/meta.json').then(meta=>{
 const years=meta.clubs.slice().reverse(), requested=new URLSearchParams(location.search).get('year');
 yearSelect.replaceChildren(...years.map(year=>new Option(year,year)));
 if(years.includes(requested))yearSelect.value=requested;
 yearSelect.onchange=load;
 return load();
}).catch(()=>{status.textContent=term('eloUnavailable')});
