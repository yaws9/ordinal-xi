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
await browser.close();
console.log(problems.length ? problems.map(p => '❌ ' + p).join('\n') : '✅ past years read the same however they are reached, with nothing from later');
process.exit(problems.length ? 1 : 0);
