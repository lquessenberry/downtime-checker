#!/usr/bin/env node
/**
 * End-to-end headless Chrome regression suite for all 9 Drupal 2D /app/ domains.
 * Run: node cms/web/modules/custom/gs_web_app/tests/verify-all-domains.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_APP_DIR = path.resolve(__dirname, '..');
const CMS_DIR = path.resolve(WEB_APP_DIR, '../../../..');
const APP_DATA_DIR = path.join(CMS_DIR, 'web/modules/custom/gs_app_data');
const MODULE_URL_PREFIX = '/modules/custom/gs_web_app';

const SEED = JSON.parse(fs.readFileSync(path.join(APP_DATA_DIR, 'seed/site_catalogs.json'), 'utf8'));
const LIB_YML = fs.readFileSync(path.join(WEB_APP_DIR, 'gs_web_app.libraries.yml'), 'utf8');

function parseLibraries(yml) {
  const libs = {};
  let cur = null;
  let section = null;
  for (const rawLine of yml.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^[a-z0-9_]+:$/i.test(line)) {
      cur = line.slice(0, -1);
      libs[cur] = { css: [], js: [], dependencies: [] };
      section = null;
    } else if (cur && /^  (css|js|dependencies):/.test(line)) {
      section = line.trim().slice(0, -1);
    } else if (cur && section === 'dependencies' && /^    - /.test(line)) {
      libs[cur].dependencies.push(line.trim().slice(2).trim());
    } else if (cur && (section === 'css' || section === 'js')) {
      const m = line.match(/^\s{4,8}((?:assets|js|css)\/[^:]+\.(?:js|css)):/);
      if (m) libs[cur][section].push(m[1]);
    }
  }
  return libs;
}

const LIBRARIES = parseLibraries(LIB_YML);

function resolveLibraryAssets(libName) {
  const visited = new Set();
  const css = [];
  const js = [];
  function visit(name) {
    const key = name.replace(/^gs_web_app\//, '');
    if (!LIBRARIES[key] || visited.has(key)) return;
    visited.add(key);
    for (const dep of LIBRARIES[key].dependencies) visit(dep);
    for (const c of LIBRARIES[key].css) if (!css.includes(c)) css.push(c);
    for (const j of LIBRARIES[key].js) if (!js.includes(j)) js.push(j);
  }
  visit(libName);
  return { css, js };
}

const SITE_SPECS = [
  { domain: 'globalstatus.app', key: 'globalstatus', legacyPrefixes: ['/globalstatus-web/'], extraSubdirs: {}, imageBase: '/images/' },
  { domain: 'noglobe.app', key: 'noglobe', legacyPrefixes: ['/web-view/'], extraSubdirs: { '/assets/flat-earth/': 'flat-earth/' }, imageBase: '/images/' },
  { domain: 'quietearth.app', key: 'quietearth', legacyPrefixes: ['/quietearth-web/'], extraSubdirs: {}, imageBase: '' },
  { domain: 'sdr-mesh.app', key: 'sdr_mesh', legacyPrefixes: ['/sdrmesh-web/'], extraSubdirs: {}, imageBase: '' },
  { domain: 'globalsims.app', key: 'globalsims', legacyPrefixes: ['/sims-web/', '/globalsims-web/'], extraSubdirs: { '/sims/': 'sims/' }, imageBase: '' },
  { domain: 'globalhistory.app', key: 'globalhistory', legacyPrefixes: ['/globalhistory-web/'], extraSubdirs: {}, imageBase: '/globalhistory-web/img/' },
  { domain: 'globalbiblehistory.app', key: 'globalbiblehistory', legacyPrefixes: ['/bible-reader/'], extraSubdirs: { '/bible-atlas/': 'bible-atlas/', '/bible-release3/': 'bible-release3/', '/bible-release4/': 'bible-release4/', '/bible-release5/': 'bible-release5/', '/bible-tools/': 'bible-tools/', '/bible-world-kingdoms/': 'bible-world-kingdoms/' }, imageBase: '/bible-pictures/' },
  { domain: 'globalwarhistory.app', key: 'globalwarhistory', legacyPrefixes: ['/globalwarhistory-web/'], extraSubdirs: {}, imageBase: '/globalwarhistory-web/img/' },
  { domain: 'globalbigfootsightings.app', key: 'globalbigfootsightings', legacyPrefixes: ['/bigfoot-web/'], extraSubdirs: {}, imageBase: '' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gz': 'application/gzip',
};

const HASHES = {
  'site-catalogs': 'site-catalogs.1111222233334444.json',
  'layer-status': 'layer-status.aaaa1111bbbb2222.json',
  'ticker': 'ticker.cccc3333dddd4444.json',
  'sims': 'sims.eeee5555ffff6666.json',
  'nuke': 'nuke.7777888899990000.json',
};

let serverMode = 'normal';
const unhashedApiHits = [];

function renderPageHtml(spec) {
  const assetBase = MODULE_URL_PREFIX + '/assets/' + spec.key + '/';
  const sharedBase = MODULE_URL_PREFIX + '/assets/shared/';
  const imageBase = spec.imageBase || (assetBase + 'img/');
  const prefixMap = { '/geo/': sharedBase + 'geo/' };
  for (const p of spec.legacyPrefixes) prefixMap[p] = assetBase;
  for (const [p, sub] of Object.entries(spec.extraSubdirs)) prefixMap[p] = assetBase + sub;
  const version = 'test-20261228';
  const catalog = SEED.sites[spec.key];
  const appConfig = {
    domain: spec.domain, siteKey: spec.key, label: catalog.label, brandTheme: catalog.brand_theme,
    assetBase, sharedBase, imageBase, legacyPrefixes: spec.legacyPrefixes, legacyPrefixMap: prefixMap,
    globeUrl: '/app/globe/', version, isPreview: false,
    endpoints: { siteConfig: '/app/config.json', apiBase: '/api/v1/', appConfig: '/api/v1/app-config.json' },
    exportKeys: { siteCatalogs: 'site-catalogs', layerStatus: 'layer-status', ticker: 'ticker', sims: 'sims', nuke: 'nuke' },
    catalog,
  };
  let mount = fs.readFileSync(path.join(WEB_APP_DIR, 'templates/mounts/mount-' + spec.key + '.html.twig'), 'utf8');
  mount = mount.replace(/\{#[^#]*#\}/g, '').replace(/\{\{\s*site\.asset_base\s*\}\}/g, assetBase).replace(/\{\{\s*app_version\s*\}\}/g, version).replace(/\{\{\s*globe_url\s*\}\}/g, '/app/globe/');
  const { css, js } = resolveLibraryAssets('app_' + spec.key);
  const cssTags = css.map(c => '<link rel="stylesheet" href="' + MODULE_URL_PREFIX + '/' + c + '">').join('\n  ');
  const jsTags = js.map(j => {
    const isSync = j === 'js/gs-app-data-bridge.js' || j.includes('leaflet.js');
    return '<script src="' + MODULE_URL_PREFIX + '/' + j + '"' + (isSync ? '' : ' defer') + '></script>';
  }).join('\n  ');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + catalog.label + ' — Website View</title>' + cssTags + '<script>window.drupalSettings = { gsWebApp: ' + JSON.stringify(appConfig) + ' };</script></head><body><div class="gs-web-app-shell gs-web-app-shell--' + spec.key.replace(/_/g, '-') + '" data-gs-web-app="' + spec.key + '" data-gs-domain="' + spec.domain + '" data-gs-brand-theme="' + catalog.brand_theme + '" data-gs-asset-base="' + assetBase + '" data-gs-shared-base="' + sharedBase + '" data-gs-image-base="' + imageBase + '" data-gs-globe-url="/app/globe/" data-version="' + version + '">' + mount + '</div>' + jsTags + '</body></html>';
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const p = decodeURIComponent(u.pathname);
  const domainParam = u.searchParams.get('domain');
  if (p === '/app' || p === '/app/') {
    const spec = SITE_SPECS.find(s => s.domain === domainParam || s.key === domainParam) || SITE_SPECS[0];
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderPageHtml(spec));
    return;
  }
  if (/^\/api\/v1\/(site-catalogs|layer-status|ticker|sims|nuke)\.json$/.test(p)) {
    unhashedApiHits.push(p);
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unhashed export path forbidden' }));
    return;
  }
  if (p === '/api/v1/app-config.json') {
    if (serverMode === 'fail_exports') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Simulated export failure' }));
      return;
    }
    const files = {};
    for (const [k, filename] of Object.entries(HASHES)) files[k] = { path: filename, hash: '0'.repeat(32), bytes: 100, gz_bytes: 50, count: 1 };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ schema_version: 1, files }));
    return;
  }
  if (p === '/api/v1/' + HASHES['site-catalogs']) {
    const payload = structuredClone(SEED);
    if (serverMode === 'cms_override') {
      for (const s of Object.values(payload.sites)) {
        s.announcement = 'CMS Override Banner for ' + s.label;
        s.focus = 'CMS Overridden Focus for ' + s.label;
      }
      payload.sites.globalstatus.hidden_layers = ['space'];
      payload.sites.globalstatus.layer_overrides = { aviation: { title: 'CMS Aviation Override', summary: 'Updated via Drupal gs_app_data.' } };
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
    return;
  }
  if (p === '/api/v1/' + HASHES['layer-status']) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ layers: { aviation: { status: 'Online' }, weather: { status: 'Degraded' } } }));
    return;
  }
  if (p === '/api/v1/' + HASHES['ticker']) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ separator: '•', items: [{ text: 'CMS Live Ticker: All systems monitored' }] }));
    return;
  }
  if (p === '/api/v1/' + HASHES['sims'] || p === '/api/v1/' + HASHES['nuke']) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ schema_version: 1, items: [] }));
    return;
  }
  if (p.startsWith('/api/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, items: [], posts: [], rows: [] }));
    return;
  }
  if (p === '/favicon.ico' || p === '/favicon.png' || p === '/site-logo.png' || p === '/board-pin.png' || p.startsWith('/globalhistory-web/img/') || p.startsWith('/globalwarhistory-web/img/') || p.startsWith('/bible-pictures/') || p.startsWith('/images/')) {
    const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(png1x1);
    return;
  }
  if (p === '/flat-earth-seasons.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(''); return; }
  if (p.startsWith(MODULE_URL_PREFIX + '/')) {
    const rel = p.slice(MODULE_URL_PREFIX.length + 1);
    const full = path.join(WEB_APP_DIR, rel);
    if (full.startsWith(WEB_APP_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      const ext = path.extname(full);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
      return;
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + p);
});

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => { this.ws.addEventListener('open', resolve); this.ws.addEventListener('error', reject); });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) { if (!this.listeners.has(method)) this.listeners.set(method, []); this.listeners.get(method).push(fn); }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    return res.result ? res.result.value : undefined;
  }
  close() { this.ws.close(); }
}

async function run() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = 'http://127.0.0.1:' + port;
  const chromePort = 9333 + Math.floor(Math.random() * 500);
  const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--remote-debugging-port=' + chromePort, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  const failures = [];
  const check = (cond, msg) => { if (!cond) failures.push(msg); };
  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await fetch('http://127.0.0.1:' + chromePort + '/json/list').then(r => r.json());
        target = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
        if (target) break;
      } catch {}
      await new Promise(r => setTimeout(r, 150));
    }
    if (!target) throw new Error('Headless Chrome CDP failed to start');
    cdp = new CdpClient(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    let pageErrors = [];
    let local404s = [];
    cdp.on('Runtime.exceptionThrown', (p) => pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception'));
    cdp.on('Network.responseReceived', (p) => { if (p.response.status === 404 && p.response.url.startsWith(baseUrl)) local404s.push(p.response.url.replace(baseUrl, '')); });
    async function loadDomain(domain, mode) {
      serverMode = mode; pageErrors = []; local404s = [];
      const loaded = new Promise(resolve => { cdp.on('Page.loadEventFired', () => resolve()); });
      await cdp.send('Page.navigate', { url: baseUrl + '/app/?domain=' + encodeURIComponent(domain) });
      await loaded;
      await cdp.eval('(async () => { if (window.GS_APP_DATA_SYNC) await window.GS_APP_DATA_SYNC; await new Promise(r => setTimeout(r, 450)); return true; })()');
    }
    for (const spec of SITE_SPECS) {
      await loadDomain(spec.domain, 'normal');
      const info = await cdp.eval('(() => { const sh = document.querySelector(".gs-web-app-shell"); const st = window.GS_APP_DATA_STATE || {}; return { bg: sh ? getComputedStyle(sh).backgroundColor : "", source: st.source || "", resolvedCatalog: (st.resolvedFiles && st.resolvedFiles["site-catalogs"]) || "", hasLeaflet: typeof window.L !== "undefined", hasCesium: !!document.querySelector(\"script[src*=cesium], script[src*=Cesium]\") || (typeof window.Cesium !== \"undefined\" && !!window.Cesium.VERSION), hasSearch: !!document.querySelector("#search, input[type=search]"), bodyVersion: document.body.dataset.version || "" }; })()');
      check(pageErrors.length === 0, '[' + spec.domain + '] pageErrors: ' + pageErrors.join(' | '));
      check(local404s.length === 0, '[' + spec.domain + '] local 404s: ' + local404s.join(', '));
      check(info.hasLeaflet, '[' + spec.domain + '] Leaflet not loaded');
      check(!info.hasCesium, '[' + spec.domain + '] Cesium loaded on 2D /app/');
      check(info.bg === 'rgb(11, 17, 32)', '[' + spec.domain + '] Expected uniform #0B1120, got ' + info.bg);
      check(info.source === 'gs_app_data', '[' + spec.domain + '] Expected gs_app_data, got ' + info.source);
      check(/\/api\/v1\/site-catalogs\.[0-9a-f]{16}\.json$/.test(info.resolvedCatalog), '[' + spec.domain + '] Bad resolvedCatalog: ' + info.resolvedCatalog);
      check(info.bodyVersion === 'test-20261228', '[' + spec.domain + '] body.dataset.version missing');
      check(info.hasSearch, '[' + spec.domain + '] Missing search input');
      if (spec.key === 'globalbiblehistory') {
        const ok = await cdp.eval('document.querySelectorAll("#main article, #main .card, #main button, #nav a, #nav button").length > 5');
        check(ok, '[globalbiblehistory] Bible catalog did not render');
      }
      if (spec.key === 'sdr_mesh') {
        const sdr = await cdp.eval('(() => ({ rf: document.querySelectorAll("#group-sdr [data-rf-layer]").length, scripts: JSON.parse(document.getElementById("sm-scripts").textContent).length, hasCatalog: typeof window.SdrCatalog !== "undefined", rows: document.querySelectorAll("#layer-groups .layer-row, #tool-cards .card").length }))()');
        check(sdr.rf === 3 && sdr.scripts === 14 && sdr.hasCatalog && sdr.rows > 10, '[sdr_mesh] Incomplete startup: ' + JSON.stringify(sdr));
      }
      if (spec.key === 'globalsims') {
        const sims = await cdp.eval('(() => { const b = document.querySelector("[data-start=earthquake]"); if (b) b.click(); return { hud: !!document.getElementById("effects-hud"), res: !!document.getElementById("effects-results"), ring: !!document.getElementById("effects-ring-card"), aim: !!document.getElementById("effects-aim"), reopen: !!document.getElementById("open-effects-hud"), cards: document.querySelectorAll("#catalog .card, #layer-list button, #layer-list input").length }; })()');
        check(sims.hud && sims.res && sims.ring && sims.aim && sims.reopen && sims.cards >= 11, '[globalsims] Incomplete startup: ' + JSON.stringify(sims));
      }
      const gt = await cdp.eval('(() => { const c = document.createElement("div"); c.className = "layer-card"; const a = document.createElement("a"); a.href = "/app/globe/?layer=test"; a.addEventListener("click", e => e.preventDefault()); c.appendChild(a); document.body.appendChild(c); a.click(); const out = { href: a.getAttribute("href"), flag: sessionStorage.getItem("gs_globe_sidebar_collapsed") }; c.remove(); return out; })()');
      check(gt.href.includes('sidebar=collapsed') && gt.flag === '1', '[' + spec.domain + '] Globe launch missing sidebar=collapsed');
      console.log('  [PASS] ' + spec.domain);
    }
    for (const spec of SITE_SPECS) {
      await loadDomain(spec.domain, 'fail_exports');
      const fb = await cdp.eval('(() => { const st = window.GS_APP_DATA_STATE || {}; return { source: st.source, errs: (st.errors || []).length, key: !!(st.siteCatalog && st.siteCatalog.key) }; })()');
      check(pageErrors.length === 0 && fb.source === 'drupal_seed' && fb.errs > 0 && fb.key, '[' + spec.domain + '][fail_exports] Bad fallback: ' + JSON.stringify(fb) + ' errs=' + pageErrors.join(';'));
    }
    console.log('  [PASS] All 9 domains failed-export fallback (500 -> drupal_seed)');

    // GS-390: Presentation Mode must open full-viewport (never as a floating popup), keep its
    // Leaflet basemap tiles, and never get the generic popup full-screen button on its top bar.
    const presSizes = [[1920, 1080], [1440, 900], [1024, 768], [390, 844]];
    for (const domain of ['noglobe.app', 'globalsims.app', 'sdr-mesh.app']) {
      const before = failures.length;
      for (const [w, h] of presSizes) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
        await loadDomain(domain, 'normal');
        const pr = await cdp.eval(`(async () => {
          const sleep = ms => new Promise(r => setTimeout(r, ms));
          // globalsims window CSS is scoped to body.sims-web (as on the live site).
          if (DOMAIN === 'globalsims.app') document.body.classList.add('sims-web');
          const btn = document.getElementById('open-presentation');
          if (!btn) return { missing: 'open-presentation' };
          btn.click(); await sleep(1000);
          const ov = document.getElementById('sp-overlay');
          if (!ov || ov.hidden) return { missing: 'sp-overlay' };
          const snap = () => { const r = ov.getBoundingClientRect(); return {
            cls: ov.className, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
            floating: ov.classList.contains('is-floating') || ov.classList.contains('ng-window') || ov.classList.contains('sw-window'),
            injected: ov.querySelectorAll('.ng-controls, .sw-controls, .ng-extra-head, :scope > .sw-head').length,
            fsBtns: ov.querySelectorAll('.gsa-fs-btn').length,
            topbarPopup: !!ov.querySelector('.sp-topbar.gsa-popup-card'),
          }; };
          const picker = snap();
          const card = ov.querySelector('[data-sp-card]'); if (card) card.click(); await sleep(250);
          const start = ov.querySelector('[data-sp="start"]'); if (start) start.click(); await sleep(2200);
          const player = snap();
          player.view = !!ov.querySelector('.sp-player-body');
          const tiles = Array.from(ov.querySelectorAll('.leaflet-tile-pane img, img.leaflet-tile'));
          player.tiles = tiles.length;
          player.tilesWithSrc = tiles.filter(t => !!t.getAttribute('src')).length;
          player.tilesLoaded = tiles.filter(t => t.complete && t.naturalWidth > 1).length;
          return { picker, player, vw: window.innerWidth, vh: window.innerHeight };
        })()`.replace('DOMAIN', JSON.stringify(domain)));
        const tag = '[' + domain + ' presentation ' + w + 'x' + h + '] ';
        if (!pr || pr.missing) { check(false, tag + 'missing ' + (pr && pr.missing)); continue; }
        for (const [name, v] of [['picker', pr.picker], ['player', pr.player]]) {
          check(!v.floating && v.injected === 0, tag + name + ' treated as floating popup: ' + JSON.stringify(v));
          check(v.x === 0 && v.y === 0 && Math.abs(v.w - pr.vw) <= 1 && Math.abs(v.h - pr.vh) <= 1, tag + name + ' not full-viewport: ' + JSON.stringify(v));
          check(v.fsBtns === 0 && !v.topbarPopup, tag + name + ' generic gsa-fs-btn attached to Presentation Mode: ' + JSON.stringify(v));
        }
        check(pr.player.view, tag + 'player view did not open');
        if (domain !== 'sdr-mesh.app') {
          check(pr.player.tiles > 0 && pr.player.tilesWithSrc === pr.player.tiles, tag + 'Presentation Mode map tiles missing src: ' + JSON.stringify(pr.player));
        }
        check(pageErrors.length === 0, tag + 'pageErrors: ' + pageErrors.join(' | '));
      }
      if (failures.length === before) console.log('  [PASS] ' + domain + ' Presentation Mode full-viewport on desktop, laptop, and mobile');
    }
    // Ordinary popups must still be managed as windows.
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const domain of ['noglobe.app', 'globalsims.app']) {
      await loadDomain(domain, 'normal');
      const pop = await cdp.eval(`(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        document.body.classList.add('sims-web');
        const a = document.getElementById('open-about'); if (!a) return { missing: true };
        a.click(); await sleep(900);
        return { managed: document.querySelectorAll('.ng-window, .sw-window').length };
      })()`);
      check(!pop.missing && pop.managed > 0, '[' + domain + '] ordinary About popup lost its window manager: ' + JSON.stringify(pop));
    }
    console.log('  [PASS] Ordinary About popups on noglobe.app and globalsims.app keep window controls');

    await loadDomain('globalstatus.app', 'cms_override');
    const ov = await cdp.eval('(() => { const ann = (document.querySelector(".gs-cms-announcement") || {}).textContent || ""; const tick = (document.querySelector(".gs-cms-ticker") || {}).textContent || ""; const sub = (document.getElementById("gs-sa-sub") || {}).textContent || ""; const cards = Array.from(document.querySelectorAll("#gs-sa-grid .gs-sa-card")).map(c => ({ key: c.getAttribute("data-layer"), title: (c.querySelector("h3") || {}).textContent, badge: (c.querySelector(".gs-sa-badge") || {}).textContent })); const s = document.getElementById("search"); s.value = "Aviation"; s.dispatchEvent(new Event("input", { bubbles: true })); return { ann, tick, sub, cards, filtered: document.querySelectorAll("#gs-sa-grid .gs-sa-card").length }; })()');
    check(ov.ann.includes('CMS Override Banner') && ov.tick.includes('CMS Live Ticker') && ov.sub.includes('CMS Overridden Focus') && !ov.cards.some(c => c.key === 'space') && ov.cards.some(c => c.key === 'aviation' && c.title === 'CMS Aviation Override' && c.badge === 'Online') && ov.filtered === 1, '[cms_override] Failed: ' + JSON.stringify(ov));
    console.log('  [PASS] CMS field overrides & search filtering');
    check(unhashedApiHits.length === 0, 'Unhashed /api/v1 hits: ' + unhashedApiHits.join(', '));
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGTERM');
    server.close();
  }
  if (failures.length) {
    console.error('\nREGRESSION SUITE FAILED (' + failures.length + '):');
    for (const f of failures) console.error('  - ' + f);
    process.exit(1);
  }
  console.log('\nALL 9 DOMAINS HEADLESS CHROME REGRESSION SUITE PASSED (0 failures, 0 unhashed /api/v1 calls).');
}
run().catch(e => { console.error(e); process.exit(1); });
