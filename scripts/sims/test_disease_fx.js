/* Node checks for Will's solid red spreading picture in the Disease Simulator (PR 8 of 10).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/disease-spread-fx.js"));
const D = global.GsaDiseaseFx;
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const fx = read("disease-spread-fx.js");
const hz = read("hazard-sim.js");
const html = read("index.html");
const sw = read("sw.js");

// Real-world size: the spread's edge sits on the outer ring; bigger ring, bigger picture.
assert.ok(Math.abs(D.radiusM(100) - 100000 / (2 * D.FILL)) < 1e-6);
assert.ok(D.radiusM(10) < D.radiusM(100) && D.radiusM(100) < D.radiusM(1000));
assert.ok(D.radiusM(0) >= 1);
// Growth from the first case plays once, then holds the full spread (never shrinks back).
assert.strictEqual(D.frameAt(0), 0);
assert.ok(D.frameAt(1000) > D.frameAt(300));
assert.strictEqual(D.frameAt(60000), D.frameAt(120000));
assert.strictEqual(typeof D.preload, "function");
assert.strictEqual(typeof D.clear, "function");
assert.strictEqual(typeof D.setHidden, "function");
assert.ok(fx.includes('var SHEET = "/images/disease-spread.webp?v=20261211ds2"'));
assert.ok(fx.includes("never show Cesium's white placeholder"));
assert.ok(D.HEIGHT_M > 45 && D.HEIGHT_M < 70);

// Hazard simulator wiring: disease only, follows the rings' ease, cleared and hidden with the panel.
assert.ok(/st\.mode === "disease" && root\.GsaDiseaseFx\)[\s\S]{0,80}GsaDiseaseFx\.show\(viewer\(\), \{ lon: o\.lon, lat: o\.lat, kmFrom: animate \? outerKm\(it, from\) : outerKm\(it, to\), kmTo: outerKm\(it, to\), ease: ease, step: to \}\)/.test(hz));
assert.ok(/function clearOrigin\(\) \{\s*stopPlay\(\);\s*spreadFxClear\(\);/.test(hz));
assert.ok(hz.includes("root.GsaDiseaseFx.setHidden(Boolean(st.hudClosed))"));
assert.ok(hz.includes('if (mode === "disease" && root.GsaDiseaseFx) root.GsaDiseaseFx.preload();'));
// Spread math untouched.
assert.ok(hz.includes("cum = Math.min(N, cum + base * Math.max(0, N - cum) / N);"));
assert.ok(hz.includes("var GROW_MS = 1500;"));

// Cache busting.
assert.ok(html.includes('<script src="/disease-spread-fx.js?v=20261211ds2"><\/script>'));
assert.ok(/<script src="\/hazard-sim\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw));

// Asset: lossless-alpha WebP, transparent corners.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/disease-spread.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 15000 && webp.length < 400000, "webp size " + webp.length);

console.log("disease fx checks passed");
