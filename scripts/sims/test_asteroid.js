/* Model checks for the asteroid simulator. No browser. */
const assert = require("assert");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/asteroid-sim.js"));
const M = global.GsaAsteroidSim.model;

function hit(id) {
  const p = M.presets.find((x) => x.id === id);
  return M.impact(p);
}
function ground(id, key) {
  return M.rings(hit(id))[key].groundKm;
}

const che = M.rings(hit("chelyabinsk"));
assert.strictEqual(che.psi20.groundKm, 0);
assert.strictEqual(che.psi5.groundKm, 0);
assert.ok(che.glass.groundKm >= 20 && che.glass.groundKm <= 40, "chely glass " + che.glass.groundKm);
assert.strictEqual(che.glassWide, true);
const cheToll = M.toll({ psi20: 0, psi5: 0, psi1: 0, glass: 1e6 }, { psi20: 1, psi5: 1, psi1: 1, glass: 1 }, true);
assert.strictEqual(cheToll.deathsLikely, 0);
assert.ok(cheToll.injuredLo < 1500 && cheToll.injuredHi > 1500, JSON.stringify(cheToll));

const tung = ground("tunguska", "psi1");
assert.ok(tung >= 25 && tung <= 30, "tunguska 1 psi " + tung);

const meteor = hit("meteor");
const craterKm = meteor.craterM / 1000;
assert.ok(craterKm > 1.2 * 0.7 && craterKm < 1.2 * 1.3, "meteor crater " + craterKm);
assert.strictEqual(meteor.mode, "surface");

function city(d, speed, density) {
  const h = M.impact({ diameterM: d, density: density, speedKms: speed, angleDeg: 45 });
  const rg = M.rings(h);
  const people = {
    psi20: 8000 * Math.PI * rg.psi20.groundKm ** 2,
    psi5: 8000 * Math.PI * rg.psi5.groundKm ** 2,
    psi1: 5000 * Math.PI * rg.psi1.groundKm ** 2,
    glass: 2000 * Math.PI * rg.glass.groundKm ** 2
  };
  return { h: h, rg: rg, t: M.toll(people, null, rg.glassWide) };
}
const a = city(100, 20, 3000);
const b = city(50, 20, 3000);
const c = city(100, 12, 3000);
const d = city(100, 20, 1500);
assert.ok(a.rg.psi5.groundKm > 0 && a.t.deathsHi > 0 && a.t.injuredHi > 0);
assert.ok(a.t.destroyedHi > 0 && a.t.usdHi > a.t.usdLo);
assert.ok(a.t.deathsHi > b.t.deathsHi, "diameter");
assert.ok(a.h.energyKt > c.h.energyKt, "speed");
assert.ok(a.h.energyKt > d.h.energyKt, "density");
assert.ok(a.t.usdHi !== d.t.usdHi);

const ocean = M.impact({ diameterM: 100, density: 3000, speedKms: 20, angleDeg: 45 });
assert.ok(ocean.energyKt > 0);
const partial = M.toll({ psi20: 100, psi5: 400, psi1: 1000, glass: 2000 }, { psi20: 0.25, psi5: 0.25, psi1: 0.25, glass: 0.25 }, false);
const full = M.toll({ psi20: 100, psi5: 400, psi1: 1000, glass: 2000 }, null, false);
assert.ok(partial.deathsHi < full.deathsHi);

console.log("asteroid checks passed");
console.log(JSON.stringify({
  chely: { burstKm: che.altitudeKm, glassKm: che.glass.groundKm, kt: hit("chelyabinsk").energyKt },
  tunguskaKm: tung,
  meteorKm: craterKm,
  city100: { kt: a.h.energyKt, psi5: a.rg.psi5.groundKm, deathsHi: a.t.deathsHi }
}, null, 2));
