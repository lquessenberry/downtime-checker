/* sdr-mesh.app · the 3D globe beside the one-page SDR / Mesh Workbench opens on Aerial
 * (satellite imagery) by default, on desktop and phone (Will, Dec 29 2026).
 * Uses the globe page's own "Aerial photo" basemap (satellite), switched through its own
 * basemap menu, so the globe keeps its imagery and Cesium ion token handling.
 * Applied once per loaded frame; if the user picks another basemap afterwards, it stays.
 * Works with the /app/globe/ -> /globe/ redirect: it only reads the loaded frame.
 */
(function () {
  "use strict";
  if (window.SdrGlobeAerial) return;
  var frame = null, done = false, tries = 0, timer = null;

  function aerial(f) {
    if (done) return;
    var w, d;
    try { w = f.contentWindow; d = f.contentDocument; } catch (e) { return; }
    if (!w || !d) return;
    try {
      var ready = w.eval("typeof state !== 'undefined' && !!state.viewer && !!state.mapReady && document.readyState === 'complete'");
      if (!ready) return;
      var sel = d.getElementById("basemap");
      if (!sel) { done = true; return; }
      var base = w.eval("state.basemap");
      if (base === "satellite") { done = true; return; }
      // Wait until the globe's own startup basemap has settled before switching.
      if (!base || ++tries < 2) return;
      sel.value = "satellite";
      sel.dispatchEvent(new w.Event("change", { bubbles: true }));
      done = true;
    } catch (e) {}
  }

  function start() {
    if (timer || !frame) return;
    var n = 0;
    timer = setInterval(function () {
      if (!frame || !frame.isConnected) { clearInterval(timer); timer = null; return; }
      aerial(frame);
      if (done || ++n > 150) { clearInterval(timer); timer = null; }
    }, 1000);
  }

  function watch() {
    var f = document.querySelector(".sdr-onepage-globe-iframe");
    if (!f || f === frame) return;
    frame = f;
    done = false;
    tries = 0;
    f.addEventListener("load", function () { done = false; tries = 0; start(); });
    start();
  }

  document.addEventListener("click", function () { setTimeout(watch, 100); }, true);
  setInterval(watch, 1500);
  window.SdrGlobeAerial = { watch: watch };
})();
