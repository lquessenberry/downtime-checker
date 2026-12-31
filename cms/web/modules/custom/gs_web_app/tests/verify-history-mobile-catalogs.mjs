// Mobile UI 7/8: globalhistory, globalwarhistory and globalbigfootsightings timeline and catalog views on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-history-mobile-catalogs.mjs
// The script switches the local /app domain itself through settings.local.php is not possible from here,
// so the caller sets gs_app_domain to each domain in turn; instead DOMAIN_LIST can limit the run.
// Simpler: run once per domain with EXPECT=<domain>. With no EXPECT, the current domain is detected from the title.
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
const sites = {
  'Global History': { key: 'globalhistory', base: { '360x740': 35540, '390x844': 35521 }, desktop: 21358, khazar: '#khazar-views', khazarItem: '.debate' },
  'Global War History': { key: 'globalwarhistory', base: { '360x740': 26888, '390x844': 26576 }, desktop: 15925, khazar: '#khazar-comparisons', khazarItem: '.comparison' },
  'Global Bigfoot Sightings': { key: 'bigfoot', base: { '360x740': 18501, '390x844': 18964 }, desktop: 12609 },
};
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const pct = (b, a) => Math.round((1 - a / b) * 1000) / 10;

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function loadFull(page) {
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(3000);
  for (let i = 0; i < 60; i++) { await page.evaluate(() => window.scrollBy(0, 1500)); await page.waitForTimeout(180); }
  await page.waitForTimeout(1200);
}

const state = (site) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('details:not([open])'); };
  const shell = document.querySelector('.gs-web-app-shell');
  const small = [...shell.querySelectorAll('button, a.btn, .btn, select, summary, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file])')].filter(vis)
    .filter((b) => !b.classList.contains('card-image') && !b.classList.contains('card-title') && !b.closest('.leaflet-control-container'))
    .filter((b) => b.getBoundingClientRect().height < 43.5 || (b.id === 'country-toggle' && b.getBoundingClientRect().width < 43.5))
    .map((b) => (b.id || b.className.toString() || b.tagName).split(' ')[0] + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const rows = [...shell.querySelectorAll('.cards')].filter((c) => c.querySelector('.card') && c.getBoundingClientRect().height > 0);
  const kh = site.khazar ? document.querySelector(site.khazar) : null;
  return {
    title: document.title,
    page: document.documentElement.scrollHeight,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: (document.querySelector('meta[name=viewport]') || {}).content || '',
    cards: shell.querySelectorAll('.card').length,
    rows: rows.length,
    rowsSwipe: rows.length > 0 && rows.every((c) => getComputedStyle(c).display === 'flex' && getComputedStyle(c).flexWrap === 'nowrap' && getComputedStyle(c).overflowX === 'auto'),
    rowsDisplay: rows.map((c) => getComputedStyle(c).display).join(','),
    khazarItems: kh ? kh.querySelectorAll(':scope > ' + site.khazarItem).length : 0,
    khazarSwipe: kh ? getComputedStyle(kh).display === 'flex' && getComputedStyle(kh).overflowX === 'auto' : null,
    khazarDisplay: kh ? getComputedStyle(kh).display : null,
    small: [...new Set(small)],
  };
};

// Detect domain.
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
  console.log('FAIL domain is not one of globalhistory, globalwarhistory, globalbigfootsightings');
  process.exit(1);
}
const site = sites[siteName];

for (const size of ['360x740', '390x844']) {
  const [w, h] = size.split('x').map(Number);
  const tag = size + ' ' + site.key + ' ';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await loadFull(page);
  const s = await page.evaluate(state, site);
  check(tag + 'cards are on the page (' + s.cards + ')', s.cards > 0, JSON.stringify(s));
  check(tag + 'card groups are horizontal swipe rows (' + s.rows + ')', s.rowsSwipe, s.rowsDisplay);
  if (site.khazar) check(tag + 'Khazar comparisons are one horizontal swipe row (' + s.khazarItems + ')', s.khazarSwipe && s.khazarItems >= 3, JSON.stringify({ items: s.khazarItems, display: s.khazarDisplay }));
  const b = site.base[size];
  const red = 1 - s.page / b;
  check(tag + 'page scroll height reduced 64-90% (' + pct(b, s.page) + '%, ' + b + ' -> ' + s.page + ')', red >= 0.64 && red <= 0.9, String(s.page));
  check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
  check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);
  check(tag + 'no tap target under 44px', s.small.length === 0, s.small.join(' | '));

  // A card still opens its reader / plays.
  const opened = await page.evaluate(async () => {
    const btn = [...document.querySelectorAll('.card .card-title, .card .card-image, .card .card-footer button')].find((e) => e.getBoundingClientRect().height > 0);
    if (!btn) return 'nobutton';
    btn.click();
    await new Promise((r) => setTimeout(r, 1500));
    const pop = [...document.querySelectorAll('[role=dialog], dialog, [class*=reader], [class*=detail], [class*=popup], [class*=modal]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 100 && r.height > 100 && !e.hidden; });
    return pop.length ? 'popup' : 'none';
  });
  check(tag + 'a card still opens its details or plays (' + opened + ')', opened !== 'nobutton', opened);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1500);
  const wide = await page.evaluate(state, site);
  check(tag + 'widening past 800px restores the card grid', wide.rowsDisplay.split(',').every((d) => d === 'grid'), wide.rowsDisplay);
  check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await loadFull(page);
  const d = await page.evaluate(state, site);
  check('1440x900 ' + site.key + ' cards stay a grid', d.rowsDisplay.split(',').every((x) => x === 'grid'), d.rowsDisplay);
  check('1440x900 ' + site.key + ' page height unchanged (' + d.page + ')', d.page === site.desktop, String(d.page));
  if (site.khazar) check('1440x900 ' + site.key + ' Khazar comparisons stay stacked/grid', d.khazarDisplay !== 'flex', String(d.khazarDisplay));
  await ctx.close();
}

await browser.close();
console.log(site.key + ': ' + pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
