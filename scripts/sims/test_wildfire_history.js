/* Node checks for the historical wildfire presets in the Wildfire Simulator (GS-146, PR 4 of 5).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const wf = read("wildfire-sim.js");
const hist = read("wildfire-history.js");
const html = read("index.html");
const css = read("wildfire-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(ROOT, "globalstatus/wildfire-history.js"));
const H = global.GsaWildfireHistory;
assert.ok(Array.isArray(H), "history list");
const IDS = ["peshtigo-1871", "camp-2018", "lahaina-2023", "kilmore-2009", "bigburn-1910", "cloquet-1918", "gospers-2019",
  "blackdragon-1987", "fortmcmurray-2016", "palisades-2025"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const FUELS = ["grass", "tall", "chaparral", "litter", "understory"];
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "cause", "area", "wind", "structures", "deaths", "damage"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.start), id + " start");
  assert.ok(FUELS.includes(h.fuel), id + " fuel");
  assert.ok(["dry", "moderate", "humid"].includes(h.moisture), id + " moisture");
  assert.ok(["flat", "moderate", "steep"].includes(h.slope), id + " slope");
  assert.ok(Number.isInteger(h.windMph) && h.windMph >= 0 && h.windMph <= 40, id + " wind within slider");
  assert.ok(Number.isInteger(h.windDeg) && h.windDeg >= 0 && h.windDeg < 360, id + " wind direction");
  assert.ok(Number.isInteger(h.hours) && h.hours >= 1 && h.hours <= 72, id + " duration within slider");
  assert.ok(okLL(h.foot.c) && h.foot.km2 > 1 && h.foot.lb >= 1 && h.foot.brg >= 0 && h.foot.brg < 360, id + " footprint");
  // The ignition sits inside or near the footprint.
  const b = Math.sqrt(h.foot.km2 / (Math.PI * h.foot.lb)), a = b * h.foot.lb;
  const dy = (h.start[0] - h.foot.c[0]) * 111.2, dx = (h.start[1] - h.foot.c[1]) * 111.2 * Math.cos(h.foot.c[0] * Math.PI / 180);
  assert.ok(Math.sqrt(dx * dx + dy * dy) <= a * 1.3 + 2, id + " start near footprint");
  assert.ok(/acres/.test(h.area) && /km²/.test(h.area), id + " acres and km²");
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
  assert.ok(!/ignit|suppress|arson|accelerant|how to/i.test(all), id + " wording");
});
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("peshtigo-1871").start, 45.05, -87.75, 0.2), "Peshtigo");
assert.ok(near(by("camp-2018").start, 39.81, -121.43, 0.05), "Pulga");
assert.ok(near(by("lahaina-2023").start, 20.88, -156.67, 0.03), "Lahaina");
assert.ok(near(by("kilmore-2009").start, -37.3, 145.03, 0.1), "Kilmore East");
assert.ok(near(by("fortmcmurray-2016").start, 56.7, -111.4, 0.15), "Fort McMurray");
assert.ok(near(by("palisades-2025").start, 34.08, -118.54, 0.03), "Skull Rock");
assert.ok(near(by("blackdragon-1987").start, 52.97, 122.3, 0.4), "Mohe");
assert.ok(by("camp-2018").deaths === "85" && by("camp-2018").structures.includes("18,804") && by("camp-2018").area.includes("153,336"), "Camp figures");
assert.ok(by("palisades-2025").deaths === "12" && by("palisades-2025").structures.includes("6,837") && by("palisades-2025").area.includes("23,448"), "Palisades figures");
assert.ok(by("lahaina-2023").deaths.startsWith("102") && by("kilmore-2009").deaths.startsWith("119") && by("cloquet-1918").deaths.startsWith("453"), "tolls");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(wf.includes("root.GsaWildfireHistory"), "reads the data");
assert.ok(wf.includes('prefix: "wf-hist"') && wf.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(wf.includes('id="wf-hist"') && wf.includes("Historical Event Info"), "info card");
assert.ok(wf.includes('{ id: "custom", name: "Custom"'), "Custom first");
assert.ok((wf.match(/leaveHist\(\);/g) || []).length >= 8, "manual edits leave historical mode");
assert.ok(wf.includes("history: { list: histList, apply: applyHist"), "API");
const card = wf.slice(wf.indexOf("historical wildfires"), wf.indexOf("fire and smoke picture"));
assert.ok(!/world|https?:|href/i.test(card), "no World or links in the card code");
// Math, casualty tables, sound and flames untouched.
const modelPart = wf.slice(0, wf.indexOf('if (typeof document === "undefined") return;'));
assert.strictEqual(crypto.createHash("sha256").update(modelPart).digest("hex"), "792cdbefa7e834aa553b1fd2fb26fd0002d216ea171b08d8d4cf7782430608e9", "wildfire model unchanged");
assert.ok(wf.includes('"/sounds/wildfire-burn.mp3?v=20261211wi2"'), "sound");
assert.ok(wf.includes('"/images/wildfire-flames.webp?v=20261211wi2"'), "flames");
assert.ok(css.includes("#wf-hud .wf-hist") && css.includes("#12b76a") && css.includes("#d7e6ea"), "card styles");

// Cache busting and load order: data file right before the simulator.
const V = "20261211wf1";
const iH = html.search(/<script src="\/wildfire-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/wildfire-sim\.js\?v=[0-9a-z]+"><\/script>/);
const iC = html.indexOf('<script src="/sim-common.js?v=');
assert.ok(iC > 0 && iH > iC && iS > iH, "load order");
assert.ok(/<link rel="stylesheet" href="\/wildfire-sim\.css\?v=2026\d{4}[a-z0-9]+" \/>/.test(html), "css version");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(/1\.128/.test(html), "Cesium 1.128");
console.log("wildfire history checks passed (" + H.length + " wildfires)");
