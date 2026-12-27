// Phone layout check, in a real browser at 320, 360, 390 and 430 px: no page wider than the screen, and the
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
  ['/teams/galatasaray/?lang=tr', null], ['/time-machine/', null], ['/performance/', null], ['/method/', null], ['/live/', null],
];
const browser = await chromium.launch();
const problems = [];
for (const width of [320, 360, 390, 430]) {
  const context = await browser.newContext({viewport: {width, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  for (const [path, row, maxTop] of PAGES) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(2000);
    const r = await page.evaluate(sel => {
      const el = sel && document.querySelector(sel);
      // Words of the page title cut in two (25 Dec 2026: "The Daily Ordi-nal").
      const cut = [], h = document.querySelector('main h1'), w = h && document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let n; w && (n = w.nextNode());) for (const m of n.data.matchAll(/[\p{L}\p{N}]+/gu)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].map(q => Math.round(q.top))).size > 1) cut.push(m[0]); }
      return {cut, wide: document.documentElement.scrollWidth, top: el ? Math.round(el.getBoundingClientRect().top + scrollY) : null};
    }, row);
    const line = `${width}px ${path}: page ${r.wide}px` + (row ? `, first row at ${r.top ?? '—'}px` : '');
    console.log(line);
    if (r.cut.length) problems.push(`${width}px ${path}: the title breaks inside a word: ${r.cut.join(', ')}`);
    if (r.wide > width + 1) problems.push(`${width}px ${path}: page is ${r.wide}px wide`);
    if (row && width >= 360 && (r.top == null || r.top > maxTop))   // the first-screen limits are set for 360 px and up
      problems.push(`${width}px ${path}: first row at ${r.top ?? 'missing'}px (limit ${maxTop}px)`);
  }
  // A tap that opens a row's details, or a search without a result, leaves the columns as wide as they were
  // (27 Dec 2026: the club names were squeezed to three letters a line).
  for (const [path, rows] of [['/', '#rows'], ['/coaches/', '.coachTable tbody']]) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(2000);
    const w = await page.evaluate(async sel => {
      const row = document.querySelector(sel + ' tr'); if (!row) return null;
      const widths = r => [...r.cells].map(c => Math.round(c.getBoundingClientRect().width)).filter(Boolean);
      const before = widths(row); row.cells[0].click(); await new Promise(r => setTimeout(r, 300));
      const out = {before, after: widths(row), opened: /Detail/.test(row.nextElementSibling?.className || '')};
      const q = sel === '#rows' && document.getElementById('search');
      if (q) { const head = row.closest('table').tHead.rows[0]; q.value = 'zzzz'; q.dispatchEvent(new Event('input', {bubbles: true})); await new Promise(r => setTimeout(r, 500)); out.empty = widths(head); }
      return out;
    }, rows);
    const moved = (a, b) => a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 3);
    if (!w || !w.opened) problems.push(`${width}px ${path}: a tap did not open the row's details`);
    else if (moved(w.before, w.after)) problems.push(`${width}px ${path}: columns move when a row opens (${w.before} -> ${w.after})`);
    if (w?.empty && moved(w.before, w.empty)) problems.push(`${width}px ${path}: columns move when a search finds nothing (${w.before} -> ${w.empty})`);
  }
  // The five profile tabs share one line, in the languages with the longest labels too.
  for (const lang of ['tr', 'en', 'de']) {
    await page.goto(`${BASE}/teams/besiktas/?lang=${lang}`, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(1500);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#profileTabs button')].map(b => { const r = b.getBoundingClientRect(); return {top: Math.round(r.top), right: Math.round(r.right), w: Math.round(r.width), cut: b.scrollWidth > b.clientWidth + 1}; }));
    if (tabs.length !== 5 || tabs.some(b => !b.w || b.top !== tabs[0].top || b.right > width || b.cut)) problems.push(`${width}px team tabs (${lang}): not on one line ${JSON.stringify(tabs)}`);
  }
  await context.close();
}
// Wide desktop, 1440 px: nothing wider than the window.
{
  const context = await browser.newContext({viewport: {width: 1440, height: 900}}), page = await context.newPage();
  for (const [path] of PAGES) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    if (wide > 1441) problems.push(`1440px ${path}: page is ${wide}px wide`);
  }
  await context.close();
}
// Desktop, 1280 x 720: at least seven clubs on the first screen of the home page (review 26 Dec 2026: four).
{
  const context = await browser.newContext({viewport: {width: 1280, height: 720}}), page = await context.newPage();
  for (const path of ['/', '/?lang=tr']) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {}); await page.waitForTimeout(2000);
    const n = await page.evaluate(() => [...document.querySelectorAll('#rows tr')].filter(r => r.getBoundingClientRect().bottom <= innerHeight).length);
    console.log(`1280x720 ${path}: ${n} clubs on the first screen`);
    if (n < 7) problems.push(`1280x720 ${path}: ${n} clubs on the first screen (at least 7)`);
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
