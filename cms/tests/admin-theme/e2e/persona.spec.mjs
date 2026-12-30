// gs_persona: the persona list, the per-persona content view and the coverage
// report work for an admin, explain every field, and stay closed to visitors.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

test.describe('persona admin', () => {
  test('persona list shows the seeded hypothesis personas and passes axe', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/personas');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Personas');
    await expect(page.getByText('Dana Reyes').first()).toBeVisible();
    await expect(page.getByText('Marcus Hale').first()).toBeVisible();
    expect(await page.getByText('Hypothesis', { exact: true }).count()).toBeGreaterThanOrEqual(8);
    await expect(page.getByRole('link', { name: 'Persona coverage report' })).toBeVisible();
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/persona-${info.project.name}-list.png`, fullPage: true });
    expect(errors).toEqual([]);
  });

  test('coverage report flags gaps, links to tagged content and passes axe', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/reports/gs-persona-coverage');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Persona coverage');
    await expect(page.getByText(/of \d+ personas have a gap/)).toBeVisible();
    await expect(page.getByText(/Gap:/).first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/persona-${info.project.name}-coverage.png`, fullPage: true });
    // Follow a count to the content tagged to that persona.
    await page.locator('table.gs-persona-coverage a[href$="/content"]').first().click();
    await expect(page).toHaveURL(/\/admin\/content\/personas\/\d+\/content$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Content tagged to');
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('add persona: intro, help on every field, fits the screen', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/node/add/gs_persona');
    await expect(page.locator('.gs-form-intro')).toBeVisible();
    expect(await fieldsWithoutHelp(page)).toEqual([]);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test('landing page edit form has the persona checkboxes with help', async ({ page }) => {
    await page.goto('/admin/content/landing-pages');
    // On phones the row's Edit link sits in a swipe tray, so follow its address instead of clicking it.
    await page.goto(await page.locator('table a[href*="/edit"]').first().getAttribute('href'));
    await expect(page.getByText('Personas', { exact: true }).first()).toBeVisible();
    expect(await fieldsWithoutHelp(page)).toEqual([]);
  });

  test('visitors cannot open the persona pages or the API resource', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = await ctx.newPage();
    for (const path of ['/admin/content/personas', '/admin/reports/gs-persona-coverage', '/admin/content/personas/1/content']) {
      const res = await v.goto(`${baseURL}${path}`);
      const url = v.url();
      expect(res.status() === 403 || res.status() === 404 || /\/user\/login/.test(url), `${path} -> ${res.status()} ${url}`).toBeTruthy();
    }
    const api = await ctx.request.get(`${baseURL}/jsonapi/node/gs_persona`);
    expect(api.status()).toBe(404);
    await ctx.close();
  });
});
