/* Global Status · WORLD CRYPTIDS (GS-212, Will, Dec 16 2026)
 *
 * One layer per Bigfoot-like creature around the world (Yeti, Yowie, Skunk Ape, ...)
 * plus FAMOUS BIGFOOT ENCOUNTERS. Static pins from cryptids-world.json: place, date and a
 * short story written for this site from the documented accounts, with a text source
 * credit. Each pin is the Bigfoot figure recoloured to that creature's typical colour
 * (cryptid-pins/<key>.png). Figures grow as the camera comes down and never shrink.
 * Cards open in the shared #selected card and contain no outbound link.
 */
(function (root) {
  "use strict";
  const V = "cr20261216a";
  const DATA = "/cryptids-world.json?v=" + V;
  const KEYS = ["crbigfoot", "crskunkape", "crfouke", "crgrassman", "crmomo", "crwoodbooger", "crurayuli",
    "cryeti", "cryeren", "crorangpendek", "crhibagon", "cralmas", "cralmasty", "crchuchunya", "crnguoirung",
    "crbarmanu", "crmandeburung", "crnittaewo", "cryowie", "crmaero", "crmapinguari", "crsisimite",
    "crgreyman", "cragogwe", "crnandibear"];
  const FIG_STOPS = [[1500, 48], [10000, 44], [50000, 36], [250000, 28], [1000000, 24], [6000000, 16.2]];
  const FIG_BASE = 18;
  // Each layer's pin extent [west, south, east, north] (written by the data generator).
  const BOUNDS = {"crskunkape":[-84.98,24.66,-80.4,30.2],"crfouke":[-93.9059,33.2,-93.8741,33.274],"crgrassman":[-82.24,39.58,-81.11,40.744],"crmomo":[-91.0657,39.443,-91.0343,39.464],"crwoodbooger":[-82.63,36.68,-82.24,36.944],"crurayuli":[-155.12,59.216,-151.76,59.56],"crbigfoot":[-123.67,41.256,-118.04,49.56],"cryeti":[77.3,26.72,88.93,32.41],"cryeren":[100.8,22.0,110.74,32.06],"crorangpendek":[101.36,-3.41,104.34,-2.26],"crhibagon":[133.06,35.06,133.06,35.06],"cralmas":[70.6,32.0,104.28,47.02],"cralmasty":[41.56,42.17,47.13,43.634],"crchuchunya":[69.02,61.0,130.0,64.0],"crnguoirung":[107.6,14.41,107.8,14.48],"crbarmanu":[71.3,35.6,71.79,35.85],"crmandeburung":[90.3,25.3,90.75,25.75],"crnittaewo":[81.6,6.65,81.76,6.66],"cryowie":[131.14,-37.89,153.35,-12.77],"crmaero":[174.0,-39.0,178.33,-35.6],"crmapinguari":[-73.5,-13.0,-49.1,-2.58],"crsisimite":[-89.03,16.15,-89.0,16.25],"crgreyman":[-3.6923,57.063,-3.6477,57.084],"cragogwe":[33.9,-18.0,36.5,-4.2],"crnandibear":[35.12,0.23,35.12,0.23]};
  let flyKeys = [];
  let flyTimer = 0;
  let initAt = 0;

  let ctx = null;
  let data = null;
  let loading = null;
  let lastShown = null;
  let cullAt = 0;
  let cullDirty = true;
  let scaleApplied = -1;
  const lastCam = { x: NaN, y: NaN, z: NaN, dx: NaN };
  const st = {};
  const collections = {};
  const meta = {};
  const bounds = {};
  for (const key of KEYS) st[key] = { on: false, ready: false, count: null, error: "" };

  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function shown(key) { return Boolean(st[key] && st[key].on) && !(root.gsProbeHidden && root.gsProbeHidden(key)); }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }

  function figHeightPx(h) {
    const S = FIG_STOPS;
    if (!(h > S[0][0])) return S[0][1];
    for (let i = 1; i < S.length; i += 1) {
      if (h <= S[i][0]) {
        const t = (Math.log(h) - Math.log(S[i - 1][0])) / (Math.log(S[i][0]) - Math.log(S[i - 1][0]));
        return S[i - 1][1] + (S[i][1] - S[i - 1][1]) * t;
      }
    }
    return S[S.length - 1][1];
  }
  function scaleNow() {
    const v = viewer();
    const h = v && v.camera && v.camera.positionCartographic ? v.camera.positionCartographic.height : 6e6;
    return figHeightPx(h) / FIG_BASE;
  }

  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    loading = fetch(DATA, { cache: "default" }).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then((body) => {
      data = body;
      for (const l of body.layers || []) meta[l.k] = l;
      for (const p of body.pins || []) {
        const b = bounds[p.k] || (bounds[p.k] = [180, 90, -180, -90]);
        b[0] = Math.min(b[0], p.lon); b[1] = Math.min(b[1], p.lat);
        b[2] = Math.max(b[2], p.lon); b[3] = Math.max(b[3], p.lat);
      }
      return body;
    }).catch((e) => { loading = null; throw e; });
    return loading;
  }

  function countText(key) {
    if (!shown(key)) return "—";
    if (st[key].count == null) return "…";
    return String(st[key].count);
  }
  function render(key) {
    if (ctx && ctx.setCount) ctx.setCount(key, countText(key));
    const note = document.querySelector('[data-cryptid-note="' + key + '"]');
    if (note) {
      note.hidden = !shown(key);
      if (shown(key)) {
        const m = meta[key];
        const bits = [];
        if (m) bits.push(esc(m.region) + " · " + st[key].count + (st[key].count === 1 ? " pin" : " pins") + ". Tap a figure for its story. Locations are approximate.");
        else if (st[key].error) bits.push('<span class="sw-err">' + esc(st[key].error) + "</span>");
        else bits.push("Loading…");
        note.innerHTML = bits.join(" ");
      }
    }
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
  }

  function ensure(key) {
    if (collections[key]) return collections[key];
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium || !data) return null;
    const coll = new Cesium.BillboardCollection({ blendOption: Cesium.BlendOption.TRANSLUCENT });
    coll.show = false;
    v.scene.primitives.add(coll);
    const sc = scaleNow();
    const m = meta[key] || {};
    for (const p of data.pins) {
      if (p.k !== key) continue;
      const item = {
        cryptid: true, layer: key, kind: m.kind || key, name: p.t,
        lat: p.lat, lon: p.lon, place: p.p, country: p.c, when: p.d, story: p.s, credit: p.src, precision: p.q,
      };
      coll.add({
        position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 0),
        image: "/cryptid-pins/" + key + ".png?v=" + V,
        width: 10,
        height: 18,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scale: sc,
        id: item,
      });
    }
    collections[key] = coll;
    st[key].count = coll.length;
    st[key].ready = true;
    return coll;
  }

  function hidePopup(key) {
    if (!lastShown || lastShown.layer !== key) return;
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    lastShown = null;
  }

  // Switching layers on flies to the region their pins cover (all of them together when
  // several are switched on at once, e.g. by the category switch).
  function flySoon(key) {
    const now = root.performance && root.performance.now ? root.performance.now() : Date.now();
    if (!ctx || !ctx.fly || now - initAt < 4000) return;
    flyKeys.push(key);
    clearTimeout(flyTimer);
    flyTimer = setTimeout(() => {
      const keys = flyKeys.filter((k) => shown(k));
      flyKeys = [];
      let r = null;
      for (const k of keys) {
        const o = overview(k);
        if (!o) continue;
        r = r ? [Math.min(r[0], o[0]), Math.min(r[1], o[1]), Math.max(r[2], o[2]), Math.max(r[3], o[3])] : o.slice();
      }
      if (!r) return;
      if (r[2] - r[0] > 200) r = [-168, -48, 150, 72];
      ctx.fly(r);
    }, 250);
  }

  function setActive(key, on) {
    if (!st[key]) return;
    const wasOn = st[key].on;
    st[key].on = Boolean(on);
    if (st[key].on && !wasOn) flySoon(key);
    if (!st[key].on) {
      if (collections[key]) collections[key].show = false;
      hidePopup(key);
      render(key);
      return;
    }
    render(key);
    load().then(() => {
      if (!st[key].on) return;
      const coll = ensure(key);
      if (coll) coll.show = shown(key);
      scaleApplied = -1;
      cullDirty = true;
      render(key);
    }).catch((e) => {
      st[key].error = (e && e.message ? e.message : String(e)) + ". Switch it off and on to try again.";
      render(key);
    });
  }

  function popupHtml(item, opts) {
    if (!(opts && opts.list)) lastShown = item;
    const where = [item.place, item.country].filter(Boolean).join(", ");
    let html = '<span class="cr-card" data-cryptid-card="' + esc(item.layer) + '">';
    if (where) html += '<span class="cr-where">' + esc(where) + "</span>";
    if (item.when) html += '<span class="cr-when">' + esc(item.when) + "</span>";
    if (item.story) html += '<span class="cr-story">' + esc(item.story) + "</span>";
    if (item.credit) html += '<span class="cr-src">Source: ' + esc(item.credit) + "</span>";
    if (item.precision) html += '<span class="cr-prec">' + esc(item.precision) + "</span>";
    return html + "</span>";
  }

  function pick(position) {
    const v = viewer();
    if (!v || !KEYS.some((key) => shown(key))) return null;
    if (root.GsaBoard && root.GsaBoard.hit && root.GsaBoard.hit(position)) return null;
    const hits = v.scene.drillPick(position, 8, 11, 11) || [];
    if (hits.some((h) => h && h.id && h.id._ngb)) return null;
    for (const picked of hits) {
      const item = picked && picked.id;
      if (item && item.cryptid && shown(item.layer)) return item;
    }
    return null;
  }

  // Region the layer's pins cover, for the fly-to when it is switched on.
  function overview(key) {
    const b = BOUNDS[key] || bounds[key];
    if (!b) return null;
    const padX = Math.max(6, (b[2] - b[0]) * 0.25);
    const padY = Math.max(4, (b[3] - b[1]) * 0.25);
    return [Math.max(-180, b[0] - padX), Math.max(-85, b[1] - padY), Math.min(180, b[2] + padX), Math.min(85, b[3] + padY)];
  }

  function frame() {
    const v = viewer();
    if (!v) return;
    const colls = KEYS.map((key) => (shown(key) ? collections[key] : null)).filter(Boolean);
    if (!colls.length) return;
    const sc = scaleNow();
    if (Math.abs(sc - scaleApplied) >= 0.002) {
      scaleApplied = sc;
      for (const key of KEYS) {
        const coll = collections[key];
        if (!coll) continue;
        for (let i = 0, n = coll.length; i < n; i += 1) coll.get(i).scale = sc;
      }
    }
    const Cesium = root.Cesium;
    const cam = v.camera.positionWC;
    const dir = v.camera.directionWC;
    const moved = cam.x !== lastCam.x || cam.y !== lastCam.y || cam.z !== lastCam.z || dir.x !== lastCam.dx;
    if (!moved && !cullDirty) return;
    const now = root.performance && root.performance.now ? root.performance.now() : Date.now();
    if (!cullDirty && now - cullAt < 120) return;
    cullAt = now;
    cullDirty = false;
    lastCam.x = cam.x; lastCam.y = cam.y; lastCam.z = cam.z; lastCam.dx = dir.x;
    const flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
    const occluder = frame.occluder || (frame.occluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
    occluder.cameraPosition = cam;
    for (const coll of colls) {
      for (let i = 0, n = coll.length; i < n; i += 1) {
        const b = coll.get(i);
        b.show = flat || occluder.isPointVisible(b.position);
      }
    }
  }

  // LAYERS list icons (Will, Dec 16 2026, 10:01 PM CT): every creature row shows the Bigfoot figure
  // in that creature's colour while the layer is off, and turns green while it is on.
  const ROW_SEL = ".rail [data-layer-toggle], #welcome [data-welcome-layer]";
  function decorateRows() {
    const rows = document.querySelectorAll(ROW_SEL);
    for (let i = 0; i < rows.length; i += 1) {
      const b = rows[i];
      const key = b.getAttribute("data-layer-toggle") || b.getAttribute("data-welcome-layer") || "";
      if (KEYS.indexOf(key) < 0 || b.querySelector(".cr-row-icon")) continue;
      const ic = document.createElement("span");
      ic.className = "cr-row-icon " + key;
      ic.setAttribute("aria-hidden", "true");
      const tile = b.querySelector(".bf-row-icon");
      if (tile) {
        // globalbigfootsightings.app picker: the figure sits inside the existing icon tile.
        tile.textContent = "";
        tile.classList.add("cr-tile");
        tile.appendChild(ic);
        continue;
      }
      const sw = b.querySelector(".swatch");
      if (sw) { sw.replaceWith(ic); continue; }
      const name = b.querySelector(".layer-name, .welcome-layer-name");
      if (name) name.insertBefore(ic, name.firstChild);
      else b.insertBefore(ic, b.firstChild);
    }
  }

  // globalstatus.app LAYERS list (Dec 21 2026): the BIGFOOT row gets the same footprint icon tile
  // that globalbigfootsightings.app shows (sites/bigfoot-board/board.js), slate while off and green
  // while on. Only where the row has no icon tile yet, so globalbigfootsightings.app is unchanged.
  const BF_FOOT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 21.5c-2.8 0-3.9-2.6-3.4-5.8.5-3.3 1.7-6.2 4.1-6.2 2.3 0 3 2.7 2.7 5.6-.3 3.4-.9 6.4-3.4 6.4z"/><circle cx="7.4" cy="6.8" r="1.3"/><circle cx="10.3" cy="5" r="1.4"/><circle cx="13.3" cy="5.7" r="1.2"/><circle cx="15.4" cy="7.8" r="1"/><circle cx="16.4" cy="10.4" r=".8"/></svg>';
  function decorateBigfootRow() {
    if (document.documentElement.classList.contains("site-flat-layers") || document.querySelector(".bf-row-icon:not(.gs-bf-tile)")) return;
    const rows = document.querySelectorAll('#welcome [data-welcome-layer="bigfoot"]');
    for (let i = 0; i < rows.length; i += 1) {
      const b = rows[i];
      if (b.querySelector(".bf-row-icon")) continue;
      const ic = document.createElement("span");
      ic.className = "welcome-icon bf-row-icon gs-bf-tile";
      ic.setAttribute("aria-hidden", "true");
      ic.innerHTML = BF_FOOT_SVG;
      b.insertBefore(ic, b.firstChild);
      b.classList.add("bf-has-icon");
    }
  }
  let decoQueued = false;
  function watchRows() {
    decorateRows();
    decorateBigfootRow();
    if (typeof MutationObserver !== "function") return;
    new MutationObserver(() => {
      if (decoQueued) return;
      decoQueued = true;
      (root.requestAnimationFrame || root.setTimeout)(() => { decoQueued = false; decorateRows(); decorateBigfootRow(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  // Draggable creature cards (GS-212): cesium.js re-places the shared #selected card on
  // every frame (placeUsPopCard -> clearUsPopAnchorStyle) and clears its inline
  // left/top/right/bottom unless it is the US population card. That wiped the position
  // drag-popups.js had just set, so the card never moved. While the card has been moved
  // by the visitor (gsa-dragged / gsa-dragging), put the dragged inline position back
  // whenever something clears it. Only runs on sites that load this file
  // (globalstatus.app and globalbigfootsightings.app).
  const DRAG_PROPS = ["position", "left", "top", "right", "bottom", "margin", "width", "transform"];
  let dragSnap = null;
  let dragSnapClass = "";
  function guardDraggedCard() {
    const box = document.getElementById("selected");
    if (!box || box._crDragGuard) return;
    box._crDragGuard = true;
    const dragged = () => box.classList.contains("gsa-dragged") || box.classList.contains("gsa-dragging");
    const check = () => {
      if (box.hidden || !dragged()) { dragSnap = null; dragSnapClass = ""; return; }
      const st = box.style;
      if (st.getPropertyValue("left") || st.getPropertyValue("top")) {
        dragSnap = DRAG_PROPS.map((n) => [n, st.getPropertyValue(n), st.getPropertyPriority(n)]);
        dragSnapClass = box.className;
        return;
      }
      // Content replaced (another pin opened): let the new card start in its normal spot.
      if (!dragSnap || box.className !== dragSnapClass) { dragSnap = null; return; }
      for (const [n, v, prio] of dragSnap) if (v) st.setProperty(n, v, prio);
    };
    new MutationObserver(check).observe(box, { attributes: true, attributeFilter: ["style", "class", "hidden"] });
    const body = document.getElementById("selected-body");
    if (body) new MutationObserver(check).observe(body, { childList: true, subtree: true, characterData: true });
  }

  function init(options) {
    ctx = options;
    guardDraggedCard();
    watchRows();
    initAt = root.performance && root.performance.now ? root.performance.now() : Date.now();
    const v = viewer();
    if (v && v.scene && v.scene.preRender) v.scene.preRender.addEventListener(frame);
    for (const key of KEYS) render(key);
  }

  root.GsaCryptids = {
    KEYS: KEYS, init: init, setActive: setActive, pick: pick, popupHtml: popupHtml, overview: overview, state: st, load: load,
    // For the browser checks: the viewer and one layer's figures.
    _viewer: () => viewer(), _coll: (key) => collections[key] || null,
  };
})(window);
