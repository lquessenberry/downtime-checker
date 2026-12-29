// Keeps earlier results so partial reruns add to them (results are saved incrementally).
// Set GS_FRESH_RESULTS=1 to start results/results.jsonl empty.
// Also rewrites /workspace/gs410/results.md... no: writes results/results.md next to the results after every test.
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const dir = new URL('./results/', import.meta.url).pathname;
const file = dir + 'results.jsonl';

function writeSummary() {
  if (!existsSync(file)) return;
  const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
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

export default class {
  onBegin() {
    mkdirSync(dir, { recursive: true });
    if (process.env.GS_FRESH_RESULTS === '1' || !existsSync(file)) writeFileSync(file, '');
  }
  onTestEnd() {
    writeSummary();
  }
  onEnd() {
    writeSummary();
  }
}
