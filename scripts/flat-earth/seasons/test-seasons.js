/* Node checks for the 2027 season series and the disc projection. */
"use strict";
var fs = require("fs");
var path = require("path");
var mod = require("../../../globalstatus/flat-earth-seasons.js");
var solar = mod.solar;
var api = mod.GsaFlatEarthSeasons;
var failed = 0;

function check(name, cond, detail) {
  if (cond) console.log("ok " + name);
  else {
    failed++;
    console.error("FAIL " + name + (detail ? " " + detail : ""));
  }
}

function near(name, value, target, tol) {
  check(name, Math.abs(value - target) <= tol, "got " + value + " target " + target);
}

var max = -99, min = 99, maxDoy = 0, minDoy = 0;
for (var doy = 1; doy <= 365; doy++) {
  var d = solar.declinationDeg(doy, 12);
  if (d > max) { max = d; maxDoy = doy; }
  if (d < min) { min = d; minDoy = doy; }
}
near("june max declination", max, 23.44, 0.15);
near("december min declination", min, -23.44, 0.15);
check("max is in June", solar.dateOfDoy(maxDoy).slice(5, 7) === "06", solar.dateOfDoy(maxDoy));
check("min is in December", solar.dateOfDoy(minDoy).slice(5, 7) === "12", solar.dateOfDoy(minDoy));
near("March equinox declination", solar.declinationDeg(solar.doyOf(3, 20), 12), 0, 0.5);
near("September equinox declination", solar.declinationDeg(solar.doyOf(9, 23), 12), 0, 0.5);

["0", "90", "180", "-90"].forEach(function (lon) {
  var pole = solar.forward(Number(lon), 90);
  near("lat 90 lon " + lon + " at center", Math.hypot(pole.x, pole.y), 0, 1e-6);
  var rim = solar.forward(Number(lon), -90);
  near("lat -90 lon " + lon + " on rim", Math.hypot(rim.x, rim.y), Math.PI * solar.R, 1);
});
var america = solar.forward(-100, 40);
check("North America upper-left", america.x < 0 && america.y > 0, JSON.stringify(america));
var back = solar.inverse(america.x, america.y);
near("inverse longitude", back.lon, -100, 1e-6);
near("inverse latitude", back.lat, 40, 1e-6);
check("outside the rim is rejected", solar.inverse(solar.RIM + 1000, 0) === undefined);

var june = solar.declinationDeg(solar.doyOf(6, 21), 12);
var dec = solar.declinationDeg(solar.doyOf(12, 22), 12);
check("midnight sun at 70N on 21 Jun", solar.altMidnightDeg(70, june) > -0.833, "alt " + solar.altMidnightDeg(70, june));
check("polar night at 70N on 22 Dec", solar.altNoonDeg(70, dec) < -0.833, "alt " + solar.altNoonDeg(70, dec));
var juneSeason = solar.yearSeason(70, "midnight");
var decSeason = solar.yearSeason(70, "polar");
check("70N midnight-sun season includes 21 Jun", juneSeason.start <= "2027-06-21" && juneSeason.end >= "2027-06-21", JSON.stringify(juneSeason));
check("70N polar-night season includes 22 Dec", decSeason.ranges.some(function (r) { return r[0] <= "2027-12-22" && r[1] >= "2027-12-22"; }), JSON.stringify(decSeason));

var chicagoBad = 0;
for (doy = 1; doy <= 365; doy++) {
  var chicago = solar.placeDay(41.88, -87.63, doy);
  if (chicago.len <= 0 || chicago.len >= 1440) chicagoBad++;
}
check("Chicago never has a 24 h day or night", chicagoBad === 0, String(chicagoBad));

var sunYear = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "..", "globalstatus", "layers-data", "flat-earth-seasons", "sun-year.json"), "utf8"));
var polar = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "..", "globalstatus", "layers-data", "flat-earth-seasons", "polar-day-night.json"), "utf8"));
var places = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "..", "globalstatus", "layers-data", "flat-earth-seasons", "places-daylength.json"), "utf8"));
check("sun-year has 365 days", sunYear.days.length === 365, String(sunYear.days.length));
var sunMismatch = 0;
sunYear.days.forEach(function (row) {
  var again = solar.subsolar(row.doy, 12);
  if (Math.abs(again.decl - row.decl) > 0.001 || Math.abs(again.lon - row.subLon) > 0.001) sunMismatch++;
});
check("sun-year rows match the formula", sunMismatch === 0, String(sunMismatch));
var lat70 = polar.latitudes.filter(function (r) { return r.lat === 70; })[0];
check("polar file 70N June midnight sun", lat70.midnightSun.start <= "2027-06-21" && lat70.midnightSun.end >= "2027-06-21");
check("polar file 70N December polar night", lat70.polarNight.ranges.some(function (r) {
  return r[0] <= "2027-12-22" && r[1] >= "2027-12-22";
}));
var chicagoRow = places.places.filter(function (p) { return p.id === "chicago"; })[0];
var bad = chicagoRow.days.some(function (one) { return one[2] <= 0 || one[2] >= 1440; });
check("Chicago JSON never 24 h", !bad);
check("Chicago JSON has 365 days", chicagoRow.days.length === 365);

check("flat model lights 70N all day in late June", solar.flatDayHours(70, june) === 24, String(solar.flatDayHours(70, june)));
check("flat model leaves 70N dark all day in late December", solar.flatDayHours(70, dec) === 0, String(solar.flatDayHours(70, dec)));

check("setDate exists", typeof api.setDate === "function");
check("play exists", typeof api.play === "function");
check("pause exists", typeof api.pause === "function");
check("setSpeed exists", typeof api.setSpeed === "function");
check("destroy exists", typeof api.destroy === "function");
check("holdingClock is false before enable", api.holdingClock() === false);
check("drawingOwnNight is false before enable", api.drawingOwnNight() === false);

var js = fs.readFileSync(path.join(__dirname, "..", "..", "..", "globalstatus", "flat-earth-seasons.js"), "utf8");
check("UI copy does not say World", js.indexOf("World") === -1 && js.indexOf("world") === -1);

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all checks passed");
