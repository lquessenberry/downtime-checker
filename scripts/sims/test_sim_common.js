/* Node checks for sim-common.js. Not part of the site. */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function makeEl(doc, tag) {
  const el = {
    tagName: tag,
    id: "",
    className: "",
    hidden: false,
    textContent: "",
    innerHTML: "",
    style: {},
    attrs: {},
    children: [],
    parentNode: null,
    nextSibling: null,
    listeners: {},
    classList: {
      toggle(name, on) { el.className = on ? name : ""; }
    },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    appendChild(child) {
      child.parentNode = this;
      if (this.children.length) this.children[this.children.length - 1].nextSibling = child;
      this.children.push(child);
      doc.all.push(child);
      return child;
    },
    insertBefore(child, before) {
      child.parentNode = this;
      const at = this.children.indexOf(before);
      if (at < 0) return this.appendChild(child);
      this.children.splice(at, 0, child);
      doc.all.push(child);
      return child;
    },
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
    querySelectorAll() { return []; }
  };
  return el;
}

function makeDocument() {
  const doc = { all: [] };
  doc.body = makeEl(doc, "body");
  doc.all.push(doc.body);
  doc.createElement = (tag) => makeEl(doc, tag);
  doc.getElementById = (id) => doc.all.filter((n) => n.id === id)[0] || null;
  doc.querySelectorAll = () => [];
  return doc;
}

const doc = makeDocument();
const context = {
  window: null,
  document: doc,
  console,
  setTimeout,
  clearTimeout,
  Promise,
  Math,
  Number,
  Object,
  Array,
  String
};
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../../globalstatus/sim-common.js"), "utf8"), context);
const C = context.GsaSimCommon;
const R = context.GsaSimRegistry;
assert.ok(C && R, "globals missing");

assert.strictEqual(C.fmt(1200), "1,200");
assert.strictEqual(C.range(0, 0), "0");
assert.strictEqual(C.range(3, 8), "3–8");
assert.ok(C.usd(2.5e9).indexOf("billion") > 0);
assert.strictEqual(C.property.dollarsYear, "2025");
assert.strictEqual(C.property.homesPerPerson, 0.424);
assert.strictEqual(C.property.unitValueUsd, 360600);
assert.strictEqual(C.property.multiplierLo, 1.61);
assert.strictEqual(C.property.multiplierHi, 2.11);

const dmg = C.damage(1000, { destroyed: 0.5, damaged: 0.25, repair: 0.4 });
const homes = 1000 * 0.424;
const base = (homes * 0.5) * 360600 + (homes * 0.25) * 360600 * 0.4;
assert.ok(Math.abs(dmg.homes - homes) < 1e-9);
assert.ok(Math.abs(dmg.destroyedLo - homes * 0.5) < 1e-6);
assert.ok(Math.abs(dmg.usdLo - base * 1.61) < 1);
assert.ok(Math.abs(dmg.usdHi - base * 2.11) < 1);
assert.ok(dmg.usdHi > dmg.usdLo);

const rings = C.damage(null) ;
assert.strictEqual(rings, null);
const blast = C.damage({ psi20: 100, psi5: 100, psi1: 100 });
assert.ok(Math.abs(blast.people20 - 100) < 1e-9);
assert.ok(Math.abs(blast.people5) < 1e-9);
assert.ok(Math.abs(blast.destroyedLo - 42.4 * 0.95) < 1e-6);
assert.ok(blast.usdHi > blast.usdLo);
assert.strictEqual(blast.dollarsYear, "2025");

const html = C.counterHtml({
  people: 1000, deathsLo: 2, deathsHi: 5, injuredLo: 10, injuredHi: 20,
  displacedLo: 30, displacedHi: 40, destroyedLo: 8, destroyedHi: 12, damagedLo: 20, damagedHi: 30,
  usdLo: 1e6, usdHi: 2e6
}, "ok");
["People exposed", "Deaths", "Injured", "Displaced", "Buildings destroyed", "Buildings damaged", "Property damage", "not a prediction"].forEach((s) => {
  assert.ok(html.indexOf(s) >= 0, s);
});
assert.ok(!/https?:|www\./i.test(html));
assert.ok(!/\bWorld\b/.test(html));
const errHtml = C.counterHtml({}, "error");
assert.ok(errHtml.indexOf("data-sim-retry") >= 0);
assert.ok(errHtml.indexOf("Unavailable") >= 0);

const src = C.sourcesHtml([{ title: "See https://example.com/a", publisher: "NOAA www.noaa.gov" }]);
assert.ok(src.indexOf("https:") < 0 && src.indexOf("www.") < 0);
assert.ok(src.indexOf("NOAA") >= 0);

assert.strictEqual(R.register("tornado", { setActive() {} }), false);
assert.strictEqual(R.register("disease", { setActive() {} }), false);
assert.strictEqual(R.register("chembio", { setActive() {} }), false);
assert.strictEqual(R.register("effects", { setActive() {} }), false);
assert.deepStrictEqual(R.ids(), []);

let aOn = false;
let bOn = false;
const calls = [];
assert.strictEqual(R.register("alpha", {
  setActive(on) { aOn = on; calls.push("a" + on); },
  isOn() { return aOn; },
  clearAll() { aOn = false; calls.push("aclear"); },
  hideHud() { calls.push("ahide"); },
  ownsPick() { return true; },
  handleClick() { return true; },
  init() { calls.push("ainit"); }
}), true);
assert.strictEqual(R.register("beta", {
  setActive(on) { bOn = on; calls.push("b" + on); },
  isOn() { return bOn; }
}), true);
aOn = true;
R.offExcept("beta");
assert.strictEqual(aOn, false);
assert.strictEqual(bOn, false);
aOn = true;
bOn = false;
assert.strictEqual(R.anyOn(), true);
assert.strictEqual(R.ownsPick({}), true);
assert.strictEqual(R.handleClick({}), true);
R.hideAll();
R.initAll({});
assert.ok(calls.indexOf("ahide") >= 0 && calls.indexOf("ainit") >= 0);
R.clearAll();
assert.strictEqual(aOn, false);

context.GsaWorldPop = {
  densityInPolygon(ring) {
    if (ring === "fail") return Promise.reject(new Error("down"));
    if (ring === "flaky") {
      context.GsaWorldPop._tries = (context.GsaWorldPop._tries || 0) + 1;
      if (context.GsaWorldPop._tries < 3) return Promise.reject(new Error("try"));
      return Promise.resolve({ mean: 10, count: 4, people: 40 });
    }
    if (ring === "empty") return Promise.resolve({ mean: 0, count: 0, people: 0 });
    return Promise.resolve({ mean: 20, count: 5, people: 100 });
  },
  peopleInRadius() { return Promise.resolve(80); }
};

(async () => {
  const ok = await C.lookupPeople({
    waitMs: 0,
    pieces: [{ id: "a", ring: "ok", areaKm2: 2 }, { id: "b", ring: "ok", areaKm2: 3 }]
  });
  assert.strictEqual(ok.status, "ok");
  assert.strictEqual(ok.people, 20 * 2 + 20 * 3);

  const partial = await C.lookupPeople({
    waitMs: 0,
    pieces: [{ id: "a", ring: "ok", areaKm2: 2 }, { id: "b", ring: "fail", areaKm2: 4 }]
  });
  assert.strictEqual(partial.status, "partial");
  assert.ok(partial.people > 0);

  const retried = await C.lookupPeople({
    waitMs: 0,
    pieces: [{ id: "a", ring: "flaky", areaKm2: 1 }]
  });
  assert.strictEqual(retried.status, "ok");
  assert.strictEqual(retried.people, 10);

  const down = await C.lookupPeople({
    waitMs: 0,
    pieces: [{ id: "a", ring: "fail", areaKm2: 1 }, { id: "b", ring: "fail", areaKm2: 1 }]
  });
  assert.strictEqual(down.status, "error");

  const radius = await C.lookupPeople({ waitMs: 0, radius: { lon: 1, lat: 2, km: 5 } });
  assert.strictEqual(radius.status, "ok");
  assert.strictEqual(radius.people, 80);

  const ui = C.mount({ id: "sample", title: "Sample Simulator", icon: "<svg></svg>", disclaimer: "Illustrative estimate for public-safety education, not a prediction." });
  assert.ok(ui);
  assert.strictEqual(ui.hud.id, "sample-hud");
  assert.strictEqual(ui.go.textContent, "Run simulation");
  assert.strictEqual(ui.results.textContent, "Full results");
  assert.strictEqual(ui.clear.textContent, "Clear map");
  assert.ok(ui.play && ui.reset && ui.scrub && ui.reopen);
  ui.showCard("Results", "#0369a1", C.row("Deaths", "1–2") + C.sourcesHtml([{ title: "A paper", publisher: "NOAA" }]));
  assert.strictEqual(ui.card.hidden, false);
  assert.strictEqual(ui.hud.hidden, true);
  assert.ok(ui.cardBody.innerHTML.indexOf("http") < 0);
  ui.hideCard();
  assert.strictEqual(ui.card.hidden, true);

  const hazard = fs.readFileSync(path.join(__dirname, "../../globalstatus/hazard-sim.js"), "utf8");
  ["function registryOff", "function registered", "registryOff()", "R.hideAll", "R.clearAll", "R.initAll", "R.anyOn", "R.ownsPick", "R.handleClick"].forEach((s) => {
    assert.ok(hazard.indexOf(s) >= 0, "hazard-sim missing " + s);
  });
  assert.ok(hazard.indexOf('mode === "tornado"') >= 0);
  assert.ok(hazard.indexOf("GsaTornadoSim") >= 0);
  console.log("sim-common checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
