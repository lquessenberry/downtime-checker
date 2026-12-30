// Checks the step-through Bible studies and the guided prophecy presentation.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-study-steps.mjs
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
const js = read(asset + 'study-steps.js'), css = read(asset + 'study-steps.css');
assert.ok(!css.includes('!important'), 'no !important');
const studies = seed.studies.map((s) => ({ ...s, picture: s.picture ? '/' + s.picture : '' }));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const R = { state: {}, esc, img: (s) => '<img src="' + s + '">', feature: () => '', newModel: () => ({ entries: [], pins: [] }), addEntry: (m, e, o) => m.entries.push({ ...o, raw: e }) - 1 };
const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies } }, BibleReader: R };
const ctx = vm.createContext({ window, document: {}, console });
vm.runInContext(read(asset + 'bible-studies.js'), ctx);
vm.runInContext(js, ctx);
const X = window.GsBibleStudies, G = window.GsStudySteps;
R.catalog = X.addTo(JSON.parse(read(asset + 'data/catalog.json')));

const list = studies.filter((s) => G.isSteps(s.timeline));
assert.equal(list.filter((s) => s.category === 'bible-prophecy').length, 8);
assert.equal(list.filter((s) => s.category === 'bible-archaeology').length, 2);
assert.equal((X.atlasCardsHtml().match(/gsp-home-card/g) || []).length, 2);
assert.ok(G.hasGuide('bp-jesus-fulfilled-prophecies'));
assert.ok(!G.hasGuide('bp-daniel-70-weeks'));

const known = new Set(JSON.parse(read(asset + 'bible-release5/data/prophecy-jesus-fulfilled.json')).prophecies.map((p) => 'p' + p.number));
const pics = new Set();
for (const s of list) {
  const text = JSON.stringify(s);
  assert.ok(!/hovind|will casey|thief in the night|one (shall be )?taken|at death/i.test(text), s.id);
  const g = G.parse(s), m = G.model(s);
  assert.ok(g.steps.length >= 6 && g.views.length === 2, s.id);
  assert.equal(m.entries.length, g.steps.length + 1);
  assert.equal(typeof m.visual.mount, 'function');
  assert.equal(g.related.length, g.set.related.length, s.id + ' related');
  const seen = [];
  for (const t of g.steps) {
    if (seen[seen.length - 1] !== t.phase) { assert.ok(!seen.includes(t.phase), s.id + ' phase order ' + t.phase); seen.push(t.phase); }
    assert.equal(t.links.length, t.link.length, s.id + ' link in ' + t.title);
    for (const l of t.links) if (l.entry.startsWith('p')) assert.ok(known.has(l.entry), l.entry);
    assert.equal(t.pics.length, t.image.length);
    for (const p of t.pics) {
      const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(root, p.src.replace('/modules/custom/gs_web_app/', '')))).digest('hex');
      assert.ok(!pics.has(h), 'reused picture ' + p.src); pics.add(h);
      assert.ok(/CC BY|public domain/i.test(p.caption), 'credit ' + p.src);
    }
  }
}
const stone = G.parse(list.find((s) => s.id === 'bp-rejected-stone'));
assert.ok(stone.steps.some((t) => t.links.some((l) => l.id === 'bp-daniel-70-weeks')));
assert.ok(stone.steps[stone.steps.length - 1].ref.startsWith('Romans 11'));
const lib = read('gs_web_app.libraries.yml');
assert.ok(lib.includes('study-steps.js') && lib.includes('study-steps.css'));
assert.ok(read('gs_web_app.post_update.php').includes('messianic_and_archaeology'));
console.log('Study steps OK: ' + list.length + ' studies.');
