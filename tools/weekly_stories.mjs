// Weekly story list for social posts: the past 7 days in the live Elo, every number from data.
// node tools/weekly_stories.mjs [BASE] > stories.md   (the weekly workflow posts it as an issue)
import fs from 'node:fs';
const BASE = process.argv[2] || 'https://ordinal-xi.yaws99.workers.dev';
const get = async p => (await fetch(BASE + p, {headers: {'cache-control': 'no-cache'}})).json();
const live = await get('/api/elo/live'), c = live.clubs;
const byId = new Map(c.rows.map(r => [r[6], r]));
const name = id => byId.get(id)?.[0] || id, country = id => byId.get(id)?.[1] || '';
const TOP10 = new Set(['england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands', 'belgium', 'turkey', 'greece']);
const until = c.through, since = new Date(Date.parse(until) - 6 * 864e5).toISOString().slice(0, 10);
const week = c.applied.filter(a => a.date >= since && a.date <= until);
const link = id => `[${name(id)}](https://ordinalxi.com/team/?type=clubs&id=${id})`;
const pct = x => (x * 100).toFixed(0) + '%', sgn = x => (x > 0 ? '+' : '') + x.toFixed(1);
const out = [`# Haftanın hikâyeleri · ${since} – ${until}`, '', `Canlı Elo'dan, ${week.length} maç. Paylaşmadan önce sayıları sitede bir kez daha kontrol et (\`media.pipeline verify\`).`, ''];

// 1. Upsets: the winner had the smallest pre-match chance.
const upsets = week.map(a => {
  const [, h, aw, gh, ga] = a.fingerprint.split('|'), hg = +gh, ag = +ga;
  if (hg === ag) return null;
  const homeWon = hg > ag, e = homeWon ? a.expectedHome : 1 - a.expectedHome;
  return {a, winner: homeWon ? h : aw, loser: homeWon ? aw : h, e, score: `${gh}-${ga}`, home: h};
}).filter(Boolean).filter(u => TOP10.has(country(u.winner)) || TOP10.has(country(u.loser))).sort((x, y) => x.e - y.e).slice(0, 5);
out.push('## Sürprizler (kazananın maç önü şansı en düşük)');
for (const u of upsets) out.push(`- ${u.a.date}: ${link(u.winner)} ${u.score.split('-')[u.winner === u.home ? 0 : 1]}-${u.score.split('-')[u.winner === u.home ? 1 : 0]} ${link(u.loser)} — maç önü şans ${pct(u.e)}`);

// 2. Week's movers in the Top 10 leagues.
const move = new Map();
for (const a of week) { move.set(a.homeId, (move.get(a.homeId) || 0) + a.homeDelta); move.set(a.awayId, (move.get(a.awayId) || 0) + a.awayDelta); }
const movers = [...move].filter(([id]) => TOP10.has(country(id))).sort((x, y) => y[1] - x[1]);
out.push('', '## En çok yükselenler');
for (const [id, d] of movers.slice(0, 5)) out.push(`- ${link(id)} ${sgn(d)} → ${byId.get(id)[2].toFixed(0)}`);
out.push('', '## En çok düşenler');
for (const [id, d] of movers.slice(-5).reverse()) out.push(`- ${link(id)} ${sgn(d)} → ${byId.get(id)[2].toFixed(0)}`);

// 3. Records: a rating above the club's best weekly close in the archive.
out.push('', '## Rekorlar (arşivdeki en yüksek haftalık kapanışın üstünde)');
let records = 0;
for (const [id] of move) {
  const r = byId.get(id); if (!r || !TOP10.has(r[1])) continue;
  const f = `web/history/clubs/${id}.json`; if (!fs.existsSync(f)) continue;
  const best = Math.max(...JSON.parse(fs.readFileSync(f, 'utf8')).map(p => p[1] / 10));
  if (r[2] > best) { out.push(`- ${link(id)} ${r[2].toFixed(0)} — önceki zirve ${best.toFixed(0)}`); records++; }
}
if (!records) out.push('- Bu hafta yok.');

// 4. Coach changes recorded this week.
const changes = JSON.parse(fs.readFileSync('web/coach-data/changes.json', 'utf8'));
const idx = JSON.parse(fs.readFileSync('web/coach-data/index.json', 'utf8')).names;
const fresh = Object.entries(changes.teams || {}).flatMap(([t, l]) => l.filter(x => x[0] >= since).map(x => [t, ...x]));
out.push('', '## Hoca değişiklikleri');
for (const [t, d, k, src] of fresh) out.push(`- ${d}: ${link(t)} — ${idx[k] || changes.names?.[k] || k} ([kaynak](${src}))`);
if (!fresh.length) out.push('- Kayıtlı değişiklik yok.');

// 5. Title races from the season simulation.
out.push('', '## Şampiyonluk yarışı (sezon simülasyonu)');
for (const [lid, lname] of [[203, 'Süper Lig'], [39, 'Premier League'], [140, 'La Liga'], [135, 'Serie A'], [78, 'Bundesliga'], [61, 'Ligue 1']]) {
  try { const s = await get('/api/db/sim/' + lid); if (!s.teams) continue;
    const top = [...s.teams].sort((a, b) => b.positions[0] - a.positions[0]).slice(0, 3);
    out.push(`- ${lname}: ` + top.map(t => `${t.archiveId ? link(t.archiveId) : t.name} ${pct(t.positions[0])}`).join(' · '));
  } catch {}
}
console.log(out.join('\n'));
