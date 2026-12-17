/* globalbigfootsightings.app opening splash (GS-214).
 * Will's video (no sound). Over its last couple of seconds the text from his "Do You Believe?"
 * image fades in ("Do You Believe?", "Read. Share. Map the Sightings.", and
 * globalbigfootsightings.app a little bigger), the last frame holds about 2.8 s with the text,
 * then the splash fades into the site. The video frames themselves are unchanged.
 * Shown once per browser session; ?splash=1 forces it, ?splash=0 turns it off.
 * Tap/click anywhere, the SKIP button or Esc ends it. If autoplay is blocked or the video
 * fails, the end image is shown for about 2.5 s instead. Never blocks the site: nothing
 * playing after 4 s, a 5 s stall, or 30 s in all ends it. prefers-reduced-motion: no splash.
 * Phones held upright (portrait, up to 700 px wide): the same video without the baked-in text, and the
 * same text as an HTML overlay sized for the screen (domain about 24 px tall, "Do You Believe?" about
 * 42 px), fading in on the same timing (5.9-7.9 s) over the frozen last frame. Desktop is unchanged.
 */
(function () {
  "use strict";
  var KEY = "bfSplashSeen";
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

  var css = "#bf-splash{position:fixed;inset:0;z-index:2147483000;background:#05070a;overflow:hidden;" +
    "display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .8s ease;cursor:pointer}" +
    "#bf-splash.bf-splash-out{opacity:0;pointer-events:none}" +
    "#bf-splash video,#bf-splash img{display:block;width:100vw;height:100vh;height:100dvh;object-fit:contain;" +
    "object-position:center center;background:#05070a}" +
    "#bf-splash img{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}" +
    "#bf-splash img.bf-splash-show{opacity:1}" +
    "#bf-splash .bf-splash-skip{position:absolute;right:max(16px,env(safe-area-inset-right));" +
    "bottom:max(18px,env(safe-area-inset-bottom));font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;" +
    "letter-spacing:.14em;color:#e8eef2;background:rgba(10,14,18,.72);border:1px solid rgba(200,210,215,.45);" +
    "border-radius:8px;padding:11px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#bf-splash .bf-splash-skip:hover,#bf-splash .bf-splash-skip:focus-visible{background:#1a232b;border-color:#d8e0e4;outline:none}" +
    "@media (max-width:600px){#bf-splash .bf-splash-skip{font-size:12px;padding:9px 13px}}" +
    "#bf-splash .bf-splash-text{position:absolute;pointer-events:none;opacity:0;container-type:size}" +
    "#bf-splash .bf-splash-text img{position:absolute;display:block;width:auto;height:auto;background:none;" +
    "inset:auto;opacity:1;transition:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.75)) drop-shadow(0 0 7px rgba(0,0,0,.55))}" +
    "#bf-splash .bf-splash-text .bf-t-title{height:18.6cqh;left:50%;top:8cqh;transform:translateX(-50%)}" +
    "#bf-splash .bf-splash-text .bf-t-sub{height:9.3cqh;left:50%;top:31cqh;transform:translateX(-50%)}" +
    "#bf-splash .bf-splash-text .bf-t-line{height:1.4cqh;top:44.5cqh;left:calc(50% - 33cqh)}" +
    "#bf-splash .bf-splash-text .bf-t-dom{height:13.1cqh;left:50%;bottom:3.5cqh;transform:translateX(-50%)}";
  var st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var box = document.createElement("div");
  box.id = "bf-splash";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "globalbigfootsightings.app intro");
  var v = document.createElement("video");
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
  v.setAttribute("aria-hidden", "true");
  // Phone portrait: same video without the baked text; the text is drawn on top as an overlay.
  var phone = false;
  try {
    phone = !!(window.matchMedia && window.matchMedia("(orientation: portrait) and (max-width: 700px)").matches);
  } catch (e) { /* no matchMedia */ }
  var base = phone ? "/assets/splash/bigfoot-splash-phone" : "/assets/splash/bigfoot-splash";
  v.poster = base + "-poster.webp" + q;
  [["webm", "video/webm"], ["mp4", "video/mp4"]].forEach(function (s) {
    var el = document.createElement("source");
    el.src = base + "." + s[0] + q;
    el.type = s[1];
    v.appendChild(el);
  });
  var img = document.createElement("img");
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  img.src = base + "-end.webp" + q;
  var skip = document.createElement("button");
  skip.type = "button";
  skip.className = "bf-splash-skip";
  skip.textContent = "SKIP \u203a";
  box.appendChild(v);
  box.appendChild(img);
  var text = null;
  if (phone) {
    text = document.createElement("div");
    text.className = "bf-splash-text";
    text.setAttribute("aria-hidden", "true");
    [["title", "Do You Believe?"], ["sub", "Read. Share. Map the Sightings."], ["line", ""], ["dom", "globalbigfootsightings.app"]].forEach(function (t) {
      var im = document.createElement("img");
      im.className = "bf-t-" + t[0];
      im.alt = t[1];
      im.src = "/assets/splash/bigfoot-splash-text-" + (t[0] === "dom" ? "domain" : t[0]) + ".webp" + q;
      text.appendChild(im);
    });
    box.appendChild(text);
  }
  box.appendChild(skip);

  function mount() {
    if (box.parentNode) return;
    (document.body || document.documentElement).appendChild(box);
    placeText();
  }
  // Put the overlay exactly over the picture (object-fit: contain, centred).
  function placeText() {
    if (!text) return;
    var bw = box.clientWidth || window.innerWidth, bh = box.clientHeight || window.innerHeight;
    var k = Math.min(bw / 1280, bh / 704), w = 1280 * k, h = 704 * k;
    text.style.width = w + "px";
    text.style.height = h + "px";
    text.style.left = (bw - w) / 2 + "px";
    text.style.top = (bh - h) / 2 + "px";
  }
  window.addEventListener("resize", placeText);
  window.addEventListener("orientationchange", placeText);
  // Same fade as the baked-in text: in from 5.9 s to 7.9 s of the video.
  var FADE_START = 5.9, FADE_LEN = 2.0, raf = 0;
  function setText(o) { if (text) text.style.opacity = String(Math.max(0, Math.min(1, o))); }
  function tickText() {
    if (!text || done) return;
    if (!fellBack) setText((v.currentTime - FADE_START) / FADE_LEN);
    raf = window.requestAnimationFrame ? requestAnimationFrame(tickText) : setTimeout(tickText, 50);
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
    box.classList.add("bf-splash-out");
    setTimeout(function () {
      try { v.pause(); v.removeAttribute("src"); while (v.firstChild) v.removeChild(v.firstChild); v.load(); } catch (e) { /* gone */ }
      if (box.parentNode) box.parentNode.removeChild(box);
      if (st.parentNode) st.parentNode.removeChild(st);
    }, 850);
  }
  // Autoplay blocked or video failed: show the last frame with the text for a moment, then the site.
  var fellBack = false;
  function showImage() {
    if (done || fellBack || started) return;
    fellBack = true;
    mount();
    try { v.pause(); } catch (e) { /* ok */ }
    img.classList.add("bf-splash-show");
    setText(1);
    later(fadeOut, 2500);
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); fadeOut(); } }
  document.addEventListener("keydown", onKey, true);
  skip.addEventListener("click", function (e) { e.stopPropagation(); fadeOut(); });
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
  if (text) tickText();
  window.GsaBigfootSplash = { skip: fadeOut, isOpen: function () { return !done; } };
})();
