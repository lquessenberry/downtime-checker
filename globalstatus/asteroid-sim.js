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
    drag: null, justDragged: 0, data: null, src: null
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

  var IMPACT_IMAGE = "/images/asteroid-impact.png?v=20261209ai1";
  var IMPACT_SOUND = "/sounds/asteroid-impact.mp3?v=20261209ai1";
  var IMPACT_SHOW_SEC = 4;
  var IMPACT_BASE = 276 / 384;
  var SOUND_KEY = "gsa-asteroid-sound";

  function isMuted() {
    try { return window.localStorage.getItem(SOUND_KEY) === "off"; } catch (err) { return false; }
  }
  function setMuted(on) {
    try { window.localStorage.setItem(SOUND_KEY, on ? "off" : "on"); } catch (err) {}
    updateSoundChip();
  }
  function updateSoundChip() {
    var chip = $("as-sound");
    if (!chip) return;
    var muted = isMuted();
    chip.textContent = muted ? "Sound off" : "Sound on";
    chip.setAttribute("aria-pressed", muted ? "false" : "true");
    chip.setAttribute("aria-label", muted ? "Impact sound is off. Turn it on." : "Impact sound is on. Turn it off.");
  }
  function getImpactAudio() {
    if (st.impactAudio || typeof Audio === "undefined") return st.impactAudio;
    try {
      var audio = new Audio();
      audio.preload = "auto";
      audio.src = IMPACT_SOUND;
      audio.setAttribute("data-as-boom", "1");
      audio.hidden = true;
      document.body.appendChild(audio);
      audio.load();
      st.impactAudio = audio;
    } catch (err) {
      st.impactAudio = null;
    }
    return st.impactAudio;
  }
  function stopBoom() {
    st.boomRun = null;
    var audio = st.impactAudio;
    if (!audio) return;
    try { audio.pause(); audio.currentTime = 0; } catch (err) {}
  }
  function beginBoom(run) {
    st.boomRun = run;
    if (isMuted()) return;
    var audio = getImpactAudio();
    if (!audio) return;
    try {
      audio.playbackRate = st.speed || 1;
      audio.currentTime = 0;
      var pending = audio.play();
      if (pending && typeof pending.catch === "function") pending.catch(function () {});
    } catch (err) {}
  }
  function resumeBoom() {
    if (isMuted() || !st.run || !st.playing) return;
    var audio = getImpactAudio();
    if (!audio) return;
    var sec = st.t * st.run.duration;
    var limit = audio.duration && isFinite(audio.duration) ? audio.duration : 10.1;
    if (sec >= limit) return;
    try {
      audio.playbackRate = st.speed || 1;
      if (Math.abs((audio.currentTime || 0) - sec) > 0.35) audio.currentTime = Math.max(0, sec);
      var pending = audio.play();
      if (pending && typeof pending.catch === "function") pending.catch(function () {});
      st.boomRun = st.run;
    } catch (err) {}
  }
  function impactAlpha(sec) {
    if (!(sec >= 0) || sec >= IMPACT_SHOW_SEC) return 0;
    if (sec < 1.2) return 1;
    return Math.max(0, 1 - (sec - 1.2) / (IMPACT_SHOW_SEC - 1.2));
  }
  function impactNode() {
    if (st.impactImg) return st.impactImg;
    var img = document.createElement("img");
    img.id = "as-impact";
    img.alt = "";
    img.src = IMPACT_IMAGE;
    img.hidden = true;
    document.body.appendChild(img);
    st.impactImg = img;
    return img;
  }
  function placeImpact() {
    var img = st.impactImg || impactNode();
    var run = st.run;
    var v = viewer();
    var C = root.Cesium;
    var sec = run ? st.t * run.duration : IMPACT_SHOW_SEC;
    var alpha = run && st.on ? impactAlpha(sec) : 0;
    if (!(alpha > 0) || !v || !C) {
      img.hidden = true;
      return;
    }
    var pos = null;
    try {
      pos = C.SceneTransforms.worldToWindowCoordinates(v.scene, C.Cartesian3.fromDegrees(run.lon, run.lat));
    } catch (err) { pos = null; }
    if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) {
      img.hidden = true;
      return;
    }
    var rect = v.scene.canvas.getBoundingClientRect();
    var px = Math.round(Math.max(180, Math.min(460, rect.height * 0.42)));
    img.style.width = px + "px";
    img.style.height = px + "px";
    img.style.left = Math.round(rect.left + pos.x - px / 2) + "px";
    img.style.top = Math.round(rect.top + pos.y - px * IMPACT_BASE) + "px";
    img.style.opacity = String(alpha);
    img.hidden = false;
  }
  function ensureImpactFollow() {
    var v = viewer();
    if (!v || !v.scene || st.impactFollow) return;
    st.impactFollow = function () { placeImpact(); };
    v.scene.preRender.addEventListener(st.impactFollow);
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
      '<div id="as-drop"></div>' +
      '<label class="tn-range"><span>Diameter <strong id="as-dia-v"></strong></span><input type="range" id="as-dia" min="10" max="1000" step="1" value="140" aria-label="Diameter in meters"></label>' +
      '<div class="hz-seq" role="group" aria-label="Density"><button type="button" class="hz-seg" data-as-rho="1500">1,500</button><button type="button" class="hz-seg" data-as-rho="3000">3,000</button><button type="button" class="hz-seg" data-as-rho="7800">7,800</button></div>' +
      '<label class="tn-range"><span>Speed <strong id="as-spd-v"></strong></span><input type="range" id="as-spd" min="11" max="30" step="1" value="20" aria-label="Speed in kilometers per second"></label>' +
      '<label class="tn-range"><span>Angle <strong id="as-ang-v"></strong></span><input type="range" id="as-ang" min="15" max="90" step="1" value="45" aria-label="Entry angle in degrees from the horizon"></label>' +
      '<p class="hz-place" id="as-hdg"></p>';
    if (root.GsaSimUI) {
      drop = root.GsaSimUI.dropdown({
        prefix: "as-pre", host: $("as-drop"), placeholder: "Preset", label: "Impact preset",
        onChoose: function (id) { applyPreset(id); }
      });
    }
    $("as-dia").addEventListener("input", function (e) { st.preset = "custom"; st.diameterM = Number(e.target.value); renderHud(); });
    $("as-spd").addEventListener("input", function (e) { st.preset = "custom"; st.speedKms = Number(e.target.value); renderHud(); });
    $("as-ang").addEventListener("input", function (e) { st.preset = "custom"; st.angleDeg = Number(e.target.value); renderHud(); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-as-rho]");
      if (!b) return;
      st.preset = "custom";
      st.density = Number(b.getAttribute("data-as-rho"));
      renderHud();
    });
    ui.go.addEventListener("click", runAtAim);
    ui.play.addEventListener("click", function () { if (st.playing) pause(); else play(); });
    ui.reset.addEventListener("click", function () { pause(); seek(0); });
    ui.scrub.addEventListener("input", function () { pause(); seek(Number(ui.scrub.value) / 1000); });
    ui.hud.addEventListener("click", function (e) {
      var sp = e.target.closest("[data-sim-speed]");
      if (sp) {
        st.speed = Number(sp.getAttribute("data-sim-speed")) || 1;
        if (st.impactAudio) { try { st.impactAudio.playbackRate = st.speed; } catch (err) {} }
        renderHud();
        return;
      }
      if (e.target.closest("[data-sim-retry]")) retryPop();
      if (e.target.closest("#as-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      st.run = null;
      st.playing = false;
      st.t = 0;
      st.aim = null;
      st.ocean = null;
      stopBoom();
      clearEnts();
      placeImpact();
      if (ui) ui.hideCard();
      renderHud();
      requestRender();
    });
    $("as-close").addEventListener("click", function () { st.hudClosed = true; });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "as-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    var soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.id = "as-sound";
    soundBtn.className = "effects-sound";
    soundBtn.addEventListener("click", function () {
      setMuted(!isMuted());
      if (isMuted()) {
        var audio = st.impactAudio;
        if (audio && !audio.paused) { try { audio.pause(); } catch (err) {} }
      } else if (st.playing) resumeBoom();
    });
    var head = ui.hud.querySelector(".effects-hud-head");
    if (head) head.insertBefore(soundBtn, head.firstChild);
    updateSoundChip();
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
    var cur = PRESETS.filter(function (p) { return p.id === st.preset; })[0];
    drop.render({
      items: PRESETS.map(function (p) { return { id: p.id, name: p.name, sub: p.sub }; }),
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
    ui.readout.textContent = Math.round(sec) + " s after impact · " + Math.round(st.t * 100) + "% of the blast";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(st.t * 1000));
    var counts = liveCounts();
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(counts, st.run.popStatus);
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
    if (!run.ocean && run.hit.craterM > 0) {
      addEnt({
        polygon: {
          hierarchy: new C.PolygonHierarchy(positions(run.lon, run.lat, run.hit.craterM / 2000)),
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
    var flash = Math.max(0, 1 - sec / 3);
    if (flash > 0) {
      addEnt({
        position: C.Cartesian3.fromDegrees(run.lon, run.lat),
        point: { pixelSize: 18 + flash * 28, color: color("#fff4cc", 0.35 + flash * 0.6), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
    }
    ensureImpactFollow();
    placeImpact();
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
      duration: durationSec(rg), people: {}, popStatus: "loading", ocean: st.ocean, oceanUnknown: st.ocean == null
    };
    st.run = run;
    st.t = 0;
    st.playing = false;
    st.aim = null;
    clearEnts();
    drawRun();
    beginBoom(run);
    renderHud();
    lookup(run);
    checkOcean(aim.lon, aim.lat).then(function () {
      if (st.run !== run) return;
      run.ocean = st.ocean;
      run.oceanUnknown = st.ocean == null;
      if (run.ocean) { run.hit = Object.assign({}, run.hit, { craterM: 0 }); }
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
        st.t = Math.min(1, st.t + (dt / 1000) * st.speed / st.run.duration);
        if (st.t >= 1) st.playing = false;
        drawRun();
        renderHud();
      }
      last = now;
      if (st.playing) st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    var restarted = st.t >= 1;
    if (restarted) st.t = 0;
    st.playing = true;
    ensureLoop();
    var sec = st.t * st.run.duration;
    var audio = getImpactAudio();
    var limit = audio && audio.duration && isFinite(audio.duration) ? audio.duration : 10.1;
    if (restarted || (sec < 0.05 && st.boomRun !== st.run)) beginBoom(st.run);
    else if (sec < limit && audio && audio.paused) resumeBoom();
    renderHud();
    placeImpact();
  }
  function pause() {
    st.playing = false;
    var audio = st.impactAudio;
    if (audio && !audio.paused) { try { audio.pause(); } catch (err) {} }
    renderHud();
  }
  function seek(f) {
    st.t = clamp(f, 0, 1);
    drawRun();
    renderHud();
    var audio = st.impactAudio;
    var sec = st.run ? st.t * st.run.duration : 0;
    if (audio) {
      var limit = audio.duration && isFinite(audio.duration) ? audio.duration : 10.1;
      try {
        if (sec < limit) audio.currentTime = Math.max(0, sec);
        if (!st.playing || sec >= limit) audio.pause();
      } catch (err) {}
    }
    if (st.playing) ensureLoop();
  }

  function factRows(run, counts) {
    var C = root.GsaSimCommon;
    var hit = run.hit;
    var rg = run.rings;
    var kind = hit.mode === "airburst" ? "Airburst at " + (hit.burstM / 1000).toFixed(1) + " km" : "Surface impact";
    var crater = run.ocean ? "Not drawn. A tsunami is not modelled." : (hit.craterM > 0 ? (hit.craterM / 1000).toFixed(2) + " km rim" : "No crater (airburst)");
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
    ui.showCard("Full results", "#f5d76e", "<dl class=\"hz-facts\">" + factRows(st.run, counts) + "</dl>" + note);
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
      bindDrag();
      loadData();
      renderHud();
    } else {
      st.on = false;
      st.playing = false;
      st.run = null;
      st.aim = null;
      stopBoom();
      clearEnts();
      placeImpact();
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
    if (st.run) { st.run = null; st.playing = false; stopBoom(); placeImpact(); }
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
    seek: seek, play: play, pause: pause
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
