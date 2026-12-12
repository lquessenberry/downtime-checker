/* Node checks for the historical chemical weapons battles in the Chemical & Biological Weapons Simulator.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const hz = read("hazard-sim.js");
const hist = read("chem-bio-history.js");
const html = read("index.html");
const css = read("hazard-sim.css");
const sw = read("sw.js");
const catalog = JSON.parse(read("sims/catalog.json"));

global.window = global;
require(path.join(G, "chem-bio-history.js"));
const H = global.GsaChemBioHistory;
assert.ok(Array.isArray(H), "history list");
const IDS = ["ypres-1915", "loos-1915", "wieltje-1915", "mustard-1917", "majnoon-1984", "faw-1986", "halabja-1988"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
const chem = new Set(catalog.items.filter((e) => e.mode === "chembio").map((e) => e.id));
let photos = 0, bytes = 0;
const seen = new Set();
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "agentText", "release", "casualties", "impact", "outcome"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.site), id + " site");
  assert.ok(chem.has(h.agent), id + " agent in the simulator catalog: " + h.agent);
  assert.ok(fs.existsSync(path.join(G, "sims/items/" + h.agent + ".json")), id + " agent file");
  assert.ok(h.wind && text(h.wind.text), id + " wind text");
  if (h.wind.fromDeg != null) assert.ok(h.wind.fromDeg >= 0 && h.wind.fromDeg < 360 && h.wind.kmh > 0 && h.wind.kmh < 60, id + " wind");
  assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, id + " 2-3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/chembio/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(!seen.has(p.src), "duplicate " + p.src);
    seen.add(p.src);
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const buf = fs.readFileSync(f);
    assert.ok(buf.length > 2000 && buf.length <= 100 * 1024, p.src + " size " + buf.length);
    assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
    assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
    assert.strictEqual(buf.readUInt32LE(4) + 8, buf.length, p.src + " RIFF length matches file (not truncated)");
    for (const k of ["caption", "credit"]) {
      assert.ok(text(p[k]) && p[k].length > 3, id + " " + k);
      assert.ok(!/https?:|www\.|<a\b|\.(com|org|gov|net)\b|[<>]/i.test(p[k]), id + " " + k + " has a link");
    }
    assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), id + " license in credit");
    assert.ok(!/\bNC\b|Getty|Reuters|AP Photo/i.test(p.credit), id + " non-free credit");
    photos += 1;
    bytes += buf.length;
  });
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
});
assert.strictEqual(photos, 21, "photo count");
// Every file in the folder is used.
const files = fs.readdirSync(path.join(G, "assets/history/chembio"));
assert.deepStrictEqual(files.sort(), [...seen].map((s) => path.basename(s)).sort(), "no stray photos");
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("ypres-1915").site, 50.9, 2.89, 0.05) && by("ypres-1915").agent === "chlorine", "Ypres");
assert.ok(near(by("loos-1915").site, 50.47, 2.8, 0.05) && by("loos-1915").agent === "chlorine", "Loos");
assert.ok(near(by("wieltje-1915").site, 50.877, 2.928, 0.03) && by("wieltje-1915").agent === "phosgene", "Wieltje");
assert.ok(near(by("mustard-1917").site, 50.85, 2.89, 0.05) && by("mustard-1917").agent === "sulfur-mustard", "Mustard 1917");
assert.ok(near(by("majnoon-1984").site, 31.04, 47.52, 0.1), "Majnoon");
assert.ok(near(by("faw-1986").site, 30.05, 48.35, 0.2), "al-Faw");
assert.ok(near(by("halabja-1988").site, 35.178, 45.986, 0.03) && by("halabja-1988").agent === "sarin", "Halabja");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(hz.includes("root.GsaChemBioHistory"), "reads the data");
assert.ok(hz.includes('prefix: "hz-chist"') && hz.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(hz.indexOf('id="hz-drop-host"') < hz.indexOf('id="hz-chistpick"'), "custom picker on top, historical picker second");
// Chemical and Biological agents are two separate pickers, not tabs inside one picker.
assert.ok(hz.indexOf('id="hz-drop-host"') < hz.indexOf('id="hz-bio-host"') && hz.includes('prefix: "hz-bio"'), "separate biological agents picker");
assert.ok(!hz.includes("onGroup"), "no group tabs in the agent picker");
assert.ok(hz.includes('id="hz-chist"') && hz.includes("Historical Event Info"), "info card");
assert.ok(hz.includes('{ id: "custom", name: "None"'), "Custom first");
assert.ok(hz.includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), "shared photo strip and lightbox");
assert.ok((hz.match(/leaveChemHist\(\);/g) || []).length >= 5, "manual edits leave historical mode");
assert.ok(hz.includes('var on = st.mode === "chembio"'), "chemical mode only");
assert.ok(hz.includes("chemHistory: { list: chemHistList, apply: applyChemHist"), "API");
const card = hz.slice(hz.indexOf("historical chemical attacks"), hz.indexOf("selection + activation"));
assert.ok(!/world|https?:|href/i.test(card), "no World or links in the card code");
// Mobile auto-close on Run is intact.
assert.ok(/var ran = runAtAim\(\);[\s\S]{0,200}if \(ran && isPhone\(\)\) \{ st\.hudClosed = true; st\.runFold = true; renderHud\(\); \}/.test(hz), "phone fold on Run");
assert.ok(css.includes("#hz-hud .hz-chist") && css.includes("#12b76a"), "card styles");
assert.ok(!/\.hz-chist[^{]*\{[^}]*z-index/.test(css), "no picker z-index override");

// Cache busting and load order: data file right before the simulator, after the shared photo code.
const iC = html.indexOf('<script src="/sim-common.js?v=');
const iH = html.search(/<script src="\/chem-bio-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/hazard-sim\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
assert.ok(iC > 0 && iH > iC && iS > iH, "load order");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
console.log("chem-bio history checks passed (" + H.length + " battles, " + photos + " photos, " + Math.round(bytes / 1024) + " KB)");
