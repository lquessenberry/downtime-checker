/* globalstatus.app Presentation Mode adapter. Slides mirror the CMS-filtered catalog and draw each layer's live data. */
(function () {
  "use strict";
  var A = window.GlobalStatusWeb, D = window.GSData;
  if (!window.SitePresentation || !A || !D) return;
  var seq = 0, cache = new Map();
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ready() {
    return new Promise(function (res) {
      var n = 0;
      (function wait() { if (document.body.dataset.ready || ++n > 100) res(); else setTimeout(wait, 50); })();
    });
  }
  function dataFor(l) {
    var s = A.active.get(l.id);
    if (s && s.data) return Promise.resolve(s.data);
    var hit = cache.get(l.id);
    if (hit && Date.now() - hit.at < 300000) return hit.p;
    var street = l.id.indexOf("mly-") === 0;
    var view = street ? { lat: 40.758, lon: -73.9855, zoom: 15, bounds: { w: -73.995, e: -73.976, s: 40.752, n: 40.764 } } : { lat: 30, lon: -40, zoom: 2, bounds: { w: -170, e: 120, s: -50, n: 70 } };
    var p = D.load(l, view, {});
    cache.set(l.id, { at: Date.now(), p: p });
    p.catch(function () { cache.delete(l.id); });
    if (cache.size > 30) cache.delete(cache.keys().next().value);
    return p;
  }
  function ll(c) { return c.map(function (p) { return [p[1], p[0]]; }); }

  window.SitePresentation.init({
    siteTitle: A.label || (window.GS_WEB_APP && window.GS_WEB_APP.label) || "Global Status",
    alwaysRefresh: true,
    getData: async function () {
      await ready();
      var C = A.cats;
      var categories = Object.keys(C).filter(function (g) { return A.layers.some(function (l) { return l.group === g; }); })
        .map(function (g) { return { id: g, title: C[g][0], icon: C[g][1], color: C[g][2] }; });
      var items = A.layers.map(function (l) {
        var c = C[l.group];
        return { id: l.id, title: l.name, desc: l.desc || c[0], category: l.group, categoryLabel: c[0], badge: l.sub || "", icon: c[1], color: l.color || c[2],
          image: A.layerPic(l), _layer: l, globeUrl: A.globeUrl([l.id]) };
      });
      return { categories: categories, items: items };
    },
    onMapSync: function (item, map, overlay, L) {
      var my = ++seq;
      if (!item._layer) return;
      var pinned = isFinite(item.lat) && isFinite(item.lon);
      var status = function (t) { var el = document.querySelector("#sp-overlay [data-sp-vis-status], #sp-overlay [data-sp-status]"); if (el && my === seq) el.textContent = t; };
      status("Loading " + item._layer.name + "…");
      dataFor(item._layer).then(function (d) {
        if (my !== seq || !d || !map.hasLayer(overlay)) return;
        (d.tiles || []).forEach(function (t) {
          var r = L.tileLayer("", { maxZoom: 19, maxNativeZoom: t.max == null ? 12 : t.max, opacity: 0.75, zIndex: 5, className: "gs-pres-raster" });
          r.getTileUrl = function (c) { var n = Math.pow(2, c.z); return t.url(c.z, ((c.x % n) + n) % n, D.clamp(c.y, 0, n - 1)); };
          overlay.addLayer(r);
        });
        var all = (d.items || []).filter(function (x) { return !x.unmapped && isFinite(x.lat) && isFinite(x.lon); });
        var step = Math.max(1, Math.ceil(all.length / 700)), renderer = map._gsRenderer || (map._gsRenderer = L.canvas({ padding: 0.3 })), pts = [], shapes = 0;
        for (var i = 0; i < all.length; i += step) {
          var it = all[i], col = it.color || item.color || "#38bdf8", m;
          if (it.rings && it.rings.length && shapes++ < 250) m = L.polygon(it.rings.map(ll), { renderer: renderer, color: col, weight: 1, fillColor: col, fillOpacity: 0.4 });
          else m = L.circleMarker([it.lat, it.lon], { renderer: renderer, radius: Math.min(it.size || 4.5, 9), color: "#05070d", weight: 1, fillColor: col, fillOpacity: 0.9 });
          m.bindTooltip(esc(D.plain(it.name) || item.title));
          overlay.addLayer(m);
          if (it.lines && it.lines.length && shapes++ < 400) overlay.addLayer(L.polyline(it.lines.map(ll), { renderer: renderer, color: col, weight: 1.5, opacity: 0.8, interactive: false }));
          pts.push([D.clamp(it.lat, -80, 80), it.lon]);
        }
        status(D.plain(d.note) || (d.tiles ? item._layer.name : (d.items || []).length.toLocaleString("en-US") + " records"));
        if (!pinned && pts.length) setTimeout(function () {
          if (my !== seq || !map.hasLayer(overlay)) return;
          if (pts.length === 1) map.setView(pts[0], 4, { animate: false });
          else map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 13, animate: false });
        }, 120);
      }).catch(function (e) { status(e && e.gated ? "Sign in to view this layer's live data." : "This layer's data is unavailable right now."); });
    }
  });
})();
