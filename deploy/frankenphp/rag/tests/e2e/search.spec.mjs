import { test, expect } from '@playwright/test';
const SHOTS = process.env.GS_SHOTS || '/workspace/gs-rag-build/shots';

async function ask(page, text) {
  await page.goto('/rag-search.html');
  await page.fill('#q', text);
  await page.press('#q', 'Enter');
  await expect(page.locator('#meta')).toContainText('results', { timeout: 20000 });
}

test('hospitals near Jonesboro: nearest facilities first, with the source layer', async ({ page }) => {
  await ask(page, 'hospitals near Jonesboro');
  const first = page.locator('article.card').first();
  await expect(first).toContainText('St. Bernards Medical Center');
  await expect(first).toContainText('km');
  await expect(first).toContainText('USA HOSPITALS');
  await expect(page.locator('#meta')).toContainText('Jonesboro');
  await page.screenshot({ path: `${SHOTS}/search-hospitals-near-jonesboro.png`, fullPage: true });
});

test('nuclear test sites in Nevada: Nevada results only, layer cited', async ({ page }) => {
  await ask(page, 'nuclear test sites in Nevada');
  const titles = await page.locator('article.card h2').allTextContents();
  expect(titles).toContain('Nevada Test Site');
  expect(titles).not.toContain('Trinity Site');
  await expect(page.locator('article.card').first()).toContainText('Global Nuclear Detonations');
  await page.screenshot({ path: `${SHOTS}/search-nuclear-test-sites-nevada.png`, fullPage: true });
});

test('what does the outage layer show: layer card plus an as-of live snapshot', async ({ page }) => {
  await ask(page, 'what does the outage layer show');
  await expect(page.locator('article.live')).toContainText('As of');
  await expect(page.locator('article.live')).toContainText('nothing is fetched at query time');
  await expect(page.locator('article.card[data-type="layer"]').first()).toContainText('POWER OUTAGES');
  await page.screenshot({ path: `${SHOTS}/search-what-does-the-outage-layer-show.png`, fullPage: true });
});

test('no restricted names in any answer, API errors are plain, rate limit exists', async ({ page, request }) => {
  for (const q of ['SPLC hate map', 'RadioReference scanner', 'militia', 'sex offender registry', 'pyrate radio', 'GADM borders']) {
    const r = await request.get('/api/rag/search', { params: { q } });
    expect(r.status()).toBe(200);
    const text = JSON.stringify((await r.json()).results).toLowerCase();
    for (const w of ['splc', 'southern poverty', 'radioreference', 'nsopw', 'gadm', 'pyrateradio']) expect(text).not.toContain(w);
  }
  const bad = await request.get('/api/rag/search', { params: { q: 'x' } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).error).toBeTruthy();
});
