/* Model checks for the dam-break simulator. No browser. */
const assert = require("assert");
const path = require("path");
global.window = global;
require(path.join(__dirname, "../../globalstatus/sim-common.js"));
require(path.join(__dirname, "../../globalstatus/flood-grid.js"));
require(path.join(__dirname, "../../globalstatus/dambreak-sim.js"));
const M = global.GsaDamBreakSim.model;

const teton = M.presetById("teton");
const tOpen = M.opening(teton.volumeM3, teton.heightM, teton.mode);
const tetonCfs = tOpen.Qp / M.CFS;
assert(tetonCfs > 1e6 && tetonCfs < 4e6, "Teton peak order " + tetonCfs);
assert(Math.abs(tetonCfs - 2.3e6) / 2.3e6 < 0.5, "Teton within 50% of 2.3e6 cfs");

const john = M.presetById("johnstown");
const jOpen = M.opening(john.volumeM3, john.heightM, john.mode);
assert(jOpen.Qp > 2000 && jOpen.Qp < 15000, "Johnstown peak order " + jOpen.Qp);

const mal = M.presetById("malpasset");
const mOpen = M.opening(mal.volumeM3, mal.heightM, mal.mode);
assert(mOpen.Qp > 5000 && mOpen.Qp < 80000, "Malpasset formula peak " + mOpen.Qp);

const ban = M.presetById("banqiao");
const bOpen = M.opening(ban.volumeM3, ban.heightM, ban.mode);
assert(bOpen.Qp > 7000 && bOpen.Qp < 78100 * 10, "Banqiao peak order " + bOpen.Qp);

const hyp = M.opening(100e6, 50, "overtop");
assert(M.opening(200e6, 50, "overtop").Qp > hyp.Qp, "volume raises the peak");
assert(M.opening(100e6, 80, "overtop").Qp > hyp.Qp, "height raises the peak");
assert(M.opening(100e6, 50, "overtop").widthM > M.opening(100e6, 50, "seepage").widthM, "overtopping is wider");

const cols = 36;
const rows = 11;
const cellKm = 1;
const heights = new Float64Array(cols * rows);
const people = new Float64Array(cols * rows);
for (let r = 0; r < rows; r += 1) {
  for (let c = 0; c < cols; c += 1) {
    const idx = r * cols + c;
    heights[idx] = (200 - c * 4) + Math.abs(r - 5) * 30;
    if (c >= 8 && c <= 16 && r >= 4 && r <= 6) people[idx] = 400;
  }
}
const seed = 5 * cols + 1;
const routed = M.route(heights, cols, rows, seed, hyp, cellKm);
assert(routed.path.length > 8, "path walked downhill");
assert(routed.path[routed.path.length - 1] % cols > routed.path[0] % cols, "path moved down the valley");
assert(routed.stored <= hyp.volumeM3 + 1, "storage stays within the reservoir");
assert(routed.stored + routed.volumeLeft <= hyp.volumeM3 + 1, "volume is conserved");
assert(routed.Qend < hyp.Quse, "the peak drops as water is left behind");

heights[20] = 0;
const routed2 = M.route(heights, cols, rows, seed, hyp, cellKm);
assert(!(routed2.depth[20] > 0), "a pit behind the ridge stays dry");

const none = M.impactsCells(routed, people, Infinity, "none");
const warned = M.impactsCells(routed, people, Infinity, "h2");
const early = M.impactsCells(routed, people, 0, "none");
assert.strictEqual(none.people, 3600);
assert.deepStrictEqual(
  [none.deathsLo, none.deathsLikely, none.deathsHi].map(Math.round),
  [108, 540, 1260]
);
assert.deepStrictEqual(
  [warned.deathsLo, warned.deathsLikely, warned.deathsHi].map(Math.round),
  [7, 72, 216]
);
assert(none.destroyedHi > 0 && none.usdHi > none.usdLo && none.usdLo > 0, "buildings and dollars");
assert(early.people < none.people, "the clock reaches more people later");
assert(Math.abs(none.destroyedHi - warned.destroyedHi) < 1, "warning does not change buildings");
assert(none.displacedHi === none.people && none.displacedLo > 0 && none.displacedLo <= none.displacedHi);

const grid = { cols: cols, rows: rows, cellKm: cellKm };
const stat = {
  status: "ok",
  classes: [
    { id: "shallow", people: 0, areaKm2: 0 },
    { id: "wade", people: 0, areaKm2: 0 },
    { id: "deep", people: 0, areaKm2: 0 },
    { id: "severe", people: none.people, areaKm2: 9 }
  ]
};
const viaStat = M.countsFromStat(routed, stat, grid, Infinity, "none");
assert(Math.abs(viaStat.people - none.people) < 1, "stat path keeps the people");
assert(viaStat.deathsHi > viaStat.deathsLo, "stat path has a death range");

console.log(JSON.stringify({
  tetonCfs: Math.round(tetonCfs),
  johnQp: Math.round(jOpen.Qp),
  malQp: Math.round(mOpen.Qp),
  banQp: Math.round(bOpen.Qp),
  hypQp: Math.round(hyp.Qp),
  people: none.people,
  deathsNone: [none.deathsLo, none.deathsLikely, none.deathsHi].map(Math.round),
  deathsWarn: [warned.deathsLo, warned.deathsLikely, warned.deathsHi].map(Math.round),
  usd: [Math.round(none.usdLo), Math.round(none.usdHi)],
  earlyPeople: early.people
}));
console.log("dambreak checks passed");
