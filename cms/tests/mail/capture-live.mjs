import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cms = path.resolve(here, '../..');
const BASE = (process.env.GS_BASE_URL || 'https://globalstatus-cms-stage.fly.dev').replace(/\/$/, '');
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
const SHOTS = process.env.GS_SHOTS || path.join(cms, 'docs/walkthrough/shots/email-accounts');
const TOUR_ULI = process.env.GS_TOUR_ULI_FILE;
const ADMIN_ULI = process.env.GS_ULI_FILE;
const RECEIPT = path.join(here, 'fixtures/resend-delivery-receipt.html');

function mustUli(file) {
  if (!file || !fs.existsSync(file)) throw new Error('missing ULI file');
  if (fs.statSync(file).mode & 0o077) throw new Error('ULI file must be mode 600');
  const u = fs.readFileSync(file, 'utf8').trim();
  if (!u.startsWith(BASE + '/')) throw new Error('ULI does not match GS_BASE_URL');
  return u;
}

async function redactPage(page) {
  await page.addStyleTag({
    content: `input[type="password"], input[name*="pass" i], input[name*="secret" i],
      input[name*="token" i], input[name*="api_key" i], input[name*="apikey" i],
      textarea[name*="secret" i], textarea[name*="key" i] {
        background: #222 !important; color: transparent !important;
      }
      .skip-link, a[href="#main-content"] { display:none !important; }`,
  }).catch(() => {});
  await page.evaluate(() => {
    document.querySelectorAll('.skip-link, a[href="#main-content"]').forEach((n) => { n.style.display = 'none'; });
    if (document.activeElement?.blur) document.activeElement.blur();
    const keep = /^(noreply@globalstatus\.app|admin-demo@cms\.test|tour-live@cms\.test)$/i;
    const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    const reset = /https?:\/\/[^\s"'<>]*\/user\/reset\/[^\s"'<>]*/gi;
    const key = /\bre_[A-Za-z0-9_-]{8,}\b/g;
    const scrub = (s) => String(s)
      .replace(reset, '[[ONE_TIME_LOGIN]]')
      .replace(key, '[REDACTED_KEY]')
      .replace(email, (m) => (keep.test(m) ? m : '[redacted-email]'));
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const next = scrub(node.nodeValue);
        if (next !== node.nodeValue) node.nodeValue = next;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      for (const attr of ['href', 'value', 'placeholder', 'title', 'alt', 'content']) {
        if (node.getAttribute?.(attr)) {
          const v = node.getAttribute(attr);
          const n = scrub(v);
          if (n !== v) node.setAttribute(attr, n);
        }
      }
      if (node.value && typeof node.value === 'string') {
        const n = scrub(node.value);
        if (n !== node.value) node.value = n;
      }
      for (const child of Array.from(node.childNodes)) walk(child);
    };
    walk(document.body);
    document.querySelectorAll('input, textarea').forEach((el) => {
      const name = `${el.name || ''} ${el.id || ''} ${el.type || ''}`;
      if (el.type === 'password' || /pass|secret|token|apikey|api_key|client_secret|private_key/i.test(name)) {
        el.value = '••••••••';
      }
    });
  }).catch(() => {});
}

async function shot(page, name) {
  await redactPage(page);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
  process.stdout.write('wrote ' + name + '\n');
}

async function loginWith(browser, uli) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(uli, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  const loginBtn = page.locator('input[value="Log in"], button:has-text("Log in"), input#edit-submit[value="Log in"]');
  if (await loginBtn.count()) {
    await loginBtn.first().click();
    await page.waitForLoadState('domcontentloaded');
  }
  return { ctx, page };
}

async function main() {
  const tourUli = mustUli(TOUR_ULI);
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--disable-dev-shm-usage'] });
  const { ctx, page } = await loginWith(browser, tourUli);
  const redacted = page.url().replace(/\/user\/reset\/\d+\/[^/?#]+(?:\/[^/?#]+)?/g, '/user/reset/UID/TOKEN');
  process.stdout.write('tour after login: ' + redacted + '\n');
  if (!page.url().includes('/admin')) {
    await page.goto(BASE + '/admin?tour=1', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  } else if (!/[?&]tour=1/.test(page.url())) {
    await page.goto(BASE + '/admin?tour=1', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  }
  await page.waitForTimeout(800);
  const tip = page.locator('.shepherd-element, .tour-tip');
  if (!(await tip.count())) {
    const start = page.locator('button.js-tour-start-toolbar, .gs-tour-btn, button:has-text("Start tour")');
    if (await start.count()) {
      await start.first().click();
      await page.waitForTimeout(600);
    }
  }
  await shot(page, '11-throwaway-login-tour.png');

  // Close tour so settings screens are readable, then capture live admin pages.
  await page.keyboard.press('Escape').catch(() => {});
  await page.evaluate(() => {
    try { window.Drupal?.tour?.setActive?.(false); } catch (e) {}
    document.querySelectorAll('.shepherd-element, .shepherd-modal-overlay-container').forEach((n) => n.remove());
  }).catch(() => {});

  await page.goto(BASE + '/admin/config/services/gs-mail', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await shot(page, '01-mail-settings.png');
  await page.goto(BASE + '/admin/config/system/site-information', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await shot(page, '02-site-information-mail.png');
  await page.goto(BASE + '/admin/reports/updates/settings', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await shot(page, '03-update-notifications.png');
  await page.goto(BASE + '/admin/people', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await shot(page, '05-people-list-new-account.png');
  await page.close();
  await ctx.close();

  const anon = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const ap = await anon.newPage();
  await ap.goto(BASE + '/user/password', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const nameOrMail = ap.locator('#edit-name, input[name="name"]');
  if (await nameOrMail.count()) await nameOrMail.first().fill('admin-demo@cms.test');
  await shot(ap, '09-password-reset-request.png');
  await ap.close();
  await anon.close();

  const rec = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const rp = await rec.newPage();
  await rp.goto('file://' + RECEIPT, { waitUntil: 'domcontentloaded' });
  await shot(rp, '08-resend-delivery-status.png');
  await rp.close();
  await rec.close();
  await browser.close();
}

main().catch((err) => {
  process.stderr.write(String(err && err.message ? err.message : err) + '\n');
  process.exit(1);
});
