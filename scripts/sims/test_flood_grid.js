/* Model checks for the flood grid. No browser and no terrain service. */
const assert = require("assert");
const path = require("path");
require(path.join(__dirname, "../../globalstatus/flood-grid.js"));
const M = global.GsaFloodGrid.model;

const city = M.planGrid({ west: -90.5, south: 29.8, east: -89.7, north: 30.2 }, 256);
assert.ok(city.cols <= 256 && city.rows <= 256);
assert.ok(city.cols >= 2 && city.rows >= 2);
assert.ok(city.widthKm <= 120 && city.heightKm <= 120);

const wide = M.planGrid({ west: -91, south: 29, east: -88, north: 31 }, 256);
assert.ok(wide.clamped);
assert.ok(wide.widthKm <= 120.01);
assert.ok(wide.heightKm <= 120.01);
assert.ok(wide.cols <= 256 && wide.rows <= 256);

assert.strictEqual(M.cellsForWidth(390), 160);
assert.strictEqual(M.cellsForWidth(1920), 256);
const phone = M.planGrid({ west: -90.2, south: 29.9, east: -89.8, north: 30.2 }, M.PHONE_CELLS);
assert.ok(phone.cols <= 160 && phone.rows <= 160);
assert.throws(() => M.planGrid({ west: 1, south: 0, east: 1, north: 1 }, 32));

const cols = 5;
const rows = 4;
const h = new Array(cols * rows).fill(10);
h[0] = -1;
h[1] = 0.4;
h[8] = -3;
const wet = M.fillHeights(h, cols, rows, 1, {});
assert.ok(wet.depth[0] > 1);
assert.strictEqual(wet.flooded[1], 1);
assert.strictEqual(wet.flooded[8], 0, "a pit that does not touch the sea stays dry");
assert.strictEqual(wet.flooded[2], 0);

const seeded = M.fillHeights(h, cols, rows, 1, { sea: false, seeds: [{ col: 3, row: 1 }] });
assert.strictEqual(seeded.flooded[8], 1, "a seed floods its own basin");
assert.strictEqual(seeded.flooded[0], 0);

const layout = M.tileLayout(200, 80);
assert.ok(layout.tiles <= 24);
assert.ok(layout.tiles >= 1);
const square = M.tileLayout(10, 10);
assert.ok(square.tiles <= 24);

assert.strictEqual(M.classOf(0), null);
assert.strictEqual(M.classOf(0.2), "shallow");
assert.strictEqual(M.classOf(1.2), "wade");
assert.strictEqual(M.classOf(3), "deep");
assert.strictEqual(M.classOf(8), "severe");

const ankle = M.fatalityFraction(0.1, "slow");
const chest = M.fatalityFraction(1.5, "slow");
const fast = M.fatalityFraction(1.5, "fast");
assert.ok(chest.hi > ankle.hi);
assert.ok(fast.hi > chest.hi);
assert.ok(chest.wide);
assert.ok(chest.lo <= chest.hi);
assert.ok(fast.hi <= 0.8);

const dryLoss = M.structureFraction(0);
const deepLoss = M.structureFraction(6);
assert.strictEqual(dryLoss.hi, 0);
assert.ok(deepLoss.hi > M.structureFraction(0.5).hi);
assert.ok(deepLoss.hi <= 0.9);
const shares = M.buildingShares(3);
assert.ok(shares.destHi <= 0.85);
assert.ok(shares.dmgHi >= shares.destHi);

const rgba = M.paintRgba(wet.depth, cols, rows);
assert.strictEqual(rgba[2 * 4 + 3], 0);
assert.ok(rgba[3] > 0);

const notes = M.NOTES.join("\n");
assert.ok(notes.indexOf("not a prediction") >= 0);
assert.ok(/levee/i.test(notes));
assert.ok(/wide range/i.test(notes));
assert.ok(!/\bWorld\b/.test(notes.replace("Cesium World Terrain", "")));
assert.ok(!/https?:\/\//.test(notes));

console.log("flood grid checks passed");
