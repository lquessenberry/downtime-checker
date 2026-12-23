// SPDX-License-Identifier: GPL-3.0-or-later
// Modified from OnAir SDR (tools/web/site/public-src/sw.js) for /decoder/ subpath hosting.
// Based on OnAir by Kristijonas Adomaitis - https://on-air.dev
// OnAir contributors: https://github.com/adswill/OnAir-SDR/blob/main/CONTRIBUTORS.md

const BUILD = "bff95ae6d08f-gz4";
const CACHE = `gsa-onair-decoder-${BUILD}`;
const BASE = "/decoder/";
const SHELL = [
  BASE,
  `${BASE}dect2.js?v=bff95ae6d08f`,
  `${BASE}dect2.wasm.gz?v=bff95ae6d08f`,
  `${BASE}manifest.webmanifest`,
  `${BASE}zip-search.js?v=gz4`,
];
const SHELL_PATHS = new Set(SHELL.map((u) => u.split("?")[0]));

const ISOLATION = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
};

function isolated(res) {
  const headers = new Headers(res.headers);
  for (const [name, value] of Object.entries(ISOLATION)) {
    headers.set(name, value);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function networkFirstPage(event) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(event.request);
    if (res.type === "opaqueredirect" || (res.status >= 300 && res.status < 400)) return res;
    if (res.ok) event.waitUntil(cache.put(BASE, res.clone()));
    return isolated(res);
  } catch (err) {
    const cached = await cache.match(BASE);
    if (cached) return isolated(cached);
    throw err;
  }
}

async function cacheFirst(event) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(event.request, { ignoreSearch: true });
  if (hit) return isolated(hit);
  return isolated(await fetch(event.request));
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))
    ).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith("gsa-onair-decoder-") && name !== CACHE)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Strictly limit to /decoder/ on same origin; never touch / or /api/.
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) {
    return;
  }
  if (req.mode === "navigate" || url.pathname === BASE || url.pathname === BASE + "index.html") {
    event.respondWith(networkFirstPage(event));
    return;
  }
  if (SHELL_PATHS.has(url.pathname)) {
    event.respondWith(cacheFirst(event));
  }
});
