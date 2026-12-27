/* Global Status · SURVEILLANCE > License Plate Readers: ALPR cameras (community-mapped) and ALPR agencies
 *
 * Ported from Lee Quessenberry's PR #453. Loaded on first toggle (live-feeds-loader.js registers stubs
 * for the kinds "alpr-cameras", "alpr-agencies" and one per EFF Atlas technology). Data, read only from this site (saved copies):
 *   /layers-data/alpr/cameras.json.gz  OpenStreetMap nodes tagged man_made=surveillance + surveillance:type=ALPR.
 *                                    ODbL, (c) OpenStreetMap contributors.
 *   /layers-data/alpr/agencies.json  Agencies the EFF Atlas of Surveillance lists with plate readers (CC BY 4.0).
 *                                    A point is the city or county centre, never a camera.
 * The browser never calls Overpass, EFF or any camera map. Counts are computed here from the
 * files; no aggregator's claimed total is used. Only fixed public locations are mapped; there is
 * no personal data about anyone.
 * Pins are never grouped. Zoomed in, only the pins in view (plus a margin) are drawn, so ~150,000
 * cameras stay fast. Cards and the panel are plain text: no links.
 */
(function (root) {
  "use strict";
  const GROUPS = [
    { id: "flock", label: "Flock Safety", color: "#ff4d3a" },
    { id: "moto", label: "Motorola / Vigilant", color: "#ffb02e" },
    { id: "other", label: "Other maker", color: "#4fc3f7" },
    { id: "none", label: "Maker not tagged", color: "#9aa4b2" },
  ];
  const GID = { flock: 0, moto: 1, other: 2, none: 3 };
  // Agency layers, all from the EFF Atlas of Surveillance. One pin per city or county centre; a pin is an agency, never a device.
  const AGENCY_KINDS = {
    ag: { id: "ag", loader: "agencies", color: "#7c8cff", noun: "plate readers", tech: "License Plate Readers", title: "Agencies with plate readers (EFF Atlas)", path: "/layers-data/alpr/agencies.json",
          what: "automated license plate readers", info: "Agencies the EFF Atlas of Surveillance lists with plate readers." },
    cell: { id: "cell", loader: "cellsite", color: "#ffd23f", noun: "cell-site simulators", tech: "Cell-Site Simulators", title: "Agencies with cell-site simulators (EFF Atlas)", path: "/layers-data/alpr/cell-site-simulators.json",
            what: "cell-site simulators", info: "Agencies the EFF Atlas of Surveillance lists with cell-site simulators." },
    face: { id: "face", loader: "face", color: "#2ee6c4", noun: "face recognition", tech: "Face Recognition", title: "Agencies with face recognition (EFF Atlas)", path: "/layers-data/alpr/face-recognition.json",
            what: "face recognition", info: "Agencies the EFF Atlas of Surveillance lists with face recognition." },
    // Nine more Atlas technologies. tech is the plain name shown on cards; thing is what a pin is not.
    bodycam: { id: "bodycam", loader: "bodycam", color: "#ff8fb1", noun: "body-worn cameras", tech: "Body-worn Cameras", thing: "camera", title: "Agencies with body-worn cameras (EFF Atlas)", path: "/layers-data/alpr/body-worn-cameras.json",
               what: "body-worn cameras", info: "Agencies the EFF Atlas of Surveillance lists with body-worn cameras." },
    drone: { id: "drone", loader: "drone", color: "#a3e635", noun: "police drones", tech: "Police Drones", thing: "drone", title: "Agencies with police drones (EFF Atlas)", path: "/layers-data/alpr/drones.json",
             what: "drones", info: "Agencies the EFF Atlas of Surveillance lists with drones." },
    platform: { id: "platform", loader: "platform", color: "#a78bfa", noun: "investigative platforms", tech: "Investigative Platforms", thing: "platform", title: "Agencies with investigative platforms (EFF Atlas)", path: "/layers-data/alpr/investigative-platforms.json",
                what: "third-party investigative platforms", info: "Agencies the EFF Atlas of Surveillance lists with third-party investigative platforms." },
    registry: { id: "registry", loader: "registry", color: "#fb923c", noun: "camera registries", tech: "Camera Registries", thing: "camera", title: "Agencies with camera registries (EFF Atlas)", path: "/layers-data/alpr/camera-registries.json",
                what: "camera registries", info: "Agencies the EFF Atlas of Surveillance lists with camera registries." },
    rtcc: { id: "rtcc", loader: "rtcc", color: "#38bdf8", noun: "real-time crime centers", tech: "Real-Time Crime Centers", thing: "facility", title: "Agencies with real-time crime centers (EFF Atlas)", path: "/layers-data/alpr/real-time-crime-centers.json",
            what: "real-time crime centers", info: "Agencies the EFF Atlas of Surveillance lists with real-time crime centers." },
    gunshot: { id: "gunshot", loader: "gunshot", color: "#f87171", noun: "gunshot detection", tech: "Gunshot Detection", thing: "sensor", title: "Agencies with gunshot detection (EFF Atlas)", path: "/layers-data/alpr/gunshot-detection.json",
               what: "gunshot detection", info: "Agencies the EFF Atlas of Surveillance lists with gunshot detection." },
    policing: { id: "policing", loader: "policing", color: "#f0abfc", noun: "predictive policing", tech: "Predictive Policing", thing: "tool", title: "Agencies with predictive policing (EFF Atlas)", path: "/layers-data/alpr/predictive-policing.json",
                what: "software-directed (predictive) policing", info: "Agencies the EFF Atlas of Surveillance lists with software-directed (predictive) policing." },
    analytics: { id: "analytics", loader: "analytics", color: "#fde68a", noun: "video analytics", tech: "Video Analytics", thing: "camera", title: "Agencies with video analytics (EFF Atlas)", path: "/layers-data/alpr/video-analytics.json",
                 what: "video analytics", info: "Agencies the EFF Atlas of Surveillance lists with video analytics." },
    fusion: { id: "fusion", loader: "fusion", color: "#e2e8f0", noun: "fusion centers", tech: "Fusion Centers", thing: "facility", title: "Agencies with fusion centers (EFF Atlas)", path: "/layers-data/alpr/fusion-centers.json",
              what: "fusion centers", info: "Agencies the EFF Atlas of Surveillance lists with fusion centers." },
  };
  // What a pin is not (cards and panel): a camera for the ALPR agencies, a device for the older Atlas layers.
  function thingOf(K) { return K.thing || (K.id === "ag" ? "camera" : "device"); }
  function techOf(K) { return K.tech || K.noun.replace(/^./, (c) => c.toUpperCase()); }
  const AG_IDS = Object.keys(AGENCY_KINDS);
  for (const id of AG_IDS) Object.assign(AGENCY_KINDS[id], { data: null, L: null, on: false, bind: null, token: 0 });  const NEVER_GROUP = Infinity;    // GsaCluster.bind option: every pin always shows on its own
  const CONE_MAX_H = 25000;        // direction cones only below this height (metres)
  const CONE_MAX = 1200;
  const JONESBORO = { lon: -90.7043, lat: 35.8423, h: 18000 };
  // Sources are shown as title plus publisher, plain text.
  const SOURCES = [
    ["ALPR camera locations", "OpenStreetMap contributors, ODbL"],
    ["Tag logic for finding plate readers", "DeFlock, MIT licence"],
    ["Atlas of Surveillance", "Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno, CC BY 4.0"],
    ["US city and county centres", "US Census Bureau Gazetteer, public domain"],
  ];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

  const S = {
    api: null, cams: null, camL: null, camOn: false,
    camBind: null, camToken: 0, coneP: null, panel: null, reopen: null, closed: null,
    filter: { flock: true, moto: true, other: true, none: true }, state: "", hooked: false, timer: 0,
    view: null, counts: null,
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  const fmt = (n) => Number(n || 0).toLocaleString("en-US");
  async function getJson(url) {
    const r = await fetch(url, { credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (!/\.gz$/i.test(url)) return r.json();
    // The camera file is saved gzipped (about a quarter of the size). Some servers unzip it on the way,
    // so look at the first two bytes rather than trust the headers.
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      if (typeof root.DecompressionStream !== "function") throw new Error("this browser cannot unzip the camera file");
      const text = await new Response(new Blob([buf]).stream().pipeThrough(new root.DecompressionStream("gzip"))).text();
      return JSON.parse(text);
    }
    return JSON.parse(new TextDecoder("utf-8").decode(buf));
  }
  function groupOf(brand) {
    if (!brand) return "none";
    if (/flock/i.test(brand)) return "flock";
    if (/motorola|vigilant/i.test(brand)) return "moto";
    return "other";
  }
  function dateText(n) {
    if (!n) return "";
    const y = Math.floor(n / 10000), m = Math.floor((n % 10000) / 100), d = n % 100;
    return (d ? d + " " : "") + (MONTHS[m - 1] || "") + " " + y;
  }

  // ------------------------------------------------------------ decode
  function decodeCameras(b) {
    const rows = b.r || [];
    const n = rows.length;
    const lat = new Float64Array(n), lon = new Float64Array(n), grp = new Uint8Array(n), st = new Uint8Array(n);
    const bg = (b.brands || []).map(groupOf);
    for (let i = 0; i < n; i += 1) {
      const r = rows[i];
      lat[i] = r[0]; lon[i] = r[1];
      grp[i] = GID[r[5] >= 0 ? bg[r[5]] : "none"];
      st[i] = r[7];
    }
    const byStateGroup = {};
    for (let i = 0; i < n; i += 1) {
      const s = b.states[st[i]];
      (byStateGroup[s] || (byStateGroup[s] = [0, 0, 0, 0]))[grp[i]] += 1;
    }
    return { b, rows, n, lat, lon, grp, st, byStateGroup, items: null };
  }
  function itemsOf(D) {
    if (D.items) return D.items;
    const out = new Array(D.n);
    for (let i = 0; i < D.n; i += 1) out[i] = { lat: D.lat[i], lon: D.lon[i], i };
    D.items = out;
    return out;
  }
  function decodeAgencies(b) {
    // One point per spot (several agencies often share a city centre).
    const spots = new Map();
    for (const r of b.r || []) {
      const k = r[0] + "," + r[1];
      let s = spots.get(k);
      if (!s) { s = { lat: r[0], lon: r[1], list: [] }; spots.set(k, s); }
      s.list.push({ name: r[2], kind: r[3], state: r[4], city: r[5], county: r[6], vendors: r[7], flock: r[8], prec: r[9] });
    }
    return { b, spots: Array.from(spots.values()), byKey: spots };
  }

  // ------------------------------------------------------------ view + counts
  const MARGIN = 0.15;
  const WHOLE_GLOBE_M = 6000000;   // above this height with no readable view, draw every pin
  function expand(r, m) {
    const px = (r.e - r.w) * m, py = (r.n - r.s) * m;
    return { w: r.w - px, e: r.e + px, s: r.s - py, n: r.n + py };
  }
  // The part of the map on screen, in degrees (no margin). null = the whole globe (or it crosses the date line).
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
    // A steep tilt can leave no rectangle: use a box around the camera instead.
    const h = height();
    if (h > WHOLE_GLOBE_M) return null;
    const c = v.camera.positionCartographic;
    const la = C.toDegrees(c.latitude), lo = C.toDegrees(c.longitude);
    const d = Math.min(60, h / 111000 * 1.2 + 0.5);
    const dx = d / Math.max(0.2, Math.cos(la * Math.PI / 180));
    return { w: lo - dx, e: lo + dx, s: la - d, n: la + d };
  }
  // The rectangle that pins are drawn for: the screen plus a margin. null = draw all.
  function viewRect() {
    const r = rawRect();
    return r ? expand(r, MARGIN) : null;
  }
  function area(r) { return (r.e - r.w) * (r.n - r.s); }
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
  function height() {
    const v = S.api && S.api.viewer();
    return v ? v.camera.positionCartographic.height : 1e9;
  }
  function inRect(r, la, lo) { return !r || (la >= r.s && la <= r.n && lo >= r.w && lo <= r.e); }

  function computeCounts() {
    const D = S.cams, out = {};
    if (D) {
      const r = rawRect();
      let inView = 0, shown = 0;
      const total = D.n;
      const stI = S.state ? D.b.states.indexOf(S.state) : -1;
      let stateTotal = 0;
      for (let i = 0; i < D.n; i += 1) {
        const on = S.filter[GROUPS[D.grp[i]].id];
        if (stI >= 0 && D.st[i] === stI) stateTotal += 1;
        if (on) { shown += 1; if (inRect(r, D.lat[i], D.lon[i])) inView += 1; }
      }
      const ar = D.b.states.indexOf("AR");
      out.cams = { national: total, shown, inView, state: stateTotal, arkansas: ar >= 0 ? D.b.byState.AR : 0 };
    }
    out.agencies = {};
    for (const id of AG_IDS) {
      const A = AGENCY_KINDS[id].data;
      if (!A) continue;
      const r = rawRect();
      let inView = 0;
      for (const sp of A.spots) if (inRect(r, sp.lat, sp.lon)) inView += sp.list.length;
      out.agencies[id] = { national: A.b.count, flock: A.b.flock, inView, state: S.state ? (A.b.byState[S.state] || 0) : 0, arkansas: A.b.byState.AR || 0 };
    }
    S.counts = out;
    return out;
  }

  // ------------------------------------------------------------ drawing
  function camSources() {
    const D = S.cams;
    if (!D || !S.camOn) return [];
    const items = itemsOf(D);
    const r = viewRect();
    S.drawn = { rect: r };
    const buckets = [[], [], [], []];
    for (let i = 0; i < D.n; i += 1) {
      const g = D.grp[i];
      if (!S.filter[GROUPS[g].id]) continue;
      if (r && !inRect(r, D.lat[i], D.lon[i])) continue;
      buckets[g].push(items[i]);
    }
    const L = S.camL;
    return GROUPS.map((g, gi) => ({
      key: L.key + "|" + g.id, scopeKey: L.key, color: g.color, items: buckets[gi], pinSize: 9,
      pinId: (it) => camPinId(it),
    })).filter((s) => s.items.length);
  }
  function camPinId(it) {
    if (it._id) return it._id;
    const D = S.cams, r = D.rows[it.i];
    const brand = r[5] >= 0 ? D.b.brands[r[5]] : "";
    it._id = { xl: true, xlKey: S.camL.key, layer: "xl:" + S.camL.key, kind: S.camL.name, name: (brand || "ALPR") + " camera",
      lat: it.lat, lon: it.lon, alpr: { i: it.i } };
    return it._id;
  }
  function agSourcesOf(K) {
    return function () {
      const A = K.data;
      if (!A || !K.on) return [];
      const L = K.L;
      return [{
        key: L.key, scopeKey: L.key, color: K.color, pinSize: 11, items: A.spots,
        pinId: (sp) => ({ xl: true, xlKey: L.key, layer: "xl:" + L.key, kind: L.name,
          name: sp.list.length === 1 ? sp.list[0].name : sp.list.length + " agencies", lat: sp.lat, lon: sp.lon, alprAgency: sp, agKind: K.id }),
      }];
    };
  }

  function drawCones() {
    const v = S.api && S.api.viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium) return;
    if (S.coneP) { v.scene.primitives.remove(S.coneP); S.coneP = null; }
    const D = S.cams;
    const h = height();
    if (!S.camOn || !D || h > CONE_MAX_H) { if (v.scene.requestRender) v.scene.requestRender(); return; }
    const r = viewRect();
    const len = Math.max(35, Math.min(450, h * 0.035));
    const insts = [];
    for (let i = 0; i < D.n && insts.length < CONE_MAX; i += 1) {
      const dir = D.rows[i][4];
      if (dir === -1 || !S.filter[GROUPS[D.grp[i]].id] || !inRect(r, D.lat[i], D.lon[i])) continue;
      if (root.GsaNearby && S.camL && typeof root.GsaNearby.keepsPin === "function" && !root.GsaNearby.keepsPin(S.camL.key, D.lat[i], D.lon[i])) continue;
      const dirs = Array.isArray(dir) ? dir : [dir];
      for (const d of dirs) {
        const pts = [D.lon[i], D.lat[i]];
        for (let k = -3; k <= 3; k += 1) {
          const b = (d + k * 10) * Math.PI / 180;
          pts.push(D.lon[i] + (len * Math.sin(b)) / (111320 * Math.cos(D.lat[i] * Math.PI / 180)), D.lat[i] + (len * Math.cos(b)) / 111320);
        }
        const col = Cesium.Color.fromCssColorString(GROUPS[D.grp[i]].color).withAlpha(0.32);
        insts.push(new Cesium.GeometryInstance({
          geometry: new Cesium.PolygonGeometry({ polygonHierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(pts)), height: 2 }),
          attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(col) },
        }));
      }
    }
    if (!insts.length) return;
    S.coneP = v.scene.primitives.add(new Cesium.Primitive({
      geometryInstances: insts, asynchronous: false,
      appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: true }),
    }));
    if (v.scene.requestRender) v.scene.requestRender();
  }

  function redraw() {
    if (S.camBind) { S.camBind.markDirty(); S.camBind.draw(); }
    for (const id of AG_IDS) { const K = AGENCY_KINDS[id]; if (K.bind) { K.bind.markDirty(); K.bind.draw(); } }
    drawCones();
    computeCounts();
    renderPanel();
  }
  function onMoveEnd() {
    clearTimeout(S.timer);
    S.timer = setTimeout(() => {
      if (S.camOn && S.camBind && needsRedraw()) { S.camBind.markDirty(); S.camBind.draw(); }
      drawCones();
      computeCounts();
      renderPanel();
    }, 150);
  }
  function ensureBinds() {
    const v = S.api.viewer();
    if (!S.camBind && root.GsaCluster) {
      S.camBind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources: camSources, unclusterM: NEVER_GROUP, obeyScope: true });
      S.camBind.attach();
    }
    for (const id of AG_IDS) {
      const K = AGENCY_KINDS[id];
      if (!K.bind && root.GsaCluster) {
        K.bind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources: agSourcesOf(K), unclusterM: NEVER_GROUP, obeyScope: true });
        K.bind.attach();
      }
    }
    if (v && !S.hooked) { v.camera.moveEnd.addEventListener(onMoveEnd); S.hooked = true; }
  }

  // ------------------------------------------------------------ camera flights
  function flyTo(lon, lat, h) {
    const v = S.api.viewer();
    v.camera.flyTo({ destination: root.Cesium.Cartesian3.fromDegrees(lon, lat, h), duration: 1.2, complete: onMoveEnd });
  }
  function flyToState(code) {
    const D = S.cams;
    if (!D || !code) return;
    const si = D.b.states.indexOf(code);
    const la = [], lo = [];
    for (let i = 0; i < D.n; i += 1) if (D.st[i] === si) { la.push(D.lat[i]); lo.push(D.lon[i]); }
    if (!la.length) return;
    la.sort((a, b) => a - b); lo.sort((a, b) => a - b);
    const q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * p)))];
    const s = q(la, 0.02), n = q(la, 0.98), w = q(lo, 0.02), e = q(lo, 0.98);
    const v = S.api.viewer();
    const pad = 0.4;
    v.camera.flyTo({ destination: root.Cesium.Rectangle.fromDegrees(w - pad, s - pad, e + pad, n + pad), duration: 1.4, complete: onMoveEnd });
  }

  // ------------------------------------------------------------ panel
  const PANEL_STORE = "gsa_alpr_panel_closed";
  function anyLayerOn() {
    return S.camOn || AG_IDS.some((id) => AGENCY_KINDS[id].on);
  }
  function panelClosed() {
    if (S.closed != null) return S.closed;
    try { S.closed = root.localStorage.getItem(PANEL_STORE) === "1"; } catch (e) { S.closed = false; }
    return S.closed;
  }
  function setPanelClosed(v) {
    S.closed = Boolean(v);
    try { root.localStorage.setItem(PANEL_STORE, S.closed ? "1" : "0"); } catch (e) { /* private mode */ }
  }

  const CSS = `
.gs-alpr{position:fixed;left:12px;bottom:18px;z-index:40;width:min(340px,calc(100vw - 24px));max-height:70vh;overflow:auto;
 background:rgba(7,11,16,.93);border:1px solid rgba(156,192,230,.35);border-radius:10px;color:#dfe8f1;font-family:var(--font,inherit);font-size:12px;line-height:1.4;
 padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.gs-alpr[hidden]{display:none}
body.welcome-open .gs-alpr,body:has(#selected:not([hidden])) .gs-alpr{display:none}
body:has(aside.rail.is-open) .gs-alpr{display:none}
.gs-alpr h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;font-weight:700;color:#9cc0e6;display:flex;justify-content:space-between;align-items:center;gap:8px}
.gs-alpr h3 .acts{display:flex;align-items:center;gap:2px;margin-left:auto}
.gs-alpr h3 button{background:none;border:0;color:#9cc0e6;font-size:16px;cursor:pointer;padding:0 4px;line-height:1}
.gs-alpr h3 .close{font-size:22px;line-height:1;padding:0 2px 2px;color:#dfe8f1}
.gs-alpr h3 .close:hover,.gs-alpr h3 .close:focus-visible{color:#fff}
.gs-alpr-reopen{position:fixed;left:12px;bottom:18px;z-index:40;width:40px;height:40px;min-width:40px;min-height:40px;padding:0;display:grid;place-items:center;
 color:#dfe8f1;background:rgba(8,14,20,.78);border:1px solid rgba(120,190,210,.4);border-radius:8px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.gs-alpr-reopen svg{width:20px;height:20px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gs-alpr-reopen:hover{border-color:#9fd4e2}
.gs-alpr-reopen:focus-visible{outline:2px solid #9fd4e2;outline-offset:2px}
.gs-alpr-reopen[hidden]{display:none}
body.welcome-open .gs-alpr-reopen,body:has(#selected:not([hidden])) .gs-alpr-reopen,body:has(aside.rail.is-open) .gs-alpr-reopen{display:none}
@media (max-width:800px){.gs-alpr-reopen{left:8px;bottom:calc(16px + env(safe-area-inset-bottom,0px))}}
.gs-alpr .warn{margin:0 0 8px;padding:6px 8px;border-left:3px solid #ffb02e;background:rgba(255,176,46,.08);color:#f3dfb7}
.gs-alpr dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0 0 8px}
.gs-alpr dt{color:#9db3c8}.gs-alpr dd{margin:0;text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.gs-alpr label.f{display:flex;align-items:center;gap:6px;margin:2px 0;cursor:pointer}
.gs-alpr .sw{width:10px;height:10px;border-radius:50%;display:inline-block}
.gs-alpr select,.gs-alpr .btn{background:#111a24;color:#dfe8f1;border:1px solid rgba(156,192,230,.35);border-radius:6px;padding:4px 6px;font:inherit}
.gs-alpr .row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}
.gs-alpr .btn{cursor:pointer}
.gs-alpr .small{color:#8fa3b6;font-size:11px}
.gs-alpr details{margin-top:6px}.gs-alpr summary{cursor:pointer;color:#9cc0e6}
.gs-alpr a{color:#8cc8ff}.gs-alpr ul{margin:4px 0 0;padding-left:16px}
@media (max-width:600px){.gs-alpr{left:8px;right:8px;width:auto;bottom:8px;max-height:46vh}}
.gs-alpr-card dl{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;margin:4px 0}.gs-alpr-card dt{color:#9db3c8}.gs-alpr-card dd{margin:0}
`;
  function ensurePanel() {
    if (S.panel) return S.panel;
    const st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    const p = document.createElement("section");
    p.className = "gs-alpr";
    p.id = "gs-alpr-panel";
    p.setAttribute("aria-label", "ALPR cameras panel");
    p.hidden = true;
    // Phones start with the panel folded to its heading and the disclaimer, so the map stays in view.
    if (root.matchMedia && root.matchMedia("(max-width:600px)").matches) p.classList.add("min");
    p.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.alprFilter) { S.filter[t.dataset.alprFilter] = t.checked; redraw(); }
      else if (t.id === "gs-alpr-state") { S.state = t.value; computeCounts(); renderPanel(); if (t.value) flyToState(t.value); }
    });
    p.addEventListener("click", (e) => {
      const t = e.target.closest("[data-alpr-act]");
      if (!t) return;
      if (t.dataset.alprAct === "jonesboro") flyTo(JONESBORO.lon, JONESBORO.lat, JONESBORO.h);
      if (t.dataset.alprAct === "min") { p.classList.toggle("min"); renderPanel(); }
      if (t.dataset.alprAct === "close") { setPanelClosed(true); renderPanel(); }
    });
    document.body.appendChild(p);
    const b = document.createElement("button");
    b.type = "button";
    b.id = "gs-alpr-reopen";
    b.className = "gs-alpr-reopen";
    b.setAttribute("aria-label", "Show the SURVEILLANCE info panel");
    b.hidden = true;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    b.addEventListener("click", () => { setPanelClosed(false); renderPanel(); });
    document.body.appendChild(b);
    S.panel = p;
    S.reopen = b;
    return p;
  }
  function renderPanel() {
    ensurePanel();
    const p = S.panel;
    const on = anyLayerOn();
    const closed = panelClosed();
    p.hidden = !on || closed;
    if (S.reopen) S.reopen.hidden = !(on && closed);
    if (p.hidden) return;
    const c = S.counts || computeCounts();
    const D = S.cams;
    const min = p.classList.contains("min");
    let h = `<h3><span>SURVEILLANCE</span><span class="acts"><button type="button" data-alpr-act="min" aria-label="${min ? "Expand" : "Collapse"} panel">${min ? "+" : "–"}</button><button type="button" class="close" data-alpr-act="close" aria-label="Close surveillance panel">×</button></span></h3>`;
    h += S.camOn
      ? `<p class="warn"><b>Community-mapped and incomplete.</b> A blank area does not mean there are no cameras. Not authoritative, and not an official list from Flock Safety or any agency.</p>`
      : `<p class="warn"><b>Agency lists, not device locations.</b> The Atlas is built from public records and news reports and is incomplete. A blank area does not mean an agency does not use the technology.</p>`;
    if (!min) {
      if (S.camOn && c.cams) {
        const asOf = D.b.asOf ? D.b.asOf.slice(0, 10) : "";
        h += `<dl><dt>Cameras, United States</dt><dd id="gs-alpr-n-us">${fmt(c.cams.national)}</dd>`;
        h += `<dt>Arkansas</dt><dd id="gs-alpr-n-ar">${fmt(c.cams.arkansas)}</dd>`;
        if (S.state) h += `<dt>${esc(D.b.stateNames[S.state] || S.state)}</dt><dd>${fmt(c.cams.state)}</dd>`;
        h += `<dt>In current view</dt><dd id="gs-alpr-n-view">${fmt(c.cams.inView)}</dd></dl>`;
        h += `<div class="small">Counted from OpenStreetMap data of ${esc(asOf)}, saved copy. State counts are approximate (simplified state outlines).</div>`;
        h += `<div class="row"><label for="gs-alpr-state">State</label><select id="gs-alpr-state" aria-label="Show a state"><option value="">United States</option>` +
          D.b.states.map((s) => `<option value="${esc(s)}"${s === S.state ? " selected" : ""}>${esc(D.b.stateNames[s] || s)} (${fmt(D.b.byState[s])})</option>`).join("") +
          `</select><button type="button" class="btn" data-alpr-act="jonesboro">Jonesboro, AR</button></div>`;
        h += GROUPS.map((g, gi) => {
          let n = 0;
          for (const k in D.byStateGroup) n += D.byStateGroup[k][gi];
          return `<label class="f"><input type="checkbox" data-alpr-filter="${g.id}"${S.filter[g.id] ? " checked" : ""}><span class="sw" style="background:${g.color}"></span>${esc(g.label)} <span class="small">${fmt(n)}</span></label>`;
        }).join("");
        h += `<div class="small">Cones show the mapped direction where the tag exists; zoom in to see them.</div>`;
      }
      const onIds = AG_IDS.filter((id) => AGENCY_KINDS[id].on && c.agencies && c.agencies[id]);
      if (onIds.length > 3) {
        // Many layers on (ALL SURVEILLANCE): one row per layer, agencies in view / all agencies.
        h += `<dl style="margin-top:8px">` + onIds.map((id) => {
          const K = AGENCY_KINDS[id], a = c.agencies[id];
          return `<dt><span class="sw" style="background:${K.color}"></span> ${esc(techOf(K))}</dt><dd>${fmt(a.inView)} / ${fmt(a.national)}</dd>`;
        }).join("") + `</dl><div class="small">Agencies in the current view / agencies in the Atlas. A pin is an agency, at its city or county centre. It is not the location of a camera or device. Source: EFF Atlas of Surveillance, CC BY 4.0.</div>`;
      } else {
        for (const id of onIds) {
          const K = AGENCY_KINDS[id], a = c.agencies[id];
          h += `<dl style="margin-top:8px"><dt><span class="sw" style="background:${K.color}"></span> ${esc(K.title)}</dt><dd>${fmt(a.national)}</dd>` +
            (id === "ag" ? `<dt>Arkansas</dt><dd>${fmt(a.arkansas)}</dd>` : "") +
            `<dt>Agencies in current view</dt><dd>${fmt(a.inView)}</dd></dl>` +
            `<div class="small">A pin is an agency, at its city or county centre. It is not the location of a ${thingOf(K)}. Source: EFF Atlas of Surveillance, CC BY 4.0.</div>`;
        }
      }
      h += `<details><summary>Sources</summary><p class="small">Counts come from the saved files, not from other sites' totals.</p><ul>` +
        SOURCES.map((s) => `<li>${esc(s[0])} <span class="small">${esc(s[1])}</span></li>`).join("") + `</ul></details>`;
      h += `<div class="small" style="margin-top:6px">© OpenStreetMap contributors (ODbL). Derived data stays open under ODbL.</div>`;
    }
    if (p.dataset.last !== h) { p.innerHTML = h; p.dataset.last = h; }
  }

  // ------------------------------------------------------------ popups
  function dirText(d) {
    const one = (x) => x + "° " + COMPASS[Math.round(x / 22.5) % 16];
    return Array.isArray(d) ? d.map(one).join(", ") : one(d);
  }
  function popupHtml(item) {
    if (item.alprAgency) return agencyPopup(item.alprAgency, AGENCY_KINDS[item.agKind] || AGENCY_KINDS.ag);
    if (!item.alpr || !S.cams) return "";
    const D = S.cams, r = D.rows[item.alpr.i];
    const brand = r[5] >= 0 ? D.b.brands[r[5]] : "";
    const facts = [
      ["Maker", brand || "not tagged"],
      ["Operator", r[6] >= 0 ? D.b.operators[r[6]] : "not tagged"],
      ["Direction", r[4] === -1 ? "not mapped" : dirText(r[4])],
      ["Use", r[9]], ["Mount", r[10]],
      ["Last edited in OSM", dateText(r[8])],
      ["State", D.b.stateNames[D.b.states[r[7]]] || ""],
    ].filter((f) => f[1]);
    const out = [
      `<dl class="gs-alpr-card">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`,
      `<span class="gsx-card-credit">© OpenStreetMap contributors (ODbL). Community-mapped and incomplete; not authoritative.</span>`,
    ];
    return out.map((x) => "<br>" + x).join("");
  }
  function agencyRows(sp, tech) {
    const rows = sp.list.slice(0, 12).map((a) => {
      const bits = [tech, a.kind, a.vendors && a.vendors.length ? "vendor: " + a.vendors.join(", ") : "", a.county, a.state].filter(Boolean);
      return `<li><b>${esc(a.name)}</b><br><span class="small">${esc(bits.join(" · "))}</span></li>`;
    }).join("");
    const more = sp.list.length > 12 ? `<br>and ${sp.list.length - 12} more here` : "";
    return `<ul class="gs-alpr-card">${rows}</ul>${more}`;
  }
  // The pin that was clicked, plus the same city or county centre in any other agency layer that is on
  // (those pins sit on top of each other, so one card lists them all).
  function agencyPopup(sp, K) {
    const out = [];
    const key = sp.lat + "," + sp.lon;
    const shown = [];
    for (const id of [K.id].concat(AG_IDS.filter((x) => x !== K.id))) {
      const X = AGENCY_KINDS[id];
      const spot = id === K.id ? sp : (X.on && X.data ? X.data.byKey.get(key) : null);
      if (!spot) continue;
      shown.push(X);
      out.push(`<b>${esc(X.title.replace(" (EFF Atlas)", ""))}</b>`);
      out.push(agencyRows(spot, techOf(X)));
    }
    out.push(`<span class="gsx-card-credit">The Atlas lists ${shown.length > 1 ? "these agencies, each with the technology named above" : "these agencies with " + K.what}. A pin is the agency, placed at the centre of its city or county. It is not the location of a ${thingOf(K)}, and it does not say where or how often the technology is used. Source: Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0).</span>`);
    return out.map((x) => "<br>" + x).join("");
  }

  // ------------------------------------------------------------ loaders
  function teardown(which) {
    const v = S.api && S.api.viewer();
    const bind = which === "cams" ? S.camBind : AGENCY_KINDS[which].bind;
    if (bind) bind.removeAll();
    if (which === "cams") drawCones();
    if (v && v.scene.requestRender) v.scene.requestRender();
  }
  const camLoader = {
    async add(L, s, api, token) {
      S.api = api; S.camL = L; S.camOn = true;
      const tok = ++S.camToken;
      ensurePanel();
      if (!S.cams) S.cams = decodeCameras(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : "/layers-data/alpr/cameras.json.gz"));
      if (tok !== S.camToken) return null;
      ensureBinds();
      s.count = S.cams.n;
      s.info = "Counted from OpenStreetMap data of " + (S.cams.b.asOf || "").slice(0, 10) + ". Community-mapped; blank areas are not proof of no cameras.";
      redraw();
      return { cams: true };
    },
    remove() { S.camOn = false; S.camToken += 1; teardown("cams"); computeCounts(); renderPanel(); },
    popupHtml,
  };
  function agLoaderOf(K) {
    return {
      async add(L, s, api, token) {
        S.api = api; K.L = L; K.on = true;
        const tok = ++K.token;
        ensurePanel();
        if (!K.data) K.data = decodeAgencies(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : K.path));
        if (tok !== K.token) return null;
        ensureBinds();
        s.count = K.data.b.count;
        s.info = K.info + " Pins are city or county centres, not devices.";
        redraw();
        return { agencies: true };
      },
      remove() { K.on = false; K.token += 1; teardown(K.id); computeCounts(); renderPanel(); },
      popupHtml,
    };
  }
  // One loader per Atlas technology, keyed by K.loader (live-feeds-loader.js registers a stub for each kind).
  const agLoaders = {};
  for (const id of AG_IDS) agLoaders[AGENCY_KINDS[id].loader] = agLoaderOf(AGENCY_KINDS[id]);

  root.GsaAlpr = Object.assign({}, agLoaders, {
    cameras: camLoader, agencies: agLoaders.agencies, cellsite: agLoaders.cellsite, face: agLoaders.face, popupHtml,
    state: () => ({ camOn: S.camOn, agOn: AGENCY_KINDS.ag.on, cellOn: AGENCY_KINDS.cell.on, faceOn: AGENCY_KINDS.face.on,
      on: AG_IDS.reduce((o, id) => { o[id] = AGENCY_KINDS[id].on; return o; }, {}), counts: S.counts, filter: Object.assign({}, S.filter), state: S.state }),
    counts: computeCounts,
    flyToJonesboro: () => flyTo(JONESBORO.lon, JONESBORO.lat, JONESBORO.h),
    // Screen position of a drawn camera pin (QA / Playwright).
    visiblePin() {
      const v = S.api && S.api.viewer();
      const b = S.camBind;
      if (!v || !b) return null;
      const ST = root.Cesium.SceneTransforms;
      const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
      const rect = v.scene.canvas.getBoundingClientRect();
      for (const g of GROUPS) {
        const p = b.primsOf(S.camL.key + "|" + g.id);
        if (!p) continue;
        for (let i = 0; i < p.points.length; i += 1) {
          const q = p.points.get(i);
          if (!q.show || !(q.id && q.id.alpr)) continue;
          const w = toWin(v.scene, q.position);
          if (!w || w.x < 40 || w.y < 40 || w.x > rect.width - 40 || w.y > rect.height - 340) continue;
          return { x: rect.left + w.x, y: rect.top + w.y };
        }
      }
      return null;
    },
    _groupOf: groupOf, _decodeCameras: decodeCameras, _decodeAgencies: decodeAgencies, _dateText: dateText, _esc: esc,
  });
})(window);
