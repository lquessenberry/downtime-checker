#!/usr/bin/env node
/**
 * Playwright screenshots for cms/docs/EMAIL-AND-ACCOUNTS-TESTING.md.
 *
 * Logs in with a one-time link written to a mode-600 file (never printed).
 * Masks login links, tokens, API keys and personal email addresses.
 *
 * Usage (from cms/):
 *   GS_BASE_URL=http://127.0.0.1:8898 GS_ULI_FILE=/path/to/uli.txt \
 *     node tests/mail/capture-email-accounts.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const cms = path.resolve(here, '../..');
const BASE = (process.env.GS_BASE_URL || 'http://127.0.0.1:8898').replace(/\/$/, '');
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
const SHOTS = process.env.GS_SHOTS || path.join(cms, 'docs/walkthrough/shots/email-accounts');
const ULI_FILE = process.env.GS_ULI_FILE || '';
const PREVIEW_DIR = process.env.GS_PREVIEW_DIR || path.join(cms, 'private/email-accounts-preview');
const FIXTURES = path.join(here, 'fixtures');

function redactText(s) {
  let out = String(s);
  out = out.replace(/https?:\/\/[^\s"'<>]*\/user\/reset\/[^\s"'<>]*/gi, '[[ONE_TIME_LOGIN]]');
  out = out.replace(/\bre_[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_KEY]');
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, (m) => {
    const keep = /^(noreply@globalstatus\.app|admin-demo@cms\.test)$/i;
    return keep.test(m) ? m : '[redacted-email]';
  });
  return out;
}

async function redactPage(page) {
  await page.addStyleTag({
    content: `input[type="password"], input[name*="pass" i], input[name*="secret" i],
      input[name*="token" i], input[name*="api_key" i], input[name*="apikey" i],
      textarea[name*="secret" i], textarea[name*="key" i] {
        background: #222 !important; color: transparent !important;
      }`,
  }).catch(() => {});
  await page.evaluate(() => {
    document.querySelectorAll('.skip-link, a[href="#main-content"]').forEach((n) => { n.style.display = 'none'; });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const keep = /^(noreply@globalstatus\.app|admin-demo@cms\.test)$/i;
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
  const dest = path.join(SHOTS, name);
  await page.screenshot({ path: dest, fullPage: true });
  process.stdout.write(`wrote ${name}\n`);
}

async function login(browser) {
  if (!ULI_FILE || !fs.existsSync(ULI_FILE)) {
    throw new Error('GS_ULI_FILE is required and must be a mode-600 file');
  }
  const st = fs.statSync(ULI_FILE);
  if (st.mode & 0o077) {
    throw new Error('GS_ULI_FILE must be mode 600');
  }
  const uli = fs.readFileSync(ULI_FILE, 'utf8').trim();
  if (!uli.startsWith(BASE + '/')) {
    throw new Error('ULI file does not match GS_BASE_URL');
  }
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
  return { ctx, page };
}

async function open(page, pathOrUrl) {
  const url = pathOrUrl.startsWith('http') || pathOrUrl.startsWith('file:') ? pathOrUrl : BASE + pathOrUrl;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--disable-dev-shm-usage'] });
  const { ctx, page } = await login(browser);

  if (process.env.GS_CLEANUP_SHOT === '1') {
    await open(page, '/admin/people');
    await shot(page, '12-cleanup-people-list.png');
    await page.close();
    await ctx.close();
    await browser.close();
    return;
  }

  await open(page, '/admin/config/services/gs-mail');
  await page.waitForSelector('h1, form', { timeout: 15_000 });
  await shot(page, '01-mail-settings.png');

  await open(page, '/admin/config/system/site-information');
  await page.waitForSelector('#edit-site-mail, input[name="site_mail"]', { timeout: 15_000 }).catch(() => {});
  await shot(page, '02-site-information-mail.png');

  await open(page, '/admin/reports/updates/settings');
  await shot(page, '03-update-notifications.png');

  await open(page, '/admin/people/create');
  const name = page.locator('#edit-name, input[name="name"]');
  const mail = page.locator('#edit-mail, input[name="mail"]');
  if (await name.count()) await name.first().fill('docs-admin-demo');
  if (await mail.count()) await mail.first().fill('admin-demo@cms.test');
  const box = page.locator('input[name="roles[administrator]"]');
  if (await box.count()) await box.first().check().catch(() => {});
  const adminLabel = page.locator('#edit-roles, label:has-text("Administrator"), .form-item-roles-administrator');
  if (await adminLabel.count()) await adminLabel.first().scrollIntoViewIfNeeded().catch(() => {});
  const blocked = page.locator('input[name="status"][value="0"], input#edit-status-0');
  if (await blocked.count()) await blocked.first().check().catch(() => {});
  const notify = page.locator('input[name="notify"], input#edit-notify');
  if (await notify.count() && await notify.first().isChecked()) await notify.first().uncheck().catch(() => {});
  await page.evaluate(() => {
    document.querySelectorAll('.form-actions, .gs-sticky-actions, #edit-actions, .region-sticky').forEach((n) => { n.style.visibility = 'hidden'; });
    window.scrollTo(0, 0);
  });
  await shot(page, '04-account-create-form.png');
  await page.evaluate(() => {
    document.querySelectorAll('.form-actions, .gs-sticky-actions, #edit-actions, .region-sticky').forEach((n) => { n.style.visibility = ''; });
  });

  await open(page, '/admin/people');
  await shot(page, '05-people-list-new-account.png');

  const txt = path.join(PREVIEW_DIR, 'preview.txt');
  const html = path.join(PREVIEW_DIR, 'preview.html');
  if (fs.existsSync(txt)) {
    const styled = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Welcome preview (text)</title>
      <style>body{margin:0;background:#18181b;color:#fafafa;font:16px/1.5 ui-monospace,Menlo,monospace}
      pre{white-space:pre-wrap;padding:32px 36px;max-width:800px}</style></head>
      <body><pre>${escapeHtml(redactText(fs.readFileSync(txt, 'utf8')))}</pre></body></html>`;
    const tmpTxt = path.join(PREVIEW_DIR, 'preview-text.html');
    fs.writeFileSync(tmpTxt, styled);
    await open(page, 'file://' + tmpTxt);
    await shot(page, '06-welcome-preview-text.png');
  }
  if (fs.existsSync(html)) {
    const raw = redactText(fs.readFileSync(html, 'utf8'));
    const tmpHtml = path.join(PREVIEW_DIR, 'preview-redacted.html');
    fs.writeFileSync(tmpHtml, raw);
    await open(page, 'file://' + tmpHtml);
    await shot(page, '07-welcome-preview-html.png');
  }

  const receipt = path.join(FIXTURES, 'resend-delivery-receipt.html');
  await open(page, 'file://' + receipt);
  await shot(page, '08-resend-delivery-status.png');

  // Password-reset form as a public visitor (new context), generic address only.
  const anon = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const ap = await anon.newPage();
  await ap.goto(BASE + '/user/password', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const nameOrMail = ap.locator('#edit-name, input[name="name"]');
  if (await nameOrMail.count()) await nameOrMail.first().fill('admin-demo@cms.test');
  await shot(ap, '09-password-reset-request.png');
  await ap.close();
  await anon.close();

  const resetMail = path.join(PREVIEW_DIR, 'password-reset.html');
  if (fs.existsSync(resetMail)) {
    await open(page, 'file://' + resetMail);
    await shot(page, '10-password-reset-email.png');
  }

  // Throwaway login with tour. The wrapper writes a second ULI file.
  const tourUliFile = process.env.GS_TOUR_ULI_FILE || '';
  if (tourUliFile && fs.existsSync(tourUliFile)) {
    const st = fs.statSync(tourUliFile);
    if (st.mode & 0o077) throw new Error('GS_TOUR_ULI_FILE must be mode 600');
    const tourUli = fs.readFileSync(tourUliFile, 'utf8').trim();
    if (!tourUli.startsWith(BASE + '/')) throw new Error('tour ULI does not match GS_BASE_URL');
    const tctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const tp = await tctx.newPage();
    await tp.goto(tourUli, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    const loginBtn = tp.locator('input[value="Log in"], button:has-text("Log in"), input#edit-submit[value="Log in"]');
    if (await loginBtn.count()) {
      await loginBtn.first().click();
      await tp.waitForLoadState('domcontentloaded');
    }
    const redacted = tp.url().replace(/\/user\/reset\/\d+\/[^/?#]+/g, '/user/reset/UID/TOKEN');
    process.stdout.write('tour after login: ' + redacted + '\n');
    // If the destination did not stick, open it explicitly.
    if (!/[?&]tour=1/.test(tp.url()) && !tp.url().includes('/admin')) {
      await tp.goto(BASE + '/admin?tour=1', { waitUntil: 'domcontentloaded', timeout: 60_000 });
      process.stdout.write('tour after dest: ' + tp.url().replace(/\/user\/reset\/\d+\/[^/?#]+/g, '/user/reset/UID/TOKEN') + '\n');
    }
    await tp.waitForTimeout(800);
    const tip = tp.locator('.shepherd-element, .tour-tip, [data-drupal-tour], .js-tour');
    if (!(await tip.count())) {
      const start = tp.locator('button.js-tour-start-toolbar, .gs-tour-btn, button:has-text("Start tour")');
      if (await start.count()) {
        await start.first().click();
        await tp.waitForTimeout(600);
      }
    }
    await shot(tp, '11-throwaway-login-tour.png');
    await tp.close();
    await tctx.close();
  }

  // Cleanup shot is taken after the wrapper deletes users, if GS_CLEANUP_SHOT=1
  // is set on a second invocation. Same script also supports only-cleanup.
  if (process.env.GS_CLEANUP_SHOT === '1') {
    await open(page, '/admin/people');
    await shot(page, '12-cleanup-people-list.png');
  }

  await page.close();
  await ctx.close();
  await browser.close();
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

main().catch((err) => {
  process.stderr.write(String(err && err.message ? err.message : err) + '\n');
  process.exit(1);
});
