/* Model checks for the flood and sea-level simulator. No browser. */
const assert = require("assert");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/flood-grid.js"));
require(path.join(__dirname, "../../globalstatus/flood-sim.js"));
const M = global.GsaFloodSim.model;

function coastGrid() {
  const cols = 24;
  const rows = 8;
  const lat = 29.2;
  const lon = -95;
  const cellKm = 1;
  const dLat = cellKm / 111.32;
  const dLon = cellKm / (111.32 * Math.cos(lat * Math.PI / 180));
  const heights = new Float64Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let h = 6;
      if (c === 0) h = -2;
      else if (c <= 3) h = 0.2;
      else if (c <= 6) h = 1.4;
      else if (c <= 8) h = 8;
      else if (c <= 11) h = 0.2;
      heights[r * cols + c] = h;
    }
  }
  return {
    west: lon,
    east: lon + cols * dLon,
    north: lat + (rows * dLat) / 2,
    south: lat - (rows * dLat) / 2,
    cols: cols,
    rows: rows,
    heights: heights
  };
}

function wetCols(result, cols) {
  const found = {};
  for (let i = 0; i < result.depth.length; i += 1) {
    if (result.depth[i] > 0) found[i % cols] = true;
  }
  return found;
}

assert.deepStrictEqual(M.PRESETS.map(function (p) { return p.m; }), [0.3, 0.5, 1, 1.5, 2]);
assert.strictEqual(M.presetFor(1).id, "mid");
assert.strictEqual(M.presetFor(1.2), null);
assert.strictEqual(M.waterFraction("slow", 0), 0);
assert.strictEqual(M.waterFraction("slow", 1), 1);
assert.ok(Math.abs(M.waterFraction("slow", (2100 - 2025) / (2150 - 2025)) - 1) < 1e-9);
assert.ok(Math.abs(M.waterFraction("slow", 0.3) - 0.5) < 1e-9, "year 2062.5 is halfway to 2100");
assert.strictEqual(M.waterFraction("sudden", 0), 0);
assert.ok(Math.abs(M.waterFraction("sudden", 1.5 / 6) - 0.5) < 1e-9);
assert.strictEqual(M.waterFraction("sudden", 1), 1);
assert.strictEqual(M.riseClass(1), "slow");
assert.strictEqual(M.riseClass(1.5), "fast");
assert.strictEqual(M.riseClass(2), "fast");

const grid = coastGrid();
const one = M.flood(grid, { levelM: 1, fraction: 1 });
const two = M.flood(grid, { levelM: 2, fraction: 1 });
const wet1 = wetCols(one, grid.cols);
const wet2 = wetCols(two, grid.cols);
console.log("area 1 m", one.landAreaKm2.toFixed(2), "2 m", two.landAreaKm2.toFixed(2));
assert.ok(wet1[1] && wet1[3] && !wet1[4], "1 m stays on the low shelf");
assert.ok(!wet1[10] && !wet1[11], "the blocked hollow stays dry at 1 m");
assert.ok(wet2[4] && wet2[6], "2 m reaches the higher shelf");
assert.ok(!wet2[10] && !wet2[11], "the blocked hollow stays dry at 2 m");
assert.ok(two.landAreaKm2 > one.landAreaKm2 * 1.4, "area grows with the level");
assert.ok(!(one.depth[0] > 0), "open water is not painted");

const early = M.flood(grid, { levelM: 2, fraction: 0 });
assert.strictEqual(early.landAreaKm2, 0);

const slow = M.impacts({
  mode: "slow", levelM: 1, evac: 0,
  classes: [{ depthM: 0.6, people: 10000 }]
});
const slowEvac = M.impacts({
  mode: "slow", levelM: 1, evac: 0.9,
  classes: [{ depthM: 0.6, people: 10000 }]
});
console.log("slow deaths", slow.deathsHi, "displaced", slow.displacedLo.toFixed(0), slow.displacedHi.toFixed(0), "usd", slow.usdLo.toFixed(0));
assert.strictEqual(slow.deathsLo, 0);
assert.strictEqual(slow.deathsHi, 0);
assert.strictEqual(slow.deathsLikely, 0);
assert.strictEqual(slow.injuredHi, 0);
assert.ok(slow.displacedHi > slow.displacedLo && slow.displacedLo > 0);
assert.ok(slow.usdHi > slow.usdLo && slow.usdLo > 1e9);
assert.strictEqual(slowEvac.deathsHi, 0);
assert.ok(slowEvac.displacedLo > slow.displacedLo, "evacuation raises the slow displaced low end");
assert.ok(Math.abs(slowEvac.destroyedHi - slow.destroyedHi) < 1e-6);
assert.ok(Math.abs(slowEvac.usdHi - slow.usdHi) < 1);

const sudden = M.impacts({
  mode: "sudden", levelM: 2, evac: 0,
  classes: [{ depthM: 2, people: 10000 }]
});
const suddenEvac = M.impacts({
  mode: "sudden", levelM: 2, evac: 0.9,
  classes: [{ depthM: 2, people: 10000 }]
});
const suddenSmall = M.impacts({
  mode: "sudden", levelM: 1, evac: 0,
  classes: [{ depthM: 1.2, people: 5000 }]
});
const suddenFast = M.impacts({
  mode: "sudden", levelM: 2, evac: 0,
  classes: [{ depthM: 1.2, people: 5000 }]
});
const doubled = M.impacts({
  mode: "sudden", levelM: 2, evac: 0,
  classes: [{ depthM: 2, people: 20000 }]
});
console.log("sudden", sudden.deathsLo.toFixed(1), sudden.deathsHi.toFixed(1), "evac", suddenEvac.deathsHi.toFixed(1), "fast vs slow", suddenFast.deathsHi.toFixed(1), suddenSmall.deathsHi.toFixed(1));
assert.ok(sudden.deathsHi > sudden.deathsLo && sudden.deathsLo > 0);
assert.ok(sudden.injuredHi > 0);
assert.ok(sudden.usdHi > sudden.usdLo && sudden.usdLo > 0);
assert.ok(suddenEvac.deathsHi < sudden.deathsHi * 0.2, "evacuation lowers sudden deaths");
assert.ok(suddenEvac.injuredHi < sudden.injuredHi);
assert.ok(Math.abs(sudden.destroyedHi - suddenEvac.destroyedHi) < 1, "buildings ignore evacuation");
assert.ok(Math.abs(sudden.usdHi - suddenEvac.usdHi) < 1);
assert.ok(suddenFast.deathsHi > suddenSmall.deathsHi, "a faster rise raises the high end");
assert.ok(Math.abs(doubled.deathsHi - sudden.deathsHi * 2) < 1e-6);

const box = M.windowBox(-94.8, 29.3);
const midLat = (box.south + box.north) / 2;
const widthKm = Math.abs(box.east - box.west) * Math.PI / 180 * 6371 * Math.cos(midLat * Math.PI / 180);
assert.ok(widthKm > 70 && widthKm < 90, "window is about 80 km, got " + widthKm.toFixed(1));

console.log("flood checks passed");
