/* Global Bigfoot Sightings (globalbigfootsightings.app): MESSAGE BOARD, ported from noglobe/board.js (Dec 16, 2026).
 * - MESSAGE BOARD button next to the map buttons opens a full-screen board (topics + comments).
 * - No sign-up: a display name, remembered on this device, plus a random device key.
 * - MESSAGE BOARD layer (off by default): everyone's topic pins. With it on, a tap on empty map
 *   offers "start a topic here" (globe, 2D and Flat Earth; Flat Earth uses lonLatAt).
 * - A pin opens a read-only card: topic text, page through comments, JOIN DISCUSSION.
 * - The bottom ticker scrolls topic titles; a tap flies to the pin, or opens the topic.
 * Everything posted is shown as plain text (textContent). The API is /api/board (board.php).
 */
(function () {
  "use strict";
  var API = "/api/board";
  var NAME_KEY = "ngb-name";
  var DEV_KEY = "ngb-device";
  var PER = 30;
  var C = window.Cesium;
  var S = {
    view: "list", topics: [], total: 0, page: 1, form: "", formAt: 0, topic: null, comments: [],
    spot: null, pins: [], ds: null, layerOn: false, card: null, cardIdx: 0, handler: null,
    afterName: null, ticker: [], temp: null, busy: false
  };
  var el = {};

  // ---------------------------------------------------------------- small helpers
  function $(sel, root) { return (root || document).querySelector(sel); }
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function load(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function device() {
    var d = load(DEV_KEY);
    if (!/^[a-f0-9]{16,40}$/.test(d)) {
      var a = new Uint8Array(12);
      (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
      d = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      store(DEV_KEY, d);
    }
    return d;
  }
  function myName() { return load(NAME_KEY); }
  function ago(ts) {
    var s = Math.max(0, Date.now() / 1000 - ts);
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    if (s < 86400 * 7) return Math.floor(s / 86400) + " d ago";
    var d = new Date(ts * 1000);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  }
  function fmtSpot(lat, lon) {
    return Math.abs(lat).toFixed(2) + "°" + (lat >= 0 ? "N" : "S") + " " + Math.abs(lon).toFixed(2) + "°" + (lon >= 0 ? "E" : "W");
  }
  function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || "GET", headers: { "Accept": "application/json" }, cache: "no-store" };
    if (opts.body) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opts.body); }
    return fetch(API + path, init).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "The board is not reachable right now." }; }).then(function (j) {
        if (!r.ok || !j.ok) { var e = new Error(j.error || "Something went wrong."); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function viewer() {
    try { if (window.GsaFlatEarth && window.GsaFlatEarth.viewer()) return window.GsaFlatEarth.viewer(); } catch (e) { /* not ready */ }
    try { if (window.GsaMap && window.GsaMap.viewer && window.GsaMap.viewer()) return window.GsaMap.viewer(); } catch (e) { /* not ready */ }
    return null;
  }
  function flat() { try { return !!(window.GsaFlatEarth && window.GsaFlatEarth.isActive()); } catch (e) { return false; } }
  function authorLine(box, a, starter, ts, extra) {
    var m = make("p", "ngb-meta");
    m.appendChild(make("strong", "ngb-author", a));
    if (starter) m.appendChild(make("span", "ngb-tag", "STARTER"));
    m.appendChild(document.createTextNode(" · " + ago(ts) + (extra || "")));
    box.appendChild(m);
    return m;
  }
  var ICON_BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H10l-4.5 3.8V15.5H4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';

  // ---------------------------------------------------------------- the board (full screen)
  function buildBoard() {
    if (el.board) return;
    var b = make("div", "ngb-board");
    b.id = "ngb-board";
    b.hidden = true;
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-modal", "true");
    b.setAttribute("aria-label", "Message board");
    b.innerHTML =
      '<header class="ngb-head">' +
        '<button type="button" class="ngb-back" hidden>‹ TOPICS</button>' +
        '<div class="ngb-brand"><span class="ngb-kicker">GLOBAL BIGFOOT SIGHTINGS · GLOBALBIGFOOTSIGHTINGS.APP</span><h2>MESSAGE BOARD</h2></div>' +
        '<button type="button" class="ngb-x" aria-label="Close message board">×</button>' +
      "</header>" +
      '<div class="ngb-scroll"><div class="ngb-main"></div></div>';
    document.body.appendChild(b);
    el.board = b;
    el.main = $(".ngb-main", b);
    el.scroll = $(".ngb-scroll", b);
    el.back = $(".ngb-back", b);
    $(".ngb-x", b).addEventListener("click", closeBoard);
    el.back.addEventListener("click", function () { showList(); });
    b.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeBoard(); });
  }
  function openBoard(opts) {
    buildBoard();
    opts = opts || {};
    el.board.hidden = false;
    document.documentElement.classList.add("ngb-board-open");
    if (!myName() && !opts.skipName) { showName(function () { route(opts); }, true); return; }
    route(opts);
  }
  function route(opts) {
    if (opts.topic) showTopic(opts.topic);
    else if (opts.spot) showNew(opts.spot);
    else showList();
  }
  function closeBoard() {
    if (!el.board) return;
    el.board.hidden = true;
    document.documentElement.classList.remove("ngb-board-open");
    clearTemp();
  }
  function setView(v) {
    S.view = v;
    el.back.hidden = v === "list" || v === "name-first";
    el.main.innerHTML = "";
    el.scroll.scrollTop = 0;
  }
  function errorBox(parent) {
    var p = make("p", "ngb-error");
    p.setAttribute("role", "alert");
    p.hidden = true;
    parent.appendChild(p);
    return function (msg) { p.textContent = msg || ""; p.hidden = !msg; };
  }
  function honeypot(form) {
    var w = make("label", "ngb-hp");
    w.setAttribute("aria-hidden", "true");
    w.textContent = "Website";
    var i = make("input");
    i.type = "text"; i.name = "website"; i.tabIndex = -1; i.autocomplete = "off";
    w.appendChild(i);
    form.appendChild(w);
    return i;
  }

  // name
  function showName(after, first) {
    setView(first ? "name-first" : "name");
    var f = make("form", "ngb-card ngb-name");
    f.appendChild(make("h3", null, first ? "Pick a display name" : "Change your display name"));
    f.appendChild(make("p", "ngb-sub", "No sign-up. Your name is remembered on this device and shown on everything you post."));
    var inp = make("input", "ngb-input");
    inp.type = "text"; inp.maxLength = 24; inp.placeholder = "Display name (2–24 characters)"; inp.value = myName();
    inp.autocomplete = "nickname"; inp.setAttribute("aria-label", "Display name");
    f.appendChild(inp);
    var err = errorBox(f);
    var row = make("div", "ngb-actions");
    var save = make("button", "ngb-btn ngb-primary", "SAVE NAME");
    save.type = "submit";
    row.appendChild(save);
    var skip = make("button", "ngb-btn ngb-ghost", first ? "JUST READ" : "CANCEL");
    skip.type = "button";
    skip.addEventListener("click", function () { S.afterName = null; if (first) showList(); else (after ? after() : showList()); });
    row.appendChild(skip);
    f.appendChild(row);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = inp.value.replace(/\s+/g, " ").trim();
      if (v.length < 2 || v.length > 24) { err("Name must be 2 to 24 characters."); return; }
      if (!/^[\p{L}\p{N} ._'-]+$/u.test(v)) { err("Name can use letters, numbers, spaces, dots, dashes and apostrophes."); return; }
      store(NAME_KEY, v);
      if (after) after(); else showList();
    });
    el.main.appendChild(f);
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) { /* old browsers */ } }, 50);
  }
  function needName(then) {
    if (myName()) return true;
    showName(then, false);
    return false;
  }
  function nameBar(parent) {
    var bar = make("div", "ngb-namebar");
    if (myName()) {
      bar.appendChild(document.createTextNode("Posting as "));
      bar.appendChild(make("strong", null, myName()));
      var ch = make("button", "ngb-link", "CHANGE");
      ch.type = "button";
      var back = S.view;
      ch.addEventListener("click", function () { var t = S.topic; showName(function () { if (back === "topic" && t) showTopic(t.id); else showList(); }, false); });
      bar.appendChild(ch);
    } else {
      bar.appendChild(document.createTextNode("Reading only. "));
      var pick = make("button", "ngb-link", "PICK A NAME TO POST");
      pick.type = "button";
      pick.addEventListener("click", function () { showName(function () { showList(); }, false); });
      bar.appendChild(pick);
    }
    parent.appendChild(bar);
  }

  // list
  function showList(page) {
    setView("list");
    var top = make("div", "ngb-toolbar");
    var nt = make("button", "ngb-btn ngb-primary", "+ NEW TOPIC");
    nt.type = "button";
    nt.addEventListener("click", function () { showNew(null); });
    top.appendChild(nt);
    nameBar(top);
    el.main.appendChild(top);
    var list = make("div", "ngb-list");
    list.setAttribute("aria-live", "polite");
    list.appendChild(make("p", "ngb-loading", "Loading topics…"));
    el.main.appendChild(list);
    var p = page || 1;
    api("/topics?page=" + p).then(function (j) {
      S.form = j.form; S.formAt = Date.now();
      S.total = j.total; S.page = j.page;
      list.innerHTML = "";
      if (!j.topics.length) list.appendChild(make("p", "ngb-empty", "No topics yet. Start the first one."));
      j.topics.forEach(function (t) { list.appendChild(topicRow(t)); });
      var pages = Math.ceil(j.total / PER);
      if (pages > 1) {
        var nav = make("div", "ngb-pager");
        var prev = make("button", "ngb-btn ngb-ghost", "‹ NEWER");
        prev.type = "button"; prev.disabled = j.page <= 1;
        prev.addEventListener("click", function () { showList(j.page - 1); });
        var next = make("button", "ngb-btn ngb-ghost", "OLDER ›");
        next.type = "button"; next.disabled = j.page >= pages;
        next.addEventListener("click", function () { showList(j.page + 1); });
        nav.appendChild(prev);
        nav.appendChild(make("span", null, "PAGE " + j.page + " OF " + pages));
        nav.appendChild(next);
        list.appendChild(nav);
      }
      list.appendChild(make("p", "ngb-privacy", "Posts are public and stay up unless removed. We store a scrambled (hashed) form of your internet address only to stop spam and abuse. No links, emails or phone numbers."));
    }).catch(function (e) {
      list.innerHTML = "";
      list.appendChild(make("p", "ngb-error", e.message));
    });
  }
  function topicRow(t) {
    var r = make("button", "ngb-row");
    r.type = "button";
    r.appendChild(make("span", "ngb-row-title", t.title));
    var meta = make("span", "ngb-row-meta");
    meta.appendChild(make("strong", "ngb-author", t.author));
    if (t.starter) meta.appendChild(make("span", "ngb-tag", "STARTER"));
    meta.appendChild(document.createTextNode(" · " + ago(t.active) + " · " + t.comments + (t.comments === 1 ? " comment" : " comments")));
    if (t.lat != null) meta.appendChild(make("span", "ngb-onmap", "ON MAP"));
    r.appendChild(meta);
    if (t.excerpt) r.appendChild(make("span", "ngb-row-ex", t.excerpt));
    r.addEventListener("click", function () { showTopic(t.id); });
    return r;
  }

  // one topic
  function showTopic(id) {
    setView("topic");
    var wrap = make("article", "ngb-topic");
    wrap.appendChild(make("p", "ngb-loading", "Loading…"));
    el.main.appendChild(wrap);
    api("/topics/" + id).then(function (j) {
      S.form = j.form; S.formAt = Date.now();
      S.topic = j.topic; S.comments = j.comments;
      wrap.innerHTML = "";
      var t = j.topic;
      wrap.appendChild(make("h3", "ngb-title", t.title));
      authorLine(wrap, t.author, t.starter, t.created, t.lat != null ? " · " + fmtSpot(t.lat, t.lon) : "");
      if (t.body) wrap.appendChild(make("div", "ngb-text", t.body));
      var acts = make("div", "ngb-actions");
      if (t.lat != null) {
        var sm = make("button", "ngb-btn ngb-ghost", "SHOW ON MAP");
        sm.type = "button";
        sm.addEventListener("click", function () { closeBoard(); flyToTopic(t, true); });
        acts.appendChild(sm);
      }
      var rep = reportButton("topic", t.id);
      acts.appendChild(rep);
      wrap.appendChild(acts);
      var cs = make("section", "ngb-comments");
      cs.appendChild(make("h4", null, j.comments.length + (j.comments.length === 1 ? " COMMENT" : " COMMENTS")));
      j.comments.forEach(function (c) { cs.appendChild(commentEl(c)); });
      wrap.appendChild(cs);
      wrap.appendChild(replyForm(t));
    }).catch(function (e) {
      wrap.innerHTML = "";
      wrap.appendChild(make("p", "ngb-error", e.message));
    });
  }
  function commentEl(c) {
    var d = make("div", "ngb-comment");
    authorLine(d, c.author, c.starter, c.created);
    d.appendChild(make("div", "ngb-text", c.body));
    var r = reportButton("comment", c.id);
    r.classList.add("ngb-mini");
    d.appendChild(r);
    return d;
  }
  function reportButton(kind, id) {
    var b = make("button", "ngb-link ngb-report", "REPORT");
    b.type = "button";
    b.addEventListener("click", function () {
      if (b.disabled) return;
      if (!window.confirm("Report this " + kind + " to the moderator?")) return;
      b.disabled = true;
      api("/report", { method: "POST", body: { kind: kind, id: id } })
        .then(function () { b.textContent = "REPORTED"; })
        .catch(function (e) { b.disabled = false; window.alert(e.message); });
    });
    return b;
  }
  function replyForm(t) {
    var f = make("form", "ngb-card ngb-reply");
    f.appendChild(make("h4", null, "JOIN THE DISCUSSION"));
    nameBar(f);
    var ta = make("textarea", "ngb-input");
    ta.rows = 4; ta.maxLength = 1500; ta.placeholder = "Write a comment (plain text, 1,500 characters)";
    ta.setAttribute("aria-label", "Comment");
    f.appendChild(ta);
    var hp = honeypot(f);
    var err = errorBox(f);
    var row = make("div", "ngb-actions");
    var go = make("button", "ngb-btn ngb-primary", "POST COMMENT");
    go.type = "submit";
    row.appendChild(go);
    f.appendChild(row);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      err("");
      if (!needName(function () { showTopic(t.id); })) return;
      var body = ta.value.trim();
      if (!body) { err("Write something first."); return; }
      go.disabled = true;
      api("/topics/" + t.id + "/comments", { method: "POST", body: {
        name: myName(), device: device(), body: body, form: S.form, opened: Date.now() - S.formAt, website: hp.value
      } }).then(function () {
        refreshTicker(); if (S.layerOn) loadPins();
        showTopic(t.id);
        setTimeout(function () { el.scroll.scrollTop = el.scroll.scrollHeight; }, 400);
      }).catch(function (e) { go.disabled = false; err(e.message); });
    });
    return f;
  }

  // new topic
  function showNew(spot) {
    if (!needName(function () { showNew(spot); })) return;
    setView("new");
    var f = make("form", "ngb-card ngb-new");
    f.appendChild(make("h3", null, "New topic"));
    nameBar(f);
    var ti = make("input", "ngb-input");
    ti.type = "text"; ti.maxLength = 100; ti.placeholder = "Title (100 characters)";
    ti.setAttribute("aria-label", "Title");
    f.appendChild(ti);
    var ta = make("textarea", "ngb-input");
    ta.rows = 7; ta.maxLength = 3000; ta.placeholder = "What do you want to discuss? (plain text, 3,000 characters)";
    ta.setAttribute("aria-label", "Topic text");
    f.appendChild(ta);
    var where = make("p", "ngb-spot");
    var cur = spot ? { lat: spot.lat, lon: spot.lon } : null;
    function paintSpot() {
      where.innerHTML = "";
      if (cur) {
        where.appendChild(document.createTextNode("Pinned on the map at " + fmtSpot(cur.lat, cur.lon) + ". "));
        var rm = make("button", "ngb-link", "REMOVE PIN");
        rm.type = "button";
        rm.addEventListener("click", function () { cur = null; clearTemp(); paintSpot(); });
        where.appendChild(rm);
      } else {
        where.textContent = "No map pin. To pin a topic, turn on the MESSAGE BOARD layer and tap the map.";
      }
    }
    paintSpot();
    f.appendChild(where);
    var hp = honeypot(f);
    var err = errorBox(f);
    var row = make("div", "ngb-actions");
    var go = make("button", "ngb-btn ngb-primary", "POST TOPIC");
    go.type = "submit";
    row.appendChild(go);
    var cancel = make("button", "ngb-btn ngb-ghost", "CANCEL");
    cancel.type = "button";
    cancel.addEventListener("click", function () { clearTemp(); if (spot) closeBoard(); else showList(); });
    row.appendChild(cancel);
    f.appendChild(row);
    el.main.appendChild(f);
    function submit() {
      err("");
      var title = ti.value.replace(/\s+/g, " ").trim();
      if (title.length < 3) { err("Give the topic a title (3 characters or more)."); return; }
      go.disabled = true;
      var payload = { name: myName(), device: device(), title: title, body: ta.value.trim(), form: S.form, opened: Date.now() - S.formAt, website: hp.value };
      if (cur) { payload.lat = +cur.lat.toFixed(5); payload.lon = +cur.lon.toFixed(5); }
      api("/topics", { method: "POST", body: payload }).then(function (j) {
        clearTemp();
        refreshTicker();
        if (cur) loadPins();
        showTopic(j.topic.id);
      }).catch(function (e) { go.disabled = false; err(e.message); });
    }
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!S.form) {
        go.disabled = true;
        api("/topics?page=1").then(function (j) { S.form = j.form; S.formAt = Date.now(); go.disabled = false; err("Ready. Tap POST TOPIC again."); }).catch(function (e) { go.disabled = false; err(e.message); });
        return;
      }
      submit();
    });
    if (!S.form) api("/topics?page=1").then(function (j) { S.form = j.form; S.formAt = Date.now(); }).catch(function () { /* shown on submit */ });
    setTimeout(function () { try { ti.focus({ preventScroll: true }); } catch (e) { /* old browsers */ } }, 50);
  }

  // ---------------------------------------------------------------- map button
  function buildButton() {
    if (el.open) return;
    var b = make("button", "ngb-open");
    b.type = "button";
    b.id = "board-open";
    b.title = "Message board";
    b.setAttribute("aria-label", "Message board");
    b.innerHTML = ICON_BUBBLE + '<span class="ngb-open-label">MESSAGE BOARD</span>';
    b.addEventListener("click", function () { openBoard(); });
    (document.querySelector(".stage") || document.body).appendChild(b);
    el.open = b;
    placeButton();
    window.addEventListener("resize", placeButton);
    setInterval(placeButton, 700);
  }
  function placeButton() {
    var b = el.open;
    if (!b) return;
    var sv = document.getElementById("street-view");
    var r = sv && sv.getBoundingClientRect();
    var cs = sv && getComputedStyle(sv);
    if (!r || !r.width || cs.display === "none" || cs.visibility === "hidden" || sv.hidden) { b.hidden = true; return; }
    var phone = window.matchMedia("(max-width: 800px)").matches;
    b.classList.toggle("is-phone", phone);
    b.hidden = false;
    // Same stacking as the street view button, so open panels (LAYERS, cards) cover both.
    b.style.zIndex = cs.zIndex && cs.zIndex !== "auto" ? cs.zIndex : "";
    b.style.height = r.height + "px";
    if (phone) {
      b.style.width = r.width + "px";
      b.style.left = r.left + "px";
      b.style.top = (r.bottom + 6) + "px";
    } else {
      var w = b.offsetWidth || 150;
      b.style.width = "";
      b.style.left = (r.left - 8 - w) + "px";
      b.style.top = r.top + "px";
    }
  }

  // ---------------------------------------------------------------- MESSAGE BOARD layer
  function pinImage(starter) {
    var fill = starter ? "#59c3c3" : "#ffb347";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="34" viewBox="0 0 30 34">' +
      '<path d="M3 3h24v19H13l-6 7v-7H3z" fill="' + fill + '" stroke="#0b1116" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M8 9.5h14M8 14.5h9" stroke="#0b1116" stroke-width="2" stroke-linecap="round"/></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  var IMG = { starter: null, user: null };
  // Message pin: Bigfoot in the green globalbigfootsightings.app shirt and cap (Will, Dec 16 2026),
  // drawn in the same 26 x 30 px footprint as the noglobe.app message pin (30 px tall).
  var PIN_IMG = "/board-pin.png?v={{V}}", PIN_W = 17, PIN_H = 30;
  function ensureDs() {
    var v = viewer();
    if (!v) return null;
    if (S.ds && v.dataSources.contains(S.ds)) return S.ds;
    S.ds = new C.CustomDataSource("message-board");
    v.dataSources.add(S.ds);
    return S.ds;
  }
  // Pins on the visible side of the globe skip the depth test (so they sit on top of terrain and of the
  // BIGFOOT SIGHTINGS pins); pins past the horizon keep it, so the globe still hides them.
  function depthOff() {
    return new C.CallbackProperty(function () {
      if (flat()) return Number.POSITIVE_INFINITY;
      var v = viewer();
      if (!v) return 0;
      var h = Math.max(0, v.camera.positionCartographic.height);
      return Math.sqrt(h * (2 * 6371000 + h));
    }, false);
  }
  // Draw the message pins in the translucent pass, like the BIGFOOT SIGHTINGS pins, so the two sort
  // together and the message pins land on top. The cluster makes its collection on the next frame.
  function translucentPins() {
    var v = viewer();
    var bc = S.ds && S.ds._entityCluster && S.ds._entityCluster._billboardCollection;
    if (bc) { bc.blendOption = C.BlendOption.TRANSLUCENT; return; }
    if (v && !S.waitBc) {
      S.waitBc = true;
      var off = v.scene.postRender.addEventListener(function () {
        var c = S.ds && S.ds._entityCluster && S.ds._entityCluster._billboardCollection;
        if (!c) return;
        c.blendOption = C.BlendOption.TRANSLUCENT;
        off();
        S.waitBc = false;
        v.scene.requestRender();
      });
    }
  }
  function drawPins() {
    var ds = ensureDs();
    if (!ds) return;
    ds.entities.suspendEvents();
    ds.entities.removeAll();
    S.pins.forEach(function (p) {
      var e = ds.entities.add({
        id: "ngb-pin-" + p.id,
        position: C.Cartesian3.fromDegrees(p.lon, p.lat),
        billboard: {
          image: PIN_IMG, width: PIN_W, height: PIN_H,
          verticalOrigin: C.VerticalOrigin.BOTTOM, disableDepthTestDistance: depthOff()
        }
      });
      e._ngb = p;
    });
    ds.entities.resumeEvents();
    ds.show = S.layerOn;
    translucentPins();
    var v = viewer();
    if (v) v.scene.requestRender();
    var cnt = document.querySelector('[data-count="board"]');
    if (cnt) cnt.textContent = S.layerOn ? String(S.pins.length) : "";
  }
  function loadPins() {
    return api("/pins").then(function (j) { S.pins = j.pins; drawPins(); }).catch(function (e) { console.warn("message board pins", e); });
  }
  function layerSwitch() { return document.querySelector('[data-layer-toggle="board"]'); }
  function layerIsOn() { var b = layerSwitch(); return !!(b && b.getAttribute("aria-pressed") === "true"); }
  function setLayer(on) {
    if (window.GsaMap && window.GsaMap.setLayer) window.GsaMap.setLayer("board", !!on, { fly: false });
  }
  function syncLayer() {
    var on = layerIsOn();
    if (on === S.layerOn) return;
    S.layerOn = on;
    if (on) { bindClicks(); loadPins(); hint(); }
    else { if (S.ds) S.ds.show = false; closeCard(); clearTemp(); hideSpot(); var cnt = document.querySelector('[data-count="board"]'); if (cnt) cnt.textContent = ""; }
    var v = viewer();
    if (v) v.scene.requestRender();
  }
  function hint() {
    if (load("ngb-hinted")) return;
    store("ngb-hinted", "1");
    toast("MESSAGE BOARD on: tap a pin to read it, or tap the map to start a topic there.");
  }
  function toast(text) {
    var t = el.toast;
    if (!t) { t = el.toast = make("div", "ngb-toast"); t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text;
    t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.hidden = true; }, 4200);
  }

  // clicks on the map
  function lonLatAt(pos) {
    var v = viewer();
    if (!v) return null;
    if (flat()) {
      var ll = window.GsaFlatEarth.lonLatAt && window.GsaFlatEarth.lonLatAt(pos);
      return ll && isFinite(ll.lat) && isFinite(ll.lon) ? { lat: ll.lat, lon: ll.lon } : null;
    }
    var cart = v.camera.pickEllipsoid(pos, v.scene.globe.ellipsoid);
    if (!cart) return null;
    var c = C.Cartographic.fromCartesian(cart);
    return { lat: C.Math.toDegrees(c.latitude), lon: C.Math.toDegrees(c.longitude) };
  }
  function otherToolBusy() {
    try {
      if (window.GsaStreet && window.GsaStreet.active()) return true;
      if (window.GsaMeasure && window.GsaMeasure.active()) return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  // Screen-space hit test on the pin icons (26 x 30, anchored at the bottom centre).
  // Backs up scene.drillPick, which can come back empty right after another layer's pick.
  function pinAtScreen(pos) {
    var v = viewer();
    var bc = S.ds && S.ds._entityCluster && S.ds._entityCluster._billboardCollection;
    if (!v || !bc || !S.ds.show) return null;
    var best = null, bestD = 1e9;
    for (var i = 0; i < bc.length; i++) {
      var b = bc.get(i);
      if (!b.show || !b.id || !b.id._ngb) continue;
      var p;
      try { p = b.computeScreenSpacePosition(v.scene); } catch (e) { continue; }
      if (!p) continue;
      var dx = pos.x - p.x, dy = pos.y - p.y;
      if (dx < -15 || dx > 15 || dy < -32 || dy > 3) continue;
      var d = Math.abs(dx) + Math.abs(dy + 15);
      if (d < bestD) { bestD = d; best = b.id._ngb; }
    }
    return best;
  }
  function bindClicks() {
    var v = viewer();
    if (!v || S.handler) return;
    S.handler = new C.ScreenSpaceEventHandler(v.scene.canvas);
    S.handler.setInputAction(function (click) {
      if (!S.layerOn) return;
      var picks = [];
      try { picks = v.scene.drillPick(click.position, 10) || []; S.lastPick = "pick:" + picks.length; } catch (e) { picks = []; S.lastPick = "err:" + (e && e.message); }
      for (var i = 0; i < picks.length; i++) {
        var id = picks[i] && picks[i].id;
        if (id && id._ngb) { hideSpot(); openCard(id._ngb); return; }
      }
      var hit = pinAtScreen(click.position);
      if (hit) { S.lastPick += " screen"; hideSpot(); openCard(hit); return; }
      if (otherToolBusy()) return;
      for (var j = 0; j < picks.length; j++) {
        var o = picks[j] && picks[j].id;
        if (o instanceof C.Entity && !o._ngbTemp && (o.billboard || o.point || o.label)) return; // another layer's pin
        if (o && (o.paranormal || o.cryptid)) return; // a BIGFOOT SIGHTINGS or world creature pin (paranormal.js / cryptids.js opens its card)
      }
      var ll = lonLatAt(click.position);
      if (!ll) return;
      closeCard();
      showSpot(ll);
    }, C.ScreenSpaceEventType.LEFT_CLICK);
  }
  function setTemp(ll) {
    var ds = ensureDs();
    if (!ds) return;
    clearTemp();
    S.temp = ds.entities.add({
      id: "ngb-temp",
      position: C.Cartesian3.fromDegrees(ll.lon, ll.lat),
      point: { pixelSize: 12, color: C.Color.fromCssColorString("#ffb347"), outlineColor: C.Color.fromCssColorString("#0b1116"), outlineWidth: 2, disableDepthTestDistance: depthOff() }
    });
    S.temp._ngbTemp = true;
    ds.show = true;
  }
  function clearTemp() {
    if (S.temp && S.ds) { try { S.ds.entities.remove(S.temp); } catch (e) { /* gone */ } }
    S.temp = null;
    if (S.ds) S.ds.show = S.layerOn;
  }
  function showSpot(ll) {
    setTemp(ll);
    var box = el.spot;
    if (!box) {
      box = el.spot = make("div", "ngb-spotcard");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Start a topic here");
      document.body.appendChild(box);
    }
    box.innerHTML = "";
    box.appendChild(make("p", "ngb-kicker", "MESSAGE BOARD"));
    box.appendChild(make("p", "ngb-spot-at", "New topic at " + fmtSpot(ll.lat, ll.lon)));
    var row = make("div", "ngb-actions");
    var go = make("button", "ngb-btn ngb-primary", "START A TOPIC HERE");
    go.type = "button";
    go.addEventListener("click", function () { hideSpot(true); openBoard({ spot: ll }); });
    var no = make("button", "ngb-btn ngb-ghost", "CANCEL");
    no.type = "button";
    no.addEventListener("click", function () { hideSpot(); });
    row.appendChild(go);
    row.appendChild(no);
    box.appendChild(row);
    box.hidden = false;
  }
  function hideSpot(keepTemp) {
    if (el.spot) el.spot.hidden = true;
    if (!keepTemp) clearTemp();
  }

  // read-only pin card
  function buildCard() {
    if (el.card) return;
    var c = make("div", "ngb-pincard");
    c.id = "ngb-pincard";
    c.hidden = true;
    c.setAttribute("role", "dialog");
    c.setAttribute("aria-label", "Message board topic");
    c.innerHTML =
      '<div class="ngb-pc-head"><span class="ngb-kicker">MESSAGE BOARD</span>' +
      '<button type="button" class="ngb-pc-x" aria-label="Close">×</button></div>' +
      '<div class="ngb-pc-body"></div>' +
      '<div class="ngb-pc-foot"><button type="button" class="ngb-btn ngb-primary ngb-join">JOIN DISCUSSION</button></div>';
    document.body.appendChild(c);
    el.card = c;
    el.cardBody = $(".ngb-pc-body", c);
    $(".ngb-pc-x", c).addEventListener("click", closeCard);
    $(".ngb-join", c).addEventListener("click", function () {
      var id = S.card && S.card.id;
      closeCard();
      if (id) openBoard({ topic: id, skipName: true });
    });
  }
  function openCard(pin) {
    buildCard();
    hideSpot();
    S.card = { id: pin.id };
    S.cardIdx = 0;
    el.cardBody.innerHTML = "";
    el.cardBody.appendChild(make("h3", "ngb-title", pin.title));
    el.cardBody.appendChild(make("p", "ngb-loading", "Loading…"));
    el.card.hidden = false;
    api("/topics/" + pin.id).then(function (j) {
      if (!S.card || S.card.id !== pin.id) return;
      S.card.topic = j.topic; S.card.comments = j.comments;
      paintCard();
    }).catch(function (e) {
      el.cardBody.innerHTML = "";
      el.cardBody.appendChild(make("p", "ngb-error", e.message));
    });
  }
  function paintCard() {
    var t = S.card.topic, cs = S.card.comments;
    var b = el.cardBody;
    b.innerHTML = "";
    b.appendChild(make("h3", "ngb-title", t.title));
    authorLine(b, t.author, t.starter, t.created);
    if (t.body) b.appendChild(make("div", "ngb-text ngb-pc-text", t.body));
    var box = make("div", "ngb-pc-comments");
    if (!cs.length) {
      box.appendChild(make("p", "ngb-empty", "No comments yet. Be the first to join the discussion."));
    } else {
      var i = Math.min(S.cardIdx, cs.length - 1);
      var nav = make("div", "ngb-pc-nav");
      var prev = make("button", "ngb-pc-step", "‹");
      prev.type = "button"; prev.setAttribute("aria-label", "Previous comment"); prev.disabled = i <= 0;
      prev.addEventListener("click", function () { S.cardIdx = Math.max(0, i - 1); paintCard(); });
      var next = make("button", "ngb-pc-step", "›");
      next.type = "button"; next.setAttribute("aria-label", "Next comment"); next.disabled = i >= cs.length - 1;
      next.addEventListener("click", function () { S.cardIdx = Math.min(cs.length - 1, i + 1); paintCard(); });
      nav.appendChild(prev);
      nav.appendChild(make("span", null, "COMMENT " + (i + 1) + " OF " + cs.length));
      nav.appendChild(next);
      box.appendChild(nav);
      var c = cs[i];
      var cd = make("div", "ngb-comment");
      authorLine(cd, c.author, c.starter, c.created);
      cd.appendChild(make("div", "ngb-text", c.body));
      box.appendChild(cd);
    }
    b.appendChild(box);
  }
  function closeCard() {
    if (el.card) el.card.hidden = true;
    S.card = null;
  }

  function flyToTopic(t, openIt) {
    if (!S.layerOn) setLayer(true);
    var v = viewer();
    if (!v) return;
    var go = function () {
      v.camera.flyTo({
        destination: C.Cartesian3.fromDegrees(t.lon, t.lat, flat() ? 6500000 : 3500000),
        duration: 1.6,
        endTransform: C.Matrix4.IDENTITY
      });
      if (openIt) openCard({ id: t.id, title: t.title });
    };
    // let the layer switch settle first
    setTimeout(go, 60);
  }

  // ---------------------------------------------------------------- ticker
  function refreshTicker() {
    return api("/ticker").then(function (j) { S.ticker = j.items; paintTicker(); }).catch(function (e) { console.warn("message board ticker", e); });
  }
  function paintTicker() {
    var track = document.getElementById("status-track");
    if (!track || !S.ticker.length) return;
    track.dataset.news = "1";
    track.dataset.board = "1";
    track.innerHTML = "";
    track.appendChild(make("span", "ngb-tk-lead", "MESSAGE BOARD ▸"));
    S.ticker.forEach(function (t) {
      var a = make("a", "ngb-tk", t.title);
      a.href = "#";
      a.title = t.lat != null ? "Show on the map" : "Open on the message board";
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        if (t.lat != null) flyToTopic(t, true);
        else openBoard({ topic: t.id, skipName: true });
      });
      track.appendChild(a);
    });
    // ~55 px per second whatever the length.
    requestAnimationFrame(function () {
      var w = track.scrollWidth || 4000;
      track.style.animationDuration = Math.max(40, Math.round(w / 55)) + "s";
    });
  }

  // ---------------------------------------------------------------- MESSAGE BOARD at the top of the layers list
  // Will, Dec 16 2026, 10:30 PM CT: on globalbigfootsightings.app only, the MESSAGE BOARD layer sits at the
  // very top of the layers list, above every group, on desktop and phone. The rows are moved (not copied), so
  // their switches, counts and icon tiles keep working. board.js is only built into this site.
  function boardToTop() {
    var pick = document.querySelector('[data-welcome-list] [data-welcome-layer="board"]');
    var list = document.querySelector("[data-welcome-list]");
    if (pick && list) {
      var cats = pick.closest(".welcome-cats") || list.querySelector(".welcome-cats:not(.welcome-sdr)");
      if (cats && cats.parentElement === list) {
        var top = list.querySelector(":scope > .bf-board-top");
        if (!top) { top = make("div", "bf-board-top"); }
        if (top.nextElementSibling !== cats || top.parentElement !== list) list.insertBefore(top, cats);
        if (pick.parentElement !== top) top.appendChild(pick);
      }
    }
    var railBtn = document.querySelector('.rail [data-layer-toggle="board"]');
    var group = railBtn && railBtn.closest("details.layer-group");
    if (railBtn && group && group.parentElement) {
      if (railBtn.parentElement !== group.parentElement || railBtn.nextElementSibling !== group) group.parentElement.insertBefore(railBtn, group);
    } else if (railBtn) {
      var g0 = railBtn.parentElement && railBtn.parentElement.querySelector(":scope > details.layer-group");
      if (g0 && railBtn.nextElementSibling !== g0) g0.parentElement.insertBefore(railBtn, g0);
    }
  }
  var topQueued = false;
  function queueBoardToTop() {
    if (topQueued) return;
    topQueued = true;
    requestAnimationFrame(function () { topQueued = false; boardToTop(); });
  }

  // ---------------------------------------------------------------- layer row icons
  // LAYERS picker rows for BIGFOOT SIGHTINGS, MESSAGE BOARD and the world creature layers get an icon tile that turns green
  // while the layer is on and slate when it is off, like the Global Status layer icons (Will, Dec 16 2026).
  var ROW_ICONS = {
    "bigfoot": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 21.5c-2.8 0-3.9-2.6-3.4-5.8.5-3.3 1.7-6.2 4.1-6.2 2.3 0 3 2.7 2.7 5.6-.3 3.4-.9 6.4-3.4 6.4z"/><circle cx="7.4" cy="6.8" r="1.3"/><circle cx="10.3" cy="5" r="1.4"/><circle cx="13.3" cy="5.7" r="1.2"/><circle cx="15.4" cy="7.8" r="1"/><circle cx="16.4" cy="10.4" r=".8"/></svg>',
    "message board": ICON_BUBBLE
  };
  function rowName(b) {
    var n = b.querySelector(".welcome-layer-name, .welcome-text strong");
    return String((n ? n.textContent : b.textContent) || "").replace(/[\s\d,\u2014-]+$/, "").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function decorateRows() {
    var rows = document.querySelectorAll("[data-welcome-list] .welcome-drop button, [data-welcome-list] .bf-board-top button, [data-welcome-list] .welcome-row[data-welcome-layer]");
    for (var i = 0; i < rows.length; i++) {
      var b = rows[i];
      if (b.querySelector(".bf-row-icon")) continue;
      var svg = ROW_ICONS[rowName(b)];
      // World creature layers (cryptids.js): the same Bigfoot icon tile (Will, Dec 16 2026).
      if (!svg && /^cr[a-z]+$/.test(b.getAttribute("data-welcome-layer") || "")) svg = ROW_ICONS["bigfoot sightings"];
      if (!svg) continue;
      var ic = make("span", "welcome-icon bf-row-icon");
      ic.innerHTML = svg;
      b.insertBefore(ic, b.firstChild);
      b.classList.add("bf-has-icon");
    }
  }
  var decoQueued = false;
  function queueDecorate() {
    if (decoQueued) return;
    decoQueued = true;
    requestAnimationFrame(function () { decoQueued = false; decorateRows(); });
  }

  // ---------------------------------------------------------------- start
  function start() {
    decorateRows();
    boardToTop();
    if (typeof MutationObserver === "function") new MutationObserver(queueBoardToTop).observe(document.body, { childList: true, subtree: true });
    if (typeof MutationObserver === "function") new MutationObserver(queueDecorate).observe(document.body, { childList: true, subtree: true });
    buildButton();
    var sw = layerSwitch();
    if (sw && typeof MutationObserver === "function") {
      new MutationObserver(syncLayer).observe(sw, { attributes: true, attributeFilter: ["aria-pressed"] });
    }
    syncLayer();
    refreshTicker();
    setInterval(refreshTicker, 5 * 60 * 1000);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && el.card && !el.card.hidden && (!el.board || el.board.hidden)) closeCard();
    });
  }
  window.GsaBoard = {
    open: openBoard, close: closeBoard, openTopic: function (id) { openBoard({ topic: id, skipName: true }); },
    pins: function () { return S.pins.slice(); }, layerOn: function () { return S.layerOn; },
    // A message pin under this canvas position? paranormal.js asks so a tap on a message pin does not
    // also open the BIGFOOT SIGHTINGS card of a sighting pin underneath.
    hit: function (pos) { return S.layerOn && pos ? !!pinAtScreen(pos) : false; },
    status: function () { return { handler: !!S.handler, layerOn: S.layerOn, pins: S.pins.length, card: !!(el.card && !el.card.hidden), lastPick: S.lastPick || null, same: !!(S.handler && viewer() && S.handler._element === viewer().scene.canvas), dead: !!(S.handler && S.handler.isDestroyed()), act: !!(S.handler && S.handler.getInputAction(C.ScreenSpaceEventType.LEFT_CLICK)) }; },
    openPin: function (id) { var p = S.pins.filter(function (x) { return x.id === id; })[0]; if (p) openCard(p); return !!p; },
    flyTo: function (id) { var p = S.pins.filter(function (x) { return x.id === id; })[0]; if (p) flyToTopic(p, true); return !!p; }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
