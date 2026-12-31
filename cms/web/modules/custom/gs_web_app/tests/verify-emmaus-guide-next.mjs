#!/usr/bin/env node
/**
 * The Road to Emmaus guide's playback controls (Prev, Play, Next) must not be
 * restyled or covered by the shared popup window controls, and Next must advance
 * the guide on click, at 412 and 1920 widths.
 *
 * The guide is CMS content that is on preview 1229 but not on feat/globalstatus-dev,
 * so run this against the preview:
 *   GS_HOST=https://globalstatus-cms-multidev-1229.fly.dev \
 *     node cms/web/modules/custom/gs_web_app/tests/verify-emmaus-guide-next.mjs
 * Login uses drush uli through flyctl unless GS_NO_LOGIN=1. Pictures are not downloaded.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire((process.env.GS_PLAYWRIGHT_DIR || '/workspace/gs433/pw-runner') + '/package.json');
const { chromium } = require('playwright-core');

const HOST = process.env.GS_HOST || 'https://globalstatus-cms-multidev-1229.fly.dev';
const SHOTS = process.env.GS_SHOTS || '';
const TAG = process.env.GS_TAG || 'emmaus-after';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LAYERS = [
  ['bp-jesus-fulfilled-prophecies', 'Prophecies Fulfilled by Jesus'],
  ['guide-road-to-emmaus', 'Guided Study link'],
];
const VIEWS = [['412', 412, 915], ['1920', 1920, 1080]];
let failures = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; };

async function login(page) {
  if (process.env.GS_NO_LOGIN === '1') return;
  const uli = execSync('/home/box/.fly/bin/flyctl ssh console -a globalstatus-cms-multidev-1229 -u app -C "drush --uri=' + HOST + ' uli --name=admin --no-browser /_dev/site/globalbiblehistory.app"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).find(l => l.startsWith('https://'));
  await page.goto(uli, { waitUntil: 'domcontentloaded', timeout: 90000 });
}

const browser = await chromium.launch({ executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const c0 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p0 = await c0.newPage();
  await login(p0);
  const state = await c0.storageState();
  await c0.close();

  for (const [vn, width, height] of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width, height }, storageState: state, hasTouch: width < 700, isMobile: width < 700 });
    const page = await ctx.newPage();
    await page.route('**/*', r => r.request().resourceType() === 'image' ? r.abort() : r.continue());
    for (const [layer, label] of LAYERS) {
      const tag = vn + ' ' + label + ' (#layer=' + layer + ')';
      await page.goto('about:blank');
      await page.goto(HOST + '/app/#layer=' + layer, { waitUntil: 'domcontentloaded', timeout: 90000 });
      try {
        await page.waitForSelector('#main .gsp-host .gsp-count', { timeout: 90000 });
      } catch (e) {
        check(false, tag + ': guide did not load');
        continue;
      }
      await page.waitForTimeout(1500);
      const ctl = page.locator('#main .gsp-host .gsp-ctl').first();
      await ctl.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => {
        const ctl = document.querySelector('#main .gsp-host .gsp-ctl');
        const cs = getComputedStyle(ctl);
        const r = ctl.getBoundingClientRect();
        const buttons = [...ctl.querySelectorAll('button')].map(b => {
          const q = b.getBoundingClientRect();
          const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
          return { name: b.dataset.gspCtl, rect: q, covered: !(top === b || b.contains(top)), top: top ? top.tagName + '.' + top.className : null };
        });
        // Prev, Play and Next sit side by side in one row.
        const sameRow = buttons.length >= 3 && buttons.every(b => Math.abs(b.rect.top - buttons[0].rect.top) < 4);
        const host = document.querySelector('#main .gsp-host');
        return {
          display: cs.display, width: Math.round(r.width), height: Math.round(r.height), sameRow,
          buttons: buttons.map(b => ({ name: b.name, covered: b.covered, top: b.top })),
          popupButtonsInGuide: host.querySelectorAll('.gspw-controls, .gspw-ctl, .gsp-controls').length,
        };
      });
      check(info.display === 'flex' && info.width > 120, tag + ': guide control row keeps its own layout (display ' + info.display + ', width ' + info.width + 'px)');
      check(info.sameRow, tag + ': Prev, Play and Next are side by side');
      const next = info.buttons.find(b => b.name === 'next');
      check(next && !next.covered, tag + ': Next is not covered' + (next && next.covered ? ' (top element ' + next.top + ')' : ''));
      check(info.buttons.every(b => !b.covered), tag + ': no guide control is covered');
      check(info.popupButtonsInGuide === 0, tag + ': popup window controls are not attached to the inline guide');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + TAG + '-' + layer + '-' + vn + '.png' });

      const before = await page.locator('#main .gsp-host .gsp-count').innerText();
      let clicked = true;
      try {
        await page.locator('#main .gsp-host [data-gsp-ctl="next"]').first().click({ timeout: 8000 });
      } catch (e) {
        clicked = false;
      }
      await page.waitForTimeout(700);
      const after = await page.locator('#main .gsp-host .gsp-count').innerText();
      check(clicked && /Step 1 of/.test(before) && /Step 2 of/.test(after), tag + ': clicking Next advances the guide (' + before.trim() + ' -> ' + after.trim() + ')');
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failure(s)' : 'All Road to Emmaus guide Next checks passed');
process.exit(failures ? 1 : 0);
