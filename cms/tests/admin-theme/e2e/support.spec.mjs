// gs_support: add forms explain every field; the public help site, wiki and
// contact form work for visitors on phones; tickets stay private.
import { test, expect } from '@playwright/test';
import { axe, fieldsWithoutHelp, noHorizontalOverflow, trackErrors, SHOTS } from './helpers.mjs';

test.describe('support admin', () => {
  for (const bundle of ['gs_wiki_page', 'gs_kb_article', 'gs_ticket']) {
    test(`add ${bundle}: intro, help on every field, fits the screen`, async ({ page }, info) => {
      const errors = trackErrors(page);
      await page.goto(`/node/add/${bundle}`);
      await expect(page.locator('.gs-form-intro')).toBeVisible();
      expect(await fieldsWithoutHelp(page)).toEqual([]);
      await noHorizontalOverflow(page);
      if (bundle === 'gs_ticket') {
        await page.locator('.gs-content form').screenshot({ path: `${SHOTS}/support-${info.project.name}-ticket-form.png` });
      }
      expect(errors).toEqual([]);
    });
  }

  test('Wiki and help list shows audience and stays usable', async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto('/admin/content/pages');
    await expect(page.locator('h1')).toContainText('Wiki and help');
    await noHorizontalOverflow(page);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/support-${info.project.name}-pages-list.png` });
    expect(errors).toEqual([]);
  });
});

test.describe('public help site (visitor)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of ['/help', '/help/what-is-global-status', '/wiki', '/wiki/pyrateradio-home', '/support/new']) {
    test(`${path} renders for visitors and fits the screen`, async ({ page }, info) => {
      const errors = trackErrors(page);
      const res = await page.goto(path);
      expect(res.status()).toBe(200);
      await noHorizontalOverflow(page);
      expect(await axe(page)).toEqual([]);
      await page.screenshot({ path: `${SHOTS}/support-${info.project.name}${path.replaceAll('/', '-')}.png`, fullPage: true });
      expect(errors).toEqual([]);
    });
  }

  test('staff pages and tickets are not visible to visitors', async ({ page }) => {
    expect((await page.goto('/wiki/ops-fly-deploy')).status()).toBe(404);
    const wiki = await (await page.goto('/wiki')).text();
    expect(wiki).not.toContain('ops-fly-deploy');
    expect([403, 404]).toContain((await page.goto('/admin/content/tickets')).status());
  });

  test('contact form refuses an empty request with plain messages', async ({ page }) => {
    await page.goto('/support/new');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page.locator('#edit-name:invalid, .form-item--error-message, [aria-invalid="true"]').first()).toBeVisible();
  });
});
