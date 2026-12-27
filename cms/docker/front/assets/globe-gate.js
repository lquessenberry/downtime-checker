/* Global Status front door: hold layer activations until package permissions
 * are known. Loaded synchronously in <head> of /globe by globe-shell.php, before
 * the globe app scripts run, so a restricted layer requested by a link (and the
 * pin card that depends on it) never appears while /gs-auth/session is loading.
 * Once permissions are known, locked layers stay off (the existing globe-nav.js
 * gate and unlock prompt still decide the rest); allowed layers that were held
 * are turned on. If the session cannot be read, held layers are released, which
 * matches globe-nav.js failing open. Licence acknowledgement is not touched. */
(function () {
  "use strict";
  var w = window;
  if (w.__gsFrontGate) return; w.__gsFrontGate = true;
  var q = new URLSearchParams(location.search);
  var framed = false; try { framed = w.self !== w.top; } catch (e) { framed = true; }
  if (q.get("embed") === "1" || q.get("preview") === "1" || q.get("screenshot") === "1" || framed) return;

  var pending = true, enforced = false, packages = {}, owned = [], held = [];
  var G = w.GsFrontGate = { held: held, done: false };

  function matches(pat, key) { return pat === key || (pat.slice(-1) === "*" && key.indexOf(pat.slice(0, -1)) === 0); }
  function locked(key) {
    if (!enforced || !key) return false;
    for (var k in packages) {
      var L = packages[k].locked || [];
      for (var i = 0; i < L.length; i += 1) if (matches(L[i], key)) { if (owned.indexOf(k) >= 0) return false; break; }
    }
    for (var k2 in packages) {
      var L2 = packages[k2].locked || [];
      for (var j = 0; j < L2.length; j += 1) if (matches(L2[j], key)) return true;
    }
    return false;
  }
  function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i += 1) u[i] = b.charCodeAt(i); return u; }
  function verify(tok) {
    var parts = String(tok || "").split(".");
    if (parts.length !== 3 || !w.crypto || !crypto.subtle) return Promise.resolve(null);
    return fetch("/gs-auth/jwks.json", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (j) {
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

  // Wrap one activation method: fn(key, on, ...). While pending, "on" calls are held.
  function wrapMethod(obj, name, tag) {
    if (!obj || typeof obj[name] !== "function" || obj[name].__gsGate) return;
    var orig = obj[name];
    var f = function (key, on) {
      if (on && pending) { held.push({ obj: obj, name: name, args: arguments, key: String(key) }); return undefined; }
      if (on && locked(String(key))) return undefined;
      return orig.apply(this, arguments);
    };
    f.__gsGate = true; f.__gsOrig = orig;
    obj[name] = f;
  }
  function watch(prop, install) {
    var cur = w[prop];
    try {
      Object.defineProperty(w, prop, {
        configurable: true,
        get: function () { return cur; },
        set: function (v) { cur = v; try { install(v); } catch (e) { /* never break the app */ } }
      });
      if (cur) install(cur);
    } catch (e) { /* old browser */ }
  }
  watch("GsaExtraLayers", function (v) { wrapMethod(v, "setActive", "xl"); });
  watch("GsaMap", function (v) { wrapMethod(v, "setLayer", "built"); });
  watch("GsaLiveCams", function (v) { wrapMethod(v, "setActive", "cams"); });
  watch("GsaCommunity", function (v) { wrapMethod(v, "setLayer", "feed"); });

  function finish() {
    if (!pending) return;
    pending = false; G.done = true;
    var list = held.splice(0, held.length), seen = {};
    list.forEach(function (h) {
      var id = h.name + "|" + h.key;
      if (seen[id] || locked(h.key)) return;
      seen[id] = true;
      try { h.obj[h.name].__gsOrig.apply(h.obj, h.args); } catch (e) { /* ignore */ }
    });
  }

  // Permissions unknown (session unreadable): keep restricted layers off but let
  // known public layers open. Uses the last package list this browser saw, else
  // the built-in copy of the package lock list.
  var FALLBACK = {"home":{"locked":["alpr-cameras","alpr-agencies","cctv-cameras","emergency-sirens","nohrsc-depth","nohrsc-swe"]},"radio":{"locked":["stream","amfm","mesh","community-*","sdr-*","jamming","cp-superdarn-radars","cp-global-ionosonde-network"]},"response":{"locked":["alpr-cameras","alpr-agencies","atlas-*","cctv-cameras","speed-cameras","jails-prisons","epa-tri","powerlines","wfigs-incidents","emergency-sirens"]},"roads":{"locked":["speed-cameras","alpr-cameras","cctv-cameras","bts-ports","nohrsc-depth","nohrsc-swe","powerlines"]},"sky":{"locked":["ntsb-aviation-accidents","faa-ats","faa-navaids","faa-uas-nofly","cp-global-space-centers-launch-sites","launches","ukout","caout","auout","inetglobal","cp-global-submarine-cable-landings","bases","alpr-cameras","alpr-agencies","jamming"]},"classroom":{"locked":["usgs-plates","cp-global-plate-tectonics","worldpop","cp-ancient-*","cp-global-ancient-*","cp-classic-european-castles","cp-ghost-towns-of-the-united-states"]}};
  var CACHE = "gs-front-gate-packages";
  function unknown() {
    var pk = null;
    try { pk = JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (e) { pk = null; }
    packages = pk && typeof pk === "object" ? pk : FALLBACK;
    enforced = true; owned = [];
    G.unknown = true;
  }
  var got = false;
  fetch("/gs-auth/session", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (s) {
      if (!s || !s.gating) { unknown(); return null; }
      got = true;
      try { localStorage.setItem(CACHE, JSON.stringify(s.packages || {})); } catch (e) { /* private mode */ }
      enforced = !!s.gating.enforced;
      packages = s.packages || {};
      return verify(s.token).then(function (c) { owned = c && c.pk ? c.pk : []; });
    })
    .catch(function () { if (!got) unknown(); })
    .then(finish);
})();
