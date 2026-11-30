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
 *   - Also caches the editable UI text (i18n strings.ui), feature flags and
 *     basemap settings (runtime.json) so the welcome picker, page title and
 *     basemap credits follow Drupal on the next visit. Each value falls back
 *     to the bundled one when missing or malformed.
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

  // Live preview from the CMS admin (gs-cms-preview.js, loaded first): draft
  // data lives in this tab's sessionStorage only and never touches the
  // public cache below.
  function preview() {
    var P = root.GsCmsPreview;
    return P && P.active === true ? P : null;
  }

  function readStore() {
    if (preview()) return preview().store();
    try {
      var s = JSON.parse(root.localStorage.getItem(STORE) || "null");
      return s && s.v === 1 && s.base === base() ? s : null;
    } catch (e) { return null; }
  }

  function writeStore(s) {
    if (preview()) { preview().saveBase(s); return; }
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

  // Optional files: a failure here never blocks the catalogs.
  function optional(cfg, name) {
    var f = cfg.files[name];
    return f && f.path ? getJSON(api.base + f.path).catch(function () { return null; }) : Promise.resolve(null);
  }

  function pickUi(i18n) {
    var ui = i18n && i18n.strings && i18n.strings.ui, out = {};
    if (!ui || typeof ui !== "object") return out;
    Object.keys(ui).forEach(function (k) {
      if (typeof ui[k] === "string" && ui[k].length <= 400) out[k] = ui[k];
    });
    return out;
  }

  function pickAck(raw) {
    if (!raw || raw.schema_version !== 1 || typeof raw.set_version !== "string"
        || !/^[a-f0-9]{8,64}$/.test(raw.set_version) || !Array.isArray(raw.items)) return null;
    var items = [];
    for (var i = 0; i < raw.items.length && items.length < 400; i++) {
      var it = raw.items[i];
      if (!it || typeof it.source !== "string" || typeof it.licence_label !== "string") continue;
      items.push({
        source: it.source.slice(0, 200),
        licence_label: it.licence_label.slice(0, 200),
        attribution: typeof it.attribution === "string" ? it.attribution.slice(0, 400) : "",
        url: typeof it.url === "string" && /^https:\/\//.test(it.url) ? it.url : "",
        terms_url: typeof it.terms_url === "string" && /^https:\/\//.test(it.terms_url) ? it.terms_url : "",
      });
    }
    return {
      set_version: raw.set_version,
      title: typeof raw.title === "string" && raw.title ? raw.title.slice(0, 120) : "Third-party licences",
      intro: typeof raw.intro === "string" ? raw.intro.slice(0, 2000) : "",
      items: items,
    };
  }

  function pickRuntime(rt) {
    var flags = {}, basemaps = {};
    if (rt && rt.flags && typeof rt.flags === "object") {
      Object.keys(rt.flags).forEach(function (k) {
        var f = rt.flags[k];
        if (f && typeof f.enabled === "boolean" && (f.scope === "app" || f.scope === "stage_only")) flags[k] = f.enabled;
      });
    }
    (rt && Array.isArray(rt.basemaps) ? rt.basemaps : []).forEach(function (b) {
      if (!b || typeof b.key !== "string") return;
      // Only https tile templates are accepted from the CMS.
      var url = typeof b.url === "string" && /^https:\/\/[^\s"'<>]+$/.test(b.url) ? b.url : "";
      basemaps[b.key] = { label: typeof b.label === "string" ? b.label : "", kind: b.kind, url: url,
        credit: typeof b.credit === "string" ? b.credit : "", max_level: typeof b.max_level === "number" ? b.max_level : null,
        "default": b["default"] === true };
    });
    // Scanner systems and AM/FM places switched off in Drupal (runtime.hidden).
    var hidden = { streams: {}, amfm: {} };
    ["streams", "amfm"].forEach(function (k) {
      var list = rt && rt.hidden && Array.isArray(rt.hidden[k]) ? rt.hidden[k] : [];
      list.forEach(function (id) { if (typeof id === "string" && /^[a-z0-9-]{1,120}$/.test(id)) hidden[k][id] = 1; });
    });
    // Layers switched off in Drupal (runtime.hidden.layers): "group:legacy_key".
    hidden.layers = {};
    (rt && rt.hidden && Array.isArray(rt.hidden.layers) ? rt.hidden.layers : []).forEach(function (id) {
      if (typeof id === "string" && /^[A-Za-z0-9_.-]{1,120}:[A-Za-z0-9_.-]{1,120}$/.test(id)) hidden.layers[id] = 1;
    });
    // Editor renames of scanner systems (runtime.labels.streams): plain strings, at most 120 chars.
    // and AM/FM places (runtime.labels.amfm).
    var labels = { streams: {}, amfm: {} };
    ["streams", "amfm"].forEach(function (k) {
      var ls = rt && rt.labels && rt.labels[k] && typeof rt.labels[k] === "object" && !Array.isArray(rt.labels[k]) ? rt.labels[k] : {};
      Object.keys(ls).forEach(function (id) {
        var v = ls[id];
        if (/^[a-z0-9-]{1,120}$/.test(id) && typeof v === "string" && v.length > 0 && v.length <= 120) labels[k][id] = v;
      });
    });
    // AM/FM station lists an editor changed (runtime.stations.amfm): [{name, band}].
    var stations = { amfm: {} };
    var sa = rt && rt.stations && rt.stations.amfm && typeof rt.stations.amfm === "object" && !Array.isArray(rt.stations.amfm) ? rt.stations.amfm : {};
    Object.keys(sa).forEach(function (id) {
      if (!/^[a-z0-9-]{1,120}$/.test(id) || !Array.isArray(sa[id])) return;
      var list = [];
      sa[id].slice(0, 300).forEach(function (st) {
        if (st && typeof st.name === "string" && st.name.length > 0 && st.name.length <= 120) {
          list.push({ name: st.name, band: st.band === "am" || st.band === "fm" ? st.band : "" });
        }
      });
      stations.amfm[id] = list;
    });
    return { flags: flags, basemaps: basemaps, hidden: hidden, labels: labels, stations: stations };
  }

  // Group headings from Drupal (groups.json): key -> plain label, 1-80 chars.
  function pickGroups(g) {
    var out = {};
    (g && Array.isArray(g.items) ? g.items : []).forEach(function (x) {
      if (x && typeof x.key === "string" && typeof x.label === "string" && x.label.length > 0 && x.label.length <= 80) out[x.key] = x.label;
    });
    return out;
  }

  // Group order from Drupal (groups.json weight): key -> number.
  function pickGroupWeights(g) {
    var out = {};
    (g && Array.isArray(g.items) ? g.items : []).forEach(function (x) {
      if (x && typeof x.key === "string" && typeof x.weight === "number" && isFinite(x.weight)) out[x.key] = x.weight;
    });
    return out;
  }

  // Order from Drupal on the hand-written sidebar: groups by group weight, and
  // toggles inside a group by layer weight. A toggle moves with the notes that
  // follow it. A set is only reordered when every member has a weight and the
  // order really differs, so the seeded order (which matches index.html) is a
  // no-op. Stable: equal weights keep their page order.
  function sortedOrder(items) {
    var idx = items.map(function (it, i) { return i; });
    idx.sort(function (a, b) { return items[a].w - items[b].w || a - b; });
    for (var i = 0; i < idx.length; i += 1) if (idx[i] !== i) return idx;
    return null;
  }
  function applyOrder(d) {
    if (!cached || !d || typeof d.querySelectorAll !== "function") return 0;
    var n = 0, gw = cached.groupWeights || {};
    var groups = Array.prototype.slice.call(d.querySelectorAll("details[data-layer-group]"));
    groups.forEach(function (g) {
      var gk = g.getAttribute("data-layer-group"), units = [], cur = null, ok = true, tail = null;
      for (var c = g.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName === "BUTTON" && c.hasAttribute("data-layer-toggle")) {
          var l = cached.legacy && cached.legacy[gk + ":" + c.getAttribute("data-layer-toggle")];
          if (tail || !l || typeof l.weight !== "number") { ok = false; break; }
          cur = { w: l.weight, nodes: [c] };
          units.push(cur);
        } else if (cur && !tail && c.tagName === "P") {
          cur.nodes.push(c); // a toggle's note travels with it
        } else if (cur && !tail) {
          tail = c; // anything else after the toggles (sub-panels) stays put at the end
        }
      }
      if (!ok || units.length < 2 || g.querySelectorAll("button[data-layer-toggle]").length !== units.length) return;
      var order = sortedOrder(units);
      if (!order) return;
      order.forEach(function (i) { units[i].nodes.forEach(function (node) { g.insertBefore(node, tail); }); });
      n += 1;
    });
    // Groups: only when they are all siblings in one unbroken run.
    if (groups.length > 1) {
      var parent = groups[0].parentNode, run = true;
      for (var i = 0; i < groups.length; i += 1) {
        if (groups[i].parentNode !== parent || typeof gw[groups[i].getAttribute("data-layer-group")] !== "number") { run = false; break; }
        if (i > 0 && groups[i - 1].nextElementSibling !== groups[i]) { run = false; break; }
      }
      if (run) {
        var order = sortedOrder(groups.map(function (g) { return { w: gw[g.getAttribute("data-layer-group")] }; }));
        if (order) {
          var after = groups[groups.length - 1].nextSibling;
          order.forEach(function (i) { parent.insertBefore(groups[i], after); });
          n += 1;
        }
      }
    }
    return n;
  }

  // Names from Drupal on the hand-written sidebar (index.html): group headings
  // and layer toggles that exist when this runs. Text nodes only (plain text,
  // never HTML); the swatch or icon before the label is kept. Layers rendered
  // later by JS (extra layers, cams, community) already read the CMS registry.
  function applyNames(d) {
    if (!cached || !d || typeof d.querySelectorAll !== "function") return 0;
    var n = 0, groups = d.querySelectorAll("details[data-layer-group]");
    for (var i = 0; i < groups.length; i += 1) {
      var g = groups[i], gk = g.getAttribute("data-layer-group");
      var gl = cached.groups && cached.groups[gk];
      var head = g.querySelector("summary > span");
      if (head && typeof gl === "string" && gl && head.textContent !== gl) { head.textContent = gl; n += 1; }
      var btns = g.querySelectorAll("button[data-layer-toggle]");
      for (var j = 0; j < btns.length; j += 1) {
        var key = btns[j].getAttribute("data-layer-toggle");
        var l = (cached.legacy && cached.legacy[gk + ":" + key]) || (cached.layers && cached.layers[key]);
        var name = l && l.group === gk && typeof l.name === "string" ? l.name.replace(/\s+/g, " ").trim() : "";
        // Names that still carry HTML entities (an older export) are skipped.
        var el = name && name.length <= 120 && !/&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(name) ? btns[j].querySelector(".layer-name") : null;
        if (!el) continue;
        var t = null;
        for (var c = el.lastChild; c; c = c.previousSibling) {
          if (c.nodeType === 3 && /\S/.test(c.nodeValue)) { t = c; break; }
        }
        if (!t || t.nodeValue.replace(/\s+/g, " ").trim() === name) continue;
        t.nodeValue = " " + name;
        n += 1;
      }
    }
    return n;
  }

  // Hand-written sidebar toggles (index.html) for layers switched off in Drupal
  // are removed before the app binds them; a group left empty is hidden too.
  // Layers rendered later by JS already read the registry, which drops them.
  var offKeys = {};
  function applyHidden(d) {
    var h = cached && cached.hidden && cached.hidden.layers;
    if (!h || !d || typeof d.querySelectorAll !== "function") return 0;
    var n = 0, onKeys = {}, groups = d.querySelectorAll("details[data-layer-group]");
    for (var i = 0; i < groups.length; i += 1) {
      var g = groups[i], gk = g.getAttribute("data-layer-group");
      var btns = g.querySelectorAll("button[data-layer-toggle]");
      var left = btns.length;
      for (var j = 0; j < btns.length; j += 1) {
        var key = btns[j].getAttribute("data-layer-toggle");
        if (!h[gk + ":" + key]) { onKeys[key] = 1; continue; }
        offKeys[key] = 1;
        if (btns[j].parentNode) btns[j].parentNode.removeChild(btns[j]);
        left -= 1;
        n += 1;
      }
      if (btns.length > 0 && left === 0) g.hidden = true;
    }
    // Shortcut toggles outside the groups (the rail) go too, unless the layer
    // is still on in another group.
    var rest = d.querySelectorAll("button[data-layer-toggle]");
    for (var r = 0; r < rest.length; r += 1) {
      var rk = rest[r].getAttribute("data-layer-toggle");
      if (!offKeys[rk] || onKeys[rk]) continue;
      if (typeof rest[r].closest === "function" && rest[r].closest("details[data-layer-group]")) continue;
      if (rest[r].parentNode) rest[r].parentNode.removeChild(rest[r]);
    }
    for (var k in offKeys) if (onKeys[k]) delete offKeys[k];
    return n;
  }
  // True when Drupal switched a layer off and no sidebar toggle for it is left.
  function layerOff(key) {
    if (!offKeys[key] || !doc || typeof doc.querySelector !== "function") return false;
    try { return !doc.querySelector('[data-layer-toggle="' + String(key).replace(/["\\]/g, "") + '"]'); } catch (e) { return true; }
  }

  // Same slug as the CMS seed (build_wiring_seed.py slug()).
  function slug(v) {
    return String(v).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "x";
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

  var cached = disabled() || (!base() && !preview()) ? null : readStore();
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
    /** Editable UI text from Drupal (gs_ui_string), or the bundled fallback. */
    str: function (key, fallback) {
      var v = cached && cached.ui && cached.ui[key];
      return typeof v === "string" && v.trim() ? v : fallback;
    },
    /** Feature flag from Drupal (gs_feature_flag), or the bundled default. */
    flag: function (key, fallback) {
      var v = cached && cached.flags && cached.flags[key];
      return typeof v === "boolean" ? v : fallback;
    },
    /** Basemap row from Drupal (gs_basemap, active only), or null. */
    basemap: function (key) {
      return (cached && cached.basemaps && cached.basemaps[key]) || null;
    },
    /**
     * True when editors switched this item off in Drupal (status Paused,
     * Broken or Retired). list: "streams" (OpenMHz system id) or "amfm"
     * ("<city>-<country>"). Unknown lists and ids are never hidden.
     */
    hidden: function (list, id) {
      var h = cached && cached.hidden && cached.hidden[list];
      return Boolean(h && id != null && h[slug(id)]);
    },
    /**
     * Editor rename from Drupal for a live-list item, or the fallback.
     * list: "streams" (OpenMHz system id). Plain text: escape before use in HTML.
     */
    label: function (list, id, fallback) {
      var l = cached && cached.labels && cached.labels[list];
      var v = l && id != null ? l[slug(id)] : null;
      return typeof v === "string" && v ? v : fallback;
    },
    /** AM/FM stations an editor changed for a place ("<city>-<country>"), or the fallback list. */
    stations: function (list, id, fallback) {
      var l = cached && cached.stations && cached.stations[list];
      var v = l && id != null ? l[slug(id)] : null;
      return Array.isArray(v) ? v.slice() : fallback;
    },
    /** Group heading from Drupal, or the fallback. Plain text. */
    groupLabel: function (key, fallback) {
      var v = cached && cached.groups && cached.groups[key];
      return typeof v === "string" && v ? v : fallback;
    },
    applyNames: applyNames,
    applyHidden: applyHidden,
    layerOff: layerOff,
    applyOrder: applyOrder,
    refresh: refresh,
    /** Preview only (gs-cms-preview.js): apply a draft store to the page now. */
    applyPreview: function (s) { return preview() ? applyPreview(s) : null; },
    /** Versioned third-party licence set from the CMS export, or null. */
    acknowledgement: function () {
      var s = readStore();
      return (s && s.acknowledgement) || null;
    },
  };

  if (cached && validRegistry(cached.registry)) {
    root.GSX_CMS_REGISTRY = cached.registry;
    api.source = preview() ? "cms-preview" : "cms-cache";
  }
  // Sidebar names from Drupal, next visit on (the sidebar above this script is parsed).
  if (cached && !disabled()) {
    try { api.namesApplied = applyNames(doc); } catch (e) { api.namesApplied = 0; }
    try { api.layersHidden = applyHidden(doc); } catch (e) { api.layersHidden = 0; }
    try { api.orderApplied = applyOrder(doc); } catch (e) { api.orderApplied = 0; }
  }
  // Page title from Drupal (gs_ui_string "site.title"), next visit on.
  if (cached && doc && api.str("site.title", "")) doc.title = api.str("site.title", "");

  function emitCms(s) {
    if (doc && typeof doc.dispatchEvent === "function" && typeof root.CustomEvent === "function") {
      try { doc.dispatchEvent(new root.CustomEvent("gs-cms-updated", { detail: s || null })); } catch (e) { /* ignore */ }
    }
    return s;
  }

  // Store shape shared by the public export and the preview snapshot.
  // res: [registry, layers, runtime, i18n.en, groups, acknowledgement].
  function toStore(baseUrl, revision, cfgFiles, res) {
    if (!validRegistry(res[0])) throw new Error("bad registry");
    var layers = {}, legacy = {};
    (res[1].items || []).forEach(function (l) {
      layers[l.key] = { key: l.key, name: l.name, group: l.group, color: l.color, swatch: l.swatch,
        credit: l.credit, credit_url: l.credit_url, refresh: l.refresh, locked: l.locked,
        min_tier: l.min_tier, in_picker: l.in_picker, weight: typeof l.weight === "number" ? l.weight : null };
      if (l.legacy_key) legacy[l.group + ":" + l.legacy_key] = layers[l.key];
    });
    var files = {};
    Object.keys(cfgFiles || {}).forEach(function (k) { files[k] = cfgFiles[k].path; });
    var s = { v: 1, base: baseUrl, revision: revision, files: files, registry: res[0], layers: layers, legacy: legacy };
    var rt = pickRuntime(res[2]);
    s.ui = pickUi(res[3]);
    s.flags = rt.flags;
    s.basemaps = rt.basemaps;
    s.hidden = rt.hidden;
    s.labels = rt.labels;
    s.stations = rt.stations;
    s.groups = pickGroups(res[4]);
    s.groupWeights = pickGroupWeights(res[4]);
    s.acknowledgement = pickAck(res[5]);
    return s;
  }

  // Preview: the draft catalog from the CMS preview API (no cache, no ETag).
  // Pins stay bundled (files is empty, so packUrl falls back).
  function previewRefresh() {
    var P = preview();
    return P.snapshot().then(function (snap) {
      var f = snap && snap.files;
      if (!f) throw new Error("bad preview snapshot");
      var s = toStore("", snap.revision, null, [f.registry, f.layers, f.runtime, f["i18n.en"], f.groups, f.acknowledgement]);
      s.preview = { rev: snap.rev, drafts: snap.drafts === true };
      writeStore(s);
      return applyPreview(readStore());
    }).catch(function (e) {
      if (root.console && root.console.debug) root.console.debug("gs-cms preview: keeping what is shown", e && e.message);
      return null;
    });
  }

  // Applies a store to the running page without a reload: sidebar names,
  // hidden toggles, order and the page title. Other values are read when the
  // app next asks for them (str, flag, basemap...) or on reload.
  function applyPreview(s) {
    if (!s || !validRegistry(s.registry)) return null;
    cached = s;
    root.GSX_CMS_REGISTRY = s.registry;
    api.revision = s.revision;
    api.source = "cms-preview";
    var n = { names: 0, hidden: 0, order: 0 };
    try { n.names = applyNames(doc); } catch (e) { /* keep page */ }
    try { n.hidden = applyHidden(doc); } catch (e) { /* keep page */ }
    try { n.order = applyOrder(doc); } catch (e) { /* keep page */ }
    if (doc && api.str("site.title", "")) doc.title = api.str("site.title", "");
    api.lastApplied = n;
    return emitCms(s);
  }

  function refresh() {
    if (preview()) return previewRefresh();
    if (!api.base || disabled() || typeof root.fetch !== "function") return Promise.resolve(null);
    return getJSON(api.base + "app-config.json").then(function (cfg) {
      if (!cfg || cfg.api !== "v1" || !cfg.files || !cfg.files.registry) throw new Error("bad app-config");
      var prev = readStore();
      if (prev && prev.revision === cfg.revision) return emitCms(prev);
      return Promise.all([
        getJSON(api.base + cfg.files.registry.path),
        getJSON(api.base + cfg.files.layers.path),
        optional(cfg, "runtime"),
        optional(cfg, "i18n.en"),
        optional(cfg, "groups"),
        optional(cfg, "acknowledgement"),
      ]).then(function (res) {
        var s = toStore(api.base, cfg.revision, cfg.files, res);
        writeStore(s);
        return emitCms(s);
      });
    }).catch(function (e) {
      if (root.console && root.console.debug) root.console.debug("gs-cms: keeping bundled catalogs", e && e.message);
      return null;
    });
  }

  root.GsCms = api;
  // Revalidate after the globe is up; never compete with first paint.
  // In preview, gs-cms-preview.js asks for the draft catalog itself.
  if (api.base && !disabled() && !preview()) {
    var go = function () {
      // Cesium keeps the main thread busy, so idle may never come: cap the wait.
      if (root.requestIdleCallback) root.requestIdleCallback(refresh, { timeout: 5000 });
      else setTimeout(refresh, 2000);
    };
    if (doc && doc.readyState === "complete") go();
    else if (root.addEventListener) root.addEventListener("load", go);
  }
})(typeof window !== "undefined" ? window : globalThis);
