// Share previews: Open Graph / Twitter tags for the home page and club pages, pointing at the
// cards drawn at deploy time (tools/build_cards.py -> /cards/). Only HTML pages are rewritten.
import clubs from './ratings.mjs';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
let byId=null;
const rank=()=>{if(byId)return byId;byId=new Map();const rows=[...clubs.rows].sort((a,b)=>b[2]-a[2]),seen={};
 rows.forEach((r,i)=>{seen[r[1]]=(seen[r[1]]||0)+1;byId.set(r[6],{name:r[0],country:r[1],elo:r[2],world:i+1,local:seen[r[1]]});});return byId;};
const country=c=>c.replace(/-/g,' ').replace(/\b\w/g,x=>x.toUpperCase());
export function shareTags(url){
 const origin=url.origin;let title='Ordinal XI | Football ratings & history',desc='Elo ratings for every club and national team since 1976, live after every match.',image=origin+'/cards/home.png';
 if(url.pathname==='/team/'&&url.searchParams.get('type')!=='nations'){
  const t=rank().get(url.searchParams.get('id')||'');if(!t)return null;
  // Numbers live on the card (redrawn daily from the live Elo); the text stays true between redraws.
  title=t.name+' | Ordinal XI';desc=t.name+' ('+country(t.country)+'): Elo rating, world and league rank, rating history, form, coaches and results.';
  image=origin+'/cards/clubs/'+url.searchParams.get('id')+'.png';
 }else return null; // the home page and the readable team pages carry their own tags (tools/build_seo.py)
 return [['og:type','website'],['og:site_name','Ordinal XI'],['og:title',title],['og:description',desc],['og:image',image],['og:image:width','1200'],['og:image:height','630'],['og:url',url.href]]
  .map(([k,v])=>'<meta property="'+k+'" content="'+esc(v)+'">').join('')
  +'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+esc(image)+'"><meta name="description" content="'+esc(desc)+'">';
}
export function withShareCard(request,response,env){
 if(request.method!=='GET'||!(response.headers.get('content-type')||'').includes('text/html'))return response;
 const tags=shareTags(new URL(request.url));if(!tags)return response;
 return new HTMLRewriter().on('head',{element(e){e.append(tags,{html:true});}}).transform(response);
}
