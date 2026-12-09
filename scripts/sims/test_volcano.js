/* Model checks for the volcano simulator. No browser. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/volcano-sim.js"));
const M = global.GsaVolcanoSim.model;
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../../globalstatus/sims/volcano.json"), "utf8"));

assert.strictEqual(data.calibration.btFactor, M.btK);
assert.strictEqual(data.calibration.pyle, M.pyle);
assert.deepStrictEqual(data.rates.cm10, M.rates.cm10);
assert.deepStrictEqual(data.presets.map((p) => p.id), M.presets.map((p) => p.id));

const pin = M.scenario({ vei: 6, volumeKm3: 3.9, windMs: 0 });
assert.ok(pin.oneCmAreaKm2 > 58000 && pin.oneCmAreaKm2 < 65000, "pinatubo 1 cm " + pin.oneCmAreaKm2);
assert.ok(pin.oneCmAreaKm2 > 61500 / 2 && pin.oneCmAreaKm2 < 61500 * 2);
const pin2 = M.radiusKm(M.deposit(3.9), 2e-5, 1);
const pin2Area = Math.PI * pin2 * pin2;
assert.ok(pin2Area > 36100 / 2 && pin2Area < 36100 * 2, "pinatubo 2 cm " + pin2Area);
assert.strictEqual(M.pdcKm(6), 16);

const msh = M.scenario({ vei: 5, volumeKm3: 1.1, windMs: 0 });
assert.ok(msh.oneCmAreaKm2 > 12500 && msh.oneCmAreaKm2 < 50000, "msh 1 cm " + msh.oneCmAreaKm2);
const r20 = M.radiusKm(M.deposit(1.1), 2e-4, 1);
const a20 = Math.PI * r20 * r20;
assert.ok(a20 > 100, "single slope stays well above the 16 km2 thick-ash patch " + a20);

assert.ok(M.scenario({ vei: 6 }).oneCmAreaKm2 > M.scenario({ vei: 4 }).oneCmAreaKm2 * 5);

const ax = M.axes(100, 16);
assert.ok(ax.upKm <= ax.downKm * 0.1 + 1e-6, "upwind " + ax.upKm + " down " + ax.downKm);
assert.ok(Math.abs(ax.aKm * ax.bKm - 100 * 100) < 1e-6);
const calm = M.axes(40, 0);
assert.strictEqual(calm.upKm, calm.downKm);
const east = M.ring(0, 0, 90, 50, 16);
const west = M.ring(0, 0, 270, 50, 16);
assert.strictEqual(east[0][0], east[east.length - 1][0]);
assert.ok(Math.max(...east.map((p) => p[0])) > 0.4);
assert.ok(Math.min(...west.map((p) => p[0])) < -0.4);

const early = M.scenario({ vei: 5, volumeKm3: 1.1, frac: 0.25, windMs: 10 });
const late = M.scenario({ vei: 5, volumeKm3: 1.1, frac: 1, windMs: 10 });
assert.ok(early.bands.cm1.km < late.bands.cm1.km);

const roof = { pdc: 0, cm30: 0, cm10: 600000, cm1: 600000, mm1: 600000 };
const full = { pdc: 1, cm30: 1, cm10: 1, cm1: 1, mm1: 1 };
const roofToll = M.toll(roof, full, false);
assert.ok(roofToll.deathsLo <= 189 && roofToll.deathsHi >= 189, JSON.stringify(roofToll));

const city = { pdc: 100000, cm30: 80000, cm10: 500000, cm1: 2000000, mm1: 5000000 };
const open = M.toll(city, full, false);
const gone = M.toll(city, full, true);
assert.ok(open.deathsLo > 0 && open.deathsHi > open.deathsLikely && open.deathsLikely > open.deathsLo);
assert.ok(gone.deathsHi < open.deathsHi * 0.25, "evac " + gone.deathsHi + " vs " + open.deathsHi);
assert.ok(gone.displacedHi > open.displacedHi);
assert.ok(open.injuredHi > open.deathsHi * 0.2);
assert.ok(open.destroyedHi > 0 && open.usdHi > open.usdLo);
const partial = M.toll(city, { pdc: 0.25, cm30: 0.2, cm10: 0.2, cm1: 0.2, mm1: 0.2 }, false);
assert.ok(partial.deathsHi < open.deathsHi);
assert.ok(partial.people < open.people);
const bigger = M.toll({ pdc: 200000, cm30: 160000, cm10: 900000, cm1: 4000000, mm1: 9000000 }, full, false);
assert.ok(bigger.usdHi > open.usdHi);
assert.strictEqual(M.toll({}, full, false).deathsHi, 0);

const tambora = M.scenario({ vei: 7, volumeKm3: 0 });
assert.ok(Math.abs(tambora.volumeKm3 - M.classVolume(7)) < 1e-6);
assert.ok(!tambora.surveyed);
assert.ok(M.scenario({ vei: 5, volumeKm3: 1.1 }).surveyed);

console.log("pinatubo 1 cm km2", Math.round(pin.oneCmAreaKm2));
console.log("pinatubo 2 cm km2", Math.round(pin2Area));
console.log("msh 1 cm km2", Math.round(msh.oneCmAreaKm2));
console.log("msh 20 cm km2", Math.round(a20));
console.log("volcano checks passed");
