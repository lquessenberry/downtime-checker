
// Browser checks shared by the map-layers verification suite.
const TRACKER = () => {
          const proto = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
          if (!proto) return;
          const frames = new WeakMap();
          window.__gsMarkerFrames = frames;
          const state = c => {
            if (!frames.has(c)) frames.set(c, { circles: 0, labels: [] });
            return frames.get(c);
          };
          const arc = proto.arc, clear = proto.clearRect, fillRect = proto.fillRect, fillText = proto.fillText;
          function resetIfFull(c, x, y, w, h) {
            const m = c.getTransform();
            if (Math.abs(w * m.a) >= c.canvas.width * 0.8 && Math.abs(h * m.d) >= c.canvas.height * 0.8) {
              frames.set(c.canvas, { circles: 0, labels: [] });
            }
          }
          proto.clearRect = function (x, y, w, h) {
            resetIfFull(this, x, y, w, h);
            return clear.apply(this, arguments);
          };
          proto.fillRect = function (x, y, w, h) {
            if (this.canvas.id === 'disc') resetIfFull(this, x, y, w, h);
            return fillRect.apply(this, arguments);
          };
          proto.arc = function (x, y, r, a, b) {
            if (r > 0 && Math.abs(b - a) >= Math.PI * 1.9) {
              const m = this.getTransform();
              const px = m.a * x + m.c * y + m.e, py = m.b * x + m.d * y + m.f;
              if (px >= 0 && py >= 0 && px <= this.canvas.width && py <= this.canvas.height) state(this.canvas).circles++;
            }
            return arc.apply(this, arguments);
          };
          const rect = proto.rect;
          proto.rect = function (x, y, w, h) {
            if (this.canvas.id === 'map' && w > 0 && h > 0 && w <= 100 && h <= 100) {
              const m = this.getTransform();
              const px = m.a * x + m.e, py = m.d * y + m.f;
              if (px >= 0 && py >= 0 && px <= this.canvas.width && py <= this.canvas.height) state(this.canvas).circles++;
            }
            return rect.apply(this, arguments);
          };
          proto.fillText = function (text, x, y) {
            if (this.canvas.id === 'disc' || this.canvas.id === 'sims-map') {
              const m = this.getTransform();
              const px = m.a * x + m.c * y + m.e, py = m.b * x + m.d * y + m.f;
              const s = state(this.canvas);
              if (px >= 0 && py >= 0 && px <= this.canvas.width && py <= this.canvas.height && s.labels.length < 300) s.labels.push(String(text));
            }
            return fillText.apply(this, arguments);
          };
        };
function cardApi() {
  if (window.__gsCardTest) return;
  const selector = 'article.card, article.layer-card, article.feature, [data-gbh-card], .gsp-home-card';
  const cards = () => [...document.querySelectorAll(selector)].filter((e, i, a) => !a.some(o => o !== e && o.contains(e)));
  const keyOf = c => {
    const attr = ['data-gbh-card', 'data-layer-card', 'data-layer', 'data-card', 'data-id'].find(a => c.hasAttribute(a));
    const title = (c.querySelector('h2,h3,h4')?.textContent || '').trim();
    return attr ? attr + '=' + c.getAttribute(attr) : String(c.className) + ':' + title;
  };
  const actions = c => {
    const box = [...c.querySelectorAll('.card-actions,.card-footer,.feature-actions')];
    return box.flatMap(b => [...b.querySelectorAll('button,a')]);
  };
  const text = e => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const shown = e => {
    if (!e || !e.isConnected) return false;
    const r = e.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    return getComputedStyle(e).visibility !== 'hidden' && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }));
  };
  const maps = () => {
    const candidates = [...document.querySelectorAll('.leaflet-container, #disc, #sims-map, .gsp-map, .gbv-map, .jie-map, .lom-map, .ha-map, #map-stage.map-fallback')];
    const found = [];
    const sims = document.querySelector('#sims-map');
    for (let e of candidates) {
      if (e.closest('#sp-overlay,.sp-overlay,#study-presentation')) continue;
      // The Bible map and the simulator canvas are drawn over a Leaflet tile map.
      const stage = e.closest('#map-stage');
      if (stage) e = stage;
      if (sims && (e.id === 'sims-tiles')) e = sims;
      if (!shown(e)) continue;
      if (!found.includes(e)) found.push(e);
    }
    return found.filter(e => !found.some(o => o !== e && o.contains(e)));
  };
  const markers = key => {
    let count = 0;
    const p = window.GSMapLayersProviders?.[key]?.();
    const leaflet = p && p.getMap ? p.getMap() : null;
    if (key === 'globalbiblehistory' && window.BibleReader?.state?.route === 'layer') {
      return [...document.querySelectorAll('#map-stage #map-svg .map-pin')].filter(shown).length;
    }
    if (key === 'noglobe') {
      const c = document.querySelector('#disc');
      const f = c && window.__gsMarkerFrames?.get(c);
      if (!c || !shown(c) || !f) return 0;
      return f.labels.length ? f.labels.filter(t => t.trim()).length : 0;
    }
    if (key === 'globalsims' || key === 'sdr_mesh' || key === 'globalbigfootsightings' || key === 'globalstatus' || key === 'quietearth') {
      let canvasCount = 0;
      for (const c of document.querySelectorAll('canvas')) {
        if (c.classList.contains('gs-mlg-globe-canvas') || !shown(c)) continue;
        const f = window.__gsMarkerFrames?.get(c);
        if (f) canvasCount += f.circles;
      }
      count += canvasCount;
    }
    for (const m of maps()) {
      for (const e of m.querySelectorAll('.leaflet-marker-icon,.leaflet-overlay-pane path,.leaflet-overlay-pane circle')) {
        if (e.matches('.leaflet-marker-icon')) {
          if (shown(e)) count++;
        } else {
          const d = e.getAttribute('d') || '';
          if ((e.tagName.toLowerCase() === 'circle' || /a\s*[\d.]+,[\d.]+\s+0\s+1[, ]0/.test(d)) && e.getAttribute('fill') !== 'none' && shown(e)) count++;
        }
      }
    }
    if (leaflet && typeof leaflet.eachLayer === 'function') {
      let points = 0;
      const walk = layer => {
        if (!layer) return;
        if (typeof layer.eachLayer === 'function' && typeof layer.getLatLng !== 'function') {
          layer.eachLayer(walk);
        } else if (typeof layer.getLatLng === 'function') {
          const ll = layer.getLatLng();
          if (ll && Number.isFinite(ll.lat) && Number.isFinite(ll.lng)) points++;
        }
      };
      if (!count) leaflet.eachLayer(walk);
      if (!count && points) {
        // Only accept canvas-rendered points when the canvas actually contains drawing.
        const draws = maps().some(m => [...m.querySelectorAll('canvas')].some(c => {
          const f = window.__gsMarkerFrames?.get(c);
          return shown(c) && f && f.circles > 0;
        }));
        if (draws) count += points;
      }
    }
    return count;
  };
  window.__gsCardTest = { cards, keyOf, actions, text, shown, maps, markers };
}

const CARD_SELECTOR_WAIT = 'article.card, article.layer-card, article.feature, [data-gbh-card], .gsp-home-card';

export async function verifyCardActionsAndMaps({ browser, BASE, DOMAINS, check }) {
  async function open(d, width) {
    const phone = width === 412;
    const ctx = await browser.newContext({ viewport: { width, height: phone ? 915 : 1080 }, colorScheme: 'dark', hasTouch: phone, isMobile: phone });
    await ctx.addInitScript(TRACKER);
    await ctx.addInitScript(cardApi);
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE + '/app/?brand_preview=' + d.domain, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(key => {
      try { return !!window.GSMapLayersProviders?.[key]?.() && !!window.GSMapControls; } catch (e) { return false; }
    }, d.key, { timeout: 30000 });
    await page.waitForSelector(CARD_SELECTOR_WAIT, { state: 'attached', timeout: 30000 });
    await page.evaluate(key => {
      window.GSMapControls.setMapHidden(false, false);
      window.GSMobileView?.show?.();
    }, d.key);
    await page.waitForTimeout(700);
    return { ctx, page, errs };
  }

  const inspect = (page, allowGlobe) => page.evaluate(allowGlobe => {
    const t = window.__gsCardTest;
    return t.cards().map(c => {
      const a = t.actions(c);
      const read = a.filter(e => /^Read study/i.test(t.text(e)));
      const play = a.filter(e => /^(Play in 2D|Hide from 2D map|View in 2D)$/i.test(t.text(e)));
      const three = a.filter(e => /^Open in 3D/i.test(t.text(e)));
      const globe = three.length && !!(three[0].getAttribute('href') || '').includes('/app/globe/');
      return {
        key: t.keyOf(c),
        title: (c.querySelector('h2,h3,h4')?.textContent || '').trim(),
        ok: read.length === 1 && play.length === 1 && (allowGlobe ? three.length === 1 && globe : three.length === 0),
        actions: a.map(t.text).filter(Boolean),
      };
    });
  }, allowGlobe);

  const mapList = page => page.evaluate(() => window.__gsCardTest.maps().map(e => e.id ? '#' + e.id : '.' + String(e.className).split(' ').slice(0, 2).join('.')));

  async function waitMaps(page, timeout = 8000) {
    const end = Date.now() + timeout;
    let list = [];
    do {
      list = await mapList(page);
      if (list.length === 1) return list;
      await page.waitForTimeout(200);
    } while (Date.now() < end);
    return list;
  }

  async function run(d, width) {
    let session;
    const buttonLabel = width + ' ' + d.domain + ' every study and layer card has the required actions';
    const playLabel = width + ' ' + d.domain + ' every card Play in 2D renders markers';
    const mapLabel = width + ' ' + d.domain + ' every study or layer page has exactly one map';
    try {
      session = await open(d, width);
      const { page, errs } = session;
      const all = new Map();
      const bad = [];
      const collect = async route => {
        const list = await inspect(page, d.allowGlobe);
        for (const c of list) {
          if (!c.ok) bad.push({ route, ...c });
          if (!all.has(c.key)) all.set(c.key, { ...c, route });
        }
      };
      await collect('home');

      const mapChecks = [];
      if (d.key === 'globalbiblehistory') {
        const categories = await page.evaluate(() => window.BibleReader.catalog.categories.map(c => c.id));
        for (const cat of categories) {
          await page.evaluate(cat => { location.hash = '#cat=' + encodeURIComponent(cat); }, cat);
          await page.waitForFunction(cat => window.BibleReader.state.route === 'cat' && (window.BibleReader.state.cat === cat || window.BibleReader.state.id === cat), cat, { timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(250);
          await collect('cat=' + cat);
        }
      } else {
        // Include lazy history sections by scrolling through the page.
        await page.evaluate(async () => {
          for (const e of document.querySelectorAll('[id^="era-"], #layer-cards')) e.scrollIntoView({ block: 'center', behavior: 'instant' });
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(300);
        await collect('home');
      }
      check(buttonLabel, all.size > 0 && bad.length === 0, JSON.stringify({ cards: all.size, bad: bad.slice(0, 8) }));

      const failedPlays = [];
      let played = 0;
      for (const c of all.values()) {
        try {
          if (d.key === 'globalbiblehistory') {
            await page.evaluate(async () => {
              if (window.BibleReader.state.route !== 'home') location.hash = '#home';
            });
            await page.waitForFunction(() => window.BibleReader.state.route === 'home' && !!window.GSMapLayersProviders.globalbiblehistory().getMap(), null, { timeout: 10000 });
          }
          await page.evaluate(async key => {
            const p = window.GSMapLayersProviders[key]();
            if (p.clearAll) await p.clearAll();
            // Close any detail or presentation window left by the previous card.
            for (const b of document.querySelectorAll('#sp-overlay [data-sp="close"], #study-presentation [data-sp="close"], #ha-player [data-ha="close"]')) {
              if (window.__gsCardTest.shown(b)) b.click();
            }
            window.GSMapControls.setMapHidden(false, false);
            window.GSMapControls.setMode('2d');
            window.GSMobileView?.show?.();
          }, d.key);

          let route = c.route;
          const exists = () => page.evaluate(k => window.__gsCardTest.cards().some(c => window.__gsCardTest.keyOf(c) === k), c.key);
          if (!(await exists()) && d.key === 'globalbiblehistory' && route !== 'home') {
            await page.evaluate(route => { location.hash = '#' + route; }, route);
            await page.waitForTimeout(200);
          }
          if (!(await exists())) {
            await page.evaluate(() => {
              for (const e of document.querySelectorAll('[id^="era-"], #layer-cards')) e.scrollIntoView({ block: 'center', behavior: 'instant' });
            });
            await page.waitForTimeout(300);
          }

          const clicked = await page.evaluate(({ key, k }) => {
            const t = window.__gsCardTest;
            const card = t.cards().find(c => t.keyOf(c) === k);
            if (!card) return false;
            const button = t.actions(card).find(e => /^(Play in 2D|Hide from 2D map|View in 2D)$/i.test(t.text(e)));
            if (!button) return false;
            // History and war sites keep their overview markers; switch those off
            // through the card itself when necessary is not possible, so toggle only
            // the card being tested.
            if (/^Hide from 2D map$/i.test(t.text(button))) button.click();
            const again = t.cards().find(c => t.keyOf(c) === k);
            const next = again && t.actions(again).find(e => /^Play in 2D$/i.test(t.text(e)));
            if (!next) return false;
            next.click();
            return true;
          }, { key: d.key, k: c.key });
          if (!clicked) throw new Error('Play in 2D button not found');
          await page.waitForTimeout(250);

          let count = 0, maps = [];
          const end = Date.now() + 7000;
          do {
            const result = await page.evaluate(key => {
              const t = window.__gsCardTest;
              if (innerWidth <= 760) window.GSMobileView?.show?.();
              const m = t.maps()[0];
              if (m) m.scrollIntoView({ block: 'center', behavior: 'instant' });
              return { count: t.markers(key), maps: t.maps().map(e => e.id || String(e.className)) };
            }, d.key);
            count = result.count;
            maps = result.maps;
            if (count > 0) break;
            await page.waitForTimeout(300);
          } while (Date.now() < end);
          played++;
          if (!(count > 0)) {
            const detail = await page.evaluate(key => {
              const pr = window.GSMapLayersProviders[key]();
              const m = pr.getMap?.();
              return {
                active: pr.getGroups().flatMap(g => g.layers).filter(l => l.active).map(l => l.id),
                center: m?.getCenter?.() ? [+m.getCenter().lat.toFixed(2), +m.getCenter().lng.toFixed(2)] : null,
                zoom: m?.getZoom?.() ?? null,
                pins: pr.getPins ? pr.getPins().length : null,
                canvases: [...document.querySelectorAll('canvas')].map(c => ({
                  id: c.id, shown: window.__gsCardTest.shown(c), circles: window.__gsMarkerFrames?.get(c)?.circles ?? null,
                })).slice(0, 6),
              };
            }, d.key);
            failedPlays.push({ key: c.key, title: c.title, count, detail });
          }
          if (d.key !== 'globalbiblehistory') {
            const overlay = await page.evaluate(() => !!document.querySelector('#sp-overlay:not([hidden])') && [...document.querySelectorAll('#sp-overlay,.sp-overlay,#study-presentation')].some(window.__gsCardTest.shown));
            if (!overlay) mapChecks.push({ page: c.key, maps });
          }
        } catch (e) {
          failedPlays.push({ key: c.key, title: c.title, error: String(e.message || e).split('\n')[0] });
        }
      }
      check(playLabel, played === all.size && failedPlays.length === 0,
        JSON.stringify({ played, total: all.size, failed: failedPlays.slice(0, 15) }));

      if (d.key === 'globalbiblehistory') {
        const ids = await page.evaluate(() => Object.keys(window.BibleReader.catalog.layers));
        for (const id of ids) {
          await page.evaluate(id => { location.hash = '#layer=' + encodeURIComponent(id); }, id);
          try {
            await page.waitForFunction(id => {
              const s = window.BibleReader.state;
              return s.route === 'layer' && s.id === id && s.model && document.querySelector('#main .page-head h1')?.textContent === window.BibleReader.catalog.layers[id].name;
            }, id, { timeout: 15000 }).catch(async e => {
              // Titles may be transformed by the reader; accept a loaded route with its map.
              const loaded = await page.evaluate(id => window.BibleReader.state.route === 'layer' && window.BibleReader.state.id === id && !!window.BibleReader.state.model && !!document.querySelector('#main #map-panel, #main #cross-timeline'), id);
              if (!loaded) throw e;
            });
            if (width === 412) await page.evaluate(() => window.GSMobileView?.show?.());
            await page.waitForTimeout(300);
            const timeline = await page.evaluate(() => !!document.querySelector('#cross-timeline'));
            if (timeline && id === 'bp-daniel-70-weeks') continue;
            const maps = await waitMaps(page, 5000);
            mapChecks.push({ page: id, maps });
            // Exercise any step-through that drives the full map.
            const step = await page.evaluate(() => !!document.querySelector('#main .gsp-host [data-gsp-ctl="next"], #main #gbv-panel [data-gbv-ctl="next"][data-gbv-key="page"], #main .jie-host [data-jie="next"], #main .lom-host [data-lom="next"]'));
            if (step) {
              await page.evaluate(() => {
                const b = document.querySelector('#main .gsp-host [data-gsp-ctl="next"]:not(:disabled), #main #gbv-panel [data-gbv-ctl="next"][data-gbv-key="page"]:not(:disabled), #main .jie-host [data-jie="next"]:not(:disabled), #main .lom-host [data-lom="next"]:not(:disabled)');
                if (b) b.click();
              });
              await page.waitForTimeout(500);
              const state = await page.evaluate(() => ({
                current: window.BibleReader.state.studyStep || null,
                rendered: document.querySelector('#map-stage')?.getAttribute('data-study-step') || null,
                maps: window.__gsCardTest.maps().length,
              }));
              if (state.maps !== 1 || !state.current ||
                  (state.current.lat != null && state.current.lon != null && !state.rendered)) {
                mapChecks.push({ page: id + ' after next step', maps: Array(state.maps === 1 ? 0 : state.maps).fill('step'), state });
              }
            }
          } catch (e) {
            mapChecks.push({ page: id, maps: [], error: String(e.message || e).split('\n')[0] });
          }
        }
      } else if (d.key === 'globalhistory' || d.key === 'globalwarhistory') {
        // Read study opens the layer or entry detail on these sites.
        const kinds = ['[data-ha-open]', '[data-layer-read]', 'article.card [data-read]', 'article.card [data-open]'];
        for (const kind of kinds) {
          const opened = await page.evaluate(kind => {
            const e = document.querySelector(kind);
            if (!e) return false;
            e.click();
            return true;
          }, kind);
          if (!opened) continue;
          await page.waitForTimeout(700);
          mapChecks.push({ page: 'Read study ' + kind, maps: await waitMaps(page, 3000) });
          await page.keyboard.press('Escape');
          await page.evaluate(() => {
            for (const dialog of document.querySelectorAll('[role=dialog]:not(.gs-mlg-panel),dialog[open],#popup')) {
              if (!window.__gsCardTest.shown(dialog)) continue;
              const close = [...dialog.querySelectorAll('button')].find(b => /close/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('data-ha') || '') + ' ' + b.className));
              if (close) close.click();
            }
          });
          await page.waitForTimeout(200);
        }
      }
      const badMaps = mapChecks.filter(x => x.maps.length !== 1);
      check(mapLabel, mapChecks.length > 0 && badMaps.length === 0 && errs.length === 0,
        JSON.stringify({ checked: mapChecks.length, bad: badMaps.slice(0, 15), errs: [...new Set(errs)].slice(0, 10) }));
    } catch (e) {
      check(width + ' ' + d.domain + ' card actions and single-map checks completed', false, String(e.message || e).split('\n')[0]);
    } finally {
      if (session) await session.ctx.close();
    }
  }

  const jobs = [];
  for (const width of [1920, 412]) for (const d of DOMAINS) jobs.push({ d, width });
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      await run(job.d, job.width);
    }
  }));
}
