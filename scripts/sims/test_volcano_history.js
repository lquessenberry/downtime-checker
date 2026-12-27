/* Node checks for the historical volcanic eruptions in the Volcano Simulator.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const vo = read("volcano-sim.js");
const hist = read("volcano-history.js");
const html = read("index.html");
const css = read("volcano-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(G, "sim-common.js"));
require(path.join(G, "volcano-history.js"));
require(path.join(G, "volcano-sim.js"));
const H = global.GsaVolcanoHistory;
const M = global.GsaVolcanoModel;
assert.ok(Array.isArray(H), "history list");
const IDS = ["tambora", "krakatoa", "pelee", "ruiz", "unzen", "laki", "vesuvius", "kelud", "santamaria"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
const BUDGET = 100 * 1024;
let photos = 0;
const seen = new Set();
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "elevation", "vei", "style", "deaths", "causes", "effects", "aftermath"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.site), id + " site");
  const s = h.sim;
  assert.ok(Number.isInteger(s.vei) && s.vei >= 2 && s.vei <= 7, id + " VEI within slider");
  assert.ok(s.windDeg >= 0 && s.windDeg < 360, id + " wind toward");
  assert.ok(Number.isInteger(s.windMs) && s.windMs >= 0 && s.windMs <= 40, id + " wind speed within slider");
  assert.ok(Number.isInteger(s.hours) && s.hours >= 1 && s.hours <= 72, id + " hours within slider");
  assert.ok(s.volumeKm3 >= 0, id + " volume");
  const geo = M.scenario(s);
  assert.strictEqual(geo.vei, s.vei, id + " VEI survives clamping");
  assert.ok(geo.bands.cm1.fullKm > 0, id + " ash footprint");
  assert.ok(h.mark && okLL(h.mark.ll) && text(h.mark.label), id + " mark");
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
  // 2-3 local, valid WebP photos with plain captions and free-license credits.
  assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, id + " has 2-3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/volcano/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(!seen.has(p.src), "duplicate " + p.src);
    seen.add(p.src);
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const buf = fs.readFileSync(f);
    assert.ok(buf.length > 2000 && buf.length <= BUDGET, p.src + " size " + buf.length);
    assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
    assert.strictEqual(buf.readUInt32LE(4) + 8, buf.length, p.src + " RIFF length");
    assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
    for (const k of ["caption", "credit"]) {
      const v = p[k];
      assert.ok(typeof v === "string" && v.trim().length > 3, id + " " + k);
      assert.ok(!/https?:|www\.|<a\b|\.(com|org|gov|net)\b|[<>]/i.test(v), id + " " + k + " has a link: " + v);
    }
    assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), id + " license in credit");
    assert.ok(!/\bNC\b|Getty|Reuters|AP Photo/i.test(p.credit), id + " non-free credit");
    photos += 1;
  });
});
assert.strictEqual(photos, 27, "photo count");
// No stray files in the photo folder.
const files = fs.readdirSync(path.join(G, "assets/history/volcano")).sort();
assert.deepStrictEqual(files, Array.from(seen).map((s) => path.basename(s)).sort(), "photo folder matches the list");

const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("tambora").site, -8.25, 118.0, 0.05), "Tambora");
assert.ok(near(by("krakatoa").site, -6.10, 105.42, 0.05), "Krakatoa");
assert.ok(near(by("pelee").site, 14.81, -61.165, 0.05), "Pelée");
assert.ok(near(by("ruiz").site, 4.892, -75.324, 0.05), "Ruiz");
assert.ok(near(by("unzen").site, 32.76, 130.3, 0.05), "Unzen");
assert.ok(near(by("laki").site, 64.06, -18.23, 0.1), "Laki");
assert.ok(near(by("vesuvius").site, 40.821, 14.426, 0.02), "Vesuvius");
assert.ok(near(by("kelud").site, -7.93, 112.308, 0.05), "Kelud");
assert.ok(near(by("santamaria").site, 14.757, -91.552, 0.05), "Santa María");
assert.deepStrictEqual(H.map((h) => h.sim.vei), [7, 6, 4, 3, 2, 4, 5, 4, 6], "VEI per eruption");
assert.ok(by("krakatoa").deaths.includes("36,417") && by("tambora").deaths.includes("71,000"), "tolls");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(vo.includes("root.GsaVolcanoHistory"), "reads the data");
assert.ok(vo.includes('prefix: "vo-hist"') && vo.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(vo.indexOf('id="vo-drop"') < vo.indexOf('id="vo-histpick"'), "custom picker on top, historical picker second");
assert.ok(vo.includes('id="vo-hist"') && vo.includes("Historical Event Info"), "info card");
assert.ok(vo.includes('{ id: "custom", name: "None"'), "Custom first");
assert.ok(vo.includes("HIST_DUP = { tambora: 1, vesuvius: 1 }"), "no duplicate events in the quick presets");
assert.ok((vo.match(/leaveHist\(\);/g) || []).length >= 6, "manual edits leave historical mode");
assert.ok(vo.includes("history: { list: histList, apply: applyHist"), "API");
assert.ok(vo.includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), "photo strip and viewer");
assert.ok(/flyHist\(h, function \(\) \{[\s\S]{0,120}if \(st\.on\) runAtAim\(\);/.test(vo), "flies to the vent then runs");
const card = vo.slice(vo.indexOf("historical eruptions"), vo.indexOf("function groundAt("));
assert.ok(!/world|https?:|href/i.test(card), "no World or links in the card code");
// Mobile auto-close on Run is intact.
const run = 'ui.go.addEventListener("click", runAtAim);';
assert.ok(vo.indexOf("root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });") > vo.indexOf(run), "fold on Run");
// Ash, flow and casualty math untouched.
const modelPart = vo.slice(0, vo.indexOf('if (typeof document === "undefined") return;'));
assert.strictEqual(crypto.createHash("sha256").update(modelPart).digest("hex"), "5b84892e3f3a2b3b5fe357f707fcb44c433c6503bb52c96964f3b98ebde7f4a3", "volcano model unchanged");
assert.strictEqual(M.presets.length, 5, "model presets kept");
assert.ok(css.includes("#vo-hud .vo-hist") && css.includes("#12b76a") && css.includes("#d7e6ea"), "card styles");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css), "no picker z-index override");

// Cache busting and load order: data file right before the simulator.
const iH = html.search(/<script src="\/volcano-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/volcano-sim\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iC = html.indexOf('<script src="/sim-common.js?v=');
assert.ok(iC > 0 && iH > iC && iS > iH, "load order");
assert.ok(/<link rel="stylesheet" href="\/volcano-sim\.css\?v=2026\d{4}[a-z0-9]+" \/>/.test(html), "css version");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
console.log("volcano history checks passed (" + H.length + " eruptions, " + photos + " photos)");
