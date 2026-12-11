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
    lastPaint: -1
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
    $("hu-surge").addEventListener("input", function (e) {
      st.surgeM = Number(e.target.value);
      onShape();
    });
    $("hu-speed").addEventListener("input", function (e) {
      st.speedMph = Number(e.target.value);
      onShape();
    });
    ui.inputs.addEventListener("click", function (e) {
      var cat = e.target.closest("[data-hu-cat]");
      var ev = e.target.closest("[data-hu-evac]");
      if (cat) {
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
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); seek(0); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-sim-speed")) || 1; renderHud(); return; }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#hu-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", clearMap);
    $("hu-close").addEventListener("click", function () { st.hudClosed = true; });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; });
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
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(liveCounts(), st.run.popStatus);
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
  function pause() { st.playing = false; renderHud(); }
  function seek(f) {
    st.hour = T0 + clamp(f, 0, 1) * (T1 - T0);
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
      try { bindDrag(); } catch (eDrag) { /* the panel still opens if the globe canvas is not ready */ }
      loadData();
      renderHud();
    } else {
      st.on = false;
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
    return hits.some(function (hit) { return hit && hit.id && hit.id._hu; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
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
    seek: seek, play: play, pause: pause
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
