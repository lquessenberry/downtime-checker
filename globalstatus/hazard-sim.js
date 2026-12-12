/* Global Status · DISEASE SIMULATOR and CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR
 *
 * Public-education simulators. Pick an item, tap the globe to place an
 * illustrative case or incident, and the map draws generic, unitless response
 * zones (not to scale, not tied to any release size, weather or dose) plus the
 * item's historical outbreaks or incidents. A timeline of about 5 stages
 * (labels fit each item, e.g. Day 1 ... Month 6) animates the rings; tap a stage or use the arrows.
 * Everything is general public education. No doses, no casualty
 * modeling, no production or dissemination details.
 *
 * Data lives in /sims/catalog.json and /sims/items/<id>.json (see
 * sims/README.md). Adding an item is a data-only change: add its JSON file and
 * one catalog entry. Cards are plain text with a × close and no links.
 * Historical pandemics (disease-history.js) are playable presets with a Historical Event Info card.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  var MODES = ["disease", "chembio"];
  // Outer illustrative extent for an item's "timeline_extent". Never shown as a number.
  var EXTENT_KM = { local: 7, regional: 140 };
  var GROW_MS = 1500; // ring animation between steps
  var PLAY_MS = GROW_MS + 120; // wait until the ring animation finishes, then advance
  var MAX_DAYS = 365 * 5; // same contact-branching formula, played out to five years
  var HZ_UNITS = ["day", "week", "month", "year"];
  var POP_SOURCE = "Gridded Population of the World v4, 2015 · NASA SEDAC (CIESIN, Columbia University)";
  var LAND_SOURCE = "Natural Earth land, minor islands and lakes · Natural Earth";
  // People are looked up inside these shares of the area's reach, once per place.
  var AREA_SOURCES = [
    { title: "Gridded Population of the World, Version 4 (2015)", publisher: "NASA SEDAC (CIESIN, Columbia University)" },
    { title: "Land, minor islands and lakes", publisher: "Natural Earth" }
  ];
  var POP_RADII = [0.02, 0.04, 0.08, 0.15, 0.25, 0.4, 0.6, 0.8, 1];
  // Markers skip the depth test only when the camera is near, so far-side ones stay hidden behind the globe.
  var NEAR_NO_DEPTH = 1.2e6;
  var CATALOG_URL = "/sims/catalog.json?v=20261212dh1";
  var URLISH = /(https?:\/\/|www\.)\S*/gi;
  var ICONS = {
    disease: '<circle cx="12" cy="12" r="4.05"/><path d="M12 7.95V4.7M12 19.3v-3.25M7.95 12H4.7M19.3 12h-3.25M8.85 8.85 6.55 6.55M17.45 17.45 15.15 15.15M15.15 8.85 17.45 6.55M6.55 17.45 8.85 15.15"/><circle cx="12" cy="3.7" r="1.15"/><circle cx="12" cy="20.3" r="1.15"/><circle cx="3.7" cy="12" r="1.15"/><circle cx="20.3" cy="12" r="1.15"/><circle cx="6.05" cy="6.05" r="1.15"/><circle cx="17.95" cy="17.95" r="1.15"/><circle cx="17.95" cy="6.05" r="1.15"/><circle cx="6.05" cy="17.95" r="1.15"/>',
    chembio: '<path d="M5.3 9.2c0-3.2 2.95-5.55 6.7-5.55s6.7 2.35 6.7 5.55"/><circle cx="8.05" cy="11.15" r="2.9"/><circle cx="15.95" cy="11.15" r="2.9"/><path d="M5.35 11.4c.3 2.7 2.35 4.55 4.7 5.15"/><path d="M18.65 11.4c-.35 2.05-1.55 3.4-3.15 4.25"/><circle cx="18.05" cy="18.2" r="4.75"/><circle cx="18.05" cy="16.85" r="1.35"/><circle cx="16.88" cy="18.88" r="1.35"/><circle cx="19.22" cy="18.88" r="1.35"/><circle cx="18.05" cy="18.2" r="0.42" fill="currentColor" stroke="none"/>'
  };

  var ctx = null;
  var st = {
    pinOn: { origin: true, developed: true, declared: true, reported: true, suspected: true },
    pinEnts: [],
    nuke: { on: false, data: null, loading: null, ents: [], source: null, on_: {}, legendClosed: true },
    seq: "spread", // "person" (one patient's course, no effect on rings) or "spread" (drives the rings)
    pstep: 0,
    mode: null,
    catalog: null,
    catalogPromise: null,
    items: {},
    pending: {},
    sel: { disease: null, chembio: null },
    care: {}, // item id -> model care option (e.g. treated / untreated)
    runs: {}, // cached model runs
    spanDays: 14, // chosen timeline length for spreading items, in days
    spanText: "2 weeks",
    spanN: 2,
    spanUnit: "week",
    aim: null, // map tap waiting for Run simulation
    aimEnt: null,
    pop: null,
    popSeq: 0,
    landSeq: 0,
    land: null, // land-connected area and people for the current place (see requestLand)
    group: { disease: "disease", chembio: "chemical" },
    origin: null,
    step: 0,
    anim: null,
    showHistory: true,
    hudClosed: false,
    source: null,
    zoneEnts: [],
    histEnts: [],
    originEnt: null,
    hist: "custom", // historical pandemic from disease-history.js, or "custom"
    chist: "custom", // historical chemical attack id (chem-bio-history.js) or "custom"
    chistSeq: 0,
    chistDrop: null,
    chistSig: "",
    chistEnts: [],
    histSeq: 0,
    histDrop: null,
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
      '<div id="hz-chistpick" class="tn-hist-drop hz-chist-drop" hidden><p class="tn-label hz-label">Historical chemical attacks</p></div>' +
      '<div class="tn-hist hz-chist" id="hz-chist" hidden aria-live="polite"></div>' +
      '<div class="hz-histpick" id="hz-histpick" hidden><p class="tn-label hz-label">Historical pandemics</p><div id="hz-histdrop" class="tn-hist-drop hz-hist-drop"></div>' +
      '<div class="tn-hist hz-histinfo" id="hz-histinfo" hidden aria-live="polite"></div></div>' +
      '<p class="tn-label hz-label" id="hz-drop-title" hidden></p>' +
      '<div class="hz-drop-host" id="hz-drop-host"></div>' +
      '<p class="tn-label hz-label" id="hz-bio-title" hidden></p>' +
      '<div class="hz-drop-host" id="hz-bio-host" hidden></div>' +
      '<div class="hz-detail" id="hz-detail" hidden>' +
      '  <dl class="hz-facts" id="hz-facts"></dl>' +
      '  <div class="hz-actions">' +
      '    <button type="button" class="effects-go hz-btn" id="hz-about">About</button>' +
      '    <button type="button" class="effects-go hz-btn" id="hz-clear" disabled>Clear map</button>' +
      "  </div>" +
      '  <div class="sim-run" id="hz-run-row">' +
      '    <p class="hz-place" id="hz-place"></p>' +
      '    <button type="button" class="effects-go sim-go" id="hz-go" disabled>Run simulation</button></div>' +
      '  <div class="hz-stages" id="hz-stages" hidden>' +
      '    <div class="hz-seq" id="hz-seq" role="tablist" aria-label="Sequence">' +
      '      <button type="button" role="tab" class="hz-seg" data-hz-seq="person">Person</button>' +
      '      <button type="button" role="tab" class="hz-seg" data-hz-seq="spread">Spread</button></div>' +
      '    <div class="hz-stage-head"><span id="hz-stages-title"></span></div>' +
      '    <div id="hz-tl"></div>' +
      '    <div class="hz-care" id="hz-care" role="group" aria-label="Scenario" hidden></div>' +
      '    <div class="hz-counter" id="hz-counter" aria-live="polite" hidden></div>' +
      '    <div class="hz-stage-text" id="hz-stage-text" aria-live="polite"></div>' +
      '    <p class="hz-legend-note" id="hz-timeline-note"></p>' +
      "  </div>" +
      '  <div class="hz-legend" id="hz-legend"></div>' +
      '  <div class="hz-hist-row"><label class="hz-check"><input type="checkbox" id="hz-hist" checked> <span id="hz-hist-label">Show historical locations</span></label>' +
      '  <button type="button" class="hz-play" id="hz-hist-view">View all</button></div>' +
      '  <div class="hz-pins" id="hz-pins"></div>' +
      "</div>" +
      '<p class="hz-disc" id="hz-disc"></p>';
    if (anchor && anchor.nextSibling) host.insertBefore(hud, anchor.nextSibling);
    else host.appendChild(hud);

    var card = document.createElement("div");
    card.id = "hz-card";
    card.className = "hz-card";
    card.hidden = true;
    card.setAttribute("data-map-popup", "");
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

    $("hz-close").addEventListener("click", function () { st.hudClosed = true; st.runFold = false; renderHud(); });
    reopen.addEventListener("click", function () { st.hudClosed = false; st.runFold = false; renderHud(); });
    $("hz-card-close").addEventListener("click", hideCard);
    $("hz-about").addEventListener("click", function () { var it = current(); if (it) openAbout(it); });
    $("hz-clear").addEventListener("click", function () { leaveHist(); leaveChemHist(); clearOrigin(); renderHud(); });
    $("hz-go").addEventListener("click", function () {
      var ran = runAtAim();
      // Phones: fold the panel away on Run, but keep the spread picture on the map.
      if (ran && isPhone()) { st.hudClosed = true; st.runFold = true; renderHud(); }
    });
    function chooseAgent(id) {
      var h = $("hz-hud");
      if (h) h.scrollTop = 0;
      leaveHist();
      var ch = curChemHist();
      if (ch && ch.agent !== id) leaveChemHist();
      selectItem(id);
    }
    // Disease: one Disease picker. Chemical & Biological: separate Chemical agents and
    // Biological agents pickers (no tabs inside one picker), like the Nuke Simulator.
    st.drop = root.GsaSimUI.dropdown({
      host: $("hz-drop-host"),
      prefix: "hz",
      placeholder: "Choose",
      onChoose: chooseAgent
    });
    st.bioDrop = root.GsaSimUI.dropdown({
      host: $("hz-bio-host"),
      prefix: "hz-bio",
      placeholder: "Choose biological agent",
      label: "Biological agents",
      onChoose: chooseAgent
    });
    st.chistDrop = root.GsaSimUI.dropdown({
      prefix: "hz-chist", host: $("hz-chistpick"), placeholder: "Historical chemical attacks", label: "Historical chemical attacks",
      onChoose: function (id) { applyChemHist(id); }
    });
    st.histDrop = root.GsaSimUI.dropdown({
      prefix: "hz-pan", host: $("hz-histdrop"), placeholder: "Historical pandemics", label: "Historical pandemics",
      onChoose: function (id) { applyHist(id); }
    });
    st.player = root.GsaSimUI.player({
      baseMs: PLAY_MS,
      count: function () { var it = current(); return it && st.origin && st.seq !== "person" ? timeline(it).length : 0; },
      index: function () { return st.step; },
      seek: function (i, o) { setStep(i, { fromPlay: true, noFly: true, instant: o && o.instant }); },
      onChange: function () { renderHud(); }
    });
    st.tl = root.GsaSimUI.timeline($("hz-tl"), {
      onSpan: function (n, unit) {
        var r = root.GsaSimUI.clampLength(n, unit, MAX_DAYS, HZ_UNITS);
        if (r.days < 2) { r.note = "The shortest spread timeline is 2 days, so 2 days are shown."; }
        setSpan(Math.max(2, r.days), r.text, r);
        return r;
      },
      onPlay: function () { togglePlay(); },
      onReset: function () { stopPlay(); if (st.seq === "person") setPersonStep(0); else if (st.origin) setStep(0, { instant: true }); },
      onStep: function (d) { stopPlay(); stepBy(d); },
      onScrubStart: function () { if (st.player.playing) { stopPlay(); renderHud(); } },
      onSeek: function (i) {
        if (st.seq === "person") { setPersonStep(i); return; }
        if (st.origin) setStep(i, { instant: true, noFly: true });
      },
      onSpeed: function (x) { st.player.setSpeed(x); }
    }, { units: HZ_UNITS, n: 2, unit: "week" });
    $("hz-seq").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-seq]");
      if (b) setSeq(b.getAttribute("data-hz-seq"));
    });
    $("hz-hist").addEventListener("change", function (e) { st.showHistory = Boolean(e.target.checked); drawHistory(); });
    $("hz-pins").addEventListener("change", function (e) {
      var k = e.target && e.target.getAttribute("data-hz-pincat");
      if (!k) return;
      st.pinOn[k] = Boolean(e.target.checked);
      drawPins();
    });
    $("hz-hist-view").addEventListener("click", function () {
      if (!st.showHistory) { st.showHistory = true; drawHistory(); renderHud(); }
      flyToHistory();
    });
    $("hz-care").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-care]");
      var it = current();
      if (!b || !it) return;
      setCare(it, b.getAttribute("data-hz-care"));
    });
    $("hz-counter").addEventListener("click", function (e) {
      if (!e.target.closest("[data-hz-model]")) return;
      var it = current();
      if (it) openModel(it);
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
      // The Tornado Simulator (tornado-sim.js) has its own panel.
      if (mode === "tornado") {
        var tornadoNext = !(root.GsaTornadoSim && root.GsaTornadoSim.isOn());
        if (tornadoNext) registryOff();
        if (root.GsaTornadoSim) root.GsaTornadoSim.setActive(tornadoNext);
        return;
      }
      // Later simulators register with GsaSimRegistry. Built-in modes never do.
      var regHit = registered(mode);
      if (regHit) { setActive(mode, !(regHit.isOn && regHit.isOn())); return; }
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

  function selectionLabel() {
    var entry = (st.mode && st.sel[st.mode]) ? catalogEntry(st.sel[st.mode]) : null;
    var name = entry && entry.name;
    var sub = (entry && entry.class) || "";
    if (!name) {
      var it = current();
      if (it && it.name) name = it.name;
    }
    return name ? { name: name, sub: sub } : null;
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
    // Close lifts the red spread picture; reopening brings it back.
    // (A panel folded away by Run on a phone keeps the picture on the map.)
    var liftFx = Boolean(st.hudClosed) && !st.runFold;
    if (root.GsaDiseaseFx) root.GsaDiseaseFx.setHidden(liftFx);
    if (root.GsaChemBioFx) root.GsaChemBioFx.setHidden(liftFx);
    hud.classList.toggle("has-origin", Boolean(st.origin));
    hud.classList.toggle("has-aim", Boolean(st.aim));
    hud.classList.toggle("is-picked", Boolean(st.sel[st.mode]));
    if (reopen) {
      reopen.hidden = !st.hudClosed;
      reopen.innerHTML = svg(st.mode, "nuke-mark");
      reopen.setAttribute("aria-label", "Open " + ((st.catalog && st.catalog.modes[st.mode].title) || "simulator"));
    }
    var modeInfo = st.catalog && st.catalog.modes ? st.catalog.modes[st.mode] : null;
    $("hz-title").innerHTML = svg(st.mode, "nuke-mark") + " " + esc(modeInfo ? modeInfo.title : st.mode === "disease" ? "Global Disease Simulator" : "Chemical & Biological Weapons Simulator");
    $("hz-disc").textContent = disclaimer();
    if (st.error) {
      hud.classList.remove("is-picked");
      $("hz-lede").hidden = false;
      $("hz-lede").textContent = st.error;
      if (st.drop) st.drop.render({ items: [], groups: [], label: null, empty: st.error });
      if ($("hz-bio-host")) $("hz-bio-host").hidden = true;
      if ($("hz-bio-title")) $("hz-bio-title").hidden = true;
      $("hz-detail").hidden = true;
      return;
    }
    if (!st.catalog) {
      $("hz-lede").hidden = false;
      $("hz-lede").textContent = "Loading…";
      return;
    }
    $("hz-lede").textContent = modeInfo ? modeInfo.lede : "";
    var groups = (modeInfo && modeInfo.groups) || [];
    var g = st.group[st.mode];
    var picked = Boolean(st.sel[st.mode]);
    $("hz-lede").hidden = picked;
    var noun = st.mode === "disease" ? "disease" : "weapon";
    var split = groups.length >= 2;
    var selEntry = st.sel[st.mode] ? catalogEntry(st.sel[st.mode]) : null;
    var asItems = function (list) { return list.map(function (e) { return { id: e.id, name: e.name, sub: e.class || "" }; }); };
    var dropTitle = $("hz-drop-title"), bioTitle = $("hz-bio-title"), bioHost = $("hz-bio-host");
    if (dropTitle) {
      dropTitle.hidden = false;
      dropTitle.textContent = split ? (groups[0].label + " agents") : (st.mode === "disease" ? "Disease" : "Weapon");
    }
    if (bioTitle) { bioTitle.hidden = !split; bioTitle.textContent = split ? groups[1].label + " agents" : ""; }
    if (bioHost) bioHost.hidden = !split;
    if (st.drop) {
      var inA = !split || (selEntry && selEntry.group === groups[0].id);
      st.drop.render({
        placeholder: split ? "Choose " + groups[0].label.toLowerCase() + " agent" : "Choose " + noun,
        groups: [],
        group: null,
        items: asItems(itemsFor(st.mode, split ? groups[0].id : null)),
        selected: inA ? st.sel[st.mode] : null,
        label: inA ? selectionLabel() : null,
        empty: "Coming in a later phase."
      });
    }
    if (st.bioDrop && split) {
      var inB = selEntry && selEntry.group === groups[1].id;
      st.bioDrop.render({
        placeholder: "Choose " + groups[1].label.toLowerCase() + " agent",
        items: asItems(itemsFor(st.mode, groups[1].id)),
        selected: inB ? st.sel[st.mode] : null,
        label: inB ? selectionLabel() : null,
        empty: "Coming in a later phase."
      });
    }
    void g;
    paintHist();
    paintChemHist();
    var it = current();
    if (!it) {
      if (st.sel[st.mode]) return;
      $("hz-detail").hidden = true;
      return;
    }
    $("hz-detail").hidden = false;
    $("hz-facts").innerHTML = (it.facts || []).map(function (f) {
      return "<div><dt>" + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>";
    }).join("");
    $("hz-about").textContent = "About " + plain(it.name);
    $("hz-clear").disabled = !st.origin && !st.aim;
    var noun2 = st.mode === "disease" ? "case" : "incident";
    var aimAt = st.aim || st.origin;
    $("hz-place").textContent = st.aim
      ? (st.aim.land === false
        ? "Location: " + root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) + " is on water. Pick a spot on land."
        : st.aim.land == null
          ? "Location: " + root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) + ". Checking for land…"
          : "Location: " + root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) + ". Press Run simulation to start here.")
      : st.origin
        ? "Location: " + root.GsaSimUI.placeText(st.origin.lon, st.origin.lat) + ". Tap a zone or a historical marker for details. Tap outside the zones to pick a new place, then press Run simulation again."
        : (isPhone() ? "Tap" : "Click") + " the globe to choose where the illustrative " + noun2 + " starts, then press Run simulation.";
    $("hz-go").disabled = !st.aim || st.aim.land !== true;
    $("hz-go").textContent = st.origin && st.aim ? "Run simulation here" : "Run simulation";
    $("hz-hist-label").textContent = "Show " + plain(it.history_title || "historical locations").toLowerCase() + " (" + (it.history || []).length + ")";
    $("hz-hist").checked = st.showHistory;
    $("hz-pins").innerHTML = pinsLegendHtml(it);
    $("hz-legend").innerHTML = '<p class="hz-legend-title">' + esc(it.zones_title || "Illustrative zones") + "</p>" +
      (it.zones || []).map(function (z, i) {
        var gone = st.origin && !(kmOf(it, z) > 0);
        return '<button type="button" class="hz-zone' + (gone ? " is-gone" : "") + '" data-hz-zone="' + attr(z.id) + '">' +
          '<span class="hz-swatch" style="background:' + attr(z.color) + '"></span>' + esc(zoneLabel(it, z)) +
          (gone ? ' <em>(cleared)</em>' : "") +
          (st.origin && cohortOf(it, z) ? '<span class="hz-cohort">' + esc(cohortText(cohortOf(it, z))) + "</span>" : "") + "</button>";
      }).join("") +
      '<p class="hz-legend-note">' + esc(it.zones_note || "Not to scale.") + "</p>";
    var steps = timeline(it);
    var pSteps = personSteps(it);
    var person = st.seq === "person" && pSteps.length > 0;
    $("hz-stages").hidden = !steps.length && !pSteps.length;
    $("hz-stages").classList.toggle("is-person", person);
    Array.prototype.forEach.call(document.querySelectorAll("[data-hz-seq]"), function (btn) {
      var on = btn.getAttribute("data-hz-seq") === (person ? "person" : "spread");
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      if (btn.getAttribute("data-hz-seq") === "person") btn.disabled = !pSteps.length;
    });
    if (person) {
      var pi = Math.max(0, Math.min(pSteps.length - 1, st.pstep));
      $("hz-stages-title").textContent = plain(it.stages_title || "One person's course");
      if (st.tl) st.tl.update({
        count: pSteps.length, index: pi, enabled: true, canPlay: false, spanShown: false,
        readout: "Step " + (pi + 1) + " of " + pSteps.length + " · " + plain(pSteps[pi].label), speed: st.player.speed
      });
      var ps = pSteps[pi];
      $("hz-stage-text").innerHTML = '<p class="hz-when">' + esc(ps.label) + (ps.when ? " · " + esc(ps.when) : "") + "</p><p>" + esc(ps.text) + "</p>";
      $("hz-care").hidden = true;
      $("hz-counter").hidden = true;
      $("hz-timeline-note").textContent = "One patient's course, for general public-health education only. It does not change the rings; switch to Spread for the map.";
      return;
    }
    $("hz-stages-title").textContent = plain(it.timeline_title || "Over time");
    if (st.tl) {
      var spreading = spreads(it);
      var noModel = it.model && it.model.type === "none";
      st.tl.update({
        count: steps.length,
        index: st.step,
        enabled: Boolean(st.origin),
        playing: st.player.playing,
        canPlay: steps.length > 1,
        spanShown: true,
        pickersShown: spreading,
        spanEnabled: spreading,
        spanN: st.spanN,
        spanUnit: st.spanUnit,
        hint: spreading
          ? (st.origin ? "Pick a number and a unit. The step size is chosen for you. Longest is 5 years." : "Choose a place on land, press Run simulation, then press Play.")
          : (noModel ? plain(it.model.label || "No spread is modeled") + ". The stages below follow the research." : "This item has fixed stages."),
        readout: st.origin ? stepReadout(it) : "Run the simulation to start the timeline.",
        speed: st.player.speed
      });
    }
    var s = st.origin ? steps[st.step] : null;
    $("hz-stage-text").innerHTML = s
      ? '<p class="hz-when">' + esc(stepWhen(it, s)) + "</p><p>" + esc(s.caption) + "</p>" +
        (s.cohorts && it.model && it.model.cohorts
          ? '<p class="hz-cohort-note">' + esc(it.model.cohorts.note) + "</p><p class=\"hz-treat-note\">" + esc(it.model.cohorts.treatment_note) + "</p>"
          : "")
      : '<p class="hz-muted">Tap the map to choose a place, then press Run simulation. The rings start at ' + esc(steps[0] ? stepWhen(it, steps[0]) : "Day 1") + ".</p>";
    var cares = it.model && it.model.care ? Object.keys(it.model.care) : [];
    $("hz-care").hidden = cares.length < 2;
    $("hz-care").innerHTML = cares.map(function (k) {
      var on = k === careKey(it);
      return '<button type="button" class="hz-tab' + (on ? " on" : "") + '" data-hz-care="' + attr(k) + '" aria-pressed="' + on + '">' + esc(it.model.care[k].label || k) + "</button>";
    }).join("");
    var cnt = $("hz-counter");
    if (spreads(it)) {
      var c = st.origin ? counterAt(it) : counterAt(it, 0);
      cnt.hidden = false;
      cnt.innerHTML =
        '<div class="hz-counter-row"><span><em>Deaths</em><strong>' + esc(c ? c.deaths : "0") + "</strong></span>" +
        "<span><em>Infections</em><strong>" + esc(c ? c.infections : "1") + "</strong></span>" +
        (c && c.spread ? "<span><em>New this step</em><strong>" + esc(c.spread) + "</strong></span>" : "") + "</div>" +
        (c && c.cfr != null ? '<p class="hz-counter-label">Fatality ' + Math.round(c.cfr * 100) + "% · spread rate C " + (Math.round(c.C0 * 100) / 100) + "</p>" : "") +
        '<p class="hz-counter-label">' + esc(popNote(it)) + (st.origin ? " · " + esc(stepWhen(it, stepOf(it))) + " · " : "") + esc(it.model.label || "Illustrative estimate from a simple spread model, not a prediction") + "</p>" +
        '<button type="button" class="hz-linkbtn" data-hz-model>How this estimate works</button>';
    } else if (isChem(it)) {
      var cc = st.origin ? chemCount(it) : null;
      var crt = chemRate(it);
      var rate0 = areaDeathRate(it);
      var dTxt = cc ? chemDeaths(cc) : "";
      cnt.hidden = false;
      cnt.innerHTML =
        '<div class="hz-counter-row"><span><em>Deaths</em><strong>' + esc(cc && cc.wait ? "…" : (dTxt || "—")) + "</strong></span>" +
        "<span><em>People affected</em><strong>" + esc(cc && !cc.wait ? plainCount(cc.affected) : "—") + "</strong></span>" +
        "<span><em>Death rate</em><strong>" + esc(crt ? rateShort(crt.rate) + (crt.classEst ? " (class)" : "") : rateShort(rate0)) + "</strong></span></div>" +
        (cc && cc.rows ? '<p class="hz-counter-label">' + cc.rows.map(function (rw) {
          return esc(rw.label) + ": " + esc(plainCount(rw.affected)) + " affected" + (cc.cr ? ", " + esc(deathsText(cc, rw.lo, rw.hi, cc.under)) + deathWord(deathsText(cc, rw.lo, rw.hi, cc.under)) : "");
        }).join(" · ") + "</p>" : "") +
        '<p class="hz-counter-label">' + esc(crt ? crt.rate.text : (rate0 ? rate0.text : "This file does not store a death rate.")) + "</p>" +
        '<p class="hz-counter-label">' + esc(chemNote(it, cc, crt)) + "</p>" +
        '<button type="button" class="hz-linkbtn" data-hz-model>How this death count works</button>';
    } else if (it.model && it.model.type === "none") {
      var rate = areaDeathRate(it);
      var deaths = areaDeaths(it, rate);
      var inside = areaInside(it);
      cnt.hidden = false;
      cnt.innerHTML =
        '<div class="hz-counter-row">' + (it.mode === "chembio" ? "" : "<span><em>Deaths</em><strong>" + esc(deaths || "—") + "</strong></span>") +
        "<span><em>Death rate</em><strong>" + esc(rateShort(rate)) + "</strong></span>" +
        "<span><em>In this area</em><strong>" + esc(inside || "—") + "</strong></span></div>" +
        '<p class="hz-counter-label">Death rate: ' + esc(rate ? rate.text : "This file does not store a death rate.") + "</p>" +
        '<p class="hz-counter-label">' + esc(areaDeathNote(it, rate)) + "</p>" +
        '<button type="button" class="hz-linkbtn" data-hz-model>How this death rate works</button>';
    } else {
      cnt.hidden = true;
      cnt.innerHTML = "";
    }
    $("hz-timeline-note").textContent = plain(it.timeline_note || "Illustrative, not to scale.");
  }

  // ------------------------------------------------------------------ cards (scroll, ×, no links)
  function hideHud() {
    if (root.GsaTornadoSim && root.GsaTornadoSim.hideHud) root.GsaTornadoSim.hideHud();
    var R = simRegistry();
    if (R && R.hideAll) { try { R.hideAll(); } catch (e) {} }
    if (!st.mode) return;
    st.hudClosed = true;
    st.runFold = false;
    renderHud();
  }
  function showCard(title, color, html, discText) {
    var card = $("hz-card");
    if (!card) return;
    hideHud();
    if (root.GsaEffectsRadius && root.GsaEffectsRadius.hideHud) {
      try { root.GsaEffectsRadius.hideHud(); } catch (e) {}
    }
    $("hz-card-title").textContent = plain(title);
    $("hz-card-swatch").style.background = color || "#94a3b8";
    $("hz-card-body").innerHTML = html + '<p class="hz-disc">' + esc(discText == null ? disclaimer() : discText) + "</p>";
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
      (it.details ? "<h3>Background</h3><p>" + esc(it.details) + "</p>" : "") +
      "<h3>How it affects people</h3><p>" + esc(it.affects) + "</p>" +
      listHtml("Signs and symptoms", it.symptoms) +
      listHtml(it.stages_title || "How it unfolds", (it.stages || []).map(function (s) { return s.label + " (" + s.when + "): " + s.text; })) +
      listHtml(chem ? "How people are exposed" : "How it spreads", it.transmission) +
      listHtml("Treatment", it.treatment) +
      (it.model && it.model.type === "contact-branching"
        ? "<h3>Spread estimate</h3><p>" + esc(it.model.formula) + " " + esc(it.model.label) + ".</p>"
        : it.model && it.model.type === "none" ? "<h3>Spread</h3><p>" + esc(it.model.label) + ". " + esc(it.model.note) + "</p>" : "") +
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
      (st.origin ? '<p class="hz-place-line">' + esc(stepOf(it).label) + " · " + esc(stepOf(it).caption) + "</p>" : "") +
      (stagesHere.length ? listHtml("Stages shown in this zone", stagesHere.map(function (s) { return s.label + " (" + s.when + ")"; })) : "") +
      listHtml("Protect yourself", (it.protective || []).slice(0, 4)) +
      '<p class="hz-note">' + esc(it.zones_note || "Illustrative zone, not to scale.") + "</p>";
    showCard(zoneLabel(it, z), z.color, html);
  }
  function openModel(it) {
    var m = it.model || {};
    var html;
    if (m.type === "contact-branching") {
      var rows = Object.keys(m.care || {}).map(function (k) {
        var c = m.care[k];
        var iv = c.intervention;
        return c.label + ": case-fatality rate " + Math.round(c.cfr * 100) + "%" +
          (iv ? "; C drops " + Math.round(iv.daily_reduction * 100) + "% a day after day " + iv.start_day + " (down to " + Math.round(iv.floor * 100) + "% of its start)" : "; no control measures") +
          ". " + (c.note || "");
      });
      html =
        '<p class="hz-card-kicker">' + esc(it.name) + " · " + esc(m.label) + "</p>" +
        "<h3>Formula</h3><p>" + esc(m.formula) + "</p>" +
        "<h3>Numbers used</h3><ul>" +
        "<li>contacts_per_day = " + esc(m.contacts_per_day) + ", p = " + esc(m.p) + ", so C = " + esc((m.contacts_per_day * m.p).toFixed(3)) + "</li>" +
        "<li>N = the people who live on land connected to the chosen place, within " + esc(extentKm(it)) + " km, from the population layer" +
        (landPopReady(it) ? " (about " + esc(Math.round(landPopReady(it).total).toLocaleString("en-US")) + " here)" : "") + ". Starting with " + esc(m.seed_cases || 1) + " case.</li>" +
        "<li>Infections each step = the formula above with that N. Deaths = cumulative infections × case-fatality rate</li></ul>" +
        "<h3>Area on the map</h3><p>The colored area grows over land only. It starts at the case and takes in the nearest land connected to it, over land, until it holds as many people as the infections so far. It does not cross water or jump to other islands, and travel by air or sea is not modeled. Inner zones are the stored shares of that distance. People in each band around the place are spread evenly over its land. Where no one lives (for example open ocean or ice), no infections or deaths are counted.</p>" +
        (m.rings && m.rings.note ? "<p>If the population is not known here, the size falls back to the file rule: " + esc(m.rings.note) + "</p>" : "") +
        (m.cohorts ? "<h3>Ring labels</h3><p>" + esc(m.cohorts.note) + "</p><p>" + esc(m.cohorts.treatment_note) + "</p>" : "") +
        listHtml("Care options", rows) +
        listHtml("Assumptions", m.assumptions) +
        sourcesHtml({ sources: (m.sources || []).concat(AREA_SOURCES) });
    } else if (isChem(it)) {
      var crt = chemRate(it);
      var cc = st.origin ? chemCount(it) : null;
      var kindLabel = AFFECTED_SHARE[chemKind(it)];
      var sh = kindLabel.shares.map(function (x) { return (x * 100 >= 0.1 ? Math.round(x * 1000) / 10 : Number((x * 100).toPrecision(1))) + "%"; });
      var zl = (it.zones || []).map(function (z) { return z.label; });
      html = '<p class="hz-card-kicker">' + esc(it.name) + "</p><p><strong>" + esc(m.label || "Does not spread person to person (C = 0)") + "</strong></p>" +
        "<h3>Death count</h3><p>" +
        (crt ? "Deaths = people in each zone × share affected × death rate, added over the zones. The zones are the stored rings for the hour you picked; a ring that shrinks later does not take deaths back."
             : (it.no_count || "No death rate is published for this one, so no count is shown.")) + "</p>" +
        "<h3>People</h3><p>People come from the same population layer and land lookup the disease simulator uses: the people who live on land connected to the chosen place" +
        (landPopReady(it) ? " (about " + esc(Math.round(landPopReady(it).total).toLocaleString("en-US")) + " within " + esc(extentKm(it)) + " km here)" : "") + ", counted in each zone ring over land.</p>" +
        "<h3>Share affected</h3><p>An illustrative share of the people in each zone, for a " + esc(kindLabel.label) + ": " +
        sh.map(function (x, k) { return esc(x) + " in " + esc(zl[k] || "zone " + (k + 1)); }).join(", ") +
        ". It falls with distance. It is a coarse class assumption, not measured for this agent, and not a prediction. It is set so totals stay near real incidents: Graniteville 2005 (597 people sought care, 9 died), the 2001 anthrax letters (11 inhalation cases, 5 died) and Hendra virus (7 cases ever, 4 died).</p>" +
        "<h3>Death rate</h3><p>" + esc(crt ? crt.rate.text : (areaDeathRate(it) ? areaDeathRate(it).text : "This file does not store a death rate.")) + "</p>" +
        (cc && cc.rows ? "<h3>This hour</h3><ul>" + cc.rows.map(function (rw) {
          return "<li>" + esc(rw.label) + ": about " + esc(Math.round(rw.people).toLocaleString("en-US")) + " people, " + esc(plainCount(rw.affected)) + " affected" + (cc.cr ? ", " + esc(deathsText(cc, rw.lo, rw.hi, cc.under)) + deathWord(deathsText(cc, rw.lo, rw.hi, cc.under)) : "") + "</li>";
        }).join("") + "</ul>" : "") +
        "<p>" + esc(m.note || "") + " Illustrative, not to scale.</p>" +
        sourcesHtml({ sources: CHEM_SOURCES.concat(AREA_SOURCES) });
    } else {
      var rate = areaDeathRate(it);
      html = '<p class="hz-card-kicker">' + esc(it.name) + "</p><p><strong>" + esc(m.label || "Does not spread person to person (C = 0)") + "</strong></p>" +
        "<h3>Death rate</h3><p>" + esc(rate ? rate.text : "This file does not store a death rate.") + "</p>" +
        "<h3>Blast area</h3><p>The death figure uses the people inside the smallest ring, the release area. It does not run a week, month, or year spread. " +
        (it.mode === "chembio"
          ? "The rate is the published share of affected people who died. It is not multiplied by the people in the area, because no release size is modeled."
          : rate && rate.kind !== "words"
            ? "Deaths are that headcount times the percent stored in this file."
            : "Where the file does not give one percent for everyone in that ring, the people count is not turned into deaths.") +
        "</p><p>" + esc(m.note || "") + "</p>";
    }
    showCard(m.type === "contact-branching" ? "How this estimate works" : "How this death rate works", it.color, html);
  }
  function setCare(it, key) {
    if (!it.model || !it.model.care || !it.model.care[key]) return;
    st.care[it.id] = key;
    var n = timeline(it).length;
    if (st.step > n - 1) st.step = n - 1;
    if (st.origin) { drawZones(null); flyToStep(); }
    renderHud();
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
  // ---- timeline helpers (data: item.timeline[] with zones { id: 0-1 fraction })
  function fullTimeline(it) { return it && Array.isArray(it.timeline) ? it.timeline : []; }
  // About 5 stages per item, each labeled for that item's real course (Day 1 ... Month 6).
  function dayLabel(d) {
    if (d > 1 && d % 365 === 0) return "Year " + (d / 365);
    if (d >= 30 && d % 30 === 0) return "Month " + (d / 30);
    if (d >= 7 && d % 7 === 0) return "Week " + (d / 7);
    return "Day " + d;
  }
  function dayStep(d, span) {
    return {
      id: "day-" + d,
      label: dayLabel(d),
      day: d,
      caption: "Day " + d + " of " + span + ". The rings use the stored spread model. Counts use the people in this area.",
    };
  }
  // Typed length -> frames. The step size is chosen from the length (day, week or
  // month) so a long span stays a sensible number of frames. Same model per frame.
  function daySteps(it) {
    if (!spreads(it) || !(st.spanDays > 0)) return null;
    var span = Math.max(1, Math.min(MAX_DAYS, Math.round(st.spanDays)));
    var step = root.GsaSimUI ? root.GsaSimUI.autoStep(span).days : 1;
    var list = [];
    if (step === 1) {
      for (var d1 = 1; d1 <= span; d1 += 1) list.push(dayStep(d1, span));
      return list;
    }
    for (var d = step; d < span; d += step) list.push(dayStep(d, span));
    list.push(dayStep(span, span));
    return list;
  }
  function stepReadout(it) {
    var steps = timeline(it);
    var s = steps[st.step];
    if (!s) return "";
    if (spreads(it) && String(s.id || "").indexOf("day-") === 0) {
      var span = Math.round(st.spanDays);
      var a = root.GsaSimUI.autoStep(span);
      if (a.days === 1) return "Day " + s.day + " of " + span;
      return a.unit + " " + Math.ceil(s.day / a.days) + " of " + Math.ceil(span / a.days) + " · day " + s.day;
    }
    return "Stage " + (st.step + 1) + " of " + steps.length + " · " + plain(stepWhen(it, s));
  }
  function timeline(it) {
    var days = daySteps(it);
    if (days) return days;
    var t = fullTimeline(it);
    if (t.length) return t;
    var z = {};
    ((it && it.zones) || []).forEach(function (x) { z[x.id] = Number(x.r) || 1; });
    return [{ id: "day1", label: "Day 1", zones: z, caption: "" }];
  }
  function timelineUnit(it) {
    var u = String((it && it.timeline_unit) || "day").toLowerCase().replace(/s$/, "");
    return (u === "minute" || u === "hour") ? u : "day";
  }
  function stepWhen(it, step) {
    if (!step) return "";
    var unit = timelineUnit(it);
    var n = Number(step.day);
    if (unit === "minute" && isFinite(n)) {
      var phrase = n <= 0 ? "At release" : (Math.round(n) === 1 ? "1 minute after release" : Math.round(n) + " minutes after release");
      return (step.label || "") + " · " + phrase;
    }
    if (unit === "hour" && isFinite(n)) {
      var phrase = n <= 0 ? "At release" : (Math.round(n) === 1 ? "1 hour after release" : Math.round(n) + " hours after release");
      return (step.label || "") + " · " + phrase;
    }
    return step.label || "";
  }
  function stepDayIndex(it, step) {
    var n = Number(step && step.day) || 0;
    if (timelineUnit(it) !== "day") return 0;
    return Math.max(0, Math.min(MAX_DAYS, Math.floor(n)));
  }
  function stepOf(it, i) { var t = timeline(it); return t[Math.max(0, Math.min(t.length - 1, i == null ? st.step : i))]; }
  function extentKm(it) { return EXTENT_KM[(it && it.timeline_extent) || (st.mode === "disease" ? "regional" : "local")] || 7; }
  // Spreading items: ring radius comes from the spread model. Radius ~ log(1 + cumulative
  // infections), normalized across this scenario's stages (largest stage = 1), times the
  // zone's share. Non-spreading items (C = 0) use the stored per-stage fractions.
  function ringFrac(it, i) {
    var r = it.model && it.model.rings;
    if (!r || !spreads(it)) return null;
    // With people known for this place, the outer ring is the land-connected area
    // around the case that holds as many people as the infections so far.
    var L = landPopReady(it);
    if (L) {
      var run = runModel(it);
      var step = stepOf(it, i);
      var inf = run ? run.cum[Math.max(0, Math.min(run.cum.length - 1, stepDayIndex(it, step)))] : 0;
      var km = radiusForPeople(L, inf);
      return Math.max(0.03, km) / extentKm(it);
    }
    var t = timeline(it);
    var inf = t.map(function (s, k) { return infectionsAt(it, k); });
    var top = Math.log(1 + Math.max.apply(null, inf.concat([1])));
    var k = Math.max(0, Math.min(t.length - 1, i == null ? st.step : i));
    return Math.max(Number(r.floor) || 0.04, Math.log(1 + inf[k]) / top);
  }
  function infectionsAt(it, i) {
    var step = stepOf(it, i);
    var est = step && step.estimate && step.estimate[careKey(it)];
    if (est) return Number(est.infections) || 0;
    var run = runModel(it);
    return run ? run.cum[stepDayIndex(it, step)] : 0;
  }
  // Spread view: each ring is a cohort infected at a different time (center = earliest).
  // stage.cohorts maps zone id -> person step id; the person step holds untreated timing.
  function cohortOf(it, z, i) {
    if (!spreads(it) || !it.model.cohorts) return null;
    var step = stepOf(it, i);
    var pid = step && step.cohorts && step.cohorts[z.id];
    if (!pid) return null;
    var ps = personSteps(it).filter(function (x) { return x.id === pid; })[0];
    return ps ? { label: ps.label, remaining: ps.untreated_remaining || "" } : null;
  }
  function cohortText(c) {
    return c ? plain(c.label) + (c.remaining ? " · " + plain(c.remaining) + " to outcome if untreated" : "") : "";
  }
  function fracOf(it, z, i) {
    var rf = ringFrac(it, i);
    if (rf != null) return Math.max(0, Math.min(1, rf * (Number(z.share) || 1)));
    var step = stepOf(it, i);
    var f = step && step.zones && step.zones[z.id] != null ? Number(step.zones[z.id]) : Number(z.r) || 0;
    return Math.max(0, Math.min(1, f || 0));
  }
  function kmOf(it, z, i) { return extentKm(it) * fracOf(it, z, i); }
  function zoneLabel(it, z, i) {
    var step = stepOf(it, i);
    return (step && step.labels && step.labels[z.id]) || z.label;
  }
  function maxOuterKm(it) {
    var big = 0;
    timeline(it).forEach(function (s, k) { big = Math.max(big, outerKm(it, k)); });
    return big || outerKm(it, st.step);
  }
  function outerKm(it, i) {
    var m = 0;
    (it.zones || []).forEach(function (z) { m = Math.max(m, kmOf(it, z, i)); });
    return m || extentKm(it) * 0.1;
  }
  // ---- spread model (data: item.model). Contact spread formula from Will's reference:
  // new infections on day d = C^d with C = contacts_per_day x p. Bounded: control measures
  // lower C over time, and new infections are scaled by the share still susceptible (S/N).
  function careKey(it) {
    var m = it && it.model;
    if (!m || !m.care) return null;
    var k = st.care[it.id] || m.default_care;
    return m.care[k] ? k : Object.keys(m.care)[0];
  }
  function careOpt(it) { var k = careKey(it); return k ? it.model.care[k] : null; }
  function spreads(it) { return Boolean(it && it.model && it.model.type === "contact-branching" && careOpt(it)); }
  function communitySize(it) {
    var L = landPopReady(it);
    if (L) return Math.max(1, L.total);
    var p = st.pop;
    if (p && p.n > 0 && p.id === it.id) return p.n;
    return Math.max(1, Number(it.model && it.model.population) || 1);
  }
  function runModel(it, opts) {
    if (!spreads(it)) return null;
    var N = opts && opts.n > 0 ? opts.n : communitySize(it);
    var seed = opts && opts.seed > 0 ? opts.seed : Math.max(1, Number(it.model.seed_cases) || 1);
    var key = it.id + ":" + careKey(it) + ":" + N + ":" + seed;
    if (st.runs[key]) return st.runs[key];
    var m = it.model;
    var c = careOpt(it);
    var C0 = Number(m.contacts_per_day) * Number(m.p);
    var iv = c.intervention || null;
    var base = seed;
    var cum = base;
    var out = [cum];
    for (var d = 1; d <= MAX_DAYS; d += 1) {
      var C = C0;
      if (iv && d > iv.start_day) C = C0 * Math.max(iv.floor, Math.pow(1 - iv.daily_reduction, d - iv.start_day));
      base *= C;
      cum = Math.min(N, cum + base * Math.max(0, N - cum) / N);
      out.push(cum);
    }
    st.runs[key] = { C0: C0, N: N, seed: seed, cum: out, cfr: Number(c.cfr) };
    return st.runs[key];
  }
  function approx(n) {
    if (!(n > 0)) return "0";
    if (n < 10) return String(Math.round(n));
    var p = Math.pow(10, Math.floor(Math.log(n) / Math.LN10) - 1);
    return "~" + (Math.round(n / p) * p).toLocaleString("en-US");
  }
  // A fatality applied to a handful of infections can be a fraction of a person.
  // Rounding that to 0 made the rate look unused.
  function deathCount(n) {
    if (!(n > 0)) return "0";
    if (n < 0.5) return "under 1";
    return approx(n);
  }
  function counterAt(it, i) {
    var step = stepOf(it, i);
    if (!step || !spreads(it)) return null;
    // Saved stages keep the counts stored with the file. A chosen span uses the
    // same formula with the people looked up for this place.
    var synthetic = String(step.id || "").indexOf("day-") === 0;
    var est = !synthetic && step.estimate && step.estimate[careKey(it)];
    if (est) {
      // The file counts are for its illustrative community. Scale them to the
      // people the global population layer found in this area.
      var fileN = Math.max(1, Number(it.model && it.model.population) || 1);
      var localN = communitySize(it);
      var scale = localN / fileN;
      var inf = Math.min(localN, Math.max(0, Number(est.infections) || 0) * scale);
      var care = careOpt(it);
      var cfr = care ? Number(care.cfr) : NaN;
      var deaths = isFinite(cfr) ? Math.min(inf, inf * cfr) : Math.min(inf, Math.max(0, Number(est.deaths) || 0) * scale);
      return { infections: approx(inf), deaths: deathCount(deaths), spread: "", cfr: null, C0: null };
    }
    // Counts come only from the people who live on the land connected to the case
    // (population layer). The file's starting cases are planted among them.
    var L = landPopReady(it);
    var care0 = careOpt(it);
    var c0 = Number(it.model.contacts_per_day) * Number(it.model.p);
    if (!L) {
      var why = landPopWhy(it);
      return { infections: why.busy ? "…" : "—", deaths: why.busy ? "…" : "—", spread: "", cfr: care0 ? Number(care0.cfr) : null, C0: c0, none: !why.busy };
    }
    var r = runModel(it);
    if (!r) return null;
    var t = timeline(it);
    var k = Math.max(0, Math.min(t.length - 1, i == null ? st.step : i));
    var day = Math.max(0, Math.min(r.cum.length - 1, stepDayIndex(it, step)));
    var inf = r.cum[day];
    var prevDay = k > 0 ? Math.max(0, Math.min(r.cum.length - 1, stepDayIndex(it, t[k - 1]))) : 0;
    var prev = k > 0 ? r.cum[prevDay] : 0;
    var km = radiusForPeople(L, inf);
    return {
      infections: approx(inf),
      deaths: deathCount(inf * r.cfr),
      spread: approx(Math.max(0, inf - prev)),
      cfr: r.cfr,
      C0: r.C0,
      ringKm: km,
      ringPeople: landPeople(L, km),
      total: L.total
    };
  }
  function counterLine(it, i) {
    if (spreads(it)) {
      var c = counterAt(it, i);
      if (c && c.none) return "No population estimate here, so no infections or deaths are counted";
      return c ? c.deaths + (c.deaths === "1" || c.deaths === "under 1" ? " death · " : " deaths · ") + c.infections + (c.infections === "1" ? " infection" : " infections") : "";
    }
    if (isChem(it)) {
      var cc = chemCount(it, i);
      if (cc.wait) return cc.wait.busy ? "Counting people in the release area…" : cc.wait.text;
      var dt = chemDeaths(cc);
      if (dt) return dt + deathWord(dt) + " · " + plainCount(cc.affected) + personWord(plainCount(cc.affected));
      var r0 = areaDeathRate(it);
      if (it.no_count && r0 && r0.kind !== "words") return "Death rate " + rateShort(r0) + " · no count (see note)";
      return "No published rate, so no count" + (r0 && r0.label && r0.label.indexOf("%") < 0 ? " · " + r0.label.toLowerCase() : "");
    }
    if (it && it.model && it.model.type === "none") {
      var rate = areaDeathRate(it);
      var deaths = areaDeaths(it, rate);
      if (deaths) return deaths + (deaths === "fewer than 1" || deaths === "about 1" ? " death" : " deaths") + " in the release area";
      if (rate && rate.kind === "words" && rate.label) return "Death rate: " + rateShort(rate) + (rate.label.indexOf("%") >= 0 ? "" : " · no single % published");
      if (rate) return "Death rate " + rateShort(rate) + (it.mode === "chembio" ? " among people affected" : " in the release area");
      return "No death rate stored for this release area";
    }
    return "";
  }

  function wrapText(t, n) {
    var out = [], line = "";
    plain(t).split(" ").forEach(function (w) {
      if (line && (line + " " + w).length > n) { out.push(line); line = w; } else line = line ? line + " " + w : w;
    });
    if (line) out.push(line);
    return out.join("\n");
  }
  // Text under the rings: stage label, count, notes. Phones wrap long lines.
  function stepTagText(it, i) {
    var step = stepOf(it, i);
    var lines = [plain(stepWhen(it, step)).toUpperCase()];
    if (counterLine(it, i)) lines.push(counterLine(it, i));
    if (spreads(it)) {
      var L = landPopReady(it);
      if (L) lines.push("Of about " + Math.round(L.total).toLocaleString("en-US") + " people on connected land · 2015");
      lines.push("Illustrative estimate, not a prediction");
    } else if (isChem(it)) {
      lines.push("Illustrative estimate, not a prediction");
    } else if (it.model && it.model.type === "none") {
      lines.push("Blast area only");
    }
    var coh = spreads(it) && it.model.cohorts && step.cohorts ? it.model.cohorts : null;
    if (coh && coh.treatment_note) lines.push(plain(isPhone() && coh.treatment_short ? coh.treatment_short : coh.treatment_note));
    lines.push("Illustrative, not to scale" + (coh && isPhone() ? " · *untreated" : ""));
    var n = isPhone() ? 44 : 90;
    return lines.map(function (l) { return wrapText(l, n); }).join("\n");
  }
  function offsetSouth(lon, lat, km) {
    return root.Cesium.Cartesian3.fromDegrees(lon, lat - (km / 111.2), 0);
  }
  function circle(lon, lat, km, n, heightM) {
    var C = root.Cesium;
    var pts = [];
    var R = 6371.0088;
    var d = km / R;
    var h = heightM > 0 ? heightM : 0;
    var la = lat * Math.PI / 180;
    var lo = lon * Math.PI / 180;
    for (var i = 0; i <= n; i += 1) {
      var b = (i / n) * 2 * Math.PI;
      var la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
      var lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
      pts.push(C.Cartesian3.fromRadians(lo2, la2, h));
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
  // ---- land-only zones: a picture of the land cells within each zone's distance
  // over land, laid on the map as one translucent rectangle.
  function hexRgb(h) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(h || ""));
    var v = m ? parseInt(m[1], 16) : 0x5eead4;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  // Finer grid just big enough for this place's largest zone, so small zones stay round.
  // Grid sized to the zones being drawn now (not the largest zone of the whole
  // timeline), so an early, small area gets fine cells and follows the land mask
  // instead of filling one coarse cell. Sizes step up by 1.6x and are cached.
  var GRID_MIN_KM = 0.25;
  function needKm(it, from, to) {
    var m = 0;
    (it.zones || []).forEach(function (z) {
      m = Math.max(m, kmOf(it, z, to));
      if (from != null) m = Math.max(m, kmOf(it, z, from));
    });
    return m;
  }
  function drawArea(it, km) {
    var L = landFor(it);
    if (!L || L.status !== "ok" || !root.GsaLand) return null;
    if (km == null) km = needKm(it, null, st.step);
    var want = Math.max(GRID_MIN_KM, km * 1.15);
    var b = GRID_MIN_KM * Math.pow(1.6, Math.ceil(Math.log(want / GRID_MIN_KM) / Math.log(1.6) - 1e-9));
    if (b >= L.km * 0.98) return L.area;
    var key = Math.round(b * 1000);
    L.grids = L.grids || {};
    if (!L.grids[key]) {
      var A = root.GsaLand.area(st.origin.lon, st.origin.lat, b, 160);
      L.grids[key] = A && A.onLand ? A : L.area;
    }
    return L.grids[key];
  }
  function maskCanvas(A, zs, kms) {
    var n = A.n, px = 2;
    var cv = document.createElement("canvas");
    cv.width = n * px; cv.height = n * px;
    var g = cv.getContext("2d");
    var img = g.createImageData(n * px, n * px);
    var d = img.data;
    var zi = new Int8Array(n * n);
    var k, j;
    for (k = 0; k < zi.length; k += 1) {
      zi[k] = -1;
      var dist = A.dist[k];
      if (!isFinite(dist) || A.radial[k] > A.km) continue;
      for (j = 0; j < kms.length; j += 1) if (dist <= kms[j]) { zi[k] = j; break; }
    }
    var cols = zs.map(function (z) { return hexRgb(z.color); });
    var last = zs.length - 1;
    for (var r = 0; r < n; r += 1) {
      for (var c = 0; c < n; c += 1) {
        k = r * n + c;
        j = zi[k];
        if (j < 0) continue;
        var edgeOut = false, edgeIn = false;
        var nbs = [r > 0 ? zi[k - n] : -1, r < n - 1 ? zi[k + n] : -1, c > 0 ? zi[k - 1] : -1, c < n - 1 ? zi[k + 1] : -1];
        for (var q = 0; q < 4; q += 1) { if (nbs[q] < 0) edgeOut = true; else if (nbs[q] > j) edgeIn = true; }
        var col, a;
        if (edgeOut) { col = cols[last]; a = 235; }
        else if (edgeIn) { col = cols[j]; a = 235; }
        else { col = cols[j]; a = Math.round(255 * (1 - Math.pow(0.8, zs.length - j))); }
        for (var yy = 0; yy < px; yy += 1) for (var xx = 0; xx < px; xx += 1) {
          var o = ((r * px + yy) * n * px + c * px + xx) * 4;
          d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a;
        }
      }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }
  // One mask entity per land area, kept across steps. Only its picture changes:
  // a new Cesium material starts on a plain white texture until its image is
  // uploaded, so re-creating the entity each step flashed a white box. The
  // pictures are cached per zone size, and a new entity stays fully transparent
  // for its first frames so the white placeholder never shows.
  var MASK_CACHE_MAX = 40;
  function maskImageFor(A, zs, kms) {
    var key = zs.map(function (z) { return z.id; }).join(",") + "|" + kms.map(function (k) { return Math.round(k * 1000); }).join(",");
    var c = A._maskCache || (A._maskCache = { map: {}, keys: [] });
    if (!c.map[key]) {
      c.map[key] = maskCanvas(A, zs, kms);
      c.keys.push(key);
      if (c.keys.length > MASK_CACHE_MAX) delete c.map[c.keys.shift()];
    }
    return c.map[key];
  }
  function addLandMask(src, it, A, zones, from, to, ease) {
    var C = root.Cesium;
    var zs = zones.slice().sort(function (a, b) { return kmOf(it, a, to) - kmOf(it, b, to); });
    var kmTo = zs.map(function (z) { return kmOf(it, z, to); });
    var kmFrom = from != null ? zs.map(function (z) { return kmOf(it, z, from); }) : kmTo;
    var LEVELS = 12;
    var finalImg = maskImageFor(A, zs, kmTo);
    var imgFn = from != null
      ? function () {
        var lv = Math.round(ease() * LEVELS);
        if (lv >= LEVELS) return finalImg;
        var f = lv / LEVELS;
        return maskImageFor(A, zs, kmTo.map(function (t, j) { return kmFrom[j] + (t - kmFrom[j]) * f; }));
      }
      : function () { return finalImg; };
    // One entity per grid size, kept for the whole run. Only the shown one is
    // opaque; the others stay drawn but fully transparent. A new Cesium image
    // material starts on a plain white texture, so a new entity first "warms up"
    // transparent while the previous one stays on screen, then they swap.
    var L = landFor(it);
    if (st.maskLand !== L) {
      st.zoneEnts.filter(function (e) { return e._maskArea; }).forEach(function (e) {
        try { src.entities.remove(e); } catch (err) {}
      });
      st.zoneEnts = st.zoneEnts.filter(function (e) { return !e._maskArea; });
      st.maskLand = L;
      st.maskShown = null;
    }
    var ent = null;
    st.zoneEnts.forEach(function (e) { if (e._maskArea === A) ent = e; });
    if (!ent || !src.entities.contains(ent)) {
      var half = A.n / 2;
      var clear = C.Color.WHITE.withAlpha(0);
      var full = C.Color.WHITE;
      var made = { born: performance.now(), frames: 0 };
      ent = src.entities.add({
        name: "Affected land",
        rectangle: {
          coordinates: C.Rectangle.fromDegrees(A.lon - half * A.dLon, A.lat - half * A.dLat, A.lon + half * A.dLon, A.lat + half * A.dLat),
          height: 45,
          material: new C.ImageMaterialProperty({
            image: new C.CallbackProperty(function () { made.frames += 1; return ent._imgFn(); }, false),
            color: new C.CallbackProperty(function () { return st.maskShown === ent ? full : clear; }, false),
            transparent: true
          })
        }
      });
      ent._hz = { type: "mask" };
      ent._maskArea = A;
      ent._made = made;
      st.zoneEnts.push(ent);
    }
    ent._imgFn = imgFn;
    st.maskEnt = ent;
    var warm = function (e) { return e._made.frames > 10 && performance.now() - e._made.born > 600; };
    if (warm(ent)) { st.maskShown = ent; requestRender(); return; }
    var target = ent;
    var wait = function () {
      requestRender();
      if (st.maskEnt !== target || !st.source || !st.source.entities.contains(target)) return;
      if (warm(target)) { st.maskShown = target; requestRender(); return; }
      root.requestAnimationFrame(wait);
    };
    root.requestAnimationFrame(wait);
  }

  // Draw the rings for the current step. With from != null, the rings animate from
  // that step's sizes to the current step's, then freeze as constant shapes.
  // On land the zones follow the land connected to the spot instead of circles.
  function drawZones(from) {
    var src = ensureSource();
    // Land mask entities are kept and their picture swapped (see addLandMask);
    // everything else is redrawn.
    var it0 = current();
    var mask = it0 && st.origin ? drawArea(it0, needKm(it0, from != null && from !== st.step ? from : null, st.step)) : null;
    var masks = st.zoneEnts.filter(function (e) { return e._maskArea; });
    var rest = st.zoneEnts.filter(function (e) { return !e._maskArea; });
    removeEnts(rest);
    if (!mask) { removeEnts(masks); st.maskEnt = null; st.maskLand = null; st.maskShown = null; masks = []; }
    st.zoneEnts = masks;
    if (st.originEnt && st.source) { try { st.source.entities.remove(st.originEnt); } catch (e) {} st.originEnt = null; }
    var it = current();
    if (!src || !it || !st.origin) { spreadFxClear(); cloudFxClear(); requestRender(); return; }
    var C = root.Cesium;
    var o = st.origin;
    var to = st.step;
    var animate = from != null && from !== to;
    var t0 = performance.now();
    var anim = animate ? { t0: t0 } : null;
    st.anim = anim;
    var ease = function () {
      if (!anim) return 1;
      var p = Math.min(1, (performance.now() - anim.t0) / GROW_MS);
      return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    };
    updateFrame(it);
    // Will's solid red spread picture rides the outer ring as it grows (picture only).
    if (st.mode === "disease" && root.GsaDiseaseFx) {
      root.GsaDiseaseFx.show(viewer(), { lon: o.lon, lat: o.lat, kmFrom: animate ? outerKm(it, from) : outerKm(it, to), kmTo: outerKm(it, to), ease: ease, step: to });
    } else spreadFxClear();
    // Will's billowing yellow-green cloud at the release, sized to the outer ring (picture only).
    if (st.mode === "chembio" && root.GsaChemBioFx) {
      root.GsaChemBioFx.show(viewer(), { lon: o.lon, lat: o.lat, kmFrom: animate ? outerKm(it, from) : outerKm(it, to), kmTo: outerKm(it, to), ease: ease, step: to });
    } else cloudFxClear();
    var tagText = stepTagText(it, to);
    var tagLines = tagText.split("\n").length;
    var zones = (it.zones || []).slice().sort(function (a, b) { return kmOf(it, b, to) - kmOf(it, a, to); });
    if (mask) addLandMask(src, it, mask, zones, animate ? from : null, to, ease);
    zones.forEach(function (z, idx) {
      var kmTo = kmOf(it, z, to);
      var kmFrom = animate ? kmOf(it, z, from) : kmTo;
      if (!(kmTo > 0) && !(kmFrom > 0)) return;
      if (mask) {
        if (!animate && kmTo > 0) addCohortLabel(z, idx, kmTo);
        return;
      }
      var radius = animate
        ? new C.CallbackProperty(function () { return Math.max(1, 1000 * (kmFrom + (kmTo - kmFrom) * ease())); }, false)
        : kmTo * 1000;
      // Ordinary ellipses. Classification drapes need order-independent translucency,
      // which this viewer turns off, so those disks never appeared.
      var fill = src.entities.add({
        name: zoneLabel(it, z, to),
        position: C.Cartesian3.fromDegrees(o.lon, o.lat),
        ellipse: {
          semiMajorAxis: radius,
          semiMinorAxis: radius,
          height: 45,
          material: hexColor(z.color, 0.2)
        }
      });
      fill._hz = { type: "zone", zone: z };
      st.zoneEnts.push(fill);
      if (animate || !(kmTo > 0)) return;
      var edge = src.entities.add({
        name: zoneLabel(it, z, to) + " edge",
        polyline: {
          positions: circle(o.lon, o.lat, kmTo, 160, 70),
          width: 4,
          arcType: C.ArcType.NONE,
          material: hexColor(z.color, 1)
        }
      });
      edge._hz = { type: "zone", zone: z };
      st.zoneEnts.push(edge);
      addCohortLabel(z, idx, kmTo);
    });
    function addCohortLabel(z, idx, kmTo) {
      // Cohort label at the ring's east edge; labels stack (center ring on top) so they stay readable.
      var co = cohortOf(it, z, to);
      if (!co) return;
      var rank = zones.length - 1 - idx; // 0 = center ring
      var lonE = o.lon + kmTo / (111.2 * Math.max(0.2, Math.cos(o.lat * Math.PI / 180)));
      var phone = isPhone();
      var cl = src.entities.add({
        name: cohortText(co),
        position: phone ? offsetSouth(o.lon, o.lat, frameKm(it) * 1.06) : C.Cartesian3.fromDegrees(lonE, o.lat),
        label: {
          text: (rank === 0 ? "Center ● " : "● ") + (phone ? plain(co.label) + (co.remaining ? " · " + plain(co.remaining) + " left*" : "") : cohortText(co)),
          font: "600 " + (phone ? 10 : 11) + "px 'IBM Plex Mono', monospace",
          fillColor: hexColor(z.color, 1).brighten(0.25, new C.Color()),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          showBackground: true,
          backgroundColor: C.Color.fromCssColorString("#0b1218").withAlpha(0.85),
          backgroundPadding: new C.Cartesian2(6, 3),
          horizontalOrigin: phone ? C.HorizontalOrigin.CENTER : C.HorizontalOrigin.LEFT,
          verticalOrigin: phone ? C.VerticalOrigin.TOP : C.VerticalOrigin.CENTER,
          pixelOffset: phone ? new C.Cartesian2(0, 6 + tagLines * 15 + 14 + rank * 18) : new C.Cartesian2(8, (rank - 1) * 24 - 34),
          disableDepthTestDistance: NEAR_NO_DEPTH
        }
      });
      cl._hz = { type: "zone", zone: z };
      st.zoneEnts.push(cl);
    }
    // "Day 1" (etc.) under the rings, plus the illustrative note.
    // Under the largest ring of the sequence, so it never covers the rings as they grow.
    var outTo = frameKm(it);
    var outFrom = outTo;
    var step = stepOf(it, to);
    var labelPos = animate
      ? new C.CallbackProperty(function () { return offsetSouth(o.lon, o.lat, 1.06 * (outFrom + (outTo - outFrom) * ease())); }, false)
      : offsetSouth(o.lon, o.lat, outTo * 1.06);
    var tag = src.entities.add({
      name: step.label,
      position: labelPos,
      label: {
        text: tagText,
        font: "600 13px 'IBM Plex Mono', monospace",
        fillColor: C.Color.fromCssColorString("#e6f0f2"),
        outlineColor: C.Color.fromCssColorString("#0b1218"),
        outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE,
        showBackground: true,
        backgroundColor: C.Color.fromCssColorString("#0b1218").withAlpha(0.8),
        backgroundPadding: new C.Cartesian2(8, 5),
        horizontalOrigin: C.HorizontalOrigin.CENTER,
        verticalOrigin: C.VerticalOrigin.TOP,
        pixelOffset: new C.Cartesian2(0, 6),
        disableDepthTestDistance: NEAR_NO_DEPTH
      }
    });
    tag._hz = { type: "step" };
    st.zoneEnts.push(tag);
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
    if (animate) {
      var tick = function () {
        if (st.anim !== anim) return;
        requestRender();
        if (performance.now() - anim.t0 < GROW_MS) { root.requestAnimationFrame(tick); return; }
        drawZones(null); // freeze: constant shapes and solid outlines
      };
      root.requestAnimationFrame(tick);
    }
  }

  // ------------------------------------------------------------------ pins (origin, first developed, programs)
  // Item JSON "pins": origin[], developed[] (weapons), possession[] (country level only, with
  // status declared / reported / suspected, as_of, source, optional destroyed). Toggled per category.
  var PIN_CATS = {
    origin: { label: "Origin / first identified", color: "#22c55e", shape: "diamond" },
    developed: { label: "First developed", color: "#facc15", shape: "triangle" },
    declared: { label: "Declared program or stockpile", color: "#ef4444", shape: "square" },
    reported: { label: "Reported program", color: "#f97316", shape: "square" },
    suspected: { label: "Suspected program", color: "#94a3b8", shape: "square" }
  };
  var STATUS_TEXT = { declared: "Declared", reported: "Reported", suspected: "Suspected", undeclared: "Undeclared (widely believed)" };
  function pinIcon(shape, color, hollow) {
    var fill = hollow ? "#0b1218" : color;
    var body = shape === "diamond" ? '<path d="M12 2 22 12 12 22 2 12Z"/>'
      : shape === "triangle" ? '<path d="M12 3 22 21H2Z"/>'
      : shape === "star" ? '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6Z"/>'
      : '<rect x="4" y="4" width="16" height="16" rx="2"/>';
    var svgText = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="' + fill + '" stroke="' + (hollow ? color : "#0b1218") + '" stroke-width="2.4">' + body + "</g></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  }
  function pinList(it) {
    var p = it && it.pins;
    if (!p) return [];
    var out = [];
    (p.origin || []).forEach(function (x) { out.push({ cat: "origin", pin: x, name: x.name, lat: x.lat, lon: x.lon }); });
    (p.developed || []).forEach(function (x) { out.push({ cat: "developed", pin: x, name: x.name, lat: x.lat, lon: x.lon }); });
    (p.possession || []).forEach(function (x) {
      if (PIN_CATS[x.status]) out.push({ cat: x.status, pin: x, name: x.country + " · " + STATUS_TEXT[x.status] + (x.destroyed ? " (ended)" : ""), lat: x.lat, lon: x.lon, hollow: Boolean(x.destroyed) });
    });
    return out;
  }
  function pinsLegendHtml(it) {
    var list = pinList(it);
    if (!list.length) return "";
    var cats = Object.keys(PIN_CATS).filter(function (k) { return list.some(function (x) { return x.cat === k; }); });
    return '<p class="hz-legend-title">Map pins</p>' + cats.map(function (k) {
      var c = PIN_CATS[k];
      return '<label class="hz-check hz-pin-row"><input type="checkbox" data-hz-pincat="' + attr(k) + '"' + (st.pinOn[k] !== false ? " checked" : "") + '> <img class="hz-pin-ico" alt="" src="' + attr(pinIcon(c.shape, c.color)) + '"> ' + esc(c.label) + "</label>";
    }).join("") +
      (list.some(function (x) { return x.hollow; }) ? '<p class="hz-legend-note"><img class="hz-pin-ico" alt="" src="' + attr(pinIcon("square", "#94a3b8", true)) + '"> Hollow: program ended or stockpile destroyed.</p>' : "") +
      '<p class="hz-legend-note">' + esc((it.pins && it.pins.note) || "") + (it.pins && it.pins.as_of ? " As of " + esc(it.pins.as_of) + "." : "") + "</p>";
  }
  function drawPins() {
    var src = ensureSource();
    removeEnts(st.pinEnts);
    var it = current();
    if (!src || !it) { requestRender(); return; }
    var C = root.Cesium;
    pinList(it).forEach(function (x) {
      if (st.pinOn[x.cat] === false || !isFinite(x.lat) || !isFinite(x.lon)) return;
      var c = PIN_CATS[x.cat];
      var e = src.entities.add({
        name: x.name,
        position: C.Cartesian3.fromDegrees(x.lon, x.lat),
        billboard: {
          image: pinIcon(c.shape, c.color, x.hollow),
          width: 18, height: 18,
          heightReference: C.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: NEAR_NO_DEPTH
        },
        label: {
          text: plain(x.name),
          font: "11px 'IBM Plex Mono', monospace",
          fillColor: C.Color.fromCssColorString("#d7e6ea"),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(12, 0),
          horizontalOrigin: C.HorizontalOrigin.LEFT,
          distanceDisplayCondition: new C.DistanceDisplayCondition(0, 9.0e6),
          heightReference: C.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: NEAR_NO_DEPTH
        }
      });
      e._hz = { type: "pin", cat: x.cat, pin: x.pin };
      st.pinEnts.push(e);
    });
    requestRender();
  }
  function openPin(it, cat, p) {
    var c = PIN_CATS[cat] || { label: "", color: it.color };
    var html;
    if (p.country) {
      html = '<p class="hz-card-kicker">' + esc(it.name) + " · " + esc(c.label) + "</p>" +
        '<p class="hz-place-line">Country level only. The pin marks the country, not a site.</p>' +
        "<p>" + esc(p.summary) + "</p>" +
        (p.destroyed ? '<p class="hz-ended">' + esc(p.destroyed) + "</p>" : "") +
        '<dl class="hz-facts hz-pin-facts"><div><dt>Status</dt><dd>' + esc(STATUS_TEXT[p.status] || p.status) + "</dd></div>" +
        "<div><dt>As of</dt><dd>" + esc(p.as_of || (it.pins && it.pins.as_of) || "") + "</dd></div>" +
        "<div><dt>Source</dt><dd>" + esc(p.source || "") + "</dd></div></dl>";
    } else {
      html = '<p class="hz-card-kicker">' + esc(it.name) + " · " + esc(c.label) + (p.years ? " · " + esc(p.years) : "") + "</p>" +
        '<p class="hz-place-line">' + esc(p.place) + "</p><p>" + esc(p.summary) + "</p>";
    }
    html += sourcesHtml({ sources: (it.pins && it.pins.sources) || it.sources || [] });
    showCard(p.country || p.name, c.color, html);
  }

  // ------------------------------------------------------------------ Nuke layer pins (sims/nuclear.json)
  var NUKE_URL = "/sims/nuclear.json?v=20261128p4";
  var NUKE_SHAPES = { site: "star", attack: "diamond", state: "square", nato: "triangle" };
  function nukeSource() {
    var v = viewer();
    if (!v || !root.Cesium) return null;
    if (!st.nuke.source) {
      st.nuke.source = new root.Cesium.CustomDataSource("nuke-history");
      v.dataSources.add(st.nuke.source);
    }
    return st.nuke.source;
  }
  function loadNuke() {
    if (st.nuke.data) return Promise.resolve(st.nuke.data);
    if (!st.nuke.loading) {
      st.nuke.loading = fetch(NUKE_URL, { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("nuclear.json " + r.status);
        return r.json();
      }).then(function (d) { st.nuke.data = d; return d; }).catch(function (e) { st.nuke.loading = null; throw e; });
    }
    return st.nuke.loading;
  }
  function nukeItems(d) {
    var out = [];
    (d.sites || []).forEach(function (x) { out.push({ cat: x.cat || "site", x: x, name: x.name + (x.date ? " · " + x.date : "") }); });
    (d.states || []).forEach(function (x) { out.push({ cat: "state", x: x, name: x.country + (x.status === "undeclared" ? " (undeclared)" : "") }); });
    (d.nato || []).forEach(function (x) { out.push({ cat: "nato", x: x, name: x.country + " · NATO sharing" }); });
    return out;
  }
  function drawNuke() {
    var src = nukeSource();
    if (!src) return;
    src.entities.removeAll();
    var d = st.nuke.data;
    renderNukeLegend();
    if (!st.nuke.on || !d) { requestRender(); return; }
    var C = root.Cesium;
    nukeItems(d).forEach(function (n) {
      if (st.nuke.on_[n.cat] === false) return;
      var cat = (d.categories && d.categories[n.cat]) || { color: "#facc15" };
      var e = src.entities.add({
        name: n.name,
        position: C.Cartesian3.fromDegrees(n.x.lon, n.x.lat),
        billboard: {
          image: pinIcon(NUKE_SHAPES[n.cat] || "square", cat.color, n.cat === "state" && n.x.status === "undeclared"),
          width: n.cat === "site" || n.cat === "attack" ? 22 : 18, height: n.cat === "site" || n.cat === "attack" ? 22 : 18,
          heightReference: C.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: NEAR_NO_DEPTH
        },
        label: {
          text: plain(n.name),
          font: "11px 'IBM Plex Mono', monospace",
          fillColor: C.Color.fromCssColorString("#f1e7c9"),
          outlineColor: C.Color.fromCssColorString("#0b1218"),
          outlineWidth: 3,
          style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(13, 0),
          horizontalOrigin: C.HorizontalOrigin.LEFT,
          distanceDisplayCondition: new C.DistanceDisplayCondition(0, 1.2e7),
          heightReference: C.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: NEAR_NO_DEPTH
        }
      });
      e._nk = n;
      st.nuke.ents.push(e);
    });
    requestRender();
  }
  function setNukePins(on) {
    st.nuke.on = Boolean(on);
    // Pins stay up while the Nuke Simulator is on, but the category legend
    // does not pop open automatically (it cluttered the panel). Closing the
    // simulator turns the pins off. The legend stays in the page so a later
    // control can show it; checkboxes keep working if it is opened.
    st.nuke.legendClosed = true;
    if (!st.nuke.on) { drawNuke(); return Promise.resolve(); }
    return loadNuke().then(drawNuke).catch(function (e) { if (root.console) console.warn("Nuclear pins failed", e); });
  }
  function renderNukeLegend() {
    var box = $("nk-legend");
    var d = st.nuke.data;
    if (!box) {
      var host = $("cesium") || document.body;
      box = document.createElement("div");
      box.id = "nk-legend";
      box.className = "nk-legend";
      box.hidden = true;
      host.appendChild(box);
      box.addEventListener("change", function (e) {
        var k = e.target && e.target.getAttribute("data-nk-cat");
        if (!k) return;
        st.nuke.on_[k] = Boolean(e.target.checked);
        drawNuke();
      });
      box.addEventListener("click", function (e) {
        if (e.target.closest("[data-nk-close]")) { st.nuke.legendClosed = true; box.hidden = true; }
      });
    }
    box.hidden = !st.nuke.on || !d || st.nuke.legendClosed;
    if (box.hidden) return;
    box.innerHTML = '<div class="nk-head"><strong>Nuclear history pins</strong><button type="button" class="pin-card-close" data-nk-close aria-label="Close">×</button></div>' +
      Object.keys(d.categories || {}).map(function (k) {
        var c = d.categories[k];
        return '<label class="hz-check hz-pin-row"><input type="checkbox" data-nk-cat="' + attr(k) + '"' + (st.nuke.on_[k] !== false ? " checked" : "") + '> <img class="hz-pin-ico" alt="" src="' + attr(pinIcon(NUKE_SHAPES[k] || "square", c.color)) + '"> ' + esc(c.label) + "</label>";
      }).join("") +
      '<p class="hz-legend-note">Hollow square: undeclared. Country pins sit at the country\'s center; no weapon locations. Sources: Arms Control Association, FAS, US DOE, RERF.</p>';
  }
  function drillHits(position) {
    var v = viewer();
    if (!v || !position) return [];
    try { return v.scene.drillPick(position, 8, 11, 11) || []; } catch (e) { return []; }
  }
  function hitEntity(hit) {
    return hit && (hit.id || (hit.primitive && hit.primitive.id));
  }
  function nukePicked(position) {
    var v = viewer();
    if (!st.nuke.on || !v || !position || !st.nuke.source) return null;
    var hits = drillHits(position);
    for (var i = 0; i < hits.length; i += 1) {
      var ent = hitEntity(hits[i]);
      if (ent && ent._nk && st.nuke.source.entities.contains(ent)) return ent._nk;
    }
    return null;
  }
  function ownsNukePick(position) { return Boolean(nukePicked(position)); }
  function handleNukeClick(position) {
    var n = nukePicked(position);
    if (!n) return false;
    openNuke(n);
    return true;
  }
  function openNuke(n) {
    var d = st.nuke.data || {};
    var cat = (d.categories && d.categories[n.cat]) || { label: "", color: "#facc15" };
    var x = n.x;
    var html = '<p class="hz-card-kicker">' + esc(cat.label) + (x.date ? " · " + esc(x.date) : "") + "</p>";
    if (x.country) {
      html += '<p class="hz-place-line">Country level only. The pin marks the country, not a site.</p><p>' + esc(x.summary) + "</p>" +
        '<dl class="hz-facts hz-pin-facts"><div><dt>Status</dt><dd>' + esc(STATUS_TEXT[x.status] || x.status) + "</dd></div>" +
        (x.first_test ? "<div><dt>First test</dt><dd>" + esc(x.first_test) + "</dd></div>" : "") +
        "<div><dt>As of</dt><dd>" + esc(x.as_of || "") + "</dd></div><div><dt>Source</dt><dd>" + esc(x.source || "") + "</dd></div></dl>";
      html += sourcesHtml({ sources: d.sources || [] });
    } else {
      html += '<p class="hz-place-line">' + esc(x.place) + "</p><p>" + esc(x.summary) + "</p>";
      (x.images || []).forEach(function (im) {
        if (!/^\/media\/[\w\/.-]+$/.test(String(im.src || ""))) return; // local files only
        html += '<figure class="hz-fig"><img src="' + attr(im.src) + '" alt="' + attr(plain(im.alt)) + '" loading="lazy" decoding="async"><figcaption>' + esc(im.credit) + "</figcaption></figure>";
      });
      if (x.deaths && x.deaths.length) {
        html += "<h3>Deaths</h3><dl class=\"hz-facts hz-pin-facts\">" + x.deaths.map(function (r) {
          return "<div><dt>" + esc(r.k) + "</dt><dd>" + esc(r.v) + "</dd></div>";
        }).join("") + "</dl>";
      }
      (x.sections || []).forEach(function (sec) { html += "<h3>" + esc(sec.h) + "</h3><p>" + esc(sec.p) + "</p>"; });
      html += sourcesHtml({ sources: x.sources || [] });
    }
    showCard(x.country || x.name, cat.color, html, "Public-education history from public sources. Not a planning tool.");
  }

  function drawHistory() {
    drawPins();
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

  // Frame the largest ring of the whole sequence, so the camera holds still and the rings visibly grow.
  // The camera frames a zoom level a few times wider than the current area. The
  // area grows inside it, and the camera steps out (or back in when scrubbing)
  // only when the area outgrows the frame or becomes too small to see.
  function updateFrame(it) {
    var max = maxOuterKm(it);
    var cur = outerKm(it, st.step);
    var f = st.frameKm;
    if (!f || st.frameMax !== max || cur > f * 0.85 || cur < f * 0.06) {
      f = Math.min(max, Math.max(cur * 5, 0.6));
    }
    st.frameMax = max;
    st.frameKm = f;
    return f;
  }
  function frameKm(it) { return st.frameKm && st.frameMax === maxOuterKm(it) ? st.frameKm : updateFrame(it); }
  function flyToStep(force) {
    var v = viewer();
    var it = current();
    if (!v || !st.origin || !it || !root.Cesium) return;
    var fk = frameKm(it);
    if (force === false && st.flownKm === fk && st.flownAt === st.origin) return;
    st.flownKm = fk;
    st.flownAt = st.origin;
    var km = fk * 1.35;
    var dLat = km / 111.2;
    var dLon = km / (111.2 * Math.max(0.2, Math.cos(st.origin.lat * Math.PI / 180)));
    var phone = isPhone();
    v.camera.flyTo({
      destination: root.Cesium.Rectangle.fromDegrees(
        // Phones: the panel covers the lower half, so the rings and their time label sit higher.
        st.origin.lon - dLon * (phone ? 1 : 1.2), st.origin.lat - dLat * (phone ? 6.2 : 1.3),
        st.origin.lon + dLon * (phone ? 1 : 2.4), st.origin.lat + dLat * (phone ? 1.7 : 1)),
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

  function spreadFxClear() { if (root.GsaDiseaseFx) { try { root.GsaDiseaseFx.clear(); } catch (e) {} } }
  function cloudFxClear() { if (root.GsaChemBioFx) { try { root.GsaChemBioFx.clear(); } catch (e) {} } }
  function clearOrigin() {
    stopPlay();
    spreadFxClear();
    cloudFxClear();
    clearAim();
    st.popSeq += 1;
    st.pop = null;
    st.landSeq += 1;
    st.land = null;
    st.origin = null;
    st.step = 0;
    st.anim = null;
    removeEnts(st.zoneEnts);
    if (st.originEnt && st.source) { try { st.source.entities.remove(st.originEnt); } catch (e) {} st.originEnt = null; }
    requestRender();
  }

  // A new case or incident starts at the first step (Day 1); the user clicks through the rest.
  function placeAt(lon, lat) {
    var it = current();
    if (!it) return false;
    st.origin = { lon: lon, lat: lat };
    st.step = 0;
    st.seq = "spread";
    st.anim = null;
    drawZones(null);
    flyToStep();
    st.hudClosed = false;
    requestAreaPop(it);
    renderHud();
    return true;
  }

  function setSpan(days, text, chosen) {
    stopPlay();
    st.spanDays = Math.max(2, Math.min(MAX_DAYS, Math.round(days)));
    st.spanText = text || root.GsaSimUI.fmtDays(st.spanDays);
    if (chosen && chosen.n) { st.spanN = chosen.n; st.spanUnit = chosen.unit; }
    st.step = 0;
    if (st.origin) { drawZones(null); flyToStep(); }
    renderHud();
  }
  function popNote(it) {
    if (spreads(it)) {
      if (!st.origin) return "";
      var L = landPopReady(it);
      if (!L) return landPopWhy(it).text;
      var c = counterAt(it);
      return "About " + Math.round(L.total).toLocaleString("en-US") + " people live on land connected to this place within " + extentKm(it) + " km. The colored area holds about " +
        Math.round(c && c.ringPeople || 0).toLocaleString("en-US") + " of them (" + (Math.round((c && c.ringKm || 0) * 10) / 10) + " km over land). Population: " + POP_SOURCE + ". Land: " + LAND_SOURCE;
    }
    var p = st.pop;
    if (!p || p.id !== it.id) return st.origin ? "Looking up people in this area…" : "";
    if (p.status) return p.status;
    if (!(p.n > 0)) return "";
    return "About " + Math.round(p.n).toLocaleString("en-US") + " people inside " + p.km + " km · 2015";
  }
  function roundPopKm(km) {
    return Math.max(1, Math.round(Number(km) * 10) / 10);
  }
  function innerKm(it, i) {
    var m = 0;
    var any = false;
    (it.zones || []).forEach(function (z) {
      var km = kmOf(it, z, i);
      if (!(km > 0)) return;
      if (!any || km < m) { m = km; any = true; }
    });
    return any ? m : outerKm(it, i);
  }
  function innerZoneName(it) {
    var best = null;
    var bestKm = 0;
    var any = false;
    (it.zones || []).forEach(function (z) {
      var km = kmOf(it, z);
      if (!(km > 0)) return;
      if (!any || km < bestKm) { best = z; bestKm = km; any = true; }
    });
    return best ? zoneLabel(it, best) : "release area";
  }
  // A stored case-fatality sentence turned into a coarse rate. Every percent in the
  // sentence is read (a range, "under 2", "more than 50", "none died", or one figure),
  // and the lowest and highest become the rate. Three flags say how far it can be trusted:
  //   subset: the percent describes only a severe or late phase, so it is shown but never
  //           multiplied by everyone in the release area.
  //   small:  the percent comes from a published group under 100 people, so it is shown
  //           but not multiplied by the people in the release area.
  //   words:  no percent is published; the stored wording is shown instead.
  function parseDeathRate(text) {
    var raw = String(text || "").replace(/\s+/g, " ").trim();
    if (!raw) return null;
    var lo = null, hi = null, hasUnder = false, hasOver = false, subset = false;
    function add(a, b) { lo = lo == null ? a : Math.min(lo, a); hi = hi == null ? b : Math.max(hi, b); }
    var re = /(\d+(?:\.\d+)?)\s*(?:to|–|-)\s*(\d+(?:\.\d+)?)\s*percent|(less than|under|below|more than|over|at least)\s+(\d+(?:\.\d+)?)\s*percent|(nearly)\s+(100)\s*percent|(\d+(?:\.\d+)?)\s*percent|\b(none (?:of them )?died|no (?:one|deaths?) died|no deaths?)\b/gi;
    var m;
    var found = 0;
    while ((m = re.exec(raw))) {
      var at = m.index;
      var slice = raw.slice(Math.max(0, at - 70), at + m[0].length + 48).toLowerCase();
      if (/who develop|severe neurological|severe cases|toxic phase|once clinical|neuroinvasive|hemorrhagic form|overall lower/.test(slice)) subset = true;
      found += 1;
      if (m[1] != null) add(Number(m[1]) / 100, Number(m[2]) / 100);
      else if (m[3]) {
        var v = Number(m[4]) / 100;
        if (/more|over|at least/i.test(m[3])) { hasOver = true; add(v, v); } else { hasUnder = true; add(v, v); }
      } else if (m[5]) add(1, 1);
      else if (m[7] != null) add(Number(m[7]) / 100, Number(m[7]) / 100);
      else add(0, 0);
    }
    // A rate measured in animals is not a human rate.
    if (!found || /\b(lambs?|sheep|cattle|animals)\b/i.test(raw)) return { text: raw, kind: "words", label: found ? "No human % published" : wordsLabel(raw) };
    var small = false;
    var gre = /among\s+(?:about\s+|approximately\s+)?([\d,]+)\s+(?:\w+\s+){0,2}?(?:people|persons|workers|patients|contractors|cases|residents|lambs)/gi;
    var g;
    while ((g = gre.exec(raw))) { if (Number(g[1].replace(/,/g, "")) < 100) small = true; }
    var out = { text: raw, subset: subset, small: small };
    if (found === 1 && hasUnder) { out.kind = "under"; out.hi = hi; }
    else if (hi === lo) { out.kind = "about"; out.lo = lo; }
    else { out.kind = "range"; out.lo = lo; out.hi = hi; }
    return out;
  }
  // No percent was published: keep a plain-words label from the stored sentence.
  function wordsLabel(raw) {
    var t = String(raw || "").toLowerCase();
    if (/^not (published|stored)/.test(t)) return "No % published";
    if (/^low to moderate/.test(t)) return "Low to moderate";
    if (/^usually low/.test(t)) return "Usually low";
    if (/^low/.test(t)) return "Low";
    if (/^variable/.test(t)) return "Variable";
    if (/^high/.test(t)) return /without|untreated/.test(t.split(";")[0]) ? "High if untreated" : "High";
    if (/not published as a percent/.test(t)) return /life-threatening/.test(t) ? "No %; severe: life-threatening" : "No % published";
    return "No % published";
  }
  function parseDeathRateLegacy(text) {
    var raw = String(text || "").replace(/\s+/g, " ").trim();
    if (!raw) return null;
    var range = /(\d+(?:\.\d+)?)\s*(?:to|–|-)\s*(\d+(?:\.\d+)?)\s*percent/i.exec(raw);
    var under = /(?:less than|under|below)\s+(\d+(?:\.\d+)?)\s*percent/i.exec(raw);
    var about = /(?:about|approximately|around)\s+(\d+(?:\.\d+)?)\s*percent/i.exec(raw);
    var bare = /(\d+(?:\.\d+)?)\s*percent/i.exec(raw);
    function frac(s) { return Number(s) / 100; }
    function limited(match) {
      if (!match) return false;
      var start = Math.max(0, match.index - 80);
      var slice = raw.slice(start, match.index + match[0].length + 48).toLowerCase();
      return /among|who develop|who received|severe neurological|severe cases|toxic phase|hospitalized|once clinical|neuroinvasive|hemorrhagic form|overall lower/.test(slice);
    }
    if (under && !limited(under)) return { text: raw, kind: "under", hi: frac(under[1]) };
    if (range && !limited(range) && !/overall lower/i.test(raw)) return { text: raw, kind: "range", lo: frac(range[1]), hi: frac(range[2]) };
    if (about && !limited(about)) return { text: raw, kind: "about", lo: frac(about[1]) };
    if (bare && /overall/i.test(raw) && !limited(bare)) return { text: raw, kind: "about", lo: frac(bare[1]) };
    if (/nearly\s+100\s*percent/i.test(raw) && !/among|once clinical|who develop/i.test(raw)) return { text: raw, kind: "about", lo: 1 };
    return { text: raw, kind: "words" };
  }

  // ---- chemical and biological death counts: the disease simulator's land and people
  // lookup (landPeople over connected land), applied zone by zone.
  // Per zone: people there x share affected x published death rate. The share affected is a
  // coarse illustrative number per kind of release, falling with distance (inner, middle,
  // outer zone). It is set so totals stay near the real incidents it is checked against:
  //   chemical: Graniteville 2005, 597 people sought care of 5,453 residents within 1 mile
  //             (about 11 percent), 9 died; Tokyo 1995, about 5,500 patients. The share sits
  //             between the two, because a plume covers part of a zone, not all of it.
  //   release:  2001 US anthrax letters, 11 inhalation cases (5 died) along the eastern US;
  //             about that many cases across a city-sized area.
  //   natural:  Hendra virus, 7 human cases ever in Australia, 4 died; about that many cases
  //             across the Brisbane area.
  var AFFECTED_SHARE = {
    chemical: { label: "chemical release", shares: [0.06, 0.015, 0.0015] },
    release: { label: "biological release", shares: [0.0002, 0.00005, 0.00001] },
    natural: { label: "natural outbreak", shares: [0.000004, 0.0000004, 0.00000004] }
  };
  var CHEM_SOURCES = [
    { title: "Public Health Consequences from Hazardous Substances Acutely Released During Rail Transit, South Carolina, 2005", publisher: "CDC MMWR" },
    { title: "Investigation of Bioterrorism-Related Anthrax, United States, 2001: Epidemiologic Findings", publisher: "Emerging Infectious Diseases (CDC)" },
    { title: "Tokyo Subway Sarin Attack: Emergency Response and Medical Management", publisher: "CHEMM (US HHS)" },
    { title: "About Hendra Disease", publisher: "CDC" }
  ];
  function isChem(it) { return Boolean(it && it.mode === "chembio" && it.model && it.model.type === "none"); }
  function chemKind(it) {
    if (it.group === "chemical") return "chemical";
    return it.timeline_extent === "regional" ? "natural" : "release";
  }
  // The rate a count can use: a published percent that covers affected people, or the item's
  // labelled class estimate. Severe-only percents, plain words and animal-only data give no count.
  function chemRate(it) {
    if (it && it.no_count) return null;
    var r = areaDeathRate(it);
    if (r && r.kind !== "words" && !r.subset) return { rate: r, classEst: false };
    var c = it && it.class_rate;
    if (c && c.kind) return { rate: { text: c.text, kind: c.kind, lo: c.lo, hi: c.hi }, classEst: true, cls: c.class };
    return null;
  }
  function chemZones(it, i) {
    var steps = timeline(it), zs = it.zones || [], out = [], prev = 0;
    var last = Math.max(0, Math.min(steps.length - 1, i == null ? st.step : i));
    zs.forEach(function (z, zi) {
      var km = 0;
      for (var k = 0; k <= last; k += 1) km = Math.max(km, kmOf(it, z, k));
      km = Math.max(km, prev);
      out.push({ z: z, km: km, label: zoneLabel(it, z, last), share: AFFECTED_SHARE[chemKind(it)].shares[Math.min(zi, 2)] });
      prev = km;
    });
    return out;
  }
  // Counts for one hour step. The ring only counts once it has existed, so a ring that
  // grows adds people and a ring that shrinks (response area) does not take deaths back.
  function chemCount(it, i) {
    var L = landPopReady(it);
    if (!L) return { wait: landPopWhy(it) };
    var cr = chemRate(it);
    var zones = chemZones(it, i), prevPeople = 0, totA = 0, lo = 0, hi = 0, under = false;
    var rows = zones.map(function (zn) {
      var cum = landPeople(L, zn.km);
      var band = Math.max(0, cum - prevPeople);
      prevPeople = Math.max(prevPeople, cum);
      var aff = band * zn.share;
      var row = { label: zn.label, km: zn.km, people: band, affected: aff, lo: 0, hi: 0 };
      if (cr) {
        var r = cr.rate;
        row.lo = aff * (r.kind === "under" ? 0 : (r.lo || 0));
        row.hi = aff * (r.kind === "under" ? r.hi : (r.kind === "about" ? r.lo : r.hi));
      }
      totA += aff; lo += row.lo; hi += row.hi;
      return row;
    });
    return { rows: rows, affected: totA, lo: lo, hi: hi, cr: cr, people: prevPeople, kind: AFFECTED_SHARE[chemKind(it)].label, under: Boolean(cr && cr.rate.kind === "under") };
  }
  function plainCount(n) { return deathCount(n).replace(/^~/, ""); }
  function deathWord(t) { return t === "1" || t === "under 1" ? " death" : " deaths"; }
  function personWord(t) { return t === "1" ? " person affected" : " people affected"; }
  function deathsText(c, lo, hi, under) {
    if (under) return "under " + plainCount(hi);
    var a = plainCount(lo), b = plainCount(hi);
    return a === b ? (Math.max(lo, hi) >= 10 ? "~" + a : a) : a + "–" + b;
  }
  function chemDeaths(c) {
    if (!c || c.wait || !c.cr) return "";
    return deathsText(c, c.lo, c.hi, c.under);
  }
  function chemNote(it, cc, crt) {
    if (!st.origin) return "Place it on the map. Counts use the people living near that spot.";
    if (!cc) return "";
    if (cc.wait) return cc.wait.text;
    var base = "About " + Math.round(cc.people).toLocaleString("en-US") + " people live within " + (Math.round(cc.rows[cc.rows.length - 1].km * 10) / 10) + " km over land · 2015.";
    if (!crt) return base + " " + (it.no_count || "No death rate is published for this one, so no count is shown.") + " The rings stay on the stored timeline.";
    return base + " Affected people are an illustrative share of each zone (a " + cc.kind + "), times the death rate above" + (crt.classEst ? ", which is a class estimate" : "") + ". Illustrative, not to scale.";
  }
  function areaDeathRate(it) {
    var text = "";
    var facts = (it && it.facts) || [];
    for (var i = 0; i < facts.length; i += 1) {
      if (facts[i] && facts[i].k === "Case fatality") text = String(facts[i].v || "");
    }
    if (!text) {
      var stages = (it && it.stages) || [];
      for (var s = 0; s < stages.length; s += 1) {
        var line = String((stages[s] && stages[s].text) || "");
        if (/fatal|fatality|death/i.test(line)) { text = line; break; }
      }
    }
    if (!text) return null;
    // Chemical and biological agents use the fuller reading (incident counts, ranges,
    // plain-words labels). Disease items keep the original reading.
    return it && it.mode === "chembio" ? parseDeathRate(text) : parseDeathRateLegacy(text);
  }
  function trimPct(frac) {
    var pct = Math.round(Number(frac) * 1000) / 10;
    return (pct % 1 === 0 ? String(Math.round(pct)) : String(pct)) + "%";
  }
  function rateShort(rate) {
    if (!rate) return "Not stored";
    var tail = rate.subset ? " (severe)" : "";
    if (rate.kind === "under") return "under " + trimPct(rate.hi) + tail;
    if (rate.kind === "about") return (rate.lo === 0 ? "0%" : "about " + trimPct(rate.lo)) + tail;
    if (rate.kind === "range") return trimPct(rate.lo) + "–" + trimPct(rate.hi) + tail;
    return rate.label || "Not a single %";
  }
  function areaDeaths(it, rate) {
    var p = st.pop;
    // A published case-fatality percent is the share of people who fall ill, not of everyone
    // standing in the area, and no release size is modeled, so chemical and biological
    // agents show the rate itself and never turn it into a headcount.
    if (it && it.mode === "chembio") return "";
    if (!rate || rate.kind === "words" || !p || p.id !== it.id || !(p.innerN > 0)) return "";
    // A small rate on few people is a fraction of a person. Rounding that to 0
    // printed "under 0 deaths", so anything below one person reads "fewer than 1".
    var raw = function (x) { return Math.max(0, p.innerN * x); };
    var n = function (x) { var v = raw(x); return v > 0 && v < 1 ? "<1" : Math.round(v).toLocaleString("en-US"); };
    if (rate.kind === "under") return raw(rate.hi) < 1 ? "fewer than 1" : "under " + n(rate.hi);
    if (rate.kind === "about") return rate.lo === 0 ? "0" : raw(rate.lo) > 0 && raw(rate.lo) < 1 ? "fewer than 1" : "about " + n(rate.lo);
    if (rate.kind === "range") return raw(rate.hi) < 1 ? "fewer than 1" : n(rate.lo) + "–" + n(rate.hi);
    return "";
  }
  function areaInside(it) {
    var p = st.pop;
    if (!p || p.id !== it.id || !(p.innerN > 0)) return "";
    return Math.round(p.innerN).toLocaleString("en-US");
  }
  function areaDeathNote(it, rate) {
    if (!st.origin) return "Place it on the map. The death rate applies to the release area only, not weeks, months, or years.";
    var p = st.pop;
    if (!p || p.id !== it.id) return "Looking up people in the release area…";
    if (p.status) return p.status;
    var zone = innerZoneName(it);
    var innerBit = p.innerN > 0
      ? "About " + Math.round(p.innerN).toLocaleString("en-US") + " people inside " + p.innerKm + " km (" + zone + ") · 2015"
      : "No population estimate in the release area";
    var outerBit = (p.n > 0 && p.km !== p.innerKm)
      ? " About " + Math.round(p.n).toLocaleString("en-US") + " people inside the outer " + p.km + " km ring."
      : "";
    var how = !rate
      ? " This file does not store a death rate, so the people count is not turned into deaths."
      : it.mode === "chembio"
        ? (rate.kind === "words"
          ? " No percent is published for this one."
          : rate.subset ? " That percent covers only severe cases." : " That is the published rate among people who are affected, not everyone in the area, so it is not turned into a headcount.")
      : rate.kind === "words"
        ? " No percent is published for this one, so the people count is not turned into deaths."
        : rate.subset
          ? " That percent describes only severe cases, so it is not multiplied by everyone in the release area."
          : rate.small
            ? " That percent comes from a small published group of people, so it is not multiplied by the people in the release area."
            : " Deaths are the people in that release area times the percent stored in this file.";
    return innerBit + "." + outerBit + how + " Blast area only. The rings stay on the stored release timeline.";
  }
  // ---- land-connected area and its people, once per place and item reach.
  function landKey(it) { return st.origin ? it.id + "|" + extentKm(it) + "|" + st.origin.lon + "|" + st.origin.lat : ""; }
  function landFor(it) {
    var L = st.land;
    return L && it && L.key === landKey(it) ? L : null;
  }
  function landArea(it) {
    var L = landFor(it);
    return L && L.status === "ok" ? L.area : null;
  }
  function landPopReady(it) {
    var L = landFor(it);
    return L && L.status === "ok" && L.popStatus === "ok" && L.total >= 1 ? L : null;
  }
  function landPopWhy(it) {
    var L = landFor(it);
    if (!L || L.status === "loading" || L.popStatus === "loading") return { busy: true, text: "Looking up the land and the people around this place…" };
    if (L.status === "water") return { busy: false, text: "This spot is on water. Pick a spot on land." };
    if (L.status === "error") return { busy: false, text: "The land map did not load, so no infections or deaths are counted." };
    if (L.popStatus === "error") return { busy: false, text: "The population number did not load, so no infections or deaths are counted." };
    return { busy: false, text: "No population estimate here, so no infections or deaths are counted. Population: " + POP_SOURCE + "." };
  }
  // Split the cells by distance from the spot (rings at POP_RADII) and keep, per ring,
  // how far over land each connected cell is. People in a ring are spread evenly over
  // its land cells; water and land not connected to the spot hold no one here.
  function buildAnnuli(L) {
    var A = L.area, ext = L.km;
    var radii = POP_RADII.map(function (f) { return f * ext; });
    var landCount = radii.map(function () { return 0; });
    var conn = radii.map(function () { return []; });
    for (var k = 0; k < A.land.length; k += 1) {
      if (!A.land[k]) continue;
      var rr = A.radial[k];
      if (rr > ext) continue;
      var j = 0;
      while (j < radii.length - 1 && rr > radii[j]) j += 1;
      landCount[j] += 1;
      if (isFinite(A.dist[k])) conn[j].push(A.dist[k]);
    }
    L.radii = radii;
    L.landCount = landCount;
    L.conn = conn.map(function (a) { return Float32Array.from(a).sort(); });
  }
  // People on connected land within a distance R over land, as a table over R.
  // Each band's people are spread evenly over its land cells; a cell fills in
  // gradually as R passes it. Inside the first band people grow with the area (R²).
  var PEOPLE_STEPS = 1200;
  function buildPeopleTable(L) {
    var A = L.area, ext = L.km, cell = A.cellKm;
    var maxKm = L.maxKm + cell;
    var dR = maxKm / PEOPLE_STEPS;
    var diff = new Float64Array(PEOPLE_STEPS + 3);
    var r0 = L.radii[0];
    var p0 = Math.max(0, L.pops[0]);
    var prev = p0;
    for (var j = 1; j < L.radii.length; j += 1) {
      var ann = Math.max(0, L.pops[j] - prev);
      prev = Math.max(prev, L.pops[j]);
      if (!(L.landCount[j] > 0) || !(ann > 0)) continue;
      var per = ann / L.landCount[j];
      var list = L.conn[j];
      for (var q = 0; q < list.length; q += 1) {
        // Ramp from d - cell/2 to d + cell/2.
        // Outer bands only start to count once R leaves the first band.
        var a = Math.max(r0, list[q] - cell / 2) / dR, b = Math.max(a + 1e-9, Math.max(r0, list[q] + cell / 2) / dR);
        var ia = Math.min(PEOPLE_STEPS + 1, Math.floor(a)), ib = Math.min(PEOPLE_STEPS + 1, Math.floor(b));
        // Spread per/(b-a) per table step from ia to ib (coarse but smooth enough).
        var rate = per / Math.max(1, ib - ia + 1);
        diff[ia] += rate;
        diff[ib + 1] -= rate;
      }
    }
    var table = new Float64Array(PEOPLE_STEPS + 1);
    var run = 0, sum = 0;
    for (var k = 0; k <= PEOPLE_STEPS; k += 1) {
      run += diff[k];
      sum += run;
      var R = k * dR;
      var inner = R >= r0 ? p0 : p0 * (R / r0) * (R / r0);
      table[k] = inner + sum;
    }
    L.table = table;
    L.dR = dR;
    L.tableKm = maxKm;
  }
  function landPeople(L, km) {
    if (!L.table) return 0;
    if (km <= L.radii[0]) return Math.max(0, L.pops[0]) * (km / L.radii[0]) * (km / L.radii[0]);
    var x = Math.max(0, km) / L.dR;
    var k = Math.floor(x);
    if (k >= PEOPLE_STEPS) return L.table[PEOPLE_STEPS];
    return L.table[k] + (L.table[k + 1] - L.table[k]) * (x - k);
  }
  // Smallest distance over land whose area holds n people.
  function radiusForPeople(L, n) {
    if (!(n > 0) || !L.table) return 0;
    if (n >= L.total) return L.tableKm;
    var t = L.table, lo = 0, hi = PEOPLE_STEPS;
    while (lo < hi) { var m = (lo + hi) >> 1; if (t[m] >= n) hi = m; else lo = m + 1; }
    if (lo === 0) return 0;
    var a = t[lo - 1], b = t[lo];
    var f = b > a ? (n - a) / (b - a) : 1;
    // Inside the first band, invert R² rather than a straight line.
    if (lo * L.dR <= L.radii[0] && L.pops[0] > 0) return L.radii[0] * Math.sqrt(Math.min(1, n / L.pops[0]));
    return (lo - 1 + f) * L.dR;
  }
  function landDistAt(it, lon, lat) {
    var A = landArea(it);
    if (!A) return null;
    var c = Math.floor((lon - A.lon) / A.dLon + A.n / 2);
    var r = Math.floor(A.n / 2 - (lat - A.lat) / A.dLat);
    if (r < 0 || c < 0 || r >= A.n || c >= A.n) return Infinity;
    return A.dist[r * A.n + c];
  }
  // A few population lookups at a time, so the service is not flooded.
  function lookupAll(fn, o, radii) {
    var out = new Array(radii.length), next = 0;
    function worker() {
      if (next >= radii.length) return Promise.resolve();
      var k = next++;
      return fn(o.lon, o.lat, radii[k]).then(function (v) { out[k] = v; return worker(); });
    }
    return Promise.all([worker(), worker(), worker()]).then(function () { return out; });
  }
  function requestLand(it) {
    var o = st.origin;
    if (!o || !it) return;
    var key = landKey(it);
    if (st.land && st.land.key === key) return;
    var seq = ++st.landSeq;
    var ext = extentKm(it);
    var spread = spreads(it);
    // Chemical and biological items use the same land and people lookup as the disease
    // simulator, so their death counts come from the same population layer.
    var wantPop = spread || isChem(it);
    st.land = { key: key, km: ext, status: "loading", popStatus: wantPop ? "loading" : "", area: null, total: 0 };
    var L = st.land;
    var G = root.GsaLand;
    var redraw = function () {
      if (seq !== st.landSeq || !st.origin) return;
      st.runs = {};
      st.anim = null;
      try { drawZones(null); } catch (err) { console.warn("hazard-sim drawZones", err); }
      flyToStep();
      renderHud();
    };
    if (!G) { L.status = "error"; L.popStatus = "error"; return; }
    G.prepare(o.lon, o.lat, ext * 1.05).then(function () {
      if (seq !== st.landSeq) return null;
      var A = G.area(o.lon, o.lat, ext, ext > 30 ? 128 : 96);
      L.area = A;
      L.status = A.onLand ? "ok" : "water";
      if (!A.onLand) { L.popStatus = wantPop ? "none" : ""; redraw(); return null; }
      buildAnnuli(L);
      var far = 0;
      for (var k = 0; k < A.dist.length; k += 1) if (isFinite(A.dist[k]) && A.radial[k] <= ext) far = Math.max(far, A.dist[k]);
      L.maxKm = Math.max(far, A.cellKm);
      redraw();
      if (!wantPop) return null;
      var fn = root.GsaWorldPop && root.GsaWorldPop.peopleInRadius;
      if (!fn) { L.popStatus = "error"; redraw(); return null; }
      return lookupAll(fn, o, L.radii).then(function (vals) {
        if (seq !== st.landSeq) return;
        var run = 0;
        L.pops = vals.map(function (v) { run = Math.max(run, Number(v) > 0 ? Number(v) : 0); return run; });
        buildPeopleTable(L);
        L.total = L.table[PEOPLE_STEPS];
        L.popStatus = L.total >= 1 ? "ok" : "none";
        redraw();
      }, function () {
        if (seq !== st.landSeq) return;
        L.popStatus = "error";
        redraw();
      });
    }).catch(function (err) {
      if (seq !== st.landSeq) return;
      console.warn("hazard-sim land", err);
      L.status = "error";
      if (wantPop) L.popStatus = "error";
      redraw();
    });
  }
  function requestAreaPop(it) {
    requestLand(it);
    if (spreads(it) || isChem(it)) { renderHud(); return; }
    var seq = ++st.popSeq;
    var o = st.origin;
    if (!it || !o) return;
    var spread = spreads(it);
    var outer = roundPopKm(outerKm(it));
    var inner = spread ? outer : roundPopKm(innerKm(it));
    var prev = st.pop;
    if (prev && prev.id === it.id && prev.lon === o.lon && prev.lat === o.lat && prev.km === outer && prev.innerKm === inner && prev.n > 0 && !prev.status) return;
    st.pop = { id: it.id, lon: o.lon, lat: o.lat, km: outer, innerKm: inner, n: null, innerN: null, status: "Looking up people inside " + (spread ? outer : inner) + " km…" };
    var fn = root.GsaWorldPop && root.GsaWorldPop.peopleInRadius;
    if (!fn) {
      st.pop = { id: it.id, lon: o.lon, lat: o.lat, km: outer, innerKm: inner, n: null, innerN: null, status: "Using the file's illustrative community. The population count is not available." };
      renderHud();
      return;
    }
    var jobs = [fn(o.lon, o.lat, spread ? outer : inner)];
    if (!spread && inner !== outer) jobs.push(fn(o.lon, o.lat, outer));
    Promise.all(jobs).then(function (vals) {
      if (seq !== st.popSeq || !st.origin) return;
      var innerN = vals[0];
      var outerN = vals.length > 1 ? vals[1] : vals[0];
      if (!(outerN > 0) && !(innerN > 0)) {
        st.pop = { id: it.id, lon: o.lon, lat: o.lat, km: outer, innerKm: inner, n: null, innerN: null, status: "No population estimate here. Using the file's illustrative community." };
      } else {
        st.pop = {
          id: it.id,
          lon: o.lon,
          lat: o.lat,
          km: outer,
          innerKm: inner,
          n: outerN > 0 ? Math.max(1, Math.round(outerN)) : null,
          innerN: innerN > 0 ? Math.max(1, Math.round(innerN)) : null,
          status: ""
        };
        st.runs = {};
      }
      if (st.origin) {
        try { drawZones(null); } catch (err) { console.warn("hazard-sim drawZones", err); }
      }
      renderHud();
    }).catch(function () {
      if (seq !== st.popSeq) return;
      st.pop = { id: it.id, lon: o.lon, lat: o.lat, km: outer, innerKm: inner, n: null, innerN: null, status: "The population number did not load. Using the file's illustrative community." };
      renderHud();
    });
  }

  // ------------------------------------------------------------------ timeline
  function setStep(i, opts) {
    var it = current();
    var n = timeline(it).length;
    if (!it || !n) return;
    if (!opts || !opts.fromPlay) stopPlay();
    var prev = st.step;
    st.step = Math.max(0, Math.min(n - 1, i));
    if (st.origin) {
      drawZones(opts && opts.instant ? null : prev);
      flyToStep(!opts || !opts.noFly ? true : false);
      // Release areas change size per stage, so their people are looked up again.
      // Spreading items look up the land and people once per place (requestLand).
      if (it.model && it.model.type === "none") requestAreaPop(it);
    }
    renderHud();
  }
  function stopPlay() {
    if (st.player) st.player.pause();
  }
  function togglePlay() {
    var it = current();
    if (!it || !st.origin || st.seq === "person" || !st.player) return;
    if (st.player.playing) { stopPlay(); renderHud(); return; }
    if (timeline(it).length < 2) return;
    flyToStep();
    st.player.play();
    renderHud();
  }
  function personSteps(it) { return it && Array.isArray(it.stages) ? it.stages : []; }
  function setPersonStep(i) {
    var n = personSteps(current()).length;
    if (!n) return;
    st.seq = "person";
    st.pstep = Math.max(0, Math.min(n - 1, i));
    renderHud();
  }
  function setSeq(seq) {
    st.seq = seq === "person" && personSteps(current()).length ? "person" : "spread";
    if (st.seq === "person") stopPlay();
    renderHud();
  }
  function stepBy(d) {
    if (st.seq === "person") { setPersonStep(st.pstep + d); return; }
    if (st.origin) setStep(st.step + d);
  }
  // ------------------------------------------------------------------ historical pandemics
  // Real pandemics from disease-history.js (Disease Simulator only). Picking one loads the matching
  // disease item and model option (care), sets the timeline length, flies to the real origin and plays
  // the spread there. The spread model, rings and counts are unchanged and stay illustrative.
  function histList() { return root.GsaDiseaseHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.mode === "disease" && st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function leaveHist() {
    if (!st.hist || st.hist === "custom") return;
    st.hist = "custom";
    st.histSeq += 1;
    paintHist();
  }
  function flyHistSite(h, done) {
    var v = viewer(), C = root.Cesium;
    var finished = false;
    var fin = function () { if (!finished) { finished = true; done(); } };
    if (!v || !C) { fin(); return; }
    try {
      v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(h.site[1], Math.max(-80, h.site[0] - (isPhone() ? 9 : 0)), 4.5e6), duration: 2.2, complete: fin, cancel: fin });
    } catch (e) { fin(); }
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h || st.mode !== "disease" || !catalogEntry(h.item)) {
      leaveHist();
      renderHud();
      return false;
    }
    stopPlay();
    clearOrigin();
    hideCard();
    st.hist = h.id;
    var seq = (st.histSeq += 1);
    st.hudClosed = false;
    st.runFold = false;
    var info = $("hz-histinfo");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    var hud = $("hz-hud");
    if (hud) { try { hud.scrollTop = 0; } catch (e) {} }
    Promise.resolve(selectItem(h.item)).then(function () {
      if (seq !== st.histSeq || st.mode !== "disease") return;
      var it = current();
      if (!it || st.sel.disease !== h.item) return;
      if (h.care && it.model && it.model.care && it.model.care[h.care]) st.care[it.id] = h.care;
      var r = root.GsaSimUI.clampLength(h.span.n, h.span.unit, MAX_DAYS, HZ_UNITS);
      setSpan(Math.max(2, r.days), r.text, r);
      flyHistSite(h, function () {
        if (seq !== st.histSeq || st.mode !== "disease" || current() !== it) return;
        placeAt(h.site[1], h.site[0]);
        if (st.player && !st.player.playing && timeline(it).length > 1) st.player.play();
        renderHud();
      });
    });
    renderHud();
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var entry = catalogEntry(h.item);
    var it = st.items[h.item];
    var care = it && it.model && it.model.care && it.model.care[h.care] ? it.model.care[h.care].label : h.care;
    var span = root.GsaSimUI.clampLength(h.span.n, h.span.unit, MAX_DAYS, HZ_UNITS).text;
    var set = (entry ? entry.name : h.item) + " · " + care + " · " + span + " timeline, starting at the origin";
    var rows = f("Pathogen", h.pathogen) + f("Years", h.date) + f("Origin", h.location) + f("Spread route", h.spread) +
      f("Deaths", h.deaths) + f("R0 (spread)", h.r0) + f("Fatality", h.cfr) + f("Incubation", h.incubation) +
      f("How it ended", h.ended) + f("Simulator settings", set);
    var note = "The colored rings and counts are the simulator's simple spread model for one case in an illustrative community at today's population, not the historical toll. Pins mark other historical outbreaks of this disease.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintHist() {
    var box = $("hz-histpick");
    if (!box || !st.histDrop) return;
    var on = st.mode === "disease" && histList().length > 0 && Boolean(st.catalog) && !st.error;
    box.hidden = !on;
    if (!on) return;
    var h = curHist();
    // Repaint the picker only when it changes, so its open list is not rebuilt on every render.
    var sig = (h ? h.id : "custom") + "|" + histList().length;
    if (st.histSig !== sig) {
      st.histSig = sig;
      st.histDrop.render({
        items: [{ id: "custom", name: "Custom", sub: "Pick your own disease and place" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
        selected: h ? h.id : "custom",
        label: h ? { name: h.name, sub: h.sub } : { name: "Custom", sub: "Historical pandemics" }
      });
    }
    var info = $("hz-histinfo");
    if (!info) return;
    info.hidden = !h;
    var key = h ? h.id + (st.items[h.item] ? "+" : "") : "";
    if (info.getAttribute("data-hz-hist") !== key) { info.setAttribute("data-hz-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
  }

  // ------------------------------------------------------------------ historical chemical attacks
  // Real battles from chem-bio-history.js (Chemical & Biological mode only). Picking one loads the
  // closest agent, flies to the real site, places the release there and plays the simulator's own
  // timeline. A dashed arrow shows the historical wind (drawing only). The release areas, rings,
  // people and death math are unchanged; the card carries the historical figures.
  function chemHistList() { return root.GsaChemBioHistory || []; }
  function chemHistById(id) { var L = chemHistList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curChemHist() { return st.mode === "chembio" && st.chist && st.chist !== "custom" ? chemHistById(st.chist) : null; }
  function chemWindClear() {
    var v = viewer();
    if (v) st.chistEnts.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    st.chistEnts = [];
    requestRender();
  }
  function chemDest(lon, lat, brg, km) {
    var b = brg * Math.PI / 180;
    return { lon: lon + km * Math.sin(b) / (111.2 * Math.max(0.2, Math.cos(lat * Math.PI / 180))), lat: lat + km * Math.cos(b) / 111.2 };
  }
  function chemCompass(deg) { return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }
  function drawChemWind(h, it) {
    chemWindClear();
    var v = viewer(), C = root.Cesium;
    if (!v || !C || !h.wind || h.wind.fromDeg == null) return;
    var km = Math.max(1.5, Math.min(60, maxOuterKm(it) * 1.25));
    var lon = h.site[1], lat = h.site[0], to = (h.wind.fromDeg + 180) % 360;
    var a = chemDest(lon, lat, h.wind.fromDeg, km * 0.6), b = chemDest(lon, lat, to, km);
    var add = function (o) { var e = v.entities.add(o); st.chistEnts.push(e); return e; };
    add({ polyline: { positions: C.Cartesian3.fromDegreesArray([a.lon, a.lat, b.lon, b.lat]), width: 9, clampToGround: true,
      material: new C.PolylineArrowMaterialProperty(C.Color.fromCssColorString("#12b76a").withAlpha(0.85)) } });
    add({ position: C.Cartesian3.fromDegrees(a.lon, a.lat), label: { text: "Historical wind from " + chemCompass(h.wind.fromDeg) + (h.wind.kmh ? " · about " + h.wind.kmh + " km/h" : ""),
      font: "12px 'IBM Plex Mono', monospace", fillColor: C.Color.fromCssColorString("#d7e6ea"), outlineColor: C.Color.fromCssColorString("#0b1218"), outlineWidth: 3,
      style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, -8), disableDepthTestDistance: NEAR_NO_DEPTH } });
    requestRender();
  }
  function leaveChemHist() {
    if (!st.chist || st.chist === "custom") return;
    st.chist = "custom";
    st.chistSeq += 1;
    chemWindClear();
    paintChemHist();
  }
  function applyChemHist(id) {
    var h = chemHistById(id);
    if (!h || st.mode !== "chembio" || !catalogEntry(h.agent)) {
      var was = Boolean(curChemHist());
      leaveChemHist();
      if (was) clearOrigin();
      renderHud();
      return false;
    }
    stopPlay();
    chemWindClear();
    clearOrigin();
    hideCard();
    st.chist = h.id;
    var seq = (st.chistSeq += 1);
    st.hudClosed = false;
    st.runFold = false;
    var hud = $("hz-hud");
    if (hud) { try { hud.scrollTop = 0; } catch (e) {} }
    var go = function () {
      if (seq !== st.chistSeq || st.mode !== "chembio" || st.sel.chembio !== h.agent || !current()) return;
      placeAt(h.site[1], h.site[0]);
      drawChemWind(h, current());
      // Replay the release after the camera arrives.
      setTimeout(function () {
        if (seq !== st.chistSeq || !st.origin || !st.player || st.player.playing) return;
        if (timeline(current()).length > 1) togglePlay();
      }, 1500);
    };
    var p = selectItem(h.agent);
    if (p && p.then) p.then(go); else go();
    renderHud();
    return true;
  }
  function chemHistHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var entry = catalogEntry(h.agent);
    var rows = f("Date", h.date) + f("Location", h.location) + f("Agent", h.agentText) + f("Release", h.release) +
      f("Wind", h.wind ? h.wind.text : "") + f("Casualties", h.casualties) + f("Tactical impact", h.impact) + f("Outcome", h.outcome) +
      f("Simulator settings", (entry ? entry.name : h.agent) + " released at the historical site");
    var note = "The green arrow shows the historical wind and is drawing only. The release areas, cloud, rings and counts are the simulator's own model for this agent with today's population, not the historical toll or the real size of the attack.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintChemHist() {
    var pick = $("hz-chistpick"), info = $("hz-chist");
    var on = st.mode === "chembio" && chemHistList().length > 0;
    if (pick) pick.hidden = !on;
    var h = curChemHist();
    if (on && st.chistDrop) {
      // Repaint the picker only when it changes, so its open list is not rebuilt every frame.
      var sig = (h ? h.id : "custom") + "|" + chemHistList().length;
      if (st.chistSig !== sig) {
        st.chistSig = sig;
        st.chistDrop.render({
          items: [{ id: "custom", name: "Custom", sub: "Pick your own agent and place" }].concat(chemHistList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
          selected: h ? h.id : "custom",
          label: h ? { name: h.name, sub: h.sub } : { name: "Custom", sub: "Historical chemical attacks" }
        });
      }
    }
    if (info) {
      info.hidden = !(on && h);
      var key = on && h ? h.id : "";
      if (info.getAttribute("data-hz-chist") !== key) { info.setAttribute("data-hz-chist", key); info.innerHTML = key ? chemHistHtml(h) : ""; }
    }
  }

  // ------------------------------------------------------------------ selection + activation
  function selectItem(id) {
    stopPlay();
    var mode = modeOf(id);
    if (!mode) return;
    st.sel[mode] = id;
    st.error = "";
    var entry = catalogEntry(id);
    if (entry) st.group[mode] = entry.group;
    hideCard();
    renderHud();
    return loadItem(id).then(function () {
      if (st.mode !== mode || st.sel[mode] !== id) return;
      st.error = "";
      st.step = 0;
      st.pstep = 0;
      try {
        if (st.origin) { drawZones(null); flyToStep(); }
      } catch (err) {
        console.warn("hazard-sim drawZones", err);
      }
      try {
        drawHistory();
      } catch (err) {
        console.warn("hazard-sim drawHistory", err);
      }
      renderHud();
    }).catch(function (err) {
      console.warn("hazard-sim loadItem", err);
      if (st.mode !== mode || st.sel[mode] !== id) return;
      st.error = "Could not load this item. Try again.";
      renderHud();
    });
  }

  function tornadoOn() { return Boolean(root.GsaTornadoSim && root.GsaTornadoSim.isOn()); }
  function simRegistry() { return root.GsaSimRegistry || null; }
  function registered(mode) {
    var R = simRegistry();
    if (!mode || !R || !R.get || (R.builtin && R.builtin(mode))) return null;
    return R.get(mode);
  }
  function registryOff() {
    var R = simRegistry();
    if (R && R.offExcept) { try { R.offExcept(null); } catch (e) {} }
  }
  function setActive(mode, on) {
    if (mode === "tornado") {
      if (on) registryOff();
      if (root.GsaTornadoSim) root.GsaTornadoSim.setActive(on);
      return;
    }
    var regApi = registered(mode);
    if (regApi) {
      if (on) {
        if (tornadoOn()) root.GsaTornadoSim.setActive(false);
        if (st.mode) { deactivate(); render(); }
        if (root.GsaMap && root.GsaMap.isOn && root.GsaMap.isOn("effects")) {
          try { root.GsaMap.setLayer("effects", false); } catch (e) {}
        }
        var R = simRegistry();
        if (R && R.offExcept) R.offExcept(mode);
        regApi.setActive(true);
      } else if (regApi.setActive) {
        regApi.setActive(false);
      }
      return;
    }
    if (MODES.indexOf(mode) === -1) return;
    mount();
    if (on) {
      registryOff();
      if (st.mode && st.mode !== mode) deactivate();
      if (tornadoOn()) root.GsaTornadoSim.setActive(false);
      // One simulator at a time: the Nuke Simulator also listens for globe taps.
      if (root.GsaMap && root.GsaMap.isOn && root.GsaMap.isOn("effects")) {
        try { root.GsaMap.setLayer("effects", false); } catch (e) {}
      }
      st.mode = mode;
      st.hudClosed = false;
      // Start loading the red spread picture now, so it shows from the first Run.
      if (mode === "disease" && root.GsaDiseaseFx) root.GsaDiseaseFx.preload();
      // Same for the chemical and biological cloud.
      if (mode === "chembio" && root.GsaChemBioFx) root.GsaChemBioFx.preload();
      if (st.drop) st.drop.setOpen(false);
      if (st.bioDrop) st.bioDrop.setOpen(false);
      render();
      loadCatalog().then(function () {
        if (st.mode !== mode) return;
        var sel = st.sel[mode];
        if (!sel || !catalogEntry(sel)) {
          var first = itemsFor(mode, mode === "chembio" ? st.group.chembio : null)[0] || itemsFor(mode)[0];
          sel = first ? first.id : null;
        }
        if (sel) st.sel[mode] = sel;
        if (st.drop) st.drop.setOpen(false);
        render();
        if (sel) selectItem(sel);
      }).catch(function () { render(); });
    } else if (st.mode === mode) {
      deactivate();
      render();
    }
  }
  function deactivate() {
    leaveChemHist();
    st.hist = "custom";
    st.histSeq += 1;
    clearOrigin();
    removeEnts(st.histEnts);
    removeEnts(st.pinEnts);
    hideCard();
    st.mode = null;
    requestRender();
  }
  // clearOwn: only Disease and Chemical & Biological. clearAll also turns off the Tornado Simulator.
  function clearOwn() { if (st.mode) { deactivate(); render(); } }
  function clearAll() {
    clearOwn();
    if (root.GsaTornadoSim) root.GsaTornadoSim.clearAll();
    var R = simRegistry();
    if (R && R.clearAll) { try { R.clearAll(); } catch (e) {} }
  }
  function isOn(mode) {
    if (mode === "tornado") return tornadoOn();
    var regApi = registered(mode);
    if (regApi) return Boolean(regApi.isOn && regApi.isOn());
    if (mode) return st.mode === mode;
    var R = simRegistry();
    return Boolean(st.mode) || tornadoOn() || Boolean(R && R.anyOn && R.anyOn());
  }

  function ownsPick(position) {
    if (tornadoOn()) return root.GsaTornadoSim.ownsPick(position);
    var R = simRegistry();
    if (R && R.anyOn && R.anyOn()) return Boolean(R.ownsPick && R.ownsPick(position));
    var v = viewer();
    if (!st.mode || !v || !position) return false;
    var hits = drillHits(position);
    for (var i = 0; i < hits.length; i += 1) {
      var ent = hitEntity(hits[i]);
      if (ent && ent._hz && st.source && st.source.entities.contains(ent)) return true;
    }
    return false;
  }

  // Called by cesium.js on a globe tap after other pins had their chance.
  function handleClick(position) {
    if (tornadoOn()) return root.GsaTornadoSim.handleClick(position);
    var R = simRegistry();
    if (R && R.anyOn && R.anyOn()) return Boolean(R.handleClick && R.handleClick(position));
    var v = viewer();
    if (!st.mode || !v || !position) return false;
    var it = current();
    if (!it) return false;
    var hits = drillHits(position);
    var ent = null;
    for (var hi = 0; hi < hits.length; hi += 1) {
      var cand = hitEntity(hits[hi]);
      if (cand && cand._hz) { ent = cand; break; }
    }
    if (ent && ent._hz) {
      if (ent._hz.type === "history") { openHistory(it, ent._hz.history); return true; }
      if (ent._hz.type === "pin") { openPin(it, ent._hz.cat, ent._hz.pin); return true; }
      if (ent._hz.type === "about" || ent._hz.type === "step") { openAbout(it); return true; }
    }
    var cart = v.camera.pickEllipsoid(position, v.scene.globe.ellipsoid);
    if (!cart && v.camera.getPickRay && v.scene.globe && v.scene.globe.pick) {
      var ray = v.camera.getPickRay(position);
      if (ray) cart = v.scene.globe.pick(ray, v.scene);
    }
    if (!cart) return false;
    var carto = root.Cesium.Cartographic.fromCartesian(cart);
    var lon = root.Cesium.Math.toDegrees(carto.longitude);
    var lat = root.Cesium.Math.toDegrees(carto.latitude);
    if (st.origin) {
      var landD = landDistAt(it, lon, lat);
      var d = landD == null ? distKm(st.origin, { lon: lon, lat: lat }) : landD;
      var zones = (it.zones || []).filter(function (z) { return kmOf(it, z) > 0; })
        .sort(function (a, b) { return kmOf(it, a) - kmOf(it, b); });
      for (var i = 0; i < zones.length; i += 1) {
        if (d <= kmOf(it, zones[i])) { openZone(it, zones[i]); return true; }
      }
    }
    hideCard();
    leaveHist();
    leaveChemHist();
    return setAim(lon, lat);
  }

  // A map tap only marks the place. Nothing runs until Run simulation (like Launch Nuke).
  function clearAim() {
    st.aim = null;
    if (st.aimEnt && st.source) { try { st.source.entities.remove(st.aimEnt); } catch (e) {} }
    st.aimEnt = null;
  }
  function setAim(lon, lat) {
    if (!current()) return false;
    clearAim();
    st.aim = { lon: lon, lat: lat, land: root.GsaLand ? null : true };
    var aim = st.aim;
    // The spread only covers land, so a spot on water cannot start a run.
    if (root.GsaLand) {
      root.GsaLand.prepare(lon, lat, 4).then(function () {
        if (st.aim !== aim) return;
        aim.land = Boolean(root.GsaLand.snap(lon, lat, 1.8));
        renderHud();
      }).catch(function () { if (st.aim === aim) { aim.land = true; renderHud(); } });
    }
    var C = root.Cesium;
    var src = ensureSource();
    if (src && C) {
      st.aimEnt = src.entities.add({
        position: C.Cartesian3.fromDegrees(lon, lat),
        point: { pixelSize: 12, color: C.Color.fromCssColorString("#0b1218").withAlpha(0.6), outlineColor: C.Color.fromCssColorString("#5eead4"), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: root.GsaSimUI.placeText(lon, lat), font: "12px IBM Plex Mono, monospace", fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -20), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
    }
    st.hudClosed = false;
    requestRender();
    renderHud();
    return true;
  }
  function runAtAim() {
    var a = st.aim;
    if (!a || !current() || a.land !== true) return false;
    stopPlay();
    clearAim();
    return placeAt(a.lon, a.lat);
  }

  function init(options) {
    ctx = options || ctx;
    if (root.GsaTornadoSim) { try { root.GsaTornadoSim.init(options); } catch (e) { console.warn("Tornado Simulator init failed", e); } }
    var R = simRegistry();
    if (R && R.initAll) { try { R.initAll(options); } catch (e) { console.warn("Simulator registry init failed", e); } }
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
    clearOwn: clearOwn,
    handleClick: handleClick,
    hideHud: hideHud,
    ownsPick: ownsPick,
    render: render,
    selectItem: selectItem,
    placeAt: placeAt,
    setStep: setStep,
    setNukePins: setNukePins,
    // Camera and pin helpers (used by the QA script).
    flyTo: function (lon, lat, km) {
      var v = viewer();
      if (v) v.camera.flyTo({ destination: root.Cesium.Cartesian3.fromDegrees(lon, lat, (km || 2000) * 1000), duration: 0.8 });
    },
    screenXY: function (lon, lat) {
      var v = viewer();
      if (!v) return null;
      var w = root.Cesium.SceneTransforms.worldToWindowCoordinates(v.scene, root.Cesium.Cartesian3.fromDegrees(lon, lat));
      return w ? { x: w.x, y: w.y } : null;
    },
    pinXY: function (name) {
      var v = viewer();
      if (!v) return null;
      var all = (st.source ? st.source.entities.values : []).concat(st.nuke.source ? st.nuke.source.entities.values : []);
      var e = all.filter(function (x) { return x.name === name && (x._nk || (x._hz && x._hz.type === "pin")); })[0];
      if (!e) return null;
      var w = root.Cesium.SceneTransforms.worldToWindowCoordinates(v.scene, e.position.getValue(v.clock.currentTime));
      return w ? { x: w.x, y: w.y } : null;
    },
    pinLonLat: function (name) {
      var all = (st.source ? st.source.entities.values : []).concat(st.nuke.source ? st.nuke.source.entities.values : []);
      var e = all.filter(function (x) { return x.name === name && (x._nk || (x._hz && x._hz.type === "pin")); })[0];
      if (!e || !root.Cesium) return null;
      var c = root.Cesium.Cartographic.fromCartesian(e.position.getValue(root.Cesium.JulianDate.now()));
      return { lon: root.Cesium.Math.toDegrees(c.longitude), lat: root.Cesium.Math.toDegrees(c.latitude) };
    },
    ownsNukePick: ownsNukePick,
    handleNukeClick: handleNukeClick,
    setSeq: setSeq,
    setPersonStep: setPersonStep,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    chemHistory: { list: chemHistList, apply: applyChemHist, current: function () { return st.chist; } },
    state: function () {
      var cur = current();
      return { counter: cur && st.origin ? counterLine(cur) : null, popN: st.pop && st.pop.id === (cur && cur.id) ? st.pop.n : null, popStatus: st.pop && st.pop.id === (cur && cur.id) ? st.pop.status : "", care: cur ? careKey(cur) : null, steps: cur ? timeline(cur).length : 0, mode: st.mode, selected: st.mode ? st.sel[st.mode] : null, origin: st.origin, seq: st.seq, pstep: st.pstep, ringKm: cur && st.origin ? Math.round(outerKm(cur) * 100) / 100 : null, ringsKm: cur ? timeline(cur).map(function (x, k) { return Math.round(outerKm(cur, k) * 100) / 100; }) : [], step: st.step, stepLabel: current() && st.origin ? stepOf(current()).label : null, loaded: Object.keys(st.items), catalog: Boolean(st.catalog), error: st.error, history: st.histEnts.length, pins: st.pinEnts.length, nukePins: st.nuke.source ? st.nuke.source.entities.values.length : 0, nukeOn: st.nuke.on, zones: st.zoneEnts.length, land: st.land ? { status: st.land.status, popStatus: st.land.popStatus, total: Math.round(st.land.total || 0), maxKm: st.land.maxKm } : null, aimLand: st.aim ? st.aim.land : null, counterFull: cur && st.origin ? counterAt(cur) : null };
    }
  };
})(window);
