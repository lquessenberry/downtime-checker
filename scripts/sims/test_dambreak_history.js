/* Node checks for the historical dam failures in the Dam Break Simulator. No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const db = read("dambreak-sim.js");
const hist = read("dam-break-history.js");
const html = read("index.html");
const css = read("dambreak-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(G, "dam-break-history.js"));
require(path.join(G, "dambreak-sim.js"));
const H = global.GsaDamBreakHistory;
const M = global.GsaDamBreakSim.model;
assert.ok(Array.isArray(H), "history list");
const IDS = ["banqiao", "machchhu", "southfork", "vajont", "stfrancis", "malpasset", "teton"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
const BUDGET = 100 * 1024;
let photos = 0;
const seen = new Set();
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "dam", "reservoir", "cause", "toll", "effects"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.site), id + " site");
  assert.ok(h.bearing >= 0 && h.bearing < 360, id + " bearing");
  assert.ok(h.aimKm > 0 && h.aimKm <= 3, id + " breach point just below the dam");
  assert.ok(h.mark && okLL(h.mark.ll) && text(h.mark.label), id + " town mark");
  // The town the flood hit lies roughly on the downstream side of the dam and inside the 50 km study window.
  const dy = (h.mark.ll[0] - h.site[0]) * 111.2, dx = (h.mark.ll[1] - h.site[1]) * 111.2 * Math.cos(h.site[0] * Math.PI / 180);
  const km = Math.hypot(dx, dy);
  assert.ok(km > 1 && km < 50, id + " town distance " + km);
  const brg = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
  let diff = Math.abs(brg - h.bearing) % 360; if (diff > 180) diff = 360 - diff;
  assert.ok(diff < 60, id + " town is downstream (" + Math.round(brg) + " vs " + h.bearing + ")");
  const s = h.sim;
  assert.ok(s.heightM >= 5 && s.heightM <= 200, id + " height within slider");
  assert.ok(s.volumeM3 >= 1e6 && s.volumeM3 <= 800e6, id + " volume within slider");
  assert.ok(s.mode === "overtop" || s.mode === "seepage", id + " mode");
  if (h.preset) {
    const p = M.presetById(h.preset);
    assert.ok(p, id + " preset exists");
    assert.strictEqual(p.heightM, s.heightM, id + " height matches preset");
    assert.strictEqual(p.volumeM3, s.volumeM3, id + " volume matches preset");
    assert.strictEqual(p.mode, s.mode, id + " mode matches preset");
  }
  // The locked breach equations give a real flood for every case.
  const o = M.opening(s.volumeM3, s.heightM, s.mode);
  assert.ok(o.Quse > 100 && o.widthM > 5 && o.durationSec > 0, id + " opening");
  // Photos: 2-3 local WebP files with plain-text caption and credit.
  assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, id + " has 2-3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/dambreak/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(!seen.has(p.src), "duplicate " + p.src);
    seen.add(p.src);
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const buf = fs.readFileSync(f);
    assert.ok(buf.length > 2000 && buf.length <= BUDGET, p.src + " size " + buf.length);
    assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
    assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
    assert.strictEqual(buf.readUInt32LE(4) + 8, buf.length, p.src + " RIFF length matches file");
    for (const k of ["caption", "credit"]) {
      const v = p[k];
      assert.ok(typeof v === "string" && v.trim().length > 3, id + " " + k);
      assert.ok(!/https?:|www\.|<a\b|\.(com|gov|net)\b|[<>]/i.test(v), id + " " + k + " has a link: " + v);
    }
    assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), id + " license in credit");
    assert.ok(!/\bNC\b|Getty|Reuters|AP Photo/i.test(p.credit), id + " non-free credit");
    photos += 1;
  });
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/\bworld\b/i.test(all), id + " no World");
});
assert.strictEqual(photos, 21, "photo count");
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("banqiao").site, 32.98, 113.62, 0.05), "Banqiao");
assert.ok(near(by("machchhu").site, 22.75, 70.86, 0.05), "Machchhu II");
assert.ok(near(by("southfork").site, 40.348, -78.773, 0.02), "South Fork");
assert.ok(near(by("vajont").site, 46.2675, 12.3289, 0.01), "Vajont");
assert.ok(near(by("stfrancis").site, 34.547, -118.511, 0.02), "St. Francis");
assert.ok(near(by("malpasset").site, 43.512, 6.757, 0.02), "Malpasset");
assert.ok(near(by("teton").site, 43.91, -111.539, 0.02), "Teton");
assert.ok(by("southfork").toll.includes("2,209"), "Johnstown toll");
assert.ok(by("stfrancis").toll.includes("431") && by("malpasset").toll.includes("423") && by("teton").toll.includes("11"), "tolls");
assert.ok(by("banqiao").toll.includes("26,000") && by("banqiao").effects.includes("62 dams"), "Banqiao");
assert.ok(by("vajont").summary.includes("10:39") && by("vajont").sim.heightM === 200, "Vajont");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(db.includes("root.GsaDamBreakHistory"), "reads the data");
assert.ok(db.includes('prefix: "db-hist"') && db.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(db.indexOf('id="db-prepick"') < db.indexOf('id="db-histpick"'), "custom dam picker on top, historical picker second");
assert.ok(!db.includes("data-db-preset") && !db.includes("db-presets"), "no leftover preset button grid");
assert.ok(db.includes('id="db-hist"') && db.includes("Historical Event Info"), "info card");
assert.ok(db.includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), "shared photo strip and viewer");
assert.ok(db.includes('{ id: "custom", name: "None"'), "Custom first");
assert.ok((db.match(/leaveHist\(\);/g) || []).length >= 7, "manual edits leave historical mode");
assert.ok(/flyHist\(h, function \(\) \{[\s\S]{0,140}runAtAim\(\);/.test(db), "flies, then runs the flood");
assert.ok(db.includes("root.GsaSimCommon.collapseOnRun(ui"), "phones still fold the panel on Run");
// The locked model is unchanged.
assert.ok(db.includes("var Qp = 0.607 * Math.pow(V, 0.295) * Math.pow(h, 1.24);"), "peak flow equation");
assert.ok(db.includes("var widthM = 0.1803 * k0 * Math.pow(V, 0.32) * Math.pow(h, 0.19);"), "breach width equation");
assert.ok(db.includes("var tfHours = 0.00254 * Math.pow(V, 0.53) * Math.pow(h, -0.90);"), "failure time equation");
assert.strictEqual(M.PRESETS.length, 5, "the five preset buttons stay");
// Styles, script order and cache busting.
assert.ok(css.includes("#db-hud .db-hist {") && css.includes("#db-hud .tn-hist-facts"), "card styles");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css), "no picker z-index override");
const iH = html.indexOf('<script src="/dam-break-history.js?v='), iS = html.indexOf('<script src="/dambreak-sim.js?v='), iC = html.indexOf('<script src="/sim-common.js?v=');
assert.ok(iC > 0 && iH > iC && iS > iH, "sim-common, then history, then simulator");
for (const f of ["dam-break-history.js", "dambreak-sim.js", "dambreak-sim.css"]) {
  assert.ok(new RegExp("/" + f.replace(/\./g, "\\.") + "\\?v=2026\\d{4}[a-z0-9]+\"").test(html), f + " version");
}
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
console.log("dam break history checks passed (" + H.length + " failures, " + photos + " photos)");
