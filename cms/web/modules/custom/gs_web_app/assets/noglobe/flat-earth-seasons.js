/* Global Status: seasons on the Flat Earth disc.
 *
 * Lazy-loaded by flat-earth-boot.js with the other Flat Earth files. See docs/flat-earth/seasons-HOOKUP.md. Nothing is drawn until the user
 * turns Seasons on, and only while the Flat Earth view is active.
 *
 * Disc contract (same as flat-earth-proj.js): R = 6378137,
 *   c = pi/2 - lat; x = R*c*sin(lon); y = -R*c*cos(lon); rim x^2+y^2 <= (pi*R)^2.
 * Sun angles are the NOAA solar-calculator series (Spencer 1971), year length 365.
 * "Observed" draws geometric sun elevation. "Flat model" draws a circular spotlight.
 * Neither label asserts that its picture is a fact.
 *
 * Original code for this project.
 */
(function (root, factory) {
  var api = factory(typeof globalThis !== "undefined" ? globalThis : this);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GsaFlatEarthSeasons = api.GsaFlatEarthSeasons;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var R = 6378137;
  var RIM = Math.PI * R;
  var D2R = Math.PI / 180;
  var R2D = 180 / Math.PI;
  var OBL = 23.44;
  var ARCTIC = 66.56;
  var TRUE_HORIZON = -0.833;
  var CIVIL = -6;
  var FULL_NIGHT = -12;
  // Illustrative spotlight. Sources do not publish one agreed radius.
  // 10,000 km is about the equator ring on this disc. June's path can cover
  // the centre; December's path cannot. It is not fitted to measured day length.
  var LIGHT_RADIUS_M = 10000000;
  var LIGHT_EDGE_M = 80000;
  var SUN_HEIGHT_KM = 4828;
  var YEAR = 2027;
  var MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MARKS = [
    { doy: 79, name: "March equinox" },
    { doy: 172, name: "June solstice" },
    { doy: 266, name: "September equinox" },
    { doy: 356, name: "December solstice" }
  ];

  function gamma(doy, hour) {
    return (2 * Math.PI / 365) * ((doy - 1) + (hour - 12) / 24);
  }
  function declinationRad(doy, hour) {
    var g = gamma(doy, hour), g2 = 2 * g, g3 = 3 * g;
    return 0.006918
      - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
      - 0.006758 * Math.cos(g2) + 0.000907 * Math.sin(g2)
      - 0.002697 * Math.cos(g3) + 0.00148 * Math.sin(g3);
  }
  function equationOfTimeMin(doy, hour) {
    var g = gamma(doy, hour), g2 = 2 * g;
    return 229.18 * (0.000075
      + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
      - 0.014615 * Math.cos(g2) - 0.040849 * Math.sin(g2));
  }
  function declinationDeg(doy, hour) { return declinationRad(doy, hour) * R2D; }
  function wrapLon(lon) {
    var l = ((lon + 180) % 360 + 360) % 360 - 180;
    return l === -180 ? 180 : l;
  }
  function subsolar(doy, hour) {
    var decl = declinationDeg(doy, hour);
    var eqt = equationOfTimeMin(doy, hour);
    var lon = wrapLon((720 - hour * 60 - eqt) / 4);
    return { decl: decl, lat: decl, lon: lon, eqtime: eqt };
  }
  function forward(lonDeg, latDeg) {
    var c = Math.PI / 2 - latDeg * D2R;
    var t = lonDeg * D2R;
    return { x: R * c * Math.sin(t), y: -R * c * Math.cos(t) };
  }
  function inverse(x, y) {
    var r2 = x * x + y * y;
    if (r2 > RIM * RIM + 1) return undefined;
    var rho = Math.sqrt(r2);
    var c = Math.min(Math.PI, rho / R);
    var lat = (Math.PI / 2 - c) * R2D;
    var lon = rho === 0 ? 0 : Math.atan2(x, -y) * R2D;
    return { lon: wrapLon(lon), lat: lat };
  }
  function rhoOfLat(latDeg) { return R * (Math.PI / 2 - latDeg * D2R); }
  function altDeg(latDeg, declDeg, cosH) {
    var la = latDeg * D2R, d = declDeg * D2R;
    var s = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * cosH;
    return Math.asin(Math.max(-1, Math.min(1, s))) * R2D;
  }
  function altNoonDeg(latDeg, declDeg) { return altDeg(latDeg, declDeg, 1); }
  function altMidnightDeg(latDeg, declDeg) { return altDeg(latDeg, declDeg, -1); }
  function hourAngleDeg(latDeg, declRad, zenithDeg) {
    var lat = latDeg * D2R;
    var cLat = Math.cos(lat);
    if (Math.abs(cLat) < 1e-10) return null;
    var cosHa = Math.cos(zenithDeg * D2R) / (cLat * Math.cos(declRad)) - Math.tan(lat) * Math.tan(declRad);
    if (cosHa < -1 || cosHa > 1) return null;
    return Math.acos(cosHa) * R2D;
  }
  function doyOf(month, day) {
    if (month === 2 && day > 28) day = 28;
    var n = day;
    for (var i = 0; i < month - 1; i++) n += MD[i];
    return n;
  }
  function dateOfDoy(doy) {
    var d = doy, m = 0;
    while (m < 12 && d > MD[m]) { d -= MD[m]; m++; }
    var mm = m + 1;
    return YEAR + "-" + (mm < 10 ? "0" : "") + mm + "-" + (d < 10 ? "0" : "") + d;
  }
  function partsFromEpoch(epoch) {
    var e = ((epoch % 365) + 365) % 365;
    var dayIndex = Math.floor(e);
    var hour = (e - dayIndex) * 24;
    if (hour >= 24) hour = 23.999;
    return { epoch: e, doy: dayIndex + 1, hour: hour, dayIndex: dayIndex };
  }
  function placeDay(lat, lonEast, doy) {
    var decl = declinationDeg(doy, 12);
    if (Math.abs(lat) >= 89.9) {
      var alt = lat >= 0 ? decl : -decl;
      if (alt > TRUE_HORIZON) return { rise: null, set: null, len: 1440 };
      if (alt < TRUE_HORIZON) return { rise: null, set: null, len: 0 };
      return { rise: null, set: null, len: 0 };
    }
    if (altMidnightDeg(lat, decl) > TRUE_HORIZON) return { rise: null, set: null, len: 1440 };
    if (altNoonDeg(lat, decl) < TRUE_HORIZON) return { rise: null, set: null, len: 0 };
    var ha = hourAngleDeg(lat, decl * D2R, 90.833);
    if (ha === null) {
      return altNoonDeg(lat, decl) > 0 ? { rise: null, set: null, len: 1440 } : { rise: null, set: null, len: 0 };
    }
    function clock(hour, sign, fallbackHa) {
      var eqt = equationOfTimeMin(doy, hour);
      var d2 = declinationRad(doy, hour);
      var ha2 = hourAngleDeg(lat, d2, 90.833);
      if (ha2 === null) ha2 = fallbackHa;
      return 720 - 4 * (lonEast + sign * ha2) - eqt;
    }
    var eqt0 = equationOfTimeMin(doy, 12);
    var rise0 = 720 - 4 * (lonEast + ha) - eqt0;
    var set0 = 720 - 4 * (lonEast - ha) - eqt0;
    var rise = clock((((rise0 % 1440) + 1440) % 1440) / 60, 1, ha);
    var set = clock((((set0 % 1440) + 1440) % 1440) / 60, -1, ha);
    return { rise: Math.round(rise), set: Math.round(set), len: Math.round(8 * ha) };
  }
  function yearSeason(lat, kind) {
    var flags = [];
    var doy;
    for (doy = 1; doy <= 365; doy++) {
      var decl = declinationDeg(doy, 12);
      var on = false;
      if (kind === "midnight") on = altMidnightDeg(lat, decl) > TRUE_HORIZON;
      else if (kind === "polar") on = altNoonDeg(lat, decl) < TRUE_HORIZON;
      else if (kind === "civilLight") on = altMidnightDeg(lat, decl) > CIVIL;
      else on = altNoonDeg(lat, decl) < CIVIL;
      flags.push(on);
    }
    var ranges = [], i = 0;
    while (i < 365) {
      if (!flags[i]) { i++; continue; }
      var a = i;
      while (i < 365 && flags[i]) i++;
      ranges.push([a + 1, i]);
    }
    var days = 0;
    ranges.forEach(function (r) { days += r[1] - r[0] + 1; });
    var wraps = ranges.length >= 2 && ranges[0][0] === 1 && ranges[ranges.length - 1][1] === 365;
    var startDoy = null, endDoy = null;
    if (ranges.length) {
      if (wraps) {
        startDoy = ranges[ranges.length - 1][0];
        endDoy = ranges[0][1];
      } else {
        var best = ranges[0];
        ranges.forEach(function (r) { if (r[1] - r[0] > best[1] - best[0]) best = r; });
        startDoy = best[0];
        endDoy = best[1];
      }
    }
    return {
      days: days,
      wraps: wraps,
      start: startDoy ? dateOfDoy(startDoy) : null,
      end: endDoy ? dateOfDoy(endDoy) : null,
      ranges: ranges.map(function (r) { return [dateOfDoy(r[0]), dateOfDoy(r[1])]; })
    };
  }
  function flatDayHours(latDeg, declDeg) {
    var d = Math.abs(rhoOfLat(latDeg));
    var S = Math.abs(rhoOfLat(declDeg));
    var L = LIGHT_RADIUS_M;
    if (d < 1) return S <= L ? 24 : 0;
    var cosArg = (d * d + S * S - L * L) / (2 * d * S);
    if (cosArg <= -1) return 24;
    if (cosArg >= 1) return 0;
    return 24 * (Math.acos(cosArg) / Math.PI);
  }
  function edgeFromPole(pole, pred) {
    if (!pred(pole)) return null;
    var dir = pole > 0 ? -1 : 1;
    var lat = pole;
    var guard = 0;
    while (guard < 400 && Math.abs(lat + dir) <= 90 && pred(lat + dir)) {
      lat += dir;
      guard++;
    }
    if (pred(Math.max(-90, Math.min(90, lat + dir)))) return null;
    var a = lat, b = lat + dir;
    var n;
    for (n = 0; n < 24; n++) {
      var m = (a + b) / 2;
      if (pred(m)) a = m; else b = m;
    }
    return a;
  }
  function daylightEdges(decl) {
    var out = [];
    function push(pole, pred) {
      if (!pred(pole)) return;
      var edge = edgeFromPole(pole, pred);
      if (edge === null || Math.abs(edge) > 89.95) return;
      out.push(edge);
    }
    push(90, function (lat) { return altMidnightDeg(lat, decl) > TRUE_HORIZON; });
    push(-90, function (lat) { return altMidnightDeg(lat, decl) > TRUE_HORIZON; });
    return out;
  }
  function darknessEdges(decl) {
    var out = [];
    function push(pole) {
      var pred = function (lat) { return altNoonDeg(lat, decl) < TRUE_HORIZON; };
      if (!pred(pole)) return;
      var edge = edgeFromPole(pole, pred);
      if (edge === null || Math.abs(edge) > 89.95) return;
      out.push(edge);
    }
    push(90);
    push(-90);
    return out;
  }
  function fmtLat(lat) {
    var hemi = lat >= 0 ? "N" : "S";
    return Math.abs(lat).toFixed(1) + "°" + hemi;
  }
  function capSentence(decl) {
    var bits = ["Subsolar " + fmtLat(decl)];
    var dayN = daylightEdges(decl).filter(function (x) { return x > 0; })[0];
    var dayS = daylightEdges(decl).filter(function (x) { return x < 0; })[0];
    var nightN = darknessEdges(decl).filter(function (x) { return x > 0; })[0];
    var nightS = darknessEdges(decl).filter(function (x) { return x < 0; })[0];
    if (dayN !== undefined) bits.push("24 h daylight " + fmtLat(dayN) + "–90°N");
    if (dayS !== undefined) bits.push("24 h daylight 90°S–" + fmtLat(dayS));
    if (nightN !== undefined) bits.push("24 h darkness " + fmtLat(nightN) + "–90°N");
    if (nightS !== undefined) bits.push("24 h darkness 90°S–" + fmtLat(nightS));
    if (bits.length === 1) bits.push("No 24 h daylight or darkness");
    return bits.join(" · ");
  }

  var solar = {
    R: R, RIM: RIM, OBL: OBL, ARCTIC: ARCTIC,
    TRUE_HORIZON: TRUE_HORIZON, CIVIL: CIVIL, FULL_NIGHT: FULL_NIGHT,
    LIGHT_RADIUS_M: LIGHT_RADIUS_M, SUN_HEIGHT_KM: SUN_HEIGHT_KM, YEAR: YEAR,
    declinationRad: declinationRad, declinationDeg: declinationDeg,
    equationOfTimeMin: equationOfTimeMin, subsolar: subsolar,
    forward: forward, inverse: inverse, rhoOfLat: rhoOfLat,
    altNoonDeg: altNoonDeg, altMidnightDeg: altMidnightDeg,
    placeDay: placeDay, yearSeason: yearSeason, flatDayHours: flatDayHours,
    doyOf: doyOf, dateOfDoy: dateOfDoy, daylightEdges: daylightEdges,
    darknessEdges: darknessEdges, capSentence: capSentence
  };

  var state = {
    destroyed: false,
    enabled: false,
    listening: false,
    playing: false,
    mode: "observed",
    speed: 1,
    epoch: 0.5,
    viewer: null,
    layer: null,
    held: false,
    lastDraw: 0,
    lastTs: 0,
    dom: false,
    minimized: false
  };

  function flatActive() {
    try { return !!(root.GsaFlatEarth && root.GsaFlatEarth.isActive && root.GsaFlatEarth.isActive()); }
    catch (e) { return false; }
  }
  function viewerOf() {
    if (state.viewer && !(state.viewer.isDestroyed && state.viewer.isDestroyed())) return state.viewer;
    try {
      if (root.GsaFlatEarth && root.GsaFlatEarth.viewer) return root.GsaFlatEarth.viewer();
    } catch (e) { /* not attached */ }
    return null;
  }
  function currentDate() {
    var p = partsFromEpoch(state.epoch);
    var date = dateOfDoy(p.doy);
    var h = Math.floor(p.hour);
    var mi = Math.floor((p.hour - h) * 60);
    var sec = Math.floor((((p.hour - h) * 60) - mi) * 60);
    return new Date(Date.UTC(YEAR, Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), h, mi, sec));
  }
  function holdingClock() {
    if (!state.destroyed && state.enabled && flatActive()) return true;
    // A test card's own year PLAY (Seasons off) also holds the map clock.
    try { var T = root.GsaFlatEarthTests; return !!(T && T.holdingClock && T.holdingClock()); } catch (e) { return false; }
  }
  function drawingOwnNight() {
    return !state.destroyed && state.enabled && flatActive();
  }
  function holdClock() {
    var v = viewerOf();
    if (!v || !root.Cesium) return;
    v.clock.currentTime = root.Cesium.JulianDate.fromDate(currentDate());
    v.clock.shouldAnimate = false;
    state.held = true;
  }
  function releaseClock() {
    if (!state.held) return;
    state.held = false;
    var v = viewerOf();
    if (v && root.Cesium) {
      try { v.clock.currentTime = root.Cesium.JulianDate.now(); } catch (e) { /* viewer gone */ }
    }
  }
  function ensureCss() {
    if (!root.document || root.document.getElementById("gsa-seasons-css")) return;
    var link = root.document.createElement("link");
    link.id = "gsa-seasons-css";
    link.rel = "stylesheet";
    link.href = window.NGCardImage.asset("flat-earth-seasons.css", "ng20261216p");
    root.document.head.appendChild(link);
  }
  function el(tag, cls, text) {
    var node = root.document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function syncChrome() {
    if (!state.dom) return;
    var active = flatActive();
    var panel = state.panel;
    var pill = state.pill;
    if (!active) {
      panel.hidden = true;
      if (pill) pill.hidden = true;
      return;
    }
    panel.hidden = !state.enabled || state.minimized;
    if (pill) pill.hidden = !state.enabled || !state.minimized;
    var obs = state.panel.querySelector("[data-mode='observed']");
    var flat = state.panel.querySelector("[data-mode='flat']");
    obs.setAttribute("aria-pressed", state.mode === "observed" ? "true" : "false");
    flat.setAttribute("aria-pressed", state.mode === "flat" ? "true" : "false");
    obs.classList.toggle("is-on", state.mode === "observed");
    flat.classList.toggle("is-on", state.mode === "flat");
    var speeds = state.panel.querySelectorAll("[data-speed]");
    for (var i = 0; i < speeds.length; i++) {
      var on = Number(speeds[i].getAttribute("data-speed")) === state.speed;
      speeds[i].classList.toggle("is-on", on);
      speeds[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var plays = state.panel.querySelectorAll("[data-play]");
    for (var j = 0; j < plays.length; j++) {
      plays[j].textContent = state.playing ? "Pause" : "Play";
      plays[j].setAttribute("aria-pressed", state.playing ? "true" : "false");
    }
    if (state.pillPlay) {
      state.pillPlay.textContent = state.playing ? "\u275a\u275a" : "\u25b6";
      state.pillPlay.setAttribute("aria-label", state.playing ? "Pause the Seasons playback" : "Play the Seasons playback");
      state.pillPlay.setAttribute("aria-pressed", state.playing ? "true" : "false");
    }
    var p = partsFromEpoch(state.epoch);
    var date = dateOfDoy(p.doy);
    var h = Math.floor(p.hour);
    var mi = Math.floor((p.hour - h) * 60 + 1e-6);
    if (mi === 60) { mi = 0; h = (h + 1) % 24; }
    var hh = (h < 10 ? "0" : "") + h;
    var mm = (mi < 10 ? "0" : "") + mi;
    var label = date.slice(8) + " " + MONTHS[Number(date.slice(5, 7)) - 1] + " " + YEAR + "  " + hh + ":" + mm + " UTC";
    state.dateEl.textContent = label;
    if (state.pillDate) state.pillDate.textContent = date.slice(8) + " " + MONTHS[Number(date.slice(5, 7)) - 1] + " " + YEAR;
    if (root.document.activeElement !== state.slider) state.slider.value = String(p.dayIndex);
    state.slider.setAttribute("aria-valuetext", label);
    var decl = declinationDeg(p.doy, p.hour);
    state.capEl.textContent = capSentence(decl);
  }
  function buildDom() {
    if (state.dom || !root.document) return;
    var host = root.document.querySelector(".stage") || root.document.body;
    var panel = el("div", "gs-seas");
    panel.id = "gsa-seasons";
    panel.hidden = true;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "Seasons");
    var close = el("button", "gs-seas-close", "\u00d7");
    close.id = "gsa-seasons-close";
    close.type = "button";
    close.setAttribute("aria-label", "Close the Seasons timeline");
    close.title = "Close the Seasons timeline";
    close.addEventListener("click", function () {
      api.disable();
    });
    panel.appendChild(close);
    var min = el("button", "gs-seas-close gs-seas-min", "\u2013");
    min.id = "gsa-seasons-min";
    min.type = "button";
    min.setAttribute("aria-label", "Minimize the Seasons timeline");
    min.title = "Minimize: keep playing and show a small bar";
    min.addEventListener("click", function () { api.minimize(); });
    panel.appendChild(min);
    var row1 = el("div", "gs-seas-row");
    var bObs = el("button", "gs-seas-btn", "Observed");
    bObs.type = "button";
    bObs.setAttribute("data-mode", "observed");
    bObs.title = "Sun elevation for this date, drawn on the disc";
    var bFlat = el("button", "gs-seas-btn", "Flat model");
    bFlat.type = "button";
    bFlat.setAttribute("data-mode", "flat");
    bFlat.title = "Spotlight circle on the declination ring";
    bObs.addEventListener("click", function () { api.setMode("observed"); });
    bFlat.addEventListener("click", function () { api.setMode("flat"); });
    var dateEl = el("span", "gs-seas-date", "");
    row1.appendChild(bObs);
    row1.appendChild(bFlat);
    row1.appendChild(dateEl);
    var slide = el("div", "gs-seas-slider");
    var ticks = el("div", "gs-seas-ticks");
    MARKS.forEach(function (mark) {
      var tick = el("i", "");
      tick.style.left = ((mark.doy - 1) / 364 * 100) + "%";
      tick.title = mark.name;
      ticks.appendChild(tick);
    });
    var slider = el("input", "");
    slider.type = "range";
    slider.min = "0";
    slider.max = "364";
    slider.step = "1";
    slider.value = "0";
    slider.setAttribute("aria-label", "Date from 1 Jan to 31 Dec");
    slider.addEventListener("input", function () {
      var frac = state.epoch - Math.floor(state.epoch);
      if (frac < 0) frac = 0;
      state.epoch = Number(slider.value) + frac;
      if (state.epoch >= 365) state.epoch -= 365;
      syncChrome();
      draw(true);
    });
    slide.appendChild(ticks);
    slide.appendChild(slider);
    var row2 = el("div", "gs-seas-row");
    var play = el("button", "gs-seas-btn", "Play");
    play.type = "button";
    play.setAttribute("data-play", "1");
    play.addEventListener("click", function () { if (state.playing) api.pause(); else api.play(); });
    row2.appendChild(play);
    [1, 7, 30].forEach(function (n) {
      var b = el("button", "gs-seas-btn gs-seas-speed", String(n));
      b.type = "button";
      b.setAttribute("data-speed", String(n));
      b.title = n + (n === 1 ? " day per second" : " days per second");
      b.setAttribute("aria-label", b.title);
      b.addEventListener("click", function () { api.setSpeed(n); });
      row2.appendChild(b);
    });
    var hide = el("button", "gs-seas-btn", "Hide");
    hide.type = "button";
    hide.addEventListener("click", function () { api.disable(); });
    row2.appendChild(hide);
    var cap = el("p", "gs-seas-cap", "");
    var legend = el("div", "gs-seas-legend");
    legend.innerHTML = ""
      + "<span><i class='gs-swatch gs-swatch-day'></i>24 h daylight</span>"
      + "<span><i class='gs-swatch gs-swatch-night'></i>24 h darkness</span>"
      + "<span><i class='gs-swatch gs-swatch-cancer'></i>Cancer</span>"
      + "<span><i class='gs-swatch gs-swatch-eq'></i>Equator</span>"
      + "<span><i class='gs-swatch gs-swatch-capri'></i>Capricorn</span>"
      + "<span><i class='gs-swatch gs-swatch-arctic'></i>Arctic Circle</span>";
    var note = el("p", "gs-seas-note", "");
    note.textContent = "Outlines: sun center at −0.833°. Shade on Observed: geometric elevation, full night by −12°. Flat model: 10,000 km circle, height label 3,000 mi.";
    panel.appendChild(row1);
    panel.appendChild(slide);
    panel.appendChild(row2);
    panel.appendChild(cap);
    panel.appendChild(legend);
    panel.appendChild(note);
    // Minimized pill: date + play/pause. Tapping the date restores the full panel.
    var pill = el("div", "gs-seas-pill");
    pill.id = "gsa-seasons-pill";
    pill.hidden = true;
    pill.setAttribute("role", "region");
    pill.setAttribute("aria-label", "Seasons (minimized)");
    var pillPlay = el("button", "gs-seas-pill-play", "\u25b6");
    pillPlay.type = "button";
    pillPlay.addEventListener("click", function (ev) { ev.stopPropagation(); if (state.playing) api.pause(); else api.play(); });
    var pillMain = el("button", "gs-seas-pill-main");
    pillMain.type = "button";
    pillMain.title = "Show the full Seasons timeline";
    pillMain.setAttribute("aria-label", "Show the full Seasons timeline");
    var pillDate = el("span", "gs-seas-pill-date", "");
    var pillUp = el("span", "gs-seas-pill-up", "\u25b4");
    pillUp.setAttribute("aria-hidden", "true");
    pillMain.appendChild(pillDate);
    pillMain.appendChild(pillUp);
    pillMain.addEventListener("click", function () { api.restore(); });
    var pillClose = el("button", "gs-seas-pill-close", "\u00d7");
    pillClose.type = "button";
    pillClose.setAttribute("aria-label", "Close the Seasons timeline");
    pillClose.title = "Close the Seasons timeline";
    pillClose.addEventListener("click", function (ev) {
      ev.stopPropagation();
      api.disable();
    });
    pill.appendChild(pillPlay);
    pill.appendChild(pillMain);
    pill.appendChild(pillClose);
    host.appendChild(panel);
    host.appendChild(pill);
    state.panel = panel;
    state.dateEl = dateEl;
    state.slider = slider;
    state.capEl = cap;
    state.pill = pill;
    state.pillPlay = pillPlay;
    state.pillDate = pillDate;
    state.dom = true;
  }

  function clearLayer() {
    var v = viewerOf();
    if (state.layer && v) {
      try { v.scene.primitives.remove(state.layer); } catch (e) { /* already gone */ }
    }
    state.layer = null;
  }
  function ringPositions(C, lat) {
    var la = Math.max(Math.min(lat, 90), -90 + 5.7e-5);
    var positions = [];
    for (var lon = -180; lon <= 180; lon += 2) positions.push(C.Cartesian3.fromDegrees(lon, la, 14));
    return positions;
  }
  function addLine(lines, C, positions, css, width) {
    if (!positions || positions.length < 2) return;
    lines.add({
      positions: positions,
      width: width,
      material: C.Material.fromType("Color", { color: C.Color.fromCssColorString(css) })
    });
  }
  function addSpotlight(lines, C, sunLon, sunLat) {
    var sun = forward(sunLon, sunLat);
    var seg = [];
    function flush() {
      if (seg.length >= 2) {
        addLine(lines, C, seg.map(function (ll) {
          return C.Cartesian3.fromDegrees(ll.lon, Math.max(ll.lat, -90 + 5.7e-5), 16);
        }), "#ffd24a", 2);
      }
      seg = [];
    }
    for (var a = 0; a <= 360; a += 2) {
      var rad = a * D2R;
      var ll = inverse(sun.x + LIGHT_RADIUS_M * Math.sin(rad), sun.y + LIGHT_RADIUS_M * Math.cos(rad));
      if (!ll) { flush(); continue; }
      seg.push(ll);
    }
    flush();
  }
  function buildMesh(C, paint) {
    var stepLat = 2, stepLon = 3;
    var rows = [];
    var lat;
    for (lat = 90; lat >= -90; lat -= stepLat) rows.push(lat);
    var nr = rows.length, nc = 360 / stepLon + 1, n = nr * nc;
    var pos = new Float64Array(n * 3);
    var col = new Uint8Array(n * 4);
    var tmp = new C.Cartesian3();
    var r, c;
    for (r = 0; r < nr; r++) {
      var la = Math.max(rows[r], -90 + 5.7e-5);
      for (c = 0; c < nc; c++) {
        var lo = -180 + c * stepLon;
        var v = r * nc + c;
        C.Cartesian3.fromDegrees(lo, la, 12, undefined, tmp);
        pos[v * 3] = tmp.x;
        pos[v * 3 + 1] = tmp.y;
        pos[v * 3 + 2] = tmp.z;
        var alpha = paint(lo, la);
        col[v * 4] = 3;
        col[v * 4 + 1] = 8;
        col[v * 4 + 2] = 22;
        col[v * 4 + 3] = alpha;
      }
    }
    var idx = [];
    for (r = 0; r < nr - 1; r++) {
      for (c = 0; c < nc - 1; c++) {
        var a0 = r * nc + c, b = a0 + 1, d = a0 + nc, e2 = d + 1;
        idx.push(a0, d, b, b, d, e2);
      }
    }
    var geometry = new C.Geometry({
      attributes: {
        position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: pos }),
        color: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.UNSIGNED_BYTE, componentsPerAttribute: 4, normalize: true, values: col })
      },
      indices: C.IndexDatatype.createTypedArray(n, idx),
      primitiveType: C.PrimitiveType.TRIANGLES,
      boundingSphere: C.BoundingSphere.fromVertices(pos)
    });
    var prim = new C.Primitive({
      geometryInstances: new C.GeometryInstance({ geometry: geometry }),
      appearance: new C.PerInstanceColorAppearance({
        flat: true, translucent: true, closed: false,
        renderState: { depthTest: { enabled: false }, depthMask: false }
      }),
      asynchronous: false, compressVertices: false, allowPicking: false
    });
    prim.__gsFlatOwn = true;
    return prim;
  }
  function draw(force) {
    var now = root.performance ? root.performance.now() : Date.now();
    if (!force && now - state.lastDraw < 100) return;
    state.lastDraw = now;
    var v = viewerOf();
    var C = root.Cesium;
    if (!v || !C || !flatActive() || !state.enabled) return;
    clearLayer();
    var layer = v.scene.primitives.add(new C.PrimitiveCollection());
    layer.__gsFlatOwn = true;
    state.layer = layer;
    var p = partsFromEpoch(state.epoch);
    var sun = subsolar(p.doy, p.hour);
    var lines = new C.PolylineCollection();
    lines.__gsFlatOwn = true;
    addLine(lines, C, ringPositions(C, OBL), "#e7c36a", 1.5);
    addLine(lines, C, ringPositions(C, 0), "#9fd4e2", 1.5);
    addLine(lines, C, ringPositions(C, -OBL), "#d7a07a", 1.5);
    addLine(lines, C, ringPositions(C, ARCTIC), "#7eb6ff", 1.5);
    daylightEdges(sun.decl).forEach(function (lat) {
      addLine(lines, C, ringPositions(C, lat), "#e6b325", 3);
    });
    darknessEdges(sun.decl).forEach(function (lat) {
      addLine(lines, C, ringPositions(C, lat), "#24508f", 3);
    });
    if (state.mode === "flat") addSpotlight(lines, C, sun.lon, sun.lat);
    layer.add(lines);
    var mesh;
    if (state.mode === "flat") {
      var origin = forward(sun.lon, sun.lat);
      mesh = buildMesh(C, function (lon, lat) {
        var q = forward(lon, lat);
        var dist = Math.hypot(q.x - origin.x, q.y - origin.y);
        var k = dist <= LIGHT_RADIUS_M ? 0 : dist >= LIGHT_RADIUS_M + LIGHT_EDGE_M ? 1 : (dist - LIGHT_RADIUS_M) / LIGHT_EDGE_M;
        return Math.round(210 * k);
      });
    } else {
      mesh = buildMesh(C, function (lon, lat) {
        var ha = wrapLon(lon - sun.lon) * D2R;
        var elev = altDeg(lat, sun.decl, Math.cos(ha));
        var k = elev >= 0 ? 0 : Math.min(1, -elev / 12);
        var s = k * k * (3 - 2 * k);
        return Math.round(190 * s);
      });
    }
    layer.add(mesh);
    var dots = new C.PointPrimitiveCollection();
    dots.__gsFlatOwn = true;
    dots.add({
      position: C.Cartesian3.fromDegrees(sun.lon, Math.max(sun.lat, -90 + 5.7e-5), 20),
      pixelSize: 11,
      color: C.Color.fromCssColorString("#ffd24a"),
      outlineColor: C.Color.fromCssColorString("#0f172a"),
      outlineWidth: 2,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    });
    layer.add(dots);
    if (v.scene.requestRender) v.scene.requestRender();
  }

  function onFrame() {
    if (state.destroyed) return;
    var active = flatActive();
    if (!active || !state.enabled) {
      if (state.layer) clearLayer();
      releaseClock();
      state.playing = false;
      state.lastTs = 0;
      syncChrome();
      return;
    }
    if (state.playing) {
      var now = root.performance ? root.performance.now() : Date.now();
      if (!state.lastTs) state.lastTs = now;
      var dt = Math.min(1, (now - state.lastTs) / 1000);
      state.lastTs = now;
      state.epoch += state.speed * dt;
      if (state.epoch >= 365) state.epoch = state.epoch % 365;
    }
    holdClock();
    syncChrome();
    if (state.playing || !state.layer) draw(false);
  }

  var api = {
    solar: solar,
    attach: function (viewer) {
      if (state.destroyed) return false;
      if (viewer) state.viewer = viewer;
      ensureCss();
      buildDom();
      var v = viewerOf();
      if (!v || !v.scene || !v.scene.preRender) return false;
      if (!state.listening) {
        v.scene.preRender.addEventListener(onFrame);
        state.listening = true;
      }
      syncChrome();
      return true;
    },
    enable: function () {
      if (state.destroyed) return;
      if (!flatActive()) return; // the SEASONS layer switch enters Flat Earth first
      if (!state.enabled) state.minimized = false; // opening from closed shows the full panel
      state.enabled = true;
      api.attach(state.viewer);
      syncChrome();
      draw(true);
    },
    disable: function () {
      var was = state.enabled;
      state.enabled = false;
      state.minimized = false;
      state.playing = false;
      state.lastTs = 0;
      clearLayer();
      releaseClock();
      syncChrome();
      // Closed from the panel (x, Hide, or the pill): the SEASONS layer switch turns off too.
      if (was && root.GsaFlatLayers && root.GsaFlatLayers.turnedOff) root.GsaFlatLayers.turnedOff("seasons");
    },
    // Minimize: collapse to the pill. Playback and the held clock keep running.
    minimize: function () {
      if (state.destroyed || !state.enabled) return;
      state.minimized = true;
      syncChrome();
    },
    restore: function () {
      if (state.destroyed) return;
      state.minimized = false;
      syncChrome();
    },
    isMinimized: function () { return state.minimized; },
    setMode: function (mode) {
      if (mode !== "observed" && mode !== "flat") return;
      state.mode = mode;
      syncChrome();
      draw(true);
    },
    setDate: function (date) {
      var month, day, hour;
      if (date instanceof Date) {
        month = date.getUTCMonth() + 1;
        day = date.getUTCDate();
        hour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
      } else if (typeof date === "string") {
        var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(date);
        if (!m) return;
        month = Number(m[2]);
        day = Number(m[3]);
        hour = m[4] ? Number(m[4]) + Number(m[5]) / 60 : 12;
      } else if (typeof date === "number") {
        state.epoch = Math.max(0, Math.min(364.999, date - 1));
        syncChrome();
        draw(true);
        return;
      } else return;
      if (month === 2 && day > 28) day = 28;
      state.epoch = (doyOf(month, day) - 1) + hour / 24;
      if (state.epoch >= 365) state.epoch = 364.999;
      syncChrome();
      draw(true);
    },
    play: function () {
      api.enable();
      state.playing = true;
      state.lastTs = 0;
      syncChrome();
    },
    pause: function () {
      state.playing = false;
      state.lastTs = 0;
      syncChrome();
    },
    setSpeed: function (daysPerSecond) {
      var n = Number(daysPerSecond);
      if (!isFinite(n) || n <= 0) return;
      state.speed = n;
      syncChrome();
    },
    holdingClock: holdingClock,
    drawingOwnNight: drawingOwnNight,
    isEnabled: function () { return state.enabled; },
    isPlaying: function () { return !!state.playing; },
    getSpeed: function () { return state.speed; },
    destroy: function () {
      state.destroyed = true;
      state.enabled = false;
      state.playing = false;
      var v = viewerOf();
      if (v && state.listening && v.scene && v.scene.preRender) {
        try { v.scene.preRender.removeEventListener(onFrame); } catch (e) { /* gone */ }
      }
      state.listening = false;
      clearLayer();
      releaseClock();
      if (state.pill && state.pill.parentNode) state.pill.parentNode.removeChild(state.pill);
      if (state.panel && state.panel.parentNode) state.panel.parentNode.removeChild(state.panel);
      state.dom = false;
    }
  };

  // The SEASONS row in the FLAT EARTH layer category turns the timeline on and off.
  if (typeof window !== "undefined" && window.GsaFlatLayers && window.GsaFlatLayers.register) {
    window.GsaFlatLayers.register("seasons", {
      on: function () { api.enable(); },
      off: function () { if (state.enabled) api.disable(); }
    });
  }

  if (typeof window !== "undefined" && window.document) {
    window.setTimeout(function () {
      if (state.destroyed || state.listening) return;
      if (root.GsaFlatEarth && root.GsaFlatEarth.viewer && root.GsaFlatEarth.viewer()) api.attach(root.GsaFlatEarth.viewer());
    }, 0);
  }

  return { GsaFlatEarthSeasons: api, solar: solar };
});
