/* Splash-asset service worker. Cache-first for /media/globalstatus-*-v4* only.
   Never intercepts API, PHP, data, HTML, or other site requests. */
<<<<<<< HEAD
var CACHE = "gs-splash-20261214fe2";
=======
var CACHE = "gs-splash-20261214ms1";
>>>>>>> c6f2f9e (Global Status: GLOBAL CHAT tab in the Mesh Workbench (two-way web chat relay), radio bridge shipped dormant)
var PRECACHE = [
  "/media/globalstatus-loading-v4-poster.jpg?v=20261128tw1",
  "/media/globalstatus-loading-v4-poster-1080.jpg?v=20261128tw1",
  "/media/globalstatus-loading-v4-poster-1440.jpg?v=20261128tw1",
  "/media/globalstatus-loading-v4-frame0.jpg?v=20261128tw4",
  "/media/globalstatus-loading-v4-frame0-1080.jpg?v=20261128tw4",
  "/media/globalstatus-loading-v4-frame0-1440.jpg?v=20261128tw4",
  "/media/globalstatus-end-v4-9x16.jpg?v=20261128tw1",
  "/media/globalstatus-end-v4-16x9.jpg?v=20261128tw1",
  "/media/globalstatus-end-v4-16x9-1440.jpg?v=20261128tw1",
  "/media/globalstatus-end-v4-loop-mobile-720-poster.jpg?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-mobile-1080-poster.jpg?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-desktop-1080-poster.jpg?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-desktop-1440-poster.jpg?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-mobile-720.mp4?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-mobile-1080.mp4?v=20261128tw5",
  "/media/globalstatus-end-v4-loop-desktop-1080.mp4?v=20261128tw5"
];
var SPLASH_PATH = /\/media\/globalstatus-(?:loading|end)-v4/;

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    }).catch(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf("gs-splash-") === 0 && k !== CACHE;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (!SPLASH_PATH.test(url.pathname)) return;
  // Videos use Range requests (206). Let the browser/HTTP cache handle those
  // so playback is not broken. Images are safe to serve cache-first.
  if (req.headers.get("range")) return;
  if (/\.(?:mp4|webm|ogv)$/i.test(url.pathname)) return;
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        });
      });
    })
  );
});
