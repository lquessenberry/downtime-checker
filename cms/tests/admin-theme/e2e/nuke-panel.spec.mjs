// WOR-34: the Next.js Nuke Simulator control panel inside the Drupal admin.
// Load, edit a yield, save with a note, reload (persists), validation, CSRF,
// the live app preview hookup, and anonymous refusal. Desktop only (the
// panel's phone layout is covered by its screenshots).
import { test, expect } from '@playwright/test';
import { trackErrors, SHOTS } from './helpers.mjs';

const PANEL = '/admin/config/content/nuke-simulator';
const API = '/admin/gs/api/nuke-panel';

test.describe('Nuke Simulator control panel (Next.js)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop flow');
  test.describe.configure({ mode: 'serial' });

  const frame = (page) => page.frameLocator('iframe.gs-nextpanel__frame');
  const open = async (page) => {
    await page.goto(PANEL);
    const f = frame(page);
    await expect(f.locator('[data-testid="nuke-panel"]')).toBeVisible({ timeout: 30_000 });
    return f;
  };
  const rowFor = (f, name) => f.locator('[data-testid="weapon-table"] tbody tr', { has: f.locator('.table__name', { hasText: name }) }).first();

  test('loads inside the admin with tabs, catalog and ring preview', async ({ page }) => {
    const errors = trackErrors(page);
    const f = await open(page);
    await expect(page.locator('h1')).toContainText('Nuke Simulator settings');
    await expect(page.locator('a[href$="/nuke-simulator/classic"]').first()).toBeVisible();
    expect(await f.locator('[data-testid="weapon-table"] tbody tr').count()).toBeGreaterThan(5);
    await expect(f.locator('[data-testid="ring-preview"]')).toBeVisible();
    await expect(f.locator('[data-testid="panel-status"]')).toHaveText('All changes saved');
    await f.locator('[data-testid="weapon-search"]').fill('little boy');
    await expect(f.locator('[data-testid="weapon-table"] tbody tr')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('edit a yield, save with a note, reload: it persists as a revision', async ({ page }) => {
    const errors = trackErrors(page);
    let f = await open(page);
    await f.locator('[data-testid="weapon-search"]').fill('Little Boy');
    await rowFor(f, 'Little Boy').locator('.table__name').click();
    const input = f.locator('[data-testid="yield-input"]');
    const before = await input.inputValue();
    await input.fill('16.5');
    await input.press('Enter');
    await expect(f.locator('[data-testid="panel-status"]')).toHaveText('Unsaved changes');
    await expect(rowFor(f, 'Little Boy').locator('.dot')).toBeVisible();
    await f.locator('#lb-detonate').fill('Detonate now');
    await f.getByLabel('Revision note').fill('e2e: Little Boy 16.5 kt');
    await page.screenshot({ path: `${SHOTS}/nuke-panel-unsaved.png`, fullPage: true });
    await f.locator('[data-testid="save"]').click();
    await expect(f.locator('[data-testid="save-flash"]')).toContainText(/Saved at .* 1 weapon revision/);
    await expect(f.locator('[data-testid="panel-status"]')).toHaveText('All changes saved');
    await page.screenshot({ path: `${SHOTS}/nuke-panel-saved.png`, fullPage: true });

    f = await open(page);
    await f.locator('[data-testid="weapon-search"]').fill('Little Boy');
    await rowFor(f, 'Little Boy').locator('.table__name').click();
    await expect(f.locator('[data-testid="yield-input"]')).toHaveValue('16.5');
    await expect(rowFor(f, 'Little Boy')).toContainText('16.5 kt');
    await expect(f.locator('#lb-detonate')).toHaveValue('Detonate now');

    // The revision log carries the note.
    const editHref = await f.locator('a', { hasText: 'Full edit form' }).getAttribute('href');
    await page.goto(editHref.replace(/\/edit$/, '/revisions'));
    await expect(page.locator('body')).toContainText('e2e: Little Boy 16.5 kt');

    // Put it back (also through the panel).
    f = await open(page);
    await f.locator('[data-testid="weapon-search"]').fill('Little Boy');
    await rowFor(f, 'Little Boy').locator('.table__name').click();
    await f.locator('[data-testid="yield-input"]').fill(before);
    await f.locator('[data-testid="yield-input"]').press('Enter');
    await f.locator('#lb-detonate').fill('Detonate');
    await f.getByLabel('Revision note').fill('e2e: restore');
    await f.locator('[data-testid="save"]').click();
    await expect(f.locator('[data-testid="save-flash"]')).toContainText('Saved at');
    expect(errors).toEqual([]);
  });

  test('validation blocks bad values before saving', async ({ page }) => {
    const f = await open(page);
    await f.locator('#mc').fill('11');
    await expect(f.locator('.problems')).toContainText('1 to 10');
    await expect(f.locator('[data-testid="save"]')).toBeDisabled();
    await f.locator('#lb-panel_title').fill('OSINT panel');
    await expect(f.locator('.problems')).toContainText('jargon');
    await f.getByRole('button', { name: 'Discard' }).click();
    await expect(f.locator('[data-testid="panel-status"]')).toHaveText('All changes saved');
  });

  test('save endpoint needs the CSRF header and validates on the server', async ({ page }) => {
    await page.goto(PANEL);
    const noToken = await page.request.post(API, { data: { settings: { max_concurrent: 9 } }, headers: { 'Content-Type': 'application/json' } });
    expect(noToken.status()).toBe(403);
    const token = (await (await page.request.get('/session/token')).text()).trim();
    const bad = await page.request.post(API, { data: { settings: { max_concurrent: 50 } }, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token } });
    expect(bad.status()).toBe(422);
    const data = await (await page.request.get(`${API}?_format=json`)).json();
    expect(data.settings.max_concurrent).not.toBe(9);
    expect(data.settings.max_concurrent).not.toBe(50);
  });

  test('live values reach the app preview pane', async ({ page }) => {
    const f = await open(page);
    await page.evaluate(() => {
      window.__gsValues = [];
      document.addEventListener('gs-preview:values', (e) => window.__gsValues.push(e.detail));
    });
    const toggle = page.locator('[data-gs-preview-toggle]');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.locator('#gs-preview-pane')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await f.locator('#ln').fill('Nuke Simulator (preview test)');
    await expect.poll(() => page.evaluate(() => (window.__gsValues.at(-1)?.values?.layer_label) ?? null)).toBe('Nuke Simulator (preview test)');
    const v = await page.evaluate(() => window.__gsValues.at(-1));
    expect(v.panel).toBe('nuke');
    expect(Object.keys(v.values.labels).length).toBe(14);
    // Nothing secret in the live payload.
    expect(JSON.stringify(v)).not.toMatch(/token|csrf|edit_url/i);
    await page.screenshot({ path: `${SHOTS}/nuke-panel-preview-open.png` });
    await f.getByRole('button', { name: 'Discard' }).click();
    await page.locator('[data-gs-preview-close]').click();
  });

  test('anonymous visitors are refused', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const p = await ctx.newPage();
    expect((await p.request.get(PANEL)).status()).toBe(403);
    expect((await p.request.get(`${API}?_format=json`)).status()).toBe(403);
    const post = await p.request.post(API, { data: { settings: { max_concurrent: 9 } }, headers: { 'Content-Type': 'application/json' } });
    expect(post.status()).toBe(403);
    await p.goto('/admin-ui/nuke/');
    await expect(p.locator('.alert--err')).toContainText('signed in as an administrator');
    await ctx.close();
  });
});
