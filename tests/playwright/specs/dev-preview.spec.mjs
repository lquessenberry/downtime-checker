// Read-only checks of each dev.<domain> Website View, signed in as the view-only dev user.
// Nothing here creates, edits or deletes content.
import { test, expect } from '@playwright/test';
import { SITES, baseUrl } from '../sites.mjs';
import {
  SHOTS, open, login, trackErrors, ourErrors, openApp, loadLazyImages, cardImages,
  normalizeSrc, fetchImages, duplicates, check, record, CARD_SEL,
} from '../helpers.mjs';

const VISIBLE_CARDS = CARD_SEL.split(', ').map((c) => `${c}:visible`).join(', ');
const VISIBLE_CARD_TITLES = CARD_SEL.split(', ').flatMap((c) => ['h3', 'h4', '.card-title'].map((t) => `${c}:visible ${t}`)).join(', ');

const only = (process.env.GS_SITES || '').split(',').map((s) => s.trim()).filter(Boolean);
const sites = only.length ? SITES.filter((s) => only.includes(s)) : SITES;

const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1366', width: 1366, height: 768 },
  { name: '390', width: 390, height: 844 },
];

for (const site of sites) {
  test.describe(site, () => {
    const base = baseUrl(site);

    test(`${site}: anonymous visitors are sent to the Drupal login`, async ({ page }) => {
      const res = await open(page, `${base}/app/`);
      const url = new URL(page.url());
      check(site, 'anon /app/ goes to /user/login', url.pathname === '/user/login', `${res.status()} ${url.pathname}`);
    });

    test(`${site}: login as the test user, /app/ loads without our console errors`, async ({ page }) => {
      const errors = trackErrors(page);
      const l = await login(page, site);
      check(site, 'login works', l.session && !/\/user\/login/.test(l.url), l.url.replace(base, ''));
      const res = await openApp(page, site);
      check(site, '/app/ 200', res.status() === 200, String(res.status()));
      const ours = ourErrors(errors);
      check(site, 'no console errors from our code', ours.length === 0, ours.map((e) => `${e.kind}: ${e.text} (${e.src || ''})`).join(' || '));
      const globe = await open(page, `${base}/app/globe/`);
      await page.waitForTimeout(3000);
      const gurl = new URL(page.url());
      check(site, '/app/globe/ loads for the test user', globe.status() < 400 && !/\/user\/login/.test(gurl.pathname), `${globe.status()} ${gurl.pathname}${gurl.search}`);
    });

    test(`${site}: home page main button goes to /app/, not the globe`, async ({ page }) => {
      await login(page, site);
      await open(page, `${base}/`);
      await page.waitForTimeout(2500);
      const ctas = await page.evaluate(() => [...document.querySelectorAll('a')]
        .filter((a) => a.offsetParent !== null && /(^|\s)(gsb-btn--primary|gsb-btn|cta|hero-[a-z-]*btn)(\s|$)/.test(String(a.className)))
        .map((a) => ({ href: a.getAttribute('href') || '', cls: String(a.className), text: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) })));
      const primary = ctas.filter((c) => /primary|cta/.test(c.cls));
      const pick = primary.length ? primary : ctas;
      const toApp = pick.some((c) => /^\/app\/?(\?|#|$)/.test(c.href));
      const toGlobe = pick.some((c) => /globe/i.test(c.href) && !/\/app\//.test(c.href));
      check(site, 'home main button goes to /app/', toApp && !toGlobe, JSON.stringify(pick.slice(0, 4)));
    });

    test(`${site}: layer cards render, pictures load, no picture is shared`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      await loadLazyImages(page);
      const cards = await cardImages(page);
      check(site, 'layer cards render', cards.length > 0, `${cards.length} cards`);
      const withImg = cards.filter((c) => c.src);
      const fetched = await fetchImages(page, withImg.map((c) => c.currentSrc || c.src));
      const bad = fetched.filter((f) => f.status !== 200);
      check(site, 'card pictures load (200)', withImg.length === cards.length && bad.length === 0,
        `${withImg.length}/${cards.length} cards have a picture; not 200: ${bad.map((b) => `${b.src} (${b.status})`).join(', ')}`);
      const bySrc = duplicates(withImg, (c) => normalizeSrc(c.src));
      check(site, 'no two cards share a picture (src)', bySrc.length === 0, bySrc.join(' ; '));
      const hashed = withImg.map((c, i) => ({ ...c, hash: fetched[i] && fetched[i].hash }));
      const byHash = duplicates(hashed, (c) => c.hash);
      check(site, 'no two cards share a picture (hash)', byHash.length === 0, byHash.map((d) => d.replace(/^[0-9a-f]+ <- /, 'same bytes <- ')).join(' ; '));
    });

    test(`${site}: search filters cards`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      const inputs = page.locator('input[type="search"]:visible');
      const n = await inputs.count();
      if (!n) { check(site, 'search filters cards', false, 'no visible search box'); return; }
      let input = inputs.first();
      for (let i = 0; i < n; i += 1) {
        const id = await inputs.nth(i).getAttribute('id');
        if (id === 'search') input = inputs.nth(i);
      }
      const visibleCards = () => page.locator(VISIBLE_CARDS).count();
      const before = await visibleCards();
      const sample = await page.locator(VISIBLE_CARD_TITLES).first().textContent().catch(() => '');
      const word = (sample || '').trim().split(/\s+/).filter((w) => w.length > 3)[0] || 'map';
      await input.fill(word);
      await page.waitForTimeout(1500);
      const after = await visibleCards();
      await input.fill('zzqx-no-such-layer-zzqx');
      await page.waitForTimeout(1500);
      const none = await visibleCards();
      await input.fill('');
      await page.waitForTimeout(1200);
      const restored = await visibleCards();
      const ok = before > 0 && after < before && none < after && restored === before;
      check(site, 'search filters cards', ok, `before ${before}, "${word}" ${after}, nonsense ${none}, cleared ${restored}`);
    });

    test(`${site}: Play in 2D adds an "on the map" chip`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      const chipSel = '.gs-active-chip, .active-chip';
      const before = await page.locator(chipSel).count();
      let play = page.locator('article.card button, article.card a, .pictured-card button').filter({ hasText: /^\s*Play in 2D\s*$/i });
      let how = 'card Play in 2D';
      if (!(await play.count())) {
        const browse = page.locator('article.card [data-category], article.card button.card-image').first();
        if (await browse.count()) {
          await browse.click().catch(() => {});
          await page.waitForTimeout(2500);
        }
        play = page.locator('button, a').filter({ hasText: /^\s*Play in 2D\s*$/i });
        how = 'Play in 2D after opening a category';
      }
      const count = await play.count();
      if (!count) { check(site, 'Play in 2D adds chips', false, 'no Play in 2D button found'); return; }
      let clicked = false;
      for (let i = 0; i < count && !clicked; i += 1) {
        if (await play.nth(i).isVisible()) { await play.nth(i).click(); clicked = true; }
      }
      await page.waitForTimeout(3000);
      const after = await page.locator(chipSel).count();
      const chipsText = await page.locator('.gs-active-chips').first().textContent().catch(() => '');
      check(site, 'Play in 2D adds chips', clicked && after > before, `${how}; chips before ${before}, after ${after}; ${(chipsText || '').trim().replace(/\s+/g, ' ').slice(0, 120)}`);
    });

    test(`${site}: Presentation Mode opens`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      const btn = page.locator('#open-presentation');
      if (!(await btn.count())) { check(site, 'Presentation Mode opens', false, 'no #open-presentation button'); return; }
      await btn.first().click();
      await page.waitForTimeout(3000);
      const opened = await page.evaluate(() => {
        const txt = document.body.innerText || '';
        const marker = /Start Presentation/.test(txt) && /Showing \d+ of \d+/.test(txt);
        const overlay = [...document.querySelectorAll('[class*="presentation"], [id*="presentation"], [class^="sp-"], [role="dialog"]')]
          .some((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 200);
        return { marker, overlay };
      });
      check(site, 'Presentation Mode opens', opened.marker || opened.overlay, JSON.stringify(opened));
    });

    test(`${site}: Open in 3D from a layer card opens the globe with sidebar=collapsed`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      const collect = () => page.evaluate(() => [...document.querySelectorAll('article.card a, a.pictured-card, .pictured-card a')]
        .filter((a) => /open in 3d/i.test(a.textContent || '') || /\/app\/globe/i.test(a.getAttribute('href') || ''))
        .map((a) => ({ href: a.getAttribute('href'), text: (a.textContent || '').trim() })));
      let links = await collect();
      if (!links.length) {
        const browse = page.locator('article.card [data-category], article.card button.card-image').first();
        if (await browse.count()) { await browse.click().catch(() => {}); await page.waitForTimeout(2500); }
        links = await collect();
      }
      if (!links.length) { check(site, '3D link from a card has sidebar=collapsed', false, 'no Open in 3D link on a card'); return; }
      const missing = links.filter((l) => !/[?&]sidebar=collapsed\b/.test(l.href || ''));
      const target = new URL(links[0].href, base).href;
      const res = await open(page, target);
      await page.waitForTimeout(4000);
      const landed = new URL(page.url());
      const ok = missing.length === 0 && res.status() < 400 && !/\/user\/login/.test(landed.pathname);
      check(site, '3D link from a card has sidebar=collapsed', ok,
        `${links.length} card 3D links, ${missing.length} without sidebar=collapsed (e.g. ${missing[0] ? missing[0].href : '-'}); opened ${links[0].href} -> ${res.status()} ${landed.pathname}${landed.search}`);
    });

    test(`${site}: basemap switcher and Full Screen exist`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      const found = await page.evaluate(() => {
        const vis = (e) => e && (e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
        const baseButtons = [...document.querySelectorAll('[data-base], [data-basemap]')];
        const selects = [...document.querySelectorAll('select')].filter((s) => /base/i.test(`${s.id} ${s.getAttribute('aria-label') || ''} ${s.name}`) || /aerial|satellite/i.test(s.textContent || ''));
        const labels = [...document.querySelectorAll('label, span, button')].filter((e) => /^\s*base ?map\s*$/i.test(e.textContent || ''));
        const full = [...document.querySelectorAll('button, a')].filter((e) => /full ?screen/i.test(`${e.textContent || ''} ${e.getAttribute('aria-label') || ''} ${e.title || ''} ${e.id}`));
        return {
          basemap: baseButtons.length + selects.length + labels.length,
          basemapVisible: [...baseButtons, ...selects, ...labels].some(vis),
          full: full.length,
          fullVisible: full.some(vis),
        };
      });
      check(site, 'basemap switcher exists', found.basemap > 0, JSON.stringify(found));
      check(site, 'Full Screen exists', found.full > 0, JSON.stringify(found));
    });

    test(`${site}: screenshots at 1920, 1366 and 390`, async ({ page }) => {
      await login(page, site);
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await openApp(page, site);
        const file = `${SHOTS}${site}-${vp.name}.png`;
        await page.screenshot({ path: file, fullPage: false });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        record(site, `screenshot ${vp.name}`, true, `horizontal overflow ${overflow}px`);
      }
      expect(true).toBeTruthy();
    });

    test(`${site}: test user cannot reach admin, write, comment or contact forms`, async ({ page }) => {
      await login(page, site);
      const denied = [];
      for (const p of ['/admin', '/node/add', '/admin/content', '/admin/people', '/admin/config', '/admin/structure']) {
        const res = await open(page, `${base}${p}`);
        if (res.status() !== 403) denied.push(`${p} ${res.status()}`);
        await page.waitForTimeout(400);
      }
      check(site, 'admin pages return 403', denied.length === 0, denied.join(', '));

      const c = await open(page, `${base}/comment/reply/1`);
      check(site, 'comment reply page not available', [403, 404].includes(c.status()), String(c.status()));

      const ct = await open(page, `${base}/contact`);
      const contactForms = await page.locator('form textarea, form input[type="email"]').count();
      check(site, 'no contact form the test user can submit', contactForms === 0, `/contact ${ct.status()}, form fields ${contactForms}`);

      await open(page, `${base}/user`);
      const m = page.url().match(/\/user\/(\d+)/);
      if (!m) { check(site, 'own profile edit blocked', false, `could not find own user id (${page.url()})`); return; }
      const editPath = `/user/${m[1]}/edit`;
      const e = await open(page, `${base}${editPath}`);
      const hasForm = await page.locator('input[name="current_pass"], input[name="mail"]').count();
      check(site, 'own profile edit blocked', e.status() === 403, `${editPath} ${e.status()}, edit fields ${hasForm}`);
    });
  });
}
