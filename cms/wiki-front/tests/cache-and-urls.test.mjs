import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalPath, canonicalUrl, isCacheableSearch, publicOrigin } from '../src/lib/canonical.mjs';
import { cacheKey, cacheLimits, createMemoryCache, mayStore } from '../src/lib/cache.mjs';
import { hasSessionCookie, isPilotRequest, killSwitchOn, resolveDomain } from '../src/lib/domain.mjs';
import { authorizeInternal, secretsMatch } from '../src/lib/auth.mjs';
import { SECURITY_HEADERS, withSecurityHeaders } from '../src/lib/headers.mjs';

test('canonical URLs omit tracking parameters and use https', () => {
  assert.equal(canonicalPath('/wiki/chicago', 'utm_source=x&fbclid=1&gclid=2'), '/wiki/chicago');
  assert.equal(canonicalUrl('globalstatus-cms-stage.fly.dev', '/wiki', 'utm_campaign=z&type=place'), 'https://globalstatus-cms-stage.fly.dev/wiki?type=place');
  assert.equal(publicOrigin('globalstatus-cms-stage.fly.dev'), 'https://globalstatus-cms-stage.fly.dev');
});

test('wiki search layout can open Drupal go_url', async () => {
  const { readFile } = await import('node:fs/promises');
  const layout = await readFile(new URL('../src/layouts/WikiLayout.astro', import.meta.url), 'utf8');
  assert.match(layout, /\/api\/gs-search/);
  assert.match(layout, /hit\.go_url/);
  assert.match(layout, /credentials: 'same-origin'/);
  assert.match(layout, /noindex, nofollow/);
  assert.match(layout, /application\/ld\+json/);
  assert.match(layout, /jsonLdSafe\(jsonLd\)/);
  assert.match(layout, /name="description"/);
  assert.match(layout, /\.\.\.\(preview \? \[\{ title: 'All 9 themes'/);
});

test('search queries are not cacheable', () => {
  assert.equal(isCacheableSearch('?q=chicago'), false);
  assert.equal(isCacheableSearch('?type=place'), true);
  assert.equal(mayStore({ cacheable: true, status: 200, cookie: '', privateFlag: false, search: '?q=radio' }), false);
});

test('cache is keyed by domain and path', () => {
  const a = cacheKey({ domain: 'globalstatus.app', pathname: '/wiki/chicago', search: '?utm_source=x' });
  const b = cacheKey({ domain: 'noglobe.app', pathname: '/wiki/chicago', search: '' });
  const c = cacheKey({ domain: 'globalstatus.app', pathname: '/wiki/chicago', search: '' });
  assert.notEqual(a, b);
  assert.equal(a, c);
});

test('shared cache refuses signed-in, private, and non-200 responses', () => {
  assert.equal(mayStore({ cacheable: true, status: 200, cookie: '', privateFlag: false, search: '' }), true);
  assert.equal(mayStore({ cacheable: true, status: 200, cookie: 'SESSabc=1', privateFlag: false, search: '' }), false);
  assert.equal(mayStore({ cacheable: false, status: 200, cookie: '', privateFlag: true, search: '' }), false);
  assert.equal(mayStore({ cacheable: true, status: 403, cookie: '', privateFlag: false, search: '' }), false);
  assert.equal(hasSessionCookie('foo=1; SSESSdeadbeef=xyz'), true);
});

test('cache expires, bounds size, and invalidates only named paths', async () => {
  const cache = createMemoryCache({ maxEntries: 2, maxBytes: 10_000, ttlMs: 30 });
  cache.write('a', { pathname: '/wiki/chicago', body: 'chicago' });
  cache.write('b', { pathname: '/wiki/pyrateradio-home', body: 'pyrate' });
  cache.write('c', { pathname: '/wiki', body: 'index' });
  assert.equal(cache.stats().entries, 2);
  assert.equal(cache.read('a'), null);
  assert.equal(cache.purge(['/wiki/chicago']), 0);
  cache.write('d', { pathname: '/wiki/chicago', body: 'chicago-2' });
  cache.write('e', { pathname: '/wiki/other', body: 'other' });
  const removed = cache.purge(['/wiki/chicago']);
  assert.equal(removed, 1);
  assert.equal(cache.read('d'), null);
  assert.ok(cache.read('e'));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(cache.read('e'), null);
});

test('pilot routing stays on the CMS staging host', () => {
  assert.equal(isPilotRequest({ host: 'globalstatus.app', pathname: '/wiki', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'globalstatus.app', pathname: '/wiki/chicago', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'noglobe.app', pathname: '/wiki', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'quietearth.app', pathname: '/wiki/chicago', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams() }), false);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams('brand_preview=globalstatus.app') }), true);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki/chicago', searchParams: new URLSearchParams() }), true);
  assert.equal(isPilotRequest({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki/domain/noglobe.app', searchParams: new URLSearchParams() }), false);
  assert.equal(resolveDomain({ host: 'globalstatus-cms-stage.fly.dev', pathname: '/wiki', searchParams: new URLSearchParams('brand_preview=quietearth.app') }), 'quietearth.app');
});

test('internal auth fails closed and compares secrets safely', () => {
  assert.equal(secretsMatch('abc', 'abc'), true);
  assert.equal(secretsMatch('abc', 'abd'), false);
  assert.equal(secretsMatch('abc', ''), false);
  assert.equal(authorizeInternal({ headers: {} }, {}), false);
  assert.equal(authorizeInternal({ headers: { 'x-gs-wiki-front-secret': 's3cret' } }, { GS_WIKI_FRONT_SECRET: 's3cret' }), true);
  assert.equal(authorizeInternal({ headers: { 'x-gs-wiki-front-secret': 'nope' } }, { GS_WIKI_FRONT_SECRET: 's3cret' }), false);
});

test('security headers are consistent', () => {
  const headers = withSecurityHeaders({ 'content-type': 'text/html' });
  assert.equal(headers['x-content-type-options'], SECURITY_HEADERS['x-content-type-options']);
  assert.equal(headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(headers['x-robots-tag'], 'noindex');
  assert.equal(withSecurityHeaders({}, 'globalstatus.app')['x-robots-tag'], 'noindex');
});

test('kill switch returns Drupal when disabled or flagged off', () => {
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '0' }, () => false), true);
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '1' }, () => false), false);
  assert.equal(killSwitchOn({ GS_WIKI_ASTRO: '1' }, (p) => p === '/data/wiki-front.off'), true);
});

test('default cache limits are finite', () => {
  const limits = cacheLimits({});
  assert.ok(limits.maxEntries > 0 && limits.maxEntries <= 500);
  assert.ok(limits.maxBytes > 0);
  assert.ok(limits.ttlMs > 0);
});
