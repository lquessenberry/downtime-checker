/* globalbiblehistory.app opening splash (GS-270).
 * Will's video ("GLOBAL BIBLE HISTORY" / globalbiblehistory.app), with its orchestral audio kept.
 * Browsers only allow autoplay muted, so it starts muted; the Sound button unmutes it.
 * Shown once per browser session; ?splash=1 forces it, ?splash=0 turns it off.
 * Tap/click anywhere (except the Sound button), the SKIP button or Esc ends it.
 * If autoplay is blocked or the video fails, the end image is shown for about 2.5 s instead.
 * Never blocks the site: nothing playing after 4 s, a 5 s stall, or 30 s in all ends it.
 * prefers-reduced-motion: no splash. Modeled on the globalsims.app splash.
 */
(function () {
  "use strict";
  var KEY = "gsSplashSeen";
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

  var css = "#gs-splash{position:fixed;inset:0;z-index:2147483000;background:#05070a;overflow:hidden;" +
    "display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .8s ease;cursor:pointer}" +
    "#gs-splash.gs-splash-out{opacity:0;pointer-events:none}" +
    "#gs-splash video,#gs-splash img{display:block;width:100vw;height:100vh;height:100dvh;object-fit:contain;" +
    "object-position:center center;background:#05070a}" +
    "#gs-splash img{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}" +
    "#gs-splash img.gs-splash-show{opacity:1}" +
    "#gs-splash .gs-splash-skip,#gs-splash .gs-splash-sound{position:absolute;" +
    "bottom:max(18px,env(safe-area-inset-bottom));font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;" +
    "letter-spacing:.14em;color:#e8eef2;background:rgba(10,14,18,.72);border:1px solid rgba(200,210,215,.45);" +
    "border-radius:8px;padding:11px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#gs-splash .gs-splash-skip{right:max(16px,env(safe-area-inset-right))}" +
    "#gs-splash .gs-splash-sound{left:max(16px,env(safe-area-inset-left));letter-spacing:.06em;color:#f3e3b0;border-color:rgba(214,184,110,.55)}" +
    "#gs-splash .gs-splash-skip:hover,#gs-splash .gs-splash-skip:focus-visible{background:#1a232b;border-color:#d8e0e4;outline:none}" +
    "#gs-splash .gs-splash-sound:hover,#gs-splash .gs-splash-sound:focus-visible{background:#1f1a10;border-color:#e6cc84;outline:none}" +
    "@media (max-width:600px){#gs-splash .gs-splash-skip,#gs-splash .gs-splash-sound{font-size:12px;padding:9px 13px}}";
  var st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var box = document.createElement("div");
  box.id = "gs-splash";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "globalbiblehistory.app intro");
  var v = document.createElement("video");
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.setAttribute("aria-hidden", "true");
  var base = "/assets/splash/";
  v.poster = base + "poster.jpg" + q;
  var src = document.createElement("source");
  src.src = base + "splash.mp4" + q;
  src.type = "video/mp4";
  v.appendChild(src);
  var img = document.createElement("img");
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  img.src = base + "end.jpg" + q;
  var skip = document.createElement("button");
  skip.type = "button";
  skip.className = "gs-splash-skip";
  skip.textContent = "SKIP \u203a";
  var sound = document.createElement("button");
  sound.type = "button";
  sound.className = "gs-splash-sound";
  sound.setAttribute("aria-pressed", "false");
  sound.setAttribute("aria-label", "Turn sound on");
  sound.textContent = "\ud83d\udd07 Muted";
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
    box.classList.add("gs-splash-out");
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
    img.classList.add("gs-splash-show");
    later(fadeOut, 2500);
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); fadeOut(); } }
  document.addEventListener("keydown", onKey, true);
  skip.addEventListener("click", function (e) { e.stopPropagation(); fadeOut(); });
  // Sound toggle: never skips the video.
  sound.addEventListener("click", function (e) {
    e.stopPropagation();
    e.preventDefault();
    var on = v.muted;
    try {
      v.muted = !on;
      v.defaultMuted = !on;
      if (on) { v.removeAttribute("muted"); v.volume = 1; } else { v.setAttribute("muted", ""); }
      if (v.paused && !done) { var p = v.play(); if (p && p.catch) p.catch(function () { /* ok */ }); }
    } catch (err) { /* ok */ }
    sound.textContent = on ? "\ud83d\udd0a Sound" : "\ud83d\udd07 Muted";
    sound.setAttribute("aria-pressed", on ? "true" : "false");
    sound.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
  });
  sound.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  box.addEventListener("click", fadeOut);
  v.addEventListener("ended", fadeOut);
  v.addEventListener("error", function (e) { if (e.target !== v) return; if (!started) showImage(); else fadeOut(); }, true);
  var started = false;
  v.addEventListener("playing", function () { started = true; });
  later(function () { if (!started) showImage(); }, 4000);
  later(fadeOut, 30000);
  var lastT = -1, still = 0;
  dog = setInterval(function () {
    if (done) { clearInterval(dog); return; }
    if (!started) return;
    if (v.currentTime === lastT) { if (++still >= 5) { clearInterval(dog); fadeOut(); } }
    else { still = 0; lastT = v.currentTime; }
  }, 1000);
  function tryPlay() {
    var p;
    try { p = v.play(); } catch (e) { showImage(); return; }
    if (p && p.catch) p.catch(function () { showImage(); });
  }
  tryPlay();
  window.GsaBibleSplash = { skip: fadeOut, isOpen: function () { return !done; } };
})();
