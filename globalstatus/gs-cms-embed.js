/**
 * Public landing embed for the stage globe.
 *
 * Loaded beside gs-cms-preview.js. This file runs only for ?embed=1
 * (product-landing beauty shots and the Nuke Me demo). Admin preview
 * (?preview=1, token, snapshot, live patch) stays in gs-cms-preview.js.
 * Embed reads #gs-shot= (basemap, layers, camera) and does not need a token.
 *
 * Neither mode plays the boot splash or welcome dive. Embed also hides the
 * app HUD so the landing can show the globe edge to edge. A gs-preview:play
 * message runs the Little Boy demo on the visitor's location and locks the
 * beauty-shot camera so the blast can finish.
 */
(function (root) {
  "use strict";
  var params;
  try { params = new URLSearchParams(root.location.search); } catch (e) { return; }
  var preview = false;
  var embed = params.get("embed") === "1";
  if (!embed) return;

  var BASEMAP_HINT = {
    satellite: "World_Imagery",
    sentinel: "s2cloudless",
    night: "VIIRS_CityLights",
    marble: "BlueMarble",
    streets: "World_Street_Map",
    osm: "openstreetmap.org",
    natural: "NaturalEarth",
  };

  function cmsOrigin() {
    try {
      var meta = document.querySelector('meta[name="gs-cms-preview-origin"]');
      if (meta && meta.content) return String(meta.content).replace(/\/$/, "");
    } catch (e) { /* ignore */ }
    try {
      if (document.referrer) return new URL(document.referrer).origin;
    } catch (e) { /* ignore */ }
    return "https://globalstatus-cms.ddev.site";
  }

  var CMS = cmsOrigin();
  var parentWin = root.parent && root.parent !== root ? root.parent : root.opener;
  var token = "";
  var pendingFocus = null;
  var appliedSig = "";
  var focusEntity = null;
  var basemapTries = 0;
  var demoLock = false;
  var basemapAsked = "";

  function killIntro() {
    try {
      root.__bootSkipped = 1;
      root.__bootLogDone = 1;
      document.documentElement.classList.add("gs-preview-embed");
      document.documentElement.classList.remove("welcome-pending");
      document.body.classList.remove("welcome-open", "welcome-intro", "welcome-spin");
    } catch (e) { /* ignore */ }
    var splash = document.getElementById("boot-splash");
    if (splash) {
      splash.classList.add("is-quick", "is-done");
      splash.dataset.done = "1";
      try { splash.remove(); } catch (e2) { splash.style.display = "none"; }
    }
    var welcome = document.getElementById("welcome");
    if (welcome) {
      welcome.hidden = true;
      welcome.setAttribute("hidden", "");
    }
    try {
      var v = document.getElementById("boot-video");
      if (v) { v.pause(); v.removeAttribute("autoplay"); }
    } catch (e) { /* ignore */ }
    try {
      if (typeof root.skipIntro === "function") root.skipIntro();
    } catch (e) { /* ignore */ }
    try {
      if (typeof root.__dismissBootSplash === "function") root.__dismissBootSplash();
    } catch (e) { /* ignore */ }
    try {
      if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
      if (root.GsaWelcome && root.GsaWelcome.close) root.GsaWelcome.close();
    } catch (e) { /* ignore */ }
  }

  function hideEmbedChrome() {
    if (!embed || document.getElementById("gs-embed-chrome")) return;
    document.documentElement.classList.add("gs-embed-shot");
    var style = document.createElement("style");
    style.id = "gs-embed-chrome";
    style.textContent = [
      "html.gs-embed-shot .hud-top,",
      "html.gs-embed-shot .hud-bot,",
      "html.gs-embed-shot .rail,",
      "html.gs-embed-shot .feed-col,",
      "html.gs-embed-shot .cesium-viewer-toolbar,",
      "html.gs-embed-shot .cesium-viewer-fullscreenContainer,",
      "html.gs-embed-shot .earth-zoom,",
      "html.gs-embed-shot .zoom-slider,",
      "html.gs-embed-shot .traffic-switch,",
      "html.gs-embed-shot .air-filters,",
      "html.gs-embed-shot .ship-filters,",
      "html.gs-embed-shot #welcome,",
      "html.gs-embed-shot #licence-ack,",
      "html.gs-embed-shot .cesium-widget-credits,",
      "html.gs-embed-shot .cesium-credit-lightbox,",
      "html.gs-embed-shot #boot-splash,",
      "html.gs-embed-shot .nk-legend,",
      "html.gs-embed-shot #effects-hud,",
      "html.gs-embed-shot #effects-results,",
      "html.gs-embed-shot #effects-ring-card,",
      "html.gs-embed-shot #effects-reopen,",
      "html.gs-embed-shot #open-effects-hud,",
      "html.gs-embed-shot #selected,",
      "html.gs-embed-shot #outage-card,",
      "html.gs-embed-shot #hunger-card,",
      "html.gs-embed-shot #hz-card,",
      "html.gs-embed-shot #aircraft-card,",
      "html.gs-embed-shot #conflict-card,",
      "html.gs-embed-shot .panel-backdrop,",
      "html.gs-embed-shot #open-view,",
      "html.gs-embed-shot #earth-spin,",
      "html.gs-embed-shot .view-settings,",
      "html.gs-embed-shot #effects-gz-label:empty,",
      "html.gs-embed-shot .gsa-locate-note{display:none!important}",
      // The hidden HUD still reserved a 64px top row: let the globe fill it.
      "html.gs-embed-shot .stage{position:fixed!important;inset:0!important;width:auto!important;height:auto!important}",
    ].join("");
    (document.head || document.documentElement).appendChild(style);
  }

  function takeToken() {
    var hash = root.location.hash || "";
    var m = /(?:^|#|&)gs-preview=([^&]+)/.exec(hash);
    if (m) {
      token = decodeURIComponent(m[1]);
      try { root.sessionStorage.setItem("gs-preview-token", token); } catch (e) { /* private */ }
      try { root.history.replaceState(null, "", root.location.pathname + root.location.search); } catch (e) { /* ignore */ }
      return token;
    }
    try { token = root.sessionStorage.getItem("gs-preview-token") || ""; } catch (e) { token = ""; }
    return token;
  }

  function readShot() {
    var hash = root.location.hash || "";
    var m = /(?:^|#|&)gs-shot=([^&]+)/.exec(hash);
    if (!m) return null;
    try {
      var data = JSON.parse(decodeURIComponent(m[1]));
      if (!data || typeof data !== "object") return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function post(msg) {
    if (!parentWin) return;
    msg.v = 1;
    try { parentWin.postMessage(msg, CMS); } catch (e) { /* navigating */ }
  }

  function snapshot() {
    token = takeToken();
    if (!token) {
      post({ type: "gs-preview:error", error: "no token" });
      return Promise.resolve(null);
    }
    return fetch(CMS + "/gs/preview/v1/snapshot", {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      headers: { "Content-Type": "text/plain" },
      body: token,
    }).then(function (r) {
      if (r.status === 401) {
        post({ type: "gs-preview:expired" });
        throw new Error("expired");
      }
      if (!r.ok) throw new Error("snapshot " + r.status);
      return r.json();
    }).then(function (j) {
      root.__gsPreviewCatalog = j;
      return j;
    }).catch(function (err) {
      post({ type: "gs-preview:error", error: String(err && err.message ? err.message : err).slice(0, 80) });
      return null;
    });
  }

  function viewerOf(map) {
    try { return map && typeof map.viewer === "function" ? map.viewer() : null; } catch (e) { return null; }
  }

  function whenViewer(fn) {
    var n = 0;
    (function tick() {
      var map = root.GsaMap;
      if (map && root.Cesium && viewerOf(map)) {
        fn();
        return;
      }
      if (++n > 240) {
        fn();
        return;
      }
      root.setTimeout(tick, 100);
    })();
  }

  function providerUrl(provider) {
    if (!provider) return "";
    try {
      if (typeof provider.url === "string") return provider.url;
      if (provider.url && typeof provider.url.url === "string") return provider.url.url;
      if (provider._resource && typeof provider._resource.url === "string") return provider._resource.url;
    } catch (e) { /* ignore */ }
    return "";
  }

  function basemapReady(id) {
    var hint = BASEMAP_HINT[id];
    if (!hint) return false;
    var viewer = viewerOf(root.GsaMap);
    if (!viewer || !viewer.imageryLayers || !viewer.imageryLayers.get) return false;
    var url = providerUrl(viewer.imageryLayers.get(0) && viewer.imageryLayers.get(0).imageryProvider);
    return url.indexOf(hint) !== -1;
  }

  function basemapKnown(id) {
    var sel = document.getElementById("basemap");
    if (!sel || !sel.options) return false;
    for (var i = 0; i < sel.options.length; i += 1) {
      if (sel.options[i].value === id) return true;
    }
    return false;
  }

  // EOX Sentinel-2 cloudless is disabled here (CC BY-NC-SA). A shot that still
  // names it has no #basemap option, so setBasemap used to no-op, basemapReady
  // stayed false, and the eight retries returned before any layer turned on.
  // Use the aerial photo this globe actually serves.
  function playableBasemap(id) {
    if (id === "sentinel" && !basemapKnown("sentinel") && basemapKnown("satellite")) return "satellite";
    return id;
  }

  function setBasemap(id) {
    if (!id) return;
    try {
      // The #basemap change listener is attached in hookUi(), after the
      // viewer exists. Calling applyBasemap directly avoids that race.
      // A second call restarts the swap and wipes overlays still loading.
      if (root.GsaMap && typeof root.GsaMap.setBasemap === "function") {
        if (basemapAsked === id) return;
        basemapAsked = id;
        root.GsaMap.setBasemap(id);
        return;
      }
    } catch (e) { basemapAsked = ""; }
    var sel = document.getElementById("basemap");
    if (!sel || !basemapKnown(id)) return;
    sel.value = id;
    try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) { /* ignore */ }
  }

  function spanDeg(b) {
    var lon = Math.abs(b.e - b.w);
    if (lon > 180) lon = 360 - lon;
    return Math.max(lon, Math.abs(b.n - b.s));
  }

  function lookAt(focus) {
    var map = root.GsaMap;
    var viewer = viewerOf(map);
    var C = root.Cesium;
    if (!viewer || !C || !viewer.camera) return false;
    try {
      if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
      else viewer.camera.cancelFlight();
    } catch (e) { /* ignore */ }
    var dest = null;
    var orient = { heading: 0, pitch: -C.Math.PI_OVER_TWO, roll: 0 };
    var layers = focus.layers || [];
    try {
      var view = focus.view;
      if (view && Number.isFinite(view.lon) && Number.isFinite(view.lat)) {
        var alt = Number.isFinite(view.alt) ? view.alt : 2000000;
        dest = C.Cartesian3.fromDegrees(view.lon, view.lat, alt);
        orient = {
          heading: Number.isFinite(view.heading) ? C.Math.toRadians(view.heading) : 0,
          pitch: Number.isFinite(view.pitch) ? C.Math.toRadians(view.pitch) : -C.Math.PI_OVER_TWO,
          roll: 0,
        };
      } else if (focus.point && Number.isFinite(focus.point.lon) && Number.isFinite(focus.point.lat)) {
        dest = C.Cartesian3.fromDegrees(focus.point.lon, focus.point.lat, 450000);
      } else if (focus.bbox) {
        var b = focus.bbox;
        var sp = spanDeg(b);
        if (sp > 80) {
          // World-scale boxes are mostly ocean at the centroid. Sit over land
          // inside the box so a raster like GPWv4 actually reads.
          var lon = 78;
          var lat = 22;
          var altBox = 3800000;
          if (layers.indexOf("uspop") !== -1) {
            lon = -96;
            lat = 39;
            altBox = 3200000;
          } else if (layers.indexOf("worldpop") === -1) {
            lon = (b.w + b.e) / 2;
            lat = Math.max(b.s + 8, Math.min(b.n - 8, 25));
            altBox = 5800000;
          }
          dest = C.Cartesian3.fromDegrees(lon, lat, altBox);
        } else {
          dest = C.Rectangle.fromDegrees(b.w, b.s, b.e, b.n);
        }
      }
      if (!dest) return false;
      var dur = Number(focus.fly);
      if (Number.isFinite(dur) && dur > 0 && viewer.camera.flyTo) {
        viewer.camera.flyTo({
          destination: dest,
          orientation: orient,
          duration: dur > 4 ? 4 : dur,
        });
      } else {
        viewer.camera.setView({ destination: dest, orientation: orient });
      }
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
      return true;
    } catch (e) {
      return false;
    }
  }

  function revealLayers(keys) {
    for (var i = 0; i < keys.length; i += 1) {
      var el = document.querySelector('[data-layer-toggle="' + keys[i] + '"], [data-xl-toggle="' + keys[i] + '"]');
      if (!el) continue;
      var d = el.closest("details");
      while (d) {
        d.open = true;
        d = d.parentElement ? d.parentElement.closest("details") : null;
      }
    }
  }

  function turnOn(key) {
    var map = root.GsaMap;
    try { if (map && map.setLayer) map.setLayer(key, true, { fly: false }); } catch (e) { /* unknown */ }
    try {
      if (root.GsaExtraLayers && typeof root.GsaExtraLayers.setActive === "function") {
        root.GsaExtraLayers.setActive(key, true);
      }
    } catch (e) { /* extra pack */ }
  }

  function turnOff(key) {
    var map = root.GsaMap;
    try { if (map && map.setLayer) map.setLayer(key, false, { fly: false }); } catch (e) { /* unknown */ }
    try {
      if (root.GsaExtraLayers && typeof root.GsaExtraLayers.setActive === "function") {
        root.GsaExtraLayers.setActive(key, false);
      }
    } catch (e) { /* extra pack */ }
  }

  // Layers the embed turned on. A tour slide replaces this set so the last
  // layer does not stay piled on the next one.
  var shownKeys = [];

  function showOnly(keys) {
    var keep = {};
    for (var i = 0; i < keys.length; i += 1) keep[keys[i]] = true;
    for (var j = 0; j < shownKeys.length; j += 1) {
      if (!keep[shownKeys[j]]) turnOff(shownKeys[j]);
    }
    for (var k = 0; k < keys.length; k += 1) {
      if (shownKeys.indexOf(keys[k]) === -1) turnOn(keys[k]);
    }
    shownKeys = keys.slice();
  }

  function markPoint(focus) {
    var map = root.GsaMap;
    var viewer = viewerOf(map);
    var C = root.Cesium;
    if (!viewer || !C || !focus.point) return;
    if (focusEntity) {
      try { viewer.entities.remove(focusEntity); } catch (e) { /* gone */ }
      focusEntity = null;
    }
    try {
      focusEntity = viewer.entities.add({
        name: focus.label || "focus",
        position: C.Cartesian3.fromDegrees(focus.point.lon, focus.point.lat),
        point: {
          pixelSize: 16,
          color: C.Color.fromCssColorString("#33ff66"),
          outlineColor: C.Color.fromCssColorString("#041208"),
          outlineWidth: 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: String(focus.label || ""),
          font: "12px ui-monospace, monospace",
          fillColor: C.Color.fromCssColorString("#e8ffe8"),
          outlineColor: C.Color.fromCssColorString("#041208"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(14, 0),
          horizontalOrigin: C.HorizontalOrigin.LEFT,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) { /* entity add */ }
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function selectLittleBoy() {
    var fx = root.GsaEffectsRadius;
    var sel = document.getElementById("effects-weapon");
    if (sel && sel.options) {
      for (var i = 0; i < sel.options.length; i += 1) {
        if (/little boy/i.test(sel.options[i].text || "")) {
          sel.selectedIndex = i;
          try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) { /* ignore */ }
          var burst = document.getElementById("effects-burst");
          if (burst) burst.value = "air";
          return true;
        }
      }
    }
    if (fx && typeof fx.setInputs === "function") fx.setInputs(15, 1, "air");
    return false;
  }

  function originFix() {
    try {
      var o = root.GsaOrigin && root.GsaOrigin.get && root.GsaOrigin.get();
      if (o && num(o.lon) !== null && num(o.lat) !== null) return { lon: o.lon, lat: o.lat, approximate: !!o.approx };
    } catch (e) { /* ignore */ }
    return null;
  }

  function flyDemo(lon, lat) {
    var viewer = viewerOf(root.GsaMap);
    var C = root.Cesium;
    if (!viewer || !C || !viewer.camera) return;
    try {
      if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera();
      else viewer.camera.cancelFlight();
    } catch (e) { /* ignore */ }
    try {
      viewer.camera.flyTo({
        destination: C.Cartesian3.fromDegrees(lon, lat - 0.12, 42000),
        orientation: {
          heading: C.Math.toRadians(6),
          pitch: C.Math.toRadians(-52),
          roll: 0,
        },
        duration: 2.4,
      });
    } catch (e) { /* ignore */ }
  }

  function armDemo(m) {
    demoLock = true;
    whenViewer(function () {
      var fx = root.GsaEffectsRadius;
      var map = root.GsaMap;
      if (!map || !fx || !viewerOf(map)) {
        post({ type: "gs-preview:play-error", error: "globe" });
        return;
      }
      if (!basemapReady("satellite")) setBasemap("satellite");
      turnOn("effects");
      try { fx.hideHud(); } catch (e) { /* ignore */ }
      try { fx.setMuted(true); } catch (e) { /* ignore */ }
      selectLittleBoy();
      var lon = num(m.lon);
      var lat = num(m.lat);
      var approximate = false;
      var placed = 0;
      function place() {
        selectLittleBoy();
        try { fx.hideHud(); } catch (e) { /* keep the embed HUD hidden */ }
        if (lon === null || lat === null) {
          var fix = originFix();
          if (fix) {
            lon = fix.lon;
            lat = fix.lat;
            approximate = true;
          }
        }
        if (lon !== null && lat !== null && typeof fx.setGroundZero === "function") {
          try { fx.setGroundZero(lon, lat); } catch (e) { /* source not ready */ }
          var gz = fx.getGroundZero && fx.getGroundZero();
          if (gz && Math.abs(gz.lon - lon) < 0.0001 && Math.abs(gz.lat - lat) < 0.0001) {
            flyDemo(lon, lat);
            post({ type: "gs-preview:armed", lon: lon, lat: lat, approximate: approximate });
            return;
          }
        }
        if (++placed < 20) {
          root.setTimeout(place, 300);
          return;
        }
        if (lon !== null && lat !== null) {
          flyDemo(lon, lat);
          post({ type: "gs-preview:armed", lon: lon, lat: lat, approximate: true });
          return;
        }
        post({ type: "gs-preview:play-error", error: "location" });
      }
      place();
    });
  }

  function launchDemo() {
    demoLock = true;
    var tries = 0;
    function go() {
      var fx = root.GsaEffectsRadius;
      var gz = fx && fx.getGroundZero && fx.getGroundZero();
      if (!fx || !gz) {
        if (++tries < 15) {
          root.setTimeout(go, 200);
          return;
        }
        post({ type: "gs-preview:play-error", error: "launch" });
        return;
      }
      selectLittleBoy();
      try { fx.setMuted(true); } catch (e) { /* ignore */ }
      try { fx.hideHud(); } catch (e) { /* ignore */ }
      var ok = false;
      try { ok = fx.submit() === true; } catch (e) { ok = false; }
      if (!ok) {
        post({ type: "gs-preview:play-error", error: "launch" });
        return;
      }
      var last = fx.getLastEffects ? fx.getLastEffects() : null;
      post({
        type: "gs-preview:launched",
        yieldLine: last && last.yieldLine ? String(last.yieldLine) : "15 kt",
      });
    }
    go();
  }

  function applyFocus(focus, force) {
    if (demoLock || !focus) return;
    pendingFocus = focus;
    whenViewer(function () {
      if (demoLock) return;
      killIntro();
      hideEmbedChrome();
      var map = root.GsaMap;
      if (!map) return;
      var layers = focus.layers || [];
      var sig = (focus.basemap || "") + "|" + layers.join(",") + "|" + JSON.stringify(focus.view || null) + "|" + JSON.stringify(focus.bbox || null) + "|" + JSON.stringify(focus.point || null);
      // Same shot already stuck. Boot retries pass force and would cancel a
      // tour fly if they reapplied it.
      if (sig === appliedSig) return;
      // applyBasemap() wipes every imagery layer, and world population will
      // not add itself again after that. Hold the overlays until the new
      // basemap is actually layer 0, then turn them on once.
      var basemap = playableBasemap(focus.basemap);
      if (basemap && !basemapReady(basemap) && basemapTries < 8) {
        setBasemap(basemap);
        basemapTries += 1;
        lookAt(focus);
        return;
      }
      showOnly(layers);
      revealLayers(layers);
      var flew = lookAt(focus);
      if (!flew && layers[0]) turnOn(layers[0]);
      if (focus.point) markPoint(focus);
      if (viewerOf(map)) { appliedSig = sig; appliedAt = Date.now(); okChecks = 0; wireHandshake(); }
    });
  }


  // ---- Landing handshake (embed only) -------------------------------------
  // Tells the landing page when the globe has really loaded its tiles, when it
  // is in trouble, and lets the landing pause drawing while scrolled away.
  // The landing keeps its baked poster on anything but a clean "loaded".
  var hsDone = false;
  var hsWired = false;
  var tileErrCount = 0;
  var tileErrLast = 0;
  var appliedAt = 0;
  var okChecks = 0;
  var ringEntities = [];

  function setRender(on) {
    var viewer = viewerOf(root.GsaMap);
    if (!viewer) return;
    try {
      viewer.useDefaultRenderLoop = on;
      if (on && viewer.scene) viewer.scene.requestRender();
    } catch (e) { /* ignore */ }
  }

  // Pixel dots, labels and billboards read small at landing size. Scale them
  // once per object. Duck-typed: the bundled Cesium is minified.
  function enlarge() {
    var viewer = viewerOf(root.GsaMap);
    if (!viewer) return;
    var seen = 0;
    function bump(p) {
      if (!p || p._gsBig) return;
      try {
        if (typeof p.pixelSize === "number") { p.pixelSize = Math.min(24, p.pixelSize * 1.9 + 2); p._gsBig = 1; seen++; }
        else if ("text" in p && "font" in p) { p.scale = (typeof p.scale === "number" ? p.scale : 1) * 1.5; p._gsBig = 1; seen++; }
        else if ("image" in p && typeof p.scale === "number") { p.scale = p.scale * 1.35; p._gsBig = 1; seen++; }
      } catch (e) { /* read-only */ }
    }
    function walk(c, depth) {
      if (!c || depth > 3) return;
      try {
        if (typeof c.length === "number" && typeof c.get === "function") {
          for (var i = 0; i < c.length && i < 5000; i += 1) {
            var it = c.get(i);
            if (it && typeof it.length === "number" && typeof it.get === "function") walk(it, depth + 1);
            else bump(it);
          }
        }
      } catch (e) { /* ignore */ }
    }
    walk(viewer.scene.primitives, 0);
    try {
      for (var d = 0; d < viewer.dataSources.length; d += 1) {
        var vals = viewer.dataSources.get(d).entities.values;
        for (var k = 0; k < vals.length && k < 3000; k += 1) {
          var e = vals[k];
          if (e._gsBig) continue;
          e._gsBig = 1;
          if (e.label) { var sc = e.label.scale && e.label.scale.getValue ? e.label.scale.getValue() : 1; e.label.scale = (sc || 1) * 1.5; seen++; }
          if (e.point && e.point.pixelSize && e.point.pixelSize.getValue) { e.point.pixelSize = Math.min(24, e.point.pixelSize.getValue() * 1.9 + 2); seen++; }
          if (e.billboard) { var bs = e.billboard.scale && e.billboard.scale.getValue ? e.billboard.scale.getValue() : 1; e.billboard.scale = (bs || 1) * 1.35; seen++; }
        }
      }
    } catch (e2) { /* ignore */ }
    if (seen && viewer.scene.requestRender) viewer.scene.requestRender();
  }

  function wireHandshake() {
    if (hsWired) return;
    var viewer = viewerOf(root.GsaMap);
    if (!viewer) return;
    hsWired = true;
    var dpr = root.devicePixelRatio || 1;
    try { viewer.resolutionScale = Math.min(1, 1.5 / dpr); } catch (e) { /* ignore */ }
    try {
      viewer.scene.canvas.addEventListener("webglcontextlost", function (ev) {
        try { ev.preventDefault(); } catch (e) { /* ignore */ }
        post({ type: "gs-preview:lost" });
      }, false);
    } catch (e) { /* ignore */ }
    function hook(provider) {
      try {
        if (provider && provider.errorEvent && !provider._gsHook) {
          provider._gsHook = 1;
          provider.errorEvent.addEventListener(function (err) {
            tileErrCount += 1;
            // Cesium retries a failed tile; do not flood the parent.
            var now = Date.now();
            if (now - tileErrLast > 500) { tileErrLast = now; post({ type: "gs-preview:tile-error", count: tileErrCount }); }
            return err;
          });
        }
      } catch (e) { /* ignore */ }
    }
    try {
      var layers = viewer.imageryLayers;
      for (var i = 0; i < layers.length; i += 1) hook(layers.get(i).imageryProvider);
      layers.layerAdded.addEventListener(function (layer) {
        if (layer.imageryProvider) hook(layer.imageryProvider);
        else if (layer.readyEvent) layer.readyEvent.addEventListener(function (p) { hook(p); });
      });
    } catch (e) { /* ignore */ }
    // Loaded = the shot is applied, the basemap is layer 0, and Cesium has no
    // tiles queued on three checks in a row (a camera move needs a frame to
    // queue its tiles, so a single "tilesLoaded" can be a false positive).
    var timer = root.setInterval(function () {
      if (hsDone) { root.clearInterval(timer); return; }
      var v = viewerOf(root.GsaMap);
      if (!v || !appliedSig || Date.now() - appliedAt < 1200) { okChecks = 0; return; }
      var g = v.scene && v.scene.globe;
      if (g && g.tilesLoaded && !(v.scene.primitives && false)) okChecks += 1; else okChecks = 0;
      if (okChecks >= 3) {
        hsDone = true;
        enlarge();
        post({ type: "gs-preview:tiles", loaded: true });
      }
    }, 400);
    [1500, 3500, 7000, 12000].forEach(function (ms) { root.setTimeout(enlarge, ms); });
  }

  // Schematic ring preview for Nuke Me before the real demo. Rings are spaced
  // evenly around the view centre, in the order and colours of the published
  // Damage zones. Not a blast model and not to scale.
  function clearRings() {
    var viewer = viewerOf(root.GsaMap);
    if (!viewer) return;
    ringEntities.forEach(function (e) { try { viewer.entities.remove(e); } catch (x) { /* gone */ } });
    ringEntities = [];
    if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
  }

  function previewRings(zones) {
    var viewer = viewerOf(root.GsaMap);
    var C = root.Cesium;
    if (!viewer || !C || !zones || !zones.length) return;
    clearRings();
    var canvas = viewer.scene.canvas;
    var hit = viewer.camera.pickEllipsoid(new C.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2), viewer.scene.globe.ellipsoid);
    if (!hit) return;
    var carto = C.Cartographic.fromCartesian(hit);
    var range = C.Cartesian3.distance(viewer.camera.positionWC, hit);
    var outer = Math.max(8000, range * 0.32);
    var n = Math.min(zones.length, 8);
    for (var k = n - 1; k >= 0; k -= 1) {
      var r = n === 1 ? outer : outer * 0.12 + ((outer - outer * 0.12) * k) / (n - 1);
      var col = C.Color.fromCssColorString(String(zones[k].color || "#ff9500"));
      // Ground-clamped fill plus a clamped outline (ground fills have no outline).
      ringEntities.push(viewer.entities.add({
        position: C.Cartesian3.fromRadians(carto.longitude, carto.latitude),
        ellipse: { semiMajorAxis: r, semiMinorAxis: r, height: 120, material: col.withAlpha(0.18) },
      }));
      var pts = [];
      for (var a = 0; a <= 96; a += 1) {
        var th = (a / 96) * Math.PI * 2;
        var dLat = (r * Math.cos(th)) / 6371008.8;
        var dLon = (r * Math.sin(th)) / (6371008.8 * Math.max(0.05, Math.cos(carto.latitude)));
        pts.push(C.Cartesian3.fromRadians(carto.longitude + dLon, carto.latitude + dLat, 150));
      }
      ringEntities.push(viewer.entities.add({
        polyline: { positions: pts, width: 3, material: col },
      }));
    }
    ringEntities.push(viewer.entities.add({
      position: C.Cartesian3.fromRadians(carto.longitude, carto.latitude),
      point: { pixelSize: 10, color: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: {
        text: "SCHEMATIC \u00b7 NOT TO SCALE",
        font: "13px ui-monospace, monospace",
        fillColor: C.Color.fromCssColorString("#e8ffe8"),
        outlineColor: C.Color.BLACK,
        outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new C.Cartesian2(0, 22),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    }));
    if (viewer.scene.requestRender) viewer.scene.requestRender();
    var kicks = 0;
    var kick = root.setInterval(function () {
      try { viewer.scene.requestRender(); } catch (e) { /* ignore */ }
      if (++kicks > 24) root.clearInterval(kick);
    }, 400);
  }

  root.addEventListener("message", function (e) {
    if (e.origin !== CMS) return;
    var m = e.data;
    if (!m || typeof m !== "object" || m.v !== 1 || typeof m.type !== "string") return;
    if (m.type === "gs-preview:focus") applyFocus(m.focus, true);
    else if (m.type === "gs-preview:reset") applyFocus(m.focus || pendingFocus, true);
    else if (m.type === "gs-preview:token" && m.token) token = m.token;
    else if (embed && m.type === "gs-preview:render") setRender(!!m.on);
    else if (embed && m.type === "gs-preview:play") {
      if (m.action === "preview") previewRings(m.zones);
      else if (m.action === "clear") clearRings();
      else if (m.action === "arm") { clearRings(); armDemo(m); }
      else if (m.action === "launch") launchDemo();
    }
  });

  killIntro();
  hideEmbedChrome();

  if (embed) {
    var shot = readShot();
    if (shot) applyFocus(shot, true);
  }

  [0, 400, 1200, 2500, 5000, 8000, 12000, 16000].forEach(function (ms) {
    root.setTimeout(function () {
      if (demoLock) return;
      killIntro();
      hideEmbedChrome();
      if (pendingFocus) applyFocus(pendingFocus, true);
    }, ms);
  });

  post({ type: "gs-preview:ready" });
  if (preview) {
    snapshot().then(function () {
      post({ type: "gs-preview:ready" });
      if (pendingFocus) applyFocus(pendingFocus, true);
    });
  }
})(typeof window !== "undefined" ? window : this);
