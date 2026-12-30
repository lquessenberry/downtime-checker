#!/usr/bin/env node
/**
 * Playwright checks for the history atlas on globalhistory.app and globalwarhistory.app:
 * Play in 2D on a layer card steps through that layer's own items, country filters
 * apply to layers, layer cards and entries share one timeline in date order, and CMS edits win over the seed.
 *
 * Run: node cms/web/modules/custom/gs_web_app/tests/verify-history-atlas.mjs
 * Needs Playwright (npm install in cms/tests/admin-theme, or GS_PLAYWRIGHT_DIR).
 * Optional: GS_CHROME=/path/to/chrome.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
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

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gz': 'application/gzip',
};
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
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + catalog.label + ' — Website View</title>' + cssTags + '<script>window.drupalSettings = { gsWebApp: ' + JSON.stringify(appConfig) + ', gsHistoryAtlas: { site: "' + spec.key + '", url: "/app/history-atlas.json?site=' + spec.key + '", globe: "/app/history-atlas/globe" } };</script></head><body><div class="gs-web-app-shell gs-web-app-shell--' + spec.key.replace(/_/g, '-') + '" data-gs-web-app="' + spec.key + '" data-gs-domain="' + spec.domain + '" data-gs-brand-theme="' + catalog.brand_theme + '" data-gs-asset-base="' + assetBase + '" data-gs-shared-base="' + sharedBase + '" data-gs-image-base="' + imageBase + '" data-gs-globe-url="/app/globe/" data-version="' + version + '">' + mount + '</div>' + jsTags + '</body></html>';
}


function loadPlaywright() {
  const dirs = [process.env.GS_PLAYWRIGHT_DIR, path.join(CMS_DIR, 'tests/admin-theme'), path.join(CMS_DIR, '../tests/playwright'), __dirname].filter(Boolean);
  for (const dir of dirs) {
    for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
      try { return createRequire(path.join(path.resolve(dir), 'x.js'))(name); } catch (e) { /* try the next */ }
    }
  }
  throw new Error('Playwright not found. Run npm install in cms/tests/admin-theme or set GS_PLAYWRIGHT_DIR.');
}

const ATLAS = JSON.parse(fs.readFileSync(path.join(WEB_APP_DIR, 'seed/history_atlas/atlas.json'), 'utf8')).items;
const SPECS = ['globalhistory', 'globalwarhistory'].map(key => ({ domain: key + '.app', key, legacyPrefixes: ['/' + key + '-web/'], extraSubdirs: {}, imageBase: '/' + key + '-web/img/' }));
const json = f => JSON.parse(fs.readFileSync(path.join(WEB_APP_DIR, f), 'utf8'));

// Seed checks: every layer has a country and a date, and no picture repeats on a site.
for (const { key } of SPECS) {
  const mine = ATLAS.filter(i => i.site === key && i.kind === 'item');
  const ids = new Set(mine.map(i => i.id));
  const layers = json(key === 'globalhistory' ? 'assets/globalhistory/data/existing-layer-cards.json' : 'assets/globalwarhistory/data/layers.json');
  for (const l of layers) assert.ok(ids.has(l.id), key + ': layer without placement ' + l.id);
  const seen = new Map();
  for (const i of ATLAS.filter(x => x.site === key)) {
    if (i.kind === 'item') assert.ok(i.countries && i.date && i.start !== undefined, key + ': missing country or date on ' + i.id);
    const file = i.picture ? path.join(WEB_APP_DIR, 'seed/history_atlas', i.picture) : path.join(WEB_APP_DIR, 'assets', key, 'img/layers/layer-' + i.id + '.jpg');
    if (!fs.existsSync(file)) { assert.ok(!i.picture, 'missing picture ' + i.picture); continue; }
    const h = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
    assert.ok(!seen.has(h), key + ': ' + i.id + ' reuses the picture of ' + seen.get(h));
    seen.set(h, i.id);
  }
  const entries = json('assets/' + key + '/data/index.json').entries;
  entries.forEach((en, n) => { if (n) assert.ok(entries[n - 1].year <= en.year, key + ': out of order at ' + en.id); });

  // Every entry is CMS content, countries have one name each, and shared wars carry dates per country.
  const rows = new Map(ATLAS.filter(i => i.site === key).map(i => [i.id, i]));
  const split = t => String(t || '').split(',').map(s => s.trim()).filter(Boolean);
  const alias = new Set(rows.get('atlas-settings').timeline.split('\n').flatMap(l => split(l.split('|')[1])));
  assert.ok(alias.has('Great Britain') && alias.has('United Kingdom'), key + ': aliases');
  for (const en of entries) assert.ok(rows.has(en.id) && rows.get(en.id).summary, key + ': entry not in the CMS seed ' + en.id);
  for (const r of rows.values()) {
    const cs = split(r.countries);
    for (const c of cs) assert.ok(!alias.has(c), key + ': alias ' + c + ' on ' + r.id);
    if (r.involvement || (r.kind === 'item' && split(r.category).includes('wars') && cs.length > 1) || (r.id.startsWith('war-') && cs.length > 1)) {
      const inv = String(r.involvement || '').split('\n').map(l => l.split('|').map(s => s.trim()));
      assert.deepEqual(inv.map(c => c[0]).sort(), cs.slice().sort(), key + ': involvement missing on ' + r.id);
      for (const c of inv) assert.ok(Number(r.start) <= Number(c[1]) && Number(c[1]) <= Number(c[2]) && Number(c[2]) <= Number(r.end), key + ': involvement outside ' + r.id);
    }
  }
}
for (const f of ['eastfront', 'vietnamwar']) {
  const sets = [json('assets/globalwarhistory/data/layers/' + f + '.json'), json('assets/globalhistory/data/existing-layer-cards.json').find(c => c.id === f).points];
  for (const pts of sets) assert.deepEqual(pts.filter(p => !p[4]).map(p => p[2]), [], f + ': undated battles');
}
assert.ok(json('assets/globalwarhistory/data/layers/bases.json').filter(p => p[4]).length > 500, 'bases have dates');
assert.ok(!fs.readFileSync(path.join(WEB_APP_DIR, 'assets/shared/history-atlas.css'), 'utf8').includes('!important'));

let override = null;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAAABJRU5ErkJggg==', 'base64');
const send = (res, type, body) => { res.writeHead(200, { 'Content-Type': type }); res.end(body); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const p = decodeURIComponent(u.pathname);
  if (p === '/app/') return send(res, MIME['.html'], renderPageHtml(SPECS.find(s => s.key === u.searchParams.get('domain'))));
  if (p === '/app/history-atlas.json') {
    const site = u.searchParams.get('site');
    let items = ATLAS.filter(i => i.site === site).map(i => ({ weight: 0, ...i, ...(i.picture ? { picture: MODULE_URL_PREFIX + '/seed/history_atlas/' + i.picture } : {}) }));
    if (override) items = override(items);
    return send(res, MIME['.json'], JSON.stringify({ source: 'cms', site, items, hidden: [] }));
  }
  if (p === '/api/conflicts') return send(res, MIME['.json'], JSON.stringify({ conflicts: [{ name: 'Sample conflict', region: 'Somewhere', status: 'Active', description: 'Sample', lat: 10, lon: 20 }] }));
  if (p.startsWith('/api/')) { res.writeHead(404); return res.end('{}'); }
  if (p.startsWith(MODULE_URL_PREFIX + '/')) {
    const full = path.join(WEB_APP_DIR, p.slice(MODULE_URL_PREFIX.length));
    if (full.startsWith(WEB_APP_DIR) && fs.existsSync(full)) return send(res, MIME[path.extname(full)] || 'application/octet-stream', fs.readFileSync(full));
  }
  if (/\.(jpe?g|png)$/.test(p)) return send(res, 'image/png', PNG);
  res.writeHead(404); res.end('');
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/app/';

const { chromium } = loadPlaywright();
const browser = await chromium.launch(process.env.GS_CHROME ? { executablePath: process.env.GS_CHROME } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  await page.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const open = async (site, q = '') => { await page.goto(base + '?domain=' + site + q); await page.waitForSelector('body[data-ready="true"]', { state: 'attached' }); };
  const cards = sel => page.$$eval(sel + ' .ha-card', els => els.map(e => ({ id: e.dataset.layerCard, start: Number(e.dataset.haStart) })));
  const expand = () => page.evaluate(() => { let b; while ((b = [...document.querySelectorAll('[data-ha-more]')].find(x => /more/i.test(x.textContent)))) b.click(); });
  // Show every card: era "Show more" buttons and later eras that render as the reader scrolls.
  const showAll = async () => {
    await expand();
    for (let i = 0; i < 400; i++) {
      const more = await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        const b = document.querySelector('#eras [data-more]');
        if (b) b.click();
        return !!b || [...document.querySelectorAll('#eras [data-era-section]')].some(s => s.dataset.rendered !== 'true');
      });
      await page.waitForTimeout(60);
      if (!more && i > 3) break;
    }
    for (let i = 0; i < 200; i++) { if (!(await page.evaluate(() => { const b = document.querySelector('#eras [data-more]'); if (b) b.click(); return !!b; }))) break; }
  };
  // Every card in the timeline, in page order, with the start it is sorted by.
  const YEARS = new Map(ATLAS.filter(i => i.kind === 'entry').map(i => [i.id, i.start === undefined || i.start === '' ? null : Number(i.start)]));
  for (const key of ['globalhistory', 'globalwarhistory']) for (const en of json('assets/' + key + '/data/index.json').entries) if (!YEARS.has(en.id)) YEARS.set(en.id, en.year);
  const timelinePage = (years) => page.$$eval('#eras .card', (els, years) => els.map(e => {
    const date = ((e.querySelector('.card-meta span') || {}).textContent || '').trim();
    const effective = stored => {
      const y = window.GSHistoryAtlas.displayedStart(date, stored);
      return y == null ? Infinity : Number(y);
    };
    if (e.dataset.layerCard) return { id: e.dataset.layerCard, layer: true, year: effective(e.dataset.haStart === '' ? null : Number(e.dataset.haStart)) };
    // Entries use the earliest beginning shown by their date or stored start year.
    const row = years[e.dataset.id];
    return { id: e.dataset.id, layer: false, year: effective(row == null ? null : row) };
  }), years);
  // All cards in page order; globalwarhistory splits the timeline into pages.
  const timeline = async () => {
    const years = Object.fromEntries(YEARS), out = [];
    for (let p = 0; p < 200; p++) {
      if (p) {
        const moved = await page.evaluate(p => { const b = document.querySelector('#pagination [data-page="' + p + '"]'); if (!b || b.disabled) return false; b.click(); return true; }, p);
        if (!moved) break;
        await page.waitForTimeout(80);
      }
      out.push(...await timelinePage(years));
      if (!(await page.locator('#pagination').count())) break;
    }
    if (await page.locator('#pagination [data-page="0"]').count()) { await page.click('#pagination [data-page="0"]'); await page.waitForTimeout(80); }
    return out;
  };

  for (const { key } of SPECS) {
    const mine = new Map(ATLAS.filter(i => i.site === key).map(i => [i.id, i]));

    // Country filter and date order.
    await open(key, '&country=United+States');
    await showAll();
    assert.equal(await page.locator('#ha-above .ha-card, #ha-below .ha-card').count(), 0, key + ': layer cards grouped outside the timeline');
    const usOrder = await timeline();
    const us = usOrder.filter(c => c.layer);
    assert.ok(us.length >= 6, key + ': US wars missing');
    for (const c of us) assert.ok(mine.get(c.id).countries.split(', ').includes('United States'), key + ': ' + c.id + ' shown under United States');
    const wars = us;
    assert.ok(wars.some(c => c.year === 1917) && wars.some(c => c.year === 1941), key + ': US world war dates');
    assert.ok(!wars.some(c => c.year === 1914 || c.year === 1939), key + ': full-war dates under United States');
    usOrder.forEach((c, n) => { if (n) assert.ok(usOrder[n - 1].year <= c.year, key + ': United States not in date order at ' + c.id); });

    // Play in 2D on every layer card plays that layer's own items.
    await open(key);
    await expand();
    const result = await page.evaluate(async () => {
      const HA = window.GSHistoryAtlas, bad = [];
      let n = 0;
      const host = document.createElement('div');
      document.body.appendChild(host);
      for (const it of HA.all()) {
        let btn = document.querySelector('.ha-card[data-layer-card="' + it.id + '"] [data-ha-play]');
        if (!btn) { host.innerHTML = HA.card(it); btn = host.querySelector('[data-ha-play]'); }
        const steps = await HA.steps(it.id, '');
        btn.click();
        let box;
        for (let i = 0; i < 100; i++) {
          box = document.querySelector('#ha-player[data-ha-layer="' + it.id + '"]');
          if (box && box.querySelector('.ha-step-title')) break;
          await new Promise(r => setTimeout(r, 20));
        }
        const title = box && box.querySelector('.ha-step-title');
        if (!title || !steps.length || title.textContent !== steps[0].title) { bad.push(it.id + ': wrong first step'); continue; }
        if (box.querySelector('.ha-count').textContent !== '1 / ' + steps.length.toLocaleString()) bad.push(it.id + ': wrong count');
        const global = document.getElementById('presentation');
        if (global && !global.hidden) bad.push(it.id + ': global timeline opened');
        if (steps.length > 1) {
          box.querySelector('[data-ha="next"]').click();
          if (box.querySelector('.ha-step-title').textContent !== steps[1].title) bad.push(it.id + ': wrong second step');
        }
        if (it.o.order !== 'route' && it.o.builtin !== 'yes') {
          let last = -Infinity;
          for (const s of steps) { const k = s.key == null ? Infinity : s.key; if (k < last) { bad.push(it.id + ': steps out of order at ' + s.title); break; } last = k; }
        }
        n++;
      }
      host.remove();
      HA.stopPlayer();
      return { n, bad };
    });
    assert.deepEqual(result.bad, [], key);
    assert.ok(result.n > 20);

    // Every country view: only that country's cards, in date order, with buttons for each card.
    const audit = await page.evaluate(async () => {
      const HA = window.GSHistoryAtlas, bad = [];
      const entries = (await HA.pickerData()).entries;
      const K = 'nations' in entries[0] ? 'nations' : 'countries';
      const names = new Set([...entries.flatMap(e => e[K]), ...HA.all().flatMap(i => i.countries)]);
      for (const country of ['', ...names]) {
        const f = { country, category: 'all', query: '', era: -1 };
        HA.render(f);
        const list = HA.merge(entries.filter(e => !country || e[K].includes(country)), f);
        list.forEach((e, n) => { if (n && list[n - 1].year > e.year) bad.push(country + ': order at ' + e.id); });
        // Layer cards are part of the merged timeline now.
        list.filter(e => e._inline).forEach(e => {
          const it = e._inline;
          if (country && !it.countries.includes(country)) bad.push(country + ': ' + it.id);
          const box = document.createElement('div'); box.innerHTML = HA.card(it);
          if (box.querySelector('[data-ha-play]').dataset.haPlay !== it.id) bad.push(it.id + ': play');
        });
        document.querySelectorAll('#ha-above .ha-card, #ha-below .ha-card').forEach(c => bad.push(country + ': ' + c.dataset.layerCard + ' outside the timeline'));
      }
      for (const it of HA.all()) {
        if (!it.globe && it.authored) {
          HA.render({ country: '', category: 'all', query: '', era: -1 });
          const box = document.createElement('div'); box.innerHTML = HA.card(it);
          const u = new URL(box.querySelector('a').getAttribute('href'), location.href);
          if (u.pathname !== '/app/history-atlas/globe' || u.searchParams.get('atlas') !== it.id) bad.push(it.id + ': no 3D pins');
        }
        for (const c of it.inv.keys()) if (!(await HA.steps(it.id, c)).length) bad.push(it.id + ': empty under ' + c);
      }
      for (const e of entries) {
        const s = HA.scope(e.id, entries);
        if (!s || s.list[s.at] !== e || s.list.some(x => x.era !== e.era)) bad.push(e.id + ': scope');
      }
      return { n: names.size, bad: bad.slice(0, 20) };
    });
    assert.deepEqual(audit.bad, [], key);

    // An ordinary card opens its own event inside its own era.
    await open(key, '&country=Great+Britain');
    assert.equal(await page.inputValue('#country-search'), 'Britain', key + ': old country name');
    const plain = page.locator('#eras .card[data-id]').nth(2);
    const eid = await plain.getAttribute('data-id');
    const etitle = (await plain.locator('.card-title').textContent()).trim();
    assert.equal(new URL(await plain.locator('a.btn').getAttribute('href'), base).searchParams.get('entry'), eid);
    await plain.locator('[data-play]').click();
    await page.waitForSelector('#ha-player[data-ha-step="' + eid + '"]');
    assert.equal(await page.textContent('#ha-player .ha-step-title'), etitle);
    assert.ok((await page.textContent('#ha-player .ha-player-name')).startsWith('Britain · '), key + ': scope label');
    // Layer cards now sit in the same era, so the position depends on the dates before it.
    const pos = Number((await page.textContent('#ha-player .ha-count')).split('/')[0].trim());
    const before = await plain.evaluate(el => [...el.parentElement.children].indexOf(el));
    assert.ok(pos === before + 1 && pos >= 3, key + ': starts at the chosen event (' + pos + ' vs ' + (before + 1) + ')');
    await plain.locator('[data-gs-present]').click();
    await page.waitForSelector('#sp-overlay .sp-slide-title');
    assert.equal(await page.getAttribute('#sp-overlay', 'data-sp-layer'), eid);
    override = items => items.map(i => i.id === eid ? { ...i, title: 'Edited entry', countries: 'Lemuria', summary: 'Edited summary.', details: '## Edited heading\nEdited text.' } : i);
    await open(key, '&country=Lemuria&entry=' + eid);
    await page.waitForSelector('text=Edited text.');
    assert.equal((await page.textContent('#eras .card-title')).trim(), 'Edited entry');
    override = null;
    await open(key);

    // A real click, then Launch Presentation for that one item.
    await showAll();
    const world = await timeline();
    world.forEach((c, n) => { if (n && world[n - 1].year > c.year) throw new Error(key + ': world view not in date order at ' + c.id); });
    assert.ok(world.some(c => c.layer) && world.some(c => !c.layer), key + ': timeline mixes layer cards and entries');
    const checks = await page.evaluate(async () => {
      const HA = window.GSHistoryAtlas;
      const picker = await HA.pickerData();
      return {
        moscow: HA.displayedStart('1156; present walls and cathedrals 1475–1508', 1485),
        myanmar: HA.displayedStart('1988–2023 (Weapons Law May 11, 2023)', 2023),
        caesar: HA.displayedStart('100–44 BC', -58),
        april: HA.displayedStart('April 18–19, 1775', 1775),
        century: HA.displayedStart('c. 3rd century BC – AD 628', 628),
        preserved: HA.displayedStart('c. 4th century BC', -370),
        undated: HA.displayedStart('All ages', -3000),
        merged: HA.merge([], { country: '', category: 'all', query: '', era: -1 }).length,
        pickerEntries: picker.entries.filter(e => ['wave5-moscow-kremlin', 'disarm-040', 'myanmar-junta-arms-controls'].includes(e.id)).map(e => [e.id, e.year])
      };
    });
    assert.deepEqual([checks.moscow, checks.myanmar, checks.caesar, checks.april, checks.century, checks.preserved, checks.undated],
      [1156, 1988, -100, 1775, -300, -370, -3000], key + ': displayed starting dates');
    for (const [entryId, year] of checks.pickerEntries) {
      assert.equal(year, entryId === 'wave5-moscow-kremlin' ? 1156 : 1988, key + ': presentation start of ' + entryId);
    }
    await page.evaluate(() => document.getElementById('open-presentation').click());
    await page.waitForSelector('[data-sp-row]');
    const pickerRows = await page.evaluate(() => [...document.querySelectorAll('[data-sp-row]')].map(r => r.getAttribute('data-sp-row')));
    const eraIds = await page.evaluate(async () => (await GSHistoryAtlas.pickerData()).eras.map(e => e.id));
    assert.ok(pickerRows.length > 0 && pickerRows.every(r => eraIds.includes(r)), key + ': presentation picker is grouped by era');
    await page.locator('.sp-topbar [data-sp="close"]').first().click();
    const first = page.locator('#eras .ha-card').first();
    const id = await first.getAttribute('data-layer-card');
    await first.locator('[data-ha-play]').click();
    await page.waitForSelector('#ha-player[data-ha-layer="' + id + '"] .ha-step-title');
    await page.click('#ha-player [data-ha="read"]');
    await page.click('.ha-actions [data-gs-present]');
    await page.waitForSelector('#sp-overlay .sp-slide-title');
    assert.equal(await page.getAttribute('#sp-overlay', 'data-sp-layer'), id);
    assert.ok(Number((await page.textContent('#sp-overlay [data-sp-counter], #sp-overlay .sp-count')).split('/')[1]) > 1, key + ': presentation has no steps');

    // CMS edits win.
    override = items => items.map(i => i.id === id ? { ...i, title: 'Edited in the CMS', countries: 'Atlantis' } : i);
    await open(key, '&country=Atlantis');
    assert.equal((await page.textContent('.ha-card .card-title')).trim(), 'Edited in the CMS');
    override = null;
    console.log('[PASS] ' + key + ': ' + result.n + ' layer cards play their own items, ' + audit.n + ' country views checked');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
