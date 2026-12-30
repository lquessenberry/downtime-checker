// Checks the step-through SDC, the eight new prophecy studies and the Road to Emmaus guide.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-new-prophecies.mjs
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

for (const ext of ['.component.yml', '.twig', '.js', '.css']) assert.ok(fs.existsSync(path.join(root, 'components/gbh-study-steps/gbh-study-steps' + ext)), 'gbh-study-steps' + ext);
const lib = read('gs_web_app.libraries.yml');
const start = lib.indexOf('\ngbh_study_steps:');
assert.ok(start > 0, 'gbh_study_steps library');
const own = lib.slice(start + 1, lib.indexOf('\n\n', start + 1));
for (const f of ['components/gbh-study-steps/gbh-study-steps.js', 'components/gbh-study-steps/gbh-study-steps.css']) assert.ok(own.includes(f), f);
for (const d of ['gs_web_app/leaflet', 'gs_web_app/gbh_bible_studies']) assert.ok(own.includes('- ' + d), 'step-through library depends on ' + d);
const appLib = lib.slice(lib.indexOf('\napp_globalbiblehistory:'));
assert.ok(appLib.includes('- gs_web_app/gbh_study_steps'), 'app depends on the step-through');
// The red-letter CSS, script and data belong to #977 and may arrive when that PR merges.
assert.ok(!fs.existsSync(path.join(root, asset + 'words-of-christ.css')) || /span\.gbh-woc[^{]*\{[^}]*color:\s*var\(--gbh-words-of-christ,\s*#f54040\)/.test(read(asset + 'words-of-christ.css')), 'shared red-letter library keeps the #f54040 fallback');
if (fs.existsSync(path.join(root, asset + 'words-of-christ.js'))) assert.ok(/^words_of_christ:/m.test(lib), 'red-letter files are provided by the shared words_of_christ library');
for (const f of ['components/gbh-study-steps/gbh-study-steps.css', 'components/gbh-study-steps/gbh-study-steps.js']) assert.ok(!read(f).includes('!important'), f + ' no !important');
assert.ok(own.includes('- gs_web_app/words_of_christ'), 'gbh_study_steps depends on the shared red-letter library');
assert.ok(!/span\.gbh-woc[^{}]*\{/.test(read('components/gbh-study-steps/gbh-study-steps.css')), 'gbh-study-steps does not duplicate the shared red-letter colour rule');
assert.ok(read('gs_web_app.post_update.php').includes('gs_web_app_post_update_new_prophecies'), 'post update');
assert.ok(/G\.isSteps\(d\.timeline\)/.test(read('components/gbh-bible-studies/gbh-bible-studies.js')), 'loader routes step-through studies');
assert.ok(read(asset + 'studies.js').includes('GsStudySteps.attachGuide'), 'Prophecies Fulfilled by Jesus shows the Emmaus guide');
assert.ok(read(asset + 'presentation.js').includes('G.guideModel(id'), 'Presentation Mode opens the Emmaus guide');
assert.ok(!/https?:\/\/|www\./i.test(JSON.stringify(seed)), 'outside link found');
assert.ok(!/\bCasey\b|Quessenberry/.test(JSON.stringify(seed)), 'no personal name in content');

const ids = ['bp-isaiah-53', 'bp-born-in-bethlehem', 'bp-immanuel-virgin', 'bp-out-of-egypt', 'bp-king-on-a-donkey', 'bp-thirty-pieces-of-silver', 'bp-psalm-22', 'bp-rejected-stone'];
const steps = ids.map((id) => { const s = seed.studies.find((x) => x.id === id); assert.ok(s, id + ' seeded'); assert.equal(s.category, 'bible-prophecy'); assert.ok(/^\s*visual\s*:/i.test(s.timeline), id + ' is a step-through'); return s; });
const guide = seed.studies.find((s) => s.id === 'guide-road-to-emmaus');
assert.ok(guide && guide.category === 'study-guide' && guide.group === 'bp-jesus-fulfilled-prophecies', 'Emmaus guide seeded and attached to Prophecies Fulfilled by Jesus');
assert.equal(seed.studies.filter((s) => s.category === 'bible-parables').length, 52, 'parables kept');
assert.equal(seed.studies.filter((s) => s.category === 'bible-archaeology').length, 0, 'archaeology comes in its own PR');

const hashes = new Set();
for (const s of seed.studies.filter((s) => s.picture)) {
  const buf = fs.readFileSync(path.join(root, 'seed/bible_studies', s.picture));
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', s.id);
  const h = crypto.createHash('sha1').update(buf).digest('hex');
  assert.ok(!hashes.has(h), 'duplicate picture ' + s.id); hashes.add(h);
}
for (const s of steps) assert.ok(s.picture, s.id + ' picture');

const studies = seed.studies.map((s) => ({ ...s, picture: s.picture ? '/' + s.picture : '' }));
const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies } }, BibleReader: { esc: (v) => String(v ?? '') } };
const ctx = vm.createContext({ window, document: {}, console });
vm.runInContext(read('components/gbh-study-steps/gbh-study-steps.js'), ctx);
const G = window.GsStudySteps;
for (const s of steps) {
  assert.ok(G.isSteps(s.timeline), s.id);
  const g = G.parse(s);
  const n = (s.timeline.match(/^##\s/gm) || []).length;
  assert.equal(g.steps.length, n, s.id + ' steps parsed');
  assert.ok(g.steps.length >= 7, s.id + ' has steps');
}
assert.ok(G.parse(guide).steps.length >= 20, 'Emmaus guide steps');
G.addTo(studies);
assert.ok(G.hasGuide('bp-jesus-fulfilled-prophecies'), 'guide registered');
for (const k of ['gsp_label', 'gsp_next', 'gsp_prev', 'gsp_play', 'gsp_full_list']) assert.ok(seed.labels[k], 'label ' + k);
console.log('New prophecies OK: ' + steps.length + ' step-through prophecies plus the Emmaus guide.');
