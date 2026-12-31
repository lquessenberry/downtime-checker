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
      // Wait for visible card pictures to finish decoding in the browser, then read their loaded state again.
      // Lazy pictures can still be loading after the scroll; wait up to 30 s for them to settle.
      await page.waitForFunction((sel) => [...document.querySelectorAll(sel)].filter((c) => c.offsetParent !== null)
        .map((c) => c.querySelector('img')).filter(Boolean).every((img) => img.complete), CARD_SEL, { timeout: 30_000 }).catch(() => {});
      await page.evaluate(async (sel) => {
        const imgs = [...document.querySelectorAll(sel)].filter((c) => c.offsetParent !== null).map((c) => c.querySelector('img')).filter(Boolean);
        await Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
      }, CARD_SEL).catch(() => {});
      const decoded = await cardImages(page);
      const fetched = await fetchImages(page, withImg.map((c) => c.currentSrc || c.src));
      const bad = fetched.filter((f) => f.status !== 200);
      const undecoded = decoded.filter((c) => c.src && c.visible && !c.loaded);
      check(site, 'card pictures load (200 and decoded)', withImg.length === cards.length && bad.length === 0 && undecoded.length === 0,
        `${withImg.length}/${cards.length} cards have a picture; not 200: ${bad.map((b) => `${b.src} (${b.status})`).join(', ')}; not decoded in the browser: ${undecoded.map((c) => c.title || c.src).join(', ')}`);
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
      for (let k = 0; k < n; k += 1) {
        const id = await inputs.nth(k).getAttribute('id');
        if (id === 'search') input = inputs.nth(k);
      }
      if (site === 'globalbiblehistory') {
        // This site's search shows a dropdown of results instead of hiding the catalog cards.
        const dropdown = () => page.evaluate(() => {
          const box = document.querySelector('.search-results');
          if (!box) return { visible: false, results: 0, text: '' };
          return { visible: box.offsetParent !== null, results: box.querySelectorAll('.search-result').length, text: (box.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120) };
        });
        await input.fill('Daniel');
        await page.waitForTimeout(1800);
        const hit = await dropdown();
        await input.fill('zzqx-no-such-layer-zzqx');
        await page.waitForTimeout(1800);
        const miss = await dropdown();
        await input.fill('');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(1000);
        const cleared = await dropdown();
        const ok = hit.visible && hit.results > 0 && miss.visible && miss.results === 0 && /no matching/i.test(miss.text) && !cleared.visible;
        check(site, 'search dropdown shows results', ok, `"Daniel" ${hit.results} results (visible ${hit.visible}); nonsense ${miss.results} results "${miss.text}"; cleared visible ${cleared.visible}`);
        return;
      }
      const visibleCards = () => page.locator(VISIBLE_CARDS).count();
      const before = await visibleCards();
      // A nonsense term must hide cards; a word from a card title can match every card (e.g. a category name).
      await input.fill('zzqx-no-such-layer-zzqx');
      await page.waitForTimeout(1500);
      const none = await visibleCards();
      await input.fill('');
      await page.waitForTimeout(1200);
      const restored = await visibleCards();
      const ok = before > 0 && none < before && restored === before;
      check(site, 'search filters cards', ok, `before ${before}, nonsense ${none}, cleared ${restored}`);
    });

    test(`${site}: Play in 2D shows the layer on the map`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      if (site === 'globalbiblehistory') {
        // Catalog layout: no Play in 2D buttons. Opening a category card shows that category instead.
        const card = page.locator('a.pictured-card[href^="#cat="]').first();
        if (!(await card.count())) { check(site, 'catalog category card opens', false, 'no category card (#cat=) found'); return; }
        const href = await card.getAttribute('href');
        await card.click();
        await page.waitForTimeout(3000);
        const st = await page.evaluate(() => ({ hash: location.hash, h: [...document.querySelectorAll('h1, h2, h3')].filter((e) => e.offsetParent !== null).map((e) => (e.textContent || '').trim().slice(0, 50)).slice(0, 6) }));
        check(site, 'catalog category card opens', st.hash === href, `clicked ${href}; now ${st.hash}; headings ${JSON.stringify(st.h)}`);
        return;
      }
      const chipSel = '.gs-active-chip, .active-chip';
      const chipTexts = () => page.locator(chipSel).allTextContents().then((a) => a.map((t) => t.replace(/[×x]\s*$/, '').trim()));
      const before = await chipTexts();
      // globalsims labels the button "Run in 2D"; other sites use "Play in 2D".
      const label = /^\s*(Play|Run) in 2D\s*$/i;
      let cards = page.locator('article.card');
      let how = 'card button';
      if (!(await cards.locator('button, a').filter({ hasText: label }).count())) {
        const browse = page.locator('article.card [data-category], article.card button.card-image').first();
        if (await browse.count()) {
          await browse.click().catch(() => {});
          await page.waitForTimeout(2500);
        }
        cards = page.locator('article.card');
        how = 'button after opening a category';
      }
      const n = await cards.count();
      let clicked = null;
      let already = null;
      for (let k = 0; k < n; k += 1) {
        const card = cards.nth(k);
        const btn = card.locator('button, a').filter({ hasText: label }).first();
        if (!(await btn.count()) || !(await btn.isVisible())) continue;
        const title = ((await card.locator('h3, h4, .card-title').first().textContent().catch(() => '')) || '').trim().replace(/\s+/g, ' ');
        // Skip a card whose layer is already on the map, so the click has something to add.
        if (title && before.some((c) => c && (c.includes(title) || title.includes(c)))) { already = already || title; continue; }
        await btn.scrollIntoViewIfNeeded().catch(() => {});
        await btn.click();
        clicked = title || `card ${k}`;
        break;
      }
      if (clicked === null) { check(site, 'Play in 2D shows the layer on the map', false, `no Play/Run in 2D button on a card that is not already on the map${already ? ` (already on: ${already})` : ''}`); return; }
      await page.waitForTimeout(3500);
      const after = await chipTexts();
      const added = after.filter((c) => !before.includes(c));
      // globalhistory opens the entry popup on the map instead of adding a chip.
      const popup = await page.locator('#pres-read').isVisible().catch(() => false);
      const ok = added.length > 0 || popup;
      check(site, 'Play in 2D shows the layer on the map', ok, `${how}; clicked "${clicked}"; chips before [${before.join(', ')}], after [${after.join(', ')}]; entry popup visible ${popup}`);
    });

    test(`${site}: Presentation Mode opens`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      let btn = page.locator('#open-presentation');
      if (site === 'globalbiblehistory') {
        // Catalog layout: the "Presentation Mode + Laser Pointer" study-tool card opens it.
        btn = page.locator('a.pictured-card[href="#layer=btl-presentation-mode"]:visible');
      }
      if (!(await btn.count())) { check(site, 'Presentation Mode opens', false, site === 'globalbiblehistory' ? 'no Presentation Mode + Laser Pointer card' : 'no #open-presentation button'); return; }
      await btn.first().click();
      // The globalbiblehistory Presentation Mode view can take longer than 3 s to render.
      await page.waitForTimeout(site === 'globalbiblehistory' ? 8000 : 3000);
      const opened = await page.evaluate(() => {
        const txt = document.body.innerText || '';
        const marker = (/Start Presentation/.test(txt) && /Showing \d+ of \d+/.test(txt)) || /Choose What to Present/.test(txt);
        const overlay = [...document.querySelectorAll('[class*="presentation"], [id*="presentation"], [class^="sp-"], [role="dialog"]')]
          .some((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 200);
        return { marker, overlay };
      });
      check(site, 'Presentation Mode opens', opened.marker || opened.overlay, JSON.stringify(opened));
    });

    test(`${site}: Open in 3D from a layer card opens the globe with sidebar=collapsed`, async ({ page }) => {
      const l = await login(page, site);
      check(site, '3D link opens the globe', l.session, 'login as the test user');
      await openApp(page, site);
      // globalbiblehistory's catalog cards have no 3D link; its globe buttons ("Open 3D Globe") sit outside the cards.
      const selector = site === 'globalbiblehistory'
        ? 'a'
        : 'article.card a, a.pictured-card, .pictured-card a';
      const collect = () => page.evaluate(({ selector, catalog }) => [...document.querySelectorAll(selector)]
        .filter((a) => (catalog
          ? a.offsetParent !== null && /globe/i.test(a.textContent || '') && /^\/(app\/)?globe\/?/.test(a.getAttribute('href') || '')
          : /open in 3d/i.test(a.textContent || '') || /\/app\/globe/i.test(a.getAttribute('href') || '')))
        .map((a) => ({ href: a.getAttribute('href'), text: (a.textContent || '').trim() })), { selector, catalog: site === 'globalbiblehistory' });
      let links = await collect();
      if (!links.length && site !== 'globalbiblehistory') {
        const browse = page.locator('article.card [data-category], article.card button.card-image').first();
        if (await browse.count()) { await browse.click().catch(() => {}); await page.waitForTimeout(2500); }
        links = await collect();
      }
      // Prerequisites are normal assertions: missing links or a globe that does not open are real failures.
      check(site, '3D link opens the globe', links.length > 0, links.length ? `${links.length} globe links` : 'no Open in 3D / globe link found');
      const target = new URL(links[0].href, base).href;
      const res = await open(page, target);
      await page.waitForTimeout(4000);
      const landed = new URL(page.url());
      check(site, '3D link opens the globe', res.status() < 400 && !/\/user\/login/.test(landed.pathname),
        `opened ${links[0].href} -> ${res.status()} ${landed.pathname}${landed.search}`);
      // Known issue #959: only the sidebar=collapsed assertion is an expected failure, and only while it fails.
      const missing = links.filter((x) => !/[?&]sidebar=collapsed\b/.test(x.href || ''));
      test.fail(site !== 'globalstatus' && missing.length > 0, 'Known issue #959: card "Open in 3D" links lack sidebar=collapsed');
      check(site, '3D link has sidebar=collapsed (known issue #959)', missing.length === 0,
        `${links.length} globe links, ${missing.length} without sidebar=collapsed (e.g. ${missing[0] ? missing[0].href : '-'})`);
    });

    test(`${site}: basemap switcher and Full Screen exist`, async ({ page }) => {
      await login(page, site);
      await openApp(page, site);
      if (site === 'globalbiblehistory') {
        // Catalog layout: the landing has no map. Check the catalog itself instead.
        const cat = await page.evaluate(() => ({
          eras: document.querySelectorAll('a.era.pictured-card').length,
          categories: document.querySelectorAll('a.category-card.pictured-card').length,
          tools: document.querySelectorAll('a.tool-link.pictured-card').length,
          nav: [...document.querySelectorAll('button.nav-link')].filter((b) => b.offsetParent !== null).map((b) => (b.textContent || '').trim().replace(/\s+/g, ' ')),
          globe: [...document.querySelectorAll('a')].some((a) => a.offsetParent !== null && /^\/app\/globe\/?$/.test(a.getAttribute('href') || '')),
        }));
        const ok = cat.eras > 0 && cat.categories > 0 && cat.tools > 0 && cat.nav.length >= 3 && cat.globe;
        check(site, 'catalog layout renders (era, category and study-tool cards, menus, 3D globe link)', ok, JSON.stringify(cat));
        return;
      }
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
      // Known issue #960: the test user can open its own profile edit page and the support request form.
      const support = await open(page, `${base}/support/new`);
      const supportForm = await page.locator('form#gs-support-request, form.gs-support-request').count();
      record(site, 'support request form not shown (known issue #960)', !(support.status() === 200 && supportForm > 0), `/support/new ${support.status()}, support forms ${supportForm}`);
      test.fail(true, 'Known issue #960: own profile edit page is open to the test user');
      check(site, 'own profile edit blocked (known issue #960)', e.status() === 403, `${editPath} ${e.status()}, edit fields ${hasForm}`);
    });
  });
}
