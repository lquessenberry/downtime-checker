// Checks the guided salvation study, the added parables and their timeline order.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-salvation-study.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const asset = 'assets/globalbiblehistory/';
const seed = JSON.parse(read('seed/bible_studies/studies.json'));
const js = read(asset + 'salvation-study.js'), css = read(asset + 'salvation-study.css');
assert.ok(!css.includes('!important') && /var\(--gs-/.test(css));
assert.ok(!/localStorage|fetch\(|XMLHttpRequest|sendBeacon/.test(js), 'nothing is saved or sent');
const lib = read('gs_web_app.libraries.yml');
assert.ok(lib.includes('salvation-study.js') && lib.includes('salvation-study.css'));

const studies = seed.studies.map((s) => ({ ...s, picture: '/' + s.picture }));
const R = {
  state: {}, newModel: () => ({ entries: [], pins: [] }),
  addEntry: (m, e, o) => { m.entries.push({ ...o, raw: e }); return m.entries.length - 1; },
};
const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies } }, BibleReader: R };
const ctx = vm.createContext({ window, document: {}, console });
vm.runInContext(js, ctx);
vm.runInContext(read(asset + 'bible-studies.js'), ctx);
const G = window.GsSalvation;
for (const k of Object.keys(G.defaults)) assert.ok(seed.labels[k], 'CMS wording for ' + k);
const cat = window.GsBibleStudies.addTo(JSON.parse(read(asset + 'data/catalog.json')));
const d = studies.find((s) => s.category === 'guided-study');
assert.ok(d && G.owns(d.id));
assert.equal(cat.categories.find((c) => c.id === 'bible-study-tools').layers[0], d.id);
assert.ok(G.bandHtml().includes(seed.labels.salvation_question));
assert.ok(G.endHtml({ id: 'x', category: 'bible-parables' }) && G.endHtml({ id: 'x', category: 'bible-prophecy' }));
const steps = G.parse(d);
assert.equal(steps.length, 9);
for (const s of steps) assert.ok(s.title && s.next && fs.existsSync(path.join(root, s.image.replace('/modules/custom/gs_web_app/', ''))), 'step ' + s.n);
assert.ok(steps[4].stay, 'step 5 has a real stop');
assert.equal(steps[5].prayer.length, 7);
assert.equal(G.model(d).entries.length, 9);

const parables = studies.filter((s) => s.category === 'bible-parables');
assert.ok(parables.length >= 52);
const phases = new Map();
for (const s of parables) {
  const place = seed.labels[s.id.replace(/-/g, '_')];
  assert.ok(place, s.id + ' has a timeline place');
  const n = Number(place.split('|')[0]), name = seed.labels['phase_' + String(n).replace('.', '_')];
  assert.ok(name, s.id + ' has a phase name');
  phases.set(n, name);
  const all = JSON.stringify(s);
  if (/(one|the one) shall be taken/i.test(all)) assert.ok(all.includes('took them all away') && all.includes('opposite of the popular teaching'), s.id + ' gives the flood context');
}
const names = [...phases.keys()].sort((a, b) => a - b).map((n) => phases.get(n));
const luke = names.filter((n) => /Journey.*Luke \d/.test(n)).map((n) => Number(/Luke (\d+)/.exec(n)[1]));
assert.deepEqual(luke, [...luke].sort((a, b) => a - b), 'Luke chapters in order');
assert.ok(names.findIndex((n) => n.includes('Mount of Olives')) < names.findIndex((n) => n.includes('John 15')));
const thief = parables.find((s) => s.id === 'parable-thief-in-the-night').meaning;
for (const t of ['unexpectedly on those who are not prepared', '1 Thessalonians 5:2', 'Revelation 3:3', '2 Peter 3:10', 'Matthew 24:42']) assert.ok(thief.includes(t), t);
console.log('Salvation study OK: 9 steps, ' + parables.length + ' parables in order.');
