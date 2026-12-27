/**
 * Progressive landing hero.
 *
 * 1. The baked poster for beat 0 is in the HTML (works without JS).
 * 2. On a wide, capable connection without Save-Data or reduced motion, the
 *    beat's short loop plays over the poster.
 * 3. The live Cesium globe does not start on its own. It starts only for
 *    ?gs-hero=live or the play card (gs-play:wake). It fades in once the
 *    embed reports its tiles have loaded. Everything else keeps the baked
 *    view.
 *
 * Tour beats (tour.js) arrive as "gs-tour:beat" events. Live: posted to the
 * globe as gs-preview:focus. Baked: the beat's poster/loop is swapped in.
 * Force a state for QA with ?gs-hero=poster|loop|live.
 */
(function () {
  "use strict";

  var TIMEOUT = 8000;
  var TILE_ERROR_LIMIT = 24;

  function q(name) {
    try { return new URLSearchParams(window.location.search).get(name) || ""; } catch (e) { return ""; }
  }

  function media(query) {
    try { return window.matchMedia(query).matches; } catch (e) { return false; }
  }

  /**
   * What this browser may run. Exposed for tests as GsHero.capabilities().
   */
  function capabilities() {
    var nav = window.navigator || {};
    var conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
    var saveData = !!(conn && conn.saveData);
    var slow = !!(conn && /(^|-)2g$|^3g$/.test(String(conn.effectiveType || "")));
    var reduce = media("(prefers-reduced-motion: reduce)");
    var narrow = media("(max-width: 40rem)");
    var mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
    var cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
    var lowEnd = mem < 4 || cores < 4;
    return {
      saveData: saveData,
      slow: slow,
      reduce: reduce,
      narrow: narrow,
      lowEnd: lowEnd,
      webgl: webgl(),
      video: canVideo(),
    };
  }

  var glCache = null;
  function webgl() {
    if (glCache !== null) return glCache;
    glCache = "none";
    try {
      var c = document.createElement("canvas");
      var opts = { failIfMajorPerformanceCaveat: true };
      var gl = c.getContext("webgl2", opts) || c.getContext("webgl", opts);
      if (gl) {
        glCache = "ok";
      } else if (c.getContext("webgl2") || c.getContext("webgl")) {
        // Software rendering (SwiftShader and friends): the globe would crawl.
        glCache = "software";
      }
      var lose = gl && gl.getExtension && gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    } catch (e) {
      glCache = "none";
    }
    return glCache;
  }

  function canVideo() {
    try {
      var v = document.createElement("video");
      return !!(v.canPlayType && (v.canPlayType('video/webm; codecs="vp9"') || v.canPlayType("video/ogg") || v.canPlayType("video/mp4")));
    } catch (e) {
      return false;
    }
  }

  /**
   * Pure decision, unit-tested: which hero this browser gets.
   * @return {{loop: boolean, live: boolean, reason: string}}
   */
  function plan(cap, force) {
    if (force === "poster") return { loop: false, live: false, reason: "forced" };
    if (force === "loop") return { loop: !!cap.video, live: false, reason: "forced" };
    if (force === "live") return { loop: false, live: cap.webgl !== "none", reason: cap.webgl === "none" ? "no-webgl" : "forced" };
    var loop = !!cap.video && !cap.reduce && !cap.saveData && !cap.slow && !cap.narrow;
    var reason = "manual";
    if (cap.webgl === "none") reason = "no-webgl";
    else if (cap.webgl === "software") reason = "software-gl";
    else if (cap.saveData) reason = "save-data";
    else if (cap.slow) reason = "slow-network";
    else if (cap.reduce) reason = "reduced-motion";
    else if (cap.lowEnd) reason = "low-end";
    // The live globe stays off until ?gs-hero=live or the play card asks.
    return { loop: loop, live: false, reason: reason };
  }

  function boot() {
    var hero = document.querySelector("[data-gs-hero]");
    if (!hero) return;
    var stage = hero.querySelector(".gs-landing__stage");
    var list = hero.querySelector("[data-gs-tour]");
    var video = hero.querySelector(".gs-landing__loop");
    var status = hero.querySelector("[data-gs-hero-status]");
    var src = hero.getAttribute("data-gs-hero-src") || "";
    var origin = hero.getAttribute("data-gs-hero-origin") || "";
    var steps = [];
    try { steps = JSON.parse((list && list.getAttribute("data-gs-tour")) || "[]") || []; } catch (e) { steps = []; }

    var cap = capabilities();
    var force = q("gs-hero");
    var p = plan(cap, force);
    var beat = 0;
    var frame = null;
    var timer = 0;
    var live = false;
    var dead = false;
    var tileErrors = 0;
    var visible = true;
    var shot = null;

    function setState(state, reason) {
      hero.setAttribute("data-gs-hero", state);
      if (reason) hero.setAttribute("data-gs-hero-reason", reason);
      document.dispatchEvent(new CustomEvent("gs-hero:state", { detail: { state: state, reason: reason || "" } }));
    }

    function say(text) {
      if (status) status.textContent = text || "";
    }

    function posterFor(i) {
      return stage ? stage.querySelector('.gs-landing__poster[data-gs-beat="' + i + '"]') : null;
    }

    function hydrate(pic) {
      if (!pic || pic.getAttribute("data-hydrated")) return;
      pic.setAttribute("data-hydrated", "1");
      var nodes = pic.querySelectorAll("[data-srcset], [data-src]");
      for (var n = 0; n < nodes.length; n += 1) {
        if (nodes[n].getAttribute("data-srcset")) nodes[n].setAttribute("srcset", nodes[n].getAttribute("data-srcset"));
        if (nodes[n].getAttribute("data-src")) nodes[n].setAttribute("src", nodes[n].getAttribute("data-src"));
      }
    }

    function showPoster(i) {
      var pic = posterFor(i);
      if (!pic) return;
      hydrate(pic);
      var all = stage.querySelectorAll(".gs-landing__poster");
      for (var n = 0; n < all.length; n += 1) all[n].classList.toggle("is-on", all[n] === pic);
      // Warm the next beat so the swap is instant.
      hydrate(posterFor((i + 1) % Math.max(1, steps.length)));
    }

    function playLoop(i) {
      if (!video || !p.loop || live) return;
      var loopSrc = steps[i] && steps[i].poster && steps[i].poster.loop;
      if (!loopSrc || (!loopSrc.webm && !loopSrc.ogg && !loopSrc.mp4)) {
        video.hidden = true;
        video.classList.remove("is-on");
        return;
      }
      var want = "";
      if (video.canPlayType('video/webm; codecs="vp9"') && loopSrc.webm) want = loopSrc.webm;
      else if (video.canPlayType("video/ogg") && loopSrc.ogg) want = loopSrc.ogg;
      else if (loopSrc.mp4) want = loopSrc.mp4;
      if (!want) return;
      video.classList.remove("is-on");
      if (video.getAttribute("src") !== want) {
        video.setAttribute("src", want);
        video.load();
      }
      video.hidden = false;
      var go = video.play();
      var shown = function () { video.classList.add("is-on"); };
      if (go && go.then) go.then(shown, function () { video.hidden = true; });
      else shown();
    }

    function stopLoop() {
      if (!video) return;
      try { video.pause(); } catch (e) { /* ignore */ }
      video.classList.remove("is-on");
      video.hidden = true;
    }

    function post(msg) {
      if (!frame || !frame.contentWindow || !origin) return;
      msg.v = 1;
      try { frame.contentWindow.postMessage(msg, origin); } catch (e) { /* navigating */ }
    }

    function focusMsg(i, fly) {
      var s = steps[i];
      if (!s) return null;
      return { basemap: s.basemap, layers: s.layers || [], view: s.view || null, target: s.target || null, fly: fly };
    }

    function fallback(reason) {
      window.clearTimeout(timer);
      dead = true;
      var wasLive = live;
      live = false;
      hero.classList.remove("is-live");
      if (frame) {
        var f = frame;
        frame = null;
        // Let the cross-fade back finish before the iframe goes.
        window.setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, wasLive ? 700 : 0);
      }
      showPoster(beat);
      playLoop(beat);
      setState("fallback", reason);
      if (wasLive) say("The live globe stopped. Showing a saved view.");
    }

    function goLive() {
      if (live || dead || !frame) return;
      window.clearTimeout(timer);
      live = true;
      stopLoop();
      hero.classList.add("is-live");
      setState("live", p.reason || "");
      post({ type: "gs-preview:render", on: visible });
    }

    function start() {
      if (frame || dead || !src || !origin) return;
      frame = document.createElement("iframe");
      frame.className = "gs-landing__globe";
      frame.title = "Live Global Status globe";
      frame.setAttribute("tabindex", "-1");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      frame.setAttribute("aria-hidden", "true");
      frame.addEventListener("error", function () { fallback("iframe-error"); });
      // The hash carries beat 0. A later beat is posted once the globe is up.
      frame.src = src;
      stage.appendChild(frame);
      setState(hero.getAttribute("data-gs-hero") === "loop" ? "loop" : "poster", "starting");
      timer = window.setTimeout(function () { fallback("timeout"); }, TIMEOUT);
    }

    window.addEventListener("message", function (e) {
      if (!frame || e.source !== frame.contentWindow || e.origin !== origin) return;
      var m = e.data;
      if (!m || m.v !== 1 || typeof m.type !== "string") return;
      if (m.type === "gs-preview:ready") {
        if (beat !== 0) post({ type: "gs-preview:focus", focus: focusMsg(beat, 0) });
      } else if (m.type === "gs-preview:tiles") {
        if (m.loaded && !live) goLive();
      } else if (m.type === "gs-preview:lost") {
        fallback("context-lost");
      } else if (m.type === "gs-preview:tile-error") {
        tileErrors = Math.max(tileErrors + 1, Number(m.count) || 0);
        if (!live && tileErrors >= TILE_ERROR_LIMIT) fallback("tile-errors");
      } else if (m.type === "gs-preview:error" && !live) {
        fallback("embed-error");
      }
    });

    var capEl = hero.querySelector("[data-gs-caption]");
    var creditEl = hero.querySelector("[data-gs-credit]");
    function describe(i) {
      var s = steps[i] || {};
      if (capEl) { capEl.textContent = s.caption || ""; capEl.hidden = !s.caption; }
      if (creditEl) { creditEl.textContent = s.credit || ""; creditEl.hidden = !s.credit; }
    }

    document.addEventListener("gs-tour:beat", function (e) {
      var i = e.detail && Number(e.detail.index);
      if (!Number.isFinite(i)) return;
      beat = i;
      describe(i);
      if (live) {
        post({ type: "gs-preview:focus", focus: focusMsg(i, cap.reduce ? 0 : 1.7) });
      } else {
        showPoster(i);
        playLoop(i);
      }
    });

    // Nuke Me asks for the ring preview. Live: the embed draws it on the
    // globe. Baked: the SVG schematic over the poster.
    document.addEventListener("gs-play:preview", function (e) {
      var zones = (e.detail && e.detail.zones) || [];
      if (live) post({ type: "gs-preview:play", action: "preview", zones: zones });
      drawRings(zones, !live);
    });
    document.addEventListener("gs-play:clear", function () {
      if (live) post({ type: "gs-preview:play", action: "clear" });
      drawRings([], false);
    });
    document.addEventListener("gs-play:wake", function () {
      // Drop it on me wants the real globe even when we would not start it
      // on our own (reduced motion, Save-Data). Still never without WebGL.
      if (!live && !frame && !dead && cap.webgl !== "none") {
        p.live = true;
        start();
      }
    });

    function drawRings(zones, show) {
      var svg = hero.querySelector("[data-gs-rings]");
      if (!svg) return;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (!show || !zones.length) {
        svg.hidden = true;
        return;
      }
      var NS = "http://www.w3.org/2000/svg";
      var n = zones.length;
      var outer = 92;
      var inner = outer * 0.12;
      for (var k = n - 1; k >= 0; k -= 1) {
        var r = n === 1 ? outer : inner + ((outer - inner) * k) / (n - 1);
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("r", r.toFixed(1));
        c.setAttribute("fill", zones[k].color);
        c.setAttribute("fill-opacity", "0.12");
        c.setAttribute("stroke", zones[k].color);
        c.setAttribute("stroke-width", "1.2");
        c.setAttribute("vector-effect", "non-scaling-stroke");
        c.style.setProperty("--gs-ring-delay", (k * 90) + "ms");
        svg.appendChild(c);
      }
      var gz = document.createElementNS(NS, "circle");
      gz.setAttribute("r", "2.2");
      gz.setAttribute("class", "gs-landing__gz");
      svg.appendChild(gz);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("y", "99");
      t.setAttribute("text-anchor", "middle");
      t.textContent = "SCHEMATIC \u00b7 NOT TO SCALE";
      svg.appendChild(t);
      svg.hidden = false;
    }

    // Lazy start: hero on screen, then idle. Off screen pauses the globe's
    // render loop so a scrolled-away hero costs nothing per frame.
    function whenIdle(fn) {
      if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 2000 });
      else window.setTimeout(fn, 600);
    }

    showPoster(0);
    if (p.loop) {
      setState("loop", p.reason);
      playLoop(0);
    } else {
      setState("poster", p.reason);
    }
    if (!p.live) {
      if (p.reason && p.reason !== "forced") hero.setAttribute("data-gs-hero-reason", p.reason);
      expose();
      return;
    }

    var started = false;
    function kick() {
      if (started) return;
      started = true;
      whenIdle(start);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var n = 0; n < entries.length; n += 1) {
          visible = entries[n].isIntersecting;
          if (visible) kick();
          if (live) post({ type: "gs-preview:render", on: visible });
        }
      }, { threshold: 0.05 });
      io.observe(hero);
    } else {
      kick();
    }
    document.addEventListener("visibilitychange", function () {
      if (live) post({ type: "gs-preview:render", on: !document.hidden && visible });
    });
    expose();

    function expose() {
      window.GsHero = {
        capabilities: function () { return cap; },
        plan: function () { return p; },
        state: function () { return hero.getAttribute("data-gs-hero"); },
        fallback: fallback,
      };
    }
    shot = null;
  }

  window.GsHeroPlan = plan;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
