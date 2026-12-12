/* Global Status · HURRICANE STORM SURGE (GsaHurricaneSim)
 *
 * Surge only. The old Saffir-Simpson ranges are typical heights, not a
 * forecast. Wind and rain are not added. Public-safety illustration,
 * not a prediction. Levees are not in the elevation.
 */
(function (root) {
  "use strict";

  var EARTH_KM = 6371;
  var FT = 0.3048;
  var MILE_KM = 1.609344;
  var T0 = -12;
  var T1 = 6;
  var INLAND_M_PER_KM = 8 / 15;
  var PEAK_RIGHT_KM = 15 * MILE_KM;
  var L_REF_KM = 48;
  var REF_MPH = 12;
  var CATS = [
    { id: 1, loFt: 4, hiFt: 5, typicalM: 4.5 * FT },
    { id: 2, loFt: 6, hiFt: 8, typicalM: 7 * FT },
    { id: 3, loFt: 9, hiFt: 12, typicalM: 10.5 * FT },
    { id: 4, loFt: 13, hiFt: 18, typicalM: 15.5 * FT },
    { id: 5, loFt: 18, hiFt: null, typicalM: 20 * FT }
  ];

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function catById(id) {
    var i;
    for (i = 0; i < CATS.length; i += 1) if (CATS[i].id === Number(id)) return CATS[i];
    return CATS[3];
  }
  function feet(m) { return num(m, 0) / FT; }
  function rangeText(cat) {
    if (!cat) return "";
    if (cat.hiFt == null) return "over " + cat.loFt + " ft";
    return cat.loFt + " to " + cat.hiFt + " ft";
  }

  function destPoint(lon, lat, bearingDeg, km) {
    var d = km / EARTH_KM;
    var br = bearingDeg * Math.PI / 180;
    var la1 = lat * Math.PI / 180;
    var lo1 = lon * Math.PI / 180;
    var la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
    var lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    return { lon: ((lo2 * 180 / Math.PI + 540) % 360) - 180, lat: la2 * 180 / Math.PI };
  }
  function bearingOf(a, b) {
    var la1 = a.lat * Math.PI / 180;
    var la2 = b.lat * Math.PI / 180;
    var dlo = (b.lon - a.lon) * Math.PI / 180;
    var x = Math.atan2(Math.sin(dlo) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dlo));
    return (x * 180 / Math.PI + 360) % 360;
  }
  function offsetKm(lon0, lat0, lon1, lat1) {
    return {
      east: (lon1 - lon0) * Math.PI / 180 * EARTH_KM * Math.cos(lat0 * Math.PI / 180),
      north: (lat1 - lat0) * Math.PI / 180 * EARTH_KM
    };
  }
  function project(offset, headingDeg) {
    var r = headingDeg * Math.PI / 180;
    var fwdE = Math.sin(r);
    var fwdN = Math.cos(r);
    return {
      along: offset.east * fwdE + offset.north * fwdN,
      cross: offset.east * Math.cos(r) + offset.north * (-Math.sin(r))
    };
  }
  function lengthScaleKm(speedMph) {
    var factor = clamp(clamp(num(speedMph, REF_MPH), 1, 40) / REF_MPH, 0.6, 1.8);
    return L_REF_KM * factor;
  }
  function surgeFraction(hour) {
    var h = clamp(num(hour, 0), T0, T1);
    if (h <= -3) return 0.05 + (0.2 - 0.05) * ((h + 12) / 9);
    if (h <= 0) return 0.2 + 0.8 * ((h + 3) / 3);
    return 1;
  }
  function riseClass(surgeM) {
    return (0.8 * Math.max(0, num(surgeM, 0))) / 3 >= 0.5 ? "fast" : "slow";
  }
  function flatReachKm(surgeM) {
    var s = Math.max(0, num(surgeM, 0));
    return s / INLAND_M_PER_KM;
  }
  function injuryFraction(depthM) {
    var d = Math.max(0, num(depthM, 0));
    if (d <= 0) return [0, 0];
    if (d < 0.5) return [0.005, 0.05];
    if (d < 2) return [0.02, 0.15];
    if (d < 5) return [0.05, 0.3];
    return [0.08, 0.4];
  }
  function windowBox(lon, lat, headingDeg) {
    var inland = destPoint(lon, lat, headingDeg, 18);
    var center = destPoint(inland.lon, inland.lat, headingDeg + 90, 18);
    var half = 55;
    var cos = Math.max(0.2, Math.cos(center.lat * Math.PI / 180));
    var dLat = half / 111.2;
    var dLon = half / (111.2 * cos);
    return {
      west: center.lon - dLon, east: center.lon + dLon,
      south: center.lat - dLat, north: center.lat + dLat
    };
  }

  function flood(grid, opts) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    if (!FG) throw new Error("Flood grid is not loaded");
    opts = opts || {};
    var surgeM = Math.max(0, num(opts.surgeM, 0));
    var hour = num(opts.hour, 0);
    var frac = surgeFraction(hour);
    var L = lengthScaleKm(opts.speedMph);
    var heading = num(opts.headingDeg, 0);
    var lon = num(opts.lon, 0);
    var lat = num(opts.lat, 0);
    var n = grid.cols * grid.rows;
    var surface = new Float64Array(n);
    var shifted = new Float64Array(n);
    var i, col, row, at, off, pr, coast;
    for (i = 0; i < n; i += 1) {
      col = i % grid.cols;
      row = (i - col) / grid.cols;
      at = FG.cellCenter(grid, col, row);
      off = offsetKm(lon, lat, at.lon, at.lat);
      pr = project(off, heading);
      coast = surgeM * frac * Math.exp(-Math.pow((pr.cross - PEAK_RIGHT_KM) / L, 2));
      surface[i] = Math.max(0, coast - INLAND_M_PER_KM * Math.abs(pr.along));
      var h = grid.heights[i];
      shifted[i] = h === h ? h - surface[i] : NaN;
    }
    var filled = FG.fillHeights(shifted, grid.cols, grid.rows, 0, { sea: opts.sea !== false });
    var classes = {};
    FG.CLASSES.forEach(function (item) {
      classes[item.id] = { id: item.id, label: item.label, areaKm2: 0, depthSum: 0 };
    });
    var landArea = 0;
    for (i = 0; i < n; i += 1) {
      if (!(grid.heights[i] > 0)) {
        filled.depth[i] = 0;
        filled.flooded[i] = 0;
        continue;
      }
      if (!(filled.depth[i] > 0)) continue;
      row = Math.floor(i / grid.cols);
      var area = FG.cellAreaKm2(grid, row);
      var id = FG.classOf(filled.depth[i]);
      if (!id) continue;
      classes[id].areaKm2 += area;
      classes[id].depthSum += filled.depth[i] * area;
      landArea += area;
    }
    var list = FG.CLASSES.map(function (item) {
      var c = classes[item.id];
      return {
        id: c.id, label: c.label, areaKm2: c.areaKm2,
        depthM: c.areaKm2 > 0 ? c.depthSum / c.areaKm2 : (item.lo + Math.min(item.hi, item.lo + 1)) / 2
      };
    });
    return {
      depth: filled.depth,
      flooded: filled.flooded,
      surface: surface,
      classes: list,
      landAreaKm2: landArea,
      fraction: frac,
      lengthKm: L,
      rise: riseClass(surgeM),
      flatReachKm: flatReachKm(surgeM * frac),
      peakRightKm: PEAK_RIGHT_KM
    };
  }

  function farthestInlandKm(grid, depth, origin, headingDeg) {
    var FG = root.GsaFloodGrid.model;
    var best = 0;
    var i, col, row, at, pr;
    for (i = 0; i < depth.length; i += 1) {
      if (!(depth[i] > 0.02) || !(grid.heights[i] > 0)) continue;
      col = i % grid.cols;
      row = (i - col) / grid.cols;
      at = FG.cellCenter(grid, col, row);
      pr = project(offsetKm(origin.lon, origin.lat, at.lon, at.lat), headingDeg);
      if (Math.abs(pr.cross - PEAK_RIGHT_KM) > 3) continue;
      if (Math.abs(pr.along) > best) best = Math.abs(pr.along);
    }
    return best;
  }

  function impacts(opts) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    var C = root.GsaSimCommon;
    if (!FG || !C) throw new Error("Shared helpers are not loaded");
    opts = opts || {};
    var evac = clamp(num(opts.evac, 0), 0, 0.95);
    var surgeM = Math.max(0, num(opts.surgeM, 0));
    var rise = opts.rise || riseClass(surgeM);
    var people = 0;
    var deathsLo = 0, deathsHi = 0, deathsLikely = 0;
    var injuredLo = 0, injuredHi = 0;
    var displacedLo = 0, displacedHi = 0;
    var destroyedLo = 0, destroyedHi = 0, damagedLo = 0, damagedHi = 0, usdLo = 0, usdHi = 0;
    (opts.classes || []).forEach(function (item) {
      var n = Math.max(0, num(item.people, 0));
      if (!(n > 0)) return;
      people += n;
      var stay = n * (1 - evac);
      var depthM = Math.max(0, num(item.depthM, 0));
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
      var dmg = C.damage(n, FG.buildingShares(depthM));
      if (!dmg) return;
      destroyedLo += dmg.destroyedLo;
      destroyedHi += dmg.destroyedHi;
      damagedLo += dmg.damagedLo;
      damagedHi += dmg.damagedHi;
      usdLo += dmg.usdLo;
      usdHi += dmg.usdHi;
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
      dollarsYear: C.property.dollarsYear,
      rise: rise, evac: evac, wide: true
    };
  }

  var model = {
    CATS: CATS,
    FT: FT,
    T0: T0,
    T1: T1,
    INLAND_M_PER_KM: INLAND_M_PER_KM,
    PEAK_RIGHT_KM: PEAK_RIGHT_KM,
    L_REF_KM: L_REF_KM,
    catById: catById,
    feet: feet,
    rangeText: rangeText,
    dest: destPoint,
    bearing: bearingOf,
    lengthScaleKm: lengthScaleKm,
    surgeFraction: surgeFraction,
    riseClass: riseClass,
    flatReachKm: flatReachKm,
    windowBox: windowBox,
    flood: flood,
    farthestInlandKm: farthestInlandKm,
    impacts: impacts,
    injuryFraction: injuryFraction
  };
  root.GsaHurricaneModel = model;
  root.GsaHurricaneSim = { model: model };
  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, cat: 4, surgeM: CATS[3].typicalM, speedMph: 12,
    heading: 0, evac: 0, aim: null, raw: null, snapNote: "", grid: null, run: null,
    hour: T0, playing: false, speed: 1, raf: 0, drag: null, dragHandler: null,
    justDragged: 0, popSeq: 0, popTimer: 0, snapSeq: 0, busy: false, data: null,
    lastPaint: -1,
    hist: "custom", histDrop: null, histEnts: [], histPath: null, histSeq: 0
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
    return '<svg class="layer-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1.45"/><path d="M12 9.2c2.1.2 3.4 1.5 3.3 3.2-.2 2-1.8 3.2-3.6 3" stroke-linecap="round"/><path d="M12 6.3c3.8.4 6.2 2.6 5.9 5.6-.4 3.6-3.3 5.8-6.6 5.4" stroke-linecap="round"/><path d="M12 3.4c5.4.5 8.8 3.8 8.4 8" stroke-linecap="round"/></svg>';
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
  function params(hour) {
    var at = st.aim || { lon: 0, lat: 0 };
    return {
      lon: at.lon, lat: at.lat, headingDeg: st.heading, speedMph: st.speedMph,
      surgeM: st.surgeM, hour: hour
    };
  }
  function shorePoint(lon, lat) {
    var land = root.GsaLand;
    if (!land || !land.isLand) return null;
    var best = null;
    var bestD = 1e18;
    var step = 2;
    var span = 40;
    var cos = Math.max(0.2, Math.cos(lat * Math.PI / 180));
    var n, e, plat, plon, here, dLat, dLon, touch, dist;
    for (n = -span; n <= span; n += step) {
      for (e = -span; e <= span; e += step) {
        plat = lat + n / 111.2;
        plon = lon + e / (111.2 * cos);
        here = land.isLand(plon, plat);
        if (here !== true) continue;
        dLat = 1.6 / 111.2;
        dLon = 1.6 / (111.2 * cos);
        touch = land.isLand(plon + dLon, plat) === false || land.isLand(plon - dLon, plat) === false ||
          land.isLand(plon, plat + dLat) === false || land.isLand(plon, plat - dLat) === false;
        if (!touch) continue;
        dist = n * n + e * e;
        if (dist < bestD) {
          bestD = dist;
          best = { lon: plon, lat: plat, km: Math.sqrt(dist) };
        }
      }
    }
    return best;
  }

  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "hu",
      title: "Hurricane Simulator",
      icon: icon(),
      lede: "Click a coast. The blue water is storm surge only, highest to the right of the track. Typical heights from the old scale, not a forecast.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.inputs.innerHTML =
      '<p class="tn-label hu-label">Historical hurricanes</p>' +
      '<div id="hu-histpick" class="tn-hist-drop hu-hist-drop"></div>' +
      '<div class="tn-hist hu-hist" id="hu-hist" hidden aria-live="polite"></div>' +
      '<div class="hz-seq hu-cats" role="group" aria-label="Category">' +
      CATS.map(function (c) {
        return '<button type="button" class="hz-seg" data-hu-cat="' + c.id + '">Cat ' + c.id + '</button>';
      }).join("") +
      '</div>' +
      '<p class="hz-place" id="hu-range"></p>' +
      '<label class="tn-range"><span>Surge height <strong id="hu-surge-v"></strong></span><input type="range" id="hu-surge" min="0.5" max="10" step="0.1" value="4.7" aria-label="Surge height in metres"></label>' +
      '<label class="tn-range"><span>Forward speed <strong id="hu-speed-v"></strong></span><input type="range" id="hu-speed" min="5" max="25" step="1" value="12" aria-label="Forward speed in miles per hour"></label>' +
      '<div class="hz-seq" role="group" aria-label="Evacuation"><button type="button" class="hz-seg" data-hu-evac="0">None</button><button type="button" class="hz-seg" data-hu-evac="0.5">Partial 50%</button><button type="button" class="hz-seg" data-hu-evac="0.9">Ordered 90%</button></div>' +
      '<p class="hz-place" id="hu-fan"></p>';
    if (root.GsaSimUI && root.GsaSimUI.dropdown) {
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "hu-hist", host: $("hu-histpick"), placeholder: "Historical hurricanes", label: "Historical hurricanes",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("hu-surge").addEventListener("input", function (e) {
      leaveHist();
      st.surgeM = Number(e.target.value);
      onShape();
    });
    $("hu-speed").addEventListener("input", function (e) {
      leaveHist();
      st.speedMph = Number(e.target.value);
      onShape();
    });
    ui.inputs.addEventListener("click", function (e) {
      var cat = e.target.closest("[data-hu-cat]");
      var ev = e.target.closest("[data-hu-evac]");
      if (cat) {
        leaveHist();
        st.cat = Number(cat.getAttribute("data-hu-cat"));
        st.surgeM = catById(st.cat).typicalM;
        onShape();
      }
      if (ev) {
        st.evac = Number(ev.getAttribute("data-hu-evac"));
        if (st.run) st.run.evac = st.evac;
        renderHud();
      }
    });
    ui.go.addEventListener("click", runAtAim);
    // Phones: fold the panel away on Run so the run is in view (the run keeps playing).
    root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); if (snd) snd.stop(); seek(0); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-sim-speed")) || 1; renderHud(); return; }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#hu-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () { leaveHist(); clearMap(); });
    // Closing the panel pauses the storm, stops the sound and lifts the picture.
    $("hu-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      if (snd) snd.stop();
      fxClear();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; fxUpdate(); renderHud(); });
    snd = ui.sound({ id: "hu", src: HURRICANE_SOUND, label: "Storm sound", storageKey: "gsa-hurricane-sound", buttonId: "hu-sound", volume: 0.85, isPlaying: function () { return Boolean(st.on && st.run && st.playing); } });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "hu-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    return ui;
  }

  function segOn(nodes, attr, value) {
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      var on = nodes[i].getAttribute(attr) === String(value);
      nodes[i].classList.toggle("on", on);
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function clockText(hour) {
    if (hour < -0.05) return Math.abs(hour).toFixed(1) + " h before landfall";
    if (hour > 0.05) return hour.toFixed(1) + " h after landfall";
    return "Landfall";
  }
  function liveFlood() {
    if (!st.grid || !st.aim) return null;
    return flood(st.grid, params(st.hour));
  }
  function liveCounts() {
    var run = st.run;
    if (!run || !st.grid) return {};
    var now = liveFlood();
    if (!now) return {};
    var mean = run.areaFull > 0 ? run.peopleFull / run.areaFull : 0;
    var classes = now.classes.map(function (c) {
      return { id: c.id, depthM: c.depthM, people: mean * c.areaKm2 };
    });
    var counts = impacts({ classes: classes, evac: st.evac, surgeM: st.surgeM, rise: now.rise });
    counts.landAreaKm2 = now.landAreaKm2;
    counts.fraction = now.fraction;
    return counts;
  }
  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("hurricane", st.on);
    var counts = document.querySelectorAll('[data-sim-count="hurricane"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "Cat 1–5";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    paintHist();
    var cat = catById(st.cat);
    if ($("hu-range")) {
      $("hu-range").textContent = "Category " + cat.id + " on the old scale was " + rangeText(cat) + ". Typical, not a forecast. Category 5 has no upper foot value in that table, so its button uses 20 ft.";
    }
    if ($("hu-surge")) $("hu-surge").value = String(Math.round(st.surgeM * 10) / 10);
    if ($("hu-surge-v")) $("hu-surge-v").textContent = st.surgeM.toFixed(1) + " m (" + feet(st.surgeM).toFixed(0) + " ft)";
    if ($("hu-speed")) $("hu-speed").value = String(st.speedMph);
    if ($("hu-speed-v")) $("hu-speed-v").textContent = st.speedMph + " mph";
    segOn(ui.inputs.querySelectorAll("[data-hu-cat]"), "data-hu-cat", st.cat);
    segOn(ui.inputs.querySelectorAll("[data-hu-evac]"), "data-hu-evac", st.evac);
    var where = "Click the globe on a coast. Drag the handle to set the approach.";
    if (st.aim) {
      var place = root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      where = "Location: landfall, " + place + ". " + (st.snapNote || "");
    }
    ui.place.textContent = where;
    var reach = flatReachKm(st.surgeM);
    var fan = "On flat land at sea level, " + st.surgeM.toFixed(1) + " m of water reaches about " + reach.toFixed(0) + " km inland. The highest water is to the right of the track. Alongshore scale about " + lengthScaleKm(st.speedMph).toFixed(0) + " km.";
    if (st.busy) fan = "Reading elevation… " + fan;
    if ($("hu-fan")) $("hu-fan").textContent = fan;
    ui.go.disabled = !st.aim || st.busy;
    ui.results.disabled = !st.run || st.run.popStatus === "loading" || st.busy;
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    for (var s = 0; s < speeds.length; s += 1) speeds[s].setAttribute("aria-pressed", Number(speeds[s].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintReadout();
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
    var frac = surgeFraction(st.hour);
    ui.readout.textContent = clockText(st.hour) + ", water at " + Math.round(frac * 100) + " percent of the peak";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(((st.hour - T0) / (T1 - T0)) * 1000));
    var counts = liveCounts();
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote(counts) });
  }
  function clearFlood() {
    if (root.GsaFloodGrid && root.GsaFloodGrid.clear) {
      try { root.GsaFloodGrid.clear(); } catch (e) { /* layer already gone */ }
    }
  }
  function clearMap() {
    st.run = null;
    st.playing = false;
    st.hour = T0;
    st.aim = null;
    st.grid = null;
    st.busy = false;
    st.lastPaint = -1;
    clearEnts();
    fxClear();
    if (snd) snd.stop();
    clearFlood();
    if (ui) ui.hideCard();
    renderHud();
    requestRender();
  }
  function draw() {
    clearEnts();
    var C = root.Cesium;
    var at = st.aim;
    if (!at || !C) { fxUpdate(); return; }
    var back = destPoint(at.lon, at.lat, st.heading + 180, 28);
    var ahead = destPoint(at.lon, at.lat, st.heading, 18);
    addEnt({
      polyline: {
        positions: C.Cartesian3.fromDegreesArray([back.lon, back.lat, at.lon, at.lat, ahead.lon, ahead.lat]),
        width: 2,
        material: color("#d7e6ea", 0.9)
      }
    });
    addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 11, color: color("#2f6fed", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    var handle = addEnt({
      position: C.Cartesian3.fromDegrees(back.lon, back.lat),
      point: { pixelSize: 14, color: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (handle) handle._hu = "handle";
    var origin = addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 4, color: color("#2f6fed", 0.01), disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (origin) origin._hu = "origin";
    fxUpdate();
    requestRender();
  }

  // ------------------------------------------------------------------ historical hurricanes
  // Real storms from hurricane-history.js. Picking one loads the real best track, the landfall
  // category, surge, forward speed and approach heading into the controls, draws the whole track
  // (coloured by strength), flies the camera to it and runs the surge at the real landfall.
  // The eye picture follows the real track at the real forward speed. The surge math is unchanged.
  var KT_MPH = 1.15078;
  function histList() { return root.GsaHurricaneHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function gcKm(a, b) {
    var r = Math.PI / 180, la1 = a.lat * r, la2 = b.lat * r;
    var h = Math.pow(Math.sin((la2 - la1) / 2), 2) + Math.cos(la1) * Math.cos(la2) * Math.pow(Math.sin((b.lon - a.lon) * r / 2), 2);
    return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function trackPath(h) {
    var pts = h.route.map(function (p) { return { lat: p[0], lon: p[1] }; });
    var cum = [0];
    for (var i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + gcKm(pts[i - 1], pts[i]));
    return { pts: pts, cum: cum, total: cum[cum.length - 1], lfKm: cum[h.lfIndex] || 0 };
  }
  // Point on the real track, km after (+) or before (-) the landfall.
  function histPointAt(km) {
    var P = curHist() && st.histPath;
    if (!P || !st.run) return null;
    var d = clamp(P.lfKm + km, 0, P.total);
    for (var i = 1; i < P.pts.length; i += 1) {
      if (P.cum[i] >= d) {
        var seg = P.cum[i] - P.cum[i - 1];
        var a = P.pts[i - 1], b = P.pts[i];
        if (!(seg > 0)) return { lon: b.lon, lat: b.lat };
        return destPoint(a.lon, a.lat, bearingOf(a, b), d - P.cum[i - 1]);
      }
    }
    var last = P.pts[P.pts.length - 1];
    return { lon: last.lon, lat: last.lat };
  }
  function ktColor(kt) {
    if (kt == null) return "#d7e6ea";
    var mph = kt * KT_MPH;
    if (mph >= 157) return "#c026d3";
    if (mph >= 130) return "#dc2626";
    if (mph >= 111) return "#f97316";
    if (mph >= 96) return "#f59e0b";
    if (mph >= 74) return "#facc15";
    if (mph >= 39) return "#12b76a";
    return "#60a5fa";
  }
  function clearTrack() {
    var v = viewer();
    if (v) st.histEnts.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    st.histEnts = [];
  }
  function drawTrack(h) {
    clearTrack();
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return;
    var R = h.route;
    for (var i = 1; i < R.length; i += 1) {
      st.histEnts.push(v.entities.add({ polyline: {
        positions: C.Cartesian3.fromDegreesArray([R[i - 1][1], R[i - 1][0], R[i][1], R[i][0]]),
        width: 3, arcType: C.ArcType.GEODESIC, material: color(ktColor(R[i][2] != null ? R[i][2] : R[i - 1][2]), 0.9)
      } }));
    }
    R.forEach(function (p, j) {
      st.histEnts.push(v.entities.add({ position: C.Cartesian3.fromDegrees(p[1], p[0]),
        point: { pixelSize: j === h.lfIndex ? 0 : 5, color: color(ktColor(p[2]), 1), outlineColor: color("#0b1218", 1), outlineWidth: 1 } }));
    });
    requestRender();
  }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function flyHist(h, seq, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    var w = 180, s = 90, e = -180, n = -90;
    h.route.forEach(function (p) { w = Math.min(w, p[1]); e = Math.max(e, p[1]); s = Math.min(s, p[0]); n = Math.max(n, p[0]); });
    var pLat = Math.max(2, (n - s) * 0.15), pLon = Math.max(2, (e - w) * 0.15);
    var extraS = isPhone() ? (n - s + pLat * 2) * 0.8 : 0;
    var extraE = isPhone() ? 0 : (e - w + pLon * 2) * 0.45;
    var lf = h.landfall;
    var close = function () {
      if (seq !== st.histSeq || !curHist()) return;
      var hgt = isPhone() ? 1150000 : 850000;
      // Landfall view: the coast in the middle, offset so the panel does not cover it.
      var dLat = isPhone() ? -3.2 : 0, dLon = isPhone() ? 0 : 2.4 / Math.max(0.3, Math.cos(lf.lat * Math.PI / 180));
      try { v.camera.flyTo({ destination: C.Cartesian3.fromDegrees(lf.lon + dLon, lf.lat + dLat, hgt), duration: 2.2 }); } catch (err) {}
      done();
    };
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(Math.max(-180, w - pLon), Math.max(-89, s - pLat - extraS), Math.min(180, e + pLon + extraE), Math.min(89, n + pLat)), duration: 2.2,
        complete: function () { setTimeout(close, 1400); }, cancel: close });
    } catch (err2) { close(); }
  }
  function leaveHist() {
    if (!curHist()) return;
    st.hist = "custom";
    st.histSeq += 1;
    st.histPath = null;
    clearTrack();
    requestRender();
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      leaveHist();
      if (was) clearMap(); else renderHud();
      return false;
    }
    var lf = h.landfall;
    clearMap();
    st.hist = h.id;
    var seq = (st.histSeq += 1);
    st.cat = clamp(lf.cat || h.peakCat || 4, 1, 5);
    st.surgeM = clamp(Math.round((lf.surgeM != null ? lf.surgeM : catById(st.cat).typicalM) * 10) / 10, 0.5, 10);
    st.speedMph = clamp(Math.round(lf.fwdMph || REF_MPH), 5, 25);
    st.heading = ((Math.round(lf.heading) % 360) + 360) % 360;
    st.histPath = trackPath(h);
    st.aim = { lon: lf.lon, lat: lf.lat };
    st.raw = st.aim;
    st.snapNote = "Historical landfall: " + lf.place + ", " + lf.date + ".";
    st.hudClosed = false;
    FX.hidden = false;
    drawTrack(h);
    draw();
    renderHud();
    var info = $("hu-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, seq, function () { if (seq === st.histSeq && curHist() && st.on) runAtAim(); });
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var lf = h.landfall;
    var lfTxt = "Cat " + lf.cat + (lf.mph ? " · " + lf.mph + " mph (" + Math.round(lf.mph * MILE_KM) + " km/h)" : " · winds not measured") + (lf.mb ? " · " + lf.mb + " mb" : "");
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<dl class="hz-facts tn-hist-facts">' +
      f("Date", h.date) +
      f("Basin", h.basin) +
      f("Route", h.areas) +
      f("Peak", h.peak) +
      f("Min. pressure", h.pressure) +
      f("Landfall shown", lf.place + ", " + lf.date + " · " + lfTxt) +
      f("Forward speed", "About " + lf.fwdMph + " mph (" + Math.round(lf.fwdMph * MILE_KM) + " km/h) near landfall" + (lf.fwdMph > 25 || lf.fwdMph < 5 ? " · the slider runs 5–25 mph" : "")) +
      f("Storm surge", h.surge) +
      f("Deaths", h.deaths) +
      f("Damage", h.damage) +
      "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">Track: ' + esc(h.track) + ", coloured by strength (green tropical storm, yellow to magenta Cat 1–5, pale where winds are unknown). The water is the simulator surge at the landfall with present-day population; the counts are the simulator estimate, not the historical toll.</p>";
  }
  function paintHist() {
    if (!st.histDrop) return;
    var h = curHist();
    st.histDrop.render({
      items: [{ id: "custom", name: "None", sub: "Pick your own coast and settings" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
      selected: h ? h.id : "custom",
      label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical hurricanes" }
    });
    var info = $("hu-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-hu-hist") !== key) { info.setAttribute("data-hu-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
    }
  }

  // ------------------------------------------------------------------ storm picture
  // Will's two animated pictures, as transparent sprite sheets flipped on
  // BillboardCollections (the tornado, volcano and wildfire way: no new engine, no 3D tiles).
  // The hurricane eye travels the approach track at the forward speed, reaching the coast at
  // landfall while the surge rises, then moves inland and fades. The wind-whipped trees stand
  // at the landfall coast, mostly to the right of the track where the water is highest, and
  // come in as the storm nears. Picture only: the surge heights, inland reach, elevation grid
  // and casualty shares are not touched, and no wind damage is added.
  var EYE_SHEET = "/images/hurricane-eye.webp?v=20261211hu3";
  var WIND_SHEET = "/images/hurricane-winds.webp?v=20261211hu3";
  var FX = {
    eye: null, wind: null, eyeFrames: [], winds: [], hidden: false, pre: null, pose: null, flip: false,
    eyeSheet: { src: EYE_SHEET, FW: 354, FH: 271, N: 37, urls: null, flipped: null, loading: false, failed: false },
    windSheet: { src: WIND_SHEET, FW: 288, FH: 163, N: 25, urls: null, loading: false, failed: false },
    eyeOn: -1, eyeFps: 6, windFps: 4, idx: 0, eyePx: 0, windPx: 0, camH: 0, mpp: 0, W: 3
  };
  function loadSheet(sh) {
    if (sh.urls || sh.loading || sh.failed || typeof Image === "undefined") return;
    sh.loading = true;
    var img = new Image();
    img.onload = function () {
      sh.loading = false;
      var n = Math.max(1, Math.round(img.naturalWidth / sh.FW));
      sh.FH = img.naturalHeight; sh.N = n;
      var urls = [], flipped = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = sh.FW; c.height = sh.FH;
        var g = c.getContext("2d");
        g.drawImage(img, i * sh.FW, 0, sh.FW, sh.FH, 0, 0, sh.FW, sh.FH);
        // One data URL per frame, so every site shares the same texture (the wildfire way).
        urls.push(c.toDataURL("image/png"));
        if (sh === FX.eyeSheet) {
          // South of the equator a hurricane turns the other way, so the eye is mirrored there.
          var m = document.createElement("canvas");
          m.width = sh.FW; m.height = sh.FH;
          var mg = m.getContext("2d");
          mg.translate(sh.FW, 0); mg.scale(-1, 1);
          mg.drawImage(c, 0, 0);
          flipped.push(m.toDataURL("image/png"));
        }
      }
      sh.urls = urls;
      if (flipped.length) sh.flipped = flipped;
      if (st.on && st.run) fxUpdate();
    };
    img.onerror = function () { sh.loading = false; sh.failed = true; };
    img.src = sh.src;
  }
  function fxEnsure(flip) {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C) return false;
    if (FX.eye && FX.flip !== flip) fxClear();
    if (FX.eye) return true;
    var es = FX.eyeSheet, ws = FX.windSheet;
    if (!es.urls || !ws.urls) { loadSheet(es); loadSheet(ws); return false; }
    FX.flip = flip;
    FX.wind = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    FX.eye = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    var f, s, urls = flip ? es.flipped : es.urls;
    FX.eyeFrames = [];
    for (f = 0; f < es.N; f += 1) {
      FX.eyeFrames.push(FX.eye.add({ id: { _huFx: "eye" }, image: urls[f], show: false, sizeInMeters: true,
        width: 1000 * es.FW / es.FH, height: 1000, disableDepthTestDistance: Number.POSITIVE_INFINITY }));
    }
    FX.eyeOn = -1;
    FX.winds = [];
    for (s = 0; s < FX.W; s += 1) {
      var frames = [];
      for (f = 0; f < ws.N; f += 1) {
        frames.push(FX.wind.add({ id: { _huFx: "wind" }, image: ws.urls[f], show: false, sizeInMeters: true,
          width: 1000 * ws.FW / ws.FH, height: 1000, verticalOrigin: C.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY }));
      }
      FX.winds.push({ frames: frames, on: -1 });
    }
    // Size is set every frame from the camera (the tornado pattern), so both pictures keep
    // their real-world size and shrink with the globe as the camera zooms out.
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    return true;
  }
  function fxClear() {
    var v = viewer();
    if (v) {
      if (FX.eye) { try { v.scene.primitives.remove(FX.eye); } catch (e) {} }
      if (FX.wind) { try { v.scene.primitives.remove(FX.wind); } catch (e2) {} }
    }
    if (FX.pre) { try { FX.pre(); } catch (e3) {} FX.pre = null; }
    FX.eye = null; FX.wind = null; FX.eyeFrames = []; FX.winds = []; FX.eyeOn = -1; FX.pose = null;
    FX.eyePx = 0; FX.windPx = 0;
    requestRender();
  }
  function fxActive() {
    return Boolean(st.on && st.run && st.aim && !FX.hidden && (st.playing || st.hour > T0));
  }
  // Zoom sizing, the tornado pattern: real-world meters, a small pixel floor at city and
  // regional zoom that falls with distance past 100 km, hidden at 1,500-2,000 km.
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
    // Past 100 km the floor falls with distance, so the picture never gets bigger than the globe around it.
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
  function smooth(a, b, x) {
    var u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  }
  function fxLayout() {
    var pose = FX.pose, C = root.Cesium;
    if (!pose || !FX.eye || !C) return;
    var camH = fxCamHeight();
    var es = FX.eyeSheet, ws = FX.windSheet;
    // Eye: one frame shown at a time.
    var mpp = fxMpp(pose.eyePos);
    FX.mpp = mpp; FX.camH = camH;
    var real = mpp > 0 ? pose.eyeM / mpp : 0;
    var px = Math.max(real, fxFloor(40, camH));
    var fade = fxDistFade(px, camH);
    var drawH = mpp > 0 ? px * mpp : pose.eyeM;
    if (FX.eyeOn >= 0 && FX.eyeOn !== pose.eyeFrame && FX.eyeFrames[FX.eyeOn]) FX.eyeFrames[FX.eyeOn].show = false;
    FX.eyeOn = pose.eyeFrame;
    var b = FX.eyeFrames[pose.eyeFrame];
    if (b) {
      b.show = fade > 0 && pose.eyeAlpha > 0.01;
      b.position = pose.eyePos;
      // Billboard sizes are packed into 16 bits, so a storm 100+ km across would wrap.
      // The billboard stays 1 km tall and scale carries the real size.
      b.width = 1000 * es.FW / es.FH;
      b.height = 1000;
      b.scale = drawH / 1000;
      b.color = C.Color.WHITE.withAlpha(fade * pose.eyeAlpha);
    }
    FX.eyePx = b && b.show ? px : 0;
    // Wind-whipped trees at the landfall coast.
    var windPx = 0;
    for (var i = 0; i < FX.winds.length; i += 1) {
      var site = FX.winds[i], sp = pose.winds[i];
      var wb = site.frames[sp.frame];
      if (site.on >= 0 && site.on !== sp.frame) site.frames[site.on].show = false;
      site.on = sp.frame;
      var m2 = fxMpp(sp.pos);
      var realW = m2 > 0 ? sp.worldH / m2 : 0;
      var pxW = Math.max(realW, fxFloor(26 * sp.k, camH));
      var fadeW = fxDistFade(pxW, camH);
      var hW = m2 > 0 ? pxW * m2 : sp.worldH;
      wb.show = fadeW > 0 && pose.windAlpha > 0.01;
      wb.position = sp.pos;
      wb.width = 1000 * ws.FW / ws.FH;
      wb.height = 1000;
      wb.scale = hW / 1000;
      wb.color = C.Color.WHITE.withAlpha(fadeW * pose.windAlpha);
      if (i === 0 && wb.show) windPx = pxW;
    }
    FX.windPx = windPx;
  }
  function eyeKmAlong(hour) {
    // Distance of the eye from the landfall point along the track: forward speed times hours.
    return st.speedMph * MILE_KM * hour;
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.eye) fxClear(); return; }
    var C = root.Cesium;
    var at = st.aim;
    if (!fxEnsure(at.lat < 0)) return;
    var now = performance.now();
    var tick = Math.floor((now / 1000) * FX.eyeFps);
    if (!st.playing && FX.idx) tick = FX.idx;
    FX.idx = tick;
    var es = FX.eyeSheet, ws = FX.windSheet;
    var cat = catById(st.cat);
    var h = st.hour;
    var km = eyeKmAlong(h);
    var p = histPointAt(km) || (km >= 0 ? destPoint(at.lon, at.lat, st.heading, km) : destPoint(at.lon, at.lat, st.heading + 180, -km));
    var after = Math.max(0, h) / T1;
    // Picture size only: a bigger category draws a bigger storm (about 75 to 135 km across
    // the cloud bands, the eye itself roughly a third of that). It fades over land.
    var eyeM = (60 + 15 * cat.id) * 1000 * (1 - 0.2 * after);
    var eyeAlpha = 0.82 * smooth(T0 - 0.01, T0 + 1.2, h) * (1 - 0.65 * after);
    var wfps = Math.floor((now / 1000) * FX.windFps);
    if (!st.playing && FX.widx) wfps = FX.widx;
    FX.widx = wfps;
    var windAlpha = smooth(-5, -1.5, h) * (1 - 0.25 * after);
    var winds = [], cross = [0, 12, 24], ks = [0.8, 1, 1.15];
    for (var s = 0; s < FX.W; s += 1) {
      var inland = destPoint(at.lon, at.lat, st.heading, 2 + s * 1.5);
      var q = destPoint(inland.lon, inland.lat, st.heading + 90, cross[s]);
      winds.push({ pos: C.Cartesian3.fromDegrees(q.lon, q.lat), worldH: (2500 + 600 * cat.id) * ks[s], k: ks[s], frame: (wfps + s * 9) % ws.N });
    }
    FX.pose = {
      eyePos: C.Cartesian3.fromDegrees(p.lon, p.lat, 3000), eyeM: eyeM, eyeAlpha: eyeAlpha, eyeFrame: tick % es.N,
      eyeKm: km, winds: winds, windAlpha: windAlpha
    };
    fxLayout();
    requestRender();
  }

  // ------------------------------------------------------------------ storm sound
  var HURRICANE_SOUND = "/sounds/hurricane-storm.mp3?v=20261211hu3";
  var snd = null;
  function soundSync() {
    if (!snd) return;
    snd.sync(Boolean(st.on && st.run && st.playing && !FX.hidden));
  }
  function evacText() {
    return st.evac >= 0.9 ? "Ordered evacuation (90%)" : st.evac >= 0.5 ? "Partial evacuation (50%)" : "No evacuation";
  }
  function liveNote(counts) {
    if (!st.run) return "";
    var cat = catById(st.cat);
    var frac = surgeFraction(st.hour);
    var km = eyeKmAlong(st.hour);
    var note = "Hour " + (st.hour > 0 ? "+" : "") + st.hour.toFixed(1) + " (" + clockText(st.hour) + "). Cat " + cat.id + ", ";
    if (km < -0.5) note += "eye about " + Math.round(-km) + " km offshore";
    else if (km > 0.5) note += "eye about " + Math.round(km) + " km inland";
    else note += "eye at the coast";
    note += ", moving " + st.speedMph + " mph toward " + Math.round(st.heading) % 360 + "°. ";
    note += "Surge " + (st.surgeM * frac).toFixed(1) + " m of " + st.surgeM.toFixed(1) + " m peak (" + Math.round(frac * 100) + "%)";
    if (counts && counts.landAreaKm2 > 0) note += ", water on about " + Math.round(counts.landAreaKm2).toLocaleString("en-US") + " km² of land";
    note += ". " + evacText() + (st.evac > 0
      ? ": deaths use the people who remain; buildings are unchanged."
      : ": choose Partial or Ordered to see deaths fall and displaced rise.");
    return note;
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
  function bindDrag() {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C || !v.scene || !v.scene.canvas || st.dragHandler) return;
    var h = new C.ScreenSpaceEventHandler(v.scene.canvas);
    h.setInputAction(function (ev) {
      if (!st.on || !st.aim) return;
      var hits = [];
      try { hits = v.scene.drillPick(ev.position, 6) || []; } catch (e) { hits = []; }
      if (!hits.some(function (hit) { return hit && hit.id && hit.id._hu === "handle"; })) return;
      st.drag = { moved: false };
      v.scene.screenSpaceCameraController.enableInputs = false;
    }, C.ScreenSpaceEventType.LEFT_DOWN);
    h.setInputAction(function (ev) {
      if (!st.drag || !st.aim) return;
      var g = groundAt(ev.endPosition || ev.position);
      if (!g) return;
      st.drag.moved = true;
      leaveHist();
      st.heading = bearingOf(g, st.aim);
      draw();
      renderHud();
    }, C.ScreenSpaceEventType.MOUSE_MOVE);
    h.setInputAction(function () {
      if (!st.drag) return;
      var moved = st.drag.moved;
      st.drag = null;
      v.scene.screenSpaceCameraController.enableInputs = true;
      if (moved) {
        st.justDragged = performance.now();
        onShape();
      }
    }, C.ScreenSpaceEventType.LEFT_UP);
    st.dragHandler = h;
  }
  function paintDepth(depth) {
    if (!root.GsaFloodGrid || !root.GsaFloodGrid.paint) return Promise.resolve(null);
    st.lastPaint = surgeFraction(st.hour);
    return root.GsaFloodGrid.paint(depth);
  }
  function ensureLoop() {
    if (st.raf) return;
    var last = performance.now();
    var tick = function (now) {
      st.raf = 0;
      if (!st.on || !st.run) return;
      if (st.playing) {
        var dt = now - last;
        st.hour = Math.min(T1, st.hour + (dt / 1000) * st.speed);
        if (st.hour >= T1) st.playing = false;
        var frac = surgeFraction(st.hour);
        if (Math.abs(frac - st.lastPaint) >= 0.04 || !st.playing) {
          var nowFlood = liveFlood();
          if (nowFlood) paintDepth(nowFlood.depth);
        }
        fxUpdate();
        renderHud();
      }
      last = now;
      if (st.playing) st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    if (st.hour >= T1) st.hour = T0;
    st.playing = true;
    ensureLoop();
    renderHud();
  }
  function pause() { st.playing = false; fxUpdate(); renderHud(); }
  function seek(f) {
    st.hour = T0 + clamp(f, 0, 1) * (T1 - T0);
    var nowFlood = liveFlood();
    if (nowFlood) paintDepth(nowFlood.depth);
    fxUpdate();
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
    var full = flood(st.grid, params(0));
    run.full = full;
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
      st.run.evac = st.evac;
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
    st.hour = T0;
    st.run = null;
    renderHud();
    var box = windowBox(aim.lon, aim.lat, st.heading);
    root.GsaFloodGrid.load(box, { maxCells: gridCap(), level: 11 }).then(function (grid) {
      if (!st.on || st.aim !== aim || seq !== st.popSeq) {
        if (seq === st.popSeq) st.busy = false;
        return;
      }
      st.grid = grid;
      st.busy = false;
      var full = flood(grid, params(0));
      var run = { evac: st.evac, popStatus: "loading", peopleFull: 0, areaFull: full.landAreaKm2, full: full };
      st.run = run;
      st.hour = T0;
      var early = flood(grid, params(T0));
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
      st.snapNote = "Elevation did not load, so the water was not drawn.";
      renderHud();
    });
  }
  function factRows(counts) {
    var C = root.GsaSimCommon;
    var cat = catById(st.cat);
    var rows = C.row("Category", "Cat " + cat.id + ", old range " + rangeText(cat)) +
      C.row("Surge height", st.surgeM.toFixed(1) + " m") +
      C.row("Forward speed", st.speedMph + " mph") +
      C.row("Approach", Math.round(st.heading) + "°, highest water to the right") +
      C.row("Evacuation", st.evac >= 0.9 ? "Ordered, 90 percent" : st.evac >= 0.5 ? "Partial, 50 percent" : "None") +
      C.row("Rise", counts.rise === "fast" ? "Fast, the last 3 hours" : "Slow");
    if (!st.run || st.run.popStatus === "error") rows += C.row("People, deaths, buildings", "Unavailable");
    else {
      rows += C.row("People exposed", C.fmt(counts.people)) +
        C.row("Deaths, low–high", C.range(counts.deathsLo, counts.deathsHi)) +
        C.row("Deaths, likely", C.fmt(counts.deathsLikely)) +
        C.row("Death rate", C.pctRange(counts)) +
        C.row("Injured", C.range(counts.injuredLo, counts.injuredHi)) +
        C.row("Displaced", C.range(counts.displacedLo, counts.displacedHi)) +
        C.row("Buildings destroyed", C.range(counts.destroyedLo, counts.destroyedHi)) +
        C.row("Buildings damaged", C.range(counts.damagedLo, counts.damagedHi)) +
        C.row("Property damage (" + counts.dollarsYear + ")", C.usdRange(counts.usdLo, counts.usdHi));
    }
    return rows;
  }
  function openResults() {
    if (!st.run || !ui || st.run.popStatus === "loading") return;
    st.hudClosed = true;
    var evac = st.evac >= 0.9 ? "An ordered evacuation is on, so deaths use the people who remain. Buildings are unchanged." : st.evac >= 0.5 ? "A partial evacuation is on, so deaths use the people who remain. Buildings are unchanged." : "No evacuation is on.";
    var note = "<p>" + evac + "</p><p>Wind and rain are not added. The water is one surge surface that falls inland. Levees, seawalls, and tide gates are not in the elevation. Earlier hours use the average density of the full surge footprint.</p>";
    var counts = liveCounts();
    var top = '<div class="hz-counter">' + root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote(counts) }) + "</div>";
    ui.showCard("Full results", "#2f6fed", top + "<dl class=\"hz-facts\">" + factRows(counts) + "</dl>" + note);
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
    return fetch("/sims/hurricane.json").then(function (r) { return r.json(); }).then(function (d) {
      st.data = d;
      if (ui && d.disclaimer) ui.disc.textContent = d.disclaimer;
      return d;
    }, function () { return null; });
  }
  function snapTo(g) {
    var seq = ++st.snapSeq;
    st.snapNote = "Looking for the shore…";
    renderHud();
    var land = root.GsaLand;
    var ready = land && land.prepare ? land.prepare(g.lon, g.lat, 50) : Promise.resolve();
    ready.then(function () {
      if (seq !== st.snapSeq || !st.on) return;
      var shore = shorePoint(g.lon, g.lat);
      if (shore) {
        st.aim = { lon: shore.lon, lat: shore.lat };
        st.snapNote = "Snapped to the shore, about " + shore.km.toFixed(0) + " km from the click.";
      } else {
        st.aim = { lon: g.lon, lat: g.lat };
        st.snapNote = "No shore within 40 km. The run still uses this point.";
      }
      draw();
      renderHud();
    }, function () {
      if (seq !== st.snapSeq) return;
      st.aim = { lon: g.lon, lat: g.lat };
      st.snapNote = "The shore mask did not load. The run uses the click.";
      draw();
      renderHud();
    });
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
      try { bindDrag(); } catch (eDrag) { /* the panel still opens if the globe canvas is not ready */ }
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
      fxClear();
      if (snd) snd.stop();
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
    return hits.some(function (hit) { return hit && hit.id && hit.id._hu; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    st.raw = g;
    st.aim = g;
    st.run = null;
    st.grid = null;
    st.playing = false;
    st.hour = T0;
    st.lastPaint = -1;
    clearFlood();
    if (ui) { ui.hideCard(); st.hudClosed = false; }
    draw();
    snapTo(g);
    return true;
  }
  function init(o) { ctx = o || ctx; mount(); }
  function clearAll() { if (st.on) setActive(false); }

  if (root.GsaSimRegistry) {
    root.GsaSimRegistry.register("hurricane", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaHurricaneSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: model,
    setAim: function (lon, lat) { st.aim = { lon: lon, lat: lat }; st.snapNote = "Set from the test."; draw(); renderHud(); },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    state: function () {
      return { on: st.on, hist: st.hist, cat: st.cat, surgeM: st.surgeM, speedMph: st.speedMph, heading: st.heading,
        aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null, run: Boolean(st.run), busy: st.busy, hour: st.hour, playing: st.playing,
        track: st.histEnts.length, pathKm: st.histPath ? Math.round(st.histPath.total) : 0 };
    },
    debug: function () {
      var eyeShown = 0, windShown = 0;
      FX.eyeFrames.forEach(function (b) { if (b.show) eyeShown += 1; });
      FX.winds.forEach(function (site) { site.frames.forEach(function (b) { if (b.show) windShown += 1; }); });
      var eye = null;
      try {
        if (FX.pose) {
          var c = root.Cesium.Cartographic.fromCartesian(FX.pose.eyePos);
          eye = { lon: root.Cesium.Math.toDegrees(c.longitude), lat: root.Cesium.Math.toDegrees(c.latitude), km: Math.round(FX.pose.eyeKm) };
        }
      } catch (e) {}
      return { playing: st.playing, hour: st.hour, fx: Boolean(FX.eye), fxHidden: FX.hidden, eyeShown: eyeShown, windShown: windShown,
        eye: eye, eyePx: Math.round(FX.eyePx || 0), windPx: Math.round(FX.windPx || 0), fxCamH: Math.round(FX.camH || 0),
        eyeMeters: Math.round((FX.eyePx || 0) * (FX.mpp || 0)), flip: FX.flip,
        soundPlaying: Boolean(snd && snd.playing()), soundMuted: Boolean(snd && snd.muted()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
