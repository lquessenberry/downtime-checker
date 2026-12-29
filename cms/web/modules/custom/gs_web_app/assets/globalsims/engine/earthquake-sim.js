/* Global Status · EARTHQUAKE SIMULATOR (GsaEarthquakeSim)
 *
 * Public-safety illustration, not a prediction. Energy from the Gutenberg-Richter energy relation
 * (log10 E = 1.5 Mw + 4.8). Rupture length from Wells and Coppersmith (1994) subsurface lengths
 * (Strasser et al. 2010 for megathrusts). Shaking intensity (MMI) from the Atkinson and Wald (2007)
 * intensity prediction equation, measured from the rupture line. PGA from Worden et al. (2012).
 * Rings: P wave about 6.5 km/s, S wave about 3.6 km/s, open-ocean tsunami about 0.2 km/s.
 */
(function (root) {
  "use strict";

  var EARTH_KM = 6371.0088;
  var J_PER_KT = 4.184e12;
  var P_KMS = 6.5;
  var S_KMS = 3.6;
  var RUPTURE_KMS = 2.8;
  var TSUNAMI_KMS = 0.2;
  var TSUNAMI_SEC = 9000;
  var MAX_KM = 1500;
  var FAULTS = {
    megathrust: { label: "Megathrust / Subduction", short: "Megathrust", a: -2.477, b: 0.585 },
    strike: { label: "Strike-Slip", short: "Strike-slip", a: -2.57, b: 0.62 },
    normal: { label: "Normal / Dip-Slip", short: "Dip-slip", a: -1.88, b: 0.5 },
    intraplate: { label: "Intraplate", short: "Intraplate", a: -2.44, b: 0.59 }
  };
  var FAULT_IDS = ["megathrust", "strike", "normal", "intraplate"];
  // Atkinson and Wald (2007): California and central / eastern North America coefficients.
  var IPE = {
    active: { c1: 12.27, c2: 2.27, c3: 0.1304, c4: -1.3, c5: -0.000707, c6: 1.95, c7: -0.577 },
    stable: { c1: 11.72, c2: 2.36, c3: 0.1155, c4: -0.44, c5: -0.002044, c6: 2.31, c7: -0.479 }
  };
  // USGS ShakeMap intensity colors.
  var ZONES = [
    { id: "x", min: 9, label: "Extreme (IX–X)", color: "#c80000" },
    { id: "viii", min: 8, label: "Severe (VIII)", color: "#ff9100" },
    { id: "vii", min: 7, label: "Very strong (VII)", color: "#ffc800" },
    { id: "vi", min: 6, label: "Strong (VI)", color: "#ffff00" },
    { id: "v", min: 5, label: "Moderate (V)", color: "#7aff93" }
  ];
  // Wide public-safety ranges per intensity band (PAGER-style, global mix of buildings).
  var RATES = {
    x: { dLo: 0.002, dHi: 0.05, iLo: 0.02, iHi: 0.15, pLo: 0.3, pHi: 0.7, b: { lo: { destroyed: 0.1, damaged: 0.4, repair: 0.3 }, hi: { destroyed: 0.4, damaged: 0.5, repair: 0.6 } } },
    viii: { dLo: 0.0005, dHi: 0.01, iLo: 0.005, iHi: 0.05, pLo: 0.1, pHi: 0.4, b: { lo: { destroyed: 0.02, damaged: 0.2, repair: 0.15 }, hi: { destroyed: 0.1, damaged: 0.4, repair: 0.4 } } },
    vii: { dLo: 0.00005, dHi: 0.001, iLo: 0.001, iHi: 0.01, pLo: 0.02, pHi: 0.1, b: { lo: { destroyed: 0, damaged: 0.05, repair: 0.1 }, hi: { destroyed: 0.02, damaged: 0.2, repair: 0.25 } } },
    vi: { dLo: 0, dHi: 0.00005, iLo: 0.0001, iHi: 0.001, pLo: 0, pHi: 0.01, b: { lo: { destroyed: 0, damaged: 0.01, repair: 0.05 }, hi: { destroyed: 0, damaged: 0.05, repair: 0.15 } } },
    v: { dLo: 0, dHi: 0, iLo: 0, iHi: 0.00005, pLo: 0, pHi: 0, b: { lo: { destroyed: 0, damaged: 0, repair: 0.05 }, hi: { destroyed: 0, damaged: 0.01, repair: 0.1 } } }
  };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function inputs(o) {
    o = o || {};
    var fault = FAULTS[o.fault] ? o.fault : "strike";
    return {
      mw: Math.round(clamp(num(o.mw, 7), 4.5, 9.5) * 10) / 10,
      depthKm: Math.round(clamp(num(o.depthKm, 15), 5, 300)),
      fault: fault,
      strike: ((Math.round(num(o.strike, 0)) % 360) + 360) % 360,
      ruptureFrac: clamp(num(o.ruptureFrac, 0.5), 0, 1),
      tsunami: Boolean(o.tsunami),
      region: o.region === "active" || o.region === "stable" ? o.region : (fault === "intraplate" ? "stable" : "active")
    };
  }
  function energyJ(mw) { return Math.pow(10, 1.5 * mw + 4.8); }
  function ruptureKm(mw, fault) {
    var f = FAULTS[fault] || FAULTS.strike;
    return Math.min(1600, Math.pow(10, f.a + f.b * mw));
  }
  // region: "stable" (old continental interior, waves carry farther) or "active". Intraplate defaults to stable.
  function mmiAt(mw, distKm, depthKm, fault, region) {
    var c = (region || (fault === "intraplate" ? "stable" : "active")) === "stable" ? IPE.stable : IPE.active;
    var h = Math.max(14, num(depthKm, 14));
    var R = Math.sqrt(distKm * distKm + h * h);
    var lr = Math.log(R) / Math.LN10;
    var B = Math.max(0, Math.log(R / 50) / Math.LN10);
    var m = mw - 6;
    var v = c.c1 + c.c2 * m + c.c3 * m * m + c.c4 * lr + c.c5 * R + c.c6 * B + c.c7 * mw * lr;
    return clamp(v, 1, 10);
  }
  // Largest distance from the rupture line (km) that still reaches the intensity level.
  function radiusFor(mw, depthKm, fault, level, region) {
    if (mmiAt(mw, 0, depthKm, fault, region) < level) return 0;
    if (mmiAt(mw, MAX_KM, depthKm, fault, region) >= level) return MAX_KM;
    var lo = 0, hi = MAX_KM;
    for (var i = 0; i < 40; i += 1) {
      var mid = (lo + hi) / 2;
      if (mmiAt(mw, mid, depthKm, fault, region) >= level) lo = mid; else hi = mid;
    }
    return lo;
  }
  function pgaG(mmi) {
    var lg = mmi <= 4.2135 ? (mmi - 1.78) / 1.55 : (mmi + 1.6) / 3.7;
    return Math.pow(10, lg) / 980.665;
  }
  function quake(raw) {
    var q = inputs(raw);
    var L = ruptureKm(q.mw, q.fault);
    var e = energyJ(q.mw);
    var peak = mmiAt(q.mw, 0, q.depthKm, q.fault, q.region);
    var zones = ZONES.map(function (z) {
      return { id: z.id, min: z.min, label: z.label, color: z.color, km: radiusFor(q.mw, q.depthKm, q.fault, z.min, q.region) };
    });
    var outer = 0;
    zones.forEach(function (z) { if (z.km > outer) outer = z.km; });
    var seismicSec = Math.max(20, (outer + L) / S_KMS + L / RUPTURE_KMS);
    return {
      mw: q.mw, depthKm: q.depthKm, fault: q.fault, strike: q.strike, ruptureFrac: q.ruptureFrac, tsunami: q.tsunami, region: q.region,
      energyJ: e, energyKt: e / J_PER_KT, ruptureKm: L, peakMmi: peak, pgaG: pgaG(peak), zones: zones, outerKm: outer,
      seismicSec: seismicSec, endSec: q.tsunami ? Math.max(TSUNAMI_SEC, seismicSec * 2) : seismicSec
    };
  }
  // u: 0..1 on the timeline. A tsunami run spends the first 55% on the seismic waves.
  function secAt(qk, u) {
    u = clamp(u, 0, 1);
    if (!qk.tsunami) return u * qk.seismicSec;
    if (u <= 0.55) return (u / 0.55) * qk.seismicSec;
    return qk.seismicSec + ((u - 0.55) / 0.45) * (qk.endSec - qk.seismicSec);
  }
  function waveKm(speed, sec, depthKm) {
    var r = speed * Math.max(0, sec);
    return r > depthKm ? Math.sqrt(r * r - depthKm * depthKm) : 0;
  }
  function areaFrac(fullKm, shownKm) {
    if (!(fullKm > 0)) return 0;
    var f = clamp(shownKm / fullKm, 0, 1);
    return f * f;
  }
  function stadiumKm2(r, L) { return r > 0 ? Math.PI * r * r + 2 * r * L : 0; }
  // people: { x, viii, vii, vi, v } people inside each zone outline (nested). frac: share reached.
  function toll(people, frac) {
    var C = root.GsaSimCommon;
    var out = { people: 0, deathsLo: 0, deathsHi: 0, deathsLikely: 0, injuredLo: 0, injuredHi: 0, displacedLo: 0, displacedHi: 0,
      destroyedLo: 0, destroyedHi: 0, damagedLo: 0, damagedHi: 0, usdLo: 0, usdHi: 0, dollarsYear: "2025", bands: {} };
    var inner = 0;
    ZONES.forEach(function (z) {
      var all = Math.max(0, num(people && people[z.id], 0));
      var band = Math.max(0, all - inner) * (frac && frac[z.id] != null ? frac[z.id] : 1);
      inner = Math.max(inner, all);
      var r = RATES[z.id];
      out.bands[z.id] = band;
      out.people += band;
      out.deathsLo += band * r.dLo;
      out.deathsHi += band * r.dHi;
      out.deathsLikely += band * Math.sqrt(r.dLo * r.dHi);
      out.injuredLo += band * r.iLo;
      out.injuredHi += band * r.iHi;
      out.displacedLo += band * r.pLo;
      out.displacedHi += band * r.pHi;
      var d = C && C.damage ? C.damage(band, r.b) : null;
      if (d) {
        out.destroyedLo += d.destroyedLo; out.destroyedHi += d.destroyedHi;
        out.damagedLo += d.damagedLo; out.damagedHi += d.damagedHi;
        out.usdLo += d.usdLo; out.usdHi += d.usdHi;
      }
    });
    return out;
  }
  function dest(lon, lat, bearingDeg, km) {
    var d = km / EARTH_KM;
    var br = bearingDeg * Math.PI / 180;
    var la1 = lat * Math.PI / 180;
    var lo1 = lon * Math.PI / 180;
    var la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
    var lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    var lon2 = ((lo2 * 180 / Math.PI + 540) % 360) - 180;
    return { lon: lon2, lat: la2 * 180 / Math.PI };
  }
  // Rupture ends: ruptureFrac of the length lies behind the epicenter (against the strike).
  function rupture(lon, lat, strike, L, frac, grownKm) {
    var back = L * frac, ahead = L - back;
    if (grownKm != null) { back = Math.min(back, grownKm); ahead = Math.min(ahead, grownKm); }
    var a = dest(lon, lat, (strike + 180) % 360, back);
    var b = dest(lon, lat, strike, ahead);
    return { a: a, b: b, km: back + ahead };
  }
  function circle(lon, lat, km) {
    var flat = [];
    for (var i = 0; i <= 64; i += 1) { var p = dest(lon, lat, i * 360 / 64, km); flat.push([p.lon, p.lat]); }
    return flat;
  }
  // A buffer (stadium) of r km around the segment a-b, as [lon, lat] pairs.
  function stadium(a, b, strike, r) {
    var out = [], i;
    for (i = 0; i <= 24; i += 1) { var p = dest(b.lon, b.lat, strike - 90 + i * 7.5, r); out.push([p.lon, p.lat]); }
    for (i = 0; i <= 24; i += 1) { var q = dest(a.lon, a.lat, strike + 90 + i * 7.5, r); out.push([q.lon, q.lat]); }
    out.push(out[0]);
    return out;
  }
  function mmiRoman(m) {
    var R = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    return R[clamp(Math.floor(m + 1e-9), 1, 10) - 1];
  }

  // Where an earthquake is placed and which settings it carries. Plain state in, plain state out (no map, no DOM), so the
  // rules are testable: a click on the map pins a custom epicenter ANYWHERE and keeps the chosen earthquake's settings; picking an
  // earthquake while a spot is pinned applies it AT that spot; picking one with no pinned spot goes to its historical site.
  //   s: { hist, group, pin, aim, mw, depthKm, fault, strike, ruptureFrac, region, tsunami, tsunamiAuto, ocean }
  var FLOW = {
    syncTsunami: function (s) {
      if (s.tsunamiAuto) s.tsunami = s.fault === "megathrust" && s.ocean !== false;
    },
    // Map click or tap: pin the epicenter at (lon, lat). The chosen earthquake (if any) and the sliders stay as they are.
    click: function (s, lon, lat) {
      s.pin = { lon: lon, lat: lat };
      s.aim = { lon: lon, lat: lat };
      s.ocean = null;
      s.tsunamiAuto = true;
      FLOW.syncTsunami(s);
      return s;
    },
    // Pick an earthquake preset h. Returns "pin" when it was applied at the pinned map spot, "site" for its historical location.
    choose: function (s, h) {
      var i = inputs(h.sim);
      s.hist = h.id;
      s.group = h.group;
      s.mw = i.mw; s.depthKm = i.depthKm; s.fault = i.fault; s.strike = i.strike; s.ruptureFrac = i.ruptureFrac;
      s.region = h.sim.region || null;
      if (s.pin) {
        s.aim = { lon: s.pin.lon, lat: s.pin.lat };
        s.tsunamiAuto = true;
        FLOW.syncTsunami(s);
        return "pin";
      }
      s.tsunami = i.tsunami;
      s.tsunamiAuto = false;
      s.aim = { lon: h.site[1], lat: h.site[0] };
      return "site";
    },
    // Where Run Simulation runs: the epicenter being aimed, else the pinned map spot.
    target: function (s) {
      var at = s.aim || s.pin;
      return at ? { lon: at.lon, lat: at.lat } : null;
    },
    // Back to the chosen earthquake's own historical location.
    resetSite: function (s) { s.pin = null; s.aim = null; return s; },
    clear: function (s) { s.pin = null; s.aim = null; s.ocean = null; return s; }
  };

  root.GsaEarthquakeModel = {
    flow: FLOW,
    faults: FAULTS, faultIds: FAULT_IDS, zones: ZONES, rates: RATES, ipe: IPE,
    inputs: inputs, energyJ: energyJ, ruptureKm: ruptureKm, mmiAt: mmiAt, radiusFor: radiusFor, pgaG: pgaG,
    quake: quake, secAt: secAt, waveKm: waveKm, areaFrac: areaFrac, stadiumKm2: stadiumKm2, toll: toll,
    rupture: rupture, stadium: stadium, circle: circle, dest: dest, mmiRoman: mmiRoman,
    speeds: { p: P_KMS, s: S_KMS, rupture: RUPTURE_KMS, tsunami: TSUNAMI_KMS }
  };
  root.GsaEarthquakeSim = { model: root.GsaEarthquakeModel };

  if (typeof document === "undefined") return;

  var M = root.GsaEarthquakeModel;
  var RUMBLE_SOUND = "/sounds/earthquake-rumble.mp3?v=20261212eq1";
  var SOUND_KEY = "gsa-earthquake-sound";
  var st = {
    on: false, hudClosed: true, mw: 7.0, depthKm: 15, fault: "strike", strike: 315, ruptureFrac: 0.5, region: null, tsunami: false, tsunamiAuto: true,
    aim: null, ocean: null, run: null, u: 0, playing: false, speed: 1, popSeq: 0, data: null,
    hist: "custom", histSeq: 0, group: "historical", drop: null, pin: null, flying: false
  };
  var ctx = null, ui = null, snd = null, ents = [], HX = [];

  function $(id) { return document.getElementById(id); }
  function viewer() {
    if (ctx && ctx.viewer) return ctx.viewer();
    return root.GsaInfra && root.GsaInfra.viewer ? root.GsaInfra.viewer() : null;
  }
  function icon() {
    return '<svg class="layer-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.5 12h3.2l1.6-4.2 2.4 9.4 2.6-13 2.4 11.6 1.8-6.2 1.3 2.4h3.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20.5 9.5 18l2.5 2.2 3-3 5 2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function requestRender() { var v = viewer(); if (v && v.scene) v.scene.requestRender(); }
  function color(hex, a) { return root.Cesium.Color.fromCssColorString(hex).withAlpha(a == null ? 1 : a); }
  function addEnt(o, list) { var v = viewer(); if (!v) return null; var e = v.entities.add(o); (list || ents).push(e); return e; }
  function clearEnts() {
    var v = viewer();
    if (v) ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    ents = [];
  }
  function hxClear() {
    var v = viewer();
    if (v) HX.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    HX = [];
  }
  function cart(pairs) { return pairs.map(function (p) { return root.Cesium.Cartesian3.fromDegrees(p[0], p[1]); }); }
  function settings() { return { mw: st.mw, depthKm: st.depthKm, fault: st.fault, strike: st.strike, ruptureFrac: st.ruptureFrac, tsunami: st.tsunami, region: st.region }; }
  function syncAutoTsunami() { M.flow.syncTsunami(st); }

  // ------------------------------------------------------------------ panel
  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "eq",
      title: "Earthquake Simulator",
      icon: icon(),
      lede: "Click anywhere on the globe to place an epicenter, then pick an earthquake or set your own magnitude, depth and fault type and press Run Simulation. Or pick one first to replay it at its real location. Rings are the P and S waves; colors are modeled shaking (MMI). This is an illustration for public-safety education, not a prediction.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.hud.id = "eq-hud";
    var box = ui.inputs;
    var faultBtns = FAULT_IDS.map(function (f) { return '<button type="button" class="hz-seg" data-eq-fault="' + f + '">' + esc(FAULTS[f].label) + "</button>"; }).join("");
    box.innerHTML =
      '<p class="tn-label eq-label">Custom earthquake</p>' +
      '<div id="eq-prepick" class="tn-hist-drop eq-hist-drop"></div>' +
      '<p class="tn-label eq-label">Historical earthquakes</p>' +
      '<div id="eq-histpick" class="tn-hist-drop eq-hist-drop"></div>' +
      '<p class="tn-label eq-label">Potential future earthquakes</p>' +
      '<div id="eq-futpick" class="tn-hist-drop eq-hist-drop eq-fut-drop"></div>' +
      '<div class="tn-hist eq-hist" id="eq-hist" hidden aria-live="polite"></div>' +
      '<label class="tn-range"><span>Moment magnitude <strong id="eq-mw-v"></strong></span><input type="range" id="eq-mw" min="4.5" max="9.5" step="0.1" value="7" aria-label="Moment magnitude"></label>' +
      '<label class="tn-range"><span>Focal depth <strong id="eq-dep-v"></strong></span><input type="range" id="eq-dep" min="5" max="300" step="1" value="15" aria-label="Focal depth in kilometers"></label>' +
      '<p class="tn-label eq-label">Fault type</p>' +
      '<div class="hz-seq eq-faults" role="group" aria-label="Fault type">' + faultBtns + "</div>" +
      '<label class="tn-range"><span>Fault strike <strong id="eq-str-v"></strong></span><input type="range" id="eq-str" min="0" max="359" step="1" value="315" aria-label="Fault strike in degrees"></label>' +
      '<button type="button" class="eq-toggle" id="eq-tsu" aria-pressed="false"><span>Tsunami wave front</span><span class="switch" aria-hidden="true"></span></button>';
    if (root.GsaSimUI) {
      // Custom on top (a size you place on the map), then Historical, then Potential future.
      // Picking in a historical or future picker resets the other to Custom.
      st.preDrop = root.GsaSimUI.dropdown({
        prefix: "eq-pre", host: $("eq-prepick"), placeholder: "Earthquake preset", label: "Earthquake preset",
        onChoose: function (id) { chooseMag(id); }
      });
      st.drop = root.GsaSimUI.dropdown({
        prefix: "eq-hist", host: $("eq-histpick"), placeholder: "Historical earthquakes", label: "Historical earthquakes",
        onChoose: function (id) { chooseIn("historical", id); }
      });
      st.futDrop = root.GsaSimUI.dropdown({
        prefix: "eq-fut", host: $("eq-futpick"), placeholder: "Potential future earthquakes", label: "Potential future earthquakes",
        onChoose: function (id) { chooseIn("future", id); }
      });
    }
    $("eq-mw").addEventListener("input", function (e) { leaveHist(); st.mw = Number(e.target.value); renderHud(); });
    $("eq-dep").addEventListener("input", function (e) { leaveHist(); st.depthKm = Number(e.target.value); renderHud(); });
    $("eq-str").addEventListener("input", function (e) { leaveHist(); st.strike = Number(e.target.value); if (st.aim && !st.run) drawAim(); renderHud(); });
    $("eq-tsu").addEventListener("click", function () { leaveHist(); st.tsunamiAuto = false; st.tsunami = !st.tsunami; renderHud(); });
    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-eq-site]")) { resetToSite(); return; }
      var b = e.target.closest("[data-eq-fault]");
      if (!b) return;
      leaveHist();
      st.fault = b.getAttribute("data-eq-fault");
      syncAutoTsunami();
      if (st.aim && !st.run) drawAim();
      renderHud();
    });
    ui.go.addEventListener("click", runAtAim);
    // Phones: fold the panel away on Run so the run is in view (the run keeps playing).
    root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); seek(0); if (snd) snd.stop(); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-sim-speed")) || 1; renderHud(); return; }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#eq-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      leaveHist();
      clearRun();
      M.flow.clear(st);
      renderHud();
      requestRender();
    });
    $("eq-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      soundSync();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; renderHud(); });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "eq-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    snd = ui.sound({ id: "eq", src: RUMBLE_SOUND, label: "Rumble sound", storageKey: SOUND_KEY, buttonId: "eq-sound", volume: 0.6, loop: true, isPlaying: soundOn });
    return ui;
  }

  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("earthquake", st.on);
    var counts = document.querySelectorAll('[data-sim-count="earthquake"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "Mw 4.5–9.5";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    if ($("eq-mw")) $("eq-mw").value = String(st.mw);
    if ($("eq-dep")) $("eq-dep").value = String(st.depthKm);
    if ($("eq-str")) $("eq-str").value = String(st.strike);
    if ($("eq-mw-v")) $("eq-mw-v").textContent = "Mw " + st.mw.toFixed(1);
    if ($("eq-dep-v")) $("eq-dep-v").textContent = st.depthKm + " km";
    if ($("eq-str-v")) $("eq-str-v").textContent = st.strike + "°";
    var tb = $("eq-tsu");
    if (tb) { tb.setAttribute("aria-pressed", st.tsunami ? "true" : "false"); tb.classList.toggle("on", st.tsunami); }
    var fb = ui.inputs.querySelectorAll("[data-eq-fault]");
    for (var i = 0; i < fb.length; i += 1) {
      var on = fb[i].getAttribute("data-eq-fault") === st.fault;
      fb[i].classList.toggle("on", on);
      fb[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    paintHist();
    var place = "Click anywhere on the globe to place an epicenter, then pick an earthquake or set your own and press Run Simulation.";
    var ch = curHist();
    if (st.aim) {
      place = "Epicenter: " + whereText(st.aim) + ".";
      if (ch && st.pin) place += " " + ch.name + " (Mw " + st.mw.toFixed(1) + ", " + st.depthKm + " km, " + FAULTS[st.fault].short + ") applied at your map spot.";
      else if (st.pin) place += " Your own earthquake: Mw " + st.mw.toFixed(1) + ", " + st.depthKm + " km, " + FAULTS[st.fault].short + ".";
      place += " Fault strike " + st.strike + "°.";
      if (st.ocean === true) place += " Offshore.";
      if (st.pin) place += " Press Run Simulation.";
    } else if (st.run) {
      place = "Running at " + whereText(st.run) + ". Click the globe to move the epicenter" + (st.pin ? ", or press Run Simulation to run it again here." : ".");
    }
    ui.place.textContent = place;
    ui.go.disabled = !M.flow.target(st);
    ui.results.disabled = !st.run;
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    for (var s = 0; s < speeds.length; s += 1) speeds[s].setAttribute("aria-pressed", Number(speeds[s].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintReadout();
  }
  function whereText(p) {
    return root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(p.lon, p.lat) : (p.lat.toFixed(2) + ", " + p.lon.toFixed(2));
  }
  function clock(sec) {
    if (sec < 120) return Math.round(sec) + " s";
    var m = Math.round(sec / 60);
    return m < 120 ? m + " min" : (sec / 3600).toFixed(1) + " h";
  }
  function paintReadout() {
    if (!ui) return;
    if (!st.run) {
      ui.readout.textContent = "Run the simulation to start the clock.";
      ui.counter.innerHTML = "";
      ui.scrub.value = "0";
      return;
    }
    var sec = M.secAt(st.run.q, st.u);
    ui.readout.textContent = clock(sec) + " after the rupture began" + (st.run.q.tsunami && st.u > 0.55 ? " · tsunami crossing the ocean" : "");
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(st.u * 1000));
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(liveCounts(), st.run.popStatus, { note: liveNote() });
  }
  function liveNote() {
    var run = st.run;
    if (!run) return "";
    var q = run.q, sec = M.secAt(q, st.u);
    var s = M.waveKm(S_KMS, sec, q.depthKm), p = M.waveKm(P_KMS, sec, q.depthKm);
    var t = "Mw " + q.mw.toFixed(1) + " " + FAULTS[q.fault].short + ". P wave " + Math.round(Math.min(p, 99999)).toLocaleString("en-US") + " km, S wave " + Math.round(s).toLocaleString("en-US") + " km out.";
    if (q.tsunami) t += " Tsunami front about " + Math.round(TSUNAMI_KMS * sec).toLocaleString("en-US") + " km.";
    return t;
  }
  function shownFrac() {
    var run = st.run, frac = {};
    if (!run) return frac;
    var sec = M.secAt(run.q, st.u);
    var s = M.waveKm(S_KMS, sec, run.q.depthKm);
    run.q.zones.forEach(function (z) { frac[z.id] = z.km > 0 ? M.areaFrac(z.km, s) : 0; });
    return frac;
  }
  function liveCounts() { return st.run ? M.toll(st.run.people, shownFrac()) : {}; }

  // ------------------------------------------------------------------ drawing
  function drawAim() {
    clearEnts();
    if (!st.aim || !root.Cesium) { requestRender(); return; }
    var C = root.Cesium;
    var q = M.quake(settings());
    var r = M.rupture(st.aim.lon, st.aim.lat, st.strike, q.ruptureKm, st.ruptureFrac);
    addEnt({ polyline: { positions: cart([[r.a.lon, r.a.lat], [r.b.lon, r.b.lat]]), width: 3, material: new C.PolylineDashMaterialProperty({ color: color("#f5d76e", 0.9), dashLength: 12 }) } });
    var e = addEnt({ position: C.Cartesian3.fromDegrees(st.aim.lon, st.aim.lat),
      point: { pixelSize: 15, color: color("#0b1218", 0.75), outlineColor: color("#f5d76e", 1), outlineWidth: 4, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    if (e) e._eq = "epicenter";
    requestRender();
  }
  function ring(pairsFn, hex, width, alpha, dash) {
    var C = root.Cesium;
    var mat = dash ? new C.PolylineDashMaterialProperty({ color: color(hex, alpha), dashLength: 16 }) : color(hex, alpha);
    addEnt({
      show: new C.CallbackProperty(function () { return pairsFn().length > 1; }, false),
      polyline: { positions: new C.CallbackProperty(function () { return cartOr(pairsFn()); }, false), width: width, material: mat }
    });
  }
  function cartOr(pairs) { return pairs.length > 1 ? cart(pairs) : cart([[0, 0], [0, 0.0001]]); }
  // Everything for one moment of the run, computed once per frame and read by the entities' callbacks.
  var FR = { key: "" };
  function frame() {
    var run = st.run;
    var key = run ? run.id + ":" + st.u : "";
    if (FR.key === key) return FR;
    FR = { key: key, zones: {}, rupture: [], p: [], s: [], t: [] };
    if (!run) return FR;
    var q = run.q, sec = M.secAt(q, st.u);
    var sKm = M.waveKm(S_KMS, sec, q.depthKm), pKm = M.waveKm(P_KMS, sec, q.depthKm);
    var full = M.rupture(run.lon, run.lat, q.strike, q.ruptureKm, q.ruptureFrac);
    var grown = M.rupture(run.lon, run.lat, q.strike, q.ruptureKm, q.ruptureFrac, RUPTURE_KMS * sec);
    q.zones.forEach(function (z) {
      var r = Math.min(z.km, sKm);
      FR.zones[z.id] = z.km > 0 && r > 0.5 ? M.stadium(full.a, full.b, q.strike, r) : [];
    });
    if (grown.km > 0.05) FR.rupture = [[grown.a.lon, grown.a.lat], [grown.b.lon, grown.b.lat]];
    if (sec < q.seismicSec * 1.05) {
      if (pKm > 0.2) FR.p = M.circle(run.lon, run.lat, Math.min(pKm, 9000));
      if (sKm > 0.2) FR.s = M.circle(run.lon, run.lat, Math.min(sKm, 9000));
    }
    if (q.tsunami && sec > 0) FR.t = M.circle(run.lon, run.lat, Math.min(TSUNAMI_KMS * sec, 9000));
    return FR;
  }
  // Built once per run with callback positions (dynamic geometry), so nothing is rebuilt from scratch each frame.
  function buildRun() {
    clearEnts();
    var run = st.run, C = root.Cesium;
    if (!run || !C || !viewer()) return;
    var q = run.q;
    // Outermost first so the strongest shaking sits on top.
    for (var i = q.zones.length - 1; i >= 0; i -= 1) {
      (function (z) {
        if (!(z.km > 0)) return;
        var pts = function () { return frame().zones[z.id] || []; };
        addEnt({
          show: new C.CallbackProperty(function () { return pts().length > 3; }, false),
          polygon: { hierarchy: new C.CallbackProperty(function () { var p = pts(); return new C.PolygonHierarchy(p.length > 3 ? cart(p) : cart([[0, 0], [0.001, 0], [0, 0.001]])); }, false),
            material: color(z.color, 0.16), zIndex: 1 }
        });
        ring(pts, z.color, 1.5, 0.85);
      })(q.zones[i]);
    }
    addEnt({
      show: new C.CallbackProperty(function () { return frame().rupture.length > 1; }, false),
      polyline: { positions: new C.CallbackProperty(function () { return cartOr(frame().rupture); }, false), width: 6,
        material: new C.PolylineGlowMaterialProperty({ glowPower: 0.25, color: color("#ff4d4f", 0.95) }) }
    });
    ring(function () { return frame().p; }, "#67e8f9", 2, 0.9);
    ring(function () { return frame().s; }, "#f97316", 3.5, 0.95);
    if (q.tsunami) ring(function () { return frame().t; }, "#38bdf8", 3, 0.9, true);
    addEnt({ position: C.Cartesian3.fromDegrees(run.lon, run.lat),
      point: { pixelSize: 10, color: color("#ff4d4f", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    requestRender();
  }
  function drawRun() { requestRender(); }

  // ------------------------------------------------------------------ historical and future presets
  function histList() { return root.GsaEarthquakeHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function isPhone() { return Boolean(root.matchMedia && root.matchMedia("(max-width: 800px)").matches); }
  function leaveHist() {
    if (!curHist()) return;
    st.hist = "custom";
    st.histSeq += 1;
    st.region = null;
    st.ruptureFrac = 0.5;
    hxClear();
    paintHist();
  }
  // Stops and removes the run but keeps the epicenter, the pinned map spot and what is known about it.
  function stopRun() {
    st.run = null;
    st.playing = false;
    st.u = 0;
    if (snd) snd.stop();
    clearEnts();
    if (ui) ui.hideCard();
  }
  function clearRun() {
    stopRun();
    st.aim = null;
    st.ocean = null;
  }
  function cancelFlight() {
    var v = viewer();
    if (st.flying && v && v.camera && v.camera.cancelFlight) { try { v.camera.cancelFlight(); } catch (e) {} }
    st.flying = false;
  }
  function flyTo(lon, lat, km, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    var n = M.dest(lon, lat, 0, km).lat, s = M.dest(lon, lat, 180, km).lat;
    var dLon = km / (111.2 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
    var w = lon - dLon, e = lon + dLon;
    if (isPhone()) s -= (n - s) * 0.9; else { e += (e - w) * 0.45; }
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(w, Math.max(-89, s), e, Math.min(89, n)), duration: 2.4, complete: done, cancel: done });
    } catch (err) { done(); }
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      cancelFlight();
      leaveHist();
      if (was) {
        if (st.pin) { stopRun(); M.flow.click(st, st.pin.lon, st.pin.lat); st.ocean = null; pinOcean(); drawAim(); }
        else clearRun();
      }
      renderHud();
      requestRender();
      return false;
    }
    cancelFlight();
    hxClear();
    if (st.pin) stopRun(); else clearRun();
    var seq = (st.histSeq += 1);
    var mode = M.flow.choose(st, h);
    var s = M.inputs(h.sim);
    st.hudClosed = false;
    drawAim();
    renderHud();
    var info = $("eq-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    // A map spot is pinned: the earthquake is applied right there (press Run Simulation). No flight, no auto run.
    if (mode === "pin") return true;
    var q = M.quake(s);
    var km = clamp(Math.max(q.zones[3].km, q.ruptureKm * 0.7) * 1.15, 80, 1400);
    st.flying = true;
    flyTo(h.site[1], h.site[0], km, function () {
      st.flying = false;
      if (seq !== st.histSeq || !curHist() || st.pin) return;
      if (st.on) runAtAim();
    });
    return true;
  }
  // Back to the chosen earthquake's real location: fly there and replay it.
  function resetToSite() {
    var h = curHist();
    if (!h) return false;
    M.flow.resetSite(st);
    clearRun();
    st.histSig = "";
    return applyHist(h.id);
  }
  // Put the epicenter at a map spot, anywhere. An earthquake already chosen keeps its settings and runs at the spot.
  function placeAt(lon, lat) {
    if (curHist()) { st.histSeq += 1; cancelFlight(); hxClear(); }
    if (st.run) stopRun();
    M.flow.click(st, lon, lat);
    var g = { lon: lon, lat: lat };
    checkOcean(lon, lat).then(function () {
      if (!st.aim || st.aim.lon !== g.lon || st.aim.lat !== g.lat) return;
      M.flow.syncTsunami(st);
      renderHud();
    });
    drawAim();
    if (ui) { ui.hideCard(); st.hudClosed = false; }
    renderHud();
    return true;
  }
  function pinOcean() {
    if (!st.pin) return;
    var p = { lon: st.pin.lon, lat: st.pin.lat };
    checkOcean(p.lon, p.lat).then(function () {
      if (!st.pin || st.pin.lon !== p.lon || st.pin.lat !== p.lat) return;
      M.flow.syncTsunami(st);
      renderHud();
    });
  }
  // Custom earthquake sizes: the top picker sets the magnitude and leaves the rest to the sliders.
  var MAG_PRESETS = [
    { id: "mw55", name: "Moderate, Mw 5.5", sub: "Felt widely, light damage", mw: 5.5 },
    { id: "mw65", name: "Strong, Mw 6.5", sub: "Damage to weak buildings", mw: 6.5 },
    { id: "mw70", name: "Major, Mw 7.0", sub: "Serious damage over a wide area", mw: 7 },
    { id: "mw80", name: "Great, Mw 8.0", sub: "Destruction near the rupture", mw: 8 },
    { id: "mw90", name: "Giant, Mw 9.0", sub: "Ocean-basin tsunami class", mw: 9 }
  ];
  function magPresetFor(mw) {
    for (var i = 0; i < MAG_PRESETS.length; i += 1) if (Math.abs(MAG_PRESETS[i].mw - mw) < 0.001) return MAG_PRESETS[i];
    return null;
  }
  function chooseMag(id) {
    var p = null;
    for (var i = 0; i < MAG_PRESETS.length; i += 1) if (MAG_PRESETS[i].id === id) p = MAG_PRESETS[i];
    leaveHist();
    if (p) st.mw = p.mw;
    st.magSig = "";
    renderHud();
  }
  function paintMag() {
    if (!st.preDrop) return;
    var hit = curHist() ? null : magPresetFor(st.mw);
    var sig = hit ? hit.id : "custom";
    if (st.magSig === sig) return;
    st.magSig = sig;
    st.preDrop.render({
      items: [{ id: "custom", name: "Custom earthquake", sub: "Set your own magnitude and depth" }].concat(MAG_PRESETS.map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
      selected: sig,
      label: hit ? { name: hit.name, sub: hit.sub } : { name: "Custom earthquake", sub: "Set your own magnitude and depth" }
    });
  }
  // Custom in a picker only leaves an event chosen from that same picker.
  function chooseIn(group, id) {
    var h = curHist();
    if (id === "custom" && h && h.group !== group) { st.histSig = ""; paintHist(); return false; }
    return applyHist(id);
  }
  function f(k, v) { return v ? "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>" : ""; }
  function histHtml(h, mode) {
    var s = M.inputs(h.sim);
    var set = "Mw " + s.mw.toFixed(1) + ", " + s.depthKm + " km deep, " + FAULTS[s.fault].label + ", strike " + s.strike + "°" + (s.tsunami ? ", tsunami on" : "");
    var future = h.group === "future";
    var rows = f(future ? "Scenario" : "Date", h.date) + f("Location", h.location) + f("Magnitude", h.magnitude) +
      f(future ? "Probability / deaths" : "Deaths", h.toll) + f("Depth", h.depth) + f("Fault", h.fault) + f("Geology", h.geology) +
      f(future ? "Expected damage" : "Damage", h.damage) + f(future ? "Preparation" : "Aftermath", h.aftermath) + f("Simulator settings", set);
    var note = "The rupture line, rings, shaking zones and counts are the simulator at these settings with today's population, not the " + (future ? "official scenario" : "historical toll") + ". Shaking zones are modeled estimates.";
    var pinNote = "";
    if (mode === "pin") pinNote = '<p class="hz-note eq-pinned">Applied at your map spot, not at its real location. <button type="button" class="hz-linkbtn" data-eq-site>Reset to historical location</button></p>';
    else if (mode === "ran-pin") pinNote = '<p class="hz-note eq-pinned">This run used the earthquake\'s settings at a spot you chose on the map, not at its real location.</p>';
    return '<h3 class="tn-hist-title">' + (future ? "Potential Future Scenario" : "Historical Event Info") + "</h3>" +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" + pinNote +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintHist() {
    if (!st.drop) return;
    paintMag();
    var h = curHist();
    var L = histList();
    var hist = L.filter(function (x) { return x.group === "historical"; });
    var fut = L.filter(function (x) { return x.group === "future"; });
    var sig = (h ? h.id : "custom") + "|" + L.length;
    if (st.histSig !== sig) {
      st.histSig = sig;
      var hOn = h && h.group === "historical" ? h : null;
      var fOn = h && h.group === "future" ? h : null;
      st.drop.render({
        items: [{ id: "custom", name: "None", sub: "Back to your own setup above" }].concat(hist.map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
        selected: hOn ? hOn.id : "custom",
        label: hOn ? { name: hOn.name, sub: hOn.sub } : { name: "None selected", sub: "Historical earthquakes" }
      });
      if (st.futDrop) st.futDrop.render({
        items: [{ id: "custom", name: "None", sub: "Back to your own setup above" }].concat(fut.map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
        selected: fOn ? fOn.id : "custom",
        label: fOn ? { name: fOn.name, sub: fOn.sub } : { name: "None selected", sub: "Potential future earthquakes" }
      });
    }
    var info = $("eq-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id + (st.pin ? "@pin" : "") : "";
      if (info.getAttribute("data-eq-hist") !== key) { info.setAttribute("data-eq-hist", key); info.innerHTML = h ? histHtml(h, st.pin ? "pin" : "") : ""; }
    }
  }

  // ------------------------------------------------------------------ run
  function groundAt(position) {
    var v = viewer(), C = root.Cesium;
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
  function checkOcean(lon, lat) {
    st.ocean = null;
    if (!root.GsaLand || !root.GsaLand.prepare) return Promise.resolve(null);
    return root.GsaLand.prepare(lon, lat, 40).then(function () {
      var land = root.GsaLand.isLand(lon, lat);
      st.ocean = land == null ? null : !land;
      return st.ocean;
    }, function () { st.ocean = null; return null; });
  }
  function runAtAim() {
    var aim = M.flow.target(st);
    if (!aim) return false;
    var q = M.quake(settings());
    var run = { id: (st.runSeq = (st.runSeq || 0) + 1), lon: aim.lon, lat: aim.lat, q: q, people: {}, popStatus: "loading", histId: curHist() ? st.hist : null, pinned: Boolean(st.pin) };
    st.run = run;
    st.u = 0;
    st.playing = false;
    st.aim = null;
    buildRun();
    renderHud();
    lookup(run);
    setTimeout(function () { if (st.run === run && st.on) play(); }, 600);
    return true;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var q = run.q;
    var full = M.rupture(run.lon, run.lat, q.strike, q.ruptureKm, q.ruptureFrac);
    var pieces = [];
    q.zones.forEach(function (z) {
      if (z.km > 0.5) pieces.push({ id: z.id, ring: M.stadium(full.a, full.b, q.strike, z.km), areaKm2: M.stadiumKm2(z.km, full.km) });
    });
    if (!pieces.length || !root.GsaSimCommon) { run.popStatus = "ok"; renderHud(); return; }
    root.GsaSimCommon.lookupPeople({
      seq: seq,
      pieces: pieces,
      alive: function (n) { return n === st.popSeq && st.run === run; },
      onUpdate: function () { if (st.run === run) renderHud(); }
    }).then(function (res) {
      if (st.run !== run || seq !== st.popSeq) return;
      run.popStatus = res.status;
      var map = {};
      (res.pieces || []).forEach(function (p) { map[p.id] = p.people || 0; });
      run.people = map;
      renderHud();
    });
  }
  function retryPop() { if (st.run) { st.run.popStatus = "loading"; lookup(st.run); } }
  function playSec(q) { return q.tsunami ? 36 : clamp(q.seismicSec / 6, 10, 30); }
  function soundOn() {
    if (!st.on || !st.run || !st.playing) return false;
    return M.secAt(st.run.q, st.u) < st.run.q.seismicSec;
  }
  function soundSync() { if (snd) snd.sync(soundOn()); }
  function ensureLoop() {
    if (st.raf) return;
    var last = performance.now();
    var tick = function (now) {
      st.raf = 0;
      if (!st.on || !st.run) return;
      if (st.playing) {
        st.u = Math.min(1, st.u + ((now - last) / 1000) * st.speed / playSec(st.run.q));
        if (st.u >= 1) st.playing = false;
        drawRun();
        renderHud();
        soundSync();
      }
      last = now;
      if (st.playing) st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    if (st.u >= 1) { st.u = 0; if (snd) snd.stop(); }
    st.playing = true;
    ensureLoop();
    renderHud();
    soundSync();
  }
  function pause() { st.playing = false; soundSync(); renderHud(); }
  function seek(u) {
    st.u = clamp(u, 0, 1);
    drawRun();
    renderHud();
    soundSync();
    if (st.playing) ensureLoop();
  }
  function sci(j) { var e = Math.floor(Math.log10(j)); return (j / Math.pow(10, e)).toFixed(1) + " × 10^" + e + " J"; }
  function tnt(kt) {
    if (kt >= 1000) return Math.round(kt / 1000).toLocaleString("en-US") + " megatons of TNT";
    if (kt >= 1) return Math.round(kt).toLocaleString("en-US") + " kilotons of TNT";
    return Math.round(kt * 1000).toLocaleString("en-US") + " tons of TNT";
  }
  function openResults() {
    if (!st.run || !ui) return;
    st.hudClosed = true;
    var C = root.GsaSimCommon, q = st.run.q, counts = liveCounts();
    var rows = C.row("Magnitude", "Mw " + q.mw.toFixed(1) + " · " + FAULTS[q.fault].label) +
      C.row("Focal depth", q.depthKm + " km") +
      C.row("Seismic energy", sci(q.energyJ) + " (about " + tnt(q.energyKt) + ")") +
      C.row("Rupture length (modeled)", Math.round(q.ruptureKm).toLocaleString("en-US") + " km along a " + q.strike + "° strike") +
      C.row("Peak intensity (modeled)", "MMI " + M.mmiRoman(q.peakMmi) + " (" + q.peakMmi.toFixed(1) + ")") +
      C.row("Peak ground acceleration (modeled)", q.pgaG.toFixed(2) + " g");
    q.zones.forEach(function (z) {
      rows += C.row("MMI " + z.label + " reach", z.km > 0 ? Math.round(z.km).toLocaleString("en-US") + " km from the rupture · " + C.fmt(counts.bands ? counts.bands[z.id] : 0) + " people" : "Not reached");
    });
    if (q.tsunami) rows += C.row("Tsunami", "Wave front drawn at about 720 km/h open-ocean speed. Coastal heights and inundation are not modeled.");
    rows += C.row("Deaths, low–high", C.range(counts.deathsLo, counts.deathsHi)) +
      C.row("Deaths, likely", C.fmt(counts.deathsLikely)) +
      C.row("Injured", C.range(counts.injuredLo, counts.injuredHi)) +
      C.row("Displaced", C.range(counts.displacedLo, counts.displacedHi)) +
      C.row("Buildings destroyed", C.range(counts.destroyedLo, counts.destroyedHi)) +
      C.row("Buildings damaged", C.range(counts.damagedLo, counts.damagedHi)) +
      C.row("Property damage (" + counts.dollarsYear + ")", C.usdRange(counts.usdLo, counts.usdHi));
    var h = st.run.histId ? histById(st.run.histId) : null;
    ui.showCard("Full results", "#f97316", '<div class="hz-counter">' + C.counterHtml(counts, st.run.popStatus, { note: liveNote() }) + "</div>" +
      '<dl class="hz-facts">' + rows + "</dl>" + '<p class="hz-note">Shaking zones and ground motion are modeled estimates from published attenuation equations, not measured values.</p>' +
      (h ? '<div class="eq-card-hist">' + histHtml(h, st.run.pinned ? "ran-pin" : "") + "</div>" : ""));
  }
  function openMethod() {
    if (!ui) return;
    st.hudClosed = true;
    var d = st.data || {};
    var lines = (d.method || [
      "Energy: log10 E = 1.5 Mw + 4.8 joules (Gutenberg and Richter). One kiloton of TNT is 4.184 × 10^12 joules.",
      "Rupture length follows Wells and Coppersmith (1994), and Strasser et al. (2010) for megathrusts.",
      "Shaking intensity (MMI) follows Atkinson and Wald (2007), measured from the rupture line. Intraplate quakes use their central and eastern North America version, which carries farther.",
      "What is not modelled: local soils, landslides, liquefaction, fire, aftershocks and tsunami heights."
    ]).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("");
    ui.showCard("How this estimate works", "#94a3b8", lines + root.GsaSimCommon.sourcesHtml(d.sources || []));
  }
  function loadData() {
    if (st.data) return Promise.resolve(st.data);
    return fetch("/sims/earthquake.json?v=20261212eq1").then(function (r) { return r.json(); }).then(function (d) {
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
      if (root.GsaSimRegistry && root.GsaSimRegistry.offExcept) root.GsaSimRegistry.offExcept("earthquake");
      st.on = true;
      st.hudClosed = false;
      loadData();
      renderHud();
    } else {
      st.on = false;
      leaveHist();
      clearRun();
      M.flow.clear(st);
      renderHud();
      requestRender();
    }
  }
  function hideHud() { if (st.on) { st.hudClosed = true; renderHud(); } }
  function ownsPick(position) {
    if (!st.on) return false;
    var v = viewer();
    if (!v) return false;
    var hits = [];
    try { hits = v.scene.drillPick(position, 6) || []; } catch (e) { return false; }
    return hits.some(function (hit) { return hit && hit.id && hit.id._eq; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    var g = groundAt(position);
    if (!g) return false;
    return placeAt(g.lon, g.lat);
  }
  function init(o) { ctx = o || ctx; mount(); }
  function clearAll() { if (st.on) setActive(false); }

  if (root.GsaSimRegistry) {
    root.GsaSimRegistry.register("earthquake", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaEarthquakeSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: root.GsaEarthquakeModel,
    setAim: function (lon, lat) { return placeAt(lon, lat); }, placeAt: placeAt, resetToSite: resetToSite,
    run: runAtAim, seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    state: function () {
      return { on: st.on, hist: st.hist, group: st.group, mw: st.mw, depthKm: st.depthKm, fault: st.fault, strike: st.strike, tsunami: st.tsunami, ruptureFrac: st.ruptureFrac, region: st.region, pin: st.pin ? { lon: st.pin.lon, lat: st.pin.lat } : null,
        aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null, u: st.u, playing: st.playing, ents: ents.length,
        run: st.run ? { lon: st.run.lon, lat: st.run.lat, mw: st.run.q.mw, popStatus: st.run.popStatus, zones: st.run.q.zones.map(function (z) { return [z.id, Math.round(z.km)]; }) } : null,
        sound: Boolean(snd && snd.playing()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
