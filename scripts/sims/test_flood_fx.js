/* Node checks for the Flood sudden-flood picture, rushing-water sound, and live counter.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/sim-common.js"));
require(path.join(ROOT, "globalstatus/flood-grid.js"));
require(path.join(ROOT, "globalstatus/flood-sim.js"));
const M = global.GsaFloodSim.model;
const C = global.GsaSimCommon;
const src = fs.readFileSync(path.join(ROOT, "globalstatus/flood-sim.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");

// Water math and counts unchanged.
assert.strictEqual(M.H_RISE, 3);
assert.strictEqual(M.H1, 6);
assert.strictEqual(M.Y_FULL, 2100);
assert.strictEqual(M.waterFraction("sudden", 0.5), 1);
assert.ok(Math.abs(M.waterFraction("slow", 0) - 0) < 1e-12);
const classes = [{ id: "shallow", depthM: 0.4, people: 20000 }, { id: "deep", depthM: 2.5, people: 5000 }];
const slow = M.impacts({ classes: classes, evac: 0, levelM: 1, mode: "slow", rise: "slow" });
assert.strictEqual(slow.deathsLo, 0);
assert.strictEqual(slow.deathsHi, 0);
const sudden = M.impacts({ classes: classes, evac: 0, levelM: 3, mode: "sudden", rise: "fast" });
assert.ok(sudden.deathsHi > 0);
// Death rate is shown next to the deaths in the counter and the Full results.
assert.ok(/%/.test(C.pctRange(sudden)));
assert.ok(src.includes('C.row("Death rate", C.pctRange(counts))'));
assert.ok(src.includes("{ note: liveNote(live) }"));

// Picture: sudden flood only, one shared data URL per frame, 1 km base with scale, hidden far out.
assert.ok(src.includes('"/images/flood-water.webp?v=20261211fl2"'));
assert.ok(/st\.mode === "sudden" && !FX\.hidden/.test(src));
assert.ok(src.includes('urls.push(c.toDataURL("image/png"))'));
assert.ok(src.includes("height: 1000") && src.includes("b.scale = "));
assert.ok(src.includes("FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000"));
assert.ok(src.includes('if (st.mode === "sudden") fxSpots(depth); else FX.spots = [];'));

// Sound: sudden flood playback only, shared Sound on/off chip.
assert.ok(src.includes('"/sounds/flood-rush.mp3?v=20261211fl2"'));
assert.ok(src.includes('st.playing && st.mode === "sudden" && !FX.hidden'));
assert.ok(src.includes('storageKey: "gsa-flood-sound"'));

// Cache busting.
assert.ok(/\/flood-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+"/.test(sw));

// Assets exist and are within budget.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/flood-water.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 150000 && webp.length < 460000, "webp size " + webp.length);
const mp3 = fs.statSync(path.join(ROOT, "globalstatus/sounds/flood-rush.mp3")).size;
assert.ok(mp3 > 100000 && mp3 < 260000, "mp3 size " + mp3);

console.log("flood fx checks passed");
