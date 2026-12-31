#!/usr/bin/env node
// The Guided Study page links to the Road to Emmaus guide and opens it.
// BASE=http://host node verify-emmaus-guided-study.mjs
// MODE=base checks a build before the Road to Emmaus guide (#999) is installed.
// Optional: STATE, PICK, OUT, TAG, WIDTHS=1920,1440,412, MINIMIZE_REQUESTS=1.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', '/workspace/gs433/pw-runner/node_modules/playwright-core'].filter(Boolean)) {
  try { ({ chromium } = require(p)); break; } catch (_) { /* Try the next location. */ }
}
if (!chromium) throw new Error('playwright-core is required');

const BASE = process.env.BASE || 'http://globalstatus-cms.ddev.site';
const OUT = process.env.OUT || '';
const TAG = process.env.TAG || 'local';
const baseMode = process.env.MODE === 'base';
const GUIDED = 'btl-guided-stories';
const EMMAUS = 'guide-road-to-emmaus';
const allViewports = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1440', width: 1440, height: 900 },
  { name: '412', width: 412, height: 915 },
];
const widths = (process.env.WIDTHS || '1920,1440,412').split(',');
const viewports = allViewports.filter(v => widths.includes(v.name));
assert(viewports.length, 'No matching viewport');
if (OUT) fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
let failed = 0;
let passed = 0;
try {
  for (const vp of viewports) {
    const options = { viewport: { width: vp.width, height: vp.height } };
    if (process.env.STATE) options.storageState = process.env.STATE;
    const ctx = await browser.newContext(options);
    const page = await ctx.newPage();
    const errors = [];
    if (new URL(BASE).hostname.endsWith('.ddev.site')) {
      const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../sites/bible-pictures/img');
      await page.route('**/bible-pictures/img/**', async route => {
        const file = path.join(root, path.basename(decodeURIComponent(new URL(route.request().url()).pathname)));
        if (fs.existsSync(file)) await route.fulfill({ path: file });
        else await route.continue();
      });
    }
    if (process.env.MINIMIZE_REQUESTS === '1') {
      // Gentle preview check: keep the browser from downloading pictures.
      await page.route('**/*', route => route.request().resourceType() === 'image' ? route.abort() : route.continue());
    }
    page.on('pageerror', e => errors.push(e.message));
    const ready = async id => {
      await page.waitForFunction(id => window.BibleReader?.state?.route === 'layer' &&
        window.BibleReader.state.id === id && window.BibleReader.state.model &&
        document.querySelector('#main .page-head h1'), id, { timeout: 90000 });
    };
    const go = async id => {
      // A fresh page load also verifies direct links.
      await page.goto('about:blank');
      await page.goto(BASE + '/app/#layer=' + id, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await ready(id.split('&')[0]);
    };
    const layout = async () => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(overflow <= 2, 'Horizontal overflow: ' + overflow);
    };
    const shot = async name => {
      if (!OUT) return;
      await page.waitForTimeout(500);
      await page.screenshot({ path: OUT + '/' + TAG + '-' + name + '-' + vp.name + '.png' });
    };
    const guideVisible = async () => {
      await ready(EMMAUS);
      assert.equal(new URL(page.url()).hash, '#layer=' + EMMAUS);
      assert.match(await page.locator('#main .page-head h1').innerText(), /Road to Emmaus/);
      const host = page.locator('#main .gsp-host');
      await host.locator('.gsp-count').waitFor({ state: 'visible' });
      assert.match(await host.locator('.gsp-count').innerText(), /Step 1 of 21/);
      await layout();
      const heading = await page.locator('#main .page-head h1').boundingBox();
      assert(heading && heading.width >= Math.min(300, vp.width - 80), 'Emmaus heading has enough width');
    };
    try {
      if (process.env.PICK) await page.goto(BASE + process.env.PICK, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await go(GUIDED);
      const tours = page.locator('#main .page-head [data-action="tour"]');
      assert.equal(await tours.count(), 4, 'The four existing tours remain');
      const link = page.locator('#main .page-head a[href="#layer=' + EMMAUS + '"]');
      const dialog = page.locator('#study-presentation');
      const launch = id => page.locator('[data-gs-present-id="' + id + '"]:visible').first();

      if (baseMode) {
        assert.equal(await link.count(), 0, 'No link to a guide that is not installed');
        await tours.nth(1).click();
        await page.waitForFunction(() => window.BibleReader.state.tour === 1 && document.querySelector('#main [data-action="tour"][data-value="1"].active'));
        await tours.nth(0).click();
        await page.waitForFunction(() => document.querySelector('#main [data-action="tour"][data-value="0"].active'));
        await layout();
        await go(GUIDED + '&tour=2');
      } else {
        await link.waitFor({ state: 'visible' });
        assert.equal(await link.count(), 1);
        assert.equal((await link.innerText()).trim(), 'The Road to Emmaus');
        const styles = await link.evaluate(el => {
          const button = el.parentElement.querySelector('button:not(.active)');
          const a = getComputedStyle(el), b = getComputedStyle(button);
          const keys = ['color', 'fontSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderRadius'];
          return { link: keys.map(k => a[k]), button: keys.map(k => b[k]) };
        });
        assert.deepEqual(styles.link, styles.button, 'Emmaus link matches the existing tour controls');
        await layout();
        await link.evaluate(el => {
          window.scrollTo(0, 0);
          if (el.getBoundingClientRect().bottom > window.innerHeight) el.parentElement.scrollIntoView({block: 'center', behavior: 'instant'});
        });
        await shot('guided-study');

        await link.click();
        await guideVisible();
        await shot('emmaus');
        await page.locator('#main .gsp-host [data-gsp-ctl="next"]').click();
        await page.waitForFunction(() => /Step 2 of 21/.test(document.querySelector('#main .gsp-count')?.textContent || ''));

        await page.locator('#main nav[aria-label="Guided studies"] a[href="#layer=' + GUIDED + '&tour=1"]').click();
        await ready(GUIDED);
        await page.locator('#main [data-action="tour"][data-value="1"].active').waitFor();

        await go(EMMAUS);
        await guideVisible();

        await launch(EMMAUS).click();
        await dialog.locator('.sp-study').filter({ hasText: /Road to Emmaus/ }).waitFor({ timeout: 90000 });
        await dialog.locator('.sp-slide h2').filter({ hasText: 'Beginning at Moses' }).waitFor({ timeout: 90000 });
        await shot('presentation-emmaus');
        await dialog.locator('[data-sp="next"]').click();
        await page.waitForFunction(() => {
          const h = document.querySelector('#study-presentation .sp-slide h2');
          return h && !h.textContent.includes('Beginning at Moses');
        });
        await dialog.locator('[data-sp="close"]').click();

        await go(GUIDED);
        await tours.nth(0).click();
        await launch(GUIDED).click();
        const presentationLink = dialog.locator('[data-sp-emmaus="open"]');
        await presentationLink.waitFor({ state: 'visible', timeout: 90000 });
        const originalTitle = await dialog.locator('.sp-slide h2').innerText();
        await shot('presentation-guided-study');
        await presentationLink.click();
        await dialog.locator('.sp-study').filter({ hasText: /Road to Emmaus/ }).waitFor({ timeout: 90000 });
        await dialog.locator('[data-sp-emmaus="back"]').waitFor({ state: 'visible', timeout: 90000 });
        await dialog.locator('[data-sp-emmaus="back"]').click();
        await dialog.locator('[data-sp-emmaus="open"]').waitFor({ state: 'visible' });
        assert.equal(await dialog.locator('.sp-slide h2').innerText(), originalTitle);
        await dialog.locator('[data-sp="close"]').click();

        // The original location of the guide continues to show it.
        await go('bp-jesus-fulfilled-prophecies');
        await page.locator('#main .gsp-host .gsp-count').waitFor({ state: 'visible' });
        assert.match(await page.locator('#main .gsp-count').innerText(), /Step 1 of 21/);
      }
      assert.deepEqual(errors, [], 'Browser errors');
      passed++;
      console.log('[PASS] ' + vp.name + ': ' + (baseMode ?
        'base build before #999 keeps the four existing tours and has no broken Emmaus link' :
        'Guided Study links to the 21-step Road to Emmaus guide; direct link and Presentation Mode work'));
    } catch (e) {
      failed++;
      console.error('[FAIL] ' + vp.name + ': ' + (e.stack || e));
      if (errors.length) console.error('Browser errors:', errors);
      await shot('failure').catch(() => {});
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log('Emmaus guided study: ' + passed + '/' + (passed + failed) + ' viewports passed.');
process.exit(failed ? 1 : 0);
