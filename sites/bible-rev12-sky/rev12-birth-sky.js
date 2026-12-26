/* globalbiblehistory.app only (GS-298): Revelation 12:1-5 celestial star chart for the
 * Birth of Jesus (September 11, 3 BC, Tishri 1 / Feast of Trumpets). POPUP ONLY.
 * Exposes window.GsaRev12BirthSkyHtml() so every Birth of Jesus popup can show the same chart.
 * Star and planet positions are computed ecliptic coordinates of the date (Julian calendar)
 * for the evening of Sept 11, 3 BC over Judea. Self-contained inline SVG: no external files,
 * no links, and nothing is added to the 3D globe.
 */
(function (root) {
  "use strict";

  // Ecliptic longitude / latitude of date, Sept 11, 3 BC.
  var VIRGO = {
    v1: [146.31, 4.56], bet: [149.33, 0.68], eta: [157.00, 1.39], gam: [162.30, 2.84],
    the: [170.40, 1.83], spi: [176.02, -1.95], iot: [185.94, 7.35], mu: [192.27, 9.84],
    eps: [162.03, 16.25], del: [163.59, 8.67], zet: [174.27, 8.74], t2: [179.86, 13.19], t3: [190.62, 17.27],
    nu: [167.99, 12.76]
  };
  var LEO = {
    reg: [122.00, 0.33], eta: [120.06, 4.73], gam: [121.75, 8.68], zet: [119.69, 11.72],
    mu: [113.55, 12.18], eps: [112.84, 9.55], del: [133.42, 14.25], bet: [143.73, 12.23], the: [135.55, 9.60]
  };
  var SUN = [166.17, -0.02];
  var MOON = [189.72, -4.25];
  var VENUS = [153.34, 1.42];
  var MERCURY = [158.37, 1.78];
  var JUPITER = [121.63, 0.71];
  // Jupiter's path, July 3 BC - Aug 2 BC (every ~10 days), showing the retrograde loop around Regulus.
  var JUP_PATH = [[106.8,0.57],[108.99,0.59],[111.18,0.6],[113.36,0.62],[115.51,0.63],[117.59,0.66],[119.6,0.68],[121.51,0.71],[123.29,0.73],[124.91,0.77],[126.35,0.8],[127.57,0.84],[128.55,0.88],[129.26,0.92],[129.66,0.97],[129.75,1.02],[129.51,1.06],[128.96,1.11],[128.12,1.15],[127.05,1.19],[125.81,1.21],[124.51,1.23],[123.22,1.24],[122.05,1.25],[121.07,1.24],[120.34,1.23],[119.9,1.21],[119.77,1.19],[119.94,1.17],[120.41,1.14],[121.15,1.12],[122.15,1.1],[123.37,1.08],[124.79,1.06],[126.39,1.05],[128.13,1.04],[129.99,1.03],[131.96,1.02],[134,1.02],[136.11,1.02],[138.26,1.03]];

  var uid = 0;

  function f(n) { return (Math.round(n * 10) / 10).toString(); }

  function projector(lonMax, lonMin, latMax, x0, y0, scale) {
    return function (p) { return [x0 + (lonMax - p[0]) * scale, y0 + (latMax - p[1]) * scale]; };
  }

  function star(xy, r, cls) {
    return '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="' + r + '" class="' + (cls || "r12-star") + '"/>';
  }
  function label(xy, text, dx, dy, cls, anchor) {
    return '<text x="' + f(xy[0] + (dx || 0)) + '" y="' + f(xy[1] + (dy || 0)) + '" class="' + (cls || "r12-lbl") + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + '>' + text + '</text>';
  }
  function line(P, a, b, cls) {
    var p = P(a), q = P(b);
    return '<line x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(q[0]) + '" y2="' + f(q[1]) + '" class="' + (cls || "r12-cline") + '"/>';
  }
  function poly(P, pts, cls) {
    return '<polyline points="' + pts.map(function (p) { var q = P(p); return f(q[0]) + "," + f(q[1]); }).join(" ") + '" class="' + cls + '"/>';
  }

  function defs(id) {
    return '<defs>' +
      '<radialGradient id="' + id + 'bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#0b1538"/><stop offset="0.6" stop-color="#060b22"/><stop offset="1" stop-color="#02030c"/></radialGradient>' +
      '<linearGradient id="' + id + 'hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f59e0b" stop-opacity="0"/><stop offset="0.55" stop-color="#f97316" stop-opacity="0.28"/><stop offset="1" stop-color="#fb7185" stop-opacity="0.55"/></linearGradient>' +
      '<radialGradient id="' + id + 'sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.45" stop-color="#fde047"/><stop offset="0.8" stop-color="#f59e0b" stop-opacity="0.75"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fef3c7" stop-opacity="0.9"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>' +
      '</defs>';
  }

  function backdrop(id, w, h, horizon) {
    var s = '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="url(#' + id + 'bg)"/>';
    // subtle background stars
    var seed = 7;
    for (var i = 0; i < 90; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      var x = (seed / 233280) * w;
      seed = (seed * 9301 + 49297) % 233280;
      var y = (seed / 233280) * h;
      seed = (seed * 9301 + 49297) % 233280;
      var r = 0.4 + (seed / 233280) * 0.9;
      s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="#e2e8f0" opacity="' + f(0.25 + (i % 5) * 0.1) + '"/>';
    }
    if (horizon) s += '<rect x="0" y="' + (h - 70) + '" width="' + w + '" height="70" fill="url(#' + id + 'hz)"/>';
    return s;
  }

  function grid(P, lonMin, lonMax, latMin, latMax, x0, x1) {
    var s = "";
    for (var lon = Math.ceil(lonMin / 10) * 10; lon <= lonMax; lon += 10) {
      var a = P([lon, latMax]), b = P([lon, latMin]);
      s += '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" class="r12-grid"/>';
      s += '<text x="' + f(b[0]) + '" y="' + f(b[1] + 13) + '" class="r12-gridlbl" text-anchor="middle">' + lon + '&#176;</text>';
    }
    for (var lat = Math.ceil(latMin / 10) * 10; lat <= latMax; lat += 10) {
      var c = P([lonMax, lat]), d = P([lonMin, lat]);
      s += '<line x1="' + f(c[0]) + '" y1="' + f(c[1]) + '" x2="' + f(d[0]) + '" y2="' + f(d[1]) + '" class="r12-grid"/>';
      s += '<text x="' + f(c[0] - 6) + '" y="' + f(c[1] + 4) + '" class="r12-gridlbl" text-anchor="end">' + (lat > 0 ? "+" : "") + lat + '&#176;</text>';
    }
    var e1 = P([lonMax, 0]), e2 = P([lonMin, 0]);
    s += '<line x1="' + f(e1[0]) + '" y1="' + f(e1[1]) + '" x2="' + f(e2[0]) + '" y2="' + f(e2[1]) + '" class="r12-ecliptic"/>';
    s += '<text x="' + f(e2[0] - 6) + '" y="' + f(e2[1] - 6) + '" class="r12-ecllbl" text-anchor="end">ecliptic</text>';
    return s;
  }

  function planet(xy, color, name, dx, dy, anchor) {
    return '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="9" fill="' + color + '" opacity="0.22"/>' +
      '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="4.6" fill="' + color + '" stroke="#fff" stroke-width="0.8"/>' +
      label(xy, name, dx, dy, "r12-planet", anchor);
  }

  function crescent(xy, id) {
    var x = xy[0], y = xy[1], r = 13;
    // thin waxing crescent, lit limb toward the Sun (right / west)
    return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="22" fill="url(#' + id + 'glow)" opacity="0.35"/>' +
      '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="#1e293b" stroke="#64748b" stroke-width="0.6"/>' +
      '<path d="M ' + f(x + 1.5) + ' ' + f(y - r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + f(x + 1.5) + ' ' + f(y + r) + ' A ' + f(r * 0.62) + ' ' + r + ' 0 0 0 ' + f(x + 1.5) + ' ' + f(y - r) + ' Z" fill="#fef9c3"/>';
  }

  function sunGlyph(xy, id) {
    var s = '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="34" fill="url(#' + id + 'sun)" opacity="0.55"/>' +
      '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="20" fill="url(#' + id + 'sun)"/>' +
      '<circle cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="12" fill="#fef08a" stroke="#f59e0b" stroke-width="1.2"/>';
    for (var i = 0; i < 12; i++) {
      var a = (i * Math.PI) / 6;
      s += '<line x1="' + f(xy[0] + Math.cos(a) * 11) + '" y1="' + f(xy[1] + Math.sin(a) * 11) + '" x2="' + f(xy[0] + Math.cos(a) * 17) + '" y2="' + f(xy[1] + Math.sin(a) * 17) + '" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return s;
  }

  function drawVirgo(P, withLabels) {
    var V = VIRGO;
    var s = poly(P, [V.v1, V.bet, V.eta, V.gam, V.the, V.spi, V.iot, V.mu], "r12-cline r12-vir") +
      poly(P, [V.eps, V.del, V.gam], "r12-cline r12-vir") +
      poly(P, [V.the, V.zet, V.t2, V.t3], "r12-cline r12-vir");
    [V.v1, V.bet, V.eta, V.gam, V.the, V.iot, V.mu, V.eps, V.del, V.zet, V.t2, V.t3, V.nu].forEach(function (p) { s += star(P(p), 2.6); });
    var sp = P(V.spi);
    s += '<circle cx="' + f(sp[0]) + '" cy="' + f(sp[1]) + '" r="7" fill="#bfdbfe" opacity="0.25"/>' + star(sp, 4.2, "r12-bright");
    if (withLabels) {
      s += label(sp, "Spica", 8, 14, "r12-lbl");
      s += label(P(V.mu), "feet", 8, 4, "r12-part");
      s += label(P(V.bet), "head", -4, 16, "r12-part", "end");
    }
    return s;
  }

  function drawLeo(P, withLabels) {
    var L = LEO;
    var s = poly(P, [L.reg, L.eta, L.gam, L.del, L.bet, L.the, L.reg], "r12-cline r12-leo") +
      poly(P, [L.gam, L.zet, L.mu, L.eps], "r12-cline r12-leo");
    [L.eta, L.gam, L.zet, L.mu, L.eps, L.del, L.bet, L.the].forEach(function (p) { s += star(P(p), 2.6); });
    var r = P(L.reg);
    s += '<circle cx="' + f(r[0]) + '" cy="' + f(r[1]) + '" r="8" fill="#93c5fd" opacity="0.28"/>' + star(r, 4.4, "r12-bright");
    if (withLabels) s += label(r, "Regulus &#183; King Star", 10, 16, "r12-lbl");
    return s;
  }

  // Panel 1: the Sept 11, 3 BC sky (ecliptic chart, east to the left, north up).
  function skyPanel(id, yOff) {
    var W = 900;
    var lonMax = 200, lonMin = 104, latMax = 24, latMin = -12;
    var scale = 8.6;
    var P = projector(lonMax, lonMin, latMax, 40, 78, scale);
    var H = 78 + (latMax - latMin) * scale + 30;
    var s = '<g transform="translate(0,' + yOff + ')">';
    s += backdrop(id, W, H, true);
    s += '<text x="' + W / 2 + '" y="30" class="r12-title" text-anchor="middle">1 &#183; The Sept 11, 3 BC Sky over Bethlehem (Revelation 12:1&#8211;2)</text>';
    s += '<text x="' + W / 2 + '" y="50" class="r12-sub" text-anchor="middle">Tishri 1 &#183; Feast of Trumpets &#183; evening sky after sunset &#183; ecliptic chart (east to the left, north up)</text>';
    s += grid(P, lonMin, lonMax, latMin, latMax, 0, 0);
    s += drawLeo(P, true);
    s += drawVirgo(P, true);

    // Sun mid-body in Virgo
    var su = P(SUN);
    s += sunGlyph(su, id);
    s += label(su, "SUN &#183; ~166&#176;", 0, 34, "r12-sunlbl", "middle");
    s += label(su, "clothed with the Sun", 0, 48, "r12-sunsub", "middle");

    // Planets
    s += planet(P(VENUS), "#fef3c7", "Venus", 0, -11, "middle");
    s += planet(P(MERCURY), "#fdba74", "Mercury", 0, -11, "middle");
    var jp = P(JUPITER);
    s += planet(jp, "#fcd34d", "Jupiter &#183; King Planet", -10, -9, "end");

    // Moon beneath Virgo's feet
    var mo = P(MOON);
    s += crescent(mo, id);
    s += label(mo, "NEW MOON UNDER HER FEET", 0, 40, "r12-moonlbl", "middle");
    s += label(mo, "thin waxing crescent (~4% lit), 2 days after new moon", 0, 55, "r12-moonsub", "middle");

    // Constellation titles
    var leoT = P([128, 21.5]);
    s += '<text x="' + f(leoT[0]) + '" y="' + f(leoT[1]) + '" class="r12-const" text-anchor="middle">LEO (LION OF JUDAH, Gen 49:9&#8211;10)</text>';
    s += '<text x="' + f(leoT[0]) + '" y="' + f(leoT[1] + 16) + '" class="r12-constsub" text-anchor="middle">Crown of 12 Stars above her head</text>';
    var virT = P([181, 21.5]);
    s += '<text x="' + f(virT[0]) + '" y="' + f(virT[1]) + '" class="r12-const" text-anchor="middle">VIRGO</text>';
    s += '<text x="' + f(virT[0]) + '" y="' + f(virT[1] + 16) + '" class="r12-constsub" text-anchor="middle">Woman clothed with the Sun (Rev 12:1)</text>';

    // Crown of 12 stars ring around Leo
    var c1 = P([112, 0]), c2 = P([145, 15]);
    var cx = (P([128.5, 7]))[0], cy = (P([128.5, 7.5]))[1];
    s += '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="150" ry="78" class="r12-crown"/>';

    // Jupiter-Regulus callout
    s += '<g class="r12-callout"><rect x="' + f(jp[0] - 150) + '" y="' + f(jp[1] + 34) + '" width="250" height="44" rx="7"/>' +
      '<text x="' + f(jp[0] - 25) + '" y="' + f(jp[1] + 52) + '" text-anchor="middle">Jupiter (King Planet) beside Regulus (King Star)</text>' +
      '<text x="' + f(jp[0] - 25) + '" y="' + f(jp[1] + 68) + '" text-anchor="middle">in Leo &#183; first of the triple conjunction, 3&#8211;2 BC</text></g>';
    s += '<line x1="' + f(jp[0] - 25) + '" y1="' + f(jp[1] + 34) + '" x2="' + f(jp[0]) + '" y2="' + f(jp[1] + 8) + '" class="r12-leader"/>';

    s += '<text x="14" y="' + (H - 10) + '" class="r12-foot">West &#183; sunset glow on the horizon</text>';
    s += '<text x="' + (W - 14) + '" y="' + (H - 10) + '" class="r12-foot" text-anchor="end">East &#8592;</text>';
    s += '</g>';
    return { svg: s, h: H };
  }

  // Panel 2: Jupiter-Regulus triple conjunction, drawn as ecliptic longitude against date
  // (July 3 BC at top to July 2 BC at bottom) so the retrograde "crowning" loop is visible.
  function jupiterPanel(id, yOff) {
    var W = 900, H = 530;
    var lonL = 108, lonR = 140; // west on the right
    var x0 = 120, x1 = 860, y0 = 124, y1 = 480;
    var days = 380; // July 1, 3 BC -> mid July 2 BC
    function X(lon) { return x1 - (lon - lonL) / (lonR - lonL) * (x1 - x0); }
    function Y(day) { return y0 + day / days * (y1 - y0); }
    var s = '<g transform="translate(0,' + yOff + ')">';
    s += backdrop(id, W, H, false);
    s += '<text x="' + W / 2 + '" y="30" class="r12-title" text-anchor="middle">2 &#183; The Jupiter&#8211;Regulus Triple Conjunction in Leo (Sept 3 BC &#8211; May 2 BC)</text>';
    s += '<text x="' + W / 2 + '" y="50" class="r12-sub" text-anchor="middle">Jupiter&#8217;s retrograde &#8220;crowning&#8221; loop around Regulus, the King Star &#183; the star seen by the Magi from the East (Matt 2:2)</text>';
    s += '<text x="' + W / 2 + '" y="70" class="r12-sub" text-anchor="middle">Ecliptic longitude across &#183; date runs downward (July 3 BC to July 2 BC)</text>';
    for (var lon = 110; lon <= 140; lon += 5) {
      s += '<line x1="' + f(X(lon)) + '" y1="' + y0 + '" x2="' + f(X(lon)) + '" y2="' + y1 + '" class="r12-grid"/>';
      s += '<text x="' + f(X(lon)) + '" y="' + (y1 + 16) + '" class="r12-gridlbl" text-anchor="middle">' + lon + '&#176;</text>';
    }
    // month ticks: day offsets from July 1, 3 BC (proleptic), approximate month starts
    var months = [[0, "Jul 3 BC"], [31, "Aug"], [62, "Sep"], [92, "Oct"], [123, "Nov"], [153, "Dec"], [184, "Jan 2 BC"], [215, "Feb"], [243, "Mar"], [274, "Apr"], [304, "May"], [335, "Jun"], [365, "Jul 2 BC"]];
    months.forEach(function (m) {
      var y = Y(m[0] + 1);
      s += '<line x1="' + x0 + '" y1="' + f(y) + '" x2="' + x1 + '" y2="' + f(y) + '" class="r12-grid"/>';
      s += '<text x="' + (x0 - 8) + '" y="' + f(y + 4) + '" class="r12-gridlbl" text-anchor="end">' + m[1] + '</text>';
    });
    // Leo stars as vertical guides at their longitude
    [["Regulus &#183; King Star", LEO.reg[0], "#fde68a"], ["Algieba", LEO.gam[0], "#7dd3fc"], ["Zosma", LEO.del[0], "#7dd3fc"], ["Denebola", LEO.bet[0], "#7dd3fc"]].forEach(function (st) {
      var x = X(st[1]);
      s += '<line x1="' + f(x) + '" y1="' + (y0 - 4) + '" x2="' + f(x) + '" y2="' + y1 + '" stroke="' + st[2] + '" stroke-width="1" stroke-dasharray="3 4" opacity="0.8"/>';
      s += '<circle cx="' + f(x) + '" cy="' + (y0 - 6) + '" r="3.2" fill="#fff"/>';
      s += '<text x="' + f(x) + '" y="' + (y0 - 16) + '" class="r12-lbl" text-anchor="middle" fill="' + st[2] + '">' + st[0] + '</text>';
    });
    // Jupiter path: samples every ~10 days starting July 1 (proleptic) 3 BC
    var pts = JUP_PATH.map(function (p, i) { return f(X(p[0])) + "," + f(Y(i * 10)); });
    s += '<polyline points="' + pts.join(" ") + '" class="r12-jpath"/>';
    // conjunctions: Sept 14 3 BC ~ day 75; Feb 17 2 BC ~ day 231; May 8 2 BC ~ day 311 (from July 1)
    [[75, 122.06, "1st conjunction &#183; Sept 14, 3 BC", 14, -10, "start"],
     [231, 122.16, "2nd conjunction &#183; Feb 17, 2 BC", -14, -10, "end"],
     [311, 122.04, "3rd conjunction &#183; May 8, 2 BC", 14, 18, "start"]].forEach(function (m) {
      var x = X(m[1]), y = Y(m[0]);
      s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="7" fill="#fcd34d" stroke="#fff7d6" stroke-width="1.4"/>';
      s += '<text x="' + f(x + m[3]) + '" y="' + f(y + m[4]) + '" class="r12-planet" text-anchor="' + m[5] + '">' + m[2] + '</text>';
    });
    s += '<text x="' + f(X(112)) + '" y="' + f(Y(40) - 10) + '" class="r12-lbl" text-anchor="middle">Jupiter moves east</text>';
    s += '<text x="' + f(X(130.5)) + '" y="' + f(Y(150) - 12) + '" class="r12-lbl" text-anchor="middle">turns back (retrograde)</text>';
    s += '<text x="' + f(X(133)) + '" y="' + f(Y(360) + 4) + '" class="r12-lbl" text-anchor="middle">moves east again</text>';
    s += '<text x="' + (W - 14) + '" y="' + (H - 8) + '" class="r12-foot" text-anchor="end">East &#8592; &#183; &#8594; West</text>';
    s += '</g>';
    return { svg: s, h: H };
  }

  function chartSvg() {
    var id = "r12g" + (++uid);
    var p1 = skyPanel(id + "a", 0);
    var gap = 14;
    var p2 = jupiterPanel(id + "b", p1.h + gap);
    var H = p1.h + gap + p2.h;
    return '<svg class="r12-svg" viewBox="0 0 900 ' + f(H) + '" role="img" aria-label="Revelation 12:1-5 star chart: the sky over Bethlehem on September 11, 3 BC, and the Jupiter-Regulus triple conjunction in Leo" preserveAspectRatio="xMidYMid meet">' +
      defs(id + "a") + defs(id + "b") + p1.svg +
      '<rect x="0" y="' + f(p1.h) + '" width="900" height="' + gap + '" fill="#02030c"/>' + p2.svg + '</svg>';
  }

  var VERSES = [
    "And there appeared a great wonder in heaven; a woman clothed with the sun, and the moon under her feet, and upon her head a crown of twelve stars:",
    "And she being with child cried, travailing in birth, and pained to be delivered.",
    "And there appeared another wonder in heaven; and behold a great red dragon, having seven heads and ten horns, and seven crowns upon his heads.",
    "And his tail drew the third part of the stars of heaven, and did cast them to the earth: and the dragon stood before the woman which was ready to be delivered, for to devour her child as soon as it was born.",
    "And she brought forth a man child, who was to rule all nations with a rod of iron: and her child was caught up unto God, and to his throne."
  ];

  function scriptureHtml() {
    return '<div class="r12-scripture"><div class="r12-scripture-title">&#128220; Revelation 12:1&#8211;5 (KJV)</div>' +
      VERSES.map(function (v, i) { return '<p><sup>' + (i + 1) + '</sup> ' + v + '</p>'; }).join("") + '</div>';
  }

  function keyHtml() {
    return '<ul class="r12-key">' +
      '<li><i class="r12-k-sun"></i><b>&#8220;A woman clothed with the sun&#8221;</b> &#8212; on Sept 11, 3 BC the Sun stood mid-body in Virgo (the virgin), near 166&#176; ecliptic longitude, between her neck and knees.</li>' +
      '<li><i class="r12-k-moon"></i><b>&#8220;The moon under her feet&#8221;</b> &#8212; the thin waxing crescent new moon (about 4% lit, two days after the new moon) sat just below Virgo&#8217;s feet, visible low in the west between sunset and moonset on Tishri 1, the Feast of Trumpets.</li>' +
      '<li><i class="r12-k-leo"></i><b>&#8220;Upon her head a crown of twelve stars&#8221;</b> &#8212; Leo, the Lion of Judah (Gen 49:9&#8211;10), lies just west of Virgo&#8217;s head; its nine principal stars together with the wandering stars (planets) are read as the crown of twelve.</li>' +
      '<li><i class="r12-k-jup"></i><b>Jupiter &#8220;King Planet&#8221; and Regulus &#8220;King Star&#8221;</b> &#8212; Jupiter met Regulus in Leo on Sept 14, 3 BC, then looped back past it on Feb 17 and May 8, 2 BC: a rare triple conjunction, tied to the star the Magi followed (Matt 2:2).</li>' +
      '<li><i class="r12-k-child"></i><b>&#8220;She brought forth a man child&#8221;</b> &#8212; the child who is to rule all nations, born in Bethlehem (Micah 5:2; Luke 2:4&#8211;11).</li>' +
      '</ul>';
  }

  var SPOTS = [
    { n: "&#9312;", x: 55, y: 38, name: "Virgo (The Virgin)", phrase: "a woman&#8230;", ref: "Rev 12:1; Isa 7:14",
      text: "Look at the woman Virgo, the virgin, stretched across the sky over Bethlehem." },
    { n: "&#9313;", x: 46, y: 61, name: "Sun in Virgo", phrase: "&#8230;clothed with the sun&#8230;", ref: "Rev 12:1",
      text: "The Sun shines at the center of her body, clothing Virgo with the Sun on September 11, 3 BC." },
    { n: "&#9314;", x: 10.5, y: 82, name: "Crescent Moon under her feet", phrase: "&#8230;and the moon under her feet&#8230;", ref: "Rev 12:1",
      text: "The thin crescent moon rests just beneath her feet, low in the west after sunset on Tishri 1, the Feast of Trumpets." },
    { n: "&#9315;", x: 69, y: 18, name: "Leo + Jupiter, Venus, Mercury", phrase: "&#8230;and upon her head a crown of twelve stars",
      ref: "Rev 12:1",
      text: "Above her head, Leo (the Lion) with its nine main stars plus the planets Jupiter, Venus and Mercury make the crown of twelve stars." },
    { n: "&#9316;", x: 86.5, y: 23.5, name: "Regulus &amp; Jupiter (King Star &amp; King Planet)", phrase: "And she brought forth a man child, who was to rule all nations&#8230;",
      ref: "Rev 12:2, 5; Gen 49:9; Rev 5:5",
      text: "Regulus, the King Star, shines in Leo, the Lion of Judah, where Jupiter, the King Planet, made its triple crowning conjunction in 3&#8211;2 BC, heralding the birth of the Messiah King in Bethlehem." }
  ];

  // Spotlight regions on the illustration (percent of the 16:9 image) and twinkle points inside each region.
  var GLOWS = [
    { x: 56, y: 52, w: 62, h: 50, pts: [[30, 30], [42, 62], [55, 40], [66, 30], [72, 55], [22, 70], [60, 72]] },   // Virgo
    { x: 46, y: 61, w: 20, h: 30, pts: [[50, 50], [38, 40], [62, 60]] },                                          // Sun
    { x: 11, y: 83, w: 14, h: 20, pts: [[50, 50], [40, 62]] },                                                    // Moon
    { x: 76, y: 15, w: 46, h: 30, pts: [[12, 45], [22, 38], [30, 36], [55, 20], [70, 30], [62, 55], [80, 40], [45, 30], [36, 60], [20, 60], [40, 15], [75, 62]] }, // Leo + 3 planets
    { x: 86, y: 20, w: 24, h: 26, pts: [[52, 62], [30, 30], [45, 22]] }                                          // Regulus & Jupiter
  ];

  function artViewerHtml() {
    var spots = SPOTS.map(function (s, i) {
      return '<button type="button" class="r12-hot' + (s.y < 30 ? ' tip-below' : '') + (s.x > 75 ? ' tip-left' : (s.x < 20 ? ' tip-right' : '')) + '" data-r12-spot="' + i + '" style="left:' + s.x + '%;top:' + s.y + '%" aria-label="' + (i + 1) + '. ' + s.name.replace(/&amp;/g, "and") + '" title="' + (i + 1) + '. ' + s.name + '">' +
        '<span class="r12-hot-n">' + s.n + '</span>' +
        '<span class="r12-tip"><b>' + s.n + ' ' + s.name + '</b><em>&#8220;' + s.phrase + '&#8221;</em><small>' + s.ref + '</small></span>' +
        '</button>';
    }).join("");
    var rows = SPOTS.map(function (s, i) {
      return '<button type="button" class="r12-vrow" data-r12-spot="' + i + '">' +
        '<span class="r12-vnum">' + s.n + '</span>' +
        '<span class="r12-vtxt"><span class="r12-vphrase">&#8220;' + s.phrase + '&#8221; <small>(' + s.ref + ')</small></span>' +
        '<span class="r12-vname">' + s.name + '</span>' +
        '<span class="r12-vexp">' + s.text + '</span></span></button>';
    }).join("");
    return '<div class="r12-viewer" data-r12-active="-1">' +
      '<div class="r12-art-wrap">' +
        '<img class="r12-art" src="/rev12-birth-of-the-king-3bc.jpg" width="1280" height="720" loading="lazy" decoding="async" alt="The Birth of the King, September 11, 3 B.C., Tishri 1, Feast of Trumpets, Revelation 12:1-5: Virgo clothed with the Sun, the crescent Moon under her feet, and Leo with Regulus, Jupiter, Venus and Mercury over Bethlehem at twilight"/>' +
        '<div class="r12-fx" aria-hidden="true"><div class="r12-dim"></div>' + SPOTS.map(function (s, i) {
          var g = GLOWS[i];
          return '<div class="r12-glow" data-r12-glow="' + i + '" style="left:' + g.x + '%;top:' + g.y + '%;width:' + g.w + '%;height:' + g.h + '%">' +
            g.pts.map(function (q, k) { return '<i class="r12-tw" style="left:' + q[0] + '%;top:' + q[1] + '%;animation-delay:' + (k * 0.23).toFixed(2) + 's"></i>'; }).join("") + '</div>';
        }).join("") + '</div>' +
        spots +
        '<button type="button" class="r12-enlarge" data-r12-zoom="img" title="Enlarge the illustration" aria-label="Enlarge The Birth of the King illustration">&#128269; Enlarge</button>' +
      '</div>' +
      '<div class="r12-vtools"><span class="r12-vtools-lbl">Tap a number on the picture or a verse below</span>' +
        '<button type="button" class="r12-vbtn" data-r12-next="1">Next &#9656;</button>' +
        '<button type="button" class="r12-vbtn" data-r12-all="1">Show All</button></div>' +
      '<div class="r12-vrows">' + rows + '</div>' +
      '</div>';
  }

  function setSpot(viewer, idx, all) {
    viewer.setAttribute("data-r12-active", all ? "all" : String(idx));
    viewer.classList.toggle("is-all", !!all);
    viewer.querySelectorAll(".r12-glow").forEach(function (el) {
      el.classList.toggle("is-active", !all && Number(el.getAttribute("data-r12-glow")) === idx);
    });
    viewer.querySelectorAll("[data-r12-spot]").forEach(function (el) {
      var on = all || Number(el.getAttribute("data-r12-spot")) === idx;
      el.classList.toggle("is-active", on && !all);
      el.classList.toggle("is-shown", !!all);
    });
    var row = !all && idx >= 0 ? viewer.querySelector('.r12-vrow[data-r12-spot="' + idx + '"]') : null;
    if (row && row.scrollIntoView) {
      var r = row.getBoundingClientRect();
      if (r.bottom > root.innerHeight - 8 || r.top < 8) row.scrollIntoView({ block: "nearest" });
    }
  }

  function html(opts) {
    opts = opts || {};
    var svg = chartSvg();
    return '<div class="r12-sky" data-r12-sky="1">' +
      '<div class="r12-head"><span class="r12-head-title">&#10024; Revelation 12:1&#8211;5 Celestial Sign &#183; September 11, 3 BC</span>' +
      '<span class="r12-head-sub">Birth of Jesus &#183; Bethlehem &#183; Tishri 1, Feast of Trumpets</span></div>' +
      artViewerHtml() +
      (opts.compact ? "" : scriptureHtml()) +
      '<div class="r12-diagram-title">Astronomical Star Chart &#183; Computed Positions for September 11, 3 BC</div>' +
      '<button type="button" class="r12-chart-btn" data-r12-zoom="svg" title="Tap to enlarge the star chart" aria-label="Enlarge the Revelation 12 star chart">' + svg + '<span class="r12-zoom-hint">&#128269; Tap chart to enlarge</span></button>' +
      keyHtml() +
      '<div class="r12-note">Chart positions are ecliptic coordinates computed for the evening of September 11, 3 BC (Julian calendar) over Judea. Popup illustration only.</div>' +
      '</div>';
  }

  // Enlarged view
  function closeZoom() {
    var z = document.getElementById("r12-zoom");
    if (z && z.parentNode) z.parentNode.removeChild(z);
  }
  function openZoom(svgHtml) {
    closeZoom();
    var z = document.createElement("div");
    z.id = "r12-zoom";
    z.setAttribute("role", "dialog");
    z.setAttribute("aria-label", "Revelation 12 star chart, enlarged");
    z.innerHTML = '<div class="r12-zoom-bar"><span>Revelation 12:1&#8211;5 Star Chart &#183; September 11, 3 BC</span>' +
      '<button type="button" class="r12-zoom-close" aria-label="Close enlarged star chart" title="Close">&#10005;</button></div>' +
      '<div class="r12-zoom-body">' + svgHtml + '</div>';
    document.body.appendChild(z);
    z.querySelector(".r12-zoom-close").addEventListener("click", function (ev) { ev.stopPropagation(); closeZoom(); });
    z.addEventListener("click", function (ev) { if (ev.target === z) closeZoom(); });
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var spot = t.closest("[data-r12-spot]");
    if (spot) {
      ev.preventDefault(); ev.stopPropagation();
      var vw = spot.closest(".r12-viewer");
      var i = Number(spot.getAttribute("data-r12-spot"));
      if (vw) setSpot(vw, spot.classList.contains("is-active") ? -1 : i, false);
      return;
    }
    var nx = t.closest("[data-r12-next]");
    if (nx) {
      ev.preventDefault(); ev.stopPropagation();
      var v1 = nx.closest(".r12-viewer");
      if (v1) {
        var cur = Number(v1.getAttribute("data-r12-active"));
        if (isNaN(cur)) cur = -1;
        setSpot(v1, (cur + 1) % SPOTS.length, false);
      }
      return;
    }
    var al = t.closest("[data-r12-all]");
    if (al) {
      ev.preventDefault(); ev.stopPropagation();
      var v2 = al.closest(".r12-viewer");
      if (v2) setSpot(v2, -1, !v2.classList.contains("is-all"));
      return;
    }
    var btn = t.closest("[data-r12-zoom]");
    if (!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    var img = btn.querySelector("img") || (btn.getAttribute("data-r12-zoom") === "img" && btn.parentNode ? btn.parentNode.querySelector("img.r12-art") : null);
    if (img) { openZoom('<img class="r12-art r12-art-big" src="' + img.getAttribute("src") + '" alt="' + img.getAttribute("alt") + '"/>'); return; }
    var svg = btn.querySelector("svg");
    if (svg) openZoom(svg.outerHTML);
  }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeZoom(); });
  function preview(ev, on) {
    var t = ev.target;
    var el = t && t.closest ? t.closest("[data-r12-spot]") : null;
    if (!el) return;
    var vw = el.closest(".r12-viewer");
    if (!vw) return;
    var i = Number(el.getAttribute("data-r12-spot"));
    vw.querySelectorAll(".r12-glow").forEach(function (g) {
      var gi = Number(g.getAttribute("data-r12-glow"));
      var active = Number(vw.getAttribute("data-r12-active"));
      g.classList.toggle("is-active", on ? gi === i : gi === active);
    });
    vw.classList.toggle("is-preview", !!on);
    if (on) vw.setAttribute("data-r12-preview", String(i)); else vw.removeAttribute("data-r12-preview");
  }
  document.addEventListener("pointerover", function (ev) { if (ev.pointerType !== "touch") preview(ev, true); });
  document.addEventListener("pointerout", function (ev) {
    var t = ev.target;
    var el = t && t.closest ? t.closest("[data-r12-spot]") : null;
    if (!el) return;
    var to = ev.relatedTarget;
    if (to && el.contains(to)) return;
    preview(ev, false);
  });

  root.GsaRev12BirthSkyHtml = html;
  root.GsaRev12BirthSky = { html: html, chartSvg: chartSvg, closeZoom: closeZoom };
})(window);
