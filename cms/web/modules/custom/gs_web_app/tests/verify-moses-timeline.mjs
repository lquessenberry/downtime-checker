#!/usr/bin/env node
// Browser check for the Life of Moses on the globalbiblehistory Bible Timeline.
// BASE=http://host node verify-moses-timeline.mjs
// Optional: STATE (Playwright storage state), PICK (path selecting the site), OUT, TAG.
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
if (OUT) fs.mkdirSync(OUT, { recursive: true });

const sequence = [
  ['The Birth of Moses in Egypt', -1526],
  ['Moses Flees to Midian', -1486],
  ['The Burning Bush at Horeb', -1446],
  ['The Ten Plagues of Egypt', -1446],
  ['The Passover and the Exodus — Pi-Ramesses (Raamses)', -1446],
  ['Red Sea Crossing', -1446],
  ['Marah (Springs of Moses)', -1446],
  ['The Ten Commandments — Mount Sinai (Jabal Musa)', -1446],
  ['The Wilderness Years — Kadesh-barnea', -1445],
  ['The Death of Moses — Mount Nebo', -1406],
  ['Jordan River Crossing', -1406],
];

const browser = await chromium.launch({
  executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
let failed = 0;
try {
  for (const vp of [
    { name: '1920', width: 1920, height: 1080 },
    { name: '1366', width: 1366, height: 768 },
    { name: '412', width: 412, height: 915 },
  ]) {
    const opts = { viewport: { width: vp.width, height: vp.height } };
    if (process.env.STATE) opts.storageState = process.env.STATE;
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    // Local DDEV does not mount the separately hosted Bible pictures.
    // Serve those existing repository files only on a local DDEV host.
    if (new URL(BASE).hostname.endsWith('.ddev.site')) {
      const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../sites/bible-pictures/img');
      await page.route('**/bible-pictures/img/**', async route => {
        const name = path.basename(decodeURIComponent(new URL(route.request().url()).pathname));
        const file = path.join(root, name);
        if (fs.existsSync(file)) await route.fulfill({ path: file });
        else await route.continue();
      });
    }
    page.on('pageerror', e => errors.push(e.message));
    const shot = async name => {
      if (OUT) await page.screenshot({ path: OUT + '/' + TAG + '-' + name + '-' + vp.name + '.png' });
    };
    try {
      if (process.env.PICK) await page.goto(BASE + process.env.PICK, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.goto(BASE + '/app/#layer=bt-timeline', { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.waitForFunction(() => window.BibleReader?.state?.id === 'bt-timeline' && window.BibleReader.state.model, null, { timeout: 90000 });
      const info = await page.evaluate(() => {
        const R = window.BibleReader;
        return {
          entries: R.state.model.entries.map((e, i) => ({
            i, title: e.title, year: Number(e.raw.yearStart), id: e.raw.id || '',
            links: (e.timelineLinks || []).map(l => l.layer),
          })),
          study: Boolean(R.catalog.layers['life-of-moses-plagues-to-nebo']),
        };
      });
      for (let i = 1; i < info.entries.length; i++) {
        assert(info.entries[i - 1].year <= info.entries[i].year, 'Timeline is not chronological at ' + i);
      }
      let previous = -1;
      const index = {};
      for (const [title, year] of sequence) {
        const matches = info.entries.filter(e => e.title === title);
        assert.equal(matches.length, 1, 'Expected one timeline entry: ' + title);
        const e = matches[0];
        assert.equal(e.year, year, 'Unexpected date: ' + title);
        assert(e.i > previous, 'Out of order: ' + title);
        if (title !== 'Jordan River Crossing' && title !== 'Marah (Springs of Moses)') {
          assert(e.links.length > 0, 'Missing related links: ' + title);
          assert.equal(e.links.includes('life-of-moses-plagues-to-nebo'), info.study, 'Study link: ' + title);
        }
        previous = e.i;
        index[title] = e.i;
      }

      for (const id of ['bt-era-1', 'bt-era-2']) {
        const era = await page.evaluate(async id => {
          const saved = window.BibleReader.state;
          try {
            const m = await window.BibleReader.generic(id);
            return m.entries.map(e => ({ title: e.title, year: Number(e.raw.yearStart), id: e.raw.id || '' }));
          } finally { window.BibleReader.state = saved; }
        }, id);
        for (let i = 1; i < era.length; i++) assert(era[i - 1].year <= era[i].year, id + ' is not chronological');
        assert(era.some(e => e.id === 'moses-birth'), id + ' missing birth');
        if (id === 'bt-era-2') {
          for (const key of ['moses-midian', 'moses-bush', 'moses-plagues']) assert(era.some(e => e.id === key), id + ' missing ' + key);
        }
      }

      const birth = index['The Birth of Moses in Egypt'];
      const plagues = index['The Ten Plagues of Egypt'];
      const death = index['The Death of Moses — Mount Nebo'];
      for (const [name, i] of [['birth', birth], ['plagues', plagues], ['death', death]]) {
        await page.evaluate(i => {
          let n = 0;
          while (!document.getElementById('entry-' + i) && n++ < 20) {
            const more = document.getElementById('show-more');
            if (!more) break;
            more.click();
          }
        }, i);
        const card = page.locator('#entry-' + i);
        await card.waitFor({ state: 'visible' });
        await card.evaluate(el => {
          el.querySelectorAll('img').forEach(im => { im.loading = 'eager'; });
          el.scrollIntoView({ behavior: 'instant', block: 'start' });
          window.scrollBy(0, -110);
        });
        await page.waitForTimeout(400);
        const broken = await card.evaluate(async el => {
          const ims = [...el.querySelectorAll('img')];
          for (const im of ims) {
            if (!im.complete) await new Promise(r => { im.onload = r; im.onerror = r; setTimeout(r, 5000); });
          }
          return ims.filter(im => !im.naturalWidth).map(im => im.src);
        });
        assert.deepEqual(broken, [], 'Broken picture: ' + name);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert(overflow <= 2, 'Horizontal overflow: ' + overflow);
        await shot(name);
      }

      const launch = page.locator('#entry-' + birth + ' [data-gs-present]').first();
      assert(await launch.count(), 'Missing presentation button');
      await launch.evaluate(el => el.click());
      const dialog = page.locator('#study-presentation');
      await dialog.locator('.sp-slide h2').filter({ hasText: 'The Birth of Moses in Egypt' }).waitFor({ timeout: 60000 });
      await page.waitForTimeout(700);
      await shot('presentation-birth');

      for (let i = birth; i < plagues; i++) await dialog.locator('[data-sp="next"]').click();
      await dialog.locator('.sp-slide h2').filter({ hasText: 'The Ten Plagues of Egypt' }).waitFor();
      const related = dialog.locator('.moses-timeline-links a');
      assert(await related.count(), 'Presentation is missing related links');
      await related.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await shot('presentation-plagues');
      await related.first().click();
      await page.waitForFunction(() => document.querySelector('#study-presentation [data-sp-moses-return]'), null, { timeout: 60000 });
      await page.waitForTimeout(1200);
      const study = await dialog.locator('.sp-study').textContent();
      assert(info.study ? /Life of Moses/i.test(study) : /Ten Plagues/i.test(study), 'Unexpected related presentation: ' + study);
      await shot('presentation-related');
      await dialog.locator('[data-sp-moses-return]').click();
      await dialog.locator('.sp-slide h2').filter({ hasText: 'The Ten Plagues of Egypt' }).waitFor();
      await dialog.locator('[data-sp="close"]').click();

      await page.evaluate(() => window.BibleReader.studyPresentation.launchLayer({
        id: 'bt-timeline', title: 'The Death of Moses — Mount Nebo',
      }));
      await dialog.locator('.sp-slide h2').filter({ hasText: 'The Death of Moses — Mount Nebo' }).waitFor({ timeout: 60000 });
      await page.waitForTimeout(500);
      await shot('presentation-death');
      await dialog.locator('[data-sp="close"]').click();

      const original = await page.evaluate(async () => (await window.BibleReader.generic('cp-exodus-route-traditional-sites')).entries.map(e => e.title));
      assert(original.includes('Mount Nebo') && original.includes('Pi-Ramesses (Raamses)'), 'Original layer titles changed');

      const target = page.locator('#entry-' + death + ' .moses-timeline-links a').first();
      const href = await target.getAttribute('href');
      await target.click();
      await page.waitForFunction(h => location.hash === h && window.BibleReader.state.id !== 'bt-timeline' && window.BibleReader.state.model, href, { timeout: 60000 });

      assert.deepEqual(errors, [], 'Browser errors');
      console.log('[PASS] ' + vp.name + ': ' + info.entries.length + ' chronological entries; Moses study ' +
        (info.study ? 'linked' : 'not installed (optional link hidden)') + '; Presentation Mode passed');
    } catch (e) {
      failed++;
      console.error('[FAIL] ' + vp.name + ': ' + (e.stack || e));
      await shot('failure').catch(() => {});
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
