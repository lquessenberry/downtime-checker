/* Node checks for the historical pandemics in the Disease Simulator (disease-history.js).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const hz = read("hazard-sim.js");
const hist = read("disease-history.js");
const html = read("index.html");
const css = read("hazard-sim.css");
const sw = read("sw.js");
const catalog = JSON.parse(read("sims/catalog.json"));

global.window = global;
require(path.join(G, "disease-history.js"));
const H = global.GsaDiseaseHistory;
assert.ok(Array.isArray(H), "history list");
const IDS = ["black-death", "spanish-flu-1918", "hiv-aids", "justinian", "smallpox"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
const UNIT_DAYS = { day: 1, week: 7, month: 30.4375, year: 365.25 };
const BUDGET = 100 * 1024;
const seen = new Set();
let photos = 0, bytes = 0;
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "pathogen", "date", "location", "spread", "deaths", "r0", "cfr", "incubation", "ended"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 300, id + " summary");
  assert.ok(okLL(h.site), id + " site");
  // Plays a real Disease Simulator item with one of its model options.
  const entry = catalog.items.find((e) => e.id === h.item);
  assert.ok(entry && entry.mode === "disease", id + " item " + h.item + " is a disease item");
  const item = JSON.parse(read("sims/" + entry.file));
  assert.strictEqual(item.id, h.item, id + " item id");
  assert.ok(item.model && item.model.type === "contact-branching" && item.model.care[h.care], id + " care " + h.care);
  assert.ok(Number.isInteger(h.span.n) && h.span.n >= 1 && h.span.n <= 99 && UNIT_DAYS[h.span.unit], id + " span");
  assert.ok(h.span.n * UNIT_DAYS[h.span.unit] <= 365 * 5 + 2, id + " span within 5 years");
  // 2-3 local Public Domain / Creative Commons photos, valid WebP, plain-text captions.
  assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, id + " has 2-3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/disease/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(!seen.has(p.src), "duplicate " + p.src);
    seen.add(p.src);
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const buf = fs.readFileSync(f);
    assert.ok(buf.length > 2000 && buf.length <= BUDGET, p.src + " size " + buf.length);
    assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
    assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
    assert.strictEqual(buf.readUInt32LE(4) + 8, buf.length, p.src + " RIFF length");
    for (const k of ["caption", "credit"]) {
      const v = p[k];
      assert.ok(typeof v === "string" && v.trim().length > 3, id + " " + k);
      assert.ok(!/https?:|www\.|<a\b|\.(com|org|gov|net)\b|[<>]/i.test(v), id + " " + k + " has a link: " + v);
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
assert.strictEqual(photos, 15, "photo count");
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("black-death").site, 42.8, 75.0, 1.5), "Black Death: Tian Shan / Issyk-Kul");
assert.ok(near(by("spanish-flu-1918").site, 39.07, -96.8, 0.1), "1918: Camp Funston");
assert.ok(near(by("hiv-aids").site, -4.32, 15.32, 0.1), "HIV: Kinshasa");
assert.ok(near(by("justinian").site, 31.04, 32.55, 0.1), "Justinian: Pelusium");
assert.ok(near(by("smallpox").site, 25.7, 32.64, 0.1), "Smallpox: Thebes");
assert.strictEqual(by("black-death").item, "plague-bubonic");
assert.strictEqual(by("justinian").item, "plague-bubonic");
assert.strictEqual(by("spanish-flu-1918").item, "influenza-1918");
assert.strictEqual(by("hiv-aids").item, "hiv");
assert.strictEqual(by("smallpox").item, "smallpox-natural");
assert.ok(by("smallpox").ended.includes("1977") && by("smallpox").date.includes("1980"), "smallpox eradication dates");
assert.ok(by("black-death").ended.includes("quarantine"), "quarantine");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// The natural smallpox item is a disease copy of the biological item without weapons pins.
const sp = JSON.parse(read("sims/items/smallpox-natural.json"));
assert.ok(sp.mode === "disease" && sp.group === "disease" && !(sp.pins.possession || []).length, "smallpox-natural item");
assert.ok(!/weapon|misuse/i.test(JSON.stringify(sp)), "smallpox-natural has no weapons text");
assert.ok(catalog.items.some((e) => e.id === "smallpox" && e.mode === "chembio"), "biological smallpox kept");

// Wiring in the simulator. The spread model is unchanged.
assert.ok(hz.includes("root.GsaDiseaseHistory"), "reads the data");
assert.ok(hz.includes('prefix: "hz-pan"') && hz.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(hz.indexOf('id="hz-histpick"') < hz.indexOf('id="hz-drop-host"'), "historical picker above the disease picker, like the Nuke Simulator");
assert.ok(hz.includes('id="hz-histinfo"') && hz.includes("Historical Event Info"), "info card");
assert.ok(hz.includes('{ id: "custom", name: "Custom"'), "Custom first");
assert.ok(hz.includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), "shared photo strip and viewer");
assert.ok(/var on = st\.mode === "disease"/.test(hz), "Disease Simulator only, not Chemical & Biological");
assert.ok((hz.match(/leaveHist\(\);/g) || []).length >= 4, "manual edits leave historical mode");
assert.ok(/placeAt\(h\.site\[1\], h\.site\[0\]\)/.test(hz) && /st\.player\.play\(\)/.test(hz), "flies to the origin and plays");
assert.ok(hz.includes("if (ran && isPhone()) { st.hudClosed = true; st.runFold = true; renderHud(); }"), "phone auto-close on Run intact");
assert.ok(hz.includes("history: { list: histList, apply: applyHist"), "API");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css.slice(css.indexOf("Historical pandemics"))), "no picker z-index override");
assert.ok(/#hz-hud \.hz-histinfo \{/.test(css), "card style");

// Cache busting.
assert.ok(hz.includes('CATALOG_URL = "/sims/catalog.json?v=' + catalog.version + '"'), "catalog version matches");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(/\/disease-history\.js\?v=2026\d{4}[a-z0-9]+"/.test(html) && html.indexOf("/disease-history.js?v=") < html.indexOf("/hazard-sim.js?v="), "data script loads before hazard-sim.js");
assert.ok(/<link rel="stylesheet" href="\/hazard-sim\.css\?v=2026\d{4}[a-z0-9]+" \/>/.test(html), "css version");
assert.ok(html.indexOf("/sim-common.js?v=") < html.indexOf("/hazard-sim.js?v="), "sim-common before hazard-sim");

console.log("disease history checks passed (" + H.length + " pandemics, " + photos + " photos, " + Math.round(bytes / 1024) + " KB)");
