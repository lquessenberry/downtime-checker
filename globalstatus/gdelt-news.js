/* Global Status · NEWS category: LIVE GLOBAL NEWS (GDELT).
 *
 * Physical-violence news events from the last 24 h, from the GDELT Project's
 * 15-minute event files. Our server (/api/gdelt-news, gdelt-news.php) fetches,
 * filters, merges and caches them, so browsers never contact GDELT. On by
 * default when the page opens; the switch turns it off and on like any other
 * layer (no layer switch is remembered between visits). Pins are colored by
 * severity (amber to red) and fade as they age, group into clusters when zoomed
 * out, and refresh every 15 minutes. A pin opens the shared info card with the
 * headline, outlet, place, time, event type and outlet count. Cards are plain
 * text: no links. Locations are computer-derived by GDELT and can be wrong.
 */
(function (root) {
  "use strict";
  const KEY = "gdeltnews";
  const REFRESH_MS = 15 * 60 * 1000;
  const DAY = 24 * 3600;
  const SEV_COLOR = { 1: "#fbbf24", 2: "#f97316", 3: "#ef4444" };
  const SEV_LABEL = { 1: "Lower", 2: "Medium", 3: "High" };
  const CREDIT = "News events from the GDELT Project. Locations are computer-derived from news reports and can be wrong.";

  let ctx = null;
  let on = false;
  let items = [];
  let byId = new Map();
  let loading = false;
  let error = "";
  let loadedAt = 0;
  let points = null;
  let labels = null;
  let lastCell = null;
  let dirty = true;
  let attached = false;
  let pendingOpen = null;
  const listeners = [];

  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function C() { return root.Cesium; }
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(/(https?:\/\/|www\.)\S*/gi, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function now() { return Math.floor(Date.now() / 1000); }

  function ago(t) {
    const s = Math.max(0, now() - t);
    if (s < 90) return "just now";
    const m = Math.round(s / 60);
    if (m < 60) return m + " min ago";
    const h = Math.floor(m / 60);
    const r = m % 60;
    return h + " h" + (r ? " " + r + " min" : "") + " ago";
  }

  // ------------------------------------------------------------ sidebar + picker
  function railHtml() {
    return '<button type="button" class="layer gn-rail-layer" data-gn-toggle="1" aria-pressed="false" title="Physical violence news events from the last 24 hours, from the GDELT Project">' +
      '<span class="layer-name"><span class="swatch" style="background:#f97316"></span> LIVE GLOBAL NEWS</span>' +
      '<span class="layer-meta"><em data-gn-count>—</em><span class="switch" aria-hidden="true"></span></span></button>' +
      '<p class="sw-note gn-note" data-gn-note hidden></p>';
  }
  function pickerHtml() {
    return '<button type="button" class="welcome-xl gn-layer" data-welcome-gn="1" aria-pressed="false" title="Physical violence news events from the last 24 hours, from the GDELT Project">' +
      '<span class="welcome-layer-name">LIVE GLOBAL NEWS</span><em class="welcome-xl-count" data-gn-count>—</em>' +
      '<span class="switch" aria-hidden="true"></span></button>' +
      '<p class="gsr-note gn-pnote" data-gn-ui>Physical violence reported in the news over the last 24 hours, placed on the map by the GDELT Project. Pins fade as they age. Tap a pin for the headline.</p>' +
      '<p class="layer-credit gn-credit">' + esc(CREDIT) + '</p>';
  }
  function buildRail() {
    const g = document.getElementById("group-news");
    if (g && !g.querySelector("[data-gn-toggle]")) g.insertAdjacentHTML("beforeend", railHtml());
    const rail = document.querySelector(".rail .live-overlays") || document.querySelector(".rail");
    if (rail && !rail.dataset.gnBound) {
      rail.dataset.gnBound = "1";
      rail.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-gn-toggle]");
        if (!b) return;
        ev.preventDefault();
        setActive(!on);
      });
    }
    render();
  }

  function render() {
    let label = "—";
    if (on) label = error && !items.length ? "ERR" : loading && !items.length ? "…" : String(live().length);
    for (const b of document.querySelectorAll("[data-welcome-gn], [data-gn-toggle]")) {
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    for (const c of document.querySelectorAll("[data-gn-count]")) if (c.textContent !== label) c.textContent = label;
    for (const n of document.querySelectorAll("[data-gn-note]")) {
      if (!on) { n.hidden = true; continue; }
      n.textContent = error ? error : CREDIT;
      n.hidden = false;
    }
    const head = document.querySelector("#group-news .layer-group-count");
    if (head) head.textContent = on ? "1" : "";
  }

  // ------------------------------------------------------------ data
  function live() {
    const cut = now() - DAY;
    return items.filter((it) => it.t >= cut);
  }
  function load(force) {
    if (loading) return Promise.resolve(items);
    if (!force && loadedAt && Date.now() - loadedAt < REFRESH_MS) return Promise.resolve(items);
    loading = true;
    render();
    return fetch("/api/gdelt-news", { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((j) => {
        const list = Array.isArray(j.items) ? j.items : [];
        items = list.filter((it) => Number.isFinite(it.lat) && Number.isFinite(it.lon) && it.h);
        byId = new Map(items.map((it) => [String(it.id), it]));
        loadedAt = Date.now();
        error = "";
        loading = false;
        dirty = true;
        draw();
        render();
        for (const fn of listeners) { try { fn(items); } catch (e) { /* ignore */ } }
        if (pendingOpen) { const id = pendingOpen; pendingOpen = null; const it = byId.get(String(id)); if (it) openItem(it, true); }
        return items;
      })
      .catch(() => {
        loading = false;
        error = "News did not load. Trying again soon.";
        render();
        return items;
      });
  }

  // ------------------------------------------------------------ drawing
  function ensurePrims() {
    const v = viewer();
    if (!v || points) return;
    const Cesium = C();
    points = v.scene.primitives.add(new Cesium.PointPrimitiveCollection());
    labels = v.scene.primitives.add(new Cesium.LabelCollection());
  }
  function alphaFor(t) {
    const age = Math.max(0, now() - t) / DAY; // 0 new .. 1 a day old
    return Math.max(0.3, 1 - 0.7 * Math.min(1, age));
  }
  // News pins group into clusters while the camera is higher than 120 km, and
  // split into single pins closer in. Other layers keep their own setting.
  const UNCLUSTER_M = 120000;
  const CLUSTER_PX = 64;
  function cellSize(v) {
    if (!v) return 0;
    const h = v.camera.positionCartographic.height;
    if (h < UNCLUSTER_M) return 0;
    const canvas = v.scene.canvas;
    const px = Math.max(240, Math.min(canvas.clientWidth || 800, canvas.clientHeight || 800));
    const deg = (CLUSTER_PX * h * 1.15) / px / 111000;
    return Math.pow(2, Math.round(Math.log2(Math.max(0.05, Math.min(deg, 32)))));
  }
  function draw() {
    const v = viewer();
    if (!v) return;
    ensurePrims();
    if (!points) return;
    const Cesium = C();
    lastCell = cellSize(v);
    dirty = false;
    points.removeAll();
    labels.removeAll();
    if (!on) { if (v.scene.requestRender) v.scene.requestRender(); return; }
    let list = live();
    if (root.GsaNearby && typeof root.GsaNearby.keepsPin === "function") list = list.filter((it) => root.GsaNearby.keepsPin(KEY, it.lat, it.lon));
    const outline = Cesium.Color.fromCssColorString("#0b1218");
    const white = Cesium.Color.fromCssColorString("#f1f5f9");
    const groups = root.GsaCluster.group(list, lastCell);
    for (const g of groups) {
      if (g.n === 1) {
        const it = g.first;
        const a = alphaFor(it.t);
        const col = Cesium.Color.fromCssColorString(SEV_COLOR[it.s] || SEV_COLOR[1]).withAlpha(a);
        points.add({
          position: Cesium.Cartesian3.fromDegrees(it.lon, it.lat, 0), color: col, pixelSize: it.s === 3 ? 11 : 9,
          outlineColor: outline.withAlpha(a), outlineWidth: 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY, id: { gn: true, item: it },
        });
        continue;
      }
      let sev = 1;
      let newest = 0;
      for (const m of g.members) { if (m.s > sev) sev = m.s; if (m.t > newest) newest = m.t; }
      const pos = Cesium.Cartesian3.fromDegrees(g.cx, g.cy, 0);
      const size = Math.min(34, 15 + Math.log10(g.n) * 7);
      const id = root.GsaCluster.tag(g, { gn: true });
      points.add({
        position: pos, color: Cesium.Color.fromCssColorString(SEV_COLOR[sev]).withAlpha(Math.max(0.55, alphaFor(newest)) * 0.9), pixelSize: size,
        outlineColor: outline, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
      });
      labels.add({
        position: pos,
        text: g.n >= 1000 ? (g.n / 1000).toFixed(1) + "k" : String(g.n),
        font: "600 11px ui-monospace, SFMono-Regular, Menlo, monospace",
        fillColor: Cesium.Color.fromCssColorString("#0b1218"),
        outlineColor: white, outlineWidth: 0, style: Cesium.LabelStyle.FILL,
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
      });
    }
    cull();
    if (v.scene.requestRender) v.scene.requestRender();
  }

  const liftTmp = {};
  function cull() {
    const v = viewer();
    if (!v || !points) return;
    const Cesium = C();
    const flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
    const occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84, Cesium.Ellipsoid.WGS84);
    occ.cameraPosition = v.camera.positionWC;
    const test = (p) => {
      if (flat) return true;
      const len = Cesium.Cartesian3.magnitude(p);
      return occ.isPointVisible(Cesium.Cartesian3.multiplyByScalar(p, 1 + 4000 / (len || 6378137), liftTmp.v || (liftTmp.v = new Cesium.Cartesian3())));
    };
    for (let i = 0; i < points.length; i += 1) { const q = points.get(i); q.show = test(q.position); }
    for (let i = 0; i < labels.length; i += 1) { const q = labels.get(i); q.show = test(q.position); }
  }

  function xyz(c) { return { x: c.x, y: c.y, z: c.z }; }
  function attach() {
    const v = viewer();
    if (!v || attached) return;
    attached = true;
    let last = null;
    v.scene.preRender.addEventListener(() => {
      if (!points || !on) return;
      const c = v.camera.positionWC;
      if (last && last.x === c.x && last.y === c.y && last.z === c.z) return;
      last = xyz(c);
      cull();
    });
    v.camera.moveEnd.addEventListener(() => {
      if (!on) return;
      if (dirty || cellSize(v) !== lastCell) draw();
    });
    root.addEventListener("gsa-scope-pins", () => { dirty = true; draw(); });
  }

  // ------------------------------------------------------------ picking + card
  function pick(position) {
    const v = viewer();
    if (!v || !points || !on) return null;
    const hits = v.scene.drillPick(position, 8, 10, 10) || [];
    const found = [];
    for (const h of hits) { const id = h && h.id; if (id && id.gn) found.push(id); }
    if (!found.length) return null;
    if (found[0].cluster) return found[0];
    const seen = new Set();
    const pins = found.filter((id) => id.item && !seen.has(id.item) && seen.add(id.item));
    if (pins.length > 1 && root.GsaCluster) {
      const members = pins.map((id) => id.item);
      return root.GsaCluster.tag({ n: members.length, cy: members[0].lat, cx: members[0].lon, members }, { gn: true });
    }
    return found[0];
  }

  function popupHtml(item) {
    const it = item.news;
    if (!it) return "";
    const col = SEV_COLOR[it.s] || SEV_COLOR[1];
    const place = it.p ? esc(it.p) + (it.a ? ' <span class="gn-approx">(approximate, country only)</span>' : "") : "";
    return "<br>" + [
      '<span class="gn-headline">' + esc(it.h) + '</span>',
      '<span class="gn-row"><b>OUTLET</b> ' + esc(it.on || it.o) + '</span>',
      place ? '<span class="gn-row"><b>PLACE</b> ' + place + '</span>' : "",
      '<span class="gn-row"><b>TIME</b> ' + esc(ago(it.t)) + '</span>',
      '<span class="gn-row"><b>EVENT</b> <span class="gn-sev" style="color:' + col + '">' + esc(it.e) + '</span> <span class="gn-tier" style="border-color:' + col + ';color:' + col + '">' + esc(SEV_LABEL[it.s] || "") + '</span></span>',
      it.n > 1 ? '<span class="gn-row"><b>OUTLETS</b> ' + it.n + ' outlets reported this</span>' : "",
      '<span class="gsx-card-credit gn-credit">' + esc(CREDIT) + '</span>',
    ].join("");
  }

  function open(hit, show) {
    if (!hit) return;
    if (hit.cluster) {
      if (root.GsaCluster && root.GsaCluster.activate) root.GsaCluster.activate(viewer(), hit);
      return;
    }
    const it = hit.item;
    if (!it) return;
    const card = { gdeltnews: true, layer: "gdeltnews", kind: "LIVE GLOBAL NEWS", name: "", lat: it.lat, lon: it.lon, news: it };
    if (typeof show === "function") show(card);
    else if (root.gsShowLive) root.gsShowLive(card);
  }

  function openItem(it, fly) {
    if (!it) return;
    if (!on) setActive(true);
    const v = viewer();
    const show = () => open({ item: it }, root.gsShowLive);
    if (fly && v) {
      const Cesium = C();
      const h = it.a ? 2500000 : 350000;
      v.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(it.lon, it.lat, h), duration: 1.8, complete: () => { dirty = true; draw(); show(); } });
    } else show();
  }

  // Ticker click: fly to the pin and open its card (turns the layer on if off).
  function showById(id) {
    const it = byId.get(String(id));
    if (it) { openItem(it, true); return true; }
    pendingOpen = id;
    load(true);
    return false;
  }

  function setActive(want) {
    on = Boolean(want);
    if (on) {
      attach();
      if (!items.length || Date.now() - loadedAt >= REFRESH_MS) load(false);
    } else {
      const box = document.getElementById("selected");
      if (box && !box.hidden && document.querySelector("#selected-body .gn-headline")) box.hidden = true;
    }
    dirty = true;
    draw();
    render();
  }

  function init(options) {
    ctx = options;
    buildRail();
    attach();
    // On by default every time the page opens.
    setActive(true);
    setInterval(() => { if (on) { load(true); dirty = true; draw(); } }, REFRESH_MS);
    setInterval(() => { if (on) { dirty = true; draw(); render(); } }, 5 * 60 * 1000);
  }

  // QA helper: screen position of a visible single news pin.
  function visiblePin() {
    const v = viewer();
    if (!v || !points) return null;
    const Cesium = C();
    const ST = Cesium.SceneTransforms;
    const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
    const rect = v.scene.canvas.getBoundingClientRect();
    for (let i = 0; i < points.length; i += 1) {
      const q = points.get(i);
      if (!q.show || !q.id || !q.id.gn || q.id.cluster || !q.id.item) continue;
      const w = toWin(v.scene, q.position);
      if (!w || w.x < 60 || w.y < 120 || w.x > rect.width - 60 || w.y > rect.height - 120) continue;
      return { x: rect.left + w.x, y: rect.top + w.y, id: q.id.item.id, h: q.id.item.h };
    }
    return null;
  }

  if (document.getElementById("group-news")) buildRail();
  else document.addEventListener("DOMContentLoaded", buildRail);

  root.GsaNews = {
    init, setActive, isOn: () => on, pickerHtml, load, items: () => items.slice(), live, pick, open, popupHtml, showById, draw,
    onUpdate: (fn) => { listeners.push(fn); if (items.length) fn(items); },
    visiblePin, viewer: () => viewer(), count: () => points ? points.length : 0,
  };
})(window);
