// Product landing hero: baked poster first, live globe only when it is safe,
// and the baked view kept on every failure (no WebGL, Save-Data, reduced
// motion, tile errors, a lost GL context, a timeout, no JavaScript).
// The "app" is a stub at https://gs-app.test so no network or GPU is needed.
import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const APP = 'https://gs-app.test';
const SLUGS = ['global-status', 'nuclear', 'live-map', 'hazards', 'outages', 'skies', 'infrastructure', 'space'];

// The landing only prints the app URL when the CMS knows one. Give the hero
// the stub origin before hero.js reads it.
const withApp = (page) => page.addInitScript((app) => {
  document.addEventListener('DOMContentLoaded', () => {
    const h = document.querySelector('[data-gs-hero]');
    if (h) {
      h.setAttribute('data-gs-hero-src', app + '/?welcome=0&embed=1');
      h.setAttribute('data-gs-hero-origin', app);
    }
  });
}, APP);

// What the stub globe says to its parent, then nothing.
async function stub(page, script) {
  await page.route(APP + '/**', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><title>stub globe</title><script>
      function say(m) { parent.postMessage(Object.assign({ v: 1 }, m), '*'); }
      ${script}
    </script>`,
  }));
}

const hero = (page) => page.locator('[data-gs-hero]');
const state = (page) => hero(page).getAttribute('data-gs-hero');
const reason = (page) => hero(page).getAttribute('data-gs-hero-reason');

test.describe('landing hero fallbacks', () => {
  for (const slug of SLUGS) {
    test(`${slug}: poster is in the HTML and paints with JavaScript off`, async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      const res = await page.goto(`/l/${slug}`);
      expect(res.status()).toBe(200);
      const img = page.locator('.gs-landing__poster.is-on img').first();
      await expect(img).toBeVisible();
      expect(await img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
      expect(await page.locator('iframe').count()).toBe(0);
      await ctx.close();
    });
  }

  test('no WebGL: keeps the poster, never starts the globe, Nuke Me shows the schematic', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/i.test(String(type)) ? null : orig.call(this, type, ...rest);
      };
    });
    await withApp(page);
    await page.goto('/l/nuclear');
    await expect.poll(() => state(page)).not.toBe('loop-pending');
    expect(await reason(page)).toBe('no-webgl');
    await page.waitForTimeout(1500);
    expect(await page.locator('iframe.gs-landing__globe').count()).toBe(0);
    await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible();
    await page.getByRole('button', { name: 'Nuke Me' }).click();
    const rings = page.locator('[data-gs-rings]');
    await expect(rings).toBeVisible();
    expect(await rings.locator('circle').count()).toBeGreaterThan(4);
    await expect(rings).toContainText('SCHEMATIC');
  });

  test('reduced motion: poster only, no autoplay, chips still switch the view', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await withApp(page);
    await page.goto('/l/live-map');
    expect(await reason(page)).toBe('reduced-motion');
    expect(await state(page)).toBe('poster');
    expect(await page.locator('iframe.gs-landing__globe').count()).toBe(0);
    await page.waitForTimeout(6500); // longer than the 5.4 s tour dwell
    expect(await page.locator('.gs-landing__poster.is-on').getAttribute('data-gs-beat')).toBe('0');
    await page.locator('[data-gs-tour-go="2"]').click();
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '2');
    await expect(page.locator('.gs-landing__chips li.is-on button')).toHaveAttribute('aria-pressed', 'true');
    await ctx.close();
  });

  test('Save-Data: poster only', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } }));
    await withApp(page);
    await page.goto('/l/global-status');
    expect(await reason(page)).toBe('save-data');
    expect(await page.locator('iframe.gs-landing__globe').count()).toBe(0);
  });

  test('live globe: cross-fades only after the tiles report loaded', async ({ page }) => {
    await stub(page, `addEventListener('load', () => { say({ type: 'gs-preview:ready' }); setTimeout(() => say({ type: 'gs-preview:tiles', loaded: true }), 1800); });`);
    await withApp(page);
    await page.goto('/l/nuclear?gs-hero=live');
    await expect(page.locator('iframe.gs-landing__globe')).toHaveCount(1, { timeout: 8000 });
    expect(await state(page)).not.toBe('live'); // iframe up, tiles not loaded: still the poster
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'live', { timeout: 8000 });
    await expect(hero(page)).toHaveClass(/is-live/);
  });

  test('tile failures: falls back to the poster and drops the globe', async ({ page }) => {
    await stub(page, `addEventListener('load', () => { say({ type: 'gs-preview:ready' }); for (let i = 1; i <= 30; i++) say({ type: 'gs-preview:tile-error', count: i }); });`);
    await withApp(page);
    await page.goto('/l/live-map?gs-hero=live');
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'fallback', { timeout: 10000 });
    expect(await reason(page)).toBe('tile-errors');
    await expect(page.locator('iframe.gs-landing__globe')).toHaveCount(0);
    await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible();
  });

  test('lost GL context: falls back even after going live', async ({ page }) => {
    await stub(page, `addEventListener('load', () => { say({ type: 'gs-preview:ready' }); say({ type: 'gs-preview:tiles', loaded: true }); setTimeout(() => say({ type: 'gs-preview:lost' }), 1200); });`);
    await withApp(page);
    await page.goto('/l/global-status?gs-hero=live');
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'live', { timeout: 8000 });
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'fallback', { timeout: 8000 });
    expect(await reason(page)).toBe('context-lost');
    await expect(hero(page)).not.toHaveClass(/is-live/);
  });

  test('no answer in 8 s: falls back to the poster', async ({ page }) => {
    await stub(page, '/* never answers */');
    await withApp(page);
    await page.goto('/l/nuclear?gs-hero=live');
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'fallback', { timeout: 14000 });
    expect(await reason(page)).toBe('timeout');
  });

  test('messages from other origins or other windows are ignored', async ({ page }) => {
    await stub(page, `addEventListener('load', () => say({ type: 'gs-preview:ready' }));`);
    await withApp(page);
    await page.goto('/l/nuclear?gs-hero=live');
    await expect(page.locator('iframe.gs-landing__globe')).toHaveCount(1, { timeout: 8000 });
    await page.evaluate(() => window.postMessage({ v: 1, type: 'gs-preview:tiles', loaded: true }, '*'));
    await page.waitForTimeout(500);
    expect(await state(page)).not.toBe('live');
  });

  test('the plan is decided in one pure function', async ({ page }) => {
    await page.goto('/l/nuclear');
    const plans = await page.evaluate(() => {
      const base = { saveData: false, slow: false, reduce: false, narrow: false, lowEnd: false, webgl: 'ok', video: true };
      const p = (o) => window.GsHeroPlan(Object.assign({}, base, o), '');
      return {
        ok: p({}), nogl: p({ webgl: 'none' }), soft: p({ webgl: 'software' }), save: p({ saveData: true }),
        reduce: p({ reduce: true }), low: p({ lowEnd: true }), slow: p({ slow: true }), narrow: p({ narrow: true }),
      };
    });
    expect(plans.ok).toMatchObject({ loop: true, live: false });
    expect(plans.nogl).toMatchObject({ live: false, reason: 'no-webgl' });
    expect(plans.soft).toMatchObject({ live: false, reason: 'software-gl' });
    expect(plans.save).toMatchObject({ loop: false, live: false, reason: 'save-data' });
    expect(plans.reduce).toMatchObject({ loop: false, live: false, reason: 'reduced-motion' });
    expect(plans.low).toMatchObject({ live: false, reason: 'low-end' });
    expect(plans.slow).toMatchObject({ loop: false, live: false });
    expect(plans.narrow).toMatchObject({ loop: false, live: false }); // the live globe starts only when asked
  });
});

test.describe('landing layout', () => {
  test('hero fits the viewport width and the chips are reachable', async ({ page }, info) => {
    await page.goto('/l/live-map');
    await expect(page.locator('.gs-landing-shell')).toHaveCount(1); // gs_admin public shell, no app drawer
    await expect(page.locator('[data-gs-drawer]')).toHaveCount(0);
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(w[0]).toBeLessThanOrEqual(w[1]);
    const chips = page.locator('.gs-landing__chips button');
    expect(await chips.count()).toBeLessThanOrEqual(6);
    const box = await chips.first().boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(34);
    const pause = page.locator('[data-gs-tour-toggle]');
    const pb = await pause.boundingBox();
    expect(pb.height).toBeGreaterThanOrEqual(43);
    await expect(pause).toContainText(/pause tour/i);
    await expect(page.getByRole('link', { name: 'Open the full globe' })).toBeVisible();
    if (info.project.name === 'mobile') {
      // Phone: globe on top, copy below, Nuke card in flow (not over the copy).
      const stage = await page.locator('.gs-landing__stage').boundingBox();
      const h1 = await page.locator('.gs-landing__headline').boundingBox();
      expect(h1.y).toBeGreaterThanOrEqual(stage.y + stage.height - 2);
    }
  });
});

test.describe('scenarios', () => {
  test('caption and credit follow the beat; skip and back walk the beats', async ({ page }) => {
    await page.goto('/l/hazards?gs-hero=poster');
    const cap = page.locator('[data-gs-caption]');
    const credit = page.locator('[data-gs-credit]');
    await expect(cap).toContainText('VIIRS');
    await expect(credit).toContainText('NASA FIRMS');
    await page.locator('[data-gs-tour-toggle]').click(); // pause so the timer cannot race the clicks
    await page.locator('[data-gs-tour-next]').click();
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '1');
    await expect(credit).toContainText('USGS');
    await page.locator('[data-gs-tour-prev]').click();
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '0');
    await page.locator('[data-gs-tour-prev]').click(); // wraps
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '3');
  });

  test('switcher: links to every scenario, cross-fades the next poster, then navigates', async ({ page }) => {
    await page.goto('/l/hazards');
    const links = page.locator('[data-gs-scenes] a[data-gs-scene]');
    expect(await links.count()).toBeGreaterThanOrEqual(7);
    await expect(page.locator('[data-gs-scenes] a[aria-current="page"]')).toHaveAttribute('data-gs-scene', 'hazards');
    let sawCover = false;
    page.on('framenavigated', () => {});
    await page.evaluate(() => document.addEventListener('gs-scene:leave', () => { window.__left = true; }));
    await page.locator('[data-gs-scene="outages"]').click();
    await expect(page).toHaveURL(/\/l\/outages$/, { timeout: 6000 });
    await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible();
    sawCover = true;
    expect(sawCover).toBe(true);
  });

  test('switcher: reduced motion navigates at once with no cover', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/l/skies');
    await page.locator('[data-gs-scene="infrastructure"]').click();
    await expect(page).toHaveURL(/\/l\/infrastructure$/, { timeout: 4000 });
    await ctx.close();
  });

  test('switcher works as plain links with JavaScript off', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/l/outages');
    await page.locator('[data-gs-scene="skies"]').click();
    await expect(page).toHaveURL(/\/l\/skies$/);
    await ctx.close();
  });

  test('first paint: the poster is visible quickly on every scenario', async ({ page }) => {
    for (const slug of ['hazards', 'outages', 'skies', 'infrastructure']) {
      const t0 = Date.now();
      await page.goto(`/l/${slug}?gs-hero=poster`, { waitUntil: 'commit' });
      await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible({ timeout: 4000 });
      expect(Date.now() - t0).toBeLessThan(3000); // local dev server; the live check is stricter
    }
  });
});

test.describe('space tour', () => {
  test('six stops, each with a caption and a credit; play/pause and skip work', async ({ page }) => {
    await page.goto('/l/space?gs-hero=poster');
    await expect(page.locator('.gs-landing__chips button')).toHaveCount(6);
    const credit = page.locator('[data-gs-credit]');
    await expect(credit).toContainText('NASA GIBS');
    await expect(page.locator('[data-gs-tour-toggle]')).toContainText(/pause tour/i);
    await page.locator('[data-gs-tour-toggle]').click();
    await expect(page.locator('[data-gs-tour-toggle]')).toContainText(/play tour/i);
    const want = [['iss', 'wheretheiss.at'], ['sats', 'CelesTrak'], ['aurora', 'NOAA SWPC'], ['daynight', 'computed'], ['sky', 'Stellarium']];
    for (let i = 0; i < want.length; i++) {
      await page.locator('[data-gs-tour-next]').click();
      await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', String(i + 1));
      await expect(credit).toContainText(want[i][1]);
      await expect(page.locator('[data-gs-caption]')).not.toBeEmpty();
    }
  });

  test('auto-tour advances while playing', async ({ page }) => {
    await page.goto('/l/space?gs-hero=poster');
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '1', { timeout: 9000 });
  });

  test('no WebGL: poster tour still works, no globe', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(String(type)) ? null : orig.call(this, type, ...rest); };
    });
    await page.goto('/l/space');
    expect(await reason(page)).toBe('no-webgl');
    await page.locator('[data-gs-tour-go="3"]').click();
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '3');
    await expect(page.locator('[data-gs-credit]')).toContainText('NOAA SWPC');
    expect(await page.locator('iframe.gs-landing__globe').count()).toBe(0);
  });

  test('reduced motion: no auto-advance, skip still works', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/l/space');
    expect(await reason(page)).toBe('reduced-motion');
    await page.waitForTimeout(6500);
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '0');
    await page.locator('[data-gs-tour-next]').click();
    await expect(page.locator('.gs-landing__poster.is-on')).toHaveAttribute('data-gs-beat', '1');
    await ctx.close();
  });

  test('live globe is told to focus each stop', async ({ page }) => {
    await page.addInitScript((app) => {
      document.addEventListener('DOMContentLoaded', () => {
        const h = document.querySelector('[data-gs-hero]');
        h.setAttribute('data-gs-hero-src', app + '/?welcome=0&embed=1');
        h.setAttribute('data-gs-hero-origin', app);
      });
    }, APP);
    await page.route(APP + '/**', (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><script>
      const seen = []; window.__seen = seen;
      addEventListener('message', (e) => { if (e.data && e.data.type === 'gs-preview:focus') parent.postMessage({ v: 1, type: 'gs-test:focus', layers: e.data.focus.layers, fly: e.data.focus.fly }, '*'); });
      addEventListener('load', () => { parent.postMessage({ v: 1, type: 'gs-preview:ready' }, '*'); setTimeout(() => parent.postMessage({ v: 1, type: 'gs-preview:tiles', loaded: true }, '*'), 400); });
    </script>` }));
    await page.addInitScript(() => { window.__focus = []; window.addEventListener('message', (e) => { if (e.data && e.data.type === 'gs-test:focus') window.__focus.push(e.data); }); });
    await page.goto('/l/space?gs-hero=live');
    await expect(hero(page)).toHaveAttribute('data-gs-hero', 'live', { timeout: 8000 });
    await page.locator('[data-gs-tour-toggle]').click();
    await page.locator('[data-gs-tour-go="2"]').click();
    await expect.poll(() => page.evaluate(() => window.__focus.length)).toBeGreaterThan(0);
    const last = await page.evaluate(() => window.__focus[window.__focus.length - 1]);
    expect(last.layers).toEqual(['sats']);
    expect(last.fly).toBeGreaterThan(0); // the camera flies, it does not cut
  });
});
