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
  // Markers skip the depth test only when the camera is near, so far-side ones stay hidden behind the globe.
  var NEAR_NO_DEPTH = 1.2e6;
  var CATALOG_URL = "/sims/catalog.json?v=20261203c1";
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
    spanDays: 14, // 0 keeps the item's saved stages. Otherwise play this many days.
    stepDays: 1,
    playing: false,
    listOpen: false, // true while the Choose disease / Choose weapon menu is open
    pop: null,
    popSeq: 0,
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
      '<div class="hz-drop" id="hz-drop">' +
      '  <button type="button" class="hz-drop-btn" id="hz-drop-btn" aria-expanded="false" aria-controls="hz-drop-menu">' +
      '    <span id="hz-drop-label" class="hz-drop-label">Choose disease</span><span class="hz-drop-caret" aria-hidden="true"></span></button>' +
      '  <div class="hz-drop-menu" id="hz-drop-menu" hidden>' +
      '    <div class="hz-tabs" id="hz-tabs" role="tablist"></div>' +
      '    <div class="hz-list" id="hz-list"></div>' +
      "  </div></div>" +
      '<div class="hz-detail" id="hz-detail" hidden>' +
      '  <dl class="hz-facts" id="hz-facts"></dl>' +
      '  <div class="hz-actions">' +
      '    <button type="button" class="effects-go hz-btn" id="hz-about">About</button>' +
      '    <button type="button" class="effects-go hz-btn" id="hz-clear" disabled>Clear map</button>' +
      "  </div>" +
      '  <p class="hz-place" id="hz-place"></p>' +
      '  <div class="hz-stages" id="hz-stages" hidden>' +
      '    <div class="hz-seq" id="hz-seq" role="tablist" aria-label="Sequence">' +
      '      <button type="button" role="tab" class="hz-seg" data-hz-seq="person">Person</button>' +
      '      <button type="button" role="tab" class="hz-seg" data-hz-seq="spread">Spread</button></div>' +
      '    <div class="hz-stage-head"><span id="hz-stages-title"></span>' +
      '      <span class="hz-nav"><button type="button" class="hz-play" id="hz-run" hidden>Play</button>' +
      '      <button type="button" class="hz-play hz-arrow" id="hz-prev" aria-label="Previous stage">‹</button>' +
      '      <span class="hz-step-count" id="hz-step-count"></span>' +
      '      <button type="button" class="hz-play hz-arrow" id="hz-next" aria-label="Next stage">›</button></span></div>' +
      '    <div class="hz-chips hz-steps" id="hz-chips" role="tablist"></div>' +
      '    <div class="hz-span" id="hz-span" hidden></div>' +
      '    <div class="hz-care" id="hz-care" role="group" aria-label="Care" hidden></div>' +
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

    $("hz-close").addEventListener("click", function () { st.hudClosed = true; renderHud(); });
    reopen.addEventListener("click", function () { st.hudClosed = false; renderHud(); });
    $("hz-card-close").addEventListener("click", hideCard);
    $("hz-about").addEventListener("click", function () { var it = current(); if (it) openAbout(it); });
    $("hz-clear").addEventListener("click", function () { clearOrigin(); renderHud(); });
    $("hz-run").addEventListener("click", function () { togglePlay(); });
    $("hz-prev").addEventListener("click", function () { stopPlay(); stepBy(-1); });
    $("hz-next").addEventListener("click", function () { stopPlay(); stepBy(1); });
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
    $("hz-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-group]");
      if (!b || !st.mode) return;
      st.group[st.mode] = b.getAttribute("data-hz-group");
      st.listOpen = true;
      renderHud();
    });
    $("hz-drop-btn").addEventListener("click", function () {
      st.listOpen = !st.listOpen;
      renderHud();
    });
    document.addEventListener("click", function (e) {
      var drop = $("hz-drop");
      if (!drop || !st.listOpen) return;
      if (e.target && (drop.contains(e.target) || !e.target.isConnected)) return;
      st.listOpen = false;
      renderHud();
    });
    $("hz-list").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-item]");
      if (!b) return;
      st.listOpen = false;
      var hud = $("hz-hud");
      if (hud) hud.scrollTop = 0;
      selectItem(b.getAttribute("data-hz-item"));
    });
    $("hz-care").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-care]");
      var it = current();
      if (!b || !it) return;
      setCare(it, b.getAttribute("data-hz-care"));
    });
    $("hz-span").addEventListener("click", function (e) {
      var span = e.target.closest("[data-hz-span]");
      if (span) { setSpan(Number(span.getAttribute("data-hz-span"))); return; }
      var inc = e.target.closest("[data-hz-inc]");
      if (inc) setInc(Number(inc.getAttribute("data-hz-inc")));
    });
    $("hz-counter").addEventListener("click", function (e) {
      if (!e.target.closest("[data-hz-model]")) return;
      var it = current();
      if (it) openModel(it);
    });
    $("hz-chips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hz-step]");
      if (b && !b.disabled) { setStep(Number(b.getAttribute("data-hz-step"))); return; }
      var pb = e.target.closest("[data-hz-pstep]");
      if (pb) setPersonStep(Number(pb.getAttribute("data-hz-pstep")));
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

  function revealInMenu(menu, el) {
    if (!menu || !el) return;
    var menuRect = menu.getBoundingClientRect();
    var itemRect = el.getBoundingClientRect();
    if (itemRect.top < menuRect.top) menu.scrollTop -= menuRect.top - itemRect.top;
    else if (itemRect.bottom > menuRect.bottom) menu.scrollTop += itemRect.bottom - menuRect.bottom;
  }
  function selectionHtml() {
    var noun = st.mode === "disease" ? "disease" : "weapon";
    var entry = (st.mode && st.sel[st.mode]) ? catalogEntry(st.sel[st.mode]) : null;
    var name = entry && entry.name;
    var sub = (entry && entry.class) || "";
    if (!name) {
      var it = current();
      if (it && it.name) name = it.name;
    }
    if (!name) return "Choose " + noun;
    return "<strong>" + esc(name) + "</strong>" + (sub ? "<em>" + esc(sub) + "</em>" : "");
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
      if ($("hz-drop-menu")) $("hz-drop-menu").hidden = true;
      $("hz-tabs").hidden = true;
      $("hz-tabs").innerHTML = "";
      $("hz-list").hidden = true;
      $("hz-list").innerHTML = "";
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
    var menu = $("hz-drop-menu");
    if (menu) menu.hidden = !st.listOpen;
    if ($("hz-drop-btn")) $("hz-drop-btn").setAttribute("aria-expanded", st.listOpen ? "true" : "false");
    if ($("hz-drop-label")) $("hz-drop-label").innerHTML = selectionHtml();
    $("hz-tabs").hidden = groups.length < 2;
    $("hz-tabs").innerHTML = groups.length < 2 ? "" : groups.map(function (gr) {
      var n = itemsFor(st.mode, gr.id).length;
      return '<button type="button" role="tab" class="hz-tab' + (gr.id === g ? " on" : "") + '" data-hz-group="' + attr(gr.id) + '" aria-selected="' + (gr.id === g) + '">' +
        esc(gr.label) + ' <em>' + n + "</em></button>";
    }).join("");
    var list = itemsFor(st.mode, groups.length < 2 ? null : g);
    var sel = st.sel[st.mode];
    $("hz-list").hidden = false;
    $("hz-list").innerHTML = list.length ? list.map(function (e) {
      return '<button type="button" class="hz-item' + (e.id === sel ? " on" : "") + '" data-hz-item="' + attr(e.id) + '" aria-pressed="' + (e.id === sel) + '">' +
        "<strong>" + esc(e.name) + "</strong><em>" + esc(e.class || "") + "</em></button>";
    }).join("") : '<p class="hz-empty">Coming in a later phase.</p>';
    if (st.listOpen && menu) revealInMenu(menu, menu.querySelector(".hz-item.on"));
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
    $("hz-clear").disabled = !st.origin;
    $("hz-place").textContent = st.origin
      ? "Tap a zone or a historical marker for details. Tap outside the zones to move the " + (st.mode === "disease" ? "case." : "incident.")
      : (isPhone() ? "Tap" : "Click") + " the globe to place an illustrative " + (st.mode === "disease" ? "case" : "incident") + ".";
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
      $("hz-prev").disabled = pi <= 0;
      $("hz-next").disabled = pi >= pSteps.length - 1;
      $("hz-step-count").textContent = (pi + 1) + " / " + pSteps.length;
      $("hz-chips").innerHTML = pSteps.map(function (p, i) {
        return '<button type="button" role="tab" class="hz-chip hz-step' + (i === pi ? " on" : "") + (i < pi ? " done" : "") + '" data-hz-pstep="' + i + '" aria-selected="' + (i === pi) + '">' + esc(p.label) + "</button>";
      }).join("");
      var ps = pSteps[pi];
      $("hz-stage-text").innerHTML = '<p class="hz-when">' + esc(ps.label) + (ps.when ? " · " + esc(ps.when) : "") + "</p><p>" + esc(ps.text) + "</p>";
      $("hz-care").hidden = true;
      $("hz-counter").hidden = true;
      if ($("hz-span")) $("hz-span").hidden = true;
      if ($("hz-run")) $("hz-run").hidden = true;
      $("hz-timeline-note").textContent = "One patient's course, for general public-health education only. It does not change the rings; switch to Spread for the map.";
      return;
    }
    $("hz-stages-title").textContent = plain(it.timeline_title || "Over time");
    var runBtn = $("hz-run");
    if (runBtn) {
      var canPlay = spreads(it) && steps.length > 1 && st.seq !== "person";
      runBtn.hidden = !canPlay;
      runBtn.disabled = !st.origin;
      runBtn.textContent = st.playing ? "Pause" : "Play";
      runBtn.setAttribute("aria-pressed", st.playing ? "true" : "false");
    }
    $("hz-prev").disabled = !st.origin || st.step <= 0;
    $("hz-next").disabled = !st.origin || st.step >= steps.length - 1;
    $("hz-step-count").textContent = st.origin && steps.length ? (st.step + 1) + " / " + steps.length : "";
    var chipIdx = steps.map(function (s, i) { return i; });
    if (chipIdx.length > 16) {
      var around = {};
      around[0] = true;
      around[chipIdx.length - 1] = true;
      for (var ci = Math.max(0, st.step - 2); ci <= Math.min(chipIdx.length - 1, st.step + 2); ci += 1) around[ci] = true;
      chipIdx = chipIdx.filter(function (i) { return around[i]; });
    }
    $("hz-chips").innerHTML = chipIdx.map(function (i) {
      var s = steps[i];
      var on = st.origin && i === st.step;
      var done = st.origin && i < st.step;
      return '<button type="button" role="tab" class="hz-chip hz-step' + (on ? " on" : "") + (done ? " done" : "") + '" data-hz-step="' + i + '" aria-selected="' + Boolean(on) + '"' + (st.origin ? "" : " disabled") + ">" +
        esc(s.label) + "</button>";
    }).join("");
    var s = st.origin ? steps[st.step] : null;
    $("hz-stage-text").innerHTML = s
      ? '<p class="hz-when">' + esc(stepWhen(it, s)) + "</p><p>" + esc(s.caption) + "</p>" +
        (s.cohorts && it.model && it.model.cohorts
          ? '<p class="hz-cohort-note">' + esc(it.model.cohorts.note) + "</p><p class=\"hz-treat-note\">" + esc(it.model.cohorts.treatment_note) + "</p>"
          : "")
      : '<p class="hz-muted">Place a ' + (st.mode === "disease" ? "case" : "incident") + " first. The rings start at " + esc(steps[0] ? stepWhen(it, steps[0]) : "Day 1") + ", then tap each stage or use the arrows.</p>";
    var cares = it.model && it.model.care ? Object.keys(it.model.care) : [];
    $("hz-care").hidden = cares.length < 2;
    $("hz-care").innerHTML = cares.map(function (k) {
      var on = k === careKey(it);
      return '<button type="button" class="hz-tab' + (on ? " on" : "") + '" data-hz-care="' + attr(k) + '" aria-pressed="' + on + '">' + esc(it.model.care[k].label || k) + "</button>";
    }).join("");
    var cnt = $("hz-counter");
    renderSpan(it);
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
    } else if (it.model && it.model.type === "none") {
      var rate = areaDeathRate(it);
      var deaths = areaDeaths(it, rate);
      var inside = areaInside(it);
      cnt.hidden = false;
      cnt.innerHTML =
        '<div class="hz-counter-row"><span><em>Deaths</em><strong>' + esc(deaths || "—") + "</strong></span>" +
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
    if (!st.mode) return;
    st.hudClosed = true;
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
        "<li>Illustrative community N = " + esc(Number(m.population).toLocaleString("en-US")) + ", starting with " + esc(m.seed_cases || 1) + " case</li>" +
        "<li>Deaths = cumulative infections × case-fatality rate</li></ul>" +
        (m.rings && m.rings.note ? "<h3>Ring size</h3><p>" + esc(m.rings.note) + "</p>" : "") +
        (m.cohorts ? "<h3>Ring labels</h3><p>" + esc(m.cohorts.note) + "</p><p>" + esc(m.cohorts.treatment_note) + "</p>" : "") +
        listHtml("Care options", rows) +
        listHtml("Assumptions", m.assumptions) +
        sourcesHtml({ sources: m.sources || [] });
    } else {
      var rate = areaDeathRate(it);
      html = '<p class="hz-card-kicker">' + esc(it.name) + "</p><p><strong>" + esc(m.label || "Does not spread person to person (C = 0)") + "</strong></p>" +
        "<h3>Death rate</h3><p>" + esc(rate ? rate.text : "This file does not store a death rate.") + "</p>" +
        "<h3>Blast area</h3><p>The death figure uses the people inside the smallest ring, the release area. It does not run a week, month, or year spread. " +
        (rate && rate.kind !== "words"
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
  function daySteps(it) {
    if (!spreads(it) || !(st.spanDays > 0)) return null;
    var span = Math.max(1, Math.min(MAX_DAYS, Math.round(st.spanDays)));
    var step = Math.max(1, Math.round(st.stepDays) || 1);
    var list = [dayStep(1, span)];
    for (var d = step; d < span; d += step) {
      if (d !== 1) list.push(dayStep(d, span));
    }
    if (list[list.length - 1].day !== span) list.push(dayStep(span, span));
    return list;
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
    // The file plants one case in its illustrative community. Plant that same
    // share of cases among the people who live in this ring. Ring sizes stay
    // on the unscaled model (runModel with no options).
    var fileN = Math.max(1, Number(it.model && it.model.population) || 1);
    var localN = communitySize(it);
    var fileSeed = Math.max(1, Number(it.model.seed_cases) || 1);
    var seed = Math.min(localN, fileSeed * localN / fileN);
    var r = runModel(it, { n: localN, seed: seed });
    if (!r) return null;
    var day = Math.max(0, Math.min(r.cum.length - 1, stepDayIndex(it, step)));
    var inf = r.cum[day];
    var prev = day > 0 ? r.cum[day - 1] : 0;
    return {
      infections: approx(inf),
      deaths: deathCount(inf * r.cfr),
      spread: approx(Math.max(0, inf - prev)),
      cfr: r.cfr,
      C0: r.C0,
    };
  }
  function counterLine(it, i) {
    if (spreads(it)) {
      var c = counterAt(it, i);
      return c ? c.deaths + (c.deaths === "1" || c.deaths === "under 1" ? " death · " : " deaths · ") + c.infections + (c.infections === "1" ? " infection" : " infections") : "";
    }
    if (it && it.model && it.model.type === "none") {
      var rate = areaDeathRate(it);
      var deaths = areaDeaths(it, rate);
      if (deaths) return deaths + " deaths in the release area";
      if (rate) return "Death rate " + rateShort(rate) + " in the release area";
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
      var pop = st.pop;
      if (pop && pop.id === it.id && pop.n > 0 && !pop.status) lines.push("From about " + Math.round(pop.n).toLocaleString("en-US") + " people in this area · 2015");
      else lines.push("Illustrative estimate, not a prediction");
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
  // Draw the rings for the current step. With from != null, the rings animate from
  // that step's sizes to the current step's, then freeze as constant shapes.
  function drawZones(from) {
    var src = ensureSource();
    removeEnts(st.zoneEnts);
    if (st.originEnt && st.source) { try { st.source.entities.remove(st.originEnt); } catch (e) {} st.originEnt = null; }
    var it = current();
    if (!src || !it || !st.origin) { requestRender(); return; }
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
    var tagText = stepTagText(it, to);
    var tagLines = tagText.split("\n").length;
    var zones = (it.zones || []).slice().sort(function (a, b) { return kmOf(it, b, to) - kmOf(it, a, to); });
    zones.forEach(function (z, idx) {
      var kmTo = kmOf(it, z, to);
      var kmFrom = animate ? kmOf(it, z, from) : kmTo;
      if (!(kmTo > 0) && !(kmFrom > 0)) return;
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
      // Cohort label at the ring's east edge; labels stack (center ring on top) so they stay readable.
      var co = cohortOf(it, z, to);
      if (!co) return;
      var rank = zones.length - 1 - idx; // 0 = center ring
      var lonE = o.lon + kmTo / (111.2 * Math.max(0.2, Math.cos(o.lat * Math.PI / 180)));
      var phone = isPhone();
      var cl = src.entities.add({
        name: cohortText(co),
        position: phone ? offsetSouth(o.lon, o.lat, maxOuterKm(it) * 1.06) : C.Cartesian3.fromDegrees(lonE, o.lat),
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
    });
    // "Day 1" (etc.) under the rings, plus the illustrative note.
    // Under the largest ring of the sequence, so it never covers the rings as they grow.
    var outTo = maxOuterKm(it);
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
  function flyToStep() {
    var v = viewer();
    var it = current();
    if (!v || !st.origin || !it || !root.Cesium) return;
    var km = maxOuterKm(it) * 1.35;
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

  function clearOrigin() {
    stopPlay();
    st.popSeq += 1;
    st.pop = null;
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

  function setSpan(days) {
    stopPlay();
    st.spanDays = days > 0 ? days : 0;
    st.step = 0;
    if (st.origin) drawZones(null);
    renderHud();
  }
  function setInc(days) {
    stopPlay();
    st.stepDays = days > 0 ? days : 1;
    st.step = 0;
    if (st.origin) drawZones(null);
    renderHud();
  }
  function renderSpan(it) {
    var box = $("hz-span");
    if (!box) return;
    if (!spreads(it)) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    var spans = [
      { d: 7, l: "1 week" }, { d: 14, l: "2 weeks" }, { d: 30, l: "1 month" },
      { d: 90, l: "3 months" }, { d: 180, l: "6 months" }, { d: 365, l: "1 year" },
      { d: 1825, l: "5 years" }, { d: 0, l: "Saved stages" }
    ];
    var incs = [{ d: 1, l: "1 day" }, { d: 7, l: "1 week" }, { d: 30, l: "1 month" }, { d: 365, l: "1 year" }];
    var chips = function (items, attrName, current) {
      return items.map(function (item) {
        var on = item.d === current;
        return '<button type="button" class="hz-chip' + (on ? " on" : "") + '" ' + attrName + '="' + item.d + '" aria-pressed="' + on + '">' + esc(item.l) + "</button>";
      }).join("");
    };
    box.innerHTML = '<p class="hz-span-label">Span</p>' + chips(spans, "data-hz-span", st.spanDays) +
      (st.spanDays > 0 ? '<p class="hz-span-label">Step</p>' + chips(incs, "data-hz-inc", st.stepDays) : "") +
      '<p class="hz-span-label">Play walks the rings through this span, one step at a time.</p>';
  }
  function popNote(it) {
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
  // A stored case-fatality sentence. A percent is applied to the release area only
  // when it describes everyone there. A percent limited to a severe subset stays words.
  function parseDeathRate(text) {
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
    return text ? parseDeathRate(text) : null;
  }
  function trimPct(frac) {
    var pct = Math.round(Number(frac) * 1000) / 10;
    return (pct % 1 === 0 ? String(Math.round(pct)) : String(pct)) + "%";
  }
  function rateShort(rate) {
    if (!rate) return "Not stored";
    if (rate.kind === "under") return "under " + trimPct(rate.hi);
    if (rate.kind === "about") return "about " + trimPct(rate.lo);
    if (rate.kind === "range") return trimPct(rate.lo) + "–" + trimPct(rate.hi);
    return "Not a single %";
  }
  function areaDeaths(it, rate) {
    var p = st.pop;
    if (!rate || rate.kind === "words" || !p || p.id !== it.id || !(p.innerN > 0)) return "";
    var n = function (x) { return Math.max(0, Math.round(p.innerN * x)).toLocaleString("en-US"); };
    if (rate.kind === "under") return "under " + n(rate.hi);
    if (rate.kind === "about") return "about " + n(rate.lo);
    if (rate.kind === "range") return n(rate.lo) + "–" + n(rate.hi);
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
      : rate.kind === "words"
        ? " That rate is not a single percent, so it is not multiplied by the people in the release area."
        : " Deaths are the people in that release area times the percent stored in this file.";
    return innerBit + "." + outerBit + how + " Blast area only. The rings stay on the stored release timeline.";
  }
  function requestAreaPop(it) {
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
      if (!opts || !opts.noFly) flyToStep();
      if (it.model && (it.model.type === "none" || spreads(it))) requestAreaPop(it);
    }
    renderHud();
  }
  var playTimer = 0;
  function stopPlay() {
    st.playing = false;
    if (playTimer) { clearTimeout(playTimer); playTimer = 0; }
  }
  function playTick() {
    playTimer = 0;
    if (!st.playing) return;
    var it = current();
    var n = it ? timeline(it).length : 0;
    if (!it || !st.origin || st.seq === "person" || st.step >= n - 1) {
      stopPlay();
      renderHud();
      return;
    }
    setStep(st.step + 1, { fromPlay: true, noFly: true });
    if (st.playing) playTimer = setTimeout(playTick, PLAY_MS);
  }
  function togglePlay() {
    var it = current();
    if (!it || !spreads(it) || !st.origin) return;
    if (st.playing) { stopPlay(); renderHud(); return; }
    var n = timeline(it).length;
    if (n < 2) return;
    if (st.step >= n - 1) setStep(0, { instant: true, fromPlay: true, noFly: true });
    flyToStep();
    st.playing = true;
    renderHud();
    playTimer = setTimeout(playTick, PLAY_MS);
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
      st.listOpen = false;
      render();
      loadCatalog().then(function () {
        if (st.mode !== mode) return;
        var sel = st.sel[mode];
        if (!sel || !catalogEntry(sel)) {
          var first = itemsFor(mode, mode === "chembio" ? st.group.chembio : null)[0] || itemsFor(mode)[0];
          sel = first ? first.id : null;
        }
        if (sel) st.sel[mode] = sel;
        st.listOpen = false;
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
    removeEnts(st.pinEnts);
    hideCard();
    st.mode = null;
    requestRender();
  }
  function clearAll() { if (st.mode) { deactivate(); render(); } }
  function isOn(mode) { return mode ? st.mode === mode : Boolean(st.mode); }

  function ownsPick(position) {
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
      var d = distKm(st.origin, { lon: lon, lat: lat });
      var zones = (it.zones || []).filter(function (z) { return kmOf(it, z) > 0; })
        .sort(function (a, b) { return kmOf(it, a) - kmOf(it, b); });
      for (var i = 0; i < zones.length; i += 1) {
        if (d <= kmOf(it, zones[i])) { openZone(it, zones[i]); return true; }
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
    state: function () {
      var cur = current();
      return { counter: cur && st.origin ? counterLine(cur) : null, popN: st.pop && st.pop.id === (cur && cur.id) ? st.pop.n : null, popStatus: st.pop && st.pop.id === (cur && cur.id) ? st.pop.status : "", care: cur ? careKey(cur) : null, steps: cur ? timeline(cur).length : 0, mode: st.mode, selected: st.mode ? st.sel[st.mode] : null, origin: st.origin, seq: st.seq, pstep: st.pstep, ringKm: cur && st.origin ? Math.round(outerKm(cur) * 100) / 100 : null, ringsKm: cur ? timeline(cur).map(function (x, k) { return Math.round(outerKm(cur, k) * 100) / 100; }) : [], step: st.step, stepLabel: current() && st.origin ? stepOf(current()).label : null, loaded: Object.keys(st.items), catalog: Boolean(st.catalog), error: st.error, history: st.histEnts.length, pins: st.pinEnts.length, nukePins: st.nuke.source ? st.nuke.source.entities.values.length : 0, nukeOn: st.nuke.on, zones: st.zoneEnts.length };
    }
  };
})(window);
