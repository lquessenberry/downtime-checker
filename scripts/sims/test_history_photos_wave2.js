// Checks for GS-148 wave 2: historical photos and art on the Flood, Wildfire and Asteroid Historical Event Info cards.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
global.window = global;
require(path.join(G, "flood-history.js"));
require(path.join(G, "wildfire-history.js"));
require(path.join(G, "asteroid-history.js"));
const sets = [["flood", global.GsaFloodHistory, 12], ["wildfire", global.GsaWildfireHistory, 10], ["asteroid", global.GsaAsteroidHistory, 10]];
const BUDGET = 100 * 1024;
let total = 0, bytes = 0;
const seen = new Set();
for (const [kind, list, n] of sets) {
  assert.ok(Array.isArray(list), kind + " list");
  assert.strictEqual(list.length, n, kind + " count");
  for (const h of list) {
    assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, h.id + " has 2-3 photos");
    h.photos.forEach((p, i) => {
      assert.strictEqual(p.src, "assets/history/" + kind + "/" + h.id + "-" + (i + 1) + ".webp", h.id + " src");
      assert.ok(!seen.has(p.src), "duplicate " + p.src);
      seen.add(p.src);
      const f = path.join(G, p.src);
      assert.ok(fs.existsSync(f), "missing " + p.src);
      const buf = fs.readFileSync(f);
      assert.ok(buf.length > 2000 && buf.length <= BUDGET, p.src + " size " + buf.length);
      assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
      assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
      for (const k of ["caption", "credit"]) {
        const v = p[k];
        assert.ok(typeof v === "string" && v.trim().length > 3, h.id + " " + k);
        assert.ok(!/https?:|www\.|<a\b|\.(com|org|gov|net)\b|[<>]/i.test(v), h.id + " " + k + " has a link: " + v);
        assert.ok(!/\bWorld\b/.test(v), h.id + " " + k + " says World");
        if (kind === "wildfire") assert.ok(!/ignit|suppress|arson|accelerant|how to/i.test(v), h.id + " " + k + " banned wildfire wording");
      }
      assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), h.id + " license in credit");
      assert.ok(!/\bNC\b|Getty|Reuters|AP Photo/i.test(p.credit), h.id + " non-free credit");
      total += 1;
      bytes += buf.length;
    });
  }
}
assert.strictEqual(total, 90, "photo count");
// Noah's Flood carries classic public-domain biblical art.
const noah = global.GsaFloodHistory.find((h) => h.id === "noah");
assert.strictEqual(noah.photos.length, 3);
const nc = noah.photos.map((p) => p.caption + " " + p.credit).join(" | ");
for (const w of ["Doré", "John Martin", "Aivazovsky"]) assert.ok(nc.includes(w), "Noah art by " + w);
// Each card passes its photos to the shared strip and viewer.
for (const f of ["flood-sim.js", "wildfire-sim.js", "asteroid-sim.js"]) assert.ok(read(f).includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), f);
assert.ok(read("sim-common.js").includes("historyPhotosHtml: historyPhotosHtml"));
// Cache busting.
const html = read("index.html");
const sw = read("sw.js");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw) && !sw.includes('"gs-splash-20261212hp1"'), "sw cache");
for (const f of ["flood-history.js", "wildfire-history.js", "asteroid-history.js", "flood-sim.js", "wildfire-sim.js", "asteroid-sim.js"]) {
  assert.ok(new RegExp("/" + f.replace(/\./g, "\\.") + "\\?v=2026\\d{4}[a-z0-9]+\"").test(html), f + " version");
}
console.log("history photos wave 2 checks passed (" + total + " photos, " + Math.round(bytes / 1024) + " KB)");
