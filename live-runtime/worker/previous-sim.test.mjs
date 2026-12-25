import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {readPrevious} from '../../tools/previous-sim.mjs';
const fail=status=>Object.assign(Error('x'),{status}),o={wait:0};
test('a failed read of the previous simulation is tried again, never taken for an empty history',async()=>{
 let n=0;assert.deepEqual(await readPrevious(async()=>{if(++n<3)throw fail();return {history:[1]}},'/p',o),{history:[1]});assert.equal(n,3);
 await assert.rejects(readPrevious(async()=>{throw fail(503)},'/p',o));
});
test('404 means no simulation yet, asked once',async()=>{let n=0;assert.equal(await readPrevious(async()=>{n++;throw fail(404)},'/p',o),null);assert.equal(n,1)});
test('the simulation uses it, and get() reports the status',()=>{const s=readFileSync(new URL('../../tools/simulate.mjs',import.meta.url),'utf8');assert.match(s,/readPrevious\(get, '\/api\/db\/sim\/' \+ league\)/);assert.match(s,/readPrevious\(get, '\/api\/db\/impacts\/' \+ league\)/);assert.match(s,/\{status: r\.status\}/)});
