/* noglobe.app: links between the 3D view and the Website View. */
(function () {
  "use strict";
  var q = new URLSearchParams(location.search);
  var requested = (q.get("layer") || q.get("on") || "").split(",").filter(Boolean);
  var started = Date.now();

  function toggles() { return Array.prototype.slice.call(document.querySelectorAll("[data-layer-toggle]")); }
  function find(k) { return toggles().filter(function (b) { return b.getAttribute("data-layer-toggle") === k; })[0]; }
  function returnUrl() {
    var active = window.GsaFlatEarthTests && window.GsaFlatEarthTests.active();
    if (!active) {
      var on = toggles().filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0];
      if (on) active = on.getAttribute("data-layer-toggle");
    }
    return "/app/" + (active ? "?on=" + encodeURIComponent(active) : "");
  }
  function addButton() {
    var header = document.querySelector("header.hud-top");
    if (!header || document.getElementById("ng-website-view")) return;
    var style = document.createElement("style");
    style.textContent =
      "#ng-website-view{pointer-events:auto;position:relative;z-index:23;display:inline-flex;align-items:center;justify-content:center;flex:none;margin:0 8px;padding:6px 11px;border:1px solid #e2b857;border-radius:8px;background:#13213a;color:#f3d58a;font:600 13px/1.2 system-ui,sans-serif;text-decoration:none;white-space:nowrap}" +
      "#ng-website-view:hover{background:#1c2e4c}" +
      "@media(max-width:800px){#ng-website-view{margin:0 3px;padding:5px 7px;font-size:11px}}" +
      ".ng-green-layer[aria-pressed='true'] svg{color:#22c55e}";
    document.head.appendChild(style);
    var a = document.createElement("a");
    a.id = "ng-website-view";
    a.href = "/app/";
    a.textContent = "Website View";
    a.setAttribute("aria-label", "Switch to Website View");
    var brand = header.querySelector(".brand");
    if (brand && brand.nextSibling) header.insertBefore(a, brand.nextSibling);
    else header.appendChild(a);
    ["click", "pointerdown", "focus", "contextmenu"].forEach(function (ev) {
      a.addEventListener(ev, function () { a.href = returnUrl(); });
    });
  }
  function launch() {
    if (!requested.length) return;
    var M = window.GsaFlatEarth;
    var ready = M && M.isActive && M.isActive() && window.GsaFlatEarthTests && window.GsaMap && window.GsaMap.setLayer;
    if (!ready) {
      if (Date.now() - started < 60000) setTimeout(launch, 250);
      return;
    }
    setTimeout(function () {
      requested.forEach(function (k) {
        var b = find(k);
        if (b && b.getAttribute("aria-pressed") !== "true") {
          try { window.GsaMap.setLayer(k, true, { fly: false }); } catch (e) { b.click(); }
        }
      });
      document.body.dataset.ngDeepLink = "ready";
    }, 1200);
  }
  function start() {
    addButton();
    if (document.readyState === "complete") launch();
    else window.addEventListener("load", launch, { once: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* Keep the 3D view free of outbound links and modern credit names. */
(function () {
  "use strict";
  var replacements = [
    [/Jeran Campanella(?:'s|’s)? experiment/gi, "a published light experiment"],
    [/Jeran Campanella/gi, ""],
    [/\s*\(Fred Espenak(?:, NASA GSFC)?\)/g, ""],
    [/Fred Espenak,?\s*/g, ""],
    [/CesiumJS Simon 1994 planetary positions/g, "astronomical Sun and Moon positions"],
    [/CesiumJS/g, "astronomical calculations"],
    [/\(Cesium\)/g, ""],
    [/Norman B\. Leventhal Map & Education Center/g, "Leventhal Map & Education Center"],
    [/(?:https?:\/\/|www\.)[^\s<>"')]+/gi, ""]
  ];
  function cleanText(s) {
    var out = s;
    replacements.forEach(function (r) { out = out.replace(r[0], r[1]); });
    return out;
  }
  function sanitize(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      var parent = root.parentElement;
      if (parent && parent.closest("#ngb-board, #ngb-pincard, #board-list, script, style")) return;
      var c = cleanText(root.nodeValue);
      if (c !== root.nodeValue) root.nodeValue = c;
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var links = root.querySelectorAll ? root.querySelectorAll("a[href], area[href], form[action]") : [];
    Array.prototype.forEach.call(links, function (a) {
      var attr = a.hasAttribute("href") ? "href" : "action";
      var v = a.getAttribute(attr) || "";
      var external = false;
      try { var u = new URL(v, location.href); external = u.origin !== location.origin || !/^https?:$/.test(u.protocol); } catch (e) { external = true; }
      if (external) {
        if (a.tagName === "A") a.replaceWith(document.createTextNode(a.textContent));
        else a.removeAttribute(attr);
      }
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(sanitize);
  }
  var timer = null, pending = new Set();
  function flush() {
    timer = null;
    var roots = Array.from(pending); pending.clear();
    roots.forEach(function (n) { if (n.isConnected) sanitize(n); });
  }
  function startClean() {
    sanitize(document.body);
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        if (r.type === "attributes" || r.type === "characterData") pending.add(r.target);
        else r.addedNodes.forEach(function (n) { pending.add(n); });
      });
      if (!timer && pending.size) timer = setTimeout(flush, 100);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"], characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startClean);
  else startClean();
})();
