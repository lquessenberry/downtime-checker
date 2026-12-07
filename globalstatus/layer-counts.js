/* Global Status · known layer counts
 *
 * Fills the grey number next to every layer switch from a small manifest
 * (layer-counts.json, built from static data) so the count is visible
 * without turning the layer on. LIVE CAMS adapter lists can be refreshed
 * from /api/live-cams/counts (PHP cache only, no fetch). Live feeds such
 * as air traffic and quakes stay "—" until that layer has loaded.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  const data = { layers: {}, groups: {} };
  let loaded = false;

  function fmt(n) {
    return Number(n).toLocaleString("en-US");
  }
  function registryCount(key) {
    const reg = root.GSX_REGISTRY;
    if (!reg || !reg.layers) return null;
    for (let i = 0; i < reg.layers.length; i += 1) {
      const L = reg.layers[i];
      if (L && L.key === key && typeof L.count === "number" && L.count > 0) return L.count;
    }
    return null;
  }
  function get(key) {
    if (key == null || key === "") return null;
    const n = data.layers[key];
    if (typeof n === "number" && isFinite(n)) return n;
    return registryCount(key);
  }
  function groupTotal(id) {
    const n = data.groups[id];
    return (typeof n === "number" && isFinite(n)) ? n : null;
  }
  function label(key, fallback) {
    const n = get(key);
    return n != null ? fmt(n) : (fallback == null ? "—" : fallback);
  }
  function isPlaceholder(text) {
    const t = String(text == null ? "" : text).trim();
    return t === "" || t === "—" || t === "–" || t === "-" || t === "\u2014";
  }
  function setKnown(el, value) {
    if (!el || value == null) return;
    // Only fill a blank or dash. A layer that is on owns its label
    // (a live count, "…", "ERR", "ON"); render() updates off-layer
    // numbers when the manifest or the counts API changes.
    if (!isPlaceholder(el.textContent)) return;
    const text = typeof value === "number" ? fmt(value) : String(value);
    el.textContent = text;
  }

  function apply() {
    const nodes = document.querySelectorAll("[data-count], [data-lc-count], [data-xl-count], [data-cf-count], [data-sdr-count], [data-lc-allusa-count], [data-cat-items]");
    for (let i = 0; i < nodes.length; i += 1) {
      const el = nodes[i];
      let n = null;
      if (el.hasAttribute("data-lc-allusa-count")) n = get("allusa");
      else if (el.hasAttribute("data-cat-items")) n = groupTotal(el.getAttribute("data-cat-items"));
      else {
        const key = el.getAttribute("data-count") || el.getAttribute("data-lc-count") ||
          el.getAttribute("data-xl-count") || el.getAttribute("data-cf-count") ||
          el.getAttribute("data-sdr-count");
        n = get(key);
      }
      if (n != null) setKnown(el, n);
    }
  }

  function merge(partial) {
    if (!partial || typeof partial !== "object") return;
    if (partial.layers && typeof partial.layers === "object") {
      for (const k of Object.keys(partial.layers)) {
        const n = Number(partial.layers[k]);
        if (!isFinite(n)) continue;
        const prev = data.layers[k];
        // A cold PHP cache returns only the LES sources for a layer, which
        // is much smaller than the snapshot in the manifest. Keep the
        // better-known number unless the API value is close or is new.
        if (typeof prev !== "number" || n >= prev * 0.8) data.layers[k] = n;
      }
    }
    if (typeof partial.allusa === "number" && isFinite(partial.allusa)) {
      data.layers.allusa = partial.allusa;
    }
    if (partial.groups && typeof partial.groups === "object") {
      for (const k of Object.keys(partial.groups)) {
        const n = Number(partial.groups[k]);
        if (isFinite(n)) data.groups[k] = n;
      }
    }
    apply();
    if (root.GsaLiveCams && typeof root.GsaLiveCams.render === "function") {
      try { root.GsaLiveCams.render(); } catch (e) { /* picker may not exist yet */ }
    }
  }

  function getJson(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function load() {
    const manifest = getJson("/layer-counts.json?v=20261207jail1").then((j) => {
      merge(j);
      loaded = true;
    }).catch(() => { loaded = true; apply(); });
    const live = getJson("/api/live-cams/counts").then((j) => {
      merge(j);
    }).catch(() => { /* prod cache may be cold, or this is a file: test */ });
    return Promise.all([manifest, live]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();

  root.GsaLayerCounts = { get, fmt, label, apply, merge, load, groupTotal, data };
})(window);
