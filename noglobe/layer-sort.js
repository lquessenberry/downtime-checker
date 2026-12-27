/* Global Status: alphabetical layer order inside every layer category.
 *
 * Will, Dec 15 2026: sort the layers inside EVERY category alphabetically by their
 * displayed name. The "ALL <CATEGORY>" master toggle stays at the top; the layers below
 * it are sorted. The order of the categories themselves does not change.
 *
 * Works on the LAYERS rail (.rail .layer-group) and on the categories picker
 * (.welcome-drop). The sort is generic and runs again whenever layers are added, so
 * layers added later stay sorted. Case-insensitive, numbers in natural order
 * (2 before 10). A layer's own note or legend right after it moves with it.
 * Original code for this project.
 */
(function () {
  "use strict";
  var collator = new Intl.Collator("en", { sensitivity: "base", numeric: true, ignorePunctuation: false });

  var PINNED_TOP = ["fe-sightline", "fe-stars", "fe-chicago"];
  function isButton(n) { return n.nodeType === 1 && n.tagName === "BUTTON"; }
  function isMaster(n) {
    return isButton(n) && (n.hasAttribute("data-cat-all") || n.hasAttribute("data-welcome-cat-all"));
  }
  function isLayer(n) {
    if (!isButton(n) || isMaster(n)) return false;
    if (n.classList.contains("sub-all")) return false;
    for (var i = 0; i < n.attributes.length; i += 1) {
      var a = n.attributes[i].name;
      if (/^data-(layer|sim|xl|sdr|cf|lc|gn|welcome-layer|welcome-hz|welcome-xl|welcome-sdr|welcome-cf|welcome-lc|welcome-gn|welcome-soon)-toggle$/.test(a)) return true;
      if (/^data-welcome-(layer|hz|xl|sdr|cf|lc|gn|soon)$/.test(a)) return true;
      if (a === "data-sdr-act" || a === "data-lc-allusa") return true;
    }
    return false;
  }
  function layerName(btn) {
    var el = btn.querySelector(".layer-name, .welcome-layer-name");
    var t = el ? el.textContent : btn.textContent;
    return (t || "").replace(/\s+/g, " ").trim();
  }

  // Sort one container's children. Returns true if anything moved.
  function sortContainer(box) {
    var kids = Array.prototype.slice.call(box.children);
    var first = -1;
    for (var i = 0; i < kids.length; i += 1) { if (isLayer(kids[i])) { first = i; break; } }
    if (first < 0) return false;
    // Units: a layer button plus the non-button nodes that follow it (its note, legend).
    var units = [], tail = [];
    var cur = null;
    for (var j = first; j < kids.length; j += 1) {
      var n = kids[j];
      if (isLayer(n)) { cur = { btn: n, nodes: [n], idx: units.length }; units.push(cur); }
      else if (isButton(n) || n.tagName === "SUMMARY" || n.tagName === "DETAILS") { cur = null; tail.push(n); }
      else if (cur) cur.nodes.push(n);
      else tail.push(n);
    }
    if (units.length < 2) return false;
    // Trailing notes not tied to the last layer (category notes) stay at the bottom.
    var last = units[units.length - 1];
    var moved = last.nodes.splice(1);
    var keepTail = [];
    moved.forEach(function (m) {
      if (belongsTo(m, last.btn)) last.nodes.push(m); else keepTail.push(m);
    });
    // noglobe.app (Will, Dec 21 2026): upgraded tests go to the top of the list, in this
    // order; every other layer keeps the alphabetical order below them.
    function pinRank(u) {
      var k = u.btn.getAttribute("data-layer-toggle") || u.btn.getAttribute("data-welcome-layer") || "";
      return PINNED_TOP.indexOf(k);
    }
    var sorted = units.slice().sort(function (a, b) {
      var pa = pinRank(a), pb = pinRank(b);
      if (pa >= 0 || pb >= 0) {
        if (pa >= 0 && pb >= 0) return pa - pb;
        return pa >= 0 ? -1 : 1;
      }
      var c = collator.compare(layerName(a.btn), layerName(b.btn));
      return c !== 0 ? c : a.idx - b.idx;
    });
    var order = [];
    sorted.forEach(function (u) { order = order.concat(u.nodes); });
    order = order.concat(keepTail, tail);
    var current = kids.slice(first);
    var same = order.length === current.length && order.every(function (n, k) { return n === current[k]; });
    if (same) return false;
    var frag = document.createDocumentFragment();
    order.forEach(function (n) { frag.appendChild(n); });
    box.appendChild(frag);
    return true;
  }

  // A note belongs to a layer when it names the layer's key, or when it is the
  // layer's own .gsx-note / legend placed right after it.
  function belongsTo(node, btn) {
    if (node.nodeType !== 1) return true;
    var keys = [];
    for (var i = 0; i < btn.attributes.length; i += 1) {
      var a = btn.attributes[i];
      if (/toggle$|^data-welcome-(layer|hz|xl|sdr|cf|lc|gn)$|^data-sdr-act$|^data-lc-allusa$/.test(a.name) && a.value) keys.push(a.value);
    }
    if (btn.hasAttribute("data-lc-allusa")) keys.push("allusa");
    var vals = [];
    for (var k = 0; k < node.attributes.length; k += 1) {
      var at = node.attributes[k];
      if (/note/.test(at.name) && at.value) vals.push(at.value);
    }
    if (vals.length) return vals.some(function (v) { return keys.indexOf(v) >= 0; });
    if (node.classList.contains("gsx-note")) {
      var nk = node.getAttribute("data-xl-note");
      return !nk || keys.indexOf(nk) >= 0;
    }
    // Unkeyed note or legend right after a layer: treat category-wide notes
    // (SDR band note, ADS-B status, community / news credits) as trailing.
    if (node.matches(".gsr-note, .gsc-note, .gn-pnote, .gn-credit, .layer-credit, [data-sdr-ui], [data-cf-ui], [data-gn-ui], [data-lc-ui]")) return false;
    return true;
  }

  var busy = false;
  function sortAll() {
    if (busy) return;
    busy = true;
    try {
      var boxes = document.querySelectorAll(".rail .layer-group, .welcome-drop");
      for (var i = 0; i < boxes.length; i += 1) sortContainer(boxes[i]);
    } finally {
      busy = false;
    }
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; sortAll(); }, 30);
  }

  function start() {
    sortAll();
    if (typeof MutationObserver === "function") {
      new MutationObserver(function (recs) {
        if (busy) return;
        for (var i = 0; i < recs.length; i += 1) {
          if (recs[i].addedNodes.length) { schedule(); return; }
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.GsaLayerSort = { sortAll: sortAll, sortContainer: sortContainer };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.addEventListener("load", schedule);
})();
