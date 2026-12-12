/* Node checks for Will's billowing yellow-green cloud in the Chemical & Biological Simulator (PR 9 of 10).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/chembio-cloud-fx.js"));
const F = global.GsaChemBioFx;
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const fx = read("chembio-cloud-fx.js");
const hz = read("hazard-sim.js");
const html = read("index.html");
const sw = read("sw.js");

// Real-world size follows the release's outer ring; bigger ring, bigger cloud.
assert.strictEqual(F.widthM(10), 20000);
assert.ok(F.widthM(1) < F.widthM(10) && F.widthM(10) < F.widthM(100));
assert.ok(F.widthM(0) >= 50);
assert.ok(F.heightM(10) > 0 && F.heightM(10) < F.widthM(10));
// Billows up once, then rocks over the full cloud frames (never back to the small start).
assert.strictEqual(F.frameAt(0), 0);
assert.ok(F.frameAt(3000) > F.frameAt(1000));
for (let ms = 5000; ms < 60000; ms += 333) assert.ok(F.frameAt(ms) >= 26 && F.frameAt(ms) <= 36, "hold " + ms);
["preload", "clear", "setHidden", "show", "state"].forEach((k) => assert.strictEqual(typeof F[k], "function"));
// Zoom: 1 km billboard + Cesium scale, one shared data URL per frame.
assert.ok(fx.includes("sizeInMeters: true"));
assert.ok(fx.includes("width: 1000 * SH.FW / SH.FH, height: 1000"));
assert.ok(fx.includes("b.scale = (mpp > 0 ? px * mpp : worldH) / 1000;"));
assert.ok(fx.includes('urls.push(c.toDataURL("image/png"));'));
assert.ok(/var SHEET = "\/images\/chembio-cloud\.webp\?v=2026\d{4}[a-z0-9]+"/.test(fx));

// Hazard simulator wiring: chembio only, cleared, hidden with the panel, preloaded on open.
assert.ok(/st\.mode === "chembio" && root\.GsaChemBioFx\)[\s\S]{0,80}GsaChemBioFx\.show\(viewer\(\), \{ lon: o\.lon, lat: o\.lat/.test(hz));
assert.ok(hz.includes("} else cloudFxClear();"));
assert.ok(/function clearOrigin\(\) \{\s*stopPlay\(\);\s*spreadFxClear\(\);\s*cloudFxClear\(\);/.test(hz));
assert.ok(hz.includes("root.GsaChemBioFx.setHidden(Boolean(st.hudClosed))"));
assert.ok(hz.includes('if (mode === "chembio" && root.GsaChemBioFx) root.GsaChemBioFx.preload();'));
// Disease picture still wired.
assert.ok(hz.includes('if (mode === "disease" && root.GsaDiseaseFx) root.GsaDiseaseFx.preload();'));
assert.ok(hz.includes("root.GsaDiseaseFx.setHidden(Boolean(st.hudClosed))"));
// Chem/bio math untouched.
assert.ok(hz.includes('chemical: { label: "chemical release", shares: [0.06, 0.015, 0.0015] },'));
assert.ok(hz.includes('release: { label: "biological release", shares: [0.0002, 0.00005, 0.00001] },'));

// Cache busting.
assert.ok(/<script src="\/chembio-cloud-fx\.js\?v=(2026\d{4}[a-z0-9]+)"><\/script>\n  <script src="\/hazard-sim\.js\?v=\1"><\/script>/.test(html));
const m = /var CACHE = "gs-splash-(2026\d{4}[a-z0-9]+)";/.exec(sw);
assert.ok(m, "sw cache");
// Later PRs bump the cache name; the cloud files keep their own version.
assert.ok(/\/chembio-cloud-fx\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));

// Asset: animated sprite sheet WebP with alpha, within budget.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/chembio-cloud.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 150000 && webp.length < 500000, "webp size " + webp.length);

console.log("chembio fx checks passed");
