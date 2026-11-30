// gs_billing: every billing form explains every field; lists, revenue report
// and settings work on phones; visitors can see /pricing and sign up (test mode).
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

const BUNDLES = ['gs_plan', 'gs_subscription', 'gs_invoice', 'gs_payment', 'gs_coupon'];

test.describe('billing admin', () => {
  for (const bundle of BUNDLES) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  for (const path of ['/admin/content/subscriptions', '/admin/content/invoices', '/admin/content/plans', '/admin/reports/gs-revenue', '/admin/config/services/gs-billing']) {
    test(`${path} renders and passes axe`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(path);
      await noHorizontalOverflow(page);
      expect(await axe(page)).toEqual([]);
      if (path.includes('revenue')) {
        await page.screenshot({ path: `${SHOTS}/billing-${info.project.name}-revenue.png`, fullPage: true });
      }
      expect(errors).toEqual([]);
    });
  }

  test('a visitor picks a plan on /pricing and subscribes in test mode', async ({ page, browser }, info) => {
    const slug = `e2e-${info.project.name}-${Date.now()}`;
    await page.goto('/node/add/gs_plan');
    await page.getByLabel('Title', { exact: true }).fill(`E2E plan ${info.project.name}`);
    await page.locator('[data-drupal-selector="edit-field-machine-name-0-value"]').fill(slug);
    await page.locator('[data-drupal-selector="edit-field-price-cents-0-value"]').fill('900');
    await page.locator('[data-drupal-selector="edit-field-features-0-value"]').fill('All layers\nUnlimited simulator runs');
    await page.locator('[data-drupal-selector="edit-field-min-tier"]').selectOption({ label: 'Member' });
    await page.locator('[data-drupal-selector="edit-submit"]').first().click();
    await page.waitForURL(/\/node\/\d+$/);

    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = await visitor.newPage();
    const errors = trackErrors(v);
    expect((await v.goto('/pricing')).status()).toBe(200);
    await expect(v.getByText('Test mode:').first()).toBeVisible();
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    await v.screenshot({ path: `${SHOTS}/billing-${info.project.name}-pricing.png`, fullPage: true });
    await v.getByRole('link', { name: `Choose E2E plan ${info.project.name}` }).click();
    await expect(v).toHaveURL(new RegExp(`/subscribe/${slug}`));
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    await v.getByLabel('Email', { exact: true }).fill(`${slug}@example-e2e.org`);
    await v.getByRole('button', { name: 'Subscribe' }).click();
    await expect(v.getByText('You are subscribed. Thank you!')).toBeVisible();
    expect(errors).toEqual([]);
    expect([403, 404]).toContain((await v.goto('/admin/content/subscriptions')).status());
    await visitor.close();
  });
});
