/* quietearth.app only: return from the 3D globe to the Website View. */
(function () {
  "use strict";
  function add() {
    var header = document.querySelector("header.hud-top");
    if (!header || document.getElementById("qe-website-view")) return;
    var a = document.createElement("a");
    a.id = "qe-website-view";
    a.href = "/app/";
    a.textContent = "Website View";
    a.setAttribute("aria-label", "Switch to Website View");
    var brand = header.querySelector(".brand");
    if (brand && brand.nextSibling) header.insertBefore(a, brand.nextSibling);
    else header.appendChild(a);
    function update() {
      var on = [];
      document.querySelectorAll('[data-layer-toggle][aria-pressed="true"],[data-xl-toggle][aria-pressed="true"],[data-lc-toggle][aria-pressed="true"],[data-gn-toggle][aria-pressed="true"]').forEach(function (b) {
        var t = "";
        if (b.hasAttribute("data-layer-toggle")) t = b.getAttribute("data-layer-toggle");
        else if (b.hasAttribute("data-xl-toggle")) t = "x:" + b.getAttribute("data-xl-toggle");
        else if (b.hasAttribute("data-lc-toggle")) t = "c:" + b.getAttribute("data-lc-toggle");
        else if (b.hasAttribute("data-gn-toggle")) t = "gdeltnews";
        if (t && on.indexOf(t) < 0) on.push(t);
      });
      a.href = "/app/" + (on.length ? "?on=" + encodeURIComponent(on.join(",")) : "");
    }
    a.addEventListener("pointerdown", update);
    a.addEventListener("click", update);
    a.addEventListener("focus", update);
  }
  function news() {
    var q = new URLSearchParams(location.search);
    if ((q.get("on") || "").split(",").indexOf("gdeltnews") < 0) return;
    var tries = 0;
    var timer = setInterval(function () {
      var b = document.querySelector('[data-gn-toggle]');
      if (b) {
        if (b.getAttribute("aria-pressed") !== "true") b.click();
        clearInterval(timer);
      } else if (++tries > 40) clearInterval(timer);
    }, 500);
  }
  function start() { add(); news(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
