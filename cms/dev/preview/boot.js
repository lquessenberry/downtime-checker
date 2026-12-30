/*
 * Dev sandbox only: runs first inside the App preview frame
 * (/_dev/app-preview/). The previewed globe app asks for its files with
 * root-relative URLs ("/api/...", "/vendor/..."). On dev those paths belong
 * to the CMS and the live-app bridge, so send them to the preview file route
 * (/_dev/app-preview/f/...), which reads them from the staging globe app.
 * Drupal paths (/gs/preview/..., /user/...) stay on the dev CMS.
 */
(function () {
  'use strict';
  var FILES = '/_dev/app-preview/f';
  var KEEP = /^\/(?:_dev\/app-preview\/|gs\/preview\/|user\/|sites\/|core\/|modules\/|themes\/)/;

  function fix(url) {
    if (typeof url !== 'string' || url === '') return url;
    try {
      var u = new URL(url, location.href);
      if (u.origin !== location.origin) return url;
      if (KEEP.test(u.pathname)) return url;
      var next = FILES + u.pathname + u.search + u.hash;
      return /^[a-z][a-z0-9+.-]*:/i.test(url) ? u.origin + next : next;
    } catch (e) {
      return url;
    }
  }

  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      if (typeof input === 'string' || input instanceof URL) {
        input = fix(String(input));
      } else if (input && typeof Request !== 'undefined' && input instanceof Request) {
        var fixed = fix(input.url);
        if (fixed !== input.url) input = new Request(fixed, input);
      }
      return nativeFetch.call(this, input, init);
    };
  }

  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    arguments[1] = fix(typeof url === 'string' ? url : String(url));
    return nativeOpen.apply(this, arguments);
  };

  if (window.Worker) {
    var NativeWorker = window.Worker;
    var Wrapped = function (url, options) {
      return new NativeWorker(fix(typeof url === 'string' ? url : String(url)), options);
    };
    Wrapped.prototype = NativeWorker.prototype;
    window.Worker = Wrapped;
  }

  // The app must not install its service worker on the dev CMS origin.
  if (navigator.serviceWorker && navigator.serviceWorker.register) {
    try {
      navigator.serviceWorker.register = function () {
        return Promise.reject(new Error('Service workers are off in the dev preview.'));
      };
    } catch (e) { /* read-only */ }
  }

  // Elements that load root-relative URLs later (images, scripts, sources).
  var props = [
    [HTMLImageElement, 'src'], [HTMLScriptElement, 'src'], [HTMLLinkElement, 'href'],
    [HTMLSourceElement, 'src'], [HTMLMediaElement, 'src'], [HTMLIFrameElement, 'src'],
  ];
  props.forEach(function (pair) {
    var proto = pair[0] && pair[0].prototype;
    var d = proto && Object.getOwnPropertyDescriptor(proto, pair[1]);
    if (!d || !d.set || !d.get) return;
    Object.defineProperty(proto, pair[1], {
      configurable: true,
      enumerable: d.enumerable,
      get: function () { return d.get.call(this); },
      set: function (v) { d.set.call(this, fix(String(v))); },
    });
  });
  var nativeSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    var n = String(name).toLowerCase();
    if ((n === 'src' || n === 'href') && /^(img|script|link|source|iframe|audio|video)$/i.test(this.tagName)) {
      value = fix(String(value));
    }
    return nativeSetAttribute.call(this, name, value);
  };
})();
