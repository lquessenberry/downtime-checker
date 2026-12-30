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
  { domain: 'globalstatus.app', key: 'globalstatus', legacyPrefixes: ['/globalstatus-web/'], extraSubdirs: {}, imageBase: '' },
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

// Stand-in for Drupal's /app/catalog.json, built from the same seed the module imports.
const GS_SEED_DIR = path.join(WEB_APP_DIR, 'seed/globalstatus');
const GS_PIC = '/sites/default/files/gs/website-view/';
function gsCatalog() {
  const seed = JSON.parse(fs.readFileSync(path.join(GS_SEED_DIR, 'catalog.json'), 'utf8'));
  const site = SEED.sites.globalstatus;
  let categories = seed.categories.map(c => ({ ...c, picture: GS_PIC + c.id + '.webp' }));
  let layers = seed.layers.map(({ img, ...l }) => ({ ...l, picture: GS_PIC + 'layers/' + img + '.webp' }));
  layers = [...layers.filter(l => l.featured).sort((a, b) => a.featured - b.featured), ...layers.filter(l => !l.featured)];
  const doc = { source: 'cms', categories, layers, settings: { label: site.label, focus: site.focus, announcement: '', ticker_enabled: true, hidden_ticker: ['ticker-nuke-sim'], presentation_mode: true, basemaps: site.basemaps, grid_default_on: false, globe_sidebar_collapsed_on_card_launch: true, picture: GS_PIC + 'overview.webp', page_size: 12, quick_count: 6, hidden_layers: [], layer_overrides: {}, labels: {} } };
  if (serverMode === 'cms_override') Object.assign(doc.settings, { announcement: 'CMS Override Banner', focus: 'CMS Overridden Focus for x', hidden_layers: ['iss'], layer_overrides: { aircraft: { title: 'CMS Aviation Override', summary: 'Updated via Drupal gs_app_data.' } } });
  if (serverMode === 'cms_categories') {
    doc.categories = ['space', 'weather'].map(id => ({ ...categories.find(c => c.id === id) }));
    doc.categories[0].title = 'Editor Space';
    doc.layers = layers.filter(l => ['space', 'weather'].includes(l.group) && l.id !== 'iss').map(l => ({ ...l, featured: l.id === 'sats' }));
    const sats = doc.layers.find(l => l.id === 'sats');
    Object.assign(sats, { name: 'CMS Featured Satellites', badge: 'Watch', picture: GS_PIC + 'overview.webp' });
    doc.layers = [sats, ...doc.layers.filter(l => l !== sats)];
    Object.assign(doc.settings, { globe_sidebar_collapsed_on_card_launch: false, grid_default_on: true, page_size: 6, default_basemap: 'dark', regions: [{ key: 'r', label: 'Editor Region', lat: 0, lon: 0, zoom: 3 }], feeds: [], labels: { play: 'Editor Play' } });
  }
  return doc;
}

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
  mount = mount.replace(/\{#[^#]*#\}/g, '').replace(/\{\{\s*app_config\.[\w.]+\|default\('([^']*)'\)\s*\}\}/g, '$1').replace(/\{% if app_config\.catalog\.picture %\}.*?\{% else %\}(.*?)\{% endif %\}/g, '$1').replace(/\{\{\s*site\.asset_base\s*\}\}/g, assetBase).replace(/\{\{\s*app_version\s*\}\}/g, version).replace(/\{\{\s*globe_url\s*\}\}/g, '/app/globe/');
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
  // Stand-in for Drupal's genealogy person records (gs_wv_person nodes), from the same seed.
  if (p === '/app/genealogy-people.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(fs.readFileSync(path.join(WEB_APP_DIR, 'seed/genealogy/people.json'))); return; }
  // Stand-in for Drupal's Bible study cards (gs_wv_bstudy nodes), from the same seed.
  if (p === '/app/bible-studies.json') {
    const bs = JSON.parse(fs.readFileSync(path.join(WEB_APP_DIR, 'seed/bible_studies/studies.json'), 'utf8'));
    const list = bs.studies.map((s) => ({ ...s, picture: '/modules/custom/gs_web_app/seed/bible_studies/' + s.picture }));
    const one = u.searchParams.get('id');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(one ? list.find((s) => s.id === one) : { source: 'cms', url: '/app/bible-studies.json', labels: bs.labels, studies: list }));
    return;
  }
  if (p === '/app/catalog.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(gsCatalog())); return; }
  if (p.startsWith(GS_PIC) && fs.existsSync(path.join(GS_SEED_DIR, 'img', p.slice(GS_PIC.length)))) { res.writeHead(200, { 'Content-Type': 'image/webp' }); fs.createReadStream(path.join(GS_SEED_DIR, 'img', p.slice(GS_PIC.length))).pipe(res); return; }
  if (p === '/api/v1/' + HASHES['site-catalogs']) {
    const payload = structuredClone(SEED);
    if (serverMode === 'cms_override') {
      for (const s of Object.values(payload.sites)) {
        s.announcement = 'CMS Override Banner for ' + s.label;
        s.focus = 'CMS Overridden Focus for ' + s.label;
      }
      payload.sites.globalstatus.hidden_layers = ['iss'];
      payload.sites.globalstatus.layer_overrides = { aircraft: { title: 'CMS Aviation Override', summary: 'Updated via Drupal gs_app_data.' } };
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
    return;
  }
  if (p === '/api/v1/' + HASHES['layer-status']) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ layers: { aircraft: { status: 'Online' }, radar: { status: 'Degraded' } } }));
    return;
  }
  if (p === '/api/v1/' + HASHES['ticker']) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ separator: '•', items: [{ key: 'ticker-nuke-sim', text: 'Hidden simulator message' }, { text: 'CMS Live Ticker: All systems monitored' }] }));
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
  if (p === '/bible-reader/vendor/leaflet.css' || p === '/bible-reader/vendor/leaflet.js') {
    const isCss = p.endsWith('.css');
    res.writeHead(200, { 'Content-Type': isCss ? 'text/css' : 'application/javascript' });
    fs.createReadStream(path.join(WEB_APP_DIR, 'assets/vendor/leaflet', isCss ? 'leaflet.css' : 'leaflet.js')).pipe(res);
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
      if (spec.key === 'globalstatus') {
        const gs = await cdp.eval(`(async () => {
          const sleep = ms => new Promise(r => setTimeout(r, ms));
          const A = window.GlobalStatusWeb;
          if (!A) return { missing: 'GlobalStatusWeb' };
          for (let i = 0; i < 60 && !document.body.dataset.ready; i++) await sleep(50);
          const cards = Array.from(document.querySelectorAll('#layer-list .layer-card'));
          const img = c => (c.querySelector('.card-image img') || {}).src || '';
          const out = {
            cats: document.querySelectorAll('#cards [data-card]').length, layers: A.layers.length, cards: cards.length,
            quick: document.querySelectorAll('#quick [data-quick]').length,
            chooseBox: document.querySelectorAll('#panel-empty').length + (document.body.textContent.includes('Choose a layer') ? 1 : 0),
            cardPics: cards.every(c => img(c).includes('/sites/default/files/gs/website-view/layers/' + c.dataset.layer + '.webp')),
            allPics: new Set(A.layers.map(l => l.picture)).size === A.layers.length,
            globe: cards.every(c => /sidebar=collapsed/.test((c.querySelector('a[href*="/app/globe/"]') || {}).href || '')),
            present: cards.every(c => !!c.querySelector('[data-gs-present]')),
            hiddenCommunity: !cards.some(c => c.dataset.layer.startsWith('cf-')),
          };
          document.getElementById('show-more').click(); await sleep(50);
          out.more = document.querySelectorAll('#layer-list .layer-card').length;
          { const f = document.getElementById('category-filter'); f.value = 'community'; f.dispatchEvent(new Event('change')); } await sleep(50);
          out.community = document.querySelectorAll('#layer-list .layer-card[data-layer^="cf-"]').length;
          { const f = document.getElementById('category-filter'); f.value = ''; f.dispatchEvent(new Event('change')); }
          const bases = ['street', 'topo', 'dark', 'satellite'].map(b => { A.setBase(b); return document.getElementById('base-attribution').textContent; });
          out.bases = new Set(bases).size;
          // Presentation Mode: a slide carries the layer picture and draws the layer's points on the map.
          A.active.set('bases', { L: A.layers.find(l => l.id === 'bases'), data: { items: [{ lat: 35, lon: -100, name: 'A' }, { lat: 45, lon: 10, name: 'B' }], note: 'Stub records drawn' } });
          { const f = document.getElementById('category-filter'); f.value = 'conflict-military'; f.dispatchEvent(new Event('change')); } await sleep(50);
          const pb = document.querySelector('#layer-list [data-gs-present-id="bases"]');
          if (pb) { pb.click(); await sleep(1500); }
          A.active.delete('bases');
          const ov = document.getElementById('sp-overlay');
          out.slidePic = ((ov && ov.querySelector('.sp-slide-figure img')) || {}).src || '';
          out.slideStatus = ((ov && ov.querySelector('[data-sp-vis-status]')) || {}).textContent || '';
          const close = ov && ov.querySelector('[data-sp="close"]'); if (close) close.click();
          await sleep(200);
          return out;
        })()`);
        check(gs.cats === 20 && gs.layers > 500 && gs.cards === 12 && gs.more === 24 && gs.quick === 0 && gs.chooseBox === 0 && gs.cardPics && gs.allPics && gs.globe && gs.present && gs.hiddenCommunity && gs.community === 7 && gs.bases === 4 && gs.slidePic.includes('/gs/website-view/layers/bases.webp') && gs.slideStatus.includes('Stub records drawn'), '[globalstatus] Incomplete startup: ' + JSON.stringify(gs));
        check(pageErrors.length === 0, '[globalstatus] interaction pageErrors: ' + pageErrors.join(' | '));
      }
      if (spec.key === 'globalbiblehistory') {
        const ok = await cdp.eval('document.querySelectorAll("#main article, #main .card, #main button, #main a.feature, #main a.pictured-card").length > 5');
        check(ok, '[globalbiblehistory] Bible catalog did not render');
        check(await cdp.eval('document.querySelectorAll(".gbs-prophecy-grid .feature").length === 18 && document.querySelectorAll(".gbs-home .feature").length === 6'), '[globalbiblehistory] Bible study cards missing');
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
    for (const domain of ['globalstatus.app', 'noglobe.app', 'globalsims.app', 'sdr-mesh.app']) {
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

    // Launch Presentation: opening a layer never opens Presentation Mode; only its own button does.
    const launchCases = [
      { domain: 'globalstatus.app', open: '#cards [data-card-toggle="quakes"]', target: '.detail-actions [data-gs-present]', id: 'quakes' },
      { domain: 'globalbiblehistory.app', bible: 'bp-daniel-70-weeks', target: '#cross-timeline [data-gs-present], #map-panel [data-gs-present], .gs-launch-bible-head [data-gs-present]', id: 'bp-daniel-70-weeks' },
      { domain: 'noglobe.app', open: '[data-play="fe-sightline"]', target: '.gs-launch-panel [data-gs-present]', id: 'fe-sightline' },
      { domain: 'quietearth.app', open: '[data-card-toggle]', target: '.detail-actions [data-gs-present]', id: 'quakes' },
      { domain: 'globalsims.app', open: '[data-card="earthquake"] .card-actions [data-start]', target: '.gs-launch-panel [data-gs-present]', id: 'earthquake' },
      { domain: 'globalhistory.app', open: '.card .card-title', target: '.detail-actions [data-gs-present]' },
      { domain: 'globalwarhistory.app', open: '.card .card-title', target: '.detail-actions [data-gs-present]' },
      { domain: 'globalbigfootsightings.app', open: '.card .card-footer .btn', target: '.card .card-footer [data-gs-present]', id: 'cat-bigfoot' },
      { domain: 'sdr-mesh.app', open: '[data-play="core-amfm"]', target: '.gs-launch-pair [data-gs-present]', id: 'core-amfm' },
    ];
    const waitMs = ms => new Promise(r => setTimeout(r, ms));
    async function freshDomain(domain) {
      await cdp.send('Page.navigate', { url: 'about:blank' });
      await waitMs(50);
      await loadDomain(domain, 'normal');
    }
    const runInPage = (fn, ...args) => cdp.eval('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const c of launchCases) {
      const before = failures.length;
      const tag = '[' + c.domain + ' launch presentation] ';
      await freshDomain(c.domain);
      const res = await runInPage(async function (c) {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const visible = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
        const overlay = () => Array.from(document.querySelectorAll('#sp-overlay, #study-presentation')).find(visible) || null;
        const waitFor = async fn => {
          for (let i = 0; i < 30; i++) { const v = fn(); if (v) return v; await sleep(100); }
          return null;
        };
        const initial = !!overlay();
        if (c.bible) location.hash = '#layer=' + c.bible;
        else {
          const opener = document.querySelector(c.open);
          if (!opener) return { error: 'missing layer opener ' + c.open };
          opener.click();
        }
        const button = await waitFor(() => Array.from(document.querySelectorAll(c.target)).find(visible));
        await sleep(400);
        if (!button) return { error: 'opened layer has no Launch Presentation button', auto: initial || !!overlay() };
        const auto = initial || !!overlay();
        const id = button.getAttribute('data-gs-present-id');
        let expectedTitle = '';
        const detail = document.querySelector('.detail-actions');
        if (detail && detail.contains(button)) {
          const box = detail.closest('.popup, .win, [role="dialog"]');
          const h = box && box.querySelector('h1, h2, h3');
          if (h) expectedTitle = h.textContent.trim();
        }
        const label = button.textContent.trim();
        const hasIcon = !!button.querySelector('svg');
        button.scrollIntoView({ block: 'center', behavior: 'instant' });
        const startY = window.scrollY;
        const liveButton = Array.from(document.querySelectorAll(c.target)).find(e => visible(e) && e.getAttribute('data-gs-present-id') === id) || button;
        liveButton.click();
        const ov = await waitFor(() => {
          const o = overlay();
          return o && o.querySelector('.sp-player-body .sp-slide-title, .sp-slide') ? o : null;
        });
        if (!ov) return { error: 'Launch Presentation did not open the player', auto, id };
        await sleep(500);
        const r = ov.getBoundingClientRect();
        const count = () => {
          const e = ov.querySelector('[data-sp-counter], .sp-count');
          return e ? e.textContent.trim() : '';
        };
        const titleEl = ov.querySelector('.sp-slide-title, .sp-slide h2');
        const out = {
          auto, id, label, hasIcon, expectedTitle,
          overlay: ov.id, layer: ov.getAttribute('data-sp-layer'),
          title: titleEl ? titleEl.textContent.trim() : '',
          player: c.bible ? !!ov.querySelector('.sp-slide') : !!ov.querySelector('.sp-player-body'),
          rect: [r.left, r.top, r.width, r.height].map(Math.round),
          vw: innerWidth, vh: innerHeight,
          floating: ov.matches('.is-floating, .ng-window, .sw-window'),
          top: ov.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)),
          count: count(),
        };
        const total = Number((out.count.split('/')[1] || '1').replace(/\D/g, ''));
        out.total = total;
        if (total > 1) {
          ov.querySelector('[data-sp="next"]').click(); await sleep(150);
          out.next = count();
          ov.querySelector('[data-sp="prev"]').click(); await sleep(150);
          out.prev = count();
        }
        const close = ov.querySelector('[data-sp="close"]');
        if (close) close.click();
        await sleep(250);
        out.closed = !overlay();
        out.returned = Array.from(document.querySelectorAll(c.target)).some(e => visible(e) && e.getAttribute('data-gs-present-id') === id);
        out.scrollRestored = Math.abs(window.scrollY - startY) <= 2;
        return out;
      }, c);
      if (!res || res.error) check(false, tag + (res ? res.error : 'no result') + ' ' + JSON.stringify(res));
      else {
        check(!res.auto, tag + 'Presentation Mode opened without clicking Launch Presentation: ' + JSON.stringify(res));
        check(/Launch Presentation/.test(res.label) && res.hasIcon, tag + 'button label or icon missing: ' + JSON.stringify(res));
        check(res.overlay === (c.bible ? 'study-presentation' : 'sp-overlay') && res.player, tag + 'player mode did not open: ' + JSON.stringify(res));
        check(res.layer === res.id && (!c.id || res.id === c.id), tag + 'wrong layer: ' + JSON.stringify(res));
        if (res.expectedTitle) check(res.title.toLowerCase() === res.expectedTitle.toLowerCase() || res.expectedTitle.toLowerCase().includes(res.title.toLowerCase()), tag + 'slide does not match opened item: ' + JSON.stringify(res));
        check(!res.floating && res.top && res.rect[0] === 0 && res.rect[1] === 0 && Math.abs(res.rect[2] - res.vw) <= 1 && Math.abs(res.rect[3] - res.vh) <= 1, tag + 'not full-viewport above the layer: ' + JSON.stringify(res));
        check(/^1\s*\/\s*\d+/.test(res.count), tag + 'did not start on the first slide: ' + JSON.stringify(res));
        if (res.total > 1) check(/^2\s*\//.test(res.next || '') && /^1\s*\//.test(res.prev || ''), tag + 'Next/Previous failed: ' + JSON.stringify(res));
        check(res.closed && res.returned && res.scrollRestored, tag + 'closing did not return to the layer: ' + JSON.stringify(res));
      }
      check(pageErrors.length === 0, tag + 'pageErrors: ' + pageErrors.join(' | '));
      if (failures.length === before) console.log('  [PASS] ' + c.domain + ' Launch Presentation opens only from its button and returns to the layer');
    }

    // Mobile map shake: map gestures must stay on the map and map heights must be stable.
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    async function touchDrag(x, y, dx, dy) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8, id: 1 }] });
        await waitMs(25);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await waitMs(350);
    }
    async function touchPinch(x, y) {
      await cdp.send('Input.synthesizePinchGesture', { x, y, scaleFactor: 2, relativeSpeed: 800, gestureSourceType: 'touch' });
      await waitMs(600);
    }
    function inspectTouchMap(selector, center) {
      const m = document.querySelector(selector);
      if (!m) return null;
      if (center) m.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = m.getBoundingClientRect();
      const left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);
      const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
      let point = null, fallbackPoint = null;
      for (const [fx, fy] of [[.5,.5],[.4,.5],[.6,.5],[.5,.4],[.5,.6],[.3,.4],[.7,.6],[.25,.5],[.75,.5],[.35,.7],[.65,.3]]) {
        const x = left + (right-left)*fx, y = top + (bottom-top)*fy;
        const hit = document.elementFromPoint(x, y);
        if (hit && (m.contains(hit) || (m.id === 'sims-tiles' && hit.id === 'sims-map')) && !hit.closest('.leaflet-control, .leaflet-marker-icon, button, a')) {
          if (hit.closest('.leaflet-interactive')) {
            if (!fallbackPoint) fallbackPoint = { x: Math.round(x), y: Math.round(y) };
            continue;
          }
          point = { x: Math.round(x), y: Math.round(y) }; break;
        }
      }
      if (!point) point = fallbackPoint;
      const bad = [];
      const chain = [];
      for (let e = m; e && e !== document.documentElement; e = e.parentElement) chain.push(e);
      const props = ['height','min-height','max-height','block-size','min-block-size','max-block-size','grid-template-rows','grid-auto-rows'];
      const unstable = /\d(?:d|l)?vh\b/i;
      const inspect = (style, where) => {
        for (const p of props) {
          const v = style.getPropertyValue(p);
          if (v && unstable.test(v)) bad.push(where + ' ' + p + ':' + v);
        }
      };
      for (const e of chain) if (e.style) inspect(e.style, 'inline ' + (e.id || e.className));
      const walk = list => {
        for (const rule of list) {
          if (rule.selectorText && rule.style) {
            if (chain.some(e => { try { return e.matches(rule.selectorText); } catch (err) { return false; } })) inspect(rule.style, rule.selectorText);
          } else if (rule.cssRules) {
            if (rule.media && !matchMedia(rule.media.mediaText).matches) continue;
            walk(rule.cssRules);
          }
        }
      };
      for (const sh of document.styleSheets) {
        try { walk(sh.cssRules); } catch (err) { /* cross-origin stylesheet */ }
      }
      const pane = m.querySelector('.leaflet-map-pane') || (m.id === 'sims-map' ? document.querySelector('#sims-tiles .leaflet-map-pane') : null);
      const canvas = m.tagName === 'CANVAS' ? m : null;
      let signature = pane ? pane.style.transform + '|' + Array.from(pane.querySelectorAll('.leaflet-layer')).map(l => l.style.transform).join(',') + '|' + Array.from(pane.querySelectorAll('.leaflet-tile')).slice(0, 1).map(t => t.getAttribute('src')).join('') : '';
      if (m.id === 'disc' || !pane) {
        const cv = canvas || m.querySelector('canvas');
        if (cv) { try { signature = cv.toDataURL().length + ':' + cv.toDataURL().slice(-200); } catch (err) {} }
      }
      const cs = getComputedStyle(m);
      return { selector, touch: cs.touchAction, overscroll: cs.overscrollBehaviorY + '/' + cs.overscrollBehaviorX, bad, point, height: Math.round(r.height), scrollY: window.scrollY, signature,
        hitTouch: point ? getComputedStyle(document.elementFromPoint(point.x, point.y)).touchAction : null };
    }
    async function checkTouchMap(domain, kind, selector) {
      const tag = '[' + domain + ' mobile ' + kind + ' map] ';
      await runInPage(inspectTouchMap, selector, true);
      // Allow the map to finish its initial sizing and centering animation.
      await waitMs(kind === 'presentation' ? 1200 : 200);
      const a = await runInPage(inspectTouchMap, selector, false);
      if (!a) { check(false, tag + 'missing map ' + selector); return; }
      check(a.touch === 'none', tag + 'touch-action is not none: ' + JSON.stringify({ touch: a.touch, hit: a.hitTouch }));
      check(a.overscroll.startsWith('contain'), tag + 'overscroll-behavior is not contain: ' + a.overscroll);
      check(a.bad.length === 0, tag + 'unstable viewport heights: ' + a.bad.join('; '));
      if (!a.point) { check(false, tag + 'no touchable point on map'); return; }
      await touchDrag(a.point.x, a.point.y, 20, -90);
      const b = await runInPage(inspectTouchMap, selector, false);
      check(Math.abs(b.scrollY - a.scrollY) <= 1, tag + 'dragging map scrolled the page: ' + a.scrollY + ' -> ' + b.scrollY);
      check(Math.abs(b.height - a.height) <= 1, tag + 'map height changed during drag');
      check(a.signature !== b.signature, tag + 'dragging did not pan the map');
      await touchPinch(a.point.x, a.point.y);
      const z = await runInPage(inspectTouchMap, selector, false);
      check(Math.abs(z.scrollY - b.scrollY) <= 1, tag + 'pinching map scrolled the page: ' + b.scrollY + ' -> ' + z.scrollY);
      check(b.signature !== z.signature, tag + 'pinch did not zoom the map');
    }

    for (const c of launchCases) {
      const before = failures.length;
      await freshDomain(c.domain);
      let selector = '#leaflet-map';
      if (c.domain === 'noglobe.app') selector = '#disc';
      if (c.domain === 'globalsims.app') selector = '#sims-tiles';
      if (c.bible) {
        selector = '#map-tiles';
        await runInPage(function () { location.hash = '#layer=ba-table-of-nations'; });
        await waitMs(1400);
        await runInPage(function () { const m = document.querySelector('#map-stage'); if (m) m.scrollIntoView({ block: 'center', behavior: 'instant' }); });
        await waitMs(600);
      }
      if (c.domain === 'globalsims.app') {
        await runInPage(function () {
          const tab = Array.from(document.querySelectorAll('a,button')).find(e => /Interactive 2D map/i.test(e.textContent) && e.textContent.length < 80);
          if (tab) tab.click();
        });
        await waitMs(300);
      }
      if (!c.bible) {
        const mobileLayout = await runInPage(async function (c, selector) {
          const sleep = ms => new Promise(r => setTimeout(r, ms));
          const visible = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const shell = document.querySelector('.gs-web-app-shell');
          const errors = [];
          const checks = ['header.top #open-presentation', 'header.top nav'];
          if (c.domain !== 'noglobe.app') checks.push('header.top #open-globe');
          for (const q of checks) {
            if (Array.from(shell.querySelectorAll(q)).some(visible)) errors.push('visible on phone: ' + q);
          }
          const map = document.querySelector(selector);
          if (c.domain === 'noglobe.app') {
            if (!visible(map)) errors.push('No Globe map is hidden on phone');
            if (!visible(shell.querySelector('header.top #open-globe'))) errors.push('No Globe 3D button is hidden on phone');
            return errors;
          }
          const legacy = c.domain === 'globalhistory.app' || c.domain === 'globalwarhistory.app';
          // The history fixture can omit the current atlas; check the initial shared map in any case.
          if (visible(map) && !(legacy && shell.hasAttribute('data-gs-layer-map'))) errors.push('overview map is visible before opening a layer');
          if (map && map.classList.contains('leaflet-container') && !legacy) errors.push('shared map initialized before opening a layer');
          if (legacy) {
            // These sites open individual layers in their own atlas; exercise the shared map as well.
            if (!window.GSMobileView) errors.push('missing mobile view module');
            else window.GSMobileView.show();
          } else {
            const opener = document.querySelector(c.open);
            if (!opener) errors.push('missing layer opener ' + c.open);
            else opener.click();
          }
          for (let i = 0; i < 30; i++) {
            await sleep(100);
            if (visible(document.querySelector(selector))) break;
          }
          if (!visible(document.querySelector(selector))) errors.push('map did not appear after opening a layer');
          await sleep(500);
          return errors;
        }, c, selector);
        for (const e of mobileLayout || ['mobile layout check returned no result']) check(false, '[' + c.domain + ' mobile layout] ' + e);
      }
      await checkTouchMap(c.domain, 'main', selector);

      // A swipe that starts outside the map must still scroll the page.
      const outside = await runInPage(async function () {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        window.scrollTo({ top: 200, behavior: 'instant' });
        await sleep(150);
        let point = null;
        for (const y of [650, 550, 450, 740, 350, 250, 180, 120]) {
          for (const x of [195, 100, 290, 30, 360]) {
            const e = document.elementFromPoint(x, y);
            if (!e) continue;
            if (e.closest('.leaflet-container,.map-wrap,.map-body,#disc,#sims-map-host,.map-stage,.sp-map-stage,input,select,textarea,button,a,[role="dialog"],dialog')) continue;
            if (getComputedStyle(e).touchAction !== 'auto' && getComputedStyle(e).touchAction !== 'manipulation') continue;
            // Avoid points near a map, where mobile browsers may retarget the touch.
            const nearMap = Array.from(document.querySelectorAll('.leaflet-container,.map-wrap,.map-body,#disc,#sims-map-host,.map-stage')).some(m => {
              const r = m.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && x >= r.left - 40 && x <= r.right + 40 && y >= r.top - 40 && y <= r.bottom + 40;
            });
            if (nearMap) continue;
            let nested = false;
            for (let p = e; p && p !== document.body; p = p.parentElement) {
              const s = getComputedStyle(p);
              if (s.position === 'fixed' || ((s.overflowY === 'auto' || s.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + 2)) { nested = true; break; }
            }
            if (!nested) { point = { x, y }; break; }
          }
          if (point) break;
        }
        return { point, scrollY: window.scrollY };
      });
      if (!outside || !outside.point) check(false, '[' + c.domain + ' mobile] no outside-map point for page scroll test');
      else {
        await touchDrag(outside.point.x, outside.point.y, 0, -160);
        const after = await cdp.eval('window.scrollY');
        check(after > outside.scrollY + 5, '[' + c.domain + ' mobile] swiping outside the map did not scroll the page: ' + JSON.stringify(outside) + ' -> ' + after);
      }

      // Presentation Mode map.
      const pres = await runInPage(async function (c) {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const visible = e => !!e && e.getClientRects().length > 0;
        if (c.bible) {
          const b = await (async () => {
            for (let i = 0; i < 20; i++) {
              const x = document.querySelector('#map-panel [data-gs-present], .gs-launch-bible-head [data-gs-present]');
              if (x) return x;
              await sleep(100);
            }
            return null;
          })();
          if (!b) return { error: 'missing Bible launcher' };
          b.click();
        } else {
          const b = Array.from(document.querySelectorAll('[data-gs-present]')).find(visible);
          if (!b) return { error: 'missing launcher' };
          b.click();
        }
        let ov = null;
        for (let i = 0; i < 30; i++) {
          await sleep(100);
          ov = document.querySelector('#sp-overlay:not([hidden]), #study-presentation');
          if (ov && ov.querySelector('.sp-player-body, .sp-slide')) break;
        }
        if (!ov) return { error: 'presentation did not open' };
        await sleep(500);
        if (!ov.querySelector('.sp-map-canvas.leaflet-container')) {
          const mode = Array.from(ov.querySelectorAll('[data-sp="vis-mode"], [data-sp="visual-switch"]')).find(e => /map/i.test((e.dataset.mode || '') + ' ' + e.textContent));
          if (mode) mode.click();
        }
        for (let i = 0; i < 20 && !ov.querySelector('.sp-map-canvas.leaflet-container'); i++) await sleep(100);
        return { ok: !!ov.querySelector('.sp-map-canvas.leaflet-container'), modes: Array.from(ov.querySelectorAll('[data-sp="vis-mode"], [data-sp="visual-switch"]')).map(e => e.dataset.mode) };
      }, c);
      if (!pres || !pres.ok) check(false, '[' + c.domain + ' mobile presentation map] ' + JSON.stringify(pres));
      else await checkTouchMap(c.domain, 'presentation', c.bible ? '#study-presentation .sp-map-canvas' : '#sp-overlay .sp-map-canvas');
      check(pageErrors.length === 0, '[' + c.domain + ' mobile] pageErrors: ' + pageErrors.join(' | '));
      if (failures.length === before) console.log('  [PASS] ' + c.domain + ' mobile main and presentation maps contain touch gestures; page scrolling outside maps works');
    }
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    await loadDomain('globalstatus.app', 'cms_override');
    const ov = await cdp.eval('(async () => { const ann = (document.querySelector(".gs-cms-announcement") || {}).textContent || ""; const tick = (document.querySelector(".gs-cms-ticker") || {}).textContent || ""; const sub = (document.getElementById("gs-sa-sub") || {}).textContent || ""; const cards = Array.from(document.querySelectorAll("#layer-list .gs-sa-card")).map(c => ({ key: c.getAttribute("data-layer"), title: (c.querySelector("h3") || {}).textContent, badge: (c.querySelector(".gs-sa-badge") || {}).textContent })); const s = document.getElementById("search"); s.value = "CMS Aviation"; s.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(r => setTimeout(r, 300)); return { ann, tick, sub, cards, filtered: document.querySelectorAll("#layer-list .gs-sa-card").length }; })()');
    check(ov.ann.includes('CMS Override Banner') && ov.tick.includes('CMS Live Ticker') && !ov.tick.includes('simulator') && ov.sub.includes('CMS Overridden Focus') && ov.cards.length === 12 && !ov.cards.some(c => c.key === 'iss') && ov.cards.some(c => c.key === 'aircraft' && c.title === 'CMS Aviation Override' && c.badge === 'Online') && ov.filtered === 1, '[cms_override] Failed: ' + JSON.stringify(ov));
    console.log('  [PASS] CMS field overrides & search filtering');
    await freshDomain('globalstatus.app');
    for (const [w, h, cols] of [[1920, 1080, 3], [1366, 768, 2], [390, 844, 1]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await waitMs(250);
      const lay = await runInPage(() => {
        const grid = (sel, card) => {
          const cs = Array.from(document.querySelectorAll(sel + ' ' + card));
          const columns = getComputedStyle(document.querySelector(sel)).gridTemplateColumns.split(' ').length;
          const row = cs.slice(0, columns).map(c => c.getBoundingClientRect().height);
          return { columns, even: Math.max(...row) - Math.min(...row) < 2 };
        };
        const box = document.querySelector('#layer-list .card-image'); const r = box.getBoundingClientRect();
        const ov = document.getElementById('sp-overlay');
        return { layers: grid('#layer-list', '.layer-card'), cats: grid('#cards', '[data-card]'), ratio: r.width / r.height,
          fit: getComputedStyle(box.querySelector('img')).objectFit, overflow: document.documentElement.scrollWidth - window.innerWidth,
          grid: document.getElementById('grid-toggle').getAttribute('aria-pressed'),
          open: !!(ov && !ov.hidden && ov.getClientRects().length),
          outbound: Array.from(document.querySelectorAll('#layer-list a[href], #cards a[href]')).filter(a => /^https?:/.test(a.getAttribute('href'))).length };
      });
      check(lay.layers.columns === cols && lay.cats.columns === cols && lay.layers.even && lay.cats.even && Math.abs(lay.ratio - 1.6) < 0.05 && lay.fit === 'cover' && lay.overflow <= 1 && lay.grid === 'false' && !lay.open && !lay.outbound, '[globalstatus layout ' + w + '] ' + JSON.stringify(lay));
    }
    console.log('  [PASS] globalstatus 1920/1366/390 layouts');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await loadDomain('globalstatus.app', 'cms_categories');
    await waitMs(300);
    const gc = await cdp.eval(`(() => ({
      cats: Array.from(document.querySelectorAll('#cards [data-card]')).map(c => c.dataset.card).join(','),
      first: (document.querySelector('#layer-list .layer-card h3') || {}).textContent,
      badge: (document.querySelector('#layer-list .layer-card .gs-sa-badge') || {}).textContent,
      grid: document.getElementById('grid-toggle').getAttribute('aria-pressed'),
      globe: window.GlobalStatusWeb.globeUrl(['sats']),
      nav: (Array.from(document.getElementById('category-filter').options).find(o => o.value === 'space') || {}).textContent,
      edited: document.querySelectorAll('#layer-list .layer-card').length === 6 && !window.GlobalStatusWeb.layers.some(l => l.id === 'iss')
        && document.querySelector('#layer-list .card-image img').src.endsWith('/overview.webp')
        && document.querySelector('#layer-list [data-card-toggle]').textContent === 'Editor Play'
        && document.getElementById('base-map').value === 'dark'
        && document.getElementById('region').textContent.includes('Editor Region')
        && document.getElementById('open-feeds').hidden,
    }))()`);
    check(gc.nav === 'Editor Space' && gc.edited && gc.cats === 'space,weather' && gc.first === 'CMS Featured Satellites' && gc.badge === 'Watch' && gc.grid === 'true' && !gc.globe.includes('sidebar=collapsed') && pageErrors.length === 0, '[cms_categories] Failed: ' + JSON.stringify(gc) + pageErrors.join(';'));
    console.log('  [PASS] globalstatus CMS categories, featured cards, grid and sidebar flags');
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
