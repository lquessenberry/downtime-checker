/* Build the 2027 season tables from the same NOAA series the map uses. */
"use strict";
var fs = require("fs");
var path = require("path");
var solar = require("../../../globalstatus/flat-earth-seasons.js").solar;

var root = path.join(__dirname, "..", "..", "..", "globalstatus", "layers-data", "flat-earth-seasons");
fs.mkdirSync(root, { recursive: true });

function round(n, d) {
  var p = Math.pow(10, d);
  return Math.round(n * p) / p;
}

var days = [];
for (var doy = 1; doy <= 365; doy++) {
  var sun = solar.subsolar(doy, 12);
  days.push({
    doy: doy,
    date: solar.dateOfDoy(doy),
    decl: round(sun.decl, 4),
    subLat: round(sun.lat, 4),
    subLon: round(sun.lon, 3),
    eqtime: round(sun.eqtime, 2)
  });
}
fs.writeFileSync(path.join(root, "sun-year.json"), JSON.stringify({
  year: 2027,
  hourUtc: 12,
  formula: "NOAA solar calculator / Spencer 1971, 365-day year",
  days: days
}));

var lats = [60, 65, 66.56, 70, 75, 80, 85, 90];
var south = [-60, -66.56, -70, -80, -90];
function row(lat, name) {
  return {
    name: name || null,
    lat: lat,
    midnightSun: solar.yearSeason(lat, "midnight"),
    polarNight: solar.yearSeason(lat, "polar"),
    civilLight: solar.yearSeason(lat, "civilLight"),
    civilDark: solar.yearSeason(lat, "civilDark")
  };
}
var places = [
  { id: "fairbanks", name: "Fairbanks", lat: 64.8378, lon: -147.7164 },
  { id: "utqiagvik", name: "Utqiagvik (Barrow)", lat: 71.2906, lon: -156.7886 },
  { id: "tromso", name: "Tromsø", lat: 69.6492, lon: 18.9553 },
  { id: "longyearbyen", name: "Longyearbyen, Svalbard", lat: 78.2232, lon: 15.6267 },
  { id: "alert", name: "Alert, Nunavut", lat: 82.5018, lon: -62.3481 },
  { id: "north-pole", name: "North Pole", lat: 90, lon: 0 },
  { id: "chicago", name: "Chicago", lat: 41.88, lon: -87.63 }
];
fs.writeFileSync(path.join(root, "polar-day-night.json"), JSON.stringify({
  year: 2027,
  trueCenterDeg: -0.833,
  civilCenterDeg: -6,
  note: "A wrapping season starts in autumn and ends in January. Day count is the number of 2027 dates. January matches the next January in this day-of-year formula, so the count is one continuous season.",
  latitudes: lats.map(function (lat) { return row(lat, null); }),
  places: places.filter(function (p) { return p.id !== "chicago"; }).map(function (p) { return row(p.lat, p.name); }),
  south: south.map(function (lat) { return row(lat, null); })
}));

var placeOut = places.map(function (p) {
  var series = [];
  var longest = null, shortest = null;
  for (var doy = 1; doy <= 365; doy++) {
    var one = solar.placeDay(p.lat, p.lon, doy);
    series.push([one.rise, one.set, one.len]);
    if (!longest || one.len > longest.len) longest = { date: solar.dateOfDoy(doy), len: one.len, rise: one.rise, set: one.set };
    if (!shortest || one.len < shortest.len) shortest = { date: solar.dateOfDoy(doy), len: one.len, rise: one.rise, set: one.set };
  }
  return {
    id: p.id, name: p.name, lat: p.lat, lon: p.lon,
    riseSet: "minutes from 00:00 UTC on that date; outside 0..1439 falls on the next or previous UTC date",
    len: "minutes, sun center at -0.833 deg; 1440 never sets; 0 never rises",
    longest: longest, shortest: shortest,
    midnightSun: solar.yearSeason(p.lat, "midnight"),
    polarNight: solar.yearSeason(p.lat, "polar"),
    days: series
  };
});
fs.writeFileSync(path.join(root, "places-daylength.json"), JSON.stringify({ year: 2027, places: placeOut }));

function show(title, lat) {
  ["midnight", "polar", "civilLight", "civilDark"].forEach(function (kind) {
    var s = solar.yearSeason(lat, kind);
    console.log(title + " " + lat + " " + kind + " days=" + s.days + " " + s.start + " -> " + s.end + " wraps=" + s.wraps);
  });
}
lats.forEach(function (lat) { show("LAT", lat); });
south.forEach(function (lat) { show("SOUTH", lat); });
places.forEach(function (p) { show(p.name, p.lat); });

[79, 172, 266, 356].forEach(function (doy) {
  var sun = solar.subsolar(doy, 12);
  console.log("NOON " + solar.dateOfDoy(doy) + " decl=" + sun.decl.toFixed(4) + " lon=" + sun.lon.toFixed(3) + " eqt=" + sun.eqtime.toFixed(2));
});
var max = days[0], min = days[0];
days.forEach(function (d) { if (d.decl > max.decl) max = d; if (d.decl < min.decl) min = d; });
console.log("MAX " + max.date + " " + max.decl);
console.log("MIN " + min.date + " " + min.decl);

[23.44, 0, -23.44, 66.56, -66.56, 90, -90].forEach(function (lat) {
  console.log("RHO " + lat + " " + (solar.rhoOfLat(lat) / 1000).toFixed(1) + " km");
});

var samples = [79, 172, 266, 356];
places.forEach(function (p) {
  samples.forEach(function (doy) {
    var one = solar.placeDay(p.lat, p.lon, doy);
    var decl = solar.declinationDeg(doy, 12);
    console.log("DAY " + p.id + " " + solar.dateOfDoy(doy) + " rise=" + one.rise + " set=" + one.set + " len=" + one.len
      + " flatH=" + solar.flatDayHours(p.lat, decl).toFixed(2));
  });
});
[70, 60, 66.56, -66.56, -90, 41.88].forEach(function (lat) {
  samples.forEach(function (doy) {
    var decl = solar.declinationDeg(doy, 12);
    console.log("FLAT " + lat + " " + solar.dateOfDoy(doy) + " h=" + solar.flatDayHours(lat, decl).toFixed(2)
      + " noon=" + solar.altNoonDeg(lat, decl).toFixed(2) + " mid=" + solar.altMidnightDeg(lat, decl).toFixed(2));
  });
});
