/* noglobe.app: FLAT EARTH hands-on tests, batch 4 (Will, Dec 16 2026).
 * Uses the shared card from flat-earth-tests.js. Each test is something the visitor runs:
 *   fe-sightline  LINE OF SIGHT OVER WATER  a light or laser and a target across water, and a
 *                                           ship sailing away (hull first), heights and refraction
 *   fe-eclipse    LUNAR ECLIPSE             NASA's 2021-2030 eclipses, animated shadow on the Moon
 *   fe-gyro       GYROSCOPE                 a running gyroscope with a time-speed control
 *   fe-balloon    BALLOONS & GPS            balloon altitude slider: horizon distance, dip and the
 *                                           horizon's bend in a camera; GPS satellite coverage
 *
 * Every card keeps GLOBE MODEL / FLAT MODEL / OBSERVED. GLOBE and FLAT columns are calculated
 * here; OBSERVED only repeats what the cited sources report, otherwise it is a dash.
 *
 * Sources (checked Dec 16, 2026):
 *  - Globe geometry: sphere R = 6378137 m; refraction as an effective radius R / (1 - k)
 *    (k = 0.13 is the usual "standard" value). Horizon dip: Wikipedia "Horizon", cos(dip) = R / (R + h).
 *  - Bedford Level 1838: Wikipedia "Bedford Level experiment" (8 in eye, 3 ft flag, 6 miles).
 *  - Light test: Newsweek, Feb 25 2019, "Behind the Curve" ending, and flatearth.ws "Curvature
 *    analysis: Jeran Campanella's experiment": camera 17 ft above the water, a board with a hole
 *    17 ft up at 1.5 mi, the light 17 ft up at 3 mi; the light was not seen through the hole at
 *    17 ft and was seen when held above the head. Location on the map is only for drawing.
 *  - Gyroscope: New Scientist, Feedback (Mar 2019): the $20,000 ring laser gyroscope in Behind the
 *    Curve recorded Earth "drifting at 15 degrees per hour"; a zero-gauss chamber did not stop it.
 *    Earth's rotation 360 deg per sidereal day (23 h 56 min 4 s) = 15.041 deg per hour; the part
 *    about the local vertical is 15.041 x sin(latitude).
 *  - Lunar eclipses: NASA GSFC, Fred Espenak, "Lunar Eclipses: 2021 - 2030" (public domain):
 *    date, TD of greatest eclipse, type, saros, umbral magnitude, durations, visibility.
 *    UT = TD - about 69 s in this decade. Sun and Moon positions: CesiumJS Simon1994PlanetaryPositions.
 *    Shadow drawing: umbra radius about 2.7 and penumbra about 4.85 Moon radii at the Moon's
 *    distance (approximate); the Moon's path offset follows from the umbral magnitude.
 *    The Flat Earth Wiki "Lunar Eclipse" lists the flat-model mechanisms (shadow object,
 *    electromagnetic acceleration). Wikipedia "Flat Earth": Aristotle, semi-circular shadow.
 *  - Balloons: Wikipedia "High-altitude balloon": usually 18-37 km, record 53.7 km (2013).
 *  - GPS: Wikipedia "Global Positioning System": 31 operational satellites, about 20,200 km up,
 *    satellite clocks run 38 microseconds a day fast relative to the ground.
 * Original code for this project.
 */
(function () {
  "use strict";
  var T = window.GsaFlatEarthTests;
  if (!T) return;
  var C = window.Cesium;
  var R = 6378137, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var FOOT = 0.3048, MILE = 1609.344;
  var api0 = T.api;

  function viewer() { try { return window.GsaFlatEarth.viewer(); } catch (e) { return null; } }
  function active(k) { return window.GsaFlatEarthTests.active() === k; }
  function setSlider(input, v) { if (!input) return; input.value = String(v); input.dispatchEvent(new Event("input")); }
  function pressOnly(btns, i) { btns.forEach(function (b, j) { b.classList.toggle("is-on", j === i); b.setAttribute("aria-pressed", j === i ? "true" : "false"); }); }
  function m2(m) { return m < 1000 ? m.toFixed(m < 10 ? 1 : 0) + " m (" + (m / FOOT).toFixed(m / FOOT < 10 ? 1 : 0) + " ft)" : api0.fmt.dist(m); }
  function dist1(m) { return m >= 20000 ? api0.fmt.dist(m) : (m / 1000).toFixed(1) + " km (" + (m / MILE).toFixed(1) + " mi)"; }
  function arcmin(deg) { return deg < 1 ? (deg * 60).toFixed(1) + "\u2032" : deg.toFixed(2) + "\u00b0"; }
  // Point at distance d (m) and bearing b (deg) from p, on the sphere.
  function dest(p, d, b) {
    var la = p.lat * D2R, lo = p.lon * D2R, a = d / R, br = b * D2R;
    var la2 = Math.asin(Math.sin(la) * Math.cos(a) + Math.cos(la) * Math.sin(a) * Math.cos(br));
    var lo2 = lo + Math.atan2(Math.sin(br) * Math.sin(a) * Math.cos(la), Math.cos(a) - Math.sin(la) * Math.sin(la2));
    return { lon: ((lo2 * R2D + 540) % 360) - 180, lat: la2 * R2D };
  }
  function bearing(a, b) {
    var la1 = a.lat * D2R, la2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
    return Math.atan2(Math.sin(dl) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dl)) * R2D;
  }
  function ring(api, c, radius, color, width) {
    var pts = [];
    for (var b = 0; b <= 360; b += 3) pts.push(dest(c, radius, b));
    var ds = api.ds(); if (!ds) return;
    ds.entities.add({ polyline: {
      positions: pts.map(function (p) { return C.Cartesian3.fromDegrees(p.lon, p.lat, 0); }),
      width: width || 2, arcType: C.ArcType.GEODESIC,
      material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString(color), dashLength: 10 })
    } });
  }
  function panelLabel(g, text, x, y, color) {
    g.font = "10px 'IBM Plex Mono', monospace"; g.fillStyle = color || "#9fb3bb"; g.textAlign = "left"; g.textBaseline = "top";
    g.fillText(text, x, y);
  }

  // Globe: part of a target hidden behind the water, observer ho, distance len, refraction k.
  // Dec 21, 2026 fix: this is the height of the horizon sight line above the water at the target,
  // Re * (1 / cos(beta) - 1). It is not reduced by the target height ht; callers cap it at ht
  // (Math.min(hid, ht)) and treat hid >= ht as fully hidden. With ht = 0 it is the lowest target
  // height that is seen. Before, ht was subtracted here, so nothing was hidden until about the
  // distance where the top of the target goes.
  function hiddenGlobe(len, ho, ht, k) {
    var Re = R / (1 - (k || 0));
    var alpha = Math.acos(Re / (Re + ho));
    var beta = len / Re - alpha;
    if (beta <= 0) return 0;
    return Math.max(0, Re * (1 / Math.cos(beta) - 1));
  }
  function horizonDist(ho, k) { var Re = R / (1 - (k || 0)); return Re * Math.acos(Re / (Re + ho)); }
  function dipDeg(ho, k) { var Re = R / (1 - (k || 0)); return Math.acos(Re / (Re + ho)) * R2D; }

  // ================================================================ LINE OF SIGHT OVER WATER: card look (Dec 21, 2026)
  // Visual upgrade only: Will's ocean photo behind the views and his schooner photo as the ship.
  // Every calculation, control and value is the same as before.
  var LOS_V = "ng20261221c";
  // Te Vega (later Deva), schooner built 1930: main mast + topmast 41.3 m (135 ft 6 in) from the waterline.
  function losNum(m) { return (Math.round(m * 10) / 10).toString(); }
  function losHm(m) { var ft = m / FOOT; return losNum(m) + " m (" + (Math.abs(ft - 135.5) < 0.05 ? "135 ft 6 in" : Math.round(ft) + " ft") + ")"; }
  var LOS_OCEAN_HZ = 0.5149; // horizon line in the ocean photo, fraction of its height
  var losImg = { ocean: null, ship: null };
  function losLoadImages() {
    if (losImg.ocean || typeof Image === "undefined") return;
    [["ocean", "/images/los-ocean.webp"], ["ship", "/images/los-schooner.webp"]].forEach(function (p) {
      var im = new Image();
      im.onload = function () { if (active("fe-sightline")) slDraw(); };
      im.src = p[1] + "?v=" + LOS_V;
      losImg[p[0]] = im;
    });
  }
  function losReady(im) { return !!(im && im.complete && im.naturalWidth > 0); }
  function losMk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function losCanvas(parent, cls) {
    var cv = losMk("canvas", cls);
    parent.appendChild(cv);
    var o = { canvas: cv, ctx: cv.getContext("2d"), w: 0, h: 0 };
    o.fit = function () {
      var w = Math.max(60, Math.round(cv.clientWidth || parent.clientWidth || 240));
      var h = Math.max(40, Math.round(cv.clientHeight || 160));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.w = w; o.h = h;
      return o;
    };
    return o;
  }
  // Ocean photo covering the box x,y,w,h with its horizon line at y + hz.
  function losOcean(g, x, y, w, h, hz) {
    var im = losImg.ocean;
    if (!losReady(im)) {
      g.fillStyle = "#8fc0dc"; g.fillRect(x, y, w, hz);
      g.fillStyle = "#1f6f96"; g.fillRect(x, y + hz, w, h - hz);
      return;
    }
    var iw = im.naturalWidth, ih = im.naturalHeight, f = LOS_OCEAN_HZ;
    var s = Math.max(w / iw, hz / (f * ih), (h - hz) / ((1 - f) * ih));
    var dw = iw * s, dh = ih * s;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(im, x + (w - dw) / 2, y + hz - f * dh, dw, dh);
    g.restore();
  }
  function losBadge(g, x, y, w, h) {
    g.fillStyle = "rgba(5,12,18,0.74)";
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 4); else g.rect(x, y, w, h);
    g.fill();
  }
  // One telescope panel. globe = true: the ship sinks by the computed hidden amount and is cut at the waterline.
  function losTele(o, globe, hid, ht, L) {
    o.fit();
    var g = o.ctx, W = o.w, H = o.h;
    var hz = Math.round(H * 0.60);
    g.clearRect(0, 0, W, H);
    losOcean(g, 0, 0, W, H, hz);
    var im = losImg.ship;
    var shipH = hz * 0.84, shipW = shipH;
    if (losReady(im)) shipW = shipH * im.naturalWidth / im.naturalHeight;
    var maxW = W * 0.84;
    if (shipW > maxW) { shipW = maxW; shipH = losReady(im) ? shipW * im.naturalHeight / im.naturalWidth : shipW; }
    var drop = globe && ht > 0 ? Math.min(hid, ht) / ht * shipH : 0;
    var sx = W / 2 - shipW / 2, sy = hz - shipH + drop;
    if (losReady(im)) {
      // faint reflection on the water (visible part only)
      g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip();
      g.globalAlpha = 0.22; g.translate(0, hz); g.scale(1, -0.6); g.translate(0, -hz);
      g.beginPath(); g.rect(0, 0, W, hz); g.clip();
      g.drawImage(im, sx, sy, shipW, shipH);
      g.restore();
      // the ship, cut at the waterline: what sinks below it is hidden by the water
      g.save(); g.beginPath(); g.rect(0, 0, W, hz + 1); g.clip();
      g.drawImage(im, sx, sy, shipW, shipH);
      g.restore();
    }
    // telescope vignette
    var v = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.38)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    var fs = W < 190 ? 9 : 11;
    // ZOOM badge
    g.font = "bold " + (fs - 1) + "px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.textBaseline = "middle";
    var zt = "ZOOM 1x", zw = g.measureText(zt).width + 10;
    losBadge(g, W - zw - 6, 6, zw, fs + 7);
    g.fillStyle = "#c5d0d6"; g.fillText(zt, W - zw - 1, 6 + (fs + 7) / 2 + 0.5);
    // hidden badge
    var pct = globe ? Math.min(100, Math.round(100 * Math.min(hid, ht) / ht)) : 0;
    var l1 = pct >= 100 ? "GONE BELOW THE HORIZON" : pct + "% HIDDEN";
    var l2 = (L / 1000).toFixed(1) + " km (" + (L / MILE).toFixed(1) + " mi)";
    g.font = "bold " + fs + "px 'IBM Plex Mono', monospace";
    var bw = Math.max(g.measureText(l1).width, g.measureText(l2).width) + 12;
    var bh = fs * 2 + 12;
    losBadge(g, 6, H - bh - 6, bw, bh);
    g.fillStyle = pct >= 100 ? "#ff5c5c" : pct > 0 ? "#ffd166" : "#3ddc84";
    g.fillText(l1, 12, H - bh - 6 + fs / 2 + 5);
    g.font = (fs - 1) + "px 'IBM Plex Mono', monospace"; g.fillStyle = "#c5d0d6";
    g.fillText(l2, 12, H - 6 - fs / 2 - 4);
  }
  // Side view: GLOBE half (water bulge, dashed sight line) and FLAT half (level water).
  function losSide(o, hid, ht, L, ho) {
    o.fit();
    var g = o.ctx, W = o.w, H = o.h, hw = W / 2;
    g.clearRect(0, 0, W, H);
    var small = hw < 230;
    [0, 1].forEach(function (p) {
      var globe = p === 0, Lx = p * hw;
      var x0 = Lx + (small ? 22 : 34), x1 = Lx + hw - (small ? 26 : 40);
      var base = H - (small ? 22 : 26);
      g.fillStyle = globe ? "rgba(20,50,70,0.35)" : "rgba(45,30,65,0.35)";
      g.fillRect(Lx + 4, 4, hw - 8, H - 8);
      g.font = "bold " + (small ? 9 : 11) + "px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.textBaseline = "top";
      g.fillStyle = globe ? "#7fd3ff" : "#d3b3f0";
      g.fillText(globe ? "GLOBE" : "FLAT", Lx + 10, 9);
      var bulge = globe ? Math.min(38, (base - 50) * 0.62) : 0;
      function surf(x) { var f = (x - x0) / (x1 - x0); return bulge * 4 * f * (1 - f); }
      g.fillStyle = "rgba(40,110,150,0.75)";
      g.beginPath(); g.moveTo(x0 - 6, base + 12);
      for (var x = x0 - 6; x <= x1 + 8; x += 3) g.lineTo(x, base - surf(x));
      g.lineTo(x1 + 8, base + 12); g.closePath(); g.fill();
      g.strokeStyle = "#7fb3d5"; g.lineWidth = 1;
      g.beginPath(); for (var x2 = x0 - 6; x2 <= x1 + 8; x2 += 3) { var y2 = base - surf(x2); if (x2 === x0 - 6) g.moveTo(x2, y2); else g.lineTo(x2, y2); } g.stroke();
      // observer eye
      var ey = base - 8;
      g.fillStyle = "#ffd166"; g.beginPath(); g.arc(x0, ey, 4, 0, Math.PI * 2); g.fill();
      // ship: the schooner photo, sunk by the hidden share in the globe half
      var im = losImg.ship;
      var sH = Math.min(base - 30, small ? 44 : 58), sW = sH * (losReady(im) ? im.naturalWidth / im.naturalHeight : 1.15);
      var sb = base - surf(x1);
      var sink = globe && ht > 0 ? Math.min(hid, ht) / ht * sH : 0;
      if (losReady(im)) {
        g.save(); g.beginPath(); g.rect(Lx, 0, hw, sb + 1); g.clip();
        g.drawImage(im, x1 - sW / 2, sb - sH + sink + 1, sW, sH);
        g.restore();
        // redraw the water over the sunk part so the hull disappears into it
        if (sink > 0) {
          // water over the sunk part, following the water surface, kept above the labels
          g.save(); g.beginPath(); g.rect(Lx + 4, 0, hw - 8, Math.min(H - 18, sb + sink + 2) ); g.clip();
          g.fillStyle = "rgba(40,110,150,0.95)";
          g.beginPath(); g.moveTo(x0 - 6, sb);
          for (var x3 = x0 - 6; x3 <= x1 + 8; x3 += 3) g.lineTo(x3, base - surf(x3));
          g.lineTo(x1 + 8, H); g.lineTo(x0 - 6, H); g.closePath(); g.fill();
          g.restore();
        }
      }
      // sight line from the eye toward the top of the ship
      var topY = sb - sH + sink + sH * 0.04;
      g.strokeStyle = "rgba(255,209,102,0.9)"; g.setLineDash([5, 4]); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x0, ey); g.lineTo(x1, topY); g.stroke(); g.setLineDash([]);
      g.font = (small ? 8 : 10) + "px 'IBM Plex Mono', monospace"; g.textBaseline = "alphabetic";
      if (globe) { g.fillStyle = "#ffd166"; g.textAlign = "center"; g.fillText("water bulge", Lx + hw / 2, base - bulge - 7); }
      else { g.fillStyle = "#d3b3f0"; g.textAlign = "center"; g.fillText("level water", Lx + hw / 2, base - 7); }
      g.fillStyle = "#c5d0d6"; g.textAlign = "left";
      g.fillText("EYE " + (ho < 10 ? ho.toFixed(1) : ho.toFixed(0)) + " m", Lx + 8, H - 6);
      g.textAlign = "right";
      g.fillText("SHIP " + losNum(ht) + " m", Lx + hw - 8, H - 6);
    });
    g.strokeStyle = "#23323c"; g.lineWidth = 1; g.beginPath(); g.moveTo(hw, 4); g.lineTo(hw, H - 4); g.stroke();
  }
  function losBuild() {
    var card = document.getElementById("gsa-fe-test-card");
    if (!card) return;
    card.classList.add("gs-fet-los");
    losLoadImages();
    var controls = card.querySelector(".gs-fet-controls");
    var ui = {};
    var views = losMk("div", "los-views");
    [["g", "GLOBE MODEL \u00b7 TELESCOPE VIEW"], ["f", "FLAT MODEL \u00b7 TELESCOPE VIEW"]].forEach(function (p) {
      var pan = losMk("div", "los-panel los-" + p[0]);
      pan.appendChild(losMk("div", "los-pt", p[1]));
      ui[p[0]] = losCanvas(pan, "los-tele");
      views.appendChild(pan);
    });
    var side = losMk("div", "los-side");
    side.appendChild(losMk("div", "los-st", "SIDE VIEW \u00b7 CURVE DRAWN EXAGGERATED SO IT CAN BE SEEN"));
    ui.side = losCanvas(side, "los-sidecv");
    var tiles = losMk("div", "los-tiles");
    [["dist", "DISTANCE"], ["hor", "HORIZON, GLOBE"], ["hid", "SHIP HIDDEN, GLOBE"]].forEach(function (p) {
      var t = losMk("div", "los-tile");
      t.appendChild(losMk("div", "los-k", p[1]));
      ui["t_" + p[0]] = losMk("div", "los-v");
      ui["s_" + p[0]] = losMk("div", "los-s");
      t.appendChild(ui["t_" + p[0]]); t.appendChild(ui["s_" + p[0]]);
      tiles.appendChild(t);
    });
    // place the new panels right after the preset buttons (before the old canvas)
    var old = sl.cv && sl.cv.canvas;
    controls.insertBefore(views, old);
    controls.insertBefore(side, old);
    controls.insertBefore(tiles, old);
    var dims = losMk("div", "los-dims", "Te Vega (built 1930): length overall 47 m (154 ft), beam 8.6 m (28 ft), main mast 41.3 m (135 ft 6 in), foremast 35.6 m (116 ft 9 in).");
    controls.insertBefore(dims, tiles.nextSibling);
    ui.views = views; ui.sideBox = side; ui.tiles = tiles; ui.dims = dims;
    sl.ui = ui;
    // "Show all numbers": the table folds away
    var rows = card.querySelector(".gs-fet-rows");
    if (rows && !(rows.parentNode && rows.parentNode.classList && rows.parentNode.classList.contains("los-more"))) {
      var d = losMk("details", "los-more"); d.open = true;
      d.appendChild(losMk("summary", "", "Show all numbers"));
      rows.parentNode.insertBefore(d, rows);
      d.appendChild(rows);
      sl.more = d;
    }
  }
  function losTeardown() {
    var card = document.getElementById("gsa-fe-test-card");
    if (sl.more && sl.more.parentNode) {
      var rows = sl.more.querySelector(".gs-fet-rows");
      if (rows) sl.more.parentNode.insertBefore(rows, sl.more);
      sl.more.parentNode.removeChild(sl.more);
    }
    sl.more = null; sl.ui = null;
    if (card) card.classList.remove("gs-fet-los");
  }
  function losMode(ship) {
    var ui = sl.ui; if (!ui) return;
    ui.views.hidden = !ship; ui.sideBox.hidden = !ship; ui.tiles.hidden = !ship; if (ui.dims) ui.dims.hidden = !ship;
    if (sl.cv && sl.cv.canvas) sl.cv.canvas.hidden = ship;
  }
  function losTiles(hid) {
    var ui = sl.ui; if (!ui) return;
    var d = sl.shipD, k = sl.k;
    ui.t_dist.textContent = (d / 1000).toFixed(1) + " km";
    ui.s_dist.textContent = (d / MILE).toFixed(1) + " mi";
    var hz = horizonDist(sl.ho, k);
    ui.t_hor.textContent = (hz / 1000).toFixed(1) + " km";
    ui.s_hor.textContent = "flat: no curvature horizon";
    var pct = Math.min(100, Math.round(100 * Math.min(hid, sl.shipH) / sl.shipH));
    ui.t_hid.textContent = pct + "%";
    ui.t_hid.style.color = pct >= 100 ? "#ff5c5c" : pct > 0 ? "#ffd166" : "#3ddc84";
    ui.s_hid.textContent = "flat: 0%";
  }
  // ================================================================ LINE OF SIGHT OVER WATER
  var BED_A = { lon: 0.163351, lat: 52.451824 }, BED_B = { lon: 0.2509, lat: 52.5196 };
  var sl = { mode: "light", a: null, b: null, ho: 0.2032, ht: 0.9144, k: 0, preset: "bedford", next: 0,
    shipD: 3000, shipH: 41.3, timer: null, cv: null, sliders: {}, mid: 0, hh: 0 };
  // Board-and-hole test: eye at 0, a board with a hole at mid * L, the light at L. The light
  // shows through the hole only when it sits on the straight line from the eye through the hole.
  // Height above the water that line has at the light (parabolic drop x^2 / 2Re; short ranges).
  function holeLineHeight(L, ho, hh, mid, k) {
    var Re = R / (1 - (k || 0)), d1 = mid * L;
    var yHole = hh - d1 * d1 / (2 * Re);
    return ho + (yHole - ho) * L / d1 + L * L / (2 * Re);
  }
  function slLen() { return api0.geom.globeDistance(sl.a, sl.b); }
  function slDraw() {
    var cv = sl.cv; if (!cv) return;
    cv.fit();
    var g = cv.ctx, W = cv.w, H = cv.h;
    g.clearRect(0, 0, W, H);
    var k = sl.k, Re = R / (1 - k);
    var L = sl.mode === "ship" ? sl.shipD : slLen();
    var ho = sl.ho, ht = sl.mode === "ship" ? sl.shipH : sl.ht;
    var hid = hiddenGlobe(L, ho, ht, k);
    var half = H / 2;
    if (sl.mode === "ship") {
      if (sl.ui) { losTele(sl.ui.g, true, hid, ht, L); losTele(sl.ui.f, false, hid, ht, L); losSide(sl.ui.side, hid, ht, L, ho); }
      return;
    }
    // Light / laser mode: Will's ocean photo behind the same side profiles (drawing unchanged).
    losOcean(g, 0, 0, W, H, Math.round(H * 0.55));
    g.fillStyle = "rgba(5, 12, 20, 0.42)"; g.fillRect(0, 0, W, H);
    [0, 1].forEach(function (p) {
      var top = p * half, globe = p === 0;
      var x0 = 18, x1 = W - 18, base = top + half - 14;
      var bulge = globe ? L * L / (8 * Re) : 0;
      var vmax = Math.max(ho, ht, bulge * 1.4, 0.5) * 1.25;
      var sy = (half - 34) / vmax;
      function surf(x) { var f = (x - x0) / (x1 - x0), d = f * L; return globe ? d * (L - d) / (2 * Re) : 0; }
      g.fillStyle = "rgba(40,110,150,0.55)";
      g.beginPath(); g.moveTo(x0, base + 10);
      for (var x = x0; x <= x1; x += 4) g.lineTo(x, base - surf(x) * sy);
      g.lineTo(x1, base - surf(x1) * sy); g.lineTo(x1, base + 10); g.closePath(); g.fill();
      var eye = { x: x0, y: base - ho * sy }, tg = { x: x1, y: base - ht * sy };
      // mast of the observer and the target post
      g.strokeStyle = "#ffd166"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x0, base); g.lineTo(eye.x, eye.y); g.stroke();
      var hidH = globe ? hid : 0;
      g.strokeStyle = "#7fd3ff"; g.beginPath(); g.moveTo(x1, base - surf(x1) * sy); g.lineTo(tg.x, tg.y); g.stroke();
      if (hidH > 0) { g.strokeStyle = "#ff5c5c"; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, base); g.lineTo(x1, base - Math.min(ht, hidH) * sy); g.stroke(); }
      var seen = !(globe && hid >= ht);
      g.strokeStyle = seen ? "rgba(255,209,102,0.9)" : "rgba(255,92,92,0.9)"; g.lineWidth = 1.2; g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(eye.x, eye.y); g.lineTo(tg.x, tg.y); g.stroke(); g.setLineDash([]);
      if (sl.mid > 0) {
        var xm = x0 + (x1 - x0) * sl.mid, ym = base - surf(xm) * sy;
        var need = globe ? holeLineHeight(L, ho, sl.hh, sl.mid, k) : ho + (sl.hh - ho) / sl.mid;
        var hy = ym - sl.hh * sy;
        g.fillStyle = "#c9d4da"; g.fillRect(xm - 3, ym - Math.max(ho, ht, sl.hh, need) * sy * 1.05, 6, Math.max(ho, ht, sl.hh, need) * sy * 1.05);
        g.fillStyle = "#05090d"; g.fillRect(xm - 4, hy - 2, 8, 4);
        var ny = base - surf(x1) * sy - need * sy;
        g.strokeStyle = "rgba(127,211,255,0.9)"; g.lineWidth = 1.2; g.setLineDash([2, 3]);
        g.beginPath(); g.moveTo(eye.x, eye.y); g.lineTo(x1, ny); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#7fd3ff"; g.beginPath(); g.arc(x1, ny, 3, 0, Math.PI * 2); g.fill();
        var tol = 0.05 * (1 / sl.mid) + 0.02;
        seen = Math.abs(ht - need) <= tol;
        hidH = 0;
      }
      g.fillStyle = seen ? "#ffd166" : "#ff5c5c"; g.beginPath(); g.arc(tg.x, tg.y, 4, 0, Math.PI * 2); g.fill();
      panelLabel(g, (globe ? "GLOBE" : "FLAT") + (globe && W > 520 ? " (curve to scale with the heights)" : ""), 8, top + 4, globe ? "#9fd4e2" : "#d3b3f0");
      g.textAlign = "right"; g.font = "bold 11px 'IBM Plex Mono', monospace";
      g.fillStyle = seen ? "#12b76a" : "#ff5c5c";
      var msg = seen ? (hidH > 0 ? "TOP VISIBLE, " + m2(hidH) + " HIDDEN" : sl.mid > 0 ? "LIGHT SEEN THROUGH THE HOLE" : "VISIBLE") : sl.mid > 0 ? "LIGHT NOT IN LINE WITH THE HOLE" : "HIDDEN BY THE WATER";
      g.fillText(msg, W - 8, top + 4);
    });
  }
  // Ship mode: telescope views. The zoom keeps the ship the same size, so only the hiding changes.
  function shipViews(g, W, H, hid, ht, L) {
    var half = W / 2;
    [0, 1].forEach(function (p) {
      var left = p * half, globe = p === 0;
      var hz = H * 0.62, sx = left + half / 2, shipPx = H * 0.5, s = shipPx / ht;
      g.fillStyle = "#0b1a26"; g.fillRect(left + 4, 4, half - 8, hz - 4);
      g.fillStyle = "#123c52"; g.fillRect(left + 4, hz, half - 8, H - hz - 4);
      g.save(); g.beginPath(); g.rect(left + 4, 4, half - 8, hz - 4); g.clip();
      var drop = globe ? Math.min(hid, ht) * s : 0;
      g.translate(0, drop);
      // hull 0..0.25 ht, deck house 0.25..0.45, mast to ht
      g.fillStyle = "#c9d4da";
      g.beginPath(); g.moveTo(sx - 46, hz - 0.25 * shipPx); g.lineTo(sx + 50, hz - 0.25 * shipPx); g.lineTo(sx + 40, hz); g.lineTo(sx - 38, hz); g.closePath(); g.fill();
      g.fillStyle = "#e9eef0"; g.fillRect(sx - 18, hz - 0.45 * shipPx, 30, 0.2 * shipPx);
      g.strokeStyle = "#e9eef0"; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, hz - 0.45 * shipPx); g.lineTo(sx, hz - shipPx); g.stroke();
      g.fillStyle = "#ffd166"; g.beginPath(); g.arc(sx, hz - shipPx, 3, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = "rgba(159,212,226,0.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(left + 4, hz); g.lineTo(left + half - 4, hz); g.stroke();
      panelLabel(g, globe ? "GLOBE, TELESCOPE VIEW" : "FLAT, TELESCOPE VIEW", left + 8, 8, globe ? "#9fd4e2" : "#d3b3f0");
      var pct = globe ? Math.min(100, Math.round(100 * Math.min(hid, ht) / ht)) : 0;
      g.font = "bold 11px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.fillStyle = pct >= 100 ? "#ff5c5c" : pct > 0 ? "#ffd166" : "#12b76a";
      g.fillText(pct >= 100 ? "GONE BELOW THE HORIZON" : pct + "% HIDDEN", left + 8, hz + 8);
      g.font = "10px 'IBM Plex Mono', monospace"; g.fillStyle = "#9fb3bb";
      g.fillText((L / 1000).toFixed(1) + " km (" + (L / MILE).toFixed(1) + " mi)", left + 8, hz + 24);
    });
  }
  function slRender(api) {
    var k = sl.k;
    api.redraw();
    var rows = [], obsVis = "\u2014", sub;
    if (sl.mode === "ship") {
      var b = sl.b ? bearing(sl.a, sl.b) : 45;
      var ship = dest(sl.a, sl.shipD, b);
      api.draw.pin(sl.a.lon, sl.a.lat, "OBSERVER " + m2(sl.ho), { left: true, dx: -10, dy: 0 });
      api.draw.pin(ship.lon, ship.lat, "SHIP", { right: true, dx: 10, dy: 0, color: api.colors.pin2 });
      api.draw.globeLine([sl.a, ship], api.colors.line, 2.5);
      var hid = hiddenGlobe(sl.shipD, sl.ho, sl.shipH, k);
      sub = "The schooner Te Vega, " + losHm(sl.shipH) + " to the main mast top, sails away. Press SAIL or drag the distance. The telescope zoom keeps the ship the same size.";
      rows.push({ label: "Distance", globe: dist1(sl.shipD), flat: dist1(sl.shipD), observed: "\u2014" });
      rows.push({ label: "Horizon for the observer", globe: dist1(horizonDist(sl.ho, k)), flat: "No curvature horizon; haze limits the view", observed: "\u2014" });
      rows.push({ label: "Ship hidden from the bottom up", globe: hid > 0 ? m2(Math.min(hid, sl.shipH)) + " of " + m2(sl.shipH) : "Nothing hidden yet", flat: "Nothing hidden; the ship only looks smaller", observed: "Ships are seen to go hull first, bottom up; refraction changes how far" });
      rows.push({ label: "Distance where the mast top goes", globe: dist1(horizonDist(sl.ho, k) + horizonDist(sl.shipH, k)), flat: "\u2014 (no curvature cut-off)", observed: "\u2014" });
    } else {
      var len = slLen(), flatLen = api.geom.flatDistance(sl.a, sl.b);
      api.draw.pin(sl.a.lon, sl.a.lat, "LIGHT / EYE " + m2(sl.ho), { left: true, dx: -10, dy: 0 });
      api.draw.pin(sl.b.lon, sl.b.lat, "TARGET " + m2(sl.ht), { right: true, dx: 10, dy: 0, color: api.colors.pin2 });
      api.draw.globeLine([sl.a, sl.b], api.colors.line, 2.5);
      var hidG = hiddenGlobe(len, sl.ho, sl.ht, k);
      var Re = R / (1 - k);
      if (sl.preset === "bedford") obsVis = "Rowbotham 1838: the flag stayed in view (Wallace 1870 found the bulge; see BEDFORD LEVEL)";
      
      sub = "Tap the map to move the light, then tap again to move the target. Set the heights and refraction below.";
      rows.push({ label: "Distance across the water", globe: dist1(len), flat: dist1(flatLen), observed: sl.preset === "bedford" ? "6 miles" : sl.preset === "light" ? "About 3 miles" : "\u2014" });
      if (sl.mid > 0) {
        var needG = holeLineHeight(len, sl.ho, sl.hh, sl.mid, k), needF = sl.ho + (sl.hh - sl.ho) / sl.mid;
        var tolH = 0.05 / sl.mid + 0.02;
        rows.push({ label: "Board with a hole at " + dist1(len * sl.mid) + ", hole " + m2(sl.hh), globe: "—", flat: "—", observed: sl.preset === "light" ? "Hole 17 ft above the water, 1.5 mi out; camera 17 ft (flatearth.ws)" : "—" });
        rows.push({ label: "Light height that shows through the hole", globe: m2(needG), flat: m2(needF), observed: sl.preset === "light" ? "Not seen at 17 ft; seen when held above the head (Newsweek)" : "—" });
        rows.push({ label: "At the set light height (" + m2(sl.ht) + ")", globe: Math.abs(sl.ht - needG) <= tolH ? "Seen through the hole" : sl.ht < needG ? "Too low by " + m2(needG - sl.ht) : "Too high by " + m2(sl.ht - needG), flat: Math.abs(sl.ht - needF) <= tolH ? "Seen through the hole" : sl.ht < needF ? "Too low by " + m2(needF - sl.ht) : "Too high by " + m2(sl.ht - needF), observed: "—" });
      } else
      rows.push({ label: "Target seen at the set heights?", globe: hidG >= sl.ht ? "No, fully hidden" : hidG > 0 ? "Top only, " + m2(hidG) + " hidden" : "Yes", flat: sl.ho > 0 || sl.ht > 0 ? "Yes" : "\u2014", observed: obsVis });
      rows.push({ label: "Water bulge at the midpoint", globe: m2(len * len / (8 * Re)), flat: "0 (level water)", observed: "\u2014" });
      rows.push({ label: "Horizon distance / dip for the eye", globe: dist1(horizonDist(sl.ho, k)) + ", dip " + arcmin(dipDeg(sl.ho, k)), flat: "No dip from curvature", observed: "Navigators correct sextant sights for horizon dip (Wikipedia, Horizon)" });
      rows.push({ label: "Lowest target height that is seen", globe: m2(hiddenGlobe(len, sl.ho, 0, k)), flat: "Any height above the water", observed: "\u2014" });
    }
    api.render({
      title: "LINE OF SIGHT OVER WATER",
      sub: sub + " Refraction k = " + k.toFixed(2) + (k ? " (rays bend with the curve)" : " (none)") + ".",
      rows: rows,
      sources: "Wikipedia, Horizon; Wikipedia, Bedford Level experiment; Newsweek, Behind the Curve ending (Feb 25, 2019); flatearth.ws, curvature analysis of Jeran Campanella's experiment. Refraction modelled as an effective radius R/(1-k).",
      links: [["flatearth.ws, curvature analysis of Jeran Campanella's experiment", "https://flatearth.ws/curvature-analysis-jeran-campanellas-experiment-featured-in-behind-the-curve"], ["Wikipedia, Horizon", "https://en.wikipedia.org/wiki/Horizon"], ["Newsweek, Behind the Curve ending (Feb 25, 2019)", "https://www.newsweek.com/behind-curve-netflix-ending-light-experiment-mark-sargent-documentary-movie-1343362"]]
    });
    if (sl.mode === "ship") losTiles(hiddenGlobe(sl.shipD, sl.ho, sl.shipH, k));
    slDraw();
  }
  function slStopSail() { if (sl.timer) clearInterval(sl.timer); sl.timer = null; }
  T.register("fe-sightline", {
    start: function (api) {
      sl.a = BED_A; sl.b = BED_B; sl.mode = "light"; sl.preset = "bedford"; sl.ho = 8 * 0.0254; sl.ht = 3 * FOOT; sl.k = 0; sl.next = 0;
      sl.shipD = 3000; sl.shipH = 41.3;
      api.focus([BED_A, BED_B], 2.2);
      var modes = api.buttons([
        { label: "LIGHT / LASER TEST", on: true, onClick: function () { setMode("light"); } },
        { label: "SHIP SAILING AWAY", on: false, onClick: function () { setMode("ship"); } }
      ]);
      var presets = api.buttons([
        { label: "BEDFORD 1838 (8 IN / 3 FT, 6 MI)", on: true, onClick: function () { preset("bedford"); } },
        { label: "BEHIND THE CURVE LIGHT TEST (17 FT, HOLE AT 1.5 MI, 3 MI)", on: false, onClick: function () { preset("light"); } }
      ]);
      sl.cv = api.canvas(150);
      losBuild();
      var s = sl.sliders;
      s.ho = api.slider({ label: "LIGHT / EYE HEIGHT", min: 0, max: 60, step: 0.05, value: sl.ho, format: function (v) { return m2(v); }, onInput: function (v) { sl.ho = v; custom(); slRender(api); } });
      s.ht = api.slider({ label: "TARGET HEIGHT", min: 0, max: 100, step: 0.05, value: sl.ht, format: function (v) { return m2(v); }, onInput: function (v) { sl.ht = v; custom(); slRender(api); } });
      s.mid = api.slider({ label: "MIDDLE BOARD WITH HOLE", min: 0, max: 0.9, step: 0.05, value: 0, format: function (v) { return v ? Math.round(v * 100) + "% of the way" : "OFF"; }, onInput: function (v) { sl.mid = v; row(s.hh).hidden = !(v > 0) || sl.mode === "ship"; custom(); slRender(api); } });
      s.hh = api.slider({ label: "HOLE HEIGHT", min: 0, max: 60, step: 0.05, value: 0, format: function (v) { return m2(v); }, onInput: function (v) { sl.hh = v; custom(); slRender(api); } });
      s.k = api.slider({ label: "REFRACTION k", min: 0, max: 0.25, step: 0.01, value: 0, format: function (v) { return v.toFixed(2); }, onInput: function (v) { sl.k = v; slRender(api); } });
      s.d = api.slider({ label: "SHIP DISTANCE", min: 500, max: 40000, step: 100, value: sl.shipD, format: function (v) { return (v / 1000).toFixed(1) + " km"; }, onInput: function (v) { sl.shipD = v; slRender(api); } });
      s.sh = api.slider({ label: "SHIP HEIGHT", min: 5, max: 60, step: 0.1, value: sl.shipH, format: function (v) { return (Math.round(v * 10) / 10) + " m"; }, onInput: function (v) { sl.shipH = v; slRender(api); } });
      var sail = api.buttons([{ label: "SAIL", on: false, onClick: function (b) {
        if (sl.timer) { slStopSail(); b.textContent = "SAIL"; b.classList.remove("is-on"); return; }
        if (sl.shipD >= 39900) setSlider(s.d, 500);
        b.textContent = "STOP"; b.classList.add("is-on");
        sl.timer = setInterval(function () {
          if (!active("fe-sightline")) { slStopSail(); return; }
          var v = Math.min(40000, sl.shipD + 120);
          setSlider(s.d, v);
          if (v >= 40000) { slStopSail(); b.textContent = "SAIL"; b.classList.remove("is-on"); }
        }, 60);
      } }])[0];
      function row(inp) { return inp.closest ? inp.closest("label") : inp.parentNode; }
      function setMode(m) {
        sl.mode = m; pressOnly(modes, m === "light" ? 0 : 1);
        slStopSail(); sail.textContent = "SAIL"; sail.classList.remove("is-on");
        var ship = m === "ship";
        presets[0].parentNode.hidden = ship;
        row(s.ht).hidden = ship; row(s.mid).hidden = ship; row(s.hh).hidden = ship || !(sl.mid > 0); row(s.d).hidden = !ship; row(s.sh).hidden = !ship; sail.parentNode.hidden = !ship;
        losMode(ship);
        slRender(api);
      }
      function custom() { if (sl.lock) return; sl.preset = "custom"; pressOnly(presets, -1); }
      function preset(p) {
        sl.lock = true;
        if (p === "bedford") { sl.a = BED_A; sl.b = BED_B; setSlider(s.ho, 8 * 0.0254); setSlider(s.ht, 3 * FOOT); setSlider(s.mid, 0); setSlider(s.hh, 0); }
        else { sl.b = dest(sl.a, 3 * MILE, bearing(sl.a, sl.b)); setSlider(s.ho, 17 * FOOT); setSlider(s.ht, 17 * FOOT); setSlider(s.mid, 0.5); setSlider(s.hh, 17 * FOOT); }
        setSlider(s.k, 0);
        sl.lock = false; sl.preset = p; pressOnly(presets, p === "bedford" ? 0 : 1);
        api.focus([sl.a, sl.b], 2.2);
        slRender(api);
      }
      api.onTap(function (ll) {
        if (sl.next === 0) { var d = slLen(), b = bearing(sl.a, sl.b); sl.a = ll; if (sl.mode === "light") sl.b = dest(ll, d, b); sl.next = 1; }
        else { sl.b = ll; sl.next = 0; }
        custom(); slRender(api);
      });
      sl.onResize = function () { if (active("fe-sightline")) slDraw(); };
      window.addEventListener("resize", sl.onResize);
      setMode("light");
    },
    stop: function () { slStopSail(); if (sl.onResize) window.removeEventListener("resize", sl.onResize); sl.cv = null; losTeardown(); }
  });

  // ================================================================ GYROSCOPE
  var SIDEREAL_RATE = 360 / (23 + 56 / 60 + 4 / 3600); // 15.041 deg per hour
  var gy = { lon: 2.35, lat: 45, hours: 0, speed: 3600, run: true, timer: null, last: 0, cv: null, slider: null, axis: "vertical" };
  function gyRate() { return gy.axis === "polar" ? SIDEREAL_RATE : SIDEREAL_RATE * Math.sin(gy.lat * D2R); }
  function hmText(h) { var H = Math.floor(h), M = Math.floor((h - H) * 60); return H + " h " + (M < 10 ? "0" : "") + M + " min"; }
  function gyDraw() {
    var cv = gy.cv; if (!cv) return;
    cv.fit();
    var g = cv.ctx, W = cv.w, H = cv.h;
    g.clearRect(0, 0, W, H);
    var ang = gyRate() * gy.hours;
    [0, 1].forEach(function (p) {
      var cx = W * (p ? 0.75 : 0.25), cy = H / 2 + 6, r = Math.min(W / 4 - 14, H / 2 - 22);
      var a = p ? 0 : ang;
      g.strokeStyle = "rgba(159,212,226,0.45)"; g.lineWidth = 1.5;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      for (var t = 0; t < 360; t += 15) {
        var tr = t * D2R, l = t % 90 === 0 ? 8 : 4;
        g.beginPath(); g.moveTo(cx + Math.sin(tr) * r, cy - Math.cos(tr) * r); g.lineTo(cx + Math.sin(tr) * (r - l), cy - Math.cos(tr) * (r - l)); g.stroke();
      }
      // the gyro keeps its direction in space; against the ground it turns clockwise in the
      // north (seen from above) and counterclockwise in the south
      var ar = a * D2R;
      g.strokeStyle = p ? "#d3b3f0" : "#9fd4e2"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx - Math.sin(ar) * r * 0.75, cy + Math.cos(ar) * r * 0.75); g.lineTo(cx + Math.sin(ar) * r * 0.85, cy - Math.cos(ar) * r * 0.85); g.stroke();
      g.fillStyle = "#ffd166"; g.beginPath(); g.arc(cx + Math.sin(ar) * r * 0.85, cy - Math.cos(ar) * r * 0.85, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e9eef0"; g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill();
      panelLabel(g, p ? "FLAT, STATIONARY" : "GLOBE, ROTATING", cx - r, 4, p ? "#d3b3f0" : "#9fd4e2");
      var shown = ((a % 360) + 360) % 360;
      g.font = "bold 12px 'IBM Plex Mono', monospace"; g.fillStyle = "#ffd166"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText((Math.abs(a) >= 360 ? Math.floor(Math.abs(a) / 360) + " turns + " : "") + Math.abs(a % 360).toFixed(1) + "\u00b0", cx, cy + r * 0.45);
      void shown;
    });
    g.font = "10px 'IBM Plex Mono', monospace"; g.fillStyle = "#9fb3bb"; g.textAlign = "center"; g.textBaseline = "bottom";
    g.fillText("Gyro time " + hmText(gy.hours) + " at " + (gy.speed === 1 ? "real speed" : gy.speed + "\u00d7"), W / 2, H - 2);
  }
  function gyRender(api) {
    api.redraw();
    var north = gy.lat >= 0, rate = gyRate();
    api.draw.pin(gy.lon, gy.lat, "GYROSCOPE " + api.fmt.lat(gy.lat), { text: Math.abs(gy.lat) < 0.5 && gy.axis === "vertical" ? undefined : (north ? "cw" : "ccw"), dy: -16, by: 22, color: api.colors.globeLine });
    var turn = Math.abs(rate) > 1e-6 ? 360 / Math.abs(rate) : null;
    api.render({
      title: "GYROSCOPE",
      sub: "Tap the disc to move the gyroscope. It keeps pointing the same way in space; the dial shows how far it turns against the ground. Use the speed buttons to run time faster.",
      rows: [
        { label: gy.axis === "polar" ? "Drift, axis parallel to Earth's axis" : "Drift about the vertical at " + api.fmt.lat(gy.lat), globe: Math.abs(rate).toFixed(2) + "\u00b0 per hour" + (gy.axis === "vertical" && Math.abs(gy.lat) >= 0.5 ? (north ? ", clockwise from above" : ", counterclockwise from above") : ""), flat: "0\u00b0 per hour from the ground (a stationary disc does not turn)", observed: "Behind the Curve: a $20,000 ring laser gyroscope read about 15\u00b0 per hour (New Scientist)" },
        { label: "Turned so far (" + hmText(gy.hours) + ")", globe: Math.abs(rate * gy.hours).toFixed(1) + "\u00b0", flat: "0\u00b0", observed: "\u2014" },
        { label: "Time for one full turn", globe: turn ? (turn >= 1000 ? "Very long" : turn.toFixed(1) + " h") : "Never (equator, vertical axis)", flat: "Never", observed: "\u2014" },
        { label: "Explanation offered for the drift", globe: "Earth turns 360\u00b0 per sidereal day (23 h 56 min)", flat: "Suggested in the film: the gyro picks up the sky's motion ('heaven energies')", observed: "A zero-gauss chamber did not remove the drift (New Scientist)" }
      ],
      sources: "New Scientist, Feedback: Flat Earthers accidentally prove themselves wrong (2019); Wikipedia, Ring laser gyroscope; Wikipedia, Sidereal time.",
      links: [["New Scientist, Feedback: Flat Earthers accidentally prove themselves wrong (2019)", "https://www.newscientist.com/article/2196106-feedback-flat-earthers-accidentally-prove-themselves-wrong/"], ["Wikipedia, Ring laser gyroscope", "https://en.wikipedia.org/wiki/Ring_laser_gyroscope"], ["Wikipedia, Sidereal time", "https://en.wikipedia.org/wiki/Sidereal_time"]]
    });
    gyDraw();
  }
  T.register("fe-gyro", {
    start: function (api) {
      gy.lon = 2.35; gy.lat = 45; gy.hours = 0; gy.speed = 3600; gy.run = true; gy.axis = "vertical";
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -60 }, { lon: 180, lat: -60 }, { lon: 90, lat: -60 }, { lon: -90, lat: -60 }], 1.1);
      gy.cv = api.canvas(150);
      var run = api.buttons([
        { label: "PAUSE", on: true, onClick: function (b) { gy.run = !gy.run; b.textContent = gy.run ? "PAUSE" : "RUN"; b.classList.toggle("is-on", gy.run); } },
        { label: "RESET", on: false, onClick: function () { gy.hours = 0; gyRender(api); } }
      ]);
      void run;
      var SPEEDS = [1, 60, 600, 3600, 36000];
      var sp = api.buttons(SPEEDS.map(function (v, i) { return { label: v === 1 ? "REAL TIME" : v + "\u00d7", on: v === gy.speed, onClick: function () { gy.speed = v; pressOnly(sp, i); gyDraw(); } }; }));
      var ax = api.buttons([
        { label: "AXIS: VERTICAL", on: true, onClick: function () { gy.axis = "vertical"; pressOnly(ax, 0); gyRender(api); } },
        { label: "AXIS: PARALLEL TO EARTH'S AXIS", on: false, onClick: function () { gy.axis = "polar"; pressOnly(ax, 1); gyRender(api); } }
      ]);
      gy.slider = api.slider({ label: "LATITUDE", min: -90, max: 90, step: 0.1, value: gy.lat, format: function (v) { return api.fmt.lat(v); }, onInput: function (v) { gy.lat = v; gyRender(api); } });
      api.onTap(function (ll) { gy.lon = ll.lon; setSlider(gy.slider, Math.round(ll.lat * 10) / 10); });
      gy.last = performance.now();
      var lastRows = 0;
      gy.timer = setInterval(function () {
        if (!active("fe-gyro")) return;
        var now = performance.now(), dt = (now - gy.last) / 1000; gy.last = now;
        if (!gy.run) return;
        gy.hours += dt * gy.speed / 3600;
        gyDraw();
        if (now - lastRows > 1000) { lastRows = now; gyRender(api); }
      }, 50);
      gy.onResize = function () { if (active("fe-gyro")) gyDraw(); };
      window.addEventListener("resize", gy.onResize);
      gyRender(api);
    },
    stop: function () { if (gy.timer) clearInterval(gy.timer); gy.timer = null; if (gy.onResize) window.removeEventListener("resize", gy.onResize); gy.cv = null; }
  });

  // ================================================================ LUNAR ECLIPSE
  // NASA GSFC "Lunar Eclipses: 2021 - 2030" (Fred Espenak): date, TD of greatest eclipse, type,
  // saros, umbral magnitude, partial / total durations, visibility.
  var EC = [
    ["2021-05-26", "11:19:53", "Total", 121, 1.009, "03h07m", "00h15m", "e Asia, Australia, Pacific, Americas"],
    ["2021-11-19", "09:04:06", "Partial", 126, 0.974, "03h28m", "", "Americas, n Europe, e Asia, Australia, Pacific"],
    ["2022-05-16", "04:12:42", "Total", 131, 1.414, "03h27m", "01h25m", "Americas, Europe, Africa"],
    ["2022-11-08", "11:00:22", "Total", 136, 1.359, "03h40m", "01h25m", "Asia, Australia, Pacific, Americas"],
    ["2023-05-05", "17:24:05", "Penumbral", 141, -0.046, "", "", "Africa, Asia, Australia"],
    ["2023-10-28", "20:15:18", "Partial", 146, 0.122, "01h17m", "", "e Americas, Europe, Africa, Asia, Australia"],
    ["2024-03-25", "07:13:59", "Penumbral", 113, -0.132, "", "", "Americas"],
    ["2024-09-18", "02:45:25", "Partial", 118, 0.085, "01h03m", "", "Americas, Europe, Africa"],
    ["2025-03-14", "06:59:56", "Total", 123, 1.178, "03h38m", "01h05m", "Pacific, Americas, w Europe, w Africa"],
    ["2025-09-07", "18:12:58", "Total", 128, 1.362, "03h29m", "01h22m", "Europe, Africa, Asia, Australia"],
    ["2026-03-03", "11:34:52", "Total", 133, 1.151, "03h27m", "00h58m", "e Asia, Australia, Pacific, Americas"],
    ["2026-08-28", "04:14:04", "Partial", 138, 0.930, "03h18m", "", "e Pacific, Americas, Europe, Africa"],
    ["2027-02-20", "23:14:06", "Penumbral", 143, -0.057, "", "", "Americas, Europe, Africa, Asia"],
    ["2027-07-18", "16:04:09", "Penumbral", 110, -1.068, "", "", "e Africa, Asia, Australia, Pacific"],
    ["2027-08-17", "07:14:59", "Penumbral", 148, -0.525, "", "", "Pacific, Americas"],
    ["2028-01-12", "04:14:13", "Partial", 115, 0.066, "00h56m", "", "Americas, Europe, Africa"],
    ["2028-07-06", "18:20:57", "Partial", 120, 0.389, "02h21m", "", "Europe, Africa, Asia, Australia"],
    ["2028-12-31", "16:53:15", "Total", 125, 1.246, "03h29m", "01h11m", "Europe, Africa, Asia, Australia, Pacific"],
    ["2029-06-26", "03:23:22", "Total", 130, 1.844, "03h40m", "01h42m", "Americas, Europe, Africa, Mid East"],
    ["2029-12-20", "22:43:12", "Total", 135, 1.117, "03h33m", "00h54m", "Americas, Europe, Africa, Asia"],
    ["2030-06-15", "18:34:34", "Partial", 140, 0.502, "02h24m", "", "Europe, Africa, Asia, Australia"],
    ["2030-12-09", "22:28:51", "Penumbral", 145, -0.163, "", "", "Americas, Europe, Africa, Asia"]
  ];
  var DELTA_T = 69; // seconds, TD - UT in this decade (approximate)
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function ecDate(e) { return new Date(Date.parse(e[0] + "T" + e[1] + "Z") - DELTA_T * 1000); }
  function ecName(e) { var p = e[0].split("-"); return p[0] + " " + MON[Number(p[1]) - 1] + " " + p[2]; }
  var RU = 2.7, RP = 4.85, MOON_V = 2.0; // Moon radii; Moon radii per hour against the shadow
  var ec = { i: 0, t: 0, run: false, timer: null, tilt: 40, cv: null };
  function subPoint(time, moon) {
    var p = moon
      ? C.Simon1994PlanetaryPositions.computeMoonPositionInEarthInertialFrame(time, new C.Cartesian3())
      : C.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time, new C.Cartesian3());
    var m = C.Transforms.computeIcrfToFixedMatrix(time, new C.Matrix3()) || C.Transforms.computeTemeToPseudoFixedMatrix(time, new C.Matrix3());
    C.Matrix3.multiplyByVector(m, p, p);
    var n = C.Cartesian3.normalize(p, p);
    var g = C.Cartographic.fromCartesian(n);
    return { lon: C.Math.toDegrees(g.longitude), lat: C.Math.toDegrees(g.latitude), v: n };
  }
  function ecHalfSpan(e) {
    var d = RU + 1 - 2 * e[4]; // Moon centre to shadow axis at greatest eclipse, Moon radii
    var reach = Math.max(RP + 1, d + 0.3);
    return Math.sqrt(Math.max(0.5, reach * reach - d * d)) / MOON_V; // hours
  }
  function ecDraw() {
    var cv = ec.cv; if (!cv) return;
    cv.fit();
    var g = cv.ctx, W = cv.w, H = cv.h, e = EC[ec.i];
    g.clearRect(0, 0, W, H);
    var d = RU + 1 - 2 * e[4];
    var half = W / 2;
    [0, 1].forEach(function (p) {
      var left = p * half, cx = left + half / 2, cy = H / 2 + 4;
      var s = Math.min((half - 16) / (2 * (RP + 1.6)), (H - 30) / (2 * Math.max(RP, d + 1.4)));
      var sq = p ? Math.max(0.08, Math.sin(ec.tilt * D2R)) : 1; // flat: a disc lit at an angle casts an ellipse
      var ex = 0; // shadow centre
      function shadow(rad, color) { g.fillStyle = color; g.beginPath(); g.ellipse(cx + ex, cy, rad * s, rad * s * sq, 0, 0, Math.PI * 2); g.fill(); }
      shadow(RP, "rgba(120,130,140,0.18)");
      shadow(RU, "rgba(80,20,10,0.35)");
      var mx = cx + ec.t * MOON_V * s, my = cy - d * s;
      g.fillStyle = "#d8dee9"; g.beginPath(); g.arc(mx, my, s, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.arc(mx, my, s, 0, Math.PI * 2); g.clip();
      g.fillStyle = "rgba(90,90,100,0.35)"; g.beginPath(); g.ellipse(cx + ex, cy, RP * s, RP * s * sq, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(150,40,20,0.92)"; g.beginPath(); g.ellipse(cx + ex, cy, RU * s, RU * s * sq, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = "rgba(255,209,102,0.35)"; g.setLineDash([4, 4]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(left + 6, my); g.lineTo(left + half - 6, my); g.stroke(); g.setLineDash([]);
      panelLabel(g, p ? "IF A FLAT DISC CAST IT (LIT AT " + ec.tilt + "\u00b0)" : "GLOBE: A SPHERE'S SHADOW", left + 6, 4, p ? "#d3b3f0" : "#9fd4e2");
    });
    g.font = "10px 'IBM Plex Mono', monospace"; g.fillStyle = "#9fb3bb"; g.textAlign = "center"; g.textBaseline = "bottom";
    var t = ec.t, sign = t < 0 ? "\u2212" : "+";
    g.fillText("Greatest eclipse " + sign + Math.floor(Math.abs(t)) + " h " + String(Math.round((Math.abs(t) % 1) * 60)).padStart(2, "0") + " min", W / 2, H - 2);
  }
  function ecRender(api) {
    var e = EC[ec.i], when = ecDate(e);
    var time = C.JulianDate.fromDate(when);
    var sun = subPoint(time, false), moon = subPoint(time, true);
    var anti = C.Cartesian3.negate(sun.v, new C.Cartesian3());
    var off = Math.acos(Math.max(-1, Math.min(1, C.Cartesian3.dot(anti, moon.v)))) * R2D;
    api.redraw();
    // The Moon is above the horizon inside this line (90 degrees from the point under the Moon).
    var pts = [];
    for (var b = 0; b <= 360; b += 3) pts.push(dest(moon, R * Math.PI / 2, b));
    var ds = api.ds();
    if (ds) ds.entities.add({ polyline: { positions: pts.map(function (p) { return C.Cartesian3.fromDegrees(p.lon, p.lat, 0); }), width: 2, arcType: C.ArcType.GEODESIC,
      material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString("#d8dee9"), dashLength: 10 }) } });
    api.draw.pin(moon.lon, moon.lat, "MOON OVERHEAD", { color: "#d8dee9", size: 14 });
    api.draw.pin(sun.lon, sun.lat, "SUN OVERHEAD", { color: "#ffd166", size: 14, dy: 18, below: true });
    var type = e[2] + ", umbral magnitude " + e[4].toFixed(3);
    var dur = e[5] ? "Partial phases " + e[5].replace("h", " h ").replace("m", " min") + (e[6] ? ", total " + e[6].replace("h", " h ").replace("m", " min") : "") : "Penumbral only";
    api.render({
      title: "LUNAR ECLIPSE",
      sub: ecName(e) + ", greatest eclipse " + when.toISOString().slice(11, 19) + " UT. Press PLAY to run the Moon through Earth's shadow. Dashed line on the map: where the Moon is above the horizon at that moment.",
      rows: [
        { label: "Eclipse", globe: "\u2014", flat: "\u2014", observed: type + ". " + dur + " (NASA)" },
        { label: "Shape of the shadow on the Moon", globe: "Always a round arc: a sphere's shadow is a circle from any direction", flat: "A disc's shadow is round only when lit face-on; at " + ec.tilt + "\u00b0 it is an ellipse " + Math.round(100 * Math.sin(ec.tilt * D2R)) + "% as tall", observed: "Earth's shadow edge on the Moon is a curved, circular arc (Aristotle; Wikipedia, Flat Earth)" },
        { label: "What makes the shadow", globe: "Earth between the Sun and the Moon", flat: "Sun and Moon both above the disc; the Flat Earth Wiki proposes a shadow object or bent light", observed: "Lunar eclipses happen only at full moon" },
        { label: "Sun and Moon at greatest eclipse", globe: "Moon " + off.toFixed(2) + "\u00b0 from the point opposite the Sun (Cesium)", flat: "Overhead points " + api.fmt.dist(api.geom.flatDistance(sun, moon)) + " apart on the disc", observed: "\u2014" },
        { label: "Who can see it", globe: "Everyone with the Moon above the horizon: inside the dashed line", flat: "Everyone who can see the Moon", observed: "NASA: " + e[7] }
      ],
      sources: "NASA GSFC, Lunar Eclipses: 2021 - 2030 (Fred Espenak); CesiumJS Simon 1994 planetary positions; The Flat Earth Wiki, Lunar Eclipse; Wikipedia, Flat Earth. Shadow sizes approximate.",
      links: [["NASA GSFC, Lunar Eclipses: 2021 - 2030 (Fred Espenak)", "https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html"], ["The Flat Earth Wiki, Lunar Eclipse", "https://wiki.tfes.org/Lunar_Eclipse"], ["Wikipedia, Flat Earth", "https://en.wikipedia.org/wiki/Flat_Earth"]]
    });
    ecDraw();
  }
  function ecDefault() {
    var now = Date.now(), best = 0;
    EC.forEach(function (e, i) { if (ecDate(e).getTime() <= now) best = i; });
    return best;
  }
  T.register("fe-eclipse", {
    start: function (api) {
      ec.i = ecDefault(); ec.t = -ecHalfSpan(EC[ec.i]); ec.run = false; ec.tilt = 40;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -90 }, { lon: 180, lat: -90 }, { lon: 90, lat: -90 }, { lon: -90, lat: -90 }], 1.05);
      var next = -1, now = Date.now();
      EC.forEach(function (e, i) { if (next < 0 && ecDate(e).getTime() > now) next = i; });
      api.select({ label: "ECLIPSE", value: ec.i, items: EC.map(function (e, i) {
        return { value: i, label: ecName(e) + " " + e[2].toUpperCase() + (i === next ? " (NEXT)" : i === ec.i ? " (LATEST)" : "") };
      }), onChange: function (v) { ec.i = Number(v); ec.t = -ecHalfSpan(EC[ec.i]); api.setClock(ecDate(EC[ec.i])); ecRender(api); } });
      ec.cv = api.canvas(150);
      var play = api.buttons([
        { label: "PLAY", on: false, onClick: function (b) { ec.run = !ec.run; if (ec.run && ec.t >= ecHalfSpan(EC[ec.i]) - 0.01) ec.t = -ecHalfSpan(EC[ec.i]); b.textContent = ec.run ? "PAUSE" : "PLAY"; b.classList.toggle("is-on", ec.run); } },
        { label: "GREATEST ECLIPSE", on: false, onClick: function () { ec.t = 0; ecDraw(); } }
      ]);
      api.slider({ label: "FLAT DISC LIT AT", min: 5, max: 90, step: 1, value: ec.tilt, format: function (v) { return v + "\u00b0"; }, onInput: function (v) { ec.tilt = v; ecRender(api); } });
      api.setClock(ecDate(EC[ec.i]));
      ec.timer = setInterval(function () {
        if (!active("fe-eclipse") || !ec.run) return;
        var span = ecHalfSpan(EC[ec.i]);
        ec.t += 0.05 * span / 3; // whole eclipse in about 6 seconds
        if (ec.t >= span) { ec.t = span; ec.run = false; play[0].textContent = "PLAY"; play[0].classList.remove("is-on"); }
        ecDraw();
      }, 50);
      ec.onResize = function () { if (active("fe-eclipse")) ecDraw(); };
      window.addEventListener("resize", ec.onResize);
      ecRender(api);
    },
    stop: function () { if (ec.timer) clearInterval(ec.timer); ec.timer = null; if (ec.onResize) window.removeEventListener("resize", ec.onResize); ec.cv = null; }
  });

  // ================================================================ BALLOONS & GPS
  var GPS_ALT = 20200000;
  var bl = { lon: -100, lat: 40, h: 30000, fov: 60, gps: true, cv: null };
  // Bend of the horizon in a straight-lens (rectilinear) camera aimed at the horizon: how far the
  // horizon at the frame edge sits below its centre, in degrees.
  function horizonSag(h, fovDeg) {
    var d = Math.acos(R / (R + h)), a = fovDeg / 2 * D2R;
    var up = Math.sin(d) * Math.cos(d) * (Math.cos(a) - 1);
    var fw = Math.cos(d) * Math.cos(d) * Math.cos(a) + Math.sin(d) * Math.sin(d);
    return -Math.atan2(up, fw) * R2D;
  }
  function blDraw() {
    var cv = bl.cv; if (!cv) return;
    cv.fit();
    var g = cv.ctx, W = cv.w, H = cv.h;
    g.clearRect(0, 0, W, H);
    var half = W / 2, vh = H;
    var f = 0.5 * (half - 8) / Math.tan(bl.fov / 2 * D2R); // pixels per tan(angle)
    var dip = Math.acos(R / (R + bl.h));
    [0, 1].forEach(function (p) {
      var left = p * half + 4, w = half - 8, cx = left + w / 2, cy = vh / 2;
      var sky = Math.min(1, bl.h / 40000);
      var grd = g.createLinearGradient(0, 4, 0, cy);
      grd.addColorStop(0, "rgb(" + Math.round(70 * (1 - sky)) + "," + Math.round(130 * (1 - sky) + 8) + "," + Math.round(200 * (1 - sky) + 20) + ")");
      grd.addColorStop(1, "rgb(" + Math.round(150 - 60 * sky) + "," + Math.round(190 - 70 * sky) + "," + Math.round(225 - 60 * sky) + ")");
      g.save(); g.beginPath(); g.rect(left, 4, w, vh - 8); g.clip();
      g.fillStyle = grd; g.fillRect(left, 4, w, vh - 8);
      g.fillStyle = "#20405a";
      g.beginPath();
      if (p === 0) {
        // horizon points across the view, projected through a straight lens aimed at the horizon centre
        for (var i = 0; i <= 40; i++) {
          var az = (-bl.fov / 2 - 5 + (bl.fov + 10) * i / 40) * D2R;
          var v = [Math.cos(dip) * Math.sin(az), Math.cos(dip) * Math.cos(az), -Math.sin(dip)];
          var fwd = [0, Math.cos(dip), -Math.sin(dip)], up = [0, Math.sin(dip), Math.cos(dip)];
          var z = v[1] * fwd[1] + v[2] * fwd[2], y = v[1] * up[1] + v[2] * up[2];
          var px = cx + f * (v[0] / z), py = cy - f * (y / z);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.lineTo(left + w + 20, vh + 10); g.lineTo(left - 20, vh + 10);
      } else {
        g.moveTo(left - 5, cy); g.lineTo(left + w + 5, cy); g.lineTo(left + w + 5, vh + 10); g.lineTo(left - 5, vh + 10);
      }
      g.closePath(); g.fill();
      g.restore();
      panelLabel(g, p ? "FLAT: LEVEL HORIZON" : "GLOBE: HORIZON " + arcmin(dip * R2D) + " BELOW LEVEL", left + 4, 8, p ? "#d3b3f0" : "#9fd4e2");
      g.strokeStyle = "rgba(255,209,102,0.5)"; g.setLineDash([3, 4]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(left, cy); g.lineTo(left + w, cy); g.stroke(); g.setLineDash([]);
    });
    g.font = "10px 'IBM Plex Mono', monospace"; g.fillStyle = "#9fb3bb"; g.textAlign = "center"; g.textBaseline = "bottom";
    g.fillText("Camera view, straight " + bl.fov + "\u00b0 lens aimed at the horizon. Dotted line: eye level.", W / 2, H - 6);
  }
  function blRender(api) {
    api.redraw();
    var h = bl.h, hd = horizonDist(h, 0), dip = dipDeg(h, 0), sag = horizonSag(h, bl.fov);
    var gpsR = R * Math.acos(R / (R + GPS_ALT));
    api.draw.pin(bl.lon, bl.lat, "BALLOON " + (h / 1000).toFixed(1) + " KM", { color: "#ffd166" });
    ring(api, bl, hd, "#7fd3ff", 2);
    if (bl.gps) ring(api, bl, gpsR, "#12b76a", 1.5);
    api.render({
      title: "BALLOONS & GPS",
      sub: "Slide the balloon up. Tap the disc to move it. Blue dashed ring: the globe horizon from the balloon" + (bl.gps ? "; green ring: the ground a GPS satellite straight overhead can see." : "."),
      rows: [
        { label: "Distance to the horizon", globe: api.fmt.dist(hd), flat: "Set by haze and visibility, not by curvature", observed: "\u2014" },
        { label: "Horizon below eye level (dip)", globe: arcmin(dip), flat: "About 0\u00b0 (" + arcmin(Math.atan(h / 1000000) * R2D) + " for a horizon 1,000 km away)", observed: "Navigators correct sextant sights for horizon dip (Wikipedia, Horizon)" },
        { label: "Horizon bend across a " + bl.fov + "\u00b0 straight lens", globe: arcmin(sag) + " lower at the edges", flat: "Straight", observed: "Wide-angle and fisheye lenses bend the horizon by themselves; check the lens before reading curve from footage" },
        { label: "Balloon heights", globe: "\u2014", flat: "\u2014", observed: "High-altitude balloons usually reach 18\u201337 km; record 53.7 km in 2013 (Wikipedia)" },
        { label: "GPS satellites", globe: "31 operational, about 20,200 km up, two orbits a day; each sees ground out to " + api.fmt.km(gpsR), flat: "No orbiting satellites in the model; the signals would need another source", observed: "Satellite clocks are set for relativity: 38 microseconds a day (Wikipedia, GPS)" }
      ],
      sources: "Wikipedia, High-altitude balloon; Wikipedia, Horizon; Wikipedia, Global Positioning System.",
      links: [["Wikipedia, High-altitude balloon", "https://en.wikipedia.org/wiki/High-altitude_balloon"], ["Wikipedia, Horizon", "https://en.wikipedia.org/wiki/Horizon"], ["Wikipedia, Global Positioning System", "https://en.wikipedia.org/wiki/Global_Positioning_System"]]
    });
    blDraw();
  }
  T.register("fe-balloon", {
    start: function (api) {
      bl.lon = -100; bl.lat = 40; bl.h = 30000; bl.fov = 60; bl.gps = true;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -40 }, { lon: 180, lat: -40 }, { lon: 90, lat: -40 }, { lon: -90, lat: -40 }], 1.1);
      bl.cv = api.canvas(140);
      api.slider({ label: "BALLOON ALTITUDE", min: 0.1, max: 50, step: 0.1, value: 30, format: function (v) { return v.toFixed(1) + " km"; }, onInput: function (v) { bl.h = v * 1000; blRender(api); } });
      var lens = api.buttons([30, 60, 90].map(function (v, i) { return { label: v + "\u00b0 LENS", on: v === 60, onClick: function () { bl.fov = v; pressOnly(lens, i); blRender(api); } }; }));
      api.buttons([{ label: "GPS SATELLITE OVERHEAD", on: true, onClick: function (b) { bl.gps = !bl.gps; b.classList.toggle("is-on", bl.gps); b.setAttribute("aria-pressed", bl.gps ? "true" : "false"); blRender(api); } }]);
      api.onTap(function (ll) { bl.lon = ll.lon; bl.lat = ll.lat; blRender(api); });
      bl.onResize = function () { if (active("fe-balloon")) blDraw(); };
      window.addEventListener("resize", bl.onResize);
      blRender(api);
    },
    stop: function () { if (bl.onResize) window.removeEventListener("resize", bl.onResize); bl.cv = null; }
  });
})();
