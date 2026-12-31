// Run: node cms/web/modules/custom/gs_web_app/tests/verify-gallipoli.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const moduleDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(moduleDir, '../../../../..');
const require = createRequire(import.meta.url);

for (const base of [path.join(moduleDir, 'assets/globalwarhistory'), path.join(repo, 'sites/globalwarhistory-web')]) {
  const read = f => fs.readFileSync(path.join(base, f), 'utf8');
  const json = f => JSON.parse(read('data/' + f));
  const chronology = require(path.join(base, 'chronology.js'));
  const data = json('index.json');
  const entries = data.entries;
  const find = id => entries.findIndex(e => e.id === id);
  const g = entries[find('gallipoli-campaign')];
  assert.equal(g.year, 1915);
  assert.equal(g.date, 'February 19, 1915 – January 9, 1916');
  assert.ok(g.excerpt.includes('February 19, 1915'));
  assert.ok(g.excerpt.includes('April 25, 1915'));
  const detail = json('era-wwi.json')['gallipoli-campaign'];
  const timeline = detail.details.find(([key]) => key === 'Timeline');
  assert.ok(timeline);
  for (const date of ['February 19, 1915', 'April 25, 1915', 'January 9, 1916']) {
    assert.ok(detail.summary.includes(date), date);
    assert.ok(timeline[1].includes(date), date);
    assert.ok(json('search.json')['gallipoli-campaign'].includes(date), date);
  }
  assert.ok(find('battle-of-dogger-bank-1915') < find('gallipoli-campaign'));
  assert.ok(find('gallipoli-campaign') < find('battle-of-celaya'));
  assert.ok(find('siege-of-przemysl') < find('gallipoli-campaign'));
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);

  const prepared = chronology.prepare(entries.map(e => ({ ...e })), data.eras);
  assert.deepEqual(prepared.map(e => e.id), entries.map(e => e.id));
  const details = new Map();
  data.eras.forEach((era, i) => {
    const file = path.join(base, 'data', 'era-' + era.id + '.json');
    details.set(i, JSON.parse(fs.readFileSync(file, 'utf8')));
  });
  for (let i = 0; i < prepared.length; i++) {
    const e = prepared[i];
    assert.ok(Number.isFinite(chronology.key(e)), e.id);
    if (i) {
      assert.ok(chronology.key(prepared[i - 1]) <= chronology.key(e), prepared[i - 1].id + ' before ' + e.id);
      assert.ok(prepared[i - 1].era <= e.era, 'era order: ' + e.id);
    }
    if (entries.some(x => x.id === e.id) && details.get(e._era0)) {
      const original = entries[i];
      assert.equal(original.era, e._era0);
    }
    if (e.era !== e._era0 && details.get(entries.find(x => x.id === e.id).era)?.[e.id]) {
      assert.ok(details.get(e._era0)[e.id], 'original details: ' + e.id);
    }
  }
  assert.ok(read('web.js').includes('window.GSWarChronology.prepare(entries,eras)'));
  assert.ok(read('pres.js').includes('window.GSWarChronology.prepare'));
  console.log(path.relative(repo, base) + ': Gallipoli dates and ' + entries.length + ' chronologically ordered entries OK');
}
