/* Global Status · POPULATION > CITIES, TOWNS & UNINCORPORATED COMMUNITIES (US Census)
 *
 * Loaded on first toggle (live-feeds-loader.js registers a stub for kind "census-places").
 * Static data baked once from US federal public-domain sources, served from this site only
 * (the browser never calls the Census Bureau or USGS):
 *   layers-data/places/index.json   every place as one point, biggest 2020 population first
 *   layers-data/places/pSS.json     one state's places: attributes + simplified boundaries
 *   layers-data/places/gSS.json     one state's USGS GNIS named communities outside any Census place
 * Rendering by camera height: population-sized points when zoomed out, then every place as a
 * point, then boundaries drawn as raster tiles (one canvas per map tile, no per-polygon
 * geometry) with name labels. Clicks on boundaries are resolved by point-in-polygon (pickAt).
 */
(function (root) {
  "use strict";
  const BASE = "/layers-data/places/";
  const R = 6378137;
  const COL = { inc: "#f2b134", cdp: "#3fb7ff", gnis: "#c3a6ff" };
  const POLY_H = 120000;   // camera height (m) below which boundaries are drawn
  const POP_STEPS = [0, 100, 500, 1000, 2500, 5000, 10000, 50000, 100000, 500000, 1000000];
  const KIND = ["Incorporated city or town", "Census designated place (unincorporated)"];
  const JONESBORO = { lon: -90.7043, lat: 35.8423, h: 30000 };

  const S = {
    L: null, api: null, s: null, token: 0, index: null,
    states: new Map(),   // st -> { data|null, promise, gnis, gnisPromise, gcoll }
    pts: null, labels: null, layer: null, panel: null, timer: 0, hooks: [],
    f: { inc: true, cdp: true, gnis: true, min: 0, max: 0 }, // max 0 = no upper limit
    h: 1e7, mode: "points", matched: 0, lastKey: "", css: false,
  };

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n).toLocaleString("en-US");
  async function getJson(url) {
    const r = await fetch(url, { credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  const merc = (lat) => R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const mx = (lon) => (lon * Math.PI * R) / 180;

  function passes(kind, pop) {
    const f = S.f;
    if (kind === 0 ? !f.inc : !f.cdp) return false;
    const p = pop == null ? 0 : pop;
    return p >= f.min && (!f.max || p <= f.max);
  }

  // ------------------------------------------------------------ data
  function decodeState(body) {
    const q = body.q;
    const places = body.places.map((r) => {
      const polys = [];
      let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
      for (const rings of r[12]) {
        const out = [];
        let bx0 = 1e18, by0 = 1e18, bx1 = -1e18, by1 = -1e18;
        for (const flat of rings) {
          const n = flat.length / 2;
          const X = new Float64Array(n), Y = new Float64Array(n);
          let ix = flat[0], iy = flat[1];
          for (let i = 0; i < n; i += 1) {
            if (i) { ix += flat[2 * i]; iy += flat[2 * i + 1]; }
            X[i] = mx(ix / q); Y[i] = merc(iy / q);
            if (X[i] < bx0) bx0 = X[i]; if (X[i] > bx1) bx1 = X[i];
            if (Y[i] < by0) by0 = Y[i]; if (Y[i] > by1) by1 = Y[i];
          }
          out.push({ X, Y });
        }
        polys.push({ rings: out, bb: [bx0, by0, bx1, by1] });
        x0 = Math.min(x0, bx0); y0 = Math.min(y0, by0); x1 = Math.max(x1, bx1); y1 = Math.max(y1, by1);
      }
      return { st: body.st, ab: body.ab, sname: body.name, geoid: body.st + r[0], name: r[1], kind: r[2], classfp: r[3], pop: r[4],
        acs: r[5], moe: r[6], land: r[7], dens: r[8], county: body.counties[r[9]] || "", lon: r[10] / q, lat: r[11] / q, polys, bb: [x0, y0, x1, y1] };
    });
    return { places, byGeoid: new Map(places.map((p) => [p.geoid, p])) };
  }

  function stateEntry(st) {
    let e = S.states.get(st);
    if (!e) { e = { data: null, promise: null, gnis: null, gnisPromise: null, gcoll: null }; S.states.set(st, e); }
    return e;
  }
  function loadState(st) {
    const e = stateEntry(st);
    if (e.data || e.promise) return e.promise || Promise.resolve(e.data);
    e.promise = getJson(BASE + "p" + st + ".json").then((b) => { e.data = decodeState(b); e.promise = null; scheduleLayerRebuild(); scheduleUpdate(); return e.data; })
      .catch((err) => { e.promise = null; throw err; });
    return e.promise;
  }
  function loadGnis(st) {
    const e = stateEntry(st);
    if (e.gnis || e.gnisPromise) return e.gnisPromise || Promise.resolve(e.gnis);
    e.gnisPromise = getJson(BASE + "g" + st + ".json").then((b) => { e.gnis = b; e.gnisPromise = null; buildGnis(st); return b; })
      .catch(() => { e.gnisPromise = null; });
    return e.gnisPromise;
  }

  // ------------------------------------------------------------ view
  function viewBox() {
    const v = S.api.viewer(), C = root.Cesium;
    let rect = null;
    try { rect = v.camera.computeViewRectangle(C.Ellipsoid.WGS84); } catch (e) { rect = null; }
    if (!rect) {
      const c = v.camera.positionCartographic;
      const lo = C.Math.toDegrees(c.longitude), la = C.Math.toDegrees(c.latitude);
      return [lo - 2, la - 2, lo + 2, la + 2];
    }
    return [C.Math.toDegrees(rect.west), C.Math.toDegrees(rect.south), C.Math.toDegrees(rect.east), C.Math.toDegrees(rect.north)];
  }
  function statesInView(box, pad) {
    return S.index.states.filter((s) => !(s.bbox[0] > box[2] + pad || s.bbox[2] < box[0] - pad || s.bbox[1] > box[3] + pad || s.bbox[3] < box[1] - pad));
  }

  // ------------------------------------------------------------ points (all places)
  function buildPoints() {
    const v = S.api.viewer(), C = root.Cesium;
    if (S.pts) v.scene.primitives.remove(S.pts);
    S.pts = v.scene.primitives.add(new C.PointPrimitiveCollection());
    const outline = C.Color.fromCssColorString("#0b1218");
    const cols = [C.Color.fromCssColorString(COL.inc), C.Color.fromCssColorString(COL.cdp)];
    S.ptList = [];
    S.index.places.forEach((r, i) => {
      const st = S.index.states[r[0]];
      const item = { xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name, census: { i }, name: r[2], lat: r[6] / 1e4, lon: r[5] / 1e4 };
      const size = r[4] ? Math.min(11, 3 + Math.log10(Math.max(r[4], 10)) * 1.15) : 3;
      S.ptList.push(S.pts.add({ position: C.Cartesian3.fromDegrees(item.lon, item.lat, 0), color: cols[r[3]] || cols[0], pixelSize: size,
        outlineColor: outline, outlineWidth: 0.8, disableDepthTestDistance: Number.POSITIVE_INFINITY, id: item, show: false }));
    });
  }

  function applyPoints(box) {
    const v = S.api.viewer(), C = root.Cesium;
    const h = S.h;
    const minPop = h > 2.5e6 ? 25000 : h > 6e5 ? 2500 : 0;
    const polys = S.mode === "polygons";
    const occ = applyPoints.occ || (applyPoints.occ = new C.EllipsoidalOccluder(C.Ellipsoid.WGS84));
    occ.cameraPosition = v.camera.positionWC;
    const flat = v.scene.mode !== C.SceneMode.SCENE3D;
    const check = h > 4e5;
    let matched = 0;
    const P = S.index.places;
    for (let i = 0; i < P.length; i += 1) {
      const r = P[i], p = S.ptList[i];
      const ok = passes(r[3], r[4]);
      if (ok) matched += 1;
      let show = ok && (r[4] == null ? 0 : r[4]) >= minPop;
      if (show && polys) { const e = S.states.get(S.index.states[r[0]].st); if (e && e.data) show = false; }
      if (show && box && !check) { const lo = r[5] / 1e4, la = r[6] / 1e4; show = lo >= box[0] - 0.2 && lo <= box[2] + 0.2 && la >= box[1] - 0.2 && la <= box[3] + 0.2; }
      if (show && check && !flat) show = occ.isPointVisible(p.position);
      p.show = show;
    }
    S.matched = matched;
  }

  // ------------------------------------------------------------ GNIS points
  function buildGnis(st) {
    const e = stateEntry(st), v = S.api.viewer(), C = root.Cesium;
    if (!e.gnis || e.gcoll) return;
    const meta = S.index.states.find((s) => s.st === st);
    const coll = e.gcoll = v.scene.primitives.add(new C.PointPrimitiveCollection());
    const col = C.Color.fromCssColorString(COL.gnis), outline = C.Color.fromCssColorString("#0b1218");
    for (const r of e.gnis.p) {
      const item = { xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name, gnis: { id: r[0], county: e.gnis.counties[r[4]] || "", ab: meta ? meta.ab : "" }, name: r[1], lat: r[3] / e.gnis.q, lon: r[2] / e.gnis.q };
      coll.add({ position: C.Cartesian3.fromDegrees(item.lon, item.lat, 0), color: col, pixelSize: 4.5, outlineColor: outline, outlineWidth: 0.8,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id: item });
    }
    coll.show = S.mode === "polygons" && gnisAllowed();
  }
  const gnisAllowed = () => S.f.gnis && !S.f.min && !S.f.max;

  // ------------------------------------------------------------ boundary tiles
  function drawTile(x, y, level) {
    const C = root.Cesium;
    const ts = S.tiling;
    const nr = ts.tileXYToNativeRectangle(x, y, level);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const ctx = cv.getContext("2d");
    const sx = 256 / (nr.east - nr.west), sy = 256 / (nr.north - nr.south);
    const lw = level >= 13 ? 2 : level >= 10 ? 1.5 : 1.1;
    for (const e of S.states.values()) {
      if (!e.data) continue;
      for (const p of e.data.places) {
        if (p.bb[2] < nr.west || p.bb[0] > nr.east || p.bb[3] < nr.south || p.bb[1] > nr.north) continue;
        if (!passes(p.kind, p.pop)) continue;
        if ((p.bb[2] - p.bb[0]) * sx < 0.6 && (p.bb[3] - p.bb[1]) * sy < 0.6) continue;
        const cdp = p.kind === 1;
        ctx.beginPath();
        for (const poly of p.polys) {
          if (poly.bb[2] < nr.west || poly.bb[0] > nr.east || poly.bb[3] < nr.south || poly.bb[1] > nr.north) continue;
          for (const ring of poly.rings) {
            const n = ring.X.length;
            ctx.moveTo((ring.X[0] - nr.west) * sx, (nr.north - ring.Y[0]) * sy);
            for (let i = 1; i < n; i += 1) ctx.lineTo((ring.X[i] - nr.west) * sx, (nr.north - ring.Y[i]) * sy);
            ctx.closePath();
          }
        }
        ctx.fillStyle = cdp ? "rgba(63,183,255,0.30)" : "rgba(242,177,52,0.24)";
        ctx.fill("evenodd");
        ctx.lineWidth = lw;
        ctx.strokeStyle = cdp ? "rgba(120,210,255,0.95)" : "rgba(255,200,90,0.95)";
        ctx.setLineDash(cdp ? [5, 3] : []);
        ctx.stroke();
      }
    }
    return cv;
  }

  function makeProvider() {
    const C = root.Cesium;
    S.tiling = new C.WebMercatorTilingScheme();
    return {
      tilingScheme: S.tiling, rectangle: S.tiling.rectangle, tileWidth: 256, tileHeight: 256, minimumLevel: 3, maximumLevel: 16,
      tileDiscardPolicy: undefined, errorEvent: new C.Event(), credit: undefined, proxy: undefined, hasAlphaChannel: true,
      ready: true, readyPromise: Promise.resolve(true),
      getTileCredits() { return []; },
      requestImage(x, y, level) { return Promise.resolve(drawTile(x, y, level)); },
      pickFeatures() { return undefined; },
    };
  }

  let rebuildTimer = 0;
  function scheduleLayerRebuild() {
    if (rebuildTimer) return;
    rebuildTimer = setTimeout(() => { rebuildTimer = 0; rebuildLayer(); }, 120);
  }
  function rebuildLayer() {
    const v = S.api && S.api.viewer();
    if (!v || v.isDestroyed() || !S.L) return;
    const old = S.layer;
    const layer = v.imageryLayers.addImageryProvider(makeProvider());
    layer.alpha = 1;
    layer.show = S.mode === "polygons";
    S.layer = layer;
    if (old) v.imageryLayers.remove(old, true);
    v.scene.requestRender && v.scene.requestRender();
  }

  // ------------------------------------------------------------ labels
  function applyLabels(box) {
    const v = S.api.viewer(), C = root.Cesium;
    if (!S.labels) S.labels = v.scene.primitives.add(new C.LabelCollection());
    S.labels.removeAll();
    if (S.mode !== "polygons") return;
    const list = [];
    for (const e of S.states.values()) {
      if (!e.data) continue;
      for (const p of e.data.places) {
        if (p.lon < box[0] || p.lon > box[2] || p.lat < box[1] || p.lat > box[3]) continue;
        if (!passes(p.kind, p.pop)) continue;
        list.push(p);
      }
    }
    list.sort((a, b) => (b.pop || 0) - (a.pop || 0));
    const max = S.h < 40000 ? 140 : 70;
    for (const p of list.slice(0, max)) {
      S.labels.add({ position: C.Cartesian3.fromDegrees(p.lon, p.lat, 0), text: p.name.replace(/ (city|town|village|CDP|borough|municipality)$/i, "") + (p.pop != null ? "\n" + num(p.pop) : ""),
        font: "600 12px system-ui, sans-serif", fillColor: C.Color.WHITE, outlineColor: C.Color.fromCssColorString("#0b1218"), outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.CENTER, horizontalOrigin: C.HorizontalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, scale: 0.95, id: undefined });
    }
  }

  // ------------------------------------------------------------ update loop
  function scheduleUpdate() {
    if (S.timer) return;
    S.timer = setTimeout(() => { S.timer = 0; update(); }, 160);
  }
  function update() {
    const v = S.api && S.api.viewer();
    if (!v || v.isDestroyed() || !S.index || !S.L) return;
    S.h = v.camera.positionCartographic.height;
    const box = viewBox();
    const mode = S.h <= POLY_H ? "polygons" : "points";
    const changed = mode !== S.mode;
    S.mode = mode;
    // Warm the states in view so cards have county, area and density; boundaries wait for polygon mode.
    if (S.h <= 1.2e6) for (const s of statesInView(box, 0.2).slice(0, 4)) { loadState(s.st).catch(() => {}); if (mode === "polygons") loadGnis(s.st); }
    if (S.layer && S.layer.show !== (mode === "polygons")) S.layer.show = mode === "polygons";
    for (const [st, e] of S.states) if (e.gcoll) {
      const meta = S.index.states.find((s) => s.st === st);
      const inView = meta && !(meta.bbox[0] > box[2] || meta.bbox[2] < box[0] || meta.bbox[1] > box[3] || meta.bbox[3] < box[1]);
      e.gcoll.show = mode === "polygons" && gnisAllowed() && inView;
    }
    applyPoints(mode === "polygons" ? box : (S.h > 4e5 ? null : box));
    applyLabels(box);
    if (changed) renderPanel();
    renderStats();
    if (S.s) { S.s.count = S.matched; S.api.render(S.L.key); }
    v.scene.requestRender && v.scene.requestRender();
  }

  // ------------------------------------------------------------ pick
  function pip(ring, x, y) {
    let inside = false;
    const X = ring.X, Y = ring.Y;
    for (let i = 0, j = X.length - 1; i < X.length; j = i++) {
      if ((Y[i] > y) !== (Y[j] > y) && x < ((X[j] - X[i]) * (y - Y[i])) / (Y[j] - Y[i]) + X[i]) inside = !inside;
    }
    return inside;
  }
  function pickAt(position) {
    const v = S.api && S.api.viewer(), C = root.Cesium;
    if (!v || S.mode !== "polygons" || !S.layer) return null;
    const cart = v.camera.pickEllipsoid(position, C.Ellipsoid.WGS84);
    if (!cart) return null;
    const g = C.Cartographic.fromCartesian(cart);
    const lon = C.Math.toDegrees(g.longitude), lat = C.Math.toDegrees(g.latitude);
    const X = mx(lon), Y = merc(lat);
    for (const e of S.states.values()) {
      if (!e.data) continue;
      for (const p of e.data.places) {
        if (X < p.bb[0] || X > p.bb[2] || Y < p.bb[1] || Y > p.bb[3] || !passes(p.kind, p.pop)) continue;
        for (const poly of p.polys) {
          if (X < poly.bb[0] || X > poly.bb[2] || Y < poly.bb[1] || Y > poly.bb[3]) continue;
          let n = 0;
          for (const ring of poly.rings) if (pip(ring, X, Y)) n += 1;
          if (n % 2 === 1) return { xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name, census: { geoid: p.geoid }, name: p.name, lat: p.lat, lon: p.lon };
        }
      }
    }
    return null;
  }

  // ------------------------------------------------------------ card
  function fact(k, v) { return v == null || v === "" ? "" : `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`; }
  function popupHtml(item) {
    let out = "";
    const credit = '<span class="gsx-card-credit">US Census Bureau TIGER/Line 2026 places, 2020 Census (P1) and ACS 2020-2024 5-year, public domain; USGS GNIS named communities, public domain</span>';
    if (item.gnis) {
      const g = item.gnis;
      const facts = [fact("Type", "Named community (USGS GNIS), outside any Census place"), fact("County", esc(g.county)), fact("State", esc(g.ab)),
        fact("2020 population", "No Census count: not a Census place")].join("");
      const link = /^\d{1,9}$/.test(String(g.id)) ? `<span class="gs-cp-card"><a href="https://edits.nationalmap.gov/apps/gaz-domestic/public/summary/${g.id}" target="_blank" rel="noopener noreferrer">USGS GNIS record</a></span>` : "";
      return ["<dl class=\"gs-cp-facts\">" + facts + "</dl>", link, credit].map((x) => "<br>" + x).join("");
    }
    const c = item.census || {};
    let p = null;
    if (c.geoid) { const e = S.states.get(c.geoid.slice(0, 2)); p = e && e.data && e.data.byGeoid.get(c.geoid); }
    else if (c.i != null) {
      const r = S.index.places[c.i], st = S.index.states[r[0]], e = S.states.get(st.st);
      p = e && e.data && e.data.byGeoid.get(st.st + r[1]);
      if (!p) {
        loadState(st.st).catch(() => {});
        const facts = [fact("Type", esc(KIND[r[3]] || "Place")), fact("State", esc(st.name)), fact("2020 population", r[4] == null ? "Not counted for this boundary" : num(r[4])),
          fact("More detail", "Zoom in to load county, area and density")].join("");
        return ["<dl class=\"gs-cp-facts\">" + facts + "</dl>", credit].map((x) => "<br>" + x).join("");
      }
    }
    if (!p) return "";
    const geoid = p.geoid;
    const facts = [
      fact("Type", esc(KIND[p.kind] || "Place") + " · class " + esc(p.classfp)),
      fact("County", esc(p.county) + " (county of its internal point)"),
      fact("State", esc(p.sname)),
      fact("2020 population", p.pop == null ? "Not counted for this boundary" : num(p.pop)),
      fact("ACS 2020-2024 estimate", p.acs == null ? "" : num(p.acs) + (p.moe != null ? " ± " + num(p.moe) : "")),
      fact("Land area", num(p.land) + " sq mi"),
      fact("Density (2020 count)", p.dens == null ? "" : num(Math.round(p.dens)) + " per sq mi"),
      fact("GEOID", esc(geoid)),
    ].join("");
    const link = `<span class="gs-cp-card"><a href="https://data.census.gov/profile?g=1600000US${encodeURIComponent(geoid)}" target="_blank" rel="noopener noreferrer">Census profile (data.census.gov)</a></span>`;
    return ["<dl class=\"gs-cp-facts\">" + facts + "</dl>", link, credit].map((x) => "<br>" + x).join("");
  }

  // ------------------------------------------------------------ panel
  const CSS = `
.gs-cp{position:fixed;right:12px;bottom:18px;z-index:40;width:min(300px,calc(100vw - 24px));background:rgba(7,11,16,.92);border:1px solid rgba(156,192,230,.35);border-radius:10px;color:#dfe8f1;font:12px/1.35 system-ui,sans-serif;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.gs-cp[hidden]{display:none}
.gs-cp h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;font-weight:700;color:#9cc0e6;display:flex;justify-content:space-between;align-items:center;gap:8px}
.gs-cp h3 button{background:none;border:0;color:#9cc0e6;font-size:16px;cursor:pointer;padding:0 4px;line-height:1}
.gs-cp label.gs-cp-t{display:flex;align-items:center;gap:6px;margin:2px 0}
.gs-cp i{width:10px;height:10px;border-radius:2px;display:inline-block}
.gs-cp select{background:#0e1823;color:#dfe8f1;border:1px solid #33475a;border-radius:4px}
.gs-cp-row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}
.gs-cp-go{background:#1d3348;border:1px solid #9cc0e6;color:#fff;border-radius:6px;padding:4px 8px;cursor:pointer;font-weight:700}
.gs-cp-stat{color:#b8c7d6}.gs-cp-stat b{color:#fff}
.gs-cp-credit{margin-top:4px;color:#8a9bab;font-size:11px}
.gs-cp-min .gs-cp-body{display:none}
.gs-cp-card a{color:#9cc0e6}
.gs-cp-facts{display:block;margin:2px 0}.gs-cp-facts div{display:block;margin:1px 0}.gs-cp-facts dt{display:inline;color:var(--dim,#8a9bab)}.gs-cp-facts dt::after{content:": "}.gs-cp-facts dd{display:inline;margin:0;color:var(--text,#dfe8f1)}
@media (max-width:600px){.gs-cp{bottom:8px;right:8px;padding:8px 10px;font-size:11px}.gs-cp-credit{display:none}}
`;
  function popOpts(sel, none) {
    return POP_STEPS.map((n) => `<option value="${n}"${n === sel ? " selected" : ""}>${n === 0 ? none : num(n)}</option>`).join("");
  }
  function injectCss() {
    if (document.getElementById("gs-cp-css")) return;
    const st = document.createElement("style");
    st.id = "gs-cp-css"; st.textContent = CSS; document.head.appendChild(st);
  }
  function ensurePanel() {
    if (S.panel) return S.panel;
    injectCss();
    const t = S.index.totals;
    const p = document.createElement("section");
    p.className = "gs-cp"; p.id = "gs-census-places-panel"; p.setAttribute("aria-label", "Census places filters");
    p.innerHTML = `
<h3><span>PLACES · CENSUS</span><span><button type="button" data-cp-min aria-label="Minimise">–</button><button type="button" data-cp-close aria-label="Turn off the layer">×</button></span></h3>
<div class="gs-cp-body">
 <label class="gs-cp-t"><input type="checkbox" data-cp-inc checked><i style="background:${COL.inc}"></i> Incorporated cities and towns (${num(t.incorporated)})</label>
 <label class="gs-cp-t"><input type="checkbox" data-cp-cdp checked><i style="background:${COL.cdp}"></i> Unincorporated: census designated places (${num(t.cdp)})</label>
 <label class="gs-cp-t"><input type="checkbox" data-cp-gnis checked><i style="background:${COL.gnis};border-radius:50%"></i> Named communities, no census count (${num(t.gnis)})</label>
 <div class="gs-cp-row"><span>Population</span><select data-cp-min-pop aria-label="Minimum 2020 population">${popOpts(0, "any")}</select><span>to</span><select data-cp-max-pop aria-label="Maximum 2020 population">${popOpts(0, "no limit").replace('<option value="0"', '<option value="0"')}</select></div>
 <div class="gs-cp-row"><button type="button" class="gs-cp-go" data-cp-home>Jonesboro, AR</button><span class="gs-cp-stat" data-cp-mode></span></div>
 <div class="gs-cp-stat" data-cp-stat></div>
 <div class="gs-cp-credit">US Census Bureau TIGER/Line 2026 and 2020 Census (P1), ACS 2020-2024; USGS GNIS. Public domain. Zoom to a metro area to see boundaries.</div>
</div>`;
    document.body.appendChild(p);
    p.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-cp-close]")) { if (root.GsaExtraLayers) root.GsaExtraLayers.setActive(S.L.key, false); }
      else if (ev.target.closest("[data-cp-min]")) p.classList.toggle("gs-cp-min");
      else if (ev.target.closest("[data-cp-home]")) goHome();
    });
    const apply = () => {
      S.f.inc = p.querySelector("[data-cp-inc]").checked; S.f.cdp = p.querySelector("[data-cp-cdp]").checked; S.f.gnis = p.querySelector("[data-cp-gnis]").checked;
      S.f.min = Number(p.querySelector("[data-cp-min-pop]").value); S.f.max = Number(p.querySelector("[data-cp-max-pop]").value);
      scheduleLayerRebuild(); scheduleUpdate();
    };
    p.addEventListener("change", apply);
    if (root.matchMedia && root.matchMedia("(max-width:600px)").matches) p.classList.add("gs-cp-min");
    S.panel = p;
    return p;
  }
  function renderPanel() { renderStats(); }
  function renderStats() {
    const p = S.panel; if (!p) return;
    p.querySelector("[data-cp-mode]").textContent = S.mode === "polygons" ? "Boundaries" : "Points: zoom in for boundaries";
    p.querySelector("[data-cp-stat]").innerHTML = `<b>${num(S.matched)}</b> places match` + (gnisAllowed() ? ` · ${num(S.index.totals.gnis)} named communities` : "");
  }
  function goHome() {
    const v = S.api.viewer(), C = root.Cesium;
    v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(JONESBORO.lon, JONESBORO.lat, JONESBORO.h), orientation: { heading: 0, pitch: -C.Math.PI_OVER_TWO, roll: 0 }, duration: 2 });
  }

  // ------------------------------------------------------------ loader
  const loader = {
    async add(L, s, api, token) {
      S.L = L; S.api = api; S.s = s; S.token += 1;
      const tok = S.token;
      S.index = await getJson(BASE + "index.json");
      if (tok !== S.token) return null;
      const v = api.viewer();
      buildPoints();
      S.mode = "points";
      rebuildLayer();
      ensurePanel().hidden = false;
      const cam = v.camera;
      cam.percentageChanged = 0.05;
      S.hooks = [cam.changed.addEventListener(scheduleUpdate), cam.moveEnd.addEventListener(scheduleUpdate)];
      s.info = "Points zoomed out, boundaries below about 120 km. Click a place for its card.";
      update();
      return { census: true };
    },
    remove(L, s, api) {
      S.token += 1;
      const v = api.viewer();
      if (S.timer) { clearTimeout(S.timer); S.timer = 0; }
      if (rebuildTimer) { clearTimeout(rebuildTimer); rebuildTimer = 0; }
      for (const h of S.hooks) { try { h(); } catch (e) { /* ignore */ } }
      S.hooks = [];
      if (v && !v.isDestroyed()) {
        if (S.pts) v.scene.primitives.remove(S.pts);
        if (S.labels) v.scene.primitives.remove(S.labels);
        if (S.layer) v.imageryLayers.remove(S.layer, true);
        for (const e of S.states.values()) if (e.gcoll) { v.scene.primitives.remove(e.gcoll); e.gcoll = null; }
      }
      S.pts = S.labels = S.layer = null; S.ptList = [];
      if (S.panel) S.panel.hidden = true;
    },
    pickAt, popupHtml,
  };

  root.GsaCensusPlaces = { loader, popupHtml, pickAt, _state: S, _test: { decodeState, pip, passes, merc, mx } };
})(window);
