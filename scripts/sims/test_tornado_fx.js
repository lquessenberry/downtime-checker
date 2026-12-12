/* Node checks for Will's tornado funnel in the Tornado Simulator (PR 10 of 10).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const tn = read("tornado-sim.js");
const html = read("index.html");
const sw = read("sw.js");

// Load the simulator with just enough of a browser to read its funnel helpers.
global.window = global;
// Any element: every property is another stub and every call returns one (the panel is never used here).
const stub = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === "forEach" ? () => {} : stub()),
  set: () => true, apply: () => stub()
});
global.document = { readyState: "loading", body: stub(), createElement: () => stub(), getElementById: () => null,
  querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
global.matchMedia = () => ({ matches: false });
require(path.join(ROOT, "globalstatus/tornado-sim.js"));
const F = global.GsaTornadoSim.funnel;
assert.ok(F, "funnel helpers");
assert.strictEqual(F.frames, 37);
assert.ok(F.FOOT > 0.9 && F.FOOT <= 1);
assert.ok(/^\/images\/tornado-funnel\.webp\?v=2026\d{4}[a-z0-9]+$/.test(F.SHEET));

// Height: a sensible minimum for EF0, taller for stronger and wider tornadoes, capped.
const W = [46, 137, 274, 549, 892, 1650];
const H = W.map((w, ef) => F.heightM(ef, w));
assert.ok(H[0] >= 600, "EF0 visible " + H[0]);
for (let k = 1; k < 6; k += 1) assert.ok(H[k] > H[k - 1], "grows with EF " + H);
assert.ok(H[5] >= 2000 && H[5] <= 3000, "EF5 towers " + H[5]);
assert.ok(F.heightM(3, 549 * 3) > F.heightM(3, 549), "wider path, taller funnel");
assert.ok(F.heightM(5, 1e9) <= 3000);

// Frames loop through every frame.
assert.strictEqual(F.frameAt(0), 0);
const seen = new Set();
for (let ms = 0; ms < 20000; ms += 50) { const f = F.frameAt(ms); assert.ok(f >= 0 && f < 37); seen.add(f); }
assert.strictEqual(seen.size, 37);

// Zoom: the pixel floor never grows with distance and falls like the map (1/height) past the taper.
let prev = Infinity;
for (let h = 1000; h <= 3000000; h *= 1.25) { const p = F.minPx(h); assert.ok(p <= prev + 1e-9, "floor " + h); prev = p; }
assert.ok(Math.abs(F.minPx(40000) * 40000 - F.minPx(400000) * 400000) < 1e-6, "floor shrinks with the map");
assert.strictEqual(F.minPx(2500000), 0);

// Rendering: 1 km billboard + Cesium scale, one shared data URL per frame, anchored at its base.
assert.ok(tn.includes('urls.push(c.toDataURL("image/png"));'));
assert.ok(tn.includes("width: 1000 * FSH.FW / FSH.FH, height: 1000,"));
assert.ok(tn.includes("b.scale = drawH / 1000 * fade;"));
assert.ok(tn.includes("verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, 0),"));
assert.ok(!tn.includes("function bakeFrames("), "old procedural funnel removed");
// Preloaded on open; cleared with the run.
assert.ok(/st\.hudClosed = false;\s*\/\/[^\n]*\n\s*preloadFunnel\(\);/.test(tn));
assert.ok(tn.includes("function clearRunEnts() { removeEnts(st.runEnts); removeEnts(st.cloudEnts); st.marker = null; st.drawChunks = []; fxClear();"));

// Tornado math untouched.
assert.ok(tn.includes("function widthM(ef, pct) { var r = efRow(ef); return (r ? r.width_m : 300) * ((pct == null ? st.widthPct : pct) / 100); }"));
assert.ok(tn.includes("function lengthKm(o) { return (o.minutes / 60) * o.mph * MI_KM; }"));
assert.ok(tn.includes("function durationMs(run) { return clamp(run.minutes * 400, 6000, 45000); }"));

// Cache busting.
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
const TV = "20261211tn2"; // the funnel picture's own version; the sw cache name moves on with later pictures
const JV = "20261211th1"; // tornado-sim.js, bumped for the historical tornado presets
assert.ok(/<script src="\/tornado-sim\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/.test(html));
assert.ok(F.SHEET.endsWith("?v=" + TV));

// Asset: sprite sheet WebP with alpha, within budget.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/tornado-funnel.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 150000 && webp.length < 500000, "webp size " + webp.length);

console.log("tornado fx checks passed");
