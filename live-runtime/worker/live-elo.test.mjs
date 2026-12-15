import test from 'node:test';
import assert from 'node:assert/strict';

test('weekend recovered from outside sources replays in full', async()=>{
 const {replay}=await import('./live-elo.mjs');const {MANUAL_RESULTS}=await import('./manual-results.mjs');const clubs=(await import('./ratings.mjs')).default;
 const r=replay(MANUAL_RESULTS,clubs,'clubs');
 assert.equal(r.skipped.length,0);assert.equal(r.applied.length,MANUAL_RESULTS.length);
});
