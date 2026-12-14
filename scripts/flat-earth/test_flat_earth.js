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

// PROJ 9: +proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +R=6378137 +units=m (spherical contract)
const PROJ_REF = {
  NorthPole: [0, 90, 0.0, 0.0],
  Equator0: [0, 0, 0.0, -10018754.1714],
  Equator90E: [90, 0, 10018754.1714, -0.0],
  Chicago: [-87.6298, 41.8781, -5352322.4366, -221540.1595],
  London: [-0.1276, 51.5072, -9542.8566, -4284988.269],
  Sydney: [151.2093, -33.8688, 6640945.656, 12084481.1884],
  Tokyo: [139.6917, 35.6895, 3911040.6892, 4610386.7951],
  SaoPaulo: [-46.6333, -23.5505, -9189228.882, -8679710.6034],
  McMurdo: [166.6667, -77.85, 4309041.5547, 18181323.076],
  Fiji180: [180, -17, 0.0, 11911185.5149],
};

test("forward matches PROJ spherical aeqd (R = 6378137) for known cities (<= 1 cm)", () => {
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
  near(P.RIM, Math.PI * 6378137, 1e-6, "rim");
  const s = P.forward(123, -90); near(Math.hypot(s.x, s.y), P.RIM, 1e-6, "90S is on the rim");
  const n = P.inverse(0, 0); assert.strictEqual(n.lat, 90); assert.strictEqual(n.lon, 0);
  assert.strictEqual(P.inverse(P.RIM * 1.0001, 0), undefined, "outside the rim");
  assert.strictEqual(P.inverse(P.RIM * 0.8, P.RIM * 0.8), undefined, "outside the rim (diagonal)");
  assert.ok(P.inverse(0, -P.RIM - 1e-7), "a micron past the rim is still the rim");
  assert.ok(P.insideRim(0, -P.RIM) && !P.insideRim(0, -P.RIM * 1.001));
  // -0 coerced: a point on the x axis is 90E / 90W, not 180.
  near(P.inverse(1000, 0).lon, 90, 1e-12); near(P.inverse(-1000, -0).lon, -90, 1e-12);
  assert.deepStrictEqual(P.projectForward(0, -Math.PI / 2 - 0.01), null);
  const pf = P.projectForward(1, 0.5), fw = P.forward(1 * 180 / Math.PI, 0.5 * 180 / Math.PI);
  near(pf.x, fw.x, 1e-6); near(pf.y, fw.y, 1e-6);
});

test("Vincenty direct: 1 degree of latitude at the equator", () => {
  const q = G.direct(0, 0, 0, 110574.3886); near(q.lat, 1, 1e-6); near(q.lon, 0, 1e-9);
  const e = G.direct(10, 0, 90, 111319.4908); near(e.lon, 11, 1e-6); near(e.lat, 0, 1e-9);
});

test("geodesic ring around the North Pole is a true circle on the disc", () => {
  const r = 1500000, ring = G.geodesicRing(0, 90, r);
  assert.ok(ring.length >= 72);
  // Disc radius is R * colatitude; the geodesic distance is ellipsoidal, so compare via latitude.
  const lat0 = ring[0].lat; for (const ll of ring) near(ll.lat, lat0, 1e-6);
  near(P.meridianArc(Math.PI / 2) - P.meridianArc(lat0 * Math.PI / 180), r, 0.01, "ring sits r metres from the pole");
});

test("geodesic ring around the South Pole becomes rim + hole", () => {
  const c = G.projectCircle(0, -80, 2000000);
  assert.ok(c.southPole, "contains 90S"); assert.strictEqual(c.holes.length, 1);
  for (const p of c.outer) assert.ok(Math.hypot(p.x, p.y) <= P.RIM);
  const s = G.projectCircle(0, -90, 1000000);
  assert.ok(s.southPole);
  const r0 = Math.hypot(s.holes[0][0].x, s.holes[0][0].y); for (const p of s.holes[0]) near(Math.hypot(p.x, p.y), r0, 0.01);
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
  near(bearing, P.screenBearing(h, lon, lat), 0.15, "exact bearing with parallel scale (ellipsoidal step vs spherical disc)");
  near(P.parallelScale(90), 1, 1e-12);
  assert.ok(P.parallelScale(0) > 1.5 && P.parallelScale(-60) > P.parallelScale(0));
  const rot = P.flatRotation(-h * Math.PI / 180, lon, lat);
  near(((-rot * 180 / Math.PI) % 360 + 360) % 360, bearing, 0.15, "flatRotation with lat");
});

test("triangle subdivision keeps area and bounds edges", () => {
  const pts = [{ x: 0, y: 0 }, { x: 1e6, y: 0 }, { x: 0, y: 1e6 }];
  const out = G.subdivideTriangles(pts, [0, 1, 2], 1e5);
  let area = 0, maxEdge = 0;
  for (let i = 0; i < out.indices.length; i += 3) {
    const [a, b, c] = [out.points[out.indices[i]], out.points[out.indices[i + 1]], out.points[out.indices[i + 2]]];
    area += Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
    maxEdge = Math.max(maxEdge, Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(b.x - c.x, b.y - c.y), Math.hypot(c.x - a.x, c.y - a.y));
  }
  near(area, 5e11, 1); assert.ok(maxEdge <= 1e5 + 1e-6, "max edge " + maxEdge);
  const ll = G.toLonLat(G.rimRing(8)); assert.strictEqual(ll.length, 8); assert.ok(ll.every((q) => q.lat > -90));
});

// Contract check against the basemap build's own files, when they are in the repo.
const fs = require("fs"), path = require("path");
const FE = path.join(__dirname, "../../globalstatus/flat-earth.js");
const FT = path.join(__dirname, "../../globalstatus/flat-earth-tiles.js");
if (fs.existsSync(FE)) test("matches FlatEarthProjection (flat-earth.js) to 1e-6 m and 1e-12 rad", () => {
  // Minimal Cesium stand-in: only what installProjection and project/unproject touch.
  function Cartesian3(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  function Cartographic(lo, la, h) { this.longitude = lo || 0; this.latitude = la || 0; this.height = h || 0; }
  function GeographicProjection(e) { this._ellipsoid = e; this._semimajorAxis = 6378137; this._oneOverSemimajorAxis = 1 / 6378137; }
  GeographicProjection.prototype.project = function (c, r) { r = r || new Cartesian3(); r.x = c.longitude * 6378137; r.y = c.latitude * 6378137; r.z = c.height; return r; };
  GeographicProjection.prototype.unproject = function (c, r) { r = r || new Cartographic(); r.longitude = c.x / 6378137; r.latitude = c.y / 6378137; r.height = c.z; return r; };
  Object.defineProperty(GeographicProjection.prototype, "ellipsoid", { get() { return this._ellipsoid; } });
  const Cesium = { GeographicProjection, Cartesian3, Cartographic, Ellipsoid: { WGS84: { maximumRadius: 6378137, radii: new Cartesian3(6378137, 6378137, 6356752.314245) } }, DeveloperError: Error };
  const g = { Cesium }; g.window = g;
  new Function("window", "globalThis", fs.readFileSync(FE, "utf8"))(g, g);
  const proj = g.FlatEarth.installProjection(Cesium);
  proj._setMode("flat");
  let worst = 0, worstA = 0;
  for (let lat = -90; lat <= 90; lat += 4.5) for (let lon = -180; lon <= 180; lon += 7.5) {
    const a = proj.project(new Cartographic(lon * Math.PI / 180, lat * Math.PI / 180, 0));
    const b = P.forward(lon, lat);
    worst = Math.max(worst, Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    if (Math.abs(lat) < 89.9 && lat > -89.9) {
      const u = proj.unproject(new Cartesian3(b.x, b.y, 0)), v = P.inverse(b.x, b.y);
      worstA = Math.max(worstA, Math.abs(u.latitude - v.lat * Math.PI / 180), Math.abs(P.normLon((u.longitude - v.lon * Math.PI / 180) * 180 / Math.PI)) * Math.PI / 180);
    }
  }
  assert.ok(worst < 1e-6, "project worst " + worst);
  assert.ok(worstA < 1e-12, "unproject worst " + worstA);
  assert.ok(proj.insideDisc(0, -P.RIM) && !proj.insideDisc(0, -P.RIM * 1.001));
  if (fs.existsSync(FT)) {
    const h = {}; h.window = h;
    new Function("window", "globalThis", fs.readFileSync(FT, "utf8"))(h, h);
    const T = h.FlatEarthTiles;
    for (const [lon, lat] of [[-87.63, 41.88], [151.2, -33.87], [180, -17], [0, 90]]) {
      const q = T.projectForward(lon * Math.PI / 180, lat * Math.PI / 180), w = P.forward(lon, lat);
      near(q.x, w.x, 1e-6, "tiles x"); near(q.y, w.y, 1e-6, "tiles y");
    }
  }
});

console.log("\n" + passed + " tests passed");
