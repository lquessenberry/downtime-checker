// Mobile UI 6/8: globalbiblehistory presentation and study pages on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-biblehistory-mobile.mjs
// The local /app domain must be globalbiblehistory.app (gs_app_domain).
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
// Baseline document scroll heights measured on feat/mobile-ui-7-history-catalogs (before this PR).
const pages = [
  ['#home', 'home', { '360x740': 12770, '390x844': 13163 }, 6000, true],
  ['#cat=bible-study-tools', 'study tools category', { '360x740': 9114, '390x844': 9181 }, 6794, true],
  ['#cat=bible-prophecy', 'prophecy category', { '360x740': 3824, '390x844': 3843 }, 1737, true],
  ['#cat=bible-era-2', 'era category', { '360x740': 7350, '390x844': 7152 }, 2648, true],
  ['#layer=btl-kjv-reader', 'KJV reader', { '360x740': 6354, '390x844': 5848 }, 3533, true],
  ['#layer=btl-jesus-genealogy', 'family tree', { '360x740': 8881, '390x844': 8665 }, 4945, true],
  ['#layer=btl-scripture-connections', 'Scripture Connections', { '360x740': 1997, '390x844': 1961 }, 1874, false],
  ['#layer=btl-presentation-mode', 'presentation setup', { '360x740': 7691, '390x844': 7547 }, 7986, true],
  ['#layer=btl-guided-stories', 'guided stories', { '360x740': 19116, '390x844': 18180 }, 10849, true],
  ['#layer=bp-daniel-70-weeks', "Daniel's 70 Weeks", { '360x740': 26475, '390x844': 25489 }, 15237, true],
  ['#layer=bt-timeline', 'Bible timeline', { '360x740': 56062, '390x844': 52751 }, 29475, true],
];
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const pct = (b, a) => Math.round((1 - a / b) * 1000) / 10;

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function load(page, hash) {
  await page.goto(base + '/app/' + hash, { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(3000);
  for (let i = 0; i < 50; i++) { await page.evaluate(() => window.scrollBy(0, 1500)); await page.waitForTimeout(120); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
}

const state = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('details:not([open])'); };
  const shell = document.querySelector('.gs-web-app-shell');
  const small = [...shell.querySelectorAll('button, a.chip, a.btn, .btn, .section-head a, select, summary, label.sp-check, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file])')]
    .filter(vis)
    .filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || (b.matches('label.sp-check, .gsc-tbtn, .sp-arrow') && r.width < 43.5); })
    .map((b) => b.tagName.toLowerCase() + '.' + b.className.toString().split(' ')[0] + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const swipe = (sel) => [...shell.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().height > 0 && e.children.length > 1);
  const isRow = (e) => { const cs = getComputedStyle(e); return cs.display === 'flex' && cs.overflowX === 'auto'; };
  const grids = swipe('.features, .timeline-grid, .category-grid, .tool-grid');
  return {
    title: document.title,
    page: document.documentElement.scrollHeight,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: (document.querySelector('meta[name=viewport]') || {}).content || '',
    marker: !!document.querySelector('[data-gs-mobile-bible-study]'),
    grids: grids.length,
    gridsSwipe: grids.filter(isRow).length,
    gridDisplays: grids.map((e) => getComputedStyle(e).display).join(','),
    small: [...new Set(small)],
  };
};

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  const t = await page.title();
  await ctx.close();
  if (!t.startsWith('Global Bible History')) {
    console.log('FAIL domain is not globalbiblehistory (' + t + ')');
    process.exit(1);
  }
}

for (const size of ['360x740', '390x844']) {
  const [w, h] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [hash, label, baseH, , ranged] of pages) {
    const tag = size + ' ' + label + ' ';
    await load(page, hash);
    const s = await page.evaluate(state);
    const b = baseH[size];
    const red = 1 - s.page / b;
    check(tag + 'mobile-bible-study component is on the page', s.marker);
    if (ranged) check(tag + 'scroll height reduced 64-90% (' + pct(b, s.page) + '%, ' + b + ' -> ' + s.page + ')', red >= 0.64 && red <= 0.9, String(s.page));
    else check(tag + 'already short canvas page stays within 5% of its height (' + b + ' -> ' + s.page + ')', s.page <= b * 1.05, String(s.page));
    check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
    check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);
    check(tag + 'no tap target under 44px in the view', s.small.length === 0, s.small.join(' | '));
    if (s.grids > 0) check(tag + 'card grids are horizontal swipe rows (' + s.gridsSwipe + '/' + s.grids + ')', s.gridsSwipe === s.grids, s.gridDisplays);
  }

  // Presentation Mode player.
  await load(page, '#layer=btl-presentation-mode');
  await page.getByRole('button', { name: /Present all pictures/ }).first().click();
  await page.waitForTimeout(3000);
  const p = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
    const d = [...document.querySelectorAll('.sp-dialog')].find(vis);
    if (!d) return { open: false };
    const small = [...d.querySelectorAll('button, select')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5; }).map((b) => (b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 20) + ':' + Math.round(b.getBoundingClientRect().height));
    const labels = [...d.querySelectorAll('button')].filter(vis).map((b) => b.getAttribute('aria-label') || '');
    return { open: true, small, full: labels.some((l) => /Full/i.test(l)), min: labels.some((l) => /Minimize/i.test(l)), close: labels.some((l) => /Close/i.test(l)), next: [...d.querySelectorAll('button')].some((b) => /Next/.test(b.textContent)), ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  check(size + ' Presentation Mode player opens', p.open, JSON.stringify(p));
  if (p.open) {
    check(size + ' Presentation Mode player has full screen, minimize and close', p.full && p.min && p.close, JSON.stringify(p));
    check(size + ' Presentation Mode player has Next', p.next);
    check(size + ' Presentation Mode player controls are at least 44px', p.small.length === 0, p.small.join(' | '));
    check(size + ' Presentation Mode player has no horizontal overflow', p.ovx <= 0, String(p.ovx));
    await page.keyboard.press('Escape');
  }
  check(size + ' no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const [hash, label, , desktop] of pages) {
    await load(page, hash);
    const s = await page.evaluate(state);
    check('1440x900 ' + label + ' desktop height unchanged (' + s.page + ', expected ' + desktop + ')', Math.abs(s.page - desktop) <= 2, String(s.page));
    if (s.grids > 0) check('1440x900 ' + label + ' card grids stay grids', s.gridDisplays.split(',').every((d) => d !== 'flex'), s.gridDisplays);
    check('1440x900 ' + label + ' no horizontal overflow', s.ovx <= 0, String(s.ovx));
  }
  await ctx.close();
}

await browser.close();
console.log('globalbiblehistory: ' + pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
