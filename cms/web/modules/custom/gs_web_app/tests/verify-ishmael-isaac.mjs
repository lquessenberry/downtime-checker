#!/usr/bin/env node
import { chromium } from 'playwright-core';
const CHROME = process.env.GS_CHROME || '/usr/bin/google-chrome';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.GS_TEST_URL || 'http://127.0.0.1';
const SHOTS = process.env.GS_SHOTS_DIR || '';
const USER = process.env.GS_TEST_USER || '';
const PASS = process.env.GS_TEST_PASS || '';
const OVERRIDE = process.env.GS_OVERRIDE_DIR || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const studies = [
  {
    id: 'bp-isaac-son-of-promise', name: 'Isaac — Son of Promise', slug: 'isaac',
    required: ['Birth of Isaac', 'Genesis 22', 'Jacob and Esau', 'Twelve Tribes', 'Idumaea', 'Numbers 2', 'Lion of Judah', 'Cohen Modal Haplotype'],
    sections: ['ii-sec-biblical', 'ii-sec-isaac-heritage', 'ii-sec-timeline', 'ii-sec-gallery'],
    maps: ['ii-isaac-map'],
  },
  {
    id: 'bp-ishmael-twelve-princes', name: 'Ishmael — Father of Twelve Princes', slug: 'ishmael',
    required: ['Migration Map', 'Twelve Sons', 'Where Ishmael’s Descendants Are Today', 'Wilderness of Paran', 'Havilah', 'Shur'],
    sections: ['ii-sec-biblical', 'ii-sec-migration', 'ii-sec-places', 'ii-sec-today', 'ii-sec-timeline', 'ii-sec-gallery'],
    maps: ['ii-migration-map', 'ii-today-map'],
  },
  {
    id: 'bp-god-bible-vs-allah', name: 'God of the Bible vs. Allah', slug: 'comparison',
    required: ['Islam', 'Pickthall', 'Post-632 AD Spread of Islam', 'Pew Research Center'],
    sections: ['ii-sec-islam', 'ii-sec-compare', 'ii-sec-islam-map', 'ii-sec-pew', 'ii-sec-timeline', 'ii-sec-gallery'],
    maps: ['ii-today-map'],
  },
];

const browser = await chromium.launch({ headless: true, executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };
let cookies = null;

async function run() {
  const phone = process.env.GS_VIEWPORTS || 'desktop,phone';
  const all = {
    desktop: { viewport: { width: 1920, height: 1080 } },
    laptop: { viewport: { width: 1366, height: 768 } },
    phone: { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  };
  for (const mode of phone.split(',')) {
    const ctx = await browser.newContext(all[mode]);
    const page = await ctx.newPage();
    const label = mode + ': ';
    try {
      if (OVERRIDE) {
        await page.route('**/modules/custom/gs_web_app/assets/globalbiblehistory/**', async route => {
          const u = new URL(route.request().url());
          const rel = u.pathname.split('/modules/custom/gs_web_app/')[1];
          const candidates = [path.join(OVERRIDE, rel), process.env.GS_OVERRIDE_FALLBACK ? path.join(process.env.GS_OVERRIDE_FALLBACK, rel) : ''].filter(Boolean);
          const file = candidates.find(f => fs.existsSync(f) && fs.statSync(f).isFile());
          if (!file) return route.continue();
          const type = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' }[path.extname(file)] || 'application/octet-stream';
          return route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(file) });
        });
      }
      page.on('pageerror', e => failures.push(label + 'page error: ' + e.message));
      let appUrl = BASE + '/app/?brand_preview=globalbiblehistory.app';
      if (cookies) await ctx.addCookies(cookies);
      else if (USER && PASS) {
        await page.goto(BASE + '/user/login', { waitUntil: 'domcontentloaded', timeout: 45000 });
        if (await page.locator('#edit-name').count()) {
          await page.fill('#edit-name', USER);
          await page.fill('#edit-pass', PASS);
          await Promise.all([
            page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {}),
            page.click('#edit-submit'),
          ]);
        }
      }
      if (process.env.GS_SITE_SWITCH === '1') {
        await page.goto(BASE + '/_dev/site/globalbiblehistory.app', { waitUntil: 'domcontentloaded' });
        appUrl = BASE + '/app/';
      }
      cookies = await ctx.cookies();

      const featured = () => page.locator('#main #ii-home-people');
      async function home() {
        await page.goto(appUrl + '#home', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForFunction(() => document.querySelectorAll('#main .feature[data-ii-enhanced]').length >= 3, null, { timeout: 25000 });
      }
      async function verifyCards(container, where) {
        await container.waitFor({ state: 'attached', timeout: 20000 });
        await page.waitForFunction(() => document.querySelectorAll('#main .feature[data-ii-enhanced]').length >= 3, null, { timeout: 20000 });
        const info = await container.evaluate(el => {
          const prev = el.previousElementSibling;
          const grouped = prev && prev.classList.contains('ii-mobile-group') ? Array.from(prev.children) : [];
          return {
            legacy: !!(el.querySelector('[href*="#layer=bp-ishmael-isaac"]') || (grouped.length && prev.querySelector('[href*="#layer=bp-ishmael-isaac"]'))),
            cards: grouped.concat(Array.from(el.querySelectorAll(':scope > .feature'))).slice(0, 3).map(c => ({
              id: c.dataset.iiCardId,
              title: c.querySelector('h3')?.textContent.trim(),
              text: c.innerText,
              image: c.querySelector('img')?.getAttribute('src'),
            })),
          };
        });
        check(!info.legacy, label + where + ' still has the combined card');
        check(JSON.stringify(info.cards.map(c => c.id)) === JSON.stringify(studies.map(s => s.id)), label + where + ' order: ' + JSON.stringify(info.cards.map(c => c.title)));
        studies.forEach((s, i) => {
          const c = info.cards[i] || {};
          check(c.title === s.name, label + where + ' wrong title for ' + s.id);
          check(!/Read study/i.test(c.text || ''), label + where + ' Read study remains on ' + s.id);
          for (const action of ['Play in 2D', 'Open in 3D', 'Launch Presentation']) {
            check((c.text || '').includes(action), label + where + ' ' + s.id + ' missing ' + action);
          }
        });
        const images = info.cards.map(c => c.image);
        check(images.every(Boolean) && new Set(images).size === 3, label + where + ' card images are not unique');
      }

      await home();
      await verifyCards(featured(), 'Front-page People section');
      const placement = await page.evaluate(ids => {
        const groups = window.GSCategoryNav.bible(window.BibleReader.catalog);
        const result = {};
        ids.forEach(id => {
          result[id] = groups.filter(g => g.sections.some(sec => sec.items.some(it => it.id === id))).map(g => g.label);
        });
        const prophecy = Array.from(document.querySelectorAll('#main section.home-section')).find(sec => sec.querySelector('h2')?.textContent.trim() === 'Featured Prophecy Studies');
        return {
          result,
          featured: prophecy ? ids.filter(id => prophecy.querySelector('[href*="' + id + '"]')) : ids,
          home: document.getElementById('ii-home-people')?.closest('section')?.querySelector('h2')?.textContent.trim(),
          categories: window.BibleReader.catalog.categories.filter(c => c.layers.some(id => ids.includes(id))).map(c => ({ id: c.id, label: c.label })),
        };
      }, studies.map(s => s.id));
      console.log(label + 'placement:', JSON.stringify(placement));
      check(placement.featured.length === 0, label + 'cards remain in Featured Prophecy Studies');
      check(placement.home === 'People, Atlas & Archaeology', label + 'unexpected front-page section: ' + placement.home);
      studies.forEach(s => {
        const expected = s.slug === 'ishmael' ? ['Journeys', 'People & Events'] : ['People & Events'];
        check(JSON.stringify([...placement.result[s.id]].sort()) === JSON.stringify(expected), label + s.id + ' navigation placement: ' + placement.result[s.id].join(','));
      });
      check(placement.categories.length === 1 && placement.categories[0].id === 'bible-events', label + 'unexpected catalog categories');
      if (SHOTS && mode === 'phone') {
        const group = page.locator('#main .ii-mobile-group');
        check(await group.locator('.feature').count() === 3, label + 'phone group missing cards');
        await group.locator('img').evaluateAll(imgs => Promise.all(imgs.map(i => {
          i.loading = 'eager';
          return i.complete ? null : new Promise(r => { i.onload = r; i.onerror = r; });
        })));
        await group.scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const imgs = Array.from(document.querySelectorAll('#main .ii-mobile-group img'));
          return imgs.length === 3 && imgs.every(i => i.complete && i.naturalWidth > 0);
        }, null, { timeout: 15000 });
        await page.waitForTimeout(800);
        const box = await group.evaluate(el => {
          window.scrollTo({ top: window.scrollY + el.closest('section').querySelector('h2').getBoundingClientRect().top - 150, behavior: 'instant' });
          const section = el.closest('section');
          const h = section.querySelector('h2').getBoundingClientRect();
          const g = el.getBoundingClientRect();
          return { x: 0, y: Math.max(0, h.top - 10), width: window.innerWidth, height: g.bottom - h.top + 22 };
        });
        // Temporary taller capture keeps the fixed header above the section.
        await page.screenshot({ path: path.join(SHOTS, 'featured-three-cards-phone-412.png'), fullPage: false,
          clip: await (async () => {
            await page.setViewportSize({ width: 412, height: 1600 });
            return await group.evaluate(el => {
              const h = el.closest('section').querySelector('h2');
              window.scrollTo({ top: window.scrollY + h.getBoundingClientRect().top - 150, behavior: 'instant' });
              const a = h.getBoundingClientRect(), b = el.getBoundingClientRect();
              return { x: 0, y: Math.max(0, a.top - 10), width: 412, height: b.bottom - a.top + 22 };
            });
          })() });
        await page.setViewportSize({ width: 412, height: 915 });
        check(!(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 4)), label + 'home horizontal overflow');
      }
      if (SHOTS && mode === 'desktop') {
        await featured().scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(SHOTS, '01-frontpage-card-1920.png') });
      }

      for (const s of studies) {
        await page.goto('about:blank');
        await home();
        await page.locator('#main section.home-section .feature[data-ii-card-id="' + s.id + '"] h3').click();
        await page.waitForSelector('#ii-study-root[data-ii-study="' + s.id + '"]', { timeout: 20000 });
        await page.waitForTimeout(700);
        check((await page.title()).startsWith(s.name), label + s.id + ' wrong page title: ' + await page.title());
        check(await page.locator('#ii-popup-backdrop').count() === 0, label + s.id + ' opened as a popup');

        const result = await page.evaluate(async () => {
          const root = document.getElementById('ii-study-root');
          const imgs = Array.from(root.querySelectorAll('img'));
          imgs.forEach(i => { i.loading = 'eager'; });
          await Promise.race([
            Promise.all(imgs.map(i => i.complete ? null : new Promise(r => { i.onload = r; i.onerror = r; }))),
            new Promise(r => setTimeout(r, 10000)),
          ]);
          return {
            text: root.innerText,
            sections: Array.from(root.querySelectorAll(':scope > section')).map(e => e.id),
            links: Array.from(root.querySelectorAll('.ii-related')).slice(0, 1).flatMap(n => Array.from(n.querySelectorAll('a')).map(a => a.getAttribute('href'))),
            images: imgs.length,
            broken: imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src),
            overflow: document.documentElement.scrollWidth > window.innerWidth + 4,
            globe: Array.from(root.querySelectorAll('#ii-study-root a, a')).filter(a => (a.getAttribute('href') || '').startsWith('/app/globe/')).map(a => a.getAttribute('href')),
          };
        });
        check(JSON.stringify(result.sections) === JSON.stringify(s.sections), label + s.id + ' sections: ' + result.sections.join(','));
        for (const text of s.required) check(result.text.toLowerCase().includes(text.toLowerCase()), label + s.id + ' missing text: ' + text);
        const others = studies.filter(o => o.id !== s.id).map(o => '#layer=' + o.id);
        check(JSON.stringify([...result.links].sort()) === JSON.stringify([...others].sort()), label + s.id + ' related links incorrect');
        check(result.images >= 3 && result.broken.length === 0, label + s.id + ' broken or missing images: ' + JSON.stringify(result.broken) + ' total ' + result.images);
        check(!result.overflow, label + s.id + ' horizontal overflow');
        check(result.globe.some(h => new URL(h, BASE).searchParams.get('layer') === s.id), label + s.id + ' 3D link incorrect');
        if (s.slug !== 'comparison') check(!result.text.includes('Muslim Population Today — Pew'), label + s.id + ' contains Pew section');
        if (s.slug === 'comparison') {
          const red = await page.locator('#ii-study-root .ii-red').count();
          check(red >= 3, label + 'Expected >= 3 red-letter Christ passages, got ' + red);
        } else {
          check(await page.locator('#ii-family-tree').count() === 1, label + s.id + ' missing family tree');
        }
        for (const id of s.maps) {
          await page.locator('#' + id).scrollIntoViewIfNeeded();
          await page.waitForSelector('#' + id + ' .leaflet-pane', { state: 'attached', timeout: 10000 });
        }
        check(await page.locator('#ii-study-root [data-today-mode]').count() === 0, label + s.id + ' still combines today and Islam maps');

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(500);
        if (SHOTS && mode === 'desktop') await page.screenshot({ path: path.join(SHOTS, s.slug + '-page-top-1920.png') });

        await page.click('#ii-next-step');
        check(/Step \d+\//.test(await page.locator('#ii-play-status').innerText()), label + s.id + ' timeline step failed');
        await page.click('#ii-play-2d');
        check(/Pause/.test(await page.locator('#ii-play-2d').innerText()), label + s.id + ' Play in 2D failed');
        await page.click('#ii-play-2d');

        await page.locator('#ii-study-root [data-ii-photo]').first().click();
        await page.waitForSelector('#ii-popup-backdrop .ii-popup', { timeout: 5000 });
        check(await page.locator('#ii-popup-backdrop .ii-popup-resize').count() === 1, label + s.id + ' popup resize missing');
        await page.click('#ii-popup-backdrop [data-ii-ctl="full"]');
        check(await page.locator('#ii-popup-backdrop .ii-popup.is-fullscreen').count() === 1, label + s.id + ' popup fullscreen failed');
        await page.click('#ii-popup-backdrop [data-ii-ctl="min"]');
        check(await page.locator('#ii-popup-backdrop .ii-popup.is-minimized').count() === 1, label + s.id + ' popup minimize failed');
        await page.click('#ii-popup-backdrop [data-ii-ctl="close"]');

        await page.click('#ii-launch-pres');
        await page.waitForTimeout(1000);
        const pres = await page.evaluate(() => {
          const custom = document.querySelector('#ii-popup-backdrop .ii-popup.is-fullscreen');
          const dialog = document.querySelector('#study-presentation');
          const el = custom || dialog;
          return el ? { visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length), text: el.innerText.slice(0, 500) } : { visible: false, text: '' };
        });
        check(pres.visible, label + s.id + ' presentation did not open');
        console.log(label + s.slug + ' presentation:', JSON.stringify(pres.text.replace(/\s+/g, ' ').slice(0, 250)));
        if (SHOTS && mode === 'desktop' && s.slug === 'isaac') await page.screenshot({ path: path.join(SHOTS, '07-presentation-mode-1920.png') });

        // Related links navigate between the three full pages.
        await page.goto('about:blank');
        await page.goto(appUrl + '#layer=' + s.id, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#ii-study-root[data-ii-study="' + s.id + '"]');
        const next = studies[(studies.indexOf(s) + 1) % studies.length];
        await page.locator('#ii-study-root .ii-related a[href="#layer=' + next.id + '"]').first().click();
        await page.waitForSelector('#ii-study-root[data-ii-study="' + next.id + '"]', { timeout: 15000 });
      }

      await page.goto(appUrl + '#cat=bible-events', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#main h1')?.textContent.trim() === 'Biblical Events by Type');
      await verifyCards(page.locator('#main .features').first(), 'Biblical Events by Type');
      const headings = await page.locator('#main h1').allInnerTexts();
      check(headings.length === 1 && headings[0].trim() === 'Biblical Events by Type', label + 'category heading: ' + headings.join('|'));

      await page.goto(appUrl + '#cat=bible-prophecy', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#main h1')?.textContent.trim() === 'Prophecy');
      const prophecyCards = await page.evaluate(ids => ids.filter(id => document.querySelector('#main [href*="' + id + '"]')), studies.map(s => s.id));
      check(prophecyCards.length === 0, label + 'cards remain in Prophecy category: ' + prophecyCards.join(','));

      // Direct load and in-app navigation from the old bookmark.
      await page.goto('about:blank');
      await page.goto(appUrl + '#layer=bp-ishmael-isaac', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#ii-study-root[data-ii-study="bp-isaac-son-of-promise"]', { timeout: 20000 });
      check(page.url().endsWith('#layer=bp-isaac-son-of-promise'), label + 'legacy direct URL: ' + page.url());
      await page.evaluate(() => { location.hash = '#layer=bp-god-bible-vs-allah'; });
      await page.waitForSelector('#ii-study-root[data-ii-study="bp-god-bible-vs-allah"]');
      await page.evaluate(() => { location.hash = '#layer=bp-ishmael-isaac'; });
      await page.waitForSelector('#ii-study-root[data-ii-study="bp-isaac-son-of-promise"]', { timeout: 20000 });
      check(page.url().endsWith('#layer=bp-isaac-son-of-promise'), label + 'legacy in-app URL: ' + page.url());

      // Every card's presentation button opens that card's own study.
      for (const s of studies) {
        await page.goto('about:blank');
        await home();
        const c = page.locator('#main section.home-section .feature[data-ii-card-id="' + s.id + '"]');
        const links = await c.locator('a[href^="/app/globe/"]').evaluateAll(as => as.map(a => a.getAttribute('href')));
        if (links.length) check(links.every(l => l.includes('layer=' + s.id)), label + s.id + ' card 3D link: ' + links.join(','));
        await c.getByRole('button', { name: /Launch Presentation/ }).click();
        await page.waitForTimeout(1000);
        const shown = await page.evaluate(() => {
          const el = document.querySelector('#ii-popup-backdrop .ii-popup.is-fullscreen') || document.querySelector('#study-presentation');
          return el && (el.offsetWidth || el.offsetHeight) ? (el.getAttribute('data-sp-layer') || '') + ' ' + el.innerText.slice(0, 400) : '';
        });
        check(!!shown, label + s.id + ' card presentation did not open');
        if (shown) {
          const other = studies.filter(o => o.id !== s.id).find(o => shown.startsWith(o.id + ' '));
          check(!other, label + s.id + ' card presentation opened another study');
          if (/^bp-/.test(shown)) check(shown.startsWith(s.id + ' '), label + s.id + ' card presentation mismatch: ' + shown.split(' ')[0]);
        }
      }
    } catch (e) {
      failures.push(label + e.message);
    } finally {
      await ctx.close();
    }
  }
}

try {
  await run();
} finally {
  await browser.close();
}
if (failures.length) {
  console.error('FAILURES:', failures);
  process.exit(1);
}
console.log('ALL THREE STUDY PLAYWRIGHT CHECKS PASSED');
