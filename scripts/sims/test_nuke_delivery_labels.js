/* Node checks for delivery methods in the Nuke Simulator weapon dropdown description line.
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const picker = read("nuke-picker.js");
const hist = read("nuke-history.js");
const html = read("index.html");
const sw = read("sw.js");
const weapons = JSON.parse(read("sims/nuke-weapons.json")).items;

// Load the picker with a stub document so its data helpers are available without a browser.
const ctx = { document: { readyState: "loading", addEventListener() {}, getElementById() { return null; } }, fetch() { return Promise.reject(new Error("no fetch")); } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(picker, ctx);
const P = ctx.GsaNukePicker;
assert.ok(P && typeof P.deliveryMethod === "function", "picker exposes deliveryMethod");

// Delivery animations in nuke-history.js and the label each system shows.
const wd = /var WEAPON_DELIVERY = \{([\s\S]*?)\};/.exec(hist);
assert.ok(wd, "WEAPON_DELIVERY present");
const sysLabel = { b29: "B-29", icbm: "ICBM", f16: "F-16", mirage2000: "Mirage 2000", b52: "B-52", b2: "B-2", b36: "B-36", tu95: "Tu-95" };
const animated = {};
wd[1].replace(/"?([\w-]+)"?:\s*"(\w+)"/g, (_, id, sys) => { animated[id] = sys; return _; });
assert.strictEqual(Object.keys(animated).length, 22, "22 animated-delivery weapons");

assert.strictEqual(weapons.length, 33, "33 weapons in the dropdown");
weapons.forEach((w) => {
  const d = P.deliveryMethod(w);
  assert.ok(typeof d === "string" && d.trim().length > 0, w.id + " has a delivery method");
  // The missile animation serves ICBMs (label ICBM) and SLBMs (label SLBM).
  if (animated[w.id] === "icbm") assert.ok(["ICBM", "SLBM", "MRBM"].includes(d), w.id + " missile delivery labelled ICBM, SLBM or MRBM");
  else if (animated[w.id]) assert.strictEqual(d, sysLabel[animated[w.id]], w.id + " matches its delivery animation");
  if (w.details_pending) assert.ok(w.yield_label, w.id + " pending yield");
});
// Labels only for weapons that exist.
const ids = new Set(weapons.map((w) => w.id));
const table = /var DELIVERY_METHOD = \{([\s\S]*?)\};/.exec(picker)[1];
table.replace(/"([\w-]+)":/g, (_, id) => { assert.ok(ids.has(id), "unknown weapon id " + id); return _; });

// Expected labels for weapons without an animation.
const expect = {
  "davy-crockett": "Recoilless rifle", "crude-terrorist": "Truck / covert", "improvised-heu": "Truck / covert",
  "gadget": "Test tower", "w76": "SLBM", "w88": "SLBM", "r12": "MRBM", "w39": "Bomber / missile",
  "ivy-mike": "Surface test", "castle-bravo": "Surface test",
  "nk-2006": "Underground test", "nk-2009": "Underground test", "nk-2013": "Underground test", "nk-2017": "Underground test"
};
Object.keys(expect).forEach((id) => assert.strictEqual(P.deliveryMethod({ id }), expect[id], id));

const AIR_LAUNCHED_MISSILE_ON_AIRCRAFT = { w80: "B-52", tn8081: "Mirage 2000" };
// W39 armed the Mark 39 gravity bomb as well as the Redstone and Snark missiles, so it keeps the siren.
AIR_LAUNCHED_MISSILE_ON_AIRCRAFT.w39 = "Bomber / missile";
weapons.forEach((w) => {
  const d = P.deliveryMethod(w);
  if (/missile|ICBM|SLBM|MRBM|IRBM|SRBM|rocket/i.test(d) || /missile/i.test(w.class || "")) {
    if (AIR_LAUNCHED_MISSILE_ON_AIRCRAFT[w.id]) assert.strictEqual(d, AIR_LAUNCHED_MISSILE_ON_AIRCRAFT[w.id], w.id + " keeps its carrier aircraft");
    else assert.strictEqual(animated[w.id], "icbm", w.id + " (" + d + ") is missile-delivered and must use the missile GIF and sound");
  }
});
assert.strictEqual(animated.r12, "icbm", "R-12 MRBM uses the missile delivery");

// The description line keeps country · year · yield and adds the delivery at the end.
assert.ok(/var delivery = deliveryMethod\(item\);\s*if \(delivery\) parts\.push\(delivery\);\s*return parts\.join\(" · "\);/.test(picker), "delivery appended with · separator");
assert.ok(/sub: optionMeta\(item\)/.test(picker), "dropdown uses optionMeta");

// Historical detonations show their B-29 delivery too.
const H = (() => { const c = { document: undefined }; c.window = c; vm.createContext(c); vm.runInContext(hist, c); return c.GsaNukeHistory; })();
H.list.forEach((h) => assert.ok(/ · B-29$/.test(h.sub) && / · Aug [69], 1945 · /.test(h.sub), h.id + " sub shows B-29"));

// Cache busting.
assert.ok(html.includes('<script src="/nuke-picker.js?v=20261212nd1"><\/script>'), "nuke-picker.js cache-busted");
assert.ok(/<script src="\/nuke-history\.js\?v=20261212(n[dhm]|ud)\d+"><\/script>/.test(html), "nuke-history.js cache-busted");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
console.log("nuke delivery label checks passed (" + weapons.length + " weapons)");
weapons.forEach((w) => console.log("  " + w.id + " -> " + P.deliveryMethod(w)));
