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
  var V = "ng20261221gl1";
  var FILES = ["flat-earth.js", "flat-earth-tiles.js", "flat-earth-proj.js", "flat-earth-geom.js", "flat-earth-mode.js", "flat-earth-seasons.js", "flat-earth-tests.js", "flat-earth-tests-b1.js", "flat-earth-tests-b2.js", "flat-earth-tests-b3.js", "flat-earth-tests-b4.js", "flat-earth-airmap.js"];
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

  // ------------------------------------------------------------ FLAT EARTH layer category
  // Layers marked data-flat-only="<key>" in #group-flat-earth exist only on the Flat Earth
  // disc. Turning one on from 3D, 2D or 2.5D loads and enters Flat Earth first, then turns
  // the layer on. Leaving Flat Earth turns every flat-only layer off. ?flat=0 keeps the
  // category hidden and nothing here runs.
  // Flat-only layers, including the historical tests, live in the one FLAT EARTH category.
  var FLAT_GROUPS = ["group-flat-earth"];
  var flatLayers = {};   // key -> { on: fn, off: fn }
  var pending = {};      // key -> true while Flat Earth is loading for it
  var watching = false;

  function flatGroups() {
    return FLAT_GROUPS.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  }
  function flatOnlyKeys() {
    var keys = [];
    flatGroups().forEach(function (g) {
      Array.prototype.forEach.call(g.querySelectorAll("[data-flat-only]"), function (b) { keys.push(b.getAttribute("data-flat-only")); });
    });
    return keys;
  }
  function layerIsOn(key) {
    var b = document.querySelector('[data-layer-toggle="' + key + '"]');
    return !!(b && b.getAttribute("aria-pressed") === "true");
  }
  function setLayerSwitch(key, on) {
    if (!window.GsaMap || !window.GsaMap.setLayer) return;
    if (layerIsOn(key) !== !!on) window.GsaMap.setLayer(key, !!on, { fly: false });
  }
  function flatIsActive() {
    try { return !!(window.GsaFlatEarth && window.GsaFlatEarth.isActive()); } catch (e) { return false; }
  }
  function applyFlatLayer(key, on) {
    var L = flatLayers[key];
    if (!L) return;
    try { if (on) L.on(); else L.off(); } catch (e) { console.warn("Flat Earth layer", key, e); }
  }
  function watchFlatLayers() {
    if (watching) return;
    var groups = flatGroups();
    if (!groups.length || typeof MutationObserver !== "function") return;
    watching = true;
    var seen = {};
    flatOnlyKeys().forEach(function (k) { seen[k] = layerIsOn(k); });
    new MutationObserver(function () {
      flatOnlyKeys().forEach(function (key) {
        var on = layerIsOn(key);
        if (on === seen[key]) return;
        seen[key] = on;
        if (!on) { pending[key] = false; applyFlatLayer(key, false); return; }
        if (flatIsActive()) { applyFlatLayer(key, true); return; }
        // Not in Flat Earth: switch to it first, then turn the layer on.
        pending[key] = true;
        load().then(function () {
          var M = window.GsaFlatEarth;
          if (!pending[key] || !layerIsOn(key)) return;
          if (!M.isActive()) M.enter();
          pending[key] = false;
          if (M.isActive() && layerIsOn(key)) applyFlatLayer(key, true);
          else setLayerSwitch(key, false);
        }).catch(function () { pending[key] = false; setLayerSwitch(key, false); });
      });
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
  }
  function flatLayersLeft() {
    // Called when Flat Earth is left: flat-only layers turn off cleanly.
    flatOnlyKeys().forEach(function (key) {
      pending[key] = false;
      if (layerIsOn(key)) setLayerSwitch(key, false);
      applyFlatLayer(key, false);
    });
  }
  function showFlatGroup() {
    var groups = flatGroups();
    if (groups.length && !off) { groups.forEach(function (g) { g.hidden = false; }); watchFlatLayers(); }
  }

  window.GsaFlatLayers = {
    // A flat-only layer registers how to turn itself on and off on the disc.
    register: function (key, handlers) {
      flatLayers[key] = handlers || {};
      if (flatIsActive() && layerIsOn(key)) applyFlatLayer(key, true);
    },
    isOn: layerIsOn,
    // The layer turned itself off (its own close button): sync the switch.
    turnedOff: function (key) { pending[key] = false; setLayerSwitch(key, false); },
    left: flatLayersLeft,
    keys: flatOnlyKeys
  };

  // Runs while the page scripts load, before welcome.js builds the LAYERS picker.
  showFlatGroup();

  window.GsaFlatBoot = {
    version: V, files: FILES.slice(),
    hostProjection: hostProjection, attach: attach, load: load,
    isOff: function () { return off; },
    flatLayersLeft: flatLayersLeft,
    error: function () { return failed ? String(failed.message || failed) : null; }
  };
})();
