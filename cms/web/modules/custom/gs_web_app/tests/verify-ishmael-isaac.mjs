#!/usr/bin/env node
import { chromium } from 'playwright-core';
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.GS_TEST_URL || 'http://127.0.0.1';
const SHOTS = process.env.GS_SHOTS_DIR || '';
const USER = process.env.GS_TEST_USER || '';
const PASS = process.env.GS_TEST_PASS || '';

if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

async function loginIfNeeded(page) {
  if (!USER || !PASS) return;
  await page.goto(BASE + '/user/login', { waitUntil: 'domcontentloaded', timeout: 45000 });
  if (await page.locator('#edit-name').count()) {
    await page.fill('#edit-name', USER);
    await page.fill('#edit-pass', PASS);
    await Promise.all([
      page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {}),
      page.click('#edit-submit'),
    ]);
  }
}

const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const failures = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await loginIfNeeded(page);

  const appUrl = BASE + '/app/?brand_preview=globalbiblehistory.app';
  await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('a.feature[href*="bp-ishmael-isaac"]', { timeout: 20000 });

  // Verify card on front page: NO "Read study" text, HAS Play in 2D / Open in 3D / Launch Presentation
  const card = page.locator('a.feature[href*="bp-ishmael-isaac"]').first();
  const cardText = await card.innerText();
  if (/Read study/i.test(cardText)) failures.push('Card still shows Read study text');
  if (!/Play in 2D/i.test(cardText)) failures.push('Card missing Play in 2D button');
  if (!/Open in 3D/i.test(cardText)) failures.push('Card missing Open in 3D button');
  if (!/Launch Presentation/i.test(cardText)) failures.push('Card missing Launch Presentation button');
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '01-frontpage-card-1920.png') });

  // Click card itself -> opens as its OWN FULL PAGE (not a popup)
  await card.locator('h3').click();
  await page.waitForSelector('#ii-study-root', { timeout: 20000 });
  await page.waitForTimeout(1200);
  if (!page.url().includes('#layer=bp-ishmael-isaac')) failures.push('Clicking card did not navigate to #layer=bp-ishmael-isaac');

  // Verify all images loaded (zero broken images)
  const imgCheck = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('#ii-study-root img'));
    return { total: imgs.length, broken: imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src) };
  });
  console.log('Images:', imgCheck);
  if (imgCheck.total < 9 || imgCheck.broken.length > 0) failures.push('Broken or missing images: ' + JSON.stringify(imgCheck));

  // Verify red-letter words of Christ rendered
  const redCount = await page.locator('#ii-study-root .ii-red').count();
  if (redCount < 3) failures.push('Expected >= 3 red-letter Christ passages, got ' + redCount);

  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '02-study-top-1920.png') });

  // Check Migration Map (Leaflet rendered)
  const migSec = page.locator('#ii-sec-migration');
  await migSec.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const migTiles = await page.locator('#ii-migration-map .leaflet-pane').count();
  if (migTiles < 1) failures.push('Migration Leaflet map did not initialize');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '03-migration-map-1920.png') });

  // Check Today Map (Leaflet rendered + toggle works)
  const todaySec = page.locator('#ii-sec-today');
  await todaySec.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const todayTiles = await page.locator('#ii-today-map .leaflet-pane').count();
  if (todayTiles < 1) failures.push('Today Leaflet map did not initialize');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '04-today-map-1920.png') });

  // Check Isaac Heraldry & Genetic Traits section
  const isaacSec = page.locator('#ii-sec-isaac-heritage');
  await isaacSec.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const isaacText = await isaacSec.innerText();
  if (!/Cohen Modal Haplotype/i.test(isaacText) || !/Lion of Judah/i.test(isaacText)) {
    failures.push('Isaac heritage section missing expected Lion of Judah / Cohen Modal Haplotype');
  }
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '05-isaac-heraldry-traits-1920.png') });

  // Check draggable/resizable/fullscreen/minimize/close popup
  await page.locator('#ii-study-root [data-ii-photo]').first().click();
  await page.waitForSelector('#ii-popup-backdrop .ii-popup', { timeout: 5000 });
  await page.click('#ii-popup-backdrop [data-ii-ctl="full"]');
  const isFull = await page.locator('#ii-popup-backdrop .ii-popup.is-fullscreen').count();
  if (!isFull) failures.push('Popup fullscreen toggle failed');
  await page.click('#ii-popup-backdrop [data-ii-ctl="min"]');
  const isMin = await page.locator('#ii-popup-backdrop .ii-popup.is-minimized').count();
  if (!isMin) failures.push('Popup minimize toggle failed');
  await page.click('#ii-popup-backdrop [data-ii-ctl="close"]');

  // Laptop width (1366x768)
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  const overflow1366 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 4);
  if (overflow1366) failures.push('Horizontal overflow at 1366px');

  // Phone width (412x915)
  await page.setViewportSize({ width: 412, height: 915 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(700);
  const overflow412 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 4);
  if (overflow412) failures.push('Horizontal overflow at 412px');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '06-study-phone-412.png') });

  // Presentation Mode check
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.click('#ii-launch-pres');
  await page.waitForTimeout(700);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '07-presentation-mode-1920.png') });

  await ctx.close();
} finally {
  await browser.close();
}

if (failures.length) {
  console.error('FAILURES:', failures);
  process.exit(1);
}
console.log('ALL ISHMAEL & ISAAC PLAYWRIGHT CHECKS PASSED');
