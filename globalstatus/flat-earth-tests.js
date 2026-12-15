/* Global Status: FLAT EARTH historical test layers on the Flat Earth disc.
 *
 * Lazy-loaded by flat-earth-boot.js with the other Flat Earth files. Nothing is drawn
 * until the user turns a test on in the FLAT EARTH layer category. Each test is a
 * flat-only layer (data-flat-only): turning it on from 3D, 2D or 2.5D switches to Flat
 * Earth first. One test runs at a time.
 *
 * A test puts pins at the real sites, optionally draws lines, sets the clock where the
 * date matters, and opens the shared test card: GLOBE MODEL / FLAT MODEL / OBSERVED,
 * in neutral wording. Pins, lines and labels are Cesium entities, so Cesium places them
 * through the active projection in 3D, 2D, flat and tilted flat, and they follow every
 * view change. Lines drawn as "flat straight" are sampled along the straight line on the
 * disc (spherical AEQD, R = 6378137, north pole in the centre) and stored as lon/lat.
 *
 * No simulator, orbit or casualty math is used or changed here.
 * Original code for this project.
 */
(function () {
  "use strict";
  var V = "20261215zz29";
  var C = window.Cesium;
  var R = 6378137;
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;

  // ---------------------------------------------------------------- disc geometry
  function aeqd(lon, lat) {
    var c = Math.PI / 2 - lat * D2R;
    return { x: R * c * Math.sin(lon * D2R), y: -R * c * Math.cos(lon * D2R) };
  }
  function aeqdInv(x, y) {
    var rho = Math.min(Math.PI * R, Math.sqrt(x * x + y * y));
    return { lon: Math.atan2(x, -y) * R2D, lat: (Math.PI / 2 - rho / R) * R2D };
  }
  // Straight-line distance on the disc between two places (flat AEQD distance), metres.
  function flatDistance(a, b) {
    var p = aeqd(a.lon, a.lat), q = aeqd(b.lon, b.lat);
    return Math.hypot(p.x - q.x, p.y - q.y);
  }
  // Points along the straight line on the disc from a to b, as lon/lat.
  function flatLine(a, b, n) {
    var p = aeqd(a.lon, a.lat), q = aeqd(b.lon, b.lat), out = [];
    n = n || 64;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      out.push(aeqdInv(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t));
    }
    return out;
  }
  // Great-circle (globe) distance, sphere of radius R, metres.
  function globeDistance(a, b) {
    var la1 = a.lat * D2R, la2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
    var h = Math.sin((la2 - la1) / 2) * Math.sin((la2 - la1) / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function fmtKm(m) { return (m / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " km"; }
  function fmtMi(m) { return (m / 1609.344).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " mi"; }
  function fmtDist(m) { return fmtKm(m) + " (" + fmtMi(m) + ")"; }
  function fmtDeg(d, n) { return d.toFixed(n == null ? 1 : n) + "\u00b0"; }
  function fmtLat(lat) { return Math.abs(lat).toFixed(2) + "\u00b0" + (lat >= 0 ? "N" : "S"); }


  // Frame the disc on a set of lon/lat points (flat or tilted). Keeps the current tilt.
  function focus(points, pad, opts) {
    var v = viewer();
    if (!v || !flatActive() || !points || !points.length) return;
    var cam = v.scene.camera, f = cam.frustum;
    if (!f || f.right === undefined) return;
    var xs = [], ys = [];
    points.forEach(function (p) { var q = aeqd(p.lon, p.lat); xs.push(q.x); ys.push(q.y); });
    var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs);
    var miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
    var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
    var canvas = v.scene.canvas;
    var w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    var aspect = w / h;
    var phone = w < 700;
    // Leave room for the card: right side on desktop, lower part on phones.
    var span = Math.max(maxx - minx, (maxy - miny) * aspect, 60000) * (pad || 1.8);
    var halfW = span / 2, halfH = halfW / aspect;
    var tilt = 0;
    try { tilt = window.GsaFlatEarth.tilt() || 0; } catch (e) { tilt = 0; }
    if (tilt > 0.5) window.GsaFlatEarth.setTilt(0);
    if (phone) cy -= halfH * (opts && opts.phoneShift != null ? opts.phoneShift : 0.58); else cx += halfW * 0.32;
    cam.position.x = cx;
    cam.position.y = cy;
    f.left = -halfW; f.right = halfW; f.bottom = -halfH; f.top = halfH;
    if (tilt > 0.5) window.GsaFlatEarth.setTilt(tilt);
    v.scene.requestRender();
  }

  // ---------------------------------------------------------------- state
  var TESTS = {};      // key -> definition
  var ORDER = [];
  var state = { minimized: false, active: null, bg: [], ds: null, card: null, viewer: null, heldClock: false, click: null, cleanups: [] };

  function flatActive() {
    try { return !!(window.GsaFlatEarth && window.GsaFlatEarth.isActive && window.GsaFlatEarth.isActive()); }
    catch (e) { return false; }
  }
  function viewer() {
    try { return window.GsaFlatEarth && window.GsaFlatEarth.viewer ? window.GsaFlatEarth.viewer() : null; }
    catch (e) { return null; }
  }

  function ensureCss() {
    if (document.getElementById("gsa-fe-tests-css")) return;
    var link = document.createElement("link");
    link.id = "gsa-fe-tests-css";
    link.rel = "stylesheet";
    link.href = "/flat-earth-tests.css?v=" + V;
    document.head.appendChild(link);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------------------------------------------------------------- drawing helpers
  function dataSource() {
    var v = viewer();
    if (!v) return null;
    // dataSources.add resolves on a later frame, so do not test contains() here:
    // reuse the one source for the life of the page.
    if (state.ds && state.dsViewer === v) return state.ds;
    state.ds = new C.CustomDataSource("flat-earth-tests");
    state.dsViewer = v;
    v.dataSources.add(state.ds);
    return state.ds;
  }
  function clearDrawing() {
    var v = viewer();
    if (state.ds) state.ds.entities.removeAll();
    if (!v) return;
    // entities.removeAll() can leave removed label glyphs drawn in the tilted view
    // (seen on phones: a Bedford label stayed on the disc during the next test).
    // Drop the whole data source so its label collection is destroyed; the next
    // drawing creates a fresh one.
    for (var i = v.dataSources.length - 1; i >= 0; i--) {
      var ds = v.dataSources.get(i);
      if (ds && ds.name === "flat-earth-tests") v.dataSources.remove(ds, true);
    }
    state.ds = null;
    state.dsViewer = null;
  }
  // A round marker with a circular arrow, for rotation direction. ccw = true draws
  // counter-clockwise. Text is drawn by the canvas, no external image.
  var arrowCache = {};
  function arrowImage(kind, color) {
    var key = kind + color;
    if (arrowCache[key]) return arrowCache[key];
    var size = 44, c = document.createElement("canvas");
    c.width = size; c.height = size;
    var g = c.getContext("2d"), m = size / 2, r = 15;
    g.beginPath(); g.arc(m, m, m - 2, 0, Math.PI * 2);
    g.fillStyle = "rgba(11,18,24,0.85)"; g.fill();
    g.lineWidth = 2; g.strokeStyle = color; g.stroke();
    var ccw = kind === "ccw";
    var start = ccw ? Math.PI * 0.75 : Math.PI * 0.25;
    var end = ccw ? Math.PI * 0.75 + Math.PI * 1.5 : Math.PI * 0.25 - Math.PI * 1.5;
    g.beginPath(); g.arc(m, m, r, start, end, ccw);
    g.lineWidth = 3; g.strokeStyle = color; g.stroke();
    // arrow head at the end of the arc, tangent to it
    var ex = m + r * Math.cos(end), ey = m + r * Math.sin(end);
    var dir = end + (ccw ? -Math.PI / 2 : Math.PI / 2);
    g.save(); g.translate(ex, ey); g.rotate(dir);
    g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -5); g.lineTo(-4, 5); g.closePath();
    g.fillStyle = color; g.fill(); g.restore();
    arrowCache[key] = c.toDataURL();
    return arrowCache[key];
  }

  var COLORS = {
    pin: "#ffd166", pin2: "#7fd3ff", line: "#ffd166", flatLine: "#c792ea", globeLine: "#7fd3ff", mid: "#ff8a65"
  };
  var draw = {
    pin: function (lon, lat, text, opts) {
      var ds = dataSource(); if (!ds) return null;
      opts = opts || {};
      return ds.entities.add({
        position: C.Cartesian3.fromDegrees(lon, lat, 0),
        point: {
          pixelSize: opts.size || 11,
          color: C.Color.fromCssColorString(opts.color || COLORS.pin),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        billboard: opts.text ? {
          image: arrowImage(opts.text, opts.color || COLORS.pin),
          verticalOrigin: C.VerticalOrigin.CENTER,
          pixelOffset: new C.Cartesian2(opts.bx != null ? opts.bx : (opts.dx || 0), opts.by != null ? opts.by : (opts.dy == null ? 0 : (opts.below ? opts.dy - 22 : opts.dy + 22))),
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        } : undefined,
        label: text ? {
          text: text,
          font: "12px 'IBM Plex Mono', monospace",
          fillColor: C.Color.fromCssColorString("#f2f7f8"),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(opts.dx || 0, opts.dy == null ? -16 : opts.dy),
          verticalOrigin: opts.below ? C.VerticalOrigin.TOP : C.VerticalOrigin.BOTTOM,
          horizontalOrigin: opts.left ? C.HorizontalOrigin.RIGHT : (opts.right ? C.HorizontalOrigin.LEFT : C.HorizontalOrigin.CENTER),
          showBackground: !!opts.text,
          backgroundColor: C.Color.fromCssColorString("#0b1218").withAlpha(0.75),
          backgroundPadding: new C.Cartesian2(5, 3),
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        } : undefined
      });
    },
    // Great-circle line between lon/lat points (the globe path).
    globeLine: function (pts, color, width, dashed) {
      var ds = dataSource(); if (!ds) return null;
      return ds.entities.add({
        polyline: {
          positions: pts.map(function (p) { return C.Cartesian3.fromDegrees(p.lon, p.lat, 0); }),
          width: width || 2.5,
          arcType: C.ArcType.GEODESIC,
          clampToGround: false,
          material: dashed
            ? new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString(color || COLORS.globeLine), dashLength: 12 })
            : C.Color.fromCssColorString(color || COLORS.globeLine)
        }
      });
    },
    // Straight line on the disc between two places, stored as dense lon/lat samples.
    flatLine: function (a, b, color, width, dashed) {
      var ds = dataSource(); if (!ds) return null;
      var pts = flatLine(a, b, 96);
      return ds.entities.add({
        polyline: {
          positions: pts.map(function (p) { return C.Cartesian3.fromDegrees(p.lon, p.lat, 0); }),
          width: width || 2.5,
          arcType: C.ArcType.GEODESIC,
          material: dashed === false
            ? C.Color.fromCssColorString(color || COLORS.flatLine)
            : new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString(color || COLORS.flatLine), dashLength: 12 })
        }
      });
    },
    // A parallel of latitude as a ring on the disc.
    parallel: function (lat, color, width) {
      var ds = dataSource(); if (!ds) return null;
      var pts = [];
      for (var lon = -180; lon <= 180; lon += 2) pts.push(C.Cartesian3.fromDegrees(lon, lat, 0));
      return ds.entities.add({
        polyline: { positions: pts, width: width || 1.5, arcType: C.ArcType.GEODESIC,
          material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString(color || COLORS.pin2), dashLength: 10 }) }
      });
    }
  };

  // ---------------------------------------------------------------- clock
  function setClock(date, unlessSeasons) {
    var v = viewer();
    if (!v || !date) return;
    var S = window.GsaFlatEarthSeasons;
    if (unlessSeasons && S && S.isEnabled && S.isEnabled()) return;
    try { v.clock.currentTime = C.JulianDate.fromDate(date); v.clock.shouldAnimate = false; state.heldClock = true; } catch (e) { /* viewer gone */ }
  }
  function releaseClock() {
    if (!state.heldClock) return;
    state.heldClock = false;
    var v = viewer();
    if (v) { try { v.clock.currentTime = C.JulianDate.now(); } catch (e) { /* viewer gone */ } }
  }

  // ---------------------------------------------------------------- shared test card
  function buildCard() {
    if (state.card) return state.card;
    ensureCss();
    var host = document.querySelector(".stage") || document.body;
    var card = el("section", "gs-fet");
    card.id = "gsa-fe-test-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Flat Earth test");
    var head = el("div", "gs-fet-head");
    var title = el("h2", "gs-fet-title");
    var close = el("button", "gs-fet-close", "\u00d7");
    close.type = "button";
    close.setAttribute("aria-label", "Close test");
    close.title = "Close test";
    close.addEventListener("click", function () {
      var k = state.active;
      // Gleason 1892 and the 1943 Air Map: X only closes the card. The overlay and its
      // toggle stay on; only switching the toggle off removes the overlay.
      if (k === "fe-gleason" || k === "fe-airmap") { card.hidden = true; return; }
      if (k && window.GsaFlatLayers && window.GsaFlatLayers.turnedOff) window.GsaFlatLayers.turnedOff(k);
      stopTest();
    });
    // Minimize (Will, Dec 15 2026): collapse the card to its one-line title bar. The
    // test, its drawing and its controls keep their state. Tapping the bar expands it.
    var min = el("button", "gs-fet-close gs-fet-min", "\u2013");
    min.type = "button";
    min.setAttribute("aria-label", "Minimize test card");
    min.title = "Minimize: keep the test on and show a small bar";
    min.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setMinimized(true);
    });
    head.addEventListener("click", function (ev) {
      if (!state.minimized) return;
      if (ev.target.closest && ev.target.closest(".gs-fet-close")) return;
      setMinimized(false);
    });
    head.appendChild(title);
    head.appendChild(min);
    head.appendChild(close);
    var sub = el("p", "gs-fet-sub");
    var controls = el("div", "gs-fet-controls");
    var table = el("div", "gs-fet-rows");
    var note = el("p", "gs-fet-src");
    card.appendChild(head);
    card.appendChild(sub);
    card.appendChild(controls);
    card.appendChild(table);
    card.appendChild(note);
    host.appendChild(card);
    state.card = { root: card, title: title, sub: sub, controls: controls, rows: table, src: note };
    return state.card;
  }
  function setMinimized(on) {
    state.minimized = !!on;
    if (!state.card) return;
    var card = state.card.root;
    card.classList.toggle("is-min", state.minimized);
    card.setAttribute("aria-expanded", state.minimized ? "false" : "true");
    if (state.minimized) { card.title = "Tap to expand"; card.setAttribute("role", "button"); }
    else { card.removeAttribute("title"); card.setAttribute("role", "dialog"); }
  }

  // rows: [{ label, globe, flat, observed }] or a single comparison with three columns.
  function renderCard(spec) {
    var c = buildCard();
    c.title.textContent = spec.title || "";
    c.sub.textContent = spec.sub || "";
    c.sub.hidden = !spec.sub;
    c.rows.textContent = "";
    var head = el("div", "gs-fet-row gs-fet-row-head");
    ["", "GLOBE MODEL", "FLAT MODEL", spec.observedHead || "OBSERVED"].forEach(function (t) { head.appendChild(el("span", "", t)); });
    c.rows.appendChild(head);
    (spec.rows || []).forEach(function (r) {
      var row = el("div", "gs-fet-row");
      row.appendChild(el("span", "gs-fet-label", r.label || ""));
      row.appendChild(el("span", "gs-fet-globe", r.globe == null ? "\u2014" : r.globe));
      row.appendChild(el("span", "gs-fet-flat", r.flat == null ? "\u2014" : r.flat));
      row.appendChild(el("span", "gs-fet-obs", r.observed == null ? "\u2014" : r.observed));
      c.rows.appendChild(row);
    });
    c.src.textContent = spec.sources ? "Sources: " + spec.sources : "";
    c.root.hidden = false;
  }
  function controls() { return buildCard().controls; }
  function clearControls() { var c = buildCard().controls; c.textContent = ""; c.hidden = true; }
  function addSlider(opts) {
    var c = controls(); c.hidden = false;
    var wrap = el("label", "gs-fet-slider");
    var lab = el("span", "gs-fet-slider-label", opts.label);
    var input = document.createElement("input");
    input.type = "range";
    input.min = String(opts.min); input.max = String(opts.max); input.step = String(opts.step || 1);
    input.value = String(opts.value);
    var out = el("output", "gs-fet-slider-value", opts.format ? opts.format(Number(opts.value)) : String(opts.value));
    input.addEventListener("input", function () {
      var v = Number(input.value);
      out.textContent = opts.format ? opts.format(v) : String(v);
      opts.onInput(v);
    });
    wrap.appendChild(lab); wrap.appendChild(input); wrap.appendChild(out);
    c.appendChild(wrap);
    return input;
  }
  function addButtons(items) {
    var c = controls(); c.hidden = false;
    var wrap = el("div", "gs-fet-btns");
    var btns = items.map(function (it) {
      var b = el("button", "gs-fet-btn", it.label);
      b.type = "button";
      b.setAttribute("aria-pressed", it.on ? "true" : "false");
      b.classList.toggle("is-on", !!it.on);
      b.addEventListener("click", function () { it.onClick(b); });
      wrap.appendChild(b);
      return b;
    });
    c.appendChild(wrap);
    return btns;
  }
  function addText(text) {
    var c = controls(); c.hidden = false;
    var p = el("p", "gs-fet-hint", text);
    c.appendChild(p);
    return p;
  }

  // ---------------------------------------------------------------- map taps (for tests that pick a spot)
  function onTap(fn) {
    var v = viewer();
    if (!v || state.click) return;
    var h = new C.ScreenSpaceEventHandler(v.scene.canvas);
    h.setInputAction(function (mv) {
      if (!flatActive() || !window.GsaFlatEarth.lonLatAt) return;
      var ll = window.GsaFlatEarth.lonLatAt(mv.position);
      if (ll) fn(ll);
    }, C.ScreenSpaceEventType.LEFT_CLICK);
    state.click = h;
  }
  function offTap() {
    if (state.click) { try { state.click.destroy(); } catch (e) { /* gone */ } state.click = null; }
  }

  // ---------------------------------------------------------------- run / stop
  function layerOn(key) {
    var b = document.querySelector('[data-layer-toggle="' + key + '"]');
    return !!(b && b.getAttribute("aria-pressed") === "true");
  }
  // Gleason 1892 and the 1943 Air Map are map overlays: another Flat Earth test can be
  // turned on while one is showing, and the overlay stays until its own toggle is off.
  var OVERLAYS = { "fe-gleason": true, "fe-airmap": true };
  function isOverlay(k) { return !!(k && OVERLAYS[k]); }
  function overlayOn(k) { return state.active === k || state.bg.indexOf(k) >= 0; }
  function startTest(key) {
    var T = TESTS[key];
    if (!T || !flatActive()) return;
    if (state.active === key) return;
    if (state.bg.indexOf(key) >= 0) {
      // The kept overlay is turned on again: it takes the card back.
      state.bg.splice(state.bg.indexOf(key), 1);
    }
    if (state.active) {
      var prev = state.active;
      if (isOverlay(prev) && !isOverlay(key) && layerOn(prev)) {
        // Keep the overlay on the disc; only its card gives way to the new test.
        state.active = null;
        offTap();
        state.bg.push(prev);
        prev = null;
      } else {
        stopTest();
      }
      if (isOverlay(key)) {
        // One map overlay at a time: the other overlay goes off.
        state.bg.slice().forEach(function (k) {
          state.bg.splice(state.bg.indexOf(k), 1);
          try { if (TESTS[k] && TESTS[k].stop) TESTS[k].stop(api); } catch (e) { /* ignore */ }
          if (layerOn(k) && window.GsaMap && window.GsaMap.setLayer) window.GsaMap.setLayer(k, false, { fly: false });
        });
      }
      if (prev && layerOn(prev) && window.GsaMap && window.GsaMap.setLayer) window.GsaMap.setLayer(prev, false, { fly: false });
    } else if (isOverlay(key)) {
      state.bg.slice().forEach(function (k) {
        state.bg.splice(state.bg.indexOf(k), 1);
        try { if (TESTS[k] && TESTS[k].stop) TESTS[k].stop(api); } catch (e) { /* ignore */ }
        if (layerOn(k) && window.GsaMap && window.GsaMap.setLayer) window.GsaMap.setLayer(k, false, { fly: false });
      });
    }
    // Seasons keeps its own panel and clock; a test replaces it so the two panels
    // and clocks do not overlap.
    if (!T.keepSeasons && layerOn("seasons") && window.GsaMap && window.GsaMap.setLayer) window.GsaMap.setLayer("seasons", false, { fly: false });
    state.viewer = viewer();
    state.active = key;
    setMinimized(false); // a newly turned-on test opens with the full card
    ensureCss();
    clearControls();
    try { T.start(api); } catch (e) { console.warn("Flat Earth test", key, e); }
  }
  function stopTest() {
    var key = state.active;
    if (!key) return;
    state.active = null;
    var T = TESTS[key];
    try { if (T && T.stop) T.stop(api); } catch (e) { /* ignore */ }
    offTap();
    clearDrawing();
    releaseClock();
    if (state.card) state.card.root.hidden = true;
  }

  function register(key, def) {
    TESTS[key] = def;
    ORDER.push(key);
    if (window.GsaFlatLayers && window.GsaFlatLayers.register) {
      window.GsaFlatLayers.register(key, {
        on: function () { startTest(key); },
        off: function () {
          if (state.active === key) stopTest();
          var bi = state.bg.indexOf(key);
          if (bi >= 0) { // a kept overlay switched off: remove it, leave the active test alone
            state.bg.splice(bi, 1);
            try { if (TESTS[key].stop) TESTS[key].stop(api); } catch (e) { /* ignore */ }
          }
        }
      });
    }
  }

  var api = {
    draw: draw, ds: dataSource, render: renderCard, slider: addSlider, buttons: addButtons, text: addText,
    clearControls: clearControls, setClock: setClock, onTap: onTap,
    redraw: function () { clearDrawing(); },
    focus: focus,
    // Whole disc in view, centred (used by the Gleason and 1943 Air Map overlays).
    frameDisc: function () {
      var v = viewer();
      if (!v || !flatActive()) return;
      try { if (window.FlatEarth && window.FlatEarth.frameDisc) window.FlatEarth.frameDisc(v); } catch (e) { /* optional */ }
      v.scene.requestRender();
    },
    geom: { aeqd: aeqd, aeqdInv: aeqdInv, flatDistance: flatDistance, globeDistance: globeDistance, flatLine: flatLine },
    fmt: { km: fmtKm, mi: fmtMi, dist: fmtDist, deg: fmtDeg, lat: fmtLat },
    colors: COLORS
  };

  window.GsaFlatEarthTests = {
    version: V,
    register: register,
    api: api,
    active: function () { return state.active; },
    // True while an overlay's toggle is on, even if another test has taken the card.
    overlayWanted: function (k) { return overlayOn(k) || layerOn(k); },
    kept: function () { return state.bg.slice(); },
    keys: function () { return ORDER.slice(); }
  };
})();
