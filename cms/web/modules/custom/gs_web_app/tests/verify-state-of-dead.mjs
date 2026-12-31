import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const modDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const jsPath = path.join(modDir, 'components/gbh-state-of-dead/gbh-state-of-dead.js');
const seedPath = path.join(modDir, 'seed/state_of_dead/studies.json');
const code = fs.readFileSync(jsPath, 'utf8');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

const styleMap = new Map();
const sandbox = {
  window: {
    drupalSettings: {
      gsStateOfDead: {
        url: '/app/state-of-the-dead.json',
        wordsOfChristColor: '#f54040',
        category: seed.category,
        labels: seed.labels,
        studies: seed.studies.map(s => ({ ...s, picture: '/img/' + s.picture }))
      }
    },
    BibleReader: { catalog: { layers: { 'what-must-i-do-to-be-saved': {} } } }
  },
  document: {
    documentElement: {
      style: {
        getPropertyValue: k => styleMap.get(k) || '',
        setProperty: (k, v) => styleMap.set(k, v)
      }
    }
  },
  fetch: async (u) => {
    const id = new URL('https://example.test' + u).searchParams.get('id');
    const found = seed.studies.find(s => s.id === id);
    return { ok: !!found, status: found ? 200 : 404, json: async () => ({ ...found, picture: '/img/' + found.picture }) };
  },
  console
};
vm.runInNewContext(code, sandbox);

const api = sandbox.window.GsStateOfDead;
if (!api) throw new Error('GsStateOfDead missing');
const cat = { categories: [{ id: 'bible-prophecy', label: 'Prophecy', layers: [] }], layers: {}, panelImages: {} };
api.addTo(cat);
const sdCat = cat.categories.find(c => c.id === 'state-of-the-dead');
if (!sdCat || sdCat.layers.length !== 6) throw new Error('Expected 6 layers in state-of-the-dead category');
if (!api.owns('sd-living-soul')) throw new Error('Expected owns sd-living-soul');

const m = await api.model('sd-lazarus-bethany');
if (!m.pins.length || !m.entries.length) throw new Error('Expected pins and presentation entries');
if (!m.custom.includes('class="gbh-woc sd-woc"')) throw new Error('Expected red-letter span in study HTML');
if (!m.custom.includes('#layer=what-must-i-do-to-be-saved')) throw new Error('Expected salvation study link');
if (m.custom.includes('secret-rapture')) throw new Error('Must not cross-link to secret-rapture');
console.log('State of the Dead JS test PASSED.');
