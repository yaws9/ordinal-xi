import ratings from './ratings.mjs';
const countries={39:'england',140:'spain',135:'italy',78:'germany',61:'france',203:'turkey',88:'netherlands',94:'portugal',144:'belgium',40:'england',204:'turkey'};
const cups=new Set([2,3,848,13]);
const aliases={'Lask Linz':'LASK','LASK Linz':'LASK','Fiorentina':'Acf Fiorentina','Sassuolo':'Sassuolo Calcio','Bayern Munich':'Bayern München','Paris Saint Germain':'PSG','Paris Saint-Germain':'PSG','Atletico Madrid':'Atlético Madrid','Athletic Club':'Athletic Bilbao','Real Sociedad':'Real Sociedad','Fenerbahce':'Fenerbahçe','Besiktas':'Beşiktaş','Manchester City':'Manchester City','Sporting CP':'Sporting CP'};
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\b(fc|afc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
// Only these competitions can ever receive a pre-match estimate; callers use this to skip storage lookups.
export const predictable=m=>m.league.id in countries||cups.has(m.league.id);
// Rating tables are immutable module data: build a normalised-name index once per table.
const indexes=new WeakMap();
function nameIndex(data){let i=indexes.get(data);if(!i){i=new Map();for(const r of data.rows){const k=normalize(r[0]);if(!i.has(k))i.set(k,[]);i.get(k).push(r);}indexes.set(data,i);}return i;}
export function prediction(m,now,data=ratings){
 if(m.status!=='NS'||Date.parse(m.date)<=now||Date.parse(data.date+'T23:59:59Z')>=Date.parse(m.date)||now-Date.parse(data.date)>30*86400000)return null;
 const country=countries[m.league.id];if(!country&&!cups.has(m.league.id))return null;
 const index=nameIndex(data),lookup=name=>(index.get(normalize(aliases[name]||name))||[]).filter(r=>!country||r[1]===country);
 const h=lookup(m.home.name),a=lookup(m.away.name);if(h.length!==1||a.length!==1||h[0][6]===a[0][6])return null;
 const homeAdvantage=cups.has(m.league.id)?0:h[0][5];
 const expected=1/(1+10**(-(h[0][2]-a[0][2]+homeAdvantage)/400));
 return {expectedHome:expected,drawRate:data.drawRate,homeElo:h[0][2],awayElo:a[0][2],homeId:h[0][6],awayId:a[0][6],homeAdvantage,ratingDate:data.date,capturedAt:new Date(now).toISOString(),model:'ordinal-xi-archive-v1'};
}
