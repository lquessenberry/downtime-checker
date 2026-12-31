// Shared helpers for the read-only dev preview checks.
import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { baseUrl, credentials, assertDevHost } from './sites.mjs';

export const SHOTS = process.env.GS_SHOTS || new URL('./screenshots/', import.meta.url).pathname;
export const RESULTS = new URL('./results/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
mkdirSync(RESULTS, { recursive: true });

/** Layer / entry picture cards. Most sites use article.card; globalbiblehistory uses a.pictured-card. */
export const CARD_SEL = 'article.card, a.pictured-card';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Throw if a URL is not on one of the dev.<domain> hosts. about:blank is allowed (fresh page). */
function guardUrl(url, what) {
  if (!url || url === 'about:blank') return;
  try {
    assertDevHost(url);
  } catch {
    throw new Error('Refusing ' + what + ' ' + url + ': not one of the dev.<domain> hosts.');
  }
}

/** Check the final URL and every redirect hop of a navigation response. */
function guardNavigation(res, page, what) {
  guardUrl(page.url(), what + ' landed on');
  let req = res ? res.request() : null;
  while (req) {
    guardUrl(req.url(), what + ' went through');
    req = req.redirectedFrom();
  }
}

/** GET a page, retrying dev's occasional 503 / network errors. Every destination and redirect must be a dev host. */
export async function open(page, url, tries = 4) {
  guardUrl(url, 'navigation to');
  let last;
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      guardNavigation(res, page, 'navigation');
      if (res && res.status() < 500) return res;
      last = new Error(url + ' answered ' + (res ? res.status() : 'nothing'));
    } catch (e) {
      if (/not one of the dev/.test(String(e && e.message))) throw e;
      last = e;
    }
    await sleep(6000);
  }
  throw last;
}

// Run-wide login stop. The marker file survives retries and worker restarts, so once a login
// fails (flood control or anything else) no later test submits the credentials again.
const LOGIN_STOP = RESULTS + 'login-stopped.txt';

export function loginStopped() {
  return existsSync(LOGIN_STOP);
}

function stopLogins(reason) {
  writeFileSync(LOGIN_STOP, new Date().toISOString() + ' ' + reason + '\n');
}

/** Sign in through the Drupal login form. Returns the status trail. */
export async function login(page, site) {
  if (loginStopped()) {
    throw new Error('Login stopped earlier in this run (see results/login-stopped.txt); not submitting credentials again. Delete that file to allow logins.');
  }
  const base = baseUrl(site);
  const { user, password } = credentials();
  await open(page, base + '/user/login');
  // Validate where the credentials will go before typing them: the page and the form action.
  guardUrl(page.url(), 'login page');
  const action = await page.locator('#user-login-form, form[action*="login"]').first().getAttribute('action').catch(() => null);
  if (action) guardUrl(new URL(action, page.url()).href, 'login form action');
  await page.fill('#edit-name', user);
  await page.fill('#edit-pass', password);
  guardUrl(page.url(), 'login page before submit');
  await page.click('#edit-submit', { noWaitAfter: true });
  await page.waitForURL((u) => !/\/user\/login/.test(u.pathname), { timeout: 90_000 }).catch(() => {});
  await page.waitForLoadState('domcontentloaded', { timeout: 90_000 }).catch(() => {});
  guardUrl(page.url(), 'page after login');
  const cookies = await page.context().cookies();
  const session = cookies.some((c) => /^S?SESS/.test(c.name));
  if (!session) {
    const body = await page.content().catch(() => '');
    const flood = /temporarily blocked|Flood control/i.test(body);
    const reason = flood ? 'Drupal flood control blocked the test account login' : 'login as the test user did not create a session';
    stopLogins(reason);
    throw new Error(reason + '; stopping all further login attempts in this run.');
  }
  return { url: page.url(), session };
}

/** Console errors and uncaught exceptions, tagged with the URL that caused them. */
export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push({ kind: 'pageerror', text: String(e.message).slice(0, 300), src: '', url: page.url() }));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const loc = m.location() || {};
    errors.push({ kind: 'console', text: m.text().slice(0, 300), src: loc.url || '', url: page.url() });
  });
  return errors;
}

function hostOf(u) {
  try { return new URL(u).hostname; } catch { return ''; }
}

function isDevHostName(h) {
  return /^dev\.(globalstatus|noglobe|quietearth|globalhistory|globalbiblehistory|globalwarhistory|globalbigfootsightings|globalsims|sdr-mesh)\.app$/.test(h);
}

/**
 * Errors that come from our own code or assets. An error counts as third-party only when its
 * source URL has a hostname that is not a dev.<domain> host. Errors without a source are kept.
 */
export function ourErrors(errors) {
  return errors.filter((e) => {
    const h = hostOf(e.src);
    if (h && !isDevHostName(h)) return false;
    if (/favicon/i.test(e.src || '')) return false;
    return true;
  });
}
/** Open /app/ signed in and wait for the layer cards to render. */
export async function openApp(page, site) {
  const base = baseUrl(site);
  const res = await open(page, `${base}/app/`);
  await page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
  await page.locator(CARD_SEL).first().waitFor({ state: 'attached', timeout: 60_000 }).catch(() => {});
  await page.waitForTimeout(2500);
  return res;
}

/** Scroll through the page so lazy card pictures load, then return to the top. */
export async function loadLazyImages(page) {
  await page.evaluate(async () => {
    const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
}

/** Card pictures: src, loaded state, and the card id/title. */
export async function cardImages(page) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)].map((card) => {
    const img = card.querySelector('img');
    const title = (card.querySelector('h3, h4, .card-title') || {}).textContent || '';
    return {
      id: card.getAttribute('data-card') || card.getAttribute('data-id') || title.trim(),
      title: title.trim().replace(/\s+/g, ' ').slice(0, 80),
      src: img ? img.getAttribute('src') : null,
      currentSrc: img ? img.currentSrc : null,
      loaded: img ? img.complete && img.naturalWidth > 0 : false,
      visible: card.offsetParent !== null,
      bg: !img ? getComputedStyle(card.querySelector('.card-image') || card).backgroundImage : null,
    };
  }), CARD_SEL);
}

export function normalizeSrc(src) {
  if (!src) return '';
  try {
    const u = new URL(src, 'https://dev.globalstatus.app');
    return u.pathname;
  } catch {
    return src.split('?')[0];
  }
}

/** Fetch each picture with the signed-in session; returns status and sha1 of the bytes. */
export async function fetchImages(page, srcs) {
  const out = [];
  for (const src of srcs) {
    if (!src) { out.push({ src, status: 0, hash: null }); continue; }
    let status = 0; let hash = null;
    for (let i = 0; i < 3; i += 1) {
      try {
        const r = await page.request.get(new URL(src, page.url()).href, { timeout: 60_000 });
        status = r.status();
        if (status < 500) {
          hash = createHash('sha1').update(await r.body()).digest('hex');
          break;
        }
      } catch { status = 0; }
      await sleep(4000);
    }
    out.push({ src, status, hash });
    await sleep(150);
  }
  return out;
}

export function duplicates(items, key) {
  const seen = new Map();
  for (const it of items) {
    const k = key(it);
    if (!k) continue;
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(it.title || it.id);
  }
  return [...seen.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => `${k} <- ${v.join(' | ')}`);
}

/** Record one check result line for the PR summary. */
/** Title of the running test, so results can be tied to the test that wrote them. */
function currentTest() {
  try { return test.info().title; } catch { return ''; }
}

export function record(site, check, ok, detail = '') {
  appendFileSync(`${RESULTS}results.jsonl`, JSON.stringify({ site, check, ok, detail: String(detail).slice(0, 600), test: currentTest(), at: new Date().toISOString() }) + '\n');
}

/** Soft-check wrapper: records pass/fail, then asserts so the test reports it. */
export function check(site, name, ok, detail = '') {
  record(site, name, ok, detail);
  expect(ok, `${site}: ${name}${detail ? ' — ' + detail : ''}`).toBeTruthy();
}
