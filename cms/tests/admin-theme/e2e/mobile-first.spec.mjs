// Mobile-first forms and lists: runs at 360x780 (mobile-360), 390x844
// (mobile) with touch, and 1440x900 (desktop).
import { test, expect } from '@playwright/test';
import { axe, noHorizontalOverflow, swipe, center, trackErrors, SHOTS } from './helpers.mjs';

const LIST = '/admin/content/layers';
const FORM = '/node/add/gs_layer';

/** Touch-and-hold through CDP (Chrome turns it into pointer events). */
async function hold(page, [x, y], ms = 700) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await page.waitForTimeout(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

const rect = (loc) => loc.evaluate((e) => {
  const r = e.getBoundingClientRect();
  return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height };
});

test.describe('lists', () => {
  test('swiped card is not clipped: cells stay inside, left of a fixed-width tray', async ({ page, isMobile }, info) => {
    test.skip(!isMobile, 'cards are the phone layout');
    const errors = trackErrors(page);
    await page.goto(LIST);
    const row = page.locator('tr.gs-swipe-row').first();
    const [, y] = await center(row.locator('td.views-field-title'));
    const vw = page.viewportSize().width;
    await swipe(page, [vw - 40, y], [vw - 200, y + 3]);
    await expect(row).toHaveClass(/is-revealed/);
    await page.waitForTimeout(300);
    const card = await rect(row);
    const tray = await rect(row.locator('td.gs-row-actions'));
    expect(Math.round(tray.w)).toBe(120); // 7.5rem
    expect(tray.r).toBeLessThanOrEqual(card.r + 1);
    const cells = row.locator(':scope > td:not(.gs-row-actions)');
    for (let i = 0; i < (await cells.count()); i += 1) {
      const c = await rect(cells.nth(i));
      if (!c.w) continue;
      expect(c.l, `cell ${i} left edge`).toBeGreaterThanOrEqual(card.l - 1);
      expect(c.r, `cell ${i} must end left of the tray`).toBeLessThanOrEqual(tray.l + 1);
      // No text overflows its cell (nothing is cut off).
      expect(await cells.nth(i).evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `cell ${i} overflow`).toBe(true);
    }
    // Checkbox still visible and tappable.
    const box = row.locator('td input[type="checkbox"]').first();
    await expect(box).toBeVisible();
    const b = await rect(box);
    expect(b.l).toBeGreaterThanOrEqual(card.l);
    // Delete is set apart (last, alarm colour, separated by a divider).
    const del = await rect(row.locator('.gs-row-actions a[href*="/delete"]'));
    const others = row.locator('.gs-row-actions .dropbutton a:not([href*="/delete"])');
    let lowest = 0;
    for (let i = 0; i < (await others.count()); i += 1) {
      lowest = Math.max(lowest, (await rect(others.nth(i))).b);
    }
    expect(del.t - lowest, 'Delete sits apart, below the other actions').toBeGreaterThan(12);
    expect(await row.locator('.gs-row-actions a[href*="/delete"]').evaluate((e) => getComputedStyle(e).color)).not.toBe(
      await others.first().evaluate((e) => getComputedStyle(e).color),
    );
    await expect(row.locator('.gs-row-actions .dropbutton-toggle')).toBeHidden();
    await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-row-open.png` });
    expect(errors).toEqual([]);
  });

  test('filters: one search field, a Filters sheet and removable chips', async ({ page, isMobile }, info) => {
    test.skip(!isMobile, 'desktop shows filters inline (next test)');
    await page.goto(`${LIST}?status=1`);
    const form = page.locator('form.views-exposed-form');
    await expect(form.locator('input[type="search"]')).toBeVisible();
    await expect(form.locator('input[type="search"]')).toHaveAttribute('enterkeyhint', 'search');
    await expect(form.locator('select[name="status"]')).toBeHidden();
    const toggle = form.locator('.gs-filters__toggle');
    await expect(toggle.locator('.gs-badge')).toContainText('1');
    const chip = form.locator('.gs-chip');
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveAccessibleName(/Remove filter .*Published/i);
    await toggle.click();
    const sheet = page.locator('dialog.gs-sheet--filters');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('select[name="status"]')).toBeFocused();
    await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-filters.png` });
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(toggle).toBeFocused();
    await Promise.all([page.waitForURL((u) => !u.searchParams.get('status') || u.searchParams.get('status') === 'All'), chip.click()]);
    await expect(form.locator('.gs-chip')).toHaveCount(0);
    await noHorizontalOverflow(page);
  });

  test('desktop: filters stay inline', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop only');
    await page.goto(LIST);
    await expect(page.locator('.views-exposed-form select[name="status"]')).toBeVisible();
    await expect(page.locator('.gs-filters__toggle')).toBeHidden();
  });

  test('bulk bar appears on selection (long-press too), with count and action sheet', async ({ page, isMobile }, info) => {
    await page.goto(LIST);
    const bar = page.locator('.gs-bulkbar');
    await expect(bar).toBeHidden();
    const rows = page.locator('tbody tr');
    if (isMobile) {
      const [x, y] = await center(rows.first().locator('td[data-label]').nth(1));
      await hold(page, [x, y]);
      // The release after a long-press swallows clicks for ~450ms.
      await page.waitForTimeout(500);
    } else {
      await rows.first().locator('td input[type="checkbox"]').check();
    }
    await expect(rows.first().locator('td input[type="checkbox"]')).toBeChecked();
    await expect(bar).toBeVisible();
    await expect(bar.locator('.gs-bulkbar__count')).toHaveText('1 selected');
    await rows.nth(1).locator('td input[type="checkbox"]').check();
    await expect(bar.locator('.gs-bulkbar__count')).toHaveText('2 selected');
    if (isMobile) {
      const b = await rect(bar);
      expect(Math.round(b.b)).toBe(page.viewportSize().height);
      await bar.locator('.gs-bulkbar__pick').click();
      const sheet = page.locator('dialog.gs-sheet--actions');
      await expect(sheet).toBeVisible();
      const items = sheet.locator('.gs-picklist__item');
      await expect(items.last()).toHaveClass(/is-danger/);
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-bulk-sheet.png` });
      await sheet.getByLabel(/^Publish content$/).click();
      await expect(sheet).toBeHidden();
      await expect(bar.locator('.gs-bulkbar__pick')).toHaveText('Publish content');
      expect(await page.locator('select[name="action"]').inputValue()).toMatch(/publish/);
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-bulk.png` });
    } else {
      await expect(bar.locator('select[name="action"]')).toBeVisible();
    }
    await bar.locator('.gs-bulkbar__clear').click();
    await expect(bar).toBeHidden();
  });

  test('tabs: fade edge while overflowing and the active tab is in view', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tabs fit on desktop');
    await page.goto('/admin/content/simulators');
    const tabs = page.locator('.gs-tabs').first();
    await expect(tabs).toHaveAttribute('data-overflow', /start|both/);
    const active = tabs.locator('[aria-current="page"], .is-active > a').first();
    const a = await rect(active);
    const l = await rect(tabs.locator('.gs-tabs__list'));
    expect(a.l).toBeGreaterThanOrEqual(l.l - 1);
    expect(a.r).toBeLessThanOrEqual(l.r + 1);
    expect(await tabs.locator('.gs-tabs__list').evaluate((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage)).toContain('gradient');
  });

  test('tabledrag: 48px handles and Move up/down buttons', async ({ page, isMobile }, info) => {
    await page.goto('/admin/structure/taxonomy/manage/gs_layer_group/overview');
    const names = () => page.locator('table#taxonomy tbody tr td:first-child a:not(.tabledrag-handle)').allTextContents();
    const before = await names();
    const handle = page.locator('a.tabledrag-handle').first();
    if (isMobile) {
      expect(Math.round((await rect(handle)).h)).toBeGreaterThanOrEqual(48);
    }
    const down = page.locator('tbody tr').first().locator('.gs-move__btn--down');
    await expect(down).toHaveAccessibleName(`Move ${before[0]} down`);
    if (isMobile) {
      expect(Math.round((await rect(down)).h)).toBeGreaterThanOrEqual(48);
    }
    await down.click();
    const after = await names();
    expect(after[0]).toBe(before[1]);
    expect(after[1]).toBe(before[0]);
    await expect(page.locator('.tabledrag-changed-warning')).toBeVisible();
    if (isMobile) {
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-tabledrag.png` });
    }
  });
});

test.describe('forms', () => {
  test('entity form: one column, 48px fields, 16px text, labels above, sections, sticky actions', async ({ page, isMobile }, info) => {
    const errors = trackErrors(page);
    await page.goto(FORM);
    const title = page.locator('[name="title[0][value]"]');
    const t = await rect(title);
    const fs = await title.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    if (isMobile) {
      expect(t.h).toBeGreaterThanOrEqual(48);
      expect(fs).toBeGreaterThanOrEqual(16);
      const vw = page.viewportSize().width;
      expect(t.w).toBeGreaterThan(vw - 80);
      // Meta (publishing details) sits below the content.
      const main = await rect(page.locator('.gs-entity-form__main'));
      const meta = await rect(page.locator('.gs-entity-form__meta'));
      expect(meta.t).toBeGreaterThanOrEqual(main.b - 1);
    } else {
      const main = await rect(page.locator('.gs-entity-form__main'));
      const meta = await rect(page.locator('.gs-entity-form__meta'));
      expect(meta.l).toBeGreaterThan(main.r - 1);
    }
    // Label above its field.
    const label = await rect(page.locator('label[for="edit-title-0-value"]'));
    expect(label.b).toBeLessThanOrEqual(t.t + 1);
    // Sections + jump nav.
    await expect(page.locator('details[data-gs-section]')).toHaveCount(4);
    await expect(page.locator('details[data-gs-section] > summary')).toHaveText([/Basics/i, /Source/i, /Display/i, /Access/i]);
    await expect(page.locator('.gs-steps__link')).toHaveCount(4);
    await expect(page.locator('details[data-gs-section="basics"] [name="title[0][value]"]')).toHaveCount(1);
    await expect(page.locator('details[data-gs-section="access"] [name="field_status"]')).toHaveCount(1);
    // Keyboard and autofill hints.
    await expect(page.locator('[name="field_machine_name[0][value]"]')).toHaveAttribute('autocapitalize', 'none');
    await expect(page.locator('[name="field_machine_name[0][value]"]')).toHaveAttribute('spellcheck', 'false');
    await expect(page.locator('[name="field_sources[0][target_id]"]')).toHaveAttribute('autocomplete', 'off');
    await expect(page.locator('[name="field_sources[0][target_id]"]')).toHaveAttribute('enterkeyhint', 'done');
    // Sticky action bar at the bottom of the viewport, Save first.
    const bar = page.locator('.gs-sticky-actions');
    const b = await rect(bar);
    expect(Math.round(b.b)).toBeLessThanOrEqual(page.viewportSize().height);
    expect(b.t).toBeLessThan(page.viewportSize().height);
    await expect(bar.locator('[data-drupal-selector="edit-submit"]')).toBeInViewport();
    if (isMobile) {
      await noHorizontalOverflow(page);
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-layer-add.png` });
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-layer-add-full.png`, fullPage: true });
    }
    expect(await page.evaluate(() => document.querySelector('meta[name="viewport"]').content)).toContain('viewport-fit=cover');
    expect(errors).toEqual([]);
  });

  test('server-side errors are inline, their section opens and the first scrolls into view', async ({ page }, info) => {
    await page.goto(FORM);
    // Collapse Basics and skip HTML5 validation so the server reports errors.
    await page.evaluate(() => {
      document.querySelector('details[data-gs-section="basics"]').open = false;
      document.querySelector('form.node-form').noValidate = true;
    });
    await page.locator('.gs-sticky-actions [data-drupal-selector="edit-submit"]').click();
    const msg = page.locator('.form-item--error-message').first();
    await expect(msg).toBeVisible();
    await expect(page.locator('details[data-gs-section="basics"]')).toHaveJSProperty('open', true);
    await expect(page.locator('.form-item--error').first()).toBeInViewport();
    await expect(page.locator('.gs-steps__link.has-error').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-errors.png` });
  });

  test('long help text collapses behind a toggle on phones', async ({ page, isMobile }) => {
    // Long core help (160+ characters, no catalog "More" part). Catalog help on
    // GS edit forms is covered in field-help.spec.mjs.
    await page.goto('/admin/config/system/site-information');
    const toggle = page.locator('.gs-fieldhelp-toggle').first();
    const help = page.locator('.gs-fieldhelp').first();
    if (!isMobile) {
      await expect(toggle).toBeHidden();
      await expect(help).toBeVisible();
      return;
    }
    await expect(help).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(Math.round((await rect(toggle)).h)).toBeGreaterThanOrEqual(48);
    await toggle.click();
    await expect(help).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  test('details become an accordion with 48px summaries', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout');
    await page.goto('/admin/structure/types/manage/gs_layer');
    const s = page.locator('details.gs-details > summary').filter({ hasText: 'Publishing options' });
    expect(Math.round((await rect(s)).h)).toBeGreaterThanOrEqual(48);
    const d = s.locator('xpath=..');
    const was = await d.evaluate((e) => e.open);
    await s.click();
    expect(await d.evaluate((e) => e.open)).toBe(!was);
  });

  test('axe: no serious or critical WCAG violations on the form and list', async ({ page }) => {
    for (const url of [FORM, LIST]) {
      await page.goto(url);
      expect(await axe(page), url).toEqual([]);
    }
  });
});

test.describe('sign-in', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('login page uses gs_admin, mobile first, with autofill hints', async ({ page, isMobile }, info) => {
    await page.goto('/user/login');
    await expect(page.locator('.gs-auth')).toBeVisible();
    await expect(page.locator('link[href*="/themes/custom/gs_admin/"], style').first()).toBeAttached();
    const name = page.locator('[name="name"]');
    await expect(name).toHaveAttribute('autocomplete', 'username');
    await expect(name).toHaveAttribute('autocapitalize', 'none');
    await expect(name).toHaveAttribute('enterkeyhint', 'next');
    await expect(page.locator('[name="pass"]')).toHaveAttribute('autocomplete', 'current-password');
    await expect(page.locator('[name="pass"]')).toHaveAttribute('enterkeyhint', 'go');
    if (isMobile) {
      expect((await rect(name)).h).toBeGreaterThanOrEqual(48);
      expect(await name.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
      await noHorizontalOverflow(page);
      await page.screenshot({ path: `${SHOTS}/mobile-first-after-${info.project.name}-login.png` });
    }
    expect(await axe(page)).toEqual([]);
    await page.goto('/user/password');
    await expect(page.locator('.gs-auth')).toBeVisible();
    await expect(page.locator('[name="name"]')).toHaveAttribute('enterkeyhint', 'send');
  });
});
