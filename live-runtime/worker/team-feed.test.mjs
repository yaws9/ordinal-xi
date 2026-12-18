import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeProfileMatches} from '../../web/profile-matches.mjs';
import {selectTeamFixtures,indexTeamFixtures,teamFeed} from './team-feed.mjs';
import verified from './verified-results.mjs';
import {liveRoute} from './live.mjs';
import {readFileSync} from 'node:fs';
const id='cdec96e18b6e5aa9';
const archive=JSON.parse(readFileSync(new URL('../../web/matches/clubs/'+id+'.json',import.meta.url)));
test('Fenerbahce profile includes both official latest finals after archive cutoff',()=>{
 // Holds across archive rebuilds: each official final shows once, archived (with Elo) or pending.
 const rows=mergeProfileMatches(archive,verified.fixtures,id,2026),cutoff=archive.at(-1)[0];
 for(const want of [['2026-12-09','LASK','UEFA CL','A',2,2],['2026-12-05','İstanbul Başakşehir','turkey','A',2,2]]){
  const hits=rows.filter(m=>m[0]===want[0]&&m[1]===want[1]);
  assert.equal(hits.length,1,want.join(' '));assert.deepEqual(hits[0].slice(0,6),want);
  assert.equal(hits[0][6]==null,want[0]>cutoff,'Elo present exactly when archived: '+want[0]);
 }
});
test('repeating a live or official final does not duplicate the profile result',()=>{
 const rows=mergeProfileMatches(archive,verified.fixtures,id,2026);
 assert.deepEqual(mergeProfileMatches(rows,verified.fixtures,id,2026),rows);
});
test('earlier archive years do not show current results',()=>{
 assert.deepEqual(mergeProfileMatches(archive,verified.fixtures,id,2025),archive);
});
test('official finals also appear on the opponent pages',()=>{
 const rows=mergeProfileMatches([],verified.fixtures,'2e118cda4102f945',2026);
 assert.equal(rows[0][1],'Fenerbahçe');assert.equal(rows[0][3],'H');
});
test('provider Fenerbahce alias maps to archive and deduplicates against official record',()=>{
 const fixture={...verified.fixtures[0],id:999,home:{id:564,name:'Istanbul Basaksehir'},away:{id:611,name:'Fenerbahce'}};
 const selected=selectTeamFixtures([fixture,...verified.fixtures],'clubs',id);
 assert.equal(selected.length,2);assert.equal(selected[1].sourceLabel,'TFF');
});
test('unplayed fixtures and fixtures without final scores never enter match history',()=>{
 for(const f of [{...verified.fixtures[0],status:'NS'},{...verified.fixtures[0],goals:{home:null,away:null}}])
 assert.equal(mergeProfileMatches([], [f],id,2026).length,0);
});
test('profile endpoint works from verified fallback without requesting upstream',async()=>{
 const r=await liveRoute(new Request('https://test/api/fixtures/team/clubs/'+id),{});
 assert.equal(r.status,200);const d=await r.json();assert.equal(d.fixtures.length,2);
 const method=await liveRoute(new Request('https://test/api/fixtures/team/clubs/'+id,{method:'POST'}),{});assert.equal(method.status,405);
});
test('exact archive duplicate retains Elo and coach-row identity',()=>{
 const row=['2026-12-05','İstanbul Başakşehir','turkey','A',2,2,-1,0,.6,0,'6012a058899eac80'];
 const result=mergeProfileMatches([row],verified.fixtures,id,2026);assert.equal(result[0],row);
});

test('observed provider Lask Linz name deduplicates against the official LASK final',()=>{
 const f={...verified.fixtures[1],id:123,home:{id:252,name:'Lask Linz'},away:{id:611,name:'Fenerbahce'}};
 const selected=selectTeamFixtures([f,...verified.fixtures],'clubs',id);
 assert.equal(selected.filter(m=>m.date.startsWith('2026-12-09')).length,1);
 assert.equal(selected[0].sourceLabel,'UEFA');
});
test('team index gives every team the same fixtures as the per-team selection',()=>{
 const index=indexTeamFixtures(verified.fixtures,'clubs');
 assert.ok(index.size>10);
 for(const [team,list] of index)assert.deepEqual(list,selectTeamFixtures(verified.fixtures,'clubs',team),team);
});
