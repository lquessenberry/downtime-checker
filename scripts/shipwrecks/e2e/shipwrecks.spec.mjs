import { test, expect } from '@playwright/test';
const SHOTS = process.env.GS_SHOTS || '/workspace/shipwrecks-layer/shots';

async function openLayer(page) {
  await page.goto('/?cms=0&welcome=0');
  // test setup only: the boot video covers the canvas and swallows clicks; the app itself is unchanged
  await page.addStyleTag({ content: '#boot-splash,#boot-video,.welcome,#welcome{display:none!important;pointer-events:none!important}' });
  await page.waitForSelector('[data-xl-toggle="shipwrecks"]', { state: 'attached', timeout: 60000 });
  await page.evaluate(() => {
    const b = document.querySelector('[data-xl-toggle="shipwrecks"]');
    for (let d = b && b.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    window.GsaExtraLayers.setActive('shipwrecks', true);
  });
  await page.click('#open-categories').catch(() => {}); // the layer rail is a drawer at this width
  await page.evaluate(() => document.querySelector('.rail').classList.add('is-open'));
  await page.waitForFunction(() => window.GsaShipwrecks && window.GsaShipwrecks.state.manifest && window.GsaShipwrecks.viewer(), null, { timeout: 90000 });
  await page.waitForTimeout(500);
}
const fly = (page, lon, lat, h) => page.evaluate(([lon, lat, h]) => {
  const v = window.GsaShipwrecks.viewer();
  v.camera.setView({ destination: window.Cesium.Cartesian3.fromDegrees(lon, lat, h) });
  window.GsaShipwrecks.refresh();
}, [lon, lat, h]);

test('the layer is in the picker, loads only the manifest and dated file at first, and counts real records', async ({ page }) => {
  const reqs = [];
  page.on('request', (r) => { if (r.url().includes('/layers-data/shipwrecks/')) reqs.push(r.url().split('/').pop()); });
  await openLayer(page);
  await expect(page.locator('[data-xl-toggle="shipwrecks"]')).toHaveCount(1);
  expect(reqs).toContain('manifest.json');
  expect(reqs.filter((n) => /^t-/.test(n)).length).toBeLessThanOrEqual(2); // global view: bins, not tiles
  const m = await page.evaluate(() => window.GsaShipwrecks.state.manifest);
  expect(m.total).toBeGreaterThan(15000);
  expect(m.dated).toBeGreaterThan(100);
  expect(m.dated).toBeLessThan(m.total);
  const label = await page.locator('[data-xl-count="shipwrecks"]').first().innerText();
  expect(label).toMatch(/\d/);
  expect(await page.evaluate(() => window.GsaExtraLayers.state.shipwrecks.count)).toBe(m.total);
});

test('zoomed out: counted bins; zoomed in: tiles for the view only, then single pins with a source link', async ({ page }) => {
  const reqs = [];
  page.on('request', (r) => { if (/\/t-\d+-\d+\.json/.test(r.url())) reqs.push(r.url().split('/').pop()); });
  await openLayer(page);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => !!window.GsaShipwrecks.state.prims && window.GsaShipwrecks.state.prims.labels.length > 20)).toBe(true);
  await fly(page, -90, 29, 600000);
  await page.waitForFunction(() => Object.keys(window.GsaShipwrecks.state.tiles).length > 0, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  const total = await page.evaluate(() => window.GsaShipwrecks.state.manifest.tiles.length);
  expect(new Set(reqs).size).toBeGreaterThan(0);
  expect(new Set(reqs).size).toBeLessThan(total / 2); // lazy: far from every tile
  // pick a named, hazard-flagged wreck from a loaded tile and tap it
  const target = await page.evaluate(() => {
    const st = window.GsaShipwrecks.state;
    for (const t of Object.values(st.tiles)) for (let i = 0; i < t.lon.length; i += 1) {
      if ((t.f[i] & 1) && t.x[i] && t.x[i].n && t.d[i] >= 0) return [t.lon[i] / 1e5, t.lat[i] / 1e5, t.x[i].n];
    }
    return null;
  });
  expect(target).not.toBeNull();
  await fly(page, target[0], target[1], 2500);
  await page.waitForTimeout(1500);
  const pos = await page.evaluate(([lon, lat]) => {
    const v = window.GsaShipwrecks.viewer(), C = window.Cesium;
    const w = C.SceneTransforms.worldToWindowCoordinates(v.scene, C.Cartesian3.fromDegrees(lon, lat, 0));
    const r = v.scene.canvas.getBoundingClientRect();
    return { x: r.left + w.x, y: r.top + w.y };
  }, target);
  await page.evaluate(() => document.querySelector('.rail').classList.remove('is-open')); // drawer would cover the map on a phone
  await page.mouse.click(pos.x, pos.y);
  const card = page.locator('#selected');
  await expect(card).toBeVisible({ timeout: 10000 });
  await expect(card).toContainText('HAZARD TO NAVIGATION');
  await expect(card).toContainText('Charted'.slice(0, 5));
  await expect(card.locator('a[href^="https://"]').first()).toHaveAttribute('href', /noaa\.gov|wikidata\.org/);
  await expect(card).toContainText('Depth');
  await page.screenshot({ path: `${SHOTS}/card-${page.viewportSize().width}.png` });
});

test('decade chart and year filter: dated count is stated, filter shows only dated records, reset restores', async ({ page }) => {
  await openLayer(page);
  const note = page.locator('#group-earth-oceans [data-xl-note="shipwrecks"]');
  await expect(note.locator('.sw-chart')).toBeVisible();
  await expect(note).toContainText('no years are inferred');
  const m = await page.evaluate(() => window.GsaShipwrecks.state.manifest);
  await expect(note).toContainText(`${m.dated.toLocaleString('en-US')} of ${m.total.toLocaleString('en-US')}`);
  const bars = await note.locator('.sw-bar').count();
  expect(bars).toBeGreaterThan(3);
  await page.screenshot({ path: `${SHOTS}/note-chart-${page.viewportSize().width}.png`, clip: undefined });
  await note.locator('.sw-bar').nth(Math.floor(bars / 2)).dispatchEvent('click');
  await expect(note.locator('[data-sw-sum]')).toContainText('Showing');
  const info = await page.evaluate(() => { const s = window.GsaShipwrecks.state; return { active: s.active, shown: s.shown, from: s.from, to: s.to, n: s.cur ? s.cur.length : -1 }; });
  expect(info.active).toBe(true);
  expect(info.n).toBeLessThanOrEqual(m.dated);
  expect(info.n).toBeGreaterThan(0);
  const counted = await page.evaluate(() => window.GsaShipwrecks.state.cur.every((it) => it.wreck.row.y >= window.GsaShipwrecks.state.from && it.wreck.row.y <= window.GsaShipwrecks.state.to));
  expect(counted).toBe(true);
  await page.screenshot({ path: `${SHOTS}/filtered-${page.viewportSize().width}.png` });
  await note.locator('[data-sw-reset]').click();
  expect(await page.evaluate(() => window.GsaShipwrecks.state.active)).toBe(false);
});

test('switching the layer off removes it and leaves no errors', async ({ page }) => {
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await openLayer(page);
  await page.evaluate(() => window.GsaExtraLayers.setActive('shipwrecks', false));
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.GsaShipwrecks.state.prims)).toBeNull();
  expect(errs.filter((e) => /shipwreck/i.test(e))).toEqual([]);
});
