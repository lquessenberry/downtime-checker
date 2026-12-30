/**
 * Historic replay on /l/nuclear: Hiroshima (6 Aug 1945) and Nagasaki (9 Aug
 * 1945). When the Hiroshima or Nagasaki view is on, it runs a short sequence:
 * the camera flies in (the live globe's own move, or a zoom on the baked
 * poster), the date and time appear, then five rings open in turn, each
 * labelled with its documented distance and a cited source. The rings are a
 * schematic (evenly spaced, not to scale). Data: seed/replays.json, documented
 * figures only; no effects formulas anywhere in this file.
 *
 * Reduced motion: everything shown at once, no animation. No WebGL: nothing
 * here needs it (SVG over the baked poster). The Replay button runs it again.
 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var STEP = 1300;   // ms between rings
  var LEAD = 2300;   // fly-in and timestamp before the first ring

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function boot() {
    var panel = document.querySelector("[data-gs-replay]");
    var svg = document.querySelector("[data-gs-replay-rings]");
    var list = document.querySelector("[data-gs-tour]");
    var hero = document.querySelector("[data-gs-hero]");
    if (!panel || !svg || !list || !hero) return;
    var stage = hero.querySelector(".gs-landing__stage");
    var data = {};
    var steps = [];
    try { data = JSON.parse(panel.getAttribute("data-gs-replay-data") || "{}") || {}; } catch (e) { data = {}; }
    try { steps = JSON.parse(list.getAttribute("data-gs-tour") || "[]") || []; } catch (e) { steps = []; }
    var replays = data.replays || {};
    var sources = data.sources || {};
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* keep going */ }

    var q = function (name) { return panel.querySelector("[data-gs-replay-" + name + "]"); };
    var whenEl = q("when"), titleEl = q("title"), deviceEl = q("device"), zonesEl = q("zones");
    var totalsEl = q("totals"), memorialEl = q("memorial"), sourcesEl = q("sources");
    var again = panel.querySelector('[data-gs-replay-act="replay"]');
    var timers = [];
    var current = "";

    function later(ms, fn) { timers.push(window.setTimeout(fn, ms)); }
    function clear() {
      while (timers.length) window.clearTimeout(timers.pop());
    }
    function state(s) {
      panel.setAttribute("data-state", s);
      document.dispatchEvent(new CustomEvent("gs-replay:state", { detail: { id: current, state: s } }));
    }

    function cite(ids) {
      var out = [];
      (ids || []).forEach(function (id) { if (sources[id] && out.indexOf(id) === -1) out.push(id); });
      return out;
    }

    function buildSources(r) {
      var ids = [];
      cite(r.cite).concat(cite(r.totals_cite)).forEach(function (i) { if (ids.indexOf(i) === -1) ids.push(i); });
      (r.zones || []).forEach(function (z) { if (z.source && ids.indexOf(z.source) === -1 && sources[z.source]) ids.push(z.source); });
      sourcesEl.textContent = "";
      ids.forEach(function (id) {
        var li = el("li");
        var a = el("a", "", id);
        a.href = sources[id].url;
        a.target = "_blank";
        a.rel = "noreferrer noopener";
        li.appendChild(a);
        li.appendChild(document.createTextNode(" " + sources[id].label));
        sourcesEl.appendChild(li);
      });
    }

    function buildRings(r) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var zs = r.zones || [];
      var n = zs.length;
      var inner = 12;
      var outer = 90;
      // Outermost first in the DOM so inner rings sit on top; revealed innermost first.
      for (var k = n - 1; k >= 0; k -= 1) {
        var rad = n === 1 ? outer : inner + ((outer - inner) * k) / (n - 1);
        var g = document.createElementNS(NS, "g");
        g.setAttribute("data-ring", String(k));
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("r", rad.toFixed(1));
        c.setAttribute("fill", zs[k].color);
        c.setAttribute("fill-opacity", "0.13");
        c.setAttribute("stroke", zs[k].color);
        c.setAttribute("stroke-width", "1.4");
        c.setAttribute("vector-effect", "non-scaling-stroke");
        g.appendChild(c);
        var t = document.createElementNS(NS, "text");
        t.setAttribute("y", String(-(rad - 2.6)));
        t.setAttribute("text-anchor", "middle");
        t.textContent = zs[k].short || "";
        g.appendChild(t);
        svg.appendChild(g);
      }
      var gz = document.createElementNS(NS, "circle");
      gz.setAttribute("r", "1.8");
      gz.setAttribute("class", "gs-landing__gz");
      svg.appendChild(gz);
      var note = document.createElementNS(NS, "text");
      note.setAttribute("y", "98");
      note.setAttribute("text-anchor", "middle");
      note.setAttribute("class", "gs-replay__svgnote");
      note.textContent = "SCHEMATIC \u00b7 NOT TO SCALE";
      svg.appendChild(note);
    }

    function reveal(r, k, instant) {
      var g = svg.querySelector('[data-ring="' + k + '"]');
      if (g) g.classList.add("is-on");
      var z = r.zones[k];
      var li = el("li", "gs-replay__zone");
      li.style.setProperty("--gs-zone", z.color);
      var head = el("p", "gs-replay__zhead");
      head.appendChild(el("span", "gs-replay__swatch"));
      head.appendChild(el("strong", "", z.name));
      head.appendChild(el("span", "gs-replay__dist", z.dist));
      li.appendChild(head);
      if (z.detail) li.appendChild(el("p", "gs-replay__detail", z.detail));
      if (z.casualties) li.appendChild(el("p", "gs-replay__cas", z.casualties));
      if (z.source) li.appendChild(el("span", "gs-replay__src", "[" + z.source + "]"));
      zonesEl.appendChild(li);
      if (instant) li.classList.add("is-on");
      else window.requestAnimationFrame(function () { li.classList.add("is-on"); });
    }

    function finish(r) {
      totalsEl.textContent = r.totals || "";
      totalsEl.hidden = !r.totals;
      memorialEl.hidden = false;
      panel.classList.add("is-done");
      state("done");
    }

    function play(id) {
      clear();
      var r = replays[id];
      current = id;
      if (!r) {
        panel.hidden = true;
        svg.setAttribute("hidden", "");
        stage.classList.remove("is-flyin");
        state("idle");
        return;
      }
      document.dispatchEvent(new CustomEvent("gs-play-hold")); // the tour waits for the replay
      panel.hidden = false;
      panel.classList.remove("is-done");
      zonesEl.textContent = "";
      totalsEl.hidden = true;
      memorialEl.hidden = true;
      whenEl.textContent = "";
      titleEl.textContent = r.city;
      deviceEl.textContent = r.device + " · " + r.yield + " · " + r.burst;
      buildSources(r);
      buildRings(r);
      svg.removeAttribute("hidden");
      var n = (r.zones || []).length;
      if (reduce) {
        whenEl.textContent = r.when;
        for (var k = 0; k < n; k += 1) reveal(r, k, true);
        finish(r);
        return;
      }
      state("playing");
      // Fly-in: the live globe moves its own camera (hero.js); the baked view zooms.
      stage.classList.remove("is-flyin");
      void stage.offsetWidth;
      stage.classList.add("is-flyin");
      later(900, function () { whenEl.textContent = r.when; });
      for (var i = 0; i < n; i += 1) {
        (function (k) { later(LEAD + k * STEP, function () { reveal(r, k, false); }); })(i);
      }
      later(LEAD + n * STEP + 600, function () { finish(r); });
    }

    function onBeat(i) {
      var s = steps[i];
      play(s ? s.id : "");
    }

    document.addEventListener("gs-tour:beat", function (e) {
      var i = e.detail && Number(e.detail.index);
      if (Number.isFinite(i)) onBeat(i);
    });
    if (again) again.addEventListener("click", function () { if (current) play(current); });

    window.GsReplay = { play: play, current: function () { return current; }, ids: function () { return Object.keys(replays); } };
    // Page load: the first view may itself be a replay.
    onBeat(0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
