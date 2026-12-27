/* Model checks for the wildfire simulator. No browser. */
const assert = require("assert");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/wildfire-sim.js"));
const M = global.GsaWildfireSim.model;

function at(fuel, wind, moisture, slope) {
  return M.spread({ fuel: fuel, windMph: wind, moisture: moisture || "moderate", slope: slope || "flat" });
}

const m1 = at("grass", 5);
const m3 = at("tall", 5);
const m4 = at("chaparral", 5);
const m8 = at("litter", 5);
const m10 = at("understory", 5);
console.log("model1", m1.chainsPerHour.toFixed(2), m1.flameFt.toFixed(2), "sav", m1.sav.toFixed(1));
console.log("model3", m3.chainsPerHour.toFixed(2), m3.flameFt.toFixed(2));
console.log("model4", m4.chainsPerHour.toFixed(2), m4.flameFt.toFixed(2), "sav", m4.sav.toFixed(1), "lim", m4.limited);
console.log("model8", m8.chainsPerHour.toFixed(2), m8.flameFt.toFixed(2), "sav", m8.sav.toFixed(1));
console.log("model10", m10.chainsPerHour.toFixed(2), m10.flameFt.toFixed(2), "sav", m10.sav.toFixed(1));

assert.ok(m1.chainsPerHour > 74 && m1.chainsPerHour < 88, "grass " + m1.chainsPerHour);
assert.ok(m1.flameFt > 3.5 && m1.flameFt < 4.6);
assert.ok(m3.chainsPerHour > 96 && m3.chainsPerHour < 110);
assert.ok(m3.flameFt > 11 && m3.flameFt < 13);
assert.ok(m4.chainsPerHour > 65 && m4.chainsPerHour < 82, "chaparral " + m4.chainsPerHour);
assert.ok(m4.flameFt > 17 && m4.flameFt < 21);
assert.ok(m8.chainsPerHour > 1.3 && m8.chainsPerHour < 2.1, "litter " + m8.chainsPerHour);
assert.ok(m8.flameFt > 0.8 && m8.flameFt < 1.2);
assert.ok(m10.chainsPerHour > 7 && m10.chainsPerHour < 8.8);
assert.ok(m10.flameFt > 4.2 && m10.flameFt < 5.4);
assert.ok(Math.abs(m4.sav - 1739) < 5);
assert.ok(Math.abs(m8.sav - 1889) < 5);
assert.ok(Math.abs(m10.sav - 1764) < 5);
assert.ok(Math.abs(m1.sav - 3500) < 1);
assert.ok(!m1.limited && !m8.limited);
assert.ok(m1.chainsPerHour > m8.chainsPerHour * 20, "grass faster than timber litter");

const dry = at("grass", 5, "dry");
const humid = at("grass", 5, "humid");
assert.ok(dry.chainsPerHour > m1.chainsPerHour);
assert.ok(humid.chainsPerHour < m1.chainsPerHour);
const steep = at("grass", 5, "moderate", "steep");
assert.ok(steep.chainsPerHour > m1.chainsPerHour);
const fast = at("grass", 30);
const slowWind = at("grass", 5);
assert.ok(fast.kmPerHour > slowWind.kmPerHour);
assert.ok(fast.limited);
assert.ok(fast.kmPerHour > 3 && fast.kmPerHour < 5, "grass 30 mph " + fast.kmPerHour);
console.log("grass 30 mph km/h", fast.kmPerHour.toFixed(2), "limited", fast.limited);
console.log("litter 30 mph km/h", at("litter", 30).kmPerHour.toFixed(2));
assert.ok(at("litter", 30).kmPerHour < fast.kmPerHour / 10);

assert.strictEqual(M.lengthToBreadth(0), 1);
assert.strictEqual(M.lengthToBreadth(5), 3.5);
const calm = at("grass", 0);
const ell0 = M.ellipseAt(calm, 2);
assert.ok(ell0.circle);
assert.ok(Math.abs(ell0.forwardKm - calm.kmPerHour * 2) < 1e-6);
const ell5 = M.ellipseAt(Object.assign({}, m1, { windMph: 5 }), 2);
assert.ok(Math.abs(ell5.lb - 3.5) < 1e-9);
assert.ok(ell5.backKm < ell5.forwardKm);
const east = M.ring(0, 40, 90, ell5);
const west = M.ring(0, 40, 270, ell5);
assert.ok(east.length > 4);
assert.strictEqual(east[0][0], east[east.length - 1][0]);
assert.ok(Math.max(...east.map((p) => p[0])) > 0);
assert.ok(Math.min(...west.map((p) => p[0])) < 0);

const city = M.toll(30000, { fuel: "chaparral", windMph: 30, warned: false });
const warned = M.toll(30000, { fuel: "chaparral", windMph: 30, warned: true });
const rural = M.toll(15, { fuel: "litter", windMph: 5, warned: false });
const shortRun = M.toll(10000, { fuel: "grass", windMph: 10, warned: false });
const longPeople = M.toll(40000, { fuel: "grass", windMph: 10, warned: false });
console.log("city deaths", city.deathsLo.toFixed(1), city.deathsHi.toFixed(1), "bldg", city.destroyedHi.toFixed(0), "usd", city.usdHi.toFixed(0));
console.log("warned deaths", warned.deathsHi.toFixed(1), "displaced", warned.displacedHi.toFixed(0));
console.log("rural deathsHi", rural.deathsHi.toFixed(4));
assert.ok(city.deathsLo < 85 && city.deathsHi > 85, "Camp order");
assert.ok(city.destroyedHi > 1000 && city.destroyedHi < 20000);
assert.ok(warned.deathsHi < city.deathsHi * 0.5);
assert.ok(warned.displacedHi > city.displacedHi);
assert.strictEqual(warned.destroyedHi, city.destroyedHi);
assert.ok(rural.deathsHi < 0.5);
assert.ok(city.usdHi > city.usdLo && city.usdHi > 0);
assert.strictEqual(city.dollarsYear, "2025");
assert.ok(longPeople.usdHi > shortRun.usdHi);
assert.ok(longPeople.deathsHi > shortRun.deathsHi);

const half = M.peopleAt([{ frac: 0.2, people: 100 }, { frac: 1, people: 1000 }], 0.6);
assert.ok(half > 100 && half < 1000);
const early = M.ellipseAt(m1, 2);
const late = M.ellipseAt(m1, 8);
assert.ok(late.areaKm2 > early.areaKm2 * 10);

console.log("wildfire checks passed");
