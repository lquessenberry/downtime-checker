#!/usr/bin/env node
/**
 * Checks that noglobe.app Website View card pictures load from the Drupal
 * module's asset path, independently of the legacy /web-view/ and /images/
 * routes, at desktop and phone widths and in Presentation Mode.
 *
 *   BASE=http://globalstatus-cms.ddev.site node cms/web/modules/custom/gs_web_app/tests/verify-noglobe-card-images.mjs
 *
 * The target must serve noglobe.app (locally, settings gs_app_domain).
 * Optional: PLAYWRIGHT_MODULE (import specifier), CHROME_PATH, STATE (storage
 * state file), DOMAIN_SWITCH=1 (open /_dev/site/noglobe.app first), SHOTS.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleDir = path.resolve(here, '..');
const root = path.resolve(moduleDir, '../../../../..');
const assets = path.join(moduleDir, 'assets/noglobe');
const BASE = (process.env.BASE || 'http://globalstatus-cms.ddev.site').replace(/\/+$/, '');
const origin = new URL(BASE).origin;

async function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_MODULE,
    'playwright',
    'playwright-core',
    path.join(root, 'tests/playwright/node_modules/playwright/index.mjs'),
    path.join(root, 'cms/admin-ui/node_modules/playwright/index.mjs'),
    path.join(root, 'cms/tests/admin-theme/node_modules/playwright/index.mjs'),
    path.join(root, 'node_modules/playwright/index.mjs'),
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (c.startsWith('/')) {
        if (fs.existsSync(c)) return await import(pathToFileURL(c).href);
      } else {
        return await import(pathToFileURL(createRequire(import.meta.url).resolve(c)).href);
      }
    } catch (e) { /* Try the next installed location. */ }
  }
  throw new Error('Playwright is required. Set PLAYWRIGHT_MODULE to its installed module.');
}

const helper = fs.readFileSync(path.join(assets, 'card-images.js'), 'utf8');
function resolve(env = {}) {
  const scripts = (env.scripts || []).map(src => ({ src: new URL(src, BASE).href }));
  const document = {
    baseURI: BASE + '/app/',
    currentScript: env.currentScript ? { src: new URL(env.currentScript, BASE).href } : null,
    querySelector(selector) {
      if (selector.includes('drupal-settings-json')) {
        return env.settings === undefined ? null : { textContent: env.settings };
      }
      if (selector.includes('data-gs-web-app') && env.shell) {
        return { getAttribute: name => name === 'data-gs-asset-base' ? env.shell : null };
      }
      return null;
    },
    querySelectorAll() { return scripts; },
  };
  const window = { location: { origin }, ...env.window };
  vm.runInNewContext(helper, { window, document, URL });
  return window.NGCardImage('fe-balloon', 'test-version');
}

// Every card in both catalogs must have a valid bundled WebP picture.
const registered = fs.readFileSync(path.join(moduleDir, 'gs_web_app.libraries.yml'), 'utf8');
assert.match(registered, /^noglobe_card_images:\n(?: {2,}.*\n)*?.*assets\/noglobe\/card-images\.js/m);
assert.match(registered, /^app_noglobe:[\s\S]*?\n {4}- gs_web_app\/noglobe_card_images/m);
const allKeys = new Set();
for (const name of ['web.js', 'pres.js']) {
  const src = fs.readFileSync(path.join(assets, name), 'utf8');
  assert.ok(!src.includes('/web-view/img/'), name + ' must not build legacy image URLs');
  assert.ok(src.includes('window.NGCardImage('), name + ' must use the shared card image library');
  const start = src.indexOf('var GROUPS');
  const end = name === 'web.js' ? src.indexOf('var LAYERS') : src.indexOf('window.SitePresentation.init');
  assert.ok(start >= 0 && end > start, name + ' card catalog');
}
const groupsContext = {};
for (const name of ['web.js', 'pres.js']) {
  const src = fs.readFileSync(path.join(assets, name), 'utf8');
  const start = src.indexOf('var GROUPS');
  const end = name === 'web.js' ? src.indexOf('var LAYERS') : src.indexOf('window.SitePresentation.init');
  const keys = vm.runInNewContext(src.slice(start, end) + '\nGROUPS.flatMap(g => g.items.map(it => it[0]));', groupsContext);
  assert.ok(keys.length > 0, name + ' has cards');
  for (const key of keys) {
    const file = path.join(assets, 'img', key + '.webp');
    assert.ok(fs.existsSync(file), name + ': missing ' + file);
    const data = fs.readFileSync(file);
    assert.equal(data.subarray(0, 4).toString(), 'RIFF', file + ' is a RIFF file');
    assert.equal(data.subarray(8, 12).toString(), 'WEBP', file + ' is a WebP file');
    allKeys.add(key);
  }
}
console.log('[PASS] All ' + allKeys.size + ' referenced card pictures exist as WebP files; Drupal library registered.');

const custom = '/custom/install/assets/noglobe';
assert.equal(resolve({
  window: { drupalSettings: { gsWebApp: { siteKey: 'noglobe', assetBase: custom, imageBase: '/images/' } } },
  shell: '/other/',
}), custom + '/img/fe-balloon.webp?v=test-version');
assert.equal(resolve({ settings: JSON.stringify({ gsWebApp: { siteKey: 'noglobe', assetBase: custom + '/' } }) }), custom + '/img/fe-balloon.webp?v=test-version');
assert.equal(resolve({ settings: 'invalid', shell: custom + '/' }), custom + '/img/fe-balloon.webp?v=test-version');
assert.equal(resolve({ currentScript: custom + '/card-images.js?v=1' }), custom + '/img/fe-balloon.webp?v=test-version');
assert.equal(resolve({ scripts: [custom + '/web.js'] }), custom + '/img/fe-balloon.webp?v=test-version');
assert.equal(resolve(), '/web-view/img/fe-balloon.webp?v=test-version');
console.log('[PASS] Drupal settings, shell and script fallbacks; cache-busting retained.');

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});

const viewports = [
  { name: 'desktop-1920', width: 1920, height: 1080 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'phone-412', width: 412, height: 915 },
];

try {
  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      ...(process.env.STATE ? { storageState: process.env.STATE } : {}),
      serviceWorkers: 'block',
    });
    try {
      const blocked = [];
      // Reproduce production: the legacy card-picture routes are unavailable.
      await context.route(url => url.origin === origin && (
        url.pathname.startsWith('/web-view/img/') ||
        [...allKeys].some(k => url.pathname === '/images/' + k + '.webp')
      ), async route => {
        blocked.push(new URL(route.request().url()).pathname);
        await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Legacy route unavailable' });
      });
      // Keep the check light: load only the first card's picture and reduce
      // third-party map traffic. The picture itself always comes from the server.
      await context.route(url => {
        if (url.origin !== origin) return true;
        const m = url.pathname.match(/\/assets\/noglobe\/img\/([^/]+)\.webp$/);
        return Boolean(m && m[1] !== 'fe-sightline');
      }, route => route.abort());

      const page = await context.newPage();
      if (process.env.DOMAIN_SWITCH === '1') {
        await page.goto(BASE + '/_dev/site/noglobe.app', { waitUntil: 'domcontentloaded' });
        if (new URL(page.url()).pathname.startsWith('/_dev/site/')) {
          await page.waitForLoadState('load');
        }
      }
      const imagePath = card => {
        const u = new URL(card);
        return u.pathname;
      };
      const responsePromise = page.waitForResponse(r => imagePath(r.url()).endsWith('/assets/noglobe/img/fe-sightline.webp'), { timeout: 60000 });
      responsePromise.catch(() => {});
      const response = await page.goto(BASE + '/app/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      assert.equal(response.status(), 200, vp.name + ' /app/ status');
      await page.waitForSelector('body[data-ready="true"]', { state: 'attached', timeout: 60000 });

      const cfg = await page.evaluate(() => {
        const c = window.drupalSettings && window.drupalSettings.gsWebApp;
        return c && { siteKey: c.siteKey, assetBase: c.assetBase, version: c.version };
      });
      assert.ok(cfg && cfg.siteKey === 'noglobe', vp.name + ' must render the noglobe.app Website View');
      const card = page.locator('#catalog article.card[data-card="fe-sightline"] .card-image img');
      await card.scrollIntoViewIfNeeded();
      const imageResponse = await responsePromise;
      assert.equal(imageResponse.status(), 200, vp.name + ' card image response');
      assert.match(imageResponse.headers()['content-type'] || '', /^image\/webp/);
      const src = new URL(await card.evaluate(img => img.currentSrc || img.src));
      assert.equal(src.origin, origin);
      assert.equal(src.pathname, cfg.assetBase + 'img/fe-sightline.webp');
      assert.equal(src.searchParams.get('v'), cfg.version);
      await page.waitForFunction(() => {
        const img = document.querySelector('#catalog article.card[data-card="fe-sightline"] .card-image img');
        return img && img.complete && img.naturalWidth > 0;
      }, null, { timeout: 30000 });
      assert.ok(await card.isVisible(), vp.name + ' card picture is visible');
      await card.evaluate(async img => {
        await img.decode();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await card.scrollIntoViewIfNeeded();
      const paint = await card.evaluate(img => {
        const cs = getComputedStyle(img);
        const r = img.getBoundingClientRect();
        return { opacity: Number(cs.opacity), visibility: cs.visibility, width: r.width, height: r.height };
      });
      assert.ok(paint.opacity > 0 && paint.visibility === 'visible' && paint.width > 0 && paint.height > 0, vp.name + ' card picture can be painted');
      const width = await card.evaluate(img => img.naturalWidth);
      console.log('[PASS] ' + vp.name + ': ' + src.pathname + src.search + ' returned 200, naturalWidth=' + width);

      if (process.env.SHOTS) {
        fs.mkdirSync(process.env.SHOTS, { recursive: true });
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(process.env.SHOTS, 'noglobe-' + vp.name + '.png') });
      }

      // Check every card's generated URL without downloading every picture.
      const generated = await page.evaluate(() => [...document.querySelectorAll('#catalog article.card[data-card] .card-image img')]
        .map(img => ({ key: img.closest('article').dataset.card, src: img.getAttribute('src') })));
      assert.equal(generated.length, [...allKeys].filter(k => k !== 'board').length);
      for (const g of generated) {
        assert.equal(g.src, cfg.assetBase + 'img/' + g.key + '.webp?v=' + cfg.version);
      }

      const presentation = await page.evaluate(() => {
        window.SitePresentation.openLayer({ ids: ['fe-sightline'], title: 'Presentation' });
        return true;
      });
      assert.ok(presentation);
      await page.waitForFunction(() => [...document.querySelectorAll('.sp-slide-figure img, .sp-card-image img, .sp-card-media img')]
        .some(img => img.complete && img.naturalWidth > 0 && (img.currentSrc || img.src).includes('/assets/noglobe/img/fe-sightline.webp')),
      null, { timeout: 30000 });
      const presentationSrc = await page.evaluate(() => [...document.querySelectorAll('.sp-slide-figure img, .sp-card-image img, .sp-card-media img')]
        .map(img => img.getAttribute('src')).filter(Boolean));
      assert.ok(presentationSrc.every(s => s.includes(cfg.assetBase + 'img/')), vp.name + ' presentation pictures: ' + presentationSrc.join(', '));
      assert.deepEqual(blocked, [], vp.name + ' requested legacy card picture routes');
      console.log('[PASS] ' + vp.name + ': Presentation Mode picture rendered; no legacy card picture requests.');
      if (process.env.SHOTS) {
        await page.screenshot({ path: path.join(process.env.SHOTS, 'noglobe-' + vp.name + '-presentation.png') });
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log('All noglobe card image checks passed.');
