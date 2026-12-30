#!/usr/bin/env node
// Bake the landing hero views: one poster (wide + square, WebP + AVIF), a tiny
// blurred placeholder and a short looping clip (WebM + MP4) for every beat in
// Landing::tour(). Output: web/modules/custom/gs_marketing/assets/landing/
// and manifest.json, which Landing::beats() reads.
//
//   cd cms && node scripts/bake-landing-views.mjs [--app URL] [--only slug[,slug]]
//
// Needs: Chrome (GS_CHROME, default /usr/bin/google-chrome), @playwright/test
// (cms/tests/admin-theme: npm ci), ffmpeg, python3 + Pillow (WebP/AVIF), php.
// Source is the staging app's own embed (free GIBS/OSM/Esri imagery). Re-run
// after changing a beat in Landing.php: the manifest keeps a key per beat and
// tests/marketing fail while any beat is stale.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cms = path.resolve(here, '..');
const out = path.join(cms, 'web/modules/custom/gs_marketing/assets/landing');
const require = createRequire(path.join(cms, 'tests/admin-theme/package.json'));
const { chromium } = require('@playwright/test');

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const APP = arg('--app', 'https://globalstatus-stage.fly.dev').replace(/\/$/, '');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const BEAT = arg('--beat', ''); // optional beat id, with --only
const FRAMES = Number(arg('--frames', 30));
const FPS = 10;

mkdirSync(out, { recursive: true });
const beats = JSON.parse(execFileSync('php', [path.join(here, 'dump-landing-beats.php')], { cwd: cms, encoding: 'utf8' }));
const manifestPath = path.join(out, 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { slugs: {} };
manifest.slugs ||= {};

const browser = await chromium.launch({
  executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function open(beat, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const payload = encodeURIComponent(JSON.stringify({ basemap: beat.basemap, layers: beat.layers, view: beat.view }));
  await page.goto(`${APP}/?welcome=0&embed=1&splash=classic#gs-shot=${payload}`);
  await page.addStyleTag({ content: '#effects-gz-label:empty{display:none!important}' });
  await page.waitForFunction(() => window.GsaMap && window.GsaMap.viewer && window.GsaMap.viewer(), null, { timeout: 60000 });
  // Tiles quiet on four checks in a row, then let layers and the enlarge pass finish.
  let ok = 0;
  const t0 = Date.now();
  while (ok < 4 && Date.now() - t0 < 60000) {
    ok = (await page.evaluate(() => window.GsaMap.viewer().scene.globe.tilesLoaded)) ? ok + 1 : 0;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(8500);
  await page.evaluate(() => window.GsaMap.viewer().scene.requestRender());
  await page.waitForTimeout(600);
  return page;
}

const py = (code, ...args) => execFileSync('python3', ['-c', code, ...args], { encoding: 'utf8' });
const ENCODE = `
import sys, base64, io
from PIL import Image
src, base, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = Image.open(src).convert('RGB').resize((w, h), Image.LANCZOS)
im.save(base + '.webp', 'WEBP', quality=76, method=6)
im.save(base + '.avif', 'AVIF', quality=48, speed=6)
sm = im.resize((24, max(1, round(24 * h / w))), Image.LANCZOS)
buf = io.BytesIO(); sm.save(buf, 'WEBP', quality=40)
print('data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode())
`;

for (const [slug, list] of Object.entries(beats)) {
  if (ONLY.length && !ONLY.includes(slug)) continue;
  manifest.slugs[slug] = manifest.slugs[slug] || [];
  for (let i = 0; i < list.length; i++) {
    const beat = list[i];
    if (BEAT && beat.id !== BEAT) continue;
    const stem = `${slug}-${beat.id}`;
    const entry = { id: beat.id, key: beat.key };
    for (const [shape, w, h, ow, oh] of [['wide', 1600, 900, 1600, 900], ['square', 900, 900, 800, 800]]) {
      const page = await open(beat, w, h);
      const png = path.join(out, `.${stem}-${shape}.png`);
      await page.screenshot({ path: png });
      await page.close();
      const lqip = py(ENCODE, png, path.join(out, `${stem}-${shape}`), String(ow), String(oh)).trim();
      rmSync(png);
      if (shape === 'wide') entry.lqip = lqip;
      entry[shape] = { webp: `${stem}-${shape}.webp`, avif: `${stem}-${shape}.avif`, w: ow, h: oh };
    }
    // Loop: the camera sways around the beat's heading and breathes in and out
    // on a sine, so the last frame meets the first and the clip loops cleanly.
    const page = await open(beat, 960, 540);
    const dir = path.join(out, `.${stem}-frames`);
    mkdirSync(dir, { recursive: true });
    const base = await page.evaluate(() => {
      const v = window.GsaMap.viewer(); const c = v.camera;
      return { x: c.position.x, y: c.position.y, z: c.position.z, h: c.heading, p: c.pitch, r: c.roll };
    });
    for (let f = 0; f < FRAMES; f++) {
      const th = (f / FRAMES) * Math.PI * 2;
      await page.evaluate(({ b, th }) => {
        const v = window.GsaMap.viewer(); const C = window.Cesium;
        const dist = 1 - 0.035 * (1 - Math.cos(th)) / 2;
        v.camera.setView({
          destination: new C.Cartesian3(b.x * (1 + (dist - 1) * 0.02), b.y * (1 + (dist - 1) * 0.02), b.z * (1 + (dist - 1) * 0.02)),
          orientation: { heading: b.h + 0.045 * Math.sin(th), pitch: b.p, roll: b.r },
        });
        v.scene.requestRender();
      }, { b: base, th });
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(dir, `f${String(f).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 82 });
    }
    await page.close();
    const inp = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%03d.jpg')];
    execFileSync('ffmpeg', [...inp, '-vf', 'scale=854:480', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '42', '-row-mt', '1', '-an', path.join(out, `${stem}-loop.webm`)]);
    execFileSync('ffmpeg', [...inp, '-vf', 'scale=854:480,format=yuv420p', '-c:v', 'libx264', '-crf', '31', '-preset', 'slow', '-movflags', '+faststart', '-an', path.join(out, `${stem}-loop.mp4`)]);
    rmSync(dir, { recursive: true });
    entry.loop = { webm: `${stem}-loop.webm`, mp4: `${stem}-loop.mp4` };
    // Re-read before writing: parallel --only runs share one manifest.
    const cur = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { slugs: {} };
    cur.slugs ||= {};
    cur.slugs[slug] ||= [];
    cur.slugs[slug][i] = entry;
    cur.version = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    writeFileSync(manifestPath, JSON.stringify(cur, null, 1) + '\n');
    console.log('baked', stem);
  }
}
await browser.close();
