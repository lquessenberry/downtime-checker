// gs_marketing: forms explain every field; calendar, landing list and the
// funnel dashboard work on phones; a landing page is accessible to visitors.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

test.describe('marketing admin', () => {
  for (const bundle of ['gs_landing_page', 'gs_content_item']) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  for (const path of ['/admin/content/calendar', '/admin/content/landing-pages', '/admin/reports/gs-marketing']) {
    test(`${path} renders and passes axe`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(path);
      await noHorizontalOverflow(page);
      expect(await axe(page)).toEqual([]);
      if (path.includes('reports')) {
        await page.screenshot({ path: `${SHOTS}/marketing-${info.project.name}-dashboard.png`, fullPage: true });
      }
      expect(errors).toEqual([]);
    });
  }

  test('a landing page made in the admin is public, accessible and in the sitemap', async ({ page, browser }, info) => {
    const slug = `e2e-${info.project.name}-${Date.now()}`;
    await page.goto('/node/add/gs_landing_page');
    await page.getByLabel('Title', { exact: true }).fill(`E2E landing ${info.project.name}`);
    await page.locator('[data-drupal-selector="edit-field-machine-name-0-value"]').fill(slug);
    await page.locator('[data-drupal-selector="edit-field-headline-0-value"]').fill('See every outage near you, live');
    await page.locator('[data-drupal-selector="edit-field-body-md-0-value"]').fill('Power, weather and traffic on one map.');
    await page.locator('[data-drupal-selector="edit-field-cta-label-0-value"]').fill('See plans');
    await page.locator('[data-drupal-selector="edit-field-url-0-uri"]').fill('/pricing');
    await page.locator('[data-drupal-selector="edit-field-seo-description-0-value"]').fill('Outages on one live map.');
    await page.locator('[data-drupal-selector="edit-submit"]').first().click();
    await page.waitForURL(/\/node\/\d+$/);

    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = await visitor.newPage();
    const errors = trackErrors(v);
    expect((await v.goto(`/l/${slug}`)).status()).toBe(200);
    await expect(v.locator('h1')).toContainText('See every outage near you, live');
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    await v.screenshot({ path: `${SHOTS}/marketing-${info.project.name}-landing.png`, fullPage: true });
    await v.getByRole('link', { name: 'See plans' }).click();
    await expect(v).toHaveURL(/\/pricing$/);
    const sm = await v.request.get('/sitemap.xml');
    expect(sm.status()).toBe(200);
    expect(await sm.text()).toContain(`/l/${slug}</loc>`);
    expect(errors).toEqual([]);
    await visitor.close();
  });
});
