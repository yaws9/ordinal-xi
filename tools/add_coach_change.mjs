// Record a change of coach after the archive date in web/coach-data/changes.json.
// node tools/add_coach_change.mjs <leagueId> <team> <YYYY-MM-DD> "<Coach Name>" "<source URL>" [--write]
// The team is resolved with the same club lookup as the Elo replay. The coach is matched to an
// existing key by display name or alias (one key per coach); an unknown coach gets a new key and
// his name is added to index.json, so the coach page and the team page show the same person.
import fs from 'node:fs';
import ratings from '../live-runtime/worker/ratings.mjs';
import {lookupClub} from '../live-runtime/worker/live-elo.mjs';
const [league, team, date, coach, source, write] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !coach || !/^https?:\/\//.test(source || '')) {
  console.error('usage: <leagueId> <team> <YYYY-MM-DD> "<Coach Name>" "<source URL>" [--write]'); process.exit(2);
}
const nn = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/\b(fc|afc|cf)\b/g, '').replace(/[^a-z0-9]/g, '');
const index = new Map(); for (const r of ratings.rows) { const k = nn(r[0]); if (!index.has(k)) index.set(k, []); index.get(k).push(r); }
const hit = lookupClub(ratings.rows, index, team, +league);
if (hit.length !== 1) { console.error(`team not resolved uniquely: ${team} (${hit.length} matches)`); process.exit(1); }
const club = hit[0];
const indexPath = new URL('../web/coach-data/index.json', import.meta.url);
const changesPath = new URL('../web/coach-data/changes.json', import.meta.url);
const registry = JSON.parse(fs.readFileSync(indexPath));
const changes = JSON.parse(fs.readFileSync(changesPath));
const slugify = s => s.replace(/[Đđ]/g, 'dj').replace(/[Ðð]/g, 'd').replace(/[Þþ]/g, 'th').replace(/[Øø]/g, 'o').replace(/[Łł]/g, 'l').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wanted = nn(coach);
let key = Object.entries(registry.names).find(([, n]) => nn(n) === wanted)?.[0]
  || Object.entries(changes.names || {}).find(([, n]) => nn(n) === wanted)?.[0];
if (!key) { const s = slugify(coach); key = registry.aliases?.[s] || s; }
const isNew = !registry.names[key];
const list = (changes.teams[club[6]] ||= []);
if (list.some(c => c[0] === date && c[1] === key)) { console.log(`already recorded: ${club[0]} ${date} ${key}`); process.exit(0); }
console.log(`${club[0]} (${club[6]}) from ${date}: ${isNew ? 'NEW ' : ''}${key} = ${registry.names[key] || coach}`);
if (write === '--write') {
  list.push([date, key, source]); list.sort((a, b) => a[0].localeCompare(b[0]));
  if (isNew) { registry.names[key] = coach; (changes.names ||= {})[key] = coach; fs.writeFileSync(indexPath, JSON.stringify(registry)); }
  fs.writeFileSync(changesPath, JSON.stringify(changes, null, 1) + '\n');
}
