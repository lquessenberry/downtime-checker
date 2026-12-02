/**
 * Hero layer tour. Each chip is one globe beat. The iframe hash is beat 0.
 * Later beats are gs-preview:focus so the previous layer turns off.
 * Nuke Me (gs-play-hold) stops the walk and keeps the camera.
 */
(function () {
  "use strict";

  var DWELL = 5400;

  function boot() {
    var list = document.querySelector("[data-gs-tour]");
    var frame = document.querySelector(".gs-landing__globe");
    if (!list || !frame) return;
    var steps;
    try {
      steps = JSON.parse(list.getAttribute("data-gs-tour") || "[]");
    } catch (e) {
      return;
    }
    if (!steps || !steps.length) return;

    var index = 0;
    var timer = 0;
    var intro = 0;
    var held = false;
    var reduce = false;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { /* keep moving */ }
    list.style.setProperty("--gs-tour", DWELL + "ms");

    function origin() {
      try {
        return new URL(frame.getAttribute("src") || "", window.location.href).origin;
      } catch (e) {
        return "";
      }
    }

    function paint(i) {
      var items = list.querySelectorAll("li");
      index = ((i % steps.length) + steps.length) % steps.length;
      for (var n = 0; n < items.length; n += 1) {
        var on = n === index;
        items[n].classList.toggle("is-on", on);
        var button = items[n].querySelector("button");
        if (button) button.setAttribute("aria-current", on ? "true" : "false");
      }
    }

    function post(step) {
      if (!frame.contentWindow) return;
      var target = origin();
      if (!target) return;
      frame.contentWindow.postMessage({
        v: 1,
        type: "gs-preview:focus",
        focus: {
          basemap: step.basemap,
          layers: step.layers || [],
          view: step.view || null,
          fly: reduce ? 0 : 1.7,
        },
      }, target);
    }

    function stop() {
      window.clearInterval(timer);
      window.clearTimeout(intro);
      timer = 0;
      intro = 0;
    }

    function queue() {
      stop();
      if (held || reduce || document.hidden || steps.length < 2) return;
      timer = window.setInterval(function () {
        paint(index + 1);
        post(steps[index]);
      }, DWELL);
    }

    paint(0);

    intro = window.setTimeout(function () {
      intro = 0;
      if (held || reduce || document.hidden || steps.length < 2) return;
      paint(1);
      post(steps[1]);
      queue();
    }, DWELL);

    list.addEventListener("click", function (e) {
      var button = e.target.closest("[data-gs-tour-go]");
      if (!button || !list.contains(button)) return;
      var next = Number(button.getAttribute("data-gs-tour-go"));
      if (!Number.isFinite(next)) return;
      stop();
      paint(next);
      post(steps[index]);
      queue();
    });

    document.addEventListener("gs-play-hold", function () {
      held = true;
      stop();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stop();
        return;
      }
      queue();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
