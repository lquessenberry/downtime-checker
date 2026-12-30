// Touch gestures (mobile project): real touch input through CDP.
import { test, expect } from '@playwright/test';
import { swipe, center, trackErrors } from './helpers.mjs';

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, 'touch gestures run on the mobile project');
});

test.describe('edge-swipe navigation drawer', () => {
  test('opens from the left edge and closes with a swipe left', async ({ page }) => {
    await page.goto('/admin/content');
    const drawer = page.locator('[data-gs-drawer]');
    const toggle = page.locator('[data-gs-drawer-toggle]');
    await expect(drawer).not.toHaveClass(/is-open/);
    await expect(drawer).toBeHidden();
    await swipe(page, [4, 420], [260, 425]);
    await expect(drawer).toHaveClass(/is-open/);
    await expect(drawer).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => document.querySelector('.gs-main').inert)).toBe(true);
    // Focus moved into the drawer.
    expect(await page.evaluate(() => !!document.activeElement.closest('[data-gs-drawer]'))).toBe(true);
    await swipe(page, [250, 500], [20, 505]);
    await expect(drawer).not.toHaveClass(/is-open/);
    expect(await page.evaluate(() => document.querySelector('.gs-main').inert)).toBe(false);
  });

  test('a short edge drag snaps back closed', async ({ page }) => {
    await page.goto('/admin/content');
    await swipe(page, [4, 420], [60, 420], { duration: 600 });
    await expect(page.locator('[data-gs-drawer]')).not.toHaveClass(/is-open/);
  });

  test('menu button + Escape are the non-gesture path', async ({ page }) => {
    await page.goto('/admin/content');
    const toggle = page.locator('[data-gs-drawer-toggle]');
    await toggle.click();
    await expect(page.locator('[data-gs-drawer]')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-gs-drawer]')).not.toHaveClass(/is-open/);
    await expect(toggle).toBeFocused();
  });

  test('backdrop tap and close button close it', async ({ page }) => {
    await page.goto('/admin/content');
    await page.locator('[data-gs-drawer-toggle]').click();
    await page.locator('[data-gs-drawer-close]').click();
    await expect(page.locator('[data-gs-drawer]')).not.toHaveClass(/is-open/);
    await page.locator('[data-gs-drawer-toggle]').click();
    await page.touchscreen.tap(370, 600);
    await expect(page.locator('[data-gs-drawer]')).not.toHaveClass(/is-open/);
  });
});

test.describe('swipe between tabs', () => {
  test('swipe left goes to the next tab, right to the previous', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/layers');
    const [x, y] = await center(page.locator('h1.gs-title'));
    await Promise.all([page.waitForURL('**/admin/content/sources'), swipe(page, [330, y], [60, y + 4])]);
    await expect(page.locator('h1.gs-title')).toHaveText('Data sources');
    await Promise.all([page.waitForURL('**/admin/content/layers'), swipe(page, [60, y], [330, y + 4])]);
    await expect(page.locator('h1.gs-title')).toHaveText('Layers');
    expect(x).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('no navigation past the first tab', async ({ page }) => {
    await page.goto('/admin/content');
    const [, y] = await center(page.locator('h1.gs-title'));
    await swipe(page, [60, y], [330, y]);
    await page.waitForTimeout(500);
    expect(new URL(page.url()).pathname).toBe('/admin/content');
  });

  test('swipes starting in a text field are ignored', async ({ page }) => {
    await page.goto('/admin/content/layers');
    const [x, y] = await center(page.locator('.views-exposed-form :is(input[type=search], input[type=text])').first());
    await swipe(page, [x + 100, y], [x - 120, y]);
    await page.waitForTimeout(500);
    expect(new URL(page.url()).pathname).toBe('/admin/content/layers');
  });

  test('reduced motion: no content slide while dragging', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/admin/content');
    const [, y] = await center(page.locator('h1.gs-title'));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 330, y }] });
    for (const x of [320, 300, 260, 220]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    }
    expect(await page.evaluate(() => document.querySelector('.gs-content').style.transform)).toBe('');
    await expect(page.locator('.gs-swipe-hint')).toHaveClass(/is-visible/);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  });
});

test.describe('swipe-to-reveal row actions', () => {
  test('swipe left on a card reveals its actions, swipe right hides them', async ({ page }) => {
    await page.goto('/admin/content/layers');
    const row = page.locator('tr.gs-swipe-row').first();
    await row.scrollIntoViewIfNeeded();
    const tray = row.locator('.gs-row-actions');
    const [, y] = await center(row.locator('td[data-label="Key"]'));
    await swipe(page, [300, y], [120, y + 3]);
    await expect(row).toHaveClass(/is-revealed/);
    const box = await tray.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    expect(box.x).toBeLessThan(390 - 60);
    await expect(tray.locator('a', { hasText: 'Edit' })).toBeInViewport();
    await expect(row.locator('.gs-row-actions__toggle')).toHaveAttribute('aria-expanded', 'true');
    await swipe(page, [80, y], [320, y + 3]);
    await expect(row).not.toHaveClass(/is-revealed/);
  });

  test('only one row is open at a time', async ({ page }) => {
    await page.goto('/admin/content/layers');
    const rows = page.locator('tr.gs-swipe-row');
    await rows.nth(0).locator('.gs-row-actions__toggle').click();
    await expect(rows.nth(0)).toHaveClass(/is-revealed/);
    await rows.nth(1).scrollIntoViewIfNeeded();
    const [, y] = await center(rows.nth(1).locator('td[data-label="Key"]'));
    await swipe(page, [300, y], [120, y]);
    await expect(rows.nth(1)).toHaveClass(/is-revealed/);
    await expect(rows.nth(0)).not.toHaveClass(/is-revealed/);
  });

  test('Actions button is the non-gesture path, Escape closes', async ({ page }) => {
    await page.goto('/admin/content/layers');
    const row = page.locator('tr.gs-swipe-row').first();
    const btn = row.locator('.gs-row-actions__toggle');
    await expect(btn).toHaveAccessibleName(/Actions for /);
    await btn.click();
    await expect(row).toHaveClass(/is-revealed/);
    expect(await page.evaluate(() => !!document.activeElement.closest('.gs-row-actions'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(row).not.toHaveClass(/is-revealed/);
    await expect(btn).toBeFocused();
  });

  test('a swipe does not also follow the link under the finger', async ({ page }) => {
    await page.goto('/admin/content/layers');
    const row = page.locator('tr.gs-swipe-row').first();
    const [x, y] = await center(row.locator('td.views-field-title a'));
    await swipe(page, [x + 40, y], [x - 120, y]);
    await page.waitForTimeout(400);
    expect(new URL(page.url()).pathname).toBe('/admin/content/layers');
  });
});

test.describe('pull to refresh', () => {
  test('pulling far enough at the top reloads the list', async ({ page }) => {
    await page.goto('/admin/content/layers');
    await expect(page.locator('.gs-main')).toHaveClass(/gs-pull-zone/);
    await page.evaluate(() => {
      window.__beforeRefresh = true;
    });
    await Promise.all([page.waitForEvent('load'), swipe(page, [200, 240], [205, 600], { steps: 20, duration: 400 })]);
    expect(await page.evaluate(() => window.__beforeRefresh)).toBeUndefined();
  });

  test('a short pull snaps back without reloading', async ({ page }) => {
    await page.goto('/admin/content/layers');
    await page.evaluate(() => {
      window.__stay = true;
    });
    await swipe(page, [200, 240], [200, 290]);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__stay)).toBe(true);
    await expect(page.locator('.gs-pull')).not.toHaveClass(/is-refreshing/);
  });

  test('not on edit forms; Refresh button on lists', async ({ page }) => {
    await page.goto('/node/1/edit');
    await expect(page.locator('.gs-main')).not.toHaveClass(/gs-pull-zone/);
    await expect(page.locator('.gs-refresh')).toHaveCount(0);
    await page.goto('/admin/content/layers');
    await expect(page.locator('.gs-refresh')).toHaveAccessibleName('Refresh list');
  });
});
