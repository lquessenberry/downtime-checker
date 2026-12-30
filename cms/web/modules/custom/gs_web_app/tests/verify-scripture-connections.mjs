// Checks the Scripture Connections dataset, chart logic and wiring.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-scripture-connections.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const seed = JSON.parse(read('seed/scripture_connections/tool.json'));
const data = JSON.parse(read('seed/scripture_connections/' + seed.dataset));
const asset = 'assets/globalbiblehistory/';
const js = read(asset + 'scripture-connections.js'), css = read(asset + 'scripture-connections.css');

for (const text of [js, css, JSON.stringify(seed)]) {
  assert.ok(!/https?:\/\/|www\./i.test(text.replace(/https\?:/, '')), 'outside link found');
  assert.ok(!/harrison|r[öo]mhild|bibleviz|wyatt|adventist|\bSDA\b/i.test(text), 'modern or denomination name found');
}
assert.ok(!css.includes('!important'), 'no !important');
assert.ok(/var\(--gs-/.test(css), 'theme tokens are used');
for (const need of ['data-gsc="full"', 'data-gsc="min"', 'data-gsc="close"', 'Escape', 'pointercancel']) assert.ok(js.includes(need), 'missing ' + need);

const webp = fs.readFileSync(path.join(root, 'seed/scripture_connections/' + seed.picture));
assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
const kind = webp.toString('ascii', 12, 16);
const [w, h] = kind === 'VP8X' ? [webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1]
  : kind === 'VP8L' ? [(webp.readUInt32LE(21) & 0x3fff) + 1, ((webp.readUInt32LE(21) >> 14) & 0x3fff) + 1]
  : [webp.readUInt16LE(26) & 0x3fff, webp.readUInt16LE(28) & 0x3fff];
assert.equal(w * 10, h * 16, 'card picture must be 16:10');

// Load the chart's data functions without a browser.
const cfg = { ...seed, dataset: '/d.json', picture: '/p.webp', palette: seed.palette.split(', '), labels: {} };
const window = { drupalSettings: { gsScriptureConnections: cfg }, addEventListener() {} };
const cut = js.indexOf('/* ---------- Rendering ---------- */');
assert.ok(cut > 0);
vm.runInNewContext(js.slice(0, cut) + 'window.X={addTo,decode,getView,linksOf,parse,ref};})();', { window, atob, console });
const X = window.X;

const cat = X.addTo(X.addTo({ layers: {}, categories: [{ id: 'other', layers: [] }, { id: 'bible-study-tools', layers: ['a'] }] }));
assert.deepEqual([...cat.categories[1].layers], ['a', seed.id]);
assert.equal(cat.panelImages[seed.id][0].src, '/p.webp');

const lines = seed.prophecies.split('\n');
const D = X.decode(data, { prophecies: lines });
assert.equal(D.books.length, 66);
assert.equal(D.nC, 1189);
assert.equal(D.nV, 31102);
assert.equal(D.all.n, data.count);
assert.ok(D.all.n > 300000, 'full cross-reference set expected');
assert.equal(D.proph.n, lines.length, 'every prophecy pair must parse once');
for (const s of seed.stops.split('\n')) assert.ok(X.parse(s), 'bad presentation stop ' + s);

const all = X.getView('all');
assert.equal(all.links, D.all.n);
const isa = X.parse('Isaiah 53:5'), pet = X.parse('1 Peter 2:24');
assert.equal(X.ref(isa.v), 'Isaiah 53:5');
assert.ok(X.linksOf(all, isa).some((l) => l.b === pet.v), 'Isaiah 53:5 links to 1 Peter 2:24');
assert.ok(X.linksOf(all, pet).some((l) => l.b === isa.v), 'links work in reverse');
const otnt = X.getView('otnt');
assert.ok(otnt.n > 0 && otnt.links < all.links);
for (let i = 0; i < otnt.n; i++) assert.ok(otnt.A[i] < D.ntC && otnt.B[i] >= D.ntC);
assert.equal(X.getView('proph').links, D.proph.n);
const one = X.getView('book', 22);
assert.ok(one.n > 0 && one.links < all.links);

const kjvPath = path.join(root, asset + 'bible-release3/data/kjv.json');
if (fs.existsSync(kjvPath)) {
  const counts = JSON.parse(fs.readFileSync(kjvPath, 'utf8')).books.flatMap((b) => b[2].map((c) => c.length));
  assert.deepEqual([...D.vc], counts, 'dataset must match the KJV versification');
}
const custom = X.decode({ format: 'scripture-connections', books: data.books, links: ['John 3:16 => Romans 5:8'] }, {});
assert.equal(custom.all.n, 1);

const lib = read('gs_web_app.libraries.yml');
assert.ok(lib.includes(asset + 'scripture-connections.js') && lib.includes(asset + 'scripture-connections.css'));
assert.ok(read(asset + 'reader.js').includes('GsScriptureConnections.addTo'));
assert.ok(read(asset + 'studies.js').includes('GsScriptureConnections.model'));
assert.ok(read(asset + 'presentation.js').includes("modes.push('custom')"));
console.log(`Scripture Connections test PASSED: ${D.all.n} links, ${all.n} arcs, ${D.proph.n} prophecy pairs.`);
