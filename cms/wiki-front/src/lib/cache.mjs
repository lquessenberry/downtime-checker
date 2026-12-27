import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { stripTrackingSearch } from './canonical.mjs';

export function cacheRoot(env = process.env) {
  return env.GS_WIKI_CACHE_DIR || (fs.existsSync('/data') ? '/data/wiki-front-cache' : path.join(process.cwd(), '.cache'));
}

export function cacheKey({ domain, pathname, search, cookie }) {
  const clean = stripTrackingSearch(search || '');
  return `${domain}|${pathname}|${clean}`;
}

export function cacheFile(root, key) {
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  return path.join(root, hash.slice(0, 2), `${hash}.html`);
}

export function readCache(root, key) {
  const file = cacheFile(root, key);
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  }
  catch {
    return null;
  }
}

export function writeCache(root, key, entry) {
  const file = cacheFile(root, key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(entry));
  fs.renameSync(tmp, file);
}

export function purgeCache(root, paths = []) {
  if (!fs.existsSync(root)) return 0;
  let removed = 0;
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        walk(full);
        continue;
      }
      if (!name.endsWith('.html')) continue;
      if (!paths.length) {
        fs.unlinkSync(full);
        removed++;
        continue;
      }
      try {
        const entry = JSON.parse(fs.readFileSync(full, 'utf8'));
        const pathname = String(entry.key || '').split('|')[1] || '';
        if (paths.some((p) => pathname === p || (p === '/wiki' && pathname.startsWith('/wiki')))) {
          fs.unlinkSync(full);
          removed++;
        }
      }
      catch {
        fs.unlinkSync(full);
        removed++;
      }
    }
  };
  walk(root);
  return removed;
}

export function mayStore({ cacheable, status, cookie, privateFlag }) {
  if (status !== 200) return false;
  if (!cacheable || privateFlag) return false;
  if (cookie && /(?:^|;\s*)S?SESS[0-9a-f]+=/i.test(cookie)) return false;
  return true;
}
