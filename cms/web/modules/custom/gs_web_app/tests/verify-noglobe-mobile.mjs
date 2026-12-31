// Mobile UI 4/8: noglobe.app Flat Earth tests, seasons and discussion board on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-noglobe-mobile.mjs
// The local /app domain must be noglobe.app (settings gs_app_domain).
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
const baseline = { '360x740': 11075, '390x844': 11184 };
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const pageState = () => {
  const shown = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.classList.contains('ng-old-control'); };
  const scope = [document.querySelector('.gs-web-app-shell--noglobe'), document.querySelector('#ngb-board')].filter(Boolean);
  const targets = scope.flatMap((s) => [...s.querySelectorAll('button, a.btn, .btn, .nav-link, select, summary, input[type=range]')]).filter(shown)
    .filter((e) => !(e.tagName === 'INPUT' && e.getAttribute('aria-hidden') === 'true'));
  const small = targets.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || (b.classList.contains('ng-ctl') && r.width < 43.5); })
    .map((b) => (b.id || b.className.toString() || b.tagName).slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const rows = [...document.querySelectorAll('#catalog .cards')].filter((c) => c.getBoundingClientRect().height > 0);
  return {
    domain: document.body.className,
    page: document.documentElement.scrollHeight,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: (document.querySelector('meta[name=viewport]') || {}).content || '',
    cards: document.querySelectorAll('#catalog article.card').length,
    visibleCards: [...document.querySelectorAll('#catalog article.card')].filter((c) => !c.hidden && !c.closest('[hidden]') && c.getBoundingClientRect().height > 0).length,
    rowsHorizontal: rows.length > 0 && rows.every((c) => getComputedStyle(c).flexWrap === 'nowrap' && c.scrollWidth > c.clientWidth + 4),
    rowsWrap: rows.map((c) => getComputedStyle(c).flexWrap).join(','),
    sections: [...document.querySelectorAll('#catalog .catalog-section')].filter((s) => !s.hidden && s.getBoundingClientRect().height > 0).length,
    small: [...new Set(small)],
    targets: targets.length,
  };
};

const panelState = () => {
  const p = [...document.querySelectorAll('#panel-slot > *')].find((e) => !e.hidden && e.getBoundingClientRect().height > 0);
  if (!p) return { open: false };
  const rows = [...p.querySelectorAll('.gs-fet-rows > .gs-fet-row:not(.gs-fet-row-head)')].filter((r) => r.getBoundingClientRect().height > 0 && r.children.length >= 4);
  const stacked = rows.filter((r) => getComputedStyle(r).display === 'block');
  const labelled = rows.filter((r) => [...r.children].slice(1).every((c) => c.hasAttribute('data-gs-mobile-label')));
  return {
    open: true,
    id: p.id,
    controls: [...p.querySelectorAll('.ng-ctl')].filter((b) => b.getBoundingClientRect().height > 0).length,
    rows: rows.length,
    stacked: stacked.length,
    labelled: labelled.length,
    rowDisplay: rows.length ? getComputedStyle(rows[0]).display : '',
  };
};

async function openCard(page, i) {
  await page.evaluate((i) => { const c = document.querySelectorAll('#catalog article.card')[i]; [...c.querySelectorAll('.card-actions button')].find((b) => /Play in 2D/.test(b.textContent)).click(); }, i);
  await page.waitForTimeout(1300);
}

for (const size of ['360x740', '390x844']) {
  const [w, h] = size.split('x').map(Number);
  const tag = size + ' ';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2500);
  const title = await page.title();
  if (!/No Globe/i.test(title)) { check(tag + 'domain is noglobe.app', false, title); await ctx.close(); continue; }
  let s = await page.evaluate(pageState);
  check(tag + 'all 19 test cards are on the page', s.cards === 19 && s.visibleCards === 19, JSON.stringify(s));
  check(tag + 'all three categories are shown', s.sections === 3, 'sections ' + s.sections);
  check(tag + 'each category is one horizontal swipe row', s.rowsHorizontal, s.rowsWrap);
  const red = 1 - s.page / baseline[size];
  check(tag + 'page scroll height reduced 64-90% (' + Math.round(red * 1000) / 10 + '%, ' + baseline[size] + ' -> ' + s.page + ')', red >= 0.64 && red <= 0.9, String(s.page));
  check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
  check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);
  check(tag + 'no tap target under 44px on the page', s.small.length === 0, s.small.join(' | '));

  for (const c of ['horizon', 'sky', 'maps', 'all']) {
    await page.evaluate((c) => document.querySelector('[data-category="' + c + '"]').click(), c);
    await page.waitForTimeout(400);
    const f = await page.evaluate(pageState);
    const want = c === 'all' ? 19 : c === 'maps' ? 7 : 6;
    check(tag + 'category ' + c + ' shows its ' + want + ' cards', f.visibleCards === want, 'visible ' + f.visibleCards);
    check(tag + 'category ' + c + ' no horizontal overflow', f.ovx <= 0, String(f.ovx));
  }

  const n = s.cards;
  for (let i = 0; i < n; i++) {
    const name = await page.evaluate((i) => document.querySelectorAll('#catalog article.card')[i].querySelector('h3').textContent.trim(), i);
    await openCard(page, i);
    const p = await page.evaluate(panelState);
    const t = await page.evaluate(pageState);
    check(tag + name + ': panel opens', p.open, JSON.stringify(p));
    check(tag + name + ': popup window controls stay on the panel', p.controls >= 4, 'controls ' + p.controls);
    if (p.rows > 0) {
      check(tag + name + ': comparison rows stack as cards with column labels', p.stacked === p.rows && p.labelled === p.rows, JSON.stringify(p));
    }
    check(tag + name + ': no tap target under 44px', t.small.length === 0, t.small.join(' | '));
    check(tag + name + ': no horizontal overflow', t.ovx <= 0, String(t.ovx));
  }

  // Discussion board.
  await page.evaluate(() => { const b = document.querySelector('#open-board'); if (b) b.click(); });
  await page.waitForTimeout(1500);
  const b = await page.evaluate(() => { const bd = document.querySelector('#ngb-board'); return { open: !!bd && !bd.hidden && bd.getBoundingClientRect().height > 0, controls: bd ? [...bd.querySelectorAll('.ng-ctl')].filter((x) => x.getBoundingClientRect().height >= 43.5).length : 0 }; });
  const bs = await page.evaluate(pageState);
  check(tag + 'discussion board opens', b.open, JSON.stringify(b));
  check(tag + 'discussion board window controls are 44px', b.controls >= 3, JSON.stringify(b));
  check(tag + 'discussion board: no tap target under 44px', bs.small.length === 0, bs.small.join(' | '));

  // Widen past 800px: the original catalog layout returns.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1200);
  const wide = await page.evaluate(pageState);
  check(tag + 'widening past 800px restores the wrapped card grid', !wide.rowsHorizontal && /wrap/.test(wide.rowsWrap) && !/nowrap/.test(wide.rowsWrap), wide.rowsWrap);
  check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// Desktop: catalog stays a wrapped grid and comparison rows stay 4 columns.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2500);
  const d = await page.evaluate(pageState);
  check('1440x900 catalog stays a wrapped grid', !/nowrap/.test(d.rowsWrap), d.rowsWrap);
  check('1440x900 page height unchanged (' + d.page + ')', d.page === 8243, String(d.page));
  await openCard(page, 0);
  const p = await page.evaluate(panelState);
  check('1440x900 comparison rows stay a grid', p.rows > 0 && p.rowDisplay === 'grid', JSON.stringify(p));
  await ctx.close();
}

await browser.close();
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
