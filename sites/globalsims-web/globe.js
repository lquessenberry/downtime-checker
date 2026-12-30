/* globalsims.app: links between the 3D globe and the Website View. */
(function () {
  "use strict";
  var q = new URLSearchParams(location.search);
  var requested = q.get("sim") || q.get("on") || q.get("layer") || "";
  var started = Date.now();
  function toggles() {
    return Array.prototype.slice.call(document.querySelectorAll("[data-sim-toggle], [data-layer-toggle='effects']"));
  }
  function key(b) { return b.getAttribute("data-sim-toggle") || b.getAttribute("data-layer-toggle"); }
  function returnUrl() {
    var on = toggles().filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0];
    return "/app/" + (on ? "?sim=" + encodeURIComponent(key(on)) : "");
  }
  function addButton() {
    var header = document.querySelector("header.hud-top");
    if (!header || document.getElementById("sims-website-view")) return;
    var style = document.createElement("style");
    style.textContent =
      "#sims-website-view{pointer-events:auto;position:relative;z-index:23;display:inline-flex;align-items:center;justify-content:center;flex:none;margin:0 8px;padding:6px 11px;border:1px solid #e2b857;border-radius:8px;background:#13213a;color:#f3d58a;font:600 13px/1.2 system-ui,sans-serif;text-decoration:none;white-space:nowrap}" +
      "#sims-website-view:hover{background:#1c2e4c}" +
      "@media(max-width:800px){#sims-website-view{margin:0 3px;padding:5px 7px;font-size:11px}}" +
      ".rail button[aria-pressed='true'] svg,.rail button.on svg{color:#22c55e!important}";
    document.head.appendChild(style);
    var a = document.createElement("a");
    a.id = "sims-website-view";
    a.href = "/app/";
    a.textContent = "Website View";
    a.setAttribute("aria-label", "Switch to Website View");
    var brand = header.querySelector(".brand");
    if (brand && brand.nextSibling) header.insertBefore(a, brand.nextSibling);
    else header.appendChild(a);
    ["click","pointerdown","focus","contextmenu"].forEach(function (ev) {
      a.addEventListener(ev, function () { a.href = returnUrl(); });
    });
  }
  /* Ensure the Layers button can always reopen the sidebar manually. */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#open-categories");
    var W = window.GsaWelcome;
    if (!b || !W) return;
    var before = W.isOpen();
    setTimeout(function () {
      if (W.isOpen() !== before) return;
      if (before) W.close();
      else W.open({spin:false, dock:!window.matchMedia("(max-width: 800px)").matches});
    }, 0);
  }, true);

  function launch() {
    if (!requested) return;
    var ready = window.GsaMap && window.GsaHazardSim && window.GsaEffectsRadius && document.querySelector("#cesium canvas");
    if (!ready) {
      if (Date.now() - started < 60000) setTimeout(launch, 250);
      return;
    }
    setTimeout(function () {
      var b = toggles().filter(function (t) { return key(t) === requested; })[0];
      if (requested === "effects") window.GsaMap.setLayer("effects", true);
      else if (b && b.getAttribute("aria-pressed") !== "true") b.click();
      document.body.dataset.simsDeepLink = "ready";
    }, 1500);
  }
  function start() {
    addButton();
    if (document.readyState === "complete") launch();
    else window.addEventListener("load", launch, {once:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
