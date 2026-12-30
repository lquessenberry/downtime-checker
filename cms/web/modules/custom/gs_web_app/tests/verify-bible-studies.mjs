// Checks the Bible study cards (prophecy studies and parables) and their wiring.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-bible-studies.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const asset = 'assets/globalbiblehistory/';
const seed = JSON.parse(read('seed/bible_studies/studies.json'));
const js = read(asset + 'bible-studies.js'), css = read(asset + 'bible-studies.css');
assert.ok(!css.includes('!important'), 'no !important');
assert.ok(/var\(--gs-/.test(css), 'theme tokens are used');
assert.ok(!/https?:\/\/|www\./i.test(JSON.stringify(seed)), 'outside link found');
assert.ok(!/adventist|\bSDA\b|preterist|historicist|futurist|jehovah|catholic|(?<!John the )baptist|calvinis/i.test(JSON.stringify(seed)), 'denomination label found');

const studies = seed.studies.map((s) => ({ ...s, picture: '/' + s.picture }));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const R = {
  state: {}, esc, img: (s) => '<img src="' + s + '">', feature: (id) => '<a data-f="' + id + '"></a>',
  valid: (a, b) => Number.isFinite(a) && Number.isFinite(b),
  switcher: () => '<div></div>',
  newModel: () => ({ entries: [], pins: [], lines: [], custom: null }),
  addEntry: (m, e, o) => { m.entries.push({ ...o, raw: e }); if (o.coords) m.pins.push({ entry: m.entries.length - 1 }); return m.entries.length - 1; },
  addPin: (m, p, entry) => m.pins.push({ entry }),
  line: (m, pts) => { if (pts.length > 1) m.lines.push(pts); },
};
const window = { drupalSettings: { gsBibleStudies: { labels: {}, studies } }, BibleReader: R };
vm.runInNewContext(js, { window, document: {}, console });
const X = window.GsBibleStudies;
const cat = X.addTo(X.addTo(JSON.parse(read(asset + 'data/catalog.json'))));
R.catalog = cat;
const byId = (id) => cat.categories.find((c) => c.id === id);
assert.equal(byId('bible-prophecy').layers.length, 18, 'eighteen prophecy studies');
assert.equal(X.prophecyGrid(18), 'gbs-prophecy-grid gbs-prophecy-grid3');
assert.equal(cat.categories.filter((c) => c.id === 'bible-parables').length, 1);
const parables = studies.filter((s) => s.category === 'bible-parables');
assert.ok(parables.length >= 30);
assert.equal(byId('bible-parables').layers.length, parables.length);
const groups = {};
for (const p of parables) groups[p.group] = (groups[p.group] || 0) + 1;
for (const [g, n] of Object.entries(groups)) assert.ok(n % 6 === 0 || n % 4 === 0, g + ' fills even rows');
assert.equal((X.homeHtml().match(/data-f=/g) || []).length, 6);
assert.equal((X.categoryHtml(byId('bible-parables')).match(/data-f=/g) || []).length, parables.length);

const hashes = new Set();
for (const s of seed.studies) {
  if (s.category === 'study-guide') { assert.ok(cat.layers[s.group] && !cat.layers[s.id], s.id + ' attaches to an existing study'); continue; }
  const buf = fs.readFileSync(path.join(root, 'seed/bible_studies', s.picture));
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', s.id);
  const h = crypto.createHash('sha1').update(buf).digest('hex');
  assert.ok(!hashes.has(h), 'duplicate picture ' + s.id); hashes.add(h);
  for (const k of ['sub', 'credit', 'group']) assert.ok((s[k] || '').length <= 255, s.id + ' ' + k);
  if (s.category === 'guided-study') continue;
  R.state = {};
  const m = X.build({ ...s, picture: '/' + s.picture });
  assert.ok(m.entries.length && m.pins.length, s.id + ' needs entries and a pin');
  if (s.category === 'bible-prophecy') {
    for (const e of X.parse.timeline(s.timeline)) assert.ok(e.date && e.ref && e.verse && e.history && e.source && e.lat !== null, s.id + ' ' + e.title);
  } else {
    assert.ok(X.parse.passages(s.passages).length && s.notes, s.id);
    if (s.id !== 'parable-rich-man-lazarus') {
      assert.ok(/Matthew Henry/.test(s.meaning) && /\n> /.test(s.meaning), s.id + ' needs attributed commentary');
      assert.ok(!/at death|immediately|when (we|they|he) die/i.test(s.meaning + s.desc + s.notes), s.id);
    }
  }
}
const rl = studies.find((s) => s.id === 'parable-rich-man-lazarus');
assert.ok(rl.view1.includes('Hebrews 9:27') && rl.view1.includes("Abraham's bosom") && rl.view2.includes('does not sleep'));
assert.ok(!/immediately/i.test(rl.meaning));
assert.ok(!X.parse.markup('<script>x<\/script>').includes('<script>'));
const lib = read('gs_web_app.libraries.yml');
assert.ok(lib.includes('bible-studies.js') && lib.includes('bible-studies.css'));
assert.ok(read(asset + 'reader.js').includes('GsBibleStudies.addTo') && read(asset + 'presentation.js').includes('GsBibleStudies.addTo') && read(asset + 'studies.js').includes('GsBibleStudies.model'));
console.log('Bible studies OK: ' + studies.length + ' studies, ' + parables.length + ' parables.');
