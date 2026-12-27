import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const cacheDir = fs.mkdtempSync('/tmp/wiki-cache-');
const fragmentHtmlIndex = '<article class="wiki-index"><header><h1>Global Status Wiki</h1></header><section><h2>PyrateRadio (analog radio reference)</h2><ul><li><a href="/wiki/pyrateradio-home">Home</a></li></ul></section></article>';
const fragmentHtmlPage = '<article class="wiki-article"><header><h1>Chicago</h1></header><section class="wiki-map"><h2>Open on the Map</h2><figure class="wiki-ref"><a href="/go/wiki/chicago?kind=ref"><img src="/sites/default/files/wiki-refs/example.webp" alt="Chicago on noglobe.app"><figcaption>View Chicago on No Globe</figcaption></a></figure></section></article>';

const drupal = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/gs-wiki-front/v1/index') {
    const cookie = req.headers.cookie || '';
    const cacheable = !/SESS/i.test(cookie);
    res.writeHead(200, { 'content-type': 'application/json', 'x-gs-wiki-cacheable': cacheable ? '1' : '0' });
    res.end(JSON.stringify({ ok: true, cacheable, private: !cacheable, title: 'Global Status Wiki', html: fragmentHtmlIndex }));
    return;
  }
  if (url.pathname === '/gs-wiki-front/v1/page/chicago') {
    res.writeHead(200, { 'content-type': 'application/json', 'x-gs-wiki-cacheable': '1' });
    res.end(JSON.stringify({ ok: true, cacheable: true, private: false, title: 'Chicago', html: fragmentHtmlPage }));
    return;
  }
  if (url.pathname === '/gs-wiki-front/v1/page/secret-ops') {
    res.writeHead(403, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: false, cacheable: false, private: true, reason: 'restricted' }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end('<html><body>DRUPAL FALLBACK ' + url.pathname + ' host=' + req.headers.host + '</body></html>');
});

function request(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    }).on('error', reject);
  });
}

await new Promise((r) => drupal.listen(18080, '127.0.0.1', r));
const child = spawn('node', ['server.mjs'], {
  cwd: new URL('..', import.meta.url).pathname,
  env: {
    ...process.env,
    GS_WIKI_ASTRO: '1',
    GS_WIKI_ASTRO_PORT: '14321',
    GS_WIKI_DRUPAL_ORIGIN: 'http://127.0.0.1:18080',
    GS_WIKI_CACHE_DIR: cacheDir,
    GS_WIKI_CACHE_SECRET: 'test-secret',
    ASTRO_TELEMETRY_DISABLED: '1',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
child.stdout.on('data', (d) => { log += d; });
child.stderr.on('data', (d) => { log += d; });

let failed = 0;
const pass = (m) => console.log('PASS', m);
const fail = (m) => { console.error('FAIL', m); failed++; };

try {
  let healthy = false;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://127.0.0.1:14321/_wiki-cache/health');
      if (r.ok) { healthy = true; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!healthy) throw new Error('health failed\n' + log);

  const wiki = await request(14321, '/wiki', { Host: 'globalstatus.app' });
  if (wiki.status === 200) pass('wiki status 200'); else fail('wiki status ' + wiki.status);
  if ((wiki.body.match(/<h1[\s>]/gi) || []).length === 1) pass('wiki has one h1'); else fail('wiki h1');
  if (wiki.body.includes('PyrateRadio')) pass('wiki keeps PyrateRadio'); else fail('PyrateRadio');
  if (!/cesium/i.test(wiki.body)) pass('wiki does not load Cesium'); else fail('cesium');
  if (wiki.headers['x-gs-wiki-cache'] === 'MISS') pass('cache miss'); else fail('expected MISS');

  const wiki2 = await request(14321, '/wiki?utm_source=newsletter', { Host: 'globalstatus.app' });
  if (wiki2.headers['x-gs-wiki-cache'] === 'HIT') pass('tracking params share cache'); else fail('expected HIT');

  const chicago = await request(14321, '/wiki/chicago', { Host: 'globalstatus.app' });
  if (chicago.body.includes('<h1>Chicago</h1>') && (chicago.body.match(/<h1[\s>]/gi) || []).length === 1) pass('article one title'); else fail('article title');
  if (chicago.body.includes('/go/wiki/chicago?kind=ref') && chicago.body.includes('wiki-refs/example.webp')) pass('map screenshot and wrapper'); else fail('map');

  const signed = await request(14321, '/wiki', { Host: 'globalstatus.app', Cookie: 'SESSabcdef=1' });
  if (signed.headers['x-gs-wiki-cache'] === 'BYPASS') pass('signed-in bypass'); else fail('signed-in cache');
  if (String(signed.headers['cache-control'] || '').includes('no-store')) pass('signed-in no-store'); else fail('signed-in cache-control');

  const denied = await request(14321, '/wiki/secret-ops', { Host: 'globalstatus.app' });
  if (denied.status === 403) pass('restricted 403'); else fail('restricted status');
  const denied2 = await request(14321, '/wiki/secret-ops', { Host: 'globalstatus.app' });
  if (denied2.headers['x-gs-wiki-cache'] !== 'HIT') pass('restricted not cached'); else fail('restricted cached');

  const purge = await fetch('http://127.0.0.1:14321/_wiki-cache/purge', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-gs-wiki-cache-secret': 'test-secret' },
    body: JSON.stringify({ paths: ['/wiki/chicago'] }),
  });
  const purgeJson = await purge.json();
  if (purge.ok && purgeJson.removed >= 1) pass('purge'); else fail('purge');
  const chicago2 = await request(14321, '/wiki/chicago', { Host: 'globalstatus.app' });
  if (chicago2.headers['x-gs-wiki-cache'] === 'MISS') pass('miss after purge'); else fail('after purge');

  const other = await request(14321, '/wiki', { Host: 'noglobe.app' });
  if (other.body.includes('DRUPAL FALLBACK') && other.body.includes('host=noglobe.app')) pass('other domains stay on Drupal'); else fail('noglobe fallback ' + other.body.slice(0, 160));

  const rss = fs.readFileSync(`/proc/${child.pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/);
  console.log('INFO astro rss_kb', rss ? rss[1] : 'unknown');
}
catch (e) {
  fail(String(e) + '\n' + log);
}
finally {
  child.kill('SIGTERM');
  drupal.close();
}
process.exit(failed ? 1 : 0);
