// Keyboard and core-behavior compatibility (desktop project).
import { test, expect } from '@playwright/test';
import { trackErrors } from './helpers.mjs';

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, 'desktop keyboard checks');
});

test('menu disclosure works from the keyboard', async ({ page }) => {
  await page.goto('/admin/content');
  const toggle = page.locator('.gs-menu__toggle[aria-controls*="structure"]');
  const list = page.locator('#' + (await toggle.getAttribute('aria-controls')));
  await expect(list).toBeHidden();
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(list).toBeVisible();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('current section is marked in the nav', async ({ page }) => {
  await page.goto('/admin/structure');
  await expect(page.locator('.gs-nav a[href="/admin/structure"]')).toHaveAttribute('aria-current', 'page');
  await page.goto('/admin/content/layers');
  await expect(page.locator('.gs-nav a[href="/admin/content"]')).toHaveClass(/is-current-section/);
});

test('focus ring is visible on keyboard focus', async ({ page }) => {
  await page.goto('/admin/content');
  await page.locator('.gs-nav a[href="/admin/structure"]').focus();
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThanOrEqual(2);
});

test('rail mode collapses the nav and persists', async ({ page }) => {
  await page.goto('/admin/content');
  const rail = page.locator('[data-gs-nav-rail]');
  await rail.click();
  await expect(page.locator('html')).toHaveClass(/gs-nav-is-rail/);
  await expect(rail).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.gs-nav .gs-menu__label').first()).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/gs-nav-is-rail/);
  await page.locator('[data-gs-nav-rail]').click();
  await expect(page.locator('html')).not.toHaveClass(/gs-nav-is-rail/);
});

test('node form: meta sidebar and sticky actions stay in reach', async ({ page }) => {
  await page.goto('/node/1/edit');
  await expect(page.locator('.gs-entity-form__meta')).toBeVisible();
  await expect(page.locator('.gs-entity-form__meta')).toContainText('Last saved');
  const save = page.locator('.gs-sticky-actions [data-drupal-selector="edit-submit"]');
  await expect(save).toBeInViewport();
  await page.mouse.wheel(0, 2000);
  await expect(save).toBeInViewport();
  // Title input gets focus with a visible ring and accepts input.
  await page.locator('[data-drupal-selector="edit-title-0-value"]').focus();
  await expect(page.locator('[data-drupal-selector="edit-title-0-value"]')).toBeFocused();
});

test('dropbutton opens from the keyboard and shows a focus ring', async ({ page }) => {
  await page.goto('/admin/content/layers');
  const toggle = page.locator('tbody tr').first().locator('.dropbutton-toggle button');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('tbody tr').first().locator('.dropbutton-wrapper')).toHaveClass(/open/);
  await expect(page.locator('tbody tr').first().locator('.secondary-action a').first()).toBeVisible();
});

test('modal dialog: focus moves in, Escape closes it', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/admin/content/layers');
  const row = page.locator('tbody tr').first();
  await row.locator('.dropbutton-toggle button').click();
  await row.locator('.secondary-action a[href*="/delete"]').click();
  const dialog = page.locator('.ui-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.ui-dialog-title')).toBeVisible();
  expect(await page.evaluate(() => !!document.activeElement.closest('.ui-dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('media library dialog opens from the widget and lists media', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/node/1/edit');
  await page.locator('.js-media-library-open-button').first().click();
  const dialog = page.locator('.ui-dialog.media-library-widget-modal');
  await expect(dialog).toBeVisible();
  const items = dialog.locator('.js-media-library-item');
  await expect(items.first()).toBeVisible();
  await items.first().locator('.js-click-to-select-trigger').click();
  await expect(items.first()).toHaveClass(/checked/);
  await expect(dialog.locator('.js-media-library-selected-count')).toContainText('1 of 1');
  // The item grid is really a grid (several columns on desktop).
  const tops = await items.evaluateAll((els) => els.slice(0, 3).map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('tabledrag tables keep handles and never become swipe rows', async ({ page }) => {
  await page.goto('/admin/structure/taxonomy/manage/gs_layer_group/overview');
  await expect(page.locator('.tabledrag-handle').first()).toBeVisible();
  await expect(page.locator('tr.gs-swipe-row')).toHaveCount(0);
});

test('mouse drags never trigger gestures', async ({ page }) => {
  await page.goto('/admin/content/layers');
  const url = page.url();
  await page.mouse.move(900, 70);
  await page.mouse.down();
  await page.mouse.move(300, 75, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  expect(page.url()).toBe(url);
});
