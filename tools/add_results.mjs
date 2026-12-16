// Add recovered finals to live-runtime/worker/manual-results.mjs.
// node tools/add_results.mjs <file> "<source>" [--write]
// Input lines: leagueId|ISO kickoff|Home|HG|AG|Away (provider or published names).
// Each name is resolved with the Elo club lookup; a match already in the archive (same date ±1 day,
// same two clubs) is dropped so nothing counts twice; unrated clubs are reported, not guessed.
import fs from 'node:fs';
import ratings from '../live-runtime/worker/ratings.mjs';
import {lookupClub} from '../live-runtime/worker/live-elo.mjs';
import {MANUAL_RESULTS} from '../live-runtime/worker/manual-results.mjs';
const [file, source, write] = process.argv.slice(2);
const nn = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/\b(fc|afc|cf)\b/g, '').replace(/[^a-z0-9]/g, '');
const index = new Map(); for (const r of ratings.rows) { const k = nn(r[0]); if (!index.has(k)) index.set(k, []); index.get(k).push(r); }
const extra = JSON.parse(fs.readFileSync(new URL('./name-map.json', import.meta.url)));
const resolve = (name, league) => { const r = lookupClub(ratings.rows, index, extra[name] || name, league); return r.length === 1 ? r[0] : null; };
const archive = id => { try { return JSON.parse(fs.readFileSync(new URL(`../web/matches/clubs/${id}.json`, import.meta.url))); } catch { return []; } };
const DAY = 86400000, baseline = ratings.date;
const known = new Set(MANUAL_RESULTS.map(m => m.date.slice(0, 10) + '|' + m.home.name + '|' + m.away.name));
const out = [], unrated = [], dupes = [], mismatch = []; let checked = 0;
const used = new Set(MANUAL_RESULTS.map(m => m.id));
const nextId = day => { for (let n = 501; ; n++) { const id = -Number(day.replaceAll('-', '') + String(n).padStart(3, '0')); if (!used.has(id)) { used.add(id); return id; } } };
for (const line of fs.readFileSync(file, 'utf8').trim().split('\n')) {
  const [league, date, home, hg, ag, away] = line.split('|');
  const h = resolve(home, +league), a = resolve(away, +league);
  if (!h || !a) { unrated.push(`${date.slice(0, 10)} ${home}${h ? '' : ' (?)'} – ${away}${a ? '' : ' (?)'}`); continue; }
  const day = date.slice(0, 10);
  const prior = archive(h[6]).find(m => m[10] === a[6] && Math.abs(Date.parse(m[0]) - Date.parse(day)) <= DAY);
  const inArchive = !!prior;
  if (prior) { checked++; if (!(prior[3] === 'H' ? prior[4] === +hg && prior[5] === +ag : prior[4] === +ag && prior[5] === +hg)) mismatch.push(`${day} ${h[0]} ${hg}-${ag} ${a[0]}: archive has ${prior[3] === 'H' ? prior[4] + '-' + prior[5] : prior[5] + '-' + prior[4]}`); }
  if (inArchive || known.has(day + '|' + h[0] + '|' + a[0])) { dupes.push(`${day} ${h[0]} – ${a[0]}`); continue; }
  const id = nextId(day);
  const fn = day <= baseline ? 'G' : 'F', q = s => JSON.stringify(s);
  out.push(` ${fn}(${id},${league},${q(date)},${q(h[0])},${hg},${ag},${q(a[0])}),`);
}
console.log(`add ${out.length} · already in archive or list ${dupes.length} · unrated ${unrated.length}`);
console.log(`cross-check with archive: ${checked} overlapping, ${mismatch.length} different` + (mismatch.length ? '\n  ' + mismatch.join('\n  ') : ''));
if (unrated.length) console.log('UNRATED/UNMATCHED:\n  ' + unrated.join('\n  '));
if (write === '--write' && out.length && !mismatch.length) {
  const p = new URL('../live-runtime/worker/manual-results.mjs', import.meta.url);
  const s = fs.readFileSync(p, 'utf8');
  fs.writeFileSync(p, s.replace(/\n\];\s*$/, `\n // ${source}\n${out.join('\n')}\n];\n`));
}
