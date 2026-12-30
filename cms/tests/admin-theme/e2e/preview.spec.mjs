// App preview pane (gs_preview) against a local copy of the app.
// Needs GS_APP_URL (scripts/preview-test.sh starts the app, the CMS and an
// "other origin" page). Skipped otherwise, so admin-theme-test.sh still runs.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOTS } from './helpers.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cms = path.resolve(here, '../../..');
const APP = process.env.GS_APP_URL || '';
const EVIL = process.env.GS_EVIL_URL || '';
const shots = process.env.GS_PREVIEW_SHOTS || SHOTS;

function drush(code) {
  return execFileSync(path.join(cms, 'vendor/bin/drush'), ['php:eval', code], { cwd: cms, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}
function layer(machine) {
  return Number(drush(`echo current(\\Drupal::entityQuery("node")->accessCheck(FALSE)->condition("type","gs_layer")->condition("field_machine_name","${machine}")->execute());`));
}
function setTitle(nid, title) {
  drush(`$n=\\Drupal\\node\\Entity\\Node::load(${nid}); $n->setTitle(${JSON.stringify(title)}); $n->save();`);
}
function token(offset = 0) {
  // Never printed: goes straight into the browser.
  return drush(`echo \\Drupal::service("gs_preview.token")->issue(\\Drupal\\user\\Entity\\User::load(1), 60, time() + (${offset}))["token"];`);
}
const appToggle = (frame, key) => frame.locator(`button[data-layer-toggle="${key}"] .layer-name`).first();
const status = (page) => page.locator('[data-gs-preview-status]');

test.describe('app preview', () => {
  test.skip(!APP, 'GS_APP_URL not set (run scripts/preview-test.sh)');
  // The app is a full Cesium globe; software WebGL in CI is slow to boot.
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  let nid = 0;
  let original = '';
  test.beforeAll(() => {
    nid = layer('quakes');
    original = drush(`echo \\Drupal\\node\\Entity\\Node::load(${nid})->label();`);
  });
  test.afterAll(() => {
    if (nid && original) setTitle(nid, original);
  });

  test('edit form: a layer label typed in the form appears in the app frame within seconds', async ({ page, isMobile }) => {
    await page.goto(`/node/${nid}/edit`, { waitUntil: 'domcontentloaded' });
    const toggle = page.locator('[data-gs-preview-toggle]');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    const pane = page.locator('#gs-preview-pane');
    await expect(pane).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(status(page)).toContainText(/Connected|Up to date/, { timeout: 30_000 });
    const frame = page.frameLocator('[data-gs-preview-frame]');
    await expect(frame.locator('[data-gs-preview-banner]')).toContainText('PREVIEW', { timeout: 20_000 });

    const label = `QUAKES LIVE ${Date.now() % 100000}`;
    if (isMobile) await page.locator('[data-gs-preview-close]').click();
    await page.fill('input[name="title[0][value]"]', label);
    const t0 = Date.now();
    await expect(appToggle(frame, 'quakes')).toContainText(label, { timeout: 5_000 });
    const ms = Date.now() - t0;
    test.info().annotations.push({ type: 'live-latency-ms', description: String(ms) });
    if (isMobile) await toggle.click();
    await expect(status(page)).toContainText('Live: name');
    // The frame URL never carries the token.
    const frameUrl = await page.locator('[data-gs-preview-frame]').evaluate((f) => f.contentWindow.location.href).catch(() => '');
    expect(frameUrl).not.toContain('gs-preview=');
    await page.screenshot({ path: path.join(shots, `preview-form-${isMobile ? 'phone' : 'desktop'}.png`) });
    if (isMobile) {
      // Phone: the pane is a full-screen sheet; Close goes back to the form.
      const box = await pane.boundingBox();
      const vp = page.viewportSize();
      expect(Math.round(box.width)).toBe(vp.width);
      await page.locator('[data-gs-preview-close]').click();
      await expect(pane).toBeHidden();
      await expect(page.locator('input[name="title[0][value]"]')).toBeVisible();
      // Left open on a phone, the sheet does not cover the next form on load.
      await toggle.click();
      await expect(pane).toBeVisible();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-gs-preview-toggle]')).toBeVisible();
      await expect(page.locator('#gs-preview-pane')).toBeHidden();
    }
    else {
      // Desktop: side by side, the form column makes room.
      const form = await page.locator('.gs-main').boundingBox();
      const box = await pane.boundingBox();
      expect(form.x + form.width).toBeLessThanOrEqual(box.x + 2);
      await page.keyboard.press('Alt+p');
      await expect(pane).toBeHidden();
    }
  });

  test('saved changes reach the App preview page without a reload', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop only');
    await page.goto('/admin/gs/preview', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText('App preview');
    await expect(status(page)).toContainText(/Connected|Up to date/, { timeout: 30_000 });
    const frame = page.frameLocator('[data-gs-preview-frame]');
    await expect(frame.locator('[data-gs-preview-banner]')).toContainText('UPDATED', { timeout: 20_000 });
    const marker = await page.locator('[data-gs-preview-frame]').evaluate((f) => { f.contentWindow.__noReload = 1; return 1; }).catch(() => 0);
    const saved = `QUAKES SAVED ${Date.now() % 100000}`;
    setTitle(nid, saved);
    const t0 = Date.now();
    await expect(appToggle(frame, 'quakes')).toContainText(saved, { timeout: 8_000 });
    test.info().annotations.push({ type: 'save-latency-ms', description: String(Date.now() - t0) });
    // Applied in place: same window, no reload.
    if (marker) expect(await page.locator('[data-gs-preview-frame]').evaluate((f) => f.contentWindow.__noReload)).toBe(1);
    await page.screenshot({ path: path.join(shots, 'preview-page-desktop.png') });
    setTitle(nid, original);
  });

  test('device toggles size and scale the frame', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop only');
    await page.goto('/admin/gs/preview', { waitUntil: 'domcontentloaded' });
    const device = page.locator('[data-gs-preview-device]');
    for (const [name, w] of [['phone', 390], ['tablet', 820]]) {
      await page.locator(`[data-gs-device="${name}"]`).click();
      await expect(page.locator(`[data-gs-device="${name}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(device).toHaveAttribute('data-device', name);
      expect(await device.evaluate((d) => d.style.width)).toBe(`${w}px`);
      const scale = Number(await device.getAttribute('data-scale'));
      expect(scale).toBeGreaterThan(0);
      expect(scale).toBeLessThanOrEqual(1);
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(shots, `preview-page-${name}.png`) });
    }
    await page.locator('[data-gs-device="desktop"]').click();
    await expect(device).toHaveAttribute('data-device', 'desktop');
    // Open in new tab keeps the token out of the visible link.
    expect(await page.locator('[data-gs-preview-open]').getAttribute('href')).not.toContain('gs-preview');
  });

  test('expired token: the app says so and the pane renews it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop only');
    await page.goto('/admin/gs/preview', { waitUntil: 'domcontentloaded' });
    await expect(status(page)).toContainText(/Connected|Up to date/, { timeout: 30_000 });
    const expired = token(-120);
    const renewed = page.waitForResponse((r) => r.url().endsWith('/admin/gs/preview/token') && r.status() === 200, { timeout: 30_000 });
    await page.locator('[data-gs-preview]').evaluate((el, t) => { el.gsPreview.token = t; el.gsPreview.load(); }, expired);
    await renewed;
    const frame = page.frameLocator('[data-gs-preview-frame]');
    await expect(frame.locator('[data-gs-preview-banner]')).toContainText('UPDATED', { timeout: 30_000 });
    await expect(status(page)).not.toContainText('Could not renew');
  });

  test('other origins: no framing, no API answer, no messages', async ({ page, context, isMobile }) => {
    test.skip(isMobile || !EVIL, 'desktop only; needs GS_EVIL_URL');
    const good = token(0);
    await page.goto(EVIL, { waitUntil: 'domcontentloaded' });
    // 1. Framing the app in preview from another origin is refused (CSP frame-ancestors).
    const blocked = await page.evaluate(async (app) => new Promise((resolve) => {
      const f = document.createElement('iframe');
      f.src = app + '?preview=1&welcome=0';
      f.onload = () => { let ok = false; try { ok = !!f.contentWindow.document; } catch (e) { ok = false; } resolve(ok ? 'readable' : 'loaded'); };
      document.body.appendChild(f);
      setTimeout(() => resolve('timeout'), 8000);
    }), APP);
    const frames = page.frames().map((f) => f.url());
    const appFrame = page.frames().find((f) => f.url().startsWith(APP));
    const rendered = appFrame ? await appFrame.locator('button[data-layer-toggle]').count().catch(() => 0) : 0;
    expect(rendered, `app rendered inside a foreign frame (${blocked}; ${frames.join(', ')})`).toBe(0);
    // 2. The preview API answers only the app origin, even with a valid token.
    const api = await page.evaluate(async ({ base, t }) => {
      try {
        const r = await fetch(base + '/gs/preview/v1/snapshot', { method: 'POST', body: t, headers: { 'Content-Type': 'text/plain' } });
        return 'status ' + r.status;
      } catch (e) { return 'blocked'; }
    }, { base: new URL(process.env.GS_BASE_URL || 'http://127.0.0.1:8899').origin, t: good });
    expect(api).toBe('blocked');
    // 3. A tab opened by another origin ignores that origin's messages.
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.evaluate(({ app, t }) => { window.__w = window.open(app + '?preview=1&welcome=0#gs-preview=' + t, '_blank'); }, { app: APP, t: good }),
    ]);
    await expect(popup.locator('[data-gs-preview-banner]')).toContainText('UPDATED', { timeout: 30_000 });
    await page.evaluate(() => window.__w.postMessage({ v: 1, type: 'gs-preview:patch', entity: { bundle: 'gs_layer', key: 'quakes' }, values: { title: 'EVIL NAME' } }, '*'));
    await popup.waitForTimeout(1500);
    await expect(appToggle(popup, 'quakes')).not.toContainText('EVIL NAME');
    expect(popup.url()).not.toContain('gs-preview=');
    await popup.close();
  });

  test('guided tour: App preview steps through every tip', async ({ page, isMobile }) => {
    test.skip(isMobile, 'tours are walked on the desktop admin');
    await page.goto('/admin/gs/preview', { waitUntil: 'domcontentloaded' });
    await page.locator('.js-tour-start-toolbar').click();
    const titles = ['See the app with your edits', 'Desktop, tablet or phone', 'Live and Drafts', 'Reload or open in a tab', 'What changed, and when', 'The app frame', 'Preview next to a form'];
    const tip = page.locator('.shepherd-element.shepherd-enabled:not([hidden])');
    for (let i = 0; i < titles.length; i += 1) {
      await expect(tip).toBeVisible();
      await expect(tip.locator('.shepherd-title, header, h3, .shepherd-header').first()).toContainText(titles[i]);
      await page.screenshot({ path: path.join(shots, `tour-gs_preview-${String(i + 1).padStart(2, '0')}.png`) });
      const next = tip.locator('footer button, .shepherd-footer button, .button--primary').last();
      await expect(next).toContainText(i === titles.length - 1 ? /End tour|Close/i : /Next/i);
      await next.click();
    }
    await expect(tip).toHaveCount(0);
  });
});
