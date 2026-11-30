/*
 * gs-cms-loader.js — PROPOSED, not wired into globalstatus/ (see README.md here).
 *
 * Lets the globe read its catalogs from the CMS static export (api/v1) without
 * ever waiting on it:
 *   - At load, synchronously adopts the last CMS export cached in localStorage
 *     (if any, and only if it passes a shape check), so extra-layers.js sees
 *     window.GSX_CMS_REGISTRY before it builds the sidebar.
 *   - After the page is up, fetches app-config.json (60 s TTL, 4 s timeout).
 *     If the revision changed, it fetches the content-hashed files it needs
 *     (immutable, so the browser cache does the rest) and caches them for the
 *     next visit. It never re-renders the live page.
 *   - Any failure leaves the bundled catalogs (extra-layers-registry.js,
 *     layers-data/pack-N.json) in charge. Drupal is never on the hot path:
 *     the export is static files.
 *
 * Config: <meta name="gs-cms-base" content="https://cms.example/api/v1/">
 *         or window.GS_CMS_BASE before this script. No base -> does nothing.
 * Opt-out for testing: ?cms=0 in the URL.
 */
(function (root) {
  "use strict";
  var STORE = "gs-cms-v1";
  var TIMEOUT_MS = 4000;
  var doc = root.document;

  function base() {
    var b = root.GS_CMS_BASE;
    if (!b && doc && doc.querySelector) {
      var m = doc.querySelector('meta[name="gs-cms-base"]');
      b = m && m.getAttribute("content");
    }
    if (!b) return "";
    return b.charAt(b.length - 1) === "/" ? b : b + "/";
  }

  function disabled() {
    try { return /[?&]cms=0\b/.test(root.location.search); } catch (e) { return false; }
  }

  function readStore() {
    try {
      var s = JSON.parse(root.localStorage.getItem(STORE) || "null");
      return s && s.v === 1 && s.base === base() ? s : null;
    } catch (e) { return null; }
  }

  function writeStore(s) {
    try { root.localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { /* quota: keep bundled */ }
  }

  // Same shape check the contract tests enforce (registry.schema.json), kept tiny.
  function validRegistry(r) {
    if (!r || !Array.isArray(r.layers) || !Array.isArray(r.newGroups) || r.layers.length < 1) return false;
    for (var i = 0; i < r.layers.length; i++) {
      var l = r.layers[i];
      if (!l || typeof l.key !== "string" || typeof l.group !== "string" || typeof l.kind !== "string") return false;
    }
    return true;
  }

  function getJSON(url) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT_MS) : 0;
    return root.fetch(url, { mode: "cors", credentials: "omit", signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error(url + " " + r.status);
        return r.json();
      })
      .finally(function () { if (t) clearTimeout(t); });
  }

  var cached = disabled() || !base() ? null : readStore();
  var api = {
    base: base(),
    revision: cached ? cached.revision : null,
    source: "bundled",
    /** Hashed path for a pack file ("pack-3.json"), or the bundled path. */
    packUrl: function (file) {
      var m = /^pack-(\d+)\.json$/.exec(file);
      var p = cached && m && cached.files && cached.files["pins/pack-" + m[1]];
      return p ? api.base + p : "/layers-data/" + file;
    },
    /** CMS layer row (layers.json subset) by CMS key, or null. */
    layer: function (key) {
      return (cached && cached.layers && cached.layers[key]) || null;
    },
    /**
     * Row for a module's own key: adsb, ais, mesh... exist in community, sdr and
     * the built-ins, so the group is required (CMS key is "<group>-<key>").
     */
    legacy: function (group, key) {
      return (cached && cached.legacy && cached.legacy[group + ":" + key]) || null;
    },
    refresh: refresh,
  };

  if (cached && validRegistry(cached.registry)) {
    root.GSX_CMS_REGISTRY = cached.registry;
    api.source = "cms-cache";
  }

  function refresh() {
    if (!api.base || disabled() || typeof root.fetch !== "function") return Promise.resolve(null);
    return getJSON(api.base + "app-config.json").then(function (cfg) {
      if (!cfg || cfg.api !== "v1" || !cfg.files || !cfg.files.registry) throw new Error("bad app-config");
      var prev = readStore();
      if (prev && prev.revision === cfg.revision) return prev;
      return Promise.all([
        getJSON(api.base + cfg.files.registry.path),
        getJSON(api.base + cfg.files.layers.path),
      ]).then(function (res) {
        if (!validRegistry(res[0])) throw new Error("bad registry");
        var layers = {}, legacy = {};
        (res[1].items || []).forEach(function (l) {
          layers[l.key] = { key: l.key, name: l.name, group: l.group, color: l.color, swatch: l.swatch,
            credit: l.credit, credit_url: l.credit_url, refresh: l.refresh, locked: l.locked,
            min_tier: l.min_tier, in_picker: l.in_picker };
          if (l.legacy_key) legacy[l.group + ":" + l.legacy_key] = layers[l.key];
        });
        var files = {};
        Object.keys(cfg.files).forEach(function (k) { files[k] = cfg.files[k].path; });
        var s = { v: 1, base: api.base, revision: cfg.revision, files: files, registry: res[0], layers: layers, legacy: legacy };
        writeStore(s);
        return s;
      });
    }).catch(function (e) {
      if (root.console && root.console.debug) root.console.debug("gs-cms: keeping bundled catalogs", e && e.message);
      return null;
    });
  }

  root.GsCms = api;
  // Revalidate after the globe is up; never compete with first paint.
  if (api.base && !disabled()) {
    var go = function () {
      // Cesium keeps the main thread busy, so idle may never come: cap the wait.
      if (root.requestIdleCallback) root.requestIdleCallback(refresh, { timeout: 5000 });
      else setTimeout(refresh, 2000);
    };
    if (doc && doc.readyState === "complete") go();
    else if (root.addEventListener) root.addEventListener("load", go);
  }
})(typeof window !== "undefined" ? window : globalThis);
