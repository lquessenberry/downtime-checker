// Checks the two archaeology step-through studies (Noah's Ark in Turkey, Sodom & Gomorrah).
// Run: node cms/web/modules/custom/gs_web_app/tests/verify-archaeology-studies.mjs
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
const ids = ['ba-noahs-ark-turkey', 'ba-sodom-gomorrah-evidence'];
const studies = ids.map((id) => { const s = seed.studies.find((x) => x.id === id); assert.ok(s, id + ' seeded'); assert.equal(s.category, 'bible-archaeology'); assert.ok(/^\s*visual\s*:/i.test(s.timeline), id + ' is a step-through'); return s; });
assert.ok(fs.existsSync(path.join(root, 'components/gbh-study-steps/gbh-study-steps.component.yml')), 'step-through SDC');
assert.ok(read('gs_web_app.post_update.php').includes('gs_web_app_post_update_archaeology_studies'), 'post update');
// The red-letter CSS, script and data belong to #977 and may arrive when that PR merges.
assert.ok(!fs.existsSync(path.join(root, asset + 'words-of-christ.css')) || /span\.gbh-woc[^{]*\{[^}]*color:\s*var\(--gbh-words-of-christ,\s*#f54040\)/.test(read(asset + 'words-of-christ.css')), 'shared red-letter library keeps the #f54040 fallback');
assert.ok(!/\bCasey\b|Quessenberry/.test(JSON.stringify(seed)), 'no personal name in content');
assert.deepEqual(String(seed.labels.gsp_home_atlas || '').split(',').map((s) => s.trim()), ids, 'home cards label');
const reader = read(asset + 'reader.js');
assert.ok(/atlasCardsHtml\(\)[^;]*''\)\+'<\/div><\/section>'/.test(reader), 'home cards sit inside the category grid');

const hashes = new Set();
const checkPic = (file, id) => { const buf = fs.readFileSync(path.join(root, 'seed/bible_studies', file)); assert.equal(buf.toString('ascii', 8, 12), 'WEBP', id); return crypto.createHash('sha1').update(buf).digest('hex'); };
for (const s of seed.studies.filter((s) => s.picture && !ids.includes(s.id))) hashes.add(checkPic(s.picture, s.id));
for (const s of studies) { const h = checkPic(s.picture, s.id); assert.ok(!hashes.has(h), 'duplicate picture ' + s.id); hashes.add(h); }
let stepPics = 0;
for (const s of studies) for (const m of s.timeline.matchAll(/^image:\s*([a-z0-9-]+\.webp)/gm)) { assert.ok(fs.existsSync(path.join(root, 'seed/bible_studies/img/steps', m[1])), 'step picture ' + m[1]); stepPics++; }
assert.ok(stepPics >= 14, 'step pictures committed');

const window = { drupalSettings: { gsBibleStudies: { labels: seed.labels, studies: seed.studies } }, BibleReader: { esc: (v) => String(v ?? '') } };
const ctx = vm.createContext({ window, document: {}, console });
vm.runInContext(read('components/gbh-study-steps/gbh-study-steps.js'), ctx);
const want = { 'ba-noahs-ark-turkey': 10, 'ba-sodom-gomorrah-evidence': 12 };
for (const s of studies) assert.equal(window.GsStudySteps.parse(s).steps.length, want[s.id], s.id + ' steps');
assert.ok(read('components/gbh-bible-studies/gbh-bible-studies.js').includes('function atlasCardsHtml'), 'home cards');
console.log('Archaeology studies OK: ' + studies.length + ' studies, ' + stepPics + ' step pictures.');
