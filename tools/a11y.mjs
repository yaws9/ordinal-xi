// Accessibility check (axe-core, WCAG 2.1 AA) of the main pages, in a real browser.
// npx playwright install chromium && node tools/a11y.mjs [BASE]
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const BASE = process.argv[2] || 'https://ordinalxi.com';
const PAGES = ['/?lang=tr', '/team/?type=clubs&id=989431a324ff69a4&lang=tr', '/coaches/?lang=tr', '/method/?lang=tr', '/sim/?lang=tr', '/?lang=en'];
const browser = await chromium.launch();
let total = 0;
for (const width of [1280, 390]) {
  const context = await browser.newContext({viewport: {width, height: 900}}), page = await context.newPage();
  for (const path of PAGES) {
    await page.goto(BASE + path, {waitUntil: 'networkidle', timeout: 60000}).catch(() => {});
    await page.waitForTimeout(2500);
    const r = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    for (const v of r.violations) {
      total++;
      console.log(`[${width}px] ${path} — ${v.impact} ${v.id}: ${v.help} (${v.nodes.length})`);
      for (const n of v.nodes.slice(0, 3)) console.log('    ' + n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(' ').slice(0, 160));
    }
  }
  await context.close();
}
await browser.close();
console.log(total ? `${total} violation groups` : 'no violations');
