// Checks the guided salvation study "What Must I Do to Be Saved".
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-salvation-study.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const asset = 'assets/globalbiblehistory/';
const comp = 'components/gbh-salvation-study/';
const seed = JSON.parse(read('seed/bible_studies/studies.json'));
const js = read(comp + 'gbh-salvation-study.js'), css = read(comp + 'gbh-salvation-study.css');
assert.ok(!css.includes('!important') && !read('components/gbh-bible-studies/gbh-bible-studies.css').includes('!important'), 'no !important');
assert.ok(/var\(--gbh-words-of-christ,\s*#f54040\)/.test(css), 'red letters fall back to #f54040');
assert.ok(!/localStorage|fetch\(|XMLHttpRequest|sendBeacon/.test(js), 'nothing is saved or sent');

// Single Directory Components with their own metadata and explicit libraries.
for (const c of ['gbh-salvation-study', 'gbh-bible-studies']) {
  assert.ok(fs.existsSync(path.join(root, 'components', c, c + '.component.yml')), c + ' component.yml');
  assert.ok(fs.existsSync(path.join(root, 'components', c, c + '.twig')), c + ' twig');
}
const lib = read('gs_web_app.libraries.yml');
const appLib = lib.slice(lib.indexOf('\napp_globalbiblehistory:'));
for (const f of ['components/gbh-salvation-study/gbh-salvation-study.js', 'components/gbh-salvation-study/gbh-salvation-study.css', 'components/gbh-bible-studies/gbh-bible-studies.js']) assert.ok(lib.includes(f), f + ' in libraries.yml');
assert.ok(appLib.includes('- gs_web_app/gbh_salvation_study') && appLib.includes('- gs_web_app/gbh_bible_studies'), 'explicit library dependencies');

// Only the salvation study is seeded here; later study cards come in their own PRs.
assert.equal(seed.studies.filter((s) => s.category === 'guided-study').map((s) => s.id).join(), 'what-must-i-do-to-be-saved');
assert.equal(Object.keys(seed.labels).filter((k) => k.startsWith('salvation_')).length, 18);
assert.ok(!/\b(Will|Casey)\b/.test(JSON.stringify(seed)), 'no personal name in content');

const studies = seed.studies.map((s) => ({ ...s, picture: '/' + s.picture }));
const R = {
  state: {}, newModel: () => ({ entries: [], pins: [] }),
  addEntry: (m, e, o) => { m.entries.push({ ...o, raw: e }); return m.entries.length - 1; },
};
const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies } }, BibleReader: R };
const ctx = vm.createContext({ window, document: {}, console });
vm.runInContext(js, ctx);
vm.runInContext(read('components/gbh-bible-studies/gbh-bible-studies.js'), ctx);
const G = window.GsSalvation;
for (const k of Object.keys(G.defaults)) assert.ok(seed.labels[k], 'CMS wording for ' + k);
const cat = window.GsBibleStudies.addTo(JSON.parse(read(asset + 'data/catalog.json')));
const d = studies.find((s) => s.category === 'guided-study');
assert.ok(d && G.owns(d.id) && window.GsBibleStudies.owns(d.id));
assert.equal(cat.categories.find((c) => c.id === 'bible-study-tools').layers[0], d.id);
assert.ok(G.bandHtml().includes(seed.labels.salvation_question));
assert.ok(G.endHtml({ id: 'x', category: 'bible-parables' }) && G.endHtml({ id: 'x', category: 'bible-prophecy' }));
const steps = G.parse(d);
assert.equal(steps.length, 9);
assert.equal(new Set(steps.map((s) => s.image)).size, 9, 'each step has its own picture');
for (const s of steps) assert.ok(s.title && s.next && fs.existsSync(path.join(root, s.image.replace('/modules/custom/gs_web_app/', ''))), 'step ' + s.n);
const pic = (i) => steps[i].image.split('/').pop();
assert.deepEqual([pic(5), pic(6), pic(7), pic(8)], ['pray.jpg', 'crossing-to-christ.jpg', 'embraced-in-joy.jpg', 'walking-with-christ.jpg'], 'steps 6 to 9 picture progression');
assert.ok(steps[4].stay, 'step 5 has a real stop');
assert.equal(steps[5].prayer.length, 7);
assert.equal(G.model(d).entries.length, 9);
assert.ok(d.meaning.includes('{{'), 'Christ\'s words are marked for red letters');

const kjv = Object.fromEntries(JSON.parse(read(asset + 'bible-release3/data/kjv.json')).books.map((b) => [b[0], b[2]]));
const seven = steps[6].blocks.find((b) => b.type === 'verses').items;
assert.deepEqual([...seven.map((v) => v.ref)], ['Romans 3:10', 'Isaiah 64:6', 'Romans 3:23', 'Philippians 3:9', '2 Corinthians 5:21', 'Romans 3:22', 'Isaiah 61:10', 'Galatians 3:26', '1 John 3:1']);
for (const v of seven) { const [, b, c, n] = /^(.+) (\d+):(\d+)$/.exec(v.ref); assert.equal(v.text, kjv[b][c - 1][n - 1].trim().replace(/\s+([,;:.?!])/g, '$1'), v.ref); }
console.log('Salvation study OK: 9 steps, each with its own picture.');
