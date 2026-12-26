// Date consistency on team pages, in a real browser, after each deploy (review Dec 2026: switching a team
// page to 2000 kept a sentence about today - "highest since October 2018", "80th in Europe").
// For each team: the page reached by choosing a past year must read the same as the page opened directly at
// that year, show no line about today, and name no year after the one chosen in its summary.
// npx playwright install chromium && node tools/consistency.mjs [BASE]
import {chromium} from 'playwright';
const BASE = process.argv[2] || 'https://ordinalxi.com';
const CASES = [['besiktas', '2000'], ['galatasaray', '1990'], ['trabzonspor', '2010'], ['arsenal', '2004']];
const browser = await chromium.launch();
const problems = [];
const summary = page => page.evaluate(() => {
  const pick = sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent !== null).map(e => e.innerText.trim()).join(' | ');
  return {
    today: !!document.getElementById('strongestLine') && document.getElementById('strongestLine').offsetParent !== null,
    text: pick('#metrics, #snapshot, #context, #freshness, #periodText, #yearText, #chartTitle, #recentFive'),
    year: document.getElementById('year')?.value,
  };
});
for (const [team, year] of CASES) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  // 1. Open the current year, let everything load, then choose the past year.
  await page.goto(`${BASE}/teams/${team}/?lang=tr`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
  await page.waitForTimeout(2500);
  await page.selectOption('#year', year).catch(() => problems.push(`${team}: year ${year} not offered`));
  await page.waitForTimeout(4000);
  const switched = await summary(page);
  // 2. The same year opened directly.
  await page.goto(`${BASE}/teams/${team}/?lang=tr&year=${year}`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
  await page.waitForTimeout(4000);
  const direct = await summary(page);
  const later = t => (t.match(/\b(19[7-9]\d|20[0-4]\d)\b/g) || []).filter(y => +y > +year);
  console.log(`${team} ${year}: switched ${switched.text.length} chars, direct ${direct.text.length} chars`);
  if (switched.today) problems.push(`${team} → ${year}: a line about today is still shown`);
  if (direct.today) problems.push(`${team} ?year=${year}: a line about today is shown`);
  if (switched.text !== direct.text) problems.push(`${team} ${year}: choosing the year and opening it directly differ\n   switched: ${switched.text.slice(0, 300)}\n   direct:   ${direct.text.slice(0, 300)}`);
  const l = later(switched.text);
  if (l.length) problems.push(`${team} ${year}: the summary names later years (${[...new Set(l)].join(', ')})`);
  await context.close();
}
// Current year -> past year -> current year (review 25 Dec 2026: all five tabs were gone until a reload), and the
// last match date (the update of the ratings was shown as the last match, twice).
{
  const context = await browser.newContext({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true}), page = await context.newPage();
  const settle = () => page.waitForTimeout(4000);
  const look = () => page.evaluate(() => ({
    tabs: [...document.querySelectorAll('#profileTabs button')].filter(b => b.getBoundingClientRect().width > 0).length,
    chosen: document.body.dataset.tab || null, year: document.getElementById('year').value,
    text: [...document.querySelectorAll('main > *')].filter(e => e.offsetParent !== null).map(e => e.innerText.trim()).join('\n'),
  }));
  await page.goto(`${BASE}/teams/besiktas/?lang=tr`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await settle();
  const now = (await look()).year;
  for (const tab of ['overview', 'matches']) {
    if (!await page.click(`#profileTabs [data-tab=${tab}]`, {timeout: 5000}).then(() => 1, () => 0)) { problems.push(`besiktas: tab ${tab} cannot be clicked`); continue; }
    await page.waitForTimeout(500);
    const first = await look();
    await page.selectOption('#year', '2000'); await settle();
    const past = await look();
    if (past.tabs) problems.push(`besiktas 2000: ${past.tabs} tabs of the current year still shown`);
    await page.selectOption('#year', now); await settle();
    const again = await look();
    if (again.tabs !== 5 || again.chosen !== tab) problems.push(`besiktas ${now} → 2000 → ${now} (${tab}): ${again.tabs} tabs, chosen ${again.chosen}`);
    if (again.text !== first.text) problems.push(`besiktas ${now} → 2000 → ${now} (${tab}): the page does not read as before`);
  }
  // Every tab still works after the round trip.
  for (const tab of ['history', 'coaches', 'records', 'overview']) { await page.click(`#profileTabs [data-tab=${tab}]`, {timeout: 5000}).catch(() => {}); if ((await look()).chosen !== tab) problems.push(`besiktas: tab ${tab} does not open after a round trip`); }
  // Two past years in a row read like the second one opened directly.
  await page.selectOption('#year', '1990'); await settle(); await page.selectOption('#year', '2015'); await settle();
  const two = (await summary(page)).text;
  await page.reload({waitUntil: 'networkidle'}).catch(() => {}); await settle();
  if ((await look()).year !== '2015') problems.push('besiktas 2015: a reload shows another year');
  if ((await summary(page)).text !== two) problems.push('besiktas 1990 → 2015: differs from 2015 reloaded');
  // Browser back returns to the year that was left.
  await page.goto(`${BASE}/changelog/`, {waitUntil: 'networkidle'}).catch(() => {}); await page.goBack({waitUntil: 'networkidle'}).catch(() => {}); await settle();
  if ((await look()).year !== '2015') problems.push('besiktas 2015: browser back shows another year');
  // Last match: the newest row of the match list, on the summary card and in the records.
  await page.goto(`${BASE}/teams/besiktas/?lang=en`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await settle();
  const dates = await page.evaluate(() => {
    const said = s => [...(document.querySelector(s)?.textContent || '').matchAll(/Last match · (\d+ \w+ \d{4}|\w+ \d+, \d{4})/g)].map(m => new Date(m[1] + ' 12:00 UTC').toISOString().slice(0, 10));
    return {card: said('#snapshot'), records: said('#metrics'), list: document.querySelector('#matches tr')?.textContent.match(/\d{4}-\d{2}-\d{2}/)?.[0]};
  });
  console.log('besiktas last match', JSON.stringify(dates));
  if (!dates.list || dates.card[0] !== dates.list || dates.records[0] !== dates.list) problems.push('besiktas: last match date differs ' + JSON.stringify(dates));
  await context.close();
}
// The live page's filters live in its address: reloading shows the same list.
{
  const context = await browser.newContext({viewport: {width: 390, height: 844}}), page = await context.newPage();
  const state = () => page.evaluate(() => ({status: document.getElementById('status').value, league: document.getElementById('league').value, date: document.getElementById('date').value, q: location.search}));
  const past = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  await page.goto(`${BASE}/live/?date=${past}`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2000);
  await page.selectOption('#status', 'finished');
  const league = await page.evaluate(() => document.getElementById('league').options[1]?.value || '');
  if (league) await page.selectOption('#league', league);
  for (const status of ['finished', 'live']) {
    await page.selectOption('#status', status);
    const before = await state();
    if (!before.q.includes('status=' + status) || (status === 'live') === before.q.includes('date=')) problems.push(`live page, ${status}: address is ${before.q}`);
    await page.reload({waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(2000);
    const after = await state();
    if (after.status !== status || after.league !== league || (status === 'finished' && after.date !== past)) problems.push(`live page, ${status}: after a reload ${JSON.stringify(after)}`);
  }
  await context.close();
}
// "Live" lists only what is being played now (review 25 Dec 2026: a match stuck in play on the chosen past day was
// listed). The feed is replaced here, so the check does not depend on the day's matches.
{
  const context = await browser.newContext({viewport: {width: 390, height: 844}}), page = await context.newPage();
  const day = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), team = id => ({id, name: 'Club ' + id});
  await page.route('**/api/fixtures?date=*', r => { const date = new URL(r.request().url()).searchParams.get('date');
    const m = (id, status) => ({id, date: date + 'T12:00:00Z', status, elapsed: 84, league: {id: 322, name: 'League', country: 'Country'}, home: team(id * 10), away: team(id * 10 + 1), goals: {home: 1, away: 0}, score: {}});
    return r.fulfill({json: {updatedAt: new Date().toISOString(), fixtures: date === day(0) ? [m(1, '2H')] : date === day(5) ? [m(2, '2H'), m(3, 'UNC')] : []}}); });
  await page.goto(`${BASE}/live/?lang=tr&date=${day(5)}`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(1500);
  const text = await page.innerText('#scores');
  if (!text.includes('Durum doğrulanmadı')) problems.push('live page: a match without a confirmed end is not marked "Durum doğrulanmadı"');
  await page.selectOption('#status', 'live'); await page.waitForTimeout(500);
  const list = await page.innerText('#scores'), label = await page.evaluate(() => document.querySelector('#status option[value=live]').textContent);
  if (!list.includes('Club 10') || list.includes('Club 20') || list.includes('Club 30')) problems.push('live page: the live filter lists a match of a past day: ' + list.replace(/\s+/g, ' ').slice(0, 160));
  if (!label.includes('(1)')) problems.push(`live page: the filter says "${label}" for one match in play`);
  await context.close();
}
// Simulation: a visitor's scenario gives the figures the page published, and its address brings it back.
{
  const context = await browser.newContext({viewport: {width: 390, height: 844}}), page = await context.newPage();
  const settle = () => page.waitForFunction(() => document.querySelector('#scenarioOut table'), null, {timeout: 90000}).catch(() => problems.push('simulation: the scenario gave no table'));
  await page.goto(`${BASE}/sim/?league=203&lang=en`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2000);
  const order = await page.evaluate(() => ['#simTable', '.scenario', '.importance', '.keyMatches', '.titleFig'].map(s => document.querySelector(s)).filter(Boolean).map(e => e.getBoundingClientRect().top));
  if (order.some((v, i) => i && v < order[i - 1])) problems.push('simulation: the order is not table, scenario, important matches, key matches, chart');
  const key = await page.evaluate(() => { const li = document.querySelector('.keyMatches li'); if (!li) return null;
    const v = [...li.textContent.matchAll(/→ ([<>]?[\d.]+%|—)/g)].map(m => m[1]);
    return {match: li.querySelector('strong').textContent, line: li.innerText, v}; });
  if (key) {
    const row = page.locator('.pick', {hasText: key.match}).first(), club = key.line.split('\n')[1].replace(/ (title chance|chance of 1st).*/, '');
    for (const [i, sign] of ['1', 'X', '2'].entries()) {
      await row.locator('button', {hasText: sign}).first().click(); await page.waitForTimeout(300); await settle();
      const got = await page.evaluate(c => [...document.querySelectorAll('.scen tbody tr')].find(r => r.cells[0].textContent === c)?.querySelector('.z0')?.textContent.split(' ')[0], club);
      if (got !== key.v[i]) problems.push(`simulation: ${key.match}, ${sign}: published ${club} ${key.v[i]}, scenario ${got}`);
    }
    const url = page.url(), out = await page.innerText('#scenarioOut');
    if (!/picks=\d+-\d+-2/.test(url)) problems.push('simulation: the picks are not in the address: ' + url);
    if (!await page.isVisible('#copyScenario') || !await page.isVisible('#imageScenario')) problems.push('simulation: copy link or download image is missing');
    const [file] = await Promise.all([page.waitForEvent('download', {timeout: 20000}).catch(() => null), page.click('#imageScenario').catch(() => {})]);
    if (!file) problems.push('simulation: no image is downloaded');
    const second = await context.newPage(); await second.goto(url, {waitUntil: 'networkidle'}).catch(() => {});
    await second.waitForFunction(() => document.querySelector('#scenarioOut table'), null, {timeout: 90000}).catch(() => {});
    if (await second.innerText('#scenarioOut') !== out) problems.push('simulation: the shared address does not show the same scenario');
    const grey = await second.evaluate(() => [...document.querySelectorAll('.scen .noise')].filter(e => !e.textContent.includes('±')).length);
    if (grey) problems.push(`simulation: ${grey} grey values without their margin`);
    console.log(`simulation ${key.match}: ${key.v.join(' / ')}`);
  }
  await context.close();
}
// A shared scenario answers first, for the measure in its address (review 26 Dec 2026: the answer stood 2,512 px down
// and the relegation view still spoke of the title).
{
  const context = await browser.newContext({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true}), page = await context.newPage();
  await page.goto(`${BASE}/sim/?league=203&lang=en`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2000);
  const size = await page.evaluate(() => { const r = document.querySelector('.pickButtons button')?.getBoundingClientRect(); return r && [r.width, r.height]; });
  if (!size || size[0] < 44 || size[1] < 44) problems.push(`simulation: the 1-X-2 buttons are ${size} px on a phone`);
  for (const i of [0, 1]) await page.locator('.pick').nth(i).locator('button').nth(2).click();
  await page.waitForFunction(() => document.querySelector('#scenarioOut table'), null, {timeout: 90000}).catch(() => {});
  const bar = await page.evaluate(() => { scrollTo(0, 0); const b = document.getElementById('scenBar'); return b && b.innerText; });
  if (!/2 matches picked/.test(bar || '')) problems.push('simulation: no result bar on a phone: ' + bar);
  await page.selectOption('#zonePick', {label: 'Relegation'}).catch(() => problems.push('simulation: no relegation measure')); await page.waitForTimeout(500);
  const url = page.url(); if (!url.includes('metric=relegation')) problems.push('simulation: the measure is not in the address: ' + url);
  const open = await context.newPage(); await open.goto(url, {waitUntil: 'networkidle'}).catch(() => {});
  await open.waitForFunction(() => document.querySelector('#scenarioOut table'), null, {timeout: 90000}).catch(() => {});
  const r = await open.evaluate(() => { const val = s => [...document.querySelectorAll(s + ' tbody tr')].map(r => { const c = document.getElementById('zonePick').value, x = r.querySelector('.z' + c)?.textContent.trim().split(' ')[0]; return x === '—' ? 0 : x?.startsWith('<') ? .05 : x?.startsWith('>') ? 99.95 : parseFloat(x); });
    const top = document.getElementById('scenTop'); return {topAt: top && !top.hidden ? Math.round(top.getBoundingClientRect().top + scrollY) : null, top: top?.innerText || '', says: document.querySelector('.scenSays')?.innerText || '', table: val('#simTable'), scen: val('.scen')}; });
  if (r.topAt == null || r.topAt > 500 || !/→|move no club/.test(r.top)) problems.push(`simulation: a shared scenario does not answer on the first screen (${r.topAt}px) ${r.top.slice(0, 80)}`);
  const hist = await open.evaluate(() => document.getElementById('histBox')?.innerText || ''); if (!/Relegation/.test(hist)) problems.push('simulation: the chart does not follow the measure: ' + hist.slice(0, 80));
  // Nine picks: the rest opens on a tap.
  for (let i = 0; i < 5; i++) await open.locator('.pick').nth(i).locator('button').nth(1).click(); await open.waitForTimeout(1500);
  if (!await open.locator('.stMore summary').count()) problems.push('simulation: the further picks of a shared scenario cannot be opened');
  if (!/relegation chance/.test(r.says)) problems.push('simulation: the relegation view says: ' + r.says);
  for (const k of ['table', 'scen']) if (!r[k].length || r[k].some((v, i) => i && v > r[k][i - 1])) problems.push(`simulation: the ${k} is not in order of the relegation chance: ${r[k].slice(0, 6)}`);
  await context.close();
}
// The language of the address holds on the next page, and a match shows one title change on the Daily and on its own page.
{
  const context = await browser.newContext({viewport: {width: 1280, height: 720}, locale: 'en-GB'}), page = await context.newPage();
  await page.goto(`${BASE}/daily/?lang=tr`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(1500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('table.impact tr')].map(r => ({href: r.querySelector('a[href^="/match/?"]')?.getAttribute('href'), v: [...r.innerText.matchAll(/%([\d,]+) → %([\d,]+)/g)].map(m => m[1] + '>' + m[2])})).filter(r => r.href && r.v.length).slice(0, 3));
  await page.goto(`${BASE}/match/`, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(1500);
  const lang = await page.evaluate(() => document.documentElement.lang); if (lang !== 'tr') problems.push(`language: after a Turkish page the next one opens in ${lang}`);
  for (const row of rows) {
    await page.goto(BASE + row.href, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(2500);
    const seen = await page.evaluate(() => [...document.querySelectorAll('table.mi')].filter(t => !t.closest('details')).flatMap(t => [...t.rows].filter(r => r.cells[0].textContent === 'Şampiyonluk').map(r => r.cells[1].textContent.replace('%', '') + '>' + r.cells[2].textContent.replace('%', ''))));
    if (row.v.some(v => !seen.includes(v))) problems.push(`match impact: the Daily shows ${row.v}, the match page ${seen} (${row.href})`);
  }
  console.log('match impact compared on', rows.length, 'matches');
  await page.goto(`${BASE}/live/?status=live`, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(1000);
  if (await page.isVisible('#date')) problems.push('live page: a date is shown beside the live list');
  await context.close();
}
// Review of 26 Dec 2026: the match tool, favourites, search and the Daily's dates, as a reader uses them.
{
  const context = await browser.newContext({viewport: {width: 1280, height: 900}}), page = await context.newPage();
  const choose = (sel, name) => page.evaluate(([s, n]) => { const e = document.getElementById(s), o = [...e.options].find(o => o.text.includes(n)); if (!o) return false; e.value = o.value; e.onchange(); return true; }, [sel, name]);
  const odds = () => page.evaluate(() => document.getElementById('scenarioOdds').innerText.match(/\d+%/g)?.map(x => parseInt(x)) || document.querySelector('#scenarioOdds [aria-label]').getAttribute('aria-label').match(/\d+%/g).map(x => parseInt(x)));
  const ground = on => page.evaluate(v => { const e = document.getElementById('neutral'); e.checked = v; e.onchange(); }, on);
  await page.goto(`${BASE}/?lang=en&confederation=uefa`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2500);
  for (const [a, b] of [['Arsenal', 'Barcelona'], ['Arsenal', 'Liverpool']]) {
    if (!await choose('home', a) || !await choose('away', b)) { problems.push(`match tool: ${a} or ${b} is not in the list`); continue; }
    await ground(false); const home = await odds(); await ground(true); const flat = await odds();
    await choose('home', b); await choose('away', a); const turned = (await odds()).reverse();
    if (home[0] <= flat[0]) problems.push(`match tool: ${a} - ${b} is ${home[0]}% at home and ${flat[0]}% on neutral ground`);
    if (flat.some((v, i) => Math.abs(v - turned[i]) > 1)) problems.push(`match tool: neutral ground is not symmetric: ${flat} / ${turned}`);
    console.log(`match tool ${a} - ${b}: home ${home.join('/')}, neutral ${flat.join('/')}`);
  }
  const pick = () => page.evaluate(() => ['home', 'away', 'result'].map(k => document.getElementById(k).selectedOptions[0].text).join('|') + document.getElementById('neutral').checked);
  const before = await pick(); await page.reload({waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(2500);
  if (await pick() !== before) problems.push(`match tool: ${before} became ${await pick()} after a reload`);
  await page.goto(`${BASE}/?lang=en&confederation=top-5`, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(2500);
  await page.fill('#search', 'besiktas'); await page.waitForTimeout(400);
  const hit = page.locator('#rows .noHitAll'); if (!await hit.count()) problems.push('search: nothing offered for a club outside the filter'); else { await hit.click(); await page.waitForTimeout(800); if (!/Beşiktaş/.test(await page.innerText('#rows'))) problems.push('search: "show in all leagues" does not show the club'); }
  await page.goto(`${BASE}/?lang=en&confederation=world`, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForTimeout(2000);
  if (await page.locator('#rows .rankRow').count() < 10) problems.push('ranking: the World filter is empty');
  await context.close();
  const phone = await browser.newContext({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true}), p = await phone.newPage();
  await p.goto(`${BASE}/?lang=tr&tab=favs`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await p.waitForTimeout(3000);
  if (await p.locator('.favAdd:visible').count() < 4) problems.push('favourites: the empty panel offers no team to add'); else await p.locator('.favAdd').first().click();
  await p.goto(`${BASE}/?lang=tr`, {waitUntil: 'networkidle'}).catch(() => {}); await p.waitForTimeout(2500);
  const star = p.locator('#rows tr .star').nth(1);
  if (!await star.isVisible()) problems.push('favourites: no star in the ranking on a phone'); else await star.click();
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('elo-atlas:clubs:stars') || '[]').length); if (kept !== 2) problems.push(`favourites: ${kept} of 2 teams kept`);
  const english = await p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).filter(x => /^(Home club|Away club|Result|Today in|More rankings|Ordinal XI on)/.test(x))); if (english.length) problems.push('Turkish page with English labels: ' + english);
  const strip = await p.evaluate(() => document.getElementById('homeStrip')?.innerText || ''); if (/\d,\d{3}\.\d/.test(strip)) problems.push('Turkish strip with an English number: ' + strip);
  const caps = await p.evaluate(() => [...document.querySelectorAll('a,h2,strong')].filter(e => /^(The Daily Ordinal|Ordinal XI)$/.test(e.textContent) && getComputedStyle(e).textTransform === 'uppercase' && e.closest('[lang]').lang === 'tr').length); if (caps) problems.push('brand names written with a Turkish İ');
  const dates = await p.evaluate(() => fetch('/api/db/daily/dates').then(r => r.json()).then(d => d.dates || d).catch(() => []));
  for (const d of dates.filter(x => typeof x === 'string').slice(0, 4)) {
    await p.goto(`${BASE}/daily/?lang=en&date=${d}`, {waitUntil: 'networkidle'}).catch(() => {}); await p.waitForTimeout(1200);
    const title = await p.evaluate(() => document.querySelector('#dCover strong')?.textContent), want = new Date(d + 'T12:00:00Z').toLocaleDateString('en', {dateStyle: 'long'});
    if (title !== want) problems.push(`Daily: the edition of ${d} is headed ${title}`);
  }
  await phone.close();
}
// "What changed this week?" on a club's page: its figures are the simulation's, and its link plays the same scenario.
{
  const context = await browser.newContext({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true}), page = await context.newPage();
  await page.goto(`${BASE}/teams/galatasaray/?lang=en`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(3500);
  const w = await page.evaluate(() => { const b = document.getElementById('clubWeek'); return b && {wide: document.documentElement.scrollWidth, now: b.querySelectorAll('.cwFacts strong')[b.querySelectorAll('.cwFacts strong').length - 1].textContent, title: [...document.querySelectorAll('.snapFact')].find(f => /Title chance/.test(f.textContent))?.querySelector('strong').textContent,
    outs: [...b.querySelectorAll('.cwOuts strong')].map(x => parseFloat(x.textContent)), href: b.querySelector('.cwLink').getAttribute('href')}; });
  if (!w) problems.push('club page: no "What changed this week?"');
  else {
    if (w.wide > 361) problems.push(`club page: the week section makes the page ${w.wide} px wide`);
    if (w.title && w.now !== w.title) problems.push(`club page: the week says ${w.now}, the summary ${w.title}`);
    if (!(w.outs[0] >= w.outs[1] && w.outs[1] >= w.outs[2])) problems.push('club page: win, draw, defeat are ' + w.outs);
    const one = new URL(w.href, BASE); one.searchParams.set('picks', one.searchParams.get('picks').split('_')[0]); one.searchParams.set('lang', 'en');   // the club's own match only
    await page.goto(one.href, {waitUntil: 'networkidle'}).catch(() => {}); await page.waitForFunction(() => document.querySelector('#scenarioOut table'), null, {timeout: 90000}).catch(() => {});
    const seen = await page.evaluate(() => parseFloat([...document.querySelectorAll('.scen tbody tr')].find(r => /Galatasaray/.test(r.cells[0].textContent))?.querySelector('.z0')?.textContent));
    if (seen !== w.outs[0]) problems.push(`club page: a win gives ${w.outs[0]}%, the simulation page ${seen}%`);
    console.log('club week:', w.now, w.outs.join(' / '));
  }
  await context.close();
}
// Tab names: what is shown is what a screen reader says (review 25 Dec 2026: "Elo geçmişiGrafik").
for (const [width, want] of [[390, 'Özet|Grafik|Hocalar'], [1280, 'Özet|Elo geçmişi|Teknik direktörler']]) {
  const context = await browser.newContext({viewport: {width, height: 844}}), page = await context.newPage();
  await page.goto(`${BASE}/teams/besiktas/?lang=tr`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2500);
  const tree = await page.locator('#profileTabs').ariaSnapshot(), names = [...tree.matchAll(/tab "([^"]+)"/g)].map(m => m[1]);
  if (names.length !== 5 || want.split('|').slice(1).some(w => !names.includes(w))) problems.push(`tabs at ${width} px are read as: ${names.join(', ')}`);
  await context.close();
}
await browser.close();
console.log(problems.length ? problems.map(p => '❌ ' + p).join('\n') : '✅ years, tabs, last match dates, live filters, scenarios and tab names hold');
process.exit(problems.length ? 1 : 0);
