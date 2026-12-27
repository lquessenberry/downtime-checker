#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const assert = require("assert");

const root = path.resolve(__dirname, "..", "..");
const binPath = path.join(root, "globalstatus/layers-data/flight-paths/routes.bin.gz");
const metaPath = path.join(root, "globalstatus/layers-data/flight-paths/meta.json");
const jsPath = path.join(root, "globalstatus/flight-paths.js");

require(jsPath);
const decode = global.GsaFlightPaths.decode;
assert.strictEqual(typeof decode, "function");

const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
const pack = decode(zlib.gunzipSync(fs.readFileSync(binPath)));

assert.strictEqual(pack.v, 1);
assert.strictEqual(pack.stepKm, 160);
assert.strictEqual(pack.routes.length, meta.counts.routes);
assert.strictEqual(pack.routes.length, 25345);
assert.strictEqual(pack.airports.length, meta.counts.airports_in_pack);
assert.strictEqual(pack.airlines.length, meta.counts.airline_names);
assert.ok(meta.license_text.includes("CC BY 4.0"));
assert.ok(meta.openflights.license_text.includes("ODbL"));
assert.ok(meta.bytes.under_1_5_mb);
assert.ok(fs.statSync(binPath).size <= 1.5 * 1024 * 1024);

const tiers = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
let splits = 0;
let short = 0;
let named = 0;
let long = null;

function lonDelta(a, b) {
  let d = Math.abs(a - b);
  if (d > 180) d = 360 - d;
  return d;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0088;
  const p1 = lat1 * Math.PI / 180;
  const p2 = lat2 * Math.PI / 180;
  const dp = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function crossTrackKm(lat, lon, lat1, lon1, lat2, lon2) {
  const R = 6371.0088;
  const rad = Math.PI / 180;
  const ang = haversineKm(lat1, lon1, lat, lon) / R;
  function bearing(aLat, aLon, bLat, bLon) {
    const p1 = aLat * rad;
    const p2 = bLat * rad;
    const dl = (bLon - aLon) * rad;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return Math.atan2(y, x);
  }
  const xt = Math.asin(Math.max(-1, Math.min(1, Math.sin(ang) * Math.sin(
    bearing(lat1, lon1, lat, lon) - bearing(lat1, lon1, lat2, lon2)
  ))));
  return Math.abs(xt) * R;
}

for (const route of pack.routes) {
  assert.ok(route.tier >= 1 && route.tier <= 5);
  tiers[route.tier] += 1;
  assert.notStrictEqual(route.ia, route.ib);
  assert.ok(route.km > 0);
  if (route.al.length) named += 1;
  if (route.segs.length > 1) splits += 1;
  const from = pack.airports[route.ia];
  const to = pack.airports[route.ib];
  assert.ok(from && to);
  const first = route.segs[0];
  const lastSeg = route.segs[route.segs.length - 1];
  assert.ok(Math.abs(first[0] - from.lon) < 0.002 && Math.abs(first[1] - from.lat) < 0.002);
  const endLon = lastSeg[lastSeg.length - 2];
  const endLat = lastSeg[lastSeg.length - 1];
  assert.ok(Math.abs(endLon - to.lon) < 0.002 && Math.abs(endLat - to.lat) < 0.002);
  let points = 0;
  for (const seg of route.segs) {
    assert.ok(seg.length >= 4 && seg.length % 2 === 0);
    points += seg.length / 2;
    for (let i = 0; i < seg.length; i += 2) {
      const lon = seg[i];
      const lat = seg[i + 1];
      assert.ok(Math.abs(lon * 1000 - Math.round(lon * 1000)) < 1e-6);
      assert.ok(Math.abs(lat * 1000 - Math.round(lat * 1000)) < 1e-6);
      assert.ok(lat >= -90 && lat <= 90);
      assert.ok(lon >= -180 && lon <= 180);
      if (i >= 2) assert.ok(lonDelta(seg[i - 2], lon) <= 180.001);
    }
  }
  // Stored km is rounded. The builder keeps two points only when the
  // unrounded distance is 200 km or less, so a stored 200 can still have
  // a sample. Anything stored at 150 km or under is safely in that band.
  if (route.km <= 150) {
    short += 1;
    assert.strictEqual(points, 2);
  }
  if (!long && route.segs.length === 1 && route.km > 5000 && route.km < 8000) long = route;
}

assert.strictEqual(tiers[1], meta.counts.by_tier["1"]);
assert.strictEqual(tiers[1], 7913);
assert.strictEqual(splits, meta.counts.antimeridian_splits);
assert.ok(splits > 0);
assert.ok(short > 0);
assert.ok(named > 0);
assert.ok(long, "expected a long single-segment route");

const a = pack.airports[long.ia];
const b = pack.airports[long.ib];
for (let i = 0; i < long.segs[0].length; i += 2) {
  const miss = crossTrackKm(long.segs[0][i + 1], long.segs[0][i], a.lat, a.lon, b.lat, b.lon);
  assert.ok(miss < 25, "point left the great circle by " + miss + " km");
}

let sawRim = false;
for (const route of pack.routes) {
  if (route.segs.length < 2) continue;
  const lons = [];
  for (const seg of route.segs) {
    lons.push(seg[0], seg[seg.length - 2]);
  }
  if (lons.some(function (lon) { return Math.abs(Math.abs(lon) - 180) < 0.002; })) {
    sawRim = true;
    break;
  }
}
assert.ok(sawRim, "an antimeridian route should end a segment on ±180");

console.log("decode ok", pack.routes.length, "routes", pack.airports.length, "airports",
  pack.airlines.length, "airlines", short, "short", splits, "splits", named, "named");
