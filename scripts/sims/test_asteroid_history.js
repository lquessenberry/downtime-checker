/* Node checks for the historical asteroid and bolide impacts in the Asteroid Simulator (GS-146, PR 5 of 5).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const as = read("asteroid-sim.js");
const hist = read("asteroid-history.js");
const html = read("index.html");
const css = read("asteroid-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(ROOT, "globalstatus/sim-common.js"));
require(path.join(ROOT, "globalstatus/asteroid-history.js"));
require(path.join(ROOT, "globalstatus/asteroid-sim.js"));
const H = global.GsaAsteroidHistory;
const M = global.GsaAsteroidModel;
assert.ok(Array.isArray(H), "history list");
const IDS = ["chicxulub", "vredefort", "sudbury", "popigai", "chesapeake", "ries", "barringer", "tunguska", "sikhotealin", "chelyabinsk"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "impactor", "composition", "speedAngle", "kind", "energy", "crater", "effects"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.site), id + " site");
  const s = h.sim;
  assert.ok(Number.isInteger(s.diameterM) && s.diameterM >= 10 && s.diameterM <= 1000, id + " diameter within slider");
  assert.ok([1500, 3000, 7800].includes(s.density), id + " density");
  assert.ok(Number.isInteger(s.speedKms) && s.speedKms >= 11 && s.speedKms <= 30, id + " speed within slider");
  assert.ok(Number.isInteger(s.angleDeg) && s.angleDeg >= 15 && s.angleDeg <= 90, id + " angle within slider");
  assert.ok(s.heading >= 0 && s.heading < 360, id + " heading");
  assert.deepStrictEqual(M.inputs(s), { diameterM: s.diameterM, density: s.density, speedKms: s.speedKms, angleDeg: s.angleDeg }, id + " settings survive clamping");
  assert.ok(h.realM > 0, id + " real size");
  // Clamped only when the real body is outside the slider.
  if (h.realM > 1000) assert.strictEqual(s.diameterM, 1000, id + " clamped to max");
  else if (h.realM < 10) assert.strictEqual(s.diameterM, 10, id + " clamped to min");
  else assert.ok(Math.abs(s.diameterM - h.realM) / h.realM < 0.15, id + " size near real");
  assert.ok(h.ref === null || (h.ref.km > 0 && text(h.ref.label)), id + " ref");
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
});
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("chicxulub").site, 21.4, -89.5, 0.1), "Chicxulub");
assert.ok(near(by("vredefort").site, -27.0, 27.5, 0.1), "Vredefort");
assert.ok(near(by("sudbury").site, 46.6, -81.18, 0.1), "Sudbury");
assert.ok(near(by("popigai").site, 71.65, 111.18, 0.1), "Popigai");
assert.ok(near(by("chesapeake").site, 37.28, -76.02, 0.1), "Chesapeake");
assert.ok(near(by("ries").site, 48.88, 10.57, 0.05), "Ries");
assert.ok(near(by("barringer").site, 35.028, -111.023, 0.01), "Meteor Crater");
assert.ok(near(by("tunguska").site, 60.9, 101.9, 0.1), "Tunguska");
assert.ok(near(by("sikhotealin").site, 46.16, 134.65, 0.05), "Sikhote-Alin");
assert.ok(near(by("chelyabinsk").site, 54.8, 61.1, 0.3), "Chelyabinsk");
// The model with the historical settings behaves like the real events where the sliders allow it.
const run = (id) => M.impact(by(id).sim);
const che = run("chelyabinsk"), tun = run("tunguska"), bar = run("barringer");
assert.strictEqual(che.mode, "airburst");
assert.ok(che.energyKt > 400 && che.energyKt < 550, "Chelyabinsk energy " + che.energyKt);
assert.ok(che.burstM > 25000 && che.burstM < 40000, "Chelyabinsk burst " + che.burstM);
assert.strictEqual(tun.mode, "airburst");
assert.ok(tun.energyKt > 5000 && tun.energyKt < 16000 && tun.burstM < 12000, "Tunguska");
assert.strictEqual(bar.mode, "surface");
assert.ok(bar.craterM > 900 && bar.craterM < 1800 && bar.energyKt > 5000 && bar.energyKt < 15000, "Meteor Crater");
assert.ok(by("chelyabinsk").effects.includes("1,491") && by("tunguska").crater.includes("2,150"), "tolls and footprint");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(as.includes("root.GsaAsteroidHistory"), "reads the data");
assert.ok(as.includes('prefix: "as-hist"') && as.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(as.indexOf('id="as-drop"') < as.indexOf('id="as-histpick"'), "custom picker on top, historical picker second");
assert.ok(as.includes('id="as-hist"') && as.includes("Historical Event Info"), "info card");
assert.ok(as.includes('{ id: "custom", name: "None"'), "Custom first");
assert.ok(as.includes("HIST_DUP = { chelyabinsk: 1, tunguska: 1, meteor: 1 }"), "no duplicate events in the size presets");
assert.ok((as.match(/leaveHist\(\);/g) || []).length >= 9, "manual edits leave historical mode");
assert.ok(as.includes("history: { list: histList, apply: applyHist"), "API");
const card = as.slice(as.indexOf("historical impacts"), as.indexOf("function groundAt("));
assert.ok(!/world|https?:|href/i.test(card), "no World or links in the card code");
// Math, casualty tables, sound and pictures untouched.
const modelPart = as.slice(0, as.indexOf('if (typeof document === "undefined") return;'));
assert.strictEqual(crypto.createHash("sha256").update(modelPart).digest("hex"), "1bd4d60968321c70c273ebe78a60728a772a89bae8e634f171e6befb0d05aad0", "asteroid model unchanged");
assert.strictEqual(M.presets.length, 5, "model presets kept");
assert.ok(as.includes('"/sounds/asteroid-impact.mp3?v=20261209ai1"'), "sound");
assert.ok(as.includes('"/images/asteroid-fall.webp?v=20261211ai2"') && as.includes('"/images/asteroid-impact.webp?v=20261211ai2"'), "pictures");
assert.ok(css.includes("#as-hud .as-hist") && css.includes("#12b76a") && css.includes("#d7e6ea"), "card styles");

// Cache busting and load order: data file right before the simulator.
const V = "20261211ah1";
const iH = html.search(/<script src="\/asteroid-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/asteroid-sim\.js\?v=[0-9a-z]+"><\/script>/);
const iC = html.indexOf('<script src="/sim-common.js?v=');
assert.ok(iC > 0 && iH > iC && iS > iH, "load order");
assert.ok(/<link rel="stylesheet" href="\/asteroid-sim\.css\?v=2026\d{4}[a-z0-9]+" \/>/.test(html), "css version");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(/1\.128/.test(html), "Cesium 1.128");
console.log("asteroid history checks passed (" + H.length + " impacts)");
