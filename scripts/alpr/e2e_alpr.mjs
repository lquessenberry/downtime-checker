// Playwright check of the ALPR layers against any app URL, with screenshots.
//   node scripts/alpr/e2e_alpr.mjs http://127.0.0.1:4291 /workspace/alpr-layer/shots
// Uses playwright-core (/node_modules) and the system Chrome with software WebGL.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { chromium } = await import(process.env.PW || '/node_modules/playwright-core/index.mjs');
const base = (process.argv[2] || 'http://127.0.0.1:4291').replace(/\/$/, '');
const shots = process.argv[3] || '/workspace/alpr-layer/shots';
fs.mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const log = [];
const ok = (m) => { log.push('ok   ' + m); console.log('ok   ' + m); };
const BANNED = /overpass|deflock\.|flockscanner|flockcameralocations|areyouflocked|atlasofsurveillance|mapquest/i;

async function run(vp, size, mobile) {
  const ctx = await browser.newContext({ viewport: size, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const hosts = [];
  page.on('request', (r) => hosts.push(r.url()));
  page.on('pageerror', (e) => log.push('pageerror ' + e.message));
  await page.goto(base + '/?welcome=0&splash=classic', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.GsaExtraLayers && window.GsaExtraLayers.registry && window.GsaCluster, null, { timeout: 90000 });
  const reg = await page.evaluate(() => window.GsaExtraLayers.registry.layers.filter((l) => /^alpr-/.test(l.key)).map((l) => [l.key, l.kind]));
  assert.deepEqual(reg.sort(), [['alpr-agencies', 'alpr-agencies'], ['alpr-cameras', 'alpr-cameras']]);
  ok(vp + ' both layers are in the registry');

  await page.evaluate(() => window.GsaExtraLayers.setActive('alpr-cameras', true));
  await page.waitForFunction(() => window.GsaAlpr && window.GsaAlpr.state().camOn && window.GsaAlpr.state().counts && window.GsaAlpr.state().counts.cams, null, { timeout: 90000 });
  const nat = await page.evaluate(() => window.GsaAlpr.counts().cams);
  assert.ok(nat.national > 50000, 'national count ' + nat.national);
  assert.ok(nat.arkansas > 300, 'Arkansas count ' + nat.arkansas);
  ok(vp + ' national ' + nat.national + ', Arkansas ' + nat.arkansas);

  const panel = page.locator('#gs-alpr-panel');
  await panel.waitFor({ state: 'visible' });
  const setMin = async (min) => {
    const isMin = await panel.evaluate((e) => e.classList.contains('min'));
    if (isMin !== min) await panel.locator('[data-alpr-act="min"]').click();
  };
  if (mobile) {
    assert.ok(await panel.evaluate((e) => e.classList.contains('min')), 'phone panel starts folded');
    assert.match(await panel.innerText(), /blank area does not mean there are no cameras/i);
    ok(vp + ' phone panel starts folded with the disclaimer showing');
  }
  await setMin(false);
  const text = await panel.innerText();
  assert.match(text, /community-mapped and incomplete/i);
  assert.match(text, /blank area does not mean there are no cameras/i);
  assert.match(text, /not authoritative/i);
  assert.match(text, /OpenStreetMap contributors/);
  assert.match(text, /approximate/i);
  ok(vp + ' disclaimer, attribution and approximate-state note are visible');
  assert.equal((await page.locator('#gs-alpr-n-us').innerText()).replace(/,/g, ''), String(nat.national));
  assert.equal((await page.locator('#gs-alpr-n-ar').innerText()).replace(/,/g, ''), String(nat.arkansas));

  await panel.locator('summary', { hasText: 'Community sources' }).click();
  const links = await panel.locator('details a').evaluateAll((as) => as.map((a) => a.href));
  for (const host of ['deflock.org', 'flockscanner.com', 'flockcameralocations.com', 'areyouflocked.com', 'mapquest.com', 'atlasofsurveillance.org', 'openstreetmap.org']) {
    assert.ok(links.some((h) => h.includes(host)), 'community source link ' + host);
  }
  ok(vp + ' community sources panel links all sources');

  // Jonesboro
  await page.evaluate(() => window.GsaAlpr.flyToJonesboro());
  await page.waitForFunction(() => { const c = window.GsaAlpr.counts().cams; return c && c.inView > 20 && c.inView < 3000; }, null, { timeout: 60000 });
  await page.waitForTimeout(3500);
  const near = await page.evaluate(() => window.GsaAlpr.counts().cams.inView);
  ok(vp + ' Jonesboro view shows ' + near + ' mapped cameras');
  const pin = await page.evaluate(() => window.GsaAlpr.visiblePin());
  assert.ok(pin, 'a camera pin is drawn near Jonesboro');
  await page.screenshot({ path: `${shots}/jonesboro-${vp}-cameras-panel.png` });
  await setMin(true);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${shots}/jonesboro-${vp}-cameras.png` });

  await page.mouse.click(pin.x, pin.y);
  await page.waitForFunction(() => { const s = document.getElementById('selected'); return s && !s.hidden && /OpenStreetMap/.test(s.innerHTML); }, null, { timeout: 15000 });
  const card = await page.locator('#selected').innerHTML();
  assert.match(card, /openstreetmap\.org\/(node|way)\/\d+/);
  assert.match(card, /deflock\.org\/report/);
  assert.match(card, /Direction/);
  assert.match(card, /Last edited in OSM/);
  ok(vp + ' camera card: OSM link, DeFlock report link, direction, edit date');
  await page.screenshot({ path: `${shots}/jonesboro-${vp}-popup.png` });

  // agencies as a separate toggle
  await page.evaluate(() => window.GsaExtraLayers.setActive('alpr-agencies', true));
  await page.waitForFunction(() => window.GsaAlpr.state().agOn && window.GsaAlpr.counts().ag, null, { timeout: 60000 });
  const ag = await page.evaluate(() => window.GsaAlpr.counts().ag);
  assert.ok(ag.national > 1000 && ag.arkansas > 10, JSON.stringify(ag));
  await page.evaluate(() => window.GsaExtraLayers.setActive('alpr-cameras', false));
  await page.waitForFunction(() => !window.GsaAlpr.state().camOn, null, { timeout: 10000 });
  assert.ok(await page.locator('#gs-alpr-panel').isVisible(), 'panel stays while the agency layer is on');
  ok(vp + ' agency layer toggles on its own: ' + ag.national + ' agencies, ' + ag.arkansas + ' in Arkansas');
  await setMin(false);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${shots}/jonesboro-${vp}-agencies.png` });
  await page.evaluate(() => window.GsaExtraLayers.setActive('alpr-agencies', false));
  await page.waitForTimeout(300);
  assert.ok(!(await page.locator('#gs-alpr-panel').isVisible()), 'panel hides when both are off');

  const bad = hosts.filter((u) => BANNED.test(new URL(u).hostname));
  assert.deepEqual(bad, [], 'the browser called a third-party camera or data site');
  ok(vp + ' the browser called no Overpass, EFF or camera-map site');
  await ctx.close();
}
await run('1280', { width: 1280, height: 800 }, false);
await run('390', { width: 390, height: 844 }, true);
await browser.close();
fs.writeFileSync(`${shots}/e2e.log`, log.join('\n') + '\n');
