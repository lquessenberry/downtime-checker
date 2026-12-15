/* Global Status: FLAT EARTH historical tests, batch 1.
 * Shared card comes from flat-earth-tests.js. Tests here:
 *   fe-eratosthenes  ERATOSTHENES SHADOWS
 *   fe-bedford       BEDFORD LEVEL
 *   fe-polaris       POLARIS ALTITUDE
 *   fe-south-flights SOUTHERN FLIGHT TIMES
 *
 * Sources (checked Dec 14, 2026):
 *  - Eratosthenes: Wikipedia "Eratosthenes", Measurement of Earth's circumference
 *    (Cleomedes): noon on the summer solstice, no shadows at Syene, shadow angle at
 *    Alexandria about 7.2 degrees (1/50 of a circle), distance about 5,000 stadia,
 *    circumference about 250,000 stadia. Syene is about 1 degree north of the Tropic and
 *    3 degrees east of Alexandria. Coordinates: Wikipedia "Aswan" 24.08889 N 32.89972 E,
 *    "Alexandria" 31.19750 N 29.89250 E.
 *  - Bedford Level: Wikipedia "Bedford Level experiment": 6-mile (10 km) straight stretch
 *    of the Old Bedford River; Rowbotham 1838, telescope 8 in (20 cm) above the water,
 *    boat flag 3 ft (0.9 m) above the water, visible for the full 6 miles to Welney Bridge,
 *    "about 11 feet (3.4 m)" expected below the line of sight on a spherical Earth;
 *    Wallace 1870, sight line 13 ft (4.0 m) above the water and a pole in the middle.
 *    End points from OpenStreetMap (ODbL): Old Bedford River at Welches Dam
 *    52.45182 N 0.16335 E, Old Bedford Bridge (A1101, Welney) 52.5196 N 0.2509 E;
 *    the OSM river line between them measures 6.08 miles.
 *  - Polaris: Wikipedia "Polaris": declination +89 deg 15' 50.8" (J2000), about 0.74 deg
 *    from the north celestial pole.
 *  - Southern flights: scheduled nonstop flight times and distances from
 *    flightconnections.com route pages (updated Dec 2026); routes present in the saved
 *    WhatFliesWhere schedule (Nov 27, 2026) used by GLOBAL AIRLINE ROUTES. Airport
 *    coordinates from that same saved pack.
 *  - Flat-model sun and Polaris heights are not assumed: the cards say the flat-model
 *    result depends on the height chosen, and give the height that would reproduce the
 *    globe result where that is a simple calculation.
 * Original code for this project.
 */
(function () {
  "use strict";
  var T = window.GsaFlatEarthTests;
  if (!T) return;
  var R = 6378137, D2R = Math.PI / 180, R2D = 180 / Math.PI;

  // Sun declination, NOAA solar calculator series (Spencer 1971), same as the Seasons layer.
  function declinationDeg(doy, hour) {
    var g = (2 * Math.PI / 365) * ((doy - 1) + (hour - 12) / 24), g2 = 2 * g, g3 = 3 * g;
    return (0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(g2) +
      0.000907 * Math.sin(g2) - 0.002697 * Math.cos(g3) + 0.00148 * Math.sin(g3)) * R2D;
  }
  function subsolarLon(doy, hour) {
    var g = (2 * Math.PI / 365) * ((doy - 1) + (hour - 12) / 24), g2 = 2 * g;
    var eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(g2) - 0.040849 * Math.sin(g2));
    var lon = ((720 - hour * 60 - eqt) / 4 + 540) % 360 - 180;
    return lon;
  }
  function doyOf(m, d) { return Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000) + 1; }

  // ================================================================ ERATOSTHENES
  var SYENE = { lon: 32.89972, lat: 24.08889, name: "SYENE (ASWAN)" };
  var ALEX = { lon: 29.89250, lat: 31.19750, name: "ALEXANDRIA" };
  var era = { lat2: ALEX.lat };
  function meridianPoint(lat) { return { lon: SYENE.lon, lat: lat }; }

  function eraRender(api) {
    var doy = doyOf(6, 21);
    var decl = declinationDeg(doy, 12);
    var p2 = meridianPoint(era.lat2);
    var dist = api.geom.globeDistance(SYENE, p2); // due north along the meridian = flat distance too
    // Sun altitude at local noon: 90 - |lat - declination|. Zenith angle = 90 - altitude.
    var z1 = Math.abs(SYENE.lat - decl), z2 = Math.abs(era.lat2 - decl);
    var diffGlobe = z2 - z1;
    var eratAngle = 7.2;
    // Nearby-sun flat model: sun straight above Syene. Height that gives the globe's angle
    // difference at the second city: H = d / tan(z2 - z1).
    var hMatch = diffGlobe > 0.01 ? dist / Math.tan(diffGlobe * D2R) : null;
    api.redraw();
    api.draw.pin(SYENE.lon, SYENE.lat, SYENE.name, { dy: -16 });
    api.draw.pin(ALEX.lon, ALEX.lat, ALEX.name, { color: api.colors.pin2 });
    api.draw.pin(p2.lon, p2.lat, "SECOND CITY " + api.fmt.lat(era.lat2), { color: api.colors.mid, dy: 18 });
    api.draw.globeLine([SYENE, p2], api.colors.line, 2.5, true);
    var nearAlex = Math.abs(era.lat2 - ALEX.lat) < 0.3;
    api.render({
      title: "ERATOSTHENES SHADOWS",
      sub: "Noon on the June solstice (Jun 21, 2026 sun). Syene and a second city due north of it on the same meridian.",
      rows: [
        { label: "Sun angle from straight up, Syene", globe: api.fmt.deg(z1), flat: api.fmt.deg(z1) + " (sun above Syene)", observed: "No shadow (Cleomedes)" },
        { label: "Sun angle from straight up, second city", globe: api.fmt.deg(z2), flat: "Depends on sun height", observed: nearAlex ? "About 7.2\u00b0 at Alexandria" : "\u2014" },
        { label: "Difference", globe: api.fmt.deg(diffGlobe), flat: "0\u00b0 if the sun is very far; otherwise depends on sun height", observed: nearAlex ? "About 7.2\u00b0 (1/50 of a circle)" : "\u2014" },
        { label: "Distance Syene to second city", globe: api.fmt.dist(dist), flat: api.fmt.dist(dist) + " (same, due north)", observed: nearAlex ? "About 5,000 stadia" : "\u2014" },
        { label: "Nearby-sun height that matches the globe", globe: "\u2014", flat: hMatch ? api.fmt.dist(hMatch) + " above Syene" : "\u2014", observed: "\u2014" }
      ],
      sources: "Wikipedia, Eratosthenes (Cleomedes account); city coordinates from Wikipedia (Aswan, Alexandria). Sun declination: NOAA solar calculator series."
    });
  }
  T.register("fe-eratosthenes", {
    start: function (api) {
      era.lat2 = ALEX.lat;
      api.focus([SYENE, ALEX, { lon: SYENE.lon, lat: 40 }], (v => v)(window.innerWidth < 700 ? 2.3 : 1.5));
      api.setClock(new Date(Date.UTC(2026, 5, 21, 12, 0, 0) - Math.round(SYENE.lon * 4) * 60000));
      api.slider({
        label: "SECOND CITY", min: 24.5, max: 60, step: 0.1, value: era.lat2,
        format: function (v) { return v.toFixed(1) + "\u00b0N"; },
        onInput: function (v) { era.lat2 = v; eraRender(api); }
      });
      eraRender(api);
    }
  });

  // ================================================================ BEDFORD LEVEL
  var BED_SW = { lon: 0.163351, lat: 52.451824, name: "WELCHES DAM" };
  var BED_NE = { lon: 0.2509, lat: 52.5196, name: "WELNEY BRIDGE" };
  var MILE = 1609.344, INCH = 0.0254, FOOT = 0.3048;
  // Globe: height of the line of sight above the water at distance x from the observer,
  // when the sight grazes nothing: computed from the tangent geometry on a sphere.
  // Hidden part of a target = height of the sight line above the water minus... see below.
  // Standard result: for an observer h_o above the water, the surface drops below the
  // observer's horizontal by about d^2 / 2R; the line of sight to a target is handled by
  // intersecting the straight sight line with the sphere.
  function bedGlobeHidden(len, ho, ht, xTarget) {
    // Observer eye at radius R+ho, target at arc distance len, height ht.
    // Sight line from eye to the top of the target. Find the lowest clearance of that line
    // above the sphere between them; if negative, the target top is hidden and we compute
    // how far the top is below the line that grazes the sphere.
    var Ro = R + ho;
    var th = len / R;
    var tx = (R + ht) * Math.sin(th), ty = (R + ht) * Math.cos(th);
    var ox = 0, oy = Ro;
    // distance from centre to line O-T
    var dx = tx - ox, dy = ty - oy;
    var L = Math.hypot(dx, dy);
    var cross = Math.abs(ox * ty - oy * tx) / L;
    // projection of centre onto the line, parameter along segment
    var t = -(ox * dx + oy * dy) / (L * L);
    var blocked = cross < R && t > 0 && t < 1;
    if (!blocked) return { blocked: false, hidden: 0 };
    // Tangent from the eye: the horizon. Height of the tangent line above the surface at
    // the target's arc distance.
    var alpha = Math.acos(R / Ro); // angle centre-eye to tangent point
    var beta = th - alpha;
    var hLine = beta > 0 ? R * (1 / Math.cos(beta) - 1) : 0;
    return { blocked: true, hidden: Math.max(0, hLine - ht), lineHeight: hLine };
  }
  function ft(m) { return (m / FOOT).toFixed(1) + " ft"; }
  var bed = { mode: "1838" };
  function bedRender(api) {
    var len = api.geom.globeDistance(BED_SW, BED_NE);
    var rows = [], sub;
    api.redraw();
    api.draw.pin(BED_SW.lon, BED_SW.lat, BED_SW.name, { left: true, dx: -10, dy: 0 });
    api.draw.pin(BED_NE.lon, BED_NE.lat, BED_NE.name, { right: true, dx: 10, dy: 0 });
    api.draw.globeLine([BED_SW, BED_NE], api.colors.line, 3);
    if (bed.mode === "1838") {
      var ho = 8 * INCH, ht = 3 * FOOT;
      var g = bedGlobeHidden(len, ho, ht);
      sub = "Rowbotham, summer 1838: telescope 8 in above the water, boat flag 3 ft above the water, 6 miles to Welney Bridge.";
      rows.push({ label: "Target hidden by curvature", globe: g.blocked ? ft(g.hidden) + " of the flag below the line of sight" : "Nothing hidden", flat: "Nothing hidden (flat water)", observed: "Rowbotham reported the flag stayed in view for the full 6 miles" });
      rows.push({ label: "Eye / target height", globe: "8 in / 3 ft", flat: "8 in / 3 ft", observed: "Rowbotham wrote the mast top should be about 11 ft below his line of sight" });
    } else {
      var h = 13 * FOOT;
      var mid = { lon: (BED_SW.lon + BED_NE.lon) / 2, lat: (BED_SW.lat + BED_NE.lat) / 2 };
      // Place the middle marker halfway along the river line (straight enough here).
      api.draw.pin(mid.lon, mid.lat, "MIDDLE MARKER (3 MI)", { color: api.colors.mid });
      // Three points at equal height h. On a sphere the middle of the chord is closer to
      // the centre? The sight line between two equal-height ends passes above the middle
      // water by the bulge: bulge = R (1 - cos(th/2)) / cos(th/2) approx (len/2)^2 / 2R.
      var half = len / 2;
      var bulge = R * (1 / Math.cos(half / R) - 1);
      sub = "Wallace, 1870: sight line 13 ft above the water, with a pole in the middle of the 6-mile length.";
      rows.push({ label: "Middle marker vs line between the ends", globe: ft(bulge) + " above the line (the water bulge)", flat: "Level with the line (flat water)", observed: "Wallace: the middle marker showed above the line; he won the wager" });
      rows.push({ label: "Marker height", globe: "13 ft", flat: "13 ft", observed: "Sight line 13 ft above the water" });
    }
    rows.push({ label: "Length of the stretch", globe: api.fmt.dist(len), flat: api.fmt.dist(len) + " (same, short line)", observed: "6 miles (10 km)" });
    api.render({
      title: "BEDFORD LEVEL",
      sub: sub,
      rows: rows,
      sources: "Wikipedia, Bedford Level experiment; end points from OpenStreetMap (ODbL): Old Bedford River at Welches Dam and Old Bedford Bridge, Welney."
    });
  }
  T.register("fe-bedford", {
    start: function (api) {
      bed.mode = "1838";
    api.focus([BED_SW, BED_NE], 2.2);
      var btns = api.buttons([
        { label: "ROWBOTHAM 1838", on: true, onClick: function () { bed.mode = "1838"; sync(); bedRender(api); } },
        { label: "WALLACE 1870", on: false, onClick: function () { bed.mode = "1870"; sync(); bedRender(api); } }
      ]);
      function sync() {
        btns[0].classList.toggle("is-on", bed.mode === "1838"); btns[0].setAttribute("aria-pressed", bed.mode === "1838" ? "true" : "false");
        btns[1].classList.toggle("is-on", bed.mode === "1870"); btns[1].setAttribute("aria-pressed", bed.mode === "1870" ? "true" : "false");
      }
      bedRender(api);
    }
  });

  // ================================================================ POLARIS
  var POLARIS_DEC = 89 + 15 / 60 + 50.8 / 3600;
  var POLARIS_PD = 90 - POLARIS_DEC; // degrees from the pole
  var pol = { lon: -90, lat: 45 };
  function polRender(api) {
    var lat = pol.lat;
    api.redraw();
    api.draw.pin(pol.lon, lat, "OBSERVER " + api.fmt.lat(lat));
    api.draw.parallel(lat, api.colors.pin2);
    api.draw.parallel(-POLARIS_PD, api.colors.mid, 1.5);
    var globeAlt = lat; // within +/- polar distance
    var visible = lat >= -POLARIS_PD;
    var dPole = api.geom.flatDistance({ lon: pol.lon, lat: lat }, { lon: 0, lat: 90 });
    // Nearby-star flat model: a star at height H above the north pole has altitude
    // atan(H / d). Height that matches the globe altitude (= latitude) at this spot.
    var hMatch = lat > 0.5 ? dPole * Math.tan(lat * D2R) : null;
    api.render({
      title: "POLARIS ALTITUDE",
      sub: "Tap the disc to move the observer. Dashed rings: the observer's latitude and where Polaris reaches the horizon.",
      rows: [
        { label: "Polaris altitude at " + api.fmt.lat(lat), globe: visible ? "About " + api.fmt.deg(globeAlt, 1) + " (\u00b1" + api.fmt.deg(POLARIS_PD, 2) + ")" : "Below the horizon", flat: "Depends on Polaris's height above the north pole", observed: "Polaris altitude is used to find latitude in the northern hemisphere" },
        { label: "Where Polaris reaches the horizon", globe: "About " + api.fmt.deg(POLARIS_PD, 2) + " south of the equator", flat: "Depends on Polaris's height", observed: "\u2014" },
        { label: "Distance from the north pole on the disc", globe: api.fmt.dist(dPole), flat: api.fmt.dist(dPole), observed: "\u2014" },
        { label: "Nearby-star height that matches the globe here", globe: "\u2014", flat: hMatch ? api.fmt.dist(hMatch) : "\u2014", observed: "\u2014" }
      ],
      sources: "Wikipedia, Polaris: declination +89\u00b0 15\u2032 50.8\u2033 (J2000)."
    });
  }
  T.register("fe-polaris", {
    start: function (api) {
      pol.lon = -90; pol.lat = 45;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -20 }, { lon: 180, lat: -20 }, { lon: 90, lat: -20 }, { lon: -90, lat: -20 }], 1.1);
      api.text("Tap anywhere on the disc to place the observer.");
      api.onTap(function (ll) { pol.lon = ll.lon; pol.lat = ll.lat; polRender(api); });
      polRender(api);
    }
  });

  // ================================================================ SOUTHERN FLIGHTS
  var AP = {
    SYD: { lon: 151.177, lat: -33.946, name: "SYDNEY" },
    SCL: { lon: -70.795, lat: -33.390, name: "SANTIAGO" },
    JNB: { lon: 28.247, lat: -26.140, name: "JOHANNESBURG" },
    PER: { lon: 115.967, lat: -31.940, name: "PERTH" },
    AKL: { lon: 174.786, lat: -37.012, name: "AUCKLAND" },
    EZE: { lon: -58.536, lat: -34.822, name: "BUENOS AIRES" },
    MEL: { lon: 144.838, lat: -37.671, name: "MELBOURNE" }
  };
  // Scheduled nonstop flight times (fastest scheduled, flightconnections.com, Dec 2026).
  var ROUTES = [
    { a: "SYD", b: "SCL", out: "12 h 50 min", back: "15 h 00 min", airlines: "LATAM, Qantas" },
    { a: "JNB", b: "PER", out: "9 h 40 min", back: "11 h 10 min", airlines: "Qantas, South African Airways" },
    { a: "AKL", b: "SCL", out: "12 h 35 min", back: "12 h 35 min", outLabel: "SCL to AKL", airlines: "LATAM" },
    { a: "AKL", b: "EZE", out: "14 h 40 min", back: "14 h 40 min", outLabel: "EZE to AKL", airlines: "China Eastern" },
    { a: "JNB", b: "SYD", out: "11 h 55 min", back: "11 h 55 min", airlines: "Qantas" },
    { a: "MEL", b: "SCL", out: "14 h 20 min", back: "14 h 20 min", outLabel: "SCL to MEL", airlines: "LATAM" }
  ];
  var flt = { i: 0 };
  function hm(h) { var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } return H + " h " + (M < 10 ? "0" : "") + M + " min"; }
  function parseHm(s) { var m = /(\d+) h (\d+)/.exec(s); return m ? Number(m[1]) + Number(m[2]) / 60 : null; }
  function fltRender(api) {
    var r = ROUTES[flt.i], A = AP[r.a], B = AP[r.b];
    var gd = api.geom.globeDistance(A, B), fd = api.geom.flatDistance(A, B);
    api.redraw();
    api.draw.pin(A.lon, A.lat, A.name + " (" + r.a + ")");
    api.draw.pin(B.lon, B.lat, B.name + " (" + r.b + ")");
    api.draw.globeLine([A, B], api.colors.globeLine, 3);
    api.draw.flatLine(A, B, api.colors.flatLine, 2.5);
    var t = parseHm(r.out);
    var rows = [
      { label: "Distance", globe: api.fmt.dist(gd), flat: api.fmt.dist(fd), observed: "Scheduled flight time " + (r.outLabel ? r.outLabel + " " : r.a + " to " + r.b + " ") + r.out },
      { label: "Flat distance vs globe", globe: "\u2014", flat: (fd / gd).toFixed(2) + "\u00d7 the globe distance", observed: "\u2014" },
      { label: "Average speed for the scheduled time", globe: Math.round(gd / 1000 / t) + " km/h", flat: Math.round(fd / 1000 / t) + " km/h", observed: r.airlines }
    ];
    if (r.back !== r.out) rows.push({ label: "Other direction", globe: "\u2014", flat: "\u2014", observed: r.b + " to " + r.a + " " + r.back });
    api.render({
      title: "SOUTHERN FLIGHT TIMES",
      sub: "Blue line: globe great-circle route. Purple dashed line: straight line on the flat disc.",
      rows: rows,
      sources: "Scheduled nonstop flight times: flightconnections.com route pages (Dec 2026). Routes: WhatFliesWhere schedule, Nov 27, 2026 (CC BY 4.0)."
    });
  }
  T.register("fe-south-flights", {
    start: function (api) {
      flt.i = 0;
      api.focus(Object.keys(AP).map(function (k) { return AP[k]; }), 1.35);
      var btns = api.buttons(ROUTES.map(function (r, i) {
        return { label: r.a + "\u2013" + r.b, on: i === 0, onClick: function () {
          flt.i = i;
          btns.forEach(function (b, j) { b.classList.toggle("is-on", j === i); b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
          fltRender(api);
        } };
      }));
      fltRender(api);
    }
  });
})();
