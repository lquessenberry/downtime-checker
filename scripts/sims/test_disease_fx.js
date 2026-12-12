/* Node checks for Will's animated grid-spread picture in the Disease Simulator (PR 11 of GS-145).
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

// Real-world size: the picture's half-width follows the outer ring; bigger ring, bigger picture.
assert.ok(Math.abs(D.radiusM(100) - 100000 * D.FILL) < 1e-6);
assert.ok(D.radiusM(10) < D.radiusM(100) && D.radiusM(100) < D.radiusM(1000));
assert.ok(D.radiusM(0) >= 1);
// Never stretched: the ellipse keeps the GIF frame's shape (wider than tall, major axis >= minor).
assert.ok(D.minorM(100) < D.radiusM(100) && D.minorM(100) > 0.5 * D.radiusM(100));
assert.ok(Math.abs(D.minorM(100) / D.radiusM(100) - 458 / 615) < 0.01);
// The GIF frame follows the simulator's day: day 1 is the first frame (the first case alone at the
// centre), the last day is the last frame (spread across the whole grid), and it never runs backwards.
assert.strictEqual(D.FRAMES(), 26);
assert.strictEqual(D.frameFor(0, 30), 0);
assert.strictEqual(D.frameFor(29, 30), 25);
assert.strictEqual(D.frameFor(0, 0), 0);
let prev = -1;
for (let s = 0; s <= 29; s += 0.5) { const f = D.frameFor(s, 30); assert.ok(f >= prev && f >= 0 && f <= 25); prev = f; }
assert.ok(D.frameFor(15, 30) > 8 && D.frameFor(15, 30) < 17);
assert.strictEqual(D.frameFor(99, 30), 25);
assert.strictEqual(typeof D.preload, "function");
assert.strictEqual(typeof D.clear, "function");
assert.strictEqual(typeof D.setHidden, "function");
assert.ok(fx.includes('var SHEET = "/images/disease-spread.webp?v=20261211ds3"'));
assert.ok(fx.includes("never show Cesium's white placeholder"));
assert.ok(fx.includes("N: 26"));
assert.ok(D.HEIGHT_M > 45 && D.HEIGHT_M < 70);
assert.ok(!/solid red/i.test(fx), "the old solid red blob wording is gone");

// Hazard simulator wiring: disease only, follows the rings' ease, cleared and hidden with the panel.
assert.ok(/st\.mode === "disease" && root\.GsaDiseaseFx\)[\s\S]{0,80}GsaDiseaseFx\.show\(viewer\(\), \{ lon: o\.lon, lat: o\.lat, kmFrom: animate \? outerKm\(it, from\) : outerKm\(it, to\), kmTo: outerKm\(it, to\), ease: ease, step: to \}\)/.test(hz));
assert.ok(/function clearOrigin\(\) \{\s*stopPlay\(\);\s*spreadFxClear\(\);/.test(hz));
assert.ok(hz.includes("root.GsaDiseaseFx.setHidden(Boolean(st.hudClosed))"));
assert.ok(hz.includes('if (mode === "disease" && root.GsaDiseaseFx) root.GsaDiseaseFx.preload();'));
// Spread math untouched.
assert.ok(hz.includes("cum = Math.min(N, cum + base * Math.max(0, N - cum) / N);"));
assert.ok(hz.includes("var GROW_MS = 1500;"));

// Cache busting.
assert.ok(html.includes('<script src="/disease-spread-fx.js?v=20261211ds3"><\/script>'));
assert.ok(/<script src="\/hazard-sim\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache name");

// Asset: lossless-alpha WebP sprite sheet, one row of 26 frames, transparent (no white box).
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/disease-spread.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.strictEqual(webp.slice(12, 16).toString(), "VP8L", "lossless WebP");
assert.ok(webp.length > 100000 && webp.length < 1200000, "webp size " + webp.length);
// VP8L header: 14-bit width-1 and height-1 after the 0x2f signature, alpha flag in the next bit.
assert.strictEqual(webp[20], 0x2f);
const bits = webp.readUInt32LE(21);
const w = (bits & 0x3fff) + 1, h = ((bits >>> 14) & 0x3fff) + 1, hasAlpha = (bits >>> 28) & 1;
assert.strictEqual(hasAlpha, 1, "has an alpha channel");
assert.strictEqual(h, 458);
assert.strictEqual(w, 26 * 615, "26 frames of 615 px");
assert.ok(w <= 16383);

console.log("disease fx checks passed");
