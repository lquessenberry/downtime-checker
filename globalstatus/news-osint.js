/* Global Status · NEWS & OSINT
 *
 * Headlines stay in the rail. A story with a resolved place is also a pin,
 * clustered the same way as Live Cams. GDELT events are pins too.
 * Cards are plain text: no links of any kind.
 * A layer's list is fetched only when its switch is first turned on, then
 * again about every 15 minutes while it stays on.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  const LAYERS = [
    { key: "headlines", name: "GLOBAL HEADLINES", color: "#94a3b8", desc: "Flagship wires and public broadcasters" },
    { key: "americas", name: "AMERICAS", color: "#60a5fa", desc: "Americas desks from public broadcasters" },
    { key: "europe", name: "EUROPE", color: "#a5b4fc", desc: "Europe desks from public broadcasters" },
    { key: "meafrica", name: "MIDDLE EAST & AFRICA", color: "#fbbf24", desc: "Middle East and Africa desks" },
    { key: "asiapacific", name: "ASIA & PACIFIC", color: "#fdba74", desc: "Asia and Pacific desks" },
    { key: "conflict", name: "CONFLICT & SECURITY", color: "#f87171", desc: "Conflict and security desks from the same wires" },
    { key: "disasters", name: "DISASTERS & HEALTH", color: "#fb923c", desc: "Disaster and health reports, placed where the story happens" },
    { key: "cyber", name: "CYBER", color: "#38bdf8", desc: "Security reporting and official advisories" },
    { key: "gdelt", name: "GDELT EVENTS", color: "#c4b5fd", desc: "Geolocated events from the last day, clustered" },
  ];
  const BYKEY = Object.fromEntries(LAYERS.map((l) => [l.key, l]));
  const KEYS = LAYERS.map((l) => l.key);
  const RSS = KEYS.filter((k) => k !== "gdelt");
  const REFRESH_MS = 900000;
  const CLUSTER_PX = 64;
  const URLISH = /(https?:\/\/|www\.)\S*|tel:\S*/gi;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const st = {};
  let ctx = null;
  let clusterDirty = true;
  let lastCell = -1;
  let timer = 0;
  let openKey = "";

  function S(key) { return st[key] || (st[key] = { on: false, loading: false, error: "", items: null, sources: [], token: 0, prims: null }); }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function attr(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  function rel(iso) {
    const t = Date.parse(iso || "");
    if (!Number.isFinite(t)) return "";
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 90) return "just now";
    if (s < 3600) return Math.round(s / 60) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " hr ago";
    const d = new Date(t);
    const p = (n) => String(n).padStart(2, "0");
    return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes()) + " UTC";
  }

  function railHtml() {
    return LAYERS.map((l) =>
      `<button type="button" class="layer no-rail-layer" data-no-toggle="${l.key}" aria-pressed="false" title="${attr(l.desc)}">` +
      `<span class="layer-name"><span class="swatch" style="background:${l.color}"></span> ${esc(l.name)}</span>` +
      `<span class="layer-meta"><em data-no-count="${l.key}">—</em><span class="switch" aria-hidden="true"></span></span></button>` +
      `<p class="sw-note no-note" data-no-note="${l.key}" hidden></p>`).join("") +
      `<div class="no-panel" hidden></div>`;
  }
  function pickerHtml() {
    return LAYERS.map((l) =>
      `<button type="button" class="welcome-xl no-layer" data-welcome-no="${l.key}" aria-pressed="false" title="${attr(l.desc)}">` +
      `<span class="welcome-layer-name">${esc(l.name)}</span><em class="welcome-xl-count" data-no-count="${l.key}">—</em>` +
      `<span class="switch" aria-hidden="true"></span></button>`).join("") +
      `<div class="no-panel" hidden></div>` +
      `<p class="gsr-note no-pnote" data-no-ui>Official headlines and global events. Lists load when a layer is switched on. Event pins cluster; tap a cluster to zoom in.</p>`;
  }
  function buildRail() {
    const g = document.getElementById("group-news-osint");
    if (g && !g.querySelector("[data-no-toggle]")) g.insertAdjacentHTML("beforeend", railHtml());
    const rail = document.querySelector(".rail .live-overlays");
    if (rail && !rail.dataset.noBound) {
      rail.dataset.noBound = "1";
      rail.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-no-toggle]");
        if (b) {
          ev.preventDefault();
          setActive(b.getAttribute("data-no-toggle"), b.getAttribute("aria-pressed") !== "true");
          return;
        }
      });
    }
    if (!document.documentElement.dataset.noRows) {
      document.documentElement.dataset.noRows = "1";
      document.addEventListener("click", (ev) => {
        const row = ev.target.closest(".no-row[data-no-item]");
        if (!row) return;
        ev.preventDefault();
        const item = findItem(row.getAttribute("data-no-item"));
        if (item) openItem(item);
      });
    }
  }

  function findItem(id) {
    for (const key of KEYS) {
      const items = S(key).items || [];
      for (const item of items) if (item.id === id) return item;
    }
    return null;
  }

  function rowHtml(item) {
    const when = rel(item.published);
    const meta = esc(item.source) + (when ? " · " + esc(when) : "");
    return `<button type="button" class="no-row" data-no-item="${attr(item.id)}">` +
      `<strong>${esc(item.headline)}</strong>` +
      (item.snippet ? `<span class="no-snip">${esc(item.snippet)}</span>` : "") +
      `<em>${meta}</em></button>`;
  }

  function renderPanel() {
    const panels = document.querySelectorAll(".no-panel");
    if (!panels.length) return;
    const on = RSS.filter((k) => S(k).on);
    if (!on.length) {
      for (const panel of panels) {
        panel.hidden = true;
        panel.innerHTML = "";
      }
      return;
    }
    const seen = {};
    const rows = [];
    let stale = false;
    for (const key of on) {
      const s = S(key);
      if ((s.sources || []).some((x) => x.error)) stale = true;
      for (const item of s.items || []) {
        if (seen[item.id]) continue;
        seen[item.id] = true;
        rows.push(item);
      }
    }
    rows.sort((a, b) => String(b.published).localeCompare(String(a.published)));
    const view = rows.slice(0, 60);
    const loading = on.some((k) => S(k).loading && !(S(k).items && S(k).items.length));
    let html = "";
    if (!view.length && loading) html = `<p class="no-empty">Loading headlines…</p>`;
    else if (!view.length) html = `<p class="no-empty">No headlines right now.</p>`;
    else html = view.map(rowHtml).join("");
    if (stale) html += `<p class="no-stale">Some sources are stale.</p>`;
    for (const panel of panels) {
      if (panel.innerHTML !== html) panel.innerHTML = html;
      panel.hidden = false;
    }
  }

  function render() {
    for (const l of LAYERS) {
      const s = S(l.key);
      let label = "—";
      if (s.on) label = s.error && !(s.items && s.items.length) ? "ERR" : s.loading && !s.items ? "…" : s.items ? fmt(s.items.length) : "ON";
      for (const b of document.querySelectorAll(`[data-welcome-no="${l.key}"], [data-no-toggle="${l.key}"]`)) {
        b.classList.toggle("on", s.on);
        b.setAttribute("aria-pressed", s.on ? "true" : "false");
      }
      for (const c of document.querySelectorAll(`[data-no-count="${l.key}"]`)) if (c.textContent !== label) c.textContent = label;
      for (const n of document.querySelectorAll(`[data-no-note="${l.key}"]`)) {
        if (!s.on) { n.hidden = true; n.textContent = ""; continue; }
        let t = "";
        if (s.sources && s.sources.length) {
          t = s.sources.map((x) => `${x.name}: ${x.error ? "stale" : fmt(x.count)}`).join(" · ");
        } else if (s.error) t = s.error;
        else t = l.desc;
        if (n.textContent !== t) n.textContent = plain(t);
        n.hidden = false;
      }
    }
    renderPanel();
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) root.GsaWelcome.syncCategoryIcons();
    arm();
  }

  function arm() {
    const any = KEYS.some((k) => S(k).on);
    if (!any) {
      if (timer) clearInterval(timer);
      timer = 0;
      return;
    }
    if (timer) return;
    timer = setInterval(() => {
      for (const key of KEYS) {
        const s = S(key);
        if (!s.on) continue;
        s.token += 1;
        load(key, s.token);
      }
    }, REFRESH_MS);
  }

  function wantsMotion() {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function releaseCamera() {
    if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
    else if (root.GsaWelcome && root.GsaWelcome.stopSpin) root.GsaWelcome.stopSpin();
  }
  function goTo(destination, duration) {
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium || !destination) return;
    releaseCamera();
    v.camera.cancelFlight();
    if (!wantsMotion()) {
      v.camera.setView({ destination });
      return;
    }
    v.camera.flyTo({ destination, duration: duration });
  }
  // The welcome dive leaves the camera a few hundred meters over one city.
  // Every headline is then over the horizon, so a tap hits empty ground.
  function frameGlobe() {
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium) return;
    if (v.camera.positionCartographic.height > 2500000) return;
    goTo(Cesium.Rectangle.fromDegrees(-168, -48, 150, 72), 1.15);
  }
  function flyToItem(item) {
    const Cesium = root.Cesium;
    if (!Cesium || !item || !Number.isFinite(item.lat) || !Number.isFinite(item.lon)) return;
    goTo(Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 90000), 1.05);
  }

  function setActive(key, on) {
    if (!BYKEY[key]) return;
    const wasAny = KEYS.some((k) => S(k).on);
    const s = S(key);
    s.on = Boolean(on);
    s.token += 1;
    if (!s.on) {
      s.loading = false;
      s.error = "";
      removePrims(key);
      hideOurCard(key);
      render();
      return;
    }
    if (!wasAny) frameGlobe();
    if (s.items) { clusterDirty = true; draw(); render(); return; }
    if (!viewer() && key === "gdelt") { render(); return; }
    load(key, s.token);
  }

  function load(key, token) {
    const s = S(key);
    s.loading = true;
    s.error = "";
    render();
    fetch("/api/news-osint/" + key, { headers: { Accept: "application/json" } })
      .then((r) => {
        if (r.status === 429) throw new Error("Too many requests");
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((d) => {
        if (token !== s.token || !s.on) return;
        const Cesium = root.Cesium;
        s.sources = Array.isArray(d.sources) ? d.sources.map((x) => ({
          key: plain(x.key).slice(0, 40),
          name: plain(x.name).slice(0, 60),
          count: Number(x.count) || 0,
          error: x.error ? "stale" : "",
        })) : [];
        s.items = (Array.isArray(d.items) ? d.items : []).map((item) => {
          const row = {
            id: plain(item.id).slice(0, 40),
            headline: plain(item.headline),
            snippet: plain(item.snippet),
            source: plain(item.source).slice(0, 60),
            published: plain(item.published).slice(0, 40),
            layer: key,
            feed: plain(item.feed).slice(0, 40),
          };
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          const located = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
          if (located) {
            row.lat = lat;
            row.lon = lon;
            row.where = plain(item.where || "").slice(0, 90);
            if (Cesium) row.pos = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
          }
          return row;
        }).filter((item) => item.id && item.headline && (key !== "gdelt" || (Number.isFinite(item.lat) && Number.isFinite(item.lon))));
        s.loading = false;
        if (!s.items.length) s.error = key === "gdelt" ? "No events in the latest export." : "No headlines right now.";
        clusterDirty = true;
        draw();
        render();
      })
      .catch((e) => {
        if (token !== s.token || !s.on) return;
        s.loading = false;
        if (!s.items) s.items = [];
        s.error = "This layer did not load (" + plain(e && e.message ? e.message : e).slice(0, 60) + "). Switch it off and on to try again.";
        render();
      });
  }

  function cellDeg() {
    const v = viewer();
    if (!v) return 10;
    const h = v.camera.positionCartographic.height;
    if (h < 120000) return 0;
    const c = v.scene.canvas;
    const px = Math.max(240, Math.min(c.clientWidth || 800, c.clientHeight || 800));
    const deg = (CLUSTER_PX * h * 1.15) / px / 111000;
    return Math.pow(2, Math.round(Math.log2(Math.max(0.05, Math.min(deg, 32)))));
  }

  function clusterEvents(items, cell) {
    const cells = new Map();
    for (const item of items) {
      const k = Math.floor(item.lat / cell) + ":" + Math.floor(item.lon / cell);
      let g = cells.get(k);
      if (!g) { g = { n: 0, lat: 0, lon: 0, first: item }; cells.set(k, g); }
      g.n += 1; g.lat += item.lat; g.lon += item.lon;
    }
    const list = Array.from(cells.values());
    for (const g of list) { g.cy = g.lat / g.n; g.cx = g.lon / g.n; }
    if (list.length > 1500) return list;
    list.sort((a, b) => b.n - a.n);
    const kept = [];
    const near = cell * 0.9;
    for (const g of list) {
      let into = null;
      for (const k of kept) {
        const dx = (g.cx - k.cx) * Math.cos(k.cy * Math.PI / 180);
        if (Math.abs(g.cy - k.cy) < near && Math.abs(dx) < near) { into = k; break; }
      }
      if (!into) { kept.push(g); continue; }
      into.n += g.n; into.lat += g.lat; into.lon += g.lon;
    }
    for (const g of kept) { g.cy = g.lat / g.n; g.cx = g.lon / g.n; }
    return kept;
  }

  function removePrims(key) {
    const s = S(key);
    const v = viewer();
    if (s.prims && v && !v.isDestroyed()) {
      v.scene.primitives.remove(s.prims.points);
      v.scene.primitives.remove(s.prims.labels);
    }
    s.prims = null;
  }
  function prims(key) {
    const s = S(key);
    if (s.prims) return s.prims;
    const v = viewer();
    const Cesium = root.Cesium;
    s.prims = {
      points: v.scene.primitives.add(new Cesium.PointPrimitiveCollection()),
      labels: v.scene.primitives.add(new Cesium.LabelCollection()),
    };
    return s.prims;
  }

  function ensurePos(item) {
    const Cesium = root.Cesium;
    if (!item || item.pos || !Cesium) return item && item.pos;
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) return null;
    item.pos = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
    return item.pos;
  }
  function drawLayer(key, cell, outline, white) {
    const Cesium = root.Cesium;
    const s = S(key);
    if (!s.on || !s.items) { if (s.prims) removePrims(key); return; }
    const pins = [];
    for (const item of s.items) if (ensurePos(item)) pins.push(item);
    if (!pins.length) { if (s.prims) removePrims(key); return; }
    const p = prims(key);
    p.points.removeAll();
    p.labels.removeAll();
    const color = Cesium.Color.fromCssColorString(BYKEY[key].color);
    const dot = { color, pixelSize: 9, outlineColor: outline, outlineWidth: 1.5, disableDepthTestDistance: Number.POSITIVE_INFINITY };
    if (!cell) {
      for (const item of pins) p.points.add(Object.assign({ position: item.pos, id: { no: true, item } }, dot));
      return;
    }
    for (const g of clusterEvents(pins, cell)) {
      if (g.n === 1) {
        p.points.add(Object.assign({ position: g.first.pos, id: { no: true, item: g.first } }, dot));
        continue;
      }
      const pos = Cesium.Cartesian3.fromDegrees(g.cx, g.cy, 0);
      const size = Math.min(34, 15 + Math.log10(g.n) * 7);
      const id = { no: true, cluster: true, n: g.n, lat: g.cy, lon: g.cx, layer: key };
      p.points.add({ position: pos, color: color.withAlpha(0.9), pixelSize: size, outlineColor: outline, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, id });
      p.labels.add({
        position: pos, text: g.n >= 1000 ? (g.n / 1000).toFixed(g.n >= 10000 ? 0 : 1) + "k" : String(g.n),
        font: "600 11px ui-monospace, SFMono-Regular, Menlo, monospace", fillColor: Cesium.Color.fromCssColorString("#0b1218"),
        outlineColor: white, outlineWidth: 0, style: Cesium.LabelStyle.FILL,
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
      });
    }
  }
  function draw() {
    const v = viewer();
    if (!v || !root.Cesium) return;
    const Cesium = root.Cesium;
    const cell = cellDeg();
    lastCell = cell;
    clusterDirty = false;
    const outline = Cesium.Color.fromCssColorString("#0b1218");
    const white = Cesium.Color.fromCssColorString("#f1f5f9");
    for (const key of KEYS) drawLayer(key, cell, outline, white);
    cullNow();
    if (v.scene.requestRender) v.scene.requestRender();
  }

  const lastCam = { x: 0, y: 0, z: 0 };
  function cullNow() {
    const v = viewer();
    if (!v) return;
    const Cesium = root.Cesium;
    const flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
    const occ = cullNow.occ || (cullNow.occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
    occ.cameraPosition = v.camera.positionWC;
    for (const key of KEYS) {
      const p = S(key).prims;
      if (!p) continue;
      for (let i = 0, n = p.points.length; i < n; i += 1) { const q = p.points.get(i); q.show = flat || occ.isPointVisible(q.position); }
      for (let i = 0, n = p.labels.length; i < n; i += 1) { const q = p.labels.get(i); q.show = flat || occ.isPointVisible(q.position); }
    }
  }
  function onFrame() {
    let any = false;
    for (const key of KEYS) if (S(key).prims) any = true;
    if (!any) return;
    const v = viewer();
    if (!v) return;
    const c = v.camera.positionWC;
    if (c.x === lastCam.x && c.y === lastCam.y && c.z === lastCam.z && !clusterDirty) return;
    lastCam.x = c.x; lastCam.y = c.y; lastCam.z = c.z;
    cullNow();
  }
  function onMoveEnd() {
    let any = false;
    for (const key of KEYS) if (S(key).on && S(key).items) any = true;
    if (!any) return;
    if (clusterDirty || cellDeg() !== lastCell) draw();
  }

  function pick(position) {
    const v = viewer();
    if (!v) return null;
    const hits = v.scene.drillPick(position, 3, 10, 10) || [];
    for (const h of hits) {
      const id = h && h.id;
      if (id && id.no) return id;
    }
    return null;
  }

  function cardHtml(item) {
    const kind = (BYKEY[item.layer] && BYKEY[item.layer].name) || "NEWS & OSINT";
    const when = rel(item.published);
    let html = `<b>${esc(kind)}</b><div class="no-headline">${esc(item.headline || item.name)}</div>`;
    const snip = item.snippet || "";
    if (snip) html += `<p class="no-snippet">${esc(snip)}</p>`;
    html += `<span class="no-meta">${esc(item.source || "")}${when ? " · " + esc(when) : ""}</span>`;
    if (item.where) {
      html += `<br><span class="no-where">${esc(item.where)}</span>`;
    } else if (Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      html += `<br><span class="no-where">${item.lat.toFixed(2)}, ${item.lon.toFixed(2)}</span>`;
    }
    return html;
  }

  function hideOurCard(key) {
    if (key && openKey && openKey !== key) return;
    const body = document.getElementById("selected-body");
    if (!body || !body.querySelector(".no-headline")) return;
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    openKey = "";
  }

  function openItem(item, show) {
    const card = {
      newsosint: true,
      layer: item.layer,
      kind: (BYKEY[item.layer] && BYKEY[item.layer].name) || "NEWS & OSINT",
      name: item.headline,
      headline: item.headline,
      snippet: item.snippet,
      source: item.source,
      published: item.published,
      where: item.where || "",
      lat: item.lat,
      lon: item.lon,
    };
    openKey = item.layer || "";
    if (typeof show === "function") show(card);
    else if (typeof root.gsShowLive === "function") root.gsShowLive(card);
    else {
      const box = document.getElementById("selected");
      const body = document.getElementById("selected-body");
      if (!box) return;
      box.hidden = false;
      (body || box).innerHTML = cardHtml(card);
    }
    flyToItem(item);
  }

  function open(hit, show) {
    const v = viewer();
    if (hit.cluster) {
      if (!v) return;
      const h = v.camera.positionCartographic.height;
      const Cesium = root.Cesium;
      // One tap has to read as a zoom. h/3.2 from the world view barely moves.
      // The last step drops under the clustering cutoff so the next tap is one story.
      const next = h < 180000 ? 90000 : Math.max(100000, h / 4.5);
      goTo(Cesium.Cartesian3.fromDegrees(hit.lon, hit.lat, next), 0.9);
      return;
    }
    openItem(hit.item, show);
  }

  function clearAll() { for (const k of KEYS) if (S(k).on) setActive(k, false); }

  function init(options) {
    ctx = options;
    buildRail();
    const v = viewer();
    if (v && v.scene) {
      v.scene.preRender.addEventListener(onFrame);
      v.camera.moveEnd.addEventListener(onMoveEnd);
    }
    for (const k of KEYS) if (S(k).on && !S(k).items) load(k, S(k).token);
    render();
  }

  if (document.getElementById("group-news-osint")) buildRail();
  else document.addEventListener("DOMContentLoaded", buildRail);

  root.GsaNewsOsint = {
    KEYS, LAYERS, init, setActive, pick, open, cardHtml, clearAll, render, pickerHtml,
    isOn: (k) => Boolean(st[k] && st[k].on),
    state: st,
    redraw: () => { clusterDirty = true; draw(); },
  };
})(window);
