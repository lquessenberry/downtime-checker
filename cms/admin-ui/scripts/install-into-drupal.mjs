// Copies the static export (out/) into the Drupal web root at web/admin-ui/.
// Used locally and by the Dockerfile; web/admin-ui/ is build output (gitignored).
import { cpSync, existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../out');
const dest = path.resolve(here, '../../web/admin-ui');
if (!existsSync(path.join(out, 'nuke/index.html'))) {
  console.error('No build in out/. Run `npm run build` first.');
  process.exit(1);
}
rmSync(dest, { recursive: true, force: true });
cpSync(out, dest, { recursive: true });
console.log(`admin-ui installed into ${path.relative(process.cwd(), dest) || dest}`);
