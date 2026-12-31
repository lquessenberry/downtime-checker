// Mobile UI 3/8: globalsims simulator forms on phones.
// Usage: BASE=http://gs455-cms.ddev.site node tests/verify-globalsims-mobile-forms.mjs
// The local /app domain must be globalsims.app (settings gs_app_domain).
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.BASE || 'http://gs455-cms.ddev.site';
const layers = ['asteroid', 'effects', 'chembio', 'earthquake', 'volcano', 'hurricane', 'tornado', 'wildfire', 'dambreak', 'flood', 'disease'];
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const visibleHud = () => {
  const hud = [...document.querySelectorAll('.effects-hud')].find((e) => !e.hidden && e.getBoundingClientRect().height > 0);
  if (!hud) return { hud: false };
  const sheet = hud.querySelector(':scope > [data-gs-mobile-sim-sheet]');
  const stepper = sheet && sheet.querySelector('[data-gs-mobile-sim-stepper]');
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); };
  const scopes = [hud, sheet].filter(Boolean);
  const targets = scopes.flatMap((s) => [...s.querySelectorAll('button, a, select, input:not([type=range]):not([type=hidden]), [role=button]')]).filter(shown)
    .filter((e) => !(e.classList.contains('nuke-select-hidden') || (e.tagName === 'INPUT' && (false || e.getAttribute('aria-hidden') === 'true' || e.type === 'checkbox'))));
  const small = targets.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; })
    .map((b) => (b.id || b.className.toString()).slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  return {
    hud: hud.id,
    scroll: hud.scrollHeight,
    sheet: !!sheet,
    sheetVisible: !!sheet && shown(sheet),
    open: sheet ? sheet.getAttribute('data-gs-mobile-open') : null,
    stepper: !!stepper,
    step: stepper ? stepper.getAttribute('data-gs-mobile-step') : null,
    steps: stepper ? stepper.querySelectorAll('[data-gs-mobile-stepper-goto]').length : 0,
    slots: stepper ? [1, 2, 3].map((n) => stepper.querySelector('[data-gs-mobile-sim-slot="' + n + '"]').children.length) : [],
    controls: [...hud.querySelectorAll('.sw-ctl, .gspw-ctl')].filter(shown).length,
    small,
    sheets: document.querySelectorAll('[data-gs-mobile-sim-sheet]').length,
    ovx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    viewport: document.querySelector('meta[name=viewport]')?.content || '',
  };
};

for (const [w, h] of [[360, 740], [390, 844]]) {
  for (const layer of layers) {
    const tag = w + 'x' + h + ' ' + layer + ': ';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));
    await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(1500);
    const domain = await page.evaluate(() => document.querySelector('[data-gs-domain]')?.getAttribute('data-gs-domain'));
    if (domain !== 'globalsims.app') { check(tag + 'domain is globalsims.app', false, String(domain)); await ctx.close(); continue; }
    await page.locator('.layer-toggle[data-layer="' + layer + '"]').click();
    await page.waitForTimeout(2000);
    let s = await page.evaluate(visibleHud);
    check(tag + 'panel opens', !!s.hud, JSON.stringify(s));
    check(tag + 'controls are in the mobile sheet with 3 steps', s.sheet && s.sheetVisible && s.stepper && s.steps === 3, JSON.stringify(s));
    check(tag + 'sheet starts collapsed', s.open === 'false', String(s.open));
    check(tag + 'one sheet per simulator panel, no duplicates', s.sheets === 10, 'sheets ' + s.sheets);
    check(tag + 'every step has content', s.slots.length === 3 && s.slots.every((n) => n > 0), JSON.stringify(s.slots));
    check(tag + 'collapsed panel is short (scroll height <= 200)', s.scroll <= 200, 'scroll ' + s.scroll);
    check(tag + 'popup window controls stay on the panel', s.controls > 0, 'controls ' + s.controls);
    check(tag + 'no horizontal overflow', s.ovx <= 0, String(s.ovx));
    check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport), s.viewport);

    const sheet = page.locator('.effects-hud:not([hidden]) > [data-gs-mobile-sim-sheet]');
    await sheet.locator('[data-gs-mobile-sheet-toggle]').evaluate((b) => b.click());
    await page.waitForTimeout(400);
    s = await page.evaluate(visibleHud);
    check(tag + 'sheet opens from its toggle', s.open === 'true', String(s.open));
    check(tag + 'no tap target under 44px with sheet open (step 1)', s.small.length === 0, s.small.join(' | '));
    for (const st of [2, 3, 1]) {
      await sheet.locator('[data-gs-mobile-stepper-goto="' + st + '"]').evaluate((b) => b.click());
      await page.waitForTimeout(300);
      s = await page.evaluate(visibleHud);
      check(tag + 'step button shows step ' + st, s.step === String(st), 'step ' + s.step);
      check(tag + 'no tap target under 44px on step ' + st, s.small.length === 0, s.small.join(' | '));
    }
    await sheet.locator('[data-gs-mobile-stepper-next]').evaluate((b) => b.click());
    await page.waitForTimeout(300);
    s = await page.evaluate(visibleHud);
    check(tag + 'Next moves to step 2', s.step === '2', 'step ' + s.step);
    await sheet.locator('[data-gs-mobile-sheet-toggle]').evaluate((b) => b.click());
    await page.waitForTimeout(300);
    s = await page.evaluate(visibleHud);
    check(tag + 'sheet collapses again', s.open === 'false', String(s.open));

    // Widen past 800px: original layout returns.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1200);
    const wide = await page.evaluate(() => ({ sheets: document.querySelectorAll('[data-gs-mobile-sim-sheet]').length, steppers: document.querySelectorAll('[data-gs-mobile-sim-stepper]').length, markers: 0 }));
    check(tag + 'widening past 800px removes the sheet and stepper', wide.sheets === 0 && wide.steppers === 0, JSON.stringify(wide));
    check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

// Desktop: no sheet, no stepper.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.locator('.layer-toggle[data-layer="earthquake"]').click();
  await page.waitForTimeout(1800);
  const d = await page.evaluate(() => ({ sheets: document.querySelectorAll('[data-gs-mobile-sim-sheet]').length, on: document.querySelectorAll('.gs-mobile-sim-on').length, inputsInPlace: !!document.querySelector('#eq-hud > #eq-inputs') }));
  check('1440x900 no mobile sheet or stepper', d.sheets === 0 && d.on === 0 && d.inputsInPlace, JSON.stringify(d));
  await ctx.close();
}

await browser.close();
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
