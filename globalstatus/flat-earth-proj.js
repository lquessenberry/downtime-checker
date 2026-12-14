/* Global Status: Flat Earth projection adapter (north-polar azimuthal equidistant).
 *
 * Contract (shared with the basemap disc build): ESRI:102016
 *   +proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs
 * North Pole at (0,0). The Prime Meridian points straight DOWN the screen
 * (x = rho*sin(lon), y = -rho*cos(lon)), so North America is upper-left.
 * The outer rim is 90S. No disc rotation in v1.
 *
 * ALIGNMENT NOTE: every flat-mode caller goes through forward()/inverse() here.
 * When the basemap disc's own projection function arrives, this file is the one
 * place to point at it (or to check it against). Nothing else does projection math.
 *
 * Meridian distance: ellipsoidal (WGS84), not spherical. rho = M(90N) - M(lat), the
 * exact polar case of the ellipsoidal aeqd (it matches PROJ's polar aeqd). M() uses
 * Helmert's series in n = f/(2-f) to 4th order (sub-millimetre), and its inverse uses
 * the standard rectifying-latitude footpoint series. Checked against PROJ 9 in
 * scripts/flat-earth/test_flat_earth.js.
 *
 * "Scene" coordinates: in flat mode Cesium runs in its own 2D mode with the stock
 * GeographicProjection, which is linear in (lon, lat). We place the disc inside that
 * plane by encoding aeqd meters as scene radians: sceneLon = x*SCALE/a,
 * sceneLat = y*SCALE/a. Straight lines in scene space are straight lines on the disc,
 * so Cesium draws the projected geometry exactly. SCALE keeps the 90S rim at about
 * 84.5 degrees of scene latitude, inside Cesium's +/-90 2D plane.
 *
 * Original code for this project. No third-party code is vendored in this file.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GsaFlatProj = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var A = 6378137.0;
  var F = 1 / 298.257223563;
  var N = F / (2 - F);
  var N2 = N * N, N3 = N2 * N, N4 = N3 * N;
  var RECT = A / (1 + N) * (1 + N2 / 4 + N4 / 64);   // rectifying radius
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var HALF_PI = Math.PI / 2;

  // Meridian arc length from the equator to geodetic latitude phi (radians).
  function meridianArc(phi) {
    return RECT * (phi
      - (3 * N / 2 - 9 * N3 / 16) * Math.sin(2 * phi)
      + (15 * N2 / 16 - 15 * N4 / 32) * Math.sin(4 * phi)
      - (35 * N3 / 48) * Math.sin(6 * phi)
      + (315 * N4 / 512) * Math.sin(8 * phi));
  }
  // Inverse: latitude (radians) whose meridian arc is m.
  function footpointLat(m) {
    var mu = m / RECT;
    return mu
      + (3 * N / 2 - 27 * N3 / 32) * Math.sin(2 * mu)
      + (21 * N2 / 16 - 55 * N4 / 32) * Math.sin(4 * mu)
      + (151 * N3 / 96) * Math.sin(6 * mu)
      + (1097 * N4 / 512) * Math.sin(8 * mu);
  }

  var POLE_ARC = meridianArc(HALF_PI);         // ~10,001,965.729 m
  var RIM = 2 * POLE_ARC;                      // ~20,003,931.459 m (90S)
  var SCALE = 0.47;                            // aeqd meters -> scene radians factor (see header)
  var SCENE_RIM = RIM * SCALE / A;             // rim in scene radians (~1.474 rad, ~84.5 deg)

  // Radial distance from the North Pole for a latitude in degrees.
  function rhoOfLat(latDeg) { return POLE_ARC - meridianArc(latDeg * D2R); }
  function latOfRho(rho) { return footpointLat(POLE_ARC - rho) * R2D; }

  function normLon(lon) {
    var l = ((lon + 180) % 360 + 360) % 360 - 180;
    return l === -180 && lon > 0 ? 180 : l;
  }

  // forward(lon, lat) in degrees -> {x, y} meters. Points at or beyond 90S map to the rim.
  function forward(lon, lat) {
    if (!isFinite(lon) || !isFinite(lat)) return undefined;
    var la = Math.max(-90, Math.min(90, lat));
    var rho = rhoOfLat(la);
    var t = lon * D2R;
    return { x: rho * Math.sin(t), y: -rho * Math.cos(t) };
  }

  // inverse(x, y) meters -> {lon, lat} degrees, or undefined outside the 90S rim.
  function inverse(x, y) {
    if (!isFinite(x) || !isFinite(y)) return undefined;
    var rho = Math.sqrt(x * x + y * y);
    if (rho > RIM * (1 + 1e-12)) return undefined;
    var lat = rho === 0 ? 90 : rho >= RIM ? -90 : latOfRho(rho);
    var lon = rho === 0 ? 0 : Math.atan2(x, -y) * R2D;
    return { lon: lon, lat: lat };
  }

  function insideRim(x, y) { return x * x + y * y <= RIM * RIM; }

  // aeqd meters <-> scene radians for Cesium's 2D GeographicProjection plane.
  function toScene(x, y) { return { lon: x * SCALE / A, lat: y * SCALE / A }; }
  function fromScene(lonRad, latRad) { return { x: lonRad * A / SCALE, y: latRad * A / SCALE }; }
  // Convenience: true lon/lat degrees -> scene radians.
  function lonLatToScene(lon, lat) { var p = forward(lon, lat); return p ? toScene(p.x, p.y) : undefined; }
  // Scene radians -> true lon/lat degrees (undefined outside the rim).
  function sceneToLonLat(lonRad, latRad) { var p = fromScene(lonRad, latRad); return inverse(p.x, p.y); }

  // Scale along the parallels (the aeqd is true to scale only along the meridians):
  // k = rho / (N(lat) * cos(lat)), 1 at the North Pole, growing toward the rim.
  var E2 = F * (2 - F);
  function parallelScale(latDeg) {
    if (latDeg >= 90) return 1;
    var phi = Math.max(latDeg, -89.999999) * D2R, sp = Math.sin(phi);
    var nu = A / Math.sqrt(1 - E2 * sp * sp);
    return rhoOfLat(latDeg) / (nu * Math.cos(phi));
  }

  // Screen bearing (degrees clockwise from screen-up) of a true heading at lon/lat.
  // North at lon points toward the pole, so with no lat (or k = 1) bearing = heading - lon.
  // With lat, the east component is stretched by the parallel scale k, which keeps the
  // icon pointing along the track it will actually draw on the disc.
  function screenBearing(headingDeg, lonDeg, latDeg) {
    var h = headingDeg;
    if (latDeg != null && isFinite(latDeg)) {
      var k = parallelScale(latDeg), t = headingDeg * D2R;
      h = Math.atan2(k * Math.sin(t), Math.cos(t)) * R2D;
    }
    var b = (h - lonDeg) % 360;
    return b < 0 ? b + 360 : b;
  }
  // Cesium billboard rotation (radians, counter-clockwise) in flat mode, from the
  // north-up rotation the layers already set (rotation = -heading): heading + longitude
  // in Cesium's sign, i.e. rotation + lon, with the parallel-scale correction when lat is given.
  function flatRotation(rotation3D, lonDeg, latDeg) {
    if (latDeg == null || !isFinite(latDeg)) return rotation3D + lonDeg * D2R;
    return -screenBearing(-rotation3D * R2D, lonDeg, latDeg) * D2R;
  }

  return {
    NAME: "flat",
    CRS: "ESRI:102016",
    PROJ: "+proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs",
    A: A, F: F, POLE_ARC: POLE_ARC, RIM: RIM, SCALE: SCALE, SCENE_RIM: SCENE_RIM,
    meridianArc: meridianArc, footpointLat: footpointLat, rhoOfLat: rhoOfLat, latOfRho: latOfRho,
    normLon: normLon, forward: forward, inverse: inverse, insideRim: insideRim,
    toScene: toScene, fromScene: fromScene, lonLatToScene: lonLatToScene, sceneToLonLat: sceneToLonLat,
    parallelScale: parallelScale, screenBearing: screenBearing, flatRotation: flatRotation
  };
});
