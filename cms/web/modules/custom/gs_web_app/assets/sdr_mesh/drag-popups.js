/* Draggable popups (Will, Dec 16 2026): every popup / card can be dragged by its title bar
 * (mouse, pen or touch), stays on screen, and remembers where it was put for this browser
 * session only. Buttons, sliders, links and inputs inside a card keep working.
 * Shared by globalstatus.app, noglobe.app and the domain sites built from globalstatus/.
 */
(function () {
  "use strict";
  if (window.GsaDragPopups) return;
  // Cards that can be dragged. The LAYERS list, side panels and full-screen dialogs are not here.
  var SELECTOR = [
    ".gs-fet", "#gsa-seasons", "#gs-airmap-box", ".fp-card", ".fp-detail",
    "[data-map-popup]", ".selected", ".level-panel", ".view-settings", ".scope-menu",
    ".ngb-pincard", ".ngb-spotcard", ".ng-res-box", ".traffic-dock", ".gsr-wb"
  ].join(",");
  var EXCLUDE = ".sm-window, .zoom-controls, .active-row, .map-wrap, .welcome, .welcome-card, .rail, .feed-col, #ng-splash, #boot-splash, .stage, body, html";
  var INTERACTIVE = "button, a, input, select, textarea, label, summary, option, [role=button], [role=slider], [role=tab], [contenteditable=true], video, audio";
  var STORE = "gsa-drag-popups";
  var MARGIN = 4;
  var saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(STORE) || "{}") || {}; } catch (e) { saved = {}; }
  function persist() { try { sessionStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { /* private mode */ } }

  function visible(elm) {
    if (!elm || elm.hidden) return false;
    var cs = getComputedStyle(elm);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    var r = elm.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function keyFor(elm) {
    if (elm.id) return "#" + elm.id;
    var c = elm.getAttribute("class") || "";
    return "." + c.trim().split(/\s+/).filter(function (x) { return x && x.indexOf("gsa-drag") !== 0 && x !== "is-min"; }).join(".");
  }

  function cardOf(node) {
    if (!node || !node.closest) return null;
    var c = node.closest(SELECTOR);
    if (!c || c.matches(EXCLUDE)) return null;
    // Full-screen overlays (inset 0 backdrops) are not cards.
    var cs = getComputedStyle(c);
    if (cs.position !== "fixed" && cs.position !== "absolute") {
      // Cards laid out inside .stage-stack are position: relative; allow those.
      if (!c.classList.contains("ng-res-box") && (!c.parentElement || !c.parentElement.classList.contains("stage-stack"))) return null;
    }
    return c;
  }

  function headerOf(card) {
    var heads = card.querySelectorAll("[class*='-head'], [class*='-top'], [class*='-title'], h1, h2, h3");
    var cr = card.getBoundingClientRect();
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      if (h.closest(SELECTOR) !== card) continue;
      var hr = h.getBoundingClientRect();
      if (hr.height > 0 && hr.top - cr.top < 60) return h;
    }
    return null;
  }

  function onTitleBar(card, target, y) {
    if (target.closest && target.closest(INTERACTIVE)) {
      var it = target.closest(INTERACTIVE);
      // A full-width button that is the card's top bar (the heading/tilt panel close bar)
      // doubles as the title bar: a drag moves the card, a tap still presses the button.
      var barButton = it !== card && it.tagName === "BUTTON" && it.getBoundingClientRect().width >= card.getBoundingClientRect().width * 0.6;
      if (it !== card && !barButton) return false;
    }
    var inner = cardOf(target);
    if (inner && inner !== card) return false;
    var cr = card.getBoundingClientRect();
    var head = headerOf(card);
    if (head && head.contains(target)) return true;
    var strip = Math.min(48, Math.max(28, cr.height * 0.25));
    return y - cr.top <= strip;
  }

  function place(card, left, top) {
    var cs = getComputedStyle(card);
    var w0 = card.getBoundingClientRect().width;
    if (cs.position !== "fixed") {
      // Inside a clipping / transformed ancestor? Fixed keeps it free anywhere on screen.
      card.style.setProperty("position", "fixed", "important");
    }
    card.style.setProperty("left", "0px", "important");
    card.style.setProperty("top", "0px", "important");
    card.style.setProperty("right", "auto", "important");
    card.style.setProperty("bottom", "auto", "important");
    card.style.setProperty("margin", "0", "important");
    if (cs.transform && cs.transform !== "none") card.style.setProperty("transform", "none", "important");
    // A transformed ancestor makes position:fixed relative to it; correct for that.
    if (!card._gsaDragWidth) card.style.setProperty("width", Math.round(w0) + "px", "important");
    card._gsaDragWidth = true;
    var base = card.getBoundingClientRect();
    var r = base;
    var vw = window.innerWidth, vh = window.innerHeight;
    if (r.width <= vw - 2 * MARGIN) left = Math.max(MARGIN, Math.min(left, vw - r.width - MARGIN));
    else left = Math.max(vw - r.width - MARGIN, Math.min(left, MARGIN));
    top = Math.max(MARGIN, Math.min(top, vh - Math.min(r.height, 36) - MARGIN));
    card.style.setProperty("left", Math.round(left - base.left) + "px", "important");
    card.style.setProperty("top", Math.round(top - base.top) + "px", "important");
    card.classList.add("gsa-dragged");
  }

  function restore(card) {
    var p = saved[keyFor(card)];
    if (!p || !visible(card)) return;
    if (card.classList.contains("gsa-popup-fs")) return; // full screen owns the position
    if (card._gsaDragPlaced === p.stamp) return;
    card._gsaDragPlaced = p.stamp;
    place(card, p.left, p.top);
  }

  var drag = null;
  document.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    var card = cardOf(ev.target);
    if (!card || !visible(card)) return;
    if (card.classList.contains("gsa-popup-fs")) return; // no dragging while full screen
    if (!onTitleBar(card, ev.target, ev.clientY)) return;
    var r = card.getBoundingClientRect();
    drag = { card: card, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, l0: r.left, t0: r.top, moved: false };
  }, true);

  document.addEventListener("pointermove", function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true;
      drag.card.classList.add("gsa-dragging");
    }
    place(drag.card, drag.l0 + dx, drag.t0 + dy);
    ev.preventDefault();
  }, { capture: true, passive: false });

  function end(ev) {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if (!d.moved) return;
    d.card.classList.remove("gsa-dragging");
    var r = d.card.getBoundingClientRect();
    var p = { left: r.left, top: r.top, stamp: Date.now() };
    saved[keyFor(d.card)] = p;
    d.card._gsaDragPlaced = p.stamp;
    persist();
    var swallow = function (e) { e.stopPropagation(); e.preventDefault(); };
    d.card.addEventListener("click", swallow, true);
    setTimeout(function () { d.card.removeEventListener("click", swallow, true); }, 350);
  }
  document.addEventListener("pointerup", end, true);
  // Touch: on a phone the pin card is full screen. The first move turns it into a smaller
  // floating card, and that layout change makes Chrome cancel the pointer, so the card stopped
  // after a few pixels. Keep following the finger with touch events until the finger lifts.
  document.addEventListener("pointercancel", function (ev) {
    if (!drag || ev.pointerId !== drag.id || !drag.moved || drag.touch) { end(ev); return; }
    drag.touch = true;
  }, true);
  document.addEventListener("touchmove", function (ev) {
    if (!drag || !drag.touch || ev.touches.length !== 1) return;
    var t = ev.touches[0];
    place(drag.card, drag.l0 + (t.clientX - drag.x0), drag.t0 + (t.clientY - drag.y0));
    if (ev.cancelable) ev.preventDefault();
  }, { capture: true, passive: false });
  function touchEnd() { if (drag && drag.touch) end(null); }
  document.addEventListener("touchend", touchEnd, true);
  document.addEventListener("touchcancel", touchEnd, true);

  function restoreAll() {
    if (!Object.keys(saved).length) return;
    var list = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < list.length; i++) restore(list[i]);
  }
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; restoreAll(); }, 60);
  }
  function start() {
    new MutationObserver(function (records) {
      if (!Object.keys(saved).length) return;
      for (var i = 0; i < records.length; i++) {
        var t = records[i].target;
        var el = t && (t.nodeType === 1 ? t : t.parentElement);
        if (el && el.closest && el.closest(".gsr-wb-body, .gsr-sb-host, .gsr-scope, .gsr-log, [data-gsr-meter], [data-gsr-level]")) continue;
        schedule(); return;
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    window.addEventListener("resize", function () {
      var list = document.querySelectorAll(".gsa-dragged");
      for (var i = 0; i < list.length; i++) {
        var r = list[i].getBoundingClientRect();
        if (visible(list[i])) place(list[i], r.left, r.top);
      }
    });
    var st = document.createElement("style");
    st.id = "gsa-drag-popups-css";
    st.textContent = ".gs-fet-head,.gs-fet .gs-fet-title,.gs-seas,.ngb-pc-head,.ngb-spotcard,.gs-amb-head,.ac-top,.view-head,[data-map-popup] h2{touch-action:none}" +
      ".gsa-dragging{user-select:none!important;-webkit-user-select:none!important;transition:none!important}";
    document.head.appendChild(st);
    schedule();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.GsaDragPopups = { selector: SELECTOR, restore: restoreAll };
})();
