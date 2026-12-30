// Pre-deploy quality gate: runs on the built web/ folder (after tools/build_seo.py) and stops the
// deploy when a check fails. node tools/qa.mjs
// Checks: scripts parse · in-page links survive <base href="/"> · pre-built tables have as many
// cells as headings · every sitemap address exists · structured data parses · no archive match
// is dated in the future · win + draw + loss = matches on every club page.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const WEB = new URL('../web/', import.meta.url).pathname;
const problems = [];
const fail = (check, detail) => problems.push(`${check}: ${detail}`);
const walk = (dir, out = []) => { for (const e of fs.readdirSync(dir, {withFileTypes: true})) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else out.push(p); } return out; };
const files = walk(WEB), html = files.filter(f => f.endsWith('.html'));

// 1. Scripts parse.
for (const f of files.filter(f => f.endsWith('.js') && !f.includes('/dist/'))) {
  try { execFileSync('node', ['--check', f], {stdio: 'pipe'}); } catch (e) { fail('script', path.relative(WEB, f) + ' ' + String(e.stderr).split('\n')[0]); }
}

// 2-4. Pages.
let pages = 0;
for (const f of html) {
  const s = fs.readFileSync(f, 'utf8'), rel = path.relative(WEB, f);
  pages++;
  if (s.includes('<base href="/">') && /href="#[a-zA-Z]/.test(s)) fail('in-page link', `${rel}: "#..." resolves to the home page under <base href="/">`);
  for (const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) { try { new Function(m[1]); } catch (e) { fail('inline script', rel + ': ' + e.message); } }
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1].replace(/<\\\//g, '</')); } catch { fail('structured data', rel); } }
  const rows = s.match(/<tbody id="rows"[^>]*>([\s\S]*?)<\/tbody>/);
  if (rows && rows[1]) {
    const head = s.slice(0, s.search(/<tbody id="rows"[ >]/)), th = (head.slice(head.lastIndexOf('<thead')).match(/<th[\s>]/g) || []).length;
    for (const tr of rows[1].match(/<tr>[\s\S]*?<\/tr>/g) || []) { const td = (tr.match(/<td[\s>]/g) || []).length; if (td !== th) { fail('table cells', `${rel}: ${td} cells under ${th} headings`); break; } }
  }
  const rec = s.match(/<small>Recorded matches<\/small><strong>([\d,]+)<\/strong><span>(\d+) W · (\d+) D · (\d+) L/);
  if (rec && +rec[1].replace(/,/g, '') !== +rec[2] + +rec[3] + +rec[4]) fail('match record', `${rel}: ${rec[1]} ≠ ${rec[2]}+${rec[3]}+${rec[4]}`);
}

// Accuracy tables (review 25 Dec 2026: 402,261 matches in one table, 402,019 in the label of the next): both files
// come from one evaluation, the periods add up, and no page carries a typed match count.
{
  const read = n => JSON.parse(fs.readFileSync(`${WEB}method/${n}.json`, 'utf8')), b = read('backtest'), e = read('experiments'), all = b.matchSet.matches;
  if (JSON.stringify(b.matchSet) !== JSON.stringify(e.matchSet) || b.model !== e.model || b.evaluated !== e.date) fail('evaluation', 'backtest.json and experiments.json come from different runs');
  const sum = xs => xs.reduce((x, g) => x + g.matches, 0);
  if (sum(['tune', 'select', 'check'].map(k => b.groups[k])) !== all || sum(Object.values(b.years)) !== all || b.groups.all.matches !== all) fail('evaluation', `periods or years do not add up to ${all}`);
  for (const v of e.variants) if (v.scores.all.matches !== all || v.scores.check.matches !== b.groups.check.matches) fail('evaluation', `${v.variant}: scored on other matches`);
  for (const p of ['method', 'performance']) { const m = fs.readFileSync(`${WEB}${p}/index.html`, 'utf8').match(/\d{2,3}[,.]\d{3} (matches|maç)\b/g)?.filter(x => !/^400[,.]000/.test(x)); if (m?.length) fail('evaluation', `${p}: typed match count ${m[0]}`); }
}

// 5. Sitemap addresses exist.
if (fs.existsSync(WEB + 'sitemap.xml')) {
  const locs = [...fs.readFileSync(WEB + 'sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/ordinalxi\.com([^<]*)<\/loc>/g)].map(m => m[1]);
  if (!locs.length) fail('sitemap', 'no addresses');
  // Crawlers stay out of the endless query-string views (28-29 Dec 2026: they used up the daily request limit).
  const robots = fs.readFileSync(WEB + 'robots.txt', 'utf8').split('User-agent: *')[1] || '', closed = [...robots.matchAll(/^Disallow: (.+)$/gm)].map(m => m[1]);
  for (const v of ['/coaches/?', '/team/?', '/world/league/?', '/world/team/?']) if (!closed.includes(v)) fail('robots', `${v} is open to crawlers`);
  for (const p of locs) if (closed.some(d => p.startsWith(d))) fail('robots', `${p} is in the sitemap but closed to crawlers`);
  for (const p of locs) if (!fs.existsSync(path.join(WEB, p, 'index.html'))) fail('sitemap', p + ' has no page');
}

// 6. No archive match in the future.
const today = new Date().toISOString().slice(0, 10);
for (const mode of ['clubs', 'nations']) for (const f of fs.readdirSync(WEB + 'matches/' + mode)) {
  const rows = JSON.parse(fs.readFileSync(WEB + 'matches/' + mode + '/' + f));
  if (rows.length && rows.at(-1)[0] > today) fail('future match', `${mode}/${f}: ${rows.at(-1)[0]}`);
}

// One Ordinal Index: the index page's quantile table must be exactly what the team page builds from
// the same weekly file (global.js ordinalQuantiles), and the snapshot it is read against must exist.
if (fs.existsSync(WEB + 'ordinal-index.json')) {
  const oi = JSON.parse(fs.readFileSync(WEB + 'ordinal-index.json'));
  for (const c of oi.clubs) {
    const v = JSON.parse(fs.readFileSync(WEB + 'history/clubs/' + c.id + '.json')).map(p => p[1]).sort((a, b) => a - b), n = v.length;
    let acc = c.q[0]; const q = c.q.map((d, i) => i ? (acc += d) : acc);
    if (q.length !== 101 || q.some((x, k) => x !== v[Math.floor(k * (n - 1) / 100 + 0.5)])) { fail('ordinal index', `${c.name}: table differs from its weekly file`); break; }
  }
} else fail('ordinal index', 'web/ordinal-index.json missing (run tools/build_history_rankings.py)');

// Club names: the display mapping (global.js) applied to every club name must be stable when applied
// again, and no shown name may repeat a word ('PSV Eindhoven Eindhoven').
{
  const g = fs.readFileSync(WEB + 'global.js', 'utf8'), DN = eval('(' + g.match(/const DISPLAY_NAMES=(\{[^;]*\});/)[1] + ')');
  const keys = Object.keys(DN).filter(k => DN[k] !== k).sort((a, b) => b.length - a.length), esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(^|[^\\p{L}\\p{N}])(' + keys.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
  const show = str => str.replace(re, (m, pre, name, off, all) => DN[name].length > name.length && all.startsWith(DN[name], off + pre.length) ? m : pre + DN[name]);
  const meta = JSON.parse(fs.readFileSync(WEB + 'meta.json')), names = new Set();
  for (const y of meta.clubs || []) for (const r of JSON.parse(fs.readFileSync(WEB + 'clubs-' + y + '.json')).rows) names.add(r[0]);
  for (const k of keys) if (show(k) !== DN[k]) fail('club names', `"${k}" should show as "${DN[k]}", shows "${show(k)}"`);
  let bad = 0;
  for (const n of names) { const a = show(n), b = show(a), c = show(show(a + ' vs ' + a));
    if (a !== b || c !== a + ' vs ' + a || (/(\p{L}{3,})\s+\1(?!\p{L})/u.test(a) && !/(\p{L}{3,})\s+\1(?!\p{L})/u.test(n))) { if (bad++ < 5) fail('club names', `"${n}" shows as "${a}", then "${b}"`); } }
}

// Zone names: play-offs and qualifying rounds are never shown as the place they may lead to.
{
  const {zoneKind} = await import(new URL('../web/sim-engine.mjs', import.meta.url));
  const expect = {'Promotion - Champions League (League phase)': 'champions', 'Promotion - Champions League (Qualification)': 'champions-q',
    'Promotion - Europa League (Qualification)': 'europa-q', 'Promotion - Eredivisie (Conference League - Play Offs)': 'europe-playoff',
    'Promotion - Conference League (Qualification)': 'conference-q', 'Eredivisie (Relegation)': 'relegation-playoff', 'Liga Portugal (Relegation)': 'relegation-playoff',
    'Relegation Playoffs': 'relegation-playoff', 'Relegation - Eerste Divisie': 'relegation', 'Relegation': 'relegation', 'Play-offs': 'europe-playoff'};
  for (const [l, k] of Object.entries(expect)) if (zoneKind(l) !== k) fail('zones', `"${l}" read as ${zoneKind(l)}, should be ${k}`);
}

// One ranking rule: in the pre-built home table, equal shown Elo shares a place and a lower Elo never
// has a better place; the club pages state the same place as the home table.
{
  const home = fs.readFileSync(WEB + 'index.html', 'utf8'), body = home.match(/<tbody id="rows"[^>]*>([\s\S]*?)<\/tbody>/);
  const rows = body ? [...body[1].matchAll(/<tr><td>([^<]*)<\/td><td><a class="name" href="([^"]+)">[^<]*<\/a><\/td><td>([^<]*)<\/td>/g)].map(m => ({place: m[1], href: m[2], elo: m[3]})) : [];
  if (!rows.length) fail('ranking', 'no pre-built rows on the home page');
  rows.forEach((r, i) => { const p = rows[i - 1]; if (!p) return;
    if (p.elo === r.elo ? p.place !== r.place || !r.place.endsWith('=') : parseInt(r.place) !== i + 1 || r.place.endsWith('=') !== (rows[i + 1]?.elo === r.elo)) fail('ranking', `home row ${i + 1}: ${r.place} at Elo ${r.elo} after ${p.place} at ${p.elo}`); });
}

// Classic scripts on one page share one global scope: a name declared twice (const/let/class) stops the
// second script with a SyntaxError and the page stays empty (/world/ pages, Dec 2026). Compile each page's
// own scripts together, in page order, the way the browser meets them.
{
  const vm = await import('node:vm');
  const seen = new Set();
  const htmlFiles = [];
  (function walk(d) { for (const e of fs.readdirSync(d, {withFileTypes: true})) { const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(teams|coaches|nations|compare|archive|form|history|coach-data|cards)$/.test(e.name) || d !== WEB) walk(f); }
    else if (e.name.endsWith('.html')) htmlFiles.push(f); } })(WEB);
  for (const f of htmlFiles) {
    const html = fs.readFileSync(f, 'utf8');
    const srcs = [...html.matchAll(/<script\b([^>]*)>/g)].map(m => m[1]).filter(a => !/type="module"|application\/ld/.test(a))
      .map(a => (a.match(/src="([^"]+)"/) || [])[1]).filter(s => s && !/^https?:/.test(s))
      .map(s => s.startsWith('/') ? path.join(WEB, s) : path.join(path.dirname(f), s));
    const key = srcs.join('|');
    if (srcs.length < 2 || seen.has(key)) continue;
    seen.add(key);
    try { new vm.Script(srcs.filter(s => fs.existsSync(s)).map(s => fs.readFileSync(s, 'utf8')).join('\n;\n'), {filename: key}); }
    catch (e) { fail('page scripts', `${path.relative(WEB, f)}: ${e.message}`); }
  }
}

// Model version (review Dec 2026: a team page still said "current model (v3)" after v4 went live). The current
// model is MODEL_NOTICE.id in global.js; any page text naming "the current model (vN)" must name that one.
{
  const id = (fs.readFileSync(WEB + 'global.js', 'utf8').match(/MODEL_NOTICE=\{id:'(v\d+)'/) || [])[1];
  if (!id) fail('model version', 'MODEL_NOTICE.id not found in global.js');
  else for (const f of files.filter(f => /\.(js|html)$/.test(f) && !f.includes('/dist/') && !f.includes('/changelog/'))) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(current model|güncel model[a-zğüşıöç]*|model actual)\s*\((v\d+)\)/gi))
      if (m[2] !== id) fail('model version', `${path.relative(WEB, f)}: "${m[0]}" but the current model is ${id}`);
  }
}

console.log(`QA: ${pages} pages, ${files.length} files checked`);
if (problems.length) { console.log(problems.slice(0, 60).map(p => '❌ ' + p).join('\n') + (problems.length > 60 ? `\n… ${problems.length - 60} more` : '')); process.exit(1); }
console.log('✅ all checks passed');
