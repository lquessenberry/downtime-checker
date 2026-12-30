// Run: node cms/web/modules/custom/gs_web_app/tests/verify-category-nav.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const base = new URL('../', import.meta.url);
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('components/category-nav/category-nav.js', base), 'utf8'), context);
const api = context.window.GSCategoryNav;
const plain = x => JSON.parse(JSON.stringify(x));
const ids = g => g.sections.flatMap(s => s.items.map(i => i.id));

const grouped = api.group(
  [{ id: 'a', label: 'Alpha' }, { id: 'empty', label: 'Empty' }],
  [
    { id: 1, label: 'One', group: 'a' },
    { id: 2, label: 'Two', group: 'new-category' },
    { id: 3, label: 'Three' },
  ],
);
assert.deepEqual(plain(grouped.map(g => g.label)), ['Alpha', 'New category', 'Uncategorized']);
assert.deepEqual(plain(grouped.flatMap(ids)), [1, 2, 3]);

const catalog = JSON.parse(fs.readFileSync(new URL('assets/globalbiblehistory/data/catalog.json', base), 'utf8'));
const before = JSON.stringify(catalog);
const groups = api.bible(catalog);
assert.equal(JSON.stringify(catalog), before, 'Building dropdowns must not change catalog data');
const reachable = new Set(groups.flatMap(ids));
for (const id of Object.keys(catalog.layers)) assert(reachable.has(id), 'Missing Bible layer: ' + id);
const labels = groups.map(g => g.label);
for (const label of ['Timeline', 'Study tools', 'Time Periods', 'Prophecy', 'Parables', 'Miracles', 'Journeys', 'Archaeology & Church History']) {
  assert(labels.includes(label), 'Missing topic: ' + label);
}
assert(!labels.some(l => /The \d+ layers/.test(l)));

const extended = JSON.parse(before);
for (const [id, label] of [['secret-rapture', 'Secret Rapture?'], ['state-of-dead', 'State of the Dead?'], ['future', 'Future subject']]) {
  extended.layers['test-' + id] = { id: 'test-' + id, name: label + ' study', category: id };
  extended.categories.push({ id, label, layers: ['test-' + id] });
}
const more = api.bible(extended);
for (const id of ['secret-rapture', 'state-of-dead', 'future']) {
  const g = more.find(g => g.id === 'category:' + id);
  assert(g, 'New category should have its own dropdown: ' + id);
  assert.deepEqual(plain(ids(g)), ['test-' + id]);
  assert.equal(more.filter(x => ids(x).includes('test-' + id)).length, 1);
}

console.log('Category navigation test PASSED: ' + reachable.size + ' reachable Bible items; generic categories and new categories preserved.');
