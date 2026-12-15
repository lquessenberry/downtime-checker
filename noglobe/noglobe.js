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
