#!/usr/bin/env node
/**
 * Read-only CMS admin walkthrough recapture.
 *
 * Regenerates screenshots for cms/docs/walkthrough/shots. It only GETs pages,
 * starts and steps through guided tours, and logs in with a one-time link.
 * It never clicks Save, Delete, Submit (except the Drupal "Log in" confirm),
 * and it never runs cron, imports, updates, checkout, or mail.
 *
 * Usage (from this directory):
 *   GS_ULI_FILE=/path/to/uli.txt node capture.mjs
 *
 * Environment:
 *   GS_BASE_URL   default https://globalstatus-cms-stage.fly.dev
 *   GS_ULI_FILE   one-time login URL (file must be mode 600; never commit it)
 *   GS_STATE_FILE optional Playwright storage state (also never commit)
 *   GS_CHROME     path to Chrome (default /usr/bin/google-chrome)
 *   GS_SHOTS      output directory (default ./shots)
 *   GS_TOURS=0    skip walking guided tours
 *
 * Skips /admin/reports/status/php (phpinfo). Masks password, secret, token and
 * API-key fields in the screenshot.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.GS_BASE_URL || 'https://globalstatus-cms-stage.fly.dev').replace(/\/$/, '');
const ULI_FILE = process.env.GS_ULI_FILE || '';
const STATE_FILE = process.env.GS_STATE_FILE || path.join(here, '.auth-state.json');
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
const SHOTS = process.env.GS_SHOTS || path.join(here, 'shots');
const DO_TOURS = process.env.GS_TOURS !== '0';
const SKIP = new Set(['/admin/reports/status/php']);

function loadUrlList() {
  const p = path.join(here, 'urls.txt');
  return fs.readFileSync(p, 'utf8').split(/\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

function shotName(p) {
  return p.replace(/^\//, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/-+/g, '-').replace(/-$/, '') + '.png';
}

async function maskSensitive(page) {
  await page.addStyleTag({
    content: `input[type="password"], input[name*="pass" i], input[name*="secret" i],
      input[name*="token" i], input[name*="api_key" i], input[name*="apikey" i],
      input[name*="client_secret" i], input[name*="private_key" i],
      textarea[name*="secret" i], textarea[name*="key" i] {
        background: #222 !important; color: transparent !important;
      }`,
  }).catch(() => {});
  await page.evaluate(() => {
    document.querySelectorAll('input, textarea').forEach((el) => {
      const name = `${el.name || ''} ${el.id || ''} ${el.type || ''}`;
      if (el.type === 'password' || /pass|secret|token|apikey|api_key|client_secret|private_key|webhook/i.test(name)) {
        el.value = '••••••••';
      }
    });
  }).catch(() => {});
}

async function login(browser) {
  if (fs.existsSync(STATE_FILE)) {
    const ctx = await browser.newContext({ storageState: STATE_FILE, viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded', timeout: 90_000 });
    const ok = !/\/user\/login/.test(page.url());
    await page.close();
    await ctx.close();
    if (ok) return;
  }
  if (!ULI_FILE || !fs.existsSync(ULI_FILE)) {
    throw new Error('Need a valid storage state or GS_ULI_FILE pointing at a one-time login URL');
  }
  const uli = fs.readFileSync(ULI_FILE, 'utf8').trim();
  if (!uli.startsWith(BASE + '/')) throw new Error('ULI file does not match GS_BASE_URL');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(uli, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  const loginBtn = page.locator('input[value="Log in"], button:has-text("Log in"), input#edit-submit[value="Log in"]');
  if (await loginBtn.count()) {
    await loginBtn.first().click();
    await page.waitForLoadState('domcontentloaded');
  }
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  if (/\/user\/login/.test(page.url())) throw new Error('login failed');
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  await ctx.storageState({ path: STATE_FILE });
  await page.close();
  await ctx.close();
}

const TOURS = JSON.parse(fs.readFileSync(path.join(here, 'tours.json'), 'utf8'));

async function startTour(page) {
  const btn = page.locator('button.js-tour-start-toolbar');
  if (await btn.count()) {
    await btn.first().click();
    return;
  }
  await page.evaluate(() => {
    if (!window.Drupal?.tour?.setActive) throw new Error('no tour API');
    window.Drupal.tour.setActive(true);
  });
}

async function closeTour(page) {
  const tip = page.locator('.shepherd-element.shepherd-enabled:not([hidden])');
  if (await tip.count()) {
    await page.keyboard.press('Escape').catch(() => {});
  }
  await page.evaluate(() => {
    try { window.Drupal?.tour?.setActive?.(false); } catch (e) {}
    document.querySelectorAll('.shepherd-element, .shepherd-modal-overlay-container').forEach((n) => n.remove());
  }).catch(() => {});
}

const results = [];

(async () => {
  fs.mkdirSync(path.join(SHOTS, 'tours'), { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  await login(browser);
  const context = await browser.newContext({
    storageState: STATE_FILE,
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);

  for (const p of loadUrlList()) {
    if (SKIP.has(p) || p.includes('/admin/reports/status/php')) {
      console.log('skip', p);
      continue;
    }
    const resp = await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    const status = resp ? resp.status() : 0;
    if (/\/user\/login/.test(page.url())) throw new Error('session lost at ' + p);
    await maskSensitive(page);
    const file = shotName(p);
    await page.screenshot({ path: path.join(SHOTS, file), fullPage: true });
    const title = await page.title().catch(() => '');
    results.push({ url: p, status, title, screenshot: 'shots/' + file });
    console.log(status, p);
  }

  if (DO_TOURS) {
    for (const tour of TOURS) {
      await page.goto(BASE + tour.path, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await closeTour(page);
      await startTour(page);
      const tip = page.locator('.shepherd-element.shepherd-enabled:not([hidden])');
      for (let i = 0; i < tour.titles.length; i++) {
        await tip.waitFor({ state: 'visible', timeout: 15_000 });
        const dest = path.join(SHOTS, 'tours', `${tour.slug}-tip${String(i + 1).padStart(2, '0')}.png`);
        await page.screenshot({ path: dest, fullPage: false });
        const next = tip.locator('footer button, .shepherd-footer button, .button--primary').last();
        await next.click();
      }
      await closeTour(page);
      console.log('tour', tour.name);
    }
  }

  fs.writeFileSync(path.join(here, 'capture-results.json'), JSON.stringify(results, null, 2));
  await page.close();
  await context.close();
  await browser.close();
  console.log('done', results.length, 'pages');
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
