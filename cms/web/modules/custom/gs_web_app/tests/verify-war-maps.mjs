#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const GWH = path.join(ROOT, "assets", "globalwarhistory");
const layers = JSON.parse(fs.readFileSync(path.join(GWH, "data", "layers.json"), "utf8"));

const EXPECTED_NEW_US = [
  "cp-king-philips-war",
  "cp-french-and-indian-war",
];
const EXPECTED_NEW_GLOBAL = [
  "cp-wars-of-the-diadochi",
  "cp-punic-wars",
  "cp-maccabean-revolt",
  "cp-pompeys-eastern-campaign",
  "cp-roman-conquest-of-gaul",
  "cp-roman-civil-wars",
  "cp-jewish-roman-war",
  "cp-bar-kokhba-revolt",
  "cp-three-kingdoms-wars",
  "cp-fall-of-western-roman-empire",
  "cp-justinians-wars",
  "cp-early-islamic-conquests",
  "cp-reconquista",
  "cp-wars-of-charlemagne",
  "cp-viking-invasions",
  "cp-norman-conquest",
  "cp-the-crusades",
  "cp-mongol-invasions",
  "cp-hundred-years-war",
  "cp-ottoman-conquest-and-constantinople",
  "cp-wars-of-the-roses",
  "cp-sengoku-period-wars",
  "cp-spanish-conquest-of-the-americas",
  "cp-thirty-years-war",
  "cp-english-civil-war",
];
const ALL_NEW = [...EXPECTED_NEW_US, ...EXPECTED_NEW_GLOBAL];

const byId = new Map(layers.map((l, idx) => [l.id, { ...l, idx }]));

// 1. All 27 new war maps exist in layers.json and have valid data files & images.
const hashes = new Set();
let totalStops = 0;
for (const id of ALL_NEW) {
  const entry = byId.get(id);
  assert.ok(entry, "Missing layer in layers.json: " + id);
  assert.equal(entry.group, "History", id + " must be in History group");
  assert.equal(entry.file, "/globalwarhistory-web/data/layers/" + id + ".json");
  assert.equal(typeof entry.start, "number", id + " must have numeric start year");

  const dataPath = path.join(GWH, "data", "layers", id + ".json");
  assert.ok(fs.existsSync(dataPath), "Missing layer data file: " + dataPath);
  const stops = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  assert.ok(Array.isArray(stops) && stops.length >= 9, id + " must have >= 9 stops");
  assert.equal(entry.count, stops.length, id + " count mismatch");
  totalStops += stops.length;

  for (const s of stops) {
    assert.ok(Array.isArray(s) && s.length === 6, "Invalid stop tuple in " + id);
    const [lat, lon, title, loc, date, desc] = s;
    assert.ok(typeof lat === "number" && lat >= -90 && lat <= 90, "Bad lat in " + id);
    assert.ok(typeof lon === "number" && lon >= -180 && lon <= 180, "Bad lon in " + id);
    assert.ok(title && loc && date && desc, "Missing text fields in " + id);
  }

  const imgPath = path.join(GWH, "img", "layers", "layer-" + id + ".jpg");
  assert.ok(fs.existsSync(imgPath), "Missing card image: " + imgPath);
  const buf = fs.readFileSync(imgPath);
  assert.ok(buf.length > 5000, "Image too small: " + imgPath);
  // JPEG magic bytes
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
  const sha = crypto.createHash("sha256").update(buf).digest("hex");
  assert.ok(!hashes.has(sha), "Duplicate image hash for " + id);
  hashes.add(sha);
}

// 2. US / North America war maps come before Global war maps, and each group is in strict earliest-date order.
for (let i = 1; i < EXPECTED_NEW_US.length; i++) {
  const prev = byId.get(EXPECTED_NEW_US[i - 1]);
  const curr = byId.get(EXPECTED_NEW_US[i]);
  assert.ok(prev.idx < curr.idx, "US order violated: " + prev.id + " vs " + curr.id);
  assert.ok(prev.start < curr.start, "US start year violated: " + prev.id + " vs " + curr.id);
}
assert.ok(
  byId.get("cp-french-and-indian-war").idx < byId.get("cp-american-revolution-battle-sites").idx,
  "French and Indian War (1754) must precede American Revolution (1775)"
);
assert.ok(
  byId.get("cp-american-civil-war-part-2").idx < byId.get("cp-campaigns-of-alexander-the-great").idx,
  "US war maps must precede Global war maps"
);
assert.ok(
  byId.get("cp-campaigns-of-alexander-the-great").idx < byId.get("cp-wars-of-the-diadochi").idx,
  "Alexander the Great must precede Wars of the Diadochi"
);
for (let i = 1; i < EXPECTED_NEW_GLOBAL.length; i++) {
  const prev = byId.get(EXPECTED_NEW_GLOBAL[i - 1]);
  const curr = byId.get(EXPECTED_NEW_GLOBAL[i]);
  assert.ok(prev.idx < curr.idx, "Global order violated: " + prev.id + " vs " + curr.id);
  assert.ok(prev.start < curr.start, "Global start year violated: " + prev.id + " vs " + curr.id);
}
assert.ok(
  byId.get("cp-english-civil-war").idx < byId.get("napoleonic").idx,
  "English Civil War (1642) must precede Napoleonic Wars (1796)"
);

console.log(`PASS: Verified ${ALL_NEW.length} war maps (${totalStops} stops), strict US-first & earliest-date order, and ${hashes.size} unique JPEG card images.`);
