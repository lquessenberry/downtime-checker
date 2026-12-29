/* Global Status Chemical & Biological Simulator: Will's billowing yellow-green toxic cloud on the globe.
 *
 * Made from Will's animated cloud GIF (green screen keyed out, brightened a little toward
 * yellow-green): globalstatus/images/chembio-cloud.webp, a transparent sprite sheet (8 frames per
 * row) with lossless alpha. Shown for every chemical and biological agent in this simulator.
 *
 * Size: the cloud's ground width follows the release's outer ring (its diameter), easing with the
 * rings between stages, so a bigger release area gives a bigger cloud.
 *
 * Zoom: one 1 km tall billboard per frame (one shared data URL per frame, so no dark boxes), with
 * Cesium scale carrying the real-world size (billboard sizes are packed into 16 bits). A small pixel
 * floor at close zoom falls with distance, so the cloud shrinks with the map on zoom-out and never
 * grows relative to the globe. Picture only: plume, dose, casualty math, readouts and sounds are
 * not changed by it.
 */
(function (root) {
  "use strict";

  var SHEET = "/images/chembio-cloud.webp?v=20261211cb2";
  var SH = { src: SHEET, FW: 218, FH: 136, N: 37, COLS: 8, urls: null, loading: false, failed: false, waits: [] };
  var SKIP = 1;            // the sheet already holds every other GIF frame (keeps Cesium's billboard atlas small)
  var FPS = 8;             // the GIF runs 80 ms a frame; every other frame at 8 a second
  var HOLD_FROM = 26;      // after one play, rock back and forth over the full billowing cloud
  var BASE_FRAC = 0.985;   // the cloud's ground line, as a fraction of the frame height
  var SPAN_FRAC = 0.977;   // the full cloud's width, as a fraction of the frame width
  var WIDTH_K = 1.0;       // cloud ground width = WIDTH_K x outer ring diameter
  var FX_TAPER_M = 100000, FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000;
  var cur = null, view = null, coll = null, frames = [], on = -1, pre = null, timer = 0;
  var hidden = false, t0 = 0, lastKey = "";
  var stats = { px: 0, meters: 0, camH: 0, frame: -1, shown: false, alpha: 0, widthM: 0 };

  function now() { return (root.performance && performance.now) ? performance.now() : Date.now(); }

  function loadSheet(done) {
    if (typeof done === "function") {
      if (SH.urls || SH.failed) { done(); return; }
      SH.waits.push(done);
    }
    if (SH.urls || SH.loading || SH.failed || typeof Image === "undefined" || typeof document === "undefined") return;
    SH.loading = true;
    var img = new Image();
    img.onload = function () {
      SH.loading = false;
      var urls = [];
      for (var i = 0; i < SH.N; i += 1) {
        var c = document.createElement("canvas");
        c.width = SH.FW; c.height = SH.FH;
        var k = i * SKIP, sx = (k % SH.COLS) * SH.FW, sy = Math.floor(k / SH.COLS) * SH.FH;
        c.getContext("2d").drawImage(img, sx, sy, SH.FW, SH.FH, 0, 0, SH.FW, SH.FH);
        // One data URL per frame, so every billboard shares the same texture (no dark boxes).
        urls.push(c.toDataURL("image/png"));
      }
      SH.urls = urls;
      flush();
    };
    img.onerror = function () { SH.loading = false; SH.failed = true; flush(); };
    img.src = SH.src;
  }
  function flush() {
    var w = SH.waits; SH.waits = [];
    w.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function preload() { loadSheet(); }

  // Cloud ground width (m) for an outer ring of km.
  function widthM(km) { return Math.max(50, 2 * (Number(km) || 0) * 1000 * WIDTH_K); }
  function heightM(km) { return widthM(km) / SPAN_FRAC * SH.FH / SH.FW; }

  // The cloud billows up once from the release, then rocks back and forth over its full frames.
  function frameAt(ms) {
    var n = Math.floor(Math.max(0, ms) / 1000 * FPS);
    if (n < SH.N) return n;
    var a = Math.min(HOLD_FROM, SH.N - 2), span = SH.N - 1 - a;
    var k = Math.floor((ms / 1000) * FPS * 0.6) % (2 * span);
    return k <= span ? SH.N - 1 - k : a + (k - span);
  }

  function supported(viewer) {
    return Boolean(viewer && viewer.scene && root.Cesium && root.Cesium.BillboardCollection &&
      typeof document !== "undefined" && typeof Image !== "undefined" && !SH.failed);
  }
  function requestRender() { if (view && view.scene && view.scene.requestRender) view.scene.requestRender(); }
  function liveKm() {
    if (!cur) return 0;
    var e = cur.ease ? cur.ease() : 1;
    return cur.kmFrom + (cur.kmTo - cur.kmFrom) * e;
  }
  function camHeight() {
    var h = 0;
    try { h = root.Cesium.Cartographic.fromCartesian(view.camera.position).height; } catch (e) {}
    return h > 0 ? h : 0;
  }
  function mppAt(pos) {
    var m = 0;
    try { m = view.camera.getPixelSize(new root.Cesium.BoundingSphere(pos, 1), view.canvas.clientWidth, view.canvas.clientHeight); } catch (e) {}
    return m > 0 ? m : 0;
  }

  function build(viewer) {
    var C = root.Cesium;
    if (coll && view !== viewer) teardown();
    view = viewer;
    if (coll) return;
    var gz = C.Cartesian3.fromDegrees(cur.lon, cur.lat, 0);
    coll = viewer.scene.primitives.add(new C.BillboardCollection({ scene: viewer.scene }));
    frames = [];
    for (var f = 0; f < SH.N; f += 1) {
      frames.push(coll.add({ id: { _cbFx: true }, image: SH.urls[f], show: false, sizeInMeters: true, position: gz,
        width: 1000 * SH.FW / SH.FH, height: 1000, verticalOrigin: C.VerticalOrigin.BOTTOM,
        pixelOffset: new C.Cartesian2(0, 0), disableDepthTestDistance: Number.POSITIVE_INFINITY }));
    }
    on = -1;
    pre = viewer.scene.preRender.addEventListener(layout);
    // The held cloud keeps billowing while it is up, even when nothing else redraws the map.
    if (!timer) timer = setInterval(requestRender, Math.round(1000 / FPS));
    requestRender();
  }

  function layout() {
    if (!coll || !cur) return;
    var C = root.Cesium;
    var fr = frameAt(now() - t0);
    if (on >= 0 && on !== fr && frames[on]) frames[on].show = false;
    on = fr;
    var b = frames[fr];
    var gz = C.Cartesian3.fromDegrees(cur.lon, cur.lat, 0);
    var km = liveKm();
    var worldH = heightM(km);
    var camH = camHeight();
    var mpp = mppAt(gz);
    var real = mpp > 0 ? worldH / mpp : 0;
    var hide0 = Math.max(FX_HIDE_0, widthM(km) * 30), hide1 = hide0 + (FX_HIDE_1 - FX_HIDE_0);
    var floor = camH <= FX_TAPER_M ? 28 : camH >= hide1 ? 0 : 28 * FX_TAPER_M / camH;
    var px = Math.max(real, floor);
    b.position = gz;
    // Billboard sizes are packed into 16 bits, so the billboard stays 1 km tall and scale carries the size.
    b.width = 1000 * SH.FW / SH.FH;
    b.height = 1000;
    b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;
    b.pixelOffset = new C.Cartesian2(0, px * (1 - BASE_FRAC));
    var alpha = 1;
    if (camH >= hide1 || px <= 2) alpha = 0;
    else if (px < 8) alpha = (px - 2) / 6;
    else if (camH >= hide0) { var u = Math.min(1, (camH - hide0) / (hide1 - hide0)); alpha = 1 - u * u * (3 - 2 * u); }
    if (hidden) alpha = 0;
    alpha *= 0.94;
    b.color = C.Color.WHITE.withAlpha(alpha);
    b.show = alpha > 0;
    stats.px = b.show ? px : 0; stats.meters = Math.round(px * mpp); stats.camH = camH; stats.frame = fr;
    stats.shown = b.show; stats.alpha = alpha; stats.widthM = Math.round(widthM(km));
  }

  // opts: lon, lat, kmFrom, kmTo (outer ring before and after this stage), ease (the rings' ease), step.
  function show(viewer, opts) {
    if (!supported(viewer) || !opts) return false;
    var key = opts.lon + "|" + opts.lat;
    var restart = key !== lastKey || (opts.step === 0 && (!cur || cur.step !== 0));
    lastKey = key;
    cur = { lon: opts.lon, lat: opts.lat, kmFrom: Number(opts.kmFrom) || 0, kmTo: Number(opts.kmTo) || 0, ease: opts.ease || null, step: opts.step };
    if (restart) t0 = now();
    var go = function () {
      if (!cur || !SH.urls) return;
      if (!coll || view !== viewer || !viewer.scene.primitives.contains(coll)) { teardown(); build(viewer); }
      requestRender();
    };
    if (SH.urls) go(); else loadSheet(go);
    return true;
  }

  function teardown() {
    if (pre) { try { pre(); } catch (e) {} pre = null; }
    if (coll && view) { try { view.scene.primitives.remove(coll); } catch (e) {} }
    coll = null; frames = []; on = -1;
    stats.shown = false; stats.px = 0;
  }
  function clear() {
    cur = null; lastKey = "";
    if (timer) { clearInterval(timer); timer = 0; }
    teardown();
    requestRender();
  }
  function setHidden(v) { var h = Boolean(v); if (h !== hidden) { hidden = h; requestRender(); } }

  function state() {
    var km = liveKm();
    return {
      ready: Boolean(SH.urls), loading: SH.loading, failed: SH.failed, frames: SH.N,
      on: Boolean(coll && cur), hidden: hidden, shown: stats.shown, alpha: stats.alpha,
      ringKm: cur ? Math.round(km * 1000) / 1000 : 0,
      widthM: cur ? Math.round(widthM(km)) : 0,
      px: Math.round(stats.px * 10) / 10, meters: stats.meters, camH: Math.round(stats.camH),
      frame: cur ? frameAt(now() - t0) : -1,
      lon: cur ? cur.lon : null, lat: cur ? cur.lat : null
    };
  }

  root.GsaChemBioFx = {
    SHEET: SHEET, BASE_FRAC: BASE_FRAC,
    widthM: widthM, heightM: heightM, frameAt: function (ms) { return frameAt(ms); },
    preload: preload, supported: supported, show: show, clear: clear, setHidden: setHidden,
    isHidden: function () { return hidden; },
    sheetReady: function () { return Boolean(SH.urls); },
    state: state
  };
})(typeof window !== "undefined" ? window : globalThis);
