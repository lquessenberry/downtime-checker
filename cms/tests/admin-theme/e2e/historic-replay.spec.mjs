// /l/nuclear historic replay: Hiroshima and Nagasaki. Fly-in, timestamp, five
// rings in turn with documented distances and cited sources, a memorial line,
// a Replay button, reduced motion (all at once), and no-WebGL (poster + SVG).
import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const panel = (page) => page.locator('[data-gs-replay]');

test.describe('historic replay', () => {
  test('Hiroshima plays: timestamp, then five rings in turn, then the memorial', async ({ page }) => {
    await page.goto('/l/nuclear?gs-hero=poster');
    await expect(panel(page)).toBeVisible();
    await expect(panel(page)).toHaveAttribute('data-state', 'playing');
    await expect(page.locator('[data-gs-replay-title]')).toHaveText('Hiroshima');
    await expect(page.locator('[data-gs-replay-when]')).toContainText('6 August 1945', { timeout: 3000 });
    await expect(page.locator('[data-gs-replay-when]')).toContainText('08:15 JST');
    // Rings arrive one at a time, innermost first.
    await expect(page.locator('[data-gs-replay-zones] li')).toHaveCount(1, { timeout: 5000 });
    expect(await page.locator('[data-gs-replay-rings] g.is-on').count()).toBeLessThanOrEqual(2);
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
    await expect(page.locator('[data-gs-replay-zones] li')).toHaveCount(5);
    await expect(page.locator('[data-gs-replay-rings] g.is-on')).toHaveCount(5);
    const text = await panel(page).innerText();
    for (const s of ['Fireball', 'Total destruction', 'Severe blast damage', 'Thermal burns', 'Light damage', '16 ± 2 kt', '600 m', '580 m', '1 mile', '6,500 ft', '66,000', '90,000']) {
      expect(text).toContain(s);
    }
    await expect(page.locator('[data-gs-replay-memorial]')).toBeVisible();
    await expect(page.locator('[data-gs-replay-memorial]')).toContainText('In memory of the people of Hiroshima and Nagasaki');
    await expect(page.locator('[data-gs-replay-rings]')).toContainText('SCHEMATIC');
    const links = await page.locator('[data-gs-replay-sources] a').evaluateAll((as) => as.map((a) => a.href));
    expect(links.length).toBeGreaterThanOrEqual(4);
    for (const h of links) expect(h).toMatch(/^https:\/\/(www\.)?(atomicarchive\.com|rerf\.or\.jp)\//);
    expect(text).not.toMatch(/OSINT/i);
  });

  test('Nagasaki chip switches the replay; Replay button runs it again', async ({ page }) => {
    await page.goto('/l/nuclear?gs-hero=poster');
    await page.locator('[data-gs-tour-go="1"]').click();
    await expect(page.locator('[data-gs-replay-title]')).toHaveText('Nagasaki');
    await expect(page.locator('[data-gs-replay-when]')).toContainText('9 August 1945', { timeout: 3000 });
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
    await expect(page.locator("[data-gs-replay-zones]")).toContainText("49% to 93%");
    await expect(page.locator('[data-gs-replay-totals]')).toContainText('39,000');
    await page.locator('[data-gs-replay-act="replay"]').click();
    await expect(panel(page)).toHaveAttribute('data-state', 'playing');
    await expect(page.locator('[data-gs-replay-zones] li')).toHaveCount(0);
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
  });

  test('leaving a replay beat hides the panel and rings', async ({ page }) => {
    await page.goto('/l/nuclear?gs-hero=poster');
    await page.locator('[data-gs-tour-go="2"]').click(); // Trinity
    await expect(panel(page)).toBeHidden();
    await expect(page.locator('[data-gs-replay-rings]')).toBeHidden();
  });

  test('reduced motion: everything shown at once, nothing animates', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/l/nuclear');
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 2000 });
    await expect(page.locator('[data-gs-replay-zones] li')).toHaveCount(5);
    await expect(page.locator('[data-gs-replay-memorial]')).toBeVisible();
    const anim = await page.locator('[data-gs-replay-rings] g.is-on circle').first().evaluate((c) => getComputedStyle(c).animationName);
    expect(anim).toBe('none');
    await ctx.close();
  });

  test('no WebGL: the replay still runs over the baked poster', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(String(type)) ? null : orig.call(this, type, ...rest); };
    });
    await page.goto('/l/nuclear');
    await expect(page.locator('[data-gs-hero]')).toHaveAttribute('data-gs-hero-reason', 'no-webgl');
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
    await expect(page.locator('[data-gs-replay-rings] g.is-on')).toHaveCount(5);
    await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible();
    expect(await page.locator('iframe.gs-landing__globe').count()).toBe(0);
  });

  test('works without JavaScript as a baked poster of the city', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    const res = await page.goto('/l/nuclear');
    expect(res.status()).toBe(200);
    await expect(page.locator('.gs-landing__poster.is-on img')).toBeVisible();
    await ctx.close();
  });

  test('rings and card stay inside the viewport', async ({ page }) => {
    await page.goto('/l/nuclear?gs-hero=poster');
    await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(w[0]).toBeLessThanOrEqual(w[1]);
    const b = await page.locator('[data-gs-replay-rings]').boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(-2);
    expect(b.x + b.width).toBeLessThanOrEqual(w[1] + 2);
  });

  test('replay card does not overlap the Nuke Me card', async ({ browser, isMobile }) => {
    test.skip(isMobile, 'widths are set explicitly, including 390');
    const boxesOverlap = (a, b) => !(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1);
    for (const { width, height } of [{ width: 390, height: 844 }, { width: 1024, height: 800 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      await page.goto('/l/nuclear?gs-hero=poster');
      await expect(panel(page)).toHaveAttribute('data-state', 'done', { timeout: 14000 });
      const replay = await panel(page).boundingBox();
      const play = await page.locator('[data-gs-play]').boundingBox();
      expect(replay, `replay missing at ${width}`).toBeTruthy();
      expect(play, `Nuke Me missing at ${width}`).toBeTruthy();
      expect(boxesOverlap(replay, play), `overlap at ${width}: replay=${JSON.stringify(replay)} play=${JSON.stringify(play)}`).toBe(false);
      await ctx.close();
    }
  });
});
