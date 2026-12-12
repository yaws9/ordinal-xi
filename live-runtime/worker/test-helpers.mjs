// Test doubles: an R2 bucket and a D1 database backed by node:sqlite with the real migrations.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
const dir=new URL('../../migrations/',import.meta.url);
export class Bucket{
 constructor(){this.items=new Map();this.seq=0;this.ops=0}
 async get(k){this.ops++;const o=this.items.get(k);return o?{etag:o.etag,json:async()=>JSON.parse(o.value)}:null}
 async put(k,value,options={}){this.ops++;const o=this.items.get(k),c=options.onlyIf;if(c?.etagMatches&&o?.etag!==c.etagMatches)return null;if(c?.etagDoesNotMatch==='*'&&o)return null;const next={value,etag:String(++this.seq)};this.items.set(k,next);return next}
 read(k){const o=this.items.get(k);return o?JSON.parse(o.value):null}
}
class Stmt{
 constructor(d,sql,args=[]){this.d=d;this.sql=sql;this.args=args}
 bind(...args){return new Stmt(this.d,this.sql,args)}
 exec(){
  this.d.queries++;const st=this.d.db.prepare(this.sql);
  if(/^\s*(SELECT|WITH)/i.test(this.sql))return {results:st.all(...this.args).map(r=>({...r})),meta:{}};
  const r=st.run(...this.args);this.d.written+=r.changes;return {results:[],meta:{changes:r.changes,rows_written:r.changes}};
 }
 async all(){return this.exec()} async run(){return this.exec()} async first(){return this.exec().results[0]??null}
}
export class D1{
 constructor(){this.db=new DatabaseSync(':memory:');this.queries=0;this.written=0;
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort())this.db.exec(readFileSync(new URL(f,dir),'utf8'));}
 prepare(sql){return new Stmt(this,sql)}
 async batch(list){this.db.exec('BEGIN');try{const out=list.map(s=>s.exec());this.db.exec('COMMIT');return out}catch(e){this.db.exec('ROLLBACK');throw e}}
 count(table){return this.db.prepare('SELECT COUNT(*) n FROM '+table).get().n}
}
// Synthetic provider: fixtures play 1H 0-45, HT 45-60, 2H 60-110, FT after 110 minutes.
export function provider(schedule,{coach=true,historyFrom=null}={}){
 const M=60000,calls=[];
 const status=(k,now)=>now<k?'NS':now<k+45*M?'1H':now<k+60*M?'HT':now<k+110*M?'2H':'FT';
 const view=(f,now)=>{const k=Date.parse(f.date),st=status(k,now),mins=Math.max(0,(now-k)/M),g=st==='NS'?null:Math.min(f.goals??2,Math.floor(mins/40));
  return {fixture:{id:f.id,date:f.date,referee:'Ref',venue:{name:'Ground '+f.id,city:'City'},status:{short:st,elapsed:st==='NS'||st==='FT'?(st==='FT'?90:null):Math.round(mins)}},
   league:{id:f.league,name:'League '+f.league,country:f.country||'Country'+f.league,logo:'l.png',flag:null,season:2026,round:'Round 1'},
   teams:{home:{id:f.home,name:f.homeName||'Team '+f.home,logo:'t.png'},away:{id:f.away,name:f.awayName||'Team '+f.away,logo:'t.png'}},
   goals:{home:g,away:st==='NS'?null:0},score:{halftime:{home:null,away:null},fulltime:{home:null,away:null},extratime:{home:null,away:null},penalty:{home:null,away:null}}}};
 const fetcher=async(url,now)=>{
  calls.push(url);const u=new URL(url),q=u.searchParams;
  if(u.pathname.endsWith('/coachs'))return Response.json({errors:[],response:coach?[{id:900+Number(q.get('team')),name:'Coach '+q.get('team'),nationality:'X',birth:{date:'1970-01-01'},photo:'c.png',career:[{team:{id:Number(q.get('team')),name:'T'},start:'2025-07-01',end:null}]}]:[]});
  if(q.get('live')==='all')return Response.json({errors:[],response:schedule.filter(f=>['1H','HT','2H'].includes(status(Date.parse(f.date),now))).map(f=>view(f,now))});
  const date=q.get('date');
  if(historyFrom&&date<historyFrom)return Response.json({errors:{plan:'Free plans do not have access to this season'},response:[]});
  return Response.json({errors:[],response:schedule.filter(f=>f.date.slice(0,10)===date).map(f=>view(f,now))});
 };
 return {calls,status,fetcher};
}
