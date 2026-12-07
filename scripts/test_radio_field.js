#!/usr/bin/env node
/* Look angles, line of sight, and HF skip geometry.
 * Dish numbers are the published spherical-Earth results for
 * New York and Dallas at 119°W (azimuth, elevation, skew)
 * and the San Francisco 101°W elevation quoted as 40.8°.
 * Run: node scripts/test_radio_field.js
 */
"use strict";
const assert = require("assert");
const M = require("../globalstatus/radio-field.js");

const near = (a, b, eps, name) => assert.ok(Math.abs(a - b) <= eps, (name || "") + " " + a + " != " + b + " (±" + eps + ")");
let n = 0;
function t(name, fn) { fn(); n += 1; console.log("ok - " + name); }

t("New York 119W matches the published look angles", () => {
  const d = M.dishLook({ lat: 40.7128, lon: -74.006, satLon: -119 });
  near(d.azimuth, 236.88, 0.02, "az");
  near(d.elevation, 24.50, 0.02, "el");
  near(d.skew, -39.41, 0.02, "skew");
  assert.ok(d.visible);
  assert.ok(d.slantKm > 38000 && d.slantKm < 40000);
});

t("Dallas 119W matches the published look angles", () => {
  const d = M.dishLook({ lat: 32.7767, lon: -96.797, satLon: -119 });
  near(d.azimuth, 217.01, 0.02, "az");
  near(d.elevation, 44.98, 0.02, "el");
  near(d.skew, -30.41, 0.02, "skew");
});

t("San Francisco 101W elevation is the published 40.8 degrees", () => {
  const d = M.dishLook({ lat: 37.7749, lon: -122.4194, satLon: -101 });
  near(d.elevation, 40.8, 0.05, "el");
  assert.ok(d.azimuth > 90 && d.azimuth < 180);
  assert.ok(d.skew > 0);
});

t("a dish under the satellite looks straight up", () => {
  const d = M.dishLook({ lat: 0, lon: -101, satLon: -101 });
  near(d.elevation, 90, 1e-6, "el");
  near(d.slantKm, M.RGEO_KM - M.RE_KM, 0.05, "range");
  near(d.skew, 0, 1e-6, "skew");
  assert.strictEqual(d.azimuth, 0);
});

t("the equatorial horizon case sits at zero elevation", () => {
  const dLon = (Math.acos(M.Q) * 180) / Math.PI;
  const d = M.dishLook({ lat: 0, lon: 0, satLon: dLon });
  near(d.elevation, 0, 1e-6, "el");
  near(d.azimuth, 90, 1e-6, "az");
});

t("a satellite on the other side of the Earth is below the horizon", () => {
  const d = M.dishLook({ lat: 51.5, lon: 0, satLon: 180 });
  assert.ok(d.elevation < 0);
  assert.strictEqual(d.visible, false);
});

t("magnetic azimuth is true azimuth minus east declination", () => {
  const d = M.dishLook({ lat: 40.7128, lon: -74.006, satLon: -119, declination: -13 });
  near(d.magneticAzimuth, M.normalize360(d.azimuth - (-13)), 1e-9);
  const wrap = M.dishLook({ lat: 40.7128, lon: -74.006, satLon: -119, declination: d.azimuth + 20 });
  near(wrap.magneticAzimuth, 340, 0.02);
});

t("38.9 N 77 W is Maidenhead FM18mv and the grid round-trips", () => {
  assert.strictEqual(M.gridFromLatLon(38.9, -77), "FM18mv");
  const c = M.latLonFromGrid("FM18mv");
  assert.strictEqual(M.gridFromLatLon(c.lat, c.lon), "FM18mv");
  assert.ok(Math.abs(c.lat - 38.9) < 0.05);
  assert.ok(Math.abs(c.lon + 77) < 0.05);
});

t("14 MHz over foF2 8 at 300 km skips about 862 km", () => {
  const d = M.skipDistanceKm({ freqMHz: 14, foF2: 8, heightKm: 300 });
  near(d, 861.68, 0.1);
  near(M.mufMHz({ distKm: d, foF2: 8, heightKm: 300 }), 14, 0.01);
  assert.strictEqual(M.skipDistanceKm({ freqMHz: 7, foF2: 8, heightKm: 300 }), 0);
});

t("a 10 degree takeoff at 300 km is a 3400 km flat hop", () => {
  near(M.flatHopKm({ heightKm: 300, takeoffDeg: 10 }), 3402.8, 1);
  near(M.takeoffDeg({ heightKm: 300, hopKm: 3402.8 }), 10, 0.05);
});

t("free-space loss and the radio horizon use the standard constants", () => {
  near(M.fsplDb(10, 146), 95.73, 0.05);
  const k = 4 / 3;
  const horizon = M.radioHorizonKm(2, k) + M.radioHorizonKm(10, k);
  const expect = Math.sqrt(2 * k * M.R_GROUND * 0.002) + Math.sqrt(2 * k * M.R_GROUND * 0.01);
  near(horizon, expect, 1e-9);
});

t("an 8000 km path is three hops with ground and ionosphere markers", () => {
  const tx = { lat: 40.7, lon: -74 };
  const rx = M.gcPoint(tx.lat, tx.lon, 50, 8000);
  const s = M.skywave({ tx, rx, heightKm: 300, foF2: 8, freqMHz: 14, hops: 0 });
  assert.strictEqual(s.hops, 3);
  assert.strictEqual(s.ground.length, 4);
  assert.strictEqual(s.ion.length, 3);
  assert.strictEqual(s.arcs.length, 3);
  near(s.ion[0].heightM, 300000, 1);
  near(M.gcDistanceKm(s.ground[0].lat, s.ground[0].lon, s.ground[1].lat, s.ground[1].lon), s.hopKm, 1);
  assert.strictEqual(s.inSkip, false);
});

t("a short path inside the skip distance is marked", () => {
  const tx = { lat: 40.7, lon: -74 };
  const rx = M.gcPoint(tx.lat, tx.lon, 90, 400);
  const s = M.skywave({ tx, rx, heightKm: 300, foF2: 8, freqMHz: 14, hops: 1 });
  assert.strictEqual(s.hops, 1);
  assert.strictEqual(s.inSkip, true);
});

t("mid-path bulge and Fresnel are positive and the sea-level path can block", () => {
  const tx = { lat: 40, lon: -105 };
  const rx = M.gcPoint(40, -105, 90, 100);
  const p = M.losProfile({ tx, rx, h1: 2, h2: 2, freqMHz: 146, k: 4 / 3 });
  assert.ok(p.bulgeMidM > 100 && p.bulgeMidM < 200);
  assert.ok(p.fresnelMidM > 150);
  assert.strictEqual(p.blocked, true);
  assert.strictEqual(p.samples.length, 25);
  const high = M.losProfile({ tx, rx, h1: 500, h2: 500, freqMHz: 146, k: 4 / 3 });
  assert.strictEqual(high.blocked, false);
});

console.log(n + " tests passed");
