/*
 * gs-cms-preview.js — live preview of CMS edits (Drupal gs_preview).
 *
 * Only active when the page URL has ?preview=1 AND a CMS origin is set in
 * <meta name="gs-cms-preview-origin">. Otherwise it does nothing at all and
 * the app behaves exactly as before.
 *
 * - Token: the CMS opens the app as ?preview=1#gs-preview=<token>. The token
 *   is read from the fragment (never sent to any server in a URL), removed
 *   from the address bar at once and kept in this tab's sessionStorage. The
 *   CMS pane renews it with postMessage before it expires (15 minutes).
 * - Data: POSTs the token (text/plain, so no preflight) to the CMS preview
 *   API and hands the draft catalog to gs-cms-loader.js, which keeps it in
 *   sessionStorage only (the public localStorage cache is never touched).
 * - Live: the CMS edit form posts the edited item's values (debounced).
 *   Names, group headings, order, swatch colors and the page title change
 *   in place; the rest is applied on the next load and reported back.
 * - Saved: polls the CMS save counter every ~2 s while visible; a change
 *   re-reads the catalog and applies it in place, or reloads the page when
 *   layers were added, removed, switched on/off or runtime settings changed.
 * - Messages are accepted only from the CMS origin, and only from the
 *   parent frame or the tab that opened this one. Replies go only to that
 *   origin.
 *
 * Load before gs-cms-loader.js.
 */
(function (root) {
  "use strict";
  var doc = root.document;
  var TOKEN_KEY = "gs-cms-preview-token";
  var BASE_KEY = "gs-cms-preview-base";
  var OVR_KEY = "gs-cms-preview-overrides";
  var TOKEN_RE = /^gsp1\.[A-Za-z0-9_-]{10,400}\.[A-Za-z0-9_-]{20,100}$/;
  var TIMEOUT_MS = 20000;
  var P = { active: false };
  root.GsCmsPreview = P;

  function cmsOrigin() {
    var o = root.GS_CMS_PREVIEW_ORIGIN;
    if (!o && doc && doc.querySelector) {
      var m = doc.querySelector('meta[name="gs-cms-preview-origin"]');
      o = m && m.getAttribute("content");
    }
    o = String(o || "").replace(/\/+$/, "");
    return /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(o) ? o.toLowerCase() : "";
  }

  var search = "";
  try { search = root.location.search || ""; } catch (e) { return; }
  if (!/[?&]preview=1(&|$)/.test(search)) return;
  var origin = cmsOrigin();
  if (!origin) return;

  var ss = null;
  try { ss = root.sessionStorage; } catch (e) { ss = null; }
  function sget(k) { try { return ss ? ss.getItem(k) : null; } catch (e) { return null; } }
  function sset(k, v) { try { if (ss) ss.setItem(k, v); return true; } catch (e) { return false; } }

  // Take the token out of the fragment and the address bar.
  try {
    var h = root.location.hash || "";
    var m = /(^#|&)gs-preview=([^&]*)/.exec(h);
    if (m) {
      var t = decodeURIComponent(m[2]);
      if (TOKEN_RE.test(t)) sset(TOKEN_KEY, t);
      var rest = h.replace(/(^#|&)gs-preview=[^&]*/, "$1").replace(/^#&/, "#").replace(/&$/, "");
      if (rest === "#") rest = "";
      if (root.history && root.history.replaceState) root.history.replaceState(root.history.state, "", root.location.pathname + search + rest);
    }
  } catch (e) { /* keep going: the pane can still send the token */ }

  var memToken = sget(TOKEN_KEY) || "";
  var memBase = null;
  var overrides = null;
  var initial = null;
  try { overrides = JSON.parse(sget(OVR_KEY) || "null"); } catch (e) { overrides = null; }
  var peer = root.parent && root.parent !== root ? root.parent : (root.opener || null);
  var api = origin + "/gs/preview/v1/";
  var drafts = !/[?&]drafts=0(&|$)/.test(search);
  var pollMs = 2000;
  var lastRev = null;
  var lastSig = null;
  var pollTimer = 0;
  var stopped = false;

  P.active = true;
  P.origin = origin;
  P.drafts = drafts;

  function token() { return memToken; }

  function send(msg) {
    if (!peer) return;
    msg.v = 1;
    try { peer.postMessage(msg, origin); } catch (e) { /* peer gone */ }
  }

  // ------------------------------------------------------------ banner
  var banner = null;
  function say(text, kind) {
    if (!doc || !doc.body) return;
    if (!banner) {
      banner = doc.createElement("div");
      banner.setAttribute("role", "status");
      banner.setAttribute("aria-live", "polite");
      banner.setAttribute("data-gs-preview-banner", "");
      banner.style.cssText = "position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:2147483000;"
        + "font:600 11px/1.2 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;padding:4px 10px;"
        + "border-radius:999px;background:rgba(10,12,16,.82);color:#ffd166;border:1px solid #ffd16655;"
        + "pointer-events:none;max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      doc.body.appendChild(banner);
    }
    banner.textContent = text;
    banner.style.color = kind === "error" ? "#ff7b7b" : "#ffd166";
  }
  function stamp() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2);
  }

  // ------------------------------------------------------------ store
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function merged() {
    if (!memBase) {
      try { memBase = JSON.parse(sget(BASE_KEY) || "null"); } catch (e) { memBase = null; }
    }
    if (!memBase || memBase.v !== 1) return null;
    var s = clone(memBase);
    var o = overrides;
    if (!o) return s;
    Object.keys(o.layers || {}).forEach(function (k) {
      var v = o.layers[k];
      var rows = [];
      if (s.layers && s.layers[k]) rows.push(s.layers[k]);
      Object.keys(s.legacy || {}).forEach(function (lk) { if (s.legacy[lk] && s.legacy[lk].key === k) rows.push(s.legacy[lk]); });
      (s.registry && s.registry.layers || []).forEach(function (r) { if (r && r.key === k) rows.push(r); });
      rows.forEach(function (r) {
        if (typeof v.name === "string" && v.name) r.name = v.name;
        if (typeof v.color === "string") r.color = v.color;
        if (typeof v.desc === "string" && "desc" in r) r.desc = v.desc;
        if (typeof v.weight === "number" && "weight" in r) r.weight = v.weight;
      });
    });
    Object.keys(o.groups || {}).forEach(function (k) {
      var g = o.groups[k];
      if (typeof g.label === "string" && g.label) {
        s.groups = s.groups || {};
        s.groups[k] = g.label;
        (s.registry && s.registry.newGroups || []).forEach(function (n) { if (n && n.id === k) n.label = g.label; });
      }
      if (typeof g.weight === "number") { s.groupWeights = s.groupWeights || {}; s.groupWeights[k] = g.weight; }
    });
    Object.keys(o.ui || {}).forEach(function (k) { if (typeof o.ui[k] === "string") { s.ui = s.ui || {}; s.ui[k] = o.ui[k]; } });
    Object.keys(o.flags || {}).forEach(function (k) { if (typeof o.flags[k] === "boolean") { s.flags = s.flags || {}; s.flags[k] = o.flags[k]; } });
    return s;
  }

  P.store = merged;
  P.saveBase = function (s) {
    memBase = s;
    sset(BASE_KEY, JSON.stringify(s));
  };

  // Changes that cannot be applied to a running page.
  function signature(f) {
    var reg = f && f.registry && Array.isArray(f.registry.layers) ? f.registry.layers.map(function (l) {
      var c = {};
      Object.keys(l).sort().forEach(function (k) { if (k !== "name" && k !== "color" && k !== "desc") c[k] = l[k]; });
      return c;
    }) : [];
    var rt = f && f.runtime ? clone(f.runtime) : null;
    var ack = f && f.acknowledgement ? f.acknowledgement.set_version : null;
    return JSON.stringify([reg, rt, ack]);
  }

  // ------------------------------------------------------------ CMS API
  function call(path, body) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT_MS) : 0;
    return root.fetch(api + path, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var err = new Error((j && j.error) || ("http " + r.status));
          err.status = r.status;
          err.code = j && j.error;
          throw err;
        }
        return j;
      });
    }).finally(function () { if (t) clearTimeout(t); });
  }

  function onAuthError(e) {
    if (e && e.status === 401) {
      memToken = "";
      say(e.code === "expired" ? "PREVIEW EXPIRED · RENEWING…" : "PREVIEW LINK NOT VALID · REOPEN FROM THE CMS", e.code === "expired" ? "" : "error");
      send({ type: "gs-preview:expired", error: e.code || "token" });
      return true;
    }
    return false;
  }

  // One request at a time: the licence gate and the preview both ask at boot.
  var inflight = null;
  P.snapshot = function () {
    if (inflight) return inflight;
    inflight = fetchSnapshot().finally(function () { inflight = null; });
    return inflight;
  };
  function fetchSnapshot() {
    if (!memToken) return Promise.reject(new Error("no preview token"));
    return call("snapshot", { token: memToken, drafts: drafts }).then(function (snap) {
      var sig = signature(snap.files);
      P.needsReload = lastSig !== null && sig !== lastSig;
      lastSig = sig;
      if (typeof snap.rev === "number") lastRev = snap.rev;
      return snap;
    }).catch(function (e) {
      if (!onAuthError(e)) {
        say("PREVIEW · CMS NOT REACHABLE, RETRYING", "error");
        send({ type: "gs-preview:error", error: e && e.message });
      }
      throw e;
    });
  }

  function report(extra) {
    var msg = { type: "gs-preview:applied", rev: lastRev, revision: root.GsCms && root.GsCms.revision, live: [], deferred: [], unwired: false };
    Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
    send(msg);
    say("PREVIEW · " + (drafts ? "DRAFTS · " : "") + "UPDATED " + stamp());
  }

  function load(reason) {
    var G = root.GsCms;
    if (!G || typeof G.refresh !== "function") return Promise.resolve(null);
    if (!memBase && lastSig === null) {
      try { var b = JSON.parse(sget(BASE_KEY) || "null"); if (b && b.v === 1) memBase = b; } catch (e) { /* none */ }
    }
    return G.refresh().then(function (s) {
      if (!s) return null;
      if (P.needsReload && reason === "saved") {
        report({ reloading: true });
        setTimeout(function () { root.location.reload(); }, 150);
        return s;
      }
      afterApply();
      report(lastReport);
      return s;
    });
  }

  function poll() {
    clearTimeout(pollTimer);
    if (stopped) return;
    pollTimer = setTimeout(function () {
      if (!memToken || (doc && doc.visibilityState === "hidden")) return poll();
      call("rev", { token: memToken }).then(function (r) {
        if (typeof r.rev === "number" && lastRev !== null && r.rev !== lastRev) {
          lastRev = r.rev;
          return load("saved");
        }
        if (typeof r.rev === "number") lastRev = r.rev;
        return null;
      }).catch(function (e) { onAuthError(e); }).then(poll, poll);
    }, pollMs);
  }

  // ------------------------------------------------------------ live values
  var LIVE_SWATCH = {};
  var lastReport = { live: [], deferred: [], unwired: false };

  function str(v) { return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 400) : null; }
  function num(v) { return typeof v === "number" && isFinite(v) ? v : null; }

  function changed(values, k) {
    return initial && initial.values && Object.prototype.hasOwnProperty.call(initial.values, k) && initial.values[k] !== values[k];
  }

  function build(entity, values) {
    var o = { layers: {}, groups: {}, ui: {}, flags: {} };
    LIVE_SWATCH = {};
    var rep = { live: [], deferred: [], unwired: false };
    if (!entity || typeof entity !== "object" || !values || typeof values !== "object") return { o: null, rep: rep };
    var bundle = String(entity.bundle || "");
    var key = str(values.machine_name) || str(entity.key) || "";
    if (!/^[A-Za-z0-9_.:-]{1,120}$/.test(key)) key = "";
    var title = str(values.title);
    if (bundle === "gs_layer" && key) {
      var l = {};
      if (title) { l.name = title; if (changed(values, "title")) rep.live.push("name"); }
      if (typeof values.color === "string" && /^#[0-9a-f]{3,8}$/i.test(values.color.trim())) {
        l.color = values.color.trim();
        if (changed(values, "color")) rep.live.push("color");
      }
      if (typeof values.description === "string") { l.desc = values.description.slice(0, 2000); if (changed(values, "description")) rep.deferred.push("description"); }
      if (num(values.weight) !== null) { l.weight = values.weight; if (changed(values, "weight")) rep.live.push("order"); }
      ["subgroup", "credit", "legend", "caveat", "swatch", "published"].forEach(function (k) { if (changed(values, k)) rep.deferred.push(k); });
      o.layers[key] = l;
      if (l.color) LIVE_SWATCH[key] = l.color;
    } else if (bundle === "gs_layer_group" && key) {
      o.groups[key] = {};
      if (title) { o.groups[key].label = title; if (changed(values, "title")) rep.live.push("heading"); }
      if (num(values.weight) !== null) { o.groups[key].weight = values.weight; if (changed(values, "weight")) rep.live.push("order"); }
    } else if (bundle === "gs_ui_string" && key && typeof values.ui_text === "string") {
      o.ui[key] = values.ui_text.slice(0, 400);
      if (changed(values, "ui_text")) (key === "site.title" ? rep.live : rep.deferred).push("text");
    } else if (bundle === "gs_feature_flag" && key && typeof values.enabled === "boolean") {
      o.flags[key] = values.enabled;
      if (changed(values, "enabled")) rep.deferred.push("enabled");
    } else {
      rep.unwired = true;
    }
    return { o: o, rep: rep };
  }

  // Swatch colors in place (sidebar toggles that draw the swatch inline).
  function afterApply() {
    var s = merged();
    Object.keys(LIVE_SWATCH).forEach(function (k) {
      var keys = [k];
      Object.keys((s && s.legacy) || {}).forEach(function (lk) { if (s.legacy[lk].key === k) keys.push(lk.split(":")[1]); });
      keys.forEach(function (tk) {
        var els;
        try { els = doc.querySelectorAll('button[data-layer-toggle="' + tk.replace(/["\\]/g, "") + '"] .layer-name > span'); } catch (e) { return; }
        Array.prototype.forEach.call(els, function (sw) { sw.style.background = LIVE_SWATCH[k]; });
      });
    });
  }

  function applyValues(m, isReset) {
    if (isReset) initial = { entity: m.entity, values: m.values || {} };
    var b = build(m.entity, m.values || {});
    overrides = b.o;
    lastReport = b.rep;
    sset(OVR_KEY, JSON.stringify(overrides));
    var s = merged();
    if (s && root.GsCms && typeof root.GsCms.applyPreview === "function") root.GsCms.applyPreview(s);
    afterApply();
    report(b.rep);
  }

  root.addEventListener("message", function (e) {
    if (e.origin !== origin) return;
    if (e.source === root || (e.source !== root.parent && e.source !== root.opener)) return;
    var m = e.data;
    if (!m || typeof m !== "object" || m.v !== 1 || typeof m.type !== "string") return;
    if (!peer) peer = e.source;
    switch (m.type) {
      case "gs-preview:token":
        if (typeof m.token === "string" && TOKEN_RE.test(m.token)) {
          var had = !!memToken;
          memToken = m.token;
          sset(TOKEN_KEY, m.token);
          if (!had) load("token");
        }
        break;
      case "gs-preview:reset":
        if (typeof m.pollMs === "number" && m.pollMs >= 1000 && m.pollMs <= 60000) pollMs = m.pollMs;
        applyValues(m, true);
        break;
      case "gs-preview:patch":
        if (!initial) initial = { entity: m.entity, values: {} };
        applyValues(m, false);
        break;
      case "gs-preview:reload":
        root.location.reload();
        break;
    }
  });

  function start() {
    say(memToken ? "PREVIEW · LOADING DRAFTS…" : "PREVIEW · WAITING FOR THE CMS");
    send({ type: "gs-preview:ready" });
    if (memToken) load("start");
    poll();
  }
  // gs-cms-loader.js loads right after this file; start once it is there.
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 0);
})(typeof window !== "undefined" ? window : globalThis);
