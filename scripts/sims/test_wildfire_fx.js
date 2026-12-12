/* Node checks for the Wildfire fire and smoke picture, sound, and live counter.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "../..");
const context = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, Math, Number, Object, Array, String };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(ROOT, "globalstatus/sim-common.js"), "utf8"), context);
const src = fs.readFileSync(path.join(ROOT, "globalstatus/wildfire-sim.js"), "utf8");
vm.runInContext(src, context);
const M = context.GsaWildfireModel;
const C = context.GsaSimCommon;

// Model shares and spread stay as they were.
assert.strictEqual(M.rates.chaparral.deathsHi, 0.003);
assert.strictEqual(M.rates.grass.deathsLikely, 0.00005);
assert.strictEqual(M.build.chaparral.destHi, 0.45);
assert.strictEqual(M.lengthToBreadth(5), 3.5);
const r = M.spread({ fuel: "grass", windMph: 5, moisture: "moderate", slope: "flat" });
assert.ok(r.chainsPerHour > 74 && r.chainsPerHour < 88);

// Death rate is the share already used (deaths / people), written as a percent.
const t = M.toll(100000, { fuel: "chaparral", windMph: 10, warned: false });
const rate = C.deathRate(t);
assert.ok(Math.abs(rate.lo - 0.0001 * M.windFactor(10)) < 1e-12 && Math.abs(rate.hi - 0.003 * M.windFactor(10)) < 1e-12);
const html = C.counterHtml(t, "ok", { note: "Hour 1.0 of 12." });
["People exposed", "Deaths", "Death rate", "Injured", "Displaced", "Buildings destroyed", "Buildings damaged", "Property damage"].forEach(function (k) {
  assert.ok(html.indexOf("<em>" + k + "</em>") >= 0, "counter has " + k);
});
// Counts grow with the outline as the playhead moves.
const samples = [{ frac: 0.2, people: 100 }, { frac: 1, people: 5000 }];
assert.ok(M.peopleAt(samples, 0.1) < M.peopleAt(samples, 0.5) && M.peopleAt(samples, 0.5) < M.peopleAt(samples, 1));

// Wiring: live counter, death rate in Full results, sound chip, picture.
assert.ok(src.indexOf("counterHtml(liveCounts(), st.run.popStatus, { note: liveNote() })") > 0, "live counter");
assert.ok(src.indexOf('C.row("Death rate", C.pctRange(counts))') > 0, "death rate row");
assert.ok(src.indexOf('"/sounds/wildfire-burn.mp3?v=20261211wi2"') > 0, "sound path");
assert.ok(/ui\.sound\(\{[^}]*storageKey: "gsa-wildfire-sound"/.test(src), "sound chip wired");
assert.ok(src.indexOf("BillboardCollection") > 0 && src.indexOf("function fxClear") > 0, "fire picture");
assert.ok(src.indexOf("sizeInMeters: true") > 0 && src.indexOf("scaleByDistance") < 0, "sized in meters, not fixed pixels");
assert.ok(src.indexOf("camera.getPixelSize") > 0 && src.indexOf("preRender.addEventListener") > 0, "resized from the camera");
assert.ok((src.match(/fxClear\(\);/g) || []).length >= 3, "picture cleared on clear, close, off");
assert.ok((src.match(/snd\.stop\(\)/g) || []).length >= 4, "sound stopped on reset, clear, close, off");
assert.ok(!/spotting\s*[:=]|crownFire|firefight/i.test(src.replace(/\/\*[\s\S]*?\*\//, "")), "no new fire behaviour");

assert.ok(src.indexOf('"/images/wildfire-flames.webp?v=20261211wi2"') > 0, "flame sprite sheet");
const sheet = fs.statSync(path.join(ROOT, "globalstatus/images/wildfire-flames.webp"));
assert.ok(sheet.size > 100000 && sheet.size < 600000, "flame sheet size " + sheet.size);
const mp3 = fs.statSync(path.join(ROOT, "globalstatus/sounds/wildfire-burn.mp3"));
assert.ok(mp3.size > 150000 && mp3.size < 250000, "mp3 size " + mp3.size);
const idx = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
assert.ok(/\/wildfire-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(idx) && /\/volcano-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(idx));
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache name");
console.log("wildfire fx checks passed");
