/* Node checks for the shared live counter (Death rate) and the Volcano eruption
   picture and sound wiring. No browser. Not part of the site. */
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
const C = context.GsaSimCommon;

// Death rate is deaths over people exposed, shown as a percent range.
assert.strictEqual(C.pctRange({ people: 1000, deathsLo: 15, deathsHi: 42 }), "1.5% – 4.2%");
assert.strictEqual(C.pctRange({ people: 1000, deathsLo: 5, deathsHi: 5 }), "0.50%");
assert.strictEqual(C.pctRange({ people: 0, deathsLo: 0, deathsHi: 0 }), "0%");
assert.strictEqual(C.pctRange({ people: 1e7, deathsLo: 0, deathsHi: 1 }), "0% – <0.001%");
const html = C.counterHtml({ people: 1000, deathsLo: 15, deathsHi: 42, injuredLo: 1, injuredHi: 2 }, "ok", { note: "Hour 2.0 of 12." });
assert.ok(html.indexOf("<em>Death rate</em><strong>1.5% – 4.2%</strong>") > 0, "death rate cell");
assert.ok(html.indexOf("<em>Deaths</em>") < html.indexOf("<em>Death rate</em>"), "rate sits next to deaths");
assert.ok(html.indexOf('class="hz-counter-live">Hour 2.0 of 12.') > 0, "live note");
const err = C.counterHtml({}, "error", { note: "x" });
assert.ok(err.indexOf("data-sim-retry") > 0 && err.indexOf("hz-counter-live") < 0, "error keeps retry, drops note");
assert.ok(err.indexOf("<em>Death rate</em><strong>Unavailable</strong>") > 0);
assert.strictEqual(typeof C.sound, "function");
assert.strictEqual(typeof C.stopSounds, "function");

// Volcano: same model numbers, plus picture and sound wiring.
const vsrc = fs.readFileSync(path.join(ROOT, "globalstatus/volcano-sim.js"), "utf8");
vm.runInContext(vsrc, context);
const M = context.GsaVolcanoModel;
assert.strictEqual(M.rates.cm10.deathsHi, 0.001);
assert.strictEqual(M.build.pdc.destHi, 0.9);
assert.ok(vsrc.indexOf('"/sounds/volcano-eruption.mp3?v=20261211vo2"') > 0, "sound path");
assert.ok(/ui\.sound\(\{[^}]*storageKey: "gsa-volcano-sound"/.test(vsrc), "sound chip wired");
assert.ok(vsrc.indexOf("BillboardCollection") > 0 && vsrc.indexOf("function fxClear") > 0, "eruption picture");
assert.ok((vsrc.match(/fxClear\(\);/g) || []).length >= 3, "picture cleared on clear, close, off");
assert.ok((vsrc.match(/snd\.stop\(\)/g) || []).length >= 4, "sound stopped on reset, clear, close, off");
assert.ok(vsrc.indexOf("counterHtml(liveCounts(), st.run.popStatus, { note: liveNote() })") > 0, "live counter");
// Zoom: the eruption is sized in real-world meters (tornado pattern), not fixed pixels.
assert.ok(vsrc.indexOf("sizeInMeters: true") > 0 && vsrc.indexOf("scaleByDistance") < 0, "eruption sized in meters");
assert.ok(vsrc.indexOf("camera.getPixelSize") > 0 && vsrc.indexOf("preRender.addEventListener") > 0, "eruption resized from the camera");
assert.ok(vsrc.indexOf('"/images/volcano-eruption.webp?v=20261211wi2"') > 0, "eruption sprite sheet");
const sheet = fs.statSync(path.join(ROOT, "globalstatus/images/volcano-eruption.webp"));
assert.ok(sheet.size > 100000 && sheet.size < 600000, "sheet size " + sheet.size);
const mp3 = fs.statSync(path.join(ROOT, "globalstatus/sounds/volcano-eruption.mp3"));
assert.ok(mp3.size > 100000 && mp3.size < 300000, "mp3 size");
const css = fs.readFileSync(path.join(ROOT, "globalstatus/sim-common.css"), "utf8");
assert.ok(css.indexOf(".sim-common-hud.sim-has-count > .hz-counter { order: 1;") >= 0, "counter first after Run");
const idx = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
assert.ok(/\/volcano-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(idx) && /\/sim-common\.js\?v=2026\d{4}[a-z0-9]+"/.test(idx));
console.log("sim readout checks passed");
