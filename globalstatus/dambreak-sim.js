/* Global Status · DAM BREAK (GsaDamBreakSim)
 *
 * A stored volume let go above a valley. Public-safety illustration,
 * not a prediction. Historical cases only. No operating dams.
 */
(function (root) {
  "use strict";

  var FT = 0.3048;
  var ACRE_FT = 1233.48183754752;
  var FT10 = 10 * FT;
  var STUDY_KM = 50;
  var HALF_KM = 50;
  var N_MANN = 0.06;
  var S_MIN = 0.0005;
  var CFS = 0.028316846592;
  var PLAY_SPAN = 16;

  var PRESETS = [
    {
      id: "teton", name: "Teton 1976", short: "Teton",
      heightM: 270 * FT, volumeM3: 251700 * ACRE_FT, mode: "seepage",
      note: "270 ft of water and 251,700 acre-feet. USGS peak about 2.3 million cubic feet per second. 11 deaths."
    },
    {
      id: "stfrancis", name: "St. Francis 1928", short: "St. Francis",
      heightM: 182 * FT, volumeM3: 38168 * ACRE_FT, mode: "seepage",
      note: "182 ft of water and 38,168 acre-feet. Deaths are about 400 or more, and 431 is often cited. A concrete dam sits outside the earth-dam equations."
    },
    {
      id: "johnstown", name: "Johnstown 1889", short: "Johnstown",
      heightM: 70 * FT, volumeM3: 1.455e7, mode: "overtop",
      note: "About 70 ft of water and 14.6 million cubic metres. National Park Service counts 2,209 deaths."
    },
    {
      id: "malpasset", name: "Malpasset 1959", short: "Malpasset",
      heightM: 66.5, volumeM3: 50e6, mode: "seepage",
      note: "66.5 m above the foundation and 50 million cubic metres. French authorities count 423 deaths. A concrete arch sits outside the earth-dam equations."
    },
    {
      id: "banqiao", name: "Banqiao 1975", short: "Banqiao",
      heightM: 24.5, volumeM3: 492e6, mode: "overtop",
      note: "24.5 m and 492 million cubic metres. Printed death tolls run from 26,000 to about 240,000, so this is not checked against one count."
    }
  ];

  var GRAHAM = {
    low: {
      none: { lo: 0, hi: 0.02, likely: 0.01 },
      min30: { lo: 0, hi: 0.015, likely: 0.0045 },
      h2: { lo: 0, hi: 0.0006, likely: 0.00025 }
    },
    medium: {
      none: { lo: 0.03, hi: 0.35, likely: 0.15 },
      min30: { lo: 0.005, hi: 0.08, likely: 0.03 },
      h2: { lo: 0.002, hi: 0.06, likely: 0.02 }
    }
  };

  var INJURY = {
    low: { lo: 0.02, hi: 0.15 },
    medium: { lo: 0.05, hi: 0.3 }
  };

  var CLASS_DEPTH = { shallow: 0.25, wade: 1.2, deep: 3.5, severe: 6 };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function presetById(id) {
    var i;
    for (i = 0; i < PRESETS.length; i += 1) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }
  function opening(volumeM3, heightM, mode) {
    var V = Math.max(0, num(volumeM3, 0));
    var h = Math.max(0.5, num(heightM, 0));
    var k0 = mode === "overtop" ? 1.4 : 1.0;
    var Qp = 0.607 * Math.pow(V, 0.295) * Math.pow(h, 1.24);
    var widthM = 0.1803 * k0 * Math.pow(V, 0.32) * Math.pow(h, 0.19);
    var tfHours = 0.00254 * Math.pow(V, 0.53) * Math.pow(h, -0.90);
    var riseSec = Math.max(60, tfHours * 3600);
    var Quse = Qp;
    if (riseSec > 0 && 0.5 * Qp * riseSec > V) Quse = (2 * V) / riseSec;
    var durationSec = Quse > 0 ? (2 * V) / Quse : 0;
    if (durationSec < riseSec) durationSec = riseSec;
    return {
      Qp: Qp, Quse: Quse, widthM: widthM, tfHours: tfHours,
      riseSec: riseSec, durationSec: durationSec, k0: k0, volumeM3: V, heightM: h, mode: mode === "overtop" ? "overtop" : "seepage"
    };
  }
  function severityOf(depthM) {
    if (!(depthM > 0)) return null;
    return depthM < FT10 ? "low" : "medium";
  }
  function graham(severity, warning) {
    var band = GRAHAM[severity];
    if (!band) return { lo: 0, hi: 0, likely: 0 };
    return band[warning] || band.none;
  }
  function manningDepth(Q, widthM, slope) {
    var W = Math.max(1, widthM);
    var S = Math.max(S_MIN, slope);
    var target = Math.max(0, Q);
    var lo = 0;
    var hi = 1;
    function qAt(h) {
      var A = W * h;
      var R = A / (W + 2 * h);
      return (1 / N_MANN) * A * Math.pow(R, 2 / 3) * Math.sqrt(S);
    }
    while (qAt(hi) < target && hi < 200) hi *= 2;
    var n;
    for (n = 0; n < 40; n += 1) {
      var mid = (lo + hi) / 2;
      if (qAt(mid) < target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function neighbors(i, cols, rows) {
    var c = i % cols;
    var r = (i - c) / cols;
    var out = [];
    var dr, dc, rr, cc;
    for (dr = -1; dr <= 1; dr += 1) {
      for (dc = -1; dc <= 1; dc += 1) {
        if (!dr && !dc) continue;
        rr = r + dr;
        cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) continue;
        out.push({ i: rr * cols + cc, step: (!dr || !dc) ? 1 : Math.SQRT2 });
      }
    }
    return out;
  }
  function steepest(heights, cols, rows, seed, cellKm) {
    var path = [seed];
    var seen = {};
    seen[seed] = 1;
    var dist = 0;
    var guard = 0;
    while (guard < cols * rows && dist < STUDY_KM) {
      guard += 1;
      var cur = path[path.length - 1];
      var z = heights[cur];
      var best = null;
      neighbors(cur, cols, rows).forEach(function (n) {
        if (seen[n.i]) return;
        var zn = heights[n.i];
        if (!(zn < z)) return;
        var stepKm = cellKm * n.step;
        var slope = (z - zn) / Math.max(1, stepKm * 1000);
        if (!best || slope > best.slope) best = { i: n.i, slope: slope, stepKm: stepKm };
      });
      if (!best) break;
      seen[best.i] = 1;
      path.push(best.i);
      dist += best.stepKm;
    }
    return path;
  }
  function stepBetween(a, b, cols, cellKm) {
    var dc = Math.abs((b % cols) - (a % cols));
    var dr = Math.abs(Math.floor(b / cols) - Math.floor(a / cols));
    if (dc && dr) return cellKm * Math.SQRT2;
    if (dc || dr) return cellKm;
    return cellKm;
  }
  function sideCells(heights, cols, rows, cur, prev, nxt, Ws, onPath) {
    var out = [];
    neighbors(cur, cols, rows).forEach(function (item) {
      if (item.step !== 1) return;
      if (item.i === prev || item.i === nxt || onPath[item.i]) return;
      if (!(heights[item.i] < Ws)) return;
      out.push(item.i);
    });
    return out;
  }
  function route(heights, cols, rows, seed, br, cellKm) {
    var n = cols * rows;
    var depth = new Float64Array(n);
    var arrival = new Float64Array(n);
    var z;
    for (z = 0; z < n; z += 1) arrival[z] = Infinity;
    var path = steepest(heights, cols, rows, seed, cellKm);
    var onPath = {};
    path.forEach(function (iCell) { onPath[iCell] = 1; });
    var distKm = [0];
    var iPath;
    for (iPath = 1; iPath < path.length; iPath += 1) {
      distKm[iPath] = distKm[iPath - 1] + stepBetween(path[iPath - 1], path[iPath], cols, cellKm);
    }
    var cellArea = cellKm * cellKm;
    var Q = br.Quse;
    var remain = br.volumeM3;
    var t = 0;
    var stored = 0;
    function stamp(iCell, d, when) {
      if (d > depth[iCell]) {
        depth[iCell] = d;
        arrival[iCell] = when;
      }
    }
    var p;
    for (p = 0; p < path.length && remain > 1 && Q > 0.1; p += 1) {
      var cur = path[p];
      var nxt = p + 1 < path.length ? path[p + 1] : cur;
      var dx = stepBetween(cur, nxt, cols, cellKm) * 1000;
      var slope = p + 1 < path.length ? Math.max(S_MIN, (heights[cur] - heights[nxt]) / dx) : S_MIN;
      var prev = p > 0 ? path[p - 1] : -1;
      var h = Math.min(br.heightM, manningDepth(Q, br.widthM, slope));
      var sides = sideCells(heights, cols, rows, cur, prev, nxt, heights[cur] + h, onPath);
      var widthM = br.widthM + sides.length * cellKm * 1000;
      var h2 = Math.min(br.heightM, manningDepth(Q, widthM, slope));
      var Ws2 = heights[cur] + h2;
      var kept = sideCells(heights, cols, rows, cur, prev, nxt, Ws2, onPath);
      var slice = [{ i: cur, d: h2 }];
      var sliceStore = h2 * br.widthM * dx;
      kept.forEach(function (iCell) {
        var d = Ws2 - heights[iCell];
        if (!(d > 0)) return;
        slice.push({ i: iCell, d: Math.min(h2, d) });
        sliceStore += Math.min(h2, d) * cellArea * 1e6;
      });
      if (!(sliceStore > 0)) break;
      if (sliceStore > remain) {
        var scale = remain / sliceStore;
        sliceStore = remain;
        slice.forEach(function (item) { item.d *= scale; });
      }
      slice.forEach(function (item) { stamp(item.i, item.d, t); });
      stored += sliceStore;
      var before = remain;
      remain = Math.max(0, remain - sliceStore);
      Q = before > 0 ? Q * (remain / before) : 0;
      var flowArea = Math.max(1, widthM * Math.max(h2, 0.05));
      var speed = Math.max(0.4, (5 / 3) * Math.max(Q, 0.01) / flowArea);
      t += dx / speed;
    }
    return {
      path: path, distKm: distKm, depth: depth, arrival: arrival,
      Qend: Q, volumeLeft: remain, stored: stored, tend: t, opening: br
    };
  }
  function classId(depthM) {
    if (!(depthM > 0)) return null;
    if (depthM < 0.5) return "shallow";
    if (depthM < 2) return "wade";
    if (depthM < 5) return "deep";
    return "severe";
  }
  function cellAreaKm2(grid, row) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    if (FG && FG.cellAreaKm2 && grid && grid.west != null) return FG.cellAreaKm2(grid, row);
    var km = (grid && grid.cellKm) || 1;
    return km * km;
  }
  function areasAt(route, grid, tSec) {
    var areas = { shallow: 0, wade: 0, deep: 0, severe: 0, deepLow: 0, deepMed: 0, wet: 0, half: 0 };
    var cols = grid.cols;
    var i, d, id, area;
    for (i = 0; i < route.depth.length; i += 1) {
      if (!(route.arrival[i] <= tSec)) continue;
      d = route.depth[i];
      id = classId(d);
      if (!id) continue;
      area = cellAreaKm2(grid, Math.floor(i / cols));
      areas[id] += area;
      areas.wet += area;
      if (d >= 0.5) areas.half += area;
      if (id === "deep") {
        if (d < FT10) areas.deepLow += area;
        else areas.deepMed += area;
      }
    }
    return areas;
  }
  function blankCounts() {
    return {
      people: 0, deathsLo: 0, deathsHi: 0, deathsLikely: 0,
      injuredLo: 0, injuredHi: 0, displacedLo: 0, displacedHi: 0,
      destroyedLo: 0, destroyedHi: 0, damagedLo: 0, damagedHi: 0,
      usdLo: 0, usdHi: 0, dollarsYear: 2025, wide: true
    };
  }
  function applyRates(counts, lowP, medP, warning) {
    var low = graham("low", warning);
    var med = graham("medium", warning);
    counts.deathsLo = lowP * low.lo + medP * med.lo;
    counts.deathsHi = lowP * low.hi + medP * med.hi;
    counts.deathsLikely = lowP * low.likely + medP * med.likely;
    var injL = INJURY.low;
    var injM = INJURY.medium;
    counts.injuredLo = injL.lo * Math.max(0, lowP - lowP * low.hi) + injM.lo * Math.max(0, medP - medP * med.hi);
    counts.injuredHi = injL.hi * Math.max(0, lowP - lowP * low.lo) + injM.hi * Math.max(0, medP - medP * med.lo);
    if (counts.injuredHi < counts.injuredLo) counts.injuredHi = counts.injuredLo;
  }
  function addBuildings(counts, bins) {
    var C = root.GsaSimCommon;
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    if (!C || !C.damage || !FG || !FG.buildingShares) return counts;
    var i, dmg;
    for (i = 0; i < bins.length; i += 1) {
      if (!(bins[i].people > 0)) continue;
      dmg = C.damage(bins[i].people, FG.buildingShares(bins[i].depthM));
      if (!dmg) continue;
      counts.destroyedLo += dmg.destroyedLo;
      counts.destroyedHi += dmg.destroyedHi;
      counts.damagedLo += dmg.damagedLo;
      counts.damagedHi += dmg.damagedHi;
      counts.usdLo += dmg.usdLo;
      counts.usdHi += dmg.usdHi;
      counts.dollarsYear = dmg.dollarsYear || counts.dollarsYear;
    }
    return counts;
  }
  function impactsCells(route, people, tSec, warning) {
    var counts = blankCounts();
    var lowP = 0;
    var medP = 0;
    var bins = { shallow: 0, wade: 0, deep: 0, severe: 0 };
    var i, d, sev, id, p;
    for (i = 0; i < route.depth.length; i += 1) {
      if (!(route.arrival[i] <= tSec)) continue;
      d = route.depth[i];
      p = people && people[i] > 0 ? people[i] : 0;
      if (!(d > 0) || !(p > 0)) continue;
      counts.people += p;
      if (d >= 0.5) counts.displacedHi += p;
      counts.displacedLo = counts.displacedHi;
      sev = severityOf(d);
      if (sev === "low") lowP += p;
      else if (sev === "medium") medP += p;
      id = classId(d);
      if (id) bins[id] += p;
    }
    counts.displacedHi = counts.people;
    counts.displacedLo = 0;
    for (i = 0; i < route.depth.length; i += 1) {
      if (!(route.arrival[i] <= tSec)) continue;
      if (!(route.depth[i] >= 0.5)) continue;
      if (people && people[i] > 0) counts.displacedLo += people[i];
    }
    applyRates(counts, lowP, medP, warning);
    addBuildings(counts, [
      { people: bins.shallow, depthM: CLASS_DEPTH.shallow },
      { people: bins.wade, depthM: CLASS_DEPTH.wade },
      { people: bins.deep, depthM: CLASS_DEPTH.deep },
      { people: bins.severe, depthM: CLASS_DEPTH.severe }
    ]);
    counts.reachedKm = reachedKm(route, tSec);
    return counts;
  }
  function reachedKm(route, tSec) {
    var km = 0;
    var i;
    if (!route || !route.path) return 0;
    for (i = 0; i < route.path.length; i += 1) {
      if (route.arrival[route.path[i]] <= tSec) km = route.distKm[i] || km;
    }
    return km;
  }
  function countsFromStat(route, stat, grid, tSec, warning) {
    var counts = blankCounts();
    if (!route || !grid) return counts;
    var full = areasAt(route, grid, Infinity);
    var now = areasAt(route, grid, tSec);
    var byId = {};
    var classes = (stat && stat.classes) || [];
    var i;
    for (i = 0; i < classes.length; i += 1) byId[classes[i].id] = classes[i];
    function scaled(id) {
      var fullA = full[id] || 0;
      var nowA = now[id] || 0;
      var people = byId[id] && byId[id].people > 0 ? byId[id].people : 0;
      if (!(fullA > 0)) return 0;
      return people * (nowA / fullA);
    }
    var shallow = scaled("shallow");
    var wade = scaled("wade");
    var deep = scaled("deep");
    var severe = scaled("severe");
    var deepShare = now.deep > 0 ? now.deepLow / now.deep : 1;
    var lowP = shallow + wade + deep * deepShare;
    var medP = severe + deep * (1 - deepShare);
    counts.people = shallow + wade + deep + severe;
    counts.displacedHi = counts.people;
    counts.displacedLo = wade + deep + severe;
    applyRates(counts, lowP, medP, warning);
    addBuildings(counts, [
      { people: shallow, depthM: CLASS_DEPTH.shallow },
      { people: wade, depthM: CLASS_DEPTH.wade },
      { people: deep, depthM: CLASS_DEPTH.deep },
      { people: severe, depthM: CLASS_DEPTH.severe }
    ]);
    counts.reachedKm = reachedKm(route, tSec);
    counts.wetKm2 = now.wet;
    return counts;
  }
  function depthAt(route, tSec) {
    var out = new Float64Array(route.depth.length);
    var i;
    for (i = 0; i < out.length; i += 1) {
      if (route.arrival[i] <= tSec) out[i] = route.depth[i];
    }
    return out;
  }
  function cellIndex(grid, lon, lat) {
    var col = Math.floor((lon - grid.west) / (grid.east - grid.west) * grid.cols);
    var row = Math.floor((grid.north - lat) / (grid.north - grid.south) * grid.rows);
    col = clamp(col, 0, grid.cols - 1);
    row = clamp(row, 0, grid.rows - 1);
    return row * grid.cols + col;
  }
  function windowBox(lon, lat) {
    var cos = Math.max(0.2, Math.cos(lat * Math.PI / 180));
    var dLat = HALF_KM / 111.2;
    var dLon = HALF_KM / (111.2 * cos);
    return { west: lon - dLon, east: lon + dLon, south: lat - dLat, north: lat + dLat };
  }

  var model = {
    PRESETS: PRESETS, FT: FT, ACRE_FT: ACRE_FT, FT10: FT10, STUDY_KM: STUDY_KM,
    HALF_KM: HALF_KM, N_MANN: N_MANN, CFS: CFS, GRAHAM: GRAHAM,
    presetById: presetById, opening: opening, severityOf: severityOf, graham: graham,
    route: route, impactsCells: impactsCells, countsFromStat: countsFromStat,
    depthAt: depthAt, cellIndex: cellIndex, windowBox: windowBox, reachedKm: reachedKm,
    areasAt: areasAt
  };
  root.GsaDamBreakSim = { model: model };
  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, heightM: 50, volumeM3: 100e6, mode: "overtop", warning: "none", preset: "",
    aim: null, grid: null, route: null, f: 0, playing: false, speed: 1, raf: 0,
    popSeq: 0, popTimer: 0, busy: false, data: null, lastPaint: -1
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
    return '<svg class="layer-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 15.2V6.2h3.2v9"/><path d="M6.4 15.2h12.4"/><path d="M3.2 18.2c1.5-1.1 2.9-1.1 4.4 0s2.9 1.1 4.4 0 2.9-1.1 4.4 0 2.9 1.1 4.4 0" stroke-linecap="round"/><path d="M3.2 21.2c1.5-1.1 2.9-1.1 4.4 0s2.9 1.1 4.4 0 2.9-1.1 4.4 0 2.9 1.1 4.4 0" stroke-linecap="round"/></svg>';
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
  function presetSub(p) { return p.heightM.toFixed(0) + " m of water, " + Math.round(p.volumeM3 / 1e6) + " million m³"; }
  function choosePreset(id) {
    var item = presetById(id);
    leaveHist();
    if (!item) { st.preset = ""; onShape(); return; }
    st.preset = item.id;
    st.heightM = item.heightM;
    st.volumeM3 = item.volumeM3;
    st.mode = item.mode;
    onShape();
  }
  function paintPre() {
    if (!st.preDrop) return;
    var hit = curHist() ? null : presetById(st.preset);
    var sig = hit ? hit.id : "custom";
    if (st.preSig === sig) return;
    st.preSig = sig;
    st.preDrop.render({
      items: [{ id: "custom", name: "Custom dam", sub: "Set your own height and reservoir" }].concat(PRESETS.map(function (p) {
        return { id: p.id, name: p.name, sub: presetSub(p) };
      })),
      selected: sig,
      label: hit ? { name: hit.name, sub: presetSub(hit) } : { name: "Custom dam", sub: "Set your own height and reservoir" }
    });
  }
  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "db",
      title: "Dam Break",
      icon: icon(),
      lede: "Click a point above a valley. Blue water follows the steepest descent. Historical cases are past events, not operating dams.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.inputs.innerHTML =
      '<p class="tn-label db-label">Custom dam</p>' +
      '<div id="db-prepick" class="tn-hist-drop db-hist-drop"></div>' +
      '<p class="tn-label db-label">Historical dam failures</p>' +
      '<div id="db-histpick" class="tn-hist-drop db-hist-drop"></div>' +
      '<div class="tn-hist db-hist" id="db-hist" hidden aria-live="polite"></div>' +
      '<p class="hz-place" id="db-preset-note"></p>' +
      '<label class="tn-range"><span>Height of water <strong id="db-height-v"></strong></span>' +
      '<input type="range" id="db-height" min="5" max="200" step="0.5" value="50" aria-label="Height of water in metres"></label>' +
      '<label class="tn-range"><span>Reservoir <strong id="db-volume-v"></strong></span>' +
      '<input type="range" id="db-volume" min="1" max="800" step="1" value="100" aria-label="Reservoir volume in million cubic metres"></label>' +
      '<div class="hz-seq" role="group" aria-label="Opening class"><button type="button" class="hz-seg" data-db-mode="overtop">Overtopping</button><button type="button" class="hz-seg" data-db-mode="seepage">Seepage</button></div>' +
      '<div class="hz-seq" role="group" aria-label="Warning"><button type="button" class="hz-seg" data-db-warn="none">No warning</button><button type="button" class="hz-seg" data-db-warn="min30">30 min</button><button type="button" class="hz-seg" data-db-warn="h2">2 h+</button></div>' +
      '<p class="hz-place" id="db-fan"></p>';
    if (root.GsaSimUI && root.GsaSimUI.dropdown) {
      // Custom on top (a dam you place on the map), historical failures second.
      st.preDrop = root.GsaSimUI.dropdown({
        prefix: "db-pre", host: $("db-prepick"), placeholder: "Dam preset", label: "Dam preset",
        onChoose: function (id) { choosePreset(id); }
      });
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "db-hist", host: $("db-histpick"), placeholder: "Historical dam failures", label: "Historical dam failures",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("db-height").addEventListener("input", function (e) {
      leaveHist();
      st.heightM = Number(e.target.value);
      st.preset = "";
      onShape();
    });
    $("db-volume").addEventListener("input", function (e) {
      leaveHist();
      st.volumeM3 = Number(e.target.value) * 1e6;
      st.preset = "";
      onShape();
    });
    ui.inputs.addEventListener("click", function (e) {
      var mode = e.target.closest("[data-db-mode]");
      var warn = e.target.closest("[data-db-warn]");
      if (mode) {
        leaveHist();
        st.mode = mode.getAttribute("data-db-mode") === "seepage" ? "seepage" : "overtop";
        st.preset = "";
        onShape();
      }
      if (warn) {
        var w = warn.getAttribute("data-db-warn");
        st.warning = w === "min30" || w === "h2" ? w : "none";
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
      if (e.target.closest("#db-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () { leaveHist(); clearMap(); });
    // Closing the panel pauses the wave, stops the sound and lifts the pictures.
    $("db-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      fxClear();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; renderHud(); });
    snd = ui.sound({ id: "db", src: DAM_SOUND, label: "Dam break sound", storageKey: "gsa-dambreak-sound", buttonId: "db-sound", volume: 0.85, isPlaying: soundOn });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "db-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    method.addEventListener("click", openMethod);
    ui.hud.insertBefore(method, ui.disc);
    return ui;
  }
  // ------------------------------------------------------------------ breach and wave pictures
  // Will's Dam Break picture at the breach and a softly feathered oval of his rushing floodwater riding the wave front
  // down the valley. Transparent sprite sheets flipped on one BillboardCollection (the tornado,
  // volcano, wildfire, hurricane and flood way). The pictures follow the path and arrival times
  // the model already computed; they do not change the path, the depth or the counts.
  var BREACH_SHEET = "/images/dam-breach.webp?v=20261211db2";
  var WAVE_SHEET = "/images/dam-wave.webp?v=20261211db2";
  var FX = {
    coll: null, sites: [], hidden: false, pre: null, timer: 0, px: 0, camH: 0, mpp: 0, shown: 0,
    breach: { src: BREACH_SHEET, FW: 307, FH: 169, N: 37, urls: null, loading: false, failed: false },
    wave: { src: WAVE_SHEET, FW: 360, FH: 147, N: 25, urls: null, loading: false, failed: false },
    fps: 6, waveFps: 8, t0: 0, built: null, front: null, waveKm: 0, wavePx: 0,
    breachH: 2500, waveH: 1700, BREACH_HOLD: 0.4, BREACH_FADE: 0.8, breachAlpha: 0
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
        // One data URL per frame, so every billboard shares the same texture (no dark boxes).
        urls.push(c.toDataURL("image/png"));
      }
      sh.urls = urls;
      fxUpdate();
    };
    img.onerror = function () { sh.loading = false; sh.failed = true; };
    img.src = sh.src;
  }
  function fxActive() {
    return Boolean(st.on && st.run && st.route && st.grid && !FX.hidden && (st.playing || st.f > 0));
  }
  // Where the wave front is now: between the last path cell the water reached and the next
  // one, by the arrival times the model already computed.
  function waveFront() {
    var r = st.route, g = st.grid;
    if (!r || !g || !r.path || r.path.length < 2) return null;
    if (st.ptsFor !== r) { st.pts = pathPoints(g, r.path); st.ptsFor = r; }
    var t = timeSec(), pts = st.pts;
    var last = 0, i;
    for (i = 1; i < r.path.length; i += 1) {
      if (r.arrival[r.path[i]] <= t) last = i;
      else break;
    }
    var a = pts[last], km = r.distKm[last] || 0, depth = r.depth[r.path[last]] || 0;
    var next = last + 1 < r.path.length ? r.path[last + 1] : -1;
    var lon = a.lon, lat = a.lat, end = true;
    if (next >= 0 && r.arrival[next] < Infinity) {
      var t0 = r.arrival[r.path[last]], t1 = r.arrival[next];
      var u = t1 > t0 ? clamp((t - t0) / (t1 - t0), 0, 1) : 0;
      var b = pts[last + 1];
      lon = a.lon + (b.lon - a.lon) * u;
      lat = a.lat + (b.lat - a.lat) * u;
      km += ((r.distKm[last + 1] || km) - km) * u;
      end = false;
    }
    return { lon: lon, lat: lat, km: km, depthM: depth, end: end, idx: last };
  }
  function fxEnsure() {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return false;
    if (FX.coll) return true;
    loadSheet(FX.breach); loadSheet(FX.wave);
    if (!FX.breach.urls || !FX.wave.urls) return false;
    FX.coll = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    // The pictures keep moving while they are up, even with the clock paused.
    if (!FX.timer) FX.timer = setInterval(requestRender, Math.round(1000 / FX.waveFps));
    FX.t0 = performance.now();
    return true;
  }
  function fxSite(kind, sh, pos, worldH, k, off) {
    var C = root.Cesium, frames = [];
    for (var f = 0; f < sh.N; f += 1) {
      frames.push(FX.coll.add({ id: { _dbFx: kind }, image: sh.urls[f], show: false, sizeInMeters: true, position: pos,
        width: 1000 * sh.FW / sh.FH, height: 1000,
        verticalOrigin: kind === "breach" ? C.VerticalOrigin.BOTTOM : C.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY }));
    }
    return { kind: kind, sh: sh, pos: pos, worldH: worldH, k: k, off: off, frames: frames, on: -1 };
  }
  function fxBuildSites() {
    var C = root.Cesium;
    FX.sites.forEach(function (s) { s.frames.forEach(function (b) { try { FX.coll.remove(b); } catch (e) {} }); });
    var at = st.aim;
    var breachPos = C.Cartesian3.fromDegrees(at.lon, at.lat, 0);
    FX.sites = [
      fxSite("wave", FX.wave, breachPos, FX.waveH * 0.7, 0.7, 11),
      fxSite("wave", FX.wave, breachPos, FX.waveH, 1, 0),
      fxSite("breach", FX.breach, breachPos, FX.breachH, 1, 0)
    ];
    FX.built = st.route;
  }
  function fxClear() {
    var v = viewer();
    if (v && FX.coll) { try { v.scene.primitives.remove(FX.coll); } catch (e) {} }
    if (FX.pre) { try { FX.pre(); } catch (e2) {} FX.pre = null; }
    if (FX.timer) { clearInterval(FX.timer); FX.timer = 0; }
    FX.coll = null; FX.sites = []; FX.built = null; FX.px = 0; FX.shown = 0; FX.front = null; FX.wavePx = 0;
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
  // The breach plays its collapse once from the moment it shows. Once the dam has fully broken open
  // (last frame) it fades away and only the rushing water rides on down the valley (Will, Dec 11).
  // Play from the start or Reset brings it back.
  function breachFrame(sh, now) {
    var n = Math.floor(((now - FX.t0) / 1000) * FX.fps);
    return clamp(n, 0, sh.N - 1);
  }
  function breachAlpha(sh, now) {
    var past = (now - FX.t0) / 1000 - sh.N / FX.fps - FX.BREACH_HOLD;
    return past <= 0 ? 1 : clamp(1 - past / FX.BREACH_FADE, 0, 1);
  }
  function fxLayout() {
    var C = root.Cesium;
    if (!FX.coll || !C) return;
    var camH = fxCamHeight();
    FX.camH = camH;
    var now = performance.now();
    var tick = Math.floor((now / 1000) * FX.waveFps);
    var front = waveFront();
    FX.front = front;
    var trail = null;
    if (front && st.route) {
      // A smaller second crest a little behind the front, on the path.
      var j = Math.max(0, front.idx - 2), pts = st.pts;
      if (pts && j < front.idx) trail = pts[j];
    }
    var px0 = 0, shown = 0, wavePx = 0;
    for (var i = 0; i < FX.sites.length; i += 1) {
      var s = FX.sites[i], sh = s.sh;
      var fr = s.kind === "breach" ? breachFrame(sh, now) : (tick + s.off) % sh.N;
      if (s.on >= 0 && s.on !== fr && s.frames[s.on]) s.frames[s.on].show = false;
      s.on = fr;
      var b = s.frames[fr];
      var alpha = 1, pos = s.pos;
      if (s.kind === "breach") {
        alpha = breachAlpha(sh, now);
        FX.breachAlpha = alpha;
        if (alpha <= 0) { b.show = false; px0 = 0; continue; }
      }
      if (s.kind === "wave") {
        var at = s.k < 1 ? trail : front;
        if (!at || !front || front.km < 0.3) { b.show = false; continue; }
        pos = C.Cartesian3.fromDegrees(at.lon, at.lat, 0);
        b.position = pos;
        // Fades in leaving the dam; settles a little once the water stops spreading.
        alpha = clamp(front.km / 1.5, 0, 1) * (front.end && st.f >= 1 ? 0.75 : 1);
      }
      var mpp = fxMpp(pos);
      var worldH = s.worldH;
      var real = mpp > 0 ? worldH / mpp : 0;
      var px = Math.max(real, fxFloor((s.kind === "breach" ? 30 : 24) * s.k, camH));
      var fade = fxDistFade(px, camH);
      // Billboard sizes are packed into 16 bits, so the billboard stays 1 km tall and scale carries the size.
      b.width = 1000 * sh.FW / sh.FH;
      b.height = 1000;
      b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;
      b.color = C.Color.WHITE.withAlpha(fade * alpha);
      b.show = fade * alpha > 0;
      if (b.show) shown += 1;
      if (s.kind === "breach") { px0 = b.show ? px : 0; FX.mpp = mpp; }
      else if (s.k === 1) wavePx = b.show ? px : 0;
    }
    FX.px = px0; FX.wavePx = wavePx; FX.shown = shown;
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.coll) fxClear(); return; }
    if (!fxEnsure()) return;
    if (FX.built !== st.route) fxBuildSites();
    requestRender();
  }
  // ------------------------------------------------------------------ dam break sound
  var DAM_SOUND = "/sounds/dam-break.mp3?v=20261211db2";
  var snd = null;
  function soundOn() { return Boolean(st.on && st.run && st.route && st.playing && !FX.hidden); }
  function soundSync() { if (snd) snd.sync(soundOn()); }
  function timeText(t) {
    return t < 3600 ? Math.round(t / 60) + " min" : (t / 3600).toFixed(1) + " h";
  }
  function warnLine() {
    return st.warning === "h2" ? "Warning more than 2 hours ahead" : st.warning === "min30" ? "Warning about 30 minutes ahead" : "No warning";
  }
  function liveNote(counts) {
    if (!st.run || !st.route) return "";
    var t = timeSec();
    var front = waveFront();
    var km = front ? front.km : (counts && counts.reachedKm) || 0;
    var depth = front ? front.depthM : 0;
    var area = (counts && counts.wetKm2) || 0;
    if (!front) {
      return timeText(t) + " after the breach. The water pools at the break, because the path stops in a hollow here. About " +
        area.toFixed(0) + " km² under water. " + warnLine() + ".";
    }
    return timeText(t) + " after the breach. Wave front " + km.toFixed(1) + " km down the valley, about " +
      depth.toFixed(1) + " m deep there, " + area.toFixed(0) + " km² under water. " + warnLine() + ".";
  }
  function segOn(nodes, attr, value) {
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      var on = nodes[i].getAttribute(attr) === String(value);
      nodes[i].classList.toggle("on", on);
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function timeSec() {
    if (!st.route) return 0;
    return clamp(st.f, 0, 1) * (st.route.tend || 0);
  }
  function liveCounts() {
    if (!st.route || !st.grid || !st.run) return blankCounts();
    return countsFromStat(st.route, st.run.stat, st.grid, timeSec(), st.warning);
  }
  function clockText() {
    var t = timeSec();
    var km = st.route ? reachedKm(st.route, t) : 0;
    return (t / 3600).toFixed(1) + " h, wave at " + km.toFixed(0) + " km";
  }
  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("dambreak", st.on);
    var counts = document.querySelectorAll('[data-sim-count="dambreak"]');
    var c;
    for (c = 0; c < counts.length; c += 1) counts[c].textContent = "5–200 m";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    var hit = presetById(st.preset);
    var hh = curHist();
    if ($("db-preset-note")) {
      $("db-preset-note").textContent = hh
        ? hh.name + ". Simulator set to " + histSetText(hh) + "."
        : hit
        ? hit.name + ". " + hit.note
        : "Hypothetical dam. The presets are past events, not a list of operating dams.";
    }
    if ($("db-height")) $("db-height").value = String(st.heightM);
    if ($("db-volume")) $("db-volume").value = String(Math.round(st.volumeM3 / 1e6));
    if ($("db-height-v")) $("db-height-v").textContent = st.heightM.toFixed(1) + " m";
    if ($("db-volume-v")) $("db-volume-v").textContent = Math.round(st.volumeM3 / 1e6) + " million m³";
    paintPre();
    segOn(ui.inputs.querySelectorAll("[data-db-mode]"), "data-db-mode", st.mode);
    segOn(ui.inputs.querySelectorAll("[data-db-warn]"), "data-db-warn", st.warning);
    var where = "Click the globe above a valley.";
    if (st.aim) {
      var place = root.GsaSimUI && root.GsaSimUI.placeText
        ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat)
        : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      where = "Location: " + place + ".";
    }
    ui.place.textContent = where;
    var open = opening(st.volumeM3, st.heightM, st.mode);
    var fan = (st.mode === "overtop" ? "Overtopping" : "Seepage") +
      " uses factor " + open.k0.toFixed(1) + ". Peak about " + Math.round(open.Quse).toLocaleString("en-US") +
      " cubic metres per second. A warning changes deaths only. Buildings stay the same.";
    if (st.busy) fan = "Reading elevation… " + fan;
    if ($("db-fan")) $("db-fan").textContent = fan;
    ui.go.disabled = !st.aim || st.busy;
    ui.results.disabled = !st.run || st.run.popStatus === "loading" || st.busy;
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    var s;
    for (s = 0; s < speeds.length; s += 1) {
      speeds[s].setAttribute("aria-pressed", Number(speeds[s].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    }
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintHist();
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
    st.route = null;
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
  function pathPoints(grid, path) {
    var FG = root.GsaFloodGrid && root.GsaFloodGrid.model;
    return path.map(function (iCell) {
      var col = iCell % grid.cols;
      var row = (iCell - col) / grid.cols;
      if (FG && FG.cellCenter) return FG.cellCenter(grid, col, row);
      return {
        lon: grid.west + (col + 0.5) / grid.cols * (grid.east - grid.west),
        lat: grid.north - (row + 0.5) / grid.rows * (grid.north - grid.south)
      };
    });
  }
  function draw() {
    clearEnts();
    var C = root.Cesium;
    var at = st.aim;
    if (!at || !C) return;
    var mark = addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 12, color: color("#2f6fed", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (mark) mark._db = "mark";
    var routed = st.route;
    var grid = st.grid;
    if (!routed || !grid || routed.path.length < 2) { requestRender(); return; }
    var pts = pathPoints(grid, routed.path);
    var deg = [];
    pts.forEach(function (p) { deg.push(p.lon, p.lat); });
    addEnt({
      polyline: {
        positions: C.Cartesian3.fromDegreesArray(deg),
        width: 3,
        material: color("#9ec5ff", 0.95)
      }
    });
    var lastKm = -999;
    var i;
    for (i = 0; i < pts.length; i += 1) {
      var km = routed.distKm[i] || 0;
      if (i !== 0 && i !== pts.length - 1 && km - lastKm < 8) continue;
      lastKm = km;
      var hours = routed.arrival[routed.path[i]];
      if (!(hours < Infinity)) continue;
      addEnt({
        position: C.Cartesian3.fromDegrees(pts[i].lon, pts[i].lat),
        label: {
          text: (hours / 3600).toFixed(1) + " h",
          font: "600 13px sans-serif",
          fillColor: color("#d7e6ea", 1),
          outlineColor: color("#0b1218", 1),
          outlineWidth: 3,
          style: C.LabelStyle ? C.LabelStyle.FILL_AND_OUTLINE : undefined,
          pixelOffset: new C.Cartesian2(0, -16),
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      });
    }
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
    st.lastPaint = st.f;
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
        st.f = Math.min(1, st.f + (dt / 1000) * st.speed / PLAY_SPAN);
        if (st.f >= 1) st.playing = false;
        if (Math.abs(st.f - st.lastPaint) >= 0.03 || !st.playing) {
          if (st.route) paintDepth(depthAt(st.route, timeSec()));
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
    // Starting over shows the breaking dam again.
    if (st.f >= 1 || st.f === 0) FX.t0 = performance.now();
    if (st.f >= 1) st.f = 0;
    st.playing = true;
    ensureLoop();
    renderHud();
  }
  function pause() { st.playing = false; renderHud(); }
  function seek(f) {
    st.f = clamp(num(f, 0), 0, 1);
    if (st.f === 0) FX.t0 = performance.now();
    if (st.route) paintDepth(depthAt(st.route, timeSec()));
    renderHud();
    if (st.playing) ensureLoop();
  }
  function fullDepth() {
    return st.route ? depthAt(st.route, Infinity) : null;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var depth = fullDepth();
    if (!depth || !root.GsaFloodGrid || !root.GsaFloodGrid.stats) {
      run.popStatus = "error";
      renderHud();
      return;
    }
    root.GsaFloodGrid.stats(depth).then(function (stat) {
      if (st.run !== run || seq !== st.popSeq) return;
      run.popStatus = stat && stat.status ? stat.status : "error";
      run.stat = stat;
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
    if (st.grid && st.aim) {
      st.route = route(st.grid.heights, st.grid.cols, st.grid.rows, cellIndex(st.grid, st.aim.lon, st.aim.lat), opening(st.volumeM3, st.heightM, st.mode), st.grid.cellKm || 1);
      st.f = 0;
      st.playing = false;
      if (st.run) {
        st.run.popStatus = "loading";
        st.run.stat = null;
        lookupSoon(st.run);
      }
      paintDepth(depthAt(st.route, 0));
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
    st.route = null;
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
      st.route = route(grid.heights, grid.cols, grid.rows, cellIndex(grid, aim.lon, aim.lat), opening(st.volumeM3, st.heightM, st.mode), grid.cellKm || 1);
      var run = { popStatus: "loading", stat: null };
      st.run = run;
      st.f = 0;
      paintDepth(depthAt(st.route, 0));
      draw();
      renderHud();
      return root.GsaFloodGrid.stats(depthAt(st.route, Infinity)).then(function (stat) {
        if (st.run !== run || seq !== st.popSeq) return;
        run.popStatus = stat && stat.status ? stat.status : "error";
        run.stat = stat;
        renderHud();
        play();
      }, function () {
        if (st.run !== run || seq !== st.popSeq) return;
        run.popStatus = "error";
        renderHud();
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
    var open = opening(st.volumeM3, st.heightM, st.mode);
    var hit = presetById(st.preset);
    var warn = st.warning === "h2" ? "More than 2 hours" : st.warning === "min30" ? "About 30 minutes" : "None";
    var hh = curHist();
    var rows = C.row("Case", hh ? hh.name : hit ? hit.name : "Hypothetical") +
      C.row("Height of water", st.heightM.toFixed(1) + " m") +
      C.row("Reservoir", Math.round(st.volumeM3 / 1e6) + " million m³") +
      C.row("Opening class", st.mode === "overtop" ? "Overtopping, factor 1.4" : "Seepage, factor 1.0") +
      C.row("Peak flow", Math.round(open.Quse).toLocaleString("en-US") + " m³/s") +
      C.row("Warning", warn);
    if (!st.run || st.run.popStatus === "error") rows += C.row("People, deaths, buildings", "Unavailable");
    else {
      rows += C.row("People exposed", C.fmt(counts.people)) +
        C.row("Deaths, low–high", C.range(counts.deathsLo, counts.deathsHi)) +
        C.row("Death rate", C.pctRange(counts)) +
        C.row("Deaths, likely", C.fmt(counts.deathsLikely)) +
        C.row("Injured", C.range(counts.injuredLo, counts.injuredHi)) +
        C.row("Displaced", C.range(counts.displacedLo, counts.displacedHi)) +
        C.row("Buildings destroyed", C.range(counts.destroyedLo, counts.destroyedHi)) +
        C.row("Buildings damaged", C.range(counts.damagedLo, counts.damagedHi)) +
        C.row("Property damage (" + counts.dollarsYear + ")", C.usdRange(counts.usdLo, counts.usdHi));
    }
    if (st.route) rows += C.row("Wave", (counts.reachedKm || 0).toFixed(0) + " km along the path");
    return rows;
  }
  function openResults() {
    if (!st.run || !ui || st.run.popStatus === "loading") return;
    st.hudClosed = true;
    var note = "<p>Deaths use Graham's 1999 table for low and medium severity. The high row is not used, because that row is only for a flood that sweeps the ground clean in seconds, and this model does not decide that. A warning lowers deaths. It does not change buildings.</p>" +
      "<p>Injuries are not in that table. They are a wide illustration beside the death range. The path stops at 50 km, at a hollow, or at the edge of the window. Levees are not in the elevation. A sampled height can be off by several metres.</p>";
    var live = liveCounts();
    ui.showCard("Full results", "#2f6fed", '<div class="hz-counter">' + root.GsaSimCommon.counterHtml(live, st.run.popStatus, { note: liveNote(live) }) + "</div>" +
      "<dl class=\"hz-facts\">" + factRows(live) + "</dl>" + note);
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
    return fetch("/sims/dambreak.json").then(function (r) { return r.json(); }).then(function (d) {
      st.data = d;
      if (ui && d.disclaimer) ui.disc.textContent = d.disclaimer;
      return d;
    }, function () { return null; });
  }

  // ------------------------------------------------------------------ historical dam failures
  // Real failures from dam-break-history.js. Picking one flies to the real dam, loads its height of
  // water, reservoir and opening class (clamped to the sliders; the real figures are in the card),
  // sets the breach just below the dam on the downstream bearing and runs the flood there. The dam
  // and the town it hit are marked for reference. The breach, routing, depth and casualty math
  // are unchanged.
  var HX = { ents: [] };
  var H_MIN = 5, H_MAX = 200, V_MIN = 1e6, V_MAX = 800e6;
  function histList() { return root.GsaDamBreakHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function histSim(h) {
    var s = (h && h.sim) || {};
    return {
      heightM: clamp(num(s.heightM, 50), H_MIN, H_MAX),
      volumeM3: clamp(num(s.volumeM3, 100e6), V_MIN, V_MAX),
      mode: s.mode === "seepage" ? "seepage" : "overtop"
    };
  }
  function histSetText(h) {
    var m = histSim(h);
    return m.heightM.toFixed(1) + " m of water, " + Math.round(m.volumeM3 / 1e6).toLocaleString("en-US") + " million m³, " +
      (m.mode === "overtop" ? "overtopping" : "seepage") + " opening";
  }
  function destLL(lon, lat, brgDeg, km) {
    var R = 6371.0088, d = km / R, b = brgDeg * Math.PI / 180;
    var p1 = lat * Math.PI / 180, l1 = lon * Math.PI / 180;
    var p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    var l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return { lon: ((l2 * 180 / Math.PI + 540) % 360) - 180, lat: p2 * 180 / Math.PI };
  }
  function histAim(h) { return destLL(h.site[1], h.site[0], num(h.bearing, 180), Math.max(0, num(h.aimKm, 1))); }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function hxAdd(o) { var v = viewer(); if (!v) return null; var e = v.entities.add(o); e._db = "hist"; HX.ents.push(e); return e; }
  function hxClear() {
    var v = viewer();
    if (v) HX.ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    HX.ents = [];
    requestRender();
  }
  function hxPoint(ll, text, hex) {
    var C = root.Cesium;
    hxAdd({ position: C.Cartesian3.fromDegrees(ll[1], ll[0]),
      point: { pixelSize: 9, color: color(hex, 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: text, font: "12px 'IBM Plex Mono', monospace", fillColor: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, -10),
        disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  }
  function drawHistMarks(h) {
    var C = root.Cesium;
    if (!C || !viewer()) return;
    hxPoint(h.site, h.name.replace(/ \(.*\)$/, "").replace(/ (Failure|Disaster)$/, ""), "#12b76a");
    if (h.mark && h.mark.ll) {
      hxPoint(h.mark.ll, h.mark.label, "#12b76a");
      hxAdd({ polyline: { positions: C.Cartesian3.fromDegreesArray([h.site[1], h.site[0], h.mark.ll[1], h.mark.ll[0]]), width: 2,
        material: new C.PolylineDashMaterialProperty({ color: color("#12b76a", 0.85), dashLength: 14 }) } });
    }
    requestRender();
  }
  function flyHist(h, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    var lat = h.site[0], lon = h.site[1];
    var pts = [[lat, lon]];
    if (h.mark && h.mark.ll) pts.push(h.mark.ll);
    var a = histAim(h);
    pts.push([a.lat, a.lon]);
    var n = -90, s = 90, e = -180, w = 180;
    pts.forEach(function (p) { n = Math.max(n, p[0]); s = Math.min(s, p[0]); e = Math.max(e, p[1]); w = Math.min(w, p[1]); });
    // At least about 30 km across, plus a margin.
    var padLat = Math.max(0.14, (n - s) * 0.35), padLon = Math.max(0.14 / Math.max(0.2, Math.cos(lat * Math.PI / 180)), (e - w) * 0.35);
    n += padLat; s -= padLat; e += padLon; w -= padLon;
    // Leave room for the panel: below on a phone, to the right on a desktop.
    if (isPhone()) s -= (n - s) * 0.9; else e += (e - w) * 0.55;
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(w, Math.max(-89, s), e, Math.min(89, n)), duration: 2.4, complete: done, cancel: done });
    } catch (err) { done(); }
  }
  function leaveHist() {
    if (!curHist()) return;
    st.hist = "custom";
    st.histSeq = (st.histSeq || 0) + 1;
    hxClear();
    paintHist();
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      leaveHist();
      if (was) clearMap();
      renderHud();
      return false;
    }
    hxClear();
    clearMap();
    st.hist = h.id;
    var seq = (st.histSeq = (st.histSeq || 0) + 1);
    var m = histSim(h);
    st.heightM = m.heightM;
    st.volumeM3 = m.volumeM3;
    st.mode = m.mode;
    st.preset = h.preset && presetById(h.preset) ? h.preset : "";
    st.hudClosed = false;
    FX.hidden = false;
    st.aim = histAim(h);
    draw();
    drawHistMarks(h);
    renderHud();
    var info = $("db-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, function () {
      if (seq !== st.histSeq || !curHist()) return;
      if (st.on) runAtAim();
    });
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var m = histSim(h);
    var set = histSetText(h);
    if (num(h.sim && h.sim.heightM, 0) > m.heightM + 0.01) set += ". The real water height is above the slider's 200 m maximum, so it is drawn at 200 m.";
    var rows = f("Date", h.date) + f("Location", h.location) + f("Dam", h.dam) + f("Reservoir", h.reservoir) +
      f("Cause", h.cause) + f("Deaths", h.toll) + f("Aftermath", h.effects) + f("Simulator settings", set);
    var note = "The green points mark the real dam and the town the flood hit. The blue water, path, times and counts are the simulator at the closest settings over today's terrain and population, not the historical flood or toll.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintHist() {
    if (!st.histDrop) return;
    var h = curHist();
    // Repaint the picker only when it changes, so its open list is not rebuilt every animation frame.
    var sig = (h ? h.id : "custom") + "|" + histList().length;
    if (st.histSig !== sig) {
      st.histSig = sig;
      st.histDrop.render({
        items: [{ id: "custom", name: "None", sub: "Back to your own setup above" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
        selected: h ? h.id : "custom",
        label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical dam failures" }
      });
    }
    var info = $("db-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-db-hist") !== key) { info.setAttribute("data-db-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
    }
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
      leaveHist();
      st.on = false;
      st.playing = false;
      st.run = null;
      st.route = null;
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
    return hits.some(function (hit) { return hit && hit.id && (hit.id._db || hit.id._dbFx); });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    st.aim = g;
    st.run = null;
    st.route = null;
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
    root.GsaSimRegistry.register("dambreak", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaDamBreakSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: model,
    setAim: function (lon, lat) { st.aim = { lon: lon, lat: lat }; draw(); renderHud(); },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist || "custom"; }, aim: histAim, settings: histSim },
    state: function () {
      return { on: st.on, hist: st.hist || "custom", preset: st.preset, heightM: st.heightM, volumeM3: st.volumeM3, mode: st.mode,
        aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null, run: Boolean(st.run), route: Boolean(st.route), f: st.f,
        playing: st.playing, overlay: HX.ents.length, hudClosed: st.hudClosed };
    },
    debug: function () {
      var f = FX.front;
      return { playing: st.playing, f: st.f, fx: Boolean(FX.coll), fxHidden: FX.hidden, shown: FX.shown,
        px: Math.round(FX.px || 0), wavePx: Math.round(FX.wavePx || 0), camH: Math.round(FX.camH || 0),
        meters: Math.round((FX.px || 0) * (FX.mpp || 0)), frontKm: f ? Math.round(f.km * 10) / 10 : 0,
        frontLon: f ? f.lon : null, frontLat: f ? f.lat : null, aim: st.aim,
        breachAlpha: Math.round((FX.breachAlpha || 0) * 100) / 100, breachOn: FX.px > 0,
        soundPlaying: Boolean(snd && snd.playing()), soundMuted: Boolean(snd && snd.muted()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
