// node scripts/census_places/tests/test_places_module.mjs : unit tests for census-places.js internals
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..', '..', 'globalstatus');
const win = { document: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'census-places.js'), 'utf8'), { window: win, document: {}, setTimeout, clearTimeout, fetch: () => { throw new Error('no network'); }, Math });
const { decodeState, pip, passes } = win.GsaCensusPlaces._test;
const ar = JSON.parse(fs.readFileSync(path.join(root, 'layers-data/places/p05.json'), 'utf8'));
const dec = decodeState(ar);
assert.equal(dec.places.length, 626);
const jb = dec.byGeoid.get('0535710');
assert.equal(jb.name, 'Jonesboro city'); assert.equal(jb.pop, 78576); assert.equal(jb.county, 'Craighead County'); assert.equal(jb.kind, 0);
// Point-in-polygon: Jonesboro's internal point is inside, a point in Arkansas County is not.
const { merc, mx } = win.GsaCensusPlaces._test;
const inside = (p, lon, lat) => p.polys.some((poly) => poly.rings.filter((r) => pip(r, mx(lon), merc(lat))).length % 2 === 1);
assert.ok(inside(jb, jb.lon, jb.lat), 'internal point inside');
assert.ok(!inside(jb, -91.37, 34.29), 'far point outside');
// Filters
const f = win.GsaCensusPlaces._state.f;
assert.ok(passes(0, 5000)); assert.ok(passes(1, null));
f.cdp = false; assert.ok(!passes(1, 5000)); f.cdp = true;
f.min = 1000; assert.ok(!passes(0, 999)); assert.ok(passes(0, 1000)); f.min = 0;
f.max = 10000; assert.ok(!passes(0, 10001)); assert.ok(passes(0, 10000)); f.max = 0;
// Cards never print an undefined/NaN and keep the Census profile link
win.GsaCensusPlaces._state.S = null;
const st = win.GsaCensusPlaces._state; st.states.set('05', { data: dec }); st.index = { places: [], states: [], totals: {} };
const html = win.GsaCensusPlaces.popupHtml({ census: { geoid: '0535710' } });
assert.match(html, /78,576/); assert.match(html, /Craighead County/); assert.match(html, /data\.census\.gov\/profile\?g=1600000US0535710/);
assert.doesNotMatch(html, /undefined|NaN/);
const g = win.GsaCensusPlaces.popupHtml({ gnis: { id: 12345, county: 'Craighead', ab: 'AR' }, name: 'Example' });
assert.match(g, /No Census count/); assert.match(g, /gaz-domestic\/public\/summary\/12345/);
console.log('census-places module: all assertions passed');
