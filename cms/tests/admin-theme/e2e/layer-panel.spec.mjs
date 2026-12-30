// gs_app_data layer panel: live/static, counts and cadence on the layer form,
// the Layer panel settings page, the group form's panel fields, and the bulk
// "move to a group / change live, counts, order" action on the Layers list.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

const groupCell = (page) => page.locator('td.views-field-field-layer-group').first();

test.describe('layer panel', () => {
  test('settings page: counts, tallies and the update schedule', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/config/content/layer-panel');
    await expect(page.locator('h1')).toContainText('Layer panel settings');
    await expect(page.locator('.gs-form-intro')).toBeVisible();
    await expect(page.locator('input[name="rows[0][key]"]')).toHaveValue('aircraft');
    await expect(page.locator('input[name="rows[0][seconds]"]')).toHaveValue('180');
    await noHorizontalOverflow(page);
    // The sticky save bar overlaps whichever field sits at the bottom of a phone
    // screen; axe counts that as a small target. Same approach as field-help.spec.
    await page.addStyleTag({ content: '.gs-form-actions, .gs-sticky-actions { position: static !important; }' });
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/layer-panel-${info.project.name}-settings.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('settings: pins near me distances, first distance must be offered', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/config/content/layer-panel');
    await expect(page.getByLabel('Distances offered (miles)')).toHaveValue('10, 25, 50, 100, 250');
    await expect(page.getByLabel('Distance selected first (miles)')).toHaveValue('50');
    await expect(page.getByLabel('Most pins listed')).toHaveValue('10');
    await page.locator('details').filter({ hasText: 'Pins near me' }).first().screenshot({ path: `${SHOTS}/layer-panel-${info.project.name}-pin-radius.png` });
    await page.getByLabel('Distance selected first (miles)').fill('40');
    await page.locator('#edit-submit').click();
    await expect(page.getByText('Pick one of the distances offered: 10, 25, 50, 100, 250.')).toBeVisible();
    await page.getByLabel('Distances offered (miles)').fill('10, far');
    await page.locator('#edit-submit').click();
    await expect(page.getByText('List one to eight whole numbers of miles, separated by commas.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('group order: Move buttons name "SIMULATORS & GAMES" without escaping', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/admin/structure/taxonomy/manage/gs_layer_group/overview');
    const up = page.locator('.gs-move__btn--up .visually-hidden');
    await expect(up.first()).toBeAttached();
    const names = await up.allTextContents();
    expect(names.some((t) => t === 'Move SIMULATORS & GAMES up')).toBe(true);
    expect(names.filter((t) => /&amp;|&#0?39;|&quot;/.test(t))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('settings: an unknown layer key in the schedule is refused', async ({ page }) => {
    await page.goto('/admin/config/content/layer-panel');
    await page.locator('input[name="rows[2][layers]"]').fill('inetusa, no-such-layer');
    await page.locator('#edit-submit').click();
    await expect(page.getByText('there is no layer with the key "no-such-layer"')).toBeVisible();
  });

  test('settings: add a schedule row and save', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'changes shared settings; run once');
    await page.goto('/admin/config/content/layer-panel');
    const rows = await page.locator('input[name$="[key]"]').count();
    const last = rows - 1;
    await page.locator(`input[name="rows[${last}][key]"]`).fill('test-feed');
    await page.locator(`input[name="rows[${last}][label]"]`).fill('Test feed');
    await page.locator(`input[name="rows[${last}][seconds]"]`).fill('600');
    await page.locator('#edit-submit').click();
    await expect(page.getByText(/configuration options have been saved/i)).toBeVisible();
    await expect(page.locator(`input[name="rows[${last}][key]"]`)).toHaveValue('test-feed');
    await page.locator(`input[name="rows[${last}][key]"]`).fill('');
    await page.locator(`input[name="rows[${last}][label]"]`).fill('');
    await page.locator(`input[name="rows[${last}][seconds]"]`).fill('');
    await page.locator('#edit-submit').click();
    await expect(page.locator(`input[name="rows[${last}][key]"]`)).toHaveValue('');
  });

  test('layer form: live/static, cadence and count fields have help', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/layers?title=LIVE+AIR+TRAFFIC');
    await page.getByRole('link', { name: 'LIVE AIR TRAFFIC', exact: true }).first().click();
    if (!/\/edit$/.test(page.url())) {
      await page.goto(page.url().replace(/\/?$/, '/edit'));
    }
    await expect(page.locator('[data-drupal-selector="edit-field-data-mode"]')).toHaveValue('live');
    await expect(page.locator('[data-drupal-selector="edit-field-update-cadence-0-value"]')).toHaveValue('180');
    await expect(page.locator('[data-drupal-selector="edit-field-count-when-off-value"]')).toBeChecked();
    expect(await fieldsWithoutHelp(page)).toEqual([]);
    await noHorizontalOverflow(page);
    await page.locator('.field--name-field-data-mode').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/layer-panel-${info.project.name}-layer.png` });
    expect(errors).toEqual([]);
  });

  test('group form: open by default and pin card fields', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/structure/taxonomy/manage/gs_layer_group/overview');
    await page.getByRole('link', { name: 'SIMULATORS & GAMES', exact: true }).first().click();
    if (!/\/edit$/.test(page.url())) {
      await page.goto(page.url().replace(/\/?$/, '/edit'));
    }
    await expect(page.locator('[data-drupal-selector="edit-field-group-expanded-value"]')).toBeVisible();
    await expect(page.locator('[data-drupal-selector="edit-field-card-fields-distance"]')).toBeVisible();
    expect(await fieldsWithoutHelp(page)).toEqual([]);
    await noHorizontalOverflow(page);
    await page.screenshot({ path: `${SHOTS}/layer-panel-${info.project.name}-group.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('bulk: move a layer to another group and back', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'one run is enough; the list is the same on phones');
    const errors = trackErrors(page);
    const list = '/admin/content/layers?title=GLOBAL+HUNGER';
    await page.goto(list);
    const before = (await groupCell(page).innerText()).trim();
    const move = async (label) => {
      await page.goto(list);
      await page.locator('input[name^="node_bulk_form"]').first().check();
      await page.locator('select[name="action"]').selectOption('gs_app_data_bulk_edit_layers');
      await page.locator('.views-form [data-drupal-selector="edit-submit"]').first().click();
      await expect(page).toHaveURL(/\/admin\/content\/layers\/bulk-edit/);
      await expect(page.locator('h1')).toContainText('Change several layers');
      await page.locator('[data-drupal-selector="edit-group"]').selectOption({ label });
      await page.locator('[data-drupal-selector="edit-submit"]').click();
      await expect(page.getByText('Updated 1 layer.')).toBeVisible();
    };
    await move('POWER & COMMUNICATIONS');
    await page.goto(list);
    await expect(groupCell(page)).toContainText('POWER & COMMUNICATIONS');
    await move(before);
    await page.goto(list);
    await expect(groupCell(page)).toContainText(before);
    expect(errors).toEqual([]);
  });

  test('bulk form with nothing chosen points back to the list', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/layers/bulk-edit');
    await expect(page.locator('.gs-form-intro')).toContainText('No layers chosen');
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
});
