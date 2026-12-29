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
  var frame = null, done = false, tries = 0, timer = null;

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
      var css = f.clientWidth > 0 && f.clientWidth < 480 ? "@media (max-width: 479px){header.hud-top{background:none;background-image:none}}" : "";
      if (st.textContent !== css) st.textContent = css;
    } catch (e) {}
  }

  function fit(f) {
    if (done || !phoneMq.matches || !(f.clientWidth > 0 && f.clientWidth < 480)) return;
    var w;
    try { w = f.contentWindow; } catch (e) { return; }
    if (!w) return;
    var res = "wait";
    try {
      // `state` is the globe page's own top-level variable; eval runs in that page.
      res = w.eval("(function(){ " +
        "if (typeof state === 'undefined' || !state.viewer || !window.Cesium || document.readyState !== 'complete') return 'wait'; " +
        "var v = state.viewer, C = Cesium, pts = []; " +
        "var add = function(e){ try { var p = e.position && e.position.getValue(v.clock.currentTime); if (p && e.show !== false) pts.push(p); } catch (x) {} }; " +
        "v.entities.values.forEach(add); " +
        "for (var i = 0; i < v.dataSources.length; i++) { var d = v.dataSources.get(i); if (d.show) d.entities.values.forEach(add); } " +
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
      "})()");
    } catch (e) { res = "wait"; }
    if (res === "done") done = true;
  }

  // Aerial (satellite imagery) by default in the workbench globe, desktop and phone
  // (Will, Dec 29 2026). Uses the globe page's own "Aerial photo" basemap (satellite),
  // switched through its own basemap menu, so the globe keeps its imagery and token handling.
  // Applied once per loaded frame; if the user picks another basemap afterwards, it stays.
  var aerialDone = false, aerialTries = 0;
  function aerial(f) {
    if (aerialDone) return;
    var w, d;
    try { w = f.contentWindow; d = f.contentDocument; } catch (e) { return; }
    if (!w || !d) return;
    try {
      var ready = w.eval("typeof state !== 'undefined' && !!state.viewer && !!state.mapReady && document.readyState === 'complete'");
      if (!ready) return;
      var sel = d.getElementById("basemap");
      if (!sel) { aerialDone = true; return; }
      var base = w.eval("state.basemap");
      if (base === "satellite") { aerialDone = true; return; }
      // Wait until the globe's own startup basemap has settled before switching.
      if (!base || ++aerialTries < 2) return;
      sel.value = "satellite";
      sel.dispatchEvent(new w.Event("change", { bubbles: true }));
      aerialDone = true;
    } catch (e) {}
  }

  function watch() {
    var f = document.querySelector(".sdr-onepage-globe-iframe");
    if (!f) return;
    if (f !== frame) {
      frame = f;
      done = false;
      aerialDone = false;
      aerialTries = 0;
      f.addEventListener("load", function () { done = false; aerialDone = false; aerialTries = 0; start(); });
    }
    start();
  }

  function start() {
    if (timer || !frame) return;
    tries = 0;
    timer = setInterval(function () {
      if (!frame || !frame.isConnected) { clearInterval(timer); timer = null; return; }
      aerial(frame);
      if (phoneMq.matches) {
        tidy(frame);
        fit(frame);
      }
      // Keep tidying for a while (the globe adds markup after load), then stop.
      if (++tries > 150 || (aerialDone && (done || !phoneMq.matches) && tries > 20)) { clearInterval(timer); timer = null; }
    }, 1000);
  }

  document.addEventListener("click", function () { setTimeout(watch, 100); }, true);
  window.addEventListener("resize", function () { if (frame) { tidy(frame); } });
  setInterval(watch, 1500);
  window.SdrPhoneGlobe = { watch: watch };
})();
