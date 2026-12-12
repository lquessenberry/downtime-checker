/* Global Status Disease Simulator: Will's animated grid-spread picture on the globe.
 *
 * Made from Will's animated GIF: a grid of blue starburst people with the first case (red box) at
 * the centre, the infection spreading outward node by node. The white background is keyed out with
 * lossless alpha (globalstatus/images/disease-spread.webp, a one-row transparent sprite sheet of
 * 26 frames), so only the grid and the red infected boxes show over the map.
 *
 * Laid flat on the ground as one ellipse centred on the outbreak's first case, sized in real-world
 * meters to the simulator's outer ring for the current day, so it grows with the rings as days pass
 * and shrinks with the map on zoom-out (it never grows relative to the globe). The GIF's frame
 * follows the simulator's day, so the outbreak starts at the centre on day 1 and has spread across
 * the whole grid on the last day, animating as the days play. Picture only: the spread formula,
 * ring sizes, counts and sounds are not changed by it.
 */
(function (root) {
  "use strict";

  var SHEET = "/images/disease-spread.webp?v=20261211ds3";
  var SH = { src: SHEET, FW: 615, FH: 458, N: 26, frames: null, loading: false, failed: false, waits: [] };
  var FPS = 10;           // redraw rate while the picture is on the map
  var STEPS = 0;          // the simulator's number of days (steps), read when the picture is shown
  var HEIGHT_M = 60;      // above the ring fills (45 m), under the ring edges (70 m)
  var FILL = 1;           // half the picture's width, as a multiple of the outer ring's radius
  var WARM_FRAMES = 10, WARM_MS = 600;
  var cur = null, ent = null, ds = null, view = null, hidden = false, timer = 0;
  var made = null, lastKey = "";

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
      var n = SH.N, fh = img.naturalHeight, fw = Math.floor(img.naturalWidth / n);
      SH.FW = fw; SH.FH = fh;
      var frames = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = fw; c.height = fh;
        c.getContext("2d").drawImage(img, i * fw, 0, fw, fh, 0, 0, fw, fh);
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

  // Ground half-width (m) of the ellipse that holds the picture, from the outer ring's radius (km).
  function radiusM(km) { return Math.max(1, (Number(km) || 0) * 1000 * FILL); }
  // Its half-height keeps the picture's own shape (never stretched).
  function minorM(km) { return Math.max(1, radiusM(km) * SH.FH / SH.FW); }

  // The GIF frame for a (possibly in-between) day: day 1 is the first frame, the last day the last.
  function frameFor(step, steps) {
    var n = Number(steps) || 0, N = SH.N;
    if (n < 2) return 0;
    var p = Math.max(0, Math.min(1, (Number(step) || 0) / (n - 1)));
    return Math.max(0, Math.min(N - 1, Math.round(p * (N - 1))));
  }
  function liveStep() {
    if (!cur) return 0;
    var e = cur.ease ? cur.ease() : 1;
    return cur.sFrom + (cur.sTo - cur.sFrom) * e;
  }
  function liveFrame() { return cur ? frameFor(liveStep(), cur.steps) : -1; }

  function requestRender() { if (view && view.scene && view.scene.requestRender) view.scene.requestRender(); }
  function liveKm() {
    if (!cur) return 0;
    var e = cur.ease ? cur.ease() : 1;
    return cur.kmFrom + (cur.kmTo - cur.kmFrom) * e;
  }
  function alpha() {
    if (!made || hidden || !cur) return 0;
    if (made.frames <= WARM_FRAMES || now() - made.born < WARM_MS) return 0; // never show Cesium's white placeholder
    return 0.96;
  }

  function build(viewer) {
    var C = root.Cesium;
    if (ds && view !== viewer) clear();
    view = viewer;
    if (!ds) { ds = new C.CustomDataSource("disease-spread-fx"); viewer.dataSources.add(ds); }
    made = { born: now(), frames: 0 };
    var major = new C.CallbackProperty(function () { return radiusM(liveKm()); }, false);
    var minor = new C.CallbackProperty(function () { return minorM(liveKm()); }, false);
    ent = ds.entities.add({
      name: "Infected area",
      position: C.Cartesian3.fromDegrees(cur.lon, cur.lat),
      ellipse: {
        semiMajorAxis: major,
        semiMinorAxis: minor,
        height: HEIGHT_M,
        material: new C.ImageMaterialProperty({
          image: new C.CallbackProperty(function () { made.frames += 1; return SH.frames[liveFrame()]; }, false),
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
    var same = Boolean(cur) && key === lastKey;
    var to = Number(opts.step) || 0;
    var from = same ? liveStep() : to;          // a new place starts on its own day
    lastKey = key;
    var steps = 0;
    try { steps = root.GsaHazardSim && root.GsaHazardSim.state ? Number(root.GsaHazardSim.state().steps) || 0 : 0; } catch (e) { steps = 0; }
    if (steps) STEPS = steps; else steps = STEPS;
    cur = { lon: opts.lon, lat: opts.lat, kmFrom: Number(opts.kmFrom) || 0, kmTo: Number(opts.kmTo) || 0, ease: opts.ease || null, step: opts.step, sFrom: from, sTo: to, steps: steps };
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
      ready: Boolean(SH.frames), loading: SH.loading, failed: SH.failed, frames: SH.N, frameW: SH.FW, frameH: SH.FH,
      on: Boolean(ent && cur), hidden: hidden, alpha: ent ? alpha() : 0,
      ringKm: cur ? Math.round(km * 1000) / 1000 : 0,
      radiusM: cur ? Math.round(radiusM(km)) : 0,
      minorM: cur ? Math.round(minorM(km)) : 0,
      frame: cur ? liveFrame() : -1,
      step: cur ? Math.round(liveStep() * 100) / 100 : -1, steps: cur ? cur.steps : 0,
      lon: cur ? cur.lon : null, lat: cur ? cur.lat : null
    };
  }

  root.GsaDiseaseFx = {
    SHEET: SHEET, FILL: FILL, HEIGHT_M: HEIGHT_M, FRAMES: function () { return SH.N; },
    radiusM: radiusM, minorM: minorM, frameFor: frameFor,
    preload: preload, supported: supported, show: show, clear: clear, setHidden: setHidden,
    isHidden: function () { return hidden; },
    sheetReady: function () { return Boolean(SH.frames); },
    state: state
  };
})(typeof window !== "undefined" ? window : globalThis);
