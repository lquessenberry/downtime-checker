/* Full-screen toggle for history atlas war/campaign map windows (.ha-modal).
 * Adds a button beside the window's close button, matching the existing
 * window control (the "⛶" full screen button used by the site's windows).
 * Uses the Fullscreen API on the modal element, with a CSS full-viewport
 * fallback when the API is missing or refused (for example iOS Safari). */
(function () {
  "use strict";
  if (window.GSAtlasFullscreen) return;

  const maps = new WeakMap();
  let cssFull = null;      // modal kept full screen by the CSS fallback
  let nativeModal = null;  // modal we asked the Fullscreen API for
  let swallowEsc = false;

  /* Remember each Leaflet map by its container so the atlas map can be resized. */
  function trackMaps() {
    const L = window.L;
    if (!L || typeof L.map !== "function" || L.map._gsAtlasFs) return;
    const orig = L.map;
    const wrapped = function (el) {
      const m = orig.apply(this, arguments);
      const node = typeof el === "string" ? document.getElementById(el) : el;
      if (node && m) maps.set(node, m);
      return m;
    };
    Object.keys(orig).forEach(k => { wrapped[k] = orig[k]; });
    wrapped._gsAtlasFs = true;
    L.map = wrapped;
  }

  const nativeEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const isFull = modal => !!modal && (cssFull === modal || nativeEl() === modal);

  function resizeMap(modal) {
    const node = modal.querySelector(".ha-map");
    const map = node && maps.get(node);
    const run = () => {
      if (!modal.isConnected) return;
      if (map) {
        const c = map.getCenter(), z = map.getZoom();
        map.invalidateSize({ pan: false });
        map.setView(c, z, { animate: false });
      }
      const fit = modal.querySelector(".ha-fit");
      if (fit) fit.click();
    };
    requestAnimationFrame(() => requestAnimationFrame(run));
    setTimeout(run, 250);
  }

  function sync(modal) {
    const on = isFull(modal);
    modal.classList.toggle("ha-modal-full", on);
    const b = modal.querySelector("[data-ha-full]");
    if (b) {
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
      b.title = on ? "Exit full screen" : "Full screen";
    }
  }

  function enter(modal) {
    const req = modal.requestFullscreen || modal.webkitRequestFullscreen;
    const fallback = () => { cssFull = modal; sync(modal); resizeMap(modal); };
    if (!req || document.fullscreenEnabled === false || document.webkitFullscreenEnabled === false) { fallback(); return; }
    let p;
    try { p = req.call(modal); } catch (e) { fallback(); return; }
    if (p && typeof p.then === "function") {
      p.then(() => { nativeModal = modal; sync(modal); resizeMap(modal); }, fallback);
    } else {
      setTimeout(() => { if (nativeEl() === modal) { nativeModal = modal; sync(modal); resizeMap(modal); } else fallback(); }, 150);
    }
  }

  function exit(modal) {
    if (cssFull === modal) { cssFull = null; sync(modal); resizeMap(modal); return; }
    if (nativeEl() === modal) {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      try { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
  }

  function toggle(modal) { if (isFull(modal)) exit(modal); else enter(modal); }

  function changed() {
    const cur = nativeEl();
    document.querySelectorAll(".ha-modal").forEach(m => {
      const was = m.classList.contains("ha-modal-full");
      if (nativeModal === m && cur !== m) nativeModal = null;
      sync(m);
      const now = m.classList.contains("ha-modal-full");
      if (was && !now) { swallowEsc = true; setTimeout(() => { swallowEsc = false; }, 400); }
      if (was !== now) resizeMap(m);
    });
  }
  document.addEventListener("fullscreenchange", changed);
  document.addEventListener("webkitfullscreenchange", changed);

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const modal = document.querySelector(".ha-modal");
    if (modal && isFull(modal)) {
      // Leave full screen first; the window itself stays open.
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowEsc = true;
      setTimeout(() => { swallowEsc = false; }, 400);
      exit(modal);
    } else if (swallowEsc && modal) {
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowEsc = false;
    }
  }, true);

  function enhance(modal) {
    if (modal.dataset.haFsReady) return;
    const head = modal.querySelector(".ha-dialog-head");
    const close = head && head.querySelector('[data-ha="close"]');
    if (!close) return;
    modal.dataset.haFsReady = "1";
    let group = head.querySelector(".ha-head-controls");
    if (!group) {
      group = document.createElement("div");
      group.className = "ha-head-controls";
      close.parentNode.insertBefore(group, close);
      group.appendChild(close);
    }
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ha-x ha-full";
    b.setAttribute("data-ha-full", "");
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", "Full screen");
    b.title = "Full screen";
    b.textContent = "⛶";
    group.insertBefore(b, close);
    b.addEventListener("click", e => { e.stopPropagation(); toggle(modal); });
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.classList.contains("ha-modal")) enhance(root);
    root.querySelectorAll(".ha-modal").forEach(enhance);
  }

  function start() {
    trackMaps();
    document.querySelectorAll(".ha-modal").forEach(enhance);
    new MutationObserver(records => {
      trackMaps();
      records.forEach(r => {
        r.addedNodes.forEach(scan);
        r.removedNodes.forEach(n => { if (n === cssFull) cssFull = null; if (n === nativeModal) nativeModal = null; });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  window.GSAtlasFullscreen = { enhance };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
