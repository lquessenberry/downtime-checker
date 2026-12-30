import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = (process.env.GS_NAV_BASE_URL || '').replace(/\/$/, '');
const sites = (process.env.GS_SITES || 'globalstatus,globalbiblehistory,noglobe,globalsims,quietearth,globalhistory,globalwarhistory,globalbigfootsightings,sdr-mesh').split(',');
const shots = process.env.GS_NAV_SCREENSHOTS || '';

test.use({ storageState: process.env.GS_NAV_STORAGE_STATE || { cookies: [], origins: [] } });

async function visit(page, site) {
  await page.goto(base + '/_dev/site/' + site + '.app', { waitUntil: 'domcontentloaded' });
  let response;
  for (let attempt = 0; attempt < 4; attempt++) {
    response = await page.goto(base + '/app?brand_preview=' + site + '.app', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() < 500) break;
    await page.waitForTimeout(2000 * (attempt + 1));
  }
  expect(response.status()).toBe(200);
  await expect(page.locator('[data-gs-web-app]')).toHaveAttribute('data-gs-web-app', site === 'sdr-mesh' ? 'sdr_mesh' : site);
  await expect(page.locator('header.gsb-header .gsn')).toBeAttached({ timeout: 60000 });
  await expect(page.locator('header.gsb-header .gsn')).not.toHaveAttribute('hidden', '');
}

async function shot(page, site, name, testInfo) {
  const file = shots ? path.join(shots, site, name + '.png') : testInfo.outputPath(name + '.png');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
}

function group(page, id) {
  return page.locator('.gsn-dropdown[data-gsn-group="' + String(id).replace(/"/g, '\\"') + '"]');
}

async function openDrawer(page, width, touch = false) {
  if (width > 1020) return;
  const drawer = page.locator('[data-gsb-menu-drawer]');
  if (!(await drawer.evaluate(e => e.classList.contains('is-open')))) {
    const toggle = page.locator('[data-gsb-menu-toggle]');
    if (touch) await toggle.tap(); else await toggle.click();
  }
  await expect(drawer).toBeVisible();
}

async function openGroup(page, width, id, touch = false) {
  await openDrawer(page, width, touch);
  const g = group(page, id);
  const button = g.locator(':scope > .gsn-toggle');
  const act = async loc => { if (touch) await loc.tap(); else await loc.click(); };
  const more = page.locator('.gsn-more');
  if (await g.evaluate(e => !!e.parentElement.closest('.gsn-more'))) {
    const mb = more.locator(':scope > .gsn-toggle');
    if (await mb.getAttribute('aria-expanded') !== 'true') {
      await act(mb);
    }
    await expect(mb).toHaveAttribute('aria-expanded', 'true');
  }
  if (await button.getAttribute('aria-expanded') !== 'true') await act(button);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(g.locator(':scope > .gsn-panel')).toBeVisible();
  return g;
}

async function closeMenus(page) {
  for (let i = 0; i < 5; i++) {
    const open = await page.locator('.gsn-toggle[aria-expanded="true"]').count();
    if (!open) break;
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('.gsn-toggle[aria-expanded="true"]')).toHaveCount(0);
  await page.mouse.move(2, 700);
}

async function layout(page) {
  return page.evaluate(() => {
    const visible = e => !!(e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    const rect = e => {
      const r = e.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) };
    };
    const problems = [];
    const header = document.querySelector('header.gsb-header');
    const controls = [...header.querySelectorAll('.nav > .brand, .nav-actions > *, .gsn > .gsn-plain, .gsn > .gsn-dropdown > .gsn-toggle')].filter(visible);
    for (const e of controls) {
      const r = rect(e);
      if (r.left < -1 || r.right > innerWidth + 1) problems.push('Control outside screen: ' + e.textContent.trim());
      if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') problems.push('Clipped control: ' + e.textContent.trim());
    }
    const bar = [...header.querySelectorAll('.nav > .brand, .nav .gsn > .gsn-plain, .nav .gsn > .gsn-dropdown > .gsn-toggle, .nav-actions > *')].filter(visible);
    for (let i = 0; i < bar.length; i++) for (let j = i + 1; j < bar.length; j++) {
      if (bar[i].contains(bar[j]) || bar[j].contains(bar[i])) continue;
      const a = rect(bar[i]), b = rect(bar[j]);
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) {
        problems.push('Overlapping controls: ' + bar[i].textContent.trim() + ' / ' + bar[j].textContent.trim());
      }
    }
    for (const outer of document.querySelectorAll('.gsn > .gsn-dropdown > .gsn-panel:not([hidden])')) {
      const r = rect(outer);
      if (innerWidth > 1020 && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) {
        problems.push('Dropdown outside screen: ' + JSON.stringify(r));
      }
      if (outer.scrollWidth > outer.clientWidth + 2) problems.push('Dropdown scrolls horizontally');
      const x = Math.max(1, Math.min(innerWidth - 2, (r.left + r.right) / 2));
      const y = Math.max(1, Math.min(innerHeight - 2, r.top + 15));
      const hit = document.elementFromPoint(x, y);
      if (innerWidth > 1020 && hit && !outer.contains(hit)) problems.push('Dropdown covered by ' + hit.tagName + '.' + hit.className);
      for (const item of outer.querySelectorAll('.gsn-item')) {
        if (visible(item) && item.scrollWidth > item.clientWidth + 2) {
          problems.push('Clipped item: ' + item.textContent.trim());
          break;
        }
      }
    }
    return problems;
  });
}

async function removedLinks(page, site) {
  const result = await page.evaluate(() => {
    const collect = selector => [...document.querySelectorAll(selector)].filter(a => !a.closest('.gsn-dropdown')).map(a => ({
      text: a.textContent.trim(), href: a.getAttribute('href') || '',
    }));
    return {
      header: collect('header.gsb-header a'),
      headerText: [...document.querySelectorAll('header.gsb-header nav.links, header.gsb-header [data-gsb-menu-drawer]')].map(n =>
        [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent.trim()).join(' ')).join(' '),
      footer: collect('footer.brand-foot a'),
    };
  });
  for (const area of ['header', 'footer']) {
    expect(result[area].filter(a => a.text === 'News' || /^\/news(?:\/|\?|$)/.test(a.href)), area + ' News links').toEqual([]);
    expect(result[area].some(a => a.text === 'Wiki'), area + ' keeps Wiki').toBe(true);
  }
  expect(result.header.filter(a => a.href.endsWith('#layers'))).toEqual([]);
  if (site === 'globalbiblehistory') {
    expect([...result.header, ...result.footer].filter(a => a.href.endsWith('#layers') || /^The \d+ layers$/.test(a.text))).toEqual([]);
  }
  expect(result.headerText.trim()).toBe('');
}

test.beforeAll(() => {
  if (!base) throw new Error('Set GS_NAV_BASE_URL to a globalstatus-cms-multidev preview.');
  const u = new URL(base);
  if (!/^globalstatus-cms-multidev-[a-z0-9-]+\.fly\.dev$/.test(u.hostname)) {
    throw new Error('These tests only run against a multidev preview.');
  }
});

for (const site of sites) {
  test(site + ': category dropdowns at 1920, 1440, 1020 and 412, and Presentation Mode', async ({ browser }, testInfo) => {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      storageState: process.env.GS_NAV_STORAGE_STATE || undefined,
      hasTouch: true,
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await visit(page, site);
      const initial = await page.evaluate(() => window.GSCategoryNav.getGroups().map(g => ({
        id: g.id, label: g.label,
        count: g.sections.reduce((n, s) => n + s.items.length, 0),
      })));
      expect(initial.length).toBeGreaterThan(0);
      if (site === 'globalbiblehistory') {
        const missing = await page.evaluate(() => {
          const covered = new Set(window.GSCategoryNav.getGroups().flatMap(g => g.sections.flatMap(s => s.items.map(i => String(i.id)))));
          const c = window.GS_APP_DATA_STATE?.siteCatalog || window.GS_WEB_APP?.catalog || {};
          const hidden = new Set(c.hidden_layers || []);
          return Object.keys(window.BibleReader.catalog.layers).filter(id => !covered.has(id) && !hidden.has(id) && c.layer_overrides?.[id]?.hidden !== true);
        });
        expect(missing, 'Every Bible layer is in a dropdown').toEqual([]);
        for (const label of ['Prophecy', 'Parables', 'Time Periods', 'Miracles', 'Journeys', 'Archaeology & Church History', 'Study tools']) {
          expect(initial.map(g => g.label)).toContain(label);
        }
      }
      if (site === 'globalhistory' || site === 'globalwarhistory') {
        expect(initial[0].label).toMatch(/^United States/);
      }

      // Choose the smallest group for interaction checks to keep rendering quick.
      const selected = initial.slice().sort((a, b) => a.count - b.count)[0];

      for (const width of [1920, 1440, 1020, 412]) {
        await test.step(width + 'px', async () => {
          await page.setViewportSize({ width, height: width === 1920 ? 1080 : width === 1440 ? 900 : 915 });
          await page.waitForTimeout(350);
          await page.evaluate(() => window.scrollTo(0, 0));
          await removedLinks(page, site);
          const touch = width === 412;
          await openDrawer(page, width, touch);

          if (width === 1440) {
            await expect(page.locator('.gsn > .gsn-dropdown:visible')).toHaveCount(1);
            await expect(page.locator('.gsn-more > .gsn-toggle')).toBeVisible();
            await expect(page.locator('.gsn-more .gsn-dropdown')).toHaveCount(initial.length);
          }
          if (width <= 1020) {
            await expect(page.locator('[data-gsb-menu-drawer] .gsn')).toBeVisible();
          }
          if (width === 1920) {
            const direct = page.locator('.gsn > .gsn-dropdown:not(.gsn-more) > .gsn-toggle').first();
            await page.mouse.move(2, 700);
            await direct.hover();
            await expect(direct).toHaveAttribute('aria-expanded', 'true');
            await page.mouse.move(2, 700);
            await expect(direct).toHaveAttribute('aria-expanded', 'false');
          }

          // Keyboard: native buttons respond to Enter and Space.
          const keyboard = width === 1440
            ? page.locator('.gsn-more > .gsn-toggle')
            : width === 1920
              ? page.locator('.gsn > .gsn-dropdown:not(.gsn-more) > .gsn-toggle').first()
              : group(page, selected.id).locator(':scope > .gsn-toggle');
          await keyboard.focus();
          await page.keyboard.press('Enter');
          await expect(keyboard).toHaveAttribute('aria-expanded', 'true');
          await page.keyboard.press('Escape');
          await expect(keyboard).toHaveAttribute('aria-expanded', 'false');
          await expect(keyboard).toBeFocused();
          await page.keyboard.press('Space');
          await expect(keyboard).toHaveAttribute('aria-expanded', 'true');
          await page.keyboard.press('Escape');
          await expect(keyboard).toHaveAttribute('aria-expanded', 'false');
          await page.mouse.move(2, 700);

          // Open every category and confirm that its items render and fit.
          const current = await page.evaluate(() => window.GSCategoryNav.getGroups().map(g => ({
            id: g.id,
            items: g.sections.flatMap(s => s.items.map(i => String(i.id))),
          })));
          for (const g of current) {
            const el = await openGroup(page, width, g.id, touch);
            const rendered = await el.locator(':scope > .gsn-panel [data-gsn-item]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-gsn-item')));
            expect(rendered).toEqual(g.items);
            expect(await layout(page), site + ' ' + width + ' ' + g.id).toEqual([]);
          }
          await closeMenus(page);

          // Screenshot a representative category.
          const representative = site === 'globalbiblehistory'
            ? initial.find(g => g.id === 'prophecy')
            : site.endsWith('history') ? initial[0]
            : initial.find(g => g.count >= 3 && g.count <= 30) || initial[0];
          await openGroup(page, width, representative.id, touch);
          expect(await layout(page)).toEqual([]);
          await shot(page, site, String(width), testInfo);

          // Outside click or tap closes the menu.
          if (touch) {
            await page.touchscreen.tap(8, 905);
            await expect(page.locator('.gsn-toggle[aria-expanded="true"]')).toHaveCount(0);
            await expect(page.locator('[data-gsb-menu-drawer]')).not.toHaveClass(/is-open/);
          }
          else {
            // Pick a point near the bottom edge outside the panel.
            const point = await page.evaluate(() => {
              for (const [x, y] of [[8, innerHeight - 8], [innerWidth - 8, innerHeight - 8]]) {
                if (!document.elementFromPoint(x, y)?.closest('.gsn')) return { x, y };
              }
              return { x: 8, y: innerHeight - 8 };
            });
            await page.mouse.click(point.x, point.y);
            await expect(page.locator('.gsn-toggle[aria-expanded="true"]')).toHaveCount(0);
          }
        });
      }

      await test.step('select an item', async () => {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.waitForTimeout(350);
        const chosen = site === 'globalbiblehistory' ? initial.find(g => g.id === 'prophecy') : selected;
        const el = await openGroup(page, 1920, chosen.id);
        const candidates = el.locator(':scope > .gsn-panel [data-gsn-item]');
        const index = await candidates.evaluateAll(nodes => nodes.findIndex(n => {
          const href = n.getAttribute('href');
          return !href || new URL(href, location.href).origin === location.origin;
        }));
        expect(index).toBeGreaterThanOrEqual(0);
        const item = candidates.nth(index);
        const id = await item.getAttribute('data-gsn-item');
        const label = (await item.textContent()).trim();
        await page.evaluate(() => {
          window.__gsnChanges = 0;
          window.__gsnObserver = new MutationObserver(records => { window.__gsnChanges += records.length; });
          window.__gsnObserver.observe(document.querySelector('[data-gs-web-app]'), { subtree: true, childList: true, attributes: true, characterData: true });
        });
        const before = page.url();
        await item.click();
        await expect(page.locator('.gsn-toggle[aria-expanded="true"]')).toHaveCount(0);
        await expect.poll(async () => (await page.evaluate(() => window.__gsnChanges)) > 0 || page.url() !== before,
          { message: site + ' selecting ' + label + ' updates the Website View' }).toBe(true);
        if (site === 'globalbiblehistory') {
          await expect.poll(() => decodeURIComponent(new URL(page.url()).hash)).toContain('layer=' + id);
        }
        await page.evaluate(() => window.__gsnObserver.disconnect());
      });

      await test.step('Presentation Mode', async () => {
        await page.goto(base + '/app?brand_preview=' + site + '.app', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('header.gsb-header .gsn')).toBeVisible({ timeout: 60000 });
        let btn = page.locator('#open-presentation');
        if (site === 'globalbiblehistory') {
          const el = await openGroup(page, 1920, 'study');
          await el.locator('[data-gsn-item="btl-presentation-mode"]').click();
          btn = page.getByRole('button', { name: /Start Presentation|Presentation Mode|Launch Presentation|Open Presentation/i }).filter({ visible: true }).first();
          await page.waitForTimeout(1500);
        }
        else {
          await expect(btn).toBeVisible();
        }
        if (site !== 'globalbiblehistory' || await btn.count()) await btn.click();
        await expect.poll(() => page.evaluate(() => {
          const txt = document.body.innerText || '';
          const marker = /Start Presentation/.test(txt) && /Showing \d+ of \d+/.test(txt) || /Choose What to Present/.test(txt);
          const overlay = [...document.querySelectorAll('[class*="presentation"], [id*="presentation"], [class^="sp-"], [role="dialog"]')]
            .some(e => e.getBoundingClientRect().height > 200 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
          return marker || overlay;
        }), { timeout: 30000 }).toBe(true);
        await page.waitForTimeout(800);
        await shot(page, site, 'presentation', testInfo);

        // The navigation must not paint over an open full-screen presentation.
        const covered = await page.evaluate(() => {
          const overlays = [...document.querySelectorAll('#sp-overlay, .sp-overlay, [id*="presentation"], [class*="presentation"], [role="dialog"]')]
            .filter(e => {
              const r = e.getBoundingClientRect(), c = getComputedStyle(e);
              return c.position === 'fixed' && r.width >= innerWidth * .9 && r.height >= innerHeight * .8 && c.display !== 'none' && c.visibility !== 'hidden';
            });
          if (!overlays.length) return false;
          const headerPoint = document.elementFromPoint(innerWidth / 2, 20);
          return !!headerPoint && !!headerPoint.closest('header.gsb-header');
        });
        expect(covered, 'Presentation Mode is not covered by the top bar').toBe(false);
      });
      expect(errors.filter(e => /Category navigation|GSCategoryNav|gsn-/i.test(e))).toEqual([]);
    }
    catch (e) {
      await shot(page, site, 'failure', testInfo).catch(() => {});
      throw e;
    }
    finally {
      await context.close();
    }
  });
}
