/**
 * Global Status Drupal CMS <-> 2D /app/ Runtime Bridge.
 *
 * 1. Exposes drupalSettings.gsWebApp on window.GS_WEB_APP and populates
 *    document.body.dataset.version for ported 2D bundles.
 * 2. Rewrites legacy static asset/data paths via legacyPrefixMap (/bible-reader/,
 *    /bible-atlas/, /bible-release3/, /bible-release5/, /geo/, /sdrmesh-web/,
 *    /sims-web/, /quietearth-web/, /globalhistory-web/, /globalwarhistory-web/,
 *    /bigfoot-web/, /web-view/) to the Drupal module's assetBase/sharedBase
 *    (keeping heavy historical photography on imageBase, passed through from the app).
 * 3. Resolves content-hashed gs_app_data export filenames through
 *    /api/v1/app-config.json (files[key].path) with consistent, non-fatal
 *    fallback to drupalSettings.gsWebApp.catalog across all 9 domains.
 * 4. Connects CMS-managed fields (label, focus, announcement, ticker_enabled,
 *    presentation_mode, basemaps, hidden_layers, layer_overrides, featured_cards,
 *    and live layerStatus/ticker/sims/nuke exports) to each brand's rendered view.
 * 5. Ensures launching /app/globe/ from a pre-selected layer card opens the 3D
 *    globe with its left layers sidebar collapsed by default (?sidebar=collapsed).
 */
(function () {
  'use strict';

  var cfg = (window.drupalSettings && window.drupalSettings.gsWebApp) || {};
  // Drupal may aggregate this file ahead of the script that parses the
  // drupal-settings-json element. Read that element directly so the legacy
  // asset prefix map is not lost (otherwise /sdrmesh-web/... images 404).
  if (!cfg.siteKey) {
    var settingsEl = document.querySelector('script[data-drupal-selector="drupal-settings-json"]');
    if (settingsEl) {
      try {
        var parsedSettings = JSON.parse(settingsEl.textContent || '{}');
        if (parsedSettings && parsedSettings.gsWebApp) {
          cfg = parsedSettings.gsWebApp;
        }
      } catch (e) { /* fall back to the shell attributes below */ }
    }
  }
  var shell = document.querySelector('[data-gs-web-app]');
  if (!cfg.siteKey && shell) {
    cfg = {
      siteKey: shell.getAttribute('data-gs-web-app') || 'globalstatus',
      domain: shell.getAttribute('data-gs-domain') || window.location.hostname,
      brandTheme: shell.getAttribute('data-gs-brand-theme') || 'gs_brand_globalstatus',
      assetBase: shell.getAttribute('data-gs-asset-base') || '',
      sharedBase: shell.getAttribute('data-gs-shared-base') || '',
      imageBase: shell.getAttribute('data-gs-image-base') || '',
      globeUrl: shell.getAttribute('data-gs-globe-url') || '/app/globe/',
      version: shell.getAttribute('data-version') || 'cms',
      legacyPrefixes: [],
      legacyPrefixMap: {},
      endpoints: {
        siteConfig: '/app/config.json',
        apiBase: '/api/v1/',
        appConfig: '/api/v1/app-config.json',
      },
      exportKeys: {
        siteCatalogs: 'site-catalogs',
        layerStatus: 'layer-status',
        ticker: 'ticker',
        sims: 'sims',
        nuke: 'nuke',
      },
      catalog: {},
    };
  }

  window.GS_WEB_APP = cfg;

  function ensureBodyVersion() {
    if (document.body && !document.body.dataset.version) {
      document.body.dataset.version = cfg.version || (shell && shell.getAttribute('data-version')) || 'cms';
    }
  }
  if (document.body) {
    ensureBodyVersion();
  } else {
    document.addEventListener('DOMContentLoaded', ensureBodyVersion, { once: true });
  }

  var assetBase = cfg.assetBase || '';
  var imageBase = cfg.imageBase || '';
  var prefixMap = (cfg.legacyPrefixMap && typeof cfg.legacyPrefixMap === 'object') ? cfg.legacyPrefixMap : {};
  var prefixes = Array.isArray(cfg.legacyPrefixes) ? cfg.legacyPrefixes : [];
  var prefixEntries = [];

  Object.keys(prefixMap).forEach(function (k) {
    prefixEntries.push({ prefix: k, target: prefixMap[k] });
  });
  prefixes.forEach(function (p) {
    if (!prefixMap[p] && assetBase) {
      prefixEntries.push({ prefix: p, target: assetBase });
    }
  });
  // Match longest prefix first.
  prefixEntries.sort(function (a, b) { return b.prefix.length - a.prefix.length; });

  function rewriteAssetUrl(url) {
    if (typeof url !== 'string' || !prefixEntries.length) return url;
    if (url.indexOf('http://') === 0 || url.indexOf('https://') === 0 || url.indexOf('data:') === 0 || url.indexOf('blob:') === 0) {
      return url;
    }
    for (var i = 0; i < prefixEntries.length; i++) {
      var entry = prefixEntries[i];
      if (url.indexOf(entry.prefix) === 0) {
        var rest = url.slice(entry.prefix.length);
        // Keep heavy historical photography on imageBase (passed through from the app).
        if (rest.indexOf('img/') === 0 && imageBase && imageBase.indexOf(assetBase) !== 0) {
          // imageBase points at pictures the live app serves (for example
          // /bible-pictures/ or /images/). Those legacy image paths already
          // resolve through the front door, while dropping the img/ folder
          // produced 404s (noglobe card pictures, Bible study pictures).
          // Keep the original path so the live copy is served.
          // noglobe card pictures are an exception: they ship in the module's
          // noglobe/img folder, and /web-view/ is not served by the live app.
          if (url.indexOf('/web-view/img/') === 0) {
            return entry.target + rest;
          }
          return url;
        }
        return entry.target + rest;
      }
    }
    return url;
  }

  window.GS_REWRITE_ASSET_URL = rewriteAssetUrl;

  // Transparently rewrite legacy <img src> and <link href> paths in ported 2D bundles.
  if (prefixEntries.length > 0 && typeof Element !== 'undefined') {
    var origSetAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if ((name === 'src' || name === 'href') && typeof value === 'string') {
        var tag = this.tagName;
        if (tag === 'IMG' || tag === 'LINK' || tag === 'SCRIPT' || tag === 'SOURCE') {
          value = rewriteAssetUrl(value);
        }
      }
      return origSetAttr.call(this, name, value);
    };
    if (typeof HTMLImageElement !== 'undefined') {
      var imgDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      if (imgDesc && imgDesc.set) {
        Object.defineProperty(HTMLImageElement.prototype, 'src', {
          configurable: true,
          enumerable: imgDesc.enumerable,
          get: imgDesc.get,
          set: function (v) { imgDesc.set.call(this, rewriteAssetUrl(v)); },
        });
      }
    }

    var ihDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (ihDesc && ihDesc.set) {
      Object.defineProperty(Element.prototype, 'innerHTML', {
        configurable: true,
        enumerable: ihDesc.enumerable,
        get: ihDesc.get,
        set: function (html) {
          if (typeof html === 'string' && html.indexOf('/') !== -1) {
            html = html.replace(/(src|href)=(["'])(\/[^"'\s]+)\2/gi, function (m, attr, q, u) {
              var rw = rewriteAssetUrl(u);
              return rw === u ? m : (attr + '=' + q + rw + q);
            });
          }
          ihDesc.set.call(this, html);
        },
      });
    }

    var rewriteExistingDomAssets = function (rootEl) {
      if (!rootEl || !rootEl.querySelectorAll) return;
      var imgs = rootEl.querySelectorAll('img[src], source[src]');
      for (var i = 0; i < imgs.length; i++) {
        var raw = imgs[i].getAttribute('src');
        var rw = rewriteAssetUrl(raw);
        if (rw !== raw) origSetAttr.call(imgs[i], 'src', rw);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { rewriteExistingDomAssets(document); }, { once: true });
    } else {
      rewriteExistingDomAssets(document);
    }
    window.GS_REWRITE_DOM_ASSETS = rewriteExistingDomAssets;
  }


  // Transparently rewrite legacy fetch() paths inside ported 2D bundles.
  if (typeof window.fetch === 'function' && prefixEntries.length > 0) {
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      if (typeof input === 'string') {
        return origFetch(rewriteAssetUrl(input), init);
      }
      if (input && typeof Request !== 'undefined' && input instanceof Request) {
        var relPath = input.url.replace(window.location.origin, '');
        var rewritten = rewriteAssetUrl(relPath);
        if (rewritten !== relPath) {
          return origFetch(new Request(rewritten, input), init);
        }
      }
      return origFetch(input, init);
    };
  }

  function warnNonFatal(msg) {
    try {
      if (window.console && typeof window.console.warn === 'function') {
        window.console.warn('[gs-web-app]', msg);
      }
    } catch (_) {}
  }

  function fetchJsonStrict(url, label, errors) {
    if (!url) {
      errors.push(label + ': missing URL');
      return Promise.resolve(null);
    }
    return window.fetch(url, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) {
          errors.push(label + ': HTTP ' + r.status);
          return null;
        }
        return r.json().catch(function () {
          errors.push(label + ': invalid JSON');
          return null;
        });
      })
      .catch(function (err) {
        errors.push(label + ': ' + (err && err.message ? err.message : 'network error'));
        return null;
      });
  }

  function resolveExportUrl(appConfig, exportKey, apiBase) {
    if (!appConfig || !appConfig.files || typeof appConfig.files !== 'object') return null;
    var entry = appConfig.files[exportKey];
    if (!entry || typeof entry.path !== 'string' || !entry.path) return null;
    var base = (apiBase || '/api/v1/').replace(/\/+$/, '') + '/';
    return base + entry.path.replace(/^\/+/, '');
  }

  function mergeCatalog(seed, live) {
    var out = {};
    if (seed && typeof seed === 'object') {
      Object.keys(seed).forEach(function (k) { out[k] = seed[k]; });
    }
    if (live && typeof live === 'object') {
      Object.keys(live).forEach(function (k) { out[k] = live[k]; });
    }
    return out;
  }

  var apiBase = (cfg.endpoints && cfg.endpoints.apiBase) || '/api/v1/';
  var appConfigUrl = (cfg.endpoints && cfg.endpoints.appConfig) || '/api/v1/app-config.json';
  var exportKeys = cfg.exportKeys || {
    siteCatalogs: 'site-catalogs',
    layerStatus: 'layer-status',
    ticker: 'ticker',
    sims: 'sims',
    nuke: 'nuke',
  };

  function syncAppData() {
    var errors = [];
    var resolvedFiles = {};

    return fetchJsonStrict(appConfigUrl, 'app-config', errors).then(function (appConfig) {
      if (!appConfig || !appConfig.files || typeof appConfig.files !== 'object') {
        warnNonFatal('app-config.json unavailable; falling back deterministically to Drupal seed (' + errors.join('; ') + ')');
        return buildState('drupal_seed', null, null, null, null, null, resolvedFiles, errors);
      }

      var keysToFetch = [
        { slot: 'siteCatalogs', key: exportKeys.siteCatalogs || 'site-catalogs' },
        { slot: 'layerStatus', key: exportKeys.layerStatus || 'layer-status' },
        { slot: 'ticker', key: exportKeys.ticker || 'ticker' },
      ];
      if (cfg.siteKey === 'globalsims') {
        keysToFetch.push({ slot: 'sims', key: exportKeys.sims || 'sims' });
        keysToFetch.push({ slot: 'nuke', key: exportKeys.nuke || 'nuke' });
      }

      var fetches = keysToFetch.map(function (item) {
        var url = resolveExportUrl(appConfig, item.key, apiBase);
        // Site catalogs come from gs_web_app unless the shared export lists them.
        if (!url && item.slot === 'siteCatalogs' && cfg.endpoints && cfg.endpoints.siteCatalogs) url = cfg.endpoints.siteCatalogs;
        if (url) {
          resolvedFiles[item.key] = url;
          return fetchJsonStrict(url, item.key, errors);
        }
        errors.push(item.key + ': not listed in app-config.json');
        return Promise.resolve(null);
      });

      return Promise.all(fetches).then(function (results) {
        var bySlot = {};
        var okCount = 0;
        keysToFetch.forEach(function (item, idx) {
          bySlot[item.slot] = results[idx];
          if (results[idx] !== null) okCount += 1;
        });

        var source = 'drupal_seed';
        if (okCount === keysToFetch.length) {
          source = 'gs_app_data';
        } else if (okCount > 0) {
          source = 'partial_fallback';
          warnNonFatal('Some gs_app_data exports failed; using partial fallback (' + errors.join('; ') + ')');
        } else {
          warnNonFatal('All gs_app_data hashed exports failed; using Drupal seed fallback (' + errors.join('; ') + ')');
        }

        return buildState(
          source,
          bySlot.siteCatalogs || null,
          bySlot.layerStatus || null,
          bySlot.ticker || null,
          bySlot.sims || null,
          bySlot.nuke || null,
          resolvedFiles,
          errors
        );
      });
    });
  }

  function buildState(source, siteCatalogsDoc, layerStatusDoc, tickerDoc, simsDoc, nukeDoc, resolvedFiles, errors) {
    var liveSite = (siteCatalogsDoc && siteCatalogsDoc.sites && siteCatalogsDoc.sites[cfg.siteKey]) || null;
    var mergedCatalog = mergeCatalog(cfg.catalog || { key: cfg.siteKey }, liveSite);
    // Settings read live from Drupal content beat the debounced export copy.
    if (window.GS_WEB_APP_LIVE_SETTINGS) mergedCatalog = mergeCatalog(mergedCatalog, window.GS_WEB_APP_LIVE_SETTINGS);

    var state = {
      syncedAt: new Date().toISOString(),
      source: source,
      siteKey: cfg.siteKey,
      domain: cfg.domain,
      siteCatalog: mergedCatalog,
      layerStatus: (layerStatusDoc && typeof layerStatusDoc === 'object') ? layerStatusDoc : { layers: {} },
      ticker: (tickerDoc && typeof tickerDoc === 'object') ? tickerDoc : { items: [] },
      sims: simsDoc || null,
      nuke: nukeDoc || null,
      resolvedFiles: resolvedFiles,
      errors: errors,
    };

    window.GS_APP_DATA_STATE = state;
    applyCmsViewOverrides(state);

    try {
      window.dispatchEvent(new CustomEvent('gs:app-data-synced', { detail: state }));
    } catch (_) {}
    return state;
  }

  function getShell() {
    return document.querySelector('[data-gs-web-app]') || document.body;
  }

  function renderAnnouncement(root, text) {
    var existing = root.querySelector('.gs-cms-announcement');
    var clean = typeof text === 'string' ? text.trim() : '';
    if (!clean) {
      if (existing) existing.remove();
      return;
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'gs-cms-announcement';
      existing.setAttribute('role', 'status');
      root.insertBefore(existing, root.firstChild);
    }
    existing.textContent = clean;
  }

  function renderTicker(root, enabled, tickerDoc, hiddenKeys) {
    var existing = root.querySelector('.gs-cms-ticker');
    var rawItems = [];
    if (tickerDoc && Array.isArray(tickerDoc.items)) {
      rawItems = tickerDoc.items;
    } else if (tickerDoc && Array.isArray(tickerDoc.messages)) {
      rawItems = tickerDoc.messages;
    }
    if (Array.isArray(hiddenKeys) && hiddenKeys.length) {
      rawItems = rawItems.filter(function (it) { return !(it && typeof it === 'object' && hiddenKeys.indexOf(it.key) !== -1); });
    }
    var labels = rawItems.map(function (it) {
      if (typeof it === 'string') return it.trim();
      if (it && typeof it === 'object') return String(it.text || it.title || it.label || it.message || '').trim();
      return '';
    }).filter(Boolean);

    if (!enabled || !labels.length) {
      if (existing) existing.remove();
      return;
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'gs-cms-ticker';
      existing.setAttribute('aria-label', 'Live status ticker');
      var anchor = root.querySelector('.gs-cms-announcement');
      if (anchor && anchor.nextSibling) {
        root.insertBefore(existing, anchor.nextSibling);
      } else {
        root.insertBefore(existing, root.firstChild);
      }
    }
    var sep = (tickerDoc && typeof tickerDoc.separator === 'string' && tickerDoc.separator) ? (' ' + tickerDoc.separator + ' ') : ' · ';
    existing.textContent = labels.join(sep);
  }

  function setTextIfChanged(el, value) {
    var text = String(value);
    if (el && el.textContent !== text) el.textContent = text;
  }

  function applyCardAndLayerOverrides(root, catalog, layerStatusDoc) {
    var hiddenSet = {};
    if (Array.isArray(catalog.hidden_layers)) {
      catalog.hidden_layers.forEach(function (k) {
        if (typeof k === 'string' && k) hiddenSet[k] = true;
      });
    }
    var overrides = (catalog.layer_overrides && typeof catalog.layer_overrides === 'object') ? catalog.layer_overrides : {};
    var statusMap = (layerStatusDoc && layerStatusDoc.layers && typeof layerStatusDoc.layers === 'object') ? layerStatusDoc.layers : {};

    var candidates = root.querySelectorAll('[data-layer], [data-id], [data-play], [data-sim], [data-key]');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      var key = el.getAttribute('data-layer') || el.getAttribute('data-id') || el.getAttribute('data-play') || el.getAttribute('data-sim') || el.getAttribute('data-key');
      if (!key) continue;
      var ov = overrides[key];
      if (hiddenSet[key] || (ov && ov.hidden === true)) {
        el.hidden = true;
        el.setAttribute('data-gs-cms-hidden', '1');
        continue;
      }
      if (ov && typeof ov === 'object') {
        if (typeof ov.title === 'string' && ov.title.trim()) {
          var h = el.querySelector('h3, h4, .card-title, .layer-name');
          setTextIfChanged(h, ov.title.trim());
        }
        if (typeof ov.summary === 'string' && ov.summary.trim()) {
          var p = el.querySelector('p, .card-desc, .layer-desc');
          setTextIfChanged(p, ov.summary.trim());
        }
      }
      var st = statusMap[key];
      if (st && typeof st === 'object' && st.status) {
        if (el.getAttribute('data-gs-layer-status') !== String(st.status)) {
          el.setAttribute('data-gs-layer-status', String(st.status));
        }
        var badge = el.querySelector('.gs-sa-badge, .layer-status-badge');
        setTextIfChanged(badge, String(st.status));
      }
    }
  }

  function applyCmsViewOverrides(state) {
    if (!state || !state.siteCatalog) return;
    var root = getShell();
    if (!root) return;
    var catalog = state.siteCatalog;

    root.setAttribute('data-gs-sync-source', state.source || 'drupal_seed');

    // 1. Optional CMS announcement banner & live ticker strip.
    renderAnnouncement(root, catalog.announcement);
    renderTicker(root, catalog.ticker_enabled !== false && Boolean(catalog.ticker_enabled), state.ticker, catalog.hidden_ticker);

    // 2. Hero label / focus subtitle when driven by CMS fields.
    if (typeof catalog.focus === 'string' && catalog.focus.trim()) {
      var focusTarget = root.querySelector('[data-gs-cms-field="focus"], #gs-sa-sub, #intro-text');
      if (focusTarget) {
        setTextIfChanged(focusTarget, catalog.focus.trim());
      }
    }
    if (typeof catalog.label === 'string' && catalog.label.trim()) {
      var labelTarget = root.querySelector('[data-gs-cms-field="label"]');
      if (labelTarget) {
        setTextIfChanged(labelTarget, catalog.label.trim());
      }
    }

    // 3. Presentation Mode toggle from CMS.
    var presBtn = document.getElementById('open-presentation');
    if (presBtn && catalog.presentation_mode === false) {
      presBtn.hidden = true;
    }

    // 4. Basemap filter from CMS.
    if (Array.isArray(catalog.basemaps) && catalog.basemaps.length > 0) {
      var allowed = {};
      catalog.basemaps.forEach(function (b) { allowed[String(b)] = true; });
      var siteKey = state.siteKey || root.getAttribute('data-gs-web-app') || cfg.siteKey;
      var selector = '#base-map [data-base], #base-map [data-basemap], #full-base-map [data-base], #full-base-map [data-basemap], #base-map option, #full-base-map option';
      if (siteKey === 'globalsims') selector += ', .basemap-switch [data-basemap]';
      var baseItems = root.querySelectorAll(selector);
      for (var i = 0; i < baseItems.length; i++) {
        var bEl = baseItems[i];
        var val = bEl.getAttribute('data-base') || bEl.getAttribute('data-basemap') || bEl.value;
        var permitted = Boolean(allowed[val]);
        if (siteKey === 'noglobe' && val === 'aerial' && allowed.satellite) permitted = true;
        if (val && !permitted) {
          bEl.hidden = true;
        }
      }
    }

    // 5. Layer visibility, overrides, and live status badges.
    applyCardAndLayerOverrides(root, catalog, state.layerStatus);
  }

  window.GS_APPLY_CMS_OVERRIDES = applyCmsViewOverrides;

  // Re-apply card/layer overrides after async bundle renders (throttled).
  var obsTimer = 0;
  function setupObserver() {
    var root = getShell();
    if (!root || typeof MutationObserver === 'undefined') return;
    var observer = new MutationObserver(function () {
      if (!window.GS_APP_DATA_STATE || obsTimer) return;
      obsTimer = window.setTimeout(function () {
        obsTimer = 0;
        if (typeof window.GS_REWRITE_DOM_ASSETS === 'function') window.GS_REWRITE_DOM_ASSETS(root);
        var st = window.GS_APP_DATA_STATE;
        if (st && st.siteCatalog) {
          applyCardAndLayerOverrides(root, st.siteCatalog, st.layerStatus);
        }
      }, 120);
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupObserver, { once: true });
  } else {
    setupObserver();
  }

  var syncPromise = syncAppData();
  window.GS_APP_DATA_SYNC = syncPromise;

  // Standing rule: launching /app/globe/ from a pre-selected layer card opens
  // the 3D globe with its left layers sidebar collapsed by default.
  // #959: put sidebar=collapsed on the link itself, not only at click time.
  function collapseEnabled() {
    var state = window.GS_APP_DATA_STATE;
    return !(state && state.siteCatalog && state.siteCatalog.globe_sidebar_collapsed_on_card_launch === false);
  }
  function withCollapsed(href) {
    if (!href || href.indexOf('sidebar=') !== -1) return href;
    var sep = href.indexOf('?') === -1 ? '?' : '&';
    var hashIdx = href.indexOf('#');
    if (hashIdx !== -1) return href.slice(0, hashIdx) + sep + 'sidebar=collapsed' + href.slice(hashIdx);
    return href + sep + 'sidebar=collapsed';
  }
  function isGlobeHref(href) {
    return /(?:^|\/)app\/globe(?:\/|\?|#|$)/.test(href) || /(?:^|\/)globe(?:\/|\?|#|$)/.test(href);
  }
  function isBibleSite() {
    var shell = document.querySelector('[data-gs-web-app], .gs-web-app-shell');
    var key = (shell && (shell.getAttribute('data-gs-web-app') || shell.className)) || '';
    var cfgKey = (window.drupalSettings && window.drupalSettings.gsWebApp && window.drupalSettings.gsWebApp.siteKey) || '';
    return /globalbiblehistory/.test(key) || /globalbiblehistory/.test(cfgKey) || /globalbiblehistory/.test(location.hostname);
  }
  function shouldCollapseLink(link) {
    var href = link.getAttribute('href') || '';
    if (!isGlobeHref(href)) return false;
    if (link.closest('.card, .layer-card, .sim-card, .tool-card, .gs-sa-card, article.feature, a.pictured-card, .feature, .era')) return true;
    var label = (link.textContent || '').replace(/\s+/g, ' ').trim();
    if (/open in 3d/i.test(label)) return true;
    if (isBibleSite()) return true;
    if (/[?&](layer|sim|on|entry)=/.test(href)) return true;
    return false;
  }
  function stampCollapsedGlobeLinks(root) {
    if (!collapseEnabled()) return;
    var scope = root && root.querySelectorAll ? root : document;
    var links = scope.querySelectorAll('a[href*="globe"]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (!shouldCollapseLink(link)) continue;
      var href = link.getAttribute('href') || '';
      var next = withCollapsed(href);
      if (next !== href) link.setAttribute('href', next);
    }
  }
  window.GS_STAMP_COLLAPSED_GLOBE_LINKS = stampCollapsedGlobeLinks;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { stampCollapsedGlobeLinks(document); }, { once: true });
  } else {
    stampCollapsedGlobeLinks(document);
  }
  if (typeof MutationObserver !== 'undefined') {
    var stampTimer = 0;
    var stampObs = new MutationObserver(function () {
      if (stampTimer) return;
      stampTimer = window.setTimeout(function () {
        stampTimer = 0;
        stampCollapsedGlobeLinks(document);
      }, 80);
    });
    stampObs.observe(document.documentElement, { childList: true, subtree: true });
  }

  document.addEventListener('click', function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest('a[href*="/app/globe"], a[href*="/globe"]') : null;
    if (!link) return;
    var state = window.GS_APP_DATA_STATE;
    var collapseEnabled = !(state && state.siteCatalog && state.siteCatalog.globe_sidebar_collapsed_on_card_launch === false);
    if (!collapseEnabled) return;

    var href = link.getAttribute('href') || '';
    var hasLayerParam = href.indexOf('layer=') !== -1 || href.indexOf('sim=') !== -1 || href.indexOf('#') !== -1 || !!link.closest('.card, .layer-card, .sim-card, .tool-card, .gs-sa-card');
    if (hasLayerParam) {
      try {
        window.sessionStorage.setItem('gs_globe_sidebar_collapsed', '1');
      } catch (_) {}
      if (href.indexOf('sidebar=') === -1) {
        var sep = href.indexOf('?') === -1 ? '?' : '&';
        var hashIdx = href.indexOf('#');
        if (hashIdx !== -1) {
          link.setAttribute('href', href.slice(0, hashIdx) + sep + 'sidebar=collapsed' + href.slice(hashIdx));
        } else {
          link.setAttribute('href', href + sep + 'sidebar=collapsed');
        }
      }
    }
  }, true);
})();

/**
 * Lets stylesheet state rules (full screen, minimized) win over the inline
 * position and size that dragging and resizing write on a window. While a
 * state applies, those inline values are set aside; they come back when the
 * state ends. Replaces the forced CSS overrides these rules used before.
 */
(function () {
  'use strict';
  var BOX = ['left', 'top', 'width', 'height'];
  var ALL = ['position', 'left', 'top', 'right', 'bottom', 'width', 'height', 'max-width', 'max-height', 'min-width', 'min-height', 'margin', 'transform', 'overflow', 'z-index', 'padding'];
  var RULES = {
    globalhistory: [['#popup.full', BOX.concat('transform')], ['#popup.minimized', ['height']]],
    globalwarhistory: [['.win.fullscreen', BOX], ['.win.minimized', ['height']]],
    quietearth: [['.qe-window.fullscreen', BOX], ['.qe-window.minimized', ['height']]],
    globalbigfootsightings: [['.popup.is-full', BOX]],
    globalbiblehistory: [['dialog.minimized', ['width', 'height']]],
    globalsims: [['body.sims-web .sw-window.is-floating', ALL], ['body.sims-web .sw-window.sw-primary', ALL]],
    sdr_mesh: [
      ['.sm-window.sm-full', BOX], ['.sm-window.sm-min', ['height']],
      ['.sh-win.is-fullscreen', BOX], ['.sh-win.is-minimized', BOX.concat('bottom')],
      ['#rf-cov-popup.is-fullscreen', BOX.concat('right', 'bottom')],
      ['#sdr-fpv-popout.is-fullscreen', BOX]]
  };
  function start() {
    var shell = document.querySelector('[data-gs-web-app]');
    var rules = RULES[(shell && shell.getAttribute('data-gs-web-app')) || (window.GS_WEB_APP && window.GS_WEB_APP.siteKey) || ''];
    if (!rules || window.GS_SYNC_WINDOW_STATE) return;
    var any = rules.map(function (r) { return r[0]; }).join(',');
    var parked = new WeakMap();
    function sync(el) {
      if (!el || el.nodeType !== 1 || !el.style) return;
      var saved = parked.get(el);
      if (!saved && !el.matches(any)) return;
      var want = {};
      rules.forEach(function (r) {
        if (!el.matches(r[0])) return;
        r[1].forEach(function (p) { want[p] = true; });
      });
      saved = saved || {};
      Object.keys(want).forEach(function (p) {
        var v = el.style.getPropertyValue(p);
        // Keep the value from before the state started. Later inline writes
        // while the state is active are dropped, not saved over it.
        if (!Object.prototype.hasOwnProperty.call(saved, p)) saved[p] = v;
        if (v) el.style.removeProperty(p);
      });
      Object.keys(saved).forEach(function (p) {
        if (want[p]) return;
        if (saved[p] && !el.style.getPropertyValue(p)) el.style.setProperty(p, saved[p]);
        delete saved[p];
      });
      if (Object.keys(saved).length) parked.set(el, saved); else parked.delete(el);
    }
    window.GS_SYNC_WINDOW_STATE = sync;
    window.GS_DISCARD_WINDOW_STATE = function (el) {
      if (el) parked.delete(el);
    };
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) sync(list[i].target);
    }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    document.querySelectorAll(any).forEach(sync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
