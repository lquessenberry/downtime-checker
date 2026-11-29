/* Global Status · DISEASE SIMULATOR and CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR
 *
 * Public-education simulators. Pick an item, tap the globe to place an
 * illustrative case or incident, and the map draws generic, unitless response
 * zones (not to scale, not tied to any release size, weather or dose) plus the
 * item's historical outbreaks or incidents. A stage strip walks through how an
 * illness or incident unfolds in general terms. No doses, no casualty
 * modeling, no production or dissemination details.
 *
 * Data lives in /sims/catalog.json and /sims/items/<id>.json (see
 * sims/README.md). Adding an item is a data-only change: add its JSON file and
 * one catalog entry. Cards are plain text with a × close and no links.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  var MODES = ["disease", "chembio"];
  var BASE_KM = { disease: 14, chembio: 7 }; // outer illustrative zone; not a real distance
  var STAGE_MS = 3600;
  var GROW_MS = 1400;
  // Markers skip the depth test only when the camera is near, so far-side ones stay hidden behind the globe.
  var NEAR_NO_DEPTH = 1.2e6;
  var CATALOG_URL = "/sims/catalog.json?v=20261128p1";
  var URLISH = /(https?:\/\/|www\.)\S*/gi;
  var ICONS = {
    disease: '<circle cx="12" cy="12" r="4.05"/><path d="M12 7.95V4.7M12 19.3v-3.25M7.95 12H4.7M19.3 12h-3.25M8.85 8.85 6.55 6.55M17.45 17.45 15.15 15.15M15.15 8.85 17.45 6.55M6.55 17.45 8.85 15.15"/><circle cx="12" cy="3.7" r="1.15"/><circle cx="12" cy="20.3" r="1.15"/><circle cx="3.7" cy="12" r="1.15"/><circle cx="20.3" cy="12" r="1.15"/><circle cx="6.05" cy="6.05" r="1.15"/><circle cx="17.95" cy="17.95" r="1.15"/><circle cx="17.95" cy="6.05" r="1.15"/><circle cx="6.05" cy="17.95" r="1.15"/>',
    chembio: '<path d="M5.3 9.2c0-3.2 2.95-5.55 6.7-5.55s6.7 2.35 6.7 5.55"/><circle cx="8.05" cy="11.15" r="2.9"/><circle cx="15.95" cy="11.15" r="2.9"/><path d="M5.35 11.4c.3 2.7 2.35 4.55 4.7 5.15"/><path d="M18.65 11.4c-.35 2.05-1.55 3.4-3.15 4.25"/><circle cx="18.05" cy="18.2" r="4.75"/><circle cx="18.05" cy="16.85" r="1.35"/><circle cx="16.88" cy="18.88" r="1.35"/><circle cx="19.22" cy="18.88" r="1.35"/><circle cx="18.05" cy="18.2" r="0.42" fill="currentColor" stroke="none"/>'
  };

  var ctx = null;
  var st = {
    mode: null,
    catalog: null,
    catalogPromise: null,
    items: {},
    pending: {},
    sel: { disease: null, chembio: null },
    group: { disease: "disease", chembio: "chemical" },
    origin: null,
    stage: 0,
    playing: false,
    timer: 0,
    growStart: 0,
    showHistory: true,
    hudClosed: false,
    source: null,
    zoneEnts: [],
    histEnts: [],
    originEnt: null,
    error: ""
  };

  // ------------------------------------------------------------------ helpers
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function $(id) { return document.getElementById(id); }
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function attr(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function svg(mode, cls) { return '<svg class="' + (cls || "layer-mark") + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[mode] + "</svg>"; }
  function isPhone() { return root.matchMedia && root.matchMedia("(max-width: 800px)").matches; }
  function hexColor(hex, alpha) {
    var C = root.Cesium;
    var c = C.Color.fromCssColorString(hex || "#94a3b8");
    return alpha == null ? c : c.withAlpha(alpha);
  }
  function modeOf(id) { var e = catalogEntry(id); return e ? e.mode : null; }
  function catalogEntry(id) {
    var list = (st.catalog && st.catalog.items) || [];
    for (var i = 0; i < list.length; i += 1) if (list[i].id === id) return list[i];
    return null;
  }
  function itemsFor(mode, group) {
    return ((st.catalog && st.catalog.items) || []).filter(function (e) {
      return e.mode === mode && (!group || e.group === group);
    });
  }
  function current() { return st.mode && st.sel[st.mode] ? st.items[st.sel[st.mode]] || null : null; }
  function disclaimer() {
    return (st.catalog && st.catalog.disclaimer) ||
      "Illustrative simulation, not a prediction. Public-education information only. Not medical advice.";
  }

  // ------------------------------------------------------------------ data
  function loadCatalog() {
    if (st.catalog) return Promise.resolve(st.catalog);
    if (st.catalogPromise) return st.catalogPromise;
    st.catalogPromise = fetch(CATALOG_URL, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("catalog " + r.status);
      return r.json();
    }).then(function (data) {
      st.catalog = data;
      st.error = "";
      return data;
    }).catch(function (err) {
      st.catalogPromise = null;
      st.error = "Could not load the simulator list. Check your connection and try again.";
      throw err;
    });
    return st.catalogPromise;
  }
  function loadItem(id) {
    if (st.items[id]) return Promise.resolve(st.items[id]);
    if (st.pending[id]) return st.pending[id];
    var entry = catalogEntry(id);
    if (!entry) return Promise.reject(new Error("unknown item " + id));
    var v = (st.catalog && st.catalog.version) || "1";
    st.pending[id] = fetch("/sims/" + entry.file + "?v=" + encodeURIComponent(v), { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(id + " " + r.status);
      return r.json();
    }).then(function (data) {
      st.items[id] = data;
      delete st.pending[id];
      return data;
    }).catch(function (err) {
      delete st.pending[id];
      throw err;
    });
    return st.pending[id];
  }

  // ------------------------------------------------------------------ DOM
  function mount() {
    if ($("hz-hud")) return;
    var anchor = $("effects-hud");
    var host = anchor ? anchor.parentNode : document.body;
    var hud = document.createElement("div");
    hud.id = "hz-hud";
    hud.className = "effects-hud hz-hud";
    hud.hidden = true;
    hud.setAttribute("role", "dialog");
    hud.setAttribute("aria-labelledby", "hz-title");
    hud.innerHTML =
      '<div class="effects-hud-head"><h2 id="hz-title"></h2>' +
      '<button type="button" id="hz-close" class="pin-card-close" aria-label="Close">×</button></div>' +
      '<p class="effects-lede" id="hz-lede"></p>' +
      '<div class="hz-tabs" id="hz-tabs" role="tablist"></div>' +
      '<div class="hz-list" id="hz-list"></div>' +
      '<div class="hz-detail" id="hz-detail" hidden>' +
      '  <dl class="hz-facts" id="hz-facts"></dl>' +
      '  <div class="hz-actions">' +
      '    <button type="button" class="effects-go hz-btn" id="hz-about">About</button>' +
      '    <button type="button" class="effects-go hz-btn" id="hz-clear" disabled>Clear map</button>' +
      "  </div>" +
      '  <p class="hz-place" id="hz-place"></p>' +
      '  <div class="hz-stages" id="hz-stages" hidden>' +
      '    <div class="hz-stage-head"><span id="hz-stages-title"></span>' +
      '      <button type="button" class="hz-play" id="hz-play" aria-pressed="false">Play</button></div>' +
      '    <div class="hz-chips" id="hz-chips" role="tablist"></div>' +
      '    <div class="hz-stage-text" id="hz-stage-text" aria-live="polite"></div>' +
      "  </div>" +
      '  <div class="hz-legend" id="hz-legend"></div>' +
      '  <div class="hz-hist-row"><label class="hz-check"><input type="checkbox" id="hz-hist" checked> <span id="hz-hist-label">Show historical locations</span></label>' +
      '  <button type="button" class="hz-play" id="hz-hist-view">View all</button></div>' +
      "</div>" +
      '<p class="hz-disc" id="hz-disc"></p>';
    if (anchor && anchor.nextSibling) host.insertBefore(hud, anchor.nextSibling);
    else host.appendChild(hud);

    var card = document.createElement("div");
    card.id = "hz-card";
    card.className = "hz-card";
    card.hidden = true;
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-labelledby", "hz-card-title");
    card.innerHTML =
      '<div class="hz-card-head"><h2><span class="hz-swatch" id="hz-card-swatch"></span><span id="hz-card-title"></span></h2>' +
      '<button type="button" id="hz-card-close" class="pin-card-close" aria-label="Close">×</button></div>' +
      '<div class="hz-card-body" id="hz-card-body"></div>';
    host.insertBefore(card, hud.nextSibling);

    var reopenHost = $("effects-reopen") || host;
    var reopen = document.createElement("button");
    reopen.type = "button";
    reopen.id = "open-hz-hud";
    reopen.className = "hz-reopen";
    reopen.hidden = true;
    reopen.setAttribute("aria-label", "Open simulator");
    reopenHost.appendChild(reopen);

    $("hz-close").addEventListener("click", function () { st.hudClosed = true; renderHud(); });
    reopen.addEventListener("click", function () { st.hudClosed = false; renderHud(); });
    $("hz-card-close").addEventListener("click", hideCard);
    $("hz-about").addEventListener("click", function () { var it = current(); if (it) openAbout(it); });
    $("hz-clear").addEventListener("click", function () { clearOrigin(); renderHud(); });
    $("hz-play").addEventListener("click", function () { setPlaying(!st.playing); });
    $("hz-hist").addEventListener("change", function (e) { st.showHistory = Boolean(e.target.checked); drawHistory(); });
    $("hz-hist-view").addEventListener("click", function () {
      if (!st.showHistory) { st.showHistory = true; drawHistory(); renderHud(); }
      flyToHistory();
    });
    $("hz-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-group]");
      if (!b || !st.mode) return;
      st.group[st.mode] = b.getAttribute("data-hz-group");
      var first = itemsFor(st.mode, st.group[st.mode])[0];
      if (first) selectItem(first.id); else renderHud();
    });
    $("hz-list").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-item]");
      if (b) selectItem(b.getAttribute("data-hz-item"));
    });
    $("hz-chips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-stage]");
      if (!b) return;
      setPlaying(false);
      setStage(Number(b.getAttribute("data-hz-stage")));
    });
    $("hz-legend").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-zone]");
      var it = current();
      if (!b || !it) return;
      var z = (it.zones || []).filter(function (x) { return x.id === b.getAttribute("data-hz-zone"); })[0];
      if (z) openZone(it, z);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if ($("hz-card") && !$("hz-card").hidden) hideCard();
    });
  }

  function bindRail() {
    var rail = document.querySelector(".rail .live-overlays") || document;
    if (rail.dataset && rail.dataset.hzBound) return;
    if (rail.dataset) rail.dataset.hzBound = "1";
    rail.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-sim-toggle]");
      if (!b) return;
      ev.preventDefault();
      var mode = b.getAttribute("data-sim-toggle");
      setActive(mode, st.mode !== mode);
    });
  }

  // ------------------------------------------------------------------ render
  function render() {
    for (var i = 0; i < MODES.length; i += 1) {
      var m = MODES[i];
      var on = st.mode === m;
      var nodes = document.querySelectorAll('[data-sim-toggle="' + m + '"], [data-welcome-hz="' + m + '"]');
      for (var j = 0; j < nodes.length; j += 1) {
        nodes[j].classList.toggle("on", on);
        nodes[j].setAttribute("aria-pressed", on ? "true" : "false");
      }
      var counts = document.querySelectorAll('[data-sim-count="' + m + '"]');
      for (var k = 0; k < counts.length; k += 1) {
        counts[k].textContent = on ? (st.error ? "ERR" : st.catalog ? String(itemsFor(m).length) : "…") : "—";
      }
    }
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e) {} }
    var host = $("cesium");
    if (host) host.dataset.hazardSim = st.mode || "";
    renderHud();
  }

  function renderHud() {
    var hud = $("hz-hud");
    if (!hud) return;
    var reopen = $("open-hz-hud");
    if (!st.mode) {
      hud.hidden = true;
      if (reopen) reopen.hidden = true;
      return;
    }
    hud.hidden = st.hudClosed;
    hud.classList.toggle("has-origin", Boolean(st.origin));
    if (reopen) {
      reopen.hidden = !st.hudClosed;
      reopen.innerHTML = svg(st.mode, "nuke-mark");
      reopen.setAttribute("aria-label", "Open " + ((st.catalog && st.catalog.modes[st.mode].title) || "simulator"));
    }
    var modeInfo = st.catalog && st.catalog.modes ? st.catalog.modes[st.mode] : null;
    $("hz-title").innerHTML = svg(st.mode, "nuke-mark") + " " + esc(modeInfo ? modeInfo.title : st.mode === "disease" ? "Global Disease Simulator" : "Chemical & Biological Weapons Simulator");
    $("hz-disc").textContent = disclaimer();
    if (st.error) {
      $("hz-lede").textContent = st.error;
      $("hz-tabs").innerHTML = "";
      $("hz-list").innerHTML = "";
      $("hz-detail").hidden = true;
      return;
    }
    if (!st.catalog) {
      $("hz-lede").textContent = "Loading…";
      return;
    }
    $("hz-lede").textContent = modeInfo ? modeInfo.lede : "";
    var groups = (modeInfo && modeInfo.groups) || [];
    var g = st.group[st.mode];
    $("hz-tabs").hidden = groups.length < 2;
    $("hz-tabs").innerHTML = groups.length < 2 ? "" : groups.map(function (gr) {
      var n = itemsFor(st.mode, gr.id).length;
      return '<button type="button" role="tab" class="hz-tab' + (gr.id === g ? " on" : "") + '" data-hz-group="' + attr(gr.id) + '" aria-selected="' + (gr.id === g) + '">' +
        esc(gr.label) + ' <em>' + n + "</em></button>";
    }).join("");
    var list = itemsFor(st.mode, groups.length < 2 ? null : g);
    var sel = st.sel[st.mode];
    $("hz-list").innerHTML = list.length ? list.map(function (e) {
      return '<button type="button" class="hz-item' + (e.id === sel ? " on" : "") + '" data-hz-item="' + attr(e.id) + '" aria-pressed="' + (e.id === sel) + '">' +
        "<strong>" + esc(e.name) + "</strong><em>" + esc(e.class || "") + "</em></button>";
    }).join("") : '<p class="hz-empty">Coming in a later phase.</p>';
    var it = current();
    var showDetail = Boolean(it) && list.some(function (e) { return e.id === sel; });
    $("hz-detail").hidden = !showDetail;
    if (!showDetail) return;
    $("hz-facts").innerHTML = (it.facts || []).map(function (f) {
      return "<div><dt>" + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>";
    }).join("");
    $("hz-about").textContent = "About " + plain(it.name);
    $("hz-clear").disabled = !st.origin;
    $("hz-place").textContent = st.origin
      ? "Tap a zone or a historical marker for details. Tap outside the zones to move the " + (st.mode === "disease" ? "case." : "incident.")
      : (isPhone() ? "Tap" : "Click") + " the globe to place an illustrative " + (st.mode === "disease" ? "case" : "incident") + ".";
    $("hz-hist-label").textContent = "Show " + plain(it.history_title || "historical locations").toLowerCase() + " (" + (it.history || []).length + ")";
    $("hz-hist").checked = st.showHistory;
    $("hz-legend").innerHTML = '<p class="hz-legend-title">' + esc(it.zones_title || "Illustrative zones") + "</p>" +
      (it.zones || []).map(function (z, i) {
        var active = st.origin && activeZoneId(it) === z.id;
        return '<button type="button" class="hz-zone' + (active ? " on" : "") + '" data-hz-zone="' + attr(z.id) + '">' +
          '<span class="hz-swatch" style="background:' + attr(z.color) + '"></span>' + esc(z.label) + "</button>";
      }).join("") +
      '<p class="hz-legend-note">' + esc(it.zones_note || "Not to scale.") + "</p>";
    var stages = it.stages || [];
    $("hz-stages").hidden = !stages.length;
    $("hz-stages-title").textContent = plain(it.stages_title || "Stages");
    $("hz-play").textContent = st.playing ? "Pause" : "Play";
    $("hz-play").setAttribute("aria-pressed", st.playing ? "true" : "false");
    $("hz-chips").innerHTML = stages.map(function (s, i) {
      return '<button type="button" role="tab" class="hz-chip' + (i === st.stage ? " on" : "") + '" data-hz-stage="' + i + '" aria-selected="' + (i === st.stage) + '">' +
        '<span class="hz-chip-n">' + (i + 1) + "</span>" + esc(s.label) + "</button>";
    }).join("");
    var s = stages[st.stage];
    $("hz-stage-text").innerHTML = s ? '<p class="hz-when">' + esc(s.when) + "</p><p>" + esc(s.text) + "</p>" : "";
  }

  // ------------------------------------------------------------------ cards (scroll, ×, no links)
  function showCard(title, color, html) {
    var card = $("hz-card");
    if (!card) return;
    $("hz-card-title").textContent = plain(title);
    $("hz-card-swatch").style.background = color || "#94a3b8";
    $("hz-card-body").innerHTML = html + '<p class="hz-disc">' + esc(disclaimer()) + "</p>";
    $("hz-card-body").scrollTop = 0;
    card.hidden = false;
  }
  function hideCard() { var c = $("hz-card"); if (c) c.hidden = true; }
  function listHtml(title, arr) {
    if (!arr || !arr.length) return "";
    return "<h3>" + esc(title) + "</h3><ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
  }
  function sourcesHtml(it) {
    var src = it.sources || [];
    if (!src.length) return "";
    return "<h3>Sources</h3><ul class=\"hz-sources\">" + src.map(function (s) {
      return "<li>" + esc(s.publisher) + " · " + esc(s.title) + (s.accessed ? " <em>(accessed " + esc(s.accessed) + ")</em>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function openAbout(it) {
    var chem = it.group === "chemical";
    var html =
      '<p class="hz-card-kicker">' + esc(it.class) + "</p>" +
      "<h3>Overview</h3><p>" + esc(it.overview) + "</p>" +
      "<h3>How it affects people</h3><p>" + esc(it.affects) + "</p>" +
      listHtml("Signs and symptoms", it.symptoms) +
      listHtml(chem ? "How people are exposed" : "How it spreads", it.transmission) +
      listHtml("Treatment", it.treatment) +
      listHtml("Protect yourself", it.protective) +
      listHtml(it.history_title || "History", (it.history || []).map(function (h) { return h.years + " · " + h.name + " (" + h.place + ")"; })) +
      sourcesHtml(it);
    showCard(it.name, it.color, html);
  }
  function openZone(it, z) {
    var stagesHere = (it.stages || []).filter(function (s) { return s.zone === z.id; });
    var html =
      '<p class="hz-card-kicker">' + esc(it.name) + " · " + esc(it.zones_title || "Illustrative zone") + "</p>" +
      "<p>" + esc(z.meaning) + "</p>" +
      (stagesHere.length ? listHtml("Stages shown in this zone", stagesHere.map(function (s) { return s.label + " (" + s.when + ")"; })) : "") +
      listHtml("Protect yourself", (it.protective || []).slice(0, 4)) +
      '<p class="hz-note">' + esc(it.zones_note || "Illustrative zone, not to scale.") + "</p>";
    showCard(z.label, z.color, html);
  }
  function openHistory(it, h) {
    var html =
      '<p class="hz-card-kicker">' + esc(it.name) + " · " + esc(h.years) + "</p>" +
      '<p class="hz-place-line">' + esc(h.place) + "</p>" +
      "<p>" + esc(h.summary) + "</p>" +
      sourcesHtml(it);
    showCard(h.name, it.color, html);
  }

  // ------------------------------------------------------------------ map
  function ensureSource() {
    var v = viewer();
    if (!v || !root.Cesium) return null;
    if (!st.source) {
      st.source = new root.Cesium.CustomDataSource("hazard-sim");
      v.dataSources.add(st.source);
    }
    return st.source;
  }
  function removeEnts(list) {
    if (!st.source) return;
    for (var i = 0; i < list.length; i += 1) { try { st.source.entities.remove(list[i]); } catch (e) {} }
    list.length = 0;
  }
  function requestRender() { var v = viewer(); if (v && v.scene && v.scene.requestRender) v.scene.requestRender(); }
  function activeZoneId(it) {
    var s = (it.stages || [])[st.stage];
    return s ? s.zone : null;
  }
  function circle(lon, lat, km, n) {
    var C = root.Cesium;
    var pts = [];
    var R = 6371.0088;
    var d = km / R;
    var la = lat * Math.PI / 180;
    var lo = lon * Math.PI / 180;
    for (var i = 0; i <= n; i += 1) {
      var b = (i / n) * 2 * Math.PI;
      var la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
      var lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
      pts.push(C.Cartesian3.fromRadians(lo2, la2, 0));
    }
    return pts;
  }
  function distKm(a, b) {
    var R = 6371.0088;
    var dLat = (b.lat - a.lat) * Math.PI / 180;
    var dLon = (b.lon - a.lon) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  function zoneKm(z) { return BASE_KM[st.mode || "disease"] * Math.max(0.05, Math.min(1, Number(z.r) || 1)); }

  function drawZones(animate) {
    var src = ensureSource();
    removeEnts(st.zoneEnts);
    if (st.originEnt && st.source) { try { st.source.entities.remove(st.originEnt); } catch (e) {} st.originEnt = null; }
    var it = current();
    if (!src || !it || !st.origin) { requestRender(); return; }
    var C = root.Cesium;
    var zones = (it.zones || []).slice().sort(function (a, b) { return (b.r || 1) - (a.r || 1); });
    var act = activeZoneId(it);
    var o = st.origin;
    var t0 = st.growStart;
    zones.forEach(function (z, idx) {
      var km = zoneKm(z);
      var isAct = z.id === act;
      var grow = function () {
        var p = Math.min(1, (performance.now() - t0) / GROW_MS);
        return 1 - Math.pow(1 - p, 3);
      };
      var radius = animate ? new C.CallbackProperty(function () { return Math.max(1, km * 1000 * grow()); }, false) : km * 1000;
      var fill = src.entities.add({
        name: z.label,
        position: C.Cartesian3.fromDegrees(o.lon, o.lat),
        ellipse: {
          semiMajorAxis: radius,
          semiMinorAxis: radius,
          material: hexColor(z.color, isAct ? 0.34 : 0.16),
          classificationType: C.ClassificationType.BOTH,
          zIndex: 10 + idx
        }
      });
      fill._hz = { type: "zone", zone: z, km: km };
      st.zoneEnts.push(fill);
      var edge = src.entities.add({
        name: z.label + " edge",
        polyline: {
          positions: circle(o.lon, o.lat, km, 128),
          width: isAct ? 3.5 : 2,
          clampToGround: true,
          material: isAct
            ? new C.PolylineDashMaterialProperty({ color: hexColor(z.color, 1), dashLength: 18 })
            : hexColor(z.color, 0.85),
          zIndex: 20 + idx
        }
      });
      edge._hz = { type: "zone", zone: z };
      if (animate) edge.show = false;
      st.zoneEnts.push(edge);
    });
    st.originEnt = src.entities.add({
      name: it.name,
      position: C.Cartesian3.fromDegrees(o.lon, o.lat),
      point: {
        pixelSize: 12,
        color: hexColor(it.color, 1),
        outlineColor: C.Color.fromCssColorString("#0b1218"),
        outlineWidth: 2,
        disableDepthTestDistance: NEAR_NO_DEPTH, heightReference: C.HeightReference.CLAMP_TO_GROUND
      },
      label: {
        text: (st.mode === "disease" ? "Illustrative case · " : "Illustrative incident · ") + plain(it.name),
        font: "600 12px 'IBM Plex Mono', monospace",
        fillColor: C.Color.fromCssColorString("#e6f0f2"),
        outlineColor: C.Color.fromCssColorString("#0b1218"),
        outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new C.Cartesian2(0, -18),
        disableDepthTestDistance: NEAR_NO_DEPTH, heightReference: C.HeightReference.CLAMP_TO_GROUND,
        showBackground: true,
        backgroundColor: C.Color.fromCssColorString("#0b1218").withAlpha(0.75)
      }
    });
    st.originEnt._hz = { type: "about" };
    requestRender();
  }

  function drawHistory() {
    var src = ensureSource();
    removeEnts(st.histEnts);
    var it = current();
    if (!src || !it || !st.showHistory) { requestRender(); return; }
    var C = root.Cesium;
    (it.history || []).forEach(function (h) {
      if (!isFinite(h.lat) || !isFinite(h.lon)) return;
      var e = src.entities.add({
        name: h.name,
        position: C.Cartesian3.fromDegrees(h.lon, h.lat),
        point: {
          pixelSize: 10,
          color: C.Color.fromCssColorString("#0b1218"),
          outlineColor: hexColor(it.color, 1),
          outlineWidth: 3,
          disableDepthTestDistance: NEAR_NO_DEPTH, heightReference: C.HeightReference.CLAMP_TO_GROUND
        },
        label: {
          text: plain(h.years) + " · " + plain(h.name),
          font: "11px 'IBM Plex Mono', monospace",
          fillColor: C.Color.fromCssColorString("#d7e6ea"),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(10, 0),
          horizontalOrigin: C.HorizontalOrigin.LEFT,
          distanceDisplayCondition: new C.DistanceDisplayCondition(0, 8.0e6),
          disableDepthTestDistance: NEAR_NO_DEPTH, heightReference: C.HeightReference.CLAMP_TO_GROUND
        }
      });
      e._hz = { type: "history", history: h };
      st.histEnts.push(e);
    });
    requestRender();
  }

  function flyToOrigin() {
    var v = viewer();
    if (!v || !st.origin || !root.Cesium) return;
    var km = BASE_KM[st.mode] * 1.6;
    var dLat = km / 111;
    var dLon = km / (111 * Math.max(0.2, Math.cos(st.origin.lat * Math.PI / 180)));
    var phone = isPhone();
    v.camera.flyTo({
      destination: root.Cesium.Rectangle.fromDegrees(
        st.origin.lon - dLon * (phone ? 1 : 1.2), st.origin.lat - dLat * (phone ? 2.2 : 1),
        st.origin.lon + dLon * (phone ? 1 : 2.4), st.origin.lat + dLat * (phone ? 1.2 : 1)),
      duration: 1.2
    });
  }

  function flyToHistory() {
    var v = viewer();
    var it = current();
    if (!v || !it || !root.Cesium) return;
    var pts = (it.history || []).filter(function (h) { return isFinite(h.lat) && isFinite(h.lon); });
    if (!pts.length) return;
    var w = 180, e = -180, so = 90, n = -90;
    pts.forEach(function (h) { w = Math.min(w, h.lon); e = Math.max(e, h.lon); so = Math.min(so, h.lat); n = Math.max(n, h.lat); });
    var padLon = Math.max(8, (e - w) * 0.15), padLat = Math.max(6, (n - so) * 0.2);
    var phone = isPhone();
    v.camera.flyTo({
      destination: root.Cesium.Rectangle.fromDegrees(
        Math.max(-180, w - padLon), Math.max(-80, so - padLat * (phone ? 3 : 1)),
        Math.min(180, e + padLon * (phone ? 1 : 2)), Math.min(85, n + padLat)),
      duration: 1.4
    });
  }

  function clearOrigin() {
    setPlaying(false);
    st.origin = null;
    st.stage = 0;
    removeEnts(st.zoneEnts);
    if (st.originEnt && st.source) { try { st.source.entities.remove(st.originEnt); } catch (e) {} st.originEnt = null; }
    requestRender();
  }

  function placeAt(lon, lat) {
    if (!current()) return false;
    st.origin = { lon: lon, lat: lat };
    st.stage = 0;
    st.growStart = performance.now();
    drawZones(true);
    flyToOrigin();
    st.hudClosed = false;
    renderHud();
    setPlaying(true);
    animateGrow();
    return true;
  }
  // Grow the zones once, then freeze them as constant shapes (cheap to render).
  function animateGrow() {
    var started = st.growStart;
    var end = started + GROW_MS;
    var tick = function () {
      if (st.growStart !== started) return;
      requestRender();
      if (performance.now() < end) { root.requestAnimationFrame(tick); return; }
      for (var i = 0; i < st.zoneEnts.length; i += 1) {
        var e = st.zoneEnts[i];
        if (e.ellipse && e._hz && e._hz.km) {
          e.ellipse.semiMajorAxis = e._hz.km * 1000;
          e.ellipse.semiMinorAxis = e._hz.km * 1000;
        }
        if (e.polyline) e.show = true;
      }
      requestRender();
    };
    root.requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------ stages
  function setStage(i) {
    var it = current();
    var n = it && it.stages ? it.stages.length : 0;
    if (!n) return;
    st.stage = Math.max(0, Math.min(n - 1, i));
    if (st.origin) {
      st.growStart = performance.now() - GROW_MS; // already grown
      drawZones(false);
    }
    renderHud();
  }
  function setPlaying(on) {
    st.playing = Boolean(on);
    clearInterval(st.timer);
    st.timer = 0;
    if (st.playing) {
      st.timer = setInterval(function () {
        var it = current();
        var n = it && it.stages ? it.stages.length : 0;
        if (!n || st.stage >= n - 1) { setPlaying(false); return; }
        setStage(st.stage + 1);
      }, STAGE_MS);
    }
    renderHud();
  }

  // ------------------------------------------------------------------ selection + activation
  function selectItem(id) {
    var mode = modeOf(id);
    if (!mode) return;
    st.sel[mode] = id;
    var entry = catalogEntry(id);
    if (entry) st.group[mode] = entry.group;
    hideCard();
    renderHud();
    return loadItem(id).then(function () {
      if (st.mode !== mode || st.sel[mode] !== id) return;
      setPlaying(false);
      st.stage = 0;
      if (st.origin) { st.growStart = performance.now(); drawZones(true); animateGrow(); }
      drawHistory();
      renderHud();
    }).catch(function () {
      st.error = "Could not load this item. Try again.";
      renderHud();
      st.error = "";
    });
  }

  function setActive(mode, on) {
    if (MODES.indexOf(mode) === -1) return;
    mount();
    if (on) {
      if (st.mode && st.mode !== mode) deactivate();
      // One simulator at a time: the Nuke Simulator also listens for globe taps.
      if (root.GsaMap && root.GsaMap.isOn && root.GsaMap.isOn("effects")) {
        try { root.GsaMap.setLayer("effects", false); } catch (e) {}
      }
      st.mode = mode;
      st.hudClosed = false;
      render();
      loadCatalog().then(function () {
        if (st.mode !== mode) return;
        var sel = st.sel[mode];
        if (!sel || !catalogEntry(sel)) {
          var first = itemsFor(mode, mode === "chembio" ? st.group.chembio : null)[0] || itemsFor(mode)[0];
          sel = first ? first.id : null;
        }
        render();
        if (sel) selectItem(sel);
      }).catch(function () { render(); });
    } else if (st.mode === mode) {
      deactivate();
      render();
    }
  }
  function deactivate() {
    clearOrigin();
    removeEnts(st.histEnts);
    hideCard();
    st.mode = null;
    requestRender();
  }
  function clearAll() { if (st.mode) { deactivate(); render(); } }
  function isOn(mode) { return mode ? st.mode === mode : Boolean(st.mode); }

  function ownsPick(position) {
    var v = viewer();
    if (!st.mode || !v || !position) return false;
    var picked = null;
    try { picked = v.scene.pick(position); } catch (e) { return false; }
    var ent = picked && (picked.id || (picked.primitive && picked.primitive.id));
    return Boolean(ent && ent._hz && st.source && st.source.entities.contains(ent));
  }

  // Called by cesium.js on a globe tap after other pins had their chance.
  function handleClick(position) {
    var v = viewer();
    if (!st.mode || !v || !position) return false;
    var it = current();
    if (!it) return false;
    var picked = null;
    try { picked = v.scene.pick(position); } catch (e) { picked = null; }
    var ent = picked && (picked.id || (picked.primitive && picked.primitive.id));
    if (ent && ent._hz) {
      if (ent._hz.type === "history") { openHistory(it, ent._hz.history); return true; }
      if (ent._hz.type === "about") { openAbout(it); return true; }
    }
    var cart = v.camera.pickEllipsoid(position, v.scene.globe.ellipsoid);
    if (!cart) return false;
    var carto = root.Cesium.Cartographic.fromCartesian(cart);
    var lon = root.Cesium.Math.toDegrees(carto.longitude);
    var lat = root.Cesium.Math.toDegrees(carto.latitude);
    if (st.origin) {
      var d = distKm(st.origin, { lon: lon, lat: lat });
      var zones = (it.zones || []).slice().sort(function (a, b) { return (a.r || 1) - (b.r || 1); });
      for (var i = 0; i < zones.length; i += 1) {
        if (d <= zoneKm(zones[i])) { openZone(it, zones[i]); return true; }
      }
    }
    hideCard();
    return placeAt(lon, lat);
  }

  function init(options) {
    ctx = options || ctx;
    mount();
    bindRail();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); bindRail(); render(); });
  else { mount(); bindRail(); }

  root.GsaHazardSim = {
    init: init,
    setActive: setActive,
    isOn: isOn,
    clearAll: clearAll,
    handleClick: handleClick,
    ownsPick: ownsPick,
    render: render,
    selectItem: selectItem,
    placeAt: placeAt,
    setStage: setStage,
    state: function () {
      return { mode: st.mode, selected: st.mode ? st.sel[st.mode] : null, origin: st.origin, stage: st.stage, playing: st.playing, loaded: Object.keys(st.items), catalog: Boolean(st.catalog), error: st.error, history: st.histEnts.length, zones: st.zoneEnts.length };
    }
  };
})(window);
