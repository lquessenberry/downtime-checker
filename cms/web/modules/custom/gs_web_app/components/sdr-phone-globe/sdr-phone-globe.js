/* sdr-mesh.app · phone globe layout beside the one-page SDR / Mesh Workbench.
 * Layout only. On phones the embedded globe frame is narrow, so the globe page uses its
 * phone layout: its shaded header band covers the top controls, and its start view is
 * zoomed in so the location pin label runs off the left edge. This pulls the phone view
 * back to the globe's own overview height, centred on the pins, and drops the band.
 * Only for phone-width frames (under 480px), so the desktop globe stays as it is.
 * Works with the /app/globe/ -> /globe/ redirect: it only reads the loaded frame.
 * Does not change onepage.js; it watches for the frame that onepage.js adds.
 */
(function () {
  "use strict";
  if (window.SdrPhoneGlobe) return;
  var phoneMq = window.matchMedia("(max-width: 1000px)");
  var frame = null, done = false, settled = false, tries = 0, timer = null;
  var readyAt = 0, lastCount = -1, stableTicks = 0;
  // Bounded waits: the startup location lookup (IP lookup, or a silent GPS fix that can
  // take up to about 30 s) and the first SDR/Mesh pins may arrive after the frame loads.
  var STARTUP_WAIT_MS = 40000;
  var HARD_WAIT_MS = 50000;
  var STABLE_TICKS = 2;

  function resetFit() {
    done = false;
    settled = false;
    readyAt = 0;
    lastCount = -1;
    stableTicks = 0;
  }

  function tidy(f) {
    try {
      var d = f.contentDocument;
      if (!d || !d.body) return;
      var st = d.getElementById("sdr-phone-globe-css");
      if (!st) {
        st = d.createElement("style");
        st.id = "sdr-phone-globe-css";
        (d.body || d.head).appendChild(st);
      }
      // Always keep the rule: a hidden frame (2D Map view) has width 0, and the rule's own
      // media query limits it to phone-width frames, so wider frames are not changed.
      var css = "@media (max-width: 479px){header.hud-top{background:none;background-image:none}}";
      if (st.textContent !== css) st.textContent = css;
    } catch (e) {}
  }

  // Collects the pin positions (and whether the startup location pin is placed) without
  // moving the camera. Returns "wait" until the globe page is ready.
  var COLLECT = "(function(){ " +
    "if (typeof state === 'undefined' || !state.viewer || !window.Cesium || document.readyState !== 'complete') return 'wait'; " +
    "var v = state.viewer, n = 0, origin = !!state.origin; " +
    "var add = function(e){ try { var p = e.position && e.position.getValue(v.clock.currentTime); if (p && e.show !== false) n++; } catch (x) {} }; " +
    "v.entities.values.forEach(add); " +
    "for (var i = 0; i < v.dataSources.length; i++) { var d = v.dataSources.get(i); if (d.show) d.entities.values.forEach(add); } " +
    "if (!origin && v.entities.getById && v.entities.getById('gsa-visitor-origin')) origin = true; " +
    // SDR/Mesh pins are billboards in BillboardCollections, not entities. Their bb.id is the item ({ sdr: true }).
    "var prims = v.scene.primitives; " +
    "for (var k = 0; k < prims.length; k++) { " +
    "  var col = prims.get(k); " +
    "  if (!(col instanceof Cesium.BillboardCollection) || col.show === false) continue; " +
    "  for (var j = 0; j < col.length; j++) { var b = col.get(j); if (b && b.position && b.id && b.id.sdr) n++; } " +
    "} " +
    "return 'ready:' + n + ':' + (origin ? 1 : 0); " +
  "})()";

  var APPLY = "(function(){ " +
    "if (typeof state === 'undefined' || !state.viewer || !window.Cesium) return 'wait'; " +
    "var v = state.viewer, C = Cesium, pts = []; " +
    "var add = function(e){ try { var p = e.position && e.position.getValue(v.clock.currentTime); if (p && e.show !== false) pts.push(p); } catch (x) {} }; " +
    "v.entities.values.forEach(add); " +
    "for (var i = 0; i < v.dataSources.length; i++) { var d = v.dataSources.get(i); if (d.show) d.entities.values.forEach(add); } " +
    "var prims = v.scene.primitives; " +
    "for (var k = 0; k < prims.length; k++) { " +
    "  var col = prims.get(k); " +
    "  if (!(col instanceof C.BillboardCollection) || col.show === false) continue; " +
    "  for (var j = 0; j < col.length; j++) { var b = col.get(j); if (b && b.position && b.id && b.id.sdr) pts.push(b.position); } " +
    "} " +
    "var h = (typeof zoomOverviewHeight === 'function') ? zoomOverviewHeight(v) : 18000000; " +
    "var lon = -9, lat = 12; " +
    "if (pts.length) { " +
    "  var sph = C.BoundingSphere.fromPoints(pts); " +
    "  if (sph.radius < 2500000) { var c = C.Cartographic.fromCartesian(sph.center); lon = C.Math.toDegrees(c.longitude); lat = Math.max(-30, Math.min(45, C.Math.toDegrees(c.latitude))); } " +
    "  else { var bs = C.BoundingSphere.fromBoundingSpheres([sph, new C.BoundingSphere(C.Cartesian3.ZERO, 6371000)]); var cc = C.Cartographic.fromCartesian(bs.center); if (C.Cartesian3.magnitude(bs.center) > 1000) { lon = C.Math.toDegrees(cc.longitude); lat = Math.max(-30, Math.min(45, C.Math.toDegrees(cc.latitude))); } h = Math.max(h, bs.radius * 3.2); } " +
    "} " +
    "v.camera.cancelFlight(); " +
    "v.camera.setView({ destination: C.Cartesian3.fromDegrees(lon, lat, h), orientation: { heading: 0, pitch: -C.Math.PI_OVER_TWO, roll: 0 } }); " +
    "return 'done'; " +
  "})()";

  function fit(f) {
    if (done || !phoneMq.matches || !(f.clientWidth > 0 && f.clientWidth < 480)) return;
    var w;
    try { w = f.contentWindow; } catch (e) { return; }
    if (!w) return;
    var res = "wait";
    try { res = w.eval(COLLECT); } catch (e) { res = "wait"; }
    if (typeof res !== "string" || res.indexOf("ready:") !== 0) return;
    if (!readyAt) readyAt = Date.now();
    var parts = res.split(":");
    var count = parseInt(parts[1], 10) || 0;
    var origin = parts[2] === "1";
    if (count === lastCount) stableTicks++; else { lastCount = count; stableTicks = 0; }
    var waited = Date.now() - readyAt;
    // Wait for the startup location pin (or the bounded fallback when the lookup fails),
    // then for the pin count to stop changing, so late pins still shape the centre.
    var startupSettled = origin || waited >= STARTUP_WAIT_MS;
    if (!(startupSettled && stableTicks >= STABLE_TICKS) && waited < HARD_WAIT_MS) return;
    try { res = w.eval(APPLY); } catch (e) { res = "wait"; }
    if (res === "done") done = true;
  }

  function watch() {
    var f = document.querySelector(".sdr-onepage-globe-iframe");
    if (!f) return;
    if (f !== frame) {
      frame = f;
      resetFit();
      gaveUp = false;
      f.addEventListener("load", function () { resetFit(); gaveUp = false; start(); });
    }
    if (!phoneMq.matches) return;
    start();
  }

  // Tablet-sized frames (480px and wider) inside a viewport under 1000px are never fitted,
  // so they are not polled. A hidden frame (width 0) is left alone until it is shown again.
  var gaveUp = false;
  function phoneFrame(f) {
    return !!f && f.clientWidth > 0 && f.clientWidth < 480;
  }

  function start() {
    // Once a frame's fit is done and its tidy grace period has passed, do not poll again.
    if (timer || !frame || settled || gaveUp) return;
    if (!phoneMq.matches || !phoneFrame(frame)) return;
    tries = 0;
    timer = setInterval(function () {
      if (!frame || !frame.isConnected) { clearInterval(timer); timer = null; return; }
      // Hidden (2D Map view) or no longer phone-width: pause without giving up; watch() resumes it.
      if (!phoneMq.matches || !phoneFrame(frame)) { clearInterval(timer); timer = null; return; }
      tidy(frame);
      fit(frame);
      // Keep tidying for a while (the globe adds markup after load), then stop.
      if (++tries > 90 || (done && tries > 20)) {
        clearInterval(timer);
        timer = null;
        if (done) settled = true;
        // Not fitted after the full wait (for example the globe never became ready): stop for good.
        else if (tries > 90) gaveUp = true;
      }
    }, 1000);
  }

  document.addEventListener("click", function () { setTimeout(watch, 100); }, true);
  window.addEventListener("resize", function () { if (frame) { tidy(frame); if (phoneMq.matches) start(); } });
  setInterval(watch, 1500);
  window.SdrPhoneGlobe = { watch: watch };
})();
