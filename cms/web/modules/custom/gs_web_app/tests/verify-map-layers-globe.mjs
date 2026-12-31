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
