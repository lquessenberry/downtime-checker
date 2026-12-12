/* Node checks for the Asteroid Simulator persistent crater picture. No browser. Not part of the site. */
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
global.window = global;
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "globalstatus/sim-common.js"));
require(path.join(ROOT, "globalstatus/asteroid-sim.js"));
const M = global.GsaAsteroidSim.model;
const src = fs.readFileSync(path.join(ROOT, "globalstatus/asteroid-sim.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "globalstatus/index.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "globalstatus/sw.js"), "utf8");

// The picture: a transparent WebP with a real alpha channel, a sensible size.
const file = path.join(ROOT, "globalstatus/images/asteroid-crater.webp");
assert.ok(fs.existsSync(file), "asteroid-crater.webp exists");
const buf = fs.readFileSync(file);
assert.strictEqual(buf.toString("ascii", 0, 4), "RIFF");
assert.strictEqual(buf.toString("ascii", 8, 12), "WEBP");
assert.strictEqual(buf.toString("ascii", 12, 16), "VP8X", "extended WebP so it can carry alpha");
assert.ok(buf[20] & 0x10, "VP8X alpha flag set");
assert.ok(buf.includes(Buffer.from("ALPH")), "has an ALPH alpha chunk");
const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
assert.ok(w === h && w >= 700 && w <= 900, "about 800 px square, got " + w + "x" + h);
assert.ok(buf.length > 40000 && buf.length < 450000, "reasonable file size, got " + buf.length);

// Wired in, ground-draped, sized from the simulated rim, cleaned up on every exit.
assert.ok(src.includes('"/images/asteroid-crater.webp?v=20261212ac1"'));
assert.ok(src.includes("ImageMaterialProperty") && src.includes("transparent: true"));
assert.ok(src.includes("sizeM / 2 / CRATER_RIM"));
assert.ok(/function craterSizeM\(run\)[\s\S]*?!run\.ocean[\s\S]*?run\.hit\.craterM > 0/.test(src), "airbursts and ocean strikes draw no crater");
assert.ok(/st\.d >= 1/.test(src.slice(src.indexOf("function craterWanted"), src.indexOf("function craterAlpha"))), "only after the rock has struck");
assert.ok(src.includes("function craterSeaGround(run)") && src.includes("^Ground impact"), "historical ground impacts into a shallow sea still show the crater");
assert.ok(src.includes("bfade *= plumeKeep(run);"), "held plume fades out after the explosion when the crater is shown");
assert.ok(/function plumeKeep\(run\)[\s\S]*?FX\.blast\.N \/ FX\.fps[\s\S]*?PLUME_FADE_SEC/.test(src), "plume fade starts after the explosion has played through");
const clears = src.split("craterClear();").length - 1;
assert.ok(clears >= 5, "craterClear on Clear, clearRun, close, new aim and new strike, got " + clears);
assert.ok(src.includes("craterSync(run);"));
assert.ok(/function clearRun\(\) \{[\s\S]*?craterClear\(\);/.test(src));
assert.ok(/st\.on = false;[\s\S]*?craterClear\(\);/.test(src));

// Picture and sound files from earlier work are unchanged.
assert.ok(src.includes('"/images/asteroid-fall.webp?v=20261211ai2"'));
assert.ok(src.includes('"/images/asteroid-impact.webp?v=20261211ai2"'));
assert.ok(src.includes('"/sounds/asteroid-impact.mp3?v=20261209ai1"'));

// Asteroid physics, ring and casualty math is unchanged: hash a fixed grid of results.
const h256 = crypto.createHash("sha256");
for (const d of [20, 40, 140, 500, 1000]) for (const rho of [1500, 3000, 7800]) for (const v of [11, 20, 30]) for (const a of [15, 45, 90]) {
  const hit = M.impact({ diameterM: d, density: rho, speedKms: v, angleDeg: a });
  const rg = M.rings(hit);
  h256.update(JSON.stringify([hit, rg, M.toll({ psi20: 1000, psi5: 5000, psi1: 20000, glass: 50000 }, {}, hit.mode === "airburst")]));
}
h256.update(JSON.stringify(M.rates));
assert.strictEqual(h256.digest("hex"), "ef92fa2382af41d2b69ced2b2cbcf4970b21c772146b670b091539923e8581d7", "asteroid math changed");

// Cache busting.
assert.ok(src.includes("v=20261212ac1") && /\/asteroid-sim\.js\?v=2026\d{4}[a-z0-9]+"/.test(html));
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw) && !sw.includes('"gs-splash-20261212hp1"'), "sw cache bumped");
console.log("asteroid crater checks passed");
