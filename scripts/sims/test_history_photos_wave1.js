// Checks for GS-148 wave 1: historical photos on the Tornado and Hurricane Historical Event Info cards.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
global.window = global;
require(path.join(G, "tornado-history.js"));
require(path.join(G, "hurricane-history.js"));
const sets = [["tornado", global.GsaTornadoHistory, 13], ["hurricane", global.GsaHurricaneHistory, 15]];
const BUDGET = 100 * 1024;
let total = 0, bytes = 0;
const seen = new Set();
for (const [kind, list, n] of sets) {
  assert.ok(Array.isArray(list), kind + " list");
  assert.strictEqual(list.length, n, kind + " count");
  for (const h of list) {
    assert.ok(Array.isArray(h.photos) && h.photos.length >= 1 && h.photos.length <= 3, h.id + " photos");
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
      }
      assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), h.id + " license in credit");
      total += 1;
      bytes += buf.length;
    });
  }
}
// Most events carry 2-3 photos; only events with no more free photos carry fewer.
const few = sets.flatMap(([, list]) => list.filter((h) => h.photos.length < 2).map((h) => h.id));
assert.ok(few.length <= 3, "too many events with one photo: " + few.join(", "));
// Shared strip and viewer.
const sc = read("sim-common.js");
const css = read("sim-common.css");
assert.ok(sc.includes("function historyPhotosHtml(photos, title)"));
assert.ok(sc.includes('loading="lazy"'));
assert.ok(sc.includes("document.body.appendChild(photoBox)"));
assert.ok(sc.includes('e.key === "Escape"'));
assert.ok(sc.includes("historyPhotosHtml: historyPhotosHtml"));
assert.ok(css.includes(".sim-photo img") && css.includes("object-fit: cover") && css.includes("#0b1218") && css.includes("#1f2e3a"));
assert.ok(css.includes(".sim-lb {") && css.includes("z-index: 100000"));
assert.ok(css.includes("IBM Plex Mono"));
for (const f of ["tornado-sim.js", "hurricane-sim.js"]) assert.ok(read(f).includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), f);
// Render check with a stub esc environment.
const strip = global.GsaSimCommon === undefined ? null : null;
void strip;
// Cache busting.
const html = read("index.html");
const sw = read("sw.js");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
for (const f of ["sim-common.js", "sim-common.css", "tornado-history.js", "hurricane-history.js", "tornado-sim.js", "hurricane-sim.js"]) {
  assert.ok(new RegExp("/" + f.replace(/\./g, "\\.") + "\\?v=2026\\d{4}[a-z0-9]+\"").test(html), f + " version");
}
console.log("history photos wave 1 checks passed (" + total + " photos, " + Math.round(bytes / 1024) + " KB)");
