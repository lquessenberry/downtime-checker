// Mobile UI 5/8: sdr-mesh.app layers, tools and SDR Workbench on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-sdrmesh-mobile.mjs
// The local /app domain must be sdr-mesh.app (settings gs_app_domain).
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
const baseline = {
  '360x740': { home: 33004, tools: [35341, 36826, 0, 0, 0, 0, 0, 34468] },
  '390x844': { home: 33575, tools: [35897, 37327, 0, 0, 0, 0, 0, 35015] },
};
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const pct = (before, after) => Math.round((1 - after / before) * 1000) / 10;

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const pageState = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]'); };
  const roots = [document.querySelector('.gs-web-app-shell--sdr-mesh'), ...document.querySelectorAll('.sh-win, .rf-cov-popup, .rf-hf-bar, .rf-rep-bar')].filter(Boolean);
  const targets = roots.flatMap((r) => [...r.querySelectorAll('button, a.btn, .btn, select, summary, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color])')]).filter(vis)
    .filter((e) => !e.classList.contains('sdr-onepage-fs-standin') && !e.classList.contains('ng-old-control'));
  const small = targets.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5; })
    .map((b) => (b.className.toString() || b.tagName).split(' ')[0] + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const rows = [...document.querySelectorAll('.gs-web-app-shell--sdr-mesh .cards')].filter((c) => c.getBoundingClientRect().height > 0 && c.querySelector('.card'));
  const wraps = rows.map((c) => getComputedStyle(c).display + '/' + getComputedStyle(c).flexWrap + '/' + getComputedStyle(c).overflowX);
  return {
    page: document.documentElement.scrollHeight,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: (document.querySelector('meta[name=viewport]') || {}).content || '',
    layers: document.querySelectorAll('#layer-groups article.card').length,
    tools: document.querySelectorAll('#tool-cards article.card').length,
    visibleLayers: [...document.querySelectorAll('#layer-groups article.card')].filter(vis).length,
    visibleTools: [...document.querySelectorAll('#tool-cards article.card')].filter(vis).length,
    rows: rows.length,
    swipe: rows.length > 0 && rows.every((c) => getComputedStyle(c).flexWrap === 'nowrap' && getComputedStyle(c).overflowX === 'auto'),
    wraps: wraps.join(','),
    small: [...new Set(small)],
    switches: [...document.querySelectorAll('#layer-groups .layer-switch')].filter(vis).length,
  };
};

async function load(page) {
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2800);
}

for (const size of ['360x740', '390x844']) {
  const [w, h] = size.split('x').map(Number);
  const tag = size + ' ';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await load(page);
  const title = await page.title();
  if (!/SDR Mesh/i.test(title)) { check(tag + 'domain is sdr-mesh.app', false, title); await ctx.close(); continue; }
  let s = await page.evaluate(pageState);
  check(tag + 'all 45 layer cards and 18 tool cards are on the page', s.layers === 45 && s.tools === 18 && s.visibleLayers === 45 && s.visibleTools === 18, JSON.stringify(s));
  check(tag + 'every layer keeps its on/off switch', s.switches === 45, 'switches ' + s.switches);
  check(tag + 'each layer group and the tools are horizontal swipe rows', s.swipe && s.rows === 6, s.rows + ' rows: ' + s.wraps);
  let red = 1 - s.page / baseline[size].home;
  check(tag + 'page scroll height reduced 64-90% (' + pct(baseline[size].home, s.page) + '%, ' + baseline[size].home + ' -> ' + s.page + ')', red >= 0.64 && red <= 0.9, String(s.page));
  check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
  check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);
  check(tag + 'no tap target under 44px on the page', s.small.length === 0, s.small.join(' | '));

  for (const c of ['public', 'sdr', 'community', 'research', 'space', 'tools', 'all']) {
    await page.evaluate((c) => document.querySelector('#nav [data-cat="' + c + '"]').click(), c);
    await page.waitForTimeout(400);
    const f = await page.evaluate(pageState);
    check(tag + 'category ' + c + ' still filters and keeps swipe rows', f.swipe && f.page < baseline[size].home * 0.36, JSON.stringify({ page: f.page, rows: f.rows, wraps: f.wraps }));
    check(tag + 'category ' + c + ' no horizontal overflow', f.ovx <= 0, String(f.ovx));
  }

  // History & How It Works popup.
  await page.evaluate(() => document.querySelector('#layer-groups .sh-btn-history').click());
  await page.waitForTimeout(1800);
  const hist = await page.evaluate(() => { const w = document.querySelector('.sh-win'); return !!w && w.getBoundingClientRect().height > 0; });
  s = await page.evaluate(pageState);
  check(tag + 'History & How It Works popup opens', hist);
  check(tag + 'History popup: no tap target under 44px', s.small.length === 0, s.small.join(' | '));
  check(tag + 'History popup: no horizontal overflow', s.ovx <= 0, String(s.ovx));

  // Layer Play in 2D turns the layer on.
  await load(page);
  const on = await page.evaluate(async () => { const c = document.querySelector('#layer-groups article.card'); c.querySelector('[data-play]').click(); await new Promise((r) => setTimeout(r, 1500)); const sw = c.querySelector('.layer-switch'); return sw ? sw.getAttribute('aria-pressed') : null; });
  check(tag + 'Play in 2D on a layer turns it on', on === 'true', String(on));

  // Tools open the SDR Workbench.
  for (const i of [0, 1, 2, 7, 14]) {
    await load(page);
    const name = await page.evaluate((i) => { const c = document.querySelectorAll('#tool-cards article.card')[i]; [...c.querySelectorAll('button')].find((b) => /Play in 2D/.test(b.textContent)).click(); return c.querySelector('h3').textContent.trim(); }, i);
    await page.waitForTimeout(2200);
    const t = await page.evaluate(pageState);
    const open = await page.evaluate(() => { const o = document.querySelector('#sdr-onepage'); return !!o && o.getBoundingClientRect().height > 0; });
    check(tag + name + ': SDR Workbench opens', open);
    if (baseline[size].tools[i]) {
      red = 1 - t.page / baseline[size].tools[i];
      check(tag + name + ': page with workbench reduced 64-90% (' + pct(baseline[size].tools[i], t.page) + '%, ' + baseline[size].tools[i] + ' -> ' + t.page + ')', red >= 0.64 && red <= 0.9, String(t.page));
    }
    check(tag + name + ': no tap target under 44px', t.small.length === 0, t.small.join(' | '));
    check(tag + name + ': no horizontal overflow', t.ovx <= 0, String(t.ovx));
    const back = await page.evaluate(async () => { const b = document.querySelector('.sdr-onepage-back'); if (!b) return 'noback'; b.click(); await new Promise((r) => setTimeout(r, 1200)); const o = document.querySelector('#sdr-onepage'); return !o || o.getBoundingClientRect().height === 0 ? 'closed' : 'open'; });
    check(tag + name + ': Back to layers closes the workbench', back === 'closed', back);
  }

  // Widen past 800px: the original wrapped card layout returns.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1200);
  const wide = await page.evaluate(pageState);
  check(tag + 'widening past 800px restores the desktop card grid', wide.wraps.split(',').every((x) => x.startsWith('grid/')), wide.wraps);
  check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// Desktop: unchanged.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await load(page);
  const d = await page.evaluate(pageState);
  check('1440x900 cards stay a grid', d.wraps.split(',').every((x) => x.startsWith('grid/')), d.wraps);
  check('1440x900 page height unchanged (' + d.page + ')', d.page === 25318, String(d.page));
  await ctx.close();
}

await browser.close();
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
