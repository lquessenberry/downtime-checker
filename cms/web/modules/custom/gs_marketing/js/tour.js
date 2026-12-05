/**
 * Hero layer tour. Each chip is one beat. This file only keeps time and
 * paints the chips; hero.js shows the beat (live globe or baked poster).
 * Nuke Me (gs-play-hold) and the Pause tour button stop the walk.
 */
(function () {
  "use strict";

  var DWELL = 5400;

  function boot() {
    var list = document.querySelector("[data-gs-tour]");
    if (!list) return;
    var items = list.querySelectorAll("li");
    var count = items.length;
    if (!count) return;
    var toggle = document.querySelector("[data-gs-tour-toggle]");
    var toggleLabel = toggle && toggle.querySelector("[data-gs-tour-toggle-label]");

    var index = 0;
    var timer = 0;
    var held = false;
    var paused = false;
    var reduce = false;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { /* keep moving */ }
    // Reduced motion: no auto-advance. Chips still switch views.
    if (reduce) paused = true;
    list.style.setProperty("--gs-tour", DWELL + "ms");

    function paint(i) {
      index = ((i % count) + count) % count;
      for (var n = 0; n < count; n += 1) {
        var on = n === index;
        items[n].classList.remove("is-on");
        var button = items[n].querySelector("button");
        if (button) button.setAttribute("aria-pressed", on ? "true" : "false");
      }
      // Restart the progress bar animation on the active chip.
      void list.offsetWidth;
      items[index].classList.add("is-on");
      list.classList.toggle("is-paused", paused || held);
    }

    function show(i) {
      paint(i);
      document.dispatchEvent(new CustomEvent("gs-tour:beat", { detail: { index: index } }));
    }

    function stop() {
      window.clearTimeout(timer);
      timer = 0;
    }

    function queue() {
      stop();
      if (held || paused || document.hidden || count < 2) return;
      timer = window.setTimeout(function () {
        show(index + 1);
        queue();
      }, DWELL);
    }

    function syncToggle() {
      if (!toggle) return;
      var off = paused || held;
      toggle.setAttribute("aria-pressed", off ? "true" : "false");
      if (toggleLabel) toggleLabel.textContent = off ? "Play tour" : "Pause tour";
      toggle.classList.toggle("is-paused", off);
      list.classList.toggle("is-paused", off);
    }

    paint(0);
    syncToggle();
    queue();

    list.addEventListener("click", function (e) {
      var button = e.target.closest("[data-gs-tour-go]");
      if (!button || !list.contains(button)) return;
      var next = Number(button.getAttribute("data-gs-tour-go"));
      if (!Number.isFinite(next)) return;
      show(next);
      queue();
    });

    var prev = document.querySelector("[data-gs-tour-prev]");
    var next = document.querySelector("[data-gs-tour-next]");
    if (prev) prev.addEventListener("click", function () { show(index - 1); queue(); });
    if (next) next.addEventListener("click", function () { show(index + 1); queue(); });

    if (toggle) {
      toggle.addEventListener("click", function () {
        if (held) {
          held = false;
          paused = false;
        } else {
          paused = !paused;
        }
        syncToggle();
        if (!paused) {
          show(index + 1);
        }
        queue();
      });
    }

    document.addEventListener("gs-play-hold", function () {
      held = true;
      stop();
      syncToggle();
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
