/* Global Status · SHIPWRECKS layer (loader kind "shipwrecks" for extra-layers.js)
 *
 * Data: layers-data/shipwrecks/ (built by scripts/shipwrecks/build_shipwrecks.py)
 *   manifest.json  real counts, decade histogram, 2-degree overview bins, tile index, sources
 *   dated.json     the records that have a year sunk (used while the year filter is on)
 *   t-X-Y.json     10-degree tiles, columnar, fetched only for the part of the globe in view
 *
 * Zoomed far out: counted overview bins. Closer in: tiles for the view, grouped by GsaCluster
 * (cluster.js) with zoom-to-fit on tap, single pins below a few km. The year filter shows only
 * records that carry a year sunk (nothing is inferred) and says how many that is.
 * Cards are built from fixed fields; the only links are the fixed source pages below.
 */
(function (root) {
  "use strict";
  var KEY = "shipwrecks";
  var HIGH_M = 2400000; // above this camera height: overview bins, no tiles
  var UNCLUSTER_M = 6000;
  var LINKS = {
    enc: ["NOAA ENC Direct (public domain)", "https://nauticalcharts.noaa.gov/learn/encdirect/"],
    awois: ["NOAA AWOIS via MarineCadastre.gov (CC0)", "https://www.fisheries.noaa.gov/inport/item/70439"],
    wd: ["Wikidata (CC0)", "https://www.wikidata.org/wiki/"]
  };
  var CACHE = Object.create(null);
  var st = { manifest: null, dated: null, tiles: Object.create(null), loading: 0, from: 0, to: 0, active: false,
             prims: null, clusterer: null, bound: false, timer: 0, L: null, s: null, api: null, shown: 0, binsAt: 0 };

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function get(url) {
    if (!CACHE[url]) {
      CACHE[url] = fetch(url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
      CACHE[url].catch(function () { delete CACHE[url]; });
    }
    return CACHE[url];
  }
  function base(L) { return (L.manifest || "/layers-data/shipwrecks/manifest.json").replace(/manifest\.json$/, ""); }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  // ------------------------------------------------------------------ items
  function mkItem(f, name, lat, lon) {
    return { lat: lat, lon: lon, xl: true, xlKey: KEY, layer: "xl:" + KEY, kind: "SHIPWRECK", name: name || "Unnamed wreck", wreck: f };
  }
  function tileItems(t) {
    if (t.items) return t.items;
    var out = new Array(t.lon.length);
    for (var i = 0; i < out.length; i += 1) {
      var x = t.x[i];
      out[i] = mkItem({ t: t, i: i }, x && x.n, t.lat[i] / 1e5, t.lon[i] / 1e5);
    }
    t.items = out;
    return out;
  }
  function facts(it) {
    var f = it.wreck;
    if (f.t) {
      var t = f.t, i = f.i, x = t.x[i] || {}, fl = t.f[i];
      return { n: x.n || "", y: t.y[i], c: t.c[i], d: t.d[i] < 0 ? null : t.d[i] / 10, h: fl & 1, ar: (fl >> 1) & 1, s: fl >> 2,
               t: x.t, k: x.k, q: x.q, nt: x.nt, ce: x.ce, dd: x.dd, ch: x.ch };
    }
    return f.row;
  }
  function datedItems() {
    if (!st.dated.items) st.dated.items = st.dated.rows.map(function (r) { return mkItem({ row: r }, r.n, r.lat, r.lon); });
    return st.dated.items;
  }

  // ------------------------------------------------------------------ view + tiles
  function viewer() { return st.api && st.api.viewer(); }
  function viewRect() {
    var v = viewer();
    if (!v) return null;
    var r = v.camera.computeViewRectangle && v.camera.computeViewRectangle();
    if (!r || r.east < r.west) return null;
    var d = 180 / Math.PI;
    return { w: r.west * d, e: r.east * d, s: r.south * d, n: r.north * d };
  }
  function neededTiles() {
    var rect = viewRect(), td = st.manifest.tile_deg, out = [];
    st.manifest.tiles.forEach(function (t) {
      if (rect) {
        var w = t[0] * td - 180, s = t[1] * td - 90;
        if (w > rect.e || w + td < rect.w || s > rect.n || s + td < rect.s) return;
      }
      out.push(t);
    });
    return out;
  }
  function activeFilter() { return st.active; }
  function schedule(ms) { clearTimeout(st.timer); st.timer = setTimeout(refresh, ms == null ? 120 : ms); }

  function refresh() {
    var s = st.s;
    if (!s || !s.on || !st.manifest) return;
    var v = viewer();
    if (!v) return;
    var h = v.camera.positionCartographic.height;
    clearBins();
    if (activeFilter()) { drawItems(filteredDated()); return; }
    if (h > HIGH_M) { drawBins(); return; }
    var need = neededTiles().filter(function (t) { return !st.tiles[t[3]]; });
    need.slice(0, 8).forEach(function (t) {
      st.loading += 1;
      get(base(st.L) + t[3]).then(function (data) { st.tiles[t[3]] = data; })
        .catch(function () { /* a tile that fails is retried on the next move */ })
        .then(function () { st.loading -= 1; if (!st.loading) schedule(30); });
    });
    drawItems(visibleItems());
  }
  function visibleItems() {
    var rect = viewRect(), out = [];
    neededTiles().forEach(function (t) {
      var d = st.tiles[t[3]];
      if (!d) return;
      var items = tileItems(d);
      if (!rect) { for (var i = 0; i < items.length; i += 1) out.push(items[i]); return; }
      for (var j = 0; j < items.length; j += 1) {
        var it = items[j];
        if (it.lon >= rect.w - 1 && it.lon <= rect.e + 1 && it.lat >= rect.s - 1 && it.lat <= rect.n + 1) out.push(it);
      }
    });
    return out;
  }
  function filteredDated() {
    return datedItems().filter(function (it) { var y = it.wreck.row.y; return y >= st.from && y <= st.to; });
  }
  function drawItems(items) {
    st.shown = items.length;
    var c = clusterer();
    if (!c) return;
    st.cur = items;
    c.markDirty();
    c.draw();
    setCount();
  }
  function clusterer() {
    if (st.clusterer || !root.GsaCluster) return st.clusterer;
    var Cesium = root.Cesium;
    st.clusterer = root.GsaCluster.bind({
      viewer: viewer,
      unclusterM: UNCLUSTER_M,
      sources: function () {
        return st.s && st.s.on && st.cur && st.cur.length ? [{ key: KEY, items: st.cur, color: st.L.color || "#e0a458", pinSize: 7,
          pinId: function (it) { return it; }, clusterExtra: function () { return { layerKey: KEY }; } }] : [];
      }
    });
    st.clusterer.attach();
    return st.clusterer;
  }
  function setCount() {
    var s = st.s;
    if (!s) return;
    s.count = activeFilter() ? filteredDated().length : st.manifest.total;
    st.api.render(KEY);
  }

  // ------------------------------------------------------------------ overview bins
  function clearBins() {
    var v = viewer();
    if (st.prims && v && !v.isDestroyed()) { v.scene.primitives.remove(st.prims.points); v.scene.primitives.remove(st.prims.labels); }
    st.prims = null;
  }
  function drawBins() {
    var v = viewer(), Cesium = root.Cesium;
    if (!v) return;
    if (st.clusterer) { st.cur = []; st.clusterer.markDirty(); st.clusterer.draw(); }
    var points = v.scene.primitives.add(new Cesium.PointPrimitiveCollection());
    var labels = v.scene.primitives.add(new Cesium.LabelCollection());
    st.prims = { points: points, labels: labels };
    var color = Cesium.Color.fromCssColorString(st.L.color || "#e0a458").withAlpha(0.9);
    var outline = Cesium.Color.fromCssColorString("#0b1218");
    st.manifest.bins.forEach(function (b) {
      var pos = Cesium.Cartesian3.fromDegrees(b[0], b[1], 0);
      var g = { n: b[2], cy: b[1], cx: b[0], members: [{ lat: b[1] - 1, lon: b[0] - 1 }, { lat: b[1] + 1, lon: b[0] + 1 }] };
      var id = root.GsaCluster.tag(g, { layerKey: KEY, wrk: true });
      points.add({ position: pos, color: color, pixelSize: Math.min(34, 15 + Math.log10(b[2]) * 7), outlineColor: outline, outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id: id });
      labels.add({ position: pos, text: b[2] >= 1000 ? (b[2] / 1000).toFixed(b[2] >= 10000 ? 0 : 1) + "k" : String(b[2]),
        font: "600 11px ui-monospace, SFMono-Regular, Menlo, monospace", fillColor: Cesium.Color.fromCssColorString("#0b1218"),
        style: Cesium.LabelStyle.FILL, horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id: id });
    });
    st.shown = st.manifest.total;
    setCount();
    cullBins();
  }
  function cullBins() {
    var v = viewer(), Cesium = root.Cesium;
    if (!v || !st.prims) return;
    var occ = st.occ || (st.occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
    occ.cameraPosition = v.camera.positionWC;
    var flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
    [st.prims.points, st.prims.labels].forEach(function (c) {
      for (var i = 0, n = c.length; i < n; i += 1) { var p = c.get(i); p.show = flat || occ.isPointVisible(p.position); }
    });
  }

  // ------------------------------------------------------------------ note (decade chart + year filter)
  function bucket(y) { return y < 1800 ? 0 : Math.floor(y / 10) * 10; }
  function chartData() {
    var m = {}, order = [];
    st.manifest.decades.forEach(function (d) { var k = bucket(d[0]); if (!(k in m)) { m[k] = 0; order.push(k); } m[k] += d[1]; });
    order.sort(function (a, b) { return a - b; });
    return order.map(function (k) { return [k, m[k]]; });
  }
  function noteHtml(L, s) {
    var m = st.manifest;
    if (!m) return "";
    var data = chartData(), max = Math.max.apply(null, data.map(function (d) { return d[1]; }).concat([1]));
    var bw = 216 / Math.max(1, data.length), bars = "";
    data.forEach(function (d, i) {
      var h = Math.max(1, Math.round(d[1] / max * 44));
      var inRange = st.active && !(d[0] > st.to || (d[0] ? d[0] + 9 : 1799) < st.from);
      var lab = d[0] ? d[0] + "s" : "before 1800";
      bars += '<rect class="sw-bar' + (inRange ? " on" : "") + '" data-sw-dec="' + d[0] + '" x="' + (2 + i * bw).toFixed(1) + '" y="' + (48 - h) + '" width="' + Math.max(1, bw - 1).toFixed(1) +
        '" height="' + h + '"><title>' + esc(lab + ": " + d[1] + " wrecks") + "</title></rect>";
    });
    var cap = '<p class="sw-cap">Year sunk is recorded for <b>' + fmt(m.dated) + "</b> of " + fmt(m.total) + " wrecks (" + (m.dated / m.total * 100).toFixed(1) +
      "%). The chart and the year filter use only those; no years are inferred.</p>";
    var rng = st.active ? "Showing " + fmt(filteredDated().length) + " wrecks sunk " + st.from + "–" + st.to :
      "All " + fmt(m.total) + " wrecks (" + fmt(m.dated) + " dated)";
    return '<div class="sw-note">' +
      '<p class="sw-sum" data-sw-sum>' + esc(rng) + (m.hazard ? " · " + fmt(m.hazard) + " charted as dangerous to navigation" : "") + "</p>" +
      '<svg class="sw-chart" viewBox="0 0 220 62" role="img" aria-label="Wrecks with a recorded year sunk, per decade">' + bars +
      '<text x="2" y="60" class="sw-ax">' + (data[0][0] ? data[0][0] : "<1800") + '</text><text x="218" y="60" text-anchor="end" class="sw-ax">' + data[data.length - 1][0] + "s</text></svg>" +
      '<label class="sw-rng"><span>From</span><input type="range" data-sw-from min="' + m.year_min + '" max="' + m.year_max + '" step="1" value="' + (st.active ? st.from : m.year_min) + '" aria-label="Year sunk, from"><b data-sw-fv>' + (st.active ? st.from : m.year_min) + "</b></label>" +
      '<label class="sw-rng"><span>To</span><input type="range" data-sw-to min="' + m.year_min + '" max="' + m.year_max + '" step="1" value="' + (st.active ? st.to : m.year_max) + '" aria-label="Year sunk, to"><b data-sw-tv>' + (st.active ? st.to : m.year_max) + "</b></label>" +
      '<button type="button" class="sw-reset" data-sw-reset' + (st.active ? "" : " disabled") + ">Show all years</button>" + cap + "</div>";
  }
  function applyRange(from, to) {
    var m = st.manifest;
    from = Math.max(m.year_min, Math.min(from, m.year_max)); to = Math.max(m.year_min, Math.min(to, m.year_max));
    if (from > to) { var t = from; from = to; to = t; }
    st.from = from; st.to = to;
    st.active = !(from <= m.year_min && to >= m.year_max);
    refresh();
  }
  if (typeof document !== "undefined") {
    document.addEventListener("input", function (ev) {
      var t = ev.target;
      if (!t || !t.matches || !t.matches("[data-sw-from],[data-sw-to]")) return;
      var box = t.closest(".sw-note");
      var a = box.querySelector("[data-sw-from]"), b = box.querySelector("[data-sw-to]");
      box.querySelector("[data-sw-fv]").textContent = a.value;
      box.querySelector("[data-sw-tv]").textContent = b.value;
    });
    document.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!st.manifest || !t || !t.matches || !t.matches("[data-sw-from],[data-sw-to]")) return;
      var box = t.closest(".sw-note");
      applyRange(Number(box.querySelector("[data-sw-from]").value), Number(box.querySelector("[data-sw-to]").value));
    });
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!st.manifest || !t || !t.closest) return;
      var dec = t.closest("[data-sw-dec]");
      if (dec) { var d = Number(dec.getAttribute("data-sw-dec")); applyRange(d ? d : st.manifest.year_min, d ? d + 9 : 1799); return; }
      if (t.closest("[data-sw-reset]")) applyRange(st.manifest.year_min, st.manifest.year_max);
    });
  }

  // ------------------------------------------------------------------ card
  function srcLinks(f, q) {
    var out = [];
    if (f.s & 1) out.push('<a href="' + LINKS.enc[1] + '" target="_blank" rel="noreferrer">' + esc(LINKS.enc[0]) + "</a>");
    if (f.s & 2) out.push('<a href="' + LINKS.awois[1] + '" target="_blank" rel="noreferrer">' + esc(LINKS.awois[0]) + "</a>");
    if (f.s & 4) out.push('<a href="' + LINKS.wd[1] + encodeURIComponent(q || "Q852190") + '" target="_blank" rel="noreferrer">' + esc(LINKS.wd[0]) + "</a>");
    return out;
  }
  function popupHtml(item) {
    var f = facts(item), cats = (st.manifest && st.manifest.cats) || [];
    var rows = [];
    function row(k, v) { if (v !== "" && v != null) rows.push("<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>"); }
    row("Date sunk", f.y ? String(f.y) : "not recorded");
    row("Vessel type", f.t || "not recorded");
    row("Cause", f.k || "not recorded");
    row("Depth", f.d != null ? "charted " + f.d + " m over the wreck (" + Math.round(f.d * 3.281) + " ft)" : "not charted");
    row("Chart category", f.c ? cats[f.c] : "");
    if (f.dd) row("Lives lost", fmt(f.dd));
    if (f.ar) row("Charted as", "wreck area");
    if (f.ch) row("Charted", "NOAA source date " + f.ch);
    var html = "<br>" + (f.h ? '<span class="sw-haz">HAZARD TO NAVIGATION: charted as a dangerous wreck</span><br>' : "") +
      '<dl class="nearby-facts gsx-facts">' + rows.join("") + "</dl>";
    if (f.nt) html += '<span class="gsx-card-det">Record note: ' + esc(f.nt) + "</span><br>";
    html += '<span class="gsx-card-credit">Source: ' + srcLinks(f, f.q).join(" · ") + ". Not for navigation.</span>";
    return html;
  }

  // ------------------------------------------------------------------ loader
  function injectCss() {
    if (document.getElementById("sw-css")) return;
    var css = document.createElement("style");
    css.id = "sw-css";
    css.textContent = ".sw-note .sw-sum{margin:2px 0;color:#d6e4ea}.sw-chart{width:100%;height:auto;display:block;margin:4px 0}.sw-bar{fill:#6f8fa0;cursor:pointer}.sw-bar.on,.sw-bar:hover{fill:#e0a458}.sw-ax{fill:#8aa0a9;font-size:7px}" +
      ".sw-rng{display:flex;align-items:center;gap:6px;margin:2px 0}.sw-rng span{width:32px;letter-spacing:.06em}.sw-rng input{flex:1;accent-color:#e0a458;height:14px}.sw-rng b{min-width:34px;text-align:right;font-weight:600;color:#d6e4ea}" +
      ".sw-reset{margin:4px 0;padding:3px 8px;font-size:10px;background:transparent;color:#9fd4e2;border:1px solid rgba(159,212,226,.4);border-radius:4px;cursor:pointer}.sw-reset:disabled{opacity:.4;cursor:default}.sw-cap{margin:4px 0;color:#93a9b2}" +
      "#selected .sw-haz{color:#ff8a6b;font-weight:600}";
    document.head.appendChild(css);
  }
  var loader = {
    add: function (L, s, api, token) {
      injectCss();
      st.L = L; st.s = s; st.api = api;
      return Promise.all([get(L.manifest), get(base(L) + "dated.json")]).then(function (r) {
        if (token !== s.token) return null;
        st.manifest = r[0];
        st.dated = st.dated || { rows: r[1] };
        if (!st.dated.rows) st.dated.rows = r[1];
        var m = st.manifest;
        if (!st.from) { st.from = m.year_min; st.to = m.year_max; }
        var v = viewer();
        if (v && !st.bound) {
          v.camera.moveEnd.addEventListener(function () { if (st.s && st.s.on) schedule(60); });
          v.scene.preRender.addEventListener(function () { if (st.prims && st.s && st.s.on) cullBins(); });
          st.bound = true;
        }
        s.count = m.total;
        schedule(0);
        return { shipwrecks: true };
      });
    },
    remove: function (L, s) {
      clearTimeout(st.timer);
      clearBins();
      if (st.clusterer) { st.cur = []; st.clusterer.removeAll(); }
      st.s = s; // s.on is already false
    },
    noteHtml: noteHtml,
    popupHtml: popupHtml
  };
  root.GsaShipwrecks = { loader: loader, state: st, facts: facts, refresh: refresh, applyRange: applyRange, viewer: viewer, noteHtml: noteHtml, popupHtml: popupHtml };
  if (root.GsaExtraLayers) root.GsaExtraLayers.register("shipwrecks", loader);
})(window);
