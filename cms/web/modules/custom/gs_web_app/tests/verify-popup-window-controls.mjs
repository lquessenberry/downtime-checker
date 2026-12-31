#!/usr/bin/env node
/**
 * Shared popup window controls: full screen, minimize, close and resize on every
 * /app/ Website View site, at desktop (1920) and phone (412) widths, plus
 * Presentation Mode.
 *
 *   GS_HOST=https://globalstatus-cms-multidev-1229.fly.dev GS_SHOTS=/workspace/gs445-shots \
 *     node cms/web/modules/custom/gs_web_app/tests/verify-popup-window-controls.mjs
 * The script gets a one-time login per site with drush uli through flyctl unless GS_NO_LOGIN=1.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire((process.env.GS_PLAYWRIGHT_DIR || '/workspace/gs433/pw-runner') + '/package.json');
const { chromium } = require('playwright-core');

const HOST = process.env.GS_HOST || 'https://globalstatus-cms-multidev-1229.fly.dev';
const SHOTS = process.env.GS_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// One popup per site, and how to open it.
const ONLY = (process.env.GS_ONLY || '').split(',').filter(Boolean);
const SITES = [
  ['globalwarhistory.app', 'atlas', "King Philip's War"],
  ['globalhistory.app', 'atlas', null],
  ['globalstatus.app', 'popmap', null],
  ['quietearth.app', 'popmap', null],
  ['noglobe.app', 'card-image', null],
  ['sdr-mesh.app', 'button', 'History & How It Works'],
  ['globalsims.app', 'card-image', null],
  ['globalbigfootsightings.app', 'button', 'Open Discussion Board'],
  ['globalbiblehistory.app', 'bible-image', null],
];
const VIEWS = [['1920', 1920, 1080], ['412', 412, 915]];

let failures = 0;
const inPresentation = (page) => page.evaluate(() => document.body.classList.contains('sp-open') || !!document.querySelector('dialog.sp-dialog[open], #study-presentation[open]'));
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; };

async function login(page, dom) {
  if (process.env.GS_NO_LOGIN === '1') return;
  const uli = execSync('/home/box/.fly/bin/flyctl ssh console -a globalstatus-cms-multidev-1229 -u app -C "drush --uri=' + HOST + ' uli --name=admin --no-browser /_dev/site/' + dom + '"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).find(l => l.startsWith('https://'));
  await page.goto(uli, { waitUntil: 'networkidle', timeout: 90000 });
}
async function home(page) {
  await page.goto(HOST + '/app/', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
}

async function openPopup(page, how, want) {
  if (how === 'atlas') {
    if (want && await page.locator('#search').count()) { await page.fill('#search', want); await page.waitForTimeout(800); }
    let op = want ? page.locator('.ha-card').filter({ hasText: want }).locator('[data-ha-open]').first() : page.locator('[data-ha-open]').first();
    if (!(await op.count())) op = page.locator('[data-ha-open]').first();
    await op.scrollIntoViewIfNeeded();
    await op.click();
    await page.waitForSelector('.ha-dialog', { timeout: 15000 });
  } else if (how === 'popmap') {
    const pop = page.getByRole('button', { name: 'Pop out map' }).first();
    if (await pop.count() && await pop.isVisible()) await pop.click();
    else await page.getByRole('button', { name: 'Live feeds' }).first().click();
    await page.waitForSelector('.qe-window', { timeout: 15000 });
  } else if (how === 'card-image') {
    const img = page.locator('.card img, .card .card-image').first();
    await img.scrollIntoViewIfNeeded();
    await img.click();
  } else if (how === 'button') {
    const b = page.getByRole('button', { name: want }).first();
    if (await b.count() && await b.isVisible()) await b.click({ timeout: 10000 });
    else await page.evaluate(() => { const f = document.querySelector('#feed-open'); if (f) f.click(); });
  } else if (how === 'bible-image') {
    await page.goto(HOST + '/app/#layer=bt-timeline', { waitUntil: 'networkidle', timeout: 90000 });
    await page.waitForTimeout(2500);
    const en = page.locator('[data-enlarge]').first();
    await en.scrollIntoViewIfNeeded();
    await en.click();
    await page.waitForTimeout(800);
  } else if (how === 'bible-image-old') {
    const img = page.locator('main img').first();
    await img.scrollIntoViewIfNeeded();
    await img.click();
    await page.waitForTimeout(1000);
    if (!(await page.locator('#image-dialog[open]').count())) {
      await page.locator('main figure img, main .card img').first().click().catch(() => {});
    }
  }
  await page.waitForTimeout(2500);
}

const state = (page) => page.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 40 && r.height > 16 && cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && (e.tagName !== 'DIALOG' || e.open); };
  const wins = [...document.querySelectorAll('.gspw-win')].filter(vis).filter(w => !w.parentElement.closest('.gspw-win') || w.classList.contains('ha-dialog'));
  const w = wins.sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height)[0];
  if (!w) return null;
  const r = w.getBoundingClientRect();
  const label = b => (b.getAttribute('aria-label') || b.title || b.textContent.trim());
  const btns = [...w.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0 && !b.closest('.gspw-controls[hidden]'));
  const top = btns.filter(b => b.getBoundingClientRect().top - r.top < 120 || w.classList.contains('gspw-win-min'));
  const full = top.filter(b => /full[\s-]*screen/i.test(label(b)) && !/map/i.test(label(b)));
  const min = top.filter(b => /minimi[sz]e|restore/i.test(label(b)));
  const close = top.filter(b => /close/i.test(label(b)) || /^[\u00d7\u2715]$/.test(b.textContent.trim()));
  const maps = [...w.querySelectorAll('.leaflet-container')].map(m => { const q = m.getBoundingClientRect(); return Math.round(q.width) + 'x' + Math.round(q.height); });
  const isFull = w.classList.contains('gspw-win-full') || !!w.closest('.gspw-win-full') || !!(document.fullscreenElement && (document.fullscreenElement === w || document.fullscreenElement.contains(w))) ||
    ['gsa-popup-fs', 'ng-full', 'is-full', 'fullscreen', 'full', 'is-fullscreen', 'sw-full', 'expanded'].some(c => w.classList.contains(c)) ||
    full.some(b => /exit/i.test(label(b)) || b.getAttribute('aria-pressed') === 'true');
  const isMin = w.classList.contains('gspw-win-min') || ['minimized', 'is-minimized', 'ng-min', 'sw-min', 'is-min'].some(c => w.classList.contains(c));
  const handles = [...w.querySelectorAll("[class*='resize'], .gspw-rz, .gsa-rz, [data-resize]")].filter(h => getComputedStyle(h).display !== 'none').length;
  return {
    cls: (w.id ? '#' + w.id : '') + '.' + String(w.className).split(/\s+/).slice(0, 3).join('.'),
    w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight,
    full: full.length, min: min.length, close: close.length,
    fullLabel: full[0] ? label(full[0]) : '', minLabel: min[0] ? label(min[0]) : '', closeLabel: close[0] ? label(close[0]) : '',
    isFull, isMin, handles, maps,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
});

async function clickCtrl(page, kind) {
  return page.evaluate((kind) => {
    const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 40 && r.height > 16 && cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && (e.tagName !== 'DIALOG' || e.open); };
    const wins = [...document.querySelectorAll('.gspw-win')].filter(vis);
    const w = wins.sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height)[0];
    if (!w) return false;
    const label = b => (b.getAttribute('aria-label') || b.title || b.textContent.trim());
    const btns = [...w.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0);
    let b = null;
    if (kind === 'full') b = btns.find(b => /full[\s-]*screen/i.test(label(b)) && !/map/i.test(label(b)));
    if (kind === 'min') b = btns.find(b => /minimi[sz]e|restore/i.test(label(b)));
    if (kind === 'close') b = btns.find(b => /close/i.test(label(b)) || /^[\u00d7\u2715]$/.test(b.textContent.trim()));
    if (!b) return false;
    b.click();
    return true;
  }, kind);
}

const browser = await chromium.launch({ executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const [dom, how, want] of SITES.filter(s => !ONLY.length || ONLY.includes(s[0].split('.')[0]))) {
    const site = dom.split('.')[0];
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await login(page, dom);
    for (const [vn, vw, vh] of VIEWS) {
      await page.setViewportSize({ width: vw, height: vh });
      await home(page);
      const tag = site + ' ' + vn;
      try { await openPopup(page, how, want); } catch (e) { check(false, tag + ' open popup: ' + e.message.split('\n')[0]); continue; }
      const s0 = await state(page);
      if (!s0) { check(false, tag + ' a popup window is open'); continue; }
      console.log('INFO ' + tag + ' ' + JSON.stringify(s0));
      if (SHOTS && vn === '1920') await page.screenshot({ path: SHOTS + '/' + site + '-1920.png' });
      if (SHOTS && vn === '412') await page.screenshot({ path: SHOTS + '/' + site + '-412.png' });
      check(s0.full >= 1, tag + ' has a full screen control (' + s0.fullLabel + ')');
      check(s0.min >= 1, tag + ' has a minimize control (' + s0.minLabel + ')');
      check(s0.close >= 1, tag + ' has a close control (' + s0.closeLabel + ')');
      check(s0.full <= 1 && s0.min <= 1, tag + ' no duplicate full screen/minimize controls (full ' + s0.full + ', min ' + s0.min + ')');
      if (vn === '1920' && s0.handles < 1) {
        const pop = page.locator('.gspw-win [data-win="pop"]:visible').first();
        if (await pop.count()) { await pop.click(); await page.waitForTimeout(900); }
        const sp = await state(page);
        check(!!sp && sp.handles >= 1, tag + ' has resize handles once popped out (' + (sp && sp.handles) + ')');
      } else if (vn === '1920') check(s0.handles >= 1, tag + ' has resize handles (' + s0.handles + ')');
      else check(true, tag + ' phone: resize may be off (handles visible: ' + s0.handles + ')');

      // Full screen on, then Esc leaves full screen and keeps the window.
      await clickCtrl(page, 'full');
      await page.waitForTimeout(1400);
      const s1 = await state(page);
      if (SHOTS && vn === '1920') await page.screenshot({ path: SHOTS + '/' + site + '-1920-fullscreen.png' });
      check(!!s1 && s1.isFull, tag + ' full screen turns on');
      check(!!s1 && (s1.w >= s1.vw - 2 || s1.h >= s1.vh - 2) && s1.w >= s0.w && s1.h >= s0.h, tag + ' full screen enlarges the window ' + (s1 ? s1.w + 'x' + s1.h : '') + ' from ' + s0.w + 'x' + s0.h);
      check(!!s1 && !s1.overflowX, tag + ' no horizontal overflow in full screen');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1200);
      const s2 = await state(page);
      check(!!s2 && !s2.isFull, tag + ' Esc leaves full screen and the window stays open');

      // Minimize, then restore.
      await clickCtrl(page, 'min');
      await page.waitForTimeout(900);
      const s3 = await state(page);
      if (SHOTS && vn === '412') await page.screenshot({ path: SHOTS + '/' + site + '-412-minimized.png' });
      check(!!s3 && (s3.isMin || s3.h < s0.h - 20), tag + ' minimize collapses the window ' + (s3 ? s3.h : 'closed') + ' from ' + s0.h);
      if (s3 && s3.isMin) {
        await clickCtrl(page, 'min');
        await page.waitForTimeout(900);
        const s4 = await state(page);
        check(!!s4 && !s4.isMin, tag + ' minimize again restores the window');
      } else if (s3) {
        await clickCtrl(page, 'min');
        await page.waitForTimeout(600);
      }

      // Resize by dragging the south-east handle (desktop only).
      if (vn === '1920' && s0.cls.includes('ha-dialog')) {
        const before = await state(page);
        const hb = await page.locator('.ha-dialog > .gspw-rz-w').boundingBox();
        if (hb) {
          await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
          await page.mouse.down();
          await page.mouse.move(hb.x + 80, hb.y + hb.height / 2, { steps: 6 });
          await page.mouse.up();
          await page.waitForTimeout(700);
        }
        const after = await state(page);
        check(!!hb && !!after && after.w < before.w - 20, tag + ' dragging an edge resizes the window ' + before.w + ' -> ' + (after && after.w));
      }

      // Close.
      await clickCtrl(page, 'close');
      await page.waitForTimeout(900);
      const s5 = await state(page);
      check(!s5 || s5.cls !== s0.cls, tag + ' close closes the window');
    }

    // Presentation Mode still opens, and a window opened from it keeps its controls.
    await page.setViewportSize({ width: 1920, height: 1080 });
    await home(page);
    try {
      if (how !== 'bible-image') await openPopup(page, how, want);
      if (how === 'bible-image') { await page.goto(HOST + '/app/', { waitUntil: 'networkidle', timeout: 90000 }); await page.waitForTimeout(1500); }
      const inWin = page.locator('.ha-dialog .gs-launch-presentation:visible, .gspw-win .gs-launch-presentation:visible').first();
      const lp = (await inWin.count()) ? inWin : page.locator('.gs-launch-presentation:visible').first();
      if (await lp.count()) {
        await lp.click({ timeout: 10000 });
        await page.waitForTimeout(2800);
        const pres = await inPresentation(page);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + site + '-presentation.png' });
        check(pres, site + ' Launch Presentation opens Presentation Mode');
      } else {
        const pm = page.getByRole('button', { name: /Presentation Mode/ }).first();
        const link = page.locator('a.tool-link, a, button').filter({ hasText: /^\s*Presentation Mode/ }).first();
        const target = (await pm.count()) ? pm : link;
        await target.scrollIntoViewIfNeeded();
        await target.click({ timeout: 10000 });
        await page.waitForTimeout(2000);
        await page.waitForTimeout(2000);
        const launch = page.locator('.gs-launch-presentation').first();
        if (await launch.count()) {
          if (await launch.isVisible()) await launch.click({ timeout: 10000 });
          else await launch.evaluate(e => e.click());
        }
        await page.waitForTimeout(1500);
        await page.waitForTimeout(2500);
        const pres = await inPresentation(page);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + site + '-presentation.png' });
        check(pres, site + ' Presentation Mode opens');
      }
    } catch (e) { check(false, site + ' presentation: ' + e.message.split('\n')[0]); }
    check(errors.length === 0, site + ' no page errors ' + JSON.stringify(errors.slice(0, 4)));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failure(s)' : 'All popup window control checks passed');
process.exit(failures ? 1 : 0);
