// Visual smoke: key screens at desktop and mobile, saved for review.
import { test, expect } from '@playwright/test';
import { SHOTS, trackErrors, noHorizontalOverflow } from './helpers.mjs';

const SCREENS = [
  { name: 'dashboard', url: '/admin' },
  { name: 'content-overview', url: '/admin/content' },
  { name: 'layers-list', url: '/admin/content/layers' },
  { name: 'data-sources-list', url: '/admin/content/sources' },
  { name: 'pins-list', url: '/admin/content/pins' },
  { name: 'simulators-list', url: '/admin/content/simulators' },
  { name: 'node-edit', url: '/node/1/edit' },
  { name: 'add-content', url: '/node/add' },
  { name: 'media-grid', url: '/admin/content/media-grid' },
  { name: 'config', url: '/admin/config' },
  { name: 'tabledrag-taxonomy', url: '/admin/structure/taxonomy/manage/gs_layer_group/overview' },
];

for (const s of SCREENS) {
  test(`screen: ${s.name}`, async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto(s.url);
    await expect(page.locator('.gs-topbar')).toBeVisible();
    await noHorizontalOverflow(page);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${s.name}.png` });
    expect(errors).toEqual([]);
  });
}

test('screen: light scheme layers list', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/admin/content/layers');
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-layers-list-light.png` });
});

test('screen: messages', async ({ page }, info) => {
  // Saving a node produces a status message (back on an admin list).
  await page.goto('/node/1/edit?destination=/admin/content/layers');
  await page.locator('.gs-sticky-actions [data-drupal-selector="edit-submit"]').click();
  await expect(page.locator('.gs-msg--status')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-message.png` });
  await page.locator('.gs-msg__dismiss').first().click();
  await expect(page.locator('.gs-msg--status')).toHaveCount(0);
});

test('screen: modal dialog', async ({ page, isMobile }, info) => {
  await page.goto('/admin/content/layers');
  const row = page.locator('tbody tr').first();
  if (isMobile) {
    await row.locator('.gs-row-actions__toggle').click();
    await row.locator('.gs-row-actions a[href*="/delete"]').click();
  } else {
    await row.locator('.dropbutton-toggle button').click();
    await row.locator('.secondary-action a[href*="/delete"]').click();
  }
  await expect(page.locator('.ui-dialog')).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-dialog.png` });
});

test('screen: media library dialog', async ({ page }, info) => {
  await page.goto('/node/1/edit');
  await page.locator('.js-media-library-open-button').first().click();
  await expect(page.locator('.media-library-widget-modal .js-media-library-item').first()).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-media-library.png` });
});

test('screen: drawer open and row actions revealed', async ({ page, isMobile }, info) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/admin/content/layers');
  await page.locator('tr.gs-swipe-row').first().locator('.gs-row-actions__toggle').click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-row-actions.png` });
  await page.locator('[data-gs-drawer-toggle]').click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-drawer.png` });
});
