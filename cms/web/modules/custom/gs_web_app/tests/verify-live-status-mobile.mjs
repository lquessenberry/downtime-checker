// Mobile UI 8/8: globalstatus and quietearth core live-status views on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-live-status-mobile.mjs
// Run once per domain; the caller sets the local gs_app_domain, and the domain is detected from the page title.
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
const sites = {
  'Global Status': { key: 'globalstatus', base: { '360x740': 17152, '390x844': 17674 }, desktop: 13533, layerCards: true },
  'QuietEarth': { key: 'quietearth', base: { '360x740': 16065, '390x844': 15938 }, desktop: 10556, layerCards: false },
};
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const pct = (b, a) => Math.round((1 - a / b) * 1000) / 10;

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function load(page) {
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(3000);
  for (let i = 0; i < 30; i++) { await page.evaluate(() => window.scrollBy(0, 1500)); await page.waitForTimeout(150); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
}

const state = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('details:not([open])'); };
  const shell = document.querySelector('.gs-web-app-shell');
  const small = [...shell.querySelectorAll('button, a.btn, .btn, select, summary, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file])')].filter(vis)
    .filter((b) => !b.classList.contains('card-image') && !b.closest('.leaflet-control-container'))
    .filter((b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5)
    .map((b) => (b.id || b.className.toString() || b.tagName).split(' ')[0] + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const info = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { display: cs.display, wrap: cs.flexWrap, dir: cs.flexDirection, ox: cs.overflowX, swipes: e.scrollWidth > e.clientWidth + 2, n: e.children.length }; };
  return {
    page: document.documentElement.scrollHeight,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: (document.querySelector('meta[name=viewport]') || {}).content || '',
    cards: shell.querySelectorAll('#cards .card').length,
    layers: document.querySelectorAll('#layer-list > *').length,
    cat: info('#cards'),
    layerList: info('#layer-list'),
    nav: info('#nav'),
    pres: (() => { const b = document.querySelector('#open-presentation'); return b ? vis(b) : false; })(),
    small: [...new Set(small)],
  };
};

let siteName = null;
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  const t = await page.title();
  siteName = Object.keys(sites).find((k) => t.startsWith(k));
  await ctx.close();
}
if (!siteName) {
  console.log('FAIL domain is not globalstatus or quietearth');
  process.exit(1);
}
const site = sites[siteName];
const isSwipeRow = (i) => i && i.display === 'flex' && i.wrap === 'nowrap' && i.ox === 'auto' && i.swipes;

for (const size of ['360x740', '390x844']) {
  const [w, h] = size.split('x').map(Number);
  const tag = size + ' ' + site.key + ' ';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await load(page);
  const s = await page.evaluate(state);
  check(tag + 'category cards are on the page (' + s.cards + ')', s.cards >= 10, JSON.stringify(s.cat));
  check(tag + 'layer entries are on the page (' + s.layers + ')', s.layers >= 10, JSON.stringify(s.layerList));
  check(tag + 'category cards are one horizontal swipe row', isSwipeRow(s.cat), JSON.stringify(s.cat));
  if (site.layerCards) check(tag + 'layer cards are one horizontal swipe row', isSwipeRow(s.layerList), JSON.stringify(s.layerList));
  else {
    const ll = s.layerList;
    check(tag + 'layer rows form sideways-swiping columns', ll && ll.display === 'flex' && ll.dir === 'column' && ll.wrap === 'wrap' && ll.ox === 'auto' && ll.swipes, JSON.stringify(ll));
    check(tag + 'category navigation is one swipeable row', isSwipeRow(s.nav), JSON.stringify(s.nav));
  }
  check(tag + 'Launch Presentation button is shown', s.pres);
  const b = site.base[size];
  const red = 1 - s.page / b;
  check(tag + 'page scroll height reduced 64-90% (' + pct(b, s.page) + '%, ' + b + ' -> ' + s.page + ')', red >= 0.64 && red <= 0.9, String(s.page));
  check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
  check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);
  check(tag + 'no tap target under 44px', s.small.length === 0, s.small.join(' | '));

  // A category card still opens its category (Browse).
  const browsed = await page.evaluate(async () => {
    const btn = document.querySelector('#cards .card .card-title');
    if (!btn) return 'nobutton';
    const before = document.querySelector('#directory-status')?.textContent || '';
    btn.click();
    await new Promise((r) => setTimeout(r, 1500));
    const after = document.querySelector('#directory-status')?.textContent || '';
    const nav = document.querySelector('#nav .nav-link.active')?.textContent.trim() || '';
    return JSON.stringify({ before, after, nav });
  });
  let bok = false;
  try { const o = JSON.parse(browsed); bok = o.before !== o.after || (o.nav && !/^All/.test(o.nav)); } catch (e) { bok = false; }
  check(tag + 'a category card still opens its category ' + browsed, bok, browsed);
  await load(page);

  // Play in 2D on a layer card / row still turns the layer on.
  const played = await page.evaluate(async () => {
    const card = [...document.querySelectorAll('#layer-list > *')][1];
    if (!card) return 'none';
    const btn = card.matches('.layer-row') ? card : card.querySelector('[data-card-toggle]');
    if (!btn) return 'nobutton';
    const before = btn.getAttribute('aria-pressed');
    btn.click();
    await new Promise((r) => setTimeout(r, 1500));
    return before + '->' + btn.getAttribute('aria-pressed');
  });
  check(tag + 'Play in 2D still switches a layer (' + played + ')', /->true$/.test(played) || /^true->false$/.test(played), played);

  // Show more layers still adds entries.
  const more = await page.evaluate(async () => {
    const before = document.querySelectorAll('#layer-list > *').length;
    const btn = document.querySelector('#show-more');
    if (!btn || btn.hidden) return 'nobutton';
    btn.click();
    await new Promise((r) => setTimeout(r, 1500));
    return before + '->' + document.querySelectorAll('#layer-list > *').length;
  });
  const [mb, ma] = more.split('->').map(Number);
  check(tag + 'Show more layers still adds layers (' + more + ')', ma > mb, more);
  const after = await page.evaluate(state);
  check(tag + 'no horizontal overflow after Show more', after.ovx <= 0, String(after.ovx));
  check(tag + 'no tap target under 44px after Show more', after.small.length === 0, after.small.join(' | '));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1500);
  const wide = await page.evaluate(state);
  check(tag + 'widening past 800px restores the grids', wide.cat.display === 'grid' && wide.layerList.display === 'grid', wide.cat.display + ' ' + wide.layerList.display);
  check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await load(page);
  const d = await page.evaluate(state);
  check('1440x900 ' + site.key + ' cards and layers stay a grid', d.cat.display === 'grid' && d.layerList.display === 'grid', d.cat.display + ' ' + d.layerList.display);
  check('1440x900 ' + site.key + ' page height unchanged (' + d.page + ')', d.page === site.desktop, String(d.page));
  if (!site.layerCards) check('1440x900 quietearth category navigation stays a grid', d.nav.display === 'grid', d.nav.display);
  await ctx.close();
}

await browser.close();
console.log(site.key + ': ' + pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
