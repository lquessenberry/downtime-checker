/* Node checks for the historical hurricane presets in the Hurricane Simulator (GS-146, PR 2 of 5).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const hu = read("hurricane-sim.js");
const hist = read("hurricane-history.js");
const html = read("index.html");
const css = read("hurricane-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(ROOT, "globalstatus/hurricane-history.js"));
const H = global.GsaHurricaneHistory;
assert.ok(Array.isArray(H), "history list");

// Will's eight, the six notable extras, and the 1970 Bhola Cyclone: 15 storms.
const IDS = ["great-1780", "galveston-1900", "mitch-1998", "katrina-2005", "laborday-1935", "camille-1969", "wilma-2005", "allen-1980",
  "okeechobee-1928", "maria-2017", "andrew-1992", "patricia-2015", "bhola-1970", "nargis-2008", "tip-1979"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);

function distKm(a, b) {
  const R = 6371.0088, r = Math.PI / 180, la1 = a[0] * r, la2 = b[0] * r, dla = la2 - la1, dlo = (b[1] - a[1]) * r;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
const text = (v) => typeof v === "string" && v.trim().length > 0;
// Known peak pressures (mb) and winds (mph) from the NHC / JTWC records.
const MB = { "galveston-1900": 936, "mitch-1998": 905, "katrina-2005": 902, "laborday-1935": 892, "camille-1969": 900, "wilma-2005": 882,
  "allen-1980": 899, "okeechobee-1928": 929, "maria-2017": 908, "andrew-1992": 922, "patricia-2015": 872, "bhola-1970": 960, "nargis-2008": 937, "tip-1979": 870 };
const MPH = { "mitch-1998": 180, "katrina-2005": 175, "laborday-1935": 185, "camille-1969": 175, "wilma-2005": 185, "allen-1980": 190, "patricia-2015": 215, "tip-1979": 190 };
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "basin", "areas", "peak", "pressure", "deaths", "damage", "surge", "track"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 200, id + " summary");
  assert.ok(/1[789]\d\d|20\d\d/.test(h.date), id + " date year");
  assert.ok(Number.isInteger(h.peakCat) && h.peakCat >= 4 && h.peakCat <= 5, id + " peak category");
  if (MB[id]) assert.strictEqual(h.minMb, MB[id], id + " pressure");
  if (MPH[id]) assert.strictEqual(h.peakMph, MPH[id], id + " winds");
  if (h.minMb != null) assert.ok(h.minMb >= 860 && h.minMb <= 1000, id + " mb range");
  const lf = h.landfall;
  assert.ok(Number.isInteger(lf.cat) && lf.cat >= 1 && lf.cat <= 5, id + " landfall cat");
  assert.ok(lf.mph == null || (lf.mph >= 74 && lf.mph <= 215), id + " landfall mph");
  assert.ok(lf.fwdMph >= 3 && lf.fwdMph <= 40, id + " forward speed");
  assert.ok(lf.heading >= 0 && lf.heading < 360, id + " heading");
  assert.ok(lf.surgeM == null || (lf.surgeM > 0 && lf.surgeM <= 10), id + " surge");
  assert.ok(text(lf.place) && text(lf.date), id + " landfall text");
  // Route: real multi-point track, valid coordinates, no jumps, landfall on the route.
  assert.ok(Array.isArray(h.route) && h.route.length >= 10, id + " route points");
  h.route.forEach((p, i) => {
    assert.ok(p.length === 3 && p[0] >= -60 && p[0] <= 70 && p[1] >= -180 && p[1] <= 180, id + " point " + i);
    assert.ok(p[2] === null || (Number.isInteger(p[2]) && p[2] >= 10 && p[2] <= 190), id + " kt " + i);
    if (i) assert.ok(distKm(h.route[i - 1], p) < 1500, id + " jump at " + i);
  });
  const L = h.route[h.lfIndex];
  assert.ok(L && distKm(L, [lf.lat, lf.lon]) < 5, id + " landfall on route");
  assert.ok(h.lfIndex > 0, id + " track before landfall");
  // On-screen only: no links, "Global" never "World".
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
});
// Spot checks of real landfalls.
const near = (id, lat, lon, km) => { const lf = H.find((h) => h.id === id).landfall; assert.ok(distKm([lf.lat, lf.lon], [lat, lon]) < km, id + " landfall place"); };
near("galveston-1900", 29.3, -94.8, 50);
near("katrina-2005", 30.2, -89.6, 30);
near("bhola-1970", 22.2, 90.6, 120);
near("andrew-1992", 25.47, -80.48, 30);
near("tip-1979", 33.9, 135.2, 60);
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(hu.includes("root.GsaHurricaneHistory"), "reads the data");
assert.ok(hu.includes('prefix: "hu-hist"') && hu.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(hu.includes('id="hu-hist"') && hu.includes("Historical Event Info"), "info card");
assert.ok(hu.includes('{ id: "custom", name: "Custom"'), "Custom first");
assert.ok((hu.match(/leaveHist\(\);/g) || []).length >= 7, "manual edits leave historical mode");
assert.ok(hu.includes("history: { list: histList, apply: applyHist"), "API");
assert.ok(!/world/i.test(hu.slice(hu.indexOf("historical hurricanes"), hu.indexOf("storm picture"))), "no World in the card code");
// Math, sound and pictures untouched: the model section is byte-identical to before this change.
const modelPart = hu.slice(0, hu.indexOf('if (typeof document === "undefined") return;'));
assert.strictEqual(crypto.createHash("sha256").update(modelPart + 'if (typeof document === "undefined") return;\n').digest("hex"),
  "1e3b113c28194593a017ffe324a5147c89b3b8c1fe8c58bd4ce39ca0b62e1be4", "surge model unchanged");
assert.ok(hu.includes('"/sounds/hurricane-storm.mp3?v=20261211hu3"'), "sound");
assert.ok(hu.includes('"/images/hurricane-eye.webp?v=20261211hu3"') && hu.includes('"/images/hurricane-winds.webp?v=20261211hu3"'), "pictures");
assert.ok(css.includes("#hu-hud .hu-hist") && css.includes("#12b76a") && css.includes("#d7e6ea"), "card styles");

// Cache busting and load order: data file before the simulator.
const V = "20261211hh1";
const iH = html.search(/<script src="\/hurricane-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/hurricane-sim\.js\?v=[0-9a-z]+"><\/script>/);
assert.ok(iH > 0 && iS > iH, "load order");
assert.ok(html.includes('<link rel="stylesheet" href="/hurricane-sim.css?v=' + V + '" />'), "css version");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw) && !sw.includes("gs-splash-20261211th1"), "sw cache");
assert.ok(/cesium\/1\.128|Cesium-1\.128|1\.128/.test(html), "Cesium 1.128");
console.log("hurricane history checks passed (" + H.length + " storms)");
