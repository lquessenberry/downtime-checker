/* Node checks for the Asteroid falling-rock and impact pictures, sound, and live counter.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/sim-common.js"));
require(path.join(ROOT, "globalstatus/asteroid-sim.js"));
const M = global.GsaAsteroidSim.model;
const C = global.GsaSimCommon;
const src = fs.readFileSync(path.join(ROOT, "globalstatus/asteroid-sim.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");

// Impact, ring and casualty math unchanged.
assert.deepStrictEqual(M.rates, { deathsLoInside20: 1, deathsLoShare5: 0.25, deathsHiShare1: 0.05, injuredLo1: 0.1, injuredHi1: 0.4, injuredLoGlass: 0.01, injuredHiGlass: 0.08, injuredLoWide: 0.0004, injuredHiWide: 0.0025 });
const hit = M.impact({ diameterM: 140, density: 3000, speedKms: 20, angleDeg: 45 });
const e = 0.5 * (Math.PI / 6 * 3000 * Math.pow(140, 3)) * 20000 * 20000;
assert.ok(Math.abs(hit.energyJ - e) < 1);
const rg = M.rings(hit);
assert.ok(Math.abs(rg.psi5.slantKm - M.blastKm(hit.energyKt, 5, hit.mode === "airburst")) < 1e-9);
assert.ok(Math.abs(M.shownKm(10, 10) - 3.4) < 1e-9);
const counts = M.toll({ psi20: 1000, psi5: 5000, psi1: 20000, glass: 50000 }, {}, false);
assert.strictEqual(counts.deathsLo, 1000 + 4000 * 0.25);

// Death rate in the visible counter and the Full results.
assert.ok(/%/.test(C.pctRange(counts)));
assert.ok(C.counterHtml(counts, "ok", { note: "x" }).includes("Death rate"));
assert.ok(src.includes('C.row("Death rate", C.pctRange(counts))'));
assert.ok(src.includes("{ note: liveNote() }"));
assert.ok(src.includes("Entering the atmosphere"));

// Pictures: falling rock on the approach line, then the blast held at ground zero for the whole run.
assert.ok(src.includes('"/images/asteroid-fall.webp?v=20261211ai2"'));
assert.ok(src.includes('"/images/asteroid-impact.webp?v=20261211ai2"'));
assert.ok(fs.statSync(path.join(ROOT, "globalstatus/images/asteroid-fall.webp")).size < 450000);
assert.ok(fs.statSync(path.join(ROOT, "globalstatus/images/asteroid-impact.webp")).size < 450000);
assert.ok(src.includes('urls.push(c.toDataURL("image/png"))'));
assert.ok(src.includes("height: 1000") && src.includes("b.scale = "));
assert.ok(src.includes("FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000"));
assert.ok(src.includes("function fallAt(run, u)") && src.includes("function blastFrame(sh, sec, now)"));
assert.ok(!src.includes("IMPACT_SHOW_SEC"), "the blast picture no longer fades out after a few seconds");
assert.ok(/FX\.hidden = true;\s*fxClear\(\);/.test(src));

// Sound: shared Sound on/off chip, same saved setting, playback only.
assert.ok(src.includes('"/sounds/asteroid-impact.mp3?v=20261209ai1"'));
assert.ok(src.includes('SOUND_KEY = "gsa-asteroid-sound"') && src.includes("ui.sound({"));
assert.ok(src.includes("st.playing && !FX.hidden"));

// Cache busting.
assert.ok(/\/asteroid-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/\/asteroid-sim\.css\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+"/.test(sw));
console.log("asteroid fx checks passed");
