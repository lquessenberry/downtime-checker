import { isCacheableSearch, stripTrackingSearch } from './canonical.mjs';

const DEFAULT_MAX_ENTRIES = 200;
const DEFAULT_MAX_BYTES = 16 * 1024 * 1024;
const DEFAULT_TTL_MS = 5 * 60 * 1000;

export function cacheLimits(env = process.env) {
  return {
    maxEntries: Number(env.GS_WIKI_CACHE_MAX_ENTRIES || DEFAULT_MAX_ENTRIES),
    maxBytes: Number(env.GS_WIKI_CACHE_MAX_BYTES || DEFAULT_MAX_BYTES),
    ttlMs: Number(env.GS_WIKI_CACHE_TTL_MS || DEFAULT_TTL_MS),
  };
}

export function cacheKey({ domain, pathname, search }) {
  const clean = stripTrackingSearch(search || '');
  return `${domain}|${pathname}|${clean}`;
}

export function createMemoryCache(limits = cacheLimits()) {
  const entries = new Map();
  const byPath = new Map();
  let bytes = 0;

  function forget(key) {
    const entry = entries.get(key);
    if (!entry) return false;
    entries.delete(key);
    bytes -= entry.size;
    const set = byPath.get(entry.pathname);
    if (set) {
      set.delete(key);
      if (!set.size) byPath.delete(entry.pathname);
    }
    return true;
  }

  function evictExpired(now = Date.now()) {
    for (const [key, entry] of entries) {
      if (now - entry.storedAt > limits.ttlMs) forget(key);
    }
  }

  function evictOverflow() {
    while (entries.size > limits.maxEntries || bytes > limits.maxBytes) {
      const oldest = entries.keys().next().value;
      if (!oldest) break;
      forget(oldest);
    }
  }

  return {
    read(key) {
      evictExpired();
      const entry = entries.get(key);
      if (!entry) return null;
      if (Date.now() - entry.storedAt > limits.ttlMs) {
        forget(key);
        return null;
      }
      entries.delete(key);
      entries.set(key, entry);
      return entry;
    },
    write(key, { pathname, body }) {
      evictExpired();
      forget(key);
      const size = Buffer.byteLength(body, 'utf8');
      if (size > limits.maxBytes) return false;
      const entry = { key, pathname, body, size, storedAt: Date.now() };
      entries.set(key, entry);
      if (!byPath.has(pathname)) byPath.set(pathname, new Set());
      byPath.get(pathname).add(key);
      bytes += size;
      evictOverflow();
      return entries.has(key);
    },
    purge(paths = []) {
      if (!paths.length) {
        const n = entries.size;
        entries.clear();
        byPath.clear();
        bytes = 0;
        return n;
      }
      let removed = 0;
      for (const pathname of paths) {
        const keys = [...(byPath.get(pathname) || [])];
        for (const key of keys) {
          if (forget(key)) removed++;
        }
      }
      return removed;
    },
    stats() {
      evictExpired();
      return { entries: entries.size, bytes, paths: byPath.size };
    },
  };
}

export function mayStore({ cacheable, status, cookie, privateFlag, search }) {
  if (status !== 200) return false;
  if (!cacheable || privateFlag) return false;
  if (!isCacheableSearch(search || '')) return false;
  if (cookie && /(?:^|;\s*)S?SESS[0-9a-f]+=/i.test(cookie)) return false;
  return true;
}

export function listingPaths() {
  return ['/wiki', '/wiki/', '/wiki/domain/globalstatus.app'];
}
