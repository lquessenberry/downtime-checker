import http from 'node:http';
import https from 'node:https';

const DRUPAL = process.env.GS_WIKI_DRUPAL_ORIGIN || 'http://127.0.0.1:8080';

function request(url, headers) {
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(url, { method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 502,
          headers: res.headers,
          body: Buffer.concat(chunks),
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

export async function fetchFragment(kind, { slug = '', search = '', cookie = '', host = '', path = '' }) {
  const url = new URL(kind === 'page' ? `/gs-wiki-front/v1/page/${encodeURIComponent(slug)}` : '/gs-wiki-front/v1/index', DRUPAL);
  const incoming = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of ['type', 'q', 'brand_preview', 'domain']) {
    if (incoming.has(key)) url.searchParams.set(key, incoming.get(key));
  }
  const headers = {
    Accept: 'application/json',
    Host: host || '127.0.0.1',
    'X-GS-Wiki-Path': path || '/wiki',
  };
  if (cookie) headers.Cookie = cookie;
  const res = await request(url, headers);
  let data;
  try {
    data = JSON.parse(res.body.toString('utf8'));
  }
  catch {
    data = { ok: false, status: res.status, cacheable: false, private: true };
  }
  return { status: res.status, data, cacheableHeader: String(res.headers['x-gs-wiki-cacheable'] || '') === '1' };
}

export async function proxyDrupal(requestUrl, headers) {
  const target = new URL(requestUrl.pathname + requestUrl.search, DRUPAL);
  const res = await request(target, {
    Host: headers.get('host') || '127.0.0.1',
    Cookie: headers.get('cookie') || '',
    Accept: headers.get('accept') || 'text/html',
  });
  return new Response(res.body, { status: res.status, headers: res.headers });
}
