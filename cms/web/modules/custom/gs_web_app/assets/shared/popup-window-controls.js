/* Shared popup window controls (Will, Dec 30 2026): every popup window on every
 * /app/ Website View site gets the same title-bar controls: full screen, minimize
 * and close, plus drag handles to stretch it to size.
 *
 * Windows that already have one of these controls keep their own; only the
 * missing ones are added, in the order full screen, minimize, close. Added
 * buttons are real <button> elements with aria-labels. Escape leaves full
 * screen first and otherwise lets the window's own Escape handling close it.
 * Resizing is off at phone widths (700px and below); the three buttons stay.
 * Leaflet maps inside a window are resized (invalidateSize) after every change.
 */
(function () {
  "use strict";
  if (window.GSPopupWindowControls) return;

  var PHONE = "(max-width: 700px)";
  var ROOTS = [
    ".ha-dialog", ".ha-player", "#popup.popup", ".win", ".qe-window", ".sm-window", ".sw-window",
    "section.popup", "#image-dialog", ".gfp-dialog", ".gsc-card", "#gsv", ".pin-popover", ".ng-window",
    ".pin-card", ".btl-panel", ".sh-win", ".gsr-wb", "#sdr-fpv-popout", "#rf-cov-popup", ".gs-amb",
    "#ngb-board", "#ngb-pincard", ".ngb-spotcard", "[role=dialog]", "dialog"
  ].join(",");
  // Inline Bible study step players and guides (.gsp-*) are page content, not windows.
  var INLINE_STUDY = ".gsp-host, .gsp-live, .gsp-panel, .gsp";
  var WINDOW_KINDS = "dialog, [role=dialog], .ha-dialog, .ha-player, .win, .qe-window, .sm-window, .sw-window, .ng-window, .sh-win, #popup.popup, section.popup, #image-dialog";
  var SKIP = ".sp-overlay, .leaflet-popup, .leaflet-control, .welcome, .welcome-card, .sim-lb, .cesium-credit-lightbox, .sh-lightbox, .ngb-board .ngb-spotcard .ngb-spotcard";
  var HEAD = ":scope > header, :scope > [class*='head'], :scope > [class*='top'], :scope > [class*='bar']";
  var maps = new WeakMap();
  var states = new WeakMap();
  var cssFull = null;
  var swallowEsc = false;

  function trackMaps() {
    var L = window.L;
    if (!L || typeof L.map !== "function" || L.map._gsPopupControls) return;
    var orig = L.map;
    var wrapped = function (el) {
      var m = orig.apply(this, arguments);
      var node = typeof el === "string" ? document.getElementById(el) : el;
      if (node && m) maps.set(node, m);
      return m;
    };
    Object.keys(orig).forEach(function (k) { wrapped[k] = orig[k]; });
    wrapped._gsPopupControls = true;
    L.map = wrapped;
  }

  function phone() { return window.matchMedia(PHONE).matches; }
  function cls(e) { return typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || ""; }
  function visible(e) {
    if (!e || !e.isConnected || e.hidden) return false;
    var r = e.getBoundingClientRect();
    if (r.width < 40 || r.height < 20) return false;
    var cs = getComputedStyle(e);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function label(b) { return ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).trim(); }
  function text(b) { return (b.textContent || "").trim(); }

  function isClose(b) {
    if (b.classList.contains("gspw-ctl")) return false;
    var lab = label(b), t = text(b), c = cls(b);
    if (/full[\s-]*screen/i.test(lab)) return false;
    if (/^(close|dismiss)\b/i.test(lab) || /\bclose\b/i.test(lab)) return true;
    if (/(^|[-_\s])(close|x)$/.test(c) || /-close\b|-x$/.test(c)) return true;
    return /^[\u00d7\u2715\u2716]$/.test(t);
  }
  function isMin(b) {
    if (b.classList.contains("gsr-step") || b.hasAttribute("data-gsr-step")) return false;
    var lab = label(b), t = text(b), c = cls(b);
    if (/minimi[sz]e|restore window/i.test(lab)) return true;
    if (/-min\b/.test(c) || /(^|\s)min(\s|$)/.test(c)) return true;
    return b.tagName === "BUTTON" && /^[\u2212\u2013\u2014]$/.test(t);
  }
  function isFull(b) {
    var lab = label(b), c = cls(b);
    if (/full[\s-]*screen/i.test(lab) || /full[\s-]*screen/i.test(text(b))) return true;
    return /(^|[-_\s])(full|fs)$/.test(c) || b.dataset.win === "full" || b.dataset.dialog === "full" || b.dataset.control === "fullscreen";
  }

  function headerOf(root) {
    var h = root.querySelector(HEAD);
    if (h) return h;
    var btns = root.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      if (isClose(btns[i])) {
        var p = btns[i].parentElement;
        while (p && p !== root && p.parentElement !== root && !/head|top|bar|controls|actions/.test(cls(p))) p = p.parentElement;
        return p && p !== root ? p : btns[i].parentElement;
      }
    }
    return null;
  }

  function ownButtons(root) {
    return Array.prototype.filter.call(root.querySelectorAll("button, [role=button]"), function (b) {
      var owner = b.parentElement && b.parentElement.closest(ROOTS);
      return !owner || owner === root || !root.contains(owner);
    });
  }

  function state(root) {
    var s = states.get(root);
    if (!s) { s = { full: false, min: false, saved: null, native: false }; states.set(root, s); }
    return s;
  }

  function refreshMaps(root) {
    var run = function () {
      if (!root.isConnected) return;
      var nodes = root.querySelectorAll(".leaflet-container");
      Array.prototype.forEach.call(nodes, function (n) {
        var m = maps.get(n);
        if (m && m.invalidateSize) {
          var c = m.getCenter(), z = m.getZoom();
          m.invalidateSize({ pan: false });
          try { m.setView(c, z, { animate: false }); } catch (e) { /* ignore */ }
        }
      });
      window.dispatchEvent(new Event("resize"));
      var fit = root.querySelector(".ha-fit");
      if (fit && root.classList.contains("gspw-win-full")) fit.click();
    };
    requestAnimationFrame(function () { requestAnimationFrame(run); });
    setTimeout(run, 260);
  }

  var PROPS = ["position", "left", "top", "right", "bottom", "width", "height", "max-width", "max-height", "min-width", "min-height", "margin", "transform", "inset"];
  function saveStyle(el) {
    var o = {};
    PROPS.forEach(function (p) { o[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]; });
    return o;
  }
  function restoreStyle(el, o) {
    if (!o) return;
    PROPS.forEach(function (p) { if (o[p][0]) el.style.setProperty(p, o[p][0], o[p][1]); else el.style.removeProperty(p); });
  }

  function targetOf(root) {
    // The atlas window sits inside a full-screen backdrop; full screen covers both.
    if (root.classList.contains("ha-dialog") && root.parentElement && root.parentElement.classList.contains("ha-modal")) return root.parentElement;
    return root;
  }
  function nativeEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function isFullNow(root) {
    var s = state(root), t = targetOf(root);
    return s.full || cssFull === root || nativeEl() === t || root.classList.contains("gsa-popup-fs") || root.classList.contains("ng-full") || root.classList.contains("is-full") || root.classList.contains("fullscreen") || root.classList.contains("full") || root.classList.contains("is-fullscreen") || root.classList.contains("ha-modal-full");
  }

  function setFullClass(root, on) {
    var t = targetOf(root);
    root.classList.toggle("gspw-win-full", on);
    if (t !== root) t.classList.toggle("gspw-win-full", on);
    var b = root.querySelector(".gspw-full");
    if (b) {
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
      b.title = on ? "Exit full screen" : "Full screen";
    }
  }

  function enterFull(root) {
    var s = state(root), t = targetOf(root);
    if (s.min) toggleMin(root);
    s.saved = { el: root, style: saveStyle(root) };
    var fallback = function () { cssFull = root; s.full = true; setFullClass(root, true); refreshMaps(root); };
    var req = t.requestFullscreen || t.webkitRequestFullscreen;
    if (!req || document.fullscreenEnabled === false) { fallback(); return; }
    var p;
    try { p = req.call(t); } catch (e) { fallback(); return; }
    if (p && typeof p.then === "function") {
      p.then(function () { s.full = true; s.native = true; setFullClass(root, true); refreshMaps(root); }, fallback);
    } else {
      setTimeout(function () { if (nativeEl() === t) { s.full = true; s.native = true; setFullClass(root, true); refreshMaps(root); } else fallback(); }, 150);
    }
  }
  function exitFull(root) {
    var s = state(root), t = targetOf(root);
    if (cssFull === root) cssFull = null;
    if (nativeEl() === t) {
      try { var p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
    }
    s.full = false; s.native = false;
    if (s.saved && s.saved.el === root) restoreStyle(root, s.saved.style);
    s.saved = null;
    setFullClass(root, false);
    refreshMaps(root);
  }
  function toggleFull(root) { if (isFullNow(root) && (state(root).full || cssFull === root)) exitFull(root); else enterFull(root); }

  function toggleMin(root) {
    var s = state(root);
    if (!s.min && s.full) exitFull(root);
    s.min = !s.min;
    root.classList.toggle("gspw-win-min", s.min);
    var b = root.querySelector(".gspw-min");
    if (b) {
      b.setAttribute("aria-label", s.min ? "Restore window" : "Minimize window");
      b.title = b.getAttribute("aria-label");
      b.textContent = s.min ? "+" : "\u2013";
    }
    refreshMaps(root);
  }

  function closeRoot(root, closeBtn) {
    var s = state(root);
    if (s.full) exitFull(root);
    if (closeBtn) { closeBtn.click(); return; }
    if (root.tagName === "DIALOG" && root.close) root.close();
    else root.hidden = true;
  }

  function button(kind, glyph, aria) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "gspw-ctl gspw-" + kind;
    b.setAttribute("aria-label", aria);
    b.title = aria;
    b.textContent = glyph;
    if (kind !== "close") b.setAttribute("aria-pressed", "false");
    return b;
  }

  /* ---------- resize ---------- */
  var DIRS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
  function addHandles(root) {
    if (root.dataset.gspResize === "1") return;
    if (root.querySelector("[class*='resize']:not(.gspw-rz), .gsa-rz, [data-resize]")) { root.dataset.gspResize = "native"; return; }
    root.dataset.gspResize = "1";
    root.classList.add("gspw-resizable");
    DIRS.forEach(function (d) {
      var h = document.createElement("div");
      h.className = "gspw-rz gspw-rz-" + d;
      h.dataset.gspDir = d;
      h.setAttribute("aria-hidden", "true");
      root.appendChild(h);
      h.addEventListener("pointerdown", function (e) { startResize(e, root, d); });
    });
  }

  function startResize(e, root, dir) {
    if (e.button !== 0 || phone() || isFullNow(root) || root.classList.contains("gspw-win-min")) return;
    e.preventDefault();
    e.stopPropagation();
    var cs = getComputedStyle(root);
    if (cs.position !== "fixed" && cs.position !== "absolute") {
      var r0 = root.getBoundingClientRect();
      root.style.width = r0.width + "px";
      root.style.height = r0.height + "px";
    } else if (cs.position === "absolute" || cs.position === "fixed") {
      var r1 = root.getBoundingClientRect();
      if (root.classList.contains("ha-dialog")) {
        root.style.width = r1.width + "px";
        root.style.height = r1.height + "px";
        root.style.maxWidth = "none";
        root.style.maxHeight = "none";
      }
    }
    var start = root.getBoundingClientRect();
    var sx = e.clientX, sy = e.clientY;
    var positioned = getComputedStyle(root).position;
    var left0 = parseFloat(root.style.left), top0 = parseFloat(root.style.top);
    var useLeft = positioned === "fixed" || positioned === "absolute";
    if (useLeft && !root.classList.contains("ha-dialog")) {
      root.style.left = start.left + "px";
      root.style.top = start.top + "px";
      root.style.right = "auto";
      root.style.bottom = "auto";
      root.style.margin = "0";
      if (positioned === "absolute" && root.offsetParent) {
        var pr = root.offsetParent.getBoundingClientRect();
        root.style.left = (start.left - pr.left) + "px";
        root.style.top = (start.top - pr.top) + "px";
      }
      left0 = parseFloat(root.style.left); top0 = parseFloat(root.style.top);
    }
    var handle = e.currentTarget;
    try { handle.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    root.classList.add("gspw-resizing");
    var minW = Math.min(260, window.innerWidth), minH = Math.min(140, window.innerHeight);
    function move(ev) {
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      var w = start.width, h = start.height, l = left0, t = top0;
      if (dir.indexOf("e") >= 0) w = start.width + dx;
      if (dir.indexOf("s") >= 0) h = start.height + dy;
      if (dir.indexOf("w") >= 0) { w = start.width - dx; l = left0 + dx; }
      if (dir.indexOf("n") >= 0) { h = start.height - dy; t = top0 + dy; }
      if (w < minW) { if (dir.indexOf("w") >= 0) l -= (minW - w); w = minW; }
      if (h < minH) { if (dir.indexOf("n") >= 0) t -= (minH - h); h = minH; }
      w = Math.min(w, window.innerWidth);
      h = Math.min(h, window.innerHeight);
      root.style.width = w + "px";
      root.style.height = h + "px";
      root.style.maxWidth = "none";
      root.style.maxHeight = "none";
      if (useLeft && !root.classList.contains("ha-dialog") && (dir.indexOf("w") >= 0 || dir.indexOf("n") >= 0)) {
        root.style.left = l + "px";
        root.style.top = t + "px";
      }
    }
    function up() {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      root.classList.remove("gspw-resizing");
      refreshMaps(root);
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }

  /* ---------- enhance ---------- */
  function enhance(root) {
    if (!root || root.nodeType !== 1 || root.dataset.gspReady === "1") return;
    try { if (root.matches(SKIP)) return; } catch (e) { return; }
    if (root.closest(".sp-overlay")) return;
    if (root.closest(INLINE_STUDY) && !root.matches(WINDOW_KINDS)) return;
    if (root.parentElement && root.parentElement.closest(ROOTS) && root.parentElement.closest(ROOTS) !== root) {
      var outer = root.parentElement.closest(ROOTS);
      if (outer && outer !== root && !outer.classList.contains("ha-modal")) return;
    }
    var head = headerOf(root);
    if (!head) return;
    var btns = ownButtons(root);
    var closeBtn = btns.filter(isClose)[0] || null;
    var minBtn = btns.filter(isMin)[0] || null;
    var fullBtn = btns.filter(isFull)[0] || null;
    if (!closeBtn && !minBtn && !fullBtn) return;
    root.dataset.gspReady = "1";
    root.classList.add("gspw-win");

    var anchor = closeBtn || minBtn || fullBtn;
    var host = anchor.parentElement;
    var group = document.createElement("span");
    group.className = "gspw-controls";
    var added = [];
    if (!fullBtn) {
      var f = button("full", "\u26f6", "Full screen");
      f.addEventListener("click", function (e) { e.stopPropagation(); toggleFull(root); });
      added.push(f);
    }
    if (!minBtn) {
      var m = button("min", "\u2013", "Minimize window");
      m.addEventListener("click", function (e) { e.stopPropagation(); toggleMin(root); });
      added.push(m);
    }
    if (!closeBtn) {
      var c = button("close", "\u00d7", "Close window");
      c.addEventListener("click", function (e) { e.stopPropagation(); closeRoot(root, null); });
      added.push(c);
    }
    if (added.length) {
      added.forEach(function (b) { group.appendChild(b); });
      // Order in the bar: full screen, minimize, close. Insert before the first existing control.
      var first = [fullBtn, minBtn, closeBtn].filter(Boolean).sort(function (a, b) {
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      })[0];
      if (closeBtn && !fullBtn && !minBtn) host.insertBefore(group, closeBtn);
      else if (first) host.insertBefore(group, first);
      else host.appendChild(group);
      // If existing controls are ordered differently, move ours so the bar reads full, minimize, close.
      if (fullBtn && group.nextSibling !== fullBtn && !minBtn) { /* keep */ }
    }
    head.addEventListener("click", function (e) {
      if (!root.classList.contains("gspw-win-min")) return;
      if (e.target.closest("button, a, input, select")) return;
      toggleMin(root);
    });
    addHandles(root);
  }


  /* Site scripts (noglobe, globalsims, SDR) add their own window controls after
   * ours may already be in place. Drop any added control the window now has itself. */
  function dedupe(root) {
    var group = root.querySelector(":scope .gspw-controls");
    var btns = ownButtons(root).filter(function (b) { return !b.classList.contains("gspw-ctl"); });
    if (group) {
      [["gspw-full", isFull], ["gspw-min", isMin], ["gspw-close", isClose]].forEach(function (pair) {
        var mine = group.querySelector("." + pair[0]);
        if (mine && btns.some(pair[1])) mine.remove();
      });
      if (!group.children.length) group.remove();
    }
    if (root.dataset.gspResize === "1" && root.querySelector("[class*='resize']:not(.gspw-rz), .gsa-rz, [data-resize]")) {
      root.querySelectorAll(":scope > .gspw-rz").forEach(function (h) { h.remove(); });
      root.classList.remove("gspw-resizable");
      root.dataset.gspResize = "native";
    } else if (root.dataset.gspResize === "native" && !root.querySelector("[class*='resize']:not(.gspw-rz), .gsa-rz, [data-resize]") && !phone()) {
      root.dataset.gspResize = "";
      addHandles(root);
    }
  }
  function dedupeAll() {
    document.querySelectorAll(".gspw-win").forEach(dedupe);
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    trackMaps();
    try { if (node.matches(ROOTS)) enhance(node); } catch (e) { /* ignore */ }
    var list = node.querySelectorAll(ROOTS);
    for (var i = 0; i < list.length; i++) enhance(list[i]);
  }

  function onFsChange() {
    var cur = nativeEl();
    document.querySelectorAll(".gspw-win").forEach(function (root) {
      var s = state(root);
      if (s.native && cur !== targetOf(root)) {
        s.native = false; s.full = false;
        if (s.saved) restoreStyle(root, s.saved.style);
        s.saved = null;
        setFullClass(root, false);
        swallowEsc = true;
        setTimeout(function () { swallowEsc = false; }, 400);
        refreshMaps(root);
      }
    });
  }
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  /* Escape leaves full screen first; the window's own Escape handling then closes it. */
  var FULL_CLASSES = ["gspw-win-full", "fullscreen", "full", "is-full", "is-fullscreen", "sw-full", "ng-full", "gsa-popup-fs", "expanded", "is-expanded"];
  function fullRoot() {
    var cur = nativeEl();
    var roots = document.querySelectorAll(".gspw-win");
    for (var i = 0; i < roots.length; i++) {
      var root = roots[i];
      if (!root.isConnected) continue;
      if (cssFull === root) return root;
      if (cur && (cur === root || cur === targetOf(root) || root.contains(cur) || cur.contains(root))) return root;
      for (var k = 0; k < FULL_CLASSES.length; k++) {
        if (root.classList.contains(FULL_CLASSES[k])) return root;
        var t = targetOf(root);
        if (t !== root && t.classList.contains(FULL_CLASSES[k])) return root;
      }
    }
    return null;
  }
  function leaveFull(root) {
    var s = state(root);
    if (s.full || cssFull === root) { exitFull(root); return; }
    var btns = ownButtons(root);
    for (var i = 0; i < btns.length; i++) {
      if (isFull(btns[i]) && !btns[i].classList.contains("gspw-ctl")) { btns[i].click(); return; }
    }
    var f = root.querySelector(".gspw-full");
    if (f) f.click();
  }
  var swallowUntil = 0;
  document.addEventListener("fullscreenchange", function () {
    swallowUntil = Date.now() + 600;
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (document.body.classList.contains("sp-open") && !cssFull) return;
    var root = fullRoot();
    if (root) {
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowUntil = Date.now() + 600;
      leaveFull(root);
      return;
    }
    if (Date.now() < swallowUntil && document.querySelector(".gspw-win")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowUntil = 0;
    }
  }, true);

  function start() {
    trackMaps();
    scan(document.body);
    new MutationObserver(function (records) {
      var added = false;
      records.forEach(function (r) {
        r.addedNodes.forEach(function (n) { if (n.nodeType === 1) { scan(n); added = true; } });
        r.removedNodes.forEach(function (n) { if (n === cssFull || (cssFull && n.contains && n.contains(cssFull))) cssFull = null; });
      });
      dedupeAll();
      if (!added) {
        // A window shown by removing [hidden] still needs its controls checked once.
        document.querySelectorAll(ROOTS).forEach(function (n) { if (n.dataset.gspReady !== "1") enhance(n); });
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
  }

  window.GSPopupWindowControls = { scan: scan, enhance: enhance };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
