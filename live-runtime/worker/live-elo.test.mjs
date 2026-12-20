import test from 'node:test';
import assert from 'node:assert/strict';

test('weekend recovered from outside sources replays in full', async()=>{
 const {replay}=await import('./live-elo.mjs');const {MANUAL_RESULTS}=await import('./manual-results.mjs');const clubs=(await import('./ratings.mjs')).default;
 // Results dated on or before the archive baseline are applied as archive gaps (as updateElo marks them).
 const r=replay(MANUAL_RESULTS.map(m=>({...m,archiveGap:true})),clubs,'clubs');
 assert.equal(r.skipped.length,0);assert.equal(r.applied.length,MANUAL_RESULTS.length);
});

test('provider spellings that were silently skipped now reach the archive club', async()=>{
 const {replay}=await import('./live-elo.mjs');const clubs=(await import('./ratings.mjs')).default;
 const g=(id,l,h,a)=>({id,date:'2026-12-14T12:00:00Z',status:'FT',league:{id:l},home:{name:h},away:{name:a},goals:{home:1,away:0}});
 const r=replay([g(1,203,'Çorum FK','Amed'),g(2,135,'Udinese','Frosinone'),g(3,39,'Hull City','Tottenham'),g(4,140,'Espanyol','Celta Vigo'),g(5,78,'1. FC Köln','Borussia Mönchengladbach'),g(6,61,'Lyon','Marseille')],clubs,'clubs');
 assert.equal(r.skipped.length,0);
});

test('recovered results appear on the team pages', async()=>{
 const {selectTeamFixtures}=await import('./team-feed.mjs');const {MANUAL_RESULTS}=await import('./manual-results.mjs');
 const fb=selectTeamFixtures(MANUAL_RESULTS,'clubs','cdec96e18b6e5aa9');
 assert.ok(fb.some(f=>f.date.startsWith('2026-12-13')&&f.away.name==='Trabzonspor'));
});

test('team pages resolve Athletic Club and Liverpool (UEFA) like the Elo replay', async()=>{
 const {selectTeamFixtures}=await import('./team-feed.mjs');
 const f=(d,l,h,a)=>({id:1,date:d,status:'FT',league:{id:l},home:{name:h},away:{name:a},goals:{home:1,away:1}});
 assert.equal(selectTeamFixtures([f('2026-12-06T15:15:00Z',140,'Athletic Club','Real Madrid')],'clubs','e131552fc65bd85a')[0].home.archiveId!=null,true);
 assert.equal(selectTeamFixtures([f('2026-12-09T20:00:00Z',2,'Liverpool','Porto')],'clubs','322ab9c19994c276')[0].home.archiveId,'c5e09ef088ca9ecf');
});

test('recovered results: unique IDs, none duplicating the archive', async()=>{
 const {MANUAL_RESULTS}=await import('./manual-results.mjs');
 assert.equal(new Set(MANUAL_RESULTS.map(m=>m.id)).size,MANUAL_RESULTS.length);
});

test('a recovered final marked neutral gets no home advantage', async () => {
  const {replay} = await import('./live-elo.mjs');
  const clubs = (await import('./ratings.mjs')).default;
  const {MANUAL_RESULTS} = await import('./manual-results.mjs');
  const m = {...MANUAL_RESULTS.find(x => x.neutral), archiveGap: true};   // applies whatever the archive date
  const flip = {...m, neutral: undefined};
  const a = replay([m], clubs, 'clubs').applied[0], b = replay([flip], clubs, 'clubs').applied[0];
  assert.ok(a.expectedHome < b.expectedHome);
});

test('after an archive rebuild a former gap final is not applied twice', async () => {
  const {updateElo} = await import('./live-elo.mjs');
  const {COVERAGE_END} = await import('./coverage-ends.mjs');
  const clubs = (await import('./ratings.mjs')).default;
  const store = new Map();
  const bucket = {async get(k){const v=store.get(k);return v?{json:async()=>JSON.parse(v)}:null}, async put(k,v){store.set(k,v)}};
  const inside = COVERAGE_END[39];   // a Premier League day the archive already holds
  const m = {id:777, date:inside+'T15:00:00Z', status:'FT', league:{id:39,name:''}, home:{id:null,name:'Arsenal'}, away:{id:null,name:'Chelsea'}, goals:{home:1,away:0}, score:{extratime:{home:null,away:null}}, archiveGap:true};
  store.set('football/elo-ledger.json', JSON.stringify({777:m}));
  store.set('football/control.json', JSON.stringify({day:clubs.date}));
  await updateElo(bucket, null);
  assert.equal(JSON.parse(store.get('football/elo-ledger.json'))[777], undefined);
});
import {marginWeight,CUP_HOME} from './live-elo.mjs';
test('goal-margin weight and cup home edge match the archive model',()=>{
 assert.equal(marginWeight(1,0),1);assert.equal(marginWeight(0,0),1);assert.equal(marginWeight(3,1),1.5);assert.equal(marginWeight(4,1),1.75);assert.equal(marginWeight(0,7),2.25);assert.equal(CUP_HOME,65);
});
import {SEASON_PULL,leagueSeason,divisionOf,replay as replayLive} from './live-elo.mjs';
test('model v4: at a new league season a club moves 10% toward its division average',()=>{
 assert.equal(SEASON_PULL,.1);assert.equal(leagueSeason('2027-07-31',7),2026);assert.equal(leagueSeason('2027-08-01',7),2027);assert.equal(divisionOf(40),'england-2');assert.equal(divisionOf(39),'england');
 const base={date:'2027-06-20',drawRate:.27,divisions:{england:[1800,7]},clubDivision:{a:['england',2026],b:['england',2026]},rows:[['Alpha FC','england',1900,0,100,65,'a'],['Beta FC','england',1600,0,100,65,'b']]};
 const m=(id,date)=>({id,date:date+'T15:00:00Z',status:'FT',league:{id:39,name:'Premier League'},home:{name:'Alpha FC'},away:{name:'Beta FC'},goals:{home:1,away:1},score:{}});
 const same=replayLive([m(1,'2027-07-25')],base,'clubs').applied[0];
 const next=replayLive([m(2,'2027-08-14')],base,'clubs').applied[0];
 // Same season: as stored. New season: 1900 -> 1890, 1600 -> 1620 before the match.
 const e=(d,adv)=>1/(1+10**(-(d+adv)/400));
 assert.ok(Math.abs(same.expectedHome-e(300,65))<1e-9);
 assert.ok(Math.abs(next.expectedHome-e(270,65))<1e-9);
});

test('a namesake from another rated league is not taken for the archive club', async()=>{
 const {lookupClub}=await import('./live-elo.mjs');const clubs=(await import('./ratings.mjs')).default;
 const nn=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/\b(fc|afc|cf)\b/g,'').replace(/[^a-z0-9]/g,'');
 const index=new Map();for(const r of clubs.rows){const k=nn(r[0]);if(!index.has(k))index.set(k,[]);index.get(k).push(r);}
 const one=(n,l)=>lookupClub(clubs.rows,index,n,l).map(r=>r[0]);
 assert.deepEqual(one('Aris',318),[]);assert.deepEqual(one('Rapid',283),[]);assert.deepEqual(one('Fortaleza',239),[]);
 assert.deepEqual(one('Dundee Utd',179),['Dundee United']);assert.deepEqual(one('Aris',197),['Aris']);
 assert.equal(one('Cardiff City',40).length,1);assert.equal(one('Vaduz',207).length,1);
});
