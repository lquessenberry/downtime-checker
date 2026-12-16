/* noglobe.app opening splash (GS-207).
 * A short muted video: the globe opening from Will's two clips, then a globe-to-flat
 * morph rendered from the projection maths (an azimuthal unrolling that ends exactly on
 * the site's north-polar azimuthal equidistant disc, Prime Meridian pointing down), so
 * every continent lands where the live map draws it.
 * On end or SKIP the video is scaled onto the live disc and faded out over the map.
 * The map loads underneath the whole time. Autoplay blocked, a load error, a stall or
 * prefers-reduced-motion: straight to the map (a 5 s stall or 30 s in all ends it too). Shown once per browser session;
 * ?splash=1 forces it, ?splash=0 turns it off.
 */
(function () {
  "use strict";
  var KEY = "ngSplashSeen";
  // Disc in the video frame (fractions of the square video side), from the render script.
  var DISC = { cx: 0.5, cy: 0.5444444, r: 0.3347222 };
  var q = "";
  try {
    var me = document.currentScript && document.currentScript.src;
    var m = me && /[?&]v=([^&]+)/.exec(me);
    if (m) q = "?v=" + m[1];
  } catch (e) { /* no cache string */ }
  var force = /[?&]splash=1\b/.test(location.search);
  if (/[?&]splash=0\b/.test(location.search)) return;
  try { if (!force && sessionStorage.getItem(KEY) === "1") return; } catch (e) { /* storage off */ }
  try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) { /* old browser */ }
  try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* storage off */ }

  var css = "#ng-splash{position:fixed;inset:0;z-index:2147483000;background:#070b10;overflow:hidden;" +
    "display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .7s ease}" +
    "#ng-splash.ng-splash-out{opacity:0;pointer-events:none}" +
    "#ng-splash video{display:block;width:min(100vw,100vh);height:min(100vw,100vh);object-fit:contain;" +
    "transform-origin:0 0;background:#070b10;will-change:transform}" +
    "#ng-splash .ng-splash-skip{position:absolute;right:max(16px,env(safe-area-inset-right));" +
    "bottom:max(18px,env(safe-area-inset-bottom));font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;" +
    "letter-spacing:.14em;color:#e8eef2;background:rgba(16,24,32,.72);border:1px solid rgba(159,212,226,.45);" +
    "border-radius:8px;padding:11px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#ng-splash .ng-splash-skip:hover,#ng-splash .ng-splash-skip:focus-visible{background:#163044;border-color:#9fd4e2;outline:none}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var box = document.createElement("div");
  box.id = "ng-splash";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "noglobe.app intro");
  var v = document.createElement("video");
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.setAttribute("aria-hidden", "true");
  v.poster = "/assets/splash/noglobe-splash-poster.webp" + q;
  [["webm", "video/webm"], ["mp4", "video/mp4"]].forEach(function (s) {
    var el = document.createElement("source");
    el.src = "/assets/splash/noglobe-splash." + s[0] + q;
    el.type = s[1];
    v.appendChild(el);
  });
  var skip = document.createElement("button");
  skip.type = "button";
  skip.className = "ng-splash-skip";
  skip.textContent = "SKIP \u203a";
  box.appendChild(v);
  box.appendChild(skip);
  (document.body || document.documentElement).appendChild(box);

  var done = false, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  // Where the live flat disc sits on the page: {x, y, r} in CSS pixels, or null.
  function liveDisc() {
    try {
      var F = window.GsaFlatEarth, C = window.Cesium;
      if (!F || !C || !F.isActive || !F.isActive()) return null;
      var vw = F.viewer(), s = vw.scene;
      var toWin = C.SceneTransforms.worldToWindowCoordinates || C.SceneTransforms.wgs84ToWindowCoordinates;
      var pole = toWin(s, C.Cartesian3.fromDegrees(0, 90)), eq = toWin(s, C.Cartesian3.fromDegrees(0, 0));
      if (!pole || !eq) return null;
      var rc = s.canvas.getBoundingClientRect();
      var r = 2 * Math.hypot(eq.x - pole.x, eq.y - pole.y); // equator is halfway to the rim
      if (!(r > 20) || !isFinite(r)) return null;
      return { x: rc.left + pole.x, y: rc.top + pole.y, r: r };
    } catch (e) { return null; }
  }
  function finish(align) {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    document.removeEventListener("keydown", onKey, true);
    var d = align ? liveDisc() : null;
    if (d) {
      var vr = v.getBoundingClientRect(), L = vr.width;
      var k = d.r / (DISC.r * L);
      var tx = d.x - DISC.cx * L * k, ty = d.y - DISC.cy * L * k;
      v.style.position = "absolute"; v.style.left = "0"; v.style.top = "0";
      v.style.transform = "translate(" + vr.left + "px," + vr.top + "px)";
      void v.offsetWidth;
      v.style.transition = "transform .6s cubic-bezier(.4,0,.2,1)";
      v.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + k + ")";
      setTimeout(fadeOut, 600);
    } else fadeOut();
  }
  function fadeOut() {
    box.classList.add("ng-splash-out");
    setTimeout(function () {
      try { v.pause(); v.removeAttribute("src"); while (v.firstChild) v.removeChild(v.firstChild); v.load(); } catch (e) { /* gone */ }
      if (box.parentNode) box.parentNode.removeChild(box);
      if (st.parentNode) st.parentNode.removeChild(st);
    }, 750);
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); finish(true); } }
  document.addEventListener("keydown", onKey, true);
  skip.addEventListener("click", function () { try { v.pause(); } catch (e) { /* ok */ } finish(true); });
  v.addEventListener("ended", function () { finish(true); });
  v.addEventListener("error", function () { finish(false); }, true);
  var started = false;
  v.addEventListener("playing", function () { started = true; });
  // Never stuck on the splash: nothing playing after 4 s, a stall of 5 s, or 30 s in total
  // goes to the map.
  later(function () { if (!started) finish(false); }, 4000);
  later(function () { finish(true); }, 30000);
  var lastT = -1, still = 0;
  var dog = setInterval(function () {
    if (done) { clearInterval(dog); return; }
    if (!started) return;
    if (v.currentTime === lastT) { if (++still >= 5) { clearInterval(dog); finish(true); } }
    else { still = 0; lastT = v.currentTime; }
  }, 1000);
  var p;
  try { p = v.play(); } catch (e) { finish(false); }
  if (p && p.catch) p.catch(function () { finish(false); });
  window.GsaSplash = { skip: function () { finish(true); }, isOpen: function () { return !done; } };
})();
