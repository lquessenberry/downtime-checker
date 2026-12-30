/* Global Status front door: links between the CMS and the globe, the signed-in
 * state, and the layer-package gate. Served by the CMS at /gs-front/globe-nav.js
 * and injected into /globe only. The globe checks the CMS token locally with the
 * public key (WebCrypto, RS256); without a valid token it treats you as signed out.
 * Gating follows the CMS switch (GS_GATING_ENFORCED); the globe itself stays open. */
(function () {
  "use strict";
  var w = window, d = document;
  if (w.__gsFrontNav) return; w.__gsFrontNav = true;
  var path = (location.pathname || "").replace(/\/+$/, "");
  var q = new URLSearchParams(location.search);
  var framed = false; try { framed = w.self !== w.top; } catch (e) { framed = true; }
  if (path !== "/globe" || q.get("embed") === "1" || q.get("preview") === "1" || q.get("screenshot") === "1" || framed) return;

  var KEY = "gs-front-nav-collapsed";
  var TOGGLES = "[data-layer-toggle],[data-xl-toggle],[data-cf-toggle],[data-sdr-toggle]";
  var S = { signedIn: false, name: "", owned: [], packages: {}, enforced: false, links: { home: "/", pricing: "/pricing", login: "/user/login?destination=/globe", register: "/user/register?destination=/globe", account: "/account" } };
  w.GsFront = { state: S, locked: lockedBy };

  var css = d.createElement("style");
  css.textContent = ".gs-fnav{position:fixed;left:12px;bottom:12px;z-index:2147483000;font:13px/1.3 system-ui,sans-serif;display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:rgba(10,16,28,.88);color:#e8eefc;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:5px 10px;box-shadow:0 2px 10px rgba(0,0,0,.35);max-width:calc(100vw - 24px)}" +
    ".gs-fnav a,.gs-fnav button{color:#e8eefc;text-decoration:none;background:none;border:0;font:inherit;cursor:pointer;padding:2px 4px}.gs-fnav a:hover,.gs-fnav button:hover{text-decoration:underline}" +
    ".gs-fnav[data-collapsed='1'] .gs-fnav__links{display:none}.gs-fnav__links{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.gs-fnav__who{opacity:.8}" +
    ".gs-locked{opacity:.62}.gs-locked::after{content:' \\1F512';font-size:.85em}" +
    ".gs-unlock{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}" +
    ".gs-unlock__box{background:#0f1726;color:#e8eefc;border:1px solid rgba(255,255,255,.2);border-radius:12px;max-width:420px;margin:16px;padding:18px 20px;font:14px/1.45 system-ui,sans-serif}" +
    ".gs-unlock__box h2{font-size:17px;margin:0 0 8px}.gs-unlock__box p{margin:6px 0}.gs-unlock__acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}" +
    ".gs-unlock__acts a,.gs-unlock__acts button{background:#2f6fec;color:#fff;border:0;border-radius:8px;padding:7px 12px;font:inherit;text-decoration:none;cursor:pointer}.gs-unlock__acts .gs-ghost{background:transparent;border:1px solid rgba(255,255,255,.3)}";
  css.textContent += ".gs-softgate{position:fixed;inset:0;z-index:2147483002;background:rgba(4,9,18,.58);display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".gs-softgate__box{position:relative;background:#0f1726;color:#e8eefc;border:1px solid rgba(148,184,255,.3);border-radius:14px;max-width:440px;width:100%;padding:22px 24px;box-shadow:0 18px 48px rgba(0,0,0,.55);font:14px/1.5 system-ui,sans-serif}" +
    ".gs-softgate__box h2{font-size:19px;line-height:1.25;margin:0 28px 10px 0;color:#fff}" +
    ".gs-softgate__box p{margin:8px 0;color:#c9d6f0}" +
    ".gs-softgate__close{position:absolute;top:12px;right:12px;background:transparent;border:0;color:#9fb2d9;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:6px}" +
    ".gs-softgate__close:hover{color:#fff;background:rgba(255,255,255,.08)}" +
    ".gs-softgate__acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center}" +
    ".gs-softgate__acts a,.gs-softgate__acts button{border-radius:8px;padding:8px 14px;font:600 13px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer;border:1px solid transparent}" +
    ".gs-softgate__primary{background:#2f6fec;color:#fff}" +
    ".gs-softgate__donate{background:#15803d;color:#fff}" +
    ".gs-softgate__ghost{background:transparent;color:#d8e3f8;border-color:rgba(255,255,255,.28)!important}";
  d.head.appendChild(css);

  var nav = d.createElement("nav");
  nav.className = "gs-fnav"; nav.setAttribute("aria-label", "Global Status");
  try { nav.setAttribute("data-collapsed", localStorage.getItem(KEY) === "1" ? "1" : "0"); } catch (e) { nav.setAttribute("data-collapsed", "0"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function render() {
    var L = S.links, h = '<button type="button" class="gs-fnav__toggle" aria-expanded="' + (nav.getAttribute("data-collapsed") === "1" ? "false" : "true") + '">Global Status</button><span class="gs-fnav__links">' +
      '<a href="' + esc(L.home) + '">Home</a><a href="' + esc(L.pricing) + '">Pricing</a>';
    if (S.signedIn) h += '<span class="gs-fnav__who" data-gs-signed-in="1">Signed in as ' + esc(S.name) + '</span><a href="' + esc(L.account) + '">Account</a>' + (L.logout ? '<a href="' + esc(L.logout) + '">Sign out</a>' : "");
    else h += '<a href="' + esc(L.login) + '">Sign in</a><a href="' + esc(L.register) + '">Sign up</a>';
    nav.innerHTML = h + "</span>";
  }
  nav.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && t.classList && t.classList.contains("gs-fnav__toggle")) {
      var c = nav.getAttribute("data-collapsed") === "1" ? "0" : "1";
      nav.setAttribute("data-collapsed", c); t.setAttribute("aria-expanded", c === "1" ? "false" : "true");
      try { localStorage.setItem(KEY, c); } catch (e) { /* private mode */ }
    }
  });
  render();
  (d.body || d.documentElement).appendChild(nav);

  function matches(pat, key) { return pat === key || (pat.slice(-1) === "*" && key.indexOf(pat.slice(0, -1)) === 0); }
  // Package keys that would unlock this layer, or [] when it is open to you.
  function lockedBy(key) {
    if (!S.enforced || !key) return [];
    var hit = [];
    for (var k in S.packages) {
      var p = S.packages[k], L = p.locked || [];
      for (var i = 0; i < L.length; i += 1) if (matches(L[i], key)) { if (S.owned.indexOf(k) >= 0) return []; hit.push(k); break; }
    }
    return hit;
  }
  // Wrapped wiki visits (/go/wiki/..., data-gs-sg="1"): remember the layers named in the
  // original request URL (map-link.js later rewrites the address bar). Package gating and
  // Drupal rules still decide whether a layer may turn on; this only lets the globe show the
  // existing unlock prompt for a requested layer that gating keeps off.
  var wikiWanted = null;
  function isWikiVisit() {
    var sc = d.querySelector('script[src*="/gs-front/globe-nav.js"]');
    return !!(sc && sc.getAttribute("data-gs-sg") === "1");
  }
  function wikiRequested() {
    if (!wikiWanted) {
      wikiWanted = [];
      var search = location.search;
      try { var nav = performance.getEntriesByType("navigation")[0]; if (nav && nav.name) search = new URL(nav.name).search; } catch (e) { /* use current */ }
      var on = new URLSearchParams(search).get("on") || "";
      on.split(",").forEach(function (tok) {
        tok = tok.trim();
        if (tok.length > 2 && tok.charAt(1) === ":") tok = tok.slice(2);
        if (tok && wikiWanted.indexOf(tok) < 0) wikiWanted.push(tok);
      });
    }
    return wikiWanted;
  }
  function licenceOpen() {
    var el = d.getElementById("licence-ack");
    if (!el || el.hidden || el.getAttribute("aria-hidden") === "true") return false;
    try { var st = w.getComputedStyle(el); if (st.display === "none" || st.visibility === "hidden") return false; } catch (e) {}
    return true;
  }
  // The licence dialog loads its acknowledgement asynchronously, so "not open yet"
  // is not "not needed". Prompts wait until the dialog is closed and the licence
  // script has decided whether it is required.
  var licDecided = false, licSeenOpen = false;
  function licenceAcceptedNow() {
    try {
      var ack = w.GsCms && typeof w.GsCms.acknowledgement === "function" ? w.GsCms.acknowledgement() : null;
      if (!ack || !ack.set_version || !ack.items || !ack.items.length) return false;
      return (localStorage.getItem("gs.licenceAckVersion") || "") === ack.set_version;
    } catch (e) { return false; }
  }
  function licenceNotRequired() {
    try {
      if (/(?:^|[?&])embed=1(?:&|$)/.test(location.search)) return true;
      var ack = w.GsCms && typeof w.GsCms.acknowledgement === "function" ? w.GsCms.acknowledgement() : null;
      return !ack || !ack.set_version || !ack.items || !ack.items.length;
    } catch (e) { return false; }
  }
  function licenceSettled() {
    if (licenceOpen()) { licSeenOpen = true; return false; }
    if (licSeenOpen) return true;
    if (licenceAcceptedNow()) { licDecided = true; return true; }
    // Acknowledgement data arrived and no dialog is required (none configured).
    if (licDecided && licenceNotRequired()) return true;
    return false;
  }
  (function watchLicence() {
    d.addEventListener("gs-cms-updated", function () { setTimeout(function () { licDecided = true; }, 0); });
    try {
      if (w.GsCms && typeof w.GsCms.refresh === "function") {
        w.GsCms.refresh().then(function () { setTimeout(function () { licDecided = true; }, 0); }, function () { licDecided = true; });
      }
    } catch (e) { /* fall through */ }
    // Safety net: if the licence script never reports, do not hold prompts forever.
    setTimeout(function () { licDecided = true; }, 20000);
  })();
  function softGateOpen() { return !!d.querySelector(".gs-softgate"); }
  // On wiki visits an unlock prompt may follow once permissions load; the soft
  // gate waits until that is decided so the two never overlap.
  var unlockPending = isWikiVisit();
  function promptLockedWikiLayers() {
    if (!isWikiVisit()) return;
    unlockPending = false;
    var locked = wikiRequested().filter(function (k) { return lockedBy(k).length > 0; });
    if (!locked.length) return;
    var key = locked[0], pk = lockedBy(key);
    var tries = 0;
    unlockPending = true;
    (function show() {
      tries += 1;
      if (!licenceSettled() || softGateOpen()) { if (tries < 1200) setTimeout(show, 250); else unlockPending = false; return; }
      if (d.querySelector(".gs-unlock")) { unlockPending = false; return; }
      var el = d.querySelector('[data-xl-toggle="' + key + '"],[data-layer-toggle="' + key + '"],[data-cf-toggle="' + key + '"]');
      prompt(key, pk, el ? labelOf(el, key) : key);
      unlockPending = false;
    })();
  }
  function keyOf(el) { return el.getAttribute("data-layer-toggle") || el.getAttribute("data-xl-toggle") || el.getAttribute("data-cf-toggle") || el.getAttribute("data-sdr-toggle") || ""; }
  function isOn(el) { return el.classList.contains("on") || el.getAttribute("aria-pressed") === "true" || el.checked === true; }
  function labelOf(el, key) {
    // Use the layer name only: the button text also holds the pin-count badge ("20"), which
    // used to run into the name ("Unlock Ancient Ruins of Asia20").
    var t = el.getAttribute("aria-label") || "";
    if (!t.trim()) { var nm = el.querySelector(".layer-name"); t = nm ? nm.textContent : ""; }
    if (!t.trim()) {
      var c = el.cloneNode(true), badges = c.querySelectorAll(".layer-meta, [data-xl-count], em");
      for (var i = 0; i < badges.length; i += 1) badges[i].remove();
      t = c.textContent || "";
    }
    t = t.trim().replace(/\s+/g, " ");
    return t ? t.slice(0, 80) : key;
  }

  function prompt(key, pk, label) {
    var old = d.querySelector(".gs-unlock"); if (old) old.remove();
    var names = pk.map(function (k) { return S.packages[k].label; });
    var free = pk.some(function (k) { return S.packages[k].free_with_signin; });
    var first = S.packages[pk[0]];
    var note = pk.map(function (k) { return S.packages[k].note; }).filter(Boolean)[0];
    var box = d.createElement("div"); box.className = "gs-unlock"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="gs-unlock__box"><h2>Unlock ' + esc(label) + '</h2>' +
      '<p>This layer comes with ' + esc(names.join(" or ")) + '. The globe and its core live layers stay free and open.</p>' +
      (free && !S.signedIn ? '<p>' + esc(first && first.free_with_signin ? first.label : "This package") + ' is free with an account.</p>' : "") +
      (note ? '<p><small>' + esc(note) + '</small></p>' : "") +
      '<div class="gs-unlock__acts">' + (free && !S.signedIn ? '<a href="' + esc(S.links.register) + '">Sign up free</a>' : '<a href="' + esc((first && first.url) || S.links.pricing) + '">See packages</a>') +
      (S.signedIn ? "" : '<a class="gs-ghost" href="' + esc(S.links.login) + '">Sign in</a>') + '<button type="button" class="gs-ghost" data-close>Not now</button></div></div>';
    box.addEventListener("click", function (ev) { if (ev.target === box || (ev.target.hasAttribute && ev.target.hasAttribute("data-close"))) box.remove(); });
    d.body.appendChild(box);
    var b = box.querySelector("a,button"); if (b) b.focus();
  }

  d.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest(TOGGLES) : null;
    if (!el || isOn(el)) return;
    var key = keyOf(el), pk = lockedBy(key);
    if (!pk.length) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var lbl = labelOf(el, key), n = 0;
    (function showClick() {
      if (!licenceSettled() || softGateOpen()) { if (++n < 1200) setTimeout(showClick, 250); return; }
      prompt(key, pk, lbl);
    })();
  }, true);

  var marking = 0;
  function mark() {
    marking = 0;
    var els = d.querySelectorAll(TOGGLES);
    for (var i = 0; i < els.length; i += 1) {
      var el = els[i], pk = lockedBy(keyOf(el));
      el.classList.toggle("gs-locked", pk.length > 0);
      if (pk.length) { el.setAttribute("data-gs-locked", pk.join(" ")); if (isOn(el)) el.click(); }
      else el.removeAttribute("data-gs-locked");
    }
  }
  function schedule() { if (!marking) marking = setTimeout(mark, 250); }
  try { new MutationObserver(schedule).observe(d.body, { childList: true, subtree: true }); } catch (e) { /* old browser */ }

  // Links, presets and saved views go through GsCms.layerOff in the app: keep locked layers off there too.
  var tries = 0;
  (function wrap() {
    var g = w.GsCms;
    if (g && typeof g.layerOff === "function" && !g.layerOff.__gs) {
      var orig = g.layerOff, f = function (k) { return orig.apply(this, arguments) || lockedBy(String(k)).length > 0; };
      f.__gs = true; g.layerOff = f; return;
    }
    if (++tries < 120) setTimeout(wrap, 250);
  })();

  function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i += 1) u[i] = b.charCodeAt(i); return u; }
  var jwksP = null;
  function verify(tok) {
    var parts = String(tok || "").split(".");
    if (parts.length !== 3 || !w.crypto || !crypto.subtle) return Promise.resolve(null);
    jwksP = jwksP || fetch("/gs-auth/jwks.json", { credentials: "omit" }).then(function (r) { return r.json(); });
    return jwksP.then(function (j) {
      var k = j && j.keys && j.keys[0]; if (!k) return null;
      return crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"])
        .then(function (key) { return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1])); })
        .then(function (ok) {
          if (!ok) return null;
          var c = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
          return c && c.aud === "globe" && c.exp * 1000 > Date.now() ? c : null;
        });
    }).catch(function () { return null; });
  }
  var timer = 0;
  function load() {
    fetch("/gs-auth/session", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) {
        if (!s) return null;
        S.enforced = !!(s.gating && s.gating.enforced);
        S.packages = s.packages || {};
        for (var k in s.links || {}) if (s.links[k]) S.links[k] = s.links[k];
        return verify(s.token).then(function (c) {
          S.signedIn = !!c; S.name = c ? c.name : ""; S.owned = c && c.pk ? c.pk : [];
          if (c) { clearTimeout(timer); timer = setTimeout(load, Math.max(30, c.exp - Date.now() / 1000 - 60) * 1000); }
        });
      })
      .catch(function () { /* CMS asleep or down: stay open, signed out */ })
      .then(function () { render(); mark(); promptLockedWikiLayers(); });
  }
  load();

  // Keep an open unlock prompt from overlapping the licence dialog: hide it while
  // the licence dialog is open and restore it afterwards.
  setInterval(function () {
    var u = d.querySelector(".gs-unlock");
    if (!u) return;
    if (licenceOpen()) { if (u.getAttribute("data-gs-hidden-for-licence") !== "1") { u.setAttribute("data-gs-hidden-for-licence", "1"); u.style.display = "none"; } }
    else if (u.getAttribute("data-gs-hidden-for-licence") === "1") { u.removeAttribute("data-gs-hidden-for-licence"); u.style.display = ""; }
  }, 200);

  // ---- Drupal-controlled wiki link soft-gate modal ----
  var SG_STORE = "gs-softgate-dismissed";
  function sgScriptHasFlag() {
    var s = d.querySelector('script[src*="/gs-front/globe-nav.js"]');
    return !!(s && s.getAttribute("data-gs-sg") === "1");
  }
  function sgRecentlyDismissed(key, cooldownHours) {
    if (!cooldownHours || cooldownHours <= 0) return false;
    try {
      var raw = localStorage.getItem(SG_STORE);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return false;
      var ts = Number(parsed[key] || parsed["__all__"] || 0);
      return ts > 0 && (Date.now() - ts) < (cooldownHours * 3600 * 1000);
    } catch (e) { return false; }
  }
  function sgMarkDismissed(key) {
    try {
      var cur = {};
      var raw = localStorage.getItem(SG_STORE);
      if (raw) cur = JSON.parse(raw) || {};
      cur[key || "__all__"] = Date.now();
      localStorage.setItem(SG_STORE, JSON.stringify(cur));
    } catch (e) { /* private mode */ }
  }
  function licenceAckOpen() {
    var el = d.getElementById("licence-ack");
    if (!el || el.hidden) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    try {
      var st = w.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") return false;
    } catch (e) {}
    return true;
  }
  function unlockOpen() {
    return !!d.querySelector(".gs-unlock");
  }
  function unlockBlocking() { return unlockOpen() || unlockPending; }
  function renderSoftGate(cfg) {
    if (!cfg || !cfg.show || d.querySelector(".gs-softgate")) return;
    if (!licenceSettled() || unlockBlocking()) {
      setTimeout(function () { waitAndShowSoftGate(cfg); }, 800);
      return;
    }
    var box = d.createElement("div");
    box.className = "gs-softgate";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "gs-sg-title");
    var acts = "";
    if (cfg.donate_url) {
      acts += '<a class="gs-softgate__donate" href="' + esc(cfg.donate_url) + '">' + esc(cfg.donate_label || "Donate") + '</a>';
    }
    if (!cfg.signed_in && cfg.signup_url) {
      acts += '<a class="gs-softgate__primary" href="' + esc(cfg.signup_url) + '">' + esc(cfg.signup_label || "Sign up free") + '</a>';
    }
    if (!cfg.donate_url && cfg.pricing_url) {
      acts += '<a class="gs-softgate__ghost" href="' + esc(cfg.pricing_url) + '">' + esc(cfg.pricing_label || "See plans") + '</a>';
    }
    if (!cfg.signed_in && cfg.signin_url) {
      acts += '<a class="gs-softgate__ghost" href="' + esc(cfg.signin_url) + '">' + esc(cfg.signin_label || "Sign in") + '</a>';
    }
    acts += '<button type="button" class="gs-softgate__ghost" data-sg-dismiss>' + esc(cfg.dismiss_label || "Keep using map") + '</button>';
    box.innerHTML = '<div class="gs-softgate__box">' +
      '<button type="button" class="gs-softgate__close" aria-label="Close" data-sg-dismiss>&times;</button>' +
      '<h2 id="gs-sg-title">' + esc(cfg.heading || "Keep exploring — support Global Status") + '</h2>' +
      '<p>' + esc(cfg.body || "The globe is free and open.") + '</p>' +
      '<div class="gs-softgate__acts">' + acts + '</div>' +
      '</div>';
    function dismiss() {
      sgMarkDismissed(cfg.dismiss_key || "__all__");
      d.removeEventListener("keydown", onKey);
      box.remove();
    }
    function onKey(ev) { if (ev.key === "Escape") dismiss(); }
    box.addEventListener("click", function (ev) {
      if (ev.target === box || (ev.target && ev.target.closest && ev.target.closest("[data-sg-dismiss]"))) dismiss();
    });
    d.addEventListener("keydown", onKey);
    d.body.appendChild(box);
    var firstBtn = box.querySelector("[data-sg-dismiss], a");
    if (firstBtn && firstBtn.focus) firstBtn.focus();
  }
  function waitAndShowSoftGate(cfg) {
    var delayMs = Math.max(0, Number(cfg.delay_seconds || 0)) * 1000;
    if (!licenceSettled() || unlockBlocking()) {
      var done = false;
      var obs = null;
      var poll = null;
      function check() {
        if (done) return;
        if (licenceSettled() && !unlockBlocking()) {
          done = true;
          if (poll) clearInterval(poll);
          if (obs) obs.disconnect();
          setTimeout(function () { renderSoftGate(cfg); }, delayMs);
        }
      }
      poll = setInterval(check, 400);
      try {
        obs = new MutationObserver(check);
        obs.observe(d.body, { attributes: true, subtree: true, childList: true, attributeFilter: ["hidden", "aria-hidden", "style", "class"] });
      } catch (e) {}
      return;
    }
    setTimeout(function () { renderSoftGate(cfg); }, delayMs);
  }
  function checkSoftGate() {
    if (!sgScriptHasFlag()) return;
    fetch("/gs-auth/soft-gate", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg || !cfg.show) return;
        if (sgRecentlyDismissed(cfg.dismiss_key || "__all__", Number(cfg.cooldown_hours || 0))) return;
        waitAndShowSoftGate(cfg);
      })
      .catch(function () { /* fail open */ });
  }
  checkSoftGate();
})();
