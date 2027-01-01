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
  var V = "ng20261221v";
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
    // Dec 16, 2026 (Will): opening a layer must not move the map to make room for its card.
    // The card floats over the map and can be dragged, so the view stays centred on the points.
    var span = Math.max(maxx - minx, (maxy - miny) * aspect, 60000) * (pad || 1.8);
    var halfW = span / 2, halfH = halfW / aspect;
    var tilt = 0;
    try { tilt = window.GsaFlatEarth.tilt() || 0; } catch (e) { tilt = 0; }
    if (tilt > 0.5) window.GsaFlatEarth.setTilt(0);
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
    link.href = window.NGCardImage.asset("flat-earth-tests.css", V);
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

  // ---------------------------------------------------------------- year playback on a test card
  // Dec 21, 2026 (Will): 24-HOUR ANTARCTIC SUN and SUN AND MOON SPOTLIGHTS get their own
  // PLAY button, date slider and speed choice, so the year can run without turning on SEASONS.
  // The clock moves at the Seasons pace (1 day per second at speed 1). If SEASONS is on,
  // Seasons holds the clock, so the card drives the Seasons clock instead of fighting it.
  var year = { owner: null, playing: false, speed: 1, raf: null, lastTs: 0, viaSeasons: false, ui: null, dragging: false };
  var YEAR_DAY_MS = 86400000;
  function seasonsApi() { return window.GsaFlatEarthSeasons || null; }
  function seasonsOn() { var S = seasonsApi(); return !!(S && S.isEnabled && S.isEnabled()); }
  function seasonsPlaying() { var S = seasonsApi(); return !!(seasonsOn() && S.isPlaying && S.isPlaying()); }
  function yearClockDate() {
    var v = viewer();
    try { return C.JulianDate.toDate(v.clock.currentTime); } catch (e) { return new Date(); }
  }
  function yearDoy(d) {
    return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / YEAR_DAY_MS) + 1;
  }
  function yearSetClock(d) {
    var v = viewer();
    if (!v || !d) return;
    if (seasonsOn()) { var S = seasonsApi(); if (S.setDate) { try { S.setDate(d); } catch (e) { /* ignore */ } } return; }
    try { v.clock.currentTime = C.JulianDate.fromDate(d); v.clock.shouldAnimate = false; state.heldClock = true; } catch (e) { /* viewer gone */ }
    if (v.scene.requestRender) v.scene.requestRender();
  }
  function yearAdvance(days) {
    var d = yearClockDate();
    var y = d.getUTCFullYear();
    var start = Date.UTC(y, 0, 1), span = Date.UTC(y + 1, 0, 1) - start;
    var t = d.getTime() + days * YEAR_DAY_MS;
    t = start + (((t - start) % span) + span) % span;
    yearSetClock(new Date(t));
  }
  function yearIsPlaying() {
    if (!year.owner) return false;
    if (seasonsOn()) return seasonsPlaying();
    return year.playing;
  }
  function yearSyncUi() {
    var ui = year.ui;
    if (!ui) return;
    var playing = yearIsPlaying();
    ui.play.textContent = playing ? "\u275a\u275a PAUSE" : "\u25b6 PLAY";
    ui.play.setAttribute("aria-pressed", playing ? "true" : "false");
    ui.play.setAttribute("aria-label", playing ? "Pause the year playback" : "Play through the year");
    ui.play.classList.toggle("is-on", playing);
    var S = seasonsApi();
    var spd = seasonsOn() && S && S.getSpeed ? S.getSpeed() : year.speed;
    ui.speeds.forEach(function (b) {
      var on = Number(b.getAttribute("data-year-speed")) === spd;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (!year.dragging) {
      var d = yearClockDate();
      var doy = Math.min(365, yearDoy(d));
      if (ui.slider.value !== String(doy)) ui.slider.value = String(doy);
      ui.out.textContent = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).toUpperCase() + " " +
        String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    }
  }
  function yearTick(ts) {
    year.raf = null;
    if (!year.owner || state.active !== year.owner) { yearStop(); return; }
    if (seasonsOn()) {
      // Seasons took over the clock: stop our own advance and let Seasons run it.
      year.playing = false;
      year.lastTs = 0;
    } else if (year.playing) {
      if (!year.lastTs) year.lastTs = ts;
      var dt = Math.min(1, (ts - year.lastTs) / 1000);
      year.lastTs = ts;
      if (dt > 0) yearAdvance(year.speed * dt);
    }
    yearSyncUi();
    year.raf = requestAnimationFrame(yearTick);
  }
  function yearLoop() { if (year.raf == null) year.raf = requestAnimationFrame(yearTick); }
  function yearPlay() {
    if (!year.owner) return;
    var S = seasonsApi();
    if (seasonsOn()) {
      if (S && S.play) { try { S.play(); } catch (e) { /* ignore */ } }
      year.viaSeasons = true;
    } else {
      year.playing = true;
      year.lastTs = 0;
      state.heldClock = true;
    }
    yearLoop();
    yearSyncUi();
  }
  function yearPause() {
    year.playing = false;
    year.lastTs = 0;
    var S = seasonsApi();
    if (seasonsOn() && S && S.pause && seasonsPlaying()) { try { S.pause(); } catch (e) { /* ignore */ } }
    year.viaSeasons = false;
    yearSyncUi();
  }
  function yearStop() {
    if (year.raf != null) { try { cancelAnimationFrame(year.raf); } catch (e) { /* ignore */ } year.raf = null; }
    var S = seasonsApi();
    // Playback the card started on an already-on SEASONS layer stops with the card.
    if (year.viaSeasons && seasonsOn() && S && S.pause && seasonsPlaying()) { try { S.pause(); } catch (e) { /* ignore */ } }
    year.owner = null; year.playing = false; year.lastTs = 0; year.viaSeasons = false; year.ui = null; year.dragging = false;
  }
  function addYearControls(owner) {
    yearStop();
    year.owner = owner;
    var c = controls(); c.hidden = false;
    var row = el("div", "gs-fet-btns gs-fet-year-btns");
    var play = el("button", "gs-fet-btn gs-fet-year-play", "\u25b6 PLAY");
    play.type = "button";
    play.addEventListener("click", function () { if (yearIsPlaying()) yearPause(); else yearPlay(); });
    row.appendChild(play);
    var speeds = [1, 7, 30].map(function (n) {
      var b = el("button", "gs-fet-btn gs-fet-year-speed", n + "\u00d7");
      b.type = "button";
      b.setAttribute("data-year-speed", String(n));
      b.title = n + (n === 1 ? " day per second" : " days per second");
      b.setAttribute("aria-label", b.title);
      b.addEventListener("click", function () {
        year.speed = n;
        var S = seasonsApi();
        if (seasonsOn() && S && S.setSpeed) { try { S.setSpeed(n); } catch (e) { /* ignore */ } }
        yearSyncUi();
      });
      row.appendChild(b);
      return b;
    });
    c.appendChild(row);
    var wrap = el("label", "gs-fet-slider gs-fet-year-slider");
    wrap.appendChild(el("span", "gs-fet-slider-label", "DATE"));
    var slider = document.createElement("input");
    slider.type = "range"; slider.min = "1"; slider.max = "365"; slider.step = "1";
    slider.setAttribute("aria-label", "Date from 1 Jan to 31 Dec");
    var out = el("output", "gs-fet-slider-value", "");
    slider.addEventListener("pointerdown", function () { year.dragging = true; });
    slider.addEventListener("pointerup", function () { year.dragging = false; yearSyncUi(); });
    slider.addEventListener("pointercancel", function () { year.dragging = false; yearSyncUi(); });
    slider.addEventListener("input", function () {
      var doy = Number(slider.value);
      var d = yearClockDate();
      var y = d.getUTCFullYear();
      var nd = new Date(Date.UTC(y, 0, 1) + (doy - 1) * YEAR_DAY_MS + (d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds()) * 1000);
      yearSetClock(nd);
      out.textContent = nd.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).toUpperCase() + " " +
        String(nd.getUTCHours()).padStart(2, "0") + ":" + String(nd.getUTCMinutes()).padStart(2, "0");
    });
    wrap.appendChild(slider); wrap.appendChild(out);
    c.appendChild(wrap);
    year.ui = { play: play, speeds: speeds, slider: slider, out: out };
    yearLoop();
    yearSyncUi();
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
    c.src.textContent = "";
    if (spec.sources) linkify(c.src, "Sources: " + spec.sources, spec.links);
    c.root.hidden = false;
  }
  // Clickable sources (Will, Dec 16 2026): known source names in the "Sources:" line become
  // links that open in a new tab. A test can add its own [text, url] pairs with spec.links.
  var SOURCE_LINKS = [
    ["Wikipedia, Eratosthenes", "https://en.wikipedia.org/wiki/Eratosthenes"],
    ["Wikipedia (Aswan, Alexandria)", "https://en.wikipedia.org/wiki/Aswan"],
    ["NOAA solar calculator", "https://gml.noaa.gov/grad/solcalc/"],
    ["Wikipedia, Bedford Level experiment", "https://en.wikipedia.org/wiki/Bedford_Level_experiment"],
    ["OpenStreetMap (ODbL)", "https://www.openstreetmap.org/copyright"],
    ["Wikipedia, Polaris", "https://en.wikipedia.org/wiki/Polaris"],
    ["flightconnections.com", "https://www.flightconnections.com/"],
    ["WhatFliesWhere", "https://whatflieswhere.com/data/routes"],
    ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"],
    ["ABC57, Mirage of Chicago skyline seen from Michigan shoreline", "https://www.abc57.com/news/mirage-of-chicago-skyline-seen-from-michigan-shoreline"],
    ["Wikipedia, Willis Tower", "https://en.wikipedia.org/wiki/Willis_Tower"],
    ["Grand Mere State Park", "https://en.wikipedia.org/wiki/Grand_Mere_State_Park"],
    ["Wikipedia, Amundsen-Scott South Pole Station", "https://en.wikipedia.org/wiki/Amundsen%E2%80%93Scott_South_Pole_Station"],
    ["Wikipedia, Foucault pendulum", "https://en.wikipedia.org/wiki/Foucault_pendulum"],
    ["Wikipedia, Star trail", "https://en.wikipedia.org/wiki/Star_trail"],
    ["CesiumJS Simon 1994 planetary positions", "https://cesium.com/learn/cesiumjs/ref-doc/Simon1994PlanetaryPositions.html"],
    ["Wikipedia, Daytime", "https://en.wikipedia.org/wiki/Daytime"],
    ["Terminator (solar)", "https://en.wikipedia.org/wiki/Terminator_(solar)"],
    ["Gleason's New Standard Map of the World, 1892", "https://ark.digitalcommonwealth.org/ark:/50959/7h149v85z"],
    ["Norman B. Leventhal Map & Education Center", "https://www.leventhalmap.org/"],
    ["Natural Earth country boundaries", "https://www.naturalearthdata.com/"],
    ["Wikipedia, Commonwealth Trans-Antarctic Expedition", "https://en.wikipedia.org/wiki/Commonwealth_Trans-Antarctic_Expedition"],
    ["GeoNames cities15000", "https://www.geonames.org/"]
  ];
  function linkify(node, text, extra) {
    var list = (extra || []).concat(SOURCE_LINKS);
    var hits = [];
    list.forEach(function (p) {
      var i = text.indexOf(p[0]);
      if (i < 0) return;
      var j = i + p[0].length;
      if (hits.some(function (h) { return i < h.j && j > h.i; })) return;
      hits.push({ i: i, j: j, u: p[1] });
    });
    hits.sort(function (a, b) { return a.i - b.i; });
    var at = 0;
    hits.forEach(function (h) {
      if (h.i > at) node.appendChild(document.createTextNode(text.slice(at, h.i)));
      var a = el("a", "gs-fet-link", text.slice(h.i, h.j));
      a.href = h.u; a.target = "_blank"; a.rel = "noopener noreferrer";
      node.appendChild(a);
      at = h.j;
    });
    if (at < text.length) node.appendChild(document.createTextNode(text.slice(at)));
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
  // A labelled <select>. items: [{ value, label }].
  function addSelect(opts) {
    var c = controls(); c.hidden = false;
    var wrap = el("label", "gs-fet-field");
    wrap.appendChild(el("span", "gs-fet-slider-label", opts.label));
    var s = document.createElement("select");
    s.className = "gs-fet-input";
    opts.items.forEach(function (it) {
      var o = document.createElement("option"); o.value = String(it.value); o.textContent = it.label; s.appendChild(o);
    });
    if (opts.value != null) s.value = String(opts.value);
    s.addEventListener("change", function () { opts.onChange(s.value); });
    wrap.appendChild(s);
    c.appendChild(wrap);
    return s;
  }
  // A labelled <input> (date, number or text).
  function addInput(opts) {
    var c = controls(); c.hidden = false;
    var wrap = el("label", "gs-fet-field");
    wrap.appendChild(el("span", "gs-fet-slider-label", opts.label));
    var i = document.createElement("input");
    i.className = "gs-fet-input";
    i.type = opts.type || "text";
    if (opts.placeholder) i.placeholder = opts.placeholder;
    if (opts.value != null) i.value = String(opts.value);
    Object.keys(opts.attrs || {}).forEach(function (k) { i.setAttribute(k, opts.attrs[k]); });
    i.addEventListener(opts.live ? "input" : "change", function () { opts.onChange(i.value); });
    wrap.appendChild(i);
    c.appendChild(wrap);
    return i;
  }
  // A search box with a short list of matches. opts.find(query) returns [{ label, item }].
  function addSearch(opts) {
    var c = controls(); c.hidden = false;
    var wrap = el("div", "gs-fet-field gs-fet-search");
    wrap.appendChild(el("span", "gs-fet-slider-label", opts.label));
    var box = el("div", "gs-fet-search-box");
    var i = document.createElement("input");
    i.className = "gs-fet-input"; i.type = "search"; i.autocomplete = "off"; i.spellcheck = false;
    i.placeholder = opts.placeholder || "Type to search";
    i.setAttribute("aria-label", opts.label);
    if (opts.value) i.value = opts.value;
    var list = el("div", "gs-fet-search-list"); list.hidden = true;
    function pick(m) { i.value = m.label; list.hidden = true; opts.onPick(m.item); }
    i.addEventListener("input", function () {
      var q = i.value.trim();
      list.textContent = "";
      var ms = q.length >= 2 ? opts.find(q).slice(0, 8) : [];
      ms.forEach(function (m) {
        var b = el("button", "gs-fet-search-item", m.label); b.type = "button";
        b.addEventListener("mousedown", function (ev) { ev.preventDefault(); pick(m); });
        b.addEventListener("click", function () { pick(m); });
        list.appendChild(b);
      });
      list.hidden = !ms.length;
    });
    i.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { var f = list.querySelector("button"); if (f) { ev.preventDefault(); f.click(); } }
      if (ev.key === "Escape") list.hidden = true;
    });
    i.addEventListener("blur", function () { setTimeout(function () { list.hidden = true; }, 150); });
    box.appendChild(i); box.appendChild(list);
    wrap.appendChild(box);
    c.appendChild(wrap);
    return { input: i, set: function (t) { i.value = t; } };
  }
  // A drawing canvas inside the card, sized to the card width. Returns { canvas, ctx, w, h, fit }.
  function addCanvas(height) {
    var c = controls(); c.hidden = false;
    var cv = document.createElement("canvas");
    cv.className = "gs-fet-canvas";
    c.appendChild(cv);
    var out = { canvas: cv, ctx: cv.getContext("2d"), w: 0, h: height };
    out.fit = function () {
      var w = Math.max(200, Math.round(cv.clientWidth || c.clientWidth || 480));
      var h = window.innerWidth < 700 ? Math.round(height * 0.8) : height;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        cv.style.height = h + "px";
      }
      out.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      out.w = w; out.h = h;
      return out;
    };
    out.fit();
    return out;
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
    yearStop();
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

  // GeoNames cities (geo/world-cities.json), loaded once and shared by the tests that pick cities.
  var citiesPromise = null;
  function loadCities() {
    if (!citiesPromise) {
      citiesPromise = fetch(window.NGCardImage.shared("geo/world-cities.json", document.body.dataset.version || "")).then(function (r) { return r.json(); }).then(function (j) {
        return (j.rows || []).map(function (r) { return { lat: r[0], lon: r[1], name: r[2], cc: r[3], admin: r[4] || "" }; });
      });
      citiesPromise.catch(function () { citiesPromise = null; });
    }
    return citiesPromise;
  }
  function fold(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  // Best matches for a typed name: whole-name and prefix matches first, then shorter names.
  function matchByName(list, q, nameOf) {
    var f = fold(q), out = [];
    for (var i = 0; i < list.length && out.length < 400; i++) {
      var n = fold(nameOf(list[i]));
      var at = n.indexOf(f);
      if (at < 0) continue;
      out.push({ s: (n === f ? 0 : at === 0 ? 1 : 2) * 1000 + n.length, x: list[i] });
    }
    out.sort(function (a, b) { return a.s - b.s; });
    return out.map(function (o) { return o.x; });
  }
  var api = {
    loadCities: loadCities, matchByName: matchByName,
    draw: draw, ds: dataSource, render: renderCard, slider: addSlider, buttons: addButtons, text: addText,
    yearControls: addYearControls,
    select: addSelect, input: addInput, search: addSearch, canvas: addCanvas, linkify: linkify,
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
    // True while a test card's own year playback is moving the map clock (Seasons off).
    holdingClock: function () { return !!(year.owner && year.playing && !seasonsOn()); },
    yearPlaying: function () { return yearIsPlaying(); },
    // True while an overlay's toggle is on, even if another test has taken the card.
    overlayWanted: function (k) { return overlayOn(k) || layerOn(k); },
    kept: function () { return state.bg.slice(); },
    keys: function () { return ORDER.slice(); }
  };
})();
