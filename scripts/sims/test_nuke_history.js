/* Node checks for the Nuke Simulator's Historical Detonations (Hiroshima and Nagasaki, 1945).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const src = read("nuke-history.js");
const html = read("index.html");
const css = read("sim-common.css");
const hz = read("hazard-sim.css");
const sw = read("sw.js");
const er = read("effects-radius.js");

global.window = global;
require(path.join(G, "effects-radius.js"));
require(path.join(G, "nuke-history.js"));
const H = global.GsaNukeHistory;
const E = global.GsaEffectsRadius;
assert.ok(H && Array.isArray(H.list), "history list");
assert.deepStrictEqual(H.list.map((h) => h.id), ["hiroshima", "nagasaki"]);
const text = (v) => typeof v === "string" && v.trim().length > 0;
let photos = 0, bytes = 0;
H.list.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "weapon", "yieldText", "delivery", "burst", "population", "area", "deathsNow", "deaths1945", "longTerm", "effects", "outcome"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(h.summary.length > 500, id + " summary");
  assert.ok(Array.isArray(h.site) && h.site.length === 2, id + " site");
  assert.strictEqual(h.sim.burst, "air", id + " airburst");
  assert.strictEqual(h.photos.length, 3, id + " has 3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/nuke/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(text(p.caption) && text(p.credit), id + " caption and credit");
    assert.ok(/Public Domain/.test(p.credit), id + " public domain credit");
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const b = fs.readFileSync(f);
    assert.ok(b.length > 5000 && b.length < 300000, p.src + " size " + b.length);
    assert.strictEqual(b.toString("ascii", 0, 4), "RIFF", p.src + " RIFF");
    assert.strictEqual(b.toString("ascii", 8, 12), "WEBP", p.src + " WEBP");
    assert.strictEqual(b.readUInt32LE(4) + 8, b.length, p.src + " complete file");
    photos += 1; bytes += b.length;
  });
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
});
const by = (id) => H.byId(id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("hiroshima").site, 34.3947, 132.4547, 0.0005), "Hiroshima hypocenter");
assert.ok(near(by("nagasaki").site, 32.7737, 129.8633, 0.0005), "Nagasaki hypocenter");
assert.strictEqual(by("hiroshima").sim.kt, 15, "Little Boy 15 kt");
assert.strictEqual(by("nagasaki").sim.kt, 21, "Fat Man 21 kt");
assert.strictEqual(by("hiroshima").sim.realHeightM, 600);
assert.strictEqual(by("nagasaki").sim.realHeightM, 503);
assert.ok(by("hiroshima").date.includes("August 6, 1945") && by("hiroshima").date.includes("8:15 AM"), "Hiroshima date");
assert.ok(by("nagasaki").date.includes("August 9, 1945") && by("nagasaki").date.includes("11:02 AM"), "Nagasaki date");
assert.ok(by("hiroshima").delivery.includes("Enola Gay") && by("hiroshima").delivery.includes("Tibbets"), "Enola Gay");
assert.ok(by("nagasaki").delivery.includes("Bockscar") && by("nagasaki").delivery.includes("Sweeney") && by("nagasaki").delivery.includes("Kokura"), "Bockscar");
assert.ok(by("nagasaki").outcome.includes("September 2, 1945"), "surrender");
assert.ok(!/https?:/i.test(src.replace(/^\/\*[\s\S]*?\*\//, "")), "no links in the file body");

// Locked nuke math is untouched: same equations section and the same rings at the historical yields.
const mathPart = er.slice(0, er.indexOf("  function formatRadiusMiKm("));
assert.strictEqual(crypto.createHash("sha256").update(mathPart).digest("hex"), "2cb27bf4b107939d1f90db616c1dbebf6d4d8340b6016d7cfef6b6da8fce52a1", "nuke equations unchanged");
assert.strictEqual(Math.round(E.optimumHeightFeet(15, 5)), 2320, "15 kt optimum height");
assert.strictEqual(Math.round(E.optimumHeightFeet(21, 5)), 2595, "21 kt optimum height");
assert.strictEqual(E.blastMiles(15, 5, true).toFixed(4), "1.0665", "15 kt 5 psi");
assert.strictEqual(E.blastMiles(21, 5, true).toFixed(4), "1.1930", "21 kt 5 psi");
assert.ok(!src.includes("blastMiles(") && !src.includes("CEX") && !src.includes("thermalSlantMiles"), "history file does no blast math");

// Wiring: shared picker, info card, photo strip, launch through the simulator's own API.
assert.ok(src.includes('prefix: "nh-hist"') && src.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(src.includes("Historical Event Info") && src.includes('id="nh-hist"'), "info card");
assert.ok(src.includes("C.historyPhotosHtml(h.photos, h.name)"), "shared photo strip and lightbox");
assert.ok(src.includes("e.setGroundZero(h.site[1], h.site[0])") && src.includes("e.setInputs(h.sim.kt, 1, h.sim.burst)") && src.includes("e.submit()"), "launch via the simulator");
assert.ok(src.includes("camera.flyTo"), "flies to the hypocenter");
assert.ok(src.includes("data-nh-replay"), "replay");
assert.ok(src.includes('{ id: "custom", name: "Custom"'), "Custom first");
assert.ok(css.includes(".nh-hist .nh-facts") && css.includes(".nh-replay"), "card styles");
assert.ok(hz.includes("#effects-hud .nh-wrap:has(.hz-drop.is-open)"), "dropdown layering");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css), "sim-common.css leaves picker z-index alone");

// Load order and cache busting.
const iE = html.indexOf('<script src="/effects-radius.js?v=');
const iU = html.indexOf('<script src="/sim-ui.js?v=');
const iC = html.indexOf('<script src="/sim-common.js?v=');
const iN = html.indexOf('<script src="/nuke-history.js?v=20261212nh1"><\/script>');
assert.ok(iE > 0 && iU > 0 && iC > 0 && iN > iC && iN > iE && iN > iU, "load order");
// Later pushes may bump hazard-sim.css and the splash cache again; any newer version is fine.
assert.ok(html.includes('/sim-common.css?v=20261212nh1"') && /\/hazard-sim\.css\?v=2026\d{4}[a-z0-9]+"/.test(html) && !html.includes('/hazard-sim.css?v=20261212dz1"'), "css versions");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw) && !sw.includes('"gs-splash-20261212ac1"'), "sw cache");
console.log("nuke history checks passed (" + H.list.length + " detonations, " + photos + " photos, " + Math.round(bytes / 1024) + " KB)");
