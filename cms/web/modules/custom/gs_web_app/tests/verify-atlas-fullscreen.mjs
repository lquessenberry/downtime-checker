#!/usr/bin/env node
/**
 * Full-screen toggle on history atlas war/campaign map windows.
 *
 * The history atlas window (.ha-modal / .ha-dialog) is served by the integration
 * preview, so point this at a site that has it:
 *   GS_HOST=https://globalstatus-cms-multidev-1229.fly.dev GS_ULI="<one-time login url>" \
 *     node cms/web/modules/custom/gs_web_app/tests/verify-atlas-fullscreen.mjs
 * GS_SHOTS=<dir> saves screenshots. GS_PLAYWRIGHT_DIR overrides the Playwright location.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire((process.env.GS_PLAYWRIGHT_DIR || '/workspace/gs433/pw-runner') + '/package.json');
const { chromium } = require('playwright-core');

const HOST = process.env.GS_HOST || 'https://globalstatus-cms-multidev-1229.fly.dev';
const ULI = process.env.GS_ULI || '';
const SHOTS = process.env.GS_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const SITES = [
  ['globalwarhistory.app', "King Philip's War"],
  ['globalhistory.app', null],
];
const VIEWS = [['1920', 1920, 1080], ['1366', 1366, 768], ['412', 412, 915]];

let failures = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; };

const browser = await chromium.launch({ executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const [site, want] of SITES) {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    if (ULI) {
      const u = ULI.replace(/\/_dev\/site\/[^/?]+/, '/_dev/site/' + site);
      await page.goto(u, { waitUntil: 'networkidle', timeout: 60000 });
    }
    const load = async () => {
      await page.goto(HOST + '/app/', { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 });
    };
    await load();
    check((await page.title()).length > 0, site + ' loaded: ' + (await page.title()));

    const openDialog = async () => {
      if (await page.locator('.ha-dialog').count()) return;
      if (want && await page.locator('#search').count()) {
        await page.fill('#search', want);
        await page.waitForTimeout(700);
      }
      let card = want ? page.locator('.ha-card').filter({ hasText: want }).first() : page.locator('.ha-card').first();
      if (!(await card.count())) card = page.locator('.ha-card').first();
      await card.scrollIntoViewIfNeeded();
      const opener = card.locator('[data-ha-open]').first();
      await opener.click();
      await page.waitForSelector('.ha-dialog', { timeout: 15000 });
      await page.waitForSelector('.ha-dialog .leaflet-tile-loaded', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1200);
    };
    const state = () => page.evaluate(() => {
      const modal = document.querySelector('.ha-modal');
      const dlg = modal.querySelector('.ha-dialog').getBoundingClientRect();
      const map = modal.querySelector('.ha-map').getBoundingClientRect();
      const stage = modal.querySelector('.ha-stage').getBoundingClientRect();
      const btn = modal.querySelector('[data-ha-full]');
      const tiles = [...modal.querySelectorAll('.leaflet-tile-loaded')];
      const mr = modal.querySelector('.ha-map').getBoundingClientRect();
      const covering = tiles.filter(t => { const r = t.getBoundingClientRect(); return r.right > mr.left && r.left < mr.right && r.bottom > mr.top && r.top < mr.bottom; }).length;
      return {
        full: modal.classList.contains('ha-modal-full'),
        native: (document.fullscreenElement || document.webkitFullscreenElement) === modal,
        pressed: btn && btn.getAttribute('aria-pressed'),
        label: btn && btn.getAttribute('aria-label'),
        dlg: { w: Math.round(dlg.width), h: Math.round(dlg.height) },
        map: { w: Math.round(map.width), h: Math.round(map.height) },
        stageH: Math.round(stage.height),
        vw: window.innerWidth, vh: window.innerHeight,
        leafletSize: (() => { const s = modal.querySelector('.ha-map .leaflet-map-pane'); return !!s; })(),
        tiles: covering,
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 || modal.scrollWidth > modal.clientWidth + 1,
        btnVisible: !!btn && btn.getBoundingClientRect().width > 0,
      };
    });
    const shot = async name => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };

    for (const [vn, w, h] of VIEWS) {
      await page.setViewportSize({ width: w, height: h });
      await load();
      await openDialog();
      const tag = site.split('.')[0] + '-' + vn;
      const before = await state();
      await shot(tag + '-before');
      check(before.btnVisible, tag + ' full-screen button is shown in the window header');
      check(!before.full, tag + ' starts windowed');

      await page.click('.ha-dialog [data-ha-full]');
      await page.waitForTimeout(1500);
      const on = await state();
      await shot(tag + '-fullscreen');
      check(on.full && on.pressed === 'true', tag + ' button enters full screen ' + JSON.stringify({ native: on.native }));
      check(on.dlg.w >= on.vw - 1 && on.dlg.h >= on.vh - 1, tag + ' window fills the viewport ' + JSON.stringify(on.dlg) + ' vs ' + on.vw + 'x' + on.vh);
      check(on.map.w > before.map.w || on.map.h > before.map.h, tag + ' map grows ' + JSON.stringify(before.map) + ' -> ' + JSON.stringify(on.map));
      if (w > 900) check(on.stageH >= on.vh * 0.6, tag + ' map area takes most of the screen (stage ' + on.stageH + ' of ' + on.vh + ')');
      check(on.map.h >= on.vh * 0.4, tag + ' map height is substantial (' + on.map.h + ' of ' + on.vh + ')');
      check(on.tiles > 0, tag + ' map tiles cover the resized map (' + on.tiles + ')');
      check(!on.overflowX, tag + ' no horizontal overflow in full screen');

      await page.keyboard.press('Escape');
      await page.waitForTimeout(1200);
      const off = await state().catch(() => null);
      await shot(tag + '-after-esc');
      check(!!off && !off.full && off.pressed === 'false', tag + ' Esc leaves full screen and keeps the window open');
      check(!!off && Math.abs(off.dlg.w - before.dlg.w) <= 2 && Math.abs(off.map.w - before.map.w) <= 2, tag + ' window and map return to their earlier size');

      await page.click('.ha-dialog [data-ha-full]');
      await page.waitForTimeout(1200);
      await page.click('.ha-dialog [data-ha-full]');
      await page.waitForTimeout(1200);
      const off2 = await state();
      check(!off2.full && Math.abs(off2.map.w - before.map.w) <= 2, tag + ' button exits full screen again');

      // Launch Presentation from the full-screen window must still open Presentation Mode.
      await page.click('.ha-dialog [data-ha-full]');
      await page.waitForTimeout(1000);
      const lp = page.locator('.ha-dialog .gs-launch-presentation').first();
      if (await lp.count()) {
        await lp.click();
        await page.waitForTimeout(2500);
        const pres = await page.evaluate(() => document.body.classList.contains('sp-open') && !!document.querySelector('.sp-overlay:not([hidden])'));
        await shot(tag + '-presentation-from-fullscreen');
        check(pres, tag + ' Launch Presentation opens Presentation Mode from the full-screen window');
      } else {
        check(false, tag + ' Launch Presentation button present');
      }
    }

    // CSS fallback (Fullscreen API unavailable, as on iPhone Safari).
    await page.setViewportSize({ width: 1366, height: 768 });
    await load();
    await page.evaluate(() => {
      Element.prototype.requestFullscreen = undefined;
      Element.prototype.webkitRequestFullscreen = undefined;
    });
    await openDialog();
    await page.click('.ha-dialog [data-ha-full]');
    await page.waitForTimeout(1200);
    const fb = await state();
    await shot(site.split('.')[0] + '-fallback-fullscreen');
    check(fb.full && !fb.native && fb.dlg.w >= fb.vw - 1 && fb.dlg.h >= fb.vh - 1, site + ' CSS fallback fills the viewport without the Fullscreen API');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    const fb2 = await state().catch(() => null);
    check(!!fb2 && !fb2.full, site + ' Esc leaves the CSS fallback full screen and keeps the window open');

    check(errors.length === 0, site + ' no page or console errors ' + JSON.stringify(errors.slice(0, 5)));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failure(s)' : 'All full-screen checks passed');
process.exit(failures ? 1 : 0);
