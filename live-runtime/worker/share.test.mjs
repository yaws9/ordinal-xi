import test from 'node:test';
import assert from 'node:assert/strict';
import {shareTags,withShareCard} from './share.mjs';
import clubs from './ratings.mjs';
test('old club addresses get a share card; the home page and other pages carry their own', () => {
  const top = [...clubs.rows].sort((a, b) => b[2] - a[2])[0];
  const tags = shareTags(new URL('https://o.dev/team/?type=clubs&id=' + top[6]));
  assert.match(tags, new RegExp('og:image" content="https://o.dev/cards/clubs/' + top[6] + '.png'));
  assert.match(tags, new RegExp('og:title" content="' + top[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\| Ordinal XI'));
  assert.equal(shareTags(new URL('https://o.dev/')), null);
  assert.equal(shareTags(new URL('https://o.dev/team/?type=nations&id=x')), null);
  assert.equal(shareTags(new URL('https://o.dev/team/?type=clubs&id=unknown')), null);
  assert.equal(shareTags(new URL('https://o.dev/method/')), null);
});
test('non-HTML responses pass through', () => {
  const r = new Response('{}', {headers: {'content-type': 'application/json'}});
  assert.equal(withShareCard(new Request('https://o.dev/'), r), r);
});
