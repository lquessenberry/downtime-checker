/* SDR / Mesh Workbench as one normal page section on the sdr-mesh Website View.
 * Website View only (this file is attached to the sdr_mesh Website View library).
 * The Cesium globe keeps its own floating workbench unchanged.
 * The engine still builds and runs the workbench; this file only moves it, the
 * map and the tool popups into one in-flow section, so nothing floats over the page.
 */
(function () {
  "use strict";
  if (window.SdrOnePage) return;
  var shell = document.querySelector('[data-gs-web-app="sdr_mesh"]');
  var main = document.getElementById("main");
  var workspace = document.getElementById("workspace");
  if (!shell || !main || !workspace || !document.getElementById("leaflet-map")) return;

  var POPUPS = ["sdr-freq-search-popup", "sdr-tv-popup", "sdr-fpv-popout", "rf-cov-popup"];
  var entered = false;
  var section = null, mapSlot = null, wbSlot = null, popSlot = null, titleEl = null;
  var wsAnchor = null, open = false, scheduled = false, mapDirty = false;

  function settings() {
    var s = window.drupalSettings && window.drupalSettings.gsWebApp;
    return (s && (s.workbench || (s.labels && s.labels.workbench))) || {};
  }

  // Names come from the CMS site catalog labels rendered by the mount; fallbacks only.
  function label(key, fallback) {
    var el = document.getElementById("sdr-onepage-labels");
    var v = el && el.getAttribute("data-" + key);
    return v && v.trim() ? v.trim() : fallback;
  }
  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function build() {
    if (section) return section;
    section = document.createElement("section");
    section.id = "sdr-onepage";
    section.className = "sdr-onepage";
    section.hidden = true;
    section.setAttribute("aria-labelledby", "sdr-onepage-title");
    section.innerHTML =
      '<div class="sdr-onepage-head">' +
        '<button type="button" class="btn small sdr-onepage-back" data-onepage-back>← Back to layers</button>' +
        '<h2 id="sdr-onepage-title">SDR Workbench</h2>' +
      '</div>' +
      '<div class="sdr-onepage-grid">' +
        '<div class="sdr-onepage-left">' +
          '<div class="sdr-onepage-mapswitch" role="group" aria-label="Map view" hidden>' +
            '<button type="button" data-onepage-view="map" aria-pressed="true">' + esc(label("map-switch", "2D Map")) + '</button>' +
            '<button type="button" data-onepage-view="globe" aria-pressed="false">' + esc(label("globe-switch", "Globe")) + '</button>' +
          '</div>' +
          '<div class="sdr-onepage-map" data-onepage-map></div>' +
          '<div class="sdr-onepage-globe" data-onepage-globe>' +
            '<div class="sdr-onepage-globe-head">' + esc(label("globe-title", "3D globe")) + '</div>' +
            '<div class="sdr-onepage-globe-frame" data-onepage-globe-frame></div>' +
          '</div>' +
        '</div>' +
        '<div class="sdr-onepage-wb" data-onepage-wb></div>' +
      '</div>' +
      '<div class="sdr-onepage-popups" data-onepage-popups></div>';
    main.insertBefore(section, workspace);
    mapSlot = section.querySelector("[data-onepage-map]");
    wbSlot = section.querySelector("[data-onepage-wb]");
    popSlot = section.querySelector("[data-onepage-popups]");
    titleEl = section.querySelector("#sdr-onepage-title");
    setupGlobe();
    section.querySelector("[data-onepage-back]").addEventListener("click", function () {
      var wb = document.getElementById("sdr-workbench");
      var close = wb && wb.querySelector('[data-gsr="close"]');
      if (close) close.click();
      else leave();
      var tools = document.getElementById("tools");
      if (tools && tools.scrollIntoView) tools.scrollIntoView({ block: "start" });
    });
    return section;
  }

  function refreshMap() {
    setTimeout(function () {
      try { window.dispatchEvent(new Event("resize")); } catch (e) {}
      try {
        var m = window.GsaMap2d || window.SdrMap2d;
        if (m && m.invalidateSize) m.invalidateSize();
      } catch (e) {}
    }, 80);
  }

  function isMesh() {
    var t = document.querySelector("#sdr-workbench [data-gsr-wbtitle]");
    return Boolean(t && /MESH/i.test(t.textContent || ""));
  }

  function updateTitle() {
    if (!titleEl) return;
    var cfg = settings();
    var mesh = isMesh();
    var text = mesh ? (cfg.mesh_title || "Mesh Workbench") : (cfg.sdr_title || "SDR Workbench");
    if (titleEl.textContent !== text) titleEl.textContent = text;
    section.classList.toggle("is-mesh", mesh);
  }

  // The shared full screen helper adds its own full screen button to popup title bars and
  // un-hides it on every scan; hiding it again a moment later made it blink in the header.
  // A page section has no full screen, so give the workbench header a native "Full screen"
  // stand-in that the helper recognises (it then removes its own button). The stand-in is
  // invisible and takes no space. Removed again when the workbench closes, so the globe
  // view keeps its normal full screen button.
  function markNativeFs(wb) {
    var head = wb.querySelector(".gsr-wb-head");
    if (!head || head.querySelector("[data-onepage-fs-standin]")) return;
    var m = document.createElement("button");
    m.type = "button";
    m.className = "sdr-onepage-fs-standin";
    m.setAttribute("data-onepage-fs-standin", "");
    m.setAttribute("aria-label", "Full screen");
    m.setAttribute("aria-hidden", "true");
    m.tabIndex = -1;
    // Placed inline as well as in onepage.css, because dev serves CSS aggregated.
    // It must sit within 70px of the card top, where the helper looks for native buttons.
    var st = m.style;
    head.style.position = head.style.position || "relative";
    st.position = "absolute";
    st.top = "0";
    st.left = "0";
    st.width = "1px";
    st.height = "1px";
    st.padding = "0";
    st.margin = "0";
    st.border = "0";
    st.opacity = "0";
    st.overflow = "hidden";
    st.pointerEvents = "none";
    head.appendChild(m);
  }
  function unmarkNativeFs() {
    document.querySelectorAll("[data-onepage-fs-standin]").forEach(function (m) {
      if (m.parentNode) m.parentNode.removeChild(m);
    });
  }

  function dockPopups() {
    if (!open) return;
    var wbNow = document.getElementById("sdr-workbench");
    if (wbNow) markNativeFs(wbNow);
    POPUPS.forEach(function (id) {
      var p = document.getElementById(id);
      if (p && p.parentElement !== popSlot) popSlot.appendChild(p);
      if (p) p.classList.add("sdr-onepage-popup");
    });
    if (section) {
      // Window controls (minimize, full screen) make no sense for a page section.
      section.querySelectorAll(".gsr-wb-min, .gsa-fs-btn, .gsr-wb-fs").forEach(function (b) {
        if (!b.hidden) b.hidden = true;
      });
    }
  }

  function enter() {
    var wb = document.getElementById("sdr-workbench");
    if (!wb || wb.hidden) return;
    build();
    if (!open) {
      wsAnchor = document.createComment("sdr-onepage-map-home");
      workspace.parentNode.insertBefore(wsAnchor, workspace);
      mapSlot.appendChild(workspace);
      open = true;
      mapDirty = true;
    }
    if (wb.parentElement !== wbSlot) { wbSlot.appendChild(wb); mapDirty = true; }
    wb.classList.add("sdr-onepage-wb-card");
    if (!entered) {
      entered = true;
      setTimeout(function () { section.scrollIntoView({ block: "start", behavior: "smooth" }); }, 120);
    }
    wb.classList.remove("is-min");
    section.hidden = false;
    document.body.classList.add("sdr-onepage-open");
    dockPopups();
    updateTitle();
    // Only refresh the map when the section has just opened or something moved,
    // not on every sync pass.
    if (mapDirty) { mapDirty = false; refreshMap(); }
  }

  function leave() {
    if (!open) return;
    open = false;
    if (wsAnchor && wsAnchor.parentNode) {
      wsAnchor.parentNode.insertBefore(workspace, wsAnchor);
      wsAnchor.parentNode.removeChild(wsAnchor);
    }
    wsAnchor = null;
    mapDirty = true;
    if (section) section.hidden = true;
    unmarkNativeFs();
    document.body.classList.remove("sdr-onepage-open");
    entered = false;
    refreshMap();
  }

  // 3D globe beside the workbench (Will, Dec 29 2026). It is the existing /app/globe/ page
  // (Lee's Cesium setup, same layers via ?layer=), shown in a frame, so there is no second
  // copy of Cesium and no token in this code. The frame loads only when the globe is shown:
  // on desktop when it scrolls into view, on phones when the Globe switch is chosen.
  var globeBox = null, globeFrame = null, globeLayers = "", phoneView = "map", globeTimer = null;
  var phoneMq = window.matchMedia("(max-width: 1000px)");

  function activeLayerIds() {
    var ids = [];
    document.querySelectorAll('.layer-switch[aria-pressed="true"][data-toggle]').forEach(function (b) {
      var id = b.getAttribute("data-toggle");
      if (id && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  }

  function globeWanted() {
    if (!open || !section || section.hidden) return false;
    if (phoneMq.matches) return phoneView === "globe";
    if (!globeBox) return false;
    var r = globeBox.getBoundingClientRect();
    return r.width > 0 && r.top < window.innerHeight + 200 && r.bottom > -200;
  }

  function globeKey(id) {
    try {
      var C = window.SdrCatalog;
      var l = C && C.resolve ? C.resolve(id) : null;
      if (l && l.key) return l.key;
    } catch (e) {}
    return id.replace(/^(core|sdr|cf|x)-/, "");
  }
  function globeButton(doc, id) {
    var k = globeKey(id);
    return doc.querySelector('[data-layer-toggle="' + k + '"], [data-sdr-toggle="' + k + '"], [data-cf-toggle="' + k + '"], [data-xl-toggle="' + k + '"]');
  }
  function globeButtonOn(b) {
    return b.getAttribute("aria-pressed") === "true" || b.classList.contains("on") || b.classList.contains("sm-active");
  }

  function syncGlobeLayers() {
    if (!globeFrame) return;
    var ids = activeLayerIds();
    var key = ids.join(",");
    if (key === globeLayers) return;
    var doc;
    try { doc = globeFrame.contentDocument; } catch (e) { return; }
    if (!doc || !globeFrame.contentWindow || !globeFrame.contentWindow.Cesium) return;
    var before = globeLayers ? globeLayers.split(",") : [];
    before.forEach(function (id) {
      if (!id || ids.indexOf(id) >= 0) return;
      var b = globeButton(doc, id);
      if (b && globeButtonOn(b)) b.click();
    });
    var ok = true;
    ids.forEach(function (id) {
      if (before.indexOf(id) >= 0) return;
      var b = globeButton(doc, id);
      if (b) { if (!globeButtonOn(b)) b.click(); }
      else ok = false;
    });
    if (ok) globeLayers = key;
  }


  // Phone (Dec 29 2026): inside the narrow frame the globe page uses its phone layout,
  // whose shaded header band covers the top controls, and its start view is zoomed in so
  // the location pin label runs off the left edge. Only for phone-width frames (under
  // 480px), so the desktop globe beside the workbench stays exactly as it is.
  function tidyGlobeFrame() {
    try {
      var d = globeFrame && globeFrame.contentDocument;
      if (d && !d.getElementById("sdr-onepage-embed-css")) {
        var st = d.createElement("style");
        st.id = "sdr-onepage-embed-css";
        st.textContent = "#sm-website-view{display:none}" +
          "@media (max-width: 479px){header.hud-top{background:none;background-image:none}}";
        (d.body || d.head).appendChild(st);
      }
    } catch (e) {}
  }

  var phoneFitDone = false, phoneFitTries = 0;
  function phoneFrame() {
    try { return Boolean(globeFrame && globeFrame.clientWidth > 0 && globeFrame.clientWidth < 480); } catch (e) { return false; }
  }
  function fitPhoneGlobe() {
    if (phoneFitDone || !globeFrame || !phoneMq.matches || !phoneFrame()) return;
    var w;
    try { w = globeFrame.contentWindow; } catch (e) { return; }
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
    if (res === "done") phoneFitDone = true;
  }
  function schedulePhoneFit() {
    if (phoneFitDone || !phoneMq.matches) return;
    phoneFitTries = 0;
    (function tick() {
      tidyGlobeFrame();
      fitPhoneGlobe();
      if (!phoneFitDone && ++phoneFitTries < 60) setTimeout(tick, 1000);
    })();
  }

  function loadGlobe() {
    if (!globeBox) return;
    var slot = globeBox.querySelector("[data-onepage-globe-frame]");
    var ids = activeLayerIds();
    if (!globeFrame) {
      globeFrame = document.createElement("iframe");
      globeFrame.className = "sdr-onepage-globe-iframe";
      globeFrame.title = "3D globe with the same layers and pins";
      globeFrame.setAttribute("loading", "lazy");
      globeLayers = ids.join(",");
      globeFrame.src = "/app/globe/?welcome=0" + (ids.length ? "&layer=" + encodeURIComponent(globeLayers) : "");
      globeFrame.addEventListener("load", function () {
        // Keep the embedded globe tidy: hide its own Website View link back to this page.
        tidyGlobeFrame();
        schedulePhoneFit();
      });
      slot.appendChild(globeFrame);
    } else {
      syncGlobeLayers();
    }
    if (!globeTimer) globeTimer = setInterval(function () {
      if (!globeWanted()) return;
      syncGlobeLayers();
      // The globe adds its own "Website View" link after load; hide it inside the frame.
      try {
        var d = globeFrame.contentDocument;
        var link = d && d.getElementById("sm-website-view");
        if (link && link.style.visibility !== "hidden") link.style.visibility = "hidden";
      } catch (e) {}
    }, 1500);
  }

  function updateGlobe() {
    if (!section) return;
    globeBox = section.querySelector("[data-onepage-globe]");
    var sw = section.querySelector(".sdr-onepage-mapswitch");
    var phone = phoneMq.matches;
    if (sw) sw.hidden = !phone;
    section.classList.toggle("show-globe", phone && phoneView === "globe");
    if (globeWanted()) loadGlobe();
  }

  function setupGlobe() {
    section.querySelectorAll("[data-onepage-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        phoneView = b.getAttribute("data-onepage-view") === "globe" ? "globe" : "map";
        section.querySelectorAll("[data-onepage-view]").forEach(function (o) {
          o.setAttribute("aria-pressed", String(o === b));
        });
        updateGlobe();
        if (phoneView === "globe" && globeFrame) schedulePhoneFit();
        refreshMap();
      });
    });
    window.addEventListener("scroll", function () { if (open && !phoneMq.matches && !globeFrame) updateGlobe(); }, { passive: true });
    window.addEventListener("resize", function () { if (open) updateGlobe(); });
  }

  var OBS = { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] };
  function sync() {
    scheduled = false;
    // Our own moves and class writes are not page changes: ignore them, so the
    // sync pass cannot keep re-triggering itself.
    mo.disconnect();
    var wb = document.getElementById("sdr-workbench");
    if (wb && !wb.hidden) enter();
    else leave();
    dockPopups();
    if (open) updateTitle();
    updateGlobe();
    mo.takeRecords();
    mo.observe(document.body, OBS);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(sync, 0);
  }

  var mo = new MutationObserver(schedule);
  mo.observe(document.body, OBS);
  document.addEventListener("click", function () { setTimeout(schedule, 0); }, true);
  window.SdrOnePage = { sync: sync, isOpen: function () { return open; } };
  schedule();
})();
