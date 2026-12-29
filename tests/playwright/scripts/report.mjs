// Turns results/results.jsonl into a markdown pass/fail table per site.
import { readFileSync } from 'node:fs';
import { SITES } from '../sites.mjs';

const lines = readFileSync(new URL('../results/results.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
// Keep the last result for each site+check (retries write again).
const last = new Map();
for (const l of lines) last.set(`${l.site}|${l.check}`, l);
const rows = [...last.values()];
const checks = [...new Set(rows.map((r) => r.check))];
let out = `| Check | ${SITES.join(' | ')} |\n|---|${SITES.map(() => '---').join('|')} |\n`;
for (const c of checks) {
  out += `| ${c} | ${SITES.map((s) => { const r = rows.find((x) => x.site === s && x.check === c); return !r ? '–' : r.ok ? 'pass' : 'FAIL'; }).join(' | ')} |\n`;
}
out += '\n### Failure details\n\n';
for (const r of rows.filter((x) => !x.ok)) out += `- **${r.site}** — ${r.check}: ${r.detail || '(no detail)'}\n`;
out += '\n### Notes\n\n';
for (const r of rows.filter((x) => x.ok && x.detail)) out += `- ${r.site} — ${r.check}: ${r.detail}\n`;
console.log(out);
