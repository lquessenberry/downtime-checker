/* Domain site layer filter (GS-189).
 * Each domain site is a copy of the Global Status app (globalstatus/ is only read at
 * build time). sites/build.py writes window.SITE_LAYERS = { groups: { <group id>: [layer names] }, ticker: bool }
 * into the page. Only those layers stay in the LAYERS rail and the layers picker;
 * categories with no kept layer are removed. "ALL ..." rows stay at the top of each
 * kept category. SDR & MESH device controls stay with that category.
 */
(function () {
  "use strict";
  var CFG = window.SITE_LAYERS;
  if (!CFG || !CFG.groups) return;
  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  var allow = {};
  var names = {};
  Object.keys(CFG.groups).forEach(function (g) {
    allow[g] = {};
    CFG.groups[g].forEach(function (n) { allow[g][norm(n)] = true; names[norm(n)] = true; });
  });
  var RAIL_TOGGLE = /^data-(layer|sim|xl|sdr|cf|lc|gn)-toggle$/;
  var PICK_TOGGLE = /^data-welcome-(layer|hz|xl|sdr|cf|lc|gn)$/;
  var PICK_GROUP = {
    simulators: "simulators", sdr: "sdr", community: "community", "flat-earth": "flat-earth",
    transportation: "transportation", news: "news", livecams: "livecams", space: "space", weather: "weather",
    disasters: "natural-disasters", floods: "floods-water", power: "power-comms", emergency: "emergency",
    surveillance: "surveillance", conflict: "conflict-military", health: "health", firearms: "firearms",
    crime: "crime", history: "history-archaeology", environment: "environment-energy", earth: "earth-oceans",
    government: "government-infrastructure", militias: "militias", population: "global-population",
    paranormal: "paranormal"
  };

  function hasAny(b, re) {
    for (var i = 0; i < b.attributes.length; i += 1) if (re.test(b.attributes[i].name)) return true;
    return false;
  }
  function nameOf(b) {
    var el = b.querySelector(".layer-name, .welcome-layer-name, .welcome-text strong");
    return norm(el ? el.textContent : b.textContent);
  }
  function dropLater(el) {
    var n = el.nextElementSibling;
    while (n && n.tagName !== "BUTTON" && n.tagName !== "DETAILS" && n.tagName !== "SUMMARY") {
      var nx = n.nextElementSibling;
      n.remove();
      n = nx;
    }
    el.remove();
  }

  function pruneRail() {
    Array.prototype.slice.call(document.querySelectorAll(".rail details.layer-group[data-layer-group]")).forEach(function (g) {
      var gid = g.getAttribute("data-layer-group");
      var keep = allow[gid];
      if (!keep) { g.remove(); return; }
      var kept = 0;
      Array.prototype.slice.call(g.querySelectorAll("button")).forEach(function (b) {
        if (!hasAny(b, RAIL_TOGGLE)) return;
        if (keep[nameOf(b)]) { kept += 1; return; }
        dropLater(b);
      });
      Array.prototype.slice.call(g.querySelectorAll("details")).forEach(function (d) {
        if (d !== g && !d.querySelector("button.layer")) d.remove();
      });
      if (!kept) g.remove();
    });
  }

  function prunePicker() {
    var list = document.querySelector("[data-welcome-list]");
    if (!list) return;
    // Simulator rows at the top: only on a site that keeps SIMULATORS.
    if (!allow.simulators) {
      Array.prototype.slice.call(list.querySelectorAll(".welcome-sims")).forEach(function (e) { e.remove(); });
    }
    Array.prototype.slice.call(list.querySelectorAll(".welcome-cat")).forEach(function (cat) {
      var t = cat.querySelector("[data-welcome-toggle]");
      if (!t) return;
      var gid = PICK_GROUP[t.getAttribute("data-welcome-toggle")] || t.getAttribute("data-welcome-toggle");
      var keep = allow[gid];
      if (!keep) { cat.remove(); return; }
      var drop = cat.querySelector(".welcome-drop");
      if (!drop) return;
      var kept = 0;
      Array.prototype.slice.call(drop.querySelectorAll("button")).forEach(function (b) {
        if (b.hasAttribute("data-welcome-cat-all") || b.hasAttribute("data-sdr-act") || b.hasAttribute("data-lc-allusa")) return;
        if (!(hasAny(b, PICK_TOGGLE) || hasAny(b, RAIL_TOGGLE))) return;
        if (keep[nameOf(b)]) { kept += 1; return; }
        dropLater(b);
      });
      // Rows are filled when the category opens; an unopened drop is not judged.
      if (drop.querySelector("button") && !kept && drop.querySelector("[data-welcome-cat-all]") && dropOpened(drop)) {
        // nothing kept after opening: hide the category
      }
      cat.setAttribute("data-site-kept", String(kept));
    });
  }
  function dropOpened() { return true; }

  // Picker rows are built lazily. Hide a kept category's picker entry only if, once it has
  // rows, none of them is allowed.
  function hideEmptyPickerCats() {
    Array.prototype.slice.call(document.querySelectorAll("[data-welcome-list] .welcome-cat[data-site-kept]")).forEach(function (cat) {
      var drop = cat.querySelector(".welcome-drop");
      if (!drop) return;
      var rows = Array.prototype.slice.call(drop.querySelectorAll("button")).filter(function (b) {
        return !b.hasAttribute("data-welcome-cat-all") && !b.hasAttribute("data-sdr-act") && (hasAny(b, PICK_TOGGLE) || hasAny(b, RAIL_TOGGLE));
      });
      if (rows.length) {
        var ok = rows.some(function (b) { return names[nameOf(b)]; });
        cat.hidden = !ok;
      }
    });
  }

  function pruneTicker() {
    if (CFG.ticker) return;
    var line = document.getElementById("status-line");
    if (line) line.style.display = "none";
  }

  var busy = false;
  function prune() {
    if (busy) return;
    busy = true;
    try { pruneRail(); prunePicker(); hideEmptyPickerCats(); pruneTicker(); } finally { busy = false; }
  }
  function start() {
    prune();
    new MutationObserver(function () { prune(); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", function () { setTimeout(prune, 0); setTimeout(prune, 300); }, true);
    var n = 0;
    var t = setInterval(function () { prune(); if (++n > 60) clearInterval(t); }, 500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
