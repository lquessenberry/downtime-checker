/* Node checks for the historical tornado presets in the Tornado Simulator (GS-146, PR 1 of 5).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const tn = read("tornado-sim.js");
const hist = read("tornado-history.js");
const html = read("index.html");
const css = read("tornado-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(ROOT, "globalstatus/tornado-history.js"));
const H = global.GsaTornadoHistory;
assert.ok(Array.isArray(H), "history list");

// Every tornado from Will's list plus the three notable extras.
const IDS = ["tristate-1925", "joplin-2011", "moore-1999", "hackleburg-2011", "woodward-1947", "tupelo-1936", "waco-1953",
  "flint-1953", "jarrell-1997", "newrichmond-1899", "elreno-2013", "wky-2021", "daulatpur-1989"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);

function distKm(a, b) {
  const R = 6371.0088, r = Math.PI / 180, la1 = a[0] * r, la2 = b[0] * r, dla = la2 - la1, dlo = (b[1] - a[1]) * r;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
function brg(a, b) {
  const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r);
  const x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
const text = (v) => typeof v === "string" && v.trim().length > 0;
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "time", "rating", "peak", "damage", "places"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 150, id + " summary");
  assert.ok(/1[89]\d\d|20\d\d/.test(h.date), id + " date year");
  assert.ok(Number.isInteger(h.ef) && h.ef >= 0 && h.ef <= 5, id + " ef");
  assert.ok(h.lat >= -90 && h.lat <= 90 && h.lon >= -180 && h.lon <= 180, id + " coords");
  assert.ok(h.heading >= 0 && h.heading < 360, id + " heading");
  assert.ok(h.lengthMi > 1 && h.lengthMi < 300, id + " length");
  assert.ok(h.widthYd >= 200 && h.widthYd <= 5000, id + " width");
  assert.ok(h.mph >= 5 && h.mph <= 70, id + " mph");
  assert.ok(h.minutes > 0, id + " minutes");
  assert.ok(Number.isInteger(h.deaths) && h.deaths > 0 && Number.isInteger(h.injuries) && h.injuries > 0, id + " casualties");
  // Route: touchdown first, at least touchdown and lift-off, valid points, heading matches it.
  assert.ok(Array.isArray(h.route) && h.route.length >= 3, id + " route");
  h.route.forEach((p) => assert.ok(p.length === 2 && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180, id + " point"));
  assert.deepStrictEqual(h.route[0], [h.lat, h.lon], id + " touchdown");
  const b = brg(h.route[0], h.route[h.route.length - 1]);
  assert.ok(Math.abs(((b - h.heading + 540) % 360) - 180) <= 1, id + " heading " + b);
  // Drawn route length within reason of the recorded path.
  let km = 0;
  for (let i = 1; i < h.route.length; i += 1) km += distKm(h.route[i - 1], h.route[i]);
  const ratio = km / (h.lengthMi * 1.609344);
  assert.ok(ratio > 0.55 && ratio < 1.35, id + " route length ratio " + ratio.toFixed(2));
  // Plain text cards: no links, "Global" not "World".
  const all = JSON.stringify(h);
  assert.ok(!/https?:|<a\s|www\./i.test(all), id + " no links");
  assert.ok(!/\bWorld\b/.test(all), id + " says World");
});
// Spot checks on well documented tornadoes.
const by = Object.fromEntries(H.map((h) => [h.id, h]));
assert.strictEqual(by["tristate-1925"].deaths, 695);
assert.strictEqual(by["joplin-2011"].deaths, 158);
assert.strictEqual(by["moore-1999"].ef, 5);
assert.strictEqual(by["elreno-2013"].widthYd, 4576);
assert.strictEqual(by["elreno-2013"].ef, 3);
assert.ok(by["jarrell-1997"].heading > 180 && by["jarrell-1997"].heading < 260, "Jarrell moved southwest");
assert.ok(by["tristate-1925"].heading > 45 && by["tristate-1925"].heading < 90, "Tri-State moved east-northeast");

// Wiring in the simulator.
assert.ok(tn.includes('prefix: "tn-hist", host: $("tn-histpick"), placeholder: "Historical tornadoes"'));
assert.ok(tn.includes('<div class="tn-hist" id="tn-hist" hidden aria-live="polite"></div>'));
assert.ok(tn.includes("Historical Event Info"));
assert.ok(tn.includes('[{ id: "custom", name: "Custom"'), "Custom first");
assert.ok(/function applyHist\(id\) \{[\s\S]*?st\.pathDone = true;\s*drawAim\(\);\s*runAtAim\(\);/.test(tn), "preset runs its real track");
assert.ok(/function leaveHist\(\)/.test(tn));
assert.ok((tn.match(/leaveHist\(\);/g) || []).length >= 7, "custom mode on manual changes");
assert.ok(tn.includes("history: { list: histList, apply: applyHist"));
// Tornado math untouched.
assert.ok(tn.includes("function widthM(ef, pct) { var r = efRow(ef); return (r ? r.width_m : 300) * ((pct == null ? st.widthPct : pct) / 100); }"));
assert.ok(tn.includes("function lengthKm(o) { return (o.minutes / 60) * o.mph * MI_KM; }"));
assert.ok(tn.includes("function durationMs(run) { return clamp(run.minutes * 400, 6000, 45000); }"));
assert.ok(tn.includes('var FUNNEL_SHEET = "/images/tornado-funnel.webp?v=20261211tn2";'));
// Styling.
assert.ok(css.includes(".tn-hud .tn-hist {") && css.includes("#12b76a"));
// Load order and cache busting.
const V = "20261211th1";
const iH = html.search(/<script src="\/tornado-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iT = html.search(/<script src="\/tornado-sim\.js\?v=[0-9a-z]+"><\/script>/);
assert.ok(iH > 0 && iT > iH, "history loads before the simulator");
assert.ok(html.includes('/tornado-sim.css?v=' + V));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache name");
assert.ok(hist.startsWith("/* Global Status"));
console.log("tornado history checks passed (" + H.length + " presets)");
