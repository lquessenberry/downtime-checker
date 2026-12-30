// Checks the prophecy visuals SDC and the three prophecy studies (Tyre, Cyrus, Nineveh).
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-prophecy-visuals.mjs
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

for (const c of ['gbh-bible-studies', 'gbh-parable-visuals', 'gbh-prophecy-visuals']) {
  for (const ext of ['.component.yml', '.twig', '.js', '.css']) assert.ok(fs.existsSync(path.join(root, 'components', c, c + ext)), c + ext);
}
const lib = read('gs_web_app.libraries.yml');
const start = lib.indexOf('\ngbh_prophecy_visuals:');
assert.ok(start > 0, 'gbh_prophecy_visuals library');
const own = lib.slice(start + 1, lib.indexOf('\n\n', start + 1));
for (const f of ['components/gbh-prophecy-visuals/gbh-prophecy-visuals.js', 'components/gbh-prophecy-visuals/gbh-prophecy-visuals.css']) assert.ok(own.includes(f), f);
for (const d of ['gs_web_app/leaflet', 'gs_web_app/gbh_bible_studies', 'gs_web_app/gbh_parable_visuals']) assert.ok(own.includes('- ' + d), 'prophecy library depends on ' + d);
// The red-letter CSS, script and data belong to #977 and may arrive when that PR merges.
assert.ok(!fs.existsSync(path.join(root, asset + 'words-of-christ.css')) || /span\.gbh-woc[^{]*\{[^}]*color:\s*var\(--gbh-words-of-christ,\s*#f54040\)/.test(read(asset + 'words-of-christ.css')), 'shared red-letter library keeps the #f54040 fallback');
if (fs.existsSync(path.join(root, asset + 'words-of-christ.js'))) assert.ok(/^words_of_christ:/m.test(lib), 'red-letter files are provided by the shared words_of_christ library');
assert.ok(own.includes('- gs_web_app/words_of_christ'), 'gbh_prophecy_visuals depends on the shared red-letter library');
assert.ok(!/span\.gbh-woc[^{}]*\{/.test(read('components/gbh-prophecy-visuals/gbh-prophecy-visuals.css')), 'gbh-prophecy-visuals does not duplicate the shared red-letter colour rule');
assert.ok(!own.includes('- gs_web_app/gbh_prophecy_visuals'), 'no self dependency');
const appLib = lib.slice(lib.indexOf('\napp_globalbiblehistory:'));
assert.ok(appLib.slice(0, appLib.indexOf('\napp_', 5) > 0 ? appLib.indexOf('\napp_', 5) : undefined).includes('- gs_web_app/gbh_prophecy_visuals'), 'app depends on the prophecy visuals');
for (const f of ['components/gbh-prophecy-visuals/gbh-prophecy-visuals.css', 'components/gbh-prophecy-visuals/gbh-prophecy-visuals.js']) assert.ok(!read(f).includes('!important'), f + ' no !important');
assert.ok(read('gs_web_app.post_update.php').includes('gs_web_app_post_update_prophecy_visuals'), 'post update');
assert.ok(!/https?:\/\/|www\./i.test(JSON.stringify(seed)), 'outside link found');
assert.ok(!/\bCasey\b|Quessenberry/.test(JSON.stringify(seed)), 'no personal name in content');

const ids = ['bp-fall-of-tyre', 'bp-cyrus-named', 'bp-fall-of-nineveh'];
const studies = seed.studies.map((s) => ({ ...s, picture: s.picture ? '/' + s.picture : '' }));
const props = ids.map((id) => { const s = studies.find((x) => x.id === id); assert.ok(s, id + ' seeded'); assert.equal(s.category, 'bible-prophecy'); return s; });
assert.equal(studies.filter((s) => s.category === 'bible-parables').length, 52, 'parables kept');
assert.ok(studies.some((s) => s.id === 'what-must-i-do-to-be-saved'), 'salvation kept');
assert.ok(!studies.some((s) => /^visual\s*:/im.test(String(s.timeline || ''))), 'new step-through prophecies and archaeology are not in this PR');

const hashes = new Set(studies.filter((s) => !ids.includes(s.id) && s.picture).map((s) => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, 'seed/bible_studies', s.picture))).digest('hex')));
for (const s of props) {
  const buf = fs.readFileSync(path.join(root, 'seed/bible_studies', s.picture));
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', s.id);
  const h = crypto.createHash('sha1').update(buf).digest('hex');
  assert.ok(!hashes.has(h), 'duplicate picture ' + s.id); hashes.add(h);
}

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
const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies } }, BibleReader: R };
const fetch = async (u) => { const id = decodeURIComponent(new URL(u, 'http://x').searchParams.get('id') || ''); return { ok: true, json: async () => studies.find((s) => s.id === id) }; };
const ctx = vm.createContext({ window, document: {}, console, fetch, URL, URLSearchParams });
if (fs.existsSync(path.join(root, asset + 'words-of-christ.js'))) {
  vm.runInContext(read(asset + 'words-of-christ.js'), ctx);
  window.GsWordsOfChrist.init(JSON.parse(read(asset + 'data/words-of-christ.json')));
}
vm.runInContext(read('components/gbh-salvation-study/gbh-salvation-study.js'), ctx);
vm.runInContext(read('components/gbh-bible-studies/gbh-bible-studies.js'), ctx);
vm.runInContext(read('components/gbh-parable-visuals/gbh-parable-visuals.js'), ctx);
vm.runInContext(read('components/gbh-prophecy-visuals/gbh-prophecy-visuals.js'), ctx);
const X = window.GsBibleStudies, V = window.GsBibleStudyVisuals, P = window.GsProphecyVisuals;
assert.ok(P && P.ready, 'prophecy visuals component loaded after the visual engine');
for (const id of ids) assert.ok(P.owns(id) && V.owns(id), id + ' has prophecy visuals');
assert.ok(!P.owns('parable-sower'), 'parables are not prophecy visuals');
const cat = X.addTo(X.addTo(JSON.parse(read(asset + 'data/catalog.json'))));
R.catalog = cat;
const pc = cat.categories.find((c) => c.id === 'bible-prophecy');
for (const id of ids) assert.ok(pc.layers.includes(id) && cat.layers[id].cmsStudy, id + ' in the Prophecy category');
assert.equal(new Set(pc.layers).size, pc.layers.length, 'no duplicate prophecy cards');

const want = { 'bp-fall-of-tyre': 6, 'bp-cyrus-named': 7, 'bp-fall-of-nineveh': 6 };
for (const s of props) {
  const steps = V.stepsOf(s);
  assert.equal(steps.length, want[s.id], s.id + ' timeline steps');
  assert.ok(steps.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), s.id + ' every step has a map point');
  R.state = {};
  const m = await X.model(s.id);
  assert.ok(m.entries.length >= steps.length, s.id + ' entries');
  assert.ok(m.visual && typeof m.visual.mount === 'function', s.id + ' Presentation Mode visual');
}
for (const k of ['v_timeline', 'v_play', 'v_next', 'v_map', 'v_diagram', 'tyre_diagram', 'tyre_causeway', 'cyrus_gap_note', 'nineveh_span']) assert.ok(seed.labels[k], 'label ' + k);
assert.ok(read(asset + 'reader.js').includes('prophecyGrid(prophecy.length)'), 'featured prophecy grid keeps full rows');
assert.ok(read('components/gbh-prophecy-visuals/gbh-prophecy-visuals.js').includes('function tyreDiagram'), 'prophecy diagrams are in the prophecy component');
console.log('Prophecy visuals OK: ' + ids.length + ' prophecy studies, ' + pc.layers.length + ' cards in Prophecy.');
