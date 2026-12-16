/* No Globe (noglobe.app): open straight into the FLAT EARTH view.
 * flat-earth-boot.js adds the FLAT EARTH button once cesium.js has made the Viewer;
 * this presses it as soon as it exists. 3D / 2D / 2.5D stay available in VIEW.
 */
(function () {
  "use strict";
  var tries = 0;
  function go() {
    var btn = document.getElementById("mode-flat");
    if (btn) {
      var M = window.GsaFlatEarth;
      if (M && M.isAttached && M.isAttached() && M.isActive()) return;
      btn.click();
      openLayers();
      return;
    }
    if (++tries < 300) setTimeout(go, 100);
  }
  // Desktop: the FLAT EARTH layer list stays docked on the left. Phones use the LAYERS button.
  function openLayers() {
    var W = window.GsaWelcome;
    if (!W || window.matchMedia("(max-width: 800px)").matches) return;
    setTimeout(function () { try { if (!W.isOpen()) W.open({ noFocus: true }); } catch (e) { /* the LAYERS button still opens it */ } }, 600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
})();

/* Dec 16, 2026 (Will): with the LIST panel gone, the flat disc sits centred in the map area
 * to the right of the docked LAYERS list on desktop, so the list does not cover it.
 * Phones (800px and less) keep the disc centred on screen. Applied whenever the disc is
 * framed whole: at load, reset / home, zoom-slider OUT, and when a test frames the whole disc.
 */
(function () {
  "use strict";
  var EPS = 1e-6;
  function layersInset(canvasW) {
    if (window.matchMedia("(max-width: 800px)").matches) return 0;
    var w = document.getElementById("welcome");
    if (!w || w.hidden || !w.classList.contains("is-docked")) return 0;
    var card = w.querySelector(".welcome-card");
    if (!card) return 0;
    var r = card.getBoundingClientRect();
    return r.width > 0 && r.width < canvasW * 0.6 ? r.right : 0;
  }
  function shiftForLayers(viewer) {
    try {
      var cam = viewer && viewer.scene && viewer.scene.camera;
      var f = cam && cam.frustum;
      if (!f || !window.Cesium || !(f instanceof Cesium.OrthographicOffCenterFrustum)) return;
      var canvas = viewer.scene.canvas;
      var cw = canvas.clientWidth;
      if (!(cw > 0)) return;
      var span = f.right - f.left;
      // Move the view window left by half the covered strip, so the disc centre lands in the
      // middle of the uncovered area. The view width (zoom) is unchanged.
      var d = span * layersInset(cw) / (2 * cw);
      f.left -= d;
      f.right -= d;
      viewer.scene.requestRender();
    } catch (e) { /* framing stays as it was */ }
  }
  function wrapFE() {
    var FE = window.FlatEarth;
    if (!FE || typeof FE.frameDisc !== "function") return false;
    if (FE.frameDisc._ngShift) return true;
    var orig = FE.frameDisc;
    var wrapped = function (viewer) {
      var out = orig.apply(this, arguments);
      shiftForLayers(viewer);
      return out;
    };
    wrapped._ngShift = true;
    FE.frameDisc = wrapped;
    return true;
  }
  function wrapTests() {
    var T = window.GsaFlatEarthTests;
    if (!T || typeof T.focus !== "function") return false;
    if (T.focus._ngShift) return true;
    var orig = T.focus;
    var wrapped = function (points) {
      var out = orig.apply(this, arguments);
      try {
        var v = window.GsaFlatEarth && window.GsaFlatEarth.viewer && window.GsaFlatEarth.viewer();
        if (v) shiftForLayers(v);
      } catch (e) { /* ignore */ }
      return out;
    };
    wrapped._ngShift = true;
    T.focus = wrapped;
    return true;
  }
  var tries = 0;
  (function wait() {
    var a = wrapFE(), b = wrapTests();
    if ((!a || !b) && ++tries < 600) setTimeout(wait, 100);
  })();
  // The LAYERS list docks shortly after load, and can be closed or reopened later.
  function reframeIfWhole() {
    try {
      var M = window.GsaFlatEarth;
      if (!M || !M.isActive || !M.isActive()) return;
      var v = M.viewer && M.viewer();
      if (!v) return;
      var f = v.scene.camera.frustum;
      if (!f || f.right === undefined) return;
      // Whole-disc view: the view is at least as wide as the framed disc.
      var canvas = v.scene.canvas, cw = canvas.clientWidth, ch = canvas.clientHeight;
      var RIM = Math.PI * 6378137;
      var short = Math.min(cw, ch);
      var framedSpanShort = 2 * RIM * 1.04;
      var spanShort = cw >= ch ? (f.top - f.bottom) : (f.right - f.left);
      if (spanShort >= framedSpanShort * 0.98) window.FlatEarth.frameDisc(v);
    } catch (e) { /* ignore */ }
  }
  function watchWelcome() {
    var w = document.getElementById("welcome");
    if (!w) { setTimeout(watchWelcome, 200); return; }
    var last = null;
    new MutationObserver(function () {
      var key = (w.hidden ? "h" : "s") + (w.classList.contains("is-docked") ? "d" : "");
      if (key !== last) { last = key; setTimeout(reframeIfWhole, 50); }
    }).observe(w, { attributes: true, attributeFilter: ["hidden", "class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchWelcome);
  else watchWelcome();
  window.addEventListener("resize", function () { setTimeout(reframeIfWhole, 150); });
})();
