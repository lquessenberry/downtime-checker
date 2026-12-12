/* Node checks for Will's animated fireball / mushroom cloud in the Nuke Simulator, plus the
   Dam Break breach-hide and Asteroid preload tweaks that shipped with it (PR 7 of 10).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/nuke-blast-fx.js"));
const B = global.GsaNukeBlast;
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const fx = read("nuke-blast-fx.js");
const er = read("effects-radius.js");
const db = read("dambreak-sim.js");
const as = read("asteroid-sim.js");
const html = read("index.html");
const sw = read("sw.js");

// Size follows the yield (cube root, real-world meters): 15 kt < 1 Mt < 50 Mt.
const w15 = B.widthM(15), w1m = B.widthM(1000), w50m = B.widthM(50000);
assert.ok(Math.abs(w15 - 1400 * Math.cbrt(15)) < 1e-6);
assert.ok(w15 > 3300 && w15 < 3600, "15 kt width " + w15);
assert.ok(w1m > 13500 && w1m < 14500, "1 Mt width " + w1m);
assert.ok(w50m > 50000 && w50m < 53000, "50 Mt width " + w50m);
assert.ok(w15 < w1m && w1m < w50m);
assert.ok(Math.abs(w50m / w15 - Math.cbrt(50000 / 15)) < 1e-9);
assert.ok(B.heightM(15) < B.widthM(15));

// One shared data URL per frame, 1 km base with scale, hidden far out, preload hook.
assert.ok(fx.includes('var SHEET = "/images/nuke-blast.webp?v=20261211nk2"'));
assert.ok(fx.includes('urls.push(c.toDataURL("image/png"))'));
assert.ok(fx.includes("height: 1000") && fx.includes("b.scale = "));
assert.ok(fx.includes("FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000"));
assert.ok(fx.includes("Math.max(FX_HIDE_0, worldW * 30)"));
assert.strictEqual(typeof B.preload, "function");
assert.strictEqual(typeof B.setHidden, "function");

// Effects-radius: sprite first, puff cloud as fallback, preload on open, Close hides it, Reset replays it.
const sc = er.indexOf("function startCloud(job)");
assert.ok(sc > 0 && er.indexOf("root.GsaNukeBlast", sc) < er.indexOf("root.GsaMushroom", sc));
assert.ok(er.includes("var CLOUD_RINGS_MS = 7000;"));
assert.ok(er.includes("root.GsaNukeBlast.preload()"));
assert.ok(/function hideHud\(\)[\s\S]{0,200}blastFxHidden\(true\)/.test(er));
assert.ok(er.includes("rb.cloud.restart()"));
assert.ok(er.includes("try { holder.cloud.fadeOut(); } catch (err) {}"));

// Dam Break: the breach plays once, then fades out; only the wave keeps going.
assert.ok(!db.includes("LOOP"));
assert.ok(db.includes("function breachAlpha(sh, now)"));
assert.ok(db.includes("return clamp(n, 0, sh.N - 1);"));
assert.ok(db.includes("if (alpha <= 0) { b.show = false; px0 = 0; continue; }"));

// Asteroid: both pictures start loading when the panel opens.
assert.ok(/st\.hudClosed = false;\s*\/\/[^\n]*\n\s*loadSheet\(FX\.fall\); loadSheet\(FX\.blast\);\s*bindDrag\(\);/.test(as));

// Cache busting.
assert.ok(html.includes('<script src="/nuke-blast-fx.js?v=20261211nk2"><\/script>\n  <script src="/effects-radius.js?v=20261211nk2"><\/script>'));
assert.ok(/\/asteroid-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/\/dambreak-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/var CACHE = "gs-splash-\d{8}[a-z]{2}\d";/.test(sw));

// Asset exists and is within budget.
const webp = fs.readFileSync(path.join(ROOT, "globalstatus/images/nuke-blast.webp"));
assert.strictEqual(webp.slice(0, 4).toString(), "RIFF");
assert.strictEqual(webp.slice(8, 12).toString(), "WEBP");
assert.ok(webp.length > 250000 && webp.length < 460000, "webp size " + webp.length);

console.log("nuke fx checks passed");
