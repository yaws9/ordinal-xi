// The Daily Ordinal: rule-based headlines and movers for the home page, from data the site
// already has. Run by the season-sim workflow after the simulation (needs its sim-out files):
//   node tools/daily.mjs SIM_DIR OUT_FILE [BASE]
// Rules (each needs a real number behind it, nothing is invented):
//   new all-time high · near an all-time high (≤ 15 Elo) · biggest weekly rise and fall ·
//   biggest climb in the European ranking this week · upset of the week · Europe's number one ·
//   title races from the season simulation · today's biggest matches by combined Elo.
import {shownPct} from '../web/sim-engine.mjs';
import {splitRepeats, oneStoryPerClub, sameMatch} from './daily-repeat.mjs';
import fs from 'node:fs';
import {ZONE_NAMES} from '../web/sim-engine.mjs';
// Same rounding as web/global.js eloStep: one decimal, symmetric for gains and losses.
const eloStep = x => x == null || !isFinite(x) ? x : Math.sign(x) * Math.round(Math.abs(x) * 10 + 1e-9) / 10;

const [SIM = 'sim-out', OUT = 'daily.json', BASE = 'https://ordinal-xi.yaws99.workers.dev'] = process.argv.slice(2);
const get = async p => { const r = await fetch(BASE + p, {headers: {'cache-control': 'no-cache'}}); if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); };
const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const DAY = 86400000, now = Date.now(), iso = t => new Date(t).toISOString().slice(0, 10), weekAgo = iso(now - 7 * DAY);
const f1 = v => v.toFixed(1), pct = p => shownPct(p).toFixed(p >= 0.995 ? 0 : 1) + '%', pctTr = p => '%' + pct(p).slice(0, -1).replace('.', ',');
const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

const live = await get('/api/elo/live');
const DISPLAY = JSON.parse(fs.readFileSync(new URL('../web/global.js', import.meta.url), 'utf8').match(/const DISPLAY_NAMES=(\{.*?\});/s)[1].replace(/'/g, '"'));
const rows = live.clubs.rows, name = new Map(rows.map(r => [r[6], DISPLAY[r[0]] || r[0]])), eloNow = new Map(rows.map(r => [r[6], r[2]]));
const globalJs = fs.readFileSync(new URL('../web/global.js', import.meta.url), 'utf8');
const uefa = new Set(globalJs.match(/federationCountries=\{\s*uefa:'([^']+)'/)[1].split(' '));
const catalog = read('web/history/clubs/teams.json'), country = new Map(catalog.map(c => [c[0], c[2]]));
const year = Math.max(...fs.readdirSync(new URL('../web/', import.meta.url)).filter(f => /^clubs-\d{4}\.json$/.test(f)).map(f => +f.slice(6, 10)));
const snap = read(`web/clubs-${year}.json`), ranked = snap.rows.map(r => r[6]);
const slugs = fs.existsSync(new URL('../slugs.json', import.meta.url)) ? read('slugs.json').clubs : {};
const link = id => slugs[id] ? '/teams/' + slugs[id] + '/' : '/team/?type=clubs&id=' + id;

// Elo change over the last 7 days: archived matches in the window plus live results since.
const change = new Map();
for (const id of ranked) {
  let d = 0;
  try { for (const m of read(`web/matches/clubs/${id}.json`)) if (m[0] > weekAgo && m[0] <= live.clubs.baselineDate && m[6] != null) d += m[6]; } catch {}
  change.set(id, d);
}
for (const a of live.clubs.applied || []) if (a.date > weekAgo) for (const [id, v] of [[a.homeId, a.homeDelta], [a.awayId, a.awayDelta]]) if (change.has(id)) change.set(id, change.get(id) + v);
// Stories are about top-flight clubs of the ten leagues with a season simulation (and cup sides).
const TOP10_COUNTRIES = ['england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands', 'belgium', 'turkey', 'greece'];
const topFlight = new Set(TOP10_COUNTRIES.flatMap(c => snap.leagueMembers?.[c] || []));
const movers = ranked.filter(id => eloNow.has(id) && topFlight.has(id)).map(id => ({id, name: name.get(id), elo: +f1(eloNow.get(id)), change: +f1(change.get(id)), href: link(id)}));
const risers = [...movers].sort((a, b) => b.change - a.change).filter(m => m.change > 0).slice(0, 5);
const fallers = [...movers].sort((a, b) => a.change - b.change).filter(m => m.change < 0).slice(0, 5);

// European ranking now and a week ago.
const euro = ranked.filter(id => uefa.has(country.get(id)) && eloNow.has(id));
// Same rule as the pages: Elo to one decimal decides the place; equal shown ratings share it.
const rankBy = f => { const k = id => Math.round(f(id) * 10); return new Map(euro.map(id => [id, 1 + euro.filter(o => k(o) > k(id)).length])); };
const rankNow = rankBy(id => eloNow.get(id)), rankThen = rankBy(id => eloNow.get(id) - change.get(id));
const rankMoves = Object.fromEntries(euro.filter(id => rankNow.get(id) <= 150).map(id => [id, [rankThen.get(id), rankNow.get(id)]]));
// The biggest climb in the European top 150 over 7 days (home page strip).
const mover = (() => { const c = euro.filter(id => rankNow.get(id) <= 150 && rankThen.get(id) - rankNow.get(id) > 0).sort((a, b) => (rankThen.get(b) - rankNow.get(b)) - (rankThen.get(a) - rankNow.get(a)) || rankNow.get(a) - rankNow.get(b))[0];
  return c ? {id: c, name: name.get(c), href: link(c), from: rankThen.get(c), to: rankNow.get(c), change: +f1(change.get(c))} : null; })();
const climbs = euro.filter(id => rankNow.get(id) <= 40).map(id => ({id, from: rankThen.get(id), to: rankNow.get(id)})).filter(c => c.from - c.to >= 3).sort((a, b) => (b.from - b.to) - (a.from - a.to));

// All-time highs (weekly closes in the archive) against today's live Elo.
const peaks = read('web/peaks-clubs.json').rows;
const near = peaks.filter(p => eloNow.has(p[0]) && topFlight.has(p[0])).map(p => ({id: p[0], name: name.get(p[0]) || p[1], elo: +f1(eloNow.get(p[0])), peak: p[3], week: p[4], gap: +f1(p[3] - eloNow.get(p[0])), href: link(p[0])}))
  .filter(p => p.gap <= 15).sort((a, b) => a.gap - b.gap).slice(0, 6);

// Upset of the week: the lowest pre-match chance of winning that still won (review Dec 2026: this used the
// expected score, win + half the draw, and estimates recorded after kickoff). Now the chance is the published
// win probability, from the same stored estimate and the same rounding as the Live, match and team pages, and
// only estimates locked before kickoff (verified) count.
const wdl = (e, dr) => { const d = 4 * dr * e * (1 - e); return [e - d / 2, d, 1 - e - d / 2]; };
const pct100 = p => { const q = p.map(n => Math.floor(n * 100)), rest = 100 - q.reduce((a, b) => a + b, 0);
  p.map((n, i) => [n * 100 - q[i], i]).sort((a, b) => b[0] - a[0]).slice(0, rest).forEach(([, i]) => q[i]++); return q; };
const FINISHED = new Set(['FT', 'AET']);
const days = []; for (let t = now - 7 * DAY; t <= now; t += DAY) days.push(iso(t));
const fixtures = (await Promise.all(days.map(d => get('/api/fixtures?date=' + d).then(x => x.fixtures || []).catch(() => [])))).flat();
const seenFx = new Set(), lateUpsets = [];
const upsets = fixtures.filter(m => !seenFx.has(m.id) && seenFx.add(m.id) && FINISHED.has(m.status) && m.prediction && m.goals?.home != null && m.goals.home !== m.goals.away).map(m => {
  const p = m.prediction, homeWon = m.goals.home > m.goals.away, probs = wdl(p.expectedHome, p.drawRate), shown = pct100(probs);
  const u = {winner: homeWon ? p.homeId : p.awayId, loser: homeWon ? p.awayId : p.homeId, score: homeWon ? `${m.goals.home}–${m.goals.away}` : `${m.goals.away}–${m.goals.home}`,
    chance: homeWon ? probs[0] : probs[2], shown: homeWon ? shown[0] : shown[2], date: m.date.slice(0, 10), fixture: m.id, verified: p.verified === true};
  if (!u.verified) lateUpsets.push(u);
  return u.verified ? u : null;
}).filter(u => u && name.get(u.winner) && name.get(u.loser) && (topFlight.has(u.winner) || topFlight.has(u.loser))).sort((a, b) => a.chance - b.chance);

// Title races from this run of the simulation.
const LEAGUE = {39: 'Premier League', 140: 'LaLiga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1', 94: 'Liga Portugal', 88: 'Eredivisie', 144: 'Pro League', 203: 'Süper Lig', 197: 'Super League'};
const races = [], importance = [];
// Greece and Belgium decide the title in groups or play-offs after the regular season (not simulated):
// their simulated first place is not a title chance, so they are left out of the title stories.
const SPLIT = new Set(Object.entries(read('web/league-rules.json').leagues).filter(([, v]) => v.format === 'split').map(([k]) => k));   // web/league-rules.json
for (const [lid, lname] of Object.entries(LEAGUE)) {
  let s; try { s = JSON.parse(fs.readFileSync(`${SIM}/${lid}.json`)); } catch { continue; }
  const t = [...s.teams].sort((a, b) => b.positions[0] - a.positions[0]);
  const past = (s.history || []).filter(h => Date.parse(h.date) <= now - 6.5 * DAY).at(-1);
  // Archive spellings (Union Saint-Gilloise, not the provider's Union St. Gilloise).
  const nm = (id, fallback) => (id && name.get(id)) || fallback;
  for (const m of s.importance || []) if (Date.parse(m.date) > now) importance.push({...m, homeName: nm(m.homeArchive, m.homeName), awayName: nm(m.awayArchive, m.awayName), top: m.top && {...m.top, name: nm(m.top.archiveId, m.top.name)}, league: +lid, leagueName: lname});
  if (!SPLIT.has(lid)) races.push({league: +lid, name: lname, leader: t[0].name, leaderId: t[0].archiveId, p: t[0].positions[0], second: t[1]?.name, p2: t[1]?.positions[0] || 0,
    weekChange: past ? t[0].positions[0] - (past.title[t[0].providerId] || 0) : null});
}

// Match impact: every finished top-flight match of the last three days, with each side's Elo change
// and, in the simulated leagues, what the match alone did to its title chance: the figure of the Match Impact
// page. The change over the whole window, other results included, is a list of its own (periodTitles).
const impacts = [], periodTitles = [];
const covered = {from: new Date(now - 3 * DAY).toISOString().slice(0, 10), to: live.clubs.through};   // match days (UTC) of the impact list; the page prints them
{
  const simOf = {};
  for (const lid of Object.keys(LEAGUE)) { try { simOf[lid] = JSON.parse(fs.readFileSync(`${SIM}/${lid}.json`)); } catch {} }
  const since = covered.from;
  for (const a of live.clubs.applied || []) {
    if (a.date < since || !(topFlight.has(a.homeId) || topFlight.has(a.awayId))) continue;
    const [, , , gh, ga] = String(a.fingerprint || '').split('|');
    const rec = simOf[String(a.league)]?.impacts?.find(m => m.homeArchive === a.homeId && m.awayArchive === a.awayId && m.date === a.date);
    const side = (id, delta, pid) => {
      const out = {id, name: name.get(id) || id, delta: eloStep(delta), href: link(id)};
      const s = simOf[String(a.league)];
      if (s && !SPLIT.has(String(a.league))) {
        const c = rec?.alone?.[pid];
        if (c) out.title = [c.without.title, c.with.title];
      }
      return out;
    };
    const recorded = Object.values(simOf).some(sm => (sm.impacts || []).some(m => m.homeArchive === a.homeId && m.awayArchive === a.awayId && m.date === a.date));   // link only to a Match Impact that exists
    impacts.push({id: a.id, date: a.date, league: a.league, homeArchive: recorded ? a.homeId : null, awayArchive: recorded ? a.awayId : null, leagueName: LEAGUE[a.league] || null, score: gh != null ? `${gh}–${ga}` : null,
      home: side(a.homeId, a.homeDelta, rec?.home), away: side(a.awayId, a.awayDelta, rec?.away)});
  }
  const weight = m => Math.max(...[m.home, m.away].map(x => Math.max(Math.abs(x.delta), x.title ? 100 * Math.abs(x.title[1] - x.title[0]) : 0)));
  impacts.sort((x, y) => weight(y) - weight(x));
  for (const [lid, s] of Object.entries(simOf)) { if (SPLIT.has(lid)) continue;
    const start = (s.history || []).filter(h => h.date < since).at(-1); if (!start) continue;
    for (const t of s.teams) { const title = [start.title[t.providerId] || 0, t.positions[0]], d = Math.round((shownPct(title[1]) - shownPct(title[0])) * 10) / 10;
      if (Math.abs(d) >= 0.5) periodTitles.push({name: (t.archiveId && name.get(t.archiveId)) || t.name, href: t.archiveId ? link(t.archiveId) : '/sim/?league=' + lid, league: LEAGUE[lid], from: start.date, title, change: d}); } }
  periodTitles.sort((x, y) => Math.abs(y.change) - Math.abs(x.change)).splice(8);
}

// Today's and tomorrow's biggest matches by combined Elo, with the pre-match estimate.
const big = [];
for (const d of [iso(now), iso(now + DAY)]) {
  let day; try { day = await get('/api/fixtures?date=' + d); } catch { continue; }
  for (const m of day.fixtures || []) if (m.status === 'NS' && m.prediction && Date.parse(m.date) > now) {
    const p = m.prediction, e = p.expectedHome, dr = 4 * p.drawRate * e * (1 - e);
    big.push({id: m.id, home: m.home.name, away: m.away.name, league: m.league.name, date: m.date, sum: p.homeElo + p.awayElo, probs: [e - dr / 2, dr, 1 - e - dr / 2].map(x => Math.round(x * 100)),
      homeHref: link(p.homeId), awayHref: link(p.awayId)});
  }
}
big.sort((a, b) => b.sum - a.sum);

// Headlines, most newsworthy first: a category, a short title and one sentence, in English and Turkish.
const H = [];
const add = (kind, en, tr, href, id, figure, clubs) => H.push({kind, id, clubs: clubs || (id ? [id] : []), figure, title: {en: en[0], tr: tr[0]}, text: {en: en[1], tr: tr[1]}, en: en[0] + '. ' + en[1], tr: tr[0] + '. ' + tr[1], href});
// Turkish ablative after a number, by the last word read aloud (2018'den, 1976'dan, 2013'ten); as in web/global.js.
const trFrom = n => { const d = String(n).replace(/\D/g, ''), u = ['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'], t = ['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
  const r = d.split('').reverse(), w = +r[0] ? u[+r[0]] : +r[1] ? t[+r[1]] : +r[2] ? 'yüz' : 'bin', v = (w.match(/[aeıioöuü]/g) || ['e']).at(-1);
  return "'" + (/[fsştkçhp]$/.test(w) ? 't' : 'd') + ('eiöü'.includes(v) ? 'en' : 'an'); };
const n1 = v => v.toLocaleString('en-GB', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const t1 = v => v.toLocaleString('tr-TR', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const month = (d, l) => new Date(d + 'T12:00:00Z').toLocaleString(l, {month: 'long', year: 'numeric', timeZone: 'UTC'});
// A record only when it beats the old one at the shown precision (no '+0.0' records).
for (const p of peaks.filter(p => eloNow.has(p[0]) && Math.round(eloNow.get(p[0]) * 10) > Math.round(p[3] * 10) && topFlight.has(p[0])).slice(0, 2)) {
  const e = eloNow.get(p[0]), nm = name.get(p[0]);
  // How long the record covers: the club's weekly ratings in the archive, from its first recorded year. The claim is
  // "in our records" (from 1976), never "in the club's history" (review Dec 2026). A small chart of the last
  // three years goes with it, with the previous peak.
  let first = null, yrs = null, spark = null;
  try { const h = read(`web/history/clubs/${p[0]}.json`), wk = w => new Date(Date.UTC(1975, 11, 29) + w * 604800000);
    first = Math.max(1976, wk(h[0][0] + 1).getUTCFullYear());   // week 0 starts on 29 Dec 1975: the archive's first year is 1976
    yrs = new Date().getUTCFullYear() - first;
    const tail = h.filter(x => x[0] >= h.at(-1)[0] - 156), step = Math.max(1, Math.ceil(tail.length / 60));
    spark = {from: wk(tail[0][0]).toISOString().slice(0, 10), values: tail.filter((_, i) => i % step === 0 || i === tail.length - 1).map(x => x[1] / 10).concat(+f1(e)), previous: +f1(p[3]), previousDate: p[4]}; } catch {}
  const since = first == null || first <= 1976 ? {en: 'since 1976', tr: '1976\'dan bu yana'} : {en: `in our records (since ${first})`, tr: `kayıtlarımızda (${first}${trFrom(first)} bu yana)`};
  add('RECORD', [yrs >= 2 ? `The strongest ${nm} in ${yrs} years of records` : `The strongest ${nm} on record`, `${n1(e)} Elo, the club's highest ${since.en}: ${n1(e - p[3])} above the previous peak from ${month(p[4], 'en-GB')}.`],
    // Not "broke its 50-year record": the previous peak is often only weeks old. The coverage is 50 years.
    [yrs >= 2 ? `${nm}, ${yrs} yıllık kayıtların en yüksek Elo'suna ulaştı` : `${nm} kayıtlardaki en yüksek Elo'suna ulaştı`, `${t1(e)} Elo; kulübün ${since.tr} en yüksek puanı, ${month(p[4], 'tr-TR')} tarihli önceki zirvenin ${t1(e - p[3])} puan üzerinde.`],
    link(p[0]), p[0], {value: n1(e), label: 'Elo, club record', spark, name: nm});
}
if (upsets[0] && upsets[0].chance < 0.3) { const u = upsets[0], sp = u.shown + '%';
  add('UPSET', [`${name.get(u.winner)} stun ${name.get(u.loser)}`, `${u.score} with a ${sp} chance of winning, locked before kickoff: the biggest surprise of the week.`],
    [`Haftanın sürprizi: ${name.get(u.winner)}`, `${name.get(u.loser)} karşısında ${u.score}; maç öncesi kilitlenen tahminde kazanma ihtimali yalnızca %${u.shown}.`], link(u.winner), u.winner, {value: sp, label: 'chance of winning, locked before kickoff', fixture: u.fixture, date: u.date}); }
// Match of the week: the highest match importance index among matches of the next 7 days. In a break
// (winter, international weeks) the next rounds can be weeks away: then the biggest match of the next
// 30 days is "the biggest upcoming match", dated, and nothing further ahead is a story.
// The importance list itself is sorted too (the match of the week is its first entry, whatever league).
importance.sort((a, b) => b.index - a.index);
const ahead = m => (Date.parse(m.date) - now) / DAY;
const soon = importance.filter(m => ahead(m) > 0 && m.index >= 5 && m.top).sort((a, b) => b.index - a.index);
const mow = soon.find(m => ahead(m) <= 7) || soon.find(m => ahead(m) <= 30);
if (mow) {
  const week = ahead(mow) <= 7, day = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam'}).format(new Date(mow.date)),
    gun = new Intl.DateTimeFormat('tr-TR', {day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul'}).format(new Date(mow.date));
  // What is at stake, in words a reader would use ("title chance", "relegation risk").
  const split = SPLIT.has(String(mow.league)), z = mow.top.zone;
  const STAKE = {title: split ? ['chance of finishing the regular season top', 'normal sezonu zirvede bitirme ihtimali'] : ['title chance', 'şampiyonluk ihtimali'],
    champions: ['Champions League chance', 'Şampiyonlar Ligi ihtimali'], 'champions-q': ['chance of a Champions League qualifying place', 'Şampiyonlar Ligi ön eleme ihtimali'],
    europa: ['Europa League chance', 'Avrupa Ligi ihtimali'], 'europa-q': ['chance of a Europa League qualifying place', 'Avrupa Ligi ön eleme ihtimali'],
    conference: ['Conference League chance', 'Konferans Ligi ihtimali'], 'conference-q': ['chance of a Conference League qualifying place', 'Konferans Ligi ön eleme ihtimali'],
    'europe-playoff': ['chance of a European play-off place', 'Avrupa play-off ihtimali'], 'europe-q': ['chance of a European qualifying place', 'Avrupa ön eleme ihtimali'],
    relegation: ['relegation risk', 'küme düşme riski'], 'relegation-playoff': ['risk of the relegation play-off', 'düşme play-off riski']};
  const stake = z.startsWith('group:') ? ['chance of the ' + ((z.match(/\(([^)]*)\)/) || [, 'group'])[1]).toLowerCase(), 'grup ihtimali'] : STAKE[z] || ['chance of a top place', 'üst sıra ihtimali'];
  const tm = mow.top, isHome = tm.team === mow.home || tm.name === mow.homeName, isAway = tm.team === mow.away || tm.name === mow.awayName;
  const opp = isHome ? mow.awayName : mow.homeName, p = x => (x * 100).toFixed(1) + '%', pt = x => '%' + (x * 100).toFixed(1).replace('.', ',');
  const ifWin = isHome ? tm.ifHomeWin : tm.ifAwayWin, ifLose = isHome ? tm.ifAwayWin : tm.ifHomeWin, imp = mow.index.toFixed(1);
  const known = (isHome || isAway) && ifWin != null && ifLose != null;
  const when = week ? '' : ` (${day})`, ne = week ? '' : ` (${gun})`;
  add('BIG MATCH', [known ? `${tm.name} face a defining test against ${opp}${when}` : `${mow.homeName} – ${mow.awayName} could shape ${tm.name}'s season${when}`,
      (known ? `A win would put their ${stake[0]} at ${p(ifWin)}, a defeat at ${p(ifLose)}.` : `${tm.name}'s ${stake[0]} moves ${(Math.abs(tm.swing) * 100).toFixed(1)} points between a home and an away win.`)
      + ` ${mow.leagueName}; importance ${imp}, the highest of ${week ? 'the week' : 'the coming month'}.`],
    [known ? `${tm.name} için kritik sınav: ${opp}${ne}` : `${mow.homeName} – ${mow.awayName}, ${tm.name} için belirleyici olabilir${ne}`,
      (known ? `Galibiyet ${stake[1]}ni ${pt(ifWin)} yapar, yenilgi ${pt(ifLose)}.` : `Ev sahibi ve deplasman galibiyeti arasında ${tm.name} için ${stake[1]} ${(Math.abs(tm.swing) * 100).toFixed(1).replace('.', ',')} puan değişiyor.`)
      + ` ${mow.leagueName}; önem ${imp.replace('.', ',')}, ${week ? 'haftanın' : 'önümüzdeki ayın'} en yükseği.`],
    '/sim/?league=' + mow.league, null, {value: imp, label: 'match importance' + (week ? '' : ', ' + day), date: mow.date});
}
const swing = races.filter(r => r.weekChange != null && Math.abs(r.weekChange) >= 0.05).sort((a, b) => Math.abs(b.weekChange) - Math.abs(a.weekChange))[0];
if (swing) { const up = swing.weekChange > 0, d = f1(Math.abs(swing.weekChange) * 100);
  add('TITLE RACE', [`${swing.leader}'s ${swing.name} title chance ${up ? 'climbs' : 'slips'} to ${pct(swing.p)}`, `${up ? 'Up' : 'Down'} ${d} points in a week, in 20,000 simulated seasons.`],
    [`${swing.leader}: şampiyonluk ihtimali ${up ? 'yükseldi' : 'düştü'}, ${pctTr(swing.p)}`, `${swing.name}: bir haftada ${up ? '+' : '−'}${String(d).replace('.', ',')} puan.`], '/sim/?league=' + swing.league, null, {value: pct(swing.p), label: 'title chance'}); }
// One story per club and event (review Dec 2026: Newcastle's week appeared four times). The biggest
// riser's Elo, its climb in Europe and the match behind it are one headline; the climb is a story of
// its own only for another club.
const weekMatch = id => { let best = null;
  for (const a of live.clubs.applied || []) { if (a.date < weekAgo || (a.homeId !== id && a.awayId !== id)) continue;
    const home = a.homeId === id, d = home ? a.homeDelta : a.awayDelta; if (!best || Math.abs(d) > Math.abs(best.d)) best = {a, home, d}; }
  // The archive holds the first days of the window (its matches are not in the live list).
  try { for (const m of read(`web/matches/clubs/${id}.json`)) if (m[0] > weekAgo && m[0] <= live.clubs.baselineDate && m[6] != null && (!best || Math.abs(m[6]) > Math.abs(best.d))) best = {home: m[3] === 'H', d: m[6], date: m[0], opp: m[10], gh: m[3] === 'H' ? m[4] : m[5], ga: m[3] === 'H' ? m[5] : m[4]}; } catch {}
  if (!best) return null; if (best.a) { const [, , , gh, ga] = String(best.a.fingerprint || '').split('|'); if (gh == null) return null; Object.assign(best, {gh, ga, date: best.a.date, opp: best.home ? best.a.awayId : best.a.homeId}); }
  const {gh, ga} = best, opp = name.get(best.opp); if (!opp) return null;
  const f = best.home ? +gh : +ga, g = best.home ? +ga : +gh, res = f > g ? 'win' : f < g ? 'defeat' : 'draw', sc = Math.max(f, g) + '–' + Math.min(f, g);
  const en = best.home ? `a ${sc} home ${res} ${res === 'win' ? 'over' : res === 'draw' ? 'with' : 'to'} ${opp}` : `a ${sc} ${res} at ${opp}`;
  return {en, d: best.d, key: best.date + '|' + [id, best.opp].sort().join('|'), tr: `${opp} karşısında${best.home ? ' iç sahada' : ' deplasmanda'} ${f}–${g} ${res === 'win' ? 'galibiyet' : res === 'draw' ? 'beraberlik' : 'yenilgi'}`}; };
// What share of the week's change one match explains, said as it is: "most" only above half, else the number
// (20 Dec 2026: "most of it from Venezia" when that match gave 6.4 of Monza's 16.5).
const part = (m, change) => !m ? null : Math.abs(m.d) > Math.abs(change) / 2 ? {en: ', most of them in ' + m.en, tr: '; çoğu ' + m.tr + ' ile'} : {en: `, ${n1(Math.abs(m.d))} of them in ${m.en}`, tr: `; ${t1(Math.abs(m.d))} puanı ${m.tr} ile`};
const told = new Set();
const upM = risers[0] && weekMatch(risers[0].id), downM = fallers[0] && weekMatch(fallers[0].id);
const pair = risers[0]?.change >= 8 && fallers[0]?.change <= -8 && sameMatch(upM, downM, risers[0].change, fallers[0].change);
if (pair) { const r = risers[0], f = fallers[0];
  add('RISING', [`One match, the week's biggest gain and fall: ${r.name} up, ${f.name} down`, `${n1(r.change)} rating points gained and ${n1(-f.change)} lost among top-flight clubs, most of them in ${upM.en}.`],
    [`Tek maç, haftanın en büyük yükselişi ve düşüşü: ${r.name} yukarı, ${f.name} aşağı`, `Büyük kulüpler arasında ${t1(r.change)} Elo kazanıldı, ${t1(-f.change)} kaybedildi; çoğu ${upM.tr} ile.`], r.href, r.id, {value: '+' + n1(r.change), label: 'Elo in 7 days'}, [r.id, f.id]);
  told.add(r.id); told.add(f.id); }
if (!pair && risers[0] && risers[0].change >= 8) { const r = risers[0], c = climbs.find(x => x.id === r.id), m = weekMatch(r.id);
  if (c) add('RISING', [`${r.name} climb to ${ordinal(c.to)} in Europe`, `Up from ${ordinal(c.from)} a week ago after gaining ${n1(r.change)} rating points${part(m, r.change)?.en || ''}.`],
    [`${r.name} Avrupa'da ${c.to}. sıraya yükseldi`, `Bu hafta +${t1(r.change)} Elo${part(m, r.change)?.tr || ''}; bir hafta önce ${c.from}. sıradaydı.`], r.href, r.id, {value: '#' + c.to, label: 'in Europe, up from #' + c.from + ' (+' + n1(r.change) + ' Elo)'});
  else add('RISING', [`${r.name} make the week's biggest gain`, `${n1(r.change)} rating points among top-flight clubs${part(m, r.change)?.en || ''}.`],
    [`${r.name} ${t1(r.change)} Elo kazandı`, `Bu hafta büyük kulüpler arasındaki en büyük yükseliş${part(m, r.change)?.tr || ''}.`], r.href, r.id, {value: '+' + n1(r.change), label: 'Elo in 7 days'});
  told.add(r.id); }
if (!pair && fallers[0] && fallers[0].change <= -8) { const r = fallers[0], m = weekMatch(r.id);
  add('DECLINING', [`${r.name} suffer the week's biggest fall`, `${n1(-r.change)} rating points lost among top-flight clubs${part(m, r.change)?.en || ''}.`],
    [`${r.name} ${t1(-r.change)} Elo kaybetti`, `Bu hafta büyük kulüpler arasındaki en büyük düşüş${part(m, r.change)?.tr || ''}.`], r.href, r.id, {value: '−' + n1(-r.change), label: 'Elo in 7 days'}); told.add(r.id); }
{ const c = climbs.find(x => !told.has(x.id));
  if (c) add('RISING', [`${name.get(c.id)} climb to ${ordinal(c.to)} in Europe`, `Up from ${ordinal(c.from)} a week ago.`],
    [`${name.get(c.id)} Avrupa'da ${c.to}. sıraya yükseldi`, `Bir hafta önce ${c.from}. sıradaydı.`], link(c.id), c.id, {value: '#' + c.to, label: 'in Europe, up from #' + c.from}); if (c) told.add(c.id); }
try {
// Big clubs passing each other in Europe's ranking this week (both in the top 20 now).
const pass = euro.filter(a => rankNow.get(a) <= 20 && !told.has(a)).flatMap(a => euro.filter(b => rankNow.get(b) <= 20 && rankThen.get(a) > rankThen.get(b) && rankNow.get(a) < rankNow.get(b)).map(b => ({a, b})))
  .sort((x, y) => rankNow.get(x.a) - rankNow.get(y.a))[0];
if (pass) add('OVERTAKE', [`${name.get(pass.a)} move above ${name.get(pass.b)}`, `Now ${ordinal(rankNow.get(pass.a))} in Europe; a week ago ${name.get(pass.b)} were ahead of them.`],
  [`${name.get(pass.a)}, ${name.get(pass.b)} takımını geçti`, `Artık Avrupa'da ${rankNow.get(pass.a)}. sırada; bir hafta önce ${name.get(pass.b)} öndeydi.`], link(pass.a), pass.a, {value: ordinal(rankNow.get(pass.a)), label: 'in Europe'});
// A top-flight club at its lowest level in at least ten years of weekly closes.
const lows = [];
for (const id of topFlight) {
  if (!eloNow.has(id)) continue;
  let h; try { h = read(`web/history/clubs/${id}.json`); } catch { continue; }
  if (h.length < 520) continue;
  const last = h.slice(-520), floor = Math.min(...last.map(p => p[1] / 10));
  if (eloNow.get(id) < floor) { const below = h.slice(0, -520).filter(p => p[1] / 10 <= eloNow.get(id)).at(-1); lows.push({id, e: eloNow.get(id), since: below ? below[0] : null, peak: Math.max(...h.map(p => p[1] / 10))}); }
}
const low = lows.sort((a, b) => b.peak - a.peak)[0];
if (low) { const wk = n => new Date(Date.UTC(1975, 11, 29) + n * 7 * DAY).toISOString().slice(0, 10);
  const yrs = low.since ? Math.floor((now - Date.parse(wk(low.since))) / (365.25 * DAY)) : null;
  add('LOW', [`${name.get(low.id)} at their lowest in ${yrs ? yrs + ' years' : 'the archive'}`, `${n1(low.e)} Elo${low.since ? ', the lowest since ' + month(wk(low.since), 'en-GB') : ''}.`],
    [`${name.get(low.id)} ${yrs ? yrs + ' yılın' : 'arşivin'} en düşük seviyesinde`, `${t1(low.e)} Elo${low.since ? '; ' + month(wk(low.since), 'tr-TR') + trFrom(wk(low.since).slice(0, 4)) + ' bu yana en düşük' : ''}.`], link(low.id), low.id, {value: n1(low.e), label: 'Elo'}); }
} catch (e) { console.error('overtake/low stories skipped:', e.message); }
const close = races.filter(r => r.p < 0.6).sort((a, b) => a.p - b.p)[0];
if (close) add('TITLE RACE', [`${close.name} has the closest title race of the ten leagues we simulate`, `${close.leader} win it in ${pct(close.p)} of 20,000 simulated seasons, ${close.second} in ${pct(close.p2)}.`],
  [`En çekişmeli yarış: ${close.name}`, `20.000 simüle sezonda ${close.leader} ${pctTr(close.p)}, ${close.second} ${pctTr(close.p2)}.`], '/sim/?league=' + close.league, null, {value: pct(close.p), label: close.leader + ' title chance'});
// Europe's number one is news only when it changed this week.
const topEuro = [...euro].sort((a, b) => eloNow.get(b) - eloNow.get(a));
if (topEuro.length > 1 && rankThen.get(topEuro[0]) > 1) { const g = eloNow.get(topEuro[0]) - eloNow.get(topEuro[1]);
  add('MILESTONE', [`${name.get(topEuro[0])} are Europe's new number one`, `${n1(g)} Elo ahead of ${name.get(topEuro[1])}; ${ordinal(rankThen.get(topEuro[0]))} a week ago.`],
    [`Avrupa'nın yeni lideri ${name.get(topEuro[0])}`, `${name.get(topEuro[1])} karşısında ${t1(g)} Elo önde; bir hafta önce ${rankThen.get(topEuro[0])}. sıradaydı.`], link(topEuro[0]), topEuro[0], {value: n1(eloNow.get(topEuro[0])), label: 'Elo, number one in Europe'}); }

// Which results this edition includes: the page compares it with the live Elo and says when newer
// results are not in yet.
const appliedAll = live.clubs.applied || [], lastA = appliedAll.slice().sort((x, y) => String(x.date).localeCompare(String(y.date))).at(-1);
const resultsThrough = {count: appliedAll.length, ids: appliedAll.map(a => a.id), last: lastA ? {date: lastA.date, home: name.get(lastA.homeId) || '', away: name.get(lastA.awayId) || '', score: String(lastA.fingerprint).split('|').slice(3).join('–')} : null};
// Quality gate (review Dec 2026: an upset story printed the expected score as a chance of winning, from an
// estimate recorded after kickoff). Before anything is published every headline is checked again against
// sources it was not built from: the team page's own feed, the archive files and the stored estimate. A
// headline that fails is left out, and the reason is printed in the run summary and kept in rejected.
const rejected = [];
{
  const numbers = x => (x.match(/\d+(?:[.,]\d+)*/g) || []).map(v => v.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')).map(Number).filter(n => !Number.isNaN(n)).sort((a, b) => a - b).join(' ');
  const teamElo = new Map();
  const feedElo = async id => { if (!teamElo.has(id)) teamElo.set(id, await get('/api/fixtures/team/clubs/' + id).then(d => d.live?.elo ?? null).catch(() => null)); return teamElo.get(id); };
  const keep = [];
  for (const h of H) {
    const why = [];
    // the two languages carry the same figures
    if (numbers(h.en) !== numbers(h.tr)) why.push(`figures differ between English and Turkish (${numbers(h.en)} / ${numbers(h.tr)})`);
    if (h.id && !name.get(h.id)) why.push('club unknown');
    if ((h.kind === 'RECORD' || h.kind === 'LOW') && h.id) {
      const fe = await feedElo(h.id), v = +String(h.figure?.value).replace(/,/g, '');
      if (fe == null) why.push('team page feed unavailable');
      else if (Math.round(fe * 10) !== Math.round(v * 10)) why.push(`Elo ${v} differs from the team page (${f1(fe)})`);
      let hist = null; try { hist = read(`web/history/clubs/${h.id}.json`); } catch {}
      if (!hist?.length) why.push('no archive history to check against');
      else if (h.kind === 'RECORD') {
        const top = Math.max(...hist.map(x => x[1] / 10));
        if (!(Math.round(v * 10) > Math.round(top * 10))) why.push(`not a record: archive peak ${f1(top)} ≥ ${v}`);
        const first = Math.max(1976, new Date(Date.UTC(1975, 11, 29) + (hist[0][0] + 1) * 604800000).getUTCFullYear());
        if (!h.en.includes(first <= 1976 ? 'since 1976' : `since ${first}`)) why.push(`coverage should read from ${first}`);
      } else {
        const floor = Math.min(...hist.slice(-520).map(x => x[1] / 10));
        if (!(v < floor)) why.push(`not a 10-year low: ${f1(floor)} ≤ ${v}`);
      }
    }
    if (h.kind === 'UPSET') {
      const fx = fixtures.find(m => m.id === h.figure?.fixture), p = fx?.prediction;
      if (!p) why.push('estimate not found');
      else {
        if (p.verified !== true) why.push('estimate not locked before kickoff');
        const homeWon = fx.goals.home > fx.goals.away, shown = pct100(wdl(p.expectedHome, p.drawRate));
        if (h.figure.value !== (homeWon ? shown[0] : shown[2]) + '%') why.push(`chance ${h.figure.value} differs from the match pages (${homeWon ? shown[0] : shown[2]}%)`);
      }
    }
    if (why.length) rejected.push({kind: h.kind, en: h.en, why}); else keep.push(h);
  }
  H.length = 0; H.push(...keep);
  if (rejected.length) console.log('Quality gate left out:\n' + rejected.map(r => `- ${r.kind}: ${r.en}\n  ${r.why.join('; ')}`).join('\n'));
}
// Stories already told in the editions of the last seven days go to "continuing" (tools/daily-repeat.mjs).
const today = new Date().toISOString().slice(0, 10), editions = [];
for (let i = 1; i <= 7; i++) { const date = new Date(Date.parse(today) - i * DAY).toISOString().slice(0, 10); const e = await get('/api/db/daily/' + date).catch(() => null); if (!e) break; editions.push({...e, date}); }
const {fresh, continuing} = splitRepeats(H, editions);
H.splice(0, H.length, ...oneStoryPerClub(fresh));
// The matches the home page chooses its match to watch from (pickWatch in global.js): the top of each span.
const watch = [...new Set([1, 7, 30].flatMap(d => importance.filter(m => ahead(m) > 0 && ahead(m) <= d).slice(0, d === 1 ? 12 : 5)))].map(({home, away, homeName, awayName, date, index, league, leagueName}) => ({home, away, homeName, awayName, date, index, league, leagueName}));
const out = {generatedAt: new Date().toISOString(), eloThrough: live.clubs.through, covered, resultsThrough, headlines: H.slice(0, 5), allHeadlines: H, continuing, rejected, risers, fallers, nearPeaks: near, bigMatches: big.slice(0, 5), titleRaces: races, importance: importance.slice(0, 8), watch, rankMoves, mover, impacts: impacts.slice(0, 12), periodTitles};
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(JSON.stringify({headlines: out.headlines.map(h => h.en), continuing: continuing.map(h => h.since + ' ' + h.en), risers: risers.length, nearPeaks: near.length, bigMatches: out.bigMatches.length, races: races.length}, null, 1));
