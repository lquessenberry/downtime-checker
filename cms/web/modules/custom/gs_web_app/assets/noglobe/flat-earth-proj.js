/* Global Status: Flat Earth projection adapter (north-polar azimuthal equidistant).
 *
 * FINAL SHARED CONTRACT (matches flat-earth.js FlatEarthProjection and
 * flat-earth-tiles.js FlatEarthTiles.projectForward, the source of truth):
 *   ESRI:102016 layout, SPHERICAL aeqd on R = 6378137 m (WGS84 semi-major axis).
 *   forward:  c = pi/2 - lat;  x = R*c*sin(lon);  y = -R*c*cos(lon);  z = height
 *   inverse:  c = min(pi, hypot(x, y)/R);  lat = pi/2 - c;
 *             lon = 0 at the pole, else atan2(x, -y) with -0 coerced to 0
 *   rim (90S): x^2 + y^2 <= (pi*R)^2
 * North Pole at (0,0). The Prime Meridian points straight DOWN the screen, so North
 * America is upper-left. No disc rotation in v1. Mode name "flat".
 *
 * This file is the pure-math twin of that contract for code that runs without Cesium
 * (the geometry helpers and the Node tests). In the browser, when window.FlatEarth is
 * loaded, flat-earth-mode.js checks this file against FlatEarth.projection once at
 * start-up and warns on any mismatch. Cesium itself projects through FlatEarth's
 * projection; nothing here is a second projection inside Cesium.
 *
 * The spherical radius overrides the ellipsoidal meridian distance used in the first
 * draft of this adapter (contract decision, Dec 14 2026). The ellipsoidal meridian arc
 * stays below only as geodesy (distance to a pole for ring containment tests).
 *
 * Original code for this project. No third-party code is vendored in this file.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GsaFlatProj = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var R = 6378137;
  var RIM = Math.PI * R;               // 20,037,508.34 m
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var HALF_PI = Math.PI / 2;

  // WGS84 geodesy (not projection): meridian arc from the equator, Helmert series.
  var A = 6378137.0, F = 1 / 298.257223563, N = F / (2 - F);
  var N2 = N * N, N3 = N2 * N, N4 = N3 * N;
  var RECT = A / (1 + N) * (1 + N2 / 4 + N4 / 64);
  function meridianArc(phi) {
    return RECT * (phi
      - (3 * N / 2 - 9 * N3 / 16) * Math.sin(2 * phi)
      + (15 * N2 / 16 - 15 * N4 / 32) * Math.sin(4 * phi)
      - (35 * N3 / 48) * Math.sin(6 * phi)
      + (315 * N4 / 512) * Math.sin(8 * phi));
  }
  var POLE_TO_POLE = 2 * meridianArc(HALF_PI); // ~20,003,931 m along a meridian

  function normLon(lon) {
    var l = ((lon + 180) % 360 + 360) % 360 - 180;
    return l === -180 && lon > 0 ? 180 : l;
  }

  // forward(lon, lat) in degrees -> {x, y, z: 0} meters.
  function forward(lon, lat) {
    if (!isFinite(lon) || !isFinite(lat)) return undefined;
    var c = HALF_PI - Math.max(-90, Math.min(90, lat)) * D2R;
    var t = lon * D2R;
    return { x: R * c * Math.sin(t), y: -R * c * Math.cos(t), z: 0 };
  }
  // Same shape as FlatEarthTiles.projectForward: radians in, null past the rim.
  function projectForward(lonRad, latRad) {
    if (!isFinite(lonRad) || !isFinite(latRad) || latRad < -HALF_PI - 1e-12 || latRad > HALF_PI + 1e-12) return null;
    var c = HALF_PI - latRad;
    return { x: R * c * Math.sin(lonRad), y: -R * c * Math.cos(lonRad), z: 0 };
  }

  function outsideRim(x, y) {
    var r2 = x * x + y * y;
    if (r2 <= RIM * RIM) return false;
    return !(Math.sqrt(r2) <= RIM + 1e-6); // a micron past the rim still counts as the rim
  }
  function insideRim(x, y) { return isFinite(x) && isFinite(y) && !outsideRim(x, y); }

  // inverse(x, y) meters -> {lon, lat} degrees, or undefined outside the 90S rim.
  function inverse(x, y) {
    if (!isFinite(x) || !isFinite(y) || outsideRim(x, y)) return undefined;
    var rho = Math.sqrt(x * x + y * y);
    var c = Math.min(Math.PI, rho / R);
    var ny = -y; if (ny === 0) ny = 0;
    var lon = rho === 0 ? 0 : Math.atan2(x, ny) * R2D;
    return { lon: lon, lat: (HALF_PI - c) * R2D };
  }

  function rhoOfLat(latDeg) { return R * (HALF_PI - latDeg * D2R); }
  function latOfRho(rho) { return (HALF_PI - Math.min(Math.PI, rho / R)) * R2D; }

  // Scale along the parallels (true to scale along meridians): k = c / sin(c).
  function parallelScale(latDeg) {
    var c = HALF_PI - latDeg * D2R;
    if (c <= 1e-12) return 1;
    var s = Math.sin(c);
    return s <= 1e-12 ? 1e12 : c / s;
  }

  // Screen bearing (degrees clockwise from screen-up) of a true heading at lon/lat.
  // North at lon points toward the pole: bearing = heading - lon. With lat, the east
  // component is stretched by the parallel scale so the icon follows its drawn track.
  function screenBearing(headingDeg, lonDeg, latDeg) {
    var h = headingDeg;
    if (latDeg != null && isFinite(latDeg)) {
      var k = parallelScale(latDeg), t = headingDeg * D2R;
      h = Math.atan2(k * Math.sin(t), Math.cos(t)) * R2D;
    }
    var b = (h - lonDeg) % 360;
    return b < 0 ? b + 360 : b;
  }
  // Cesium billboard rotation (radians, counter-clockwise) on the disc, from the
  // north-up rotation the layers set (rotation = -heading): rotation + longitude,
  // with the parallel-scale correction when lat is given.
  function flatRotation(rotation3D, lonDeg, latDeg) {
    if (latDeg == null || !isFinite(latDeg)) return rotation3D + lonDeg * D2R;
    return -screenBearing(-rotation3D * R2D, lonDeg, latDeg) * D2R;
  }

  return {
    NAME: "flat",
    CRS: "ESRI:102016",
    PROJ: "+proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs +type=crs",
    R: R, RIM: RIM, POLE_TO_POLE: POLE_TO_POLE, A: A, F: F,
    meridianArc: meridianArc, rhoOfLat: rhoOfLat, latOfRho: latOfRho, normLon: normLon,
    forward: forward, inverse: inverse, projectForward: projectForward,
    insideRim: insideRim, outsideRim: outsideRim,
    parallelScale: parallelScale, screenBearing: screenBearing, flatRotation: flatRotation
  };
});
