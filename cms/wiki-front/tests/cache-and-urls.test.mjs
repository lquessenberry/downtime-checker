import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { canonicalPath, canonicalUrl, stripTrackingSearch } from '../src/lib/canonical.mjs';
import { cacheKey, mayStore, purgeCache, readCache, writeCache } from '../src/lib/cache.mjs';
import { hasSessionCookie, isPilotRequest, killSwitchOn, resolveDomain } from '../src/lib/domain.mjs';

test('canonical URLs omit tracking parameters', () => {
  assert.equal(canonicalPath('/wiki/chicago', 'utm_source=x&fbclid=1&gclid=2'), '/wiki/chicago');
  assert.equal(canonicalUrl('https://globalstatus.app', '/wiki', 'utm_campaign=z&type=place'), 'https://globalstatus.app/wiki?type=place');
  assert.equal(stripTrackingSearch('?utm_medium=email&q=radio'), '?q=radio');
});

test('cache is keyed by domain and path', () => {
  const a = cacheKey({ domain: 'globalstatus.app', pathname: '/wiki/chicago', search: '?utm_source=x' });
  const b = cacheKey({ domain: 'noglobe.app', pathname: '/wiki/chicago', search: '' });
  const c = cacheKey({ domain: 'globalstatus.app', pathname: '/wiki/chicago', search: '' });
  assert.notEqual(a, b);
  assert.equal(a, c);
});

test('shared cache refuses signed-in, private, and non-200 responses', () => {
  assert.equal(mayStore({ cacheable: true, status: 200, cookie: '', privateFlag: false }), true);
  assert.equal(mayStore({ cacheable: true, status: 200, cookie: 'SESSabc=1', privateFlag: false }), false);
  assert.equal(mayStore({ cacheable: false, status: 200, cookie: '', privateFlag: true }), false);
  assert.equal(mayStore({ cacheable: true, status: 403, cookie: '', privateFlag: false }), false);
  assert.equal(mayStore({ cacheable: true, status: 404, cookie: '', privateFlag: false }), false);
  assert.equal(hasSessionCookie('foo=1; SSESSdeadbeef=xyz'), true);
});

test('purge removes finished pages for a wiki path', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-cache-'));
  const key = cacheKey({ domain: 'globalstatus.app', pathname: '/wiki/chicago', search: '' });
  writeCache(root, key, { key, body: '<html>chicago</html>' });
  assert.equal(readCache(root, key).body.includes('chicago'), true);
  const removed = purgeCache(root, ['/wiki/chicago']);
  assert.equal(removed, 1);
  assert.equal(readCache(root, key), null);
});

test('pilot routing stays on globalstatus.app wiki URLs', () => {
  assert.equal(isPilotRequest({ host: 'globalstatus.app', pathname: '/wiki', searchParams: new URLSearchParams() }), true);
  assert.equal(isPilotRequest({ host: 'globalstatus.app', pathname: '/wiki/chicago', searchParams: new URLSearchParams() }), true);
  assert.equal(isPilotRequest({ host: 'noglobe.app', pathname: '/wiki', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams('brand_preview=globalstatus.app') }), true);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki/chicago', searchParams: new URLSearchParams() }), true);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki/domain/noglobe.app', searchParams: new URLSearchParams() }), false);
  assert.equal(resolveDomain({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams('brand_preview=quietearth.app') }), 'quietearth.app');
});

test('kill switch returns Drupal when disabled or flagged off', () => {
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '0' }, () => false), true);
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '1' }, () => false), false);
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '1' }, (p) => p === '/data/wiki-front.off'), true);
});
