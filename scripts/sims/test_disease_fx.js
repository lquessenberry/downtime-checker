/* Node checks: the Disease Simulator shows only its original rings again (no blue-dot grid picture).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const hz = read("hazard-sim.js");
const html = read("index.html");
const sw = read("sw.js");

// The grid-spread picture (blue starburst dots and colored grid boxes) is gone.
assert.ok(!fs.existsSync(path.join(ROOT, "globalstatus/disease-spread-fx.js")), "disease-spread-fx.js removed");
assert.ok(!fs.existsSync(path.join(ROOT, "globalstatus/images/disease-spread.webp")), "disease-spread.webp removed");
assert.ok(!html.includes("disease-spread-fx.js"), "index.html no longer loads the spread picture");
assert.ok(!/GsaDiseaseFx/.test(hz), "hazard-sim.js no longer draws the spread picture");
assert.ok(!hz.includes('st.mode === "disease" && root.GsaDiseaseFx'));

// The original rings are still drawn: land mask fills, zone ellipses and ring edges.
assert.ok(hz.includes("function addLandMask("), "land mask rings");
assert.ok(hz.includes("function maskCanvas("), "land mask picture");
assert.ok(/ellipse: \{\s*semiMajorAxis: radius/.test(hz), "zone ellipses");
assert.ok(hz.includes('name: zoneLabel(it, z, to) + " edge"'), "ring edges");
// Spread math untouched.
assert.ok(hz.includes("cum = Math.min(N, cum + base * Math.max(0, N - cum) / N);"));
assert.ok(hz.includes("var GROW_MS = 1500;"));
// Chemical and biological cloud untouched.
assert.ok(hz.includes('if (mode === "chembio" && root.GsaChemBioFx) root.GsaChemBioFx.preload();'));
assert.ok(hz.includes("root.GsaChemBioFx.setHidden(liftFx)"));
// Historical pandemics script still loaded.
assert.ok(/<script src="\/disease-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/.test(html));

// Cache busting.
assert.ok(html.includes('<script src="/hazard-sim.js?v=20261214zz13"></script>'));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache name");

console.log("disease rings checks passed");
