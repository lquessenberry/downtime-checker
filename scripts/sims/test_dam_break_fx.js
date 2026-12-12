/* Node checks for the Dam Break breach picture, wave picture, sound, and live counter.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/sim-common.js"));
require(path.join(ROOT, "globalstatus/flood-grid.js"));
require(path.join(ROOT, "globalstatus/dambreak-sim.js"));
const M = global.GsaDamBreakSim.model;
const C = global.GsaSimCommon;
const src = fs.readFileSync(path.join(ROOT, "globalstatus/dambreak-sim.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");

// Breach, path, depth, arrival and casualty math unchanged.
assert.strictEqual(M.STUDY_KM, 50);
assert.strictEqual(M.N_MANN, 0.06);
assert.deepStrictEqual(M.GRAHAM.medium.none, { lo: 0.03, hi: 0.35, likely: 0.15 });
assert.deepStrictEqual(M.GRAHAM.low.h2, { lo: 0, hi: 0.0006, likely: 0.00025 });
const open = M.opening(100e6, 50, "overtop");
assert.ok(Math.abs(open.Qp - 0.607 * Math.pow(100e6, 0.295) * Math.pow(50, 1.24)) < 1e-6);
assert.strictEqual(open.k0, 1.4);
// A warning changes deaths only.
const cols = 30, rows = 9, heights = new Float64Array(cols * rows), people = new Float64Array(cols * rows);
for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
  heights[r * cols + c] = 300 - c * 6 + Math.abs(r - 4) * 25; people[r * cols + c] = 200;
}
const rt = M.route(heights, cols, rows, 4 * cols, open, 1);
assert.ok(rt.path.length > 5 && rt.tend > 0);
const none = M.impactsCells(rt, people, Infinity, "none");
const h2 = M.impactsCells(rt, people, Infinity, "h2");
assert.ok(none.deathsHi > h2.deathsHi);
assert.strictEqual(none.destroyedHi, h2.destroyedHi);
// Death rate is shown next to the deaths in the counter and the Full results.
assert.ok(/%/.test(C.pctRange(none)));
assert.ok(C.counterHtml(none, "ok", { note: "x" }).includes("Death rate"));
assert.ok(src.includes('C.row("Death rate", C.pctRange(counts))'));
assert.ok(src.includes("{ note: liveNote(live) }"));
assert.ok(src.includes("Wave front ") && src.includes(" after the breach. "));

// Pictures: breach at the dam, wave on the front, one shared data URL per frame, 1 km base with scale, hidden far out.
assert.ok(src.includes('"/images/dam-breach.webp?v=20261211db2"'));
assert.ok(src.includes('"/images/dam-wave.webp?v=20261211db2"'));
assert.ok(src.includes('urls.push(c.toDataURL("image/png"))'));
assert.ok(src.includes("height: 1000") && src.includes("b.scale = "));
assert.ok(src.includes("FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000"));
assert.ok(src.includes("function waveFront()"));
assert.ok(/FX\.hidden = true;\s*fxClear\(\);/.test(src));

// Sound: playback only, shared Sound on/off chip.
assert.ok(src.includes('"/sounds/dam-break.mp3?v=20261211db2"'));
assert.ok(src.includes("st.playing && !FX.hidden"));
assert.ok(src.includes('storageKey: "gsa-dambreak-sound"'));

// Cache busting.
assert.ok(/\/dambreak-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+"/.test(sw));

// Assets exist and are within budget.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/dam-breach.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 150000 && webp.length < 460000, "webp size " + webp.length);
const wave = fs.readFileSync(path.join(ROOT, "globalstatus/images/dam-wave.webp"));
assert.strictEqual(wave.slice(8, 12).toString(), "WEBP");
assert.ok(wave.length > 100000 && wave.length < 400000, "wave webp size " + wave.length);
const mp3 = fs.statSync(path.join(ROOT, "globalstatus/sounds/dam-break.mp3")).size;
assert.ok(mp3 > 100000 && mp3 < 260000, "mp3 size " + mp3);

console.log("dam break fx checks passed");
