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

  // Where each docked tool popup came from, so leaving can put it back.
  var popupHomes = {};
  var DOCK_PROPS = ["position", "inset", "left", "top", "right", "bottom", "width", "min-width", "max-width", "height", "max-height", "transform", "z-index"];

  // The TV engine and the drag helper write inline floating positions with
  // "important", which beats any stylesheet rule without !important. While a
  // popup is docked, remember those inline values and clear them so the
  // onepage.css flow rules apply; leaving puts the saved values back.
  function clearFloatingInline(id, p, home) {
    if (!home.inline) home.inline = {};
    DOCK_PROPS.forEach(function (prop) {
      if (!p.style.getPropertyValue(prop)) return;
      if (!(prop in home.inline)) {
        home.inline[prop] = [p.style.getPropertyValue(prop), p.style.getPropertyPriority(prop)];
      }
      p.style.removeProperty(prop);
    });
  }
  function restoreFloatingInline(p, home) {
    if (!home || !home.inline) return;
    Object.keys(home.inline).forEach(function (prop) {
      p.style.setProperty(prop, home.inline[prop][0], home.inline[prop][1]);
    });
    home.inline = null;
  }

  // Keep the workbench and tools inside the element that currently owns full screen.
  // Docking resumes when that full screen ends.
  function preservedFullscreen() {
    var fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs && workspace.classList.contains("is-full")) fs = workspace;
    if (!fs || fs === document.documentElement || fs === document.body) return null;
    if (section && fs.contains(section)) return null;
    return fs;
  }

  function keepInFullscreen(fs) {
    var wb = document.getElementById("sdr-workbench");
    if (fs !== workspace) return;
    if (wb && !wb.hidden && !fs.contains(wb)) fs.appendChild(wb);
    if (!open) return;
    POPUPS.forEach(function (id) {
      var p = document.getElementById(id);
      if (!p) return;
      var home = popupHomes[id];
      if (p.classList.contains("sdr-onepage-popup")) {
        p.classList.remove("sdr-onepage-popup");
        restoreFloatingInline(p, home);
      }
      if (!fs.contains(p)) fs.appendChild(p);
      if (home) home.fullscreen = true;
    });
  }

  function dockPopups() {
    if (!open || preservedFullscreen()) return;
    var wbNow = document.getElementById("sdr-workbench");
    if (wbNow) markNativeFs(wbNow);
    POPUPS.forEach(function (id) {
      var p = document.getElementById(id);
      if (p && p.parentElement !== popSlot) {
        if (!popupHomes[id]) popupHomes[id] = { parent: p.parentNode, next: p.nextSibling };
        popSlot.appendChild(p);
      }
      if (p && popupHomes[id]) popupHomes[id].fullscreen = false;
      if (p) {
        p.classList.add("sdr-onepage-popup");
        if (!popupHomes[id]) popupHomes[id] = { parent: null, next: null };
        clearFloatingInline(id, p, popupHomes[id]);
      }
    });
    if (section) {
      // Window controls (minimize, full screen) make no sense for a page section.
      section.querySelectorAll(".gsr-wb-min, .gsa-fs-btn, .gsr-wb-fs").forEach(function (b) {
        if (!b.hidden) { b.hidden = true; b.setAttribute("data-onepage-hid", ""); }
      });
    }
  }

  function enter() {
    var wb = document.getElementById("sdr-workbench");
    if (!wb || wb.hidden || preservedFullscreen()) return;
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

  // Put docked tool popups back where the engine created them and undo the
  // inline floating layout the TV engine wrote, so the map can reopen them.
  function undockPopups() {
    if (section) {
      section.querySelectorAll("[data-onepage-hid]").forEach(function (b) {
        b.hidden = false;
        b.removeAttribute("data-onepage-hid");
      });
    }
    POPUPS.forEach(function (id) {
      var p = document.getElementById(id);
      var home = popupHomes[id];
      if (!p) return;
      if (home && home.parent && (p.parentElement === popSlot || home.fullscreen)) {
        if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(p, home.next);
        else home.parent.appendChild(p);
      }
      p.classList.remove("sdr-onepage-popup");
      restoreFloatingInline(p, home);
    });
    popupHomes = {};
  }

  function leave() {
    if (!open) return;
    open = false;
    undockPopups();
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
    // Read the catalog and the Website View's own layer state, not the cards on
    // screen: a category or search filter removes cards without turning layers off.
    try {
      var C = window.SdrCatalog;
      if (C && C.layers && window.SdrWeb && window.SdrWeb.isOn) {
        C.layers.forEach(function (l) {
          if (l && l.id && window.SdrWeb.isOn(l.id) && ids.indexOf(l.id) < 0) ids.push(l.id);
        });
        return ids;
      }
    } catch (e) {}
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
    var type = "";
    try {
      var C = window.SdrCatalog;
      var l = C && C.resolve ? C.resolve(id) : null;
      if (l && l.type) type = l.type;
    } catch (e) {}
    // Pick the control for this layer's own kind, so a local SDR layer and a
    // community layer that share a key are not mixed up.
    var attr = { core: "data-layer-toggle", sdr: "data-sdr-toggle", cf: "data-cf-toggle", xl: "data-xl-toggle" }[type];
    if (type === "mqtt") {
      return doc.querySelector('[data-sdr-act="mqtt-toggle"], [data-mqtt-toggle]');
    }
    if (attr) {
      var hit = doc.querySelector("[" + attr + '="' + k + '"]');
      if (hit) return hit;
      if (type === "sdr") return doc.querySelector('[data-rf-layer="' + k + '"]');
      return null;
    }
    return doc.querySelector('[data-layer-toggle="' + k + '"], [data-sdr-toggle="' + k + '"], [data-cf-toggle="' + k + '"], [data-xl-toggle="' + k + '"]');
  }
  function globeButtonOn(b) {
    if (b.hasAttribute("aria-pressed")) return b.getAttribute("aria-pressed") === "true";
    if (b.matches("input[type='checkbox']")) return b.checked;
    return b.classList.contains("on");
  }

  // The globe's engine state changes before its delayed highlight classes do.
  function globeLayerState(id, doc, b) {
    try {
      var w = doc.defaultView;
      var C = window.SdrCatalog;
      var l = C && C.resolve ? C.resolve(id) : null;
      if (w && l) {
        if (l.type === "core" && w.GsaMap && w.GsaMap.isOn) return Boolean(w.GsaMap.isOn(l.key));
        if (l.type === "xl" && w.GsaExtraLayers && w.GsaExtraLayers.isOn) return Boolean(w.GsaExtraLayers.isOn(l.key));
        if (l.type === "cf" && w.GsaCommunity && w.GsaCommunity.isOn) return Boolean(w.GsaCommunity.isOn(l.key));
        if (l.type === "mqtt" && w.GsaSdr && w.GsaSdr.mqttState) return Boolean(w.GsaSdr.mqttState().on);
        if (l.type === "sdr") {
          var rf = w.GsaRfLayers;
          var rfKey = { hfspots: "hf", repeaters: "rep", rfcov: "cov" }[l.key];
          if (rfKey && rf && rf.state && rf.state[rfKey]) return Boolean(rf.state[rfKey].on);
          if (!rfKey && w.GsaSdr && w.GsaSdr.isOn) return Boolean(w.GsaSdr.isOn(l.key));
        }
      }
    } catch (e) {}
    return b ? globeButtonOn(b) : null;
  }

  function disableGlobeLayer(id, doc, b) {
    if (b) { b.click(); return; }
    try {
      var w = doc.defaultView;
      var l = window.SdrCatalog && window.SdrCatalog.resolve(id);
      if (!l) return;
      if (l.type === "core" && w.GsaMap && w.GsaMap.setLayer) w.GsaMap.setLayer(l.key, false, { fly: false });
      else if (l.type === "xl" && w.GsaExtraLayers && w.GsaExtraLayers.setActive) w.GsaExtraLayers.setActive(l.key, false);
      else if (l.type === "cf" && w.GsaCommunity && w.GsaCommunity.setLayer) w.GsaCommunity.setLayer(l.key, false);
    } catch (e) {}
  }

  // Initial URL layers and every later selection are checked against the live
  // globe. The iframe may enable an initial layer after the 2D map turned it off.
  var globeManaged = {};
  function syncGlobeLayers() {
    if (!globeFrame) return;
    var ids = activeLayerIds();
    var key = ids.join(",");
    (globeLayers ? globeLayers.split(",") : []).concat(ids).forEach(function (id) {
      if (id) globeManaged[id] = true;
    });
    var doc;
    try { doc = globeFrame.contentDocument; } catch (e) { return; }
    if (!doc || !globeFrame.contentWindow || !globeFrame.contentWindow.Cesium) return;
    var ok = true;
    Object.keys(globeManaged).forEach(function (id) {
      var want = ids.indexOf(id) >= 0;
      var b = globeButton(doc, id);
      var on = globeLayerState(id, doc, b);
      if (on === want) return;
      if (!want) {
        if (on === true) disableGlobeLayer(id, doc, b);
      } else if (b) {
        b.click();
      } else {
        ok = false;
      }
      if (globeLayerState(id, doc, b) !== want) ok = false;
    });
    if (ok) globeLayers = key;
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
        try {
          var d = globeFrame.contentDocument;
          if (d && !d.getElementById("sdr-onepage-embed-css")) {
            var st = d.createElement("style");
            st.id = "sdr-onepage-embed-css";
            st.textContent = "#sm-website-view{display:none}";
            d.head.appendChild(st);
          }
        } catch (e) {}
        syncGlobeLayers();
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
    var fs = preservedFullscreen();
    if (fs) {
      if (open && (!wb || wb.hidden)) leave();
      else keepInFullscreen(fs);
    } else {
      if (wb && !wb.hidden) enter();
      else leave();
      dockPopups();
    }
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
  document.addEventListener("fullscreenchange", schedule);
  document.addEventListener("webkitfullscreenchange", schedule);
  // Engines can write floating inline geometry after a popup has been docked.
  new MutationObserver(function (records) {
    if (!open || preservedFullscreen()) return;
    for (var i = 0; i < records.length; i++) {
      var el = records[i].target;
      if (POPUPS.indexOf(el.id) >= 0 && el.classList.contains("sdr-onepage-popup") &&
          DOCK_PROPS.some(function (prop) { return Boolean(el.style.getPropertyValue(prop)); })) {
        schedule();
        return;
      }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["style"] });
  document.addEventListener("click", function () { setTimeout(schedule, 0); }, true);
  window.SdrOnePage = { sync: sync, isOpen: function () { return open; } };
  schedule();
})();
