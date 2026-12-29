/* Resizable popups + non-overlapping placement + click-to-front (Will, Dec 26 2026).
 * Every popup / floating panel / simulator card / Play Timeline panel / pin detail popup can be
 * stretched by dragging its corners and edges (mouse, pen or touch). Minimize, full screen, close
 * and title-bar drag keep working. Resize handles hide while a popup is full screen or minimized,
 * and the chosen size comes back when full screen ends. Popups stay at least 260x180 (or the
 * window, if smaller) and inside the window.
 * When a popup opens on top of another floating popup and there is room beside it, it moves next
 * to it with a small gap (desktop / wide screens). Clicking or touching any popup brings it to the front.
 * Shared by globalstatus.app, noglobe.app and the domain sites built from globalstatus/.
 */
(function () {
  "use strict";
  if (window.GsaPopupResize) return;

  var EXTRA = [
    "#selected", "#btl-popup", ".btl-popup", "[id$='-panel']", "[class$='-panel']", "[class*='-panel ']",
    "[id$='-popup']", "[class$='-popup']", "[class*='-popup ']", "[id$='-card']", "[class$='-card']",
    "[class*='-card ']", "[role=dialog]", ".cesium-infoBox", ".gsr-wb", ".gsa-popup-card"
  ].join(",");
  var EXCLUDE = [".sm-window", ".zoom-controls", ".active-row", ".map-wrap", 
    ".welcome", ".welcome-card", "#welcome", ".welcome-drop", ".rail", ".feed-col", "#ng-splash", "#boot-splash",
    ".stage", ".stage-stack", "body", "html", "#cesium", ".cesium-viewer", ".cesium-widget", "#zoom-slider",
    "#level-panel", ".level-panel", ".ngb-board", ".street-stage", "#street-stage", ".sim-lb",
    ".cesium-credit-lightbox", ".hud-bot", ".hud-top", "header.top", ".topbar", ".layers-panel", ".drawer",
    ".view-settings", ".scope-menu", ".cesium-viewer-toolbar", ".cesium-timeline", ".cesium-animation"
  ].join(",");
  var MIN_W = 260, MIN_H = 180, MARGIN = 4, GAP = 12;
  var DIRS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
  var zTop = 0;
  var HANDLE = "gsa-rz";

  function cls(e) { return e && typeof e.className === "string" ? e.className : (e && e.className && e.className.baseVal) || ""; }
  function visible(e) {
    if (!e || e.hidden || !e.isConnected) return false;
    var cs = getComputedStyle(e);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function isFull(e) {
    return e.classList.contains("gsa-popup-fs") || e.classList.contains("is-full") || e.classList.contains("is-fullscreen");
  }
  function isMin(e) {
    return e.classList.contains("is-min") || e.classList.contains("minimized") || e.classList.contains("is-minimized") || e.classList.contains("collapsed");
  }
  function isPopup(e) {
    if (!e || e.nodeType !== 1 || e === document.body || e === document.documentElement) return false;
    if (e.classList.contains(HANDLE)) return false;
    try { if (e.matches(EXCLUDE)) return false; } catch (x) { return false; }
    if (e.closest && e.closest(".welcome, #welcome, .welcome-drop, .rail, .ngb-board")) return false;
    var cs = getComputedStyle(e);
    if (cs.position !== "fixed" && cs.position !== "absolute") {
      if (!(e.parentElement && e.parentElement.classList.contains("stage-stack"))) return false;
    }
    var known = e.classList.contains("gsa-popup-card");
    if (!known) { try { known = e.matches(EXTRA); } catch (x) { known = false; } }
    if (!known && window.GsaDragPopups && window.GsaDragPopups.selector) {
      try { known = e.matches(window.GsaDragPopups.selector); } catch (x) { /* ignore */ }
    }
    if (!known) return false;
    // Must look like a popup: has a close / minimize / full screen button of its own.
    if (!known) return false;
    var r = e.getBoundingClientRect();
    if (r.width < 80 || r.height < 30) return false;
    // Full-screen backdrops are not popups.
    if (!isFull(e) && r.width >= window.innerWidth - 2 && r.height >= window.innerHeight - 2) return false;
    if (!e._gsaRzChecked || e._gsaRzCheckedFor !== e.childElementCount) {
      e._gsaRzCheckedFor = e.childElementCount;
      e._gsaRzChecked = hasOwnControls(e);
    }
    return e._gsaRzChecked;
  }
  function hasOwnControls(e) {
    if (e.querySelector(":scope > .gsa-fs-btn, :scope > * > .gsa-fs-btn, :scope > * > * > .gsa-fs-btn")) return true;
    var list = e.querySelectorAll("button, [role=button]");
    var r = e.getBoundingClientRect();
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var host = b.parentElement && b.parentElement.closest ? b.parentElement.closest(EXTRA) : null;
      if (host && host !== e && e.contains(host) && isPopupShallow(host)) continue;
      var br = b.getBoundingClientRect();
      if (br.height <= 0 || br.top - r.top > 80) continue;
      var t = (b.textContent || "").trim();
      var lab = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).trim();
      var c = cls(b);
      if (/^(close|hide|dismiss|minimi[sz]e|collapse)\b/i.test(lab) || /full[\s-]*screen/i.test(lab)) return true;
      if (/(^|[-_\s])(close|x|min|full|fs)$/.test(c) || /-close\b|-min\b|-fs-btn$/.test(c)) return true;
      if (/^[\u00d7\u2715\u2716xX\u2212\u2013\u2014_-]$/.test(t)) return true;
    }
    return false;
  }
  function isPopupShallow(e) {
    var cs = getComputedStyle(e);
    return cs.position === "fixed" || cs.position === "absolute";
  }

  function allPopups() {
    var out = [];
    var list;
    try { list = document.querySelectorAll(EXTRA + (window.GsaDragPopups && window.GsaDragPopups.selector ? "," + window.GsaDragPopups.selector : "")); }
    catch (x) { list = document.querySelectorAll(EXTRA); }
    for (var i = 0; i < list.length; i++) if (isPopup(list[i])) out.push(list[i]);
    var marked = document.querySelectorAll(".gsa-popup-card");
    for (var j = 0; j < marked.length; j++) if (out.indexOf(marked[j]) < 0 && isPopup(marked[j])) out.push(marked[j]);
    return out;
  }

  // ---- geometry helpers (same approach as drag-popups.js) ----
  function pinFixed(card) {
    var r = card.getBoundingClientRect();
    var cs = getComputedStyle(card);
    if (cs.position !== "fixed") card.style.setProperty("position", "fixed", "important");
    card.style.setProperty("left", "0px", "important");
    card.style.setProperty("top", "0px", "important");
    card.style.setProperty("right", "auto", "important");
    card.style.setProperty("bottom", "auto", "important");
    card.style.setProperty("margin", "0", "important");
    if (cs.transform && cs.transform !== "none") card.style.setProperty("transform", "none", "important");
    var base = card.getBoundingClientRect();
    card.style.setProperty("left", Math.round(r.left - base.left) + "px", "important");
    card.style.setProperty("top", Math.round(r.top - base.top) + "px", "important");
    return card.getBoundingClientRect();
  }
  function moveTo(card, left, top) {
    var base = card.getBoundingClientRect();
    var curL = parseFloat(card.style.left) || 0, curT = parseFloat(card.style.top) || 0;
    card.style.setProperty("left", Math.round(curL + left - base.left) + "px", "important");
    card.style.setProperty("top", Math.round(curT + top - base.top) + "px", "important");
  }

  function markBody(card) {
    var kids = card.children, best = null, bestArea = 0;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.classList.contains(HANDLE) || k.classList.contains("gsa-fs-btn")) continue;
      if (/^(BUTTON|SCRIPT|STYLE|CANVAS)$/.test(k.tagName) && k.tagName !== "CANVAS") continue;
      var c = cls(k);
      if (/(^|[-_\s])(head|header|titlebar|title-bar|top|ctrls)(\s|$)/.test(c) || k.tagName === "HEADER") continue;
      var cs = getComputedStyle(k);
      if (cs.position === "absolute" || cs.position === "fixed") continue;
      var r = k.getBoundingClientRect();
      var a = r.width * r.height;
      if (a > bestArea) { bestArea = a; best = k; }
    }
    var prev = card.querySelector(":scope > .gsa-rz-body");
    if (prev && prev !== best) prev.classList.remove("gsa-rz-body");
    if (best) best.classList.add("gsa-rz-body");
  }

  function applySize(card, w, h, left, top) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var minW = Math.min(MIN_W, vw - 2 * MARGIN), minH = Math.min(MIN_H, vh - 2 * MARGIN);
    w = Math.max(minW, Math.min(w, vw - 2 * MARGIN));
    h = Math.max(minH, Math.min(h, vh - 2 * MARGIN));
    left = Math.max(MARGIN, Math.min(left, vw - w - MARGIN));
    top = Math.max(MARGIN, Math.min(top, vh - h - MARGIN));
    card.style.setProperty("width", Math.round(w) + "px", "important");
    card.style.setProperty("height", Math.round(h) + "px", "important");
    card.style.setProperty("max-width", "none", "important");
    card.style.setProperty("max-height", "none", "important");
    card.style.setProperty("min-width", "0", "important");
    card.style.setProperty("min-height", "0", "important");
    card.style.setProperty("box-sizing", "border-box", "important");
    moveTo(card, left, top);
    card._gsaDragWidth = true; // drag-popups.js keeps this width when the card is dragged
    card.classList.add("gsa-popup-sized");
    markBody(card);
    card._gsaRzSize = { w: Math.round(w), h: Math.round(h) };
  }

  // ---- handles ----
  function ensureHandles(card) {
    if (card._gsaRzHandles) return;
    if (getComputedStyle(card).position === "static") return;
    var hs = [];
    DIRS.forEach(function (d) {
      var h = document.createElement("div");
      h.className = HANDLE + " " + HANDLE + "-" + d;
      h.setAttribute("data-gsa-rz", d);
      h.setAttribute("aria-hidden", "true");
      card.appendChild(h);
      hs.push(h);
    });
    card._gsaRzHandles = hs;
    card.classList.add("gsa-rz-host");
  }
  function updateHandles(card) {
    if (!card._gsaRzHandles) return;
    var hide = isFull(card) || isMin(card) || !visible(card);
    card.classList.toggle("gsa-rz-off", hide);
  }

  var rz = null;
  document.addEventListener("pointerdown", function (ev) {
    var t = ev.target;
    if (!t || !t.classList || !t.classList.contains(HANDLE)) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    var card = t.parentElement;
    if (!card || isFull(card) || isMin(card)) return;
    ev.preventDefault();
    ev.stopPropagation();
    var r = pinFixed(card);
    rz = { card: card, dir: t.getAttribute("data-gsa-rz"), id: ev.pointerId, x0: ev.clientX, y0: ev.clientY,
      l: r.left, t: r.top, w: r.width, h: r.height };
    card.classList.add("gsa-rz-active");
    bringToFront(card);
    try { t.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ }
  }, true);

  function doResize(ev, x, y) {
    var dx = x - rz.x0, dy = y - rz.y0, d = rz.dir;
    var vw = window.innerWidth, vh = window.innerHeight;
    var minW = Math.min(MIN_W, vw - 2 * MARGIN), minH = Math.min(MIN_H, vh - 2 * MARGIN);
    var l = rz.l, t = rz.t, w = rz.w, h = rz.h;
    var right = rz.l + rz.w, bottom = rz.t + rz.h;
    if (d.indexOf("e") >= 0) w = Math.min(Math.max(rz.w + dx, minW), vw - MARGIN - rz.l);
    if (d.indexOf("s") >= 0) h = Math.min(Math.max(rz.h + dy, minH), vh - MARGIN - rz.t);
    if (d.indexOf("w") >= 0) { l = Math.max(MARGIN, Math.min(rz.l + dx, right - minW)); w = right - l; }
    if (d.indexOf("n") >= 0) { t = Math.max(MARGIN, Math.min(rz.t + dy, bottom - minH)); h = bottom - t; }
    applySize(rz.card, w, h, l, t);
    if (ev && ev.cancelable) ev.preventDefault();
  }
  document.addEventListener("pointermove", function (ev) {
    if (!rz || ev.pointerId !== rz.id) return;
    doResize(ev, ev.clientX, ev.clientY);
  }, { capture: true, passive: false });
  function endResize(ev) {
    if (!rz || (ev && ev.pointerId != null && ev.pointerId !== rz.id)) return;
    rz.card.classList.remove("gsa-rz-active");
    rz.card._gsaRzUserSized = true;
    rz = null;
    try { window.dispatchEvent(new Event("resize")); } catch (x) { /* canvases redraw */ }
  }
  document.addEventListener("pointerup", endResize, true);
  document.addEventListener("pointercancel", endResize, true);

  // ---- click to front ----
  function zOf(e) { var z = parseInt(getComputedStyle(e).zIndex, 10); return isNaN(z) ? 0 : z; }
  function popupOf(node) {
    var e = node && node.nodeType === 1 ? node : (node && node.parentElement);
    while (e && e !== document.body) {
      if (e._gsaRzPopup || (e.classList && e.classList.contains("gsa-rz-host"))) return e;
      e = e.parentElement;
    }
    return null;
  }
  function bringToFront(card) {
    if (isFull(card)) return;
    var pops = allPopups().filter(function (p) { return p !== card && visible(p) && !isFull(p); });
    var max = zOf(card);
    pops.forEach(function (p) { max = Math.max(max, zOf(p)); });
    if (zOf(card) > max || (zOf(card) === max && pops.every(function (p) { return zOf(p) < max; }))) {
      // already strictly on top
      var tie = pops.some(function (p) { return zOf(p) === zOf(card) && (card.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING); });
      if (!tie) return;
    }
    zTop = Math.max(zTop, max) + 1;
    if (zTop > 2147482000) zTop = max + 1;
    card.style.setProperty("z-index", String(zTop), "important");
  }
  document.addEventListener("pointerdown", function (ev) {
    var card = popupOf(ev.target);
    if (card && visible(card)) bringToFront(card);
  }, true);

  // ---- non-overlapping placement ----
  function overlap(a, b) {
    var x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return x > 2 && y > 2 ? x * y : 0;
  }
  function others(card, pops) {
    return pops.filter(function (p) { return p !== card && visible(p) && !isFull(p) && !card.contains(p) && !p.contains(card); });
  }
  function placeBeside(card, pops) {
    if (!visible(card) || isFull(card) || isMin(card)) return;
    if (card.classList.contains("gsa-dragged") || card._gsaRzUserSized || card._gsaAutoPlaced) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    if (vw <= 768) return; // phones stack popups on purpose
    var oth = others(card, pops);
    var r = card.getBoundingClientRect();
    var hit = oth.filter(function (p) { return overlap(r, p.getBoundingClientRect()) > 0; });
    if (!hit.length) return;
    var cands = [];
    hit.forEach(function (p) {
      var o = p.getBoundingClientRect();
      cands.push({ l: o.left - GAP - r.width, t: r.top });
      cands.push({ l: o.right + GAP, t: r.top });
      cands.push({ l: o.left - GAP - r.width, t: o.top });
      cands.push({ l: o.right + GAP, t: o.top });
      cands.push({ l: r.left, t: o.top - GAP - r.height });
      cands.push({ l: r.left, t: o.bottom + GAP });
    });
    var best = null, bestScore = Infinity;
    cands.forEach(function (c) {
      if (c.l < MARGIN || c.t < MARGIN || c.l + r.width > vw - MARGIN || c.t + r.height > vh - MARGIN) return;
      var rect = { left: c.l, top: c.t, right: c.l + r.width, bottom: c.t + r.height };
      var bad = oth.some(function (p) { return overlap(rect, p.getBoundingClientRect()) > 0; });
      if (bad) return;
      var score = Math.abs(c.l - r.left) + Math.abs(c.t - r.top);
      if (score < bestScore) { bestScore = score; best = c; }
    });
    if (!best) return;
    pinFixed(card);
    moveTo(card, best.l, best.t);
    card._gsaAutoPlaced = true;
  }

  // A minimized popup shrinks to its title bar: drop the stretched height while minimized and put it back after.
  var SIZE_PROPS = ["height", "max-height", "min-height"];
  function syncMin(card) {
    if (!card._gsaRzSize) return;
    if (isMin(card)) {
      if (card._gsaRzMinSaved) return;
      var saved = {};
      SIZE_PROPS.forEach(function (p) { saved[p] = [card.style.getPropertyValue(p), card.style.getPropertyPriority(p)]; card.style.removeProperty(p); });
      card._gsaRzMinSaved = saved;
    } else if (card._gsaRzMinSaved) {
      var sv = card._gsaRzMinSaved; card._gsaRzMinSaved = null;
      if (isFull(card)) return;
      SIZE_PROPS.forEach(function (p) { if (sv[p][0]) card.style.setProperty(p, sv[p][0], sv[p][1]); });
    }
  }

  // ---- scan ----
  var seen = typeof WeakMap === "function" ? new WeakMap() : null;
  var pending = false;
  function scan() {
    var pops = allPopups();
    pops.forEach(function (card) {
      card._gsaRzPopup = true;
      ensureHandles(card);
      updateHandles(card);
      syncMin(card);
      // keep a user size after full screen ends (full screen restores the style saved on entry)
      if (card._gsaRzSize && !isFull(card) && !isMin(card) && visible(card)) {
        var r = card.getBoundingClientRect();
        if (Math.abs(r.width - card._gsaRzSize.w) > 2 || Math.abs(r.height - card._gsaRzSize.h) > 2) {
          if (!card._gsaWasFull) { /* size changed by the popup itself: accept it */ card._gsaRzSize = null; card.classList.remove("gsa-popup-sized"); }
        }
      }
      var wasFull = !!card._gsaWasFull;
      card._gsaWasFull = isFull(card);
      if (wasFull && !isFull(card) && card._gsaRzSize && visible(card) && !isMin(card)) {
        var rr = card.getBoundingClientRect();
        pinFixed(card);
        applySize(card, card._gsaRzSize.w, card._gsaRzSize.h, rr.left, rr.top);
      }
    });
    // newly opened popups: avoid covering another open popup
    var tracked = pops.slice();
    var hosts = document.querySelectorAll(".gsa-rz-host");
    for (var h = 0; h < hosts.length; h++) if (tracked.indexOf(hosts[h]) < 0) tracked.push(hosts[h]);
    tracked.forEach(function (card) {
      var vis = visible(card);
      var was = seen ? seen.get(card) : card._gsaRzSeen;
      if (vis && !was) {
        card._gsaAutoPlaced = false;
        // let layout settle (timeline popups size themselves after opening)
        (function (c) { setTimeout(function () { try { placeBeside(c, allPopups()); } catch (x) { /* ignore */ } }, 250); })(card);
      }
      if (seen) seen.set(card, vis); else card._gsaRzSeen = vis;
    });
    // an already open popup that another popup just opened on top of: move the newer one (handled above).
  }
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; try { scan(); } catch (e) { if (window.console) console.warn("popup resize", e); } }, 150);
  }
  function start() {
    var st = document.createElement("style");
    st.id = "gsa-popup-resize-css";
    st.textContent = [
      ".gsa-rz-host{box-sizing:border-box}",
      "." + HANDLE + "{position:absolute;z-index:2147480000;touch-action:none;background:transparent;-webkit-tap-highlight-color:transparent}",
      ".gsa-rz-off > ." + HANDLE + "{display:none!important}",
      "." + HANDLE + "-n{top:0;left:14px;right:14px;height:7px;cursor:ns-resize}",
      "." + HANDLE + "-s{bottom:0;left:14px;right:14px;height:7px;cursor:ns-resize}",
      "." + HANDLE + "-e{right:0;top:14px;bottom:14px;width:7px;cursor:ew-resize}",
      "." + HANDLE + "-w{left:0;top:14px;bottom:14px;width:7px;cursor:ew-resize}",
      "." + HANDLE + "-ne{top:0;right:0;width:16px;height:16px;cursor:nesw-resize}",
      "." + HANDLE + "-nw{top:0;left:0;width:16px;height:16px;cursor:nwse-resize}",
      "." + HANDLE + "-se{bottom:0;right:0;width:22px;height:22px;cursor:nwse-resize}",
      "." + HANDLE + "-sw{bottom:0;left:0;width:16px;height:16px;cursor:nesw-resize}",
      "." + HANDLE + "-se::after{content:'';position:absolute;right:4px;bottom:4px;width:10px;height:10px;border-right:2px solid rgba(230,238,242,.75);border-bottom:2px solid rgba(230,238,242,.75);border-bottom-right-radius:3px;pointer-events:none}",
      "." + HANDLE + "-se:hover::after{border-color:#f2c14e}",
      ".gsa-rz-active{user-select:none!important;-webkit-user-select:none!important;transition:none!important}",
      ".gsa-popup-sized:not(.gsa-popup-fs):not(.is-min){display:flex!important;flex-direction:column!important;overflow:hidden!important}",
      ".gsa-popup-sized:not(.gsa-popup-fs):not(.is-min) > .gsa-rz-body{flex:1 1 auto!important;min-height:0!important;max-height:none!important;overflow:auto!important;-webkit-overflow-scrolling:touch}",
      ".gsa-popup-sized img,.gsa-popup-sized video,.gsa-popup-sized canvas{max-width:100%}"
    ].join("");
    document.head.appendChild(st);
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var t = records[i].target;
        var el = t && t.nodeType === 1 ? t : (t && t.parentElement);
        if (el && el.classList && el.classList.contains(HANDLE)) continue;
        if (el && el.closest && el.closest(".gsr-wb-body, .gsr-sb-host, .gsr-scope, .gsr-log, [data-gsr-meter], [data-gsr-level]")) continue;
        schedule(); return;
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    window.addEventListener("resize", function () {
      var list = document.querySelectorAll(".gsa-popup-sized");
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!visible(c) || isFull(c) || isMin(c)) continue;
        var r = c.getBoundingClientRect();
        pinFixed(c);
        applySize(c, r.width, r.height, r.left, r.top);
      }
      schedule();
    });
    schedule();
    setInterval(schedule, 1500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.GsaPopupResize = { scan: scan, popups: allPopups, front: bringToFront };
})();
