// gs_admin shell: theme identity, landmarks, skip link, scheme toggle, a11y.
import { test, expect } from '@playwright/test';
import { trackErrors, axe, noHorizontalOverflow } from './helpers.mjs';

const PAGES = [
  ['/admin', 'Administration'],
  ['/admin/content', 'Content'],
  ['/admin/content/layers', 'Layers'],
  ['/admin/content/sources', 'Data sources'],
  ['/admin/content/pins', 'Pins'],
  ['/admin/content/simulators', 'Simulators'],
  ['/admin/content/media-grid', 'Media'],
  ['/admin/structure', 'Structure'],
  ['/admin/config', 'Configuration'],
  ['/admin/people', 'People'],
  ['/node/add', 'Add content'],
];

test.describe('shell', () => {
  test('uses gs_admin, never Gin or Claro', async ({ page }) => {
    await page.goto('/admin/content');
    const assets = await page.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet], script[src]')].map((n) => n.href || n.src).join('\n'));
    expect(assets).toMatch(/gs_admin|css_/);
    expect(assets).not.toMatch(/\/gin\/|\/claro\//);
    // With CSS aggregation the theme still identifies itself in the markup.
    await expect(page.locator('html.gs-admin')).toHaveCount(1);
    await expect(page.locator('header[role=banner].gs-topbar')).toBeVisible();
    await expect(page.locator('main.gs-main')).toBeVisible();
    await expect(page.locator('nav[aria-label="Administration"]')).toHaveCount(1);
  });

  for (const [url, title] of PAGES) {
    test(`renders ${url} without errors`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(url);
      await expect(page.locator('h1.gs-title')).toContainText(title);
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  // These used to 500 (sortable Link headers in gs_admin) or 403 (empty Search
  // menu block). field_ui / views_ui / menu_ui / help / config / search_api
  // are enabled with gs_admin_ux so a redeploy keeps the UIs.
  const ADMIN_UIS = [
    '/admin/reports/page-not-found',
    '/admin/reports/access-denied',
    '/admin/config/search',
    '/admin/structure/views',
    '/admin/structure/types',
    '/admin/structure/menu',
    '/admin/help',
    '/admin/config/development/configuration',
  ];
  for (const url of ADMIN_UIS) {
    test(`admin UI ${url} returns 200`, async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(url);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1.gs-title')).toBeVisible();
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  test('no empty help bar above the content', async ({ page }) => {
    for (const url of ['/admin/content', '/admin/content/layers', '/admin/content/app-data', '/admin/config/content/layer-panel', '/admin/structure/taxonomy']) {
      await page.goto(url);
      const bars = page.locator('.gs-help');
      const n = await bars.count();
      for (let i = 0; i < n; i++) {
        expect((await bars.nth(i).innerText()).trim(), `${url}: .gs-help is empty`).not.toBe('');
      }
    }
  });

  test('skip link moves focus to main content', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard-only check runs on desktop');
    await page.goto('/admin/content');
    await page.keyboard.press('Tab');
    const skip = page.locator('.gs-skip');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('color scheme toggle cycles system → dark → light and persists', async ({ page }) => {
    await page.goto('/admin/content');
    const html = page.locator('html');
    const btn = page.locator('[data-gs-scheme-toggle]');
    await expect(html).not.toHaveAttribute('data-gs-scheme', /.+/);
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await btn.click();
    await expect(html).toHaveAttribute('data-gs-scheme', 'dark');
    expect(await bg()).toBe('rgb(4, 7, 13)');
    await btn.click();
    await expect(html).toHaveAttribute('data-gs-scheme', 'light');
    expect(await bg()).toBe('rgb(243, 248, 250)');
    await page.reload();
    await expect(html).toHaveAttribute('data-gs-scheme', 'light');
    await expect(page.locator('[data-gs-scheme-label]')).toHaveText('Light');
    await btn.click();
    await expect(html).not.toHaveAttribute('data-gs-scheme', /.+/);
  });

  test('follows prefers-color-scheme when not pinned', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/admin/content');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(243, 248, 250)');
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(4, 7, 13)');
  });

  for (const scheme of ['dark', 'light']) {
    for (const url of ['/admin/content/layers', '/node/1/edit', '/admin/content/media-grid', '/admin/config']) {
      test(`axe WCAG A/AA (${scheme}) ${url}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(url);
        const violations = await axe(page);
        expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
      });
    }
  }
});
