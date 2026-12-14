/* Splash-asset service worker. Cache-first for /media/globalstatus-*-v4* only.
   Never intercepts API, PHP, data, HTML, or other site requests.
   Also shows LOCAL NEWS web push notifications (local-news.js, web-push.php):
   push -> showNotification; click -> focus the app and open the local news
   panel (same-origin paths only, never an outside link). */
var CACHE = "gs-splash-20261214zz3";
var PRECACHE = [
  "/media/globalstatus-loading-v4-poster.jpg?v=20261128zi",
  "/media/globalstatus-loading-v4-poster-1080.jpg?v=20261128zi",
  "/media/globalstatus-loading-v4-poster-1440.jpg?v=20261128zi",
  "/media/globalstatus-loading-v4-frame0.jpg?v=20261128zi",
  "/media/globalstatus-loading-v4-frame0-1080.jpg?v=20261128zi",
  "/media/globalstatus-loading-v4-frame0-1440.jpg?v=20261128zi",
  "/media/globalstatus-end-v4-9x16.jpg?v=20261128zi",
  "/media/globalstatus-end-v4-16x9.jpg?v=20261128zi",
  "/media/globalstatus-end-v4-16x9-1440.jpg?v=20261128zi",
  "/media/globalstatus-end-v4-loop-mobile-720-poster.jpg?v=20261128zj",
  "/media/globalstatus-end-v4-loop-mobile-1080-poster.jpg?v=20261128zj",
  "/media/globalstatus-end-v4-loop-desktop-1080-poster.jpg?v=20261128zj",
  "/media/globalstatus-end-v4-loop-desktop-1440-poster.jpg?v=20261128zj",
  "/media/globalstatus-end-v4-loop-mobile-720.mp4?v=20261128zj",
  "/media/globalstatus-end-v4-loop-mobile-1080.mp4?v=20261128zj",
  "/media/globalstatus-end-v4-loop-desktop-1080.mp4?v=20261128zj"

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

// ---- LOCAL NEWS web push (docs/local-news-push.md) ----------------------------
var LN_ICON = "/icon-192.png?v=20261126h";

function lnSafePath(u) {
  return typeof u === "string" && u.charAt(0) === "/" && u.charAt(1) !== "/" ? u : "/?localnews=1";
}

self.addEventListener("push", function (event) {
  var d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch (e) {
    d = { body: event.data ? event.data.text() : "" };
  }
  var title = String(d.title || "Global Status: local news").slice(0, 120);
  event.waitUntil(self.registration.showNotification(title, {
    body: String(d.body || "").slice(0, 300),
    tag: String(d.tag || "gs-local"),
    renotify: Number(d.sev || 0) >= 3,
    requireInteraction: Number(d.sev || 0) >= 4,
    icon: LN_ICON,
    badge: LN_ICON,
    timestamp: d.ts ? Number(d.ts) * 1000 : Date.now(),
    data: { url: lnSafePath(d.url) }
  }));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var url = lnSafePath(event.notification.data && event.notification.data.url);
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (new URL(c.url).origin === self.location.origin && "focus" in c) {
        c.postMessage({ type: "gs-localnews-open", url: url });
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});

// The push service rotated the subscription: re-subscribe and tell the server,
// keeping the same coarse area and settings (it looks them up by the old endpoint).
self.addEventListener("pushsubscriptionchange", function (event) {
  var old = event.oldSubscription;
  var opts = old && old.options ? old.options : null;
  if (!opts || !opts.applicationServerKey) return;
  event.waitUntil(self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: opts.applicationServerKey }).then(function (sub) {
    return fetch("/api/push/subscribe", {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON(), replaces: old.endpoint, keepArea: true })
    });
  }).catch(function () {}));
});
