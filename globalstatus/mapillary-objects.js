/* Global Status · Mapillary detected street objects (API v4 map features).
 *
 * Four layers, all off by default, single-dot pins, never clustered:
 *   SURVEILLANCE                   Street Cameras (Mapillary)    (object--cctv-camera)
 *   TRANSPORTATION                 Traffic Signals & Crossings  (traffic lights, rail crossing signs)
 *   TRANSPORTATION                 Traffic Signs                (mly_map_feature_traffic_sign)
 *   GOVERNMENT & INFRASTRUCTURE    Street Infrastructure        (utility poles, streetlights, fire hydrants)
 *
 * Data: /api/street/tile/objects|signs/14/{x}/{y}, which reads the Mapillary vector tiles
 * (mly_map_feature_point, mly_map_feature_traffic_sign) on the server so the token stays there.
 * Those tiles only exist at zoom 14, so the layers draw the z14 tiles in view and ask the
 * viewer to zoom in when the view is too wide. Cards use the shared #selected card and are
 * plain text only: no links.
 */
(function (root) {
  "use strict";
  const REG = root.GSX_REGISTRY;
  if (!REG) return;
  // This file loads before extra-layers.js so the four layers are in the registry when the
  // sidebar is built. The loader is registered once extra-layers.js has run.
  let XL = null;

  const CREDIT = "Detected by Mapillary from street-level photos contributed by its community (CC BY-SA 4.0). Positions are computed and can be off by a few metres.";
  const LAYERS = [
    {
      key: "mly-street-cameras", name: "Street Cameras (Mapillary)", group: "surveillance", sub: "Cameras",
      kind: "mly-objects", color: "#ff5fa2", sets: ["objects"], types: ["camera"],
      desc: "Surveillance cameras that Mapillary detected in street-level photos. Shown for the streets in view when zoomed in to street level. Detected automatically, so it is incomplete and can include mistakes.",
      credit: CREDIT,
    },
    {
      key: "mly-traffic-signals", name: "Traffic Signals & Crossings", group: "transportation", sub: "",
      kind: "mly-objects", color: "#5be37d", sets: ["objects", "signs"], types: ["signal", "rail"],
      desc: "Traffic lights and rail crossing signs that Mapillary detected in street-level photos. Shown for the streets in view when zoomed in to street level. Detected automatically, so it is incomplete and can include mistakes.",
      credit: CREDIT,
    },
    {
      key: "mly-traffic-signs", name: "Traffic Signs", group: "transportation", sub: "",
      kind: "mly-objects", color: "#4da3ff", sets: ["signs"], types: ["sign"],
      desc: "Traffic signs that Mapillary detected in street-level photos, such as stop, yield, speed limit and parking signs. Rail crossing signs are in Traffic Signals & Crossings. Shown for the streets in view when zoomed in to street level. Detected automatically, so it is incomplete and can include mistakes.",
      credit: CREDIT,
    },
    {
      key: "mly-street-infrastructure", name: "Street Infrastructure", group: "government-infrastructure", sub: "",
      kind: "mly-objects", color: "#ffd166", sets: ["objects"], types: ["pole", "light", "hydrant"],
      desc: "Utility poles, streetlights and fire hydrants that Mapillary detected in street-level photos. Shown for the streets in view when zoomed in to street level. Detected automatically, so it is incomplete and can include mistakes.",
      credit: CREDIT,
    },
  ];
  for (const L of LAYERS) if (!REG.layers.some((x) => x.key === L.key)) REG.layers.push(L);

  const TYPE = {
    camera: { label: "Surveillance camera", color: "#ff5fa2" },
    pole: { label: "Utility pole", color: "#c8a26a" },
    light: { label: "Streetlight", color: "#ffe66d" },
    hydrant: { label: "Fire hydrant", color: "#ff4d3a" },
    signal: { label: "Traffic light", color: "#5be37d" },
    rail: { label: "Rail crossing sign", color: "#ffffff" },
    sign: { label: "Traffic sign", color: "#4da3ff" },
  };

  const Z = 14;
  const MAX_TILES = 20;
  const cache = new Map(); // url -> Promise
  const states = new Map(); // key -> { L, s, api, tiles: Map, coll, timer, hooked, gen }

  function lonToX(lon) { return Math.floor((lon + 180) / 360 * Math.pow(2, Z)); }
  function latToY(lat) {
    const l = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return Math.floor((1 - Math.asinh(Math.tan(l)) / Math.PI) / 2 * Math.pow(2, Z));
  }

  function viewRect(v) {
    const C = root.Cesium.Math;
    const r = v.camera.computeViewRectangle(v.scene.globe.ellipsoid);
    if (!r) return null;
    const w = C.toDegrees(r.west), e = C.toDegrees(r.east), s = C.toDegrees(r.south), n = C.toDegrees(r.north);
    if (e < w) return null;
    return { w, e, s, n };
  }

  function tilesInView(v) {
    const r = viewRect(v);
    if (!r) return null;
    const n = Math.pow(2, Z);
    const x0 = Math.max(0, lonToX(r.w)), x1 = Math.min(n - 1, lonToX(r.e));
    const y0 = Math.max(0, latToY(r.n)), y1 = Math.min(n - 1, latToY(r.s));
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > MAX_TILES) return null;
    const out = [];
    for (let x = x0; x <= x1; x += 1) for (let y = y0; y <= y1; y += 1) out.push(x + "/" + y);
    return out;
  }

  function loadTile(set, xy) {
    const url = "/api/street/tile/" + set + "/" + Z + "/" + xy;
    if (cache.has(url)) return cache.get(url);
    const p = fetch(url).then((res) => (res.ok ? res.json() : null)).then((b) => (b && b.ok && Array.isArray(b.points) ? b.points : [])).catch(() => {
      cache.delete(url);
      return [];
    });
    cache.set(url, p);
    if (cache.size > 240) cache.delete(cache.keys().next().value);
    return p;
  }

  function stateFor(L) {
    let st = states.get(L.key);
    if (!st) { st = { L, tiles: new Map(), coll: null, timer: null, gen: 0, hooked: false, count: 0 }; states.set(L.key, st); }
    return st;
  }

  function plainSign(value) {
    // "regulatory--maximum-speed-limit-30--g1" -> "Regulatory: maximum speed limit 30"
    const parts = String(value || "").split("--").filter((p) => p && !/^g\d+$/.test(p));
    if (!parts.length) return "";
    const head = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    const rest = parts.slice(1).join(", ").replace(/-/g, " ");
    return rest ? head + ": " + rest : head;
  }

  function draw(st) {
    const v = st.api.viewer();
    if (!v) return;
    const Cesium = root.Cesium;
    if (!st.coll) st.coll = v.scene.primitives.add(new Cesium.PointPrimitiveCollection());
    st.coll.removeAll();
    const outline = Cesium.Color.fromCssColorString("#0b1218");
    const types = new Set(st.L.types);
    const seen = new Set();
    let n = 0;
    for (const pts of st.tiles.values()) {
      for (const p of pts) {
        const lon = p[0], lat = p[1], code = p[2];
        if (!types.has(code) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const dup = code + "|" + lon + "|" + lat;
        if (seen.has(dup)) continue;
        seen.add(dup);
        const t = TYPE[code] || { label: "Street object", color: st.L.color };
        const sign = code === "sign" || code === "rail" ? p[3] : "";
        const seenAt = code === "sign" || code === "rail" ? p[4] : p[3];
        const item = {
          xl: true, xlKey: st.L.key, layer: "xl:" + st.L.key, kind: st.L.name,
          name: "", lat, lon, mlyType: code, mlySign: sign || "", mlySeen: seenAt || null,
        };
        st.coll.add({
          position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
          color: Cesium.Color.fromCssColorString(t.color),
          pixelSize: 7,
          outlineColor: outline,
          outlineWidth: 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          id: item,
        });
        n += 1;
      }
    }
    st.count = n;
    st.s.count = n;
    st.api.render(st.L.key);
    st.api.cullSoon();
    if (v.scene.requestRender) v.scene.requestRender();
  }

  function refresh(st) {
    if (!st.s.on) return;
    const v = st.api.viewer();
    if (!v) return;
    const tiles = tilesInView(v);
    const gen = ++st.gen;
    if (!tiles) {
      st.tiles.clear();
      if (st.coll) st.coll.removeAll();
      st.count = 0;
      st.s.count = null;
      st.s.info = "Zoom in to street level to see these.";
      st.api.render(st.L.key);
      if (v.scene.requestRender) v.scene.requestRender();
      return;
    }
    st.s.info = "";
    const want = new Set(tiles);
    for (const k of Array.from(st.tiles.keys())) if (!want.has(k)) st.tiles.delete(k);
    const jobs = [];
    for (const xy of tiles) {
      if (st.tiles.has(xy)) continue;
      jobs.push(Promise.all(st.L.sets.map((set) => loadTile(set, xy))).then((lists) => {
        if (gen !== st.gen || !st.s.on) return;
        st.tiles.set(xy, [].concat.apply([], lists));
      }));
    }
    Promise.all(jobs).then(() => {
      if (gen !== st.gen || !st.s.on) return;
      draw(st);
    });
  }

  function schedule(st) {
    if (st.timer) clearTimeout(st.timer);
    st.timer = setTimeout(() => { st.timer = null; refresh(st); }, 250);
  }

  const loader = {
    add(L, s, api) {
      const st = stateFor(L);
      st.s = s;
      st.api = api;
      const v = api.viewer();
      if (v && !st.hooked) {
        st.hooked = true;
        v.camera.moveEnd.addEventListener(() => { if (st.s && st.s.on) schedule(st); });
      }
      s.count = null;
      refresh(st);
      return st;
    },
    remove(L, s) {
      const st = states.get(L.key);
      if (!st) return;
      st.gen += 1;
      if (st.timer) { clearTimeout(st.timer); st.timer = null; }
      st.tiles.clear();
      const v = st.api && st.api.viewer();
      if (st.coll && v && !v.isDestroyed()) v.scene.primitives.remove(st.coll);
      st.coll = null;
      s.info = "";
    },
    popupHtml(item, opts, api) {
      const esc = api.esc;
      const t = TYPE[item.mlyType] || { label: "Street object" };
      const facts = [["Type", t.label]];
      const sign = plainSign(item.mlySign);
      if (sign) facts.push(["Sign", sign]);
      facts.push(["Position", item.lat.toFixed(5) + ", " + item.lon.toFixed(5)]);
      if (item.mlySeen) {
        const d = new Date(Number(item.mlySeen));
        if (!isNaN(d.getTime())) facts.push(["Last seen", d.toUTCString().replace("GMT", "UTC")]);
      }
      facts.push(["Source", "Mapillary street-level photos"]);
      const L = LAYERS.find((x) => x.key === item.xlKey) || {};
      return "<br><strong>" + esc(t.label.toUpperCase()) + "</strong>" +
        '<br><dl class="nearby-facts gsx-facts">' + facts.map(([k, val]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(val) + "</dd></div>").join("") + "</dl>" +
        '<br><span class="gsx-card-credit">' + esc(L.credit || CREDIT) + "</span>";
    },
  };
  function registerLoader() {
    XL = root.GsaExtraLayers;
    if (XL) XL.register("mly-objects", loader);
  }
  if (root.GsaExtraLayers) registerLoader();
  else document.addEventListener("DOMContentLoaded", registerLoader);

  root.GsaMapillaryObjects = {
    count: (key) => { const st = states.get(key); return st ? st.count : 0; },
    visiblePin: (key) => (root.GsaExtraLayers ? root.GsaExtraLayers.visiblePin(key) : null),
  };
})(window);
