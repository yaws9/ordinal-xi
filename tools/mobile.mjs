// Phone layout check, in a real browser at 360, 390 and 430 px: no page wider than the screen, and the
// first row of the main table high enough on the first screen.
// npx playwright install chromium && node tools/mobile.mjs [BASE]
import {chromium} from 'playwright';
const BASE = process.argv[2] || 'https://ordinalxi.com';
// [path, selector of the main table's first row, highest acceptable top of that row in px]. The first
// page of a run is a first visit and also shows the model notice once (about 45 px).
const PAGES = [
  ['/', '#rows tr', 380], ['/?lang=tr', '#rows tr', 330],
  ['/sim/?league=203', 'table.sim tbody tr', 420], ['/sim/?league=88&lang=tr', 'table.sim tbody tr', 420],
  ['/dynasties/?country=turkey&lang=tr', null], ['/ordinal-index/', null], ['/daily/?lang=tr', null],
  ['/teams/galatasaray/?lang=tr', null], ['/time-machine/', null], ['/performance/', null],
];
const browser = await chromium.launch();
const problems = [];
for (const width of [360, 390, 430]) {
  const context = await browser.newContext({viewport: {width, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  for (const [path, row, maxTop] of PAGES) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(2000);
    const r = await page.evaluate(sel => {
      const el = sel && document.querySelector(sel);
      return {wide: document.documentElement.scrollWidth, top: el ? Math.round(el.getBoundingClientRect().top + scrollY) : null};
    }, row);
    const line = `${width}px ${path}: page ${r.wide}px` + (row ? `, first row at ${r.top ?? '—'}px` : '');
    console.log(line);
    if (r.wide > width + 1) problems.push(`${width}px ${path}: page is ${r.wide}px wide`);
    if (row && (r.top == null || r.top > maxTop)) problems.push(`${width}px ${path}: first row at ${r.top ?? 'missing'}px (limit ${maxTop}px)`);
  }
  await context.close();
}
// Desktop, 1280 px: the simulation table fits its column in its default view.
{
  const context = await browser.newContext({viewport: {width: 1280, height: 900}}), page = await context.newPage();
  for (const path of ['/sim/?league=88', '/sim/?league=203', '/sim/?league=197']) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(2000);
    const r = await page.evaluate(() => { const w = document.querySelector('.simwrap'); return w ? {table: w.scrollWidth, room: w.clientWidth} : null; });
    console.log(`1280px ${path}: table ${r?.table}px in ${r?.room}px`);
    if (!r || r.table > r.room + 1) problems.push(`1280px ${path}: table ${r?.table ?? 'missing'}px wider than its ${r?.room}px`);
  }
  await context.close();
}
await browser.close();
console.log(problems.length ? problems.map(p => '❌ ' + p).join('\n') : '✅ every page fits the screen');
process.exit(problems.length ? 1 : 0);
