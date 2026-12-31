#!/usr/bin/env node
/**
 * Shared popup window controls on a plain build based on feat/globalstatus-dev.
 * Uses the globalstatus .qe-window, which exists on that branch.
 *
 *   node cms/web/modules/custom/gs_web_app/tests/verify-popup-window-controls-dev.mjs
 *
 * GS_HOST defaults to the local DDEV site. GS_SHOTS optionally saves screenshots.
 * GS_PLAYWRIGHT_DIR is a directory containing playwright-core.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire((process.env.GS_PLAYWRIGHT_DIR || '/workspace/gs433/pw-runner') + '/package.json');
const { chromium } = require('playwright-core');

const HOST = process.env.GS_HOST || 'http://globalstatus-cms.ddev.site';
const SHOTS = process.env.GS_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

const executablePath = process.env.GS_CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-setuid-sandbox'] });

async function open(page, tag) {
  await page.goto(HOST + '/app/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const pop = page.getByRole('button', { name: 'Pop out map' }).first();
  const feed = page.getByRole('button', { name: 'Live feeds' }).first();
  await pop.or(feed).first().waitFor({ state: 'attached', timeout: 30000 });
  await page.waitForTimeout(1500);
  if (await pop.count() && await pop.isVisible()) await pop.click();
  else await feed.click();
  const win = page.locator('.qe-window').last();
  await win.waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(700);
  return win;
}

async function info(page) {
  return page.evaluate(() => {
    const w = [...document.querySelectorAll('.qe-window')].filter(e => e.getBoundingClientRect().width > 0).pop();
    if (!w) return null;
    const r = w.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), full: w.classList.contains('fullscreen'), min: w.classList.contains('minimized'), shared: w.classList.contains('gspw-win') };
  });
}

try {
  for (const [name, width, height] of [['1920', 1920, 1080], ['412', 412, 915]]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const tag = 'globalstatus dev ' + name;
    try {
      let win = await open(page, tag);
      const assets = await page.evaluate(() => {
        const urls = performance.getEntriesByType('resource').map(e => e.name);
        let cssRule = false;
        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch { continue; }
          for (const rule of rules) {
            if (rule.selectorText === '.gspw-controls') cssRule = true;
          }
        }
        return {
          js: !!window.GSPopupWindowControls,
          css: cssRule,
          resources: urls.filter(u => u.includes('popup-window-controls')).length,
        };
      });
      check(assets.js, tag + ' shared popup JavaScript is loaded by the page');
      check(assets.css, tag + ' shared popup CSS is loaded by the page');

      const s0 = await info(page);
      check(!!s0 && s0.shared, tag + ' .qe-window is enhanced by the shared controls');
      check(await win.locator('[data-win="full"]').isVisible() && await win.locator('[data-win="min"]').isVisible() && await win.locator('[data-win="close"]').isVisible(),
        tag + ' full screen, minimize and close controls are visible');
      check(await win.locator('.gspw-ctl').count() === 0, tag + ' existing controls are not duplicated');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/dev-globalstatus-' + name + '.png' });

      await win.locator('[data-win="full"]').click();
      await page.waitForTimeout(900);
      const s1 = await info(page);
      check(!!s1 && s1.full && s1.w >= width - 2 && s1.h >= height - 2, tag + ' full screen fills the viewport ' + (s1 ? s1.w + 'x' + s1.h : 'closed'));
      if (SHOTS) await page.screenshot({ path: SHOTS + '/dev-globalstatus-' + name + '-fullscreen.png' });

      await page.keyboard.press('Escape');
      await page.waitForTimeout(900);
      const s2 = await info(page);
      check(!!s2 && !s2.full, tag + ' Escape leaves full screen and keeps the window open');

      await win.locator('[data-win="min"]').click();
      await page.waitForTimeout(600);
      const s3 = await info(page);
      check(!!s3 && s3.min && s3.h < s0.h, tag + ' minimize collapses the window');
      await win.locator('[data-win="min"]').click();
      await page.waitForTimeout(600);
      const s4 = await info(page);
      check(!!s4 && !s4.min && Math.abs(s4.h - s0.h) <= 2, tag + ' minimize again restores the window');

      await win.locator('[data-win="close"]').click();
      await page.waitForTimeout(700);
      check(!(await info(page)), tag + ' close removes the window');

      // A dialog with only a close button receives the missing shared controls.
      await page.evaluate(() => {
        const d = document.createElement('section');
        d.id = 'gsp-dev-test-dialog';
        d.setAttribute('role', 'dialog');
        d.setAttribute('aria-label', 'Test dialog');
        d.style.cssText = 'position:fixed;left:10px;top:80px;width:300px;background:#111;color:#fff;z-index:2000000000';
        d.innerHTML = '<header><span>Test dialog</span><button type="button" aria-label="Close test dialog">×</button></header><p>Dialog content</p>';
        d.querySelector('button').addEventListener('click', () => d.remove());
        document.body.appendChild(d);
      });
      const d = page.locator('#gsp-dev-test-dialog');
      await d.locator('.gspw-ctl').first().waitFor({ state: 'attached', timeout: 5000 });
      check(await d.getByRole('button', { name: 'Full screen' }).isVisible() && await d.getByRole('button', { name: 'Minimize window' }).isVisible(),
        tag + ' a dialog without window controls gets full screen and minimize');
      await d.getByRole('button', { name: 'Full screen' }).click();
      await page.waitForTimeout(900);
      check(await d.evaluate(e => e.classList.contains('gspw-win-full')), tag + ' shared full screen turns on');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(900);
      check(await d.count() === 1 && await d.evaluate(e => !e.classList.contains('gspw-win-full')), tag + ' Escape leaves shared full screen');
      await d.getByRole('button', { name: 'Minimize window' }).click();
      check(await d.evaluate(e => e.classList.contains('gspw-win-min')), tag + ' shared minimize collapses the dialog');
      await d.getByRole('button', { name: /Minimize window|Restore/ }).click();
      check(await d.evaluate(e => !e.classList.contains('gspw-win-min')), tag + ' shared minimize restores the dialog');
      await d.getByRole('button', { name: 'Close test dialog' }).click();
      check(await d.count() === 0, tag + ' shared dialog closes');

      win = await open(page, tag);
      await win.locator('h2').click();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(900);
      check(!(await info(page)), tag + ' Escape closes a window that is not full screen');
      check(errors.length === 0, tag + ' no page errors ' + JSON.stringify(errors.slice(0, 4)));
    } catch (e) {
      check(false, tag + ': ' + e.message.split(String.fromCharCode(10))[0]);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/dev-globalstatus-' + name + '-error.png' }).catch(() => {});
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failure(s)' : 'All dev popup window control checks passed');
process.exit(failures ? 1 : 0);
