/* Node checks for the historical flood presets in the Flood & Sea-Level Rise Simulator (GS-146, PR 3 of 5).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, "globalstatus", f), "utf8");
const fl = read("flood-sim.js");
const hist = read("flood-history.js");
const html = read("index.html");
const css = read("flood-sim.css");
const sw = read("sw.js");

global.window = global;
require(path.join(ROOT, "globalstatus/flood-history.js"));
const H = global.GsaFloodHistory;
assert.ok(Array.isArray(H), "history list");

// Will's eight numbered floods (Noah's Flood first) and the four additional notable floods: 12.
const IDS = ["noah", "china-1931", "yellow-1887", "yellow-1938", "bhola-1970", "banqiao-1975", "johnstown-1889", "mississippi-1927",
  "kaifeng-1642", "stfelix-1530", "yangtze-1954", "katrina-2005"];
assert.deepStrictEqual(H.map((h) => h.id), IDS);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const okLL = (p) => Array.isArray(p) && p.length === 2 && p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180;
H.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "rivers", "depth", "extent", "duration", "deaths", "damage"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(text(h.summary) && h.summary.length > 250, id + " summary");
  assert.ok(h.mode === "sudden" || h.mode === "slow", id + " mode");
  assert.ok(h.levelM >= 0.25 && h.levelM <= 10, id + " level within the slider");
  assert.ok(okLL(h.src), id + " source");
  if (!h.kjv) {
    assert.ok(okLL(h.aim), id + " window");
    assert.ok(/1[5-9]\d\d|20\d\d|1642/.test(h.date), id + " year");
    assert.ok(Array.isArray(h.polys) && h.polys.length >= 1, id + " footprint");
    h.polys.forEach((q, i) => {
      assert.ok(q.ring.length >= 6, id + " ring " + i);
      q.ring.forEach((p) => assert.ok(okLL(p), id + " ring point"));
      const lats = q.ring.map((p) => p[0]), lons = q.ring.map((p) => p[1]);
      assert.ok(h.aim[0] > Math.min(...lats) - 3 && h.aim[0] < Math.max(...lats) + 3 && h.aim[1] > Math.min(...lons) - 3 && h.aim[1] < Math.max(...lons) + 3, id + " window near footprint");
    });
  }
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
  assert.ok(!/world/i.test(all), id + " no World");
});
const by = (id) => H.find((h) => h.id === id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
// Noah's Flood per the KJV, Genesis 6-9.
const N = by("noah");
assert.ok(N.kjv && N.aim === null && N.polys.length === 0, "Noah global, no window");
assert.ok(near(N.src, 39.70, 44.30, 0.01), "Ararat resting point");
const ns = JSON.stringify(N);
["forty days and forty nights", "fountains of the great deep", "windows of heaven", "Fifteen cubits upward", "150 days", "mountains of Ararat",
  "370–371", "Shem", "Ham", "Japheth", "8 people", "300 × 50 × 30 cubits", "gopher wood", "olive leaf", "raven", "token of a covenant", "Genesis 7:11", "(8:4)", "9:13"]
  .forEach((s) => assert.ok(ns.includes(s), "Noah: " + s));
// Spot checks of real places.
assert.ok(near(by("johnstown-1889").src, 40.348, -78.772, 0.05) && near(by("johnstown-1889").aim, 40.327, -78.922, 0.05), "Johnstown");
assert.ok(by("johnstown-1889").corridor.path.length >= 6, "Johnstown valley path");
assert.ok(near(by("china-1931").aim, 30.59, 114.30, 0.3), "Wuhan");
assert.ok(near(by("yellow-1938").src, 34.91, 113.66, 0.1), "Huayuankou");
assert.ok(near(by("banqiao-1975").src, 32.98, 113.62, 0.1), "Banqiao Dam");
assert.ok(near(by("mississippi-1927").aim, 33.41, -91.06, 0.2), "Greenville");
assert.ok(near(by("katrina-2005").aim, 29.98, -90.07, 0.2), "New Orleans");
assert.ok(near(by("stfelix-1530").aim, 51.42, 4.1, 0.3), "Reimerswaal");
assert.ok(by("johnstown-1889").deaths.includes("2,209"), "Johnstown toll");
assert.ok(!/https?:|world/i.test(hist.replace(/^\/\*[\s\S]*?\*\//, "")), "data file body: no links or World");

// Wiring in the simulator.
assert.ok(fl.includes("root.GsaFloodHistory"), "reads the data");
assert.ok(fl.includes('prefix: "fl-hist"') && fl.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(fl.includes('id="fl-hist"') && fl.includes("Historical Event Info"), "info card");
assert.ok(fl.includes('{ id: "custom", name: "Custom"'), "Custom first");
assert.ok((fl.match(/leaveHist\(\);/g) || []).length >= 7, "manual edits leave historical mode");
assert.ok(fl.includes("history: { list: histList, apply: applyHist"), "API");
assert.ok(fl.includes("EllipsoidGeometry") && fl.includes("Ark rests"), "Noah globe and Ararat marker");
const card = fl.slice(fl.indexOf("historical floods"), fl.indexOf("sudden-flood picture"));
assert.ok(!/world|https?:|href/i.test(card), "no World or links in the card code");
// Math, sound and pictures untouched.
const modelPart = fl.slice(0, fl.indexOf('if (typeof document === "undefined") return;'));
assert.strictEqual(crypto.createHash("sha256").update(modelPart).digest("hex"),
  "84cbf74d6358521ff708da64f6cc2c1989d5df9ae7de5f26aac5be7ce57e19d0", "flood model unchanged");
assert.strictEqual(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "globalstatus/flood-grid.js"))).digest("hex"),
  "5bfb514f1a6762f3db0046503f791f9cc5a7bf9c17e5ba9d20224be4d04ef4f6", "flood grid unchanged");
assert.ok(fl.includes('"/sounds/flood-rush.mp3?v=20261211fl2"'), "sound");
assert.ok(fl.includes('"/images/flood-water.webp?v=20261211fl2"'), "water picture");
assert.ok(css.includes("#fl-hud .fl-hist") && css.includes("#12b76a") && css.includes("#d7e6ea"), "card styles");

// Cache busting and load order: data file before the simulator, after the grid.
const V = "20261211fh1";
const iG = html.indexOf('<script src="/flood-grid.js?v=');
const iH = html.search(/<script src="\/flood-history\.js\?v=2026\d{4}[a-z0-9]+"><\/script>/);
const iS = html.search(/<script src="\/flood-sim\.js\?v=[0-9a-z]+"><\/script>/);
assert.ok(iG > 0 && iH > iG && iS > iH, "load order");
assert.ok(/<link rel="stylesheet" href="\/flood-sim\.css\?v=2026\d{4}[a-z0-9]+" \/>/.test(html), "css version");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(/1\.128/.test(html), "Cesium 1.128");
console.log("flood history checks passed (" + H.length + " floods)");
