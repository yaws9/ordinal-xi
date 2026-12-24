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
await browser.close();
console.log(problems.length ? problems.map(p => '❌ ' + p).join('\n') : '✅ years, tabs, last match dates and live filters hold after switching and reloading');
process.exit(problems.length ? 1 : 0);
