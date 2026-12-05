/* Global Status · PUBLIC SAFETY > ALPR cameras (community-mapped) and ALPR agencies
 *
 * Loaded on first toggle (live-feeds-loader.js registers stubs for the kinds "alpr-cameras"
 * and "alpr-agencies"). Data, read only from this site:
 *   /api/alpr/cameras    OpenStreetMap nodes tagged man_made=surveillance + surveillance:type=ALPR,
 *                        refreshed by the server poller at most once a day. ODbL, (c) OpenStreetMap contributors.
 *   /api/alpr/agencies   Agencies the EFF Atlas of Surveillance lists with plate readers (CC BY 4.0),
 *                        refreshed weekly. A point is the city or county centre, never a camera.
 * The browser never calls Overpass, EFF or any camera map. Counts are computed here from the
 * files; no aggregator's claimed total is used. Only fixed public locations are mapped; there is
 * no personal data about anyone.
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
  const AGENCY_COLOR = "#7c8cff";
  const UNCLUSTER_M = 60000;       // pins group while the camera is higher than this
  const CONE_MAX_H = 25000;        // direction cones only below this height (metres)
  const CONE_MAX = 1200;
  const JONESBORO = { lon: -90.7043, lat: 35.8423, h: 18000 };
  const DEFLOCK_MAP = "https://maps.deflock.org";
  const DEFLOCK_REPORT = "https://deflock.org/report";
  const SOURCES = [
    ["DeFlock", "https://deflock.org", "open-source ALPR map and reporting, built on OpenStreetMap"],
    ["FlockScanner", "https://flockscanner.com", "national, state and city maps built from OpenStreetMap"],
    ["Flock Camera Locations", "https://flockcameralocations.com", "map and directory of mapped cameras"],
    ["Are You Flocked?", "https://areyouflocked.com", "agency-level deployments, drawing on the EFF Atlas"],
    ["MapQuest surveillance layer", "https://www.mapquest.com", "surveillance layer built on the same community data"],
    ["EFF Atlas of Surveillance", "https://www.atlasofsurveillance.org", "which agencies use plate readers (CC BY 4.0)"],
    ["OpenStreetMap", "https://www.openstreetmap.org/copyright", "the map data (ODbL), (c) OpenStreetMap contributors"],
  ];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

  const S = {
    api: null, cams: null, ag: null, camL: null, agL: null, camOn: false, agOn: false,
    camBind: null, agBind: null, camToken: 0, agToken: 0, coneP: null, panel: null,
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
    return r.json();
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
    return { b, spots: Array.from(spots.values()) };
  }

  // ------------------------------------------------------------ view + counts
  function viewRect() {
    const v = S.api && S.api.viewer();
    if (!v || !root.Cesium) return null;
    const r = v.camera.computeViewRectangle();
    if (!r) return null;
    const C = root.Cesium.Math;
    let w = C.toDegrees(r.west), e = C.toDegrees(r.east), s = C.toDegrees(r.south), n = C.toDegrees(r.north);
    if (e - w > 300 || n - s > 120) return null; // whole globe
    const px = (e - w) * 0.15, py = (n - s) * 0.15;
    return { w: w - px, e: e + px, s: s - py, n: n + py };
  }
  function height() {
    const v = S.api && S.api.viewer();
    return v ? v.camera.positionCartographic.height : 1e9;
  }
  function inRect(r, la, lo) { return !r || (la >= r.s && la <= r.n && lo >= r.w && lo <= r.e); }

  function computeCounts() {
    const D = S.cams, out = {};
    if (D) {
      const r = viewRect();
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
    const A = S.ag;
    if (A) {
      const r = viewRect();
      let inView = 0;
      for (const sp of A.spots) if (inRect(r, sp.lat, sp.lon)) inView += sp.list.length;
      out.ag = { national: A.b.count, flock: A.b.flock, inView, state: S.state ? (A.b.byState[S.state] || 0) : 0, arkansas: A.b.byState.AR || 0 };
    }
    S.counts = out;
    return out;
  }

  // ------------------------------------------------------------ drawing
  function camSources() {
    const D = S.cams;
    if (!D || !S.camOn) return [];
    const items = itemsOf(D);
    const near = height() < UNCLUSTER_M;
    const r = near ? viewRect() : null;
    const buckets = [[], [], [], []];
    for (let i = 0; i < D.n; i += 1) {
      const g = D.grp[i];
      if (!S.filter[GROUPS[g].id]) continue;
      if (r && !inRect(r, D.lat[i], D.lon[i])) continue;
      buckets[g].push(items[i]);
    }
    const L = S.camL;
    return GROUPS.map((g, gi) => ({
      key: L.key + "|" + g.id, color: g.color, items: buckets[gi], pinSize: 9,
      pinId: (it) => camPinId(it),
      clusterExtra: () => ({ layerKey: L.key }),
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
  function agSources() {
    const A = S.ag;
    if (!A || !S.agOn) return [];
    const L = S.agL;
    return [{
      key: L.key, color: AGENCY_COLOR, pinSize: 11, items: A.spots,
      pinId: (sp) => ({ xl: true, xlKey: L.key, layer: "xl:" + L.key, kind: L.name,
        name: sp.list.length === 1 ? sp.list[0].name : sp.list.length + " agencies", lat: sp.lat, lon: sp.lon, alprAgency: sp }),
      clusterExtra: () => ({ layerKey: L.key }),
    }];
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
    if (S.agBind) { S.agBind.markDirty(); S.agBind.draw(); }
    drawCones();
    computeCounts();
    renderPanel();
  }
  function onMoveEnd() {
    clearTimeout(S.timer);
    S.timer = setTimeout(() => {
      if (S.camOn && height() < UNCLUSTER_M && S.camBind) { S.camBind.markDirty(); S.camBind.draw(); }
      drawCones();
      computeCounts();
      renderPanel();
    }, 150);
  }
  function ensureBinds() {
    const v = S.api.viewer();
    if (!S.camBind && root.GsaCluster) {
      S.camBind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources: camSources, unclusterM: UNCLUSTER_M });
      S.camBind.attach();
    }
    if (!S.agBind && root.GsaCluster) {
      S.agBind = root.GsaCluster.bind({ viewer: () => S.api.viewer(), sources: agSources, unclusterM: 300000, clusterPx: 48 });
      S.agBind.attach();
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
  const CSS = `
.gs-alpr{position:fixed;left:12px;bottom:18px;z-index:40;width:min(340px,calc(100vw - 24px));max-height:70vh;overflow:auto;
 background:rgba(7,11,16,.93);border:1px solid rgba(156,192,230,.35);border-radius:10px;color:#dfe8f1;font:12px/1.4 system-ui,sans-serif;
 padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.gs-alpr[hidden]{display:none}
.gs-alpr h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;font-weight:700;color:#9cc0e6;display:flex;justify-content:space-between;align-items:center;gap:8px}
.gs-alpr h3 button{background:none;border:0;color:#9cc0e6;font-size:16px;cursor:pointer;padding:0 4px;line-height:1}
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
    });
    document.body.appendChild(p);
    S.panel = p;
    return p;
  }
  function renderPanel() {
    const p = S.panel;
    if (!p) return;
    p.hidden = !(S.camOn || S.agOn);
    if (p.hidden) return;
    const c = S.counts || computeCounts();
    const D = S.cams, A = S.ag;
    const min = p.classList.contains("min");
    let h = `<h3><span>ALPR CAMERAS · COMMUNITY-MAPPED</span><button type="button" data-alpr-act="min" aria-label="${min ? "Expand" : "Collapse"} panel">${min ? "+" : "–"}</button></h3>`;
    h += `<p class="warn"><b>Community-mapped and incomplete.</b> A blank area does not mean there are no cameras. Not authoritative, and not an official list from Flock Safety or any agency.</p>`;
    if (!min) {
      if (S.camOn && c.cams) {
        const asOf = D.b.asOf ? D.b.asOf.slice(0, 10) : "";
        h += `<dl><dt>Cameras, United States</dt><dd id="gs-alpr-n-us">${fmt(c.cams.national)}</dd>`;
        h += `<dt>Arkansas</dt><dd id="gs-alpr-n-ar">${fmt(c.cams.arkansas)}</dd>`;
        if (S.state) h += `<dt>${esc(D.b.stateNames[S.state] || S.state)}</dt><dd>${fmt(c.cams.state)}</dd>`;
        h += `<dt>In current view</dt><dd id="gs-alpr-n-view">${fmt(c.cams.inView)}</dd></dl>`;
        h += `<div class="small">Counted from OpenStreetMap data of ${esc(asOf)}, refreshed daily. State counts are approximate (simplified state outlines).</div>`;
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
      if (S.agOn && c.ag) {
        h += `<dl style="margin-top:8px"><dt>Agencies with plate readers (EFF Atlas)</dt><dd>${fmt(c.ag.national)}</dd>` +
          `<dt>Arkansas</dt><dd>${fmt(c.ag.arkansas)}</dd><dt>Agencies in current view</dt><dd>${fmt(c.ag.inView)}</dd></dl>` +
          `<div class="small">Agency pins sit at the city or county centre, not at a camera. Source: EFF Atlas of Surveillance, CC BY 4.0.</div>`;
      }
      h += `<details><summary>Community sources</summary><p class="small">Other maps built from the same community data. Links only: nothing is copied from them, and their own totals are not used here.</p><ul>` +
        SOURCES.map((s) => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a> <span class="small">${esc(s[2])}</span></li>`).join("") +
        `<li><a href="${DEFLOCK_REPORT}" target="_blank" rel="noopener noreferrer">Report or correct a camera on DeFlock</a></li></ul></details>`;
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
    if (item.alprAgency) return agencyPopup(item.alprAgency);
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
    const osm = "https://www.openstreetmap.org/" + (r[2] === 1 ? "way/" : "node/") + encodeURIComponent(r[3]);
    const out = [
      `<dl class="gs-alpr-card">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`,
      `<span class="gs-alpr-card"><a href="${osm}" target="_blank" rel="noopener noreferrer">View this camera on OpenStreetMap</a> · ` +
        `<a href="${DEFLOCK_REPORT}" target="_blank" rel="noopener noreferrer">Report or correct on DeFlock</a> · ` +
        `<a href="${DEFLOCK_MAP}" target="_blank" rel="noopener noreferrer">DeFlock map</a></span>`,
      `<span class="gsx-card-credit">© OpenStreetMap contributors (ODbL). Community-mapped and incomplete; not authoritative.</span>`,
    ];
    return out.map((x) => "<br>" + x).join("");
  }
  function agencyPopup(sp) {
    const rows = sp.list.slice(0, 12).map((a) => {
      const bits = [a.kind, a.vendors && a.vendors.length ? "vendor: " + a.vendors.join(", ") : "", a.county, a.state].filter(Boolean);
      return `<li><b>${esc(a.name)}</b><br><span class="small">${esc(bits.join(" · "))}</span></li>`;
    }).join("");
    const more = sp.list.length > 12 ? `<br>and ${sp.list.length - 12} more here` : "";
    const out = [
      `<ul class="gs-alpr-card">${rows}</ul>${more}`,
      `<span class="gsx-card-credit">The Atlas lists these agencies with automated license plate readers. The pin is the city or county centre, not a camera location. Source: EFF Atlas of Surveillance (CC BY 4.0), ` +
        `<a href="https://www.atlasofsurveillance.org" target="_blank" rel="noopener noreferrer">atlasofsurveillance.org</a>.</span>`,
    ];
    return out.map((x) => "<br>" + x).join("");
  }

  // ------------------------------------------------------------ loaders
  function teardown(which) {
    const v = S.api && S.api.viewer();
    const bind = which === "cams" ? S.camBind : S.agBind;
    if (bind) bind.removeAll();
    if (which === "cams") drawCones();
    if (v && v.scene.requestRender) v.scene.requestRender();
  }
  const camLoader = {
    async add(L, s, api, token) {
      S.api = api; S.camL = L; S.camOn = true;
      const tok = ++S.camToken;
      ensurePanel();
      if (!S.cams) S.cams = decodeCameras(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : "/api/alpr/cameras"));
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
  const agLoader = {
    async add(L, s, api, token) {
      S.api = api; S.agL = L; S.agOn = true;
      const tok = ++S.agToken;
      ensurePanel();
      if (!S.ag) S.ag = decodeAgencies(await getJson(L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url) ? L.url : "/api/alpr/agencies"));
      if (tok !== S.agToken) return null;
      ensureBinds();
      s.count = S.ag.b.count;
      s.info = "Agencies the EFF Atlas of Surveillance lists with plate readers. Pins are city or county centres, not cameras.";
      redraw();
      return { agencies: true };
    },
    remove() { S.agOn = false; S.agToken += 1; teardown("ag"); computeCounts(); renderPanel(); },
    popupHtml,
  };

  root.GsaAlpr = {
    cameras: camLoader, agencies: agLoader, popupHtml,
    state: () => ({ camOn: S.camOn, agOn: S.agOn, counts: S.counts, filter: Object.assign({}, S.filter), state: S.state }),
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
  };
})(window);
