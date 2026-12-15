/* Global Status: FLAT EARTH TESTS, batch 2.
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

  // Globe: how much of a target of height ht is hidden, for an observer ho above the water,
  // at surface distance len (sphere R). Standard refraction is not included.
  function hiddenGlobe(len, ho, ht, k) {
    // Effective-radius refraction: rays bend, modelled by R / (1 - k). k = 0: no refraction.
    var Re = R / (1 - (k || 0));
    var Ro = Re + ho;
    var th = len / Re;
    var alpha = Math.acos(Re / Ro);
    var beta = th - alpha;
    if (beta <= 0) return 0;
    var hLine = Re * (1 / Math.cos(beta) - 1);
    return Math.max(0, hLine - ht);
  }
  function horizonDistance(ho, k) {
    var Re = R / (1 - (k || 0));
    return Re * Math.acos(Re / (Re + ho));
  }
  function ft(m) { return (m / FOOT).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " ft"; }

  // ================================================================ CHICAGO SKYLINE
  var CH_OBS = { lon: -86.54417, lat: 42.00806, name: "GRAND MERE STATE PARK" };
  var CH_CITY = { lon: -87.6358, lat: 41.8789, name: "CHICAGO (WILLIS TOWER)" };
  var WILLIS = 1451 * FOOT;
  var chi = { eye: 6, k: 0 };
  function chiRender(api) {
    var len = api.geom.globeDistance(CH_OBS, CH_CITY);
    var flat = api.geom.flatDistance(CH_OBS, CH_CITY);
    var ho = chi.eye * FOOT;
    var k = chi.k;
    var hid = hiddenGlobe(len, ho, WILLIS, k);
    var hidStd = hiddenGlobe(len, ho, WILLIS, 0.13);
    var topAbove = WILLIS - hiddenGlobeTop(len, ho, k);
    api.redraw();
    api.draw.pin(CH_OBS.lon, CH_OBS.lat, CH_OBS.name, { left: true, dx: -10, dy: 0 });
    api.draw.pin(CH_CITY.lon, CH_CITY.lat, CH_CITY.name, { right: true, dx: 10, dy: 0, color: api.colors.pin2 });
    api.draw.globeLine([CH_OBS, CH_CITY], api.colors.globeLine, 2.5);
    api.render({
      title: "CHICAGO SKYLINE FROM MICHIGAN",
      sub: "Joshua Nowicki photographed the skyline from Grand Mere State Park, Stevensville, Michigan, on the night of Apr 28, 2015. Willis Tower is 1,451 ft (442 m) tall.",
      rows: [
        { label: "Distance across the lake", globe: api.fmt.dist(len), flat: api.fmt.dist(flat), observed: "Almost 60 miles (ABC57)" },
        { label: "Horizon distance for the observer", globe: api.fmt.dist(horizonDistance(ho, k)), flat: "No horizon from curvature", observed: "\u2014" },
        { label: "Willis Tower hidden by curvature", globe: hid > 0 ? ft(hid) + " of " + ft(WILLIS) : "None", flat: "None (flat water)", observed: "The skyline was photographed" },
        { label: "Top of Willis Tower vs horizon", globe: (topAbove >= 0 ? ft(topAbove) + " above" : ft(-topAbove) + " below") + (k ? " (refraction k=" + k.toFixed(2) + ")" : " (no refraction)"), flat: "Visible", observed: "News report: a superior mirage; the skyline is below the horizon from there" },
        { label: "Standard refraction (k=0.13)", globe: hidStd > 0 ? ft(hidStd) + " hidden" : "None hidden", flat: "\u2014", observed: "\u2014" }
      ],
      sources: "ABC57, Mirage of Chicago skyline seen from Michigan shoreline (Apr 29, 2015); Wikipedia, Willis Tower and Grand Mere State Park."
    });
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
      chi.eye = 6; chi.k = 0;
      api.focus([CH_OBS, CH_CITY], window.innerWidth < 700 ? 3.4 : 2.6, { phoneShift: 0.32 });
      api.slider({ label: "OBSERVER EYE HEIGHT", min: 2, max: 300, step: 1, value: chi.eye, format: function (v) { return v + " ft"; },
        onInput: function (v) { chi.eye = v; chiRender(api); } });
      api.slider({ label: "REFRACTION k", min: 0, max: 0.5, step: 0.01, value: chi.k, format: function (v) { return v.toFixed(2); },
        onInput: function (v) { chi.k = v; chiRender(api); } });
      chiRender(api);
    }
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
      sub: "Follows the map clock. Turn on SEASONS to play the year; this card updates with it. Clock: " + when + ".",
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
  var star = { lon: -90, lat: 45 };
  function starRender(api) {
    var lat = star.lat;
    api.redraw();
    api.draw.pin(star.lon, lat, "OBSERVER " + api.fmt.lat(lat));
    // Globe: stars circle the nearer celestial pole. Flat model: one centre, the north pole.
    var north = lat >= 0;
    api.draw.pin(star.lon, lat, "GLOBE: " + (north ? "COUNTERCLOCKWISE" : "CLOCKWISE"), { text: north ? "ccw" : "cw", dx: -120, dy: -26, left: true, bx: -86, by: 4, color: api.colors.globeLine });
    api.draw.pin(star.lon, lat, "FLAT: COUNTERCLOCKWISE", { text: "ccw", dx: 120, dy: 26, right: true, bx: 86, by: -4, color: api.colors.flatLine });
    // small circle of arrows around the observer: drawn as pins with arrow labels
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
  }
  T.register("fe-stars", {
    start: function (api) {
      star.lon = -90; star.lat = 45;
      api.focus([{ lon: 0, lat: 90 }, { lon: 0, lat: -60 }, { lon: 180, lat: -60 }, { lon: 90, lat: -60 }, { lon: -90, lat: -60 }], 1.1);
      api.text("Tap anywhere on the disc to place the observer.");
      api.onTap(function (ll) { star.lon = ll.lon; star.lat = ll.lat; starRender(api); });
      starRender(api);
    }
  });
})();
