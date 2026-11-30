// gs_crm: every CRM form explains every field; lists and the attribution
// report work on phones; inbound forms work for visitors; CRM pages are private.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

const BUNDLES = ['gs_contact', 'gs_organization', 'gs_opportunity', 'gs_campaign', 'gs_touchpoint', 'gs_abm_list', 'gs_inbound_form'];

test.describe('crm admin', () => {
  for (const bundle of BUNDLES) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      if (bundle === 'gs_contact' || bundle === 'gs_inbound_form') {
        await page.locator('.gs-content form').screenshot({ path: `${SHOTS}/crm-${info.project.name}-${bundle}.png` });
      }
      expect(errors).toEqual([]);
    });
  }

  for (const path of ['contacts', 'organizations', 'opportunities', 'touchpoints', 'marketing']) {
    test(`list /admin/content/${path} renders and passes axe`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/admin/content/${path}`);
      await noHorizontalOverflow(page);
      expect(await axe(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('attribution report renders and passes axe', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/reports/gs-attribution');
    await expect(page.locator('h1')).toContainText('attribution');
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/crm-${info.project.name}-attribution.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('a visitor can sign up through an inbound form', async ({ page, browser }, info) => {
    const slug = `e2e-${info.project.name}-${Date.now()}`;
    await page.goto('/node/add/gs_inbound_form');
    await page.getByLabel('Title', { exact: true }).fill('E2E briefing');
    await page.locator('[data-drupal-selector="edit-field-machine-name-0-value"]').fill(slug);
    await page.locator('[data-drupal-selector="edit-field-consent-text-0-value"]').fill('Email me the briefing.');
    await page.locator('[data-drupal-selector="edit-submit"]').first().click();
    await page.waitForURL(/\/node\/\d+$/);

    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = await visitor.newPage();
    const errors = trackErrors(v);
    const res = await v.goto(`/go/${slug}?utm_source=e2e&utm_campaign=none`);
    expect(res.status()).toBe(200);
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    await v.getByLabel('Email', { exact: true }).fill(`${slug}@example-e2e.org`);
    await v.getByLabel('Email me the briefing.').check();
    await v.getByRole('button', { name: 'Send' }).click();
    await expect(v.getByText('Thanks!')).toBeVisible();
    await v.screenshot({ path: `${SHOTS}/crm-${info.project.name}-inbound-thanks.png`, fullPage: true });
    expect(errors).toEqual([]);
    expect([403, 404]).toContain((await v.goto('/admin/content/contacts')).status());
    await visitor.close();
  });
});
