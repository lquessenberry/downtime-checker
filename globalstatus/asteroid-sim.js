/* Global Status · ASTEROID / METEOR IMPACT (GsaAsteroidSim)
 *
 * Public-safety illustration. Collins, Melosh and Marcus (2005) for entry,
 * airburst height and crater size. Blast rings reuse the Nuke Simulator's
 * CEX-62.2 / Glasstone and Dolan distances at the same yield. Not a prediction.
 */
(function (root) {
  "use strict";

  var H = 8000;
  var RHO0 = 1;
  var CD = 2;
  var G = 9.81;
  var RHO_T = 2500;
  var FP = 7;
  var J_PER_KT = 4.184e12;
  var SOUND_KM_S = 0.34;
  var EARTH_KM = 6371.0088;
  var GLASS_PSI = 0.5;
  var WIDE_PSI = 0.3;
  var CEX = {
    air: [0.1292768, -0.7227471, 0.0147366, 0.0135239],
    surface: [-0.1307982, -0.6836211, 0.1091296, -0.0167348]
  };
  var PRESETS = [
    { id: "chelyabinsk", name: "Chelyabinsk 2013", sub: "20 m stone, 19 km/s, 18°", diameterM: 20, density: 3000, speedKms: 19, angleDeg: 18 },
    { id: "tunguska", name: "Tunguska 1908", sub: "40 m stone, 15 km/s, 45°", diameterM: 40, density: 3000, speedKms: 15, angleDeg: 45 },
    { id: "meteor", name: "Meteor Crater iron", sub: "40 m iron, 12 km/s, 45°", diameterM: 40, density: 7800, speedKms: 12, angleDeg: 45 },
    { id: "m140", name: "140 m", sub: "Stone, 20 km/s, 45°", diameterM: 140, density: 3000, speedKms: 20, angleDeg: 45 },
    { id: "km1", name: "1 km", sub: "Stone, 20 km/s, 45°", diameterM: 1000, density: 3000, speedKms: 20, angleDeg: 45 }
  ];
  // Injury shares are not in Collins. They are a wide public-safety range.
  // Glass at 0.5 psi breaks many windows. The wider 0.3 psi band is used only
  // when the 0.5 psi isobar stays above the ground.
  var RATES = {
    deathsLoInside20: 1,
    deathsLoShare5: 0.25,
    deathsHiShare1: 0.05,
    injuredLo1: 0.1,
    injuredHi1: 0.4,
    injuredLoGlass: 0.01,
    injuredHiGlass: 0.08,
    injuredLoWide: 0.0004,
    injuredHiWide: 0.0025
  };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }

  function logPoly(x, coeffs) {
    var lx = Math.log(x) / Math.LN10;
    var sum = 0;
    var power = 1;
    var i;
    for (i = 0; i < coeffs.length; i += 1) {
      sum += coeffs[i] * power;
      power *= lx;
    }
    return Math.pow(10, sum);
  }

  function blastKm(kt, psi, air) {
    var ref = kt;
    var scale = 1;
    if (!(kt > 0) || !(psi > 0)) return 0;
    if (kt > 20000) { ref = kt / 1000; scale = 10; }
    else if (kt < 1) { ref = kt * 1000; scale = 0.1; }
    return logPoly(psi, air ? CEX.air : CEX.surface) * Math.pow(ref, 1 / 3) * scale * 1.609344;
  }

  function groundKm(slantKm, altKm) {
    if (!(slantKm > 0)) return 0;
    if (!(altKm > 0)) return slantKm;
    if (slantKm <= altKm) return 0;
    return Math.sqrt(slantKm * slantKm - altKm * altKm);
  }

  function inputs(o) {
    o = o || {};
    return {
      diameterM: clamp(num(o.diameterM, 100), 10, 1000),
      density: [1500, 3000, 7800].indexOf(Number(o.density)) >= 0 ? Number(o.density) : 3000,
      speedKms: clamp(num(o.speedKms, 20), 11, 30),
      angleDeg: clamp(num(o.angleDeg, 45), 15, 90)
    };
  }

  // Collins, Melosh and Marcus 2005, equations 8–12, 15–18 and 21–22 / 27.
  // Crater diameter uses the original impactor diameter and the speed at the
  // surface. The pancake width decides airburst versus surface only.
  function impact(raw) {
    var o = inputs(raw);
    var L0 = o.diameterM;
    var rho = o.density;
    var vi = o.speedKms * 1000;
    var theta = o.angleDeg * Math.PI / 180;
    var s = Math.sin(theta);
    var Yi = Math.pow(10, 2.107 + 0.0624 * Math.sqrt(rho));
    var If = 4.07 * CD * H * Yi / (rho * L0 * vi * vi * s);
    var mass = Math.PI / 6 * rho * L0 * L0 * L0;
    var energyJ = 0.5 * mass * vi * vi;
    var out = {
      diameterM: L0, density: rho, speedKms: o.speedKms, angleDeg: o.angleDeg,
      strengthPa: Yi, iFactor: If, massKg: mass, energyJ: energyJ, energyKt: energyJ / J_PER_KT,
      mode: "surface", breakupM: 0, burstM: 0, surfaceMps: vi, craterM: 0, transientM: 0,
      magnitude: 0.67 * (Math.log(energyJ) / Math.LN10) - 5.87
    };
    function crater(v) {
      var Dtc = 1.161 * Math.pow(rho / RHO_T, 1 / 3) * Math.pow(L0, 0.78) * Math.pow(v, 0.44) * Math.pow(G, -0.22) * Math.pow(s, 1 / 3);
      var km = Dtc / 1000;
      var finalKm = km > 2.56 ? 1.17 * Math.pow(km, 1.13) / Math.pow(3.2, 0.13) : 1.25 * km;
      out.transientM = Dtc;
      out.craterM = finalKm * 1000;
      out.surfaceMps = v;
    }
    if (!(If < 1)) {
      var vSurf = vi * Math.exp(-3 * RHO0 * CD * H / (4 * rho * L0 * s));
      var vTerm = Math.sqrt(4 * rho * L0 * G / (3 * CD * RHO0));
      crater(Math.max(vSurf, vTerm));
      return out;
    }
    var zStar = -H * (Math.log(Yi / (RHO0 * vi * vi)) + 1.308 - 0.314 * If - 1.303 * Math.sqrt(Math.max(0, 1 - If)));
    out.breakupM = zStar;
    if (!(zStar > 0)) { crater(vi); return out; }
    var rhoStar = RHO0 * Math.exp(-zStar / H);
    var vStar = vi * Math.exp(-3 * rhoStar * CD * H / (4 * rho * L0 * s));
    var len = L0 * s * Math.sqrt(rho / (CD * rhoStar));
    function diam(z) {
      var f = Math.exp((zStar - z) / (2 * H)) - 1;
      return L0 * Math.sqrt(1 + Math.pow(2 * H / len, 2) * f * f);
    }
    var zb = zStar - 2 * H * Math.log(1 + (len / (2 * H)) * Math.sqrt(FP * FP - 1));
    function vAt(z) {
      var n = 240;
      var z1 = Math.max(z, 0);
      var acc = 0;
      var prev = 1 / diam(zStar);
      var i;
      for (i = 1; i <= n; i += 1) {
        var zz = zStar + (z1 - zStar) * i / n;
        var y = Math.exp((zStar - zz) / H) / diam(zz);
        acc += (prev + y) / 2 * ((zStar - z1) / n);
        prev = y;
      }
      return vStar * Math.exp(-(3 * CD * rhoStar) / (4 * rho * s) * acc);
    }
    if (zb > 0) {
      out.mode = "airburst";
      out.burstM = zb;
      out.surfaceMps = vAt(zb);
      out.craterM = 0;
      out.transientM = 0;
      return out;
    }
    crater(Math.max(vAt(0), Math.sqrt(4 * rho * L0 * G / (3 * CD * RHO0))));
    out.burstM = 0;
    return out;
  }

  function rings(hit) {
    var air = hit.mode === "airburst";
    var altKm = air ? hit.burstM / 1000 : 0;
    var kt = hit.energyKt;
    function one(psi) {
      var slant = blastKm(kt, psi, air);
      return { psi: psi, slantKm: slant, groundKm: groundKm(slant, altKm) };
    }
    var glass = one(GLASS_PSI);
    var wide = false;
    if (!(glass.groundKm > 0)) {
      var alt = one(WIDE_PSI);
      if (alt.groundKm > 0) { glass = alt; wide = true; }
    }
    return {
      airburst: air,
      altitudeKm: altKm,
      psi20: one(20),
      psi5: one(5),
      psi1: one(1),
      glass: glass,
      glassWide: wide
    };
  }

  function annulus(outer, inner) { return Math.max(0, (outer > 0 ? outer : 0) - (inner > 0 ? inner : 0)); }

  // people are cumulative counts inside each full ring. frac is the share of
  // each ring's area reached at this moment (0–1), keyed by ring id.
  function toll(people, frac, wide) {
    people = people || {};
    frac = frac || {};
    function seen(key) { return (people[key] > 0 ? people[key] : 0) * (frac[key] == null ? 1 : frac[key]); }
    var p20 = seen("psi20");
    var p5 = seen("psi5");
    var p1 = seen("psi1");
    var pG = seen("glass");
    var a20 = annulus(p20, 0);
    var a5 = annulus(p5, p20);
    var a1 = annulus(p1, p5);
    var aG = annulus(pG, p1);
    var deathsLo = a20 * RATES.deathsLoInside20 + a5 * RATES.deathsLoShare5;
    var deathsLikely = a20 + a5;
    var deathsHi = deathsLikely + a1 * RATES.deathsHiShare1;
    var gLo = wide ? RATES.injuredLoWide : RATES.injuredLoGlass;
    var gHi = wide ? RATES.injuredHiWide : RATES.injuredHiGlass;
    var prop = root.GsaSimCommon;
    var buildings = prop ? prop.damage({ psi20: p20, psi5: p5, psi1: p1 }) : null;
    var glassB = prop ? prop.damage(aG, prop.property.light) : null;
    function add(b) {
      if (!buildings || !b) return;
      buildings.destroyedLo += b.destroyedLo;
      buildings.destroyedHi += b.destroyedHi;
      buildings.damagedLo += b.damagedLo;
      buildings.damagedHi += b.damagedHi;
      buildings.usdLo += b.usdLo;
      buildings.usdHi += b.usdHi;
    }
    add(glassB);
    return {
      people: Math.max(p20, p5, p1, pG),
      deathsLo: deathsLo,
      deathsLikely: deathsLikely,
      deathsHi: deathsHi,
      injuredLo: a1 * RATES.injuredLo1 + aG * gLo,
      injuredHi: a1 * RATES.injuredHi1 + aG * gHi,
      displacedLo: a20,
      displacedHi: deathsLikely + 0.5 * a1,
      destroyedLo: buildings ? buildings.destroyedLo : 0,
      destroyedHi: buildings ? buildings.destroyedHi : 0,
      damagedLo: buildings ? buildings.damagedLo : 0,
      damagedHi: buildings ? buildings.damagedHi : 0,
      usdLo: buildings ? buildings.usdLo : 0,
      usdHi: buildings ? buildings.usdHi : 0,
      dollarsYear: buildings ? buildings.dollarsYear : "2025"
    };
  }

  function areaFrac(fullKm, shownKm) {
    if (!(fullKm > 0)) return 0;
    var f = Math.min(1, Math.max(0, shownKm / fullKm));
    return f * f;
  }

  function shownKm(fullKm, seconds) {
    if (!(fullKm > 0)) return 0;
    return Math.min(fullKm, SOUND_KM_S * Math.max(0, seconds));
  }

  function outerKm(rg) {
    return Math.max(rg.psi20.groundKm, rg.psi5.groundKm, rg.psi1.groundKm, rg.glass.groundKm, 0);
  }

  function durationSec(rg) {
    var km = outerKm(rg);
    if (!(km > 0)) km = Math.max(rg.glass.slantKm, rg.psi1.slantKm, 1);
    return Math.max(8, km / SOUND_KM_S);
  }

  function dest(lon, lat, bearingDeg, km) {
    var d = km / EARTH_KM;
    var br = bearingDeg * Math.PI / 180;
    var la1 = lat * Math.PI / 180;
    var lo1 = lon * Math.PI / 180;
    var la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
    var lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    return { lon: lo2 * 180 / Math.PI, lat: la2 * 180 / Math.PI };
  }

  function bearing(a, b) {
    var la1 = a.lat * Math.PI / 180;
    var la2 = b.lat * Math.PI / 180;
    var dlo = (b.lon - a.lon) * Math.PI / 180;
    var x = Math.atan2(Math.sin(dlo) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dlo));
    return (x * 180 / Math.PI + 360) % 360;
  }

  function circle(lon, lat, km) {
    var ring = [];
    var i;
    for (i = 0; i <= 48; i += 1) ring.push(dest(lon, lat, i * 7.5, km));
    var flat = [];
    for (i = 0; i < ring.length; i += 1) flat.push([ring[i].lon, ring[i].lat]);
    return flat;
  }

  root.GsaAsteroidModel = {
    presets: PRESETS,
    rates: RATES,
    inputs: inputs,
    impact: impact,
    rings: rings,
    toll: toll,
    shownKm: shownKm,
    areaFrac: areaFrac,
    durationSec: durationSec,
    outerKm: outerKm,
    blastKm: blastKm,
    groundKm: groundKm
  };
  root.GsaAsteroidSim = { model: root.GsaAsteroidModel };

  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, preset: "m140", diameterM: 140, density: 3000, speedKms: 20, angleDeg: 45,
    heading: 270, aim: null, ocean: null, run: null, t: 0, playing: false, speed: 1, popSeq: 0,
    drag: null, justDragged: 0, data: null, src: null, d: 0,
    hist: "custom", histDrop: null, histSeq: 0
  };
  var ctx = null;
  var ui = null;
  var drop = null;

  function $(id) { return document.getElementById(id); }
  function viewer() {
    if (ctx && ctx.viewer) return ctx.viewer();
    return root.GsaInfra && root.GsaInfra.viewer ? root.GsaInfra.viewer() : null;
  }
  function icon() {
    return '<svg class="layer-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="16" cy="12" r="4.1"/><path d="M10.2 7.4 6.6 5.2M9.4 12H4.4M10.2 16.6 6.6 18.8" stroke-linecap="round"/></svg>';
  }
  function requestRender() {
    var v = viewer();
    if (v && v.scene) v.scene.requestRender();
  }
  function ensureSource() {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C) return null;
    if (st.src) return st.src;
    st.src = v.entities;
    return st.src;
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

  // ------------------------------------------------------------------ falling asteroid and impact pictures
  // Will's Falling Asteroid picture rides the approach line down to the strike point, then his Impact
  // Explosion picture plays at ground zero and holds its glowing plume for the whole run, the way the
  // nuke cloud stays up with the rings. Transparent sprite sheets flipped on one BillboardCollection
  // (the tornado, volcano, wildfire, hurricane, flood and dam break way). Pictures only: the energy,
  // crater, rings and counts are not changed by them.
  var FALL_SHEET = "/images/asteroid-fall.webp?v=20261211ai2";
  var BLAST_SHEET = "/images/asteroid-impact.webp?v=20261211ai2";
  // The sound already has its entry roar; its boom lands 3.65 s in, so the descent lasts that long.
  var IMPACT_SOUND = "/sounds/asteroid-impact.mp3?v=20261209ai1";
  var DESCENT_SEC = 3.65;
  var SOUND_KEY = "gsa-asteroid-sound";
  var snd = null;
  var FX = {
    coll: null, pre: null, timer: 0, hidden: false, built: null,
    fall: { src: FALL_SHEET, FW: 145, FH: 280, N: 31, urls: null, loading: false, failed: false, frames: [], on: -1 },
    blast: { src: BLAST_SHEET, FW: 298, FH: 168, N: 37, urls: null, loading: false, failed: false, frames: [], on: -1 },
    fps: 10, HOLD_FROM: 18, fallPx: 0, blastPx: 0, camH: 0, fallOn: false, blastOn: false, rot: 0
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
    return Boolean(st.on && st.run && !FX.hidden && (st.playing || st.d > 0 || st.t > 0));
  }
  function fxEnsure() {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return false;
    if (FX.coll) return true;
    loadSheet(FX.fall); loadSheet(FX.blast);
    if (!FX.fall.urls || !FX.blast.urls) return false;
    FX.coll = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    // The held plume keeps moving while it is up, even with the clock paused.
    if (!FX.timer) FX.timer = setInterval(requestRender, Math.round(1000 / FX.fps));
    return true;
  }
  function fxFrames(sh, kind, origin) {
    var C = root.Cesium, frames = [];
    for (var f = 0; f < sh.N; f += 1) {
      frames.push(FX.coll.add({ id: { _asFx: kind }, image: sh.urls[f], show: false, sizeInMeters: true,
        position: C.Cartesian3.fromDegrees(st.run.lon, st.run.lat, 0),
        width: 1000 * sh.FW / sh.FH, height: 1000, verticalOrigin: origin,
        disableDepthTestDistance: Number.POSITIVE_INFINITY }));
    }
    sh.frames = frames; sh.on = -1;
  }
  function fxBuild() {
    var C = root.Cesium;
    FX.coll.removeAll();
    fxFrames(FX.fall, "fall", C.VerticalOrigin.CENTER);
    fxFrames(FX.blast, "blast", C.VerticalOrigin.BOTTOM);
    FX.built = st.run;
  }
  function fxClear() {
    var v = viewer();
    if (v && FX.coll) { try { v.scene.primitives.remove(FX.coll); } catch (e) {} }
    if (FX.pre) { try { FX.pre(); } catch (e2) {} FX.pre = null; }
    if (FX.timer) { clearInterval(FX.timer); FX.timer = 0; }
    FX.coll = null; FX.built = null; FX.fall.frames = []; FX.blast.frames = [];
    FX.fallPx = 0; FX.blastPx = 0; FX.fallOn = false; FX.blastOn = false;
    requestRender();
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.coll) fxClear(); return; }
    if (!fxEnsure()) return;
    if (FX.built !== st.run) fxBuild();
    requestRender();
  }
  // Display sizes only. The blast picture spans about the 20 psi ground ring (or the crater, or half
  // the 5 psi ring for a high burst); the falling rock is drawn larger than life so it can be seen.
  function blastWidthM(run) {
    var rg = run.rings;
    var craterKm = !run.ocean && run.hit.craterM > 0 ? run.hit.craterM / 1000 : 0;
    var km = Math.max(rg.psi20.groundKm, rg.psi5.groundKm * 0.5, craterKm * 1.5, 0.8);
    return 2 * km * 1000;
  }
  function blastHeightM(run) { return blastWidthM(run) * FX.blast.FH / FX.blast.FW; }
  function fallHeightM(run) { return Math.max(4000, blastHeightM(run) * 0.7); }
  // The approach: from the handle side, down the entry angle, to the impact point.
  function approach(run) {
    var tan = Math.tan(clamp(run.hit.angleDeg, 15, 89.5) * Math.PI / 180);
    var lineKm = Math.max(30, outerKm(run.rings) * 0.85);
    var altKm = clamp(lineKm * tan, 8, 45);
    return { altKm: altKm, horKm: altKm / tan };
  }
  function fallAt(run, u) {
    var ap = approach(run);
    var p = dest(run.lon, run.lat, run.heading, ap.horKm * (1 - u));
    return { lon: p.lon, lat: p.lat, h: ap.altKm * 1000 * (1 - u) };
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
  function fxSize(b, sh, pos, worldH, minPx, camH) {
    var mpp = fxMpp(pos);
    var real = mpp > 0 ? worldH / mpp : 0;
    var px = Math.max(real, fxFloor(minPx, camH));
    // Billboard sizes are packed into 16 bits, so the billboard stays 1 km tall and scale carries the size.
    b.width = 1000 * sh.FW / sh.FH;
    b.height = 1000;
    b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;
    return px;
  }
  function showFrame(sh, fr) {
    if (sh.on >= 0 && sh.on !== fr && sh.frames[sh.on]) sh.frames[sh.on].show = false;
    sh.on = fr;
    return sh.frames[fr];
  }
  function hideSheet(sh) {
    if (sh.on >= 0 && sh.frames[sh.on]) sh.frames[sh.on].show = false;
    sh.on = -1;
  }
  // The blast plays once from the strike, then rocks back and forth over its glowing plume frames
  // until Reset, Clear, Close or another simulator.
  function blastFrame(sh, sec, now) {
    var n = Math.floor(sec * FX.fps);
    if (n < sh.N) return Math.max(0, n);
    var a = Math.min(FX.HOLD_FROM, sh.N - 2), span = sh.N - 1 - a;
    var k = Math.floor((now / 1000) * FX.fps * 0.6) % (2 * span);
    return k <= span ? sh.N - 1 - k : a + (k - span);
  }
  function fxLayout() {
    var C = root.Cesium, v = viewer(), run = st.run;
    if (!FX.coll || !C || !v || !run || FX.built !== run) return;
    var camH = fxCamHeight();
    FX.camH = camH;
    var now = performance.now();
    FX.fallOn = false; FX.blastOn = false; FX.fallPx = 0; FX.blastPx = 0;
    if (st.d < 1) {
      hideSheet(FX.blast);
      var u = clamp(st.d, 0, 1);
      var at = fallAt(run, u);
      var pos = C.Cartesian3.fromDegrees(at.lon, at.lat, at.h);
      var fr = Math.min(FX.fall.N - 1, Math.floor(u * FX.fall.N));
      var b = showFrame(FX.fall, fr);
      b.position = pos;
      var px = fxSize(b, FX.fall, pos, fallHeightM(run), 46, camH);
      // Turn the picture so its fiery tail trails behind the rock on screen.
      try {
        var p0 = C.SceneTransforms.worldToWindowCoordinates(v.scene, pos);
        var p1 = C.SceneTransforms.worldToWindowCoordinates(v.scene, C.Cartesian3.fromDegrees(run.lon, run.lat, 0));
        if (p0 && p1 && Math.hypot(p1.x - p0.x, p1.y - p0.y) > 3) FX.rot = Math.atan2(p1.x - p0.x, p1.y - p0.y);
      } catch (e) {}
      b.rotation = FX.rot;
      var fade = fxDistFade(px, camH) * clamp(u / 0.08 + 0.15, 0, 1);
      b.color = C.Color.WHITE.withAlpha(fade);
      b.show = fade > 0;
      FX.fallOn = b.show; FX.fallPx = b.show ? px : 0;
      return;
    }
    hideSheet(FX.fall);
    var gz = C.Cartesian3.fromDegrees(run.lon, run.lat, 0);
    var bb = showFrame(FX.blast, blastFrame(FX.blast, st.t * run.duration, now));
    bb.position = gz;
    var bpx = fxSize(bb, FX.blast, gz, blastHeightM(run), 40, camH);
    var bfade = fxDistFade(bpx, camH);
    // Ground strike with the crater picture: once the explosion has played through, the held plume fades out
    // over PLUME_FADE_SEC, leaving Will's crater picture on the map (GS-150). Airbursts and ocean strikes keep
    // the held plume as before.
    if (st.crater && st.crater.run === run) bfade *= plumeKeep(run);
    bb.color = C.Color.WHITE.withAlpha(bfade);
    bb.show = bfade > 0;
    FX.blastOn = bb.show; FX.blastPx = bb.show ? bpx : 0;
  }
  // ------------------------------------------------------------------ persistent crater picture
  // Will's top-down crater picture (transparent WebP, ejecta rays fading to the ground) is draped on the map
  // at ground zero once the rock has struck and fades up while the blast plays, then stays until Clear,
  // a new strike, Reset or closing the simulator. Its inner rim is about CRATER_RIM of the picture width,
  // so the picture is scaled until that rim lands on the simulated crater rim (ejecta reach about 1.9x
  // the rim radius). Ground strikes only: airbursts and ocean strikes have craterM 0 and draw nothing.
  // Display only; the crater size, rings and counts are not changed by it.
  var CRATER_IMG = "/images/asteroid-crater.webp?v=20261212ac1";
  var CRATER_RIM = 0.5375;
  var CRATER_FADE_FROM = 1.0, CRATER_FADE_SEC = 2.7;
  // A real ground impact into a shallow sea (Chicxulub, Chesapeake Bay) sits on the land mask's ocean side,
  // where the rings-only ocean rule zeroes the simulated crater. Its picture is still drawn, at the crater
  // size the simulator worked out before that rule, because the real event did leave a crater.
  function craterSeaGround(run) {
    var h = run && run.histId ? histById(run.histId) : null;
    return Boolean(h && /^Ground impact/i.test(h.kind || "") && run.craterRawM > 0 && run.hit.mode !== "airburst");
  }
  function craterSizeM(run) {
    if (!run || !run.hit) return 0;
    if (!run.ocean) return run.hit.craterM > 0 ? run.hit.craterM : 0;
    return craterSeaGround(run) ? run.craterRawM : 0;
  }
  function craterWanted(run) {
    return Boolean(run && st.d >= 1 && craterSizeM(run) > 0);
  }
  function craterAlpha() {
    if (!st.run) return 0;
    return clamp((st.t * st.run.duration - CRATER_FADE_FROM) / CRATER_FADE_SEC, 0, 1);
  }
  var PLUME_FADE_SEC = 2.0;
  function plumeKeep(run) {
    var played = FX.blast.N / FX.fps;
    return 1 - clamp((st.t * run.duration - played) / PLUME_FADE_SEC, 0, 1);
  }
  function craterClear() {
    var v = viewer();
    if (st.crater && v) { try { v.entities.remove(st.crater.ent); } catch (e) {} }
    st.crater = null;
  }
  function craterSync(run) {
    var C = root.Cesium, v = viewer();
    if (!craterWanted(run) || !C || !v) { if (st.crater) { craterClear(); requestRender(); } return; }
    var sizeM = craterSizeM(run);
    if (st.crater && st.crater.run === run && st.crater.craterM === sizeM) return;
    craterClear();
    var half = sizeM / 2 / CRATER_RIM;
    var ent = v.entities.add({
      position: C.Cartesian3.fromDegrees(run.lon, run.lat),
      ellipse: {
        semiMajorAxis: half, semiMinorAxis: half, zIndex: 2,
        material: new C.ImageMaterialProperty({
          image: CRATER_IMG, transparent: true,
          color: new C.CallbackProperty(function () { return C.Color.WHITE.withAlpha(craterAlpha()); }, false)
        })
      }
    });
    st.crater = { run: run, craterM: sizeM, ent: ent };
    requestRender();
  }

  // ------------------------------------------------------------------ sound (shared Sound on / Sound off chip)
  function audioSec() { return st.run ? clamp(st.d, 0, 1) * DESCENT_SEC + st.t * st.run.duration : 0; }
  function soundOn() { return Boolean(st.on && st.run && st.playing && !FX.hidden); }
  function soundSync() {
    if (!snd) return;
    var a = snd.audio();
    var limit = a && a.duration && isFinite(a.duration) ? a.duration : 10.1;
    var sec = audioSec();
    if (!soundOn() || sec >= limit - 0.05) { snd.pause(); return; }
    if (!snd.start()) return;
    a = snd.audio();
    if (!a) return;
    try {
      a.playbackRate = st.speed || 1;
      if (Math.abs((a.currentTime || 0) - sec) > 0.35) a.currentTime = Math.max(0, sec);
    } catch (err) {}
  }

  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "as",
      title: "Asteroid Simulator",
      icon: icon(),
      lede: "Pick a size and click the impact point. Rings are the blast wave. This is an illustration for public-safety education, not a prediction.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.hud.id = "as-hud";
    var box = ui.inputs;
    box.innerHTML =
      '<p class="tn-label as-label">Historical impacts</p>' +
      '<div id="as-histpick" class="tn-hist-drop as-hist-drop"></div>' +
      '<div class="tn-hist as-hist" id="as-hist" hidden aria-live="polite"></div>' +
      '<p class="tn-label as-label">Size presets</p>' +
      '<div id="as-drop"></div>' +
      '<label class="tn-range"><span>Diameter <strong id="as-dia-v"></strong></span><input type="range" id="as-dia" min="10" max="1000" step="1" value="140" aria-label="Diameter in meters"></label>' +
      '<div class="hz-seq" role="group" aria-label="Density"><button type="button" class="hz-seg" data-as-rho="1500">1,500</button><button type="button" class="hz-seg" data-as-rho="3000">3,000</button><button type="button" class="hz-seg" data-as-rho="7800">7,800</button></div>' +
      '<label class="tn-range"><span>Speed <strong id="as-spd-v"></strong></span><input type="range" id="as-spd" min="11" max="30" step="1" value="20" aria-label="Speed in kilometers per second"></label>' +
      '<label class="tn-range"><span>Angle <strong id="as-ang-v"></strong></span><input type="range" id="as-ang" min="15" max="90" step="1" value="45" aria-label="Entry angle in degrees from the horizon"></label>' +
      '<p class="hz-place" id="as-hdg"></p>';
    if (root.GsaSimUI) {
      drop = root.GsaSimUI.dropdown({
        prefix: "as-pre", host: $("as-drop"), placeholder: "Preset", label: "Impact preset",
        onChoose: function (id) { leaveHist(); applyPreset(id); }
      });
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "as-hist", host: $("as-histpick"), placeholder: "Historical impacts", label: "Historical impacts",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("as-dia").addEventListener("input", function (e) { leaveHist(); st.preset = "custom"; st.diameterM = Number(e.target.value); renderHud(); });
    $("as-spd").addEventListener("input", function (e) { leaveHist(); st.preset = "custom"; st.speedKms = Number(e.target.value); renderHud(); });
    $("as-ang").addEventListener("input", function (e) { leaveHist(); st.preset = "custom"; st.angleDeg = Number(e.target.value); renderHud(); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-as-rho]");
      if (!b) return;
      leaveHist();
      st.preset = "custom";
      st.density = Number(b.getAttribute("data-as-rho"));
      renderHud();
    });
    ui.go.addEventListener("click", runAtAim);
    // Phones: fold the panel away on Run so the run is in view (the run keeps playing).
    root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); st.d = 0; seek(0, true); if (snd) snd.stop(); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) {
        st.speed = Number(sp.getAttribute("data-sim-speed")) || 1;
        soundSync();
        renderHud();
        return;
      }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#as-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      leaveHist();
      st.run = null;
      st.playing = false;
      st.t = 0;
      st.aim = null;
      st.ocean = null;
      st.d = 0;
      if (snd) snd.stop();
      clearEnts();
      craterClear();
      fxClear();
      if (ui) ui.hideCard();
      renderHud();
      requestRender();
    });
    // Closing the panel pauses the run, stops the sound and lifts the pictures.
    $("as-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      fxClear();
      soundSync();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; fxUpdate(); renderHud(); });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "as-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    snd = ui.sound({ id: "as", src: IMPACT_SOUND, label: "Impact sound", storageKey: SOUND_KEY, buttonId: "as-sound", volume: 0.9, loop: false, isPlaying: soundOn });
    paintPreset();
    return ui;
  }

  function applyPreset(id) {
    var p = PRESETS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    st.preset = p.id;
    st.diameterM = p.diameterM;
    st.density = p.density;
    st.speedKms = p.speedKms;
    st.angleDeg = p.angleDeg;
    renderHud();
  }
  function paintPreset() {
    if (!drop) return;
    // The real events (Chelyabinsk, Tunguska, Meteor Crater) live in the Historical impacts picker;
    // this one keeps the plain size presets so the two never show the same event.
    var sizes = PRESETS.filter(function (p) { return !HIST_DUP[p.id]; });
    var cur = sizes.filter(function (p) { return p.id === st.preset; })[0];
    if (st.preSig === st.preset) return;
    st.preSig = st.preset;
    drop.render({
      items: sizes.map(function (p) { return { id: p.id, name: p.name, sub: p.sub }; }),
      selected: st.preset,
      label: cur ? { name: cur.name, sub: cur.sub } : { name: "Custom", sub: "Sliders" }
    });
  }
  function currentHit() { return impact({ diameterM: st.diameterM, density: st.density, speedKms: st.speedKms, angleDeg: st.angleDeg }); }

  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("asteroid", st.on);
    var counts = document.querySelectorAll('[data-sim-count="asteroid"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "10 m–1 km";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    if ($("as-dia")) $("as-dia").value = String(st.diameterM);
    if ($("as-spd")) $("as-spd").value = String(st.speedKms);
    if ($("as-ang")) $("as-ang").value = String(st.angleDeg);
    if ($("as-dia-v")) $("as-dia-v").textContent = st.diameterM >= 1000 ? "1 km" : st.diameterM + " m";
    if ($("as-spd-v")) $("as-spd-v").textContent = st.speedKms + " km/s";
    if ($("as-ang-v")) $("as-ang-v").textContent = st.angleDeg + "°";
    boxPressed();
    paintPreset();
    paintHist();
    var place = "Click the globe to set the impact point. Drag the handle to set the approach line. The line is drawing only.";
    if (st.aim) {
      var where = root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      place = "Location: " + where + ". Heading " + Math.round(st.heading) + "°. Drag the handle to turn the approach line.";
      if (st.ocean === true) place += " Ocean: blast rings only. A tsunami is not modelled.";
      if (st.ocean == null && st.run && st.run.oceanUnknown) place += " Land or ocean was not confirmed, so no crater is drawn.";
    }
    ui.place.textContent = place;
    if ($("as-hdg")) $("as-hdg").textContent = "Approach line " + Math.round(st.heading) + "° (drawing only).";
    ui.go.disabled = !st.aim;
    ui.results.disabled = !st.run;
    ui.clear.disabled = !st.run && !st.aim;
    var speeds = ui.hud.querySelectorAll("[data-sim-speed]");
    for (var i = 0; i < speeds.length; i += 1) speeds[i].setAttribute("aria-pressed", Number(speeds[i].getAttribute("data-sim-speed")) === st.speed ? "true" : "false");
    ui.play.textContent = st.playing ? "Pause" : "Play";
    ui.play.setAttribute("aria-pressed", st.playing ? "true" : "false");
    paintReadout();
  }
  function boxPressed() {
    var nodes = ui.inputs.querySelectorAll("[data-as-rho]");
    for (var i = 0; i < nodes.length; i += 1) {
      var on = Number(nodes[i].getAttribute("data-as-rho")) === st.density;
      nodes[i].classList.toggle("on", on);
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function paintReadout() {
    if (!ui) return;
    if (!st.run) {
      ui.readout.textContent = "Run the simulation to start the clock.";
      ui.counter.innerHTML = "";
      ui.scrub.value = "0";
      return;
    }
    var sec = st.t * st.run.duration;
    ui.readout.textContent = st.d < 1
      ? "Entering the atmosphere · " + Math.max(0, (1 - st.d) * DESCENT_SEC).toFixed(1) + " s to impact"
      : Math.round(sec) + " s after impact · " + Math.round(st.t * 100) + "% of the blast";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(st.t * 1000));
    var counts = liveCounts();
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote() });
  }
  function liveNote() {
    var run = st.run;
    if (!run) return "";
    if (st.d < 1) return "Incoming at " + run.hit.speedKms + " km/s, " + run.hit.angleDeg + "° entry. Impact in " + Math.max(0, (1 - st.d) * DESCENT_SEC).toFixed(1) + " s.";
    var sec = st.t * run.duration;
    var full = outerKm(run.rings);
    var front = shownKm(full, sec);
    var kind = run.hit.mode === "airburst" ? "Airburst at " + (run.hit.burstM / 1000).toFixed(1) + " km" : "Surface impact";
    return kind + ". " + Math.round(sec) + " s after impact. Blast front " + front.toFixed(1) + " of " + full.toFixed(1) + " km.";
  }
  function liveCounts() {
    var run = st.run;
    if (!run) return {};
    var sec = st.t * run.duration;
    var frac = {
      psi20: areaFrac(run.rings.psi20.groundKm, shownKm(run.rings.psi20.groundKm, sec)),
      psi5: areaFrac(run.rings.psi5.groundKm, shownKm(run.rings.psi5.groundKm, sec)),
      psi1: areaFrac(run.rings.psi1.groundKm, shownKm(run.rings.psi1.groundKm, sec)),
      glass: areaFrac(run.rings.glass.groundKm, shownKm(run.rings.glass.groundKm, sec))
    };
    return toll(run.people, frac, run.rings.glassWide);
  }

  function color(hex, a) {
    var C = root.Cesium;
    return C.Color.fromCssColorString(hex).withAlpha(a == null ? 1 : a);
  }
  function positions(lon, lat, km) {
    var C = root.Cesium;
    if (!(km > 0)) return [];
    return circle(lon, lat, km).map(function (p) { return C.Cartesian3.fromDegrees(p[0], p[1]); });
  }
  function drawAim() {
    clearEnts();
    if (!st.aim || !root.Cesium) return;
    var C = root.Cesium;
    var km = Math.max(30, outerKm(rings(currentHit())) * 0.85);
    var tip = dest(st.aim.lon, st.aim.lat, st.heading, km);
    addEnt({
      polyline: { positions: C.Cartesian3.fromDegreesArray([tip.lon, tip.lat, st.aim.lon, st.aim.lat]), width: 2, material: color("#d7e6ea", 0.9) }
    });
    addEnt({
      position: C.Cartesian3.fromDegrees(st.aim.lon, st.aim.lat),
      point: { pixelSize: 10, color: color("#0b1218", 0.7), outlineColor: color("#f5d76e", 1), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    var handle = addEnt({
      position: C.Cartesian3.fromDegrees(tip.lon, tip.lat),
      point: { pixelSize: 14, color: color("#f5d76e", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    if (handle) handle._as = "handle";
    requestRender();
  }
  function drawRun() {
    clearEnts();
    var run = st.run;
    var C = root.Cesium;
    if (!run || !C) return;
    var sec = st.t * run.duration;
    var bands = [
      ["psi20", "#e10600"],
      ["psi5", "#c5cdd4"],
      ["psi1", "#9aa6b2"],
      ["glass", "#8fb4d9"]
    ];
    if (st.d >= 1 && !run.ocean && run.hit.craterM > 0) {
      addEnt({
        polygon: {
          hierarchy: new C.PolygonHierarchy(positions(run.lon, run.lat, run.hit.craterM / 2000)),
          zIndex: 1,
          material: color("#1c2430", 0.72),
          outline: true,
          outlineColor: color("#d7e6ea", 0.8)
        }
      });
    }
    bands.forEach(function (b) {
      var full = run.rings[b[0]].groundKm;
      var km = shownKm(full, sec);
      if (!(km > 0.05)) return;
      addEnt({
        polyline: { positions: positions(run.lon, run.lat, km), width: 2, material: color(b[1], 0.95) }
      });
    });
    var flash = st.d >= 1 ? Math.max(0, 1 - sec / 3) : 0;
    if (flash > 0) {
      addEnt({
        position: C.Cartesian3.fromDegrees(run.lon, run.lat),
        point: { pixelSize: 18 + flash * 28, color: color("#fff4cc", 0.15 + flash * 0.3), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
    }
    craterSync(run);
    fxUpdate();
    requestRender();
  }

  // ------------------------------------------------------------------ historical impacts
  // Real impacts from asteroid-history.js. Picking one flies to the real site, loads the closest
  // diameter, density, speed and angle (clamped to the sliders; the real size is in the card),
  // and plays the strike there with the existing falling rock, impact picture, rings and sound.
  // A dashed green circle marks the real crater or footprint for reference. The entry, airburst,
  // crater, blast and casualty math are unchanged.
  var HX = { ents: [] };
  var HIST_DUP = { chelyabinsk: 1, tunguska: 1, meteor: 1 };
  function histList() { return root.GsaAsteroidHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hxAdd(o) { var v = viewer(); if (!v) return null; var e = v.entities.add(o); HX.ents.push(e); return e; }
  function hxClear() {
    var v = viewer();
    if (v) HX.ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    HX.ents = [];
    requestRender();
  }
  function hxLabel(lon, lat, text) {
    var C = root.Cesium;
    hxAdd({ position: C.Cartesian3.fromDegrees(lon, lat), label: { text: text, font: "12px 'IBM Plex Mono', monospace",
      fillColor: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE,
      verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, -8), disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  }
  function drawRef(h) {
    var C = root.Cesium;
    if (!C || !viewer()) return;
    if (h.ref && h.ref.km > 0) {
      var r = h.ref.km / 2;
      hxAdd({ polyline: { positions: positions(h.site[1], h.site[0], r), width: 2,
        material: new C.PolylineDashMaterialProperty({ color: color("#12b76a", 0.95), dashLength: 14 }) } });
      var top = dest(h.site[1], h.site[0], 0, r);
      hxLabel(top.lon, top.lat, h.ref.label);
    }
    if (h.mark && h.mark.ll) {
      hxAdd({ position: C.Cartesian3.fromDegrees(h.mark.ll[1], h.mark.ll[0]),
        point: { pixelSize: 9, color: color("#12b76a", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
      hxLabel(h.mark.ll[1], h.mark.ll[0], h.mark.label);
    }
    requestRender();
  }
  function histViewKm(h) {
    var refR = h.ref && h.ref.km > 0 ? h.ref.km / 2 : 0;
    var outer = outerKm(rings(currentHit()));
    var r = Math.max(refR * 1.8, Math.min(outer, 60) * 0.9, 12);
    if (h.mark && h.mark.ll) {
      var dy = (h.mark.ll[0] - h.site[0]) * 111.2, dx = (h.mark.ll[1] - h.site[1]) * 111.2 * Math.cos(h.site[0] * Math.PI / 180);
      r = Math.max(r, Math.sqrt(dx * dx + dy * dy) * 1.3);
    }
    return r;
  }
  function flyHist(h, done) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) { done(); return; }
    var r = histViewKm(h), lon = h.site[1], lat = h.site[0];
    var n = dest(lon, lat, 0, r).lat, s = dest(lon, lat, 180, r).lat, e = dest(lon, lat, 90, r).lon, w = dest(lon, lat, 270, r).lon;
    // Leave room for the panel: below on a phone, to the right on a desktop.
    if (isPhone()) s -= (n - s) * 0.9; else e += (e - w) * 0.55;
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(w, Math.max(-89, s), e, Math.min(89, n)), duration: 2.4, complete: done, cancel: done });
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
    st.t = 0;
    st.d = 0;
    st.aim = null;
    st.ocean = null;
    if (snd) snd.stop();
    clearEnts();
    craterClear();
    fxClear();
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
    var m = inputs(h.sim);
    st.preset = "custom";
    st.diameterM = Math.round(m.diameterM);
    st.density = m.density;
    st.speedKms = Math.round(m.speedKms);
    st.angleDeg = Math.round(m.angleDeg);
    st.heading = ((num(h.sim.heading, 270) % 360) + 360) % 360;
    st.hudClosed = false;
    FX.hidden = false;
    st.aim = { lon: h.site[1], lat: h.site[0] };
    drawAim();
    drawRef(h);
    renderHud();
    var info = $("as-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, function () {
      if (seq !== st.histSeq || !curHist()) return;
      if (st.on) runAtAim();
    });
    return true;
  }
  function rockName(rho) { return rho === 7800 ? "iron" : (rho === 1500 ? "porous rock or ice" : "stone"); }
  function sizeText(m) { return m >= 1000 ? (m / 1000).toLocaleString("en-US") + " km" : m.toLocaleString("en-US") + " m"; }
  function histHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var m = inputs(h.sim);
    var set = sizeText(m.diameterM) + " " + rockName(m.density) + " (" + m.density.toLocaleString("en-US") + " kg/m³), " + m.speedKms + " km/s, " + m.angleDeg + "° entry";
    if (h.realM > m.diameterM * 1.05) set += ". The real impactor (about " + sizeText(h.realM) + ") is beyond the slider's 1 km maximum, so the simulator's crater, rings and counts are far smaller than the real event.";
    else if (h.realM < m.diameterM * 0.95) set += ". The real body (about " + sizeText(h.realM) + ") is below the slider's 10 m minimum, so the simulator's energy is far larger than the real event.";
    var rows = f("Date / age", h.date) + f("Location", h.location) + f("Impactor size", h.impactor) + f("Composition", h.composition) +
      f("Speed / angle", h.speedAngle) + f("Airburst or ground", h.kind) + f("Energy", h.energy) + f("Crater / footprint", h.crater) +
      f("Effects", h.effects) + f("Simulator settings", set);
    var note = "The dashed green circle is the real crater or footprint size, drawn for reference. The falling rock, impact picture, rings, crater and counts are the simulator at the closest settings with today's population, not the historical toll. The approach line is drawing only.";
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
        items: [{ id: "custom", name: "Custom", sub: "Pick your own impact point and settings" }].concat(histList().map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
        selected: h ? h.id : "custom",
        label: h ? { name: h.name, sub: h.sub } : { name: "Custom", sub: "Historical impacts" }
      });
    }
    var info = $("as-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-as-hist") !== key) { info.setAttribute("data-as-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
    }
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
      if (!st.on || !st.aim || st.run) return;
      var hits = [];
      try { hits = v.scene.drillPick(ev.position, 6) || []; } catch (e) { hits = []; }
      var onHandle = hits.some(function (hit) { return hit && hit.id && hit.id._as === "handle"; });
      if (!onHandle) return;
      st.drag = { moved: false };
      v.scene.screenSpaceCameraController.enableInputs = false;
    }, C.ScreenSpaceEventType.LEFT_DOWN);
    h.setInputAction(function (ev) {
      if (!st.drag || !st.aim) return;
      var g = groundAt(ev.endPosition || ev.position);
      if (!g) return;
      st.drag.moved = true;
      leaveHist();
      st.heading = bearing(st.aim, g);
      drawAim();
      renderHud();
    }, C.ScreenSpaceEventType.MOUSE_MOVE);
    h.setInputAction(function () {
      if (!st.drag) return;
      if (st.drag.moved) st.justDragged = performance.now();
      st.drag = null;
      v.scene.screenSpaceCameraController.enableInputs = true;
    }, C.ScreenSpaceEventType.LEFT_UP);
    st.dragHandler = h;
  }

  function checkOcean(lon, lat) {
    st.ocean = null;
    if (!root.GsaLand || !root.GsaLand.prepare) { st.ocean = null; return Promise.resolve(null); }
    return root.GsaLand.prepare(lon, lat, 40).then(function () {
      var land = root.GsaLand.isLand(lon, lat);
      st.ocean = land == null ? null : !land;
      return st.ocean;
    }, function () { st.ocean = null; return null; });
  }

  function runAtAim() {
    if (!st.aim) return false;
    var aim = { lon: st.aim.lon, lat: st.aim.lat };
    var hit = currentHit();
    var rg = rings(hit);
    var run = {
      lon: aim.lon, lat: aim.lat, hit: hit, rings: rg, heading: st.heading,
      duration: durationSec(rg), people: {}, popStatus: "loading", ocean: st.ocean, oceanUnknown: st.ocean == null,
      histId: st.hist && st.hist !== "custom" ? st.hist : null
    };
    st.run = run;
    st.t = 0;
    st.d = 0;
    st.playing = false;
    st.aim = null;
    FX.hidden = false;
    clearEnts();
    craterClear();
    drawRun();
    renderHud();
    lookup(run);
    checkOcean(aim.lon, aim.lat).then(function () {
      if (st.run !== run) return;
      run.ocean = st.ocean;
      run.oceanUnknown = st.ocean == null;
      if (run.ocean) { run.craterRawM = run.hit.craterM; run.hit = Object.assign({}, run.hit, { craterM: 0 }); }
      drawRun();
      renderHud();
    });
    setTimeout(function () { if (st.run === run && st.on) play(); }, 700);
    return true;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var pieces = [];
    ["psi20", "psi5", "psi1", "glass"].forEach(function (key) {
      var km = run.rings[key].groundKm;
      if (km > 0.05) pieces.push({ id: key, ring: circle(run.lon, run.lat, km), areaKm2: Math.PI * km * km });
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
      // Pieces are separate disks, so each count is already the people inside that ring.
      run.people = { psi20: map.psi20 || 0, psi5: map.psi5 || 0, psi1: map.psi1 || 0, glass: map.glass || 0 };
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
        var adv = (dt / 1000) * st.speed;
        if (st.d < 1) st.d = Math.min(1, st.d + adv / DESCENT_SEC);
        else st.t = Math.min(1, st.t + adv / st.run.duration);
        if (st.t >= 1) st.playing = false;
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
    if (st.t >= 1) { st.t = 0; st.d = 0; if (snd) snd.stop(); }
    st.playing = true;
    FX.hidden = false;
    ensureLoop();
    renderHud();
    fxUpdate();
    soundSync();
  }
  function pause() {
    st.playing = false;
    soundSync();
    renderHud();
  }
  // Seeking moves the blast clock; the rock has already struck unless keepDescent is set (Reset).
  function seek(f, keepDescent) {
    st.t = clamp(f, 0, 1);
    if (!keepDescent) st.d = 1;
    drawRun();
    renderHud();
    soundSync();
    if (st.playing) ensureLoop();
  }

  function factRows(run, counts) {
    var C = root.GsaSimCommon;
    var hit = run.hit;
    var rg = run.rings;
    var kind = hit.mode === "airburst" ? "Airburst at " + (hit.burstM / 1000).toFixed(1) + " km" : "Surface impact";
    var crater = run.ocean ? (craterSeaGround(run) ? "Picture only (shallow sea). A tsunami is not modelled." : "Not drawn. A tsunami is not modelled.") : (hit.craterM > 0 ? (hit.craterM / 1000).toFixed(2) + " km rim" : "No crater (airburst)");
    if (run.oceanUnknown) crater = "Not drawn. Land or ocean was not confirmed.";
    return C.row("Kind", kind) +
      C.row("Energy", Math.round(hit.energyKt).toLocaleString("en-US") + " kilotons") +
      C.row("Seismic magnitude", hit.magnitude.toFixed(1)) +
      C.row("Crater", crater) +
      C.row("20 psi ground", rg.psi20.groundKm.toFixed(1) + " km") +
      C.row("5 psi ground", rg.psi5.groundKm.toFixed(1) + " km") +
      C.row("1 psi ground", rg.psi1.groundKm.toFixed(1) + " km") +
      C.row(rg.glassWide ? "Glass, under 0.5 psi" : "Glass, 0.5 psi", rg.glass.groundKm.toFixed(1) + " km") +
      C.row("Deaths, low–high", C.range(counts.deathsLo, counts.deathsHi)) +
      C.row("Death rate", C.pctRange(counts)) +
      C.row("Deaths, likely", C.fmt(counts.deathsLikely)) +
      C.row("Injured", C.range(counts.injuredLo, counts.injuredHi)) +
      C.row("Displaced", C.range(counts.displacedLo, counts.displacedHi)) +
      C.row("Buildings destroyed", C.range(counts.destroyedLo, counts.destroyedHi)) +
      C.row("Buildings damaged", C.range(counts.damagedLo, counts.damagedHi)) +
      C.row("Property damage (" + counts.dollarsYear + ")", C.usdRange(counts.usdLo, counts.usdHi));
  }
  function openResults() {
    if (!st.run || !ui) return;
    st.hudClosed = true;
    var counts = liveCounts();
    var note = st.run.ocean ? "<p>Ocean impact. Blast rings only. A tsunami is not modelled.</p>" : "";
    if (st.run.rings.glassWide) note += "<p>The 0.5 psi glass isobar stays above the ground. The outer ring is the 0.3 psi ground distance, a wider window-break range.</p>";
    ui.showCard("Full results", "#f5d76e", '<div class="hz-counter">' + root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote() }) + "</div>" +
      "<dl class=\"hz-facts\">" + factRows(st.run, counts) + "</dl>" + note);
  }
  function openMethod() {
    if (!ui) return;
    st.hudClosed = true;
    var d = st.data || {};
    var lines = (d.method || [
      "Energy is one half mass times speed squared, with the mass of a sphere.",
      "Airburst height follows Collins, Melosh and Marcus (2005). A burst above the ground does not make a crater.",
      "Blast distances reuse the Nuke Simulator curve at that yield. A high burst meets the ground at the horizontal distance sqrt(R squared minus altitude squared).",
      "Deaths, low: everyone in 20 psi plus 25 percent of the people between 5 and 20 psi. Likely: everyone inside 5 psi. High: that plus 5 percent of the people between 1 and 5 psi.",
      "What is not modelled: tsunami, fire, fallout, and the long path of a shallow entry."
    ]).map(function (t) { return "<p>" + t + "</p>"; }).join("");
    var src = root.GsaSimCommon.sourcesHtml(d.sources || []);
    ui.showCard("How this estimate works", "#94a3b8", lines + src);
  }

  function loadData() {
    if (st.data) return Promise.resolve(st.data);
    return fetch("/sims/asteroid.json").then(function (r) { return r.json(); }).then(function (d) {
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
      // Start loading both pictures when the panel opens, so the falling rock shows from the first frame of Play.
      loadSheet(FX.fall); loadSheet(FX.blast);
      bindDrag();
      loadData();
      renderHud();
    } else {
      st.on = false;
      leaveHist();
      st.playing = false;
      st.run = null;
      st.aim = null;
      st.d = 0;
      if (snd) snd.stop();
      clearEnts();
      craterClear();
      fxClear();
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
    return hits.some(function (hit) { return hit && hit.id && hit.id._as; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    if (st.run) { st.run = null; st.playing = false; st.d = 0; if (snd) snd.stop(); craterClear(); fxClear(); }
    st.aim = g;
    st.ocean = null;
    checkOcean(g.lon, g.lat).then(function () { renderHud(); });
    drawAim();
    if (ui) { ui.hideCard(); st.hudClosed = false; }
    renderHud();
    return true;
  }
  function init(o) { ctx = o || ctx; mount(); }
  function clearAll() { if (st.on) setActive(false); }

  if (root.GsaSimRegistry) {
    root.GsaSimRegistry.register("asteroid", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaAsteroidSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: root.GsaAsteroidModel,
    setAim: function (lon, lat) { st.aim = { lon: lon, lat: lat }; drawAim(); renderHud(); },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    state: function () {
      return { on: st.on, hist: st.hist, preset: st.preset, diameterM: st.diameterM, density: st.density, speedKms: st.speedKms,
        angleDeg: st.angleDeg, heading: st.heading, aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat } : null,
        run: st.run ? { lon: st.run.lon, lat: st.run.lat, mode: st.run.hit.mode } : null, d: st.d, t: st.t, playing: st.playing,
        overlay: HX.ents.length, crater: st.crater ? { alpha: craterAlpha(), craterM: st.crater.craterM, semiM: Math.round(st.crater.craterM / 2 / CRATER_RIM) } : null };
    },
    debug: function () {
      return {
        playing: st.playing, d: st.d, t: st.t, fallOn: FX.fallOn, blastOn: FX.blastOn,
        fallPx: FX.fallPx, blastPx: FX.blastPx, camH: FX.camH, sheets: Boolean(FX.fall.urls && FX.blast.urls), sheetsLoading: Boolean(FX.fall.loading || FX.blast.loading),
        sound: Boolean(snd && snd.playing()), muted: Boolean(snd && snd.muted()),
        fallXY: (function () {
          var b = FX.fall.on >= 0 ? FX.fall.frames[FX.fall.on] : null, v = viewer();
          if (!b || !b.show || !v) return null;
          try { var p = root.Cesium.SceneTransforms.worldToWindowCoordinates(v.scene, b.position); return p ? [Math.round(p.x), Math.round(p.y)] : null; } catch (e) { return null; }
        })()
      };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
