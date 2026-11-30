// Field help and contextual prefills on Global Status edit forms (gs_core
// help catalog + EditorContext). Runs at 360px (mobile-360), 390px and desktop.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { axe, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

const cms = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ids = JSON.parse(execFileSync(path.join(cms, 'vendor/bin/drush'), ['php:eval', `
  $q = fn ($t, $b, $l) => (int) current(\\Drupal::entityQuery($t)->accessCheck(FALSE)->condition($t === 'node' ? 'type' : 'vid', $b)->condition($t === 'node' ? 'title' : 'name', $l)->range(0, 1)->execute());
  echo json_encode([
    'layer' => $q('node', 'gs_layer', 'NUCLEAR HISTORY'),
    'liveLayer' => $q('node', 'gs_layer', 'LIVE AIR TRAFFIC'),
    'source' => $q('node', 'gs_data_source', 'ADS-B aircraft (civil hubs)'),
    'pin' => $q('node', 'gs_pin', 'Trinity test site'),
    'simulator' => $q('node', 'gs_simulator', 'Bubonic plague'),
    'provider' => $q('node', 'gs_provider', 'UN Security Council'),
    'group' => $q('taxonomy_term', 'gs_layer_group', 'TRANSPORTATION'),
  ]);`], { cwd: cms, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));

const EDIT = {
  layer: `/node/${ids.liveLayer}/edit`,
  source: `/node/${ids.source}/edit`,
  pin: `/node/${ids.pin}/edit`,
  simulator: `/node/${ids.simulator}/edit`,
};

/** Field wrappers that are visible but have no help text. */
async function fieldsWithoutHelp(page) {
  return page.evaluate(() => {
    document.querySelectorAll('.gs-content form details').forEach((d) => { d.open = true; });
    const missing = [];
    document.querySelectorAll('.gs-content form [class*="field--name-"]').forEach((w) => {
      // Skip nested wrappers, hidden ones (#states) and value-only ones (langcode on a one-language site).
      if (w.parentElement.closest('[class*="field--name-"]') || !w.checkVisibility()
        || !w.querySelector('input:not([type="hidden"]), select, textarea')) {
        return;
      }
      const name = [...w.classList].find((c) => c.startsWith('field--name-'));
      const desc = w.querySelector('.description');
      if (!desc || desc.textContent.trim().length < 10) {
        missing.push(name);
      }
    });
    return missing;
  });
}

test.describe('field help', () => {
  test.beforeAll(() => {
    expect(Object.values(ids).every((id) => id > 0), JSON.stringify(ids)).toBe(true);
  });

  for (const [bundle, url] of Object.entries(EDIT)) {
    test(`every visible field on the ${bundle} edit form explains itself`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(url);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      await expect(page.locator('.gs-section .gs-section-help').first()).not.toBeEmpty();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      // Open the first "More" for the screenshot.
      const more = page.locator('.gs-more-toggle').first();
      await more.click();
      await expect(more).toHaveAttribute('aria-expanded', 'true');
      await page.locator('.gs-content form').screenshot({ path: `${SHOTS}/field-help-${info.project.name}-${bundle}.png` });
      expect(errors).toEqual([]);
    });
  }

  test('short help stays visible; More reveals details and an example', async ({ page, isMobile }) => {
    await page.goto(EDIT.layer);
    const wrap = page.locator('[data-drupal-selector="edit-field-min-tier-wrapper"]');
    const desc = wrap.locator('.description').first();
    await expect(desc).toContainText('lowest plan that can turn this layer on');
    const details = desc.locator('.gs-more');
    await expect(details).toBeHidden();
    const btn = desc.locator('.gs-more-toggle');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toHaveAccessibleName(/More about Minimum plan/);
    const box = await btn.boundingBox();
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(isMobile ? 44 : 24);
    await btn.click();
    await expect(details).toBeVisible();
    await expect(details).toContainText('Example: Free');
    await expect(btn).toHaveText(/Less/);
  });

  test('axe: edit forms with help open have no serious violations', async ({ page }) => {
    for (const url of Object.values(EDIT)) {
      await page.goto(url);
      await page.locator('.gs-more-toggle').first().click();
      // The sticky Save bar covers whatever scrolls under it; axe reports that
      // as "target partially obscured". Scan with the bar in flow instead.
      await page.addStyleTag({ content: '.gs-form-actions, .gs-sticky-actions { position: static !important; }' });
      expect(await axe(page), url).toEqual([]);
    }
  });
});

test.describe('contextual prefills', () => {
  test('“Add pin to this layer” starts the pin on that layer', async ({ page }, info) => {
    await page.goto(`/node/${ids.layer}/edit`);
    const link = page.getByRole('link', { name: 'Add pin to this layer' });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/node/add/gs_pin\\?layer=${ids.layer}$`));
    const note = page.locator('[data-gs-prefill]');
    await expect(note).toContainText('Layers from layer “NUCLEAR HISTORY”');
    await expect(page.locator('[name="field_layers[0][target_id]"]')).toHaveValue(`NUCLEAR HISTORY (${ids.layer})`);
    // The summary card under Layers says what the layer is.
    await expect(page.locator('[data-gs-ref="field_layers"] ~ .gs-refcard, [data-gs-ref="field_layers"] .gs-refcard').first()).toContainText('NUCLEAR HISTORY');
    await page.screenshot({ path: `${SHOTS}/field-help-${info.project.name}-prefill-pin.png`, fullPage: false });
    expect(await axe(page)).toEqual([]);
  });

  test('“Add layer from this source” fills source and credit', async ({ page }, info) => {
    await page.goto(`/node/${ids.source}/edit`);
    await page.getByRole('link', { name: 'Add layer from this source' }).click();
    await expect(page).toHaveURL(/\/node\/add\/gs_layer\?source=/);
    await expect(page.locator('[name="field_sources[0][target_id]"]')).toHaveValue(`ADS-B aircraft (civil hubs) (${ids.source})`);
    await expect(page.locator('[name="field_credit[0][value]"]')).toHaveValue(/adsb\.lol/);
    await expect(page.locator('[data-gs-prefill]')).toContainText('Credit line from its sources');
    const card = page.locator('.gs-refcard').filter({ hasText: 'ADS-B aircraft' });
    await expect(card).toContainText('Provider');
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/field-help-${info.project.name}-prefill-layer.png` });
  });

  test('“Add layer to this group” sets the group from a term', async ({ page }) => {
    await page.goto(`/taxonomy/term/${ids.group}/edit`);
    await page.getByRole('link', { name: 'Add layer to this group' }).click();
    await expect(page.locator('select[name="field_layer_group"]')).toHaveValue(String(ids.group));
  });

  test('picking a provider on a new data source fills its terms', async ({ page }, info) => {
    await page.goto('/node/add/gs_data_source');
    const provider = page.locator('[name="field_provider[0][target_id]"]');
    await provider.fill(`UN Security Council (${ids.provider})`);
    await provider.blur();
    const note = page.locator('[name="field_license_note[0][value]"]');
    await expect(note).toHaveValue('un-attribution');
    await expect(page.locator('.gs-filled-note').first()).toContainText('Filled in from UN Security Council');
    await expect(page.locator('.gs-refcard').filter({ hasText: 'UN Security Council' })).toContainText('Designator');
    await page.locator('.gs-refcard').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/field-help-${info.project.name}-provider-fill.png` });
  });

  test('poll settings show only for server-polled sources', async ({ page }) => {
    await page.goto('/node/add/gs_data_source');
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const cadence = page.locator('[data-drupal-selector="edit-field-cadence-seconds-wrapper"]');
    const mode = page.locator('select[name="field_access_mode"]');
    await mode.selectOption('client_direct');
    await expect(cadence).toBeHidden();
    await mode.selectOption('server_poll');
    await expect(cadence).toBeVisible();
    const secret = page.locator('[data-drupal-selector="edit-field-secret-ref-wrapper"]');
    await page.locator('select[name="field_auth"]').selectOption('none');
    await expect(secret).toBeHidden();
    await page.locator('select[name="field_auth"]').selectOption('key');
    await expect(secret).toBeVisible();
  });

  test('trial runs show only for simulators above Free', async ({ page }) => {
    await page.goto('/node/add/gs_simulator');
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const trial = page.locator('[data-drupal-selector="edit-field-trial-runs-wrapper"]');
    const tier = page.locator('select[name="field_min_tier"]');
    await tier.selectOption({ label: 'Free' });
    await expect(trial).toBeHidden();
    await tier.selectOption({ label: 'Member' });
    await expect(trial).toBeVisible();
    await expect(page.locator('[name="field_trial_runs[0][value]"]')).toHaveValue('1');
  });

  test('polling faster than every 5 minutes is refused', async ({ page }, info) => {
    await page.goto('/node/add/gs_data_source');
    await page.locator('[name="title[0][value]"]').fill('Cadence check');
    await page.locator('[name="field_machine_name[0][value]"]').fill(`poll-cadence-check-${info.project.name}`);
    await page.locator('select[name="field_access_mode"]').selectOption('server_poll');
    await page.locator('[name="field_cadence_seconds[0][value]"]').fill('60');
    await page.locator('.gs-form-actions [data-drupal-selector="edit-submit"]').click();
    await expect(page.locator('[data-drupal-selector="edit-field-cadence-seconds-wrapper"]')).toContainText('at least 300 seconds');
  });

  test('a new pin gets its region from its location, and the next one remembers the layer', async ({ page }, info) => {
    const key = `test-pin-${info.project.name}-${Date.now()}`;
    await page.goto(`/node/add/gs_pin?layer=${ids.layer}`);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await page.locator('[name="title[0][value]"]').fill('Albuquerque test pin');
    await page.locator('[name="field_machine_name[0][value]"]').fill(key);
    await page.locator('[name="field_geo[0][value][lat]"]').fill('35.0844');
    await page.locator('[name="field_geo[0][value][lon]"]').fill('-106.6504');
    await page.locator('.gs-form-actions [data-drupal-selector="edit-submit"]').click();
    await expect(page).toHaveURL(/\/node\/\d+$/);
    const nid = page.url().match(/\/node\/(\d+)$/)[1];
    await page.goto(`/node/${nid}/edit`);
    await expect(page.locator('[data-drupal-selector="edit-field-regions-wrapper"] input').first()).toHaveValue(/^United States \(\d+\)$/);
    // Last used: with no context, a new pin starts on the same layer.
    await page.goto('/node/add/gs_pin');
    await expect(page.locator('[name="field_layers[0][target_id]"]')).toHaveValue(`NUCLEAR HISTORY (${ids.layer})`);
    await expect(page.locator('[data-gs-prefill]')).toContainText('as on your last');
  });
});
