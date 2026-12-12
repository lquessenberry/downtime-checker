/* Global Status Disease Simulator: Will's spreading outbreak picture, solid red, on the globe.
 *
 * Made from Will's animated spread GIF: only the infected (red) dots are kept, the healthy blue
 * dots and the white background are dropped, and the infected dots are merged into one solid red
 * area that grows outward from the first case (globalstatus/images/disease-spread.webp, a
 * transparent sprite sheet with lossless alpha).
 *
 * Laid flat on the ground as one ellipse at the outbreak's first case, sized in real-world meters
 * to the simulator's outer ring for the current day, so it grows with the rings as days pass and
 * shrinks with the map on zoom-out (it never grows relative to the globe). Picture only: the
 * spread formula, ring sizes, counts and sounds are not changed by it.
 */
(function (root) {
  "use strict";

  var SHEET = "/images/disease-spread.webp?v=20261211ds2";
  var SH = { src: SHEET, FW: 512, N: 26, frames: null, loading: false, failed: false, waits: [] };
  var FPS = 10;           // the GIF runs about 5 frames a second; the intro plays twice as fast
  var HEIGHT_M = 60;      // above the ring fills (45 m), under the ring edges (70 m)
  var FILL = 0.47;        // the spread's outer edge, as a fraction of the frame width
  var WARM_FRAMES = 10, WARM_MS = 600;
  var C0 = { lon: 0, lat: 0, kmFrom: 0, kmTo: 0, ease: null };
  var cur = null, ent = null, ds = null, view = null, hidden = false, timer = 0;
  var introT0 = 0, made = null, lastKey = "";

  function now() { return (root.performance && performance.now) ? performance.now() : Date.now(); }

  function loadSheet(done) {
    if (typeof done === "function") {
      if (SH.frames || SH.failed) { done(); return; }
      SH.waits.push(done);
    }
    if (SH.frames || SH.loading || SH.failed || typeof Image === "undefined" || typeof document === "undefined") return;
    SH.loading = true;
    var img = new Image();
    img.onload = function () {
      SH.loading = false;
      var fh = img.naturalHeight;
      SH.FW = fh;
      var n = Math.max(1, Math.round(img.naturalWidth / fh));
      SH.N = n;
      var frames = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = fh; c.height = fh;
        c.getContext("2d").drawImage(img, i * fh, 0, fh, fh, 0, 0, fh, fh);
        frames.push(c);
      }
      SH.frames = frames;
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

  // Ground radius (m) of the ellipse that holds the picture: the spread's edge sits on the outer ring.
  function radiusM(km) { return Math.max(1, (Number(km) || 0) * 1000 / (2 * FILL)); }

  // Plays the growth from the first case once, then holds the full spread (it only grows).
  function frameAt(ms) { return Math.max(0, Math.min(SH.N - 1, Math.floor(ms / 1000 * FPS))); }

  function requestRender() { if (view && view.scene && view.scene.requestRender) view.scene.requestRender(); }
  function liveKm() {
    if (!cur) return 0;
    var e = cur.ease ? cur.ease() : 1;
    return cur.kmFrom + (cur.kmTo - cur.kmFrom) * e;
  }
  function alpha() {
    if (!made || hidden || !cur) return 0;
    if (made.frames <= WARM_FRAMES || now() - made.born < WARM_MS) return 0; // never show Cesium's white placeholder
    return 0.88 + 0.08 * Math.sin(now() / 420);
  }

  function build(viewer) {
    var C = root.Cesium;
    if (ds && view !== viewer) clear();
    view = viewer;
    if (!ds) { ds = new C.CustomDataSource("disease-spread-fx"); viewer.dataSources.add(ds); }
    made = { born: now(), frames: 0 };
    var radius = new C.CallbackProperty(function () { return radiusM(liveKm()); }, false);
    ent = ds.entities.add({
      name: "Infected area",
      position: C.Cartesian3.fromDegrees(cur.lon, cur.lat),
      ellipse: {
        semiMajorAxis: radius,
        semiMinorAxis: radius,
        height: HEIGHT_M,
        material: new C.ImageMaterialProperty({
          image: new C.CallbackProperty(function () { made.frames += 1; return SH.frames[frameAt(now() - introT0)]; }, false),
          color: new C.CallbackProperty(function () { return C.Color.WHITE.withAlpha(alpha()); }, false),
          transparent: true
        })
      }
    });
    ent._hz = { type: "spreadFx" };
    if (!timer) timer = setInterval(requestRender, Math.round(1000 / FPS));
    requestRender();
  }

  function supported(viewer) {
    return Boolean(viewer && viewer.scene && root.Cesium && root.Cesium.ImageMaterialProperty &&
      typeof document !== "undefined" && typeof Image !== "undefined" && !SH.failed);
  }

  // opts: lon, lat, kmFrom, kmTo (outer ring before and after this step), ease (the rings' ease), step.
  function show(viewer, opts) {
    if (!supported(viewer) || !opts) return false;
    var key = opts.lon + "|" + opts.lat;
    var restart = key !== lastKey || (opts.step === 0 && (!cur || cur.step !== 0));
    lastKey = key;
    cur = { lon: opts.lon, lat: opts.lat, kmFrom: Number(opts.kmFrom) || 0, kmTo: Number(opts.kmTo) || 0, ease: opts.ease || null, step: opts.step };
    if (restart) introT0 = now();
    var go = function () {
      if (!cur || !SH.frames) return;
      if (!ent || !ds || !ds.entities.contains(ent) || view !== viewer) build(viewer);
      else ent.position = root.Cesium.Cartesian3.fromDegrees(cur.lon, cur.lat);
      requestRender();
    };
    if (SH.frames) go(); else loadSheet(go);
    return true;
  }

  function clear() {
    cur = null; lastKey = "";
    if (timer) { clearInterval(timer); timer = 0; }
    if (ds && ent) { try { ds.entities.remove(ent); } catch (e) {} }
    ent = null; made = null;
    requestRender();
  }
  function setHidden(on) { var h = Boolean(on); if (h !== hidden) { hidden = h; requestRender(); } }

  function state() {
    var km = liveKm();
    return {
      ready: Boolean(SH.frames), loading: SH.loading, failed: SH.failed, frames: SH.N,
      on: Boolean(ent && cur), hidden: hidden, alpha: ent ? alpha() : 0,
      ringKm: cur ? Math.round(km * 1000) / 1000 : 0,
      radiusM: cur ? Math.round(radiusM(km)) : 0,
      frame: cur ? frameAt(now() - introT0) : -1,
      lon: cur ? cur.lon : null, lat: cur ? cur.lat : null
    };
  }

  root.GsaDiseaseFx = {
    SHEET: SHEET, FILL: FILL, HEIGHT_M: HEIGHT_M,
    radiusM: radiusM, frameAt: function (ms) { return frameAt(ms); },
    preload: preload, supported: supported, show: show, clear: clear, setHidden: setHidden,
    isHidden: function () { return hidden; },
    sheetReady: function () { return Boolean(SH.frames); },
    state: state
  };
})(typeof window !== "undefined" ? window : globalThis);
