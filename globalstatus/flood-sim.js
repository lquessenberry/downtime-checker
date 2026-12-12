/* Global Status · FLOOD AND SEA-LEVEL RISE (GsaFloodSim)
 *
 * One flat water level on low land that connects to the sea.
 * Public-safety illustration, not a prediction. Levees are not
 * in the elevation. A slow rise is not a wave.
 */
(function (root) {
  "use strict";

  var Y0 = 2025;
  var Y_FULL = 2100;
  var Y1 = 2150;
  var H0 = 0;
  var H_RISE = 3;
  var H1 = 6;
  var HALF_KM = 40;
  var PRESETS = [
    { id: "low", m: 0.3, feet: "1 ft", name: "Low" },
    { id: "ilow", m: 0.5, feet: "1.6 ft", name: "Intermediate-Low" },
    { id: "mid", m: 1.0, feet: "3.3 ft", name: "Intermediate" },
    { id: "ihigh", m: 1.5, feet: "4.9 ft", name: "Intermediate-High" },
    { id: "high", m: 2.0, feet: "6.6 ft", name: "High" }
  ];

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function presetById(id) {
    var i;
    for (i = 0; i < PRESETS.length; i += 1) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }
  function presetFor(levelM) {
    var i, p;
    for (i = 0; i < PRESETS.length; i += 1) {
      p = PRESETS[i];
      if (Math.abs(p.m - Number(levelM)) < 0.001) return p;
    }
    return null;
  }
  function yearAt(f) { return Y0 + clamp(num(f, 0), 0, 1) * (Y1 - Y0); }
  function hourAt(f) { return H0 + clamp(num(f, 0), 0, 1) * (H1 - H0); }
  function waterFraction(mode, f) {
    if (mode === "sudden") return clamp(hourAt(f) / H_RISE, 0, 1);
    var year = yearAt(f);
    if (year <= Y0) return 0;
    if (year >= Y_FULL) return 1;
    return (year - Y0) / (Y_FULL - Y0);
  }
  function riseClass(levelM) {
    return Math.max(0, num(levelM, 0)) / H_RISE >= 0.5 ? "fast" : "slow";
  }
  function windowBox(lon, lat) {
    var half = HALF_KM;
    var cos = Math.max(0.2, Math.cos(lat * Math.PI / 180));
    var dLat = half / 111.2;
    var dLon = half / (111.2 * cos);
    return {
      west: lon - dLon, east: lon + dLon,
      south: lat - dLat, north: lat + dLat
    };
  }
  function injuryFraction(depthM) {
    var d = Math.max(0, num(depthM, 0));
    if (d <= 0) return [0, 0];
    if (d < 0.5) return [0.002, 0.04];
    if (d < 2) return [0.01, 0.12];
    if (d < 5) return [0.04, 0.25];
    return [0.08, 0.4];
  }
  /* Wide shares for homes sitting below a still water line.
     Not a copied depth-damage table. */
  function belowShares(depthM) {
    var d = Math.max(0, num(depthM, 0));
    if (d <= 0) return { destLo: 0, destHi: 0, dmgLo: 0, dmgHi: 0, repairLo: 0, repairHi: 0 };
    if (d < 0.3) return { destLo: 0, destHi: 0.05, dmgLo: 0.05, dmgHi: 0.4, repairLo: 0.05, repairHi: 0.2 };
    if (d < 1) return { destLo: 0.05, destHi: 0.25, dmgLo: 0.2, dmgHi: 0.7, repairLo: 0.1, repairHi: 0.35 };
    if (d < 2) return { destLo: 0.15, destHi: 0.5, dmgLo: 0.25, dmgHi: 0.8, repairLo: 0.15, repairHi: 0.45 };
    return { destLo: 0.3, destHi: 0.7, dmgLo: 0.2, dmgHi: 0.85, repairLo: 0.2, repairHi: 0.5 };
  }

  function flood(grid, opts) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    if (!FG) throw new Error("Flood grid is not loaded");
    opts = opts || {};
    var levelM = Math.max(0, num(opts.levelM, 0));
    var frac = opts.fraction == null ? 1 : clamp(num(opts.fraction, 1), 0, 1);
    var surface = levelM * frac;
    var filled = FG.fillHeights(grid.heights, grid.cols, grid.rows, surface, { sea: opts.sea !== false });
    var classes = {};
    FG.CLASSES.forEach(function (item) {
      classes[item.id] = { id: item.id, label: item.label, areaKm2: 0, depthSum: 0 };
    });
    var landArea = 0;
    var i, row, area, id, h;
    for (i = 0; i < filled.depth.length; i += 1) {
      h = grid.heights[i];
      if (!(h > 0)) {
        filled.depth[i] = 0;
        filled.flooded[i] = 0;
        continue;
      }
      if (!(filled.depth[i] > 0)) continue;
      row = Math.floor(i / grid.cols);
      area = FG.cellAreaKm2(grid, row);
      id = FG.classOf(filled.depth[i]);
      if (!id) continue;
      classes[id].areaKm2 += area;
      classes[id].depthSum += filled.depth[i] * area;
      landArea += area;
    }
    var list = FG.CLASSES.map(function (item) {
      var c = classes[item.id];
      return {
        id: c.id, label: c.label, areaKm2: c.areaKm2,
        depthM: c.areaKm2 > 0 ? c.depthSum / c.areaKm2 : 0
      };
    });
    return {
      depth: filled.depth,
      flooded: filled.flooded,
      classes: list,
      landAreaKm2: landArea,
      fraction: frac,
      surfaceM: surface,
      levelM: levelM
    };
  }

  function impacts(opts) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    var C = root.GsaSimCommon;
    if (!FG || !C) throw new Error("Shared helpers are not loaded");
    opts = opts || {};
    var mode = opts.mode === "sudden" ? "sudden" : "slow";
    var evac = clamp(num(opts.evac, 0), 0, 0.95);
    var levelM = Math.max(0, num(opts.levelM, 0));
    var rise = mode === "sudden" ? (opts.rise || riseClass(levelM)) : "slow";
    var P = C.property;
    var people = 0;
    var deathsLo = 0, deathsHi = 0, deathsLikely = 0;
    var injuredLo = 0, injuredHi = 0;
    var displacedLo = 0, displacedHi = 0;
    var destroyedLo = 0, destroyedHi = 0, damagedLo = 0, damagedHi = 0, usdLo = 0, usdHi = 0;
    (opts.classes || []).forEach(function (item) {
      var n = Math.max(0, num(item.people, 0));
      if (!(n > 0)) return;
      people += n;
      var depthM = Math.max(0, num(item.depthM, 0));
      var shares = mode === "sudden" ? FG.buildingShares(depthM) : belowShares(depthM);
      var dmg = C.damage(n, shares);
      if (dmg) {
        destroyedLo += dmg.destroyedLo;
        destroyedHi += dmg.destroyedHi;
        damagedLo += dmg.damagedLo;
        damagedHi += dmg.damagedHi;
        if (mode === "sudden") {
          usdLo += dmg.usdLo;
          usdHi += dmg.usdHi;
        } else if (dmg.homes > 0) {
          usdLo += dmg.homes * P.unitValueUsd * P.multiplierLo;
          usdHi += dmg.homes * P.unitValueUsd * P.multiplierHi;
        }
      }
      if (mode === "slow") {
        var leaveLo = 0.35 + 0.65 * evac;
        displacedLo += n * leaveLo;
        displacedHi += n;
        return;
      }
      var stay = n * (1 - evac);
      var fat = FG.fatalityFraction(depthM, rise);
      deathsLo += stay * fat.lo;
      deathsHi += stay * fat.hi;
      var mid = fat.lo > 0 && fat.hi > 0 ? Math.sqrt(fat.lo * fat.hi) : (fat.lo + fat.hi) / 2;
      deathsLikely += stay * mid;
      var inj = injuryFraction(depthM);
      injuredLo += stay * inj[0];
      injuredHi += stay * inj[1];
      var homeLo = depthM >= 0.5 ? 0.25 : 0.05;
      var homeHi = depthM >= 2 ? 0.9 : depthM >= 0.5 ? 0.65 : 0.3;
      displacedLo += n * evac + stay * homeLo;
      displacedHi += n * evac + stay * homeHi;
    });
    displacedHi = Math.min(people, displacedHi);
    displacedLo = Math.min(displacedLo, displacedHi);
    return {
      people: people,
      deathsLo: deathsLo, deathsHi: deathsHi, deathsLikely: deathsLikely,
      injuredLo: injuredLo, injuredHi: injuredHi,
      displacedLo: displacedLo, displacedHi: displacedHi,
      destroyedLo: destroyedLo, destroyedHi: destroyedHi,
      damagedLo: damagedLo, damagedHi: damagedHi,
      usdLo: usdLo, usdHi: usdHi,
      dollarsYear: P.dollarsYear,
      mode: mode, rise: rise, evac: evac, levelM: levelM, wide: true
    };
  }

  var model = {
    PRESETS: PRESETS,
    Y0: Y0, Y_FULL: Y_FULL, Y1: Y1,
    H0: H0, H_RISE: H_RISE, H1: H1,
    HALF_KM: HALF_KM,
    presetById: presetById,
    presetFor: presetFor,
    yearAt: yearAt,
    hourAt: hourAt,
    waterFraction: waterFraction,
    riseClass: riseClass,
    windowBox: windowBox,
    injuryFraction: injuryFraction,
    belowShares: belowShares,
    flood: flood,
    impacts: impacts
  };
  root.GsaFloodModel = model;
  root.GsaFloodSim = { model: model };
  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, levelM: 1, preset: "mid", mode: "slow", evac: 0,
    aim: null, grid: null, run: null, f: 0, playing: false, speed: 1, raf: 0,
    popSeq: 0, popTimer: 0, busy: false, data: null, lastPaint: -1,
    hist: "custom", histDrop: null, histSeq: 0
  };
  var ui = null;
  var ctx = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function icon() {
    return '<svg class="layer-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 14.2V8.6h8v5.6"/><path d="M6.6 8.6 12 4.2l5.4 4.4"/><path d="M3.2 17.2c1.5-1.15 2.9-1.15 4.4 0s2.9 1.15 4.4 0 2.9-1.15 4.4 0 2.9 1.15 4.4 0" stroke-linecap="round"/><path d="M3.2 20.4c1.5-1.15 2.9-1.15 4.4 0s2.9 1.15 4.4 0 2.9-1.15 4.4 0 2.9 1.15 4.4 0" stroke-linecap="round"/></svg>';
  }
  function viewer() {
    try {
      if (ctx && typeof ctx.viewer === "function") return ctx.viewer();
      if (ctx && ctx.viewer) return ctx.viewer;
      if (root.GsaInfra && root.GsaInfra.viewer) return root.GsaInfra.viewer();
    } catch (e) { /* globe not up */ }
    return null;
  }
  function requestRender() {
    var v = viewer();
    if (v && v.scene) v.scene.requestRender();
  }
  function clearEnts() {
    var v = viewer();
    if (!v || !st._ents) { st._ents = []; return; }
    st._ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    st._ents = [];
  }
  function addEnt(opts) {
    var v = viewer();
    if (!v) return null;
    var e = v.entities.add(opts);
    st._ents = st._ents || [];
    st._ents.push(e);
    return e;
  }
  function color(hex, a) {
    return root.Cesium.Color.fromCssColorString(hex).withAlpha(a == null ? 1 : a);
  }
  function gridCap() {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    var w = root.innerWidth || 1200;
    var base = FG && FG.cellsForWidth ? FG.cellsForWidth(w) : 64;
    return Math.min(base, w < 800 ? 48 : 64);
  }
  function presetSub(p) { return p.m.toFixed(1) + " m (" + p.feet + ") by 2100"; }
  function choosePreset(id) {
    var item = presetById(id);
    leaveHist();
    if (!item) { st.preset = ""; onShape(); return; }
    st.preset = item.id;
    st.levelM = item.m;
    onShape();
  }
  function paintPre() {
    if (!st.preDrop) return;
    var hit = curHist() ? null : presetFor(st.levelM);
    var sig = hit ? hit.id : "custom";
    if (st.preSig === sig) return;
    st.preSig = sig;
    st.preDrop.render({
      items: [{ id: "custom", name: "Custom level", sub: "Set your own water level" }].concat(PRESETS.map(function (p) {
        return { id: p.id, name: p.name, sub: presetSub(p) };
      })),
      selected: sig,
      label: hit ? { name: hit.name, sub: presetSub(hit) } : { name: "Custom level", sub: "Set your own water level" }
    });
  }
  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "fl",
      title: "Flood & Sea-Level Rise",
      icon: icon(),
      lede: "Click a coastal window. The blue water is one flat level on low land that connects to the sea.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.inputs.innerHTML =
      '<p class="tn-label fl-label">Custom sea level</p>' +
      '<div id="fl-prepick" class="tn-hist-drop fl-hist-drop"></div>' +
      '<p class="tn-label fl-label">Historical floods</p>' +
      '<div id="fl-histpick" class="tn-hist-drop fl-hist-drop"></div>' +
      '<div class="tn-hist fl-hist" id="fl-hist" hidden aria-live="polite"></div>' +
      '<p class="hz-place" id="fl-preset-note"></p>' +
      '<label class="tn-range"><span>Level above today\'s high water <strong id="fl-level-v"></strong></span>' +
      '<input type="range" id="fl-level" min="0.25" max="10" step="0.05" value="1" aria-label="Water level in metres"></label>' +
      '<div class="hz-seq" role="group" aria-label="Mode"><button type="button" class="hz-seg" data-fl-mode="slow">Slow rise</button><button type="button" class="hz-seg" data-fl-mode="sudden">Sudden flood</button></div>' +
      '<div class="hz-seq" role="group" aria-label="Evacuation"><button type="button" class="hz-seg" data-fl-evac="0">None</button><button type="button" class="hz-seg" data-fl-evac="0.5">Partial 50%</button><button type="button" class="hz-seg" data-fl-evac="0.9">Ordered 90%</button></div>' +
      '<p class="hz-place" id="fl-fan"></p>';
    if (root.GsaSimUI && root.GsaSimUI.dropdown) {
      // Custom on top (a sea level you place on the map), historical floods second.
      st.preDrop = root.GsaSimUI.dropdown({
        prefix: "fl-pre", host: $("fl-prepick"), placeholder: "Sea-level preset", label: "Sea-level preset",
        onChoose: function (id) { choosePreset(id); }
      });
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "fl-hist", host: $("fl-histpick"), placeholder: "Historical floods", label: "Historical floods",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("fl-level").addEventListener("input", function (e) {
      leaveHist();
      st.levelM = Number(e.target.value);
      var hit = presetFor(st.levelM);
      st.preset = hit ? hit.id : "";
      onShape();
    });
    ui.inputs.addEventListener("click", function (e) {
      var mode = e.target.closest("[data-fl-mode]");
      var ev = e.target.closest("[data-fl-evac]");
      if (mode) {
        leaveHist();
        st.mode = mode.getAttribute("data-fl-mode") === "sudden" ? "sudden" : "slow";
        st.f = 0;
        st.playing = false;
        onShape();
      }
      if (ev) {
        st.evac = Number(ev.getAttribute("data-fl-evac"));
        renderHud();
      }
    });
    ui.go.addEventListener("click", runAtAim);
    // Phones: fold the panel away on Run so the run is in view (the run keeps playing).
    root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); seek(0); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-sim-speed")) || 1; renderHud(); return; }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#fl-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () { leaveHist(); clearMap(); });
    // Closing the panel pauses the flood, stops the sound and lifts the picture.
    $("fl-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      fxClear();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; renderHud(); });
    snd = ui.sound({ id: "fl", src: FLOOD_SOUND, label: "Rushing water sound", storageKey: "gsa-flood-sound", buttonId: "fl-sound", volume: 0.85, isPlaying: soundOn });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "fl-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    return ui;
  }
  // ------------------------------------------------------------------ historical floods
  // Real floods from flood-history.js. Picking one flies to the real place, loads the closest
  // mode and level into the controls, draws the historical footprint growing out from where the
  // water came from, and runs the simulator window at the real place. Noah's Flood (Genesis 6-9,
  // KJV) plays a global inundation on a day clock and recedes to the Ark on the mountains of
  // Ararat. The flood math, sound and water picture are unchanged.
  var HX = { ents: [], prim: null, timer: 0, t0: 0, dur: 0, p: 0, polys: [], corr: null };
  var NOAH_DAYS = 371;
  var NOAH_STEPS = [
    [0, "The fountains of the great deep are broken up and the windows of heaven opened (Genesis 7:11)"],
    [1, "Rain upon the earth forty days and forty nights (Genesis 7:12)"],
    [40, "The waters increase and bear up the ark; all the high hills are covered, fifteen cubits upward (Genesis 7:17–20)"],
    [110, "The waters prevail upon the earth an hundred and fifty days (Genesis 7:24)"],
    [150, "The ark rests upon the mountains of Ararat, 7th month, 17th day (Genesis 8:4)"],
    [224, "The waters decrease; the tops of the mountains are seen, 10th month, 1st day (Genesis 8:5)"],
    [264, "Noah sends forth a raven, then a dove; the dove returns with an olive leaf (Genesis 8:6–11)"],
    [314, "The face of the ground is dry, 1st month, 1st day of Noah's 601st year (Genesis 8:13)"],
    [370, "The earth is dried; Noah leaves the ark. The rainbow is the token of the covenant (Genesis 8:14; 9:13)"]
  ];
  function histList() { return root.GsaFloodHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function noahDay() { return Math.min(NOAH_DAYS, Math.floor(HX.p * NOAH_DAYS)); }
  // Water cover over the whole globe by day: up in the 40 days of rain, full through day 150, gone by day 370.
  function noahCover(day) {
    if (day <= 40) return 0.15 + 0.85 * ease(day / 40);
    if (day <= 150) return 1;
    if (day <= 370) return 1 - ease((day - 150) / 220);
    return 0;
  }
  function histClockText(h) {
    if (!h) return "";
    if (h.kjv) {
      var d = noahDay(), line = NOAH_STEPS[0][1];
      for (var i = 0; i < NOAH_STEPS.length; i += 1) if (d >= NOAH_STEPS[i][0]) line = NOAH_STEPS[i][1];
      return "Day " + Math.max(1, d) + " of " + NOAH_DAYS + " · " + line;
    }
    return HX.p >= 1 ? "Historical footprint drawn in full." : "Historical footprint spreading from the source · " + Math.round(HX.p * 100) + "%";
  }
  function corridorRing(c) {
    var P = c.path, half = c.widthKm / 2, left = [], right = [];
    for (var i = 0; i < P.length; i += 1) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      var cos = Math.max(0.2, Math.cos(P[i][0] * Math.PI / 180));
      var dx = (b[1] - a[1]) * 111.2 * cos, dy = (b[0] - a[0]) * 111.2, L = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / L * half, ny = dx / L * half;
      left.push([P[i][0] + ny / 111.2, P[i][1] + nx / (111.2 * cos)]);
      right.push([P[i][0] - ny / 111.2, P[i][1] - nx / (111.2 * cos)]);
    }
    return { left: left, right: right };
  }
  function centroid(ring) {
    var la = 0, lo = 0;
    ring.forEach(function (p) { la += p[0]; lo += p[1]; });
    return [la / ring.length, lo / ring.length];
  }
  function histBox(h) {
    var w = 180, s = 90, e = -180, n = -90;
    var add = function (p) { w = Math.min(w, p[1]); e = Math.max(e, p[1]); s = Math.min(s, p[0]); n = Math.max(n, p[0]); };
    (h.polys || []).forEach(function (q) { q.ring.forEach(add); });
    if (h.corridor) h.corridor.path.forEach(add);
    if (h.src) add(h.src);
    return { w: w, s: s, e: e, n: n };
  }
  function hxAdd(o) { var v = viewer(); if (!v) return null; var e = v.entities.add(o); HX.ents.push(e); return e; }
  function hxClear() {
    var v = viewer();
    if (HX.timer) { clearInterval(HX.timer); HX.timer = 0; }
    if (v) {
      HX.ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
      if (HX.prim) { try { v.scene.primitives.remove(HX.prim); } catch (err2) {} }
    }
    HX.ents = []; HX.prim = null; HX.p = 0; HX.polys = []; HX.corr = null;
    requestRender();
  }
  function hxTick() {
    var h = curHist();
    if (!h) { hxClear(); return; }
    HX.p = HX.dur > 0 ? clamp((performance.now() - HX.t0) / HX.dur, 0, 1) : 1;
    if (h.kjv && HX.prim && HX.prim.ready) {
      try {
        var a = HX.prim.getGeometryInstanceAttributes("gs-noah");
        if (a) a.color = root.Cesium.ColorGeometryInstanceAttribute.toValue(color("#1d6fb8", 0.78 * noahCover(noahDay())));
      } catch (e) {}
    }
    var clk = $("fl-hist-clock");
    if (clk) clk.textContent = histClockText(h);
    requestRender();
    if (HX.p >= 1) { clearInterval(HX.timer); HX.timer = 0; }
  }
  function hxStart(ms) {
    if (HX.timer) clearInterval(HX.timer);
    HX.t0 = performance.now();
    HX.dur = ms;
    HX.p = 0;
    HX.timer = setInterval(hxTick, 60);
    hxTick();
  }
  function drawFootprint(h) {
    var C = root.Cesium;
    if (!C || !viewer()) return;
    (h.polys || []).forEach(function (q, k) {
      var src = q.src || (h.corridor ? q.ring[0] && centroid(q.ring) : null) || h.src || centroid(q.ring);
      if (!q.src && !h.corridor && (h.polys.length > 1)) src = centroid(q.ring);
      var delay = h.corridor ? 0.55 : k * 0.15;
      var grow = function () { return ease((HX.p - delay) / Math.max(0.2, 1 - delay)); };
      var pts = function () {
        var g = Math.max(0.02, grow());
        var flat = [];
        q.ring.forEach(function (p) { flat.push(src[1] + (p[1] - src[1]) * g, src[0] + (p[0] - src[0]) * g); });
        return flat;
      };
      hxAdd({ polygon: {
        hierarchy: new C.CallbackProperty(function () { return new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(pts())); }, false),
        material: new C.ColorMaterialProperty(new C.CallbackProperty(function () { return color("#2f6fed", grow() > 0.02 ? 0.42 : 0); }, false)),
        height: 0
      } });
      hxAdd({ polyline: {
        positions: new C.CallbackProperty(function () { var f = pts(); f.push(f[0], f[1]); return C.Cartesian3.fromDegreesArray(f); }, false),
        width: 2, material: color("#d7e6ea", 0.85), depthFailMaterial: color("#d7e6ea", 0.85),
        show: new C.CallbackProperty(function () { return grow() > 0.02; }, false)
      } });
    });
    if (h.corridor) {
      var cr = corridorRing(h.corridor), n = h.corridor.path.length;
      var front = function () { return Math.max(2, Math.ceil(ease(Math.min(1, HX.p / 0.6)) * n)); };
      hxAdd({ polygon: {
        hierarchy: new C.CallbackProperty(function () {
          var m = front(), flat = [];
          cr.left.slice(0, m).forEach(function (p) { flat.push(p[1], p[0]); });
          cr.right.slice(0, m).reverse().forEach(function (p) { flat.push(p[1], p[0]); });
          return new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(flat));
        }, false),
        material: color("#2f6fed", 0.55), height: 0
      } });
      hxAdd({ polyline: {
        positions: new C.CallbackProperty(function () {
          var flat = [];
          h.corridor.path.slice(0, front()).forEach(function (p) { flat.push(p[1], p[0]); });
          return C.Cartesian3.fromDegreesArray(flat);
        }, false),
        width: 3, material: color("#d7e6ea", 0.9), depthFailMaterial: color("#d7e6ea", 0.9)
      } });
    }
    if (h.src) {
      hxAdd({ position: C.Cartesian3.fromDegrees(h.src[1], h.src[0]),
        point: { pixelSize: 9, color: color("#12b76a", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    }
    requestRender();
  }
  function drawNoah(h) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return;
    // One translucent water shell over the whole globe, 9 km up (above the highest mountains plus fifteen cubits).
    try {
      var E = C.Ellipsoid.WGS84.radii;
      HX.prim = v.scene.primitives.add(new C.Primitive({
        geometryInstances: new C.GeometryInstance({ id: "gs-noah",
          geometry: new C.EllipsoidGeometry({ radii: new C.Cartesian3(E.x + 9000, E.y + 9000, E.z + 9000), stackPartitions: 64, slicePartitions: 64, vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT }),
          attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(color("#1d6fb8", 0.12)) } }),
        appearance: new C.PerInstanceColorAppearance({ translucent: true, flat: true }),
        asynchronous: false
      }));
    } catch (e) { HX.prim = null; }
    var A = h.src;
    var day = function () { return noahDay(); };
    hxAdd({ position: C.Cartesian3.fromDegrees(A[1], A[0], 9500),
      point: { pixelSize: 12, color: color("#12b76a", 1), outlineColor: color("#ffffff", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY,
        show: new C.CallbackProperty(function () { return day() >= 150; }, false) },
      label: { text: "Ark rests · mountains of Ararat", font: "12px 'IBM Plex Mono', monospace", fillColor: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, 20), disableDepthTestDistance: Number.POSITIVE_INFINITY,
        show: new C.CallbackProperty(function () { return day() >= 150; }, false) } });
    // The waters recede toward Ararat: dry land shows first round the mountains and spreads outward.
    hxAdd({ position: C.Cartesian3.fromDegrees(A[1], A[0]), ellipse: {
      semiMajorAxis: new C.CallbackProperty(function () { return 1000 + 9000000 * ease((day() - 224) / 146); }, false),
      semiMinorAxis: new C.CallbackProperty(function () { return 1000 + 9000000 * ease((day() - 224) / 146); }, false),
      height: 9600, fill: false, outline: true, outlineColor: color("#d7e6ea", 0.9), outlineWidth: 2,
      show: new C.CallbackProperty(function () { return day() >= 224 && day() < 370; }, false) } });
    // Rainbow covenant arcs over Ararat at the end (Genesis 9:13).
    ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#6366f1", "#a855f7"].forEach(function (hex, i) {
      var r = 1400 - i * 90, flat = [];
      for (var k = 0; k <= 36; k += 1) {
        var t = Math.PI * k / 36;
        flat.push(A[1] + (r * Math.cos(t)) / (111.2 * Math.cos(A[0] * Math.PI / 180)), A[0] + (r * Math.sin(t)) / 111.2 * 0.55);
      }
      hxAdd({ polyline: { positions: C.Cartesian3.fromDegreesArray(flat), width: 4, material: color(hex, 0.85), depthFailMaterial: color(hex, 0.85),
        show: new C.CallbackProperty(function () { return day() >= 370; }, false) } });
    });
    requestRender();
  }
  function flyHist(h, seq, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    if (h.kjv) {
      var hg = isPhone() ? 24000000 : 19000000;
      var dLat = isPhone() ? -22 : 0, dLon = isPhone() ? 0 : 28;
      try { v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(h.src[1] + dLon, h.src[0] + dLat, hg), duration: 2.4, complete: done, cancel: done }); } catch (err) { done(); }
      return;
    }
    var b = histBox(h);
    var pLat = Math.max(0.12, (b.n - b.s) * 0.18), pLon = Math.max(0.12, (b.e - b.w) * 0.18);
    var extraS = isPhone() ? (b.n - b.s + pLat * 2) * 0.9 : 0;
    var extraE = isPhone() ? 0 : (b.e - b.w + pLon * 2) * 0.55;
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(b.w - pLon, b.s - pLat - extraS, b.e + pLon + extraE, b.n + pLat), duration: 2.4,
        complete: done, cancel: done });
    } catch (err2) { done(); }
  }
  function leaveHist() {
    if (!curHist()) return;
    st.hist = "custom";
    st.histSeq += 1;
    hxClear();
    paintHist();
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      leaveHist();
      if (was) clearMap(); else renderHud();
      return false;
    }
    hxClear();
    clearMap();
    st.hist = h.id;
    var seq = (st.histSeq += 1);
    st.mode = h.mode === "slow" ? "slow" : "sudden";
    st.levelM = clamp(Math.round(Number(h.levelM) * 20) / 20, 0.25, 10);
    var hit = presetFor(st.levelM);
    st.preset = hit ? hit.id : "";
    st.hudClosed = false;
    FX.hidden = false;
    if (h.aim) { st.aim = { lon: h.aim[1], lat: h.aim[0] }; draw(); }
    if (h.kjv) drawNoah(h); else drawFootprint(h);
    renderHud();
    var info = $("fl-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, seq, function () {
      if (seq !== st.histSeq || !curHist()) return;
      hxStart(h.kjv ? 24000 : 9000);
      if (h.aim && st.on) runAtAim();
    });
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var rows = f("Date", h.date) + f("Location", h.location) + f(h.kjv ? "Waters" : "Rivers / coast", h.rivers) +
      f("Peak depth", h.depth) + f("Extent", h.extent) + f("Duration", h.duration) + f("Deaths", h.deaths) + f("Damage", h.damage);
    (h.extra || []).forEach(function (x) { rows += f(x[0], x[1]); });
    var note = h.kjv
      ? "The globe plays the account on a day clock: the water rises over the whole globe through the 40 days of rain, prevails 150 days, then recedes from the mountains of Ararat until the earth is dried on day 370–371. Quotations are from the King James Version."
      : "The blue outline is a simplified footprint of the historical flood, spreading from where the water came from (green dot). The window water and counts are the simulator at this place with today's elevation and population, not the historical toll; inland river floods show mainly in the footprint.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<p class="fl-hist-clock" id="fl-hist-clock">' + esc(histClockText(h)) + "</p>" +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintHist() {
    if (!st.histDrop) return;
    var h = curHist();
    st.histDrop.render({
      items: [{ id: "custom", name: "None", sub: "Back to your own setup above" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
      selected: h ? h.id : "custom",
      label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical floods" }
    });
    var info = $("fl-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-fl-hist") !== key) { info.setAttribute("data-fl-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
    }
  }
  // ------------------------------------------------------------------ sudden-flood picture
  // Will's rushing floodwater, a transparent sprite sheet flipped on one BillboardCollection
  // (the tornado, volcano, wildfire and hurricane way). Sudden flood only: the slow rise stays
  // the quiet tint. The picture sits on the wet edge of the water now on the map; it does not
  // change which land gets wet, the depths or the counts.
  var FLOOD_SHEET = "/images/flood-water.webp?v=20261211fl2";
  var FX = {
    coll: null, sites: [], hidden: false, pre: null, timer: 0, px: 0, camH: 0, mpp: 0, shown: 0,
    sheet: { src: FLOOD_SHEET, FW: 360, FH: 147, N: 25, urls: null, loading: false, failed: false },
    fps: 8, frame: 0, worldH: 3000, spots: []
  };
  function loadSheet(sh) {
    if (sh.urls || sh.loading || sh.failed || typeof Image === "undefined") return;
    sh.loading = true;
    var img = new Image();
    img.onload = function () {
      sh.loading = false;
      var n = Math.max(1, Math.round(img.naturalWidth / sh.FW));
      sh.FH = img.naturalHeight; sh.N = n;
      var urls = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = sh.FW; c.height = sh.FH;
        c.getContext("2d").drawImage(img, i * sh.FW, 0, sh.FW, sh.FH, 0, 0, sh.FW, sh.FH);
        // One data URL per frame, so every spot shares the same texture (no dark boxes).
        urls.push(c.toDataURL("image/png"));
      }
      sh.urls = urls;
      fxUpdate();
    };
    img.onerror = function () { sh.loading = false; sh.failed = true; };
    img.src = sh.src;
  }
  // Up to six spots on the wet edge (wet land next to dry land), one per part of the window.
  function fxSpots(depth) {
    var g = st.grid;
    FX.spots = [];
    if (!g || !depth) return;
    var cols = g.cols, rows = g.rows, B = 3, best = {};
    for (var r = 1; r < rows - 1; r += 1) {
      for (var c = 1; c < cols - 1; c += 1) {
        var i = r * cols + c;
        if (!(depth[i] > 0) || !(g.heights[i] > 0)) continue;
        var edge = false;
        var nb = [i - 1, i + 1, i - cols, i + cols];
        for (var k = 0; k < 4; k += 1) { var j = nb[k]; if (g.heights[j] > 0 && !(depth[j] > 0)) { edge = true; break; } }
        if (!edge) continue;
        var bx = Math.min(B - 1, Math.floor(c / cols * B)), by = Math.min(B - 1, Math.floor(r / rows * B));
        var key = by * B + bx;
        var cx = (bx + 0.5) * cols / B, cy = (by + 0.5) * rows / B;
        var d2 = (c - cx) * (c - cx) + (r - cy) * (r - cy);
        var b = best[key] || (best[key] = { n: 0, d2: Infinity, c: 0, r: 0 });
        b.n += 1;
        if (d2 < b.d2) { b.d2 = d2; b.c = c; b.r = r; }
      }
    }
    var list = Object.keys(best).map(function (k) { return best[k]; }).filter(function (b) { return b.n >= 3; });
    list.sort(function (a, b) { return b.n - a.n; });
    FX.spots = list.slice(0, 6).map(function (b, n) {
      return {
        lon: g.west + (b.c + 0.5) / cols * (g.east - g.west),
        lat: g.north - (b.r + 0.5) / rows * (g.north - g.south),
        k: n === 0 ? 1 : 0.8, off: n * 7
      };
    });
  }
  function fxActive() {
    return Boolean(st.on && st.run && st.mode === "sudden" && !FX.hidden && st.f > 0 && fractionNow() > 0 && FX.spots.length);
  }
  function fxEnsure() {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return false;
    if (FX.coll) return true;
    var sh = FX.sheet;
    if (!sh.urls) { loadSheet(sh); return false; }
    FX.coll = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    // The water keeps moving while the picture is up, even with the clock paused.
    if (!FX.timer) FX.timer = setInterval(requestRender, Math.round(1000 / FX.fps));
    return true;
  }
  function fxBuildSites() {
    var C = root.Cesium, sh = FX.sheet;
    FX.sites.forEach(function (s) { s.frames.forEach(function (b) { try { FX.coll.remove(b); } catch (e) {} }); });
    FX.sites = FX.spots.map(function (p) {
      var pos = C.Cartesian3.fromDegrees(p.lon, p.lat, 0), frames = [];
      for (var f = 0; f < sh.N; f += 1) {
        frames.push(FX.coll.add({ id: { _flFx: "water" }, image: sh.urls[f], show: false, sizeInMeters: true, position: pos,
          width: 1000 * sh.FW / sh.FH, height: 1000, verticalOrigin: C.VerticalOrigin.CENTER,
          disableDepthTestDistance: Number.POSITIVE_INFINITY }));
      }
      return { pos: pos, k: p.k, off: p.off, frames: frames, on: -1 };
    });
    FX.built = FX.spots;
  }
  function fxClear() {
    var v = viewer();
    if (v && FX.coll) { try { v.scene.primitives.remove(FX.coll); } catch (e) {} }
    if (FX.pre) { try { FX.pre(); } catch (e2) {} FX.pre = null; }
    if (FX.timer) { clearInterval(FX.timer); FX.timer = 0; }
    FX.coll = null; FX.sites = []; FX.built = null; FX.px = 0; FX.shown = 0;
    requestRender();
  }
  // Zoom sizing, the tornado pattern: real-world meters, a small pixel floor at city zoom
  // that falls with distance past 100 km, hidden at 1,500-2,000 km. Never grows on zoom-out.
  var FX_TAPER_M = 100000, FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000;
  function fxMpp(pos) {
    var v = viewer(), C = root.Cesium, mpp = 0;
    try { mpp = v.camera.getPixelSize(new C.BoundingSphere(pos, 1), v.canvas.clientWidth, v.canvas.clientHeight); } catch (e) {}
    return mpp > 0 ? mpp : 0;
  }
  function fxCamHeight() {
    var v = viewer(), C = root.Cesium, h = 0;
    try { h = C.Cartographic.fromCartesian(v.camera.position).height; } catch (e) {}
    return h > 0 ? h : 0;
  }
  function fxFloor(minPx, camH) {
    if (!(camH > 0) || camH <= FX_TAPER_M) return minPx;
    if (camH >= FX_HIDE_1) return 0;
    return minPx * FX_TAPER_M / camH;
  }
  function fxDistFade(px, camH) {
    if (camH >= FX_HIDE_1 || px <= 2) return 0;
    if (px < 8) return (px - 2) / 6;
    if (camH >= FX_HIDE_0) {
      var u = Math.min(1, (camH - FX_HIDE_0) / (FX_HIDE_1 - FX_HIDE_0));
      return 1 - u * u * (3 - 2 * u);
    }
    return 1;
  }
  function fxLayout() {
    var C = root.Cesium, sh = FX.sheet;
    if (!FX.coll || !C) return;
    var camH = fxCamHeight();
    FX.camH = camH;
    var tick = Math.floor((performance.now() / 1000) * FX.fps);
    // The water comes in with the rise: faint at first, full once the water is up.
    var alpha = clamp(0.35 + 0.65 * fractionNow(), 0, 1);
    var px0 = 0, shown = 0;
    for (var i = 0; i < FX.sites.length; i += 1) {
      var s = FX.sites[i], fr = (tick + s.off) % sh.N;
      if (s.on >= 0 && s.on !== fr && s.frames[s.on]) s.frames[s.on].show = false;
      s.on = fr;
      var b = s.frames[fr];
      var mpp = fxMpp(s.pos);
      var worldH = FX.worldH * s.k;
      var real = mpp > 0 ? worldH / mpp : 0;
      var px = Math.max(real, fxFloor(24 * s.k, camH));
      var fade = fxDistFade(px, camH);
      // Billboard sizes are packed into 16 bits, so the billboard stays 1 km tall and scale carries the size.
      b.width = 1000 * sh.FW / sh.FH;
      b.height = 1000;
      b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;
      b.color = C.Color.WHITE.withAlpha(fade * alpha);
      b.show = fade > 0;
      if (b.show) shown += 1;
      if (i === 0) { px0 = b.show ? px : 0; FX.mpp = mpp; }
    }
    FX.px = px0; FX.shown = shown;
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.coll) fxClear(); return; }
    if (!fxEnsure()) return;
    if (FX.built !== FX.spots) fxBuildSites();
    requestRender();
  }
  // ------------------------------------------------------------------ rushing-water sound
  var FLOOD_SOUND = "/sounds/flood-rush.mp3?v=20261211fl2";
  var snd = null;
  function soundOn() { return Boolean(st.on && st.run && st.playing && st.mode === "sudden" && !FX.hidden); }
  function soundSync() { if (snd) snd.sync(soundOn()); }
  function liveNote(counts) {
    if (!st.run) return "";
    var frac = fractionNow();
    var risen = st.levelM * frac;
    var area = Math.round((counts && counts.landAreaKm2) || 0);
    if (st.mode === "sudden") {
      return "Sudden flood, hour " + hourAt(st.f).toFixed(1) + ". Water " + risen.toFixed(2) + " m of " + st.levelM.toFixed(2) +
        " m (" + Math.round(frac * 100) + "%), about " + area + " km² of land under water. " + evacLine() + ".";
    }
    return "Slow rise, year " + Math.round(yearAt(st.f)) + ". Sea up " + risen.toFixed(2) + " m of " + st.levelM.toFixed(2) +
      " m (" + Math.round(frac * 100) + "%), about " + area + " km² of land below the water. Deaths stay at zero.";
  }
  function evacLine() {
    return st.evac >= 0.9 ? "Ordered evacuation (90%)" : st.evac >= 0.5 ? "Partial evacuation (50%)" : "No evacuation";
  }
  function segOn(nodes, attr, value) {
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      var on = nodes[i].getAttribute(attr) === String(value);
      nodes[i].classList.toggle("on", on);
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function fractionNow() { return waterFraction(st.mode, st.f); }
  function liveFlood() {
    if (!st.grid) return null;
    return flood(st.grid, { levelM: st.levelM, fraction: fractionNow() });
  }
  function fullFlood() {
    if (!st.grid) return null;
    return flood(st.grid, { levelM: st.levelM, fraction: 1 });
  }
  function liveCounts() {
    var run = st.run;
    if (!run || !st.grid) return {};
    var now = liveFlood();
    var full = run.full;
    if (!now || !full) return {};
    var mean = run.areaFull > 0 ? run.peopleFull / run.areaFull : 0;
    var classes = now.classes.map(function (c) {
      var fullClass = null;
      var i;
      for (i = 0; i < full.classes.length; i += 1) if (full.classes[i].id === c.id) fullClass = full.classes[i];
      var depthM = c.areaKm2 > 0 ? c.depthM : (fullClass && fullClass.depthM) || 0;
      return { id: c.id, depthM: depthM, people: mean * c.areaKm2 };
    });
    var counts = impacts({
      classes: classes, evac: st.evac, levelM: st.levelM, mode: st.mode, rise: riseClass(st.levelM)
    });
    counts.landAreaKm2 = now.landAreaKm2;
    counts.fraction = now.fraction;
    counts.surfaceM = now.surfaceM;
    return counts;
  }
  function clockText() {
    var frac = fractionNow();
    if (st.mode === "sudden") {
      return hourAt(st.f).toFixed(1) + " h, water at " + Math.round(frac * 100) + " percent";
    }
    return "Year " + Math.round(yearAt(st.f)) + ", water at " + Math.round(frac * 100) + " percent";
  }
  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("flood", st.on);
    var counts = document.querySelectorAll('[data-sim-count="flood"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "0.25–10 m";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    paintHist();
    var hit = presetFor(st.levelM);
    if ($("fl-preset-note")) {
      $("fl-preset-note").textContent = hit
        ? hit.name + " is " + hit.m.toFixed(1) + " m (" + hit.feet + ") in 2100 on the 2022 global-mean scenarios. Not a local forecast."
        : "Custom level. The presets are the 2022 global-mean heights for 2100, from 0.3 m to 2.0 m.";
    }
    if ($("fl-level")) $("fl-level").value = String(st.levelM);
    if ($("fl-level-v")) $("fl-level-v").textContent = st.levelM.toFixed(2) + " m";
    paintPre();
    segOn(ui.inputs.querySelectorAll("[data-fl-mode]"), "data-fl-mode", st.mode);
    segOn(ui.inputs.querySelectorAll("[data-fl-evac]"), "data-fl-evac", st.evac);
    var where = "Click the globe to set the window. About 80 km on a side.";
    if (st.aim) {
      var place = root.GsaSimUI && root.GsaSimUI.placeText
        ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat)
        : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      where = "Location: window center, " + place + ".";
    }
    ui.place.textContent = where;
    var rate = st.levelM / H_RISE;
    var fan = st.mode === "sudden"
      ? "Sudden flood. The water rises over 3 hours and holds through hour 6. Rise about " + rate.toFixed(2) + " m per hour, so deaths use the " + riseClass(st.levelM) + " side of the wide range."
      : "Slow rise, 2025 to 2150. The water reaches the chosen level in 2100 and then holds. Deaths stay at zero. The property line is exposed home value, not a wave repair bill.";
    fan += " Only low land connected to the sea. Open water is not painted.";
    if (st.busy) fan = "Reading elevation… " + fan;
    if ($("fl-fan")) $("fl-fan").textContent = fan;
    ui.go.disabled = !st.aim || st.busy;
    ui.results.disabled = !st.run || st.run.popStatus === "loading" || st.busy;
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    for (var s = 0; s < speeds.length; s += 1) {
      speeds[s].setAttribute("aria-pressed", Number(speeds[s].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    }
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintReadout();
    fxUpdate();
    soundSync();
  }
  function paintReadout() {
    if (!ui) return;
    if (!st.run) {
      ui.readout.textContent = "Run the simulation to start the clock.";
      ui.counter.innerHTML = "";
      ui.scrub.value = "0";
      return;
    }
    ui.readout.textContent = clockText();
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(clamp(st.f, 0, 1) * 1000));
    var live = liveCounts();
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(live, st.run.popStatus, { note: liveNote(live) });
  }
  function clearFlood() {
    if (root.GsaFloodGrid && root.GsaFloodGrid.clear) {
      try { root.GsaFloodGrid.clear(); } catch (e) { /* layer already gone */ }
    }
  }
  function clearMap() {
    st.run = null;
    st.playing = false;
    st.f = 0;
    st.aim = null;
    st.grid = null;
    st.busy = false;
    st.lastPaint = -1;
    clearEnts();
    clearFlood();
    if (ui) ui.hideCard();
    renderHud();
    requestRender();
  }
  function draw() {
    clearEnts();
    var C = root.Cesium;
    var at = st.aim;
    if (!at || !C) return;
    var box = windowBox(at.lon, at.lat);
    addEnt({
      polyline: {
        positions: C.Cartesian3.fromDegreesArray([
          box.west, box.south, box.east, box.south, box.east, box.north, box.west, box.north, box.west, box.south
        ]),
        width: 2,
        material: color("#d7e6ea", 0.9)
      }
    });
    var mark = addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 11, color: color("#2f6fed", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (mark) mark._fl = "mark";
    requestRender();
  }
  function groundAt(position) {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C || !position) return null;
    var c = null;
    try { c = v.camera.pickEllipsoid(position, v.scene.globe.ellipsoid); } catch (e) { c = null; }
    if (!c && v.scene.globe.pick) {
      var ray = v.camera.getPickRay(position);
      if (ray) c = v.scene.globe.pick(ray, v.scene);
    }
    if (!c) return null;
    var carto = C.Cartographic.fromCartesian(c);
    return { lon: C.Math.toDegrees(carto.longitude), lat: C.Math.toDegrees(carto.latitude) };
  }
  function paintDepth(depth) {
    if (!root.GsaFloodGrid || !root.GsaFloodGrid.paint) return Promise.resolve(null);
    st.lastPaint = fractionNow();
    if (st.mode === "sudden") fxSpots(depth); else FX.spots = [];
    return root.GsaFloodGrid.paint(depth);
  }
  function ensureLoop() {
    if (st.raf) return;
    var last = performance.now();
    var span = st.mode === "sudden" ? 12 : 20;
    var tick = function (now) {
      st.raf = 0;
      if (!st.on || !st.run) return;
      if (st.playing) {
        var dt = now - last;
        st.f = Math.min(1, st.f + (dt / 1000) * st.speed / span);
        if (st.f >= 1) st.playing = false;
        var frac = fractionNow();
        if (Math.abs(frac - st.lastPaint) >= 0.04 || !st.playing) {
          var nowFlood = liveFlood();
          if (nowFlood) paintDepth(nowFlood.depth);
        }
        renderHud();
      }
      last = now;
      if (st.playing) st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    if (st.f >= 1) st.f = 0;
    st.playing = true;
    ensureLoop();
    renderHud();
  }
  function pause() { st.playing = false; renderHud(); }
  function seek(f) {
    st.f = clamp(num(f, 0), 0, 1);
    var nowFlood = liveFlood();
    if (nowFlood) paintDepth(nowFlood.depth);
    renderHud();
    if (st.playing) ensureLoop();
  }
  function applyPeople(run, stat, full) {
    run.popStatus = stat && stat.status ? stat.status : "error";
    run.peopleFull = stat && stat.people > 0 ? stat.people : 0;
    run.areaFull = full.landAreaKm2;
    run.full = full;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var full = fullFlood();
    if (!full) return;
    run.full = full;
    run.areaFull = full.landAreaKm2;
    if (!root.GsaFloodGrid || !root.GsaFloodGrid.stats) {
      run.popStatus = "error";
      renderHud();
      return;
    }
    root.GsaFloodGrid.stats(full.depth).then(function (stat) {
      if (st.run !== run || seq !== st.popSeq) return;
      applyPeople(run, stat, full);
      renderHud();
    }, function () {
      if (st.run !== run || seq !== st.popSeq) return;
      run.popStatus = "error";
      renderHud();
    });
  }
  function lookupSoon(run) {
    if (st.popTimer) clearTimeout(st.popTimer);
    st.popTimer = setTimeout(function () {
      st.popTimer = 0;
      if (st.run === run) lookup(run);
    }, 350);
  }
  function retryPop() { if (st.run) { st.run.popStatus = "loading"; lookup(st.run); } }
  function onShape() {
    if (st.run && st.grid) {
      st.run.popStatus = "loading";
      lookupSoon(st.run);
      var nowFlood = liveFlood();
      if (nowFlood) paintDepth(nowFlood.depth);
    }
    draw();
    renderHud();
  }
  function runAtAim() {
    if (!st.aim || !root.GsaFloodGrid || !root.GsaFloodGrid.load) return;
    var aim = st.aim;
    var seq = ++st.popSeq;
    st.busy = true;
    st.playing = false;
    st.f = 0;
    st.run = null;
    FX.hidden = false;
    renderHud();
    var box = windowBox(aim.lon, aim.lat);
    root.GsaFloodGrid.load(box, { maxCells: gridCap(), level: 11 }).then(function (grid) {
      if (!st.on || st.aim !== aim || seq !== st.popSeq) {
        if (seq === st.popSeq) st.busy = false;
        return;
      }
      st.grid = grid;
      st.busy = false;
      var full = flood(grid, { levelM: st.levelM, fraction: 1 });
      var run = { popStatus: "loading", peopleFull: 0, areaFull: full.landAreaKm2, full: full };
      st.run = run;
      st.f = 0;
      var early = flood(grid, { levelM: st.levelM, fraction: waterFraction(st.mode, 0) });
      paintDepth(early.depth);
      draw();
      renderHud();
      return root.GsaFloodGrid.stats(full.depth).then(function (stat) {
        if (st.run !== run || seq !== st.popSeq) return;
        applyPeople(run, stat, full);
        renderHud();
        play();
      });
    }).catch(function () {
      if (seq !== st.popSeq) return;
      st.busy = false;
      if (ui) ui.place.textContent = "Elevation did not load, so the water was not drawn.";
      renderHud();
    });
  }
  function factRows(counts) {
    var C = root.GsaSimCommon;
    var hit = presetFor(st.levelM);
    var rows = C.row("Level", st.levelM.toFixed(2) + " m above today's high water") +
      C.row("Scenario", hit ? hit.name + ", 2100 global mean" : "Custom level") +
      C.row("Mode", st.mode === "sudden" ? "Sudden flood, hours" : "Slow rise, 2025 to 2150") +
      C.row("Evacuation", st.evac >= 0.9 ? "Ordered, 90 percent" : st.evac >= 0.5 ? "Partial, 50 percent" : "None");
    if (st.mode === "sudden") {
      rows += C.row("Rise", counts.rise === "fast" ? "Fast, at least 0.5 m per hour" : "Slow, under 0.5 m per hour");
    }
    if (!st.run || st.run.popStatus === "error") rows += C.row("People, deaths, buildings", "Unavailable");
    else {
      var money = st.mode === "slow" ? "Exposed value (" + counts.dollarsYear + ")" : "Property damage (" + counts.dollarsYear + ")";
      rows += C.row("People exposed", C.fmt(counts.people)) +
        C.row("Deaths, low–high", C.range(counts.deathsLo, counts.deathsHi)) +
        C.row("Deaths, likely", C.fmt(counts.deathsLikely)) +
        C.row("Death rate", C.pctRange(counts)) +
        C.row("Injured", C.range(counts.injuredLo, counts.injuredHi)) +
        C.row("Displaced", C.range(counts.displacedLo, counts.displacedHi)) +
        C.row("Buildings destroyed", C.range(counts.destroyedLo, counts.destroyedHi)) +
        C.row("Buildings damaged", C.range(counts.damagedLo, counts.damagedHi)) +
        C.row(money, C.usdRange(counts.usdLo, counts.usdHi));
    }
    if (st.run) rows += C.row("Wet land in the window", (counts.landAreaKm2 || 0).toFixed(0) + " km² at this moment");
    return rows;
  }
  function openResults() {
    if (!st.run || !ui || st.run.popStatus === "loading") return;
    st.hudClosed = true;
    var note = st.mode === "slow"
      ? "<p>Deaths stay at zero because the rise takes decades. This is not a wave and it is not a storm tide. The property line is the 2025 value of homes on land below the water. An evacuation changes how many people are counted as displaced. It does not change the buildings.</p>"
      : "<p>Deaths and injuries use the people who remain. Buildings do not change when an evacuation is on. The rise over the first 3 hours picks the fast or slow side of the wide range.</p>";
    note += "<p>Only low land connected to the sea is wet. A hollow behind high ground stays dry. Land at or below 0 m is treated as open water and is not counted. Levees, seawalls, and tide gates are not in the elevation. A sampled height can be off by several metres.</p>";
    ui.showCard("Full results", "#2f6fed", "<dl class=\"hz-facts\">" + factRows(liveCounts()) + "</dl>" + note);
  }
  function openMethod() {
    if (!ui) return;
    st.hudClosed = true;
    var d = st.data || {};
    var lines = (d.method || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("");
    ui.showCard("How this estimate works", "#94a3b8", lines + root.GsaSimCommon.sourcesHtml(d.sources || []));
  }
  function loadData() {
    if (st.data) return Promise.resolve(st.data);
    return fetch("/sims/flood.json").then(function (r) { return r.json(); }).then(function (d) {
      st.data = d;
      if (ui && d.disclaimer) ui.disc.textContent = d.disclaimer;
      return d;
    }, function () { return null; });
  }
  function setActive(on) {
    mount();
    on = Boolean(on);
    if (on === st.on) { if (on) { st.hudClosed = false; renderHud(); } return; }
    if (on) {
      if (root.GsaTornadoSim && root.GsaTornadoSim.isOn && root.GsaTornadoSim.isOn()) root.GsaTornadoSim.setActive(false);
      if (root.GsaHazardSim && root.GsaHazardSim.clearOwn) { try { root.GsaHazardSim.clearOwn(); } catch (e) {} }
      if (root.GsaMap && root.GsaMap.isOn && root.GsaMap.isOn("effects")) { try { root.GsaMap.setLayer("effects", false); } catch (e2) {} }
      st.on = true;
      st.hudClosed = false;
      FX.hidden = false;
      loadData();
      renderHud();
    } else {
      st.on = false;
      leaveHist();
      st.playing = false;
      st.run = null;
      st.aim = null;
      st.grid = null;
      st.busy = false;
      clearEnts();
      clearFlood();
      if (ui) ui.hideCard();
      renderHud();
    }
  }
  function hideHud() { if (st.on) { st.hudClosed = true; renderHud(); } }
  function ownsPick(position) {
    if (!st.on) return false;
    var v = viewer();
    if (!v) return false;
    var hits = [];
    try { hits = v.scene.drillPick(position, 6) || []; } catch (e) { return false; }
    return hits.some(function (hit) { return hit && hit.id && hit.id._fl; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    st.aim = g;
    st.run = null;
    st.grid = null;
    st.playing = false;
    st.f = 0;
    st.lastPaint = -1;
    clearFlood();
    if (ui) { ui.hideCard(); st.hudClosed = false; }
    draw();
    renderHud();
    return true;
  }
  function init(o) { ctx = o || ctx; mount(); }
  function clearAll() { if (st.on) setActive(false); }

  if (root.GsaSimRegistry) {
    root.GsaSimRegistry.register("flood", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaFloodSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: model,
    setAim: function (lon, lat) { st.aim = { lon: lon, lat: lat }; draw(); renderHud(); },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    state: function () {
      return { on: st.on, hist: st.hist, mode: st.mode, levelM: st.levelM, aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null,
        run: Boolean(st.run), busy: st.busy, f: st.f, playing: st.playing, overlay: HX.ents.length + (HX.prim ? 1 : 0),
        globe: Boolean(HX.prim), p: HX.p, day: curHist() && curHist().kjv ? noahDay() : null };
    },
    debug: function () {
      return { playing: st.playing, mode: st.mode, f: st.f, fx: Boolean(FX.coll), fxHidden: FX.hidden, spots: FX.spots.length,
        shown: FX.shown, px: Math.round(FX.px || 0), camH: Math.round(FX.camH || 0), meters: Math.round((FX.px || 0) * (FX.mpp || 0)),
        soundPlaying: Boolean(snd && snd.playing()), soundMuted: Boolean(snd && snd.muted()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
