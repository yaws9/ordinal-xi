// ordinalxi.com front door. The site runs as the ordinal-xi Worker on another Cloudflare account
// (R2, D1, cron); until the domain moves there, this forwards every request unchanged.
const ORIGIN='https://ordinal-xi.yaws99.workers.dev';
export default {async fetch(request){
 const url=new URL(request.url);
 if(url.hostname==='www.ordinalxi.com'){url.hostname='ordinalxi.com';return Response.redirect(url.toString(),301);}
 const target=new URL(url.pathname+url.search,ORIGIN);
 const headers=new Headers(request.headers);headers.set('x-forwarded-host',url.hostname);
 // Static files (everything but /api, the home page and club pages) are cached at the edge for 5 minutes.
 const dynamic=url.pathname.startsWith('/api/')||url.pathname==='/'||url.pathname.startsWith('/team/');
 const cf=request.method==='GET'&&!dynamic?{cacheEverything:true,cacheTtl:300}:undefined;
 const r=await fetch(target,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'manual',cf});
 const out=new Response(r.body,r);
 const loc=out.headers.get('location');if(loc&&loc.startsWith(ORIGIN))out.headers.set('location',loc.replace(ORIGIN,'https://ordinalxi.com'));
 if((out.headers.get('content-type')||'').includes('text/html'))return new HTMLRewriter().on('meta[content]',{element(e){const c=e.getAttribute('content');if(c&&c.startsWith(ORIGIN))e.setAttribute('content',c.replace(ORIGIN,'https://ordinalxi.com'));}}).transform(out);
 return out;}};
