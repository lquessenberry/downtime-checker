// gs_app_data: the Nuke Simulator's back office. Weapon fields on the
// Simulators form, damage rings and presets on App data, and the settings
// page that holds the panel's name, look and labels. 360px, 390px, desktop.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

test.describe('app data (Nuke Simulator)', () => {
  for (const bundle of ['gs_blast_zone', 'gs_nuke_preset', 'gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_sim_place', 'gs_ticker_item', 'gs_alert_category', 'gs_idea', 'gs_station_link']) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      await page.locator('.gs-content form').screenshot({ path: `${SHOTS}/app-data-${info.project.name}-${bundle}.png` });
      expect(errors).toEqual([]);
    });
  }

  test('App data list shows the rings and presets', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/app-data');
    await expect(page.locator('h1')).toContainText('App data');
    await expect(page.getByText('Moderate blast damage (5 to 12 psi)', { exact: true }).first()).toBeVisible();
    await page.goto('/admin/content/app-data?type=gs_nuke_preset');
    await expect(page.getByText('1 megaton (hypothetical)', { exact: true }).first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-list.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('App data list filters to one simulator\'s stages', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/app-data?type=gs_sim_stage&title=Incubation');
    await expect(page.locator('td').getByText('Anthrax (inhalational)', { exact: true }).first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-stages.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('historical borders: free tier only, snapshots validated', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/config/content/historical-borders');
    await expect(page.locator('h1')).toContainText('Historical borders');
    await expect(page.locator('.gs-form-intro')).toContainText('free tier only');
    await expect(page.locator('.gs-form-intro')).toContainText('GNU GPL 3.0');
    await expect(page.getByLabel('Snapshots')).toHaveValue(/1914 \| Eve of World War I \| world_1914\.geojson/);
    await noHorizontalOverflow(page);
    await page.addStyleTag({ content: '.gs-form-actions, .gs-sticky-actions { position: static !important; }' });
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-historical-borders.png`, fullPage: true });
    await page.getByLabel('Year shown first').fill('1913');
    await page.locator('#edit-submit').click();
    await expect(page.getByText(/Pick one of the snapshot years/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('ticker settings: page, help and save', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/config/content/ticker');
    await expect(page.locator('h1')).toContainText('Ticker settings');
    await expect(page.locator('.gs-form-intro')).toBeVisible();
    await expect(page.getByLabel('Label', { exact: true })).toHaveValue('LIVE');
    await noHorizontalOverflow(page);
    await page.addStyleTag({ content: '.gs-form-actions, .gs-sticky-actions { position: static !important; }' });
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-ticker.png`, fullPage: true });
    await page.getByLabel('Label', { exact: true }).fill('OSINT');
    await page.locator('#edit-submit').click();
    await expect(page.getByText('Use plain words, not intelligence-agency jargon.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('a historic weapon shows yield, burst type and height with help', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/simulators?title=Little+Boy');
    await page.getByRole('link', { name: 'Little Boy', exact: true }).first().click();
    await page.getByRole('link', { name: 'Edit', exact: true }).first().click().catch(() => {});
    if (!/\/edit$/.test(page.url())) {
      await page.goto(page.url().replace(/\/?$/, '/edit'));
    }
    await expect(page.locator('[data-drupal-selector="edit-field-yield-kt-0-value"]')).toHaveValue(/^15(\.0+)?$/);
    await expect(page.locator('[data-drupal-selector="edit-field-burst-type"]')).toHaveValue('air');
    await expect(page.locator('[data-drupal-selector="edit-field-burst-altitude-m-0-value"]')).toHaveValue('580');
    expect(await fieldsWithoutHelp(page)).toEqual([]);
    await noHorizontalOverflow(page);
    await page.locator('.field--name-field-yield-kt').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-weapon.png` });
    expect(errors).toEqual([]);
  });

  test('a ring above 100% killed is refused with a plain message', async ({ page }) => {
    await page.goto('/node/add/gs_blast_zone');
    await page.getByLabel('Title', { exact: true }).fill('Test ring');
    await page.locator('[data-drupal-selector="edit-field-machine-name-0-value"]').fill('zone-test-150');
    await page.locator('[data-drupal-selector="edit-field-effect"]').selectOption('overpressure');
    await page.locator('[data-drupal-selector="edit-field-fatality-percent-0-value"]').evaluate((el) => { el.removeAttribute('max'); el.value = '150'; });
    await page.locator('[data-drupal-selector="edit-submit"]').first().click();
    await expect(page.getByText(/no greater than 100|must be lower than or equal to 100|100 or less/i).first()).toBeVisible();
  });

  test('settings: rename the Detonate button and save', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/config/content/nuke-simulator/classic');
    await expect(page.locator('h1')).toContainText('Nuke Simulator settings');
    await expect(page.locator('.gs-form-intro')).toBeVisible();
    await expect(page.getByLabel('Layer name')).toHaveValue('Nuke Simulator');
    await noHorizontalOverflow(page);
    await page.addStyleTag({ content: '.gs-form-actions, .gs-sticky-actions { position: static !important; }' });
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/app-data-${info.project.name}-settings.png`, fullPage: true });
    await page.locator('#edit-labels > summary').click();
    const detonate = page.getByLabel('Detonate button');
    await detonate.fill('Detonate');
    await page.locator('#edit-submit').click();
    await expect(page.getByText(/configuration options have been saved/i)).toBeVisible();
    await expect(page.getByLabel('Detonate button')).toHaveValue('Detonate');
    expect(errors).toEqual([]);
  });

  test('settings: OSINT wording is refused in labels', async ({ page }) => {
    await page.goto('/admin/config/content/nuke-simulator/classic');
    await page.locator('#edit-labels > summary').click();
    await page.getByLabel('Panel title').fill('OSINT nuke');
    await page.locator('#edit-submit').click();
    await expect(page.getByText(/not intelligence-agency jargon/).first()).toBeVisible();
  });
});
