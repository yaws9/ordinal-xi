// Layout shift on the live site, the way a user on a slow phone sees it: DevTools' Slow 4G, cache off,
// a 390 px phone (CPU 4x slower) and a 1440 px desktop. Records every shift with the elements that moved,
// computes CLS the way Chrome does, writes out/layout-shift/<label>/report.md and a video per page.
// npx playwright install chromium && node tools/layout-shift.mjs [label] [BASE] [--max=0.1]
import {chromium} from 'playwright';
import fs from 'node:fs';

const label = process.argv[2] || 'before';
const BASE = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : 'https://ordinalxi.com';
const MAX = Number((process.argv.find(a => a.startsWith('--max=')) || '').slice(6)) || null;
const OUT = `out/layout-shift/${label}`;
fs.mkdirSync(OUT, {recursive: true});

const PAGES = [
  ['home', '/?lang=tr'], ['live', '/live/?lang=tr'], ['sim', '/sim/?league=203&lang=tr'], ['daily', '/daily/?lang=tr'],
  ['team', '/teams/galatasaray/?lang=tr'], ['match', '/match/?lang=tr'], ['performance', '/performance/?lang=tr'],
  ['index', '/ordinal-index/'], ['dynasties', '/dynasties/?country=turkey&lang=tr'], ['league', '/leagues/turkey/?lang=tr'],
];
const WIDTHS = [
  {name: 'mobile', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, cpu: 4},
  {name: 'desktop', viewport: {width: 1440, height: 900}, cpu: 1},
];

// Installed before any page script. Names elements by tag, id and classes only, never by their text.
function observe() {
  const path = n => { const out = []; for (let e = n && n.nodeType === 1 ? n : n?.parentElement, i = 0; e && i < 3; e = e.parentElement, i++) {
    let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; const c = [...e.classList].slice(0, 3); if (c.length) s += '.' + c.join('.'); out.unshift(s); } return out.join(' > '); };
  const flash = r => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;outline:3px solid red;pointer-events:none;z-index:2147483647`;
    document.documentElement.appendChild(d); setTimeout(() => d.remove(), 1000); };
  window.__shifts = [];
  new PerformanceObserver(list => { for (const e of list.getEntries()) {
    window.__shifts.push({t: Math.round(e.startTime), value: e.value, afterInput: e.hadRecentInput, sources: (e.sources || []).map(s => ({
      node: path(s.node), interactive: !!s.node?.parentElement?.closest?.('a,button,input,select,textarea,[role=button],[role=tab]'),
      from: [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(Math.round),
      to: [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(Math.round)}))});
    (e.sources || []).forEach(s => flash(s.currentRect));
  } }).observe({type: 'layout-shift', buffered: true});
}

// Chrome's CLS: the largest session window (gaps < 1 s, window ≤ 5 s) of shifts without recent input.
function cls(shifts) {
  let best = 0, cur = 0, start = -1, last = -1;
  for (const s of shifts.filter(s => !s.afterInput)) {
    if (start < 0 || s.t - last >= 1000 || s.t - start >= 5000) { cur = 0; start = s.t; }
    cur += s.value; last = s.t; best = Math.max(best, cur);
  }
  return best;
}

const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || undefined});
const rows = [], detail = [];
for (const w of WIDTHS) for (const [name, path] of PAGES) {
  const context = await browser.newContext({viewport: w.viewport, isMobile: w.isMobile, hasTouch: w.hasTouch, deviceScaleFactor: w.deviceScaleFactor,
    recordVideo: {dir: `${OUT}/tmp`, size: w.viewport}});
  const page = await context.newPage();
  await page.addInitScript(observe);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
  await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 562.5, downloadThroughput: 1.6e6 / 8 * 0.9, uploadThroughput: 750e3 / 8 * 0.9});
  if (w.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: w.cpu});
  await page.goto(BASE + path, {waitUntil: 'load', timeout: 120000}).catch(() => {});
  await page.waitForLoadState('networkidle', {timeout: 60000}).catch(() => {});
  await page.waitForTimeout(3000);
  const shifts = await page.evaluate(() => window.__shifts || []).catch(() => []);
  const video = page.video();
  await context.close();
  if (video) fs.renameSync(await video.path(), `${OUT}/${name}-${w.name}.webm`);
  const score = cls(shifts), inter = shifts.filter(s => s.sources.some(x => x.interactive)).length;
  rows.push({name, width: w.name, path, cls: score, count: shifts.length, interactive: inter});
  console.log(`${w.name.padEnd(7)} ${name.padEnd(12)} CLS ${score.toFixed(3)}  shifts ${shifts.length}  moved a link/button ${inter}`);
  for (const s of shifts) detail.push(`- **${name} ${w.name}** ${s.t} ms, ${s.value.toFixed(4)}${s.afterInput ? ' (after input)' : ''}\n` +
    s.sources.map(x => `  - \`${x.node}\`${x.interactive ? ' [interactive]' : ''} ${x.from.join(',')} → ${x.to.join(',')}`).join('\n'));
}
await browser.close();
fs.rmSync(`${OUT}/tmp`, {recursive: true, force: true});
const md = `# Layout shift — ${label}\n\n${BASE}, Slow 4G, cache off; mobile 390 px with CPU 4x, desktop 1440 px.\n\n` +
  `| Page | Width | CLS | Shifts | Moved a link/button |\n|---|---|---|---|---|\n` +
  rows.map(r => `| ${r.name} | ${r.width} | ${r.cls.toFixed(3)} | ${r.count} | ${r.interactive} |`).join('\n') + '\n\n## Every shift\n\n' + detail.join('\n') + '\n';
fs.writeFileSync(`${OUT}/report.md`, md);
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(rows, null, 1));
const bad = MAX ? rows.filter(r => r.cls > MAX) : [];
console.log(bad.length ? bad.map(r => `❌ ${r.width} ${r.name}: CLS ${r.cls.toFixed(3)} > ${MAX}`).join('\n') : '✅ done');
process.exit(bad.length ? 1 : 0);
