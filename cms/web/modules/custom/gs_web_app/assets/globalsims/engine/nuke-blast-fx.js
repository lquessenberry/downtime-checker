/* Global Status Nuke Simulator: Will's animated fireball / mushroom cloud on the globe.
 *
 * Replaces the procedural 3D puff cloud (mushroom-cloud.js stays as the fallback) with Will's
 * fireball-to-mushroom-cloud animation, flipped from a transparent sprite sheet on one
 * BillboardCollection (the tornado, volcano, wildfire, hurricane, flood, dam break and asteroid way).
 * Picture only: the yield, rings, casualty math and sounds are not changed by it.
 *
 * Size versus yield. The picture is sized in real-world meters with cube-root (Hopkinson) yield
 * scaling, the same scaling the blast rings follow: ground width = 2 * 700 m * W^(1/3) (W in
 * kilotons), about the 5 psi heavy-blast ring of an airburst. Examples: 15 kt about 3.5 km wide,
 * 1 Mt about 14 km, 50 Mt (Tsar Bomba) about 51.6 km.
 *
 * Zoom: one 1 km tall billboard per frame, with Cesium scale carrying the size (billboard sizes are
 * packed into 16 bits), a small pixel floor at city zoom that falls with distance, never growing on
 * zoom-out, and hidden between FX_HIDE_0 and FX_HIDE_1 (pushed out for very large yields so the
 * Tsar Bomba cloud still shows while its rings are in view).
 */
(function (root) {
  "use strict";

  var SHEET = "/images/nuke-blast.webp?v=20261211nk2";
  var SH = { src: SHEET, FW: 328, FH: 238, N: 37, urls: null, loading: false, failed: false, waits: [] };
  var FPS = 12;            // the GIF runs about 12 frames a second
  var HOLD_FROM = 26;      // after one play, rock back and forth over the billowing cloud frames
  var BASE_FRAC = 0.93;    // the cloud's ground line, as a fraction of the frame height
  var WIDTH_K = 1400;      // ground width in meters at 1 kt (2 * 700 m)
  var FX_TAPER_M = 100000, FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000;
  var hidden = false;
  var live = [];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function now() { return (root.performance && performance.now) ? performance.now() : Date.now(); }

  function widthM(kt) {
    var W = Math.max(0.001, Math.min(100000, Number(kt) || 0));
    return WIDTH_K * Math.pow(W, 1 / 3);
  }
  function heightM(kt) { return widthM(kt) * SH.FH / SH.FW; }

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
      var n = Math.max(1, Math.round(img.naturalWidth / SH.FW));
      SH.FH = img.naturalHeight; SH.N = n;
      var urls = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = SH.FW; c.height = SH.FH;
        c.getContext("2d").drawImage(img, i * SH.FW, 0, SH.FW, SH.FH, 0, 0, SH.FW, SH.FH);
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

  function supported(viewer) {
    return Boolean(viewer && viewer.scene && typeof Cesium !== "undefined" && Cesium.BillboardCollection &&
      typeof document !== "undefined" && typeof Image !== "undefined" && !SH.failed);
  }

  // The blast plays once from the burst, then rocks back and forth over its billowing frames.
  function frameAt(sec, t) {
    var n = Math.floor(sec * FPS);
    if (n < SH.N) return Math.max(0, n);
    var a = Math.min(HOLD_FROM, SH.N - 2), span = SH.N - 1 - a;
    var k = Math.floor((t / 1000) * FPS * 0.6) % (2 * span);
    return k <= span ? SH.N - 1 - k : a + (k - span);
  }

  function start(viewer, opts) {
    if (!supported(viewer)) return null;
    opts = opts || {};
    var C = Cesium, scene = viewer.scene;
    var kt = Math.max(0.001, Number(opts.kt) || 0);
    var gz = C.Cartesian3.fromDegrees(opts.lon, opts.lat, 0);
    var worldW = widthM(kt);
    var hide0 = Math.max(FX_HIDE_0, worldW * 30), hide1 = hide0 + (FX_HIDE_1 - FX_HIDE_0);
    var coll = null, frames = [], on = -1, t0 = 0, destroyed = false, fadeStart = null, pre = null, timer = 0;
    var stats = { kt: kt, worldW: worldW, worldH: 0, px: 0, meters: 0, camH: 0, frame: -1, shown: false, alpha: 0, ready: false };

    function requestRender() { if (scene.requestRender) scene.requestRender(); }
    function camHeight() {
      var h = 0;
      try { h = C.Cartographic.fromCartesian(viewer.camera.position).height; } catch (e) {}
      return h > 0 ? h : 0;
    }
    function mppAt(pos) {
      var m = 0;
      try { m = viewer.camera.getPixelSize(new C.BoundingSphere(pos, 1), viewer.canvas.clientWidth, viewer.canvas.clientHeight); } catch (e) {}
      return m > 0 ? m : 0;
    }
    function floorPx(minPx, camH) {
      if (!(camH > 0) || camH <= FX_TAPER_M) return minPx;
      if (camH >= hide1) return 0;
      return minPx * FX_TAPER_M / camH;
    }
    function distFade(px, camH) {
      if (camH >= hide1 || px <= 2) return 0;
      if (px < 8) return (px - 2) / 6;
      if (camH >= hide0) {
        var u = Math.min(1, (camH - hide0) / (hide1 - hide0));
        return 1 - u * u * (3 - 2 * u);
      }
      return 1;
    }

    function build() {
      if (destroyed || coll || !SH.urls) return;
      coll = scene.primitives.add(new C.BillboardCollection({ scene: scene }));
      for (var f = 0; f < SH.N; f += 1) {
        frames.push(coll.add({ id: { _nkFx: true }, image: SH.urls[f], show: false, sizeInMeters: true, position: gz,
          width: 1000 * SH.FW / SH.FH, height: 1000, verticalOrigin: C.VerticalOrigin.BOTTOM,
          pixelOffset: new C.Cartesian2(0, 0),
          disableDepthTestDistance: Number.POSITIVE_INFINITY }));
      }
      t0 = now();
      stats.ready = true;
      pre = scene.preRender.addEventListener(layout);
      // The held cloud keeps moving while it is up, even when nothing else redraws the map.
      timer = setInterval(requestRender, Math.round(1000 / FPS));
      requestRender();
    }

    function layout() {
      if (destroyed || !coll) return;
      var t = now();
      var fr = frameAt((t - t0) / 1000, t);
      if (on >= 0 && on !== fr && frames[on]) frames[on].show = false;
      on = fr;
      var b = frames[fr];
      var camH = camHeight();
      var mpp = mppAt(gz);
      var worldH = worldW * SH.FH / SH.FW;
      var real = mpp > 0 ? worldH / mpp : 0;
      var px = Math.max(real, floorPx(36, camH));
      // Billboard sizes are packed into 16 bits, so the billboard stays 1 km tall and scale carries the size.
      b.width = 1000 * SH.FW / SH.FH;
      b.height = 1000;
      b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;
      // Put the cloud's ground line (not the frame's bottom edge) on ground zero.
      b.pixelOffset = new C.Cartesian2(0, px * (1 - BASE_FRAC));
      var alpha = distFade(px, camH);
      if (fadeStart !== null) {
        var u = clamp((t - fadeStart) / 450, 0, 1);
        alpha *= 1 - u;
        if (u >= 1) { destroy(); return; }
      }
      if (hidden) alpha = 0;
      b.color = C.Color.WHITE.withAlpha(alpha);
      b.show = alpha > 0;
      stats.worldH = worldH; stats.px = b.show ? px : 0; stats.meters = Math.round(px * mpp);
      stats.camH = camH; stats.frame = fr; stats.shown = b.show; stats.alpha = alpha;
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (pre) { try { pre(); } catch (e) {} pre = null; }
      if (timer) { clearInterval(timer); timer = 0; }
      if (coll) { try { scene.primitives.remove(coll); } catch (e2) {} }
      coll = null; frames = []; stats.shown = false; stats.px = 0;
      live = live.filter(function (h) { return h !== handle; });
      requestRender();
    }

    var handle = {
      kind: "sprite",
      dimensions: { kt: kt, widthM: worldW, heightM: worldW * SH.FH / SH.FW },
      stats: stats,
      isAlive: function () { return !destroyed; },
      fadeOut: function () { if (!destroyed && fadeStart === null) { fadeStart = now(); if (!coll) destroy(); else requestRender(); } },
      restart: function () { if (!destroyed) { t0 = now(); requestRender(); } },
      redraw: requestRender,
      destroy: destroy
    };
    live.push(handle);
    if (SH.urls) build();
    else loadSheet(function () { if (SH.urls) build(); else destroy(); });
    return handle;
  }

  function setHidden(on) {
    hidden = Boolean(on);
    live.forEach(function (h) { try { h.redraw(); } catch (e) {} });
  }

  root.GsaNukeBlast = {
    SHEET: SHEET,
    widthM: widthM,
    heightM: heightM,
    preload: preload,
    supported: supported,
    start: start,
    setHidden: setHidden,
    isHidden: function () { return hidden; },
    sheetReady: function () { return Boolean(SH.urls); },
    sheetLoading: function () { return Boolean(SH.loading); },
    frames: function () { return SH.N; },
    live: function () { return live.slice(); }
  };
})(typeof window !== "undefined" ? window : globalThis);
