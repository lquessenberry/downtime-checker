// Mobile UI 2/8: shared Presentation Mode mobile deck checks.
// Usage: GS_BASE=http://gs455-cms.ddev.site node tests/verify-presentation-mobile-deck.mjs
// The local /app domain comes from settings gs_app_domain (a site that uses the shared engine).
import { chromium } from '/workspace/gs433/pw-runner/node_modules/playwright-core/index.mjs';

const base = process.env.GS_BASE || 'http://gs455-cms.ddev.site';
let pass = 0;
let fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w <= 800, isMobile: w <= 800 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/app/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.SitePresentation && window.SitePresentation.open());
  await page.waitForTimeout(2500);
  return { ctx, page, errors };
}

const state = (page) => page.evaluate(() => {
  const ov = document.querySelector('.sp-overlay');
  if (!ov) return { open: false };
  const deck = ov.querySelector('[data-gs-mobile-pres-deck]');
  const visible = (el) => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none';
  const cards = [...ov.querySelectorAll('.sp-card')];
  const shownCards = cards.filter(visible);
  const targets = [...ov.querySelectorAll('button, a, select, input, [role=button]')].filter(visible);
  const small = targets.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; })
    .map((b) => (b.className || b.tagName) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
  const selectBtns = deck ? [...deck.querySelectorAll('[data-gs-mobile-pres-cat]')].filter(visible) : [];
  const api = deck && deck.gsMobileUiPresentationDeck;
  return {
    open: true,
    deck: !!deck,
    ready: !!(deck && deck.getAttribute('data-gs-mobile-ready')),
    rows: ov.querySelectorAll('.sp-row').length,
    visibleRows: [...ov.querySelectorAll('.sp-row')].filter(visible).length,
    cards: cards.length,
    shownCards: shownCards.length,
    options: deck ? deck.querySelectorAll('[data-gs-mobile-deck-select] option').length : 0,
    category: api ? api.category && deck.querySelector('[data-gs-mobile-deck-select]').value : null,
    index: api ? api.index() : null,
    count: api ? api.count() : null,
    selectBtns: selectBtns.map((b) => b.getAttribute('data-gs-mobile-pres-cat')),
    small,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ovOverflowX: ov.scrollWidth - ov.clientWidth,
    pickerScroll: (ov.querySelector('.sp-picker-body') || ov).scrollHeight,
    important: [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.cssText.includes('gs-mobile-pres') && r.cssText.includes('!important')); } catch (e) { return false; } }),
    gspCtl: !!ov.querySelector('.gs-mobile-pres-deck .gsp-ctl'),
    viewport: document.querySelector('meta[name=viewport]')?.content || '',
  };
});

for (const [w, h] of [[360, 740], [390, 844]]) {
  const tag = w + 'x' + h + ' ';
  const { ctx, page, errors } = await open(w, h);
  let s = await state(page);
  check(tag + 'picker opens', s.open);
  check(tag + 'deck is folded in', s.deck && s.ready, JSON.stringify(s));
  check(tag + 'category rows hidden', s.rows > 0 && s.visibleRows === 0, s.visibleRows + '/' + s.rows);
  check(tag + 'one card at a time', s.shownCards === 1, 'shown ' + s.shownCards + ' of ' + s.cards);
  check(tag + 'category select lists every row', s.options === s.rows + 1, s.options + ' options, ' + s.rows + ' rows');
  check(tag + 'Select Category hidden for All categories', s.selectBtns.length === 0, s.selectBtns.join(','));
  check(tag + 'no tap target under 44px in picker', s.small.length === 0, s.small.slice(0, 6).join(' | '));
  check(tag + 'no horizontal overflow', s.overflowX <= 0 && s.ovOverflowX <= 0, s.overflowX + '/' + s.ovOverflowX);
  check(tag + 'no !important in mobile deck CSS', !s.important);
  check(tag + 'viewport keeps browser zoom', /width=device-width/.test(s.viewport) && !/user-scalable\s*=\s*no/.test(s.viewport) && !/maximum-scale\s*=\s*1/.test(s.viewport), s.viewport);

  // Next button moves to the next card.
  await page.locator('[data-gs-mobile-pres-deck] [data-gs-mobile-deck-next]').click();
  await page.waitForTimeout(600);
  s = await state(page);
  check(tag + 'Next moves to card 2', s.index === 1 && s.shownCards === 1, 'index ' + s.index);

  // Keyboard on the deck track.
  await page.locator('[data-gs-mobile-pres-deck] [data-gs-mobile-deck-track]').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(600);
  s = await state(page);
  check(tag + 'ArrowRight moves to card 3', s.index === 2, 'index ' + s.index);

  // Choose a category.
  const cat = await page.evaluate(() => document.querySelectorAll('[data-gs-mobile-deck-select] option')[1].value);
  await page.selectOption('[data-gs-mobile-pres-deck] [data-gs-mobile-deck-select]', cat);
  await page.waitForTimeout(800);
  s = await state(page);
  const inCat = await page.evaluate((c) => [...document.querySelectorAll('[data-gs-mobile-pres-deck] [data-gs-mobile-deck-track] > .sp-card')].filter((x) => x.getAttribute('data-gs-mobile-category') === c).length, cat);
  check(tag + 'category filters the deck', s.category === cat && s.count === inCat && s.shownCards === 1, JSON.stringify({ cat, count: s.count, inCat, shown: s.shownCards }));
  check(tag + 'Select Category shown for chosen category', s.selectBtns.length === 1 && s.selectBtns[0] === cat, s.selectBtns.join(','));

  // Select Category selects that category's cards through the engine.
  await page.locator('[data-gs-mobile-pres-deck] [data-gs-mobile-pres-cat="' + cat + '"]').click();
  await page.waitForTimeout(1500);
  s = await state(page);
  const selected = await page.evaluate(() => document.querySelectorAll('.sp-overlay .sp-card.is-selected, .sp-overlay .sp-card[aria-pressed="true"], .sp-overlay .sp-card.selected').length);
  check(tag + 'Select Category selects cards', selected > 0, 'selected ' + selected);
  check(tag + 'deck survives re-render and keeps category', s.deck && s.category === cat, JSON.stringify({ deck: s.deck, category: s.category }));

  // Search re-renders the picker; deck stays, category resets.
  const search = page.locator('.sp-overlay [data-sp-search]').first();
  if (await search.count()) {
    await search.fill('a');
    await page.waitForTimeout(1500);
    s = await state(page);
    check(tag + 'deck survives search re-render', s.open && (s.cards === 0 || (s.deck && s.visibleRows === 0)), JSON.stringify({ deck: s.deck, cards: s.cards, rows: s.visibleRows }));
    await search.fill('');
    await page.waitForTimeout(1500);
  }

  // Present on a card opens the player.
  const present = page.locator('[data-gs-mobile-pres-deck] [data-gs-mobile-deck-track] .sp-card [data-sp="present-one"]').first();
  if (await present.count()) {
    await present.click({ force: true });
  } else {
    await page.locator('.sp-overlay [data-sp="start"]').first().click({ force: true });
  }
  await page.waitForTimeout(2500);
  const player = await page.evaluate(() => {
    const ov = document.querySelector('.sp-overlay');
    const pb = ov && ov.querySelector('.sp-player-body');
    if (!pb) return { player: false };
    const visible = (el) => el.offsetParent !== null;
    const small = [...ov.querySelectorAll('button, a, [role=button]')].filter(visible).filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; })
      .map((b) => (b.getAttribute('aria-label') || b.className || b.tagName) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
    return { player: true, small, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, deck: !!ov.querySelector('[data-gs-mobile-pres-deck]') };
  });
  check(tag + 'player opens', player.player, JSON.stringify(player));
  check(tag + 'no tap target under 44px in player', player.player && player.small.length === 0, (player.small || []).slice(0, 6).join(' | '));
  check(tag + 'no horizontal overflow in player', player.overflowX <= 0, String(player.overflowX));

  // Back to the deck.
  const back = page.locator('.sp-overlay [data-sp="deck"], .sp-overlay [data-sp="back"]').first();
  if (await back.count()) {
    await back.click({ force: true });
    await page.waitForTimeout(1500);
    s = await state(page);
    check(tag + 'returning to the picker shows the deck again', s.deck && s.visibleRows === 0, JSON.stringify({ deck: s.deck, rows: s.visibleRows }));
  }

  // Grow past 800px: original rows come back.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1500);
  const wide = await page.evaluate(() => {
    const ov = document.querySelector('.sp-overlay');
    if (!ov || ov.querySelector('.sp-player-body')) return { skip: true };
    return { deck: !!ov.querySelector('[data-gs-mobile-pres-deck]'), rows: ov.querySelectorAll('.sp-row').length, visibleRows: [...ov.querySelectorAll('.sp-row')].filter((r) => r.offsetParent !== null).length, cardsInRows: ov.querySelectorAll('.sp-row .sp-track > .sp-card').length, cards: ov.querySelectorAll('.sp-card').length, selectInActions: ov.querySelectorAll('.sp-row .sp-row-actions [data-sp="select-cat"]').length };
  });
  if (!wide.skip) {
    check(tag + 'widening past 800px restores category rows', !wide.deck && wide.rows > 0 && wide.visibleRows === wide.rows && wide.cardsInRows === wide.cards, JSON.stringify(wide));
  }
  check(tag + 'no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// Desktop: unchanged, no deck.
{
  const { ctx, page, errors } = await open(1440, 900);
  const s = await state(page);
  check('1440x900 picker opens', s.open);
  check('1440x900 no mobile deck', !s.deck);
  check('1440x900 category rows visible', s.rows > 0 && s.visibleRows === s.rows, s.visibleRows + '/' + s.rows);
  check('1440x900 no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
