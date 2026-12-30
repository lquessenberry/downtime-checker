// Third-party licence acknowledgement: public attributions list and a single
// form covering every source. Visitors are re-prompted only when the set changes.
import { test, expect } from '@playwright/test';
import { axe, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

test.describe('licence acknowledgement', () => {
  test('a visitor reads attributions, acknowledges once, and is not prompted again', async ({ browser }, info) => {
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = await visitor.newPage();
    const errors = trackErrors(v);

    expect((await v.goto('/attributions')).status()).toBe(200);
    await expect(v.getByRole('heading', { name: 'Attributions' })).toBeVisible();
    await expect(v.getByText('HealthMap').first()).toBeVisible();
    await expect(v.getByText(/OSINT/i)).toHaveCount(0);
    await expect(v.locator('body')).not.toContainText('&#039;');
    await expect(v.locator('body')).not.toContainText('&amp;');
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    await v.screenshot({ path: `${SHOTS}/licence-${info.project.name}-attributions.png`, fullPage: true });
    await v.getByRole('link', { name: 'Acknowledge these licences' }).click();
    await expect(v).toHaveURL(/\/legal\/licences/);

    expect((await v.goto('/legal/licences')).status()).toBe(200);
    await expect(v.getByRole('heading', { name: 'Third-party licences' })).toBeVisible();
    await expect(v.getByText('HealthMap').first()).toBeVisible();
    const borders = v.getByRole('row').filter({ hasText: 'Historical borders' });
    await expect(borders).toContainText('GNU GPL 3.0');
    await expect(borders).toContainText('Free tier only');
    await expect(v.getByText(/OSINT/i)).toHaveCount(0);
    await expect(v.locator('body')).not.toContainText('&#039;');
    await expect(v.locator('body')).not.toContainText('&amp;');
    await noHorizontalOverflow(v);
    expect(await axe(v)).toEqual([]);
    // ~240 rows (21,000 px on a phone): Playwright's pointer actions never settle that far down
    // on the mobile profile, so use the keyboard, as a keyboard user would.
    await v.getByLabel(/I have read and acknowledge/).focus();
    await v.keyboard.press('Space');
    await expect(v.getByLabel(/I have read and acknowledge/)).toBeChecked();
    await v.getByRole('button', { name: 'Acknowledge licences' }).focus();
    await v.keyboard.press('Enter');
    await expect(v.getByText(/acknowledgement of third-party licences has been recorded/)).toBeVisible();

    await v.goto('/legal/licences');
    await expect(v.getByText(/You have already acknowledged this set of third-party licences/)).toBeVisible();
    expect(errors).toEqual([]);
    await visitor.close();
  });
});
