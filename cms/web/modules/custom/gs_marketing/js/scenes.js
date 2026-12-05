/**
 * Scenario switcher. Clicking another scenario cross-fades its baked poster
 * over the hero (and flies the live globe to its first view) before the page
 * changes, so the swap reads as one continuous camera move. The browser's
 * cross-document view transition (landing.css) finishes the job. Without
 * JavaScript these are plain links. Reduced motion: navigate at once.
 */
(function () {
  "use strict";

  function boot() {
    var nav = document.querySelector("[data-gs-scenes]");
    var hero = document.querySelector("[data-gs-hero]");
    if (!nav || !hero) return;
    var stage = hero.querySelector(".gs-landing__stage");
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* keep going */ }

    // Thumbnails load when the strip is first near the screen, never before
    // the hero poster has painted.
    function thumbs() {
      var imgs = nav.querySelectorAll("img[data-src]");
      for (var n = 0; n < imgs.length; n += 1) {
        imgs[n].setAttribute("src", imgs[n].getAttribute("data-src"));
        imgs[n].removeAttribute("data-src");
      }
    }
    if (document.readyState === "complete") setTimeout(thumbs, 50);
    else window.addEventListener("load", function () { setTimeout(thumbs, 50); });

    var links = nav.querySelectorAll("a[data-gs-scene]");
    function warm(a) {
      var src = a.getAttribute("data-gs-scene-poster");
      if (!src || a.getAttribute("data-warm")) return;
      a.setAttribute("data-warm", "1");
      var im = new Image();
      im.decoding = "async";
      im.src = src;
    }
    for (var n = 0; n < links.length; n += 1) {
      links[n].addEventListener("pointerenter", function (e) { warm(e.currentTarget); });
      links[n].addEventListener("focus", function (e) { warm(e.currentTarget); });
      links[n].addEventListener("touchstart", function (e) { warm(e.currentTarget); }, { passive: true });
    }

    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-gs-scene]");
      if (!a || !nav.contains(a) || a.getAttribute("aria-current") === "page") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      var poster = a.getAttribute("data-gs-scene-poster");
      if (reduce || !stage || !poster) return; // plain navigation
      e.preventDefault();
      var go = a.href;
      var cover = document.createElement("img");
      cover.className = "gs-landing__cover";
      cover.alt = "";
      cover.decoding = "async";
      var done = false;
      function leave() {
        if (done) return;
        done = true;
        window.location.assign(go);
      }
      cover.addEventListener("load", function () {
        stage.appendChild(cover);
        requestAnimationFrame(function () { cover.classList.add("is-on"); });
        document.dispatchEvent(new CustomEvent("gs-scene:leave", { detail: { slug: a.getAttribute("data-gs-scene"), url: go } }));
        window.setTimeout(leave, 380);
      });
      cover.addEventListener("error", leave);
      cover.src = poster;
      window.setTimeout(leave, 1500);
    });
    window.GsScenes = { count: function () { return links.length; } };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
