// Clears the results file at the start of a run.
import { mkdirSync, writeFileSync } from 'node:fs';
export default class {
  onBegin() {
    const dir = new URL('./results/', import.meta.url).pathname;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}results.jsonl`, '');
  }
}
