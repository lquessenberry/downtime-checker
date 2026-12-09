/* Global Status · WEATHER > Storm Reports
 *
 * Loaded on first toggle (live-feeds-loader.js registers a stub for the kind "spc-storms").
 * Data, read only from this site (a saved copy):
 *   /layers-data/weather/spc-storms.json.gz
 *     NOAA Storm Prediction Center storm reports for 1 to 8 December 2026.
 *     A pin is one tornado, wind, or hail report. Times are UTC.
 * The browser never calls NOAA. Pins are never grouped. Cards are plain text: no links.
 */
(function (root) {
  "use strict";
  const GROUPS = [
    { id: "tornado", label: "Tornado", color: "#dc2626" },
    { id: "wind", label: "Wind", color: "#0284c7" },
    { id: "hail", label: "Hail", color: "#ca8a04" },
  ];
  const NEVER_GROUP = Infinity;
  const DEFAULT_URL = "/layers-data/weather/spc-storms.json.gz";
  const MARGIN = 0.15;
  const WHOLE_GLOBE_M = 6000000;
  const SOURCE = ["Storm reports for 1 to 8 December 2026", "NOAA Storm Prediction Center"];
  const CSS = ".gs-sp-card{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:4px 0}.gs-sp-card dt{color:#94a3b8}.gs-sp-card dd{margin:0;color:#e2e8f0;overflow-wrap:anywhere}";
  const S = { api: null, L: null, on: false, D: null, bind: null, token: 0, hooked: false, timer: 0 };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function words(v) {
    const t = String(v || "").replace(/(https?:\/\/|www\.)\S*/gi, "").replace(/[_;]+/g, " ").replace(/\s+/g, " ").trim();
    return t;
  }
  async function getJson(url) {
    const r = await fetch(url, { credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      if (typeof root.DecompressionStream !== "function") throw new Error("this browser cannot unzip the storm file");
      const text = await new Response(new Blob([buf]).stream().pipeThrough(new root.DecompressionStream("gzip"))).text();
      return JSON.parse(text);
    }
    return JSON.parse(new TextDecoder("utf-8").decode(buf));
  }
  function decode(b) {
    const rows = b.r || [];
    const n = rows.length;
    const lat = new Float64Array(n), lon = new Float64Array(n), kind = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) {
      lat[i] = rows[i][0];
      lon[i] = rows[i][1];
      kind[i] = rows[i][2];
    }
    return { b, rows, n, lat, lon, kind, items: null };
  }
  function itemsOf(D) {
    if (D.items) return D.items;
    const out = new Array(D.n);
    for (let i = 0; i < D.n; i += 1) out[i] = { lat: D.lat[i], lon: D.lon[i], i };
    D.items = out;
    return out;
  }
  function height() {
    const v = S.api && S.api.viewer();
    return v ? v.camera.positionCartographic.height : 1e9;
  }
  function expand(r, m) {
    const px = (r.e - r.w) * m, py = (r.n - r.s) * m;
    return { w: r.w - px, e: r.e + px, s: r.s - py, n: r.n + py };
  }
  function rawRect() {
    const v = S.api && S.api.viewer();
    if (!v || !root.Cesium) return null;
    const C = root.Cesium.Math;
    const r = v.camera.computeViewRectangle();
    if (r) {
      const w = C.toDegrees(r.west), e = C.toDegrees(r.east), s = C.toDegrees(r.south), n = C.toDegrees(r.north);
      if (e - w > 300 || n - s > 120 || e < w) return null;
      return { w, e, s, n };
    }
    const h = height();
    if (h > WHOLE_GLOBE_M) return null;
    const c = v.camera.positionCartographic;
    const la = C.toDegrees(c.latitude), lo = C.toDegrees(c.longitude);
    const d = Math.min(60, h / 111000 * 1.2 + 0.5);
    const dx = d / Math.max(0.2, Math.cos(la * Math.PI / 180));
    return { w: lo - dx, e: lo + dx, s: la - d, n: la + d };
  }
  function viewRect() {
    const r = rawRect();
    return r ? expand(r, MARGIN) : null;
  }
  function inRect(r, la, lo) { return !r || (la >= r.s && la <= r.n && lo >= r.w && lo <= r.e); }
  function sources() {
    const D = S.D;
    if (!D || !S.on) return [];
    const items = itemsOf(D);
    const r = viewRect();
    const buckets = GROUPS.map(() => []);
    for (let i = 0; i < D.n; i += 1) {
      if (r && !inRect(r, D.lat[i], D.lon[i])) continue;
      const g = D.kind[i];
      if (g < 0 || g >= buckets.length) continue;
      buckets[g].push(items[i]);
    }
    const out = [];
    for (let g = 0; g < GROUPS.length; g += 1) {
      if (!buckets[g].length) continue;
      out.push({
        key: S.L.key + "|" + GROUPS[g].id, color: GROUPS[g].color, items: buckets[g], pinSize: 8,
        pinId: (it) => pinId(it),
      });
    }
    return out;
  }
  function at(list, k) {
    return k > 0 && list ? words(list[k]) : "";
  }
  function typeOf(i) {
    const D = S.D;
    const types = D.b.types || [];
    return words(types[D.kind[i]]) || "Storm report";
  }
  function nameOf(i) {
    const D = S.D, r = D.rows[i];
    const place = at(D.b.places, r[5]);
    const type = typeOf(i);
    return place ? type + " · " + place : type;
  }
  function pinId(it) {
    if (it._id) return it._id;
    it._id = {
      xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name,
      name: nameOf(it.i), lat: it.lat, lon: it.lon, storm: { i: it.i },
    };
    return it._id;
  }
  function redraw() {
    if (S.bind) { S.bind.markDirty(); S.bind.draw(); }
  }
  function onMoveEnd() {
    clearTimeout(S.timer);
    // Draw again whenever the camera stops. The cluster asks which reports
    // are in view before it draws, so a "rect changed" check can skip them.
    S.timer = setTimeout(() => {
      if (S.on && S.bind) redraw();
    }, 150);
  }
  function ensureBind() {
    const v = S.api.viewer();
    if (!S.bind && root.GsaCluster) {
      S.bind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources, unclusterM: NEVER_GROUP });
      S.bind.attach();
    }
    if (v && !S.hooked) { v.camera.moveEnd.addEventListener(onMoveEnd); S.hooked = true; }
  }
  function popupHtml(item) {
    if (!item.storm || !S.D) return "";
    const D = S.D, r = D.rows[item.storm.i], b = D.b;
    const facts = [
      ["Type", typeOf(item.storm.i)],
      ["Date", at(b.dates, r[3])],
      ["Time (UTC)", at(b.times, r[4])],
      ["Place", at(b.places, r[5])],
      ["County", at(b.counties, r[6])],
      ["State", at(b.states, r[7])],
      ["Detail", at(b.details, r[8])],
      ["Comment", at(b.comments, r[9])],
    ].filter((f) => f[1]);
    const out = [
      `<dl class="gs-sp-card">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`,
      `<span class="gsx-card-credit">Source: ${esc(SOURCE[0])} · ${esc(SOURCE[1])}. A saved copy, not a live feed. A pin is the coordinate the center recorded.</span>`,
    ];
    return out.map((x) => "<br>" + x).join("");
  }

  const loader = {
    async add(L, s, api) {
      S.api = api; S.L = L; S.on = true;
      if (!S.css) { S.css = document.createElement("style"); S.css.textContent = CSS; document.head.appendChild(S.css); }
      const tok = ++S.token;
      if (!S.D) S.D = decode(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : DEFAULT_URL));
      if (tok !== S.token) return null;
      ensureBind();
      s.count = S.D.n;
      s.info = "Counted from the saved NOAA file for 1 to 8 December 2026. Not a live feed.";
      redraw();
      return { storm: true };
    },
    remove() {
      S.on = false; S.token += 1;
      if (S.bind) S.bind.removeAll();
      const v = S.api && S.api.viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
    },
    popupHtml,
  };

  root.GsaStormReports = {
    storms: loader, popupHtml,
    state: () => ({ on: S.on, count: S.D ? S.D.n : 0 }),
    visiblePin() {
      const pins = this.screenPins();
      return pins.length ? pins[0] : null;
    },
    focusPin(i) {
      const v = S.api && S.api.viewer();
      const D = S.D;
      if (!v || !D || !D.n) return null;
      const n = Math.max(0, Math.min(D.n - 1, i | 0));
      v.camera.cancelFlight();
      v.camera.setView({
        destination: root.Cesium.Cartesian3.fromDegrees(D.lon[n], D.lat[n], 14000),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-90), roll: 0 },
      });
      redraw();
      if (v.scene.requestRender) v.scene.requestRender();
      return { i: n, lat: D.lat[n], lon: D.lon[n] };
    },
    screenPins() {
      const v = S.api && S.api.viewer();
      const b = S.bind;
      if (!v || !b || !S.L) return [];
      const ST = root.Cesium.SceneTransforms;
      const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
      const rect = v.scene.canvas.getBoundingClientRect();
      const out = [];
      for (let g = 0; g < GROUPS.length; g += 1) {
        const p = b.primsOf(S.L.key + "|" + GROUPS[g].id);
        if (!p) continue;
        for (let i = 0; i < p.points.length && out.length < 60; i += 1) {
          const q = p.points.get(i);
          if (!q.show || !(q.id && q.id.storm)) continue;
          const w = toWin(v.scene, q.position);
          if (!w || w.x < 40 || w.y < 80 || w.x > rect.width - 40 || w.y > rect.height - 80) continue;
          out.push({ x: rect.left + w.x, y: rect.top + w.y, i: q.id.storm.i, color: GROUPS[g].color });
        }
      }
      return out;
    },
  };
})(window);
