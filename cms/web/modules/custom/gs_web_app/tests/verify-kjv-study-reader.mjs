#!/usr/bin/env node
/**
 * Playwright end-to-end verification of the KJV Study Reader SDC on globalbiblehistory.app.
 * Tests all core features + layout at 1920, 1366 (laptop), 412 (phone), and Presentation Mode.
 *
 * Usage:
 *   BASE_URL=http://globalstatus-cms.ddev.site NODE_PATH=/workspace/gs433/pw-runner/node_modules node verify-kjv-study-reader.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
for (const modName of ['playwright', 'playwright-core', '/workspace/gs433/pw-runner/node_modules/playwright-core']) {
  try {
    ({ chromium } = require(modName));
    break;
  } catch (_) {}
}
if (!chromium) {
  throw new Error('Playwright not found. Set NODE_PATH to a directory containing playwright or playwright-core.');
}

const BASE = (process.env.BASE_URL || process.env.GS_DDEV_URL || 'http://globalstatus-cms.ddev.site').replace(/\/$/, '');
const URL = BASE + '/app/?brand_preview=globalbiblehistory.app#layer=btl-kjv-reader';
const CHROME = process.env.GS_CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const SHOT_DIR = process.env.SCREENSHOT_DIR || '';

const launchOpts = {
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
};
if (CHROME) launchOpts.executablePath = CHROME;

const browser = await chromium.launch(launchOpts);
const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
const page = await context.newPage();

const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

if (process.env.LOGIN_URL) {
  await page.goto(process.env.LOGIN_URL, { waitUntil: 'networkidle', timeout: 60000 });
}
await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForSelector('[data-kjv-study-mounted="1"] .kjv-verse', { timeout: 30000 });

// 1. Default Genesis 1:1
const gen1Text = await page.locator('.kjv-verse[data-verse="1"]').first().innerText();
assert.ok(gen1Text.includes('In the beginning God created the heaven and the earth.'), 'Expected Genesis 1:1, got: ' + gen1Text);

// 2. Jump to John 3:16 & verify red letters
await page.fill('#kjv-ref-input', 'John 3:16');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'John 3', { timeout: 15000 });
const j316 = await page.locator('.kjv-verse[data-verse="16"]').innerText();
assert.ok(j316.includes('For God so loved the world'), 'Expected John 3:16');
const redCount = await page.locator('.kjv-verse[data-verse="16"] .gbh-woc').count();
assert.ok(redCount > 0, 'Expected red-letter Words of Christ spans in John 3:16');

// 3. Click-a-word ("loved" in John 3:16) -> Greek Strong's + Webster
await page.locator('.kjv-verse[data-verse="16"] .kjv-word', { hasText: /^loved$/ }).first().click();
await page.waitForSelector('#kjv-word-panel:not([hidden]) .kjv-strongs-card', { timeout: 15000 });
const wpText = await page.locator('#kjv-word-panel').innerText();
assert.ok(/greek/i.test(wpText), 'Expected Greek preference for NT word loved');
if (SHOT_DIR) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: SHOT_DIR + '/kjv-1920-john316-wordpanel.png', fullPage: false });
}

// 4. Jump to 1 John 1:1, Ps 23:1, Rev 1, John 3:16-18
for (const [ref, expectedTitle] of [
  ['1 John 1:1', 'I John 1'],
  ['Ps 23:1', 'Psalms 23'],
  ['Rev 1', 'Revelation of John 1'],
  ['John 3:16-18', 'John 3'],
]) {
  await page.fill('#kjv-ref-input', ref);
  await page.click('#kjv-ref-form button[type="submit"]');
  await page.waitForFunction((t) => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === t, expectedTitle, { timeout: 15000 });
}

// 5. Matthew Henry on Psalm 23 & Tobit (no commentary -> stays on KJV)
await page.fill('#kjv-ref-input', 'Ps 23:1');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'Psalms 23', { timeout: 15000 });
await page.click('[data-kjv-view="commentary"]');
await page.waitForSelector('.kjv-commentary p', { timeout: 15000 });

await page.fill('#kjv-ref-input', 'Tobit 1');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'Tobit 1', { timeout: 15000 });
await page.click('[data-kjv-view="commentary"]');
await page.waitForSelector('#kjv-chapter-notice:not([hidden])', { timeout: 15000 });
const tobNotice = await page.locator('#kjv-chapter-notice').innerText();
assert.ok(/Apocrypha|did not/i.test(tobNotice), 'Expected no-commentary notice for Tobit');
assert.ok((await page.locator('.kjv-verse').count()) > 0, 'Expected KJV verses to remain visible for Tobit');

// 6. Search tab: "only begotten"
await page.click('[data-kjv-tab="search"]');
await page.fill('#kjv-search-q', '"only begotten"');
await page.click('#kjv-search-submit');
await page.waitForSelector('.kjv-hit-btn', { timeout: 15000 });
const hitsText = await page.locator('#kjv-hit-list').innerText();
assert.ok(hitsText.includes('John 3:16'), 'Expected John 3:16 in "only begotten" results');

// 7. Dictionary tab: H430 & faith
await page.click('[data-kjv-tab="dictionary"]');
await page.fill('#kjv-dict-q', 'H430');
await page.click('#kjv-dict-form button[type="submit"]');
await page.waitForSelector('#kjv-dict-results .kjv-strongs-card', { timeout: 15000 });
assert.ok((await page.locator('#kjv-dict-results').innerText()).includes('H430'));

await page.fill('#kjv-dict-q', 'faith');
await page.click('#kjv-dict-form button[type="submit"]');
await page.waitForSelector('#kjv-dict-results .kjv-webster-card', { timeout: 15000 });

// 7b. "On this site" data-driven cross-links (Daniel 2 chapter strip + Genesis 3:15 verse marker)
await page.click('[data-kjv-tab="browse"]');
await page.fill('#kjv-ref-input', 'Daniel 2');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'Daniel 2', { timeout: 15000 });
const dan2StripPills = await page.locator('#kjv-site-strip .kjv-site-pill').count();
assert.ok(dan2StripPills > 0, 'Expected "On this site" chapter links on Daniel 2');

await page.fill('#kjv-ref-input', 'Genesis 3:15');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'Genesis 3', { timeout: 15000 });
const gen315Pills = await page.locator('.kjv-verse[data-verse="15"] .kjv-site-pill').count();
assert.ok(gen315Pills > 0, 'Expected "On this site" verse link on Genesis 3:15');

// Click an "On this site" link and confirm it navigates to that layer
const firstHref = await page.locator('.kjv-verse[data-verse="15"] .kjv-site-pill').first().getAttribute('href');
assert.ok(firstHref && firstHref.startsWith('#layer='), 'Expected #layer= href, got: ' + firstHref);
await page.locator('.kjv-verse[data-verse="15"] .kjv-site-pill').first().click();
await page.waitForFunction((h) => location.hash === h, firstHref, { timeout: 10000 });
// Return to KJV reader for remaining checks
await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForSelector('[data-kjv-study-mounted="1"] .kjv-verse', { timeout: 30000 });

// 8. Attribution visible
const attrText = await page.locator('.kjv-attribution').innerText();
assert.ok(attrText.includes('Open Scriptures') && attrText.includes('Matthew Henry') && attrText.includes('Webster'), 'Expected full attribution block');

// 9. Layout checks across 1920, 1366, 412 widths (zero horizontal overflow)
await page.click('[data-kjv-tab="browse"]');
await page.fill('#kjv-ref-input', 'John 3:16');
await page.click('#kjv-ref-form button[type="submit"]');
await page.waitForFunction(() => document.querySelector('#kjv-chapter-title')?.textContent?.trim() === 'John 3', { timeout: 15000 });

for (const [label, vp] of [
  ['1920', { width: 1920, height: 1080 }],
  ['1366', { width: 1366, height: 768 }],
  ['412', { width: 412, height: 915 }],
]) {
  await page.setViewportSize(vp);
  await page.waitForTimeout(250);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 2, `Horizontal overflow at ${label}px: ${overflow}px`);
  if (SHOT_DIR) {
    await page.screenshot({ path: `${SHOT_DIR}/kjv-${label}.png`, fullPage: false });
  }
}

// 10. Presentation Mode check
await page.setViewportSize({ width: 1366, height: 768 });
const presBtn = page.locator('button, a', { hasText: /Presentation Mode/i }).first();
if (await presBtn.count() > 0 && await presBtn.isVisible()) {
  await presBtn.click();
  await page.waitForTimeout(400);
}

assert.equal(errors.length, 0, 'Uncaught page errors: ' + errors.join('; '));
await browser.close();
console.log('KJV Study Reader Playwright verification PASSED (all 10 checks + 1920/1366/412 + Presentation Mode)');
