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
  // A pre-selected layer starts with the list closed; the Layers button can still open it.
  function openLayers() {
    var W = window.GsaWelcome;
    if (!W || window.matchMedia("(max-width: 800px)").matches) return;
    var q = new URLSearchParams(window.location.search);
    var selected = [q.get("layer"), q.get("on"), q.get("layers")].some(function (v) {
      return !!(v && v.split(",").some(function (k) { return k.trim(); }));
    });
    if (selected) return;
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

/* Dec 17, 2026 (Will, GS-217): wheel and pinch zoom stretched the flat disc instead of
 * zooming it. To sit the disc right of the docked LAYERS list (Dec 16 layout), the view is
 * moved sideways by shifting the 2D frustum left/right, so left is no longer -right.
 * Cesium's 2D zoom (Camera.zoomIn / zoomOut) assumes a centred frustum: it shrinks left and
 * right by the same amount but rebuilds top/bottom from the new right alone, so the height
 * changed faster than the width and the disc stretched; once right crossed 0 it could jump
 * to the closest zoom. (Desktop wheel, and pinch on landscape phones/tablets wider than
 * 800px where the list docks.) While the flat view is off-centre, centre the frustum for
 * Cesium's own zoom, then put the same sideways offset back in proportion to the new width,
 * so Cesium's zoom step and limits are kept and the disc stays round.
 */
(function () {
  "use strict";
  var tries = 0;
  function isFlat2D(cam) {
    try {
      var M = window.GsaFlatEarth;
      return !!(M && M.isActive && M.isActive() && window.Cesium && cam._mode === Cesium.SceneMode.SCENE2D &&
        cam.frustum && cam.frustum.right !== undefined && cam.frustum instanceof Cesium.OrthographicOffCenterFrustum);
    } catch (e) { return false; }
  }
  function wrapZoom(cam, name) {
    var orig = cam[name];
    if (typeof orig !== "function" || orig._ngZoom) return;
    var wrapped = function () {
      var f = cam.frustum;
      if (!isFlat2D(cam)) return orig.apply(this, arguments);
      var cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2;
      var w0 = f.right - f.left;
      if ((cx === 0 && cy === 0) || !(w0 > 0)) return orig.apply(this, arguments);
      f.left -= cx; f.right -= cx; f.top -= cy; f.bottom -= cy;
      var out = orig.apply(this, arguments);
      var w1 = f.right - f.left;
      var k = w1 > 0 ? w1 / w0 : 1;
      var dx = cx * k, dy = cy * k;
      f.left += dx; f.right += dx; f.top += dy; f.bottom += dy;
      return out;
    };
    wrapped._ngZoom = true;
    cam[name] = wrapped;
  }
  // Safety net: keep the view's width/height ratio equal to the canvas ratio.
  function fixAspect(scene) {
    try {
      var cam = scene.camera;
      if (!isFlat2D(cam)) return;
      var f = cam.frustum;
      var w = f.right - f.left, h = f.top - f.bottom;
      if (!(w > 0) || !(h > 0)) return;
      var canvas = scene.canvas, cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!(cw > 0) || !(ch > 0)) return;
      var want = cw / ch;
      if (Math.abs(w / h - want) <= want * 1e-6) return;
      var nh = w / want, mid = (f.top + f.bottom) / 2;
      f.top = mid + nh / 2;
      f.bottom = mid - nh / 2;
    } catch (e) { /* leave the view as it is */ }
  }
  function hook() {
    var M = window.GsaFlatEarth;
    var v = M && M.viewer && M.viewer();
    if (!v || !v.scene) { if (++tries < 600) setTimeout(hook, 100); return; }
    wrapZoom(v.scene.camera, "zoomIn");
    wrapZoom(v.scene.camera, "zoomOut");
    v.scene.preRender.addEventListener(function () { fixAspect(v.scene); });
    v.scene.requestRender();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
})();
