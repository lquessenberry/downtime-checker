import http from 'node:http';
import fs from 'node:fs';
import { handler as astroHandler } from './dist/server/entry.mjs';
import { cacheKey, cacheRoot, mayStore, purgeCache, readCache, writeCache } from './src/lib/cache.mjs';
import { hasSessionCookie, isPilotRequest, killSwitchOn, resolveDomain } from './src/lib/domain.mjs';

const PORT = Number(process.env.GS_WIKI_ASTRO_PORT || 4321);
const DRUPAL = process.env.GS_WIKI_DRUPAL_ORIGIN || 'http://127.0.0.1:8080';
const ROOT = cacheRoot();
fs.mkdirSync(ROOT, { recursive: true });

function secretOk(req) {
  const expected = process.env.GS_WIKI_CACHE_SECRET || process.env.DRUPAL_HASH_SALT || '';
  if (!expected) return req.socket.remoteAddress === '127.0.0.1' || req.socket.remoteAddress === '::1';
  return req.headers['x-gs-wiki-cache-secret'] === expected;
}

function proxyDrupal(req, res) {
  const target = new URL(req.url || '/', DRUPAL);
  const headers = { ...req.headers, host: req.headers.host };
  delete headers['accept-encoding'];
  return new Promise((resolve, reject) => {
    const upstream = http.request(target, { method: req.method, headers }, (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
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
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname === '/_wiki-cache/health') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ ok: true, cache: ROOT }));
      return;
    }
    if (url.pathname === '/_wiki-cache/purge' && req.method === 'POST') {
      if (!secretOk(req)) {
        res.writeHead(403, { 'cache-control': 'no-store' });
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
      const removed = purgeCache(ROOT, payload.all ? [] : (payload.paths || []));
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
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
    const key = cacheKey({ domain, pathname: url.pathname, search: url.search, cookie });
    const bypass = hasSessionCookie(cookie) || Boolean(req.headers.authorization);
    if (!bypass) {
      const hit = readCache(ROOT, key);
      if (hit?.body) {
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=60',
          'x-gs-wiki-cache': 'HIT',
          'x-gs-wiki-cache-key': domain,
        });
        res.end(hit.body);
        return;
      }
    }

    const rendered = await collect(astroHandler, req);
    const cacheable = rendered.headers['x-gs-wiki-cacheable'] === '1' || rendered.headers['X-GS-Wiki-Cacheable'] === '1';
    if (!bypass && mayStore({ cacheable, status: rendered.status, cookie, privateFlag: !cacheable })) {
      writeCache(ROOT, key, { key, body: rendered.body.toString('utf8'), storedAt: Date.now() });
    }
    const outHeaders = {
      ...rendered.headers,
      'x-gs-wiki-cache': bypass ? 'BYPASS' : 'MISS',
      'cache-control': bypass || !cacheable ? 'private, no-store' : 'public, max-age=60',
    };
    res.writeHead(rendered.status, outHeaders);
    res.end(rendered.body);
  }
  catch (err) {
    try {
      await proxyDrupal(req, res);
    }
    catch {
      res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
      res.end('Wiki front is unavailable.');
    }
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`gs-wiki-front listening on 127.0.0.1:${PORT}`);
});
