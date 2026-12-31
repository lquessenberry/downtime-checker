import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const modDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const jsPath = path.join(modDir, 'components/gbh-secret-rapture/gbh-secret-rapture.js');
const seedPath = path.join(modDir, 'seed/secret_rapture/studies.json');
const code = fs.readFileSync(jsPath, 'utf8');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

const styleMap = new Map();
const sandbox = {
  window: {
    drupalSettings: {
      gsSecretRapture: {
        url: '/app/secret-rapture.json',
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

const api = sandbox.window.GsSecretRapture;
if (!api) throw new Error('GsSecretRapture missing');
const cat = { categories: [{ id: 'bible-prophecy', label: 'Prophecy', layers: [] }], layers: {}, panelImages: {} };
api.addTo(cat);
const srCat = cat.categories.find(c => c.id === 'secret-rapture');
if (!srCat || srCat.layers.length !== 6) throw new Error('Expected 6 layers in secret-rapture category');
if (!api.owns('sr-visible-coming')) throw new Error('Expected owns sr-visible-coming');

const m = await api.model('sr-visible-coming');
if (!m.pins.length || !m.entries.length) throw new Error('Expected pins and presentation entries');
const mFlood = await api.model('sr-one-taken-flood');
if (!mFlood.custom.includes('class="gbh-woc sr-woc"')) throw new Error('Expected red-letter span in study HTML');
if (!api.redLetters('{{test}}').includes('gbh-woc')) throw new Error('Expected redLetters helper');
if (!m.custom.includes('#layer=what-must-i-do-to-be-saved')) throw new Error('Expected salvation study link');
if (m.custom.includes('state-of-the-dead')) throw new Error('Must not cross-link to state-of-the-dead');
console.log('Secret Rapture JS test PASSED.');
