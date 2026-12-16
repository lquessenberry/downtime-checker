// node e2e_census_places.mjs BASE_URL OUT_DIR : Playwright (playwright-core + system Chrome) end-to-end for the census places layer.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://127.0.0.1:4217';
const out = process.argv[3] || '/workspace/census-places/shots';
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const vps = [['1280', { width: 1280, height: 800 }, false], ['390', { width: 390, height: 844 }, true]];
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const view = (lon, lat, h) => ({ lon, lat, h });
let failures = 0;
for (const [vp, size, mobile] of vps) {
  const ctx = await browser.newContext({ viewport: size, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(() => { try { localStorage.setItem('gsa_welcome_dismissed', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  const fly = (v) => page.evaluate((v) => { const C = window.Cesium; window.GsaCensusPlaces._state.api.viewer().camera.setView({ destination: C.Cartesian3.fromDegrees(v.lon, v.lat, v.h), orientation: { heading: 0, pitch: -Math.PI / 2, roll: 0 } }); }, v);
  const step = async (name, fn) => { try { await fn(); console.log(`ok   ${vp} ${name}`); } catch (e) { failures += 1; console.log(`FAIL ${vp} ${name}: ${e.message.split('\n')[0]}`); } };
  await page.goto(base + '/?welcome=0');
  await page.waitForFunction(() => window.GsaExtraLayers && window.GsaExtraLayers.registry.layers.length && document.querySelector('canvas'), null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { document.getElementById('boot-splash')?.remove(); document.documentElement.classList.remove('welcome-pending'); });
  // Test-only: dismiss the third-party licences gate in this throwaway browser session.
  // The app is unchanged. Accepting the current set_version keeps apply() from reopening it.
  await page.waitForFunction(() => {
    const ack = window.GsCms && typeof window.GsCms.acknowledgement === 'function' && window.GsCms.acknowledgement();
    const el = document.getElementById('licence-ack');
    return !!(ack && ack.set_version) || !!(el && !el.hidden);
  }, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => {
    const ack = window.GsCms && typeof window.GsCms.acknowledgement === 'function' ? window.GsCms.acknowledgement() : null;
    if (ack && ack.set_version && window.GsLicenceAck && window.GsLicenceAck.accept) {
      window.GsLicenceAck.accept(ack.set_version);
      window.GsLicenceAck.apply();
    }
    const el = document.getElementById('licence-ack');
    if (el) { el.hidden = true; el.setAttribute('aria-hidden', 'true'); }
  });
  await step('layer is in the registry and the population group', async () => {
    const r = await page.evaluate(() => { const L = window.GsaExtraLayers.registry.layers.find((l) => l.key === 'census-places'); const b = document.querySelector('[data-xl-toggle="census-places"]'); return { L: !!L, inGroup: !!(b && b.closest('#group-global-population')), count: window.GsaExtraLayers.registry.layers.length }; });
    assert.ok(r.L && r.inGroup, JSON.stringify(r));
  });
  await page.evaluate(() => window.GsaExtraLayers.setActive('census-places', true));
  await page.waitForFunction(() => { const S = window.GsaCensusPlaces && window.GsaCensusPlaces._state; return S && S.ptList && S.ptList.length; }, null, { timeout: 60000 });
  await step('index loads: 32,355 places as points', async () => {
    assert.equal(await page.evaluate(() => window.GsaCensusPlaces._state.index.places.length), 32355);
  });
  await fly(view(-96, 37, 4200000)); await page.waitForTimeout(3500);
  await step('zoomed out draws points, not boundaries', async () => {
    const r = await page.evaluate(() => { const S = window.GsaCensusPlaces._state; return { mode: S.mode, shown: S.ptList.filter((p) => p.show).length }; });
    assert.equal(r.mode, 'points'); assert.ok(r.shown > 300 && r.shown < 8000, JSON.stringify(r));
  });
  await page.screenshot({ path: `${out}/us-points-${vp}.png` });
  await fly(view(-90.7043, 35.8423, 52000)); await page.waitForTimeout(9000);
  await step('zoomed in near Jonesboro draws boundaries and loads Arkansas', async () => {
    const r = await page.evaluate(() => { const S = window.GsaCensusPlaces._state; return { mode: S.mode, ar: !!(S.states.get('05') && S.states.get('05').data), layer: !!S.layer && S.layer.show }; });
    assert.deepEqual(r, { mode: 'polygons', ar: true, layer: true });
  });
  await page.screenshot({ path: `${out}/jonesboro-${vp}.png` });
  await step('clicking Jonesboro opens a card with 2020 population, county and Census link', async () => {
    const r = await page.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 + 40 }; });
    await page.mouse.click(r.x, r.y); await page.waitForTimeout(2500);
    const txt = await page.evaluate(() => { const s = document.getElementById('selected'); return s && !s.hidden ? s.innerHTML : ''; });
    assert.match(txt, /Jonesboro/); assert.match(txt, /78,576/); assert.match(txt, /Craighead County/); assert.match(txt, /data\.census\.gov\/profile\?g=1600000US0535710/);
  });
  await page.screenshot({ path: `${out}/jonesboro-card-${vp}.png` });
  await fly(view(-90.58, 35.93, 75000)); await page.waitForTimeout(8000);
  await page.screenshot({ path: `${out}/craighead-cdps-${vp}.png` });
  await step('type filter hides CDPs; population filter narrows matches', async () => {
    const n = await page.evaluate(async () => {
      const S = window.GsaCensusPlaces._state; const all = S.matched;
      const cdp = document.querySelector('[data-cp-cdp]'); cdp.checked = false;
      const min = document.querySelector('[data-cp-min-pop]'); min.value = '100000';
      cdp.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 1200));
      return { all, after: S.matched, cdpFlag: S.f.cdp, min: S.f.min };
    });
    assert.ok(n.after > 100 && n.after < 400 && n.cdpFlag === false && n.min === 100000, JSON.stringify(n));
  });
  await step('turning the layer off removes everything', async () => {
    await page.evaluate(() => window.GsaExtraLayers.setActive('census-places', false)); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ panel: document.getElementById('gs-census-places-panel').hidden, pts: window.GsaCensusPlaces._state.pts }));
    assert.equal(r.panel, true); assert.equal(r.pts, null);
  });
  if (errs.length) console.log(vp, 'page errors:', errs.slice(0, 4).join(' | '));
  await ctx.close();
}
await browser.close();
if (failures) { console.log(failures + ' failed'); process.exit(1); }
console.log('all e2e steps passed');
