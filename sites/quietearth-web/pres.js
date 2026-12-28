/* quietearth.app Presentation Mode adapter */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";

  var CATS = {
    "natural-disasters": ["Natural Disasters", "◉", "#fb923c", 35.6, 139.7],
    "weather": ["Weather & Satellite", "☁", "#7dd3fc", 38.5, -96.5],
    "floods-water": ["Floods, Rivers & Oceans", "≈", "#38bdf8", 32.3, -90.9],
    "space": ["Space & Astronomy", "✦", "#c4b5fd", 28.5, -80.6],
    "earth-oceans": ["Earth & Oceans", "◈", "#5eead4", 0.0, -30.0],
    "environment-energy": ["Environment & Energy", "❧", "#a3e635", 41.2, -98.0],
    "health": ["Health & Food", "✚", "#f9a8d4", 12.0, 18.0],
    "transportation": ["Aviation & Shipping", "✈", "#fbbf24", 39.8, -75.2],
    "power-comms": ["Power & Communications", "⚡", "#facc15", 37.8, -95.7],
    "government-infrastructure": ["Government & Infrastructure", "❖", "#93c5fd", 38.9, -77.0],
    "global-population": ["Global Population & Economy", "◐", "#f472b6", 30.0, 15.0],
    "emergency": ["Emergency & Safety", "▲", "#f87171", 39.0, -98.0],
    "crime": ["Crime & Public Safety", "◆", "#fb7185", 41.8, -87.6],
    "firearms": ["Firearms & Laws", "◎", "#fdba74", 39.5, -98.3],
    "surveillance": ["Cameras & Sensors", "◉", "#67e8f9", 51.5, -0.1],
    "livecams": ["Live Webcams", "▣", "#6ee7b7", 40.7, -74.0],
    "news": ["News & Alerts", "◈", "#cbd5e1", 48.8, 2.3],
    "tools": ["Map Tools", "⚙", "#8ee0b5", 37.0, -95.0]
  };

  var catalogPromise = null;
  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetch("/quietearth-web/catalog.json?v=" + encodeURIComponent(V))
        .then(function (r) { return r.json(); })
        .catch(function () { return { layers: [] }; });
    }
    return catalogPromise;
  }

  window.SitePresentation.init({
    siteTitle: "Quiet Earth",
    getData: async function () {
      var cat = await loadCatalog();
      var layers = (cat && Array.isArray(cat.layers)) ? cat.layers : [];
      var usedGroups = new Set(layers.map(function (l) { return l.group; }));
      var categories = Object.keys(CATS).filter(function (g) { return usedGroups.has(g); }).map(function (g) {
        return { id: g, title: CATS[g][0], icon: CATS[g][1], color: CATS[g][2] };
      });
      var items = layers.map(function (l, idx) {
        var c = CATS[l.group] || ["Other", "◈", "#8ee0b5", 20, -20];
        var lat = (l.reg && typeof l.reg.lat === "number") ? l.reg.lat : c[3] + ((idx % 7) - 3) * 0.4;
        var lon = (l.reg && typeof l.reg.lon === "number") ? l.reg.lon : c[4] + ((idx % 5) - 2) * 0.6;
        return {
          id: l.id,
          title: l.name || l.id,
          desc: l.desc || (c[0] + " layer on Quiet Earth."),
          category: l.group,
          categoryLabel: c[0],
          badge: l.sub || c[0],
          icon: c[1],
          color: (l.reg && (l.reg.color || l.reg.stroke || l.reg.fill)) || c[2],
          image: "/quietearth-web/img/" + l.group + ".webp?v=" + encodeURIComponent(V),
          lat: lat,
          lon: lon,
          zoom: 4,
          location: l.sub || c[0],
          _layer: l,
          globeUrl: "/app/globe/?splash=0&welcome=0&on=" + encodeURIComponent(l.id)
        };
      });
      return { categories: categories, items: items };
    },
    onMapSync: function (item, map, overlayLayer, L) {
      if (!item._layer || !window.QEData || typeof window.QEData.load !== "function") return;
      window.QEData.load(item._layer).then(function (res) {
        if (!res || !Array.isArray(res.features) || !overlayLayer) return;
        var pts = [];
        res.features.slice(0, 120).forEach(function (f) {
          var lat = f.lat != null ? Number(f.lat) : (f.y != null ? Number(f.y) : NaN);
          var lon = f.lon != null ? Number(f.lon) : (f.x != null ? Number(f.x) : NaN);
          if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 89) return;
          pts.push([lat, lon]);
          L.circleMarker([lat, lon], {
            radius: 4.5, color: "#07120f", weight: 1,
            fillColor: item.color || "#8ee0b5", fillOpacity: 0.85
          }).bindTooltip(String(f.name || f.n || f.title || item.title)).addTo(overlayLayer);
        });
        if (pts.length >= 2) {
          try { map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 7 }); } catch (e) {}
        }
      }).catch(function () {});
    }
  });
})();
