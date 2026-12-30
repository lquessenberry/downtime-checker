/* Global Status · WILDFIRE SPREAD (GsaWildfireSim)
 *
 * Surface spread is Rothermel (1972) with Albini's weighting, in the
 * English units Andrews (2018) documents. The outline is Anderson's
 * 1983 length-to-breadth ellipse. Spotting, crown fire, and firefighting
 * are not included. Public-safety illustration, not a prediction.
 */
(function (root) {
  "use strict";

  var EARTH_KM = 6371;
  var LB_FT2 = 2000 / 43560;
  var FTMIN_TO_KMH = 0.018288;
  var SAV10 = 109;
  var SAV100 = 30;
  var HEAT = 8000;
  var MINERAL_TOTAL = 0.0555;
  var MINERAL_EFFECTIVE = 0.01;
  var PARTICLE_DENSITY = 32;
  var LIVE_MOISTURE = 1;
  var MOISTURE = { dry: 0.05, moderate: 0.08, humid: 0.12 };
  var SLOPE = { flat: 0, moderate: 0.3, steep: 0.6 };
  var STEPS = [0.2, 0.4, 0.6, 0.8, 1];
  // Death and building shares are a wide range. They are not a copied
  // casualty table. Spotting and building-to-building spread are absent,
  // so the high end only asks whether a dense neighborhood can reach the
  // same order as the named fires.
  var RATES = {
    grass: { deathsLo: 0, deathsLikely: 0.00005, deathsHi: 0.0004, injuredLo: 0.0004, injuredHi: 0.004 },
    tall: { deathsLo: 0.00002, deathsLikely: 0.00015, deathsHi: 0.001, injuredLo: 0.001, injuredHi: 0.01 },
    chaparral: { deathsLo: 0.0001, deathsLikely: 0.0006, deathsHi: 0.003, injuredLo: 0.002, injuredHi: 0.02 },
    litter: { deathsLo: 0, deathsLikely: 0.00003, deathsHi: 0.0003, injuredLo: 0.0003, injuredHi: 0.003 },
    understory: { deathsLo: 0.00005, deathsLikely: 0.0004, deathsHi: 0.002, injuredLo: 0.001, injuredHi: 0.015 }
  };
  var BUILD = {
    grass: { destLo: 0.01, destHi: 0.08, dmgLo: 0.04, dmgHi: 0.15, repairLo: 0.15, repairHi: 0.4 },
    tall: { destLo: 0.03, destHi: 0.15, dmgLo: 0.08, dmgHi: 0.25, repairLo: 0.15, repairHi: 0.4 },
    chaparral: { destLo: 0.08, destHi: 0.45, dmgLo: 0.12, dmgHi: 0.35, repairLo: 0.15, repairHi: 0.4 },
    litter: { destLo: 0.005, destHi: 0.05, dmgLo: 0.02, dmgHi: 0.1, repairLo: 0.15, repairHi: 0.4 },
    understory: { destLo: 0.04, destHi: 0.3, dmgLo: 0.1, dmgHi: 0.3, repairLo: 0.15, repairHi: 0.4 }
  };
  var FUELS = [
    { id: "grass", name: "Short grass", model: 1, depthFt: 1.0, mx: 0.12, parts: [{ dead: true, load: 0.74, sav: 3500 }] },
    { id: "tall", name: "Tall grass", model: 3, depthFt: 2.5, mx: 0.25, parts: [{ dead: true, load: 3.0, sav: 1500 }] },
    { id: "chaparral", name: "Chaparral", model: 4, depthFt: 6.0, mx: 0.20, parts: [
      { dead: true, load: 5, sav: 2000 }, { dead: true, load: 4, sav: SAV10 },
      { dead: true, load: 2, sav: SAV100 }, { dead: false, load: 5, sav: 1500 }
    ] },
    { id: "litter", name: "Timber litter", model: 8, depthFt: 0.2, mx: 0.30, parts: [
      { dead: true, load: 1.5, sav: 2000 }, { dead: true, load: 1.0, sav: SAV10 }, { dead: true, load: 2.5, sav: SAV100 }
    ] },
    { id: "understory", name: "Timber and understory", model: 10, depthFt: 1.0, mx: 0.25, parts: [
      { dead: true, load: 3, sav: 2000 }, { dead: true, load: 2, sav: SAV10 },
      { dead: true, load: 5, sav: SAV100 }, { dead: false, load: 2, sav: 1500 }
    ] }
  ];

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function fuelById(id) {
    var i;
    for (i = 0; i < FUELS.length; i += 1) if (FUELS[i].id === id) return FUELS[i];
    return FUELS[0];
  }
  function sigmaBin(sig) {
    if (sig < 16) return 0;
    if (sig < 48) return 1;
    if (sig < 96) return 2;
    if (sig < 192) return 3;
    if (sig < 1200) return 4;
    return 5;
  }
  function sum(arr, fn) {
    var s = 0;
    var i;
    for (i = 0; i < arr.length; i += 1) s += fn(arr[i]);
    return s;
  }

  function spread(opts) {
    opts = opts || {};
    var fuel = fuelById(opts.fuel);
    var mf = MOISTURE[opts.moisture] != null ? MOISTURE[opts.moisture] : num(opts.deadMoisture, 0.08);
    var slope = SLOPE[opts.slope] != null ? SLOPE[opts.slope] : num(opts.slopeFraction, 0);
    var windMph = clamp(num(opts.windMph, 0), 0, 80);
    var parts = [];
    fuel.parts.forEach(function (p) {
      if (!(p.load > 0)) return;
      parts.push({
        dead: p.dead,
        sav: p.sav,
        w0: p.load * LB_FT2,
        mf: p.dead ? mf : LIVE_MOISTURE,
        h: HEAT,
        st: MINERAL_TOTAL,
        se: MINERAL_EFFECTIVE,
        rho: PARTICLE_DENSITY
      });
    });
    parts.forEach(function (p) { p.A = p.sav * p.w0 / p.rho; });
    var dead = parts.filter(function (p) { return p.dead; });
    var live = parts.filter(function (p) { return !p.dead; });
    var mxLive = fuel.mx;
    if (live.length && dead.length) {
      var wNum = sum(dead, function (p) { return p.w0 * Math.exp(-138 / p.sav); });
      var wDen = sum(live, function (p) { return p.w0 * Math.exp(-500 / p.sav); });
      var ratio = wDen > 0 ? wNum / wDen : 0;
      var fdNum = sum(dead, function (p) { return p.mf * p.w0 * Math.exp(-138 / p.sav); });
      var fdDen = sum(dead, function (p) { return p.w0 * Math.exp(-138 / p.sav); });
      var mfDead = fdDen > 0 ? fdNum / fdDen : mf;
      mxLive = Math.max(fuel.mx, 2.9 * ratio * (1 - mfDead / fuel.mx) - 0.226);
    }
    function category(arr, mx) {
      if (!arr.length) return null;
      var area = sum(arr, function (p) { return p.A; });
      arr.forEach(function (p) { p.f = area > 0 ? p.A / area : 0; });
      var bins = {};
      arr.forEach(function (p) {
        var b = sigmaBin(p.sav);
        if (!b) return;
        bins[b] = (bins[b] || 0) + p.f;
      });
      arr.forEach(function (p) {
        var b = sigmaBin(p.sav);
        p.g = b ? bins[b] : 0;
      });
      var r = Math.min(1, sum(arr, function (p) { return p.f * p.mf; }) / mx);
      return {
        A: area,
        wn: sum(arr, function (p) { return p.g * p.w0 * (1 - p.st); }),
        h: sum(arr, function (p) { return p.f * p.h; }),
        sig: sum(arr, function (p) { return p.f * p.sav; }),
        etaS: Math.min(1, 0.174 * Math.pow(sum(arr, function (p) { return p.f * p.se; }), -0.19)),
        etaM: 1 - 2.59 * r + 5.11 * r * r - 3.52 * r * r * r,
        arr: arr
      };
    }
    var cats = [category(dead, fuel.mx), live.length ? category(live, mxLive) : null].filter(Boolean);
    var totalA = sum(cats, function (c) { return c.A; });
    cats.forEach(function (c) { c.fi = totalA > 0 ? c.A / totalA : 0; });
    var sigma = sum(cats, function (c) { return c.fi * c.sig; });
    var depth = fuel.depthFt;
    var rhoB = sum(parts, function (p) { return p.w0; }) / depth;
    var beta = sum(parts, function (p) { return p.w0 / p.rho; }) / depth;
    var betaOp = 3.348 * Math.pow(sigma, -0.8189);
    var rel = betaOp > 0 ? beta / betaOp : 0;
    var Acoef = 133 * Math.pow(sigma, -0.7913);
    var gmax = Math.pow(sigma, 1.5) / (495 + 0.0594 * Math.pow(sigma, 1.5));
    var gprime = gmax * Math.pow(rel, Acoef) * Math.exp(Acoef * (1 - rel));
    var reaction = gprime * sum(cats, function (c) { return c.wn * c.h * c.etaM * c.etaS; });
    var xi = Math.exp((0.792 + 0.681 * Math.sqrt(sigma)) * (beta + 0.1)) / (192 + 0.2595 * sigma);
    var epsQ = 0;
    cats.forEach(function (c) {
      c.arr.forEach(function (p) {
        epsQ += c.fi * p.f * Math.exp(-138 / p.sav) * (250 + 1116 * p.mf);
      });
    });
    var sink = rhoB * epsQ;
    var phiS = 5.275 * Math.pow(beta, -0.3) * slope * slope;
    var windFt = windMph * 88;
    var windCap = 0.9 * reaction;
    var limited = windCap > 0 && windFt > windCap;
    var usedFt = limited ? windCap : windFt;
    var C = 7.47 * Math.exp(-0.133 * Math.pow(sigma, 0.55));
    var B = 0.02526 * Math.pow(sigma, 0.54);
    var E = 0.715 * Math.exp(-3.59e-4 * sigma);
    var phiW = usedFt > 0 ? C * Math.pow(usedFt, B) * Math.pow(rel, -E) : 0;
    var ftMin = sink > 0 ? reaction * xi * (1 + phiW + phiS) / sink : 0;
    var flame = 0.45 * Math.pow(reaction * (384 / sigma) * ftMin / 60, 0.46);
    return {
      fuel: fuel.id,
      model: fuel.model,
      sav: sigma,
      chainsPerHour: ftMin * 60 / 66,
      kmPerHour: ftMin * FTMIN_TO_KMH,
      flameFt: flame,
      limited: limited,
      windMph: windMph,
      deadMoisture: mf,
      slope: slope
    };
  }

  function lengthToBreadth(windMph) {
    var u = Math.max(0, windMph);
    if (u < 0.5) return 1;
    return 1 + 0.5 * u;
  }
  function backingFraction(windMph) {
    var u = Math.max(0, windMph);
    if (u < 0.5) return 1;
    return 0.492 * Math.exp(-0.1845 * u);
  }
  function ellipseAt(rate, hours) {
    var h = Math.max(0, hours);
    var forward = rate.kmPerHour * h;
    var lb = lengthToBreadth(rate.windMph);
    var backFrac = backingFraction(rate.windMph);
    var back = rate.windMph < 0.5 ? forward : forward * backFrac;
    var length = forward + back;
    var width = lb > 0 ? length / lb : length;
    var a = length / 2;
    var b = width / 2;
    var offset = (forward - back) / 2;
    var area = Math.PI * a * b;
    return {
      forwardKm: forward,
      backKm: back,
      lengthKm: length,
      widthKm: width,
      aKm: a,
      bKm: b,
      offsetKm: offset,
      lb: lb,
      areaKm2: area,
      acres: area * 247.105381,
      circle: rate.windMph < 0.5
    };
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
  function ring(lon, lat, windDeg, ell) {
    var out = [];
    var n = 48;
    var i;
    if (!(ell && ell.aKm > 0.02)) return out;
    for (i = 0; i <= n; i += 1) {
      var phi = (i / n) * Math.PI * 2;
      var x = ell.offsetKm + ell.aKm * Math.cos(phi);
      var y = ell.bKm * Math.sin(phi);
      var dist = Math.sqrt(x * x + y * y);
      var brg = windDeg + Math.atan2(y, x) * 180 / Math.PI;
      var p = dist < 1e-4 ? { lon: lon, lat: lat } : destPoint(lon, lat, brg, dist);
      out.push([p.lon, p.lat]);
    }
    return out;
  }
  function windFactor(windMph) {
    return clamp(0.6 + clamp(windMph, 0, 40) / 40, 0.6, 1.6);
  }
  function buildFactor(windMph) {
    return clamp(0.7 + clamp(windMph, 0, 40) / 50, 0.7, 1.5);
  }
  function toll(people, opts) {
    opts = opts || {};
    var n = people > 0 ? people : 0;
    var fuel = fuelById(opts.fuel);
    var rate = RATES[fuel.id];
    var wind = windFactor(num(opts.windMph, 0));
    var warn = opts.warned ? 0.35 : 1;
    var warnInj = opts.warned ? 0.55 : 1;
    var deathsLo = n * rate.deathsLo * wind * warn;
    var deathsLikely = n * rate.deathsLikely * wind * warn;
    var deathsHi = n * rate.deathsHi * wind * warn;
    var prop = root.GsaSimCommon;
    var share = BUILD[fuel.id];
    var bf = buildFactor(num(opts.windMph, 0));
    var scaled = {
      destLo: Math.min(0.85, share.destLo * bf),
      destHi: Math.min(0.85, share.destHi * bf),
      dmgLo: share.dmgLo,
      dmgHi: share.dmgHi,
      repairLo: share.repairLo,
      repairHi: share.repairHi
    };
    var buildings = prop && prop.damage ? prop.damage(n, scaled) : null;
    var displacedLo = n * (opts.warned ? 0.4 : 0.05);
    var displacedHi = n * (opts.warned ? 0.85 : 0.3);
    return {
      people: n,
      deathsLo: deathsLo,
      deathsLikely: deathsLikely,
      deathsHi: deathsHi,
      injuredLo: n * rate.injuredLo * wind * warnInj,
      injuredHi: n * rate.injuredHi * wind * warnInj,
      displacedLo: displacedLo,
      displacedHi: displacedHi,
      destroyedLo: buildings ? buildings.destroyedLo : 0,
      destroyedHi: buildings ? buildings.destroyedHi : 0,
      damagedLo: buildings ? buildings.damagedLo : 0,
      damagedHi: buildings ? buildings.damagedHi : 0,
      usdLo: buildings ? buildings.usdLo : 0,
      usdHi: buildings ? buildings.usdHi : 0,
      dollarsYear: buildings ? buildings.dollarsYear : "2025"
    };
  }
  function peopleAt(samples, frac) {
    var f = clamp(frac, 0, 1);
    if (!(f > 0) || !samples || !samples.length) return 0;
    if (f <= samples[0].frac) return samples[0].people * (f / samples[0].frac);
    var i;
    for (i = 1; i < samples.length; i += 1) {
      if (f <= samples[i].frac) {
        var a = samples[i - 1];
        var b = samples[i];
        var t = (f - a.frac) / (b.frac - a.frac);
        return a.people + (b.people - a.people) * t;
      }
    }
    return samples[samples.length - 1].people;
  }

  root.GsaWildfireModel = {
    fuels: FUELS,
    rates: RATES,
    build: BUILD,
    moisture: MOISTURE,
    slope: SLOPE,
    steps: STEPS,
    spread: spread,
    lengthToBreadth: lengthToBreadth,
    backingFraction: backingFraction,
    ellipseAt: ellipseAt,
    dest: destPoint,
    bearing: bearingOf,
    ring: ring,
    toll: toll,
    peopleAt: peopleAt,
    windFactor: windFactor
  };
  root.GsaWildfireSim = { model: root.GsaWildfireModel };

  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, fuel: "grass", moisture: "moderate", slope: "flat",
    windMph: 10, windDeg: 90, hours: 12, warned: false, aim: null,
    run: null, hour: 0, playing: false, speed: 1, popSeq: 0, popTimer: 0,
    drag: null, justDragged: 0, data: null,
    hist: "custom", histDrop: null, histSeq: 0
  };
  var ctx = null;
  var ui = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function viewer() {
    if (ctx && ctx.viewer) return ctx.viewer();
    return root.GsaInfra && root.GsaInfra.viewer ? root.GsaInfra.viewer() : null;
  }
  function icon() {
    return '<svg class="layer-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21c-3.6 0-6-2.7-6-6.2 0-2.2 1.2-3.9 2.4-5.3.5 1.5 1.4 2.2 2.3 2.3C10 8.8 11.2 5.4 12 3.2c.8 2.2 2 5.6 1.3 8.6.9-.1 1.8-1 2.3-2.3C16.8 10.9 18 12.6 18 14.8 18 18.3 15.6 21 12 21Z"/><path d="M12 21c-1.4 0-2.4-1.1-2.4-2.6 0-.9.4-1.6.9-2.2.3.7.8 1 1.2.9.2-1.1.7-2.4 1.1-3.3.3 1 .8 2.2 1.1 3.3.4.1.9-.2 1.2-.9.5.6.9 1.3.9 2.2 0 1.5-1 2.6-2.4 2.6Z"/></svg>';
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
  function currentRate() {
    return spread({ fuel: st.fuel, moisture: st.moisture, slope: st.slope, windMph: st.windMph });
  }
  function timeFrac() {
    var hours = st.run ? st.run.hours : st.hours;
    if (!(hours > 0)) return 0;
    return clamp(st.hour / hours, 0, 1);
  }
  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "wf",
      title: "Wildfire Simulator",
      icon: icon(),
      lede: "Click an assumed fire start. The outline grows with wind, fuel, and slope. This is an illustration for public-safety education, not a prediction.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.inputs.innerHTML =
      '<p class="tn-label wf-label">Historical wildfires</p>' +
      '<div id="wf-histpick" class="tn-hist-drop wf-hist-drop"></div>' +
      '<div class="tn-hist wf-hist" id="wf-hist" hidden aria-live="polite"></div>' +
      '<div class="hz-seq wf-fuels" role="group" aria-label="Fuel">' +
      FUELS.map(function (f) {
        return '<button type="button" class="hz-seg" data-wf-fuel="' + f.id + '">' + esc(f.name) + '</button>';
      }).join("") +
      '</div>' +
      '<div class="hz-seq" role="group" aria-label="Fuel moisture"><button type="button" class="hz-seg" data-wf-moist="dry">Dry</button><button type="button" class="hz-seg" data-wf-moist="moderate">Moderate</button><button type="button" class="hz-seg" data-wf-moist="humid">Humid</button></div>' +
      '<div class="hz-seq" role="group" aria-label="Slope"><button type="button" class="hz-seg" data-wf-slope="flat">Flat</button><button type="button" class="hz-seg" data-wf-slope="moderate">Moderate</button><button type="button" class="hz-seg" data-wf-slope="steep">Steep</button></div>' +
      '<label class="tn-range"><span>Wind speed <strong id="wf-wind-v"></strong></span><input type="range" id="wf-wind" min="0" max="40" step="1" value="10" aria-label="Midflame wind speed in miles per hour"></label>' +
      '<label class="tn-range"><span>Wind toward <strong id="wf-dir-v"></strong></span><input type="range" id="wf-dir" min="0" max="359" step="1" value="90" aria-label="Direction the fire spreads toward, degrees clockwise from north"></label>' +
      '<label class="tn-range"><span>Duration <strong id="wf-hrs-v"></strong></span><input type="range" id="wf-hrs" min="1" max="72" step="1" value="12" aria-label="Hours the same fuel and wind continue"></label>' +
      '<div class="hz-seq" role="group" aria-label="Warning"><button type="button" class="hz-seg" data-wf-warn="0">No warning</button><button type="button" class="hz-seg" data-wf-warn="1">Warned</button></div>' +
      '<p class="hz-place" id="wf-fan"></p>';
    if (root.GsaSimUI && root.GsaSimUI.dropdown) {
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "wf-hist", host: $("wf-histpick"), placeholder: "Historical wildfires", label: "Historical wildfires",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("wf-wind").addEventListener("input", function (e) { leaveHist(); st.windMph = Number(e.target.value); onGeometry(); });
    $("wf-dir").addEventListener("input", function (e) { leaveHist(); st.windDeg = Number(e.target.value); onGeometry(); });
    $("wf-hrs").addEventListener("input", function (e) {
      leaveHist();
      st.hours = Number(e.target.value);
      if (st.hour > st.hours) st.hour = st.hours;
      if (st.run) st.run.hours = st.hours;
      onGeometry();
    });
    ui.inputs.addEventListener("click", function (e) {
      var fuel = e.target.closest("[data-wf-fuel]");
      var moist = e.target.closest("[data-wf-moist]");
      var slope = e.target.closest("[data-wf-slope]");
      var warn = e.target.closest("[data-wf-warn]");
      if (fuel || moist || slope || warn) leaveHist();
      if (fuel) { st.fuel = fuel.getAttribute("data-wf-fuel"); onGeometry(); }
      if (moist) { st.moisture = moist.getAttribute("data-wf-moist"); onGeometry(); }
      if (slope) { st.slope = slope.getAttribute("data-wf-slope"); onGeometry(); }
      if (warn) {
        st.warned = warn.getAttribute("data-wf-warn") === "1";
        if (st.run) st.run.warned = st.warned;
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
      if (e.target.closest("#wf-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      leaveHist();
      st.run = null;
      st.playing = false;
      st.hour = 0;
      st.aim = null;
      clearEnts();
      fxClear();
      if (snd) snd.stop();
      if (ui) ui.hideCard();
      renderHud();
      requestRender();
    });
    // Closing the panel pauses the fire, stops the sound and lifts the picture.
    $("wf-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      if (snd) snd.stop();
      fxClear();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; draw(); renderHud(); });
    snd = ui.sound({ id: "wf", src: WILDFIRE_SOUND, label: "Fire sound", storageKey: "gsa-wildfire-sound", buttonId: "wf-sound", volume: 0.85, isPlaying: function () { return Boolean(st.on && st.run && st.playing); } });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "wf-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    return ui;
  }

  function onGeometry() {
    if (st.run && st.aim) {
      st.run.fuel = st.fuel;
      st.run.moisture = st.moisture;
      st.run.slope = st.slope;
      st.run.windMph = st.windMph;
      st.run.windDeg = st.windDeg;
      st.run.hours = st.hours;
      st.run.rate = currentRate();
      st.run.popStatus = "loading";
      st.run.samples = [];
      lookupSoon(st.run);
    }
    draw();
    renderHud();
  }
  function segOn(nodes, attr, value) {
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      var on = nodes[i].getAttribute(attr) === value;
      nodes[i].classList.toggle("on", on);
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("wildfire", st.on);
    var counts = document.querySelectorAll('[data-sim-count="wildfire"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "1–72 h";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    if ($("wf-wind")) $("wf-wind").value = String(st.windMph);
    if ($("wf-dir")) $("wf-dir").value = String(Math.round(st.windDeg) % 360);
    if ($("wf-hrs")) $("wf-hrs").value = String(st.hours);
    if ($("wf-wind-v")) $("wf-wind-v").textContent = st.windMph + " mph";
    if ($("wf-dir-v")) $("wf-dir-v").textContent = Math.round(st.windDeg) % 360 + "°";
    if ($("wf-hrs-v")) $("wf-hrs-v").textContent = st.hours + " h";
    segOn(ui.inputs.querySelectorAll("[data-wf-fuel]"), "data-wf-fuel", st.fuel);
    segOn(ui.inputs.querySelectorAll("[data-wf-moist]"), "data-wf-moist", st.moisture);
    segOn(ui.inputs.querySelectorAll("[data-wf-slope]"), "data-wf-slope", st.slope);
    segOn(ui.inputs.querySelectorAll("[data-wf-warn]"), "data-wf-warn", st.warned ? "1" : "0");
    var fuel = fuelById(st.fuel);
    var place = "Click the globe for an assumed fire start. Drag the handle to turn the wind.";
    if (st.aim) {
      var where = root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      place = "Location: assumed fire start, " + where + ". " + fuel.name + ", wind toward " + (Math.round(st.windDeg) % 360) + "°.";
    }
    ui.place.textContent = place;
    var rate = st.run ? st.run.rate : currentRate();
    var ell = ellipseAt(rate, st.run ? st.run.hours : st.hours);
    var fan = "Set a start to draw the outline.";
    if (st.aim) {
      fan = rate.chainsPerHour.toFixed(1) + " chains/hour, flame about " + rate.flameFt.toFixed(1) + " ft. ";
      if (ell.circle) fan += "No wind, so the outline is a circle " + ell.forwardKm.toFixed(1) + " km across the radius at the full duration.";
      else fan += "At the full duration the head is " + ell.forwardKm.toFixed(1) + " km downwind. Length-to-breadth " + ell.lb.toFixed(1) + ". About " + Math.round(ell.acres).toLocaleString("en-US") + " acres.";
      if (rate.limited) fan += " The wind is above the spread model's wind limit, so the extra speed is not used.";
    }
    if ($("wf-fan")) $("wf-fan").textContent = fan;
    ui.go.disabled = !st.aim;
    ui.results.disabled = !st.run || st.run.popStatus === "loading";
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    for (var s = 0; s < speeds.length; s += 1) speeds[s].setAttribute("aria-pressed", Number(speeds[s].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintHist();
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
    var ell = ellipseAt(st.run.rate, st.hour);
    ui.readout.textContent = st.hour.toFixed(1) + " h, about " + Math.round(ell.acres).toLocaleString("en-US") + " acres";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(timeFrac() * 1000));
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(liveCounts(), st.run.popStatus, { note: liveNote() });
  }
  function liveCounts() {
    var run = st.run;
    if (!run) return {};
    var people = peopleAt(run.samples, timeFrac());
    return toll(people, { fuel: run.fuel, windMph: run.windMph, warned: run.warned });
  }

  function color(hex, a) {
    return root.Cesium.Color.fromCssColorString(hex).withAlpha(a == null ? 1 : a);
  }
  function positions(flat) {
    var C = root.Cesium;
    return (flat || []).map(function (p) { return C.Cartesian3.fromDegrees(p[0], p[1]); });
  }
  function origin() {
    if (st.aim) return st.aim;
    if (st.run) return { lon: st.run.lon, lat: st.run.lat };
    return null;
  }
  function draw() {
    clearEnts();
    var C = root.Cesium;
    var at = origin();
    if (!at || !C) { fxUpdate(); return; }
    var rate = st.run ? st.run.rate : currentRate();
    var hours = st.run ? st.hour : st.hours;
    var ell = ellipseAt(rate, hours);
    var flat = ring(at.lon, at.lat, st.run ? st.run.windDeg : st.windDeg, ell);
    var pos = positions(flat);
    if (pos.length >= 4) {
      addEnt({
        polygon: { hierarchy: new C.PolygonHierarchy(pos), material: color("#2a241f", 0.55), outline: false }
      });
      addEnt({ polyline: { positions: pos, width: 3, material: color("#e08a3c", 0.95) } });
    }
    addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 10, color: color("#0b1218", 0.7), outlineColor: color("#e08a3c", 1), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    var tip = destPoint(at.lon, at.lat, st.windDeg, 8);
    addEnt({
      polyline: {
        positions: C.Cartesian3.fromDegreesArray([at.lon, at.lat, tip.lon, tip.lat]),
        width: 2,
        material: color("#d7e6ea", 0.85)
      }
    });
    var handle = addEnt({
      position: C.Cartesian3.fromDegrees(tip.lon, tip.lat),
      point: { pixelSize: 14, color: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (handle) handle._wf = "handle";
    fxUpdate();
    requestRender();
  }

  // ------------------------------------------------------------------ historical wildfires
  // Real fires from wildfire-history.js. Picking one flies to the real place, loads the closest
  // fuel, moisture, slope, wind and duration into the controls, draws an approximate footprint
  // sized to the real area burned growing out from the starting point, and plays the fire from
  // the real starting point. The spread math, casualty tables, sound and flames are unchanged.
  var HX = { ents: [], timer: 0, t0: 0, dur: 0, p: 0 };
  function histList() { return root.GsaWildfireHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  // Approximate footprint: an ellipse with the real area burned, on the fire's main run.
  function footRing(h) {
    var f = h.foot, out = [], n = 64;
    if (!f) return out;
    var b = Math.sqrt(f.km2 / (Math.PI * f.lb)), a = b * f.lb;
    for (var i = 0; i < n; i += 1) {
      var t = (i / n) * Math.PI * 2, x = a * Math.cos(t), y = b * Math.sin(t);
      var d = Math.sqrt(x * x + y * y);
      var p = d < 1e-6 ? { lon: f.c[1], lat: f.c[0] } : destPoint(f.c[1], f.c[0], f.brg + Math.atan2(y, x) * 180 / Math.PI, d);
      out.push([p.lat, p.lon]);
    }
    return out;
  }
  function histBox(h) {
    var w = 180, s = 90, e = -180, n = -90;
    var add = function (p) { w = Math.min(w, p[1]); e = Math.max(e, p[1]); s = Math.min(s, p[0]); n = Math.max(n, p[0]); };
    footRing(h).forEach(add);
    add(h.start);
    return { w: w, s: s, e: e, n: n };
  }
  function hxAdd(o) { var v = viewer(); if (!v) return null; o.id = undefined; var e = v.entities.add(o); HX.ents.push(e); return e; }
  function hxClear() {
    var v = viewer();
    if (HX.timer) { clearInterval(HX.timer); HX.timer = 0; }
    if (v) HX.ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    HX.ents = []; HX.p = 0;
    requestRender();
  }
  function histClockText(h) {
    if (!h) return "";
    return HX.p >= 1 ? "Approximate historical footprint drawn in full. The fire plays from the real starting point." : "Historical footprint spreading from the starting point · " + Math.round(HX.p * 100) + "%";
  }
  function hxTick() {
    var h = curHist();
    if (!h) { hxClear(); return; }
    HX.p = HX.dur > 0 ? clamp((performance.now() - HX.t0) / HX.dur, 0, 1) : 1;
    var clk = $("wf-hist-clock");
    if (clk) clk.textContent = histClockText(h);
    requestRender();
    if (HX.p >= 1) { clearInterval(HX.timer); HX.timer = 0; }
  }
  function hxStart(ms) {
    if (HX.timer) clearInterval(HX.timer);
    HX.t0 = performance.now(); HX.dur = ms; HX.p = 0;
    HX.timer = setInterval(hxTick, 60);
    hxTick();
  }
  function drawFootprint(h) {
    var C = root.Cesium;
    if (!C || !viewer()) return;
    var ringLL = footRing(h), src = h.start;
    if (ringLL.length >= 6) {
      var grow = function () { return ease(HX.p); };
      var pts = function () {
        var g = Math.max(0.02, grow()), flat = [];
        ringLL.forEach(function (p) { flat.push(src[1] + (p[1] - src[1]) * g, src[0] + (p[0] - src[0]) * g); });
        return flat;
      };
      hxAdd({ polygon: {
        hierarchy: new C.CallbackProperty(function () { return new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(pts())); }, false),
        material: new C.ColorMaterialProperty(new C.CallbackProperty(function () { return color("#7a2e12", grow() > 0.02 ? 0.28 : 0); }, false)),
        height: 0
      } });
      hxAdd({ polyline: {
        positions: new C.CallbackProperty(function () { var f = pts(); f.push(f[0], f[1]); return C.Cartesian3.fromDegreesArray(f); }, false),
        width: 2, material: color("#d7e6ea", 0.85), depthFailMaterial: color("#d7e6ea", 0.85),
        show: new C.CallbackProperty(function () { return grow() > 0.02; }, false)
      } });
    }
    hxAdd({ position: C.Cartesian3.fromDegrees(src[1], src[0]),
      point: { pixelSize: 9, color: color("#12b76a", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    requestRender();
  }
  function flyHist(h, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    var b = histBox(h);
    var pLat = Math.max(0.03, (b.n - b.s) * 0.18), pLon = Math.max(0.03, (b.e - b.w) * 0.18);
    var extraS = isPhone() ? (b.n - b.s + pLat * 2) * 0.9 : 0;
    var extraE = isPhone() ? 0 : (b.e - b.w + pLon * 2) * 0.55;
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(b.w - pLon, b.s - pLat - extraS, b.e + pLon + extraE, b.n + pLat), duration: 2.4,
        complete: done, cancel: done });
    } catch (err) { done(); }
  }
  function leaveHist() {
    if (!curHist()) return;
    st.hist = "custom";
    st.histSeq += 1;
    hxClear();
    paintHist();
  }
  function clearRun() {
    st.run = null;
    st.playing = false;
    st.hour = 0;
    st.aim = null;
    clearEnts();
    fxClear();
    if (snd) snd.stop();
    if (ui) ui.hideCard();
  }
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      leaveHist();
      if (was) clearRun();
      renderHud();
      requestRender();
      return false;
    }
    hxClear();
    clearRun();
    st.hist = h.id;
    var seq = (st.histSeq += 1);
    st.fuel = fuelById(h.fuel).id;
    st.moisture = MOISTURE[h.moisture] != null ? h.moisture : "dry";
    st.slope = SLOPE[h.slope] != null ? h.slope : "flat";
    st.windMph = clamp(Math.round(num(h.windMph, 10)), 0, 40);
    st.windDeg = ((Math.round(num(h.windDeg, 90)) % 360) + 360) % 360;
    st.hours = clamp(Math.round(num(h.hours, 12)), 1, 72);
    st.warned = false;
    st.hudClosed = false;
    FX.hidden = false;
    st.aim = { lon: h.start[1], lat: h.start[0] };
    draw();
    drawFootprint(h);
    renderHud();
    var info = $("wf-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, function () {
      if (seq !== st.histSeq || !curHist()) return;
      hxStart(9000);
      if (st.on) runAtAim();
    });
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var rows = f("Date", h.date) + f("Location", h.location) + f("Start / cause", h.cause) + f("Area burned", h.area) +
      f("Peak wind / conditions", h.wind) + f("Structures destroyed", h.structures) + f("Deaths", h.deaths) + f("Damage", h.damage);
    var fuel = fuelById(h.fuel);
    rows += f("Simulator settings", fuel.name + ", " + h.moisture + " fuel, " + h.slope + " slope, wind " + h.windMph + " mph toward " + h.windDeg + "°, " + h.hours + " h");
    var note = "The pale outline is an approximate footprint sized to the real area burned, not a surveyed perimeter; it spreads from the starting point (green dot). The orange outline, flames and counts are the simulator from the real starting point with today's population, not the historical toll. The model has no ember spotting or crown fire, so the wind and hours are tuned so its outline reaches about as far as the real fire's main run; the real peak winds are listed above.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong></p>" +
      (root.GsaSimCommon && root.GsaSimCommon.historyPhotosHtml ? root.GsaSimCommon.historyPhotosHtml(h.photos, h.name) : "") +
      '<p class="wf-hist-clock" id="wf-hist-clock">' + esc(histClockText(h)) + "</p>" +
      '<dl class="hz-facts tn-hist-facts">' + rows + "</dl>" +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>";
  }
  function paintHist() {
    if (!st.histDrop) return;
    var h = curHist();
    st.histDrop.render({
      items: [{ id: "custom", name: "None", sub: "Pick your own fire start and settings" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
      selected: h ? h.id : "custom",
      label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical wildfires" }
    });
    var info = $("wf-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-wf-hist") !== key) { info.setAttribute("data-wf-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
    }
  }

  // ------------------------------------------------------------------ fire and smoke picture
  // Will's animated flames, as one transparent sprite sheet (31 frames, black keyed out),
  // plus a drawn charcoal smoke plume. Frames are flipped on BillboardCollections (the
  // tornado and volcano way, no new engine, no 3D tiles). Flames sit along the burning
  // edge of the ellipse, biggest at the head; the smoke rises and drifts downwind. It
  // follows the playhead and never changes the spread rate or the ellipse.
  var FLAME_SHEET = "/images/wildfire-flames.webp?v=20261211wi2";
  var FX = { flame: null, smoke: null, fl: [], sm: [], N: 31, FW: 335, FH: 254, SW: 128, S: 13, P: 18, fps: 6,
    idx: -1, hidden: false, pre: null, pose: null, urls: null, puffUrls: null, loading: false, failed: false,
    smokeT: 0, lastNow: 0, px: 0, smokePx: 0, camH: 0, mpp: 0 };
  function seeded(seed) {
    var x = seed >>> 0;
    return function () { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  }
  function loadSheet() {
    if (FX.urls || FX.loading || FX.failed || typeof Image === "undefined") return;
    FX.loading = true;
    var img = new Image();
    img.onload = function () {
      FX.loading = false;
      var n = Math.max(1, Math.round(img.naturalWidth / FX.FW));
      FX.FH = img.naturalHeight; FX.N = n;
      var urls = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = FX.FW; c.height = FX.FH;
        c.getContext("2d").drawImage(img, i * FX.FW, 0, FX.FW, FX.FH, 0, 0, FX.FW, FX.FH);
        // One data URL per frame, so every flame on the edge shares the same texture.
        urls.push(c.toDataURL("image/png"));
      }
      FX.urls = urls;
      if (st.on && st.run) draw();
    };
    img.onerror = function () { FX.loading = false; FX.failed = true; };
    img.src = FLAME_SHEET;
  }
  function bakePuffs() {
    var W = FX.SW, out = [], rnd = seeded(5531);
    for (var v = 0; v < 3; v += 1) {
      var c = document.createElement("canvas");
      c.width = W; c.height = W;
      var g = c.getContext("2d");
      for (var i = 0; i < 9; i += 1) {
        var ang = rnd() * Math.PI * 2, d = rnd() * W * 0.18, r = W * (0.18 + rnd() * 0.16);
        var x = W / 2 + Math.cos(ang) * d, y = W / 2 + Math.sin(ang) * d;
        var gr = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r);
        gr.addColorStop(0, "rgba(104,112,120,0.9)");
        gr.addColorStop(0.5, "rgba(58,66,74,0.72)");
        gr.addColorStop(1, "rgba(30,36,42,0)");
        g.fillStyle = gr;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      out.push(c.toDataURL("image/png"));
    }
    return out;
  }
  function fxEnsure() {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C || FX.flame) return Boolean(FX.flame);
    if (!FX.urls) { loadSheet(); return false; }
    if (!FX.puffUrls) FX.puffUrls = bakePuffs();
    // Smoke first so the flames draw over it.
    FX.smoke = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    FX.flame = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    var rnd = seeded(733), s, f, j;
    FX.sm = [];
    for (j = 0; j < FX.P; j += 1) {
      FX.sm.push({
        ph: j / FX.P, sx: rnd() * 2 - 1, rot: rnd() * Math.PI * 2,
        bb: FX.smoke.add({ id: { _wfFx: "smoke" }, image: FX.puffUrls[j % 3], show: false, sizeInMeters: true, width: 1000, height: 1000,
          rotation: rnd() * Math.PI * 2, disableDepthTestDistance: Number.POSITIVE_INFINITY })
      });
    }
    FX.fl = [];
    for (s = 0; s < FX.S; s += 1) {
      var frames = [];
      for (f = 0; f < FX.N; f += 1) {
        frames.push(FX.flame.add({ id: { _wfFx: "flame" }, image: FX.urls[f], show: false, sizeInMeters: true, width: 1000 * FX.FW / FX.FH, height: 1000,
          verticalOrigin: C.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY }));
      }
      FX.fl.push({ frames: frames, on: -1 });
    }
    // Size is set every frame from the camera (like the tornado funnel), so the
    // fire keeps its real-world size and shrinks as the camera zooms out.
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    return true;
  }
  function fxClear() {
    var v = viewer();
    if (v) {
      if (FX.flame) { try { v.scene.primitives.remove(FX.flame); } catch (e) {} }
      if (FX.smoke) { try { v.scene.primitives.remove(FX.smoke); } catch (e2) {} }
    }
    if (FX.pre) { try { FX.pre(); } catch (e3) {} FX.pre = null; }
    FX.flame = null; FX.smoke = null; FX.fl = []; FX.sm = []; FX.idx = -1; FX.pose = null; FX.px = 0; FX.smokePx = 0;
    requestRender();
  }
  function fxActive() {
    return Boolean(st.on && st.run && !FX.hidden && (st.playing || st.hour > 0));
  }
  // Zoom sizing, the tornado pattern: real-world meters up close, a small pixel floor at
  // city and regional zoom that falls with distance past 100 km and hides at 1,500-2,000 km.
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
  function perimeterAt(at, windDeg, ell, phiDeg) {
    var phi = phiDeg * Math.PI / 180;
    var x = ell.offsetKm + ell.aKm * Math.cos(phi);
    var y = ell.bKm * Math.sin(phi);
    var dist = Math.sqrt(x * x + y * y);
    if (dist < 1e-4) return { lon: at.lon, lat: at.lat };
    return destPoint(at.lon, at.lat, windDeg + Math.atan2(y, x) * 180 / Math.PI, dist);
  }
  function fxLayout() {
    var pose = FX.pose, C = root.Cesium;
    if (!pose || !FX.flame || !C) return;
    var mpp = fxMpp(pose.headPos), camH = fxCamHeight();
    FX.mpp = mpp; FX.camH = camH;
    if (!FX.off) FX.off = new C.Cartesian2(0, 0);
    var headPx = 0, i, j;
    for (i = 0; i < FX.fl.length; i += 1) {
      var site = FX.fl[i], sp = pose.sites[i];
      var b = site.frames[sp.frame];
      if (site.on >= 0 && site.on !== sp.frame) site.frames[site.on].show = false;
      site.on = sp.frame;
      var real = mpp > 0 ? sp.worldH / mpp : 0;
      var px = Math.max(real, fxFloor(26 * sp.k, camH));
      var fade = fxDistFade(px, camH);
      if (i === pose.head) headPx = fade > 0 ? px : 0;
      var drawH = mpp > 0 ? px * mpp : sp.worldH;
      b.show = fade > 0;
      b.position = sp.pos;
      b.width = drawH * FX.FW / FX.FH;
      b.height = drawH;
      // The sheet is cropped so the base of the flames is the bottom edge: it stands on the edge point.
      b.color = C.Color.WHITE.withAlpha(fade * pose.fade);
    }
    var smokePx = 0;
    for (j = 0; j < FX.sm.length; j += 1) {
      var p = FX.sm[j], q = pose.puffs[j], bb = p.bb;
      var realS = mpp > 0 ? q.worldM / mpp : 0;
      var pxS = Math.max(realS, fxFloor(26 * (0.5 + q.u), camH));
      var fadeS = fxDistFade(pxS, camH);
      if (j === 0) smokePx = fadeS > 0 ? pxS : 0;
      var sz = mpp > 0 ? pxS * mpp : q.worldM;
      bb.show = fadeS > 0 && q.alpha > 0.01;
      bb.position = q.pos;
      bb.width = sz;
      bb.height = sz;
      bb.color = new C.Color(q.tint, q.tint * 0.97, q.tint * 0.95, q.alpha * fadeS * pose.fade);
    }
    FX.px = headPx; FX.smokePx = smokePx;
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.flame) fxClear(); return; }
    var C = root.Cesium;
    var run = st.run;
    var at = { lon: run.lon, lat: run.lat };
    if (!fxEnsure()) return;
    var now = performance.now();
    if (st.playing && FX.lastNow) FX.smokeT += Math.min(0.1, (now - FX.lastNow) / 1000) * 0.07;
    FX.lastNow = st.playing ? now : 0;
    var idx = Math.floor((now / 1000) * FX.fps) % FX.N;
    if (!st.playing && FX.idx >= 0) idx = FX.idx;
    FX.idx = idx;
    var ell = ellipseAt(run.rate, st.hour);
    var wind = run.windDeg;
    var fuelK = clamp(0.7 + run.rate.flameFt / 25, 0.7, 1.5);
    // Picture size only: flames scale with the outline so a big fire reads as big.
    var flameM = clamp(800 + ell.bKm * 1000 * 0.9, 800, 12000) * fuelK;
    var sites = [], head = 0, s;
    for (s = 0; s < FX.S; s += 1) {
      var phi = -150 + s * (300 / (FX.S - 1));
      if (Math.abs(phi) < 1e-6) head = s;
      var k = 0.45 + 0.55 * Math.pow((1 + Math.cos(phi * Math.PI / 180)) / 2, 1.5);
      var pt = perimeterAt(at, wind, ell, phi);
      sites.push({ pos: C.Cartesian3.fromDegrees(pt.lon, pt.lat), worldH: flameM * k, k: k, frame: (idx + s * 7) % FX.N });
    }
    var hp = perimeterAt(at, wind, ell, 0);
    var calm = run.windMph < 0.5;
    var L = calm ? 2 : clamp(5 + ell.lengthKm, 5, 90);
    var Hmax = 2500 + 4000 * Math.min(1, ell.areaKm2 / 200);
    var size0 = 1.2 + L * 0.12;
    var puffs = [];
    for (var j = 0; j < FX.sm.length; j += 1) {
      var p = FX.sm[j];
      var u = (p.ph + FX.smokeT) % 1;
      var c = destPoint(hp.lon, hp.lat, wind, u * L);
      var side = destPoint(c.lon, c.lat, wind + 90, p.sx * (ell.bKm * 0.5 + u * L * 0.18));
      var alpha = 0.72 * Math.min(1, u / 0.08) * (u > 0.75 ? (1 - u) / 0.25 : 1);
      puffs.push({ u: u, pos: C.Cartesian3.fromDegrees(side.lon, side.lat, 200 + u * Hmax), worldM: (0.6 + 2.2 * u) * size0 * 1000, alpha: alpha, tint: 0.78 + 0.22 * u });
    }
    FX.pose = { sites: sites, head: head, headPos: sites[head].pos, puffs: puffs, fade: st.hour >= run.hours && !st.playing ? 0.85 : 1 };
    fxLayout();
    requestRender();
  }

  // ------------------------------------------------------------------ fire sound
  var WILDFIRE_SOUND = "/sounds/wildfire-burn.mp3?v=20261211wi2";
  var snd = null;
  function soundSync() {
    if (!snd) return;
    snd.sync(Boolean(st.on && st.run && st.playing && !FX.hidden));
  }
  function liveNote() {
    var run = st.run;
    if (!run) return "";
    var f = timeFrac();
    var ell = ellipseAt(run.rate, st.hour);
    var fuel = fuelById(run.fuel);
    var note = "Hour " + st.hour.toFixed(1) + " of " + run.hours + ". ";
    if (ell.forwardKm > 0.05) {
      note += (ell.circle ? "The edge is " : "The head is ") + ell.forwardKm.toFixed(1) + " km " + (ell.circle ? "out" : "downwind") +
        ", about " + Math.round(ell.acres).toLocaleString("en-US") + " acres (" + ell.areaKm2.toFixed(ell.areaKm2 < 10 ? 1 : 0) + " km²) burned";
    } else note += "The fire is just starting";
    note += f >= 1 ? " (full outline). " : " and is still spreading. ";
    note += fuel.name + ", wind " + run.windMph + " mph toward " + Math.round(run.windDeg) % 360 + "°, " + run.rate.chainsPerHour.toFixed(1) + " chains/hour. ";
    note += run.warned
      ? "Warned: deaths are lower and more people are displaced."
      : "No warning: switch on Warned to see deaths fall and displaced rise.";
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
    if (!v || !C || st.dragHandler) return;
    var h = new C.ScreenSpaceEventHandler(v.scene.canvas);
    h.setInputAction(function (ev) {
      if (!st.on || !origin()) return;
      var hits = [];
      try { hits = v.scene.drillPick(ev.position, 6) || []; } catch (e) { hits = []; }
      var onHandle = hits.some(function (hit) { return hit && hit.id && hit.id._wf === "handle"; });
      if (!onHandle) return;
      st.drag = { moved: false };
      v.scene.screenSpaceCameraController.enableInputs = false;
    }, C.ScreenSpaceEventType.LEFT_DOWN);
    h.setInputAction(function (ev) {
      if (!st.drag) return;
      var at = origin();
      var g = groundAt(ev.endPosition || ev.position);
      if (!at || !g) return;
      st.drag.moved = true;
      leaveHist();
      st.windDeg = bearingOf(at, g);
      if (st.run) st.run.windDeg = st.windDeg;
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
        if (st.run) onGeometry();
      }
    }, C.ScreenSpaceEventType.LEFT_UP);
    st.dragHandler = h;
  }

  function runAtAim() {
    if (!st.aim) return false;
    if (st.popTimer) { clearTimeout(st.popTimer); st.popTimer = 0; }
    var run = {
      lon: st.aim.lon, lat: st.aim.lat, fuel: st.fuel, moisture: st.moisture, slope: st.slope,
      windMph: st.windMph, windDeg: st.windDeg, hours: st.hours, warned: st.warned,
      rate: currentRate(), samples: [], popStatus: "loading"
    };
    st.run = run;
    st.hour = 0;
    st.playing = false;
    FX.hidden = false;
    draw();
    renderHud();
    lookup(run);
    setTimeout(function () { if (st.run === run && st.on) play(); }, 700);
    return true;
  }
  function lookupSoon(run) {
    if (st.popTimer) clearTimeout(st.popTimer);
    st.popTimer = setTimeout(function () {
      st.popTimer = 0;
      if (st.run === run) lookup(run);
    }, 350);
  }
  function piecesFor(run) {
    var out = [];
    STEPS.forEach(function (frac) {
      var ell = ellipseAt(run.rate, run.hours * frac);
      var poly = ring(run.lon, run.lat, run.windDeg, ell);
      if (poly.length < 4) return;
      out.push({ id: "t" + String(frac), frac: frac, ring: poly, areaKm2: ell.areaKm2 });
    });
    return out;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var pieces = piecesFor(run);
    if (!pieces.length || !root.GsaSimCommon) { run.popStatus = "ok"; run.samples = []; renderHud(); return; }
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
      run.samples = pieces.map(function (p) {
        return { frac: p.frac, people: map[p.id] || 0, areaKm2: p.areaKm2 };
      });
      renderHud();
    });
  }
  function retryPop() { if (st.run) { st.run.popStatus = "loading"; lookup(st.run); } }
  function ensureLoop() {
    if (st.raf) return;
    var last = performance.now();
    var tick = function (now) {
      st.raf = 0;
      if (!st.on || !st.run) return;
      if (st.playing) {
        var dt = now - last;
        st.hour = Math.min(st.run.hours, st.hour + (dt / 1000) * st.speed);
        if (st.hour >= st.run.hours) st.playing = false;
        draw();
        renderHud();
      }
      last = now;
      if (st.playing) st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    if (st.hour >= st.run.hours) st.hour = 0;
    st.playing = true;
    FX.hidden = false;
    ensureLoop();
    renderHud();
  }
  function pause() { st.playing = false; renderHud(); }
  function seek(f) {
    if (!st.run) { st.hour = 0; renderHud(); return; }
    st.hour = clamp(f, 0, 1) * st.run.hours;
    draw();
    renderHud();
    if (st.playing) ensureLoop();
  }
  function factRows(run, counts) {
    var C = root.GsaSimCommon;
    var ell = ellipseAt(run.rate, run.hours);
    var fuel = fuelById(run.fuel);
    var rows = C.row("Fuel", fuel.name + " (model " + fuel.model + ")") +
      C.row("Dead moisture", Math.round(run.rate.deadMoisture * 100) + " percent") +
      C.row("Slope", run.slope) +
      C.row("Wind", run.windMph + " mph toward " + Math.round(run.windDeg) + "°") +
      C.row("Spread", run.rate.chainsPerHour.toFixed(1) + " chains/hour") +
      C.row("Flame length", run.rate.flameFt.toFixed(1) + " ft") +
      C.row("Head reach", ell.forwardKm.toFixed(1) + " km") +
      C.row("Length-to-breadth", ell.circle ? "circle" : ell.lb.toFixed(1)) +
      C.row("Area", Math.round(ell.acres).toLocaleString("en-US") + " acres");
    if (run.popStatus === "error") rows += C.row("People, deaths, buildings", "Unavailable");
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
    var note = "<p>" + (st.run.warned ? "A warning is on, so the death range is lower and more people are counted as displaced." : "No warning is on.") + "</p>";
    note += "<p>The outline is a surface fire only. Spotting, crown fire, and fire moving from building to building are not modelled. A long run keeps the same fuel and wind the whole time, which a real fire does not.</p>";
    var counts = liveCounts();
    var top = '<div class="hz-counter">' + root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote() }) + "</div>";
    ui.showCard("Full results", "#e08a3c", top + "<dl class=\"hz-facts\">" + factRows(st.run, counts) + "</dl>" + note);
  }
  function openMethod() {
    if (!ui) return;
    st.hudClosed = true;
    var d = st.data || {};
    var lines = (d.method || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("");
    var src = root.GsaSimCommon.sourcesHtml(d.sources || []);
    ui.showCard("How this estimate works", "#94a3b8", lines + src);
  }
  function loadData() {
    if (st.data) return Promise.resolve(st.data);
    return fetch("/sims/wildfire.json").then(function (r) { return r.json(); }).then(function (d) {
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
      bindDrag();
      loadData();
      renderHud();
    } else {
      st.on = false;
      leaveHist();
      st.playing = false;
      st.run = null;
      st.aim = null;
      clearEnts();
      fxClear();
      if (snd) snd.stop();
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
    return hits.some(function (hit) { return hit && hit.id && hit.id._wf; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    st.aim = g;
    st.run = null;
    st.playing = false;
    st.hour = 0;
    if (ui) { ui.hideCard(); st.hudClosed = false; }
    draw();
    renderHud();
    return true;
  }
  function init(o) { ctx = o || ctx; mount(); }
  function clearAll() { if (st.on) setActive(false); }

  if (root.GsaSimRegistry) {
    root.GsaSimRegistry.register("wildfire", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaWildfireSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: root.GsaWildfireModel,
    setAim: function (lon, lat) { st.aim = { lon: lon, lat: lat }; draw(); renderHud(); },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    state: function () {
      return { on: st.on, hist: st.hist, fuel: st.fuel, moisture: st.moisture, slope: st.slope, windMph: st.windMph, windDeg: st.windDeg,
        hours: st.hours, aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null, run: Boolean(st.run), hour: st.hour, playing: st.playing,
        overlay: HX.ents.length, p: HX.p };
    },
    debug: function () {
      var shown = 0;
      FX.fl.forEach(function (site) { site.frames.forEach(function (b) { if (b.show) shown += 1; }); });
      return { playing: st.playing, hour: st.hour, fx: Boolean(FX.flame), fxFrame: FX.idx, fxHidden: FX.hidden, flamesShown: shown,
        fxPx: Math.round(FX.px || 0), smokePx: Math.round(FX.smokePx || 0), fxCamH: Math.round(FX.camH || 0), fxMeters: Math.round((FX.px || 0) * (FX.mpp || 0)),
        atlas: (function () { try { var t = FX.flame._textureAtlas.texture; return t.width + "x" + t.height; } catch (e) { return ""; } })(),
        soundPlaying: Boolean(snd && snd.playing()), soundMuted: Boolean(snd && snd.muted()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
