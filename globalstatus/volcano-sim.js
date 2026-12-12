/* Global Status · VOLCANO ASH (GsaVolcanoSim)
 *
 * Public-safety illustration. Ash thickness follows Pyle (1989).
 * The half-distance is one power law fitted so the Pinatubo 1 cm
 * contour matches the published enclosed area. It is not a forecast.
 */
(function (root) {
  "use strict";

  var BT_K = 16.62;
  var PYLE = 13.08;
  var EARTH_KM = 6371;
  var BANDS = [
    { id: "cm30", km: 3e-4, label: "30 cm" },
    { id: "cm10", km: 1e-4, label: "10 cm" },
    { id: "cm1", km: 1e-5, label: "1 cm" },
    { id: "mm1", km: 1e-6, label: "1 mm" }
  ];
  // Death and injury shares are a wide public-safety range. They are not a
  // copied casualty table. The 10 cm band is anchored so that 600,000 people
  // (about 2,000 km² at 300 people per km²) includes the 189 Pinatubo roof deaths.
  var RATES = {
    pdc: { deathsLo: 0.02, deathsLikely: 0.08, deathsHi: 0.25, injuredLo: 0.1, injuredHi: 0.4 },
    cm30: { deathsLo: 0.0002, deathsLikely: 0.0008, deathsHi: 0.002, injuredLo: 0.01, injuredHi: 0.05 },
    cm10: { deathsLo: 0.0001, deathsLikely: 0.0003, deathsHi: 0.001, injuredLo: 0.005, injuredHi: 0.03 },
    cm1: { deathsLo: 0, deathsLikely: 0.00001, deathsHi: 0.00005, injuredLo: 0.001, injuredHi: 0.01 },
    mm1: { deathsLo: 0, deathsLikely: 0, deathsHi: 0.000005, injuredLo: 0.0002, injuredHi: 0.002 }
  };
  var EVAC_DEATH = { pdc: 0.1, cm30: 0.5, cm10: 0.5, cm1: 0.8, mm1: 1 };
  var EVAC_INJ = { pdc: 0.25, cm30: 0.6, cm10: 0.6, cm1: 0.85, mm1: 1 };
  // Building shares are a wide range in the spirit of roof-loading studies.
  // They are not a copy of those tables. Dollars stay in GsaSimCommon (2025).
  var BUILD = {
    pdc: { destLo: 0.4, destHi: 0.9, dmgLo: 0.08, dmgHi: 0.1, repairLo: 0.6, repairHi: 0.8 },
    cm30: { destLo: 0.05, destHi: 0.25, dmgLo: 0.3, dmgHi: 0.55, repairLo: 0.25, repairHi: 0.5 },
    cm10: { destLo: 0.005, destHi: 0.04, dmgLo: 0.15, dmgHi: 0.4, repairLo: 0.15, repairHi: 0.35 },
    cm1: { destLo: 0, destHi: 0.005, dmgLo: 0.05, dmgHi: 0.2, repairLo: 0.08, repairHi: 0.2 },
    mm1: { destLo: 0, destHi: 0, dmgLo: 0.01, dmgHi: 0.08, repairLo: 0.05, repairHi: 0.12 }
  };
  var PRESETS = [
    { id: "msh", name: "St. Helens 1980", vei: 5, volumeKm3: 1.1, lat: 46.2, lon: -122.18, windDeg: 70, windMs: 15, hours: 12 },
    { id: "pinatubo", name: "Pinatubo 1991", vei: 6, volumeKm3: 3.9, lat: 15.13, lon: 120.35, windDeg: 250, windMs: 12, hours: 12 },
    { id: "tambora", name: "Tambora 1815", vei: 7, volumeKm3: 0, lat: -8.25, lon: 118, windDeg: 270, windMs: 10, hours: 24 },
    { id: "eyja", name: "Eyjafjallajokull 2010", vei: 4, volumeKm3: 0, lat: 63.633, lon: -19.633, windDeg: 120, windMs: 15, hours: 12 },
    { id: "vesuvius", name: "Vesuvius 79 CE", vei: 5, volumeKm3: 0, lat: 40.821, lon: 14.426, windDeg: 140, windMs: 8, hours: 12 }
  ];

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(n, fallback) { return Number.isFinite(Number(n)) ? Number(n) : fallback; }
  function classVolume(vei) { return Math.pow(10, clamp(Math.round(vei), 2, 7) - 4.5); }
  function pdcKm(vei) { return 16 * Math.pow(1.6, clamp(Math.round(vei), 2, 7) - 6); }
  function deposit(volumeKm3) {
    var V = volumeKm3 > 0 ? volumeKm3 : 0;
    var bt = BT_K * Math.pow(V, 0.3);
    var t0 = bt > 0 ? V / (PYLE * bt * bt) : 0;
    return { btKm: bt, t0Km: t0 };
  }
  function radiusKm(dep, thicknessKm, frac) {
    var f = frac == null ? 1 : frac;
    var t0 = dep.t0Km * f;
    if (!(dep.btKm > 0) || !(t0 > thicknessKm)) return 0;
    return dep.btKm * Math.log2(t0 / thicknessKm);
  }
  function axes(r0, windMs) {
    if (!(r0 > 0)) return { upKm: 0, downKm: 0, aKm: 0, bKm: 0, offsetKm: 0, circle: true };
    if (!(windMs >= 1)) return { upKm: r0, downKm: r0, aKm: r0, bKm: r0, offsetKm: 0, circle: true };
    var stretch = 1 + windMs / 8;
    var down = r0 * stretch;
    var up = Math.min(r0, 0.10 * down);
    var a = (up + down) / 2;
    var b = (r0 * r0) / a;
    return { upKm: up, downKm: down, aKm: a, bKm: b, offsetKm: (down - up) / 2, circle: false };
  }
  function dest(lon, lat, bearingDeg, km) {
    var d = km / EARTH_KM;
    var br = bearingDeg * Math.PI / 180;
    var la1 = lat * Math.PI / 180;
    var lo1 = lon * Math.PI / 180;
    var la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
    var lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    return { lon: ((lo2 * 180 / Math.PI + 540) % 360) - 180, lat: la2 * 180 / Math.PI };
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
    if (!(km > 0)) return ring;
    for (i = 0; i <= 48; i += 1) {
      var p = dest(lon, lat, i * 7.5, km);
      ring.push([p.lon, p.lat]);
    }
    return ring;
  }
  function ring(lon, lat, windDeg, r0, windMs) {
    if (!(r0 > 0)) return [];
    var ax = axes(r0, windMs);
    var out = [];
    var n = 48;
    var i;
    for (i = 0; i <= n; i += 1) {
      var phi = (i / n) * Math.PI * 2;
      var x = ax.offsetKm + ax.aKm * Math.cos(phi);
      var y = ax.bKm * Math.sin(phi);
      var dist = Math.sqrt(x * x + y * y);
      var brg = windDeg + Math.atan2(y, x) * 180 / Math.PI;
      var p = dist < 1e-4 ? { lon: lon, lat: lat } : dest(lon, lat, brg, dist);
      out.push([p.lon, p.lat]);
    }
    return out;
  }
  function scenario(o) {
    o = o || {};
    var vei = clamp(Math.round(num(o.vei, 5)), 2, 7);
    var surveyed = o.volumeKm3 > 0;
    var vol = surveyed ? Number(o.volumeKm3) : classVolume(vei);
    var dep = deposit(vol);
    var windMs = clamp(num(o.windMs, 0), 0, 40);
    var windDeg = ((num(o.windDeg, 0) % 360) + 360) % 360;
    var hours = clamp(num(o.hours, 12), 1, 72);
    var frac = o.frac == null ? 1 : clamp(num(o.frac, 1), 0, 1);
    var bands = {};
    BANDS.forEach(function (b) {
      var full = radiusKm(dep, b.km, 1);
      var now = radiusKm(dep, b.km, frac);
      var ax = axes(now, windMs);
      bands[b.id] = {
        label: b.label,
        fullKm: full,
        km: now,
        areaKm2: Math.PI * now * now,
        fullAreaKm2: Math.PI * full * full,
        upKm: ax.upKm,
        downKm: ax.downKm
      };
    });
    var pdcFull = pdcKm(vei);
    return {
      vei: vei,
      volumeKm3: vol,
      surveyed: surveyed,
      btKm: dep.btKm,
      t0Cm: dep.t0Km * 1e5,
      windMs: windMs,
      windDeg: windDeg,
      hours: hours,
      frac: frac,
      bands: bands,
      pdcKm: pdcFull * frac,
      pdcFullKm: pdcFull,
      oneCmAreaKm2: bands.cm1.fullAreaKm2
    };
  }
  function areaFracs(geo, timeFrac) {
    var f = clamp(num(timeFrac, 1), 0, 1);
    var dep = { btKm: geo.btKm, t0Km: geo.t0Cm / 1e5 };
    var out = { pdc: f * f };
    BANDS.forEach(function (b) {
      var full = geo.bands[b.id].fullKm;
      var now = radiusKm(dep, b.km, f);
      out[b.id] = full > 0 ? Math.min(1, (now / full) * (now / full)) : 0;
    });
    return out;
  }
  function splitAsh(c) {
    var a30 = Math.max(0, c.cm30);
    var a10 = Math.max(0, c.cm10 - c.cm30);
    var a1 = Math.max(0, c.cm1 - c.cm10);
    var amm = Math.max(0, c.mm1 - c.cm1);
    var left = Math.max(0, c.pdc);
    function peel(n) {
      var take = Math.min(left, n);
      left -= take;
      return n - take;
    }
    return { pdc: c.pdc, cm30: peel(a30), cm10: peel(a10), cm1: peel(a1), mm1: peel(amm) };
  }
  function toll(people, frac, evacuated) {
    people = people || {};
    frac = frac || {};
    function seen(key) { return (people[key] > 0 ? people[key] : 0) * (frac[key] == null ? 1 : frac[key]); }
    var c = { pdc: seen("pdc"), cm30: seen("cm30"), cm10: seen("cm10"), cm1: seen("cm1"), mm1: seen("mm1") };
    var z = splitAsh(c);
    var deathsLo = 0, deathsLikely = 0, deathsHi = 0, injuredLo = 0, injuredHi = 0;
    var prop = root.GsaSimCommon;
    var buildings = null;
    Object.keys(RATES).forEach(function (key) {
      var n = z[key] > 0 ? z[key] : 0;
      var rate = RATES[key];
      var dCut = evacuated ? EVAC_DEATH[key] : 1;
      var iCut = evacuated ? EVAC_INJ[key] : 1;
      deathsLo += n * rate.deathsLo * dCut;
      deathsLikely += n * rate.deathsLikely * dCut;
      deathsHi += n * rate.deathsHi * dCut;
      injuredLo += n * rate.injuredLo * iCut;
      injuredHi += n * rate.injuredHi * iCut;
      if (prop && n > 0) {
        var part = prop.damage(n, BUILD[key]);
        if (!buildings) buildings = part;
        else if (part) {
          buildings.destroyedLo += part.destroyedLo;
          buildings.destroyedHi += part.destroyedHi;
          buildings.damagedLo += part.damagedLo;
          buildings.damagedHi += part.damagedHi;
          buildings.usdLo += part.usdLo;
          buildings.usdHi += part.usdHi;
        }
      }
    });
    var outer = Math.max(c.mm1, c.cm1, c.cm10, c.cm30, 0);
    var core30 = Math.max(c.pdc, c.cm30);
    var core10 = Math.max(c.pdc, c.cm10);
    return {
      people: Math.max(outer, c.pdc),
      deathsLo: deathsLo,
      deathsLikely: deathsLikely,
      deathsHi: deathsHi,
      injuredLo: injuredLo,
      injuredHi: injuredHi,
      displacedLo: evacuated ? core30 : 0.25 * core30,
      displacedHi: evacuated ? Math.max(core10, core30) : core30,
      destroyedLo: buildings ? buildings.destroyedLo : 0,
      destroyedHi: buildings ? buildings.destroyedHi : 0,
      damagedLo: buildings ? buildings.damagedLo : 0,
      damagedHi: buildings ? buildings.damagedHi : 0,
      usdLo: buildings ? buildings.usdLo : 0,
      usdHi: buildings ? buildings.usdHi : 0,
      dollarsYear: buildings ? buildings.dollarsYear : "2025"
    };
  }

  root.GsaVolcanoModel = {
    btK: BT_K,
    pyle: PYLE,
    bands: BANDS,
    rates: RATES,
    build: BUILD,
    presets: PRESETS,
    classVolume: classVolume,
    pdcKm: pdcKm,
    deposit: deposit,
    radiusKm: radiusKm,
    axes: axes,
    dest: dest,
    bearing: bearing,
    circle: circle,
    ring: ring,
    scenario: scenario,
    areaFracs: areaFracs,
    toll: toll
  };
  root.GsaVolcanoSim = { model: root.GsaVolcanoModel };

  if (typeof document === "undefined") return;

  var st = {
    on: false, hudClosed: true, preset: "custom", name: "", vei: 5, volumeKm3: 0,
    windMs: 10, windDeg: 90, hours: 12, evacuated: false, aim: null,
    run: null, hour: 0, playing: false, speed: 1, popSeq: 0, popTimer: 0,
    drag: null, justDragged: 0, data: null, volcanoes: null, listError: false,
    hist: "custom", histDrop: null, histSeq: 0, histSig: ""
  };
  var ctx = null;
  var ui = null;
  var drop = null;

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
    return '<svg class="layer-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 19.5 12 6.5 19.5 19.5Z"/><path d="M12 6.5c1.6-2.4 1.5-4.6-.2-6.2" stroke-linecap="round"/><path d="M12.4 5.2c2.2-.6 4.2-.2 5.8 1.2" stroke-linecap="round"/></svg>';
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
  function currentVolume() { return st.volumeKm3 > 0 ? st.volumeKm3 : 0; }
  function finalGeo() {
    if (!st.aim) return null;
    return scenario({
      vei: st.vei,
      volumeKm3: currentVolume(),
      windMs: st.windMs,
      windDeg: st.windDeg,
      hours: st.hours,
      frac: 1
    });
  }
  function timeFrac() {
    var hours = st.run ? st.run.hours : st.hours;
    if (!(hours > 0)) return 0;
    return clamp(st.hour / hours, 0, 1);
  }

  function mount() {
    if (ui || !root.GsaSimCommon) return ui;
    ui = root.GsaSimCommon.mount({
      id: "vo",
      title: "Volcano Simulator",
      icon: icon(),
      lede: "Pick a volcano or click the vent. Ash spreads downwind. This is an illustration for public-safety education, not a prediction.",
      disclaimer: "Illustrative estimate for public-safety education, not a prediction."
    });
    if (!ui) return null;
    ui.inputs.innerHTML =
      '<p class="tn-label vo-label">Custom eruption</p>' +
      '<div id="vo-drop"></div>' +
      '<p class="tn-label vo-label">Historical eruptions</p>' +
      '<div id="vo-histpick" class="tn-hist-drop vo-hist-drop"></div>' +
      '<div class="tn-hist vo-hist" id="vo-hist" hidden aria-live="polite"></div>' +
      '<label class="tn-range"><span>Search volcanoes</span><input type="search" id="vo-find" placeholder="Type a name" autocomplete="off" aria-label="Search volcanoes"></label>' +
      '<div id="vo-hits"></div>' +
      '<label class="tn-range"><span>VEI <strong id="vo-vei-v"></strong></span><input type="range" id="vo-vei" min="2" max="7" step="1" value="5" aria-label="Volcanic explosivity index"></label>' +
      '<label class="tn-range"><span>Wind speed <strong id="vo-wind-v"></strong></span><input type="range" id="vo-wind" min="0" max="40" step="1" value="10" aria-label="Wind speed in meters per second"></label>' +
      '<label class="tn-range"><span>Wind toward <strong id="vo-dir-v"></strong></span><input type="range" id="vo-dir" min="0" max="359" step="1" value="90" aria-label="Direction the ash blows toward, degrees clockwise from north"></label>' +
      '<label class="tn-range"><span>Duration <strong id="vo-hrs-v"></strong></span><input type="range" id="vo-hrs" min="1" max="72" step="1" value="12" aria-label="Eruption duration in hours"></label>' +
      '<div class="hz-seq" role="group" aria-label="Evacuation"><button type="button" class="hz-seg" data-vo-evac="0">Not evacuated</button><button type="button" class="hz-seg" data-vo-evac="1">Evacuated</button></div>' +
      '<p class="hz-place" id="vo-fan"></p>';
    if (root.GsaSimUI) {
      drop = root.GsaSimUI.dropdown({
        prefix: "vo-pre", host: $("vo-drop"), placeholder: "Eruption preset", label: "Eruption preset",
        onChoose: function (id) { leaveHist(); applyPreset(id); }
      });
      st.histDrop = root.GsaSimUI.dropdown({
        prefix: "vo-hist", host: $("vo-histpick"), placeholder: "Historical eruptions", label: "Historical eruptions",
        onChoose: function (id) { applyHist(id); }
      });
    }
    $("vo-vei").addEventListener("input", function (e) {
      leaveHist();
      st.preset = "custom";
      st.volumeKm3 = 0;
      st.vei = Number(e.target.value);
      onGeometry();
    });
    $("vo-wind").addEventListener("input", function (e) { st.windMs = Number(e.target.value); onGeometry(); });
    $("vo-dir").addEventListener("input", function (e) { st.windDeg = Number(e.target.value); onGeometry(); });
    $("vo-hrs").addEventListener("input", function (e) {
      st.hours = Number(e.target.value);
      if (st.hour > st.hours) st.hour = st.hours;
      if (st.run) st.run.hours = st.hours;
      draw();
      renderHud();
    });
    $("vo-find").addEventListener("input", paintHits);
    ui.inputs.addEventListener("click", function (e) {
      var ev = e.target.closest("[data-vo-evac]");
      if (ev) {
        st.evacuated = ev.getAttribute("data-vo-evac") === "1";
        if (st.run) st.run.evacuated = st.evacuated;
        renderHud();
        return;
      }
      var g = e.target.closest("[data-vo-gvp]");
      if (g) { leaveHist(); applyGvp(Number(g.getAttribute("data-vo-gvp"))); }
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
      if (e.target.closest("#vo-method")) openMethod();
    });
    ui.results.addEventListener("click", openResults);
    ui.clear.addEventListener("click", function () {
      leaveHist();
      st.run = null;
      st.playing = false;
      st.hour = 0;
      st.aim = null;
      st.name = "";
      st.preset = "custom";
      clearEnts();
      fxClear();
      if (snd) snd.stop();
      if (ui) ui.hideCard();
      renderHud();
      requestRender();
    });
    // Closing the panel pauses the eruption, stops the sound and lifts the picture.
    $("vo-close").addEventListener("click", function () {
      st.hudClosed = true;
      st.playing = false;
      FX.hidden = true;
      if (snd) snd.stop();
      fxClear();
      renderHud();
    });
    ui.reopen.addEventListener("click", function () { st.hudClosed = false; FX.hidden = false; draw(); renderHud(); });
    snd = ui.sound({ id: "vo", src: VOLCANO_SOUND, label: "Eruption sound", storageKey: "gsa-volcano-sound", buttonId: "vo-sound", volume: 0.85, isPlaying: function () { return Boolean(st.on && st.run && st.playing); } });
    var method = document.createElement("button");
    method.type = "button";
    method.id = "vo-method";
    method.className = "hz-linkbtn";
    method.textContent = "How this estimate works";
    ui.hud.insertBefore(method, ui.disc);
    paintPreset();
    return ui;
  }

  function applyPreset(id) {
    var p = PRESETS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    st.preset = p.id;
    st.name = p.name;
    st.vei = p.vei;
    st.volumeKm3 = p.volumeKm3 > 0 ? p.volumeKm3 : 0;
    st.windDeg = p.windDeg;
    st.windMs = p.windMs;
    st.hours = p.hours;
    st.aim = { lon: p.lon, lat: p.lat };
    st.run = null;
    st.playing = false;
    st.hour = 0;
    if (ui) ui.hideCard();
    draw();
    renderHud();
  }
  function applyGvp(index) {
    var v = st.volcanoes && st.volcanoes[index];
    if (!v) return;
    st.preset = "gvp";
    st.name = v.name;
    st.volumeKm3 = 0;
    st.aim = { lon: v.lon, lat: v.lat };
    st.run = null;
    st.playing = false;
    st.hour = 0;
    if ($("vo-hits")) $("vo-hits").textContent = "";
    if (ui) ui.hideCard();
    draw();
    renderHud();
  }
  function paintPreset() {
    if (!drop) return;
    var cur = PRESETS.filter(function (p) { return p.id === st.preset; })[0];
    var label = cur && !HIST_DUP[cur.id] ? { name: cur.name, sub: "VEI " + cur.vei } : { name: curHist() ? "Choose a preset" : (st.name || "Choose a vent"), sub: curHist() ? "Historical eruption below" : (st.preset === "gvp" ? "From the volcano list" : "Click the map or search") };
    drop.render({
      items: PRESETS.filter(function (p) { return !HIST_DUP[p.id]; }).map(function (p) { return { id: p.id, name: p.name, sub: "VEI " + p.vei }; }),
      selected: st.preset,
      label: label
    });
  }
  function paintHits() {
    var host = $("vo-hits");
    if (!host) return;
    host.textContent = "";
    var q = ($("vo-find") && $("vo-find").value || "").trim().toLowerCase();
    if (!st.volcanoes) {
      host.textContent = st.listError ? "The volcano list did not load. Use a preset or click the map." : "Loading the volcano list…";
      return;
    }
    if (q.length < 2) return;
    var shown = 0;
    var i;
    for (i = 0; i < st.volcanoes.length && shown < 8; i += 1) {
      var v = st.volcanoes[i];
      if ((v.name + " " + v.region).toLowerCase().indexOf(q) < 0) continue;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hz-linkbtn vo-hit";
      b.setAttribute("data-vo-gvp", String(i));
      b.textContent = v.name;
      host.appendChild(b);
      shown += 1;
    }
    if (!shown) {
      var empty = document.createElement("p");
      empty.className = "hz-place";
      empty.textContent = "No name match. Try fewer letters, or click the map.";
      host.appendChild(empty);
    }
  }
  function onGeometry() {
    if (st.run && st.aim) {
      st.run.vei = st.vei;
      st.run.volumeKm3 = currentVolume() > 0 ? currentVolume() : classVolume(st.vei);
      st.run.surveyed = st.volumeKm3 > 0;
      st.run.windMs = st.windMs;
      st.run.windDeg = st.windDeg;
      st.run.geo = finalGeo();
      st.run.popStatus = "loading";
      st.run.people = {};
      lookupSoon(st.run);
    }
    draw();
    renderHud();
  }

  function renderHud() {
    if (!ui) return;
    ui.hud.hidden = !st.on || st.hudClosed;
    ui.reopen.hidden = !st.on || !st.hudClosed;
    root.GsaSimCommon.syncPressed("volcano", st.on);
    var counts = document.querySelectorAll('[data-sim-count="volcano"]');
    for (var c = 0; c < counts.length; c += 1) counts[c].textContent = "VEI 2–7";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e2) {} }
    if ($("vo-vei")) $("vo-vei").value = String(st.vei);
    if ($("vo-wind")) $("vo-wind").value = String(st.windMs);
    if ($("vo-dir")) $("vo-dir").value = String(Math.round(st.windDeg) % 360);
    if ($("vo-hrs")) $("vo-hrs").value = String(st.hours);
    if ($("vo-vei-v")) $("vo-vei-v").textContent = String(st.vei);
    if ($("vo-wind-v")) $("vo-wind-v").textContent = st.windMs + " m/s";
    if ($("vo-dir-v")) $("vo-dir-v").textContent = Math.round(st.windDeg) % 360 + "°";
    if ($("vo-hrs-v")) $("vo-hrs-v").textContent = st.hours + " h";
    var evacBtns = ui.inputs.querySelectorAll("[data-vo-evac]");
    for (var i = 0; i < evacBtns.length; i += 1) {
      var on = (evacBtns[i].getAttribute("data-vo-evac") === "1") === st.evacuated;
      evacBtns[i].classList.toggle("on", on);
      evacBtns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    paintPreset();
    paintHist();
    var geo = st.run ? st.run.geo : finalGeo();
    var place = "Click the globe to set the vent. Drag the handle to turn the wind. Ash blows toward that heading.";
    if (st.aim) {
      var where = root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(st.aim.lon, st.aim.lat) : (st.aim.lat.toFixed(2) + ", " + st.aim.lon.toFixed(2));
      place = "Location: " + (st.name ? st.name + ", " : "") + where + ". Wind toward " + (Math.round(st.windDeg) % 360) + "°.";
      if (st.volumeKm3 > 0) place += " Volume is the published bulk for this preset.";
      else place += " Volume is the VEI class midpoint, not a surveyed volume.";
    }
    ui.place.textContent = place;
    var fan = "Set a vent to draw the ash.";
    if (geo && geo.bands.cm1.fullKm > 0) {
      var shown = scenario({
        vei: st.vei, volumeKm3: currentVolume(), windMs: st.windMs, windDeg: st.windDeg, hours: st.hours,
        frac: st.run ? timeFrac() : 1
      });
      var b = shown.bands.cm1;
      fan = "1 cm ash: " + b.downKm.toFixed(0) + " km downwind, " + b.upKm.toFixed(0) + " km upwind.";
      if (shown.bands.cm10.km > 0) fan += " 10 cm reaches " + shown.bands.cm10.downKm.toFixed(0) + " km downwind.";
    }
    if ($("vo-fan")) $("vo-fan").textContent = fan;
    ui.go.disabled = !st.aim;
    ui.results.disabled = !st.run || st.run.popStatus === "loading";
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
    var hours = st.run.hours;
    ui.readout.textContent = st.hour.toFixed(1) + " h into a " + hours + " h eruption";
    if (document.activeElement !== ui.scrub) ui.scrub.value = String(Math.round(timeFrac() * 1000));
    ui.counter.innerHTML = root.GsaSimCommon.counterHtml(liveCounts(), st.run.popStatus, { note: liveNote() });
  }
  function liveCounts() {
    var run = st.run;
    if (!run || !run.geo) return {};
    return toll(run.people, areaFracs(run.geo, timeFrac()), run.evacuated);
  }

  function color(hex, a) {
    return root.Cesium.Color.fromCssColorString(hex).withAlpha(a == null ? 1 : a);
  }
  function positions(flat) {
    var C = root.Cesium;
    return (flat || []).map(function (p) { return C.Cartesian3.fromDegrees(p[0], p[1]); });
  }
  function vent() {
    if (st.aim) return st.aim;
    if (st.run) return { lon: st.run.lon, lat: st.run.lat };
    return null;
  }
  function draw() {
    clearEnts();
    var C = root.Cesium;
    var at = vent();
    if (!at || !C) { fxUpdate(); return; }
    var frac = st.run ? timeFrac() : 1;
    var geo = scenario({
      vei: st.vei, volumeKm3: currentVolume(), windMs: st.windMs, windDeg: st.windDeg, hours: st.hours, frac: frac
    });
    var style = [
      ["mm1", "#d9cfc3", 0.12],
      ["cm1", "#c4a484", 0.16],
      ["cm10", "#a67c52", 0.2],
      ["cm30", "#6e543c", 0.28]
    ];
    style.forEach(function (s) {
      var km = geo.bands[s[0]].km;
      if (!(km > 0.2)) return;
      var flat = ring(at.lon, at.lat, st.windDeg, km, st.windMs);
      var pos = positions(flat);
      if (pos.length < 4) return;
      addEnt({
        polygon: { hierarchy: new C.PolygonHierarchy(pos), material: color(s[1], s[2]), outline: false }
      });
      addEnt({ polyline: { positions: pos, width: 2, material: color(s[1], 0.95) } });
    });
    if (geo.pdcKm > 0.2) {
      addEnt({
        polyline: { positions: positions(circle(at.lon, at.lat, geo.pdcKm)), width: 2, material: color("#e08a3c", 0.95) }
      });
    }
    addEnt({
      position: C.Cartesian3.fromDegrees(at.lon, at.lat),
      point: { pixelSize: 10, color: color("#0b1218", 0.7), outlineColor: color("#e08a3c", 1), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
    var reach = 28;
    var tip = dest(at.lon, at.lat, st.windDeg, reach);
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
    if (handle) handle._vo = "handle";
    fxUpdate();
    requestRender();
  }


  // ------------------------------------------------------------------ eruption picture
  // Will's animated volcano, as one transparent sprite sheet (30 frames, outer
  // background removed). The sheet is sliced into canvases once and shown on one
  // BillboardCollection by flipping frames (like the tornado). It sits on top of the
  // ash bands, follows VEI and the playhead, and never changes the ash math.
  var VOLCANO_SHEET = "/images/volcano-eruption.webp?v=20261211wi2";
  var FX = { frames: null, coll: null, bbs: [], idx: -1, W: 328, H: 192, N: 30, fps: 5, hidden: false, img: null, loading: false, failed: false };
  function isPhone() { return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 800px)").matches; }
  function loadSheet() {
    if (FX.frames || FX.loading || FX.failed || typeof Image === "undefined") return;
    FX.loading = true;
    var img = new Image();
    img.onload = function () {
      FX.loading = false;
      var n = Math.max(1, Math.round(img.naturalWidth / FX.W));
      FX.H = img.naturalHeight; FX.N = n;
      var frames = [];
      for (var i = 0; i < n; i += 1) {
        var c = document.createElement("canvas");
        c.width = FX.W; c.height = FX.H;
        c.getContext("2d").drawImage(img, i * FX.W, 0, FX.W, FX.H, 0, 0, FX.W, FX.H);
        frames.push(c);
      }
      FX.frames = frames;
      if (st.on && st.run) draw();
    };
    img.onerror = function () { FX.loading = false; FX.failed = true; };
    img.src = VOLCANO_SHEET;
  }
  function fxEnsure() {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C || FX.coll) return Boolean(FX.coll);
    if (!FX.frames) { loadSheet(); return false; }
    FX.coll = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    FX.bbs = FX.frames.map(function (cv, i) {
      return FX.coll.add({
        id: { _voFx: i }, image: cv, show: false,
        verticalOrigin: C.VerticalOrigin.BOTTOM,
        sizeInMeters: true, width: 1000, height: 1000 * FX.H / FX.W,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      });
    });
    // Size is set every frame from the camera (like the tornado funnel), so the
    // eruption keeps its real-world size and shrinks as the camera zooms out.
    if (!FX.pre) FX.pre = v.scene.preRender.addEventListener(function () { fxLayout(); });
    return true;
  }
  function fxClear() {
    var v = viewer();
    if (FX.coll && v) { try { v.scene.primitives.remove(FX.coll); } catch (e) {} }
    if (FX.pre) { try { FX.pre(); } catch (e2) {} FX.pre = null; }
    FX.coll = null; FX.bbs = []; FX.idx = -1; FX.pose = null; FX.px = 0;
    requestRender();
  }
  function fxActive() {
    return Boolean(st.on && st.run && !FX.hidden && (st.playing || st.hour > 0));
  }
  // Zoom sizing, the tornado pattern: real-world meters up close, a ~70 px floor at
  // city and regional zoom that eases down past 100 km and hides at 1,500-2,000 km.
  var FX_MIN_PX = 70, FX_TAPER_M = 100000, FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000;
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
  function fxMinPx(camH) {
    if (!(camH > 0) || camH <= FX_TAPER_M) return FX_MIN_PX;
    if (camH >= FX_HIDE_1) return 0;
    // Past 100 km the floor falls with distance, so the picture never gets bigger than the globe around it.
    return FX_MIN_PX * FX_TAPER_M / camH;
  }
  function fxLayout() {
    var pose = FX.pose, C = root.Cesium;
    if (!pose || !FX.bbs.length || !C) return;
    var b = FX.bbs[pose.idx];
    if (!b) return;
    var mpp = fxMpp(pose.pos), camH = fxCamHeight();
    var realPx = mpp > 0 ? pose.worldH / mpp : 0;
    var px = Math.max(realPx, fxMinPx(camH));
    var distFade = 1;
    if (camH >= FX_HIDE_1 || px <= 2) distFade = 0;
    else if (px < 8) distFade = (px - 2) / 6;
    else if (camH >= FX_HIDE_0) {
      var u = Math.min(1, (camH - FX_HIDE_0) / (FX_HIDE_1 - FX_HIDE_0));
      distFade = 1 - u * u * (3 - 2 * u);
    }
    FX.px = distFade > 0 ? px : 0; FX.camH = camH; FX.mpp = mpp;
    var drawH = mpp > 0 ? px * mpp : pose.worldH;
    b.show = distFade > 0;
    b.position = pose.pos;
    b.width = drawH * FX.W / FX.H;
    b.height = drawH;
    // The sheet is cropped so the foot of the mountain is the bottom edge: it stands on the vent point.
    b.color = C.Color.WHITE.withAlpha(pose.fade * distFade);
  }
  function fxUpdate() {
    if (!fxActive()) { if (FX.coll) fxClear(); return; }
    var C = root.Cesium;
    var at = { lon: st.run.lon, lat: st.run.lat };
    if (!fxEnsure()) return;
    var p = timeFrac();
    // The column grows over the first fifth of the run, then holds; size follows VEI.
    // Picture size only (km of sprite height), not the ash math.
    var grow = 0.7 + 0.3 * Math.min(1, p / 0.2);
    var worldH = 12000 * Math.pow(1.4, clamp(st.run.vei, 2, 7) - 2) * grow;
    var idx = Math.floor((performance.now() / 1000) * FX.fps) % FX.N;
    if (!st.playing && FX.idx >= 0) idx = FX.idx;
    for (var i = 0; i < FX.bbs.length; i += 1) if (i !== idx) FX.bbs[i].show = false;
    FX.pose = { idx: idx, pos: C.Cartesian3.fromDegrees(at.lon, at.lat), worldH: worldH, fade: p >= 1 ? 0.8 : 1 };
    FX.idx = idx;
    fxLayout();
    requestRender();
  }

  // ------------------------------------------------------------------ eruption sound
  var VOLCANO_SOUND = "/sounds/volcano-eruption.mp3?v=20261211vo2";
  var snd = null;
  function soundSync() {
    if (!snd) return;
    snd.sync(Boolean(st.on && st.run && st.playing && !FX.hidden));
  }
  function liveNote() {
    var run = st.run;
    if (!run || !run.geo) return "";
    var f = timeFrac();
    var shown = scenario({ vei: run.vei, volumeKm3: currentVolume(), windMs: run.windMs, windDeg: run.windDeg, hours: run.hours, frac: f });
    var note = "Hour " + st.hour.toFixed(1) + " of " + run.hours + ". ";
    if (shown.bands.cm1.downKm > 0) note += "1 cm ash has reached " + shown.bands.cm1.downKm.toFixed(0) + " km downwind";
    else note += "Ash is just leaving the vent";
    note += f >= 1 ? " (full footprint). " : " and is still spreading. ";
    note += run.evacuated
      ? "Evacuation is on: deaths near the vent are lower and more people are displaced."
      : "Not evacuated: switch on Evacuated to see deaths fall and displaced rise.";
    return note;
  }

  // ------------------------------------------------------------------ historical eruptions
  // Real eruptions from volcano-history.js. Picking one flies to the real vent, loads the closest
  // VEI, wind and duration, and plays the eruption there with the existing ash bands, picture and
  // sound. A green point marks a place the eruption hit. The ash, flow and casualty math are unchanged.
  var HX = { ents: [] };
  var HIST_DUP = { tambora: 1, vesuvius: 1 };
  function histList() { return root.GsaVolcanoHistory || []; }
  function histById(id) { var L = histList(); for (var i = 0; i < L.length; i += 1) if (L[i].id === id) return L[i]; return null; }
  function curHist() { return st.hist && st.hist !== "custom" ? histById(st.hist) : null; }
  function hxAdd(o) { var v = viewer(); if (!v) return null; var e = v.entities.add(o); HX.ents.push(e); return e; }
  function hxClear() {
    var v = viewer();
    if (v) HX.ents.forEach(function (e) { try { v.entities.remove(e); } catch (err) {} });
    HX.ents = [];
    requestRender();
  }
  function drawMark(h) {
    var C = root.Cesium;
    if (!C || !viewer() || !h.mark || !h.mark.ll) return;
    var lon = h.mark.ll[1], lat = h.mark.ll[0];
    hxAdd({ position: C.Cartesian3.fromDegrees(lon, lat),
      point: { pixelSize: 9, color: color("#12b76a", 1), outlineColor: color("#0b1218", 1), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: h.mark.label, font: "12px 'IBM Plex Mono', monospace", fillColor: color("#d7e6ea", 1), outlineColor: color("#0b1218", 1), outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, -8), disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    requestRender();
  }
  function histViewKm(h) {
    var geo = finalGeo();
    var r = geo ? clamp(geo.bands.cm1.downKm * 0.7, 25, 700) : 60;
    if (h.mark && h.mark.ll) {
      var dy = (h.mark.ll[0] - h.site[0]) * 111.2, dx = (h.mark.ll[1] - h.site[1]) * 111.2 * Math.cos(h.site[0] * Math.PI / 180);
      r = Math.max(r, Math.sqrt(dx * dx + dy * dy) * 1.4);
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
  function applyHist(id) {
    var h = histById(id);
    if (!h) {
      var was = Boolean(curHist());
      leaveHist();
      if (was) { st.run = null; st.playing = false; st.hour = 0; if (snd) snd.stop(); fxClear(); if (ui) ui.hideCard(); draw(); }
      renderHud();
      return false;
    }
    hxClear();
    if (snd) snd.stop();
    fxClear();
    st.hist = h.id;
    var seq = (st.histSeq += 1);
    st.preset = "hist";
    st.name = h.name;
    st.vei = clamp(Math.round(num(h.sim.vei, 5)), 2, 7);
    st.volumeKm3 = h.sim.volumeKm3 > 0 ? Number(h.sim.volumeKm3) : 0;
    st.windDeg = ((num(h.sim.windDeg, 90) % 360) + 360) % 360;
    st.windMs = clamp(Math.round(num(h.sim.windMs, 10)), 0, 40);
    st.hours = clamp(Math.round(num(h.sim.hours, 12)), 1, 72);
    st.aim = { lon: h.site[1], lat: h.site[0] };
    st.run = null;
    st.playing = false;
    st.hour = 0;
    st.hudClosed = false;
    FX.hidden = false;
    if (ui) ui.hideCard();
    draw();
    drawMark(h);
    renderHud();
    var info = $("vo-hist");
    if (info) { try { info.scrollTop = 0; } catch (e) {} }
    flyHist(h, function () {
      if (seq !== st.histSeq || !curHist()) return;
      if (st.on) runAtAim();
    });
    return true;
  }
  function histHtml(h) {
    var f = function (k, v) { return v ? "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>" : ""; };
    var set = "VEI " + h.sim.vei + ", wind " + h.sim.windMs + " m/s toward " + h.sim.windDeg + "°, " + h.sim.hours + " h" +
      (h.sim.volumeKm3 > 0 ? ", " + h.sim.volumeKm3 + " km³ published bulk" : ", VEI class midpoint volume");
    var rows = f("Date", h.date) + f("Location", h.location) + f("Elevation", h.elevation) + f("VEI", h.vei) +
      f("Eruption", h.style) + f("Deaths", h.deaths) + f("Cause", h.causes) + f("Effects", h.effects) +
      f("Aftermath", h.aftermath) + f("Simulator settings", set);
    var note = "The green point marks a place the eruption hit. The ash bands, flow circle, picture and counts are the simulator at the closest settings with today's population, not the historical toll. Lahars, tsunamis, lava and gas are not modelled.";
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
        label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical eruptions" }
      });
    }
    var info = $("vo-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-vo-hist") !== key) { info.setAttribute("data-vo-hist", key); info.innerHTML = h ? histHtml(h) : ""; }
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
      if (!st.on || !vent()) return;
      var hits = [];
      try { hits = v.scene.drillPick(ev.position, 6) || []; } catch (e) { hits = []; }
      var onHandle = hits.some(function (hit) { return hit && hit.id && hit.id._vo === "handle"; });
      if (!onHandle) return;
      st.drag = { moved: false };
      v.scene.screenSpaceCameraController.enableInputs = false;
    }, C.ScreenSpaceEventType.LEFT_DOWN);
    h.setInputAction(function (ev) {
      if (!st.drag) return;
      var at = vent();
      var g = groundAt(ev.endPosition || ev.position);
      if (!at || !g) return;
      st.drag.moved = true;
      st.windDeg = bearing(at, g);
      if (st.run) { st.run.windDeg = st.windDeg; }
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
      lon: st.aim.lon, lat: st.aim.lat, name: st.name, vei: st.vei,
      volumeKm3: currentVolume() > 0 ? currentVolume() : classVolume(st.vei),
      surveyed: st.volumeKm3 > 0, windMs: st.windMs, windDeg: st.windDeg,
      hours: st.hours, evacuated: st.evacuated, geo: finalGeo(),
      people: {}, popStatus: "loading"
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
    var geo = run.geo;
    var out = [];
    if (geo.pdcFullKm > 0.2) {
      out.push({ id: "pdc", ring: circle(run.lon, run.lat, geo.pdcFullKm), areaKm2: Math.PI * geo.pdcFullKm * geo.pdcFullKm });
    }
    BANDS.forEach(function (b) {
      var km = geo.bands[b.id].fullKm;
      if (!(km > 0.2)) return;
      out.push({
        id: b.id,
        ring: ring(run.lon, run.lat, run.windDeg, km, run.windMs),
        areaKm2: Math.PI * km * km
      });
    });
    return out;
  }
  function lookup(run) {
    var seq = ++st.popSeq;
    var pieces = piecesFor(run);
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
      run.people = { pdc: map.pdc || 0, cm30: map.cm30 || 0, cm10: map.cm10 || 0, cm1: map.cm1 || 0, mm1: map.mm1 || 0 };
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
    var geo = run.geo;
    var vol = run.surveyed ? geo.volumeKm3.toFixed(2) + " km³ published bulk" : geo.volumeKm3.toFixed(2) + " km³, VEI class midpoint";
    var rows = C.row("Volcano", run.name || "Clicked vent") +
      C.row("VEI", String(geo.vei)) +
      C.row("Ash volume", vol) +
      C.row("Wind", geo.windMs + " m/s toward " + Math.round(geo.windDeg) + "°") +
      C.row("Flow circle", geo.pdcFullKm.toFixed(1) + " km") +
      C.row("30 cm downwind", geo.bands.cm30.downKm.toFixed(0) + " km") +
      C.row("10 cm downwind", geo.bands.cm10.downKm.toFixed(0) + " km") +
      C.row("1 cm downwind", geo.bands.cm1.downKm.toFixed(0) + " km") +
      C.row("1 mm downwind", geo.bands.mm1.downKm.toFixed(0) + " km") +
      C.row("1 cm area", Math.round(geo.oneCmAreaKm2).toLocaleString("en-US") + " km²");
    if (run.popStatus === "error") {
      rows += C.row("People, deaths, buildings", "Unavailable");
    } else {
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
    var note = "<p>Evacuation " + (st.run.evacuated ? "is on, so deaths near the vent are lower and more people are counted as displaced." : "is off.") + "</p>";
    note += "<p>Lahars and lava are not modelled. A directed blast is not a circle. The flow circle is a wide range around published runout, not a path down one valley.</p>";
    if (!st.run.surveyed) note += "<p>This volume is the midpoint of the VEI class, not a surveyed deposit.</p>";
    var counts = liveCounts();
    var top = '<div class="hz-counter">' + root.GsaSimCommon.counterHtml(counts, st.run.popStatus, { note: liveNote() }) + "</div>";
    ui.showCard("Full results", "#c4a484", top + "<dl class=\"hz-facts\">" + factRows(st.run, counts) + "</dl>" + note);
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
    return fetch("/sims/volcano.json").then(function (r) { return r.json(); }).then(function (d) {
      st.data = d;
      if (ui && d.disclaimer) ui.disc.textContent = d.disclaimer;
      return d;
    }, function () { return null; });
  }
  function loadVolcanoes() {
    if (st.volcanoes || st.listError) return Promise.resolve(st.volcanoes);
    return fetch("/layers-data/snapshots/gvp-holocene.json").then(function (r) { return r.json(); }).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error("list");
      st.volcanoes = [];
      rows.forEach(function (row, i) {
        if (!row || row.length < 4 || !Number.isFinite(Number(row[0])) || !Number.isFinite(Number(row[1]))) return;
        st.volcanoes.push({ i: i, lat: Number(row[0]), lon: Number(row[1]), name: String(row[2] || ""), region: String(row[3] || "") });
      });
      paintHits();
      return st.volcanoes;
    }, function () {
      st.listError = true;
      paintHits();
      return null;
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
      bindDrag();
      loadData();
      loadVolcanoes();
      renderHud();
    } else {
      st.on = false;
      st.playing = false;
      st.run = null;
      st.aim = null;
      leaveHist();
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
    return hits.some(function (hit) { return hit && hit.id && hit.id._vo; });
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    if (ownsPick(position)) return true;
    var g = groundAt(position);
    if (!g) return false;
    leaveHist();
    st.aim = g;
    st.name = "";
    st.preset = "custom";
    st.volumeKm3 = 0;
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
    root.GsaSimRegistry.register("volcano", {
      init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
      hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick
    });
  }
  root.GsaVolcanoSim = {
    init: init, setActive: setActive, isOn: function () { return st.on; }, clearAll: clearAll,
    hideHud: hideHud, ownsPick: ownsPick, handleClick: handleClick,
    model: root.GsaVolcanoModel,
    setAim: function (lon, lat) {
      st.aim = { lon: lon, lat: lat };
      draw();
      renderHud();
    },
    seek: seek, play: play, pause: pause,
    history: { list: histList, apply: applyHist, current: function () { return st.hist; } },
    debug: function () {
      return { playing: st.playing, hour: st.hour, fx: Boolean(FX.coll), fxFrame: FX.idx, fxHidden: FX.hidden, fxPx: Math.round(FX.px || 0), fxCamH: Math.round(FX.camH || 0), fxMeters: Math.round((FX.px || 0) * (FX.mpp || 0)), soundPlaying: Boolean(snd && snd.playing()), soundMuted: Boolean(snd && snd.muted()) };
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
