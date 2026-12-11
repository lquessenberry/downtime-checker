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
    drag: null, justDragged: 0, data: null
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
    $("wf-wind").addEventListener("input", function (e) { st.windMph = Number(e.target.value); onGeometry(); });
    $("wf-dir").addEventListener("input", function (e) { st.windDeg = Number(e.target.value); onGeometry(); });
    $("wf-hrs").addEventListener("input", function (e) {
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
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); seek(0); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-sim-speed")) || 1; renderHud(); return; }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#wf-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      st.run = null;
      st.playing = false;
      st.hour = 0;
      st.aim = null;
      clearEnts();
      if (ui) ui.hideCard();
      renderHud();
      requestRender();
    });
    $("wf-close").addEventListener("click", function () { st.hudClosed = true; });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; });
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
    var ell = ellipseAt(st.run.rate, st.hour);
    ui.readout.textContent = st.hour.toFixed(1) + " h, about " + Math.round(ell.acres).toLocaleString("en-US") + " acres";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(timeFrac() * 1000));
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(liveCounts(), st.run.popStatus);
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
    if (!at || !C) return;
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
    ui.showCard("Full results", "#e08a3c", "<dl class=\"hz-facts\">" + factRows(st.run, liveCounts()) + "</dl>" + note);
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
      bindDrag();
      loadData();
      renderHud();
    } else {
      st.on = false;
      st.playing = false;
      st.run = null;
      st.aim = null;
      clearEnts();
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
    seek: seek, play: play, pause: pause
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
