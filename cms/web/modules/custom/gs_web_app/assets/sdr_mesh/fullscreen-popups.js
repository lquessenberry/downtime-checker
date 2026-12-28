/* Full screen button on popups (Will, Dec 21 2026): every popup / card with a close or
 * minimize button in its title bar gets a full screen button right next to them (desktop and
 * phones). Full screen fills the window (inside the phone safe areas and above the bottom bar),
 * the content uses the extra room, and scrolls inside the popup if it still does not fit.
 * Pressing the button again, or Escape, puts the popup back exactly where it was.
 * Shared by noglobe.app and globalstatus.app. Does not touch cesium.css or sky.js.
 */
(function () {
  "use strict";
  if (window.GsaFullscreenPopups) return;

  var BTN = "gsa-fs-btn";
  var FS = "gsa-popup-fs";
  var SKIP_CLOSE = ".welcome-close, .drawer-close, .street-close, .lc-fill-close, .sim-lb-close, .gs-seas-pill-close, .cesium-credit-lightbox-close, .ngb-x, [data-welcome-close]";
  // Popups that are already the whole screen, or not popups.
  var SKIP_CARD = ".sp-overlay, #sp-overlay, .sp-topbar, .sm-window, .zoom-controls, .active-row, .map-wrap, #zoom-slider, #level-panel, .welcome, .welcome-card, .rail, .ngb-board, .street-stage, #street-stage, .sim-lb, .cesium-credit-lightbox, body, html";
  var PROPS = ["position", "left", "top", "right", "bottom", "width", "height", "max-width", "max-height",
    "min-width", "min-height", "margin", "transform", "inset", "border-radius", "z-index", "overflow",
    "overflow-x", "overflow-y", "box-sizing", "padding-bottom"];
  var fsCard = null;
  var savedStyle = null;
  var savedBtn = null;

  function cls(e) { return e && typeof e.className === "string" ? e.className : (e && e.className && e.className.baseVal) || ""; }
  function shown(e) {
    if (!e || e.hidden) return false;
    var r = e.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    var cs = getComputedStyle(e);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function isClose(b) {
    if (b.matches(SKIP_CLOSE)) return false;
    var t = (b.textContent || "").trim();
    var lab = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).trim();
    var c = cls(b);
    if (/^(close|hide|dismiss)\b/i.test(lab)) return true;
    if (/(^|[-_\s])(close|x)$/.test(c) || /-close\b/.test(c) || /(^|\s)close(\s|$)/.test(c)) return true;
    return /^[\u00d7\u2715\u2716xX]$/.test(t);
  }
  function isMin(b) {
    var t = (b.textContent || "").trim();
    var lab = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).trim();
    var c = cls(b);
    // SDR Workbench tune down / up steps show a minus sign but are not minimize buttons.
    if (b.classList.contains("gsr-step") || b.hasAttribute("data-gsr-step")) return false;
    if (/minimi[sz]e|collapse/i.test(lab)) return true;
    if (/-min\b/.test(c) || /(^|\s)min(\s|$)/.test(c)) return true;
    return /^[\u2212\u2013\u2014_-]$/.test(t) && b.tagName === "BUTTON";
  }

  function innerBox(back, btn) {
    var e = btn.parentElement;
    while (e && e !== back) {
      var r = e.getBoundingClientRect();
      if (r.width < window.innerWidth - 2 || r.height < window.innerHeight - 2) {
        if (e.classList && e.classList.contains("gsr-wb-head")) { e = e.parentElement; continue; }
        if (isTitleBar(e)) { e = e.parentElement; continue; }
        if (e.parentElement === back || getComputedStyle(e).position !== "static" || /(^|[-_\s])(card|panel|popup|box)(\s|$)|-box\b/.test(cls(e))) return e;
      }
      e = e.parentElement;
    }
    return null;
  }
  // A popup that goes full screen by itself (Bible panels use .is-full) fills the window, so it looked
  // like a full-screen backdrop and its own title bar was picked as an "inner box", which added a
  // second injected full screen button next to the first one.
  function isTitleBar(e) {
    if (!e) return false;
    if (e.tagName === "HEADER") return true;
    return /(^|[-_\s])(head|header|titlebar|title-bar|ctrls|controls|actions)(\s|$)/.test(cls(e));
  }
  function isNativeFs(b) {
    if (!b || b.classList.contains(BTN)) return false;
    var lab = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).trim();
    var c = cls(b);
    if (/^(close|exit|leave)\b/i.test(lab) && !/^exit full/i.test(lab)) return false;
    if (/full[\s-]*screen/i.test(lab)) return true;
    return /(^|[-_\s])(full|fs)$/.test(c) || /-fs-btn$/.test(c);
  }
  function hasNativeFs(card) {
    var list = card.querySelectorAll("button, [role=button]");
    var cr = card.getBoundingClientRect();
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!isNativeFs(b)) continue;
      var host = cardOf(b);
      if (host !== card && !(host && card.contains(host))) continue;
      var r = b.getBoundingClientRect();
      if (r.height > 0 && r.top - cr.top < 70) return true;
    }
    return false;
  }

  function cardOf(btn) {
    var p = btn.parentElement, fallback = null;
    while (p && p !== document.body && p !== document.documentElement) {
      if (p.matches(SKIP_CARD)) return null;
      // The SDR / Mesh Workbench title bar is never a popup of its own (it could be picked as the
      // inner box while the dragged Workbench goes full screen, adding a duplicate full screen button).
      if (p.classList && p.classList.contains("gsr-wb-head")) { p = p.parentElement; continue; }
      // Cards laid out inside .stage-stack (aircraft, outages, hunger, conflicts) are position: relative;
      // each one is its own popup, not the stack around it.
      if (p.parentElement && p.parentElement.classList && p.parentElement.classList.contains("stage-stack")) return p;
      var cs = getComputedStyle(p);
      if (cs.position === "fixed" || cs.position === "absolute") {
        // A full-screen backdrop (Resources & About) is not the card: use the box inside it.
        var pr = p.getBoundingClientRect();
        if (pr.width >= window.innerWidth - 2 && pr.height >= window.innerHeight - 2 && p !== fallback && innerBox(p, btn)) return innerBox(p, btn);
        return p;
      }
      if (!fallback && (p.getAttribute("role") === "dialog" || /(^|[-_\s])(card|panel|popup|box)(\s|$)|-card\b|-panel\b|-box\b/.test(cls(p)))) fallback = p;
      p = p.parentElement;
    }
    return fallback;
  }

  function buttonsIn(card) {
    var out = [];
    var list = card.querySelectorAll("button, [role=button]");
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.classList.contains(BTN)) continue;
      if (cardOf(b) !== card) continue;
      out.push(b);
    }
    return out;
  }

  var ICON_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_EXIT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function makeBtn(ref) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = BTN;
    b.innerHTML = ICON_OPEN;
    b.setAttribute("aria-label", "Full screen");
    b.setAttribute("aria-pressed", "false");
    b.title = "Full screen";
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var card = b._gsaCard;
      if (!card) return;
      if (card.classList.contains(FS)) exitFs();
      else enterFs(card, b);
    });
    b.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    return b;
  }

  function copyLook(b, ref) {
    var cs = getComputedStyle(ref);
    var r = ref.getBoundingClientRect();
    var s = b.style;
    // A full-width close bar (heading/tilt panel, zoom slider): use a square button the bar's height.
    var side = r.width > r.height * 1.8 ? r.height : r.width;
    r = { left: r.right - side, right: r.right, top: r.top, width: side, height: r.height, wide: r.width > r.height * 1.8 };
    b._gsaWide = r.wide;
    s.setProperty("width", Math.round(r.width) + "px", "important");
    s.setProperty("height", Math.round(r.height) + "px", "important");
    s.setProperty("background", cs.backgroundColor === "rgba(0, 0, 0, 0)" && cs.backgroundImage === "none" ? "transparent" : cs.background, "");
    s.setProperty("border", cs.borderTopWidth + " " + cs.borderTopStyle + " " + cs.borderTopColor);
    s.setProperty("border-radius", cs.borderRadius);
    s.setProperty("color", cs.color);
    s.setProperty("box-shadow", cs.boxShadow);
    b._gsaRefPos = cs.position;
  }

  // Put the button right before the minimize button (or the close button when there is none).
  function placeBtn(card, b, min, close) {
    var anchor = min || close;
    var ref = anchor;
    if (b._gsaAnchor !== anchor || b.parentNode !== anchor.parentNode) {
      anchor.parentNode.insertBefore(b, anchor);
      b._gsaAnchor = anchor;
    }
    copyLook(b, ref);
    var cs = getComputedStyle(ref);
    if (cs.position === "absolute" || cs.position === "fixed") {
      var rr = ref.getBoundingClientRect();
      var other = min && close && shown(close) ? close.getBoundingClientRect() : null;
      var gap = 4;
      if (other && other.left >= rr.right - 1) gap = Math.max(2, Math.round(other.left - rr.right));
      var w = b.getBoundingClientRect().width || rr.width;
      // left edge of the new button = ref.left - gap - w, expressed from the right edge of the offset parent
      var op = b.offsetParent || card;
      var or = op.getBoundingClientRect();
      var right = or.right - (rr.left - gap) ;
      // borders of the offset parent
      right -= parseFloat(getComputedStyle(op).borderRightWidth) || 0;
      b.style.setProperty("position", "absolute", "important");
      b.style.setProperty("right", Math.round(right) + "px", "important");
      b.style.setProperty("left", "auto", "important");
      b.style.setProperty("top", cs.top, "important");
      b.style.setProperty("bottom", "auto", "important");
      b.style.setProperty("margin", "0", "important");
      b._gsaAbs = true;
      b._gsaShift = Math.round(w + gap);
    } else {
      b.style.removeProperty("position");
      b.style.setProperty("position", "relative");
      b.style.setProperty("flex", "0 0 auto");
      // Keep it against the close button even when the title bar spreads its items apart.
      b.style.setProperty("margin", "0 4px 0 auto");
      var pcs = getComputedStyle(anchor.parentNode);
      if (pcs.display.indexOf("flex") >= 0 && pcs.flexDirection.indexOf("column") === 0) {
        // stacked bar (full-width close on top): put the button at the right end of that bar
        b.style.setProperty("position", "absolute", "important");
        b.style.setProperty("right", "6px", "important");
        b.style.setProperty("margin", "0", "important");
        var ar2 = anchor.getBoundingClientRect(), pr2 = anchor.parentNode.getBoundingClientRect();
        b.style.setProperty("top", Math.round(ar2.top - pr2.top + (ar2.height - b.getBoundingClientRect().height) / 2) + "px", "important");
        if (getComputedStyle(anchor.parentNode).position === "static") anchor.parentNode.style.position = "relative";
      }
      b._gsaAbs = false;
    }
  }

  // Absolutely placed title text / controls on the right must not run under the new button.
  function cr0(e) { return e.getBoundingClientRect(); }
  function min0Left(b) { return b._gsaAnchor.getBoundingClientRect().left; }
  function shiftNeighbours(card, b) {
    var prev = b._gsaShifted || [];
    if (b._gsaCardPad && (!b._gsaAbs || !shown(b))) { b._gsaCardPad.style.removeProperty("padding-right"); b._gsaCardPad._gsaPadSaved = false; b._gsaCardPad = null; }
    if (!b._gsaAbs || !shown(b)) {
      for (var k = 0; k < prev.length; k++) { prev[k].style.removeProperty("padding-right"); prev[k].style.removeProperty("margin-right"); }
      b._gsaShifted = [];
      return;
    }
    var br = b.getBoundingClientRect();
    var anchor = b._gsaAnchor;
    var ar = anchor.getBoundingClientRect();
    var shifted = [];
    // The card's own right padding keeps its content clear of the corner buttons.
    var anchorLeft = Math.min(ar.left, min0Left(b));
    if (anchorLeft - br.left > 0) {
      var ccs = getComputedStyle(card);
      var padR = parseFloat(ccs.paddingRight) || 0;
      var innerRight = cr0(card).right - (parseFloat(ccs.borderRightWidth) || 0) - padR;
      if (innerRight > br.left + 1 && padR > 0) {
        if (!card._gsaPadSaved) { card._gsaPadSaved = true; card._gsaPad0 = padR; }
        card.style.setProperty("padding-right", Math.round(card._gsaPad0 + b._gsaShift) + "px", "important");
        b._gsaCardPad = card;
      }
    }
    var all = card.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e === b || b.contains(e) || e.classList.contains(BTN)) continue;
      if (e.tagName === "CANVAS" || e.tagName === "IMG" || e.tagName === "svg") continue;
      if (e.closest && e.closest(".gsr-wb-body, .gsr-sb-host, .gsr-scope, .gsr-log")) continue;
      var r = e.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      // elements in the title strip that reach into the new button's space from the left
      var inStrip = r.top < br.bottom && r.bottom > br.top;
      if (!inStrip) continue;
      // Content boxes (the shared #selected ship card body) run under the close
      // button too and already keep a right padding for it, so they also count.
      if (r.right > br.left + 1 && r.left < br.left && (r.right <= ar.right + 2 || ((e.contains(anchor) || (anchor.parentNode && anchor.parentNode.contains(e) && e !== anchor.parentNode)) && !/^(BUTTON|A|INPUT|SELECT)$/.test(e.tagName)))) {
        var pcs = getComputedStyle(e);
        if (e.children.length || /^(H1|H2|H3|H4|SPAN|DIV|P|STRONG|HEADER)$/.test(e.tagName)) {
          if (prev.indexOf(e) < 0) e._gsaPad0 = parseFloat(pcs.paddingRight) || 0;
          e.style.setProperty("padding-right", Math.round((e._gsaPad0 || 0) + b._gsaShift) + "px", "important");
          shifted.push(e);
        }
      }
    }
    for (var j = 0; j < prev.length; j++) if (shifted.indexOf(prev[j]) < 0) { prev[j].style.removeProperty("padding-right"); }
    b._gsaShifted = shifted;
  }

  function scan() {
    var cards = [];
    var list = document.querySelectorAll("button, [role=button]");
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.classList.contains(BTN)) continue;
      if (!isClose(b)) continue;
      var card = cardOf(b);
      if (!card || cards.indexOf(card) >= 0) continue;
      cards.push({ card: card, close: b });
    }
    // Cards that only have a minimize button.
    for (var m = 0; m < list.length; m++) {
      var mb = list[m];
      if (mb.classList.contains(BTN) || !isMin(mb)) continue;
      var c2 = cardOf(mb);
      if (!c2) continue;
      var have = cards.some(function (x) { return x.card === c2; });
      if (!have) cards.push({ card: c2, close: null });
    }
    for (var n = 0; n < cards.length; n++) setup(cards[n].card, cards[n].close);
    // Remove buttons whose card lost its close button.
    var btns = document.querySelectorAll("." + BTN);
    for (var q = 0; q < btns.length; q++) {
      var bb = btns[q];
      if (!bb._gsaCard || !bb._gsaCard.isConnected) bb.remove();
    }
    if (fsCard && (!fsCard.isConnected || fsCard.hidden || !shown(fsCard))) exitFs();
    if (fsCard && fsCard.classList.contains("is-min")) exitFs();
  }

  function setup(card, close) {
    // GS-313: mark popups so popup-resize.js can add resize handles to every one of them.
    if (!card.classList.contains("gsa-popup-card")) card.classList.add("gsa-popup-card");
    // The popup already has its own full screen button in the title bar: keep exactly that one.
    if (hasNativeFs(card)) {
      var own = card._gsaFsBtn;
      if (own) { if (own.parentNode) own.parentNode.removeChild(own); card._gsaFsBtn = null; }
      var extra = card.querySelectorAll(":scope > * ." + BTN + ", :scope > ." + BTN);
      for (var x = 0; x < extra.length; x++) {
        var xb = extra[x];
        if (xb._gsaCard === card || (xb._gsaCard && card.contains(xb._gsaCard))) xb.remove();
      }
      return;
    }
    var btns = buttonsIn(card);
    var min = null, cl = null;
    var cr = card.getBoundingClientRect();
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest && b.closest(".gsr-wb-body, .gsr-sb-host, .gsr-scope, .gsr-log")) continue;
      var r = b.getBoundingClientRect();
      var nearTop = r.height > 0 && r.top - cr.top < 70;
      if (isClose(b) && (!cl || nearTop)) { if (!cl) cl = b; }
      if (isMin(b) && !min) min = b;
    }
    if (!cl) cl = close;
    var anchor = min && shown(min) ? min : cl;
    var existing = card._gsaFsBtn;
    if (card.classList.contains("is-min") || (card.id === "gsa-seasons" && false)) {
      if (existing) existing.hidden = true;
      return;
    }
    if (!anchor || !shown(card)) { if (existing) existing.hidden = true; return; }
    // Minimized surveillance panel shows "+" instead of the dash: still fine.
    var fb = existing;
    if (!fb || !fb.isConnected) {
      fb = makeBtn(anchor);
      fb._gsaCard = card;
      card._gsaFsBtn = fb;
    }
    fb.hidden = false;
    placeBtn(card, fb, min && shown(min) ? min : null, cl);
    shiftNeighbours(card, fb);
    var on = card.classList.contains(FS);
    if (fb._gsaOn !== on) {
      fb._gsaOn = on;
      fb.innerHTML = on ? ICON_EXIT : ICON_OPEN;
      fb.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
      fb.setAttribute("aria-pressed", on ? "true" : "false");
      fb.title = on ? "Exit full screen" : "Full screen";
    }
  }

  function bottomBar() {
    var vh = window.innerHeight, best = 0;
    var cands = document.querySelectorAll(".hud-bot, footer, nav");
    for (var i = 0; i < cands.length; i++) {
      var e = cands[i];
      if (fsCard && fsCard.contains(e)) continue;
      var cs = getComputedStyle(e);
      if (cs.position !== "fixed" && cs.position !== "absolute" && cs.position !== "sticky") {
        // grid rows at the bottom count too
        var rr = e.getBoundingClientRect();
        if (!(Math.abs(rr.bottom - vh) < 3 && rr.height < vh * 0.25 && rr.width > window.innerWidth * 0.5)) continue;
      }
      var r = e.getBoundingClientRect();
      if (r.height <= 0 || r.width < window.innerWidth * 0.5) continue;
      if (Math.abs(r.bottom - vh) < 3 && r.height < vh * 0.3) best = Math.max(best, r.height);
    }
    return best;
  }

  // drag-popups.js writes inline !important position/size on a dragged card, and inline
  // !important beats a stylesheet rule, so full screen writes its own inline !important values.
  var FS_INLINE = {
    position: "fixed", left: "env(safe-area-inset-left, 0px)", top: "env(safe-area-inset-top, 0px)",
    right: "env(safe-area-inset-right, 0px)", bottom: "calc(var(--gsa-fs-bottom, 0px) + env(safe-area-inset-bottom, 0px))",
    width: "auto", height: "auto", "max-width": "none", "max-height": "none", "min-width": "0", "min-height": "0",
    margin: "0", transform: "none", inset: null
  };
  function applyFsInline(card) {
    card.style.removeProperty("inset");
    for (var k in FS_INLINE) if (FS_INLINE[k] !== null) card.style.setProperty(k, FS_INLINE[k], "important");
  }

  function enterFs(card, b) {
    if (fsCard && fsCard !== card) exitFs();
    fsCard = card;
    savedStyle = card.getAttribute("style");
    savedBtn = b;
    card._gsaFsScroll = card.scrollTop;
    var bar = bottomBar();
    card.style.setProperty("--gsa-fs-bottom", Math.round(bar) + "px");
    applyFsInline(card);
    card.classList.add(FS);
    card.scrollTop = 0;
    schedule(true);
    setTimeout(function () { redraw(card); }, 60);
    setTimeout(function () { redraw(card); }, 350);
  }

  function exitFs() {
    var card = fsCard;
    if (!card) return;
    fsCard = null;
    card.classList.remove(FS);
    card.style.removeProperty("--gsa-fs-bottom");
    if (savedStyle === null) card.removeAttribute("style");
    else card.setAttribute("style", savedStyle);
    savedStyle = null;
    if (card._gsaFsScroll != null) card.scrollTop = card._gsaFsScroll;
    schedule(true);
    setTimeout(function () { redraw(card); }, 60);
  }

  // Canvases drawn to the card width redraw on window resize.
  function redraw(card) {
    try { window.dispatchEvent(new Event("resize")); } catch (e) { /* ignore */ }
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && fsCard) { exitFs(); }
  }, true);
  // A minimized or closed card leaves full screen.
  document.addEventListener("click", function (ev) {
    if (!fsCard) return;
    var t = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!t || t.classList.contains(BTN)) return;
    if (!fsCard.contains(t)) return;
    if (isMin(t) || isClose(t)) setTimeout(function () { if (fsCard && (fsCard.hidden || !shown(fsCard) || fsCard.classList.contains("is-min"))) exitFs(); }, 0);
  }, true);

  var pending = false, again = false, scanning = false;
  function ignoredMutationTarget(n) {
    if (!n) return true;
    var el = n.nodeType === 1 ? n : n.parentElement;
    if (!el) return true;
    if (el.classList && el.classList.contains(BTN)) return true;
    if (el.closest && el.closest(".gsr-wb-body, .gsr-sb-host, .gsr-scope, .gsr-log, [data-gsr-meter], [data-gsr-level], ." + BTN)) return true;
    return false;
  }
  function schedule(force) {
    if (scanning) return;
    if (pending) { again = true; return; }
    pending = true;
    setTimeout(function () {
      pending = false;
      scanning = true;
      try { scan(); } catch (e) { if (window.console) console.warn("fullscreen popups", e); }
      finally { scanning = false; }
      if (again) { again = false; schedule(); }
    }, force ? 0 : 120);
  }
  function start() {
    var st = document.createElement("style");
    st.id = "gsa-fullscreen-popups-css";
    st.textContent = [
      "." + BTN + "{box-sizing:border-box;display:inline-flex!important;align-items:center;justify-content:center;padding:0!important;cursor:pointer;z-index:6;line-height:1;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
      "." + BTN + "[hidden]{display:none!important}",
      "." + BTN + " svg{width:62%;height:62%;display:block;pointer-events:none}",
      "." + BTN + ":hover{filter:brightness(1.25)}",
      "." + BTN + ":focus-visible{outline:2px solid #9fd4e2;outline-offset:1px}",
      "." + FS + "{position:fixed!important;left:env(safe-area-inset-left,0px)!important;top:env(safe-area-inset-top,0px)!important;",
      "right:env(safe-area-inset-right,0px)!important;bottom:calc(var(--gsa-fs-bottom,0px) + env(safe-area-inset-bottom,0px))!important;",
      "width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;",
      "margin:0!important;transform:none!important;border-radius:0!important;z-index:2147483000!important;overflow:auto!important;",
      "-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box!important}",
      "." + FS + " > *{max-width:none}"
    ].join("");
    document.head.appendChild(st);
    new MutationObserver(function (records) {
      if (scanning) return;
      for (var i = 0; i < records.length; i++) {
        if (!ignoredMutationTarget(records[i].target)) { schedule(); return; }
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    window.addEventListener("resize", function () { schedule(); setTimeout(function () { if (fsCard) applyFsInline(fsCard); }, 30); });
    schedule(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.GsaFullscreenPopups = { scan: scan, exit: exitFs, current: function () { return fsCard; } };
})();
