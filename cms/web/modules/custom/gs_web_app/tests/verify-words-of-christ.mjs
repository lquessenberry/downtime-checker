// Checks the red-letter words of Christ on the globalbiblehistory.app Website View.
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-words-of-christ.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const asset = 'assets/globalbiblehistory/';

function boot(color) {
  const set = {};
  const window = { drupalSettings: color === undefined ? {} : { gsWordsOfChrist: { color } } };
  const document = { documentElement: { style: { setProperty: (k, v) => { set[k] = v; } } } };
  vm.runInContext(read(asset + 'words-of-christ.js'), vm.createContext({ window, document, console }));
  return { W: window.GsWordsOfChrist, set };
}

assert.equal(boot('#cc0000').set['--gbh-words-of-christ'], '#cc0000');
for (const bad of [undefined, '', 'red; background:url(x)']) {
  const b = boot(bad);
  assert.equal(b.W.color, '#f54040');
  assert.equal(b.set['--gbh-words-of-christ'], undefined);
}

const css = read(asset + 'words-of-christ.css');
assert.ok(css.includes('var(--gbh-words-of-christ, #f54040)'));
assert.ok(!css.includes('!' + 'important'));

const lib = read('gs_web_app.libraries.yml');
const block = (name) => (new RegExp('^' + name + ':\\n((?:[ #].*\\n)*)', 'm').exec(lib) || [])[1] || '';
assert.ok(block('words_of_christ').includes('words-of-christ.css') && block('words_of_christ').includes('words-of-christ.js'));
assert.ok(block('app_globalbiblehistory').includes('- gs_web_app/words_of_christ'));
// Only the Bible view and its Bible study components may depend on the red-letter library.
const dependencies = {};
let current = '';
for (const line of lib.split('\n')) {
  const top = /^([^ \s#][^:]*):/.exec(line);
  if (top) { current = top[1]; dependencies[current] = []; }
  const dep = /^\s+- gs_web_app\/([\w-]+)\s*$/.exec(line);
  if (dep && current) dependencies[current].push(dep[1]);
}
const bibleLibraries = new Set(['app_globalbiblehistory', 'gbh_bible_studies', 'gbh_salvation_study', 'gbh_parable_visuals', 'gbh_prophecy_visuals', 'gbh_study_steps']);
const users = Object.keys(dependencies).filter((name) => dependencies[name].includes('words_of_christ'));
assert.ok(users.includes('app_globalbiblehistory') && users.every((name) => bibleLibraries.has(name)), 'only the Bible view loads it');
for (const [name, deps] of Object.entries(dependencies)) {
  if (name.startsWith('app_') && name !== 'app_globalbiblehistory') {
    const seen = new Set();
    const visit = (n) => { if (seen.has(n)) return; seen.add(n); for (const d of dependencies[n] || []) visit(d); };
    visit(name);
    assert.ok(!seen.has('words_of_christ'), name + ' does not load the red-letter library');
  }
}
for (const f of ['studies.js', 'presentation.js']) assert.ok(read(asset + f).includes('W.verse('), f);

const doc = JSON.parse(read(asset + 'data/words-of-christ.json'));
const kjv = Object.fromEntries(JSON.parse(read(asset + 'bible-release3/data/kjv.json')).books.map((b) => [b[0], b[2]]));
const { W } = boot('#f54040');
W.init(doc);
const red = (h) => [...h.matchAll(/<span class="gbh-woc">([^<]*)<\/span>/g)].map((m) => m[1]).join(' ');
assert.equal(red(W.verse(kjv.Matthew[2][14], 'Matthew', 3, 15)), 'Suffer it to be so now: for thus it becometh us to fulfil all righteousness.');
assert.equal(red(W.verse(kjv.Luke[14][2], 'Luke', 15, 3)), '');
assert.equal(red(W.html('I am the way, the truth, and the life', 'John 14:6')), 'I am the way, the truth, and the life');
assert.equal(W.find('“Go ye into all the world, and preach the gospel to every creature.”').length, 1);
assert.equal(W.find('“In the beginning God created the heaven and the earth.” (Genesis 1:1)').length, 0);

let count = 0;
for (const [book, verses] of Object.entries(doc.books)) {
  assert.ok(kjv[book], book);
  for (const key of Object.keys(verses)) {
    const [c, v] = key.split(':').map(Number);
    const text = kjv[book][c - 1][v - 1];
    assert.ok(text, book + ' ' + key);
    if (red(W.verse(text, book, c, v))) count++;
  }
}
assert.ok(count > 1500, 'red-letter verses: ' + count);
console.log('Words of Christ OK: ' + count + ' verses marked.');
