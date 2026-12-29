/* globalbigfootsightings.app only: Website View and 3D globe navigation. */
(function () {
  "use strict";
  var q = new URLSearchParams(location.search);
  var requested = (q.get("on") || q.get("layer") || q.get("layers") || "").split(",").filter(Boolean);
  var started = Date.now();

  function add() {
    var header = document.querySelector("header.hud-top");
    if (!header || document.getElementById("bf-website-view")) return;
    var a = document.createElement("a");
    a.id = "bf-website-view";
    a.href = "/app/";
    a.textContent = "Website View";
    a.setAttribute("aria-label", "Switch to Website View");
    var brand = header.querySelector(".brand");
    if (brand && brand.nextSibling) header.insertBefore(a, brand.nextSibling);
    else header.appendChild(a);
    function update() {
      var on = [];
      if (window.GsaMap && window.GsaMap.onKeys) {
        window.GsaMap.onKeys().forEach(function (k) {
          if (k === "bigfoot" || k === "ufo" || k === "board" || /^cr/.test(k)) on.push(k);
        });
      }
      a.href = "/app/" + (on.length ? "?on=" + encodeURIComponent(on.join(",")) : "");
    }
    ["pointerdown", "click", "focus", "contextmenu"].forEach(function (ev) { a.addEventListener(ev, update); });
  }

  function launch() {
    if (!requested.length) return;
    var M = window.GsaMap;
    if (!M || !M.setLayer || !M.isOn || !document.querySelector("#cesium canvas")) {
      if (Date.now() - started < 60000) setTimeout(launch, 250);
      return;
    }
    setTimeout(function () {
      try {
        var keys = M.layerKeys ? M.layerKeys() : requested;
        keys.forEach(function (k) {
          var want = requested.indexOf(k) >= 0;
          if (Boolean(M.isOn(k)) !== want) M.setLayer(k, want, {fly:false, quiet:true});
        });
        requested.forEach(function (k) {
          if (!M.isOn(k)) M.setLayer(k, true, {fly:false, quiet:true});
        });
        document.body.dataset.bfDeepLink = "ready";
      } catch (e) {
        document.body.dataset.bfDeepLink = "error";
        throw e;
      }
    }, 1200);
  }
  function start() {
    add();
    if (document.readyState === "complete") launch();
    else window.addEventListener("load", launch, {once:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
