/* Global Status: FLAT EARTH historical tests, batch 2.
 * Uses the shared card from flat-earth-tests.js. Tests here:
 *   fe-chicago   CHICAGO SKYLINE FROM MICHIGAN
 *   fe-antarctic 24-HOUR ANTARCTIC SUN
 *   fe-foucault  FOUCAULT PENDULUM
 *   fe-stars     STAR TRAILS
 *
 * Sources (checked Dec 14, 2026):
 *  - Chicago skyline: ABC57 (South Bend), "Mirage of Chicago skyline seen from Michigan
 *    shoreline", Apr 29, 2015: photo by Joshua Nowicki on Tuesday night (Apr 28, 2015) from
 *    Grand Mere State Park, Stevensville, "almost 60 miles away"; described as a superior
 *    mirage from an inversion over the cool lake. Willis Tower architectural height
 *    1,451 ft (442 m): Wikipedia "Willis Tower", coordinates 41.8789 N 87.6358 W.
 *    Grand Mere State Park: Wikipedia, 42.00806 N 86.54417 W.
 *  - Antarctic sun: Wikipedia "Amundsen-Scott South Pole Station": the only inhabited place
 *    where the Sun is continuously visible for six months, highest at the December solstice.
 *  - Foucault pendulum: Wikipedia "Foucault pendulum": rotation rate 360 degrees x sin(latitude)
 *    per sidereal day; clockwise in the north, counterclockwise in the south, none at the
 *    equator; a pendulum day is one sidereal day divided by the sine of the latitude.
 *    Sidereal day 23 h 56 min 4 s.
 *  - Star trails: stars circle the celestial poles; counterclockwise around the north
 *    celestial pole and clockwise around the south celestial pole as seen from the ground
 *    (same sense as the Foucault description above).
 * Original code for this project.
 */
(function () {
  "use strict";
  var T = window.GsaFlatEarthTests;
  if (!T) return;
  var R = 6378137, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var FOOT = 0.3048;

  function declinationDeg(doy, hour) {
    var g = (2 * Math.PI / 365) * ((doy - 1) + (hour - 12) / 24), g2 = 2 * g, g3 = 3 * g;
    return (0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(g2) +
      0.000907 * Math.sin(g2) - 0.002697 * Math.cos(g3) + 0.00148 * Math.sin(g3)) * R2D;
  }
  function doyOfDate(d) { return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1; }

  function horizonDistance(ho, k) {
    var Re = R / (1 - (k || 0));
    return Re * Math.acos(Re / (Re + ho));
  }
  function ft(m) { return (m / FOOT).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " ft"; }

  // ================================================================ CHICAGO SKYLINE
  // Card look upgrade (noglobe.app, Dec 21 2026): two view panels across Lake Michigan
  // (globe model, flat model) using Will's skyline photo, a side view of the lake, number
  // tiles, the same eye height and refraction sliders, and a folding numbers table, in the
  // same style as the LINE OF SIGHT OVER WATER card.
  //
  // Photo: Will's clearer "Cooler and less humid" photo (bottom of his two-photo image),
  // cropped below its label, scaled up 3x with Lanczos. Scale: the roof of Willis Tower
  // (1,451 ft, 442 m) is at source row 312.5 and the lake waterline at row 425, so
  // 112.5 source px = 1,451 ft. The skyline is sunk by the horizon sight line height at
  // Chicago (the corrected LINE OF SIGHT drop) on that scale, and cut at the waterline.
  // Optional "HOT, HAZY AIR" photo: the hazy "Hot and humid" photo, aligned to the clear one.
  var CH_OBS = { lon: -86.54417, lat: 42.00806, name: "GRAND MERE STATE PARK" };
  var CH_CITY = { lon: -87.6358, lat: 41.8789, name: "CHICAGO (WILLIS TOWER)" };
  var WILLIS = 1451 * FOOT;
  var WILLIS_TIP = 1729 * FOOT; // highest antenna tip, 1,729 ft (Wikipedia, Willis Tower)
  var chi = { eye: 6, k: 0, hazy: false };
  var CHI_V = "ng20261221u";
  // Fractions of each photo's height. roofY / waterY are source rows.
  var CHI_PHOTOS = {
    clear: { src: "/images/chicago-skyline-clear.webp", w: 1280, h: 720, y0: 0, roofY: 309, waterY: 398.5, sx: 1, dx: 0 },
    // hazy rendering: matched to the clear one by aligning Willis Tower (x 265 -> 390),
    // the right-hand tall tower (x 1021 -> 909) and the waterline (scale 0.686).
    hazy: { src: "/images/chicago-skyline-hazy.webp", w: 1280, h: 720, y0: 0, waterY: 420.5, sx: 0.686, dx: 11 }
  };
  var chiImg = { clear: null, hazy: null };
  var chiUi = null, chiFold = null;

  function chiMk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function chiCanvas(parent, cls) {
    var cv = chiMk("canvas", cls);
    parent.appendChild(cv);
    var o = { canvas: cv, ctx: cv.getContext("2d"), w: 0, h: 0 };
    o.fit = function () {
      var rc = cv.getBoundingClientRect();
      var w = Math.max(60, Math.round(rc.width || cv.clientWidth || parent.clientWidth || 240));
      var h = Math.max(40, Math.round(rc.height || cv.clientHeight || 160));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.w = w; o.h = h;
      return o;
    };
    return o;
  }
  function chiLoadImages() {
    if (chiImg.clear || typeof Image === "undefined") return;
    ["clear", "hazy"].forEach(function (key) {
      var im = new Image();
      im.onload = function () { if (window.GsaFlatEarthTests.active() === "fe-chicago") chiDraw(); };
      im.src = CHI_PHOTOS[key].src + "?v=" + CHI_V;
      chiImg[key] = im;
    });
  }
  function chiReady(im) { return !!(im && im.complete && im.naturalWidth > 0); }
  function chiFt(m) { return Math.round(m / FOOT).toLocaleString("en-US") + " ft"; }

  // Height of the horizon sight line above the water at Chicago (the corrected drop).
  function chiDrop(len, ho, k) { return hiddenGlobeTop(len, ho, k); }

  var chiSkyCache = {};
  function chiSky(im, key) {
    if (chiSkyCache[key]) return chiSkyCache[key];
    var c = "#c5c4c8";
    try {
      var t = document.createElement("canvas"); t.width = im.naturalWidth; t.height = 4;
      var tg = t.getContext("2d"); tg.drawImage(im, 0, 0);
      var d = tg.getImageData(0, 0, t.width, 4).data, r = 0, gg = 0, b = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      c = "rgb(" + Math.round(r / n) + "," + Math.round(gg / n) + "," + Math.round(b / n) + ")";
    } catch (e) { /* keep fallback */ }
    chiSkyCache[key] = c;
    return c;
  }
  function chiBadge(g, x, y, w, h) {
    g.fillStyle = "rgba(5,12,18,0.74)";
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 4); else g.rect(x, y, w, h);
    g.fill();
  }

  // Side gaps beside the narrowed hazy rendering: for each row, the average colour of a
  // narrow strip at its left / right edge, so the sky and lake carry on to the panel edge
  // without streaks.
  var chiEdgeCache = null;
  function chiEdges(im) {
    if (chiEdgeCache) return chiEdgeCache;
    try {
      var iw = im.naturalWidth, ih = im.naturalHeight, sw = 24;
      var t = document.createElement("canvas"); t.width = iw; t.height = ih;
      var tg = t.getContext("2d"); tg.drawImage(im, 0, 0);
      var d = tg.getImageData(0, 0, iw, ih).data;
      var left = [], right = [];
      for (var y = 0; y < ih; y++) {
        var lr = 0, lg = 0, lb = 0, rr = 0, rg = 0, rb = 0;
        for (var x = 0; x < sw; x++) {
          var i = (y * iw + x) * 4, j = (y * iw + iw - 1 - x) * 4;
          lr += d[i]; lg += d[i + 1]; lb += d[i + 2];
          rr += d[j]; rg += d[j + 1]; rb += d[j + 2];
        }
        left.push([lr / sw, lg / sw, lb / sw]);
        right.push([rr / sw, rg / sw, rb / sw]);
      }
      // smooth down the rows so waves do not turn into horizontal bands at the sides
      function smooth(arr) {
        var out = [], rad = 14;
        for (var y = 0; y < ih; y++) {
          var s0 = 0, s1 = 0, s2 = 0, n = 0;
          for (var yy = Math.max(0, y - rad); yy <= Math.min(ih - 1, y + rad); yy++) { s0 += arr[yy][0]; s1 += arr[yy][1]; s2 += arr[yy][2]; n++; }
          out.push("rgb(" + Math.round(s0 / n) + "," + Math.round(s1 / n) + "," + Math.round(s2 / n) + ")");
        }
        return out;
      }
      chiEdgeCache = { left: smooth(left), right: smooth(right) };
    } catch (e) { return null; }
    return chiEdgeCache;
  }
  function chiSideFill(g, im, dx, dw, W, top, dh, y0, y1) {
    var E = chiEdges(im);
    if (!E) return;
    var ih = im.naturalHeight, n = ih;
    var ya = Math.max(y0, top), yb = Math.min(y1, top + dh);
    // rows above the image top and below its bottom use the first / last row colour
    if (top > y0) {
      if (dx > 0) { g.fillStyle = E.left[0]; g.fillRect(0, y0, dx + 1, top - y0 + 1); }
      if (dx + dw < W) { g.fillStyle = E.right[0]; g.fillRect(dx + dw - 1, y0, W - (dx + dw) + 1, top - y0 + 1); }
    }
    if (top + dh < y1) {
      if (dx > 0) { g.fillStyle = E.left[n - 1]; g.fillRect(0, top + dh - 1, dx + 1, y1 - (top + dh) + 1); }
      if (dx + dw < W) { g.fillStyle = E.right[n - 1]; g.fillRect(dx + dw - 1, top + dh - 1, W - (dx + dw) + 1, y1 - (top + dh) + 1); }
    }
    for (var y = Math.floor(ya); y < yb; y += 1) {
      var r0 = Math.max(0, Math.min(n - 1, Math.floor((y - top) / dh * ih)));
      var r1 = Math.max(0, Math.min(n - 1, Math.floor((y + 1 - top) / dh * ih)));
      var hgt = Math.min(yb, y + 1) - y + 0.5;
      if (dx > 0) { g.fillStyle = E.left[Math.round((r0 + r1) / 2)]; g.fillRect(0, y, dx + 1, hgt); }
      if (dx + dw < W) { g.fillStyle = E.right[Math.round((r0 + r1) / 2)]; g.fillRect(dx + dw - 1, y, W - (dx + dw) + 1, hgt); }
    }
  }

  // One view panel. globe = true: the skyline is sunk by the sight line height and cut at the waterline.
  function chiView(o, globe, drop, len, k) {
    o.fit();
    var g = o.ctx, W = o.w, H = o.h;
    var hz = Math.round(H * 0.66);
    g.clearRect(0, 0, W, H);
    var key = chi.hazy && chiReady(chiImg.hazy) ? "hazy" : "clear";
    var P = CHI_PHOTOS[key], im = chiImg[key];
    var clearP = CHI_PHOTOS.clear;
    // photo pixels -> panel pixels: photo width fills the panel
    var s = W / P.w;
    var wlFrac = (P.waterY - P.y0) / P.h;
    var top = hz - wlFrac * P.h * s;
    // panel px per foot of height, from the clear photo scale (hazy photo matched to it)
    var clearScale = W / clearP.w;
    var pxPerFt = ((clearP.waterY - clearP.roofY) * clearScale) / 1451;
    var sink = globe ? (drop / FOOT) * pxPerFt : 0;
    var dx = 0, dw = W;
    if (key === "hazy") {
      // line the hazy photo up with the clear one
      var sc = P.sx;
      dw = W * sc; dx = (W - dw) / 2 + P.dx * clearScale;
      s = dw / P.w;
      top = hz - wlFrac * P.h * s;
    }
    var dh = P.h * s;
    if (!chiReady(im)) {
      g.fillStyle = "#c9c9cf"; g.fillRect(0, 0, W, hz);
      g.fillStyle = "#2c3a5a"; g.fillRect(0, hz, W, H - hz);
    } else {
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      // sky fill above the photo if it does not reach the top
      if (top > 0) { g.fillStyle = key === "hazy" ? "#d6d9e4" : "#c5c4c8"; g.fillRect(0, 0, W, top + 1); }
      // sky and skyline, sunk by the hidden amount, cut at the waterline
      g.save(); g.beginPath(); g.rect(0, 0, W, hz + 0.5); g.clip();
      if (key === "hazy" && (dx > 0 || dx + dw < W)) chiSideFill(g, im, dx, dw, W, top + sink, dh, 0, hz + 1);
      g.drawImage(im, dx, top + sink, dw, dh);
      if (top + sink > 0) {
        // fill above the shifted photo with its sky colour (a stretched strip made streaks)
        g.fillStyle = chiSky(im, key);
        g.fillRect(dx > 0 ? 0 : dx, 0, Math.max(W, dw), top + sink + 1);
      }
      g.restore();
      // the lake in front, from the photo, unshifted
      g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip();
      if (key === "hazy" && (dx > 0 || dx + dw < W)) chiSideFill(g, im, dx, dw, W, top, dh, hz, H);
      g.drawImage(im, dx, top, dw, dh);
      if (top + dh < H) {
        var strip = Math.max(2, Math.round(im.naturalHeight * 0.04));
        g.drawImage(im, 0, im.naturalHeight - strip, im.naturalWidth, strip, dx, top + dh - 1, dw, H - (top + dh) + 2);
      }
      g.restore();
    }
    var fs = W < 190 ? 9 : 11;
    // ZOOM badge, same as the LINE OF SIGHT OVER WATER telescope views (Will, Dec 21 2026)
    g.font = "bold " + (fs - 1) + "px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.textBaseline = "middle";
    var zt = "ZOOM 1x", zw = g.measureText(zt).width + 10;
    chiBadge(g, W - zw - 6, 6, zw, fs + 7);
    g.fillStyle = "#c5d0d6"; g.fillText(zt, W - zw - 1, 6 + (fs + 7) / 2 + 0.5);
    // hidden badge
    var hid = globe ? Math.min(drop, WILLIS) : 0;
    var pct = Math.min(100, Math.round(100 * hid / WILLIS));
    var l1 = pct >= 100 ? "ALL HIDDEN" : pct + "% HIDDEN";
    var l2 = globe ? chiFt(hid) + " of " + chiFt(WILLIS) : "full skyline";
    g.font = "bold " + fs + "px 'IBM Plex Mono', monospace";
    var bw = Math.max(g.measureText(l1).width, g.measureText(l2).width) + 12;
    var bh = fs * 2 + 12;
    chiBadge(g, 6, H - bh - 6, bw, bh);
    g.fillStyle = pct >= 100 ? "#ff5c5c" : pct > 0 ? "#ffd166" : "#3ddc84";
    g.fillText(l1, 12, H - bh - 6 + fs / 2 + 5);
    g.font = (fs - 1) + "px 'IBM Plex Mono', monospace"; g.fillStyle = "#c5d0d6";
    g.fillText(l2, 12, H - 6 - fs / 2 - 4);
  }

  // Small Willis Tower silhouette, base at (cx, base), roof `roofH` px above the base.
  function chiTower(g, cx, base, roofH, color) {
    var w = roofH * 0.17;
    g.fillStyle = color;
    g.fillRect(cx - w * 1.5, base - roofH * 0.36, w * 3, roofH * 0.36);
    g.fillRect(cx - w * 1.05, base - roofH * 0.68, w * 2.1, roofH * 0.68);
    g.fillRect(cx - w * 0.62, base - roofH, w * 1.24, roofH);
    g.strokeStyle = color; g.lineWidth = Math.max(1, roofH * 0.012);
    g.beginPath();
    g.moveTo(cx - w * 0.28, base - roofH); g.lineTo(cx - w * 0.28, base - roofH * (1729 / 1451));
    g.moveTo(cx + w * 0.28, base - roofH); g.lineTo(cx + w * 0.28, base - roofH * (1729 / 1451));
    g.stroke();
  }

  // Side view: GLOBE half (water bulge drawn exaggerated, sight line) and FLAT half (level water).
  function chiSide(o, drop, ho, k) {
    o.fit();
    var g = o.ctx, W = o.w, H = o.h, hw = W / 2;
    g.clearRect(0, 0, W, H);
    var small = hw < 230;
    [0, 1].forEach(function (p) {
      var globe = p === 0, Lx = p * hw;
      var x0 = Lx + (small ? 24 : 38), x1 = Lx + hw - (small ? 30 : 46);
      var base = H - (small ? 24 : 28);
      g.fillStyle = globe ? "rgba(20,50,70,0.35)" : "rgba(45,30,65,0.35)";
      g.fillRect(Lx + 4, 4, hw - 8, H - 8);
      g.font = "bold " + (small ? 9 : 11) + "px 'IBM Plex Mono', monospace"; g.textAlign = "left"; g.textBaseline = "top";
      g.fillStyle = globe ? "#7fd3ff" : "#d3b3f0";
      g.fillText(globe ? "GLOBE" : "FLAT", Lx + 10, 9);
      var dropFt = drop / FOOT;
      // leave room above the roof for the sight line where it passes the tower (up to ~2,000 ft)
      var roofH = Math.min((base - (small ? 40 : 46)) / 1.45, small ? 52 : 70);
      var ppf = roofH / 1451; // px per ft, heights drawn to scale
      var bulge = globe ? Math.min(34, (base - 56) * 0.55) : 0;
      function surf(x) { var f = (x - x0) / (x1 - x0); return bulge * 4 * f * (1 - f); }
      // observer eye height, to the same scale (at least visible)
      var eyeH = Math.max(3, chi.eye * ppf);
      var ey = base - surf(x0) - eyeH;
      // water
      g.fillStyle = "rgba(40,110,150,0.75)";
      g.beginPath(); g.moveTo(x0 - 8, base + 14);
      for (var x = x0 - 8; x <= x1 + 12; x += 3) g.lineTo(x, base - surf(x));
      g.lineTo(x1 + 12, base + 14); g.closePath(); g.fill();
      g.strokeStyle = "#7fb3d5"; g.lineWidth = 1;
      g.beginPath(); for (var x2 = x0 - 8; x2 <= x1 + 12; x2 += 3) { var y2 = base - surf(x2); if (x2 === x0 - 8) g.moveTo(x2, y2); else g.lineTo(x2, y2); } g.stroke();
      // shore at the observer
      g.fillStyle = "#8a7a55"; g.fillRect(x0 - 8, base - 1, 8, 15);
      // tower
      var tb = base - surf(x1);
      chiTower(g, x1, tb, roofH, globe ? "#9fb4c4" : "#c9b6e4");
      if (globe && drop > 0) {
        // hidden part: below the horizon sight line, shaded
        var hidH = Math.min(dropFt, WILLIS_TIP / FOOT) * ppf;
        g.save();
        g.beginPath(); g.rect(Lx + 4, tb - hidH, hw - 8, hidH + 1); g.clip();
        chiTower(g, x1, tb, roofH, "rgba(255,92,92,0.55)");
        g.restore();
        // horizon sight line level at the tower
        var ly = tb - dropFt * ppf;
        if (ly > 14) {
          g.strokeStyle = "rgba(255,92,92,0.9)"; g.setLineDash([3, 3]); g.lineWidth = 1;
          g.beginPath(); g.moveTo(x1 - roofH * 0.45, ly); g.lineTo(x1 + roofH * 0.42, ly); g.stroke(); g.setLineDash([]);
        }
      }
      // sight line from the eye: straight on the flat model; on the globe it follows the
      // horizon line, drawn bent when refraction k > 0 (light bends toward the water).
      g.strokeStyle = "rgba(255,209,102,0.9)"; g.setLineDash([5, 4]); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x0, ey);
      if (!globe) {
        g.lineTo(x1, tb - Math.min(WILLIS, 6 * FOOT) * ppf);
      } else {
        var endY = Math.max(6, tb - dropFt * ppf);
        var tx = x0 + (x1 - x0) * 0.45, ty = base - bulge - 1; // grazes the bulge
        if (k > 0) {
          var bend = Math.min(10, k * 22);
          g.quadraticCurveTo((x0 + tx) / 2, (ey + ty) / 2 + bend, tx, ty);
          g.quadraticCurveTo((tx + x1) / 2, (ty + endY) / 2 + bend, x1, endY);
        } else {
          g.lineTo(tx, ty); g.lineTo(x1, endY);
        }
      }
      g.stroke(); g.setLineDash([]);
      // observer eye
      g.strokeStyle = "#8a7a55"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, base - surf(x0)); g.lineTo(x0, ey); g.stroke();
      g.fillStyle = "#ffd166"; g.beginPath(); g.arc(x0, ey, 3.5, 0, Math.PI * 2); g.fill();
      g.font = (small ? 8 : 10) + "px 'IBM Plex Mono', monospace"; g.textBaseline = "alphabetic";
      if (globe) { g.fillStyle = "#ffd166"; g.textAlign = "center"; g.fillText("water bulge (exaggerated)", Lx + hw / 2, base - bulge - 7); }
      else { g.fillStyle = "#d3b3f0"; g.textAlign = "center"; g.fillText("level water", Lx + hw / 2, base - 8); }
      if (globe && k > 0) { g.fillStyle = "#ffd166"; g.textAlign = "center"; g.fillText("bent by refraction k=" + k.toFixed(2), Lx + hw / 2, small ? 22 : 24); }
      g.fillStyle = "#c5d0d6"; g.textAlign = "left";
      g.fillText(small ? "EYE " + chi.eye + " ft" : "MICHIGAN, EYE " + chi.eye + " ft", Lx + 8, H - 6);
      g.textAlign = "right";
      g.fillText(small ? "WILLIS 1,451 ft" : "WILLIS TOWER 1,451 ft", Lx + hw - 8, H - 6);
    });
    g.strokeStyle = "#23323c"; g.lineWidth = 1; g.beginPath(); g.moveTo(hw, 4); g.lineTo(hw, H - 4); g.stroke();
  }

  function chiBuild() {
    var card = document.getElementById("gsa-fe-test-card");
    if (!card) return;
    card.classList.add("gs-fet-los", "gs-fet-chicago");
    chiLoadImages();
    var controls = card.querySelector(".gs-fet-controls");
    var ui = {};
    var btns = chiMk("div", "gs-fet-btns chi-photos");
    [["clear", "CLEAR VIEW"], ["hazy", "HOT, HAZY AIR"]].forEach(function (p) {
      var b = chiMk("button", "gs-fet-btn" + ((p[0] === "hazy") === chi.hazy ? " is-on" : ""), p[1]);
      b.type = "button";
      b.addEventListener("click", function () {
        chi.hazy = p[0] === "hazy";
        Array.prototype.forEach.call(btns.children, function (c, i) { c.classList.toggle("is-on", (i === 1) === chi.hazy); });
        chiDraw();
      });
      btns.appendChild(b);
    });
    var views = chiMk("div", "los-views chi-views");
    [["g", "GLOBE MODEL \u00b7 LAKE VIEW"], ["f", "FLAT MODEL \u00b7 LAKE VIEW"]].forEach(function (p) {
      var pan = chiMk("div", "los-panel los-" + p[0]);
      pan.appendChild(chiMk("div", "los-pt", p[1]));
      ui[p[0]] = chiCanvas(pan, "chi-view");
      views.appendChild(pan);
    });
    var side = chiMk("div", "los-side");
    side.appendChild(chiMk("div", "los-st", "SIDE VIEW \u00b7 CURVE DRAWN EXAGGERATED SO IT CAN BE SEEN"));
    ui.side = chiCanvas(side, "los-sidecv chi-sidecv");
    var tiles = chiMk("div", "los-tiles chi-tiles");
    [["dist", "DISTANCE"], ["hor", "HORIZON, GLOBE"], ["hid", "WILLIS TOWER HIDDEN, GLOBE"]].forEach(function (p) {
      var t = chiMk("div", "los-tile");
      t.appendChild(chiMk("div", "los-k", p[1]));
      ui["t_" + p[0]] = chiMk("div", "los-v");
      ui["s_" + p[0]] = chiMk("div", "los-s");
      t.appendChild(ui["t_" + p[0]]); t.appendChild(ui["s_" + p[0]]);
      tiles.appendChild(t);
    });
    var note = chiMk("div", "los-dims chi-note", "Skyline: a realistic rendering of the Chicago skyline seen from across Lake Michigan. Scale: Willis Tower roof (1,451 ft) to the lake waterline. \"Hot, hazy air\" swaps in the hazy rendering only; it does not change the refraction setting.");
    var first = controls.firstChild;
    controls.insertBefore(btns, first);
    controls.insertBefore(views, first);
    controls.insertBefore(side, first);
    controls.insertBefore(tiles, first);
    controls.insertBefore(note, first);
    chiUi = ui;
    var rows = card.querySelector(".gs-fet-rows");
    if (rows && !(rows.parentNode && rows.parentNode.classList && rows.parentNode.classList.contains("los-more"))) {
      var d = chiMk("details", "los-more"); d.open = false;
      d.appendChild(chiMk("summary", "", "Show all numbers"));
      rows.parentNode.insertBefore(d, rows);
      d.appendChild(rows);
      chiFold = d;
    }
  }
  function chiTeardown() {
    var card = document.getElementById("gsa-fe-test-card");
    if (chiFold && chiFold.parentNode) {
      var rows = chiFold.querySelector(".gs-fet-rows");
      if (rows) chiFold.parentNode.insertBefore(rows, chiFold);
      chiFold.parentNode.removeChild(chiFold);
    }
    chiFold = null; chiUi = null; chi.last = null;
    if (card) card.classList.remove("gs-fet-los", "gs-fet-chicago");
  }
  function chiDraw() {
    var ui = chiUi, L = chi.last; if (!ui || !L) return;
    chiView(ui.g, true, L.drop, L.len, L.k);
    chiView(ui.f, false, L.drop, L.len, L.k);
    chiSide(ui.side, L.drop, L.ho, L.k);
    ui.t_dist.textContent = (L.len / 1000).toFixed(0) + " km";
    ui.s_dist.textContent = (L.len / 1609.344).toFixed(0) + " mi, Grand Mere to Willis Tower";
    ui.t_hor.textContent = (L.hor / 1000).toFixed(0) + " km";
    ui.s_hor.textContent = "flat: no curvature horizon";
    var hid = Math.min(L.drop, WILLIS);
    var pct = Math.min(100, Math.round(100 * hid / WILLIS));
    ui.t_hid.textContent = pct + "%";
    ui.t_hid.style.color = pct >= 100 ? "#ff5c5c" : pct > 0 ? "#ffd166" : "#3ddc84";
    ui.s_hid.textContent = chiFt(hid) + " of " + chiFt(WILLIS) + " \u00b7 flat: 0%";
  }

  function chiRender(api) {
    var len = api.geom.globeDistance(CH_OBS, CH_CITY);
    var flat = api.geom.flatDistance(CH_OBS, CH_CITY);
    var ho = chi.eye * FOOT;
    var k = chi.k;
    var drop = chiDrop(len, ho, k);
    var dropStd = chiDrop(len, ho, 0.13);
    var hid = Math.min(drop, WILLIS);
    var hidStd = Math.min(dropStd, WILLIS);
    var topAbove = WILLIS - drop;
    chi.last = { len: len, drop: drop, ho: ho, k: k, hor: horizonDistance(ho, k) };
    api.redraw();
    api.draw.pin(CH_OBS.lon, CH_OBS.lat, CH_OBS.name, { left: true, dx: -10, dy: 0 });
    api.draw.pin(CH_CITY.lon, CH_CITY.lat, CH_CITY.name, { right: true, dx: 10, dy: 0, color: api.colors.pin2 });
    api.draw.globeLine([CH_OBS, CH_CITY], api.colors.globeLine, 2.5);
    function hidText(h) { return h > 0 ? chiFt(h) + " of " + chiFt(WILLIS) + (h >= WILLIS ? " (all of it)" : "") : "None"; }
    api.render({
      title: "CHICAGO SKYLINE FROM MICHIGAN",
      sub: "A realistic rendering of the Chicago skyline seen from across Lake Michigan, from Grand Mere State Park, Stevensville, Michigan. Willis Tower is 1,451 ft (442 m) tall.",
      rows: [
        { label: "Distance across the lake", globe: api.fmt.dist(len), flat: api.fmt.dist(flat), observed: "Almost 60 miles (ABC57)" },
        { label: "Horizon distance for the observer", globe: api.fmt.dist(horizonDistance(ho, k)), flat: "No horizon from curvature", observed: "\u2014" },
        { label: "Willis Tower hidden by curvature", globe: hidText(hid), flat: "None (flat water)", observed: "The skyline has been seen from Michigan" },
        { label: "Top of Willis Tower vs horizon", globe: (topAbove >= 0 ? chiFt(topAbove) + " above" : chiFt(-topAbove) + " below") + (k ? " (refraction k=" + k.toFixed(2) + ")" : " (no refraction)"), flat: "Visible", observed: "News report: a superior mirage; the skyline is below the horizon from there" },
        { label: "Standard refraction (k=0.13)", globe: hidStd > 0 ? chiFt(hidStd) + " hidden" + (hidStd >= WILLIS ? " (all of it)" : "") : "None hidden", flat: "\u2014", observed: "\u2014" }
      ],
      sources: "ABC57, Mirage of Chicago skyline seen from Michigan shoreline (Apr 29, 2015); Wikipedia, Willis Tower and Grand Mere State Park."
    });
    chiDraw();
  }
  // Height of the sight line that grazes the horizon, above the water, at the target.
  function hiddenGlobeTop(len, ho, k) {
    var Re = R / (1 - (k || 0));
    var alpha = Math.acos(Re / (Re + ho));
    var beta = len / Re - alpha;
    return beta > 0 ? Re * (1 / Math.cos(beta) - 1) : 0;
  }
  T.register("fe-chicago", {
    start: function (api) {
      chi.eye = 6; chi.k = 0; chi.hazy = false;
      api.focus([CH_OBS, CH_CITY], window.innerWidth < 700 ? 3.4 : 2.6, { phoneShift: 0.32 });
      chiBuild();
      api.slider({ label: "OBSERVER EYE HEIGHT", min: 2, max: 300, step: 1, value: chi.eye, format: function (v) { return v + " ft"; },
        onInput: function (v) { chi.eye = v; chiRender(api); } });
      api.slider({ label: "REFRACTION k", min: 0, max: 0.5, step: 0.01, value: chi.k, format: function (v) { return v.toFixed(2); },
        onInput: function (v) { chi.k = v; chiRender(api); } });
      chi.onResize = function () { if (window.GsaFlatEarthTests.active() === "fe-chicago") chiDraw(); };
      window.addEventListener("resize", chi.onResize);
      chiRender(api);
      // The card stylesheet loads on first use; redraw once layout has settled.
      [60, 400, 1200].forEach(function (ms) { setTimeout(function () { if (window.GsaFlatEarthTests.active() === "fe-chicago") chiDraw(); }, ms); });
    },
    stop: function () { if (chi.onResize) window.removeEventListener("resize", chi.onResize); chi.onResize = null; chiTeardown(); }
  });

  // ================================================================ 24-HOUR ANTARCTIC SUN
  var SPOLE = { lon: 0, lat: -90, name: "SOUTH POLE (AMUNDSEN-SCOTT)" };
  var ant = { timer: null, last: "" };
  function clockDate() {
    var v = window.GsaFlatEarth && window.GsaFlatEarth.viewer && window.GsaFlatEarth.viewer();
    try { return Cesium.JulianDate.toDate(v.clock.currentTime); } catch (e) { return new Date(); }
  }
  function sunAltPole(d, lat) {
    var doy = doyOfDate(d);
    var hour = d.getUTCHours() + d.getUTCMinutes() / 60;
    var decl = declinationDeg(doy, hour);
    // altitude = asin(sin lat sin decl + cos lat cos decl cos H); at the pole cos lat = 0.
    return Math.asin(Math.sin(lat * D2R) * Math.sin(decl * D2R)) * R2D;
  }
  function antRender(api) {
    var d = clockDate();
    var alt = sunAltPole(d, -90);
    var decl = declinationDeg(doyOfDate(d), d.getUTCHours() + d.getUTCMinutes() / 60);
    // Latitudes where the sun stays up all day: lat <= -(90 - |decl|) in the south when decl < 0.
    var polar = decl < 0 ? -(90 - Math.abs(decl)) : null;
    api.redraw();
    api.draw.pin(SPOLE.lon, SPOLE.lat, SPOLE.name, { dy: -16 });
    if (polar != null) api.draw.parallel(polar, api.colors.pin2);
    var when = d.toUTCString().replace(":00 GMT", " UTC").replace(" GMT", " UTC");
    api.render({
      title: "24-HOUR ANTARCTIC SUN",
      sub: "Follows the map clock. Press PLAY to run through the year; this card updates with it. Clock: " + when + ".",
      rows: [
        { label: "Sun altitude at the South Pole", globe: api.fmt.deg(alt) + (alt > 0 ? " (above the horizon)" : " (below the horizon)"), flat: "Depends on the sun's height and path over the disc", observed: "Six months of continuous daylight at the South Pole, highest at the December solstice" },
        { label: "Sun declination", globe: api.fmt.deg(decl), flat: "\u2014", observed: "\u2014" },
        { label: "24-hour daylight south of", globe: polar != null ? api.fmt.lat(polar) : "None today (sun north of the equator)", flat: "\u2014", observed: "\u2014" }
      ],
      sources: "Wikipedia, Amundsen-Scott South Pole Station. Sun declination: NOAA solar calculator series."
    });
  }
  T.register("fe-antarctic", {
    keepSeasons: true,
    start: function (api) {
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -90 }, { lon: 180, lat: -90 }, { lon: 90, lat: -90 }, { lon: -90, lat: -90 }], 1.05);
      // If Seasons is off, set the clock to the December solstice so the test starts in context.
      var S = window.GsaFlatEarthSeasons;
      if (!(S && S.isEnabled && S.isEnabled())) api.setClock(new Date(Date.UTC(2026, 11, 21, 12, 0, 0)), true);
      api.yearControls("fe-antarctic");
      antRender(api);
      ant.timer = setInterval(function () { if (window.GsaFlatEarthTests.active() === "fe-antarctic") antRender(api); }, 1000);
    },
    stop: function () { if (ant.timer) clearInterval(ant.timer); ant.timer = null; }
  });

  // ================================================================ FOUCAULT PENDULUM
  var fou = { lon: 2.3522, lat: 48.8566 };
  var SIDEREAL_H = 23 + 56 / 60 + 4 / 3600;
  function fouRender(api) {
    var lat = fou.lat, s = Math.sin(lat * D2R);
    api.redraw();
    api.draw.pin(fou.lon, lat, "PENDULUM " + api.fmt.lat(lat));
    api.draw.parallel(lat, api.colors.pin2);
    var rate = 360 * s / SIDEREAL_H; // degrees per hour, signed
    var day = Math.abs(s) > 1e-6 ? SIDEREAL_H / Math.abs(s) : null;
    var dir = lat > 0.01 ? "Clockwise" : (lat < -0.01 ? "Counterclockwise" : "No rotation");
    api.render({
      title: "FOUCAULT PENDULUM",
      sub: "Tap the disc to place the pendulum. Rate = 360\u00b0 \u00d7 sin(latitude) per sidereal day (23 h 56 min 4 s).",
      rows: [
        { label: "Rotation of the swing at " + api.fmt.lat(lat), globe: dir + ", " + Math.abs(rate).toFixed(2) + "\u00b0 per hour", flat: "No rotation from the Earth's spin on a stationary disc", observed: "Pendulums turn clockwise in the north and counterclockwise in the south" },
        { label: "Time for a full turn", globe: day ? day.toFixed(1) + " h" : "Never (equator)", flat: "\u2014", observed: lat > 48 && lat < 50 ? "Paris (48.86\u00b0N): about 31.8 h" : "\u2014" }
      ],
      sources: "Wikipedia, Foucault pendulum."
    });
  }
  T.register("fe-foucault", {
    start: function (api) {
      fou.lon = 2.3522; fou.lat = 48.8566;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -60 }, { lon: 180, lat: -60 }, { lon: 90, lat: -60 }, { lon: -90, lat: -60 }], 1.1);
      api.text("Tap anywhere on the disc to place the pendulum.");
      api.onTap(function (ll) { fou.lon = ll.lon; fou.lat = ll.lat; fouRender(api); });
      fouRender(api);
    }
  });

  // ================================================================ STAR TRAILS
  // Card look upgrade (noglobe.app, Dec 21 2026): two simulated long-exposure sky views
  // (globe model, flat model), number tiles, an exposure slider and a folding numbers table,
  // in the same style as the LINE OF SIGHT OVER WATER card. The table rows are unchanged.
  //
  // Sky views are fisheye views of the whole sky above the observer, zenith in the middle,
  // horizon on the circle, north at the top. Each star is turned around the celestial pole it
  // circles, by the angle the exposure covers (360 degrees per sidereal day, 23 h 56 min 4 s).
  // Globe: stars circle the nearer celestial pole, which stands |latitude| above the horizon
  // toward that pole; near the equator both poles sit low on opposite horizons, and stars in
  // each half of the sky circle their own pole. Flat model: one centre, the north celestial
  // pole. The card gives no height for that pole in the flat model, so it is drawn at the
  // zenith (straight above the centre of the disc), and the view says so.
  var star = { lon: -90, lat: 45, hours: 3 };
  var SIDEREAL_DAY_H = 23 + 56 / 60 + 4 / 3600;
  var starUi = null, starSeed = null, starFold = null;

  function stMk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function stCanvas(parent, cls) {
    var cv = stMk("canvas", cls);
    parent.appendChild(cv);
    var o = { canvas: cv, ctx: cv.getContext("2d"), w: 0, h: 0 };
    o.fit = function () {
      var rc = cv.getBoundingClientRect();
      var w = Math.max(60, Math.round(rc.width || cv.clientWidth || parent.clientWidth || 240));
      var h = Math.max(40, Math.round(rc.height || cv.clientHeight || 200));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.w = w; o.h = h;
      return o;
    };
    return o;
  }
  function stRand(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // Fixed star field on the celestial sphere (equatorial frame: z toward the north celestial pole).
  function stStars() {
    if (starSeed) return starSeed;
    var rnd = stRand(20261221), out = [];
    var cols = ["#ffffff", "#dce8ff", "#fff4dc", "#ffe6c2", "#cfe0ff", "#ffffff", "#ffd9b0"];
    for (var i = 0; i < 900; i++) {
      var z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
      var mag = Math.pow(rnd(), 2.6);
      out.push({ v: [r * Math.cos(a), r * Math.sin(a), z], b: 0.3 + 0.7 * mag, s: 0.5 + 1.3 * mag, c: cols[Math.floor(rnd() * cols.length)], m: rnd() });
    }
    starSeed = out;
    return starSeed;
  }
  function stCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function stDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function stRot(v, k, t) {
    var c = Math.cos(t), s = Math.sin(t), kv = stCross(k, v), d = stDot(k, v);
    return [v[0] * c + kv[0] * s + k[0] * d * (1 - c), v[1] * c + kv[1] * s + k[1] * d * (1 - c), v[2] * c + kv[2] * s + k[2] * d * (1 - c)];
  }
  function stLabel(g, text, x, y, color, size, align) {
    g.font = "bold " + size + "px 'IBM Plex Mono', monospace";
    g.textAlign = align || "left"; g.textBaseline = "middle";
    var w = g.measureText(text).width;
    var lx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    g.fillStyle = "rgba(3,6,12,0.66)";
    g.beginPath();
    if (g.roundRect) g.roundRect(lx - 4, y - size / 2 - 3, w + 8, size + 6, 4); else g.rect(lx - 4, y - size / 2 - 3, w + 8, size + 6);
    g.fill();
    g.fillStyle = color; g.fillText(text, x, y + 0.5);
  }
  // Equatorial vector -> observer's horizon frame at latitude lat: [east, north, up].
  function stHorizon(v, lat) {
    var p = lat * D2R, s = Math.sin(p), c = Math.cos(p);
    return [-v[1], v[2] * c - v[0] * s, v[2] * s + v[0] * c];
  }
  var ST_N = [0, 0, 1], ST_S = [0, 0, -1];

  // opts: { lat, hours, flat, poles: [{ axis, ccw, half }] }  half: "n" | "s" | null
  function stSky(o, opts) {
    o.fit();
    var g = o.ctx, W = o.w, H = o.h;
    var lat = opts.skyLat != null ? opts.skyLat : opts.lat;
    var cx = W / 2, cy = H / 2 + 2, R = Math.min(W, H) / 2 - (W < 200 ? 12 : 16);
    // backdrop
    g.fillStyle = "#03060b"; g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    var sky = g.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
    sky.addColorStop(0, "#0a1530"); sky.addColorStop(0.6, "#07102a"); sky.addColorStop(0.9, "#0b1a36"); sky.addColorStop(1, "#14294a");
    g.fillStyle = sky; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    // faint milky band
    g.save(); g.translate(cx, cy); g.rotate(-0.6);
    var mw = g.createLinearGradient(0, -R * 0.35, 0, R * 0.35);
    mw.addColorStop(0, "rgba(150,170,220,0)"); mw.addColorStop(0.5, "rgba(160,180,230,0.07)"); mw.addColorStop(1, "rgba(150,170,220,0)");
    g.fillStyle = mw; g.fillRect(-R, -R * 0.35, 2 * R, R * 0.7);
    g.restore();

    function proj(h) {
      var alt = Math.asin(Math.max(-1, Math.min(1, h[2])));
      var rr = (Math.PI / 2 - alt) / (Math.PI / 2) * R;
      var az = Math.atan2(h[0], h[1]); // from north toward east
      return [cx + rr * Math.sin(az), cy - rr * Math.cos(az), alt];
    }
    var sweep = opts.hours / SIDEREAL_DAY_H * 2 * Math.PI;
    var steps = Math.max(2, Math.ceil(sweep / (2 * Math.PI) * 160));
    g.lineCap = "round";
    stStars().forEach(function (st) {
      var pole = opts.poles[0];
      if (opts.poles.length > 1) pole = st.v[2] >= 0 ? opts.poles[0] : opts.poles[1];
      // start each trail at a fixed hour angle offset so the picture is steady
      var base = stRot(st.v, pole.axis, st.m * 2 * Math.PI);
      var sign = pole.ccw ? 1 : -1;
      var pts = [];
      for (var k = 0; k <= steps; k++) {
        var v = stRot(base, pole.axis, sign * sweep * k / steps);
        var q = proj(stHorizon(v, lat));
        pts.push(q[2] >= -0.002 ? q : null);
      }
      var vis = pts.some(function (q) { return !!q; });
      if (!vis) return;
      // Glow is a wider faint stroke under the trail. Canvas shadowBlur is not used: with the
      // circular clip it corrupted the drawing in some browsers (missing trails, block artefacts).
      var path = new Path2D();
      var pen = false;
      for (var j = 0; j < pts.length; j++) {
        var q = pts[j];
        if (!q) { pen = false; continue; }
        if (!pen) { path.moveTo(q[0], q[1]); pen = true; } else path.lineTo(q[0], q[1]);
      }
      var lw = st.s * (W < 200 ? 0.8 : 1);
      g.shadowBlur = 0;
      g.strokeStyle = st.c;
      if (st.b > 0.55) { g.globalAlpha = 0.10 + 0.14 * st.b; g.lineWidth = lw * 3.2; g.stroke(path); }
      g.globalAlpha = 0.22 + 0.72 * st.b;
      g.lineWidth = lw;
      g.stroke(path);
      g.beginPath();
      var head = pts[pts.length - 1];
      if (head) { g.globalAlpha = 0.55 + 0.45 * st.b; g.fillStyle = st.c; g.beginPath(); g.arc(head[0], head[1], st.s * 0.7, 0, Math.PI * 2); g.fill(); }
    });
    g.shadowBlur = 0; g.globalAlpha = 1;
    // horizon glow
    var hg = g.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
    hg.addColorStop(0, "rgba(70,110,170,0)"); hg.addColorStop(1, "rgba(80,120,180,0.22)");
    g.fillStyle = hg; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.restore();

    // horizon ring and compass points
    g.strokeStyle = "rgba(150,190,220,0.55)"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    var fs = W < 200 ? 8 : 10;
    g.font = "bold " + fs + "px 'IBM Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    [["N", 0, -1], ["E", 1, 0], ["S", 0, 1], ["W", -1, 0]].forEach(function (d) {
      g.fillStyle = d[0] === "N" ? "#ffd166" : "#9fb3bd";
      g.fillText(d[0], cx + d[1] * (R + (W < 200 ? 6 : 8)), cy + d[2] * (R + (W < 200 ? 6 : 8)));
    });

    // poles and direction arrows
    opts.poles.forEach(function (pl) {
      var q = proj(stHorizon(pl.axis, lat));
      if (q[2] < -0.01) return;
      g.fillStyle = "#ffd166"; 
      g.beginPath(); g.arc(q[0], q[1], 2.6, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = "rgba(255,209,102,0.9)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(q[0] - 7, q[1]); g.lineTo(q[0] - 3, q[1]); g.moveTo(q[0] + 3, q[1]); g.lineTo(q[0] + 7, q[1]);
      g.moveTo(q[0], q[1] - 7); g.lineTo(q[0], q[1] - 3); g.moveTo(q[0], q[1] + 3); g.lineTo(q[0], q[1] + 7); g.stroke();
      // direction arrow on a ring around the pole (kept inside the sky circle)
      var rr = Math.max(14, Math.min(R * 0.26, R - Math.hypot(q[0] - cx, q[1] - cy) - 4));
      var col = pl.color;
      var a0 = pl.ccw ? Math.PI * 0.3 : Math.PI * 0.7, a1 = pl.ccw ? -Math.PI * 0.35 : Math.PI * 1.35;
      g.strokeStyle = col; g.lineWidth = 1.6;
      g.beginPath(); g.arc(q[0], q[1], rr, a0, a1, pl.ccw); g.stroke();
      // arrow head at a1, tangent in the direction of travel
      var ex = q[0] + rr * Math.cos(a1), ey = q[1] + rr * Math.sin(a1);
      var tang = a1 + (pl.ccw ? -Math.PI / 2 : Math.PI / 2);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(ex + 7 * Math.cos(tang), ey + 7 * Math.sin(tang));
      g.lineTo(ex + 4.5 * Math.cos(tang + 2.6), ey + 4.5 * Math.sin(tang + 2.6));
      g.lineTo(ex + 4.5 * Math.cos(tang - 2.6), ey + 4.5 * Math.sin(tang - 2.6));
      g.closePath(); g.fill();
      var lx = q[0], ly = q[1] + (q[1] - cy > 0 ? -12 : 13);
      stLabel(g, pl.name, lx, ly, "#ffd166", fs - 1, "center");
    });
    // caption at the bottom of the panel
    if (opts.caption) stLabel(g, opts.caption, 5, H - (fs / 2 + 5), "#c5d0d6", fs - 1, "left");
    stLabel(g, stHours(opts.hours), W - 5, fs / 2 + 5, "#c5d0d6", fs - 1, "right");
  }

  function stBuild() {
    var card = document.getElementById("gsa-fe-test-card");
    if (!card) return;
    card.classList.add("gs-fet-los", "gs-fet-stars");
    var controls = card.querySelector(".gs-fet-controls");
    var ui = {};
    var views = stMk("div", "los-views st-views");
    [["g", "GLOBE MODEL \u00b7 SKY"], ["f", "FLAT MODEL \u00b7 SKY"]].forEach(function (p) {
      var pan = stMk("div", "los-panel los-" + p[0]);
      pan.appendChild(stMk("div", "los-pt", p[1]));
      ui[p[0]] = stCanvas(pan, "st-sky");
      views.appendChild(pan);
    });
    var tiles = stMk("div", "los-tiles st-tiles");
    [["obs", "OBSERVER"], ["gc", "CENTRE, GLOBE MODEL"], ["fc", "CENTRE, FLAT MODEL"]].forEach(function (p) {
      var t = stMk("div", "los-tile st-tile");
      t.appendChild(stMk("div", "los-k", p[1]));
      ui["t_" + p[0]] = stMk("div", "los-v");
      ui["s_" + p[0]] = stMk("div", "los-s");
      t.appendChild(ui["t_" + p[0]]); t.appendChild(ui["s_" + p[0]]);
      tiles.appendChild(t);
    });
    var obs = stMk("div", "st-obs");
    obs.appendChild(stMk("span", "st-obs-k", "OBSERVED"));
    ui.obs = stMk("span", "st-obs-t");
    obs.appendChild(ui.obs);
    var first = controls.firstChild;
    controls.insertBefore(views, first);
    controls.insertBefore(tiles, first);
    controls.insertBefore(obs, first);
    starUi = ui;
    var rows = card.querySelector(".gs-fet-rows");
    if (rows && !(rows.parentNode && rows.parentNode.classList && rows.parentNode.classList.contains("los-more"))) {
      var d = stMk("details", "los-more"); d.open = false;
      d.appendChild(stMk("summary", "", "Show all numbers"));
      rows.parentNode.insertBefore(d, rows);
      d.appendChild(rows);
      starFold = d;
    }
  }
  function stTeardown() {
    var card = document.getElementById("gsa-fe-test-card");
    if (starFold && starFold.parentNode) {
      var rows = starFold.querySelector(".gs-fet-rows");
      if (rows) starFold.parentNode.insertBefore(rows, starFold);
      starFold.parentNode.removeChild(starFold);
    }
    starFold = null; starUi = null;
    if (card) card.classList.remove("gs-fet-los", "gs-fet-stars");
  }
  function stHours(h) { var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } return H + " h" + (M ? " " + M + " min" : ""); }

  function stDraw(api) {
    var ui = starUi; if (!ui) return;
    var lat = star.lat, north = lat >= 0;
    var nearEq = Math.abs(lat) < 10;
    var GC = "rgba(127,211,255,0.95)", FC = "rgba(211,179,240,0.95)";
    var poles = nearEq
      ? [{ axis: ST_N, ccw: true, name: "N POLE", color: GC }, { axis: ST_S, ccw: false, name: "S POLE", color: GC }]
      : [{ axis: north ? ST_N : ST_S, ccw: north, name: north ? "N POLE" : "S POLE", color: GC }];
    stSky(ui.g, { lat: lat, hours: star.hours, poles: poles, caption: nearEq ? "BOTH POLES LOW" : "ZENITH IN MIDDLE" });
    stSky(ui.f, { lat: lat, hours: star.hours, poles: [{ axis: ST_N, ccw: true, name: "N POLE", color: FC }], skyLat: 90, caption: "ONE CENTRE" });
    ui.t_obs.textContent = api.fmt.lat(lat);
    ui.s_obs.textContent = "exposure " + stHours(star.hours);
    ui.t_gc.textContent = north ? "North pole" : "South pole";
    ui.s_gc.textContent = api.fmt.deg(Math.abs(lat)) + " above the " + (north ? "northern" : "southern") + " horizon, " + (north ? "counterclockwise" : "clockwise");
    ui.t_fc.textContent = "North pole";
    ui.s_fc.textContent = "above the centre of the disc, one direction";
    ui.obs.textContent = "Northern photos circle Polaris (counterclockwise); southern photos circle the south celestial pole (clockwise).";
  }

  function starRender(api) {
    var lat = star.lat;
    api.redraw();
    api.draw.pin(star.lon, lat, "OBSERVER " + api.fmt.lat(lat));
    // Globe: stars circle the nearer celestial pole. Flat model: one centre, the north pole.
    var north = lat >= 0;
    api.draw.pin(star.lon, lat, "GLOBE", { text: north ? "ccw" : "cw", dx: -34, dy: -24, left: true, bx: -58, by: 4, color: api.colors.globeLine });
    api.draw.pin(star.lon, lat, "FLAT", { text: "ccw", dx: 34, dy: -24, right: true, bx: 58, by: 4, color: api.colors.flatLine });
    api.render({
      title: "STAR TRAILS",
      sub: "Tap the disc to move the observer. Long-exposure photos show stars circling the celestial poles.",
      rows: [
        { label: "Centre of the star circles", globe: north ? "North celestial pole, " + api.fmt.deg(Math.abs(lat)) + " above the northern horizon" : "South celestial pole, " + api.fmt.deg(Math.abs(lat)) + " above the southern horizon", flat: "North celestial pole above the centre of the disc", observed: "Northern photos circle Polaris; southern photos circle the south celestial pole" },
        { label: "Direction of circling", globe: north ? "Counterclockwise around the north pole" : "Clockwise around the south pole", flat: "One direction around the north pole", observed: "Counterclockwise in the north, clockwise in the south" },
        { label: "Both poles visible?", globe: "Only near the equator, low on opposite horizons", flat: "\u2014", observed: "\u2014" }
      ],
      sources: "Wikipedia, Star trail; Wikipedia, Foucault pendulum (sense of rotation in each hemisphere)."
    });
    stDraw(api);
  }

  T.register("fe-stars", {
    start: function (api) {
      star.lon = -90; star.lat = 45; star.hours = 3;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -60 }, { lon: 180, lat: -60 }, { lon: 90, lat: -60 }, { lon: -90, lat: -60 }], 1.1);
      api.slider({ label: "EXPOSURE", min: 0.25, max: 12, step: 0.25, value: star.hours, format: stHours, onInput: function (v) { star.hours = v; starRender(api); } });
      stBuild();
      var card = document.getElementById("gsa-fe-test-card");
      var sl = card && card.querySelector(".gs-fet-slider");
      if (sl && starUi) sl.parentNode.insertBefore(sl, starUi.obsBox);
      api.text("Tap anywhere on the disc to place the observer.");
      api.onTap(function (ll) { star.lon = ll.lon; star.lat = ll.lat; starRender(api); });
      star.onResize = function () { if (window.GsaFlatEarthTests.active() === "fe-stars") starRender(api); };
      window.addEventListener("resize", star.onResize);
      starRender(api);
      // The card stylesheet loads on first use; redraw once layout has settled.
      [60, 400, 1200].forEach(function (ms) { setTimeout(function () { if (window.GsaFlatEarthTests.active() === "fe-stars") starRender(api); }, ms); });
    },
    stop: function () { if (star.onResize) window.removeEventListener("resize", star.onResize); star.onResize = null; stTeardown(); }
  });
})();
