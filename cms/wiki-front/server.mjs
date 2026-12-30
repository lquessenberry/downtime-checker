import http from 'node:http';
import fs from 'node:fs';
import { handler as astroHandler } from './dist/server/entry.mjs';
import { authorizeInternal } from './src/lib/auth.mjs';
import { cacheKey, cacheLimits, createMemoryCache, mayStore } from './src/lib/cache.mjs';
import { hasSessionCookie, isPilotRequest, killSwitchOn, resolveDomain } from './src/lib/domain.mjs';
import { withSecurityHeaders } from './src/lib/headers.mjs';

const PORT = Number(process.env.PORT || process.env.GS_WIKI_ASTRO_PORT || 4321);
const DRUPAL = process.env.GS_WIKI_DRUPAL_ORIGIN || 'http://127.0.0.1:8080';
const cache = createMemoryCache(cacheLimits());

function proxyDrupal(req, res) {
  const target = new URL(req.url || '/', DRUPAL);
  const headers = { ...req.headers, host: req.headers.host, 'x-gs-wiki-front-bypass': '1' };
  return new Promise((resolve, reject) => {
    const upstream = http.request(target, { method: req.method, headers }, (up) => {
      res.writeHead(up.statusCode || 502, withSecurityHeaders(up.headers, req.headers.host || ''));
      up.pipe(res);
      up.on('end', resolve);
    });
    upstream.on('error', reject);
    req.pipe(upstream);
  });
}

function collect(handler, req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const fake = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      getHeader(k) { return this.headers[k.toLowerCase()]; },
      writeHead(status, hdrs) {
        this.statusCode = status;
        if (hdrs) {
          for (const [k, v] of Object.entries(hdrs)) this.headers[k.toLowerCase()] = v;
        }
      },
      write(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); return true; },
      end(chunk) {
        if (chunk) chunks.push(Buffer.from(chunk));
        resolve({ status: this.statusCode, headers: this.headers, body: Buffer.concat(chunks) });
      },
      on() { return this; },
      once() { return this; },
      emit() { return false; },
    };
    Promise.resolve(handler(req, fake, () => resolve({ status: 404, headers: {}, body: Buffer.from('Not found') }))).catch(reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://wiki-front.internal');
    if (url.pathname === '/_wiki-cache/health') {
      res.writeHead(200, withSecurityHeaders({ 'content-type': 'application/json', 'cache-control': 'no-store' }, req.headers.host || '', true));
      res.end(JSON.stringify({ ok: true, cache: cache.stats() }));
      return;
    }
    if (url.pathname === '/_wiki-cache/purge' && req.method === 'POST') {
      if (!authorizeInternal(req)) {
        res.writeHead(403, withSecurityHeaders({ 'cache-control': 'no-store' }, req.headers.host || '', true));
        res.end('forbidden');
        return;
      }
      const raw = await new Promise((resolve) => {
        const buf = [];
        req.on('data', (c) => buf.push(c));
        req.on('end', () => resolve(Buffer.concat(buf).toString('utf8')));
      });
      let payload = {};
      try { payload = JSON.parse(raw || '{}'); } catch { payload = {}; }
      const removed = cache.purge(payload.all ? [] : (payload.paths || []));
      res.writeHead(200, withSecurityHeaders({ 'content-type': 'application/json', 'cache-control': 'no-store' }, req.headers.host || '', true));
      res.end(JSON.stringify({ ok: true, removed }));
      return;
    }

    const host = req.headers.host || 'localhost';
    const cookie = req.headers.cookie || '';
    const pilot = isPilotRequest({ host, pathname: url.pathname, searchParams: url.searchParams });
    const killed = killSwitchOn(process.env, (p) => fs.existsSync(p));
    if (killed || !pilot) {
      await proxyDrupal(req, res);
      return;
    }

    const domain = resolveDomain({ host, pathname: url.pathname, searchParams: url.searchParams });
    const key = cacheKey({ domain, pathname: url.pathname, search: url.search });
    const bypass = hasSessionCookie(cookie) || Boolean(req.headers.authorization);
    if (!bypass && mayStore({ cacheable: true, status: 200, cookie, privateFlag: false, search: url.search })) {
      const hit = cache.read(key);
      if (hit?.body) {
        res.writeHead(200, withSecurityHeaders({
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=60',
          'x-gs-wiki-cache': 'HIT',
        }, host));
        res.end(hit.body);
        return;
      }
    }

    const rendered = await collect(astroHandler, req);
    const cacheable = rendered.headers['x-gs-wiki-cacheable'] === '1';
    if (!bypass && mayStore({ cacheable, status: rendered.status, cookie, privateFlag: !cacheable, search: url.search })) {
      cache.write(key, { pathname: url.pathname, body: rendered.body.toString('utf8') });
    }
    res.writeHead(rendered.status, withSecurityHeaders({
      ...rendered.headers,
      'x-gs-wiki-cache': bypass ? 'BYPASS' : 'MISS',
      'cache-control': bypass || !cacheable || !mayStore({ cacheable: true, status: 200, cookie: '', privateFlag: false, search: url.search }) ? 'private, no-store' : 'public, max-age=60',
    }, host, bypass || !cacheable));
    res.end(rendered.body);
  }
  catch (err) {
    try {
      await proxyDrupal(req, res);
    }
    catch {
      res.writeHead(502, withSecurityHeaders({ 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }, req.headers.host || '', true));
      res.end('Wiki front is unavailable.');
    }
  }
});

server.listen(PORT, '::', () => {
  console.log(`gs-wiki-front listening on [::]:${PORT}`);
});
