// gs_wiring: every add form explains every field, the Wiring list works on
// phones, and the cadence limit is enforced in the form. 360px, 390px, desktop.
import { test, expect } from '@playwright/test';
import { axe, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

const BUNDLES = ['gs_endpoint', 'gs_job', 'gs_stream', 'gs_playlist', 'gs_basemap', 'gs_feature_flag',
  'gs_ui_string', 'gs_grid_target', 'gs_resource', 'gs_feed'];

async function fieldsWithoutHelp(page) {
  return page.evaluate(() => {
    document.querySelectorAll('.gs-content form details').forEach((d) => { d.open = true; });
    const missing = [];
    document.querySelectorAll('.gs-content form [class*="field--name-"]').forEach((w) => {
      if (w.parentElement.closest('[class*="field--name-"]') || !w.checkVisibility()
        || !w.querySelector('input:not([type="hidden"]), select, textarea')) {
        return;
      }
      const desc = w.querySelector('.description');
      if (!desc || desc.textContent.trim().length < 10) {
        missing.push([...w.classList].find((c) => c.startsWith('field--name-')));
      }
    });
    return missing;
  });
}

test.describe('wiring', () => {
  for (const bundle of BUNDLES) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      if (bundle === 'gs_job' || bundle === 'gs_basemap') {
        await page.locator('.gs-content form').screenshot({ path: `${SHOTS}/wiring-${info.project.name}-${bundle}.png` });
      }
      expect(errors).toEqual([]);
    });
  }

  test('Wiring list: filters by type and stays usable on a phone', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/wiring?type=gs_job');
    await expect(page.locator('h1')).toContainText('Wiring');
    await expect(page.getByText('Poller: aircraft', { exact: true }).first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/wiring-${info.project.name}-list.png` });
    expect(errors).toEqual([]);
  });

  test('a poller job faster than 5 minutes is refused with a plain message', async ({ page }) => {
    await page.goto('/node/add/gs_job');
    await page.getByLabel('Title', { exact: true }).fill('Test fast job');
    await page.locator('[data-drupal-selector="edit-field-machine-name-0-value"]').fill('poll-fast-test');
    await page.locator('[data-drupal-selector="edit-field-job-kind"]').selectOption('poller');
    await page.locator('[data-drupal-selector="edit-field-cadence-seconds-0-value"]').fill('60');
    await page.locator('[data-drupal-selector="edit-submit"]').first().click();
    await expect(page.getByText(/at least 300 seconds/).first()).toBeVisible();
  });
});
