// Guided demos (/demo/{slug}): the outages scan replays cached data as a
// sweep, falls back to the recorded snapshot, honours reduced motion, and
// never calls the app or a third party from the browser. Persona landings
// and demos are generated for every persona.
import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

// Record every request that leaves the local site; let only local ones through.
async function guard(page) {
  const offsite = [];
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:') { return route.continue(); }
    offsite.push(u.href);
    return route.abort();
  });
  return offsite;
}
const state = (page) => page.evaluate(() => window.GsDemo && window.GsDemo.state());

test.describe('outages scan demo', () => {
  test('poster first, then a sweep that lights up downed services', async ({ page }) => {
    const offsite = await guard(page);
    await page.goto('/demo/outages');
    // Instant poster: markers are in the HTML before any script runs.
    await expect(page.locator('[data-gs-demo-marks] .gs-demo__mk.s2').first()).toBeAttached();
    await expect(page.locator('[data-gs-demo-badge]')).toContainText(/Cached poller data|Recorded snapshot/);
    await expect.poll(async () => (await state(page))?.playing, { timeout: 8000 }).toBe(true);
    // Mid-sweep: some, not all, items revealed; counters moving; progress under 100%.
    await page.waitForTimeout(1800);
    const mid = await page.locator('[data-gs-demo-marks] circle').count();
    const down = Number((await page.locator('[data-gs-demo-count="2"]').textContent()).replace(/,/g, ''));
    expect(mid).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(0);
    await expect(page.locator('[data-gs-demo-ticker] li').first()).toBeVisible();
    await expect(page.locator('.gs-demo__pulse').first()).toBeAttached();
    // First step finishes with a caption built from the data, then moves on.
    await expect.poll(async () => (await state(page)).idx, { timeout: 20000 }).toBeGreaterThanOrEqual(1);
    await expect(page.locator('[data-gs-demo-steps] [aria-current="step"]')).toContainText('Power');
    await expect(page.locator('[data-gs-demo-timeline] li').first()).toBeAttached();
    await expect(page.locator('[data-gs-demo-sources]')).toContainText('IODA');
    expect(offsite, 'no request leaves the CMS (no app, no third party)').toEqual([]);
  });

  test('steps can be jumped to and the demo paused', async ({ page }) => {
    await guard(page);
    await page.goto('/demo/outages');
    await page.locator('[data-gs-demo-go="2"]').click();
    await expect(page.locator('[data-gs-demo-steps] [aria-current="step"]')).toContainText('Internet');
    await expect.poll(async () => (await state(page)).playing).toBe(false);
    await expect(page.locator('[data-gs-demo-caption]')).toContainText(/internet outage signal/i, { timeout: 15000 });
  });

  test('falls back to the recorded snapshot when the data endpoint fails', async ({ page }) => {
    await guard(page);
    await page.route('**/demo-data/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    await page.goto('/demo/outages');
    await expect(page.locator('[data-gs-demo-badge]')).toContainText('Recorded snapshot', { timeout: 10000 });
    await expect(page.locator('.gs-demo')).toHaveAttribute('data-gs-demo-data', 'recorded');
    await expect.poll(async () => page.locator('[data-gs-demo-marks] circle').count(), { timeout: 10000 }).toBeGreaterThan(0);
  });

  test('reduced motion: end state, no sweep, no pulse, no auto-play', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await guard(page);
    await page.goto('/demo/outages');
    await expect.poll(async () => (await state(page))?.shown, { timeout: 10000 }).toBeGreaterThan(0);
    const s = await state(page);
    expect(s.reduced).toBe(true);
    expect(s.playing).toBe(false);
    await expect(page.locator('.gs-demo__pulse')).toHaveCount(0);
    await expect(page.locator('[data-gs-demo-sweep]')).not.toHaveClass(/is-on/);
    await ctx.close();
  });

  test('works without JavaScript: poster, counts and sources are markup', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/demo/outages');
    await expect(page.locator('[data-gs-demo-marks] circle').first()).toBeAttached();
    await expect(page.locator('[data-gs-demo-count="2"]')).not.toHaveText('0');
    await expect(page.locator('[data-gs-demo-sources] li').first()).toBeAttached();
    await ctx.close();
  });

  test('the outages landing links to the demo', async ({ page }) => {
    await guard(page);
    await page.goto('/l/outages');
    const link = page.locator('[data-gs-demo-link]');
    await expect(link).toHaveAttribute('href', '/demo/outages');
    await link.click();
    await expect(page).toHaveURL(/\/demo\/outages$/);
  });
});

test.describe('feature and persona demos', () => {
  for (const slug of ['hazards', 'skies', 'infrastructure', 'nuclear']) {
    test(`${slug} demo sweeps cached data`, async ({ page }) => {
      const offsite = await guard(page);
      await page.goto('/demo/' + slug);
      await expect.poll(async () => page.locator('[data-gs-demo-marks] > *').count(), { timeout: 12000 }).toBeGreaterThan(0);
      await expect.poll(async () => (await state(page)).source, { timeout: 8000 }).toBe(slug);
      expect(offsite).toEqual([]);
    });
  }

  test('space tour cross-fades baked posters', async ({ page }) => {
    await guard(page);
    await page.goto('/demo/space');
    await expect(page.locator('[data-gs-demo-poster] img')).toBeVisible();
    await expect.poll(async () => (await state(page)).idx, { timeout: 15000 }).toBeGreaterThanOrEqual(1);
  });

  test('persona landing leads to a chained demo with persona lead-ins', async ({ page }) => {
    const offsite = await guard(page);
    await page.goto('/l/for-county-emergency-manager');
    await expect(page.locator('h1')).toContainText('emergency manager');
    await expect(page.locator('.gs-landing__poster.is-on')).toBeAttached();
    // The landing may wake its live globe (the app iframe); the demo must not.
    await page.locator('[data-gs-demo-link]').click();
    await expect(page).toHaveURL(/\/demo\/for-county-emergency-manager$/);
    offsite.length = 0;
    await expect(page.locator('[data-gs-demo-steps] li')).toHaveCount(4);
    await expect(page.locator('[data-gs-demo-steps] li small').first()).not.toBeEmpty();
    await expect.poll(async () => page.locator('[data-gs-demo-marks] circle').count(), { timeout: 15000 }).toBeGreaterThan(0);
    expect(offsite).toEqual([]);
  });

  test('radio operator landing keeps the PyrateRadio reading list', async ({ page }) => {
    await guard(page);
    await page.goto('/l/for-radio-mesh-operator');
    await expect(page.locator('a[href^="/wiki/pyrateradio"]').first()).toBeAttached();
  });

  test('phone: the demo fits the screen', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await guard(page);
    await page.goto('/demo/outages');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over).toBeLessThanOrEqual(1);
    await ctx.close();
  });
});
