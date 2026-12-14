#!/usr/bin/env node
/* Unit tests for the Flat Earth view (globalstatus/flat-earth-proj.js and
 * globalstatus/flat-earth-geom.js). Reference coordinates come from PROJ 9.x
 * (pyproj Transformer EPSG:4326 -> ESRI:102016, always_xy).
 * Run: node scripts/flat-earth/test_flat_earth.js
 */
"use strict";
const assert = require("assert");
const P = require("../../globalstatus/flat-earth-proj.js");
const G = require("../../globalstatus/flat-earth-geom.js");
let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || "") + " expected " + b + " got " + a + " (tol " + tol + ")");

const PROJ_REF = {
  NorthPole: [0, 90, 0, 0],
  Equator0: [0, 0, 0, -10001965.729312722],
  Equator90E: [90, 0, 10001965.729312722, 0],
  Chicago: [-87.6298, 41.8781, -5359279.614206332, -221828.12687832894],
  London: [-0.1276, 51.5072, -9561.68291425427, -4293441.773615374],
  Sydney: [151.2093, -33.8688, 6622674.555417423, 12051233.397737343],
  Tokyo: [139.6917, 35.6895, 3914312.536913631, 4614243.6926996065],
  SaoPaulo: [-46.6333, -23.5505, -9165301.391972914, -8657109.82902972],
  McMurdo: [166.6667, -77.85, 4300295.891675359, 18144422.126347784],
  Fiji180: [180, -17, 0, 11882272.887845643],
};

test("forward matches PROJ ESRI:102016 for known cities (<= 1 cm)", () => {
  for (const [k, [lon, lat, x, y]] of Object.entries(PROJ_REF)) {
    const p = P.forward(lon, lat);
    near(p.x, x, 0.01, k + " x"); near(p.y, y, 0.01, k + " y");
  }
});

test("orientation: Prime Meridian points down, North America upper-left", () => {
  const eq0 = P.forward(0, 0); assert.ok(Math.abs(eq0.x) < 1e-6 && eq0.y < 0);
  const alaska = P.forward(-150, 64); assert.ok(alaska.x < 0 && alaska.y > 0, "Alaska upper-left");
  const india = P.forward(78, 21); assert.ok(india.x > 0, "India right");
});

test("inverse(forward(p)) round trip over the globe (< 1e-8 deg)", () => {
  let worst = 0;
  for (let lat = -89.5; lat <= 90; lat += 3.7) for (let lon = -179.5; lon < 180; lon += 7.3) {
    const p = P.forward(lon, lat), q = P.inverse(p.x, p.y);
    worst = Math.max(worst, Math.abs(q.lat - lat));
    if (lat < 89.9) worst = Math.max(worst, Math.abs(P.normLon(q.lon - lon)));
  }
  assert.ok(worst < 1e-8, "worst " + worst);
});

test("pole and rim", () => {
  near(P.POLE_ARC, 10001965.7293, 0.001, "pole arc");
  near(P.RIM, 20003931.4586, 0.001, "rim");
  const s = P.forward(123, -90); near(Math.hypot(s.x, s.y), P.RIM, 1e-6, "90S is on the rim");
  const n = P.inverse(0, 0); assert.strictEqual(n.lat, 90);
  assert.strictEqual(P.inverse(P.RIM * 1.0001, 0), undefined, "outside the rim");
  assert.strictEqual(P.inverse(P.RIM * 0.8, P.RIM * 0.8), undefined, "outside the rim (diagonal)");
  assert.ok(P.insideRim(0, -P.RIM) && !P.insideRim(0, -P.RIM * 1.001));
  const sc = P.toScene(0, -P.RIM); near(Math.abs(sc.lat) * 180 / Math.PI, 84.5, 0.2, "scene rim lat");
  const back = P.sceneToLonLat(P.lonLatToScene(-87.63, 41.88).lon, P.lonLatToScene(-87.63, 41.88).lat);
  near(back.lon, -87.63, 1e-9); near(back.lat, 41.88, 1e-9);
});

test("Vincenty direct: 1 degree of latitude at the equator", () => {
  const q = G.direct(0, 0, 0, 110574.3886); near(q.lat, 1, 1e-6); near(q.lon, 0, 1e-9);
  const e = G.direct(10, 0, 90, 111319.4908); near(e.lon, 11, 1e-6); near(e.lat, 0, 1e-9);
});

test("geodesic ring around the North Pole is a true circle on the disc", () => {
  const r = 1500000, ring = G.geodesicRing(0, 90, r);
  assert.ok(ring.length >= 72);
  for (const ll of ring) { const p = P.forward(ll.lon, ll.lat); near(Math.hypot(p.x, p.y), r, 0.05); }
});

test("geodesic ring around the South Pole becomes rim + hole", () => {
  const c = G.projectCircle(0, -80, 2000000);
  assert.ok(c.southPole, "contains 90S"); assert.strictEqual(c.holes.length, 1);
  for (const p of c.outer) assert.ok(Math.hypot(p.x, p.y) <= P.RIM);
  const s = G.projectCircle(0, -90, 1000000);
  assert.ok(s.southPole);
  for (const p of s.holes[0]) near(Math.hypot(p.x, p.y), P.RIM - 1000000, 1);
  const small = G.projectCircle(-87.63, 41.88, 50000);
  assert.ok(!small.southPole && small.holes.length === 0);
});

test("adaptive densify adds points where distortion is high", () => {
  const north = G.geodesicRing(0, 60, 3000000).length;
  const south = G.geodesicRing(0, -60, 3000000).length;
  assert.ok(south > north, "southern rings need more vertices: " + south + " vs " + north);
  const big = G.geodesicRing(30, 0, 9000000); assert.ok(big.length > 72);
});

test("ellipse radius follows Cesium rotation (counter-clockwise from north)", () => {
  near(G.ellipseRadius(2000, 1000, 0, 0), 2000, 1e-9);
  near(G.ellipseRadius(2000, 1000, 0, 90), 1000, 1e-9);
  near(G.ellipseRadius(2000, 1000, 90, 270), 2000, 1e-9);
});

test("polygon South-Pole detection and ring splitting", () => {
  const band = (lat) => Array.from({ length: 36 }, (_, i) => ({ lon: -180 + i * 10, lat }));
  assert.ok(G.containsSouthPole(band(-60)));
  assert.ok(!G.containsSouthPole(band(60)));
  assert.ok(!G.containsSouthPole([{ lon: 0, lat: 0 }, { lon: 10, lat: 0 }, { lon: 10, lat: 10 }]));
  const pg = G.projectPolygon(band(-60));
  assert.ok(pg.southPole && pg.holes.length === 1 && pg.outer.length === 720);
  const np = G.projectPolygon(band(70)); assert.ok(!np.southPole && np.outer.length >= 36);
});

test("antimeridian split for lon/lat output", () => {
  const parts = G.splitAntimeridian([{ lon: 170, lat: 50 }, { lon: -170, lat: 50 }]);
  assert.strictEqual(parts.length, 2);
  assert.strictEqual(parts[0][parts[0].length - 1].lon, 180);
  assert.strictEqual(parts[1][0].lon, -180);
  near(parts[0][parts[0].length - 1].lat, parts[1][0].lat, 1e-12);
  assert.ok(parts[0][1].lat > 50, "great circle bulges toward the pole");
  assert.strictEqual(G.splitAntimeridian([{ lon: 10, lat: 0 }, { lon: 20, lat: 5 }]).length, 1);
});

test("disc lines: continuous across +/-180, split over the South Pole", () => {
  const pacific = G.projectLine([{ lon: 139.69, lat: 35.69 }, { lon: -122.42, lat: 37.77 }]);
  assert.strictEqual(pacific.length, 1, "Tokyo-SF is one part on the disc");
  assert.ok(pacific[0].length > 10, "densified");
  const overPole = G.projectLine([{ lon: 0, lat: -85 }, { lon: 180, lat: -85 }]);
  assert.strictEqual(overPole.length, 2, "split at the South Pole seam");
  for (const part of overPole) for (const p of part) assert.ok(Math.hypot(p.x, p.y) <= P.RIM);
});

test("aircraft heading rotation on the disc", () => {
  near(P.screenBearing(0, 0), 0, 1e-12);       // at lon 0 north is screen-up
  near(P.screenBearing(0, 90), 270, 1e-12);    // at 90E north points left (to the pole)
  near(P.screenBearing(0, -90), 90, 1e-12);    // at 90W north points right
  near(P.screenBearing(90, 180), 270, 1e-12);  // at 180 north is screen-down, east is screen-left
  // Billboard rotation (CCW) = -heading + lon must equal -screenBearing (mod 2pi).
  for (const [h, lon] of [[0, 0], [45, -100], [270, 135], [10, 179]]) {
    const rot = P.flatRotation(-h * Math.PI / 180, lon);
    const want = -P.screenBearing(h, lon) * Math.PI / 180;
    const d = ((rot - want) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    near(d, 0, 1e-9, "h=" + h + " lon=" + lon);
  }
  // Check against the projection itself: a short step along the heading.
  const lon = -100, lat = 45, h = 60;
  const a = P.forward(lon, lat), b = P.forward(...Object.values(G.direct(lon, lat, h, 1000)));
  const bearing = (Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI + 360) % 360;
  near(bearing, P.screenBearing(h, lon, lat), 0.05, "exact bearing with parallel scale");
  near(P.parallelScale(90), 1, 1e-12);
  assert.ok(P.parallelScale(0) > 1.5 && P.parallelScale(-60) > P.parallelScale(0));
  const rot = P.flatRotation(-h * Math.PI / 180, lon, lat);
  near(((-rot * 180 / Math.PI) % 360 + 360) % 360, bearing, 0.05, "flatRotation with lat");
});

console.log("\n" + passed + " tests passed");
