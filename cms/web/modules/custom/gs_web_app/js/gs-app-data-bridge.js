/**
 * Global Status Drupal CMS <-> 2D /app/ Runtime Bridge.
 *
 * 1. Exposes drupalSettings.gsWebApp on window.GS_WEB_APP.
 * 2. Rewrites legacy static asset/data paths (/sims-web/, /quietearth-web/,
 *    /globalhistory-web/, /globalwarhistory-web/, /bigfoot-web/, /sdrmesh-web/,
 *    /bible-reader/, /web-view/) to the Drupal module's assetBase (or imageBase
 *    for heavy historical photography proxied by Caddy).
 * 3. Syncs live layer & site catalog metadata from Drupal gs_app_data endpoints
 *    (/api/v1/site-catalogs.json, /api/v1/layer-status.json, /app/config.json)
 *    with automatic fallback to bundled seed data.
 * 4. Ensures launching /app/globe/ from a pre-selected layer card opens the 3D
 *    globe with its left layers sidebar collapsed by default (?sidebar=collapsed).
 */
(function () {
  'use strict';

  var cfg = (window.drupalSettings && window.drupalSettings.gsWebApp) || {};
  if (!cfg.siteKey) {
    var shell = document.querySelector('[data-gs-web-app]');
    if (shell) {
      cfg = {
        siteKey: shell.getAttribute('data-gs-web-app') || 'globalstatus',
        domain: shell.getAttribute('data-gs-domain') || window.location.hostname,
        brandTheme: shell.getAttribute('data-gs-brand-theme') || 'gs_brand_globalstatus',
        assetBase: shell.getAttribute('data-gs-asset-base') || '',
        imageBase: shell.getAttribute('data-gs-image-base') || '',
        globeUrl: shell.getAttribute('data-gs-globe-url') || '/app/globe/',
        legacyPrefixes: [],
        endpoints: {
          siteConfig: '/app/config.json',
          appConfig: '/api/v1/app-config.json',
          layerStatus: '/api/v1/layer-status.json',
          siteCatalogs: '/api/v1/site-catalogs.json',
          sims: '/api/v1/sims.json',
          nuke: '/api/v1/nuke.json',
          ticker: '/api/v1/ticker.json',
        },
        catalog: {},
      };
    }
  }

  window.GS_WEB_APP = cfg;

  var assetBase = cfg.assetBase || '';
  var imageBase = cfg.imageBase || '';
  var prefixes = Array.isArray(cfg.legacyPrefixes) ? cfg.legacyPrefixes : [];

  function rewriteAssetUrl(url) {
    if (typeof url !== 'string' || !assetBase) return url;
    if (url.indexOf('http://') === 0 || url.indexOf('https://') === 0 || url.indexOf('data:') === 0) {
      return url;
    }
    for (var i = 0; i < prefixes.length; i++) {
      var p = prefixes[i];
      if (url.indexOf(p) === 0) {
        var rest = url.slice(p.length);
        // Keep heavy historical photography on imageBase (Caddy proxy / volume files).
        if (rest.indexOf('img/') === 0 && imageBase && imageBase.indexOf(assetBase) !== 0) {
          return imageBase + rest.slice(4);
        }
        return assetBase + rest;
      }
    }
    return url;
  }

  window.GS_REWRITE_ASSET_URL = rewriteAssetUrl;

  // Transparently rewrite legacy fetch() paths inside ported 2D bundles.
  if (typeof window.fetch === 'function' && prefixes.length > 0) {
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      if (typeof input === 'string') {
        return origFetch(rewriteAssetUrl(input), init);
      }
      if (input && typeof Request !== 'undefined' && input instanceof Request) {
        var rewritten = rewriteAssetUrl(input.url.replace(window.location.origin, ''));
        if (rewritten !== input.url.replace(window.location.origin, '')) {
          return origFetch(new Request(rewritten, input), init);
        }
      }
      return origFetch(input, init);
    };
  }

  // Live gs_app_data sync helper with graceful fallback to Drupal-injected catalog seed.
  function fetchJsonSafe(url) {
    if (!url) return Promise.resolve(null);
    return window.fetch(url, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  var syncPromise = Promise.all([
    fetchJsonSafe(cfg.endpoints && cfg.endpoints.siteCatalogs),
    fetchJsonSafe(cfg.endpoints && cfg.endpoints.layerStatus),
    fetchJsonSafe(cfg.endpoints && cfg.endpoints.ticker),
  ]).then(function (results) {
    var state = {
      syncedAt: new Date().toISOString(),
      source: results[0] || results[1] ? 'gs_app_data' : 'drupal_seed',
      siteCatalog: (results[0] && results[0].sites && results[0].sites[cfg.siteKey]) || cfg.catalog || {},
      layerStatus: results[1] || null,
      ticker: results[2] || null,
    };
    window.GS_APP_DATA_STATE = state;
    try {
      window.dispatchEvent(new CustomEvent('gs:app-data-synced', { detail: state }));
    } catch (_) {}
    return state;
  });

  window.GS_APP_DATA_SYNC = syncPromise;

  // Standing rule: launching /app/globe/ from a pre-selected layer card opens
  // the 3D globe with its left layers sidebar collapsed by default.
  document.addEventListener('click', function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest('a[href*="/app/globe"], a[href*="/globe"]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    var hasLayerParam = href.indexOf('layer=') !== -1 || href.indexOf('#') !== -1 || !!link.closest('.card, .layer-card, .sim-card, .tool-card, .gs-sa-card');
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
