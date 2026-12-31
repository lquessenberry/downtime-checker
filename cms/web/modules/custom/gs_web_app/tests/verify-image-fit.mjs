#!/usr/bin/env node
/**
 * Checks that portraits, heraldry, coats of arms and emblems are not cropped
 * on the /app/ Website View, and that landscape scenes keep their cover crop.
 *
 * Usage:
 *   BASE=http://gs450-cms.ddev.site node tests/verify-image-fit.mjs
 *   BASE=https://preview STATE=/path/state.json node tests/verify-image-fit.mjs
 *
 * Env:
 *   BASE    site root (default http://globalstatus-cms.ddev.site)
 *   STATE   optional Playwright storage state (preview login)
 *   DOMAIN_SWITCH  set to 1 to select each domain through /_dev/site/<domain>
 *   ULI     optional one-time login URL
 */
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE || 'http://globalstatus-cms.ddev.site';
const STATE = process.env.STATE && fs.existsSync(process.env.STATE) ? process.env.STATE : undefined;
const SWITCH = process.env.DOMAIN_SWITCH === '1';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });

const VIEWPORTS = [
  { name: 'phone-360', width: 360, height: 800 },
  { name: 'phone-412', width: 412, height: 915 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

// Pages to inspect: domain, hash, and captions that must be shown whole.
const PAGES = [
  {
    domain: 'globalbiblehistory.app',
    hash: '#layer=bm-tribes-heraldry',
    mustShowWhole: ['Aaron the High Priest', 'Tribe of Levi', 'Tribe of Dan — Golden eagle', 'Coat of Arms of Denmark', 'Tribe of Gad — Armed troop', 'Coat of Arms of Lithuania'],
  },
  { domain: 'globalbiblehistory.app', hash: '#layer=btl-image-gallery', mustShowWhole: ['Aaron the High Priest'] },
  { domain: 'globalbiblehistory.app', hash: '#layer=btl-parallel-timeline', mustShowWhole: [] },
  { domain: 'globalhistory.app', hash: '', clicks: ['archaeology'], mustShowWhole: [] },
  { domain: 'globalwarhistory.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'noglobe.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'globalstatus.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'globalsims.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'quietearth.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'globalbigfootsightings.app', hash: '', clicks: [], mustShowWhole: [] },
  { domain: 'sdr-mesh.app', hash: '', clicks: [], mustShowWhole: [] },
];

const FRAME_SELECTOR = '.gallery img, .card-image img, img.detail-image, .detail-figure img, .media-frame img, img.feature-img, .sp-card-image img, .sp-card-media img, .sp-slide-figure img';


// Local DDEV has no picture upstream, so serve the repository's own copies of
// the picture folders (sites/<folder>/...) when the local server answers 404.
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../../../../..');
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
async function serveLocalPictures(ctx) {
  if (process.env.LOCAL_PICTURES === '0') return;
  await ctx.route(/\/(bible-pictures|bible-migrations|globalhistory-web|globalwarhistory-web|bigfoot-web|quietearth-web|sdrmesh-web)\//, async (route) => {
    const url = new URL(route.request().url());
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const file = path.join(REPO, 'sites', rel);
    let response;
    try { response = await route.fetch(); } catch (e) { response = undefined; }
    if (response && response.status() === 200) { await route.fulfill({ response }); return; }
    if (!rel.includes('..') && fs.existsSync(file) && fs.statSync(file).isFile()) {
      await route.fulfill({ status: 200, contentType: TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(file) });
      return;
    }
    if (response) await route.fulfill({ response }); else await route.continue();
  });
}

let failures = 0;
let checks = 0;
function report(ok, msg) {
  checks++;
  if (!ok) failures++;
  console.log((ok ? '[PASS] ' : '[FAIL] ') + msg);
}

async function scrollAll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
    window.scrollTo(0, 0);
  });
  // Force lazy images to load so natural sizes are known.
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    imgs.forEach(im => { if (!im.complete || !im.naturalWidth) im.loading = 'eager'; });
    await Promise.all(imgs.map(im => (im.complete && im.naturalWidth) ? null : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); setTimeout(r, 8000); })));
  });
  await page.waitForTimeout(900);
}

async function measure(page) {
  return page.evaluate((sel) => {
    const out = [];
    document.querySelectorAll(sel).forEach(im => {
      const r = im.getBoundingClientRect();
      const cs = getComputedStyle(im);
      if (!im.naturalWidth || r.width < 20 || r.height < 20 || cs.display === 'none') return;
      const nat = im.naturalWidth / im.naturalHeight;
      const box = r.width / r.height;
      // Share of the picture that is visible.
      let visible = 1;
      if (cs.objectFit === 'cover') visible = Math.min(nat, box) / Math.max(nat, box);
      const fig = im.closest('figure,.card,.feature,.category-card,article,.sp-card');
      const cap = fig ? (fig.textContent || '').trim().replace(/\s+/g, ' ') : im.alt;
      out.push({ src: (im.getAttribute('src') || '').split('?')[0], fit: cs.objectFit, nat: +nat.toFixed(3), box: +box.toFixed(3), visible: +visible.toFixed(3), marked: im.classList.contains('gs-fit-contain'), cap: cap.slice(0, 90), w: Math.round(r.width), h: Math.round(r.height) });
    });
    return out;
  }, FRAME_SELECTOR);
}

async function login(page) {
  if (process.env.ULI) {
    await page.goto(process.env.ULI, { waitUntil: 'domcontentloaded', timeout: 60000 });
  }
}

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ storageState: STATE, viewport: { width: vp.width, height: vp.height } });
  await serveLocalPictures(ctx);
  const page = await ctx.newPage();
  await login(page);
  for (const spec of PAGES) {
    if (SWITCH) {
      await page.goto(BASE + '/_dev/site/' + spec.domain, { waitUntil: 'domcontentloaded', timeout: 90000 });
    }
    await page.goto(BASE + '/app/' + spec.hash, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1200);
    for (const c of spec.clicks || []) {
      const btn = page.locator('[data-layer="' + c + '"]').first();
      if (await btn.count()) { await btn.click({ force: true }).catch(() => {}); await page.waitForTimeout(1200); }
    }
    await scrollAll(page);
    const imgs = await measure(page);
    const label = vp.name + ' ' + spec.domain + ' ' + (spec.hash || '/') + ((spec.clicks || []).length ? ' ' + spec.clicks.join(',') : '');
    if (!imgs.length) {
      console.log('[INFO] ' + label + ': no framed pictures found');
      continue;
    }
    // 1. Pictures taller in shape than their frame must be shown whole.
    const tallCropped = imgs.filter(i => i.nat < i.box * 0.94 && i.visible < 0.94);
    report(tallCropped.length === 0, label + ': ' + imgs.length + ' framed pictures, ' + tallCropped.length + ' tall pictures cropped' + (tallCropped.length ? ' -> ' + tallCropped.slice(0, 4).map(i => i.src.split('/').pop() + ' vis=' + i.visible).join(', ') : ''));
    // 2. Landscape pictures wider than their frame keep cover (no layout change).
    const wideChanged = imgs.filter(i => i.nat > i.box * 1.02 && i.marked);
    report(wideChanged.length === 0, label + ': landscape pictures keep cover (' + wideChanged.length + ' changed)');
    // 3. Named cards Will flagged.
    for (const cap of spec.mustShowWhole) {
      const hit = imgs.find(i => i.cap.includes(cap));
      if (!hit) { report(false, label + ': card "' + cap + '" not found'); continue; }
      report(hit.fit === 'contain' || hit.visible >= 0.99, label + ': "' + cap + '" fit=' + hit.fit + ' visible=' + hit.visible + ' natural=' + hit.nat + ' frame=' + hit.box);
    }
    // 4. No horizontal overflow.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    report(overflow <= 2, label + ': horizontal overflow ' + overflow + 'px');
  }
  await ctx.close();
}

// Presentation Mode on globalbiblehistory at phone and desktop widths.
for (const vp of [VIEWPORTS[1], VIEWPORTS[3]]) {
  const ctx = await browser.newContext({ storageState: STATE, viewport: { width: vp.width, height: vp.height } });
  await serveLocalPictures(ctx);
  const page = await ctx.newPage();
  await login(page);
  if (SWITCH) await page.goto(BASE + '/_dev/site/globalbiblehistory.app', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.goto(BASE + '/app/#layer=btl-presentation-mode', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const launch = page.locator('.sp-launch-btn, .gs-launch-presentation, [data-gs-present]').first();
  if (await launch.count()) { await launch.click({ force: true }).catch(() => {}); await page.waitForTimeout(2000); }
  await scrollAll(page);
  const imgs = await measure(page);
  const tallCropped = imgs.filter(i => i.nat < i.box * 0.94 && i.visible < 0.94);
  report(tallCropped.length === 0, vp.name + ' presentation mode: ' + imgs.length + ' framed pictures, ' + tallCropped.length + ' tall pictures cropped' + (tallCropped.length ? ' -> ' + tallCropped.slice(0, 4).map(i => i.src.split('/').pop()).join(', ') : ''));
  await ctx.close();
}

await browser.close();
console.log((failures ? 'FAILED' : 'PASSED') + ': ' + (checks - failures) + '/' + checks + ' image-fit checks passed.');
process.exit(failures ? 1 : 0);
