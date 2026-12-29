// Shared helpers for the read-only dev preview checks.
import { expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, appendFileSync } from 'node:fs';
import { baseUrl, credentials } from './sites.mjs';

export const SHOTS = process.env.GS_SHOTS || new URL('./screenshots/', import.meta.url).pathname;
export const RESULTS = new URL('./results/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
mkdirSync(RESULTS, { recursive: true });

/** Layer / entry picture cards. Most sites use article.card; globalbiblehistory uses a.pictured-card. */
export const CARD_SEL = 'article.card, a.pictured-card';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET a page, retrying dev's occasional 503 / network errors. */
export async function open(page, url, tries = 4) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      if (res && res.status() < 500) return res;
      last = new Error(`${url} answered ${res ? res.status() : 'nothing'}`);
    } catch (e) {
      last = e;
    }
    await sleep(6000);
  }
  throw last;
}

/** Sign in through the Drupal login form. Returns the status trail. */
export async function login(page, site) {
  const base = baseUrl(site);
  const { user, password } = credentials();
  await open(page, `${base}/user/login`);
  await page.fill('#edit-name', user);
  await page.fill('#edit-pass', password);
  await page.click('#edit-submit', { noWaitAfter: true });
  await page.waitForURL((u) => !/\/user\/login/.test(u.pathname), { timeout: 90_000 }).catch(() => {});
  await page.waitForLoadState('domcontentloaded', { timeout: 90_000 }).catch(() => {});
  const cookies = await page.context().cookies();
  const session = cookies.some((c) => /^S?SESS/.test(c.name));
  // Stop the whole run if Drupal's flood control has blocked the account, so retries
  // do not pile on more failed attempts. Never retry a failed login.
  if (!session) {
    const body = await page.content().catch(() => '');
    if (/temporarily blocked|Flood control/i.test(body)) {
      throw new Error('Drupal flood control has temporarily blocked the test account login; stopping so no more attempts are made.');
    }
  }
  return { url: page.url(), session };
}

/** Console errors and uncaught exceptions, tagged with the URL that caused them. */
export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push({ kind: 'pageerror', text: String(e.message).slice(0, 300), url: page.url() }));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const loc = m.location() || {};
    errors.push({ kind: 'console', text: m.text().slice(0, 300), src: loc.url || '', url: page.url() });
  });
  return errors;
}

const THIRD_PARTY = /tile|arcgis|openstreetmap|opentopomap|basemaps|carto|googleapis|gstatic|fonts\.|youtube|ytimg|googletagmanager|doubleclick|adsbygoogle/i;

/** Errors that come from our own code or assets (third-party tiles/fonts left out). */
export function ourErrors(errors) {
  return errors.filter((e) => {
    const where = `${e.src || ''} ${e.text}`;
    if (THIRD_PARTY.test(where)) return false;
    if (/favicon/i.test(where)) return false;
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
export function record(site, check, ok, detail = '') {
  appendFileSync(`${RESULTS}results.jsonl`, JSON.stringify({ site, check, ok, detail: String(detail).slice(0, 600), at: new Date().toISOString() }) + '\n');
}

/** Soft-check wrapper: records pass/fail, then asserts so the test reports it. */
export function check(site, name, ok, detail = '') {
  record(site, name, ok, detail);
  expect(ok, `${site}: ${name}${detail ? ' — ' + detail : ''}`).toBeTruthy();
}
