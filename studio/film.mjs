// node film.mjs still 1.2 5 ... | node film.mjs film SECONDS | prints the texts drawn at each still as JSON
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const root=path.dirname(new URL(import.meta.url).pathname),T={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const srv=http.createServer((q,r)=>{try{const f=path.join(root,path.normalize(q.url));const b=fs.readFileSync(f);r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(b)}catch{r.statusCode=404;r.end()}}).listen(0);
await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();let bad=0;p.on('pageerror',e=>{bad=1;console.error('page error:',e.message)});
await p.goto(`http://localhost:${srv.address().port}/page.html`);await p.evaluate(()=>ready);
const jpg=async t=>Buffer.from((await p.evaluate(t=>shot(t),t)).split(',')[1],'base64');
if(process.argv[2]==='still'){const out={};for(const t of process.argv.slice(3)){await p.evaluate(()=>drawn.clear());fs.writeFileSync(`${root}/out/still_${t}.jpg`,await jpg(+t));out[t]=await p.evaluate(()=>[...drawn])}console.log(JSON.stringify(out))}
else{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-crf','20','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',`${root}/out/v.tmp.mp4`],{stdio:['pipe','inherit','inherit']});
for(let i=0,n=Math.round(process.argv[3]*30);i<n;i++)if(!ff.stdin.write(await jpg(i/30)))await new Promise(r=>ff.stdin.once('drain',r));
ff.stdin.end();if(await new Promise(r=>ff.on('close',r)))bad=1;else fs.renameSync(`${root}/out/v.tmp.mp4`,`${root}/out/v.mp4`)}
await b.close();srv.close();process.exit(bad);
