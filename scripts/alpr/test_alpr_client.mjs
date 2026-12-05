// Unit tests for globalstatus/alpr-cameras.js (no browser): node scripts/alpr/test_alpr_client.mjs
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('../../globalstatus/alpr-cameras.js', import.meta.url), 'utf8');
const el = () => ({ style: {}, dataset: {}, classList: { contains: () => false, toggle() {} }, addEventListener() {}, appendChild() {}, setAttribute() {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h || ''; }, hidden: true });
const win = { document: { createElement: el, head: el(), body: el() }, fetch: null };
win.window = win;
vm.createContext(win);
vm.runInContext(src, win);
const A = win.GsaAlpr;
assert.ok(A, 'module exports GsaAlpr');

const doc = {
  v: 1, asOf: '2026-12-05T22:29:10Z', count: 5, states: ['AR', 'TX'], stateNames: { AR: 'Arkansas', TX: 'Texas' },
  byState: { AR: 3, TX: 2 }, brands: ['Flock Safety', 'Axis Communications', 'Motorola Solutions'], operators: ['Jonesboro Police Department', '<b>x</b>'],
  fields: [],
  r: [
    [35.84, -90.68, 0, 111, 255, 0, 0, 0, 20251109, 'traffic', 'pole'],
    [35.85, -90.69, 0, 112, -1, 1, -1, 0, 20240101, '', ''],
    [35.86, -90.70, 1, 113, [10, 200], 2, 1, 0, 0, '', ''],
    [30.2, -97.7, 0, 114, 90, -1, -1, 1, 20230505, '', ''],
    [30.3, -97.8, 0, 115, 90, 0, 0, 1, 20230505, '', ''],
  ],
};

test('maker groups', () => {
  assert.equal(A._groupOf('Flock Safety'), 'flock');
  assert.equal(A._groupOf('flock safety'), 'flock');
  assert.equal(A._groupOf('Motorola Solutions'), 'moto');
  assert.equal(A._groupOf('Vigilant Solutions'), 'moto');
  assert.equal(A._groupOf('Axis'), 'other');
  assert.equal(A._groupOf(''), 'none');
});
test('decode computes real counts per state and group', () => {
  const D = A._decodeCameras(doc);
  assert.equal(D.n, 5);
  assert.deepEqual(Array.from(D.grp), [0, 2, 1, 3, 0]);
  assert.deepEqual(Array.from(D.byStateGroup.AR), [1, 1, 1, 0]);
  assert.deepEqual(Array.from(D.byStateGroup.TX), [1, 0, 0, 1]);
});
test('dates', () => {
  assert.equal(A._dateText(20251109), '9 Nov 2025');
  assert.equal(A._dateText(0), '');
});
test('agencies share one spot', () => {
  const g = A._decodeAgencies({ count: 3, r: [[1, 2, 'A PD', 'Police', 'AR', 'X', 'Y', [], 0, 0], [1, 2, 'A SO', 'Sheriff', 'AR', 'X', 'Y', ['Flock Safety'], 1, 0], [3, 4, 'B PD', 'Police', 'TX', 'Z', 'W', [], 0, 1]] });
  assert.equal(g.spots.length, 2);
  assert.equal(g.spots[0].list.length, 2);
});
test('escaping', () => assert.equal(A._esc('<a href="x">&'), '&lt;a href=&quot;x&quot;&gt;&amp;'));

// Popups need a loaded layer: drive the loader with a stub api and a fake fetch.
const L = { key: 'alpr-cameras', name: 'ALPR Cameras', url: '/api/alpr/cameras' };
win.fetch = async () => ({ ok: true, json: async () => doc });
const s = {};
await A.cameras.add(L, s, { viewer: () => null }, 1);
test('layer count is the file count', () => assert.equal(s.count, 5));
test('popup: operator, direction, edit date, OSM node link, DeFlock links, ODbL credit', () => {
  const h = A.popupHtml({ alpr: { i: 0 } });
  assert.match(h, /Flock Safety/);
  assert.match(h, /Jonesboro Police Department/);
  assert.match(h, /255° WSW/);
  assert.match(h, /9 Nov 2025/);
  assert.match(h, /https:\/\/www\.openstreetmap\.org\/node\/111/);
  assert.match(h, /https:\/\/deflock\.org\/report/);
  assert.match(h, /OpenStreetMap contributors/);
  assert.match(h, /not authoritative/i);
});
test('popup: way link, two directions, untagged maker, escaped operator', () => {
  const h = A.popupHtml({ alpr: { i: 2 } });
  assert.match(h, /openstreetmap\.org\/way\/113/);
  assert.match(h, /10° N, 200° SSW/);
  assert.match(h, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.doesNotMatch(h, /<b>x<\/b>/);
  assert.match(A.popupHtml({ alpr: { i: 3 } }), /not tagged/);
  assert.match(A.popupHtml({ alpr: { i: 1 } }), /not mapped/);
});
test('popup: agency card says the pin is not a camera and credits EFF CC BY 4.0', () => {
  const h = A.popupHtml({ alprAgency: { list: [{ name: 'Jonesboro Police Department', kind: 'Police', vendors: ['Flock Safety'], county: 'Craighead County', state: 'AR' }] } });
  assert.match(h, /Jonesboro Police Department/);
  assert.match(h, /not a camera location/);
  assert.match(h, /CC BY 4\.0/);
});
test('counts: national, Arkansas, state and filters', () => {
  const c = A.counts();
  assert.equal(c.cams.national, 5);
  assert.equal(c.cams.arkansas, 3);
  assert.equal(c.cams.inView, 5);
});
test('no forbidden wording in the module', () => assert.doesNotMatch(src, /osint/i));

// ---- tiny runner (top-level tests above run when declared, collect here)
function test(name, fn) { try { fn(); console.log('ok  ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.message); process.exitCode = 1; } }
