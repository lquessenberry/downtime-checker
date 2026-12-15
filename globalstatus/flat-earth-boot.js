/* Global Status: Flat Earth view, boot (always loaded, small).
 *
 * The FLAT button sits next to 3D / 2.5D / 2D for every visitor. Nothing else of the
 * Flat Earth view loads until FLAT is pressed: then flat-earth.js (projection, camera,
 * pick guard), flat-earth-tiles.js (basemap disc), flat-earth-proj.js, flat-earth-geom.js
 * flat-earth-mode.js (app integration) and flat-earth-seasons.js (seasons timeline, off until opened) are fetched in order and FLAT turns on.
 *
 * hostProjection() is handed to the Viewer as mapProjection. It is a plain Cesium
 * GeographicProjection, the same as Cesium's default, so 3D, 2.5D (Columbus View) and
 * 2D are unchanged. Cesium 1.128 keeps the constructor's projection for the life of the
 * scene, so when FLAT loads, flat-earth-mode.js upgrades this same instance to
 * FlatEarth's projection (geographic outside "flat", the disc only in "flat").
 *
 * Kill switch: ?flat=0 hides the button and keeps the files from loading (remembered
 * in this browser); ?flat=1 brings it back.
 *
 * Original code for this project.
 */
(function () {
  "use strict";
  var V = "20261214zz10";
  var FILES = ["flat-earth.js", "flat-earth-tiles.js", "flat-earth-proj.js", "flat-earth-geom.js", "flat-earth-mode.js", "flat-earth-seasons.js"];
  var OFF_KEY = "gsFlatEarthOff";
  var off = false;
  try {
    var q = new URLSearchParams(location.search).get("flat");
    if (q === "0") localStorage.setItem(OFF_KEY, "1");
    else if (q === "1") localStorage.removeItem(OFF_KEY);
    off = localStorage.getItem(OFF_KEY) === "1";
  } catch (e) { off = false; }

  var host = null, viewer = null, opts = {}, loading = null, failed = null;

  function hostProjection() {
    if (off || !window.Cesium || !window.Cesium.GeographicProjection) return undefined;
    try {
      var C = window.Cesium;
      host = new C.GeographicProjection(C.Ellipsoid.default || C.Ellipsoid.WGS84);
      return host;
    } catch (e) { host = null; return undefined; }
  }

  function loadScript(name) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "/" + name + "?v=" + V;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("could not load " + name)); };
      document.head.appendChild(s);
    });
  }
  function load() {
    if (loading) return loading;
    loading = FILES.reduce(function (p, f) { return p.then(function () { return loadScript(f); }); }, Promise.resolve())
      .then(function () {
        var M = window.GsaFlatEarth;
        if (!M || !M.attach(viewer, host, opts)) throw new Error((M && M.stats().error) || "Flat Earth did not start");
      });
    loading.catch(function (e) { failed = e; loading = null; });
    return loading;
  }

  function setBusy(btn, busy) {
    btn.classList.toggle("loading", busy);
    btn.setAttribute("aria-busy", busy ? "true" : "false");
  }
  function onClick(ev) {
    var btn = ev.currentTarget;
    var M = window.GsaFlatEarth;
    // FLAT EARTH goes back to straight down when the disc is tilted.
    if (M && M.isAttached && M.isAttached()) { if (!M.isActive()) M.enter(); else if (M.setTilt && M.tilt() > 0.5) M.setTilt(0); return; }
    setBusy(btn, true);
    load().then(function () { setBusy(btn, false); window.GsaFlatEarth.enter(); })
      .catch(function (e) {
        setBusy(btn, false);
        btn.title = "Flat Earth view could not load. Try again.";
        console.warn("Flat Earth", e);
      });
  }

  // 2.5D beside FLAT EARTH: the disc tilted like a tabletop. From any other view it
  // enters FLAT already tilted; pressed again it goes back to straight down.
  function onTiltClick(ev) {
    var btn = ev.currentTarget;
    function go() {
      var M = window.GsaFlatEarth;
      if (!M.isActive()) M.enter();
      if (M.isActive() && M.setTilt) M.setTilt(M.tilt() > 0.5 ? 0 : 50);
    }
    var M = window.GsaFlatEarth;
    if (M && M.isAttached && M.isAttached()) { go(); return; }
    setBusy(btn, true);
    load().then(function () { setBusy(btn, false); go(); })
      .catch(function (e) {
        setBusy(btn, false);
        btn.title = "Flat Earth view could not load. Try again.";
        console.warn("Flat Earth", e);
      });
  }

  function addButton() {
    var row = document.querySelector(".view-settings .mode-row") || document.querySelector(".mode-row");
    if (!row || document.getElementById("mode-flat")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "mode-flat"; btn.className = "chip";
    btn.setAttribute("aria-pressed", "false");
    btn.title = "Flat Earth: north-polar azimuthal equidistant map (North Pole in the centre, 90\u00b0S at the rim)";
    btn.textContent = "FLAT EARTH";
    btn.addEventListener("click", onClick);
    var tilt = document.createElement("button");
    tilt.type = "button"; tilt.id = "mode-flat-tilt"; tilt.className = "chip";
    tilt.setAttribute("aria-pressed", "false");
    tilt.title = "Flat Earth tilted: the same disc seen at an angle (press again for straight down)";
    tilt.textContent = "2.5D";
    tilt.addEventListener("click", onTiltClick);
    // Its own row under 3D | 2D | 2.5D: FLAT EARTH over two columns, 2.5D in the third.
    var flatRow = document.createElement("div");
    flatRow.className = "mode-row flat-row";
    flatRow.appendChild(btn);
    flatRow.appendChild(tilt);
    row.parentNode.insertBefore(flatRow, row.nextSibling);
  }

  // cesium.js calls this once the Viewer exists. options.dayNight() says whether the
  // DAY / NIGHT (or SUN MOON AND STARS) lighting is on, so the disc can shade night.
  function attach(v, options) {
    if (off || !v || viewer) return false;
    if (!host || v.scene.mapProjection !== host) return false;
    viewer = v; opts = options || {};
    addButton();
    return true;
  }

  window.GsaFlatBoot = {
    version: V, files: FILES.slice(),
    hostProjection: hostProjection, attach: attach, load: load,
    isOff: function () { return off; },
    error: function () { return failed ? String(failed.message || failed) : null; }
  };
})();
