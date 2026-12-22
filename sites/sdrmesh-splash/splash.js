/* sdr-mesh.app opening splash (GS-228).
 * Will's approved sdr-mesh-splash-v3 video (18.3 s, with its orchestral soundtrack).
 * Autoplay starts MUTED so browsers allow it; the SOUND button turns the soundtrack on.
 * The SKIP button or Esc ends it, and it fades into the site when the video finishes.
 * Shown once per browser session; ?splash=1 forces it, ?splash=0 turns it off.
 * If autoplay is blocked or the video fails, the end image is shown for about 2.5 s instead.
 * Never blocks the site: nothing playing after 6 s, a 6 s stall, or 40 s in all ends it.
 * prefers-reduced-motion: no splash. The video is fitted whole (object-fit: contain), 16:9.
 * The same video is also at /sdr-mesh-splash.mp4 for direct download.
 */
(function () {
  "use strict";
  var KEY = "smSplashSeen";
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

  var btn = "position:absolute;bottom:max(18px,env(safe-area-inset-bottom));font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;" +
    "letter-spacing:.14em;color:#e8eef2;background:rgba(10,14,18,.78);border:1px solid rgba(200,210,215,.5);" +
    "border-radius:8px;padding:11px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent;z-index:2;";
  var css = "#sm-splash{position:fixed;inset:0;z-index:2147483000;background:#05070a;overflow:hidden;" +
    "display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .8s ease}" +
    "#sm-splash.sm-splash-out{opacity:0;pointer-events:none}" +
    "#sm-splash video,#sm-splash img{display:block;width:100vw;height:100vh;height:100dvh;object-fit:contain;" +
    "object-position:center center;background:#05070a}" +
    "#sm-splash img{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}" +
    "#sm-splash img.sm-splash-show{opacity:1}" +
    "#sm-splash .sm-splash-skip{" + btn + "right:max(16px,env(safe-area-inset-right))}" +
    "#sm-splash .sm-splash-sound{" + btn + "left:max(16px,env(safe-area-inset-left));border-color:rgba(90,220,140,.75)}" +
    "#sm-splash .sm-splash-skip:hover,#sm-splash .sm-splash-skip:focus-visible," +
    "#sm-splash .sm-splash-sound:hover,#sm-splash .sm-splash-sound:focus-visible{background:#1a232b;border-color:#d8e0e4;outline:none}" +
    "@media (max-width:600px){#sm-splash .sm-splash-skip,#sm-splash .sm-splash-sound{font-size:12px;padding:10px 13px}}";
  var st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var box = document.createElement("div");
  box.id = "sm-splash";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "sdr-mesh.app intro");
  var v = document.createElement("video");
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.setAttribute("aria-hidden", "true");
  var base = "/assets/splash/sdr-mesh-splash";
  v.poster = base + "-poster.webp" + q;
  var src = document.createElement("source");
  src.src = base + ".mp4" + q;
  src.type = "video/mp4";
  v.appendChild(src);
  var img = document.createElement("img");
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  img.src = base + "-end.webp" + q;
  var skip = document.createElement("button");
  skip.type = "button";
  skip.className = "sm-splash-skip";
  skip.id = "sm-splash-skip";
  skip.textContent = "SKIP \u203a";
  var sound = document.createElement("button");
  sound.type = "button";
  sound.className = "sm-splash-sound";
  sound.id = "sm-splash-sound";
  sound.setAttribute("aria-pressed", "false");
  sound.textContent = "\ud83d\udd07 UNMUTE / SOUND";
  box.appendChild(v);
  box.appendChild(img);
  box.appendChild(sound);
  box.appendChild(skip);

  function mount() {
    if (box.parentNode) return;
    (document.body || document.documentElement).appendChild(box);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  var done = false, timers = [], dog = null;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function fadeOut() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    if (dog) clearInterval(dog);
    document.removeEventListener("keydown", onKey, true);
    try { v.muted = true; } catch (e) { /* ok */ }
    box.classList.add("sm-splash-out");
    setTimeout(function () {
      try { v.pause(); v.removeAttribute("src"); while (v.firstChild) v.removeChild(v.firstChild); v.load(); } catch (e) { /* gone */ }
      if (box.parentNode) box.parentNode.removeChild(box);
      if (st.parentNode) st.parentNode.removeChild(st);
    }, 850);
  }
  var fellBack = false;
  function showImage() {
    if (done || fellBack || started) return;
    fellBack = true;
    mount();
    try { v.pause(); } catch (e) { /* ok */ }
    sound.style.display = "none";
    img.classList.add("sm-splash-show");
    later(fadeOut, 2500);
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); fadeOut(); } }
  document.addEventListener("keydown", onKey, true);
  skip.addEventListener("click", function (e) { e.stopPropagation(); fadeOut(); });
  sound.addEventListener("click", function (e) {
    e.stopPropagation();
    var on = v.muted;
    v.muted = !on;
    if (on) { v.volume = 1; try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (er) { /* ok */ } }
    sound.setAttribute("aria-pressed", on ? "true" : "false");
    sound.textContent = on ? "\ud83d\udd0a SOUND ON" : "\ud83d\udd07 UNMUTE / SOUND";
  });
  v.addEventListener("ended", fadeOut);
  v.addEventListener("error", function (e) { if (e.target !== v) return; if (!started) showImage(); else fadeOut(); }, true);
  var started = false;
  v.addEventListener("playing", function () { started = true; });
  later(function () { if (!started) showImage(); }, 6000);
  later(fadeOut, 40000);
  var lastT = -1, still = 0;
  dog = setInterval(function () {
    if (done) { clearInterval(dog); return; }
    if (!started) return;
    if (v.currentTime === lastT) { if (++still >= 6) { clearInterval(dog); fadeOut(); } }
    else { still = 0; lastT = v.currentTime; }
  }, 1000);
  function tryPlay() {
    var p;
    try { p = v.play(); } catch (e) { showImage(); return; }
    if (p && p.catch) p.catch(function () { showImage(); });
  }
  tryPlay();
  window.GsaSdrMeshSplash = { skip: fadeOut, isOpen: function () { return !done; }, video: v };
})();
