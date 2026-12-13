/*
 * Global Status front door: a small "back to the site" bar on the globe when
 * it is served at /globe on the CMS origin (single-origin staging). It never
 * shows on the app's own URL, in ?embed=1 or ?preview=1 frames, or inside an
 * iframe. Links: Home (/), Pricing (/pricing), Sign in (/user/login).
 * Collapsing it is remembered in localStorage.
 */
(function () {
  "use strict";
  var w = window, d = document;
  if (w.location.pathname !== "/globe") return;
  if (/[?&](embed|preview)=1(&|$)/.test(w.location.search)) return;
  try { if (w.self !== w.top) return; } catch (e) { return; }
  var KEY = "gs-front-nav-collapsed";
  function collapsed() { try { return w.localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function setCollapsed(v) { try { w.localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {} }

  var css = "#gs-front-nav{position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483000;" +
    "display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:3px;border-radius:999px;" +
    "background:rgba(8,12,20,.82);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);" +
    "font:500 12px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#e6edf6;box-shadow:0 2px 10px rgba(0,0,0,.35)}" +
    "#gs-front-nav a,#gs-front-nav button{color:inherit;text-decoration:none;background:none;border:0;cursor:pointer;" +
    "padding:7px 10px;border-radius:999px;font:inherit}" +
    "#gs-front-nav a:hover,#gs-front-nav button:hover,#gs-front-nav a:focus-visible,#gs-front-nav button:focus-visible{background:rgba(255,255,255,.12);outline:none}" +
    "#gs-front-nav .gsfn-brand{font-weight:700;letter-spacing:.02em}" +
    "#gs-front-nav[data-collapsed='1'] .gsfn-link{display:none}";
  var style = d.createElement("style");
  style.textContent = css;

  var nav = d.createElement("nav");
  nav.id = "gs-front-nav";
  nav.setAttribute("aria-label", "Global Status site");
  function link(href, text, cls) {
    var a = d.createElement("a");
    a.href = href; a.textContent = text; a.className = cls;
    a.setAttribute("data-gs-front", text.toLowerCase().replace(/\s+/g, "-"));
    return a;
  }
  var toggle = d.createElement("button");
  toggle.type = "button";
  toggle.className = "gsfn-brand";
  toggle.textContent = "Global Status";
  nav.appendChild(toggle);
  nav.appendChild(link("/", "Home", "gsfn-link"));
  nav.appendChild(link("/pricing", "Pricing", "gsfn-link"));
  nav.appendChild(link("/user/login?destination=/globe", "Sign in", "gsfn-link"));

  function apply(v) {
    nav.setAttribute("data-collapsed", v ? "1" : "0");
    toggle.setAttribute("aria-expanded", v ? "false" : "true");
    toggle.title = v ? "Show site links" : "Hide site links";
  }
  toggle.addEventListener("click", function () { var v = nav.getAttribute("data-collapsed") !== "1"; apply(v); setCollapsed(v); });
  apply(collapsed());

  function mount() { d.head.appendChild(style); d.body.appendChild(nav); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", mount); else mount();
})();
