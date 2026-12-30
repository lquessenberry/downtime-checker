// Checks the parable study cards, the parable visuals and the Prodigal Son step-through.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-parables.mjs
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
const js = read('components/gbh-bible-studies/gbh-bible-studies.js');
const vjs = read('components/gbh-parable-visuals/gbh-parable-visuals.js');

// SDCs with their own metadata, and explicit library entries and dependencies.
for (const c of ['gbh-bible-studies', 'gbh-parable-visuals']) {
  assert.ok(fs.existsSync(path.join(root, 'components', c, c + '.component.yml')), c + ' component.yml');
  assert.ok(fs.existsSync(path.join(root, 'components', c, c + '.twig')), c + ' twig');
}
const lib = read('gs_web_app.libraries.yml');
for (const f of ['components/gbh-parable-visuals/gbh-parable-visuals.js', 'components/gbh-parable-visuals/gbh-parable-visuals.css']) assert.ok(lib.includes(f), f + ' in libraries.yml');
// The red-letter CSS, script and data belong to #977 and may arrive when that PR merges.
assert.ok(!fs.existsSync(path.join(root, asset + 'words-of-christ.css')) || /span\.gbh-woc[^{]*\{[^}]*color:\s*var\(--gbh-words-of-christ,\s*#f54040\)/.test(read(asset + 'words-of-christ.css')), 'shared red-letter library keeps the #f54040 fallback');
if (fs.existsSync(path.join(root, asset + 'words-of-christ.js'))) assert.ok(/^words_of_christ:/m.test(lib), 'red-letter files are provided by the shared words_of_christ library');
const visualsLib = lib.slice(lib.indexOf('gbh_parable_visuals:'), lib.indexOf('\napp_globalbiblehistory:'));
assert.ok(visualsLib.includes('- gs_web_app/gbh_bible_studies'), 'explicit library dependencies');
const appLib = lib.slice(lib.indexOf('\napp_globalbiblehistory:'));
assert.ok(appLib.includes('- gs_web_app/gbh_parable_visuals'), 'app depends on the parable visuals');
for (const f of ['components/gbh-bible-studies/gbh-bible-studies.css', 'components/gbh-parable-visuals/gbh-parable-visuals.css']) assert.ok(!read(f).includes('!important'), f + ' no !important');
assert.ok(visualsLib.includes('- gs_web_app/words_of_christ'), 'gbh_parable_visuals depends on the shared red-letter library');
assert.ok(!/span\.gbh-woc[^{}]*\{/.test(read('components/gbh-parable-visuals/gbh-parable-visuals.css')), 'gbh-parable-visuals does not duplicate the shared red-letter colour rule');
assert.ok(!/https?:\/\/|www\./i.test(JSON.stringify(seed)), 'outside link found');
assert.ok(!/\bCasey\b/.test(JSON.stringify(seed)), 'no personal name in content');

const studies = seed.studies.map((s) => ({ ...s, picture: s.picture ? '/' + s.picture : '' }));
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
const ctx = vm.createContext({ window, document: {}, console });
const woc = fs.existsSync(path.join(root, asset + 'words-of-christ.js'));
if (woc) {
  vm.runInContext(read(asset + 'words-of-christ.js'), ctx);
  window.GsWordsOfChrist.init(JSON.parse(read(asset + 'data/words-of-christ.json')));
}
vm.runInContext(read('components/gbh-salvation-study/gbh-salvation-study.js'), ctx);
vm.runInContext(js, ctx);
vm.runInContext(vjs, ctx);
const X = window.GsBibleStudies, V = window.GsBibleStudyVisuals;
const cat = X.addTo(X.addTo(JSON.parse(read(asset + 'data/catalog.json'))));
R.catalog = cat;
const byId = (id) => cat.categories.find((c) => c.id === id);
assert.equal(cat.categories.filter((c) => c.id === 'bible-parables').length, 1, 'one Parables category');
const parables = studies.filter((s) => s.category === 'bible-parables');
assert.equal(parables.length, 52);
assert.equal(byId('bible-parables').layers.filter((id) => id.startsWith('parable-')).length, 52);
assert.ok(cat.layers[V.categoryId], 'Where and When Jesus Told the Parables layer');
assert.ok(cat.layers['what-must-i-do-to-be-saved'], 'salvation study still present');
assert.equal((X.categoryHtml(byId('bible-parables')).match(/data-f=/g) || []).length, 52);
assert.equal((X.homeHtml().match(/data-f=/g) || []).length, 6);

const hashes = new Set();
let marked = 0;
for (const s of parables) {
  const buf = fs.readFileSync(path.join(root, 'seed/bible_studies', s.picture));
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', s.id);
  const h = crypto.createHash('sha1').update(buf).digest('hex');
  assert.ok(!hashes.has(h), 'duplicate picture ' + s.id); hashes.add(h);
  for (const k of ['sub', 'credit', 'group']) assert.ok((s[k] || '').length <= 255, s.id + ' ' + k);
  R.state = {};
  const m = X.build({ ...s, picture: '/' + s.picture });
  assert.ok(m.entries.length && m.pins.length, s.id + ' needs entries and a pin');
  assert.ok(X.parse.passages(s.passages).length && s.notes, s.id);
  if (s.id !== 'parable-rich-man-lazarus') assert.ok(/Matthew Henry/.test(s.meaning) && /\n> /.test(s.meaning), s.id + ' needs attributed commentary');
  if (X.parse.passages(s.passages).some((p) => p.verses.some((v) => W_red(v[1], p.ref.replace(/:.*/, ':' + v[0]))))) marked++;
  const all = JSON.stringify(s);
  if (/(one|the one) shall be taken/i.test(all)) assert.ok(all.includes('took them all away') && all.includes('opposite of the popular teaching'), s.id + ' gives the flood context');
}
function W_red(text, ref) { return !!window.GsWordsOfChrist && /gbh-woc/.test(window.GsWordsOfChrist.html(text, ref, esc)); }
if (woc) assert.ok(marked >= 45, 'parables show the words of Christ in red (' + marked + ')');
else { marked = 0; assert.ok(/GsWordsOfChrist/.test(js) && /GsWordsOfChrist/.test(vjs), 'study scripts mark the words of Christ through GsWordsOfChrist from #977'); }
const thief = parables.find((s) => s.id === 'parable-thief-in-the-night').meaning;
for (const t of ['unexpectedly', 'not prepared', '1 Thessalonians 5:2', 'Matthew 24:42']) assert.ok(thief.includes(t), 'thief: ' + t);

// Timeline order of the ministry phases.
const phases = new Map();
for (const s of parables) {
  const place = seed.labels[s.id.replace(/-/g, '_')];
  assert.ok(place, s.id + ' has a timeline place');
  const n = Number(place.split('|')[0]), name = seed.labels['phase_' + String(n).replace('.', '_')];
  assert.ok(name, s.id + ' has a phase name');
  phases.set(n, name);
}
const names = [...phases.keys()].sort((a, b) => a - b).map((n) => phases.get(n));
const luke = names.filter((n) => /Journey.*Luke \d/.test(n)).map((n) => Number(/Luke (\d+)/.exec(n)[1]));
assert.deepEqual(luke, [...luke].sort((a, b) => a - b), 'Luke chapters in order');

// Prodigal Son step-through: seven steps in story order.
const steps = String(seed.labels.prodigal_steps || V.defaults.prodigal_steps).split(/\r?\n|\\n|\s*\|\|\s*/).filter((l) => /^Luke 15:/.test(l));
assert.equal(steps.length, 7, 'seven prodigal steps');
const firsts = steps.map((l) => Number(/Luke 15:(\d+)/.exec(l)[1]));
assert.deepEqual(firsts, [...firsts].sort((a, b) => a - b), 'prodigal steps in verse order');
assert.ok(vjs.includes('gbv-prodigal'), 'step-through markup');
assert.ok(!/function (tyreDiagram|timelineSvg|presentProphecy)\b/.test(vjs), 'prophecy visuals belong to the prophecy visuals component');
console.log('Parables OK: ' + parables.length + ' parables, ' + marked + ' with red-letter words, 7 prodigal steps.');
