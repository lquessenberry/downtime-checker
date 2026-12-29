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
        '<div class="sdr-onepage-map" data-onepage-map></div>' +
        '<div class="sdr-onepage-wb" data-onepage-wb></div>' +
      '</div>' +
      '<div class="sdr-onepage-popups" data-onepage-popups></div>';
    main.insertBefore(section, workspace);
    mapSlot = section.querySelector("[data-onepage-map]");
    wbSlot = section.querySelector("[data-onepage-wb]");
    popSlot = section.querySelector("[data-onepage-popups]");
    titleEl = section.querySelector("#sdr-onepage-title");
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
