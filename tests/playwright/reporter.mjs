// Keeps earlier results so partial reruns add to them (results are saved incrementally).
// Set GS_FRESH_RESULTS=1 to start results/results.jsonl empty.
// Each row is tagged with the test that wrote it. When a test starts, rows from its earlier
// runs are dropped, so a rerun replaces that test's old results and leaves other tests alone.
// If a test fails or times out without recording a failed check, a failure row is added.
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';

const dir = new URL('./results/', import.meta.url).pathname;
const file = dir + 'results.jsonl';
const loginStop = dir + 'login-stopped.txt';

function readRows() {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

function writeRows(rows) {
  writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
}

function writeSummary() {
  const lines = readRows();
  const last = new Map();
  for (const l of lines) last.set(l.site + '|' + l.check, l);
  const sites = [...new Set(lines.map((l) => l.site))];
  let out = '# Playwright dev results (updated after every test)\n\n';
  for (const s of sites) {
    const rows = [...last.values()].filter((r) => r.site === s);
    const fails = rows.filter((r) => !r.ok);
    out += '## ' + s + '\n\n' + (rows.length - fails.length) + ' pass, ' + fails.length + ' fail/known issue (of ' + rows.length + ')\n\n';
    for (const r of rows) out += '- ' + (r.ok ? 'pass' : 'FAIL') + ': ' + r.check + (!r.ok && r.detail ? ' — ' + String(r.detail).slice(0, 300) : '') + '\n';
    out += '\n';
  }
  writeFileSync(dir + 'results.md', out);
}

const LEGACY = {
  'anonymous visitors are sent to the Drupal login': ['anon /app/ goes to /user/login'],
  'login as the test user, /app/ loads without our console errors': ['login works', '/app/ 200', 'no console errors from our code', '/app/globe/ loads for the test user'],
  'home page main button goes to /app/, not the globe': ['home main button goes to /app/'],
  'layer cards render, pictures load, no picture is shared': ['layer cards render', 'card pictures load (200)', 'card pictures load (200 and decoded)', 'no two cards share a picture (src)', 'no two cards share a picture (hash)'],
  'search filters cards': ['search filters cards', 'search dropdown shows results'],
  'Play in 2D adds an "on the map" chip': ['Play in 2D adds chips'],
  'Play in 2D shows the layer on the map': ['Play in 2D shows the layer on the map', 'Play in 2D adds chips', 'catalog category card opens'],
  'Presentation Mode opens': ['Presentation Mode opens'],
  'Open in 3D from a layer card opens the globe with sidebar=collapsed': ['3D link from a card has sidebar=collapsed', '3D link opens the globe', '3D link has sidebar=collapsed (known issue #959)'],
  'basemap switcher and Full Screen exist': ['basemap switcher exists', 'Full Screen exists', 'catalog layout renders (era, category and study-tool cards, menus, 3D globe link)'],
  'screenshots at 1920, 1366 and 390': ['screenshot 1920', 'screenshot 1366', 'screenshot 390'],
  'test user cannot reach admin, write, comment or contact forms': ['admin pages return 403', 'comment reply page not available', 'no contact form the test user can submit', 'own profile edit blocked', 'own profile edit blocked (known issue #960)', 'support request form not shown (known issue #960)'],
};

const started = new Map(); // test id -> ISO time the current attempt began

export default class {
  onBegin() {
    mkdirSync(dir, { recursive: true });
    if (process.env.GS_FRESH_RESULTS === '1' || !existsSync(file)) writeFileSync(file, '');
    // A new run may try to log in again; the stop marker only lasts for one run.
    rmSync(loginStop, { force: true });
  }

  onTestBegin(test) {
    if (started.has(test.id)) return; // a retry: keep rows from the first attempt of this run
    const now = new Date().toISOString();
    started.set(test.id, now);
    const rows = readRows();
    // Rows written before rows carried a test title are matched by site and check name.
    const site = (test.parent && test.parent.title) || '';
    const legacy = LEGACY[test.title.replace(site + ': ', '')] || [];
    const kept = rows.filter((r) => r.test !== test.title && !(r.test === undefined && r.site === site && legacy.includes(r.check)));
    if (kept.length !== rows.length) writeRows(kept);
  }

  onTestEnd(test, result) {
    const began = started.get(test.id) || '';
    const unexpectedFail = result.status !== 'passed' && result.status !== 'skipped' && result.status !== result.expectedStatus;
    if (unexpectedFail) {
      const rows = readRows();
      const recordedFail = rows.some((r) => r.test === test.title && !r.ok && r.at >= began);
      if (!recordedFail) {
        const site = (test.parent && test.parent.title) || test.title.split(':')[0];
        const err = result.error ? String(result.error.message || result.error).replace(/\s+/g, ' ').slice(0, 400) : '';
        rows.push({ site, check: 'test ran without error: ' + test.title, ok: false, detail: result.status + (err ? ': ' + err : ''), test: test.title, at: new Date().toISOString() });
        writeRows(rows);
      }
    }
    writeSummary();
  }

  onEnd() {
    writeSummary();
  }
}
