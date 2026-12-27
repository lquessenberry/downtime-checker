/* Model checks for the hurricane surge simulator. No browser. */
const assert = require("assert");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/flood-grid.js"));
require(path.join(__dirname, "../../globalstatus/hurricane-sim.js"));
const M = global.GsaHurricaneSim.model;
const FG = global.GsaFloodGrid.model;

function flatGrid(surgeHeading) {
  const cols = 80;
  const rows = 56;
  const cellKm = 1;
  const lon = -90;
  const lat = 29.2;
  const dLat = cellKm / 111.32;
  const dLon = cellKm / (111.32 * Math.cos(lat * Math.PI / 180));
  const landCol = 4;
  const landRow = 28;
  const west = lon - (landCol + 0.5) * dLon;
  const north = lat + (landRow + 0.5) * dLat;
  const grid = {
    west: west,
    east: west + cols * dLon,
    north: north,
    south: north - rows * dLat,
    cols: cols,
    rows: rows,
    heights: new Float64Array(cols * rows)
  };
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) grid.heights[r * cols + c] = c < landCol ? -3 : 0.05;
  }
  return { grid: grid, origin: { lon: lon, lat: lat }, heading: surgeHeading || 90 };
}

function runFlat(surgeM, speed, heading) {
  const g = flatGrid(heading || 90);
  const flooded = M.flood(g.grid, {
    lon: g.origin.lon, lat: g.origin.lat, headingDeg: g.heading,
    surgeM: surgeM, speedMph: speed == null ? 12 : speed, hour: 0
  });
  return {
    reach: M.farthestInlandKm(g.grid, flooded.depth, g.origin, g.heading),
    area: flooded.landAreaKm2,
    flooded: flooded
  };
}

const cat4 = M.catById(4);
const cat5 = M.catById(5);
const cat1 = M.catById(1);
assert.ok(M.feet(cat4.typicalM) > 13 && M.feet(cat4.typicalM) < 18, "cat4 feet " + M.feet(cat4.typicalM));
assert.ok(M.feet(cat1.typicalM) > 4 && M.feet(cat1.typicalM) < 5);
assert.ok(M.feet(cat5.typicalM) > 18, "cat5 is above the open floor");
assert.strictEqual(M.rangeText(cat5), "over 18 ft");
assert.strictEqual(M.riseClass(cat1.typicalM), "slow");
assert.strictEqual(M.riseClass(cat4.typicalM), "fast");
assert.ok(Math.abs(M.flatReachKm(8) - 15) < 0.01, "8 m reaches 15 km on flat ground");
assert.ok(M.surgeFraction(0) === 1);
assert.ok(Math.abs(M.surgeFraction(-3) - 0.2) < 1e-9);
assert.ok(M.surgeFraction(-12) < 0.06);
assert.ok(M.lengthScaleKm(20) > M.lengthScaleKm(8));

const k8 = runFlat(8, 12, 90);
const k22 = runFlat(8, 12, 90);
console.log("flat8 reach", k8.reach.toFixed(2), "area", k8.area.toFixed(1), "L", M.lengthScaleKm(12).toFixed(1));
assert.ok(k8.reach > 10 && k8.reach < 20, "reach " + k8.reach);
assert.ok(k22.reach < 20);

const slow = runFlat(8, 8, 90);
const fast = runFlat(8, 20, 90);
console.log("area speed", slow.area.toFixed(1), fast.area.toFixed(1), "reach", slow.reach.toFixed(2), fast.reach.toFixed(2));
assert.ok(fast.area > slow.area * 1.15, "faster storm covers more coast");
assert.ok(Math.abs(fast.reach - slow.reach) < 2, "peak height does not follow speed");

const cat4run = runFlat(cat4.typicalM, 12, 90);
console.log("cat4 reach", cat4run.reach.toFixed(2), "area", cat4run.area.toFixed(1));
assert.ok(cat4run.area > 20 && cat4run.area < k8.area);

function wetNorth(heading) {
  const g = flatGrid(heading);
  const flooded = M.flood(g.grid, {
    lon: g.origin.lon, lat: g.origin.lat, headingDeg: heading,
    surgeM: 8, speedMph: 12, hour: 0
  });
  let sum = 0;
  let n = 0;
  for (let i = 0; i < flooded.depth.length; i += 1) {
    if (!(flooded.depth[i] > 1) || !(g.grid.heights[i] > 0)) continue;
    const col = i % g.grid.cols;
    const row = (i - col) / g.grid.cols;
    const at = FG.cellCenter(g.grid, col, row);
    sum += at.lat - g.origin.lat;
    n += 1;
  }
  return n ? sum / n : 0;
}
const north90 = wetNorth(90);
const north270 = wetNorth(270);
console.log("wet centroid lat offset", north90.toFixed(3), north270.toFixed(3));
assert.ok(north90 * north270 < 0, "reversing the heading moves the deep water to the other side");

const katrinaPeople = [
  { depthM: 3, people: 248000 },
  { depthM: 6, people: 148000 }
];
const katrina = M.impacts({ surgeM: 8, evac: 0.9, classes: katrinaPeople });
const katrinaStay = M.impacts({ surgeM: 8, evac: 0, classes: katrinaPeople });
console.log("katrina evac", katrina.deathsLo.toFixed(0), katrina.deathsLikely.toFixed(0), katrina.deathsHi.toFixed(0), "usd", katrina.usdLo.toFixed(0), katrina.usdHi.toFixed(0));
console.log("katrina none", katrinaStay.deathsLo.toFixed(0), katrinaStay.deathsHi.toFixed(0), "bldg", katrina.destroyedHi.toFixed(0), katrinaStay.destroyedHi.toFixed(0));
assert.ok(katrina.deathsLo <= 1392 && katrina.deathsHi >= 1392, "katrina deaths span 1392");
assert.ok(katrina.deathsHi < 1392 * 20);
assert.ok(katrinaStay.deathsLo > katrina.deathsLo * 5, "evacuation lowers deaths");
assert.ok(Math.abs(katrina.destroyedHi - katrinaStay.destroyedHi) < 1, "buildings ignore evacuation");
assert.ok(katrina.usdHi > 125e9 / 3 && katrina.usdHi < 125e9 * 3, "katrina dollars " + katrina.usdHi);
assert.ok(katrina.usdLo > 0 && katrina.usdLo < katrina.usdHi);

const ike = M.impacts({
  surgeM: 20 * M.FT,
  evac: 0.9,
  classes: [{ depthM: 1.2, people: 100000 }]
});
console.log("ike", ike.deathsLo.toFixed(1), ike.deathsLikely.toFixed(1), ike.deathsHi.toFixed(1), "usd", ike.usdLo.toFixed(0), ike.usdHi.toFixed(0));
assert.ok(ike.deathsLo <= 21 && ike.deathsHi >= 21, "ike deaths span 21");
assert.ok(ike.usdHi > 29.52e9 / 2 && ike.usdHi < 29.52e9 * 2, "ike dollars " + ike.usdHi);

const none = M.impacts({ surgeM: 1, evac: 0, classes: [] });
assert.strictEqual(none.people, 0);
assert.strictEqual(none.deathsHi, 0);

const blockedGrid = flatGrid(90);
for (let r = 0; r < blockedGrid.grid.rows; r += 1) blockedGrid.grid.heights[r * blockedGrid.grid.cols + 10] = 40;
const blocked = M.flood(blockedGrid.grid, {
  lon: blockedGrid.origin.lon, lat: blockedGrid.origin.lat, headingDeg: 90,
  surgeM: 8, speedMph: 12, hour: 0
});
const past = 52 * blockedGrid.grid.cols + 20;
assert.ok(!(blocked.depth[past] > 0), "a ridge stops the water even when the surface is still high");
console.log("hurricane checks passed");
