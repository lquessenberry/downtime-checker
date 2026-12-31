// Mobile UI 1/8: checks the six mobile SDC foundation components on the
// test-only harness (/admin/gs-mobile-ui-harness) at 360x740, 390x844 and
// 1440x900, plus the viewport meta on /app.
//
// Run (DDEV):
//   BASE=http://<project>.ddev.site GS_LOGIN_URL="$(ddev drush uli --uri=http://<project>.ddev.site)" \
//     PLAYWRIGHT_MODULE=/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs \
//     node cms/web/modules/custom/gs_web_app/tests/verify-mobile-sdc-foundation.mjs
// GS_LOGIN_URL may contain the literal "{uli}", which is replaced by a fresh
// one-time login from GS_ULI_CMD before each browser context.
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const pwModule = process.env.PLAYWRIGHT_MODULE || 'playwright-core';
const { chromium } = await import(pwModule);
const BASE = process.env.BASE || 'http://globalstatus-cms.ddev.site';
const SHOTS = process.env.SHOTS || '';
const SIZES = [[360, 740], [390, 844], [1440, 900]];
const failures = [];
const passes = [];

function check(ok, msg) {
  (ok ? passes : failures).push(msg);
  console.log((ok ? '  [PASS] ' : '  [FAIL] ') + msg);
}

function loginUrl() {
  if (process.env.GS_ULI_CMD) {
    return execSync(process.env.GS_ULI_CMD).toString().trim().split('\n').pop();
  }
  return process.env.GS_LOGIN_URL || '';
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function smallTargets(page) {
  return page.evaluate(() => {
    const mobile = window.matchMedia('(max-width: 800px)').matches;
    if (!mobile) return [];
    const bad = [];
    const sel = '.gs-mobile-sheet button, .gs-mobile-stepper button, .gs-mobile-tabs__tab, .gs-mobile-deck button, .gs-mobile-deck select, .gs-mobile-fit button';
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.height < 43.5 || r.width < 43.5) {
        bad.push((el.className || el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      }
    });
    return bad;
  });
}

async function lightBackgrounds(page) {
  return page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('[class*="gs-mobile-"]').forEach((el) => {
      const bg = getComputedStyle(el).backgroundColor;
      const m = bg.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/);
      if (!m) return;
      const alpha = m[4] === undefined ? 1 : parseFloat(m[4]);
      const lum = (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
      if (alpha > 0.5 && lum > 0.6) bad.push(el.className + ' ' + bg);
    });
    return bad;
  });
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

// Anonymous visitors must not see the harness.
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const res = await page.goto(BASE + '/admin/gs-mobile-ui-harness');
  check(res.status() === 403, 'harness is not public (anonymous gets ' + res.status() + ')');
  await ctx.close();
}

for (const [w, h] of SIZES) {
  const mobile = w <= 800;
  const tag = w + 'x' + h + ': ';
  console.log('Viewport ' + w + 'x' + h);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const login = loginUrl();
  if (login) await page.goto(login, { waitUntil: 'networkidle' });

  const app = await page.goto(BASE + '/app', { waitUntil: 'domcontentloaded' });
  const vp = await page.evaluate(() => document.querySelector('meta[name="viewport"]')?.content || '');
  check(app.status() === 200 && /viewport-fit=cover/.test(vp) && !/user-scalable\s*=\s*no/.test(vp) && !/maximum-scale/.test(vp), tag + '/app viewport meta is "' + vp + '"');

  const res = await page.goto(BASE + '/admin/gs-mobile-ui-harness', { waitUntil: 'networkidle' });
  check(res.status() === 200, tag + 'harness loads for an admin (' + res.status() + ')');
  await page.waitForTimeout(400);
  const hvp = await page.evaluate(() => document.querySelector('meta[name="viewport"]')?.content || '');
  check(/viewport-fit=cover/.test(hvp), tag + 'harness viewport meta is "' + hvp + '"');
  check((await overflow(page)) <= 0, tag + 'no horizontal overflow on load');

  // Segmented tabs.
  const tabListVisible = await page.locator('.gs-mobile-tabs__list').isVisible();
  const visiblePanels = await page.locator('.gs-mobile-tabs__panel:visible').count();
  if (mobile) {
    check(tabListVisible && visiblePanels === 1, tag + 'tabs: tab list shown, one panel visible (' + visiblePanels + ')');
    await page.locator('[data-gs-mobile-tab="2"]').click();
    check(await page.locator('[data-harness-panel="explore"]').isVisible() && !(await page.locator('[data-harness-panel="map"]').isVisible()), tag + 'tabs: click selects Explore');
    await page.locator('[data-gs-mobile-tab="2"]').focus();
    await page.keyboard.press('ArrowRight');
    const sel = await page.locator('[data-gs-mobile-tab="3"]').getAttribute('aria-selected');
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-gs-mobile-tab'));
    check(sel === 'true' && focused === '3', tag + 'tabs: ArrowRight selects and focuses Details');
    await page.keyboard.press('Home');
    check((await page.locator('[data-gs-mobile-tab="1"]').getAttribute('aria-selected')) === 'true', tag + 'tabs: Home selects Map');
  }
  else {
    check(!tabListVisible && visiblePanels === 3, tag + 'tabs: desktop shows all three panels, no tab list');
  }

  // Stepper.
  const stepNav = await page.locator('[data-gs-mobile-stepper-nav]').isVisible();
  const stepPanels = await page.locator('[data-gs-mobile-stepper-panel]:visible').count();
  if (mobile) {
    check(stepNav && stepPanels === 1, tag + 'stepper: one step visible (' + stepPanels + ')');
    await page.locator('[data-gs-mobile-stepper-next]').click();
    check((await page.locator('[data-gs-mobile-stepper]').getAttribute('data-gs-mobile-step')) === '2', tag + 'stepper: Next goes to step 2');
    const focusPanel = await page.evaluate(() => document.activeElement?.getAttribute('data-gs-mobile-stepper-panel'));
    check(focusPanel === '2', tag + 'stepper: focus moves to the shown step');
    await page.locator('[data-gs-mobile-stepper-goto="3"]').click();
    check(await page.locator('[data-harness-results]').isVisible() && await page.locator('[data-gs-mobile-stepper-next]').isHidden(), tag + 'stepper: step button opens Results, Next hidden');
    await page.locator('[data-gs-mobile-stepper-back]').click();
    check((await page.locator('[data-gs-mobile-stepper]').getAttribute('data-gs-mobile-step')) === '2', tag + 'stepper: Back returns to step 2');
    const clipped = await page.evaluate(() => [...document.querySelectorAll('.gs-mobile-stepper__name')].filter((n) => n.scrollWidth > n.clientWidth + 1).length);
    check(clipped === 0, tag + 'stepper: step labels not cut off');
  }
  else {
    check(!stepNav && stepPanels === 3, tag + 'stepper: desktop shows all three steps');
  }

  // Presentation deck.
  const deckControls = await page.locator('[data-gs-mobile-deck-controls]').isVisible();
  const cardsVisible = await page.locator('[data-gs-mobile-deck-track] > article:visible').count();
  if (mobile) {
    check(deckControls && cardsVisible === 1, tag + 'deck: one card at a time (' + cardsVisible + ')');
    await page.locator('[data-gs-mobile-deck-next]').click();
    check((await page.locator('[data-gs-mobile-deck-progress]').getAttribute('aria-valuenow')) === '2', tag + 'deck: Next advances progress to 2');
    const opts = await page.locator('[data-gs-mobile-deck-select] option').count();
    check(opts === 3, tag + 'deck: category picker lists All + 2 categories (' + opts + ')');
    await page.selectOption('[data-gs-mobile-deck-select]', 'beta');
    const beta = await page.locator('[data-gs-mobile-deck-track] > article:visible').allTextContents();
    check(beta.length === 1 && /Beta card 1/.test(beta[0]) && (await page.locator('[data-gs-mobile-deck-progress]').getAttribute('aria-valuemax')) === '2', tag + 'deck: category filter shows Beta card 1 of 2');
    await page.selectOption('[data-gs-mobile-deck-select]', '');
    // Swipe left on the card.
    const box = await page.locator('[data-gs-mobile-deck-track]').boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.evaluate(([x, y]) => {
      const t = document.querySelector('[data-gs-mobile-deck-track]');
      const mk = (type, cx2) => new PointerEvent(type, { bubbles: true, pointerType: 'touch', clientX: cx2, clientY: y, button: 0 });
      t.dispatchEvent(mk('pointerdown', x + 80));
      t.dispatchEvent(mk('pointerup', x - 80));
    }, [cx, cy]);
    check((await page.locator('[data-gs-mobile-deck-progress]').getAttribute('aria-valuenow')) === '2', tag + 'deck: swipe left moves to the next card');
  }
  else {
    check(!deckControls && cardsVisible === 5, tag + 'deck: desktop shows all 5 cards');
  }

  // Key-value cards.
  const rowDisplay = await page.evaluate(() => getComputedStyle(document.querySelector('.gs-mobile-kv tbody tr')).display);
  const label = await page.evaluate(() => getComputedStyle(document.querySelector('.gs-mobile-kv tbody td'), '::before').content);
  if (mobile) {
    check(rowDisplay === 'block' && /Year/.test(label), tag + 'kv: rows become cards with column labels (' + rowDisplay + ', ' + label + ')');
  }
  else {
    check(rowDisplay === 'table-row', tag + 'kv: desktop keeps table rows (' + rowDisplay + ')');
  }

  // Fit viewport.
  const tools = await page.locator('[data-gs-mobile-fit-tools]').isVisible();
  if (mobile) {
    const svg = await page.locator('[data-harness-svg]').boundingBox();
    const frame = await page.locator('[data-gs-mobile-fit-frame]').boundingBox();
    check(tools && svg.width <= frame.width + 1, tag + 'fit: SVG fitted to frame width (' + Math.round(svg.width) + ' <= ' + Math.round(frame.width) + ')');
    const before = await page.evaluate(() => document.querySelector('[data-gs-mobile-fit]').gsMobileUiFitViewport.scale());
    await page.locator('[data-gs-mobile-zoom="in"]').click();
    const after = await page.evaluate(() => document.querySelector('[data-gs-mobile-fit]').gsMobileUiFitViewport.scale());
    check(after > before, tag + 'fit: Zoom in increases scale (' + before.toFixed(3) + ' -> ' + after.toFixed(3) + ')');
    check((await overflow(page)) <= 0, tag + 'fit: zoomed frame does not widen the page');
    await page.locator('[data-gs-mobile-zoom="fit"]').click();
    const fit = await page.evaluate(() => document.querySelector('[data-gs-mobile-fit]').gsMobileUiFitViewport.scale());
    check(Math.abs(fit - before) < 0.001, tag + 'fit: Fit returns to fit-to-width');
    await page.locator('[data-gs-mobile-zoom="in"]').focus();
    await page.keyboard.press('+');
    const kb = await page.evaluate(() => document.querySelector('[data-gs-mobile-fit]').gsMobileUiFitViewport.scale());
    check(kb > fit, tag + 'fit: + key zooms in');
    await page.keyboard.press('0');
  }
  else {
    const svg = await page.locator('[data-harness-svg]').boundingBox();
    check(!tools && Math.round(svg.width) === 1200, tag + 'fit: desktop shows the SVG at natural size, no zoom toolbar');
  }

  // Form sheet.
  const toggle = await page.locator('[data-gs-mobile-sheet-toggle]').isVisible();
  if (mobile) {
    const pos = await page.evaluate(() => getComputedStyle(document.querySelector('[data-gs-mobile-sheet]')).position);
    check(toggle && pos === 'fixed' && !(await page.locator('[data-gs-mobile-sheet-panel]').isVisible()), tag + 'sheet: fixed bottom toggle, collapsed on load');
    await page.locator('[data-gs-mobile-sheet-toggle]').click();
    check((await page.locator('[data-gs-mobile-sheet-toggle]').getAttribute('aria-expanded')) === 'true' && await page.locator('[data-gs-mobile-sheet-action]').isVisible(), tag + 'sheet: opens with sticky primary action');
    const actionBox = await page.locator('[data-gs-mobile-sheet-action]').boundingBox();
    check(actionBox && actionBox.y + actionBox.height <= h + 1, tag + 'sheet: primary action is on screen');
    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: SHOTS + '/harness-' + w + 'x' + h + '-sheet-open.png' });
    }
    await page.locator('#harness-field-1').focus();
    await page.keyboard.press('Escape');
    const back = await page.evaluate(() => document.activeElement?.hasAttribute('data-gs-mobile-sheet-toggle'));
    check((await page.locator('[data-gs-mobile-sheet]').getAttribute('data-gs-mobile-open')) === 'false' && back, tag + 'sheet: Escape collapses and returns focus to the toggle');
    const dialogs = await page.locator('[data-gs-mobile-sheet][role="dialog"], dialog.gs-mobile-sheet').count();
    check(dialogs === 0, tag + 'sheet: not a dialog, so popup window controls (#1036) do not add window buttons');
  }
  else {
    check(!toggle && await page.locator('#harness-field-6').isVisible() && await page.locator('[data-gs-mobile-sheet-action]').isVisible(), tag + 'sheet: desktop shows fields and action inline, no toggle');
  }

  const small = await smallTargets(page);
  check(small.length === 0, tag + 'tap targets at least 44px' + (small.length ? ': ' + small.join('; ') : ''));
  const light = await lightBackgrounds(page);
  check(light.length === 0, tag + 'no light backgrounds in mobile components' + (light.length ? ': ' + light.join('; ') : ''));
  check((await overflow(page)) <= 0, tag + 'no horizontal overflow after interactions');
  check(errors.length === 0, tag + 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: SHOTS + '/harness-' + w + 'x' + h + '.png', fullPage: true });
  }
  await ctx.close();
}

// Reduced motion: transitions collapse to 0s.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const login = loginUrl();
  if (login) await page.goto(login, { waitUntil: 'networkidle' });
  await page.goto(BASE + '/admin/gs-mobile-ui-harness', { waitUntil: 'networkidle' });
  const d = await page.evaluate(() => getComputedStyle(document.querySelector('.gs-mobile-sheet__chevron')).transitionDuration);
  check(parseFloat(d) === 0, 'prefers-reduced-motion: chevron transition is ' + d);
  await ctx.close();
}

await browser.close();
console.log('\nMobile SDC foundation: ' + passes.length + ' passed, ' + failures.length + ' failed.');
process.exit(failures.length ? 1 : 0);
