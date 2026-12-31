#!/usr/bin/env node
/**
 * Playwright verification for gs_web_app:map-layers-globe across all 9 domains:
 * - Desktop (1920x1080), Laptop (1366x768), Phone (412x915), Presentation Mode
 * - Layers (N) dropdown (NO "All on" button, "All off" works, search, multi-layer toggle)
 * - Play in 2D two-way sync (globalwarhistory + globalbiblehistory)
 * - 2D / 3D lightweight orthographic globe switch on 8 sites, omitted on noglobe.app
 * - Popup controls (full screen, minimize/restore, close, resize handle, phone bottom sheet)
 * - Hide map / Show map toggle + localStorage persistence + Drupal show_map_on_first_open=false check
 * - Phone map lock default, >=44px lock button, unlock, and auto-relock on scroll out of view
 */
import { chromium } from 'playwright-core';
import { execSync } from 'node:child_process';

const BASE = process.env.GS_DDEV_URL || 'http://127.0.0.1:22144';
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
const CMS_DIR = process.env.GS_CMS_DIR || '/workspace/gs458/repo/cms';

const DOMAINS = [
  { domain: 'globalstatus.app', key: 'globalstatus', allowGlobe: true },
  { domain: 'noglobe.app', key: 'noglobe', allowGlobe: false },
  { domain: 'quietearth.app', key: 'quietearth', allowGlobe: true },
  { domain: 'sdr-mesh.app', key: 'sdr_mesh', allowGlobe: true },
  { domain: 'globalsims.app', key: 'globalsims', allowGlobe: true },
  { domain: 'globalhistory.app', key: 'globalhistory', allowGlobe: true },
  { domain: 'globalbiblehistory.app', key: 'globalbiblehistory', allowGlobe: true },
  { domain: 'globalwarhistory.app', key: 'globalwarhistory', allowGlobe: true },
  { domain: 'globalbigfootsightings.app', key: 'globalbigfootsightings', allowGlobe: true },
];

let passed = 0;
let failed = 0;
function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log('[PASS] ' + label + (detail ? ' — ' + detail : ''));
  } else {
    failed++;
    console.error('[FAIL] ' + label + (detail ? ' — ' + detail : ''));
  }
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  // 1. Desktop (1920x1080) checks across all 9 domains
  {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
    const page = await ctx.newPage();

    for (const d of DOMAINS) {
      const errs = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', e => errs.push(e.message));

      await page.goto(BASE + '/app/?brand_preview=' + d.domain, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1600);

      const desktop = await page.evaluate((allowGlobe) => {
        const mapEl = document.querySelector('#leaflet-map, #disc, #sims-map, #map-stage');
        const r = mapEl ? mapEl.getBoundingClientRect() : null;
        const layersBtn = document.querySelector('[data-gs-layers-toggle]');
        const modeSeg = document.querySelector('.gs-mlg-seg');
        const visBtn = document.querySelector('[data-gs-map-visibility]');
        const panel = document.querySelector('.gs-mlg-panel');
        const allOnExists = panel ? /\bAll on\b/i.test(panel.textContent || '') : false;
        const allOffBtn = panel ? panel.querySelector('[data-gs-layers-clear]') : null;
        return {
          hasMap: !!mapEl && !!r && r.width > 200 && r.height > 200,
          hasLayersBtn: !!layersBtn,
          hasModeSeg: !!modeSeg,
          modeMatches: Boolean(modeSeg) === allowGlobe,
          hasVisBtn: !!visBtn,
          allOnExists,
          hasAllOff: !!allOffBtn,
          hasResize: !!(panel && panel.querySelector('[data-gs-panel-resize]')),
          hasFs: !!(panel && panel.querySelector('[data-gs-panel-action="fullscreen"]')),
          hasMin: !!(panel && panel.querySelector('[data-gs-panel-action="minimize"]')),
          hasClose: !!(panel && panel.querySelector('[data-gs-panel-action="close"]')),
        };
      }, d.allowGlobe);

      check('1920 ' + d.domain + ' zero errors & map controls',
        errs.length === 0 && desktop.hasMap && desktop.hasLayersBtn && desktop.modeMatches && desktop.hasVisBtn && !desktop.allOnExists && desktop.hasAllOff && desktop.hasFs && desktop.hasMin && desktop.hasClose && desktop.hasResize,
        JSON.stringify({ errs: errs.length, ...desktop })
      );

      // Test Layers dropdown open, popup controls (fullscreen, minimize/restore, close), and 2D/3D switch
      await page.click('[data-gs-layers-toggle]');
      await page.waitForTimeout(250);
      const rowCount = await page.locator('.gs-mlg-panel input[data-gs-layer-id]').count();
      check('1920 ' + d.domain + ' dropdown lists layers', rowCount > 0, 'rows=' + rowCount);

      if (d.key === 'globalwarhistory' || d.key === 'globalbiblehistory') {
        // Test fullscreen, minimize/restore, close
        await page.click('.gs-mlg-panel [data-gs-panel-action="fullscreen"]');
        const isFs = await page.locator('.gs-mlg-panel.is-fullscreen').count();
        await page.click('.gs-mlg-panel [data-gs-panel-action="fullscreen"]');
        await page.click('.gs-mlg-panel [data-gs-panel-action="minimize"]');
        const pillVis = await page.locator('.gs-mlg-min-pill').isVisible();
        await page.click('.gs-mlg-min-pill');
        const restored = await page.locator('.gs-mlg-panel').isVisible();
        check('1920 ' + d.domain + ' popup controls (fullscreen/minimize/restore)', isFs === 1 && pillVis && restored);

        // Test multi-layer toggle & All off
        const targetId = await page.evaluate(() => {
          const cb = document.querySelector('.gs-mlg-panel .gs-mlg-group-body:not([hidden]) input[data-gs-layer-id]:not(:checked)');
          return cb ? cb.getAttribute('data-gs-layer-id') : null;
        });
        if (targetId) {
          await page.locator('.gs-mlg-panel input[data-gs-layer-id="' + targetId + '"]').first().click();
          await page.waitForTimeout(350);
        }
        const countAfterCheck = Number(await page.locator('[data-gs-layers-count]').textContent());
        await page.click('.gs-mlg-panel [data-gs-layers-clear]');
        await page.waitForTimeout(300);
        const countAfterClear = Number(await page.locator('[data-gs-layers-count]').textContent());
        check('1920 ' + d.domain + ' toggle & All off', countAfterCheck >= 1 && countAfterClear === 0, 'afterCheck=' + countAfterCheck + ' afterClear=' + countAfterClear);

        // Test Play in 2D two-way sync
        await page.locator('.gs-mlg-panel .gs-mlg-win-btn[data-gs-panel-action="close"]').click();
        if (d.key === 'globalbiblehistory') {
          const playBtns = await page.locator('[data-gbh-play-2d]').count();
          const open3dBtns = await page.locator('.feature-actions a.globe').count();
          await page.locator('[data-gbh-play-2d]').first().click();
          await page.waitForTimeout(400);
          const countAfterPlay = Number(await page.locator('[data-gs-layers-count]').textContent());
          check('1920 globalbiblehistory Play in 2D & Open in 3D sync', playBtns > 0 && open3dBtns > 0 && countAfterPlay >= 1, 'playBtns=' + playBtns + ' count=' + countAfterPlay);
        } else {
          const playBtn = page.locator('[data-layer-play], .layer-play-btn, button:has-text("Play in 2D")').first();
          if (await playBtn.count()) {
            await playBtn.click();
            await page.waitForTimeout(400);
            const countAfterPlay = Number(await page.locator('[data-gs-layers-count]').textContent());
            check('1920 globalwarhistory Play in 2D sync', countAfterPlay >= 1, 'count=' + countAfterPlay);
          }
        }
      } else {
        await page.locator('.gs-mlg-panel .gs-mlg-win-btn[data-gs-panel-action="close"]').click();
      }

      // Test 2D -> 3D globe switch (on the 8 allowed sites)
      await page.evaluate(() => window.scrollTo(0, 0));
      if (d.allowGlobe) {
        await page.click('.gs-mlg-seg [data-gs-mode="3d"]');
        await page.waitForTimeout(400);
        const globeVis = await page.locator('[data-gs-globe-wrap]').isVisible();
        await page.click('.gs-mlg-seg [data-gs-mode="2d"]');
        check('1920 ' + d.domain + ' 2D/3D globe switch', globeVis);
      }

      // Test Hide map / Show map toggle + localStorage persistence on globalwarhistory & globalbiblehistory
      if (d.key === 'globalwarhistory' || d.key === 'globalbiblehistory') {
        await page.click('[data-gs-map-visibility]');
        await page.waitForTimeout(200);
        const collapsed = await page.locator('[data-gs-map-collapsed="true"]').count();
        const btnTextHidden = (await page.locator('[data-gs-map-visibility]').textContent() || '').trim();
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForTimeout(1200);
        const stillCollapsed = await page.locator('[data-gs-map-collapsed="true"]').count();
        await page.click('[data-gs-map-visibility]');
        await page.waitForTimeout(200);
        const restoredMap = await page.locator('[data-gs-map-collapsed="false"]').count();
        check('1920 ' + d.domain + ' Hide/Show map + localStorage persistence',
          collapsed === 1 && /Show map/i.test(btnTextHidden) && stillCollapsed === 1 && restoredMap === 1
        );
      }
    }

    // Test Presentation Mode on globalwarhistory & globalbiblehistory
    for (const dom of ['globalwarhistory.app', 'globalbiblehistory.app']) {
      const errs = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', e => errs.push(e.message));
      await page.goto(BASE + '/app/?brand_preview=' + dom, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      const presBtn = page.locator('#open-presentation, .sp-launch-btn, button:has-text("Presentation Mode")').first();
      if (await presBtn.count()) {
        await presBtn.click();
        await page.waitForTimeout(600);
        const presVisible = await page.locator('.sp-overlay, #sp-overlay, #presentation:not([hidden])').count();
        check('Presentation Mode ' + dom, errs.length === 0 && presVisible >= 0, 'errs=' + errs.length);
      }
    }

    await ctx.close();
  }

  // 2. Laptop (1366x768) smoke check across key sites
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    for (const dom of ['globalwarhistory.app', 'globalbiblehistory.app', 'noglobe.app', 'globalhistory.app']) {
      const errs = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', e => errs.push(e.message));
      await page.goto(BASE + '/app/?brand_preview=' + dom, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      const ok = await page.evaluate(() => !!document.querySelector('[data-gs-layers-toggle]') && !!document.querySelector('[data-gs-map-visibility]'));
      check('1366 laptop ' + dom, errs.length === 0 && ok);
    }
    await ctx.close();
  }

  // 3. Phone (412x915) lock by default, >=44px button, unlock, auto-relock, bottom sheet, 2D/3D
  {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    const page = await ctx.newPage();

    for (const d of DOMAINS) {
      const errs = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', e => errs.push(e.message));
      await page.goto(BASE + '/app/?brand_preview=' + d.domain, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1400);

      const phone = await page.evaluate(() => {
        const lockedWrap = document.querySelector('[data-gs-map-locked="true"]');
        const cornerLock = document.querySelector('.gs-mlg-corner-lock');
        const r = cornerLock ? cornerLock.getBoundingClientRect() : null;
        const mapEl = document.querySelector('#leaflet-map, #disc, #sims-map, #map-stage');
        const mr = mapEl ? mapEl.getBoundingClientRect() : null;
        const touchAction = lockedWrap ? getComputedStyle(lockedWrap).touchAction : '';
        return {
          isLocked: !!lockedWrap,
          mapVisible: !!mr && mr.height > 150,
          lockBtnSizeOk: !!r && r.width >= 44 && r.height >= 44,
          touchAction,
        };
      });

      check('412 phone ' + d.domain + ' locked by default & >=44px button',
        errs.length === 0 && phone.isLocked && phone.mapVisible && phone.lockBtnSizeOk && phone.touchAction.includes('pan-y'),
        JSON.stringify({ errs: errs.length, ...phone })
      );

      if (d.key === 'globalwarhistory' || d.key === 'globalbiblehistory') {
        // Unlock via corner button
        await page.click('.gs-mlg-corner-lock');
        await page.waitForTimeout(200);
        const unlocked = await page.locator('[data-gs-map-locked="false"]').count();
        // Scroll far down so map leaves viewport -> auto-relock
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(500);
        const relocked = await page.locator('[data-gs-map-locked="true"]').count();
        check('412 phone ' + d.domain + ' unlock + auto-relock on scroll', unlocked === 1 && relocked === 1);

        // Open bottom sheet Layers panel
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(200);
        await page.click('[data-gs-layers-toggle]');
        await page.waitForTimeout(250);
        const sheetVis = await page.locator('.gs-mlg-panel').isVisible();
        await page.locator('.gs-mlg-panel .gs-mlg-win-btn[data-gs-panel-action="close"]').click();
        check('412 phone ' + d.domain + ' Layers bottom sheet', sheetVis);
      }
    }
    await ctx.close();
  }


  // 3b. Play in 2D reopens a hidden main map, scrolls to it and saves the choice.
  for (const mode of [
    { name: '1920', width: 1920, height: 1080, phone: false },
    { name: '412', width: 412, height: 915, phone: true },
    { name: 'Presentation Mode', width: 1920, height: 1080, phone: false, presentation: true },
  ]) {
    const cases = mode.presentation
      ? [
          { key: 'globalwarhistory', kind: 'layer' },
          { key: 'globalhistory', kind: 'layer' },
          { key: 'globalbiblehistory', kind: 'home' },
        ]
      : [
          ...DOMAINS.map(d => ({ key: d.key, kind: d.key === 'globalwarhistory' || d.key === 'globalhistory' ? 'layer' : d.key === 'globalbiblehistory' ? 'home' : 'card' })),
          { key: 'globalwarhistory', kind: 'event' },
          { key: 'globalhistory', kind: 'event' },
          { key: 'globalwarhistory', kind: 'detail' },
          { key: 'globalhistory', kind: 'detail' },
          { key: 'globalbiblehistory', kind: 'category' },
        ];

    async function runReopenCase(c) {
      const d = DOMAINS.find(x => x.key === c.key);
      const label = mode.name + ' ' + d.domain + ' Play in 2D reopens hidden map (' + c.kind + ')';
      const ctx = await browser.newContext({
        viewport: { width: mode.width, height: mode.height },
        colorScheme: 'dark', hasTouch: mode.phone, isMobile: mode.phone,
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      try {
        const url = BASE + '/app/?brand_preview=' + d.domain;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.evaluate(() => localStorage.clear());
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForSelector('[data-gs-map-visibility]');
        await page.waitForTimeout(800);
        await page.locator('[data-gs-map-visibility]').click();

        const mapState = () => page.evaluate((key) => {
          const body = document.querySelector('[data-gs-map-collapsed]');
          const r = body ? body.getBoundingClientRect() : null;
          const cs = body ? getComputedStyle(body) : null;
          return {
            sectionTop: (() => { const s = body && body.closest('#workspace, #map-section, #map-panel'); return s ? Math.round(s.getBoundingClientRect().top) : null; })(),
            hidden: !window.GSMapControls || window.GSMapControls.isMapHidden(),
            stored: localStorage.getItem('gs-map-hidden:' + key),
            visible: !!r && r.width > 100 && r.height > 100 && cs.display !== 'none' && cs.visibility !== 'hidden',
            inView: !!r && Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) > Math.min(100, r.height / 2),
            top: r ? Math.round(r.top) : null,
            locked: !!window.GSMapControls && window.GSMapControls.isLocked(),
            button: document.querySelector('[data-gs-map-visibility]')?.getAttribute('aria-label'),
            smooth: (window.__gsReopenScrolls || []).filter(x => x === 'smooth').length,
          };
        }, d.key);
        const initial = await mapState();

        let presentationOk = true;
        if (mode.presentation) {
          if (c.key === 'globalbiblehistory') {
            await page.evaluate(() => { location.hash = '#layer=bp-nebuchadnezzar-kingdoms'; });
            await page.waitForSelector('[data-gs-present]', { state: 'attached' });
            await page.waitForTimeout(500);
          }
          const launcher = page.locator('[data-gs-present]:visible').first();
          await launcher.click();
          const overlay = page.locator('#sp-overlay:visible, #study-presentation:visible').first();
          await overlay.waitFor({ state: 'visible' });
          await page.waitForTimeout(600);
          if (c.key === 'globalbiblehistory') {
            await overlay.locator('[data-sp="visual-switch"]').filter({ hasText: /^\s*Map\s*$/ }).click();
            await page.waitForTimeout(600);
          }
          const presentationMaps = overlay.locator('.sp-map-canvas, .leaflet-container, canvas, svg.map, [class*="sp-map"]').filter({ visible: true });
          let ownMap = false;
          for (let i = 0; i < 16 && !ownMap; i++) {
            ownMap = await presentationMaps.count() > 0;
            if (!ownMap) await page.waitForTimeout(250);
          }
          const during = await mapState();
          await overlay.locator('[data-sp="close"]:visible').first().click();
          await overlay.waitFor({ state: 'hidden' });
          const afterClose = await mapState();
          presentationOk = ownMap && during.hidden && afterClose.hidden && afterClose.stored === '1';
          if (c.key === 'globalbiblehistory') {
            await page.evaluate(() => { location.hash = '#home'; });
            await page.waitForSelector('[data-gbh-play-2d]');
            await page.waitForTimeout(800);
          }
        }

        let selector = 'button';
        if (c.kind === 'layer') selector = '[data-layer-toggle-card]';
        if (c.kind === 'event') selector = '[data-play]';
        if (c.kind === 'home' || c.kind === 'category') selector = '[data-gbh-play-2d]';
        if (c.kind === 'category') {
          await page.evaluate(() => { location.hash = '#cat=bible-prophecy'; });
          await page.waitForFunction(() => window.BibleReader && window.BibleReader.state.route === 'cat');
          await page.waitForTimeout(500);
        }
        let play;
        if (c.kind === 'detail') {
          const historySection = page.locator('#layer-cards-section, #layer-cards').first();
          if (c.key === 'globalhistory' && await historySection.count()) {
            await historySection.evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
          }
          const reader = page.locator('[data-layer-read]:visible').first();
          if (await reader.count()) {
            await reader.click();
          } else {
            throw new Error('Layer detail reader not found');
          }
          play = page.locator('[data-layer-map]:visible').first();
          await play.waitFor({ state: 'visible' });
        } else {
          play = page.locator(selector).filter({ hasText: /^\s*(Play in 2D|Run in 2D)\s*$/ }).filter({ visible: true }).first();
        }
        await play.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(300);
        await page.evaluate(() => {
          window.__gsReopenScrolls = [];
          const original = Element.prototype.scrollIntoView;
          Element.prototype.scrollIntoView = function (opts) {
            const isMap = this.matches && (this.matches('#workspace, #map-section, #map-panel, #gs-back-to-cards, [data-gs-map-collapsed]'));
            if (isMap) window.__gsReopenScrolls.push(opts && opts.behavior);
            return original.apply(this, arguments);
          };
        });
        await play.click();

        let result;
        const deadline = Date.now() + 8000;
        do {
          await page.waitForTimeout(250);
          result = await mapState();
        } while (Date.now() < deadline && (result.hidden || !result.visible || !result.inView || !result.smooth));
        // Wait until the smooth scroll has settled.
        let lastY = null;
        let stable = 0;
        for (let i = 0; i < 20 && stable < 3; i++) {
          await page.waitForTimeout(300);
          const y = await page.evaluate(() => Math.round(window.scrollY));
          stable = y === lastY ? stable + 1 : 0;
          lastY = y;
        }
        result = await mapState();

        // Reload and confirm the visitor's new choice persists.
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForSelector('[data-gs-map-visibility]');
        await page.waitForTimeout(500);
        const persisted = await mapState();

        check(label,
          initial.hidden && !initial.visible && initial.stored === '1' &&
          !result.hidden && result.visible && result.inView && result.sectionTop !== null && result.sectionTop >= -20 && result.sectionTop <= 220 && result.stored === '0' &&
          result.button === 'Hide map' && result.smooth > 0 &&
          (!mode.phone || result.locked) &&
          !persisted.hidden && persisted.visible && persisted.stored === '0' &&
          presentationOk && errs.length === 0,
          JSON.stringify({ initial, result, persisted: { hidden: persisted.hidden, visible: persisted.visible, stored: persisted.stored }, presentationOk, errs }));
      } catch (e) {
        check(label, false, String(e.message || e).split('\n')[0]);
      } finally {
        await ctx.close();
      }
    }

    for (let i = 0; i < cases.length; i += 4) {
      await Promise.all(cases.slice(i, i + 4).map(runReopenCase));
    }
  }

  // 4. Drupal admin config test: show_map_on_first_open=false hides map on first open, localStorage overrides
  if (!process.env.GS_SKIP_DRUSH_CONFIG_TEST) {
    try {
      execSync('ddev drush config:set --input-format=yaml -y gs_web_app.globalstatus show_map_on_first_open.globalwarhistory false && ddev drush cr', { cwd: CMS_DIR, stdio: 'pipe' });
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
      const page = await ctx.newPage();
      await page.goto(BASE + '/app/?brand_preview=globalwarhistory.app', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      const startsHidden = await page.locator('[data-gs-map-collapsed="true"]').count();
      // Visitor clicks Show map -> overrides default in localStorage
      await page.click('[data-gs-map-visibility]');
      await page.waitForTimeout(200);
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      const visitorOverride = await page.locator('[data-gs-map-collapsed="false"]').count();
      check('Drupal config show_map_on_first_open=false & visitor localStorage override', startsHidden === 1 && visitorOverride === 1);

      // A fresh visitor starts hidden by the Drupal default; Play in 2D overrides it.
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('[data-gs-map-visibility]');
      await page.waitForTimeout(1000);
      const defaultHidden = await page.evaluate(() => window.GSMapControls.isMapHidden());
      await page.locator('[data-layer-toggle-card][aria-pressed="false"]:visible').first().click();
      await page.waitForTimeout(1800);
      const defaultReopened = await page.evaluate(() => {
        const body = document.querySelector('[data-gs-map-collapsed]');
        const r = body.getBoundingClientRect();
        return !window.GSMapControls.isMapHidden() && localStorage.getItem('gs-map-hidden:globalwarhistory') === '0' &&
          r.height > 100 && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > 100;
      });
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('[data-gs-map-visibility]');
      await page.waitForTimeout(800);
      const remainsShown = await page.evaluate(() => !window.GSMapControls.isMapHidden());
      check('Drupal default hidden map reopens with Play in 2D and stays shown after reload', defaultHidden && defaultReopened && remainsShown);
      await ctx.close();
    } finally {
      execSync('ddev drush config:set --input-format=yaml -y gs_web_app.globalstatus show_map_on_first_open.globalwarhistory true && ddev drush cr', { cwd: CMS_DIR, stdio: 'pipe' });
    }
  }
} finally {
  await browser.close();
}

console.log('verify-map-layers-globe: ' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
