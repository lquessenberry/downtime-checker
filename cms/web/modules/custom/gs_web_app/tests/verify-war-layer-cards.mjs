// Run: BASE_URL=https://globalwarhistory.app node cms/web/modules/custom/gs_web_app/tests/verify-war-layer-cards.mjs
// Checks globalwarhistory layer cards: tapping the picture or title opens the read
// window (minimize, full screen, close, resize) with the layer text and places, and
// "Play in 2D" brings the 2D map into view. Phone, laptop and desktop widths.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw;
for (const p of ['playwright', 'playwright-core', '/workspace/gs410/explore/node_modules/playwright', '/workspace/gs433/pw-runner/node_modules/playwright-core']) {
  try { pw = require(p); break; } catch (e) {}
}
if (!pw) throw new Error('Playwright is not installed');

const base = (process.env.BASE_URL || 'https://globalwarhistory.app').replace(/\/$/, '');
const sizes = [
  { name: 'phone', viewport: { width: 412, height: 839 }, touch: true },
  { name: 'laptop', viewport: { width: 1440, height: 900 }, touch: false },
  { name: 'desktop', viewport: { width: 1920, height: 1080 }, touch: false },
];
let passed = 0, failed = 0;
function ok(cond, msg) { if (cond) { passed++; console.log('PASS ' + msg); } else { failed++; console.log('FAIL ' + msg); } }

const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const size of sizes) {
  const ctx = await browser.newContext({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/app/', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(2000);
  const press = async loc => { await loc.scrollIntoViewIfNeeded(); if (size.touch) await loc.tap(); else await loc.click(); await page.waitForTimeout(2000); };
  const openWin = () => page.evaluate(() => {
    const w = [...document.querySelectorAll('.win')].find(e => e.getBoundingClientRect().height > 50 && getComputedStyle(e).display !== 'none');
    if (!w) return null;
    return {
      label: w.getAttribute('aria-label'),
      controls: [...w.querySelectorAll('.win-btn')].map(b => (b.getAttribute('aria-label') || '').toLowerCase()),
      resize: !!w.querySelector('.win-resize'),
      text: (w.querySelector('.win-body') || w).textContent.replace(/\s+/g, ' ').trim(),
      places: w.querySelectorAll('.layer-places li').length,
      imgH: (() => { const img = w.querySelector('.detail-figure img, .detail-image'); return img ? Math.round(img.getBoundingClientRect().height) : 0; })(),
      vh: innerHeight,
    };
  });
  const closeWin = async () => { const c = page.locator('.win [data-win="close"]').first(); if (await c.count()) { if (size.touch) await c.tap(); else await c.click(); await page.waitForTimeout(500); } };

  const king = page.locator('article.layer-card[data-layer-card="cp-king-philips-war"]').first();
  const civil = page.locator('article.layer-card[data-layer-card="cp-american-civil-war-part-1"]').first();
  const useKing = await king.count() === 1;
  const card = useKing ? king : civil;
  const layerName = useKing ? /King Philip/ : /Civil War Part 1/;
  const layerDesc = useKing ? /Deadliest war per capita/ : /Fort Sumter through Gettysburg/;
  const placeName = useKing ? /Raid on Swansea/ : /Battle of Fort Sumter/;
  ok(await card.count() === 1, size.name + ': a war layer card is on the page (' + (useKing ? "King Philip's War" : 'American Civil War Part 1') + ')');

  await press(card.locator('button.card-image'));
  let w = await openWin();
  ok(!!w && layerName.test(w.label || ''), size.name + ': tapping the layer card picture opens the read window');
  if (w) {
    ok(w.controls.some(c => c.includes('minimize')) && w.controls.some(c => c.includes('full')) && w.controls.some(c => c.includes('close')), size.name + ': read window has minimize, full screen and close');
    ok(w.resize, size.name + ': read window is resizable');
    ok(layerDesc.test(w.text), size.name + ': read window shows the layer description');
    ok(w.places >= 10 && placeName.test(w.text), size.name + ': read window lists the layer places with their text (' + w.places + ')');
    if (size.touch) ok(w.imgH > 0 && w.imgH <= w.vh * 0.32, size.name + ': popup picture is small (' + w.imgH + 'px of ' + w.vh + 'px)');
    await page.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/war-' + size.name + '-layer-popup.png' });
  }
  await closeWin();

  await press(card.locator('h4'));
  w = await openWin();
  ok(!!w && layerName.test(w.label || ''), size.name + ': tapping the layer card title opens the read window');
  await closeWin();

  const toggle = card.locator('[data-layer-toggle-card]');
  if ((await toggle.textContent()).includes('Hide')) { await press(toggle); }
  await press(toggle);
  const m = await page.evaluate(() => {
    const map = document.getElementById('leaflet-map');
    const r = map.getBoundingClientRect();
    const visible = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    return { display: getComputedStyle(map).display, h: Math.round(r.height), visible: Math.round(visible), tiles: map.querySelectorAll('img.leaflet-tile').length };
  });
  ok(m.display !== 'none' && m.h > 100 && m.visible > 100, size.name + ': Play in 2D brings the 2D map into view ' + JSON.stringify(m));
  ok((await toggle.textContent()).includes('Hide'), size.name + ': Play in 2D turns the layer on');
  if (size.touch) {
    const back = page.locator('#gs-back-to-cards');
    ok(await back.count() === 1 && await back.isVisible(), size.name + ': Back to cards button is shown with the map');
    if (await back.count()) {
      await back.scrollIntoViewIfNeeded();
      await back.tap();
      await page.waitForTimeout(1500);
      const top = await page.evaluate(() => Math.round(document.getElementById('layer-cards-section').getBoundingClientRect().top));
      ok(top > -50 && top < size.viewport.height, size.name + ': Back to cards returns to the layer cards (top ' + top + ')');
    }
  }

  const ev = page.locator('article.card:not(.layer-card) [data-open]').first();
  await press(ev);
  w = await openWin();
  ok(!!w, size.name + ': event cards still open their read window');
  await closeWin();
  ok(errors.length === 0, size.name + ': no page errors' + (errors.length ? ' ' + errors.join(' | ') : ''));
  await ctx.close();
}
await browser.close();
console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
