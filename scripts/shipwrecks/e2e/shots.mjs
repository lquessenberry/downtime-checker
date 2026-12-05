// Screenshots against any app URL: GS_SW_BASE=https://globalstatus-stage.fly.dev node shots.mjs
import { chromium } from '@playwright/test';
const base = process.env.GS_SW_BASE || 'http://127.0.0.1:8891', out = process.env.GS_SHOTS || '/workspace/shipwrecks-layer/shots';
const b = await chromium.launch({ executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(base + '/?cms=0&welcome=0');
  await p.addStyleTag({ content: '#boot-splash,#boot-video,.welcome,#welcome{display:none!important}' });
  await p.waitForSelector('[data-xl-toggle="shipwrecks"]', { state: 'attached', timeout: 60000 });
  await p.evaluate(() => window.GsaExtraLayers.setActive('shipwrecks', true));
  await p.waitForFunction(() => window.GsaShipwrecks.state.manifest && window.GsaShipwrecks.viewer(), null, { timeout: 90000 });
  const fly = (lon, lat, hgt) => p.evaluate(([lon, lat, hgt]) => { window.GsaShipwrecks.viewer().camera.setView({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, hgt) }); window.GsaShipwrecks.refresh(); }, [lon, lat, hgt]);
  await fly(-40, 30, 16000000); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/overview-bins-${w}.png` });
  await fly(-89.5, 29.2, 350000); await p.waitForTimeout(4000);
  await p.screenshot({ path: `${out}/clusters-gulf-${w}.png` });
  const t = await p.evaluate(() => { const st = window.GsaShipwrecks.state; for (const t of Object.values(st.tiles)) for (let i = 0; i < t.lon.length; i += 1) if ((t.f[i] & 1) && t.x[i] && t.x[i].n && t.d[i] >= 0) return [t.lon[i] / 1e5, t.lat[i] / 1e5]; return null; });
  await fly(t[0], t[1], 2500); await p.waitForTimeout(2500);
  const pos = await p.evaluate(([lon, lat]) => { const v = window.GsaShipwrecks.viewer(), C = Cesium; const q = C.SceneTransforms.worldToWindowCoordinates(v.scene, C.Cartesian3.fromDegrees(lon, lat, 0)); const r = v.scene.canvas.getBoundingClientRect(); return { x: r.left + q.x, y: r.top + q.y }; }, t);
  await p.mouse.click(pos.x, pos.y); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/card-${w}.png` });
  await p.evaluate(() => { document.getElementById('selected-close') && document.getElementById('selected-close').click(); });
  // layer panel: chart + year filter, scrolled to the layer's own note
  await p.evaluate(() => { const b = document.querySelector('#group-earth-oceans [data-xl-toggle="shipwrecks"]'); for (let d = b.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; document.querySelector('.rail').classList.add('is-open'); });
  await p.evaluate(() => document.querySelector('#group-earth-oceans [data-xl-toggle="shipwrecks"]').scrollIntoView({ block: 'start' }));
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/chart-panel-${w}.png` });
  await p.close();
}
await b.close();
