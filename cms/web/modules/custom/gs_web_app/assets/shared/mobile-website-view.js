/* Phone layout for the 2D Website View. The shared map is created on phones
 * only when the visitor opens a layer or asks to see that map. */
(function (root) {
  "use strict";
  if (root.GSMobileView) return;
  var mq = root.matchMedia ? root.matchMedia("(max-width: 768px)") : null;
  var opened = false;
  var listeners = [];

  function phone() { return !!(mq && mq.matches); }
  function visible() { return !phone() || opened; }
  function shell() { return document.querySelector(".gs-web-app-shell"); }

  function mark() {
    var s = shell();
    if (s) {
      if (opened) s.setAttribute("data-gs-layer-map", "open");
      else s.removeAttribute("data-gs-layer-map");
    }
  }

  function notify() {
    mark();
    if (!visible()) return;
    listeners.slice().forEach(function (l) { try { l(); } catch (e) { console.error(e); } });
    if (phone()) requestAnimationFrame(function () {
      root.dispatchEvent(new Event("resize"));
    });
  }

  function set(on) {
    on = !!on;
    if (opened === on) return;
    opened = on;
    notify();
  }

  function changed() {
    if (!phone()) notify();
    else mark();
  }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener("change", changed);
    else if (mq.addListener) mq.addListener(changed);
  }

  function createMap(id, options) {
    var L = root.L;
    if (!phone()) return L.map(id, options);

    var container = typeof id === "string" ? document.getElementById(id) : id;
    var real = null;
    var opts = Object.assign({}, options || {});
    var layers = [];
    var panes = {};
    var handlers = {};
    var events = [];
    var center = L.latLng(opts.center || [0, 0]);
    var zoom = opts.zoom === undefined ? 0 : opts.zoom;
    var lastView = opts.center !== undefined ? { method: "setView", args: [opts.center, zoom, { animate: false }] } : null;
    var crs = opts.crs || L.CRS.EPSG3857;

    function size() {
      return L.point(container && container.clientWidth || Math.max(1, root.innerWidth - 48), container && container.clientHeight || 390);
    }
    function project(ll, z) { return crs.latLngToPoint(L.latLng(ll), z === undefined ? zoom : z); }
    function unproject(p, z) { return crs.pointToLatLng(L.point(p), z === undefined ? zoom : z); }

    var fake = {
      options: opts,
      _loaded: false,
      getContainer: function () { return container; },
      getCenter: function () { return L.latLng(center); },
      getZoom: function () { return zoom; },
      getMinZoom: function () { return opts.minZoom === undefined ? 0 : opts.minZoom; },
      getMaxZoom: function () { return opts.maxZoom === undefined ? Infinity : opts.maxZoom; },
      getSize: size,
      project: project,
      unproject: unproject,
      getBounds: function () {
        var c = project(center), h = size().divideBy(2);
        return L.latLngBounds(unproject(c.subtract(h)), unproject(c.add(h)));
      },
      latLngToContainerPoint: function (ll) {
        return project(ll).subtract(project(center)).add(size().divideBy(2));
      },
      containerPointToLatLng: function (p) {
        return unproject(L.point(p).subtract(size().divideBy(2)).add(project(center)));
      },
      setView: function (c, z, o) {
        center = L.latLng(c);
        if (z !== undefined) zoom = z;
        lastView = { method: "setView", args: [center, zoom, { animate: false }] };
        return proxy;
      },
      setZoom: function (z) { return fake.setView(center, z); },
      panTo: function (c) { return fake.setView(c, zoom); },
      zoomIn: function (n) { return fake.setView(center, zoom + (n || 1)); },
      zoomOut: function (n) { return fake.setView(center, zoom - (n || 1)); },
      fitBounds: function (b, o) {
        b = L.latLngBounds(b);
        if (!b.isValid()) throw new Error("Bounds are not valid.");
        o = o || {};
        var pad = L.point(o.padding || [0, 0]);
        var s = size().subtract(pad.multiplyBy(2));
        var sw = crs.latLngToPoint(b.getSouthWest(), 0), ne = crs.latLngToPoint(b.getNorthEast(), 0);
        var dx = Math.abs(ne.x - sw.x), dy = Math.abs(ne.y - sw.y);
        var z = Math.log2(Math.min(dx ? s.x / dx : Infinity, dy ? s.y / dy : Infinity));
        if (!isFinite(z)) z = o.maxZoom === undefined ? 6 : o.maxZoom;
        if (o.maxZoom !== undefined) z = Math.min(z, o.maxZoom);
        if (opts.zoomSnap !== 0) {
          var snap = opts.zoomSnap || 1;
          z = Math.floor(z / snap) * snap;
        }
        z = Math.max(fake.getMinZoom(), Math.min(fake.getMaxZoom(), z));
        fake.setView(b.getCenter(), z);
        lastView = { method: "fitBounds", args: [b, Object.assign({}, o, { animate: false })] };
        return proxy;
      },
      setMinZoom: function (z) {
        opts.minZoom = z;
        if (zoom < z) fake.setView(center, z);
        return proxy;
      },
      setMaxZoom: function (z) { opts.maxZoom = z; return proxy; },
      addLayer: function (layer) {
        if (layers.indexOf(layer) < 0) { layers.push(layer); layer._mapToAdd = proxy; }
        return proxy;
      },
      removeLayer: function (layer) {
        var i = layers.indexOf(layer);
        if (i >= 0) { layers.splice(i, 1); layer._mapToAdd = null; }
        return proxy;
      },
      hasLayer: function (layer) { return layers.indexOf(layer) >= 0; },
      eachLayer: function (fn, ctx) { layers.slice().forEach(function (l) { fn.call(ctx, l); }); return proxy; },
      createPane: function (name) {
        var p = document.createElement("div");
        panes[name] = p;
        return p;
      },
      getPane: function (name) {
        if (typeof name !== "string") return name;
        if (!panes[name]) panes[name] = document.createElement("div");
        return panes[name];
      },
      on: function () { events.push(["on", Array.prototype.slice.call(arguments)]); return proxy; },
      once: function () { events.push(["once", Array.prototype.slice.call(arguments)]); return proxy; },
      off: function () { events.push(["off", Array.prototype.slice.call(arguments)]); return proxy; },
      fire: function () { return proxy; },
      invalidateSize: function () { return proxy; },
      stop: function () { return proxy; }
    };
    fake.addEventListener = fake.on;
    fake.removeEventListener = fake.off;
    fake.latLngToLayerPoint = fake.latLngToContainerPoint;

    var proxy = new Proxy(fake, {
      get: function (target, prop) {
        if (real) {
          var v = real[prop];
          if (typeof v === "function") {
            return function () {
              var out = v.apply(real, arguments);
              return out === real ? proxy : out;
            };
          }
          return v;
        }
        if (prop in target) return target[prop];
        if (["scrollWheelZoom", "dragging", "touchZoom", "doubleClickZoom", "keyboard", "boxZoom", "tap"].indexOf(prop) >= 0) {
          if (!handlers[prop]) {
            var h = { state: null };
            handlers[prop] = h;
            h.enable = function () {
              h.state = true;
              if (real && real[prop]) real[prop].enable();
              return h;
            };
            h.disable = function () {
              h.state = false;
              if (real && real[prop]) real[prop].disable();
              return h;
            };
            h.enabled = function () { return real && real[prop] ? real[prop].enabled() : !!h.state; };
          }
          return handlers[prop];
        }
        return undefined;
      },
      set: function (target, prop, value) {
        if (real) real[prop] = value;
        else target[prop] = value;
        return true;
      }
    });

    var started = false;
    function start() {
      if (started) return;
      started = true;
      var initial = Object.assign({}, opts);
      delete initial.center;
      delete initial.zoom;
      var actual = L.map(container, initial);
      Object.keys(panes).forEach(function (name) {
        var p = actual.getPane(name) || actual.createPane(name);
        p.style.cssText = panes[name].style.cssText;
      });
      events.forEach(function (e) { actual[e[0]].apply(actual, e[1]); });
      Object.keys(handlers).forEach(function (name) {
        var h = handlers[name];
        if (h.state !== null && actual[name]) actual[name][h.state ? "enable" : "disable"]();
      });
      layers.forEach(function (layer) {
        layer._mapToAdd = null;
        actual.addLayer(layer);
      });
      layers = [];
      events = [];
      real = actual;
      if (lastView) actual[lastView.method].apply(actual, lastView.args);
    }
    listeners.push(function () {
      if (!started) start();
      else if (real) real.invalidateSize({ pan: false });
    });
    return proxy;
  }

  root.GSMobileView = {
    phone: phone,
    visible: visible,
    show: function () { set(true); },
    set: set,
    createMap: createMap,
    whenVisible: function (fn) {
      if (visible()) { fn(); return; }
      var done = false;
      listeners.push(function () {
        if (!done) { done = true; fn(); }
      });
    }
  };
})(window);
