/* Global Status · SURVEILLANCE > CCTV Cameras (community-mapped, US only)
 *
 * Loaded on first toggle (live-feeds-loader.js registers a stub for the kind "cctv-cameras").
 * Data, read only from this site (a saved copy):
 *   /layers-data/alpr/cctv-cameras.json.gz  OpenStreetMap nodes and ways tagged man_made=surveillance,
 *                                           leaving out surveillance:type=ALPR (those are the ALPR layer).
 *                                           ODbL, (c) OpenStreetMap contributors.
 * The browser never calls Overpass or any camera map. Each record is a fixed public position plus
 * equipment tags (what it is, zone, camera type, operator); no editor names, no personal data.
 * Pins are never grouped. Zoomed in, only the pins in view (plus a margin) are drawn; zoomed out
 * the whole saved set is drawn as flat points, as the ALPR layer does. Cards are plain text: no links.
 */
(function (root) {
  "use strict";
  const GROUPS = [
    { id: "outdoor", label: "Outdoor or public", color: "#00b4d8" },
    { id: "indoor", label: "Indoor", color: "#b45309" },
    { id: "other", label: "Setting not tagged", color: "#94a3b8" },
  ];
  const NEVER_GROUP = Infinity;    // GsaCluster.bind option: every pin always shows on its own
  const DEFAULT_URL = "/layers-data/alpr/cctv-cameras.json.gz";
  const MARGIN = 0.15;
  const WHOLE_GLOBE_M = 6000000;   // above this height with no readable view, draw every pin
  // Sources are shown as title plus publisher, plain text.
  const SOURCE = ["CCTV camera locations", "OpenStreetMap contributors, ODbL"];
  const CSS = ".gs-cctv-card{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:4px 0}.gs-cctv-card dt{color:#94a3b8}.gs-cctv-card dd{margin:0;color:#e2e8f0;overflow-wrap:anywhere}";
  const S = { api: null, L: null, on: false, D: null, bind: null, token: 0, hooked: false, timer: 0, drawn: null };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function words(v) {
    // Tag values are shown as plain words: no addresses or links, first letter up.
    const t = String(v || "").replace(/(https?:\/\/|www\.)\S*/gi, "").replace(/[_;]+/g, " ").replace(/\s+/g, " ").trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  }
  async function getJson(url) {
    const r = await fetch(url, { credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    // Saved gzipped. Some servers unzip on the way, so look at the first two bytes rather than trust headers.
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      if (typeof root.DecompressionStream !== "function") throw new Error("this browser cannot unzip the camera file");
      const text = await new Response(new Blob([buf]).stream().pipeThrough(new root.DecompressionStream("gzip"))).text();
      return JSON.parse(text);
    }
    return JSON.parse(new TextDecoder("utf-8").decode(buf));
  }

  // ------------------------------------------------------------ decode
  function groupOf(setting) {
    if (/^(outdoor|public|street)$/i.test(setting || "")) return 0;
    if (/^indoor$/i.test(setting || "")) return 1;
    return 2;
  }
  function decode(b) {
    const rows = b.r || [];
    const n = rows.length;
    const lat = new Float64Array(n), lon = new Float64Array(n), grp = new Uint8Array(n);
    const sg = (b.surveillance || []).map(groupOf);
    for (let i = 0; i < n; i += 1) {
      const r = rows[i];
      lat[i] = r[0]; lon[i] = r[1];
      grp[i] = r[2] >= 0 ? sg[r[2]] : 2;
    }
    return { b, rows, n, lat, lon, grp, items: null };
  }
  function itemsOf(D) {
    if (D.items) return D.items;
    const out = new Array(D.n);
    for (let i = 0; i < D.n; i += 1) out[i] = { lat: D.lat[i], lon: D.lon[i], i };
    D.items = out;
    return out;
  }

  // ------------------------------------------------------------ view
  function height() {
    const v = S.api && S.api.viewer();
    return v ? v.camera.positionCartographic.height : 1e9;
  }
  function expand(r, m) {
    const px = (r.e - r.w) * m, py = (r.n - r.s) * m;
    return { w: r.w - px, e: r.e + px, s: r.s - py, n: r.n + py };
  }
  // The part of the map on screen, in degrees. null = the whole globe (or it crosses the date line).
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
  function area(r) { return (r.e - r.w) * (r.n - r.s); }
  function inRect(r, la, lo) { return !r || (la >= r.s && la <= r.n && lo >= r.w && lo <= r.e); }
  // Redraw only when the view has left what was drawn, or has zoomed in a lot.
  function needsRedraw() {
    const last = S.drawn;
    if (!last) return true;
    const raw = rawRect();
    if (!raw) return !!last.rect;
    if (!last.rect) return true;
    const L = last.rect;
    const inside = raw.w >= L.w && raw.e <= L.e && raw.s >= L.s && raw.n <= L.n;
    return !inside || area(L) > area(raw) * 6;
  }

  // ------------------------------------------------------------ drawing
  function sources() {
    const D = S.D;
    if (!D || !S.on) return [];
    const items = itemsOf(D);
    const r = viewRect();
    S.drawn = { rect: r };
    const buckets = [[], [], []];
    for (let i = 0; i < D.n; i += 1) {
      if (r && !inRect(r, D.lat[i], D.lon[i])) continue;
      buckets[D.grp[i]].push(items[i]);
    }
    return GROUPS.map((g, gi) => ({
      key: S.L.key + "|" + g.id, scopeKey: S.L.key, color: g.color, items: buckets[gi], pinSize: 8, pinId: (it) => pinId(it),
    })).filter((s) => s.items.length);
  }
  // Mappers also use man_made=surveillance for detectors, sensors and microphones; name those honestly.
  const CAMERA_TYPE = /camera|cctv|ptz|pzt|pan tilt|dome|traffic|webcam/i;
  function nameOf(i) {
    const D = S.D, k = D.rows[i][3];
    const type = k >= 0 ? D.b.types[k] : "";
    return !type || CAMERA_TYPE.test(type) ? "CCTV camera" : "Surveillance device";
  }
  function pinId(it) {
    if (it._id) return it._id;
    it._id = { xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name, name: nameOf(it.i), lat: it.lat, lon: it.lon, cctv: { i: it.i } };
    return it._id;
  }
  function redraw() {
    if (S.bind) { S.bind.markDirty(); S.bind.draw(); }
  }
  function onMoveEnd() {
    clearTimeout(S.timer);
    S.timer = setTimeout(() => {
      if (S.on && S.bind && needsRedraw()) { S.bind.markDirty(); S.bind.draw(); }
    }, 150);
  }
  function ensureBind() {
    const v = S.api.viewer();
    if (!S.bind && root.GsaCluster) {
      S.bind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources, unclusterM: NEVER_GROUP, obeyScope: true });
      S.bind.attach();
    }
    if (v && !S.hooked) { v.camera.moveEnd.addEventListener(onMoveEnd); S.hooked = true; }
  }

  // ------------------------------------------------------------ card
  function popupHtml(item) {
    if (!item.cctv || !S.D) return "";
    const D = S.D, r = D.rows[item.cctv.i], b = D.b;
    const at = (list, k) => (k >= 0 ? words(list[k]) : "");
    const facts = [
      ["Type", at(b.types, r[3]) || "Camera"],
      ["Setting", at(b.surveillance, r[2])],
      ["Zone", at(b.zones, r[4])],
      ["Camera type", at(b.cameraTypes, r[5])],
      ["Operator", at(b.operators, r[6])],
      ["State", b.stateNames[b.states[r[7]]] || ""],
    ].filter((f) => f[1]);
    const out = [
      `<dl class="gs-cctv-card">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`,
      `<span class="gsx-card-credit">Source: ${esc(SOURCE[0])} · ${esc(SOURCE[1])}. Community-mapped and incomplete; not authoritative. A pin is a mapped camera position, not a live view.</span>`,
    ];
    return out.map((x) => "<br>" + x).join("");
  }

  // ------------------------------------------------------------ loader
  const loader = {
    async add(L, s, api) {
      S.api = api; S.L = L; S.on = true;
      if (!S.css) { S.css = document.createElement("style"); S.css.textContent = CSS; document.head.appendChild(S.css); }
      const tok = ++S.token;
      if (!S.D) S.D = decode(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : DEFAULT_URL));
      if (tok !== S.token) return null;
      ensureBind();
      s.count = S.D.n;
      s.info = "Counted from OpenStreetMap data of " + String(S.D.b.asOf || "").slice(0, 10) + ". Cyan: outdoor or public. Brown: indoor. Grey: setting not tagged. Community-mapped; blank areas are not proof of no cameras.";
      redraw();
      return { cctv: true };
    },
    remove() {
      S.on = false; S.token += 1;
      if (S.bind) S.bind.removeAll();
      const v = S.api && S.api.viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
    },
    popupHtml,
  };

  root.GsaCctv = {
    cameras: loader, popupHtml,
    state: () => ({ on: S.on, count: S.D ? S.D.n : 0 }),
    // Screen position of a drawn camera pin (QA / Playwright).
    visiblePin() {
      const v = S.api && S.api.viewer();
      const b = S.bind;
      if (!v || !b) return null;
      const ST = root.Cesium.SceneTransforms;
      const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
      const rect = v.scene.canvas.getBoundingClientRect();
      for (const g of GROUPS) {
        const p = b.primsOf(S.L.key + "|" + g.id);
        if (!p) continue;
        for (let i = 0; i < p.points.length; i += 1) {
          const q = p.points.get(i);
          if (!q.show || !(q.id && q.id.cctv)) continue;
          const w = toWin(v.scene, q.position);
          if (!w || w.x < 40 || w.y < 80 || w.x > rect.width - 40 || w.y > rect.height - 340) continue;
          return { x: rect.left + w.x, y: rect.top + w.y, i: q.id.cctv.i };
        }
      }
      return null;
    },
    _decode: decode, _words: words, _esc: esc,
  };
})(window);
