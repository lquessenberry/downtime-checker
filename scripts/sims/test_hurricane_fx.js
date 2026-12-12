/* Node checks for the Hurricane storm picture, sound, and live counter.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "../..");
const context = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, Math, Number, Object, Array, String, Float64Array, Uint8Array, Int32Array, Float32Array };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(ROOT, "globalstatus/sim-common.js"), "utf8"), context);
vm.runInContext(fs.readFileSync(path.join(ROOT, "globalstatus/flood-grid.js"), "utf8"), context);
const src = fs.readFileSync(path.join(ROOT, "globalstatus/hurricane-sim.js"), "utf8");
vm.runInContext(src, context);
const M = context.GsaHurricaneModel;
const C = context.GsaSimCommon;

// Surge heights, inland reach and the rise curve stay as they were.
assert.strictEqual(M.CATS.length, 5);
assert.strictEqual(M.CATS[3].loFt, 13);
assert.ok(Math.abs(M.CATS[4].typicalM - 20 * 0.3048) < 1e-12);
assert.ok(Math.abs(M.INLAND_M_PER_KM - 8 / 15) < 1e-12);
assert.ok(Math.abs(M.PEAK_RIGHT_KM - 15 * 1.609344) < 1e-12);
assert.strictEqual(M.L_REF_KM, 48);
assert.strictEqual(M.surgeFraction(0), 1);
assert.ok(Math.abs(M.surgeFraction(-12) - 0.05) < 1e-12);
assert.ok(Math.abs(M.flatReachKm(4) - 7.5) < 1e-12);

// Counts: evacuation lowers deaths, raises displaced, and leaves buildings unchanged.
const classes = [{ id: "a", depthM: 0.4, people: 20000 }, { id: "b", depthM: 1.5, people: 8000 }, { id: "c", depthM: 3.2, people: 2000 }];
const none = M.impacts({ classes: classes, evac: 0, surgeM: 4.7 });
const ordered = M.impacts({ classes: classes, evac: 0.9, surgeM: 4.7 });
assert.ok(none.deathsHi > 0 && ordered.deathsHi < none.deathsHi);
assert.ok(ordered.displacedLo >= none.displacedLo);
assert.strictEqual(ordered.destroyedHi, none.destroyedHi);
assert.strictEqual(ordered.usdHi, none.usdHi);
// Death rate is deaths / people, written as a percent, next to the count.
const r = C.deathRate(none);
assert.ok(Math.abs(r.hi - none.deathsHi / none.people) < 1e-12);
const html = C.counterHtml(none, "ok", { note: "Hour -3.0." });
["People exposed", "Deaths", "Death rate", "Injured", "Displaced", "Buildings destroyed", "Buildings damaged", "Property damage"].forEach(function (k) {
  assert.ok(html.indexOf("<em>" + k + "</em>") >= 0, "counter has " + k);
});
assert.ok(html.indexOf("hz-counter-live") > 0, "live line");

// Wiring: live counter, death rate in Full results, sound chip, picture.
assert.ok(src.indexOf("counterHtml(counts, st.run.popStatus, { note: liveNote(counts) })") > 0, "live counter");
assert.ok(src.indexOf('C.row("Death rate", C.pctRange(counts))') > 0, "death rate row");
assert.ok(src.indexOf('"/sounds/hurricane-storm.mp3?v=20261211hu3"') > 0, "sound path");
assert.ok(/ui\.sound\(\{[^}]*storageKey: "gsa-hurricane-sound"/.test(src), "sound chip wired");
assert.ok(src.indexOf('"/images/hurricane-eye.webp?v=20261211hu3"') > 0 && src.indexOf('"/images/hurricane-winds.webp?v=20261211hu3"') > 0, "sprite sheets");
assert.ok(src.indexOf("BillboardCollection") > 0 && src.indexOf("function fxClear") > 0, "storm picture");
assert.ok(src.indexOf("sizeInMeters: true") > 0 && src.indexOf("scaleByDistance") < 0, "sized in meters, not fixed pixels");
assert.ok(src.indexOf("camera.getPixelSize") > 0 && src.indexOf("preRender.addEventListener") > 0, "resized from the camera");
assert.ok(src.indexOf("minPx * FX_TAPER_M / camH") > 0, "pixel floor falls with distance");
assert.ok((src.match(/fxClear\(\);/g) || []).length >= 3, "picture cleared on clear, close, off");
assert.ok((src.match(/snd\.stop\(\)/g) || []).length >= 4, "sound stopped on reset, clear, close, off");
assert.ok(!/windDamage|wind_damage|windSpeedDamage/i.test(src), "no wind damage formula");

for (const [f, lo, hi] of [["images/hurricane-eye.webp", 150000, 500000], ["images/hurricane-winds.webp", 150000, 500000], ["sounds/hurricane-storm.mp3", 150000, 260000]]) {
  const size = fs.statSync(path.join(ROOT, "globalstatus", f)).size;
  assert.ok(size > lo && size < hi, f + " size " + size);
}
const idx = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
assert.ok(/\/hurricane-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(idx));
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+"/.test(sw));
console.log("hurricane fx checks passed");
