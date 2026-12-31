/* globalsims.app: lightweight 2D canvas map for the existing simulators.
 * Implements only the drawing interface those simulators use. No 3D engine is loaded. */
(function () {
  "use strict";
  var R = 6378137, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var canvas = document.getElementById("sims-map");
  var g = canvas.getContext("2d");
  var V = document.body.dataset.version || "";
  var W = 800, H = 600, dpr = 1, dirty = true;
  var view = { lon: -30, lat: 20, mpp: 30000 };
  var grid = false, countries = [], states = [], cities = [];
  var sources = [], imagery = [], handlers = [], errors = [];
  var clickHandler = null;

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function wrap(lon) { lon = (lon + 180) % 360; if (lon < 0) lon += 360; return lon - 180; }
  function request() { dirty = true; }
  function now() { return { ms: Date.now() }; }

  function Cartesian2(x, y) { this.x = x || 0; this.y = y || 0; }
  function Cartesian3(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  function set3(r, x, y, z) {
    r = r || new Cartesian3();
    r.x = x; r.y = y; r.z = z;
    delete r._ll;
    return r;
  }
  Cartesian3.fromRadians = function (lon, lat, h, ellipsoid, result) {
    var r = result || new Cartesian3(), c = Math.cos(lat), rad = R + (h || 0);
    set3(r, rad * c * Math.cos(lon), rad * c * Math.sin(lon), rad * Math.sin(lat));
    r._ll = { lon: lon * R2D, lat: lat * R2D, h: h || 0 };
    return r;
  };
  Cartesian3.fromDegrees = function (lon, lat, h, ellipsoid, result) {
    return Cartesian3.fromRadians(lon * D2R, lat * D2R, h, ellipsoid, result);
  };
  Cartesian3.fromDegreesArray = function (a) {
    var out = [];
    for (var i = 0; i + 1 < a.length; i += 2) out.push(Cartesian3.fromDegrees(a[i], a[i + 1]));
    return out;
  };
  Cartesian3.fromDegreesArrayHeights = function (a) {
    var out = [];
    for (var i = 0; i + 2 < a.length; i += 3) out.push(Cartesian3.fromDegrees(a[i], a[i + 1], a[i + 2]));
    return out;
  };
  Cartesian3.fromElements = function (x, y, z, r) { return set3(r, x, y, z); };
  Cartesian3.clone = function (a, r) { return a ? set3(r, a.x, a.y, a.z) : undefined; };
  Cartesian3.distance = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); };
  Cartesian3.ZERO = Object.freeze(new Cartesian3(0, 0, 0));
  Cartesian3.prototype.getValue = function () { return this; };

  function val(p) {
    var n = 0;
    while (p && typeof p === "object" && !(p instanceof Cartesian3) && typeof p.getValue === "function" && n++ < 6) {
      p = p.getValue({ ms: Date.now() });
    }
    return p;
  }
  function ll(p) {
    p = val(p);
    if (!p) return null;
    if (p._ll) return p._ll;
    var m = Math.hypot(p.x, p.y, p.z || 0);
    if (!m) return { lon: 0, lat: 0, h: -R };
    return { lon: Math.atan2(p.y, p.x) * R2D, lat: Math.asin(clamp((p.z || 0) / m, -1, 1)) * R2D, h: m - R };
  }
  function Cartographic(lon, lat, h) { this.longitude = lon || 0; this.latitude = lat || 0; this.height = h || 0; }
  Cartographic.fromCartesian = function (p) {
    var q = ll(p);
    return q ? new Cartographic(q.lon * D2R, q.lat * D2R, q.h) : undefined;
  };
  Cartographic.fromDegrees = function (lon, lat, h) { return new Cartographic(lon * D2R, lat * D2R, h || 0); };

  var probe = document.createElement("canvas").getContext("2d");
  function Color(r, g0, b, a) { this.red = r || 0; this.green = g0 || 0; this.blue = b || 0; this.alpha = a == null ? 1 : a; }
  Color.prototype.withAlpha = function (a) { return new Color(this.red, this.green, this.blue, a); };
  Color.prototype.brighten = function (m, r) {
    r = r || new Color();
    r.red = clamp(this.red + (1 - this.red) * m, 0, 1);
    r.green = clamp(this.green + (1 - this.green) * m, 0, 1);
    r.blue = clamp(this.blue + (1 - this.blue) * m, 0, 1);
    r.alpha = this.alpha;
    return r;
  };
  Color.prototype.toCssColorString = function () {
    return "rgba(" + Math.round(clamp(this.red, 0, 1) * 255) + "," + Math.round(clamp(this.green, 0, 1) * 255) + "," +
      Math.round(clamp(this.blue, 0, 1) * 255) + "," + clamp(this.alpha, 0, 1) + ")";
  };
  Color.prototype.toCssHexString = Color.prototype.toCssColorString;
  Color.fromCssColorString = function (s) {
    s = String(s || "#ffffff").trim();
    probe.fillStyle = "#ffffff";
    probe.fillStyle = s;
    var c = probe.fillStyle;
    if (c[0] === "#") {
      var h = c.slice(1);
      return new Color(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, 1);
    }
    var q = /rgba?\(([^)]+)\)/.exec(c);
    if (q) {
      var p = q[1].split(",").map(Number);
      return new Color(p[0] / 255, p[1] / 255, p[2] / 255, p.length > 3 ? p[3] : 1);
    }
    return new Color(1, 1, 1, 1);
  };
  Color.clone = function (c, r) { if (!c) return undefined; r = r || new Color(); r.red = c.red; r.green = c.green; r.blue = c.blue; r.alpha = c.alpha; return r; };
  Color.lerp = function (a, b, t, r) {
    r = r || new Color();
    r.red = a.red + (b.red - a.red) * t; r.green = a.green + (b.green - a.green) * t;
    r.blue = a.blue + (b.blue - a.blue) * t; r.alpha = a.alpha + (b.alpha - a.alpha) * t;
    return r;
  };
  Color.WHITE = new Color(1, 1, 1, 1);
  Color.BLACK = new Color(0, 0, 0, 1);
  Color.TRANSPARENT = new Color(0, 0, 0, 0);

  function colorOf(m) {
    m = val(m);
    if (!m) return null;
    if (m instanceof Color) return m;
    if (typeof m === "string") return Color.fromCssColorString(m);
    if (m.color !== undefined) return colorOf(m.color);
    if (m.uniforms && m.uniforms.color) return colorOf(m.uniforms.color);
    return null;
  }
  function css(m, fallback) { var c = colorOf(m); return c ? c.toCssColorString() : (fallback || "#ffffff"); }

  /* Web Mercator, matching the Leaflet tile map beneath the simulator overlay. */
  var MAX_LAT = 85.05112878;
  function kx() { return Math.max(0.05, Math.cos(clamp(view.lat, -MAX_LAT, MAX_LAT) * D2R)); }
  function merc(lat) { return Math.log(Math.tan(Math.PI / 4 + clamp(lat, -MAX_LAT, MAX_LAT) * D2R / 2)); }
  function inverseMerc(y) { return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * R2D; }
  function project(lon, lat) {
    var dl = lon - view.lon;
    if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
    var scale = R * kx() / view.mpp;
    return { x: W / 2 + dl * D2R * scale, y: H / 2 - (merc(lat) - merc(view.lat)) * scale };
  }
  function unproject(x, y) {
    var scale = R * kx() / view.mpp;
    return {
      lon: wrap(view.lon + (x - W / 2) / (D2R * scale)),
      lat: clamp(inverseMerc(merc(view.lat) - (y - H / 2) / scale), -MAX_LAT, MAX_LAT)
    };
  }
  function panBy(dx, dy) {
    var c = unproject(W / 2 - dx, H / 2 - dy);
    view.lon = c.lon; view.lat = c.lat;
  }
  function screen(p) { var q = ll(p); return q ? project(q.lon, q.lat) : null; }
  function ground(pos) {
    if (!pos) return undefined;
    var q = unproject(pos.x, pos.y);
    return Cartesian3.fromDegrees(q.lon, q.lat);
  }

  function Event() { this.listeners = []; }
  Event.prototype.addEventListener = function (f) {
    var self = this;
    this.listeners.push(f);
    return function () { self.removeEventListener(f); };
  };
  Event.prototype.removeEventListener = function (f) { this.listeners = this.listeners.filter(function (x) { return x !== f; }); };
  Event.prototype.raise = function () {
    var args = arguments;
    this.listeners.slice().forEach(function (f) {
      try { f.apply(null, args); } catch (e) { report(e); }
    });
  };
  function report(e) {
    var s = String(e && e.stack || e);
    if (errors.indexOf(s) < 0) { errors.push(s); console.error(e); }
  }

  var uid = 0;
  function Entity(o) {
    Object.assign(this, o || {});
    if (this.show === undefined) this.show = true;
    if (this.id === undefined) this.id = "sims2d-" + (++uid);
  }
  function Entities() {
    var list = [];
    this.values = list;
    this.add = function (o) { var e = o instanceof Entity ? o : new Entity(o); list.push(e); request(); return e; };
    this.remove = function (e) { var i = list.indexOf(e); if (i >= 0) list.splice(i, 1); request(); return i >= 0; };
    this.removeById = function (id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) { list.splice(i, 1); request(); return true; } return false; };
    this.removeAll = function () { list.length = 0; request(); };
    this.contains = function (e) { return list.indexOf(e) >= 0; };
    this.getById = function (id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return undefined; };
    this.suspendEvents = function () {};
    this.resumeEvents = function () { request(); };
    Object.defineProperty(this, "length", { get: function () { return list.length; } });
  }
  function CustomDataSource(name) { this.name = name; this.show = true; this.entities = new Entities(); }

  /* Column-major 4x4 matrices, matching the local east-north-up frames used by effects. */
  function Matrix4() { for (var i = 0; i < 16; i++) this[i] = i % 5 === 0 ? 1 : 0; }
  Matrix4.IDENTITY = Object.freeze(new Matrix4());
  Matrix4.equals = function (a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    for (var i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
    return true;
  };
  Matrix4.multiplyByPoint = function (m, p, r) {
    r = r || new Cartesian3();
    var x = p.x, y = p.y, z = p.z;
    return set3(r,
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]);
  };
  Matrix4.inverseTransformation = function (m, r) {
    r = r || new Matrix4();
    for (var row = 0; row < 3; row++) for (var col = 0; col < 3; col++) r[col * 4 + row] = m[row * 4 + col];
    for (var k = 0; k < 3; k++) r[12 + k] = -(r[k] * m[12] + r[4 + k] * m[13] + r[8 + k] * m[14]);
    r[3] = r[7] = r[11] = 0; r[15] = 1;
    return r;
  };
  function enu(origin) {
    var q = ll(origin), lo = q.lon * D2R, la = q.lat * D2R, m = new Matrix4();
    var e = [-Math.sin(lo), Math.cos(lo), 0];
    var n = [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)];
    var u = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    for (var i = 0; i < 3; i++) { m[i] = e[i]; m[4 + i] = n[i]; m[8 + i] = u[i]; }
    m[12] = origin.x; m[13] = origin.y; m[14] = origin.z;
    return m;
  }

  function Collection(kind) { this.kind = kind; this.items = []; this.show = true; this.destroyed = false; }
  Collection.prototype.add = function (o) {
    var item = Object.assign({ show: true }, o || {});
    item.setImage = function (id, image) { this.image = image; request(); };
    this.items.push(item); request(); return item;
  };
  Collection.prototype.remove = function (o) { var i = this.items.indexOf(o); if (i >= 0) this.items.splice(i, 1); request(); return i >= 0; };
  Collection.prototype.removeAll = function () { this.items.length = 0; request(); };
  Collection.prototype.contains = function (o) { return this.items.indexOf(o) >= 0; };
  Collection.prototype.get = function (i) { return this.items[i]; };
  Collection.prototype.destroy = function () { this.items.length = 0; this.destroyed = true; return undefined; };
  Collection.prototype.isDestroyed = function () { return this.destroyed; };
  Collection.prototype.raiseToTop = function (o) { var i = this.items.indexOf(o); if (i >= 0) { this.items.splice(i, 1); this.items.push(o); } };
  Object.defineProperty(Collection.prototype, "length", { get: function () { return this.items.length; } });
  function BillboardCollection(o) { Collection.call(this, "billboards"); Object.assign(this, o || {}); }
  BillboardCollection.prototype = Object.create(Collection.prototype);
  BillboardCollection.prototype.constructor = BillboardCollection;

  function Obj(o) { Object.assign(this, o || {}); }
  function Primitive(o) {
    Object.assign(this, o || {});
    this.kind = "primitive"; this.show = this.show !== false; this.ready = true;
    var inst = this.geometryInstances;
    this._attrs = inst && inst.attributes ? inst.attributes : {};
  }
  Primitive.prototype.getGeometryInstanceAttributes = function () { return this._attrs; };
  Primitive.prototype.destroy = function () { this.destroyed = true; };
  Primitive.prototype.isDestroyed = function () { return !!this.destroyed; };

  function ParticleSystem(o) {
    Object.assign(this, o || {});
    this.kind = "particles"; this.show = this.show !== false; this.born = performance.now(); this.parts = [];
    var n = Math.min(36, Math.max(6, Math.round((this.emissionRate || 30) / 5)));
    var rad = this.emitter && this.emitter.radius || 20;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * rad;
      this.parts.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, z: 0, a: a, life: (this.minimumParticleLife || 0.5) + Math.random() * ((this.maximumParticleLife || 1) - (this.minimumParticleLife || 0.5)) });
    }
  }
  ParticleSystem.prototype.destroy = function () { this.destroyed = true; };
  ParticleSystem.prototype.isDestroyed = function () { return !!this.destroyed; };

  function Handler(element) { this.element = element; this.actions = {}; handlers.push(this); }
  Handler.prototype.setInputAction = function (f, type) { this.actions[type] = f; };
  Handler.prototype.getInputAction = function (type) { return this.actions[type]; };
  Handler.prototype.removeInputAction = function (type) { delete this.actions[type]; };
  Handler.prototype.destroy = function () { this.actions = {}; this.destroyed = true; handlers = handlers.filter(function (h) { return h !== this; }, this); handlers = handlers.filter(Boolean); };
  Handler.prototype.isDestroyed = function () { return !!this.destroyed; };
  function fire(type, ev) {
    handlers.slice().forEach(function (h) {
      if (h.destroyed) return;
      var f = h.actions[type];
      if (f) { try { f(ev); } catch (e) { report(e); } }
    });
  }

  var images = new Map();
  function image(src) {
    src = val(src);
    if (!src) return null;
    if (typeof src !== "string") {
      if (src instanceof HTMLImageElement) return src.complete && src.naturalWidth ? src : null;
      return src;
    }
    var im = images.get(src);
    if (!im) {
      if (images.size > 1200) images.delete(images.keys().next().value);
      im = new Image();
      im.onload = request;
      im.src = src;
      images.set(src, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  var tints = new WeakMap();
  function tinted(im, c) {
    if (!c || (c.red > 0.98 && c.green > 0.98 && c.blue > 0.98)) return im;
    var key = [c.red, c.green, c.blue].map(function (v) { return Math.round(clamp(v, 0, 1) * 8); }).join(",");
    var m = tints.get(im);
    if (!m) { m = new Map(); tints.set(im, m); }
    if (m.has(key)) return m.get(key);
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    if (!w || !h) return im;
    var cv = document.createElement("canvas");
    cv.width = Math.min(w, 512); cv.height = Math.max(1, Math.round(h * cv.width / w));
    var x = cv.getContext("2d");
    x.drawImage(im, 0, 0, cv.width, cv.height);
    x.globalCompositeOperation = "multiply";
    x.fillStyle = new Color(c.red, c.green, c.blue, 1).toCssColorString();
    x.fillRect(0, 0, cv.width, cv.height);
    x.globalCompositeOperation = "destination-in";
    x.drawImage(im, 0, 0, cv.width, cv.height);
    if (m.size > 40) m.clear();
    m.set(key, cv);
    return cv;
  }

  /* Elevation: the same public ArcGIS elevation service as the 3D view, exported as
   * a raster; public Terrarium tiles are the fallback. Neither needs a 3D engine. */
  function decodeTiff(buf) {
    var d = new DataView(buf);
    var le = d.getUint16(0, false) === 0x4949;
    var u16 = function (o) { return d.getUint16(o, le); };
    var u32 = function (o) { return d.getUint32(o, le); };
    var off = u32(4), n = u16(off), tags = {};
    for (var i = 0; i < n; i++) {
      var p = off + 2 + i * 12, tag = u16(p), type = u16(p + 2), count = u32(p + 4);
      var size = type === 3 ? 2 : type === 4 ? 4 : type === 1 ? 1 : type === 12 ? 8 : 0;
      if (!size || [256, 257, 258, 259, 273, 277, 278, 279, 322, 323, 324, 325, 339].indexOf(tag) < 0) continue;
      var base = size * count <= 4 ? p + 8 : u32(p + 8), arr = [];
      for (var j = 0; j < count; j++) arr.push(size === 2 ? u16(base + j * 2) : size === 1 ? d.getUint8(base + j) : u32(base + j * 4));
      tags[tag] = arr;
    }
    var w = tags[256][0], h = tags[257][0];
    if (tags[259][0] !== 1 || tags[258][0] !== 32 || !tags[339] || tags[339][0] !== 3) throw new Error("Unsupported elevation raster");
    var out = new Float32Array(w * h);
    if (tags[322]) {
      var tw = tags[322][0], th = tags[323][0], across = Math.ceil(w / tw);
      for (var t = 0; t < tags[324].length; t++) {
        var tx = (t % across) * tw, ty = Math.floor(t / across) * th, start = tags[324][t];
        for (var y = 0; y < th && ty + y < h; y++) for (var x = 0; x < tw && tx + x < w; x++) {
          out[(ty + y) * w + tx + x] = d.getFloat32(start + (y * tw + x) * 4, le);
        }
      }
    } else {
      var rows = tags[278] ? tags[278][0] : h;
      for (var s = 0; s < tags[273].length; s++) {
        for (var k = 0; k < rows * w && s * rows * w + k < w * h; k++) out[s * rows * w + k] = d.getFloat32(tags[273][s] + k * 4, le);
      }
    }
    return { w: w, h: h, data: out };
  }
  function bounds(positions) {
    var w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    positions.forEach(function (p) {
      w = Math.min(w, p.longitude * R2D); e = Math.max(e, p.longitude * R2D);
      s = Math.min(s, p.latitude * R2D); n = Math.max(n, p.latitude * R2D);
    });
    return { w: w, s: s, e: e, n: n };
  }
  function timedFetch(url, ms) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 15000);
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error("Elevation request failed: " + r.status);
      return r;
    }, function (e) { clearTimeout(timer); throw e; });
  }
  async function arcElevation(url, positions) {
    var b = bounds(positions);
    var count = Math.min(256, Math.max(16, Math.ceil(Math.sqrt(positions.length))));
    var dx = Math.max((b.e - b.w) / Math.max(1, count - 1), 0.00001);
    var dy = Math.max((b.n - b.s) / Math.max(1, count - 1), 0.00001);
    var w = b.w - dx / 2, e = b.e + dx / 2, s = b.s - dy / 2, n = b.n + dy / 2;
    var q = "?bbox=" + [w, s, e, n].join(",") + "&bboxSR=4326&imageSR=4326&size=" + count + "," + count +
      "&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image";
    var r = await timedFetch(url + "/exportImage" + q, 15000);
    var t = decodeTiff(await r.arrayBuffer());
    var valid = 0;
    positions.forEach(function (p) {
      var x = clamp(Math.floor((p.longitude * R2D - w) / (e - w) * t.w), 0, t.w - 1);
      var y = clamp(Math.floor((n - p.latitude * R2D) / (n - s) * t.h), 0, t.h - 1);
      var h = t.data[y * t.w + x];
      p.height = isFinite(h) && h > -12000 && h < 10000 ? h : 0;
      if (isFinite(h) && h > -12000 && h < 10000) valid++;
    });
    if (!valid) throw new Error("Elevation raster is empty");
    return positions;
  }
  var tileCache = new Map();
  function terrainTile(z, x, y) {
    var max = Math.pow(2, z);
    x = ((x % max) + max) % max; y = clamp(y, 0, max - 1);
    var key = z + "/" + x + "/" + y;
    if (!tileCache.has(key)) {
      tileCache.set(key, timedFetch("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + key + ".png", 15000)
        .then(function (r) { return r.blob(); })
        .then(function (blob) { return createImageBitmap(blob); })
        .then(function (bm) {
          var c = document.createElement("canvas"); c.width = 256; c.height = 256;
          var cx = c.getContext("2d", { willReadFrequently: true });
          cx.drawImage(bm, 0, 0);
          return cx.getImageData(0, 0, 256, 256).data;
        }).catch(function (e) { tileCache.delete(key); throw e; }));
      if (tileCache.size > 40) tileCache.delete(tileCache.keys().next().value);
    }
    return tileCache.get(key);
  }
  async function tileElevation(positions) {
    var b = bounds(positions), span = Math.max(b.e - b.w, b.n - b.s, 0.001);
    var z = clamp(Math.floor(Math.log2(360 / span)), 1, 12);
    function xy(p) {
      var n = Math.pow(2, z), lat = clamp(p.latitude * R2D, -85, 85) * D2R;
      return {
        x: (p.longitude * R2D + 180) / 360 * n,
        y: (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * n
      };
    }
    var need = new Map();
    positions.forEach(function (p) {
      var q = xy(p), x = Math.floor(q.x), y = Math.floor(q.y), k = x + "," + y;
      if (!need.has(k)) need.set(k, terrainTile(z, x, y));
    });
    var loaded = new Map();
    await Promise.all(Array.from(need.keys()).map(function (k) { return need.get(k).then(function (d) { loaded.set(k, d); }); }));
    positions.forEach(function (p) {
      var q = xy(p), x = Math.floor(q.x), y = Math.floor(q.y), d = loaded.get(x + "," + y);
      var i = (clamp(Math.floor((q.y - y) * 256), 0, 255) * 256 + clamp(Math.floor((q.x - x) * 256), 0, 255)) * 4;
      p.height = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
    });
    return positions;
  }

  function CallbackProperty(f) { this.getValue = f; this.isConstant = false; }
  function ObjMaterial(o) { Object.assign(this, o || {}); }
  var C = {
    ArcType: { GEODESIC: 0, RHUMB: 1, NONE: 2 },
    BillboardCollection: BillboardCollection,
    BlendOption: { OPAQUE: 0, TRANSLUCENT: 1 },
    BoundingSphere: function (center, radius) { this.center = center; this.radius = radius || 0; },
    CallbackProperty: CallbackProperty,
    ConstantPositionProperty: function (v) { this.getValue = function () { return v; }; },
    Cartesian2: Cartesian2, Cartesian3: Cartesian3, Cartographic: Cartographic,
    Cesium3DTileset: function () {},
    CircleEmitter: function (r) { this.radius = r; },
    SphereEmitter: function (r) { this.radius = r; },
    ClassificationType: { TERRAIN: 0, CESIUM_3D_TILE: 1, BOTH: 2 },
    Color: Color,
    ColorGeometryInstanceAttribute: {
      fromColor: function (c) { return { value: new Uint8Array([c.red * 255, c.green * 255, c.blue * 255, c.alpha * 255]) }; },
      toValue: function (c) { return new Uint8Array([c.red * 255, c.green * 255, c.blue * 255, c.alpha * 255]); }
    },
    ColorMaterialProperty: function (c) { this.color = c; },
    CustomDataSource: CustomDataSource,
    Entity: Entity,
    DistanceDisplayCondition: function (near, far) { this.near = near; this.far = far; },
    Ellipsoid: { WGS84: { radii: new Cartesian3(R, R, R), maximumRadius: R, minimumRadius: R } },
    EllipsoidGeometry: Obj,
    EllipsoidalOccluder: function () { this.isPointVisible = function () { return true; }; },
    GeometryInstance: Obj,
    HeadingPitchRange: function (heading, pitch, range) { this.heading = heading; this.pitch = pitch; this.range = range; },
    HeightReference: { NONE: 0, CLAMP_TO_GROUND: 1, RELATIVE_TO_GROUND: 2 },
    HorizontalOrigin: { CENTER: 0, LEFT: 1, RIGHT: -1 },
    VerticalOrigin: { CENTER: 0, BOTTOM: 1, BASELINE: 2, TOP: -1 },
    ImageMaterialProperty: function (o) { Object.assign(this, o || {}); this.isImage = true; },
    JulianDate: { now: now, fromDate: function (d) { return { ms: d.getTime() }; }, toDate: function (t) { return new Date(t.ms); }, clone: function (t) { return { ms: t.ms }; } },
    LabelStyle: { FILL: 0, OUTLINE: 1, FILL_AND_OUTLINE: 2 },
    Math: { toDegrees: function (r) { return r * R2D; }, toRadians: function (d) { return d * D2R; }, clamp: clamp, PI: Math.PI, PI_OVER_TWO: Math.PI / 2, TWO_PI: Math.PI * 2 },
    Matrix4: Matrix4,
    ParticleSystem: ParticleSystem,
    PerInstanceColorAppearance: function (o) { Object.assign(this, o || {}); },
    PolygonHierarchy: function (positions, holes) { this.positions = positions || []; this.holes = holes || []; },
    PolylineArrowMaterialProperty: function (o) { Object.assign(this, o || {}); this.arrow = true; },
    PolylineDashMaterialProperty: function (o) { Object.assign(this, o || {}); this.dashed = true; },
    PolylineGlowMaterialProperty: function (o) { Object.assign(this, o || {}); this.glow = true; },
    PostProcessStage: function (o) { Object.assign(this, o || {}); },
    Primitive: Primitive,
    Rectangle: {
      fromDegrees: function (w, s, e, n) { return { west: w * D2R, south: s * D2R, east: e * D2R, north: n * D2R }; },
      fromRadians: function (w, s, e, n) { return { west: w, south: s, east: e, north: n }; },
      center: function (r) { return new Cartographic((r.west + r.east) / 2, (r.south + r.north) / 2, 0); }
    },
    SceneTransforms: {
      worldToWindowCoordinates: function (scene, p, result) {
        var q = screen(p);
        if (!q) return undefined;
        if (result) { result.x = q.x; result.y = q.y; return result; }
        return new Cartesian2(q.x, q.y);
      }
    },
    ScreenSpaceEventHandler: Handler,
    ScreenSpaceEventType: { LEFT_DOWN: 0, LEFT_UP: 1, LEFT_CLICK: 2, LEFT_DOUBLE_CLICK: 3, RIGHT_DOWN: 5, RIGHT_UP: 6, RIGHT_CLICK: 7, MOUSE_MOVE: 15 },
    Transforms: { eastNorthUpToFixedFrame: enu },
    UniformType: { FLOAT: 0, VEC3: 1 },
    defined: function (v) { return v !== undefined && v !== null; },
    SingleTileImageryProvider: {
      fromUrl: function (url, o) {
        return new Promise(function (resolve, reject) {
          var im = new Image();
          im.onload = function () { resolve({ image: im, rectangle: o && o.rectangle }); };
          im.onerror = function () { reject(new Error("Simulation overlay could not load")); };
          im.src = url;
        });
      }
    },
    ArcGISTiledElevationTerrainProvider: { fromUrl: function (url) { return Promise.resolve({ type: "arc", url: url }); } },
    CesiumTerrainProvider: { fromIonAssetId: function () { return Promise.resolve({ type: "tiles" }); } },
    sampleTerrain: function (provider, level, positions) { return C.sampleTerrainMostDetailed(provider, positions); },
    sampleTerrainMostDetailed: function (provider, positions) {
      if (provider && provider.type === "arc") return arcElevation(provider.url, positions);
      return tileElevation(positions);
    }
  };
  C.PerInstanceColorAppearance.VERTEX_FORMAT = {};
  C.SceneTransforms.wgs84ToWindowCoordinates = C.SceneTransforms.worldToWindowCoordinates;

  function rectView(r) {
    var w = r.west * R2D, e = r.east * R2D, s = clamp(r.south * R2D, -MAX_LAT, MAX_LAT), n = clamp(r.north * R2D, -MAX_LAT, MAX_LAT);
    if (e < w) e += 360;
    var lat = inverseMerc((merc(s) + merc(n)) / 2), lon = wrap((w + e) / 2);
    var k = Math.max(0.05, Math.cos(lat * D2R));
    var mpp = Math.max((merc(n) - merc(s)) * R * k / H, (e - w) * D2R * R * k / W, 0.5);
    return { lon: lon, lat: lat, mpp: mpp };
  }
  function heightMpp(h) { return Math.max(0.5, 2 * Math.max(1, h) * Math.tan(30 * D2R) / Math.max(H, 1)); }
  function currentHeight() { return view.mpp * Math.max(H, 1) / (2 * Math.tan(30 * D2R)); }

  var flight = 0;
  function flyTo(o) {
    if (!o || !o.destination) return;
    var d = o.destination, target;
    if (d.west !== undefined) target = rectView(d);
    else {
      var q = ll(d);
      target = { lon: q.lon, lat: q.lat, mpp: heightMpp(q.h) };
    }
    if (o.orientation && d.west === undefined && o.orientation.pitch !== undefined && o.orientation.pitch > -Math.PI / 2 + 0.01) {
      /* Keep the requested center; the 2D map is always viewed from above. */
    }
    animate(target, o.duration === 0 ? 0 : 450, o.complete, o.cancel);
  }
  function animate(target, duration, complete, cancel) {
    cancelFlight();
    var id = ++flight, from = { lon: view.lon, lat: view.lat, mpp: view.mpp }, t0 = performance.now();
    activeCancel = cancel || null;
    if (!duration || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      view = target; activeCancel = null; request();
      if (complete) setTimeout(complete, 0);
      return;
    }
    var dl = wrap(target.lon - from.lon);
    function step(t) {
      if (id !== flight) return;
      var u = clamp((t - t0) / duration, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      view.lon = wrap(from.lon + dl * e);
      view.lat = from.lat + (target.lat - from.lat) * e;
      view.mpp = Math.exp(Math.log(from.mpp) + (Math.log(target.mpp) - Math.log(from.mpp)) * e);
      request();
      if (u < 1) requestAnimationFrame(step);
      else { activeCancel = null; if (complete) complete(); }
    }
    requestAnimationFrame(step);
  }
  var activeCancel = null;
  function cancelFlight() {
    flight++;
    var c = activeCancel; activeCancel = null;
    if (c) c();
  }

  var camera = {
    heading: 0, pitch: -Math.PI / 2, roll: 0, transform: Matrix4.IDENTITY,
    flyTo: flyTo,
    setView: function (o) { if (o) flyTo(Object.assign({}, o, { duration: 0 })); },
    cancelFlight: cancelFlight,
    pickEllipsoid: function (pos) { return ground(pos); },
    getPickRay: function (pos) { return { screen: pos }; },
    getPixelSize: function () { return view.mpp; },
    getRectangleCameraCoordinates: function (r) {
      var v = rectView(r);
      return Cartesian3.fromDegrees(v.lon, v.lat, v.mpp * Math.max(H, 1) / (2 * Math.tan(30 * D2R)));
    },
    lookAtTransform: function (m, offset) {
      if (!m || Matrix4.equals(m, Matrix4.IDENTITY)) { this.transform = Matrix4.IDENTITY; return; }
      var q = ll(new Cartesian3(m[12], m[13], m[14]));
      var range = offset && offset.range ? offset.range : 3000;
      /* A close cinematic camera in 3D should not hide the rings on the 2D map. */
      var mpp = heightMpp(range * 2.5);
      if (mpp < view.mpp) { view.lon = q.lon; view.lat = q.lat; request(); }
      else animate({ lon: q.lon, lat: q.lat, mpp: mpp }, 300);
    },
    changed: new Event(), moveEnd: new Event(), moveStart: new Event()
  };
  Object.defineProperties(camera, {
    position: { get: function () { return Cartesian3.fromDegrees(view.lon, view.lat, currentHeight()); } },
    positionWC: { get: function () { return camera.position; } },
    positionCartographic: { get: function () { return new Cartographic(view.lon * D2R, view.lat * D2R, currentHeight()); } }
  });

  function allEntities() {
    var out = [];
    sources.forEach(function (ds) {
      if (ds.show === false) return;
      ds.entities.values.forEach(function (e) { if (val(e.show) !== false) out.push(e); });
    });
    return out;
  }
  function ringPath(points, close) {
    var path = new Path2D(), started = false, prev = null, px = 0;
    var k = kx(), scale = D2R * R / view.mpp;
    for (var i = 0; i < points.length; i++) {
      var q = ll(points[i]);
      if (!q) continue;
      var x, y = H / 2 - (merc(q.lat) - merc(view.lat)) * R / view.mpp * k;
      if (!prev) x = project(q.lon, q.lat).x;
      else {
        var dl = q.lon - prev.lon;
        if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
        x = px + dl * scale * k;
      }
      if (!started) { path.moveTo(x, y); started = true; } else path.lineTo(x, y);
      prev = q; px = x;
    }
    if (close && started) path.closePath();
    return path;
  }
  function polygonPath(h) {
    h = val(h);
    if (!h) return null;
    var pts = Array.isArray(h) ? h : val(h.positions);
    if (!pts || pts.length < 3) return null;
    var path = ringPath(pts, true);
    (h.holes || []).forEach(function (hole) {
      var hp = polygonPath(hole);
      if (hp) path.addPath(hp);
    });
    return path;
  }
  function ellipsePoints(center, a, b, rotation) {
    var q = ll(center);
    if (!q) return [];
    var out = [], la = q.lat * D2R, lo = q.lon * D2R;
    for (var i = 0; i <= 72; i++) {
      var t = i / 72 * Math.PI * 2;
      var ex = Math.sin(t) * b, ny = Math.cos(t) * a;
      var dist = Math.hypot(ex, ny) / R;
      var bearing = Math.atan2(ex, ny) - (rotation || 0);
      var lat2 = Math.asin(clamp(Math.sin(la) * Math.cos(dist) + Math.cos(la) * Math.sin(dist) * Math.cos(bearing), -1, 1));
      var lon2 = lo + Math.atan2(Math.sin(bearing) * Math.sin(dist) * Math.cos(la), Math.cos(dist) - Math.sin(la) * Math.sin(lat2));
      out.push(Cartesian3.fromRadians(lon2, lat2));
    }
    return out;
  }
  function rectCorners(r) {
    var a = project(r.west * R2D, r.north * R2D);
    var east = r.east, west = r.west;
    if (east < west) east += Math.PI * 2;
    var scale = R * kx() / view.mpp;
    return { x: a.x, y: a.y, w: (east - west) * R * kx() / view.mpp, h: (merc(r.north * R2D) - merc(r.south * R2D)) * scale };
  }
  function visible(gr) {
    if (!gr || val(gr.show) === false) return false;
    var dc = val(gr.distanceDisplayCondition);
    if (dc) { var h = currentHeight(); if (h < dc.near || h > dc.far) return false; }
    return true;
  }

  function fillMaterial(path, material) {
    var m = val(material);
    if (m && m.isImage) {
      var im = image(m.image);
      if (!im) return;
      var c = colorOf(m.color);
      /* Image materials are drawn by the caller when bounds are known. */
      g.save(); g.clip(path, "evenodd");
      if (c) { g.fillStyle = c.toCssColorString(); g.fillRect(0, 0, W, H); }
      g.restore();
      return;
    }
    g.fillStyle = css(m, "rgba(255,255,255,0.25)");
    g.fill(path, "evenodd");
  }
  function drawImageMaterial(m, x, y, w, h) {
    var im = image(m.image);
    if (!im || w <= 0 || h <= 0) return;
    var c = colorOf(m.color);
    g.save();
    if (c) g.globalAlpha *= clamp(c.alpha, 0, 1);
    try { g.drawImage(tinted(im, c), x, y, w, h); } catch (e) { report(e); }
    g.restore();
  }

  function drawBillboard(b, matrix) {
    if (!visible(b)) return null;
    var p = val(b.position);
    if (!p) return null;
    var lift = 0;
    if (matrix && !Matrix4.equals(matrix, Matrix4.IDENTITY)) {
      lift = p.z || 0;
      p = Matrix4.multiplyByPoint(matrix, p);
    }
    var q = screen(p);
    if (!q) return null;
    var im = image(b.image);
    if (!im) return null;
    var scale = val(b.scale); if (scale == null) scale = 1;
    var w = val(b.width), h = val(b.height);
    var iw = im.naturalWidth || im.width || 32, ih = im.naturalHeight || im.height || 32;
    if (w == null) w = h != null ? h * iw / ih : iw;
    if (h == null) h = w * ih / iw;
    if (val(b.sizeInMeters)) { w /= view.mpp; h /= view.mpp; }
    w *= scale; h *= scale;
    if (!(w > 0.2 && h > 0.2)) return null;
    var off = val(b.pixelOffset) || { x: 0, y: 0 };
    var x = q.x + off.x, y = q.y + off.y - lift / view.mpp;
    var ho = val(b.horizontalOrigin), vo = val(b.verticalOrigin);
    var dx = ho === 1 ? 0 : ho === -1 ? -w : -w / 2;
    var dy = vo === 1 || vo === 2 ? -h : vo === -1 ? 0 : -h / 2;
    if (x + w < -w || y + h < -h || x - w > W + w || y - h > H + h) return null;
    var c = colorOf(b.color);
    if (c && c.alpha <= 0.002) return null;
    g.save();
    g.translate(x, y);
    var rot = val(b.rotation);
    if (rot) g.rotate(-rot);
    if (c) g.globalAlpha *= clamp(c.alpha, 0, 1);
    try { g.drawImage(tinted(im, c), dx, dy, w, h); } catch (e) { report(e); }
    g.restore();
    return { x: x + dx, y: y + dy, w: w, h: h };
  }

  function drawLabel(e) {
    var l = e.label;
    if (!visible(l)) return;
    var q = screen(e.position), text = val(l.text);
    if (!q || text == null || text === "") return;
    if (q.x < -200 || q.x > W + 200 || q.y < -100 || q.y > H + 100) return;
    var off = val(l.pixelOffset) || { x: 0, y: 0 };
    var font = val(l.font) || "12px sans-serif";
    var sc = val(l.scale) || 1;
    g.save();
    g.font = font;
    var lines = String(text).split("\n");
    var size = parseFloat((/([\d.]+)px/.exec(font) || [0, 12])[1]) || 12;
    var lh = size * 1.2, total = lines.length * lh;
    var width = Math.max.apply(null, lines.map(function (s) { return g.measureText(s).width; }));
    var ho = val(l.horizontalOrigin), vo = val(l.verticalOrigin);
    var x = q.x + off.x, y = q.y + off.y;
    var left = ho === 1 ? 0 : ho === -1 ? -width : -width / 2;
    var top = vo === 1 || vo === 2 ? -total : vo === -1 ? 0 : -total / 2;
    g.translate(x, y); g.scale(sc, sc);
    if (val(l.showBackground)) {
      var pad = val(l.backgroundPadding) || { x: 7, y: 5 };
      g.fillStyle = css(l.backgroundColor, "rgba(7,13,26,0.75)");
      g.fillRect(left - pad.x, top - pad.y, width + pad.x * 2, total + pad.y * 2);
    }
    g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round";
    lines.forEach(function (line, i) {
      var lw = g.measureText(line).width;
      var lx = ho === 1 ? 0 : ho === -1 ? -lw : -lw / 2;
      var ly = top + lh * (i + 0.5);
      if (val(l.style) === 2 || val(l.style) === 1) {
        g.strokeStyle = css(l.outlineColor, "#07101e");
        g.lineWidth = val(l.outlineWidth) || 3;
        g.strokeText(line, lx, ly);
      }
      g.fillStyle = css(l.fillColor, "#ffffff");
      g.fillText(line, lx, ly);
    });
    g.restore();
  }

  function makeBase(rings) {
    return rings.map(function (ring) {
      var w = 180, e = -180, s = 90, n = -90;
      ring.forEach(function (p) { if (p[0] < w) w = p[0]; if (p[0] > e) e = p[0]; if (p[1] < s) s = p[1]; if (p[1] > n) n = p[1]; });
      return { p: ring, b: [w, s, e, n] };
    });
  }
  /* Leaflet loads detailed raster tiles for the current location and zoom. */
  var ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  function esri(name) { return ESRI + name + "/MapServer/tile/{z}/{y}/{x}"; }
  var BASEMAPS = {
    satellite: {
      label: "Aerial / Satellite", credit: "Esri, Maxar, Earthstar Geographics",
      layers: [{url:esri("World_Imagery"), maxNativeZoom:19}, {url:esri("Reference/World_Boundaries_and_Places"), maxNativeZoom:19}],
      fallback: [{url:"https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg", maxNativeZoom:14}]
    },
    street: {
      label: "Street Map", credit: "© OpenStreetMap contributors",
      layers: [{url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxNativeZoom:19}],
      fallback: [{url:esri("World_Street_Map"), maxNativeZoom:19}]
    },
    topo: {
      label: "Topographic / Terrain", credit: "Esri",
      layers: [{url:esri("World_Topo_Map"), maxNativeZoom:19}],
      fallback: [{url:"https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", maxNativeZoom:17}]
    },
    dark: {
      label: "Dark Map", credit: "Esri",
      layers: [{url:esri("Canvas/World_Dark_Gray_Base"), maxNativeZoom:16}, {url:esri("Canvas/World_Dark_Gray_Reference"), maxNativeZoom:16}],
      fallback: [{url:esri("World_Street_Map"), maxNativeZoom:19}]
    }
  };
  var tileHost = document.createElement("div");
  tileHost.id = "sims-tiles";
  tileHost.setAttribute("aria-hidden", "true");
  canvas.parentElement.insertBefore(tileHost, canvas);
  var leaflet = L.map(tileHost, {
    center:[view.lat,view.lon], zoom:2, minZoom:0, maxZoom:22, zoomSnap:0, zoomDelta:1,
    zoomControl:false, attributionControl:false, dragging:false, touchZoom:false,
    scrollWheelZoom:false, doubleClickZoom:false, boxZoom:false, keyboard:false,
    zoomAnimation:false, fadeAnimation:false, markerZoomAnimation:false,
    inertia:false, worldCopyJump:false
  });
  var baseName = "", baseGroup = null, usingFallback = false, lastTileView = "", lastTileSize = "";
  function setBasemap(name) {
    if (!BASEMAPS[name]) return;
    baseName = name;
    usingFallback = false;
    mountBasemap(false);
    try { localStorage.setItem("globalsims-basemap", name); } catch (e) {}
  }
  function mountBasemap(fallback) {
    var def = BASEMAPS[baseName];
    if (baseGroup) leaflet.removeLayer(baseGroup);
    usingFallback = fallback;
    var loaded = 0, failed = 0;
    var group = L.layerGroup();
    baseGroup = group;
    (fallback ? def.fallback : def.layers).forEach(function (spec, index) {
      var layer = L.tileLayer(spec.url, {
        maxZoom:22, maxNativeZoom:spec.maxNativeZoom, keepBuffer:2,
        updateWhenIdle:false, updateWhenZooming:false, referrerPolicy:"strict-origin-when-cross-origin"
      });
      if (index === 0) {
        layer.on("tileload", function () { loaded++; });
        layer.on("tileerror", function () {
          failed++;
          if (!fallback && baseGroup === group && failed >= 3 && loaded === 0) mountBasemap(true);
        });
      }
      group.addLayer(layer);
    });
    group.addTo(leaflet);
    document.querySelectorAll("[data-basemap]").forEach(function (b) {
      var on = b.getAttribute("data-basemap") === baseName;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.classList.toggle("active", on);
    });
    var credit = document.getElementById("map-attribution");
    if (credit) credit.textContent = fallback ? "Map data: " + (baseName === "satellite" ? "Sentinel-2 cloudless" : baseName === "topo" ? "© OpenStreetMap contributors" : "Esri") : "Map data: " + def.credit;
    request();
  }
  function tileZoom() {
    return Math.log2(2 * Math.PI * R * kx() / view.mpp / 256);
  }
  function syncTiles() {
    view.lat = clamp(view.lat, -MAX_LAT, MAX_LAT);
    var size = W + "x" + H;
    if (size !== lastTileSize) {
      lastTileSize = size;
      leaflet.invalidateSize({animate:false, pan:false});
      lastTileView = "";
    }
    var z = clamp(tileZoom(), 0, 22);
    var key = view.lon.toFixed(9) + "," + view.lat.toFixed(9) + "," + z.toFixed(9);
    if (key !== lastTileView) {
      lastTileView = key;
      leaflet.setView([view.lat, view.lon], z, {animate:false, reset:false});
    }
  }
  document.querySelectorAll("[data-basemap]").forEach(function (b) {
    b.addEventListener("click", function () { setBasemap(b.getAttribute("data-basemap")); });
  });
  var savedBase = "satellite";
  try { savedBase = localStorage.getItem("globalsims-basemap") || "satellite"; } catch (e) {}
  if (!BASEMAPS[savedBase]) savedBase = "satellite";

  function drawBase() {
    syncTiles();
    if (!grid) return;
    var north = unproject(0, 0).lat, south = unproject(0, H).lat;
    var scale = D2R * R * kx() / view.mpp;
    var halfLon = W / 2 / scale;
    var span = north - south;
    var steps = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30];
    var step = steps[steps.length - 1];
    for (var i = 0; i < steps.length; i++) if (span / steps[i] <= 8) { step = steps[i]; break; }
    g.strokeStyle = "rgba(220,235,245,0.22)"; g.lineWidth = 1;
    g.beginPath();
    for (var lat = Math.ceil(south / step) * step; lat <= north; lat += step) {
      var y = project(view.lon, lat).y; g.moveTo(0, y); g.lineTo(W, y);
    }
    for (var lon = Math.ceil((view.lon - halfLon) / step) * step; lon <= view.lon + halfLon; lon += step) {
      var x = W / 2 + (lon - view.lon) * scale; g.moveTo(x, 0); g.lineTo(x, H);
    }
    g.stroke();
  }
  function drawCities() {
    /* The selected tile layers already include place names. */
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    var d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== W || h !== H || d !== dpr || canvas.width !== Math.round(w * d)) {
      W = w; H = h; dpr = d;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      dirty = true;
    }
  }
  var rendered = { entities: 0, billboards: 0 };
  function render() {
    resize();
    var t = now();
    viewer.scene.preRender.raise(viewer.scene, t);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    drawBase();
    imagery.forEach(function (l) {
      if (l.show === false || !l.provider || !l.provider.rectangle) return;
      var rect = l.provider.rectangle, r = rectCorners(rect);
      g.save(); g.globalAlpha = l.alpha == null ? 1 : l.alpha;
      try {
        var im = l.provider.image, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        if (iw && ih && r.y < H && r.y + r.h > 0) {
          var strips = Math.min(64, ih);
          for (var j = 0; j < strips; j++) {
            var top = rect.north + (rect.south - rect.north) * j / strips;
            var bottom = rect.north + (rect.south - rect.north) * (j + 1) / strips;
            var y1 = project(rect.west * R2D, top * R2D).y;
            var y2 = project(rect.west * R2D, bottom * R2D).y;
            if (y2 < 0 || y1 > H) continue;
            g.drawImage(im, 0, ih * j / strips, iw, ih / strips, r.x, y1, r.w, y2 - y1 + 0.35);
          }
        }
      } catch (e) { report(e); }
      g.restore();
    });
    var ents = allEntities();
    var areas = ents.filter(function (e) { return e.polygon || e.ellipse || e.rectangle; });
    areas = areas.map(function (e, i) {
      var gr = e.polygon || e.ellipse || e.rectangle;
      return { e: e, i: i, z: val(gr.zIndex) || 0 };
    }).sort(function (a, b) { return a.z - b.z || a.i - b.i; });
    areas.forEach(function (item) {
      var e = item.e;
      try {
        if (visible(e.polygon)) {
          var path = polygonPath(e.polygon.hierarchy);
          if (path) {
            if (val(e.polygon.fill) !== false) fillMaterial(path, e.polygon.material);
            if (val(e.polygon.outline)) { g.strokeStyle = css(e.polygon.outlineColor); g.lineWidth = val(e.polygon.outlineWidth) || 1; g.stroke(path); }
          }
        }
        if (visible(e.ellipse)) {
          var el = e.ellipse, a = val(el.semiMajorAxis), b = val(el.semiMinorAxis);
          if (a > 0 && b > 0) {
            var ep = ringPath(ellipsePoints(e.position, a, b, val(el.rotation) || 0), true);
            var m = val(el.material);
            if (val(el.fill) !== false) {
              if (m && m.isImage) {
                var c = screen(e.position), rw = 2 * b / view.mpp, rh = 2 * a / view.mpp;
                if (c) drawImageMaterial(m, c.x - rw / 2, c.y - rh / 2, rw, rh);
              } else fillMaterial(ep, m);
            }
            if (val(el.outline)) { g.strokeStyle = css(el.outlineColor); g.lineWidth = val(el.outlineWidth) || 1; g.stroke(ep); }
          }
        }
        if (visible(e.rectangle)) {
          var rc = val(e.rectangle.coordinates);
          if (rc) {
            var rr = rectCorners(rc), rm = val(e.rectangle.material);
            if (rm && rm.isImage) drawImageMaterial(rm, rr.x, rr.y, rr.w, rr.h);
            else { g.fillStyle = css(rm, "rgba(255,255,255,.2)"); g.fillRect(rr.x, rr.y, rr.w, rr.h); }
          }
        }
      } catch (err) { report(err); }
    });
    ents.forEach(function (e) {
      try {
        var l = e.polyline;
        if (!visible(l)) return;
        var pts = val(l.positions);
        if (!pts || pts.length < 2) return;
        var path = ringPath(pts, false), m = val(l.material), width = val(l.width) || 1;
        g.save(); g.lineJoin = "round"; g.lineCap = "round";
        if (m && m.glow) {
          var gc = colorOf(m);
          if (gc) { g.strokeStyle = gc.withAlpha(gc.alpha * 0.25).toCssColorString(); g.lineWidth = width + 5; g.stroke(path); }
        }
        if (m && m.dashed) g.setLineDash([(m.dashLength || 12) * 0.6, (m.dashLength || 12) * 0.4]);
        g.strokeStyle = css(m); g.lineWidth = width; g.stroke(path);
        if (m && m.arrow) {
          var p1 = screen(pts[pts.length - 1]), p0 = screen(pts[pts.length - 2]);
          var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
          g.fillStyle = css(m); g.beginPath(); g.moveTo(p1.x, p1.y);
          g.lineTo(p1.x - 12 * Math.cos(ang - 0.45), p1.y - 12 * Math.sin(ang - 0.45));
          g.lineTo(p1.x - 12 * Math.cos(ang + 0.45), p1.y - 12 * Math.sin(ang + 0.45));
          g.closePath(); g.fill();
        }
        g.restore();
      } catch (err) { report(err); }
    });
    drawCities();
    var bb = 0, animating = false;
    viewer.scene.primitives.items.forEach(function (pr) {
      if (!pr || pr.show === false || pr.destroyed) return;
      try {
        if (pr.kind === "billboards") {
          pr.items.forEach(function (b) { if (drawBillboard(b, pr.modelMatrix)) bb++; });
        } else if (pr.kind === "primitive") {
          var a = pr._attrs && pr._attrs.color;
          if (a && a.length >= 4) a = a;
          else if (a && a.value) a = a.value;
          if (a) { g.fillStyle = "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + (a[3] / 255) + ")"; g.fillRect(0, 0, W, H); }
        } else if (pr.kind === "particles") {
          var age = (performance.now() - pr.born) / 1000;
          if (age > (pr.lifetime || 1) + (pr.maximumParticleLife || 1)) return;
          animating = true;
          var im = image(pr.image);
          if (!im) return;
          pr.parts.forEach(function (p) {
            var life = Math.max(0.1, p.life), u = pr.loop ? (age % life) / life : age / life;
            if (u > 1) return;
            var speed = pr.maximumSpeed || 10;
            var local = new Cartesian3(p.x + Math.cos(p.a) * speed * u * life, p.y + Math.sin(p.a) * speed * u * life, speed * u * life);
            var world = pr.modelMatrix ? Matrix4.multiplyByPoint(pr.modelMatrix, local) : local;
            var q = screen(world);
            if (!q) return;
            var size = ((pr.startScale || 10) + ((pr.endScale || 10) - (pr.startScale || 10)) * u);
            if (pr.sizeInMeters !== false) size /= view.mpp;
            size = clamp(size, 2, 180);
            var c0 = colorOf(pr.startColor) || Color.WHITE, c1 = colorOf(pr.endColor) || Color.TRANSPARENT;
            var c = Color.lerp(c0, c1, u);
            g.save(); g.globalAlpha = clamp(c.alpha, 0, 1);
            g.drawImage(tinted(im, c), q.x - size / 2, q.y - local.z / view.mpp - size / 2, size, size);
            g.restore();
          });
        }
      } catch (err) { report(err); }
    });
    ents.forEach(function (e) {
      try {
        if (e.billboard && drawBillboard(Object.assign({}, e.billboard, { position: e.position }))) bb++;
        if (visible(e.point)) {
          var p = screen(e.position);
          if (!p) return;
          var off = val(e.point.pixelOffset) || { x: 0, y: 0 };
          var radius = (val(e.point.pixelSize) || 8) / 2;
          g.beginPath(); g.arc(p.x + off.x, p.y + off.y, Math.max(0.5, radius), 0, Math.PI * 2);
          g.fillStyle = css(e.point.color); g.fill();
          var ow = val(e.point.outlineWidth) || 0;
          if (ow) { g.strokeStyle = css(e.point.outlineColor, "#000"); g.lineWidth = ow; g.stroke(); }
        }
      } catch (err) { report(err); }
    });
    ents.forEach(function (e) { if (e.label) { try { drawLabel(e); } catch (err) { report(err); } } });
    if (simulatorLocation) {
      var sp = project(simulatorLocation.lon, simulatorLocation.lat);
      if (sp && isFinite(sp.x) && isFinite(sp.y)) {
        g.save();
        g.beginPath(); g.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
        g.fillStyle = '#fbbf24'; g.fill();
        g.lineWidth = 3; g.strokeStyle = '#101827'; g.stroke();
        g.font = 'bold 13px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        var sl = 'Simulation: ' + simulatorLocation.name;
        g.lineWidth = 4; g.strokeText(sl, sp.x + 13, sp.y);
        g.fillStyle = '#ffffff'; g.fillText(sl, sp.x + 13, sp.y);
        g.restore();
      }
    }
    rendered = { entities: ents.length, billboards: bb, imagery: imagery.length };
    drawScale();
    viewer.scene.postRender.raise(viewer.scene, t);
    if (animating) dirty = true;
  }
  function drawScale() {
    var target = 110 * view.mpp, pow = Math.pow(10, Math.floor(Math.log10(target)));
    var n = target / pow, nice = (n >= 5 ? 5 : n >= 2 ? 2 : 1) * pow;
    var px = nice / view.mpp, x = 14, y = H - 38;
    g.save(); g.strokeStyle = "#f1f5f9"; g.fillStyle = "#f1f5f9"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y); g.lineTo(x + px, y); g.lineTo(x + px, y - 5); g.stroke();
    g.font = "600 12px system-ui,sans-serif";
    var label = nice >= 1000 ? (nice / 1000).toLocaleString("en-US") + " km" : Math.round(nice) + " m";
    g.lineWidth = 3; g.strokeStyle = "#07101e"; g.strokeText(label, x, y - 10); g.fillText(label, x, y - 10);
    g.restore();
  }

  function segDist(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    var t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  }
  function drillPick(pos, limit) {
    var hits = [], ents = allEntities();
    for (var i = ents.length - 1; i >= 0; i--) {
      var e = ents[i], hit = false, priority = 3;
      try {
        if (visible(e.point) || visible(e.billboard)) {
          var p = screen(e.position);
          var size = e.point ? (val(e.point.pixelSize) || 10) : 18;
          if (p && Math.hypot(p.x - pos.x, p.y - pos.y) <= Math.max(8, size / 2 + 4)) { hit = true; priority = 0; }
        }
        if (!hit && visible(e.label)) {
          var lp = screen(e.position), off = val(e.label.pixelOffset) || { x: 0, y: 0 };
          if (lp && Math.abs(lp.x + off.x - pos.x) < 35 && Math.abs(lp.y + off.y - pos.y) < 10) { hit = true; priority = 1; }
        }
        if (!hit && visible(e.polyline)) {
          var pts = val(e.polyline.positions) || [];
          for (var j = 1; j < pts.length; j++) {
            if (segDist(pos, screen(pts[j - 1]), screen(pts[j])) <= Math.max(5, (val(e.polyline.width) || 1) / 2)) { hit = true; priority = 2; break; }
          }
        }
        if (!hit && visible(e.polygon)) {
          var path = polygonPath(e.polygon.hierarchy);
          g.setTransform(1, 0, 0, 1, 0, 0);
          if (path && g.isPointInPath(path, pos.x, pos.y, "evenodd")) hit = true;
        }
        if (!hit && visible(e.ellipse)) {
          var ep = ringPath(ellipsePoints(e.position, val(e.ellipse.semiMajorAxis), val(e.ellipse.semiMinorAxis)), true);
          g.setTransform(1, 0, 0, 1, 0, 0);
          if (g.isPointInPath(ep, pos.x, pos.y)) hit = true;
        }
      } catch (err) { report(err); }
      if (hit) hits.push({ id: e, primitive: e, priority: priority });
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    hits.sort(function (a, b) { return a.priority - b.priority; });
    return hits.slice(0, limit || 20);
  }

  var mainEntities = new CustomDataSource("main");
  sources.push(mainEntities);
  var primitives = [];
  var primCollection = {
    items: primitives,
    add: function (p) { primitives.push(p); request(); return p; },
    remove: function (p) {
      var i = primitives.indexOf(p);
      if (i >= 0) { primitives.splice(i, 1); if (p && p.destroy) p.destroy(); }
      request(); return i >= 0;
    },
    contains: function (p) { return primitives.indexOf(p) >= 0; },
    removeAll: function () { primitives.length = 0; request(); },
    get: function (i) { return primitives[i]; },
    raiseToTop: function (p) { var i = primitives.indexOf(p); if (i >= 0) { primitives.splice(i, 1); primitives.push(p); } },
    lowerToBottom: function (p) { var i = primitives.indexOf(p); if (i >= 0) { primitives.splice(i, 1); primitives.unshift(p); } },
    get length() { return primitives.length; }
  };
  var container = canvas.parentElement;
  var viewer = {
    canvas: canvas, container: container, camera: camera,
    entities: mainEntities.entities,
    clock: { get currentTime() { return now(); } },
    selectedEntity: undefined,
    dataSources: {
      add: function (ds) { if (sources.indexOf(ds) < 0) sources.push(ds); request(); return Promise.resolve(ds); },
      remove: function (ds) { var i = sources.indexOf(ds); if (i > 0) sources.splice(i, 1); request(); return i > 0; },
      contains: function (ds) { return sources.indexOf(ds) >= 0; },
      get: function (i) { return sources[i + 1]; },
      get length() { return sources.length - 1; }
    },
    imageryLayers: {
      addImageryProvider: function (provider) { var l = { provider: provider, imageryProvider: provider, alpha: 1, show: true }; imagery.push(l); request(); return l; },
      add: function (l) { imagery.push(l); request(); return l; },
      remove: function (l) { var i = imagery.indexOf(l); if (i >= 0) imagery.splice(i, 1); request(); return i >= 0; },
      get length() { return imagery.length; },
      get: function (i) { return imagery[i]; }
    },
    isDestroyed: function () { return false; },
    resize: function () { resize(); request(); }
  };
  viewer.scene = {
    canvas: canvas, camera: camera, primitives: primCollection,
    preRender: new Event(), postRender: new Event(),
    requestRender: request,
    requestRenderMode: false,
    globe: { ellipsoid: C.Ellipsoid.WGS84, pick: function (ray) { return ray && ray.screen ? ground(ray.screen) : undefined; }, getHeight: function () { return 0; } },
    drillPick: drillPick,
    pick: function (pos) { return drillPick(pos, 1)[0]; },
    screenSpaceCameraController: { enableInputs: true, enableRotate: true, enableTranslate: true, enableZoom: true, enableTilt: true },
    postProcessStages: {
      add: function (s) { return s; },
      remove: function () { return true; },
      contains: function () { return false; }
    },
    pickPosition: function (pos) { return ground(pos); },
    mode: 2
  };

  function local(ev) {
    var r = canvas.getBoundingClientRect();
    return new Cartesian2(ev.clientX - r.left, ev.clientY - r.top);
  }
  function zoom(f, x, y) {
    cancelFlight();
    if (x == null) { x = W / 2; y = H / 2; }
    var before = unproject(x, y);
    view.mpp = clamp(view.mpp / f, 0.5, 100000);
    var after = project(before.lon, before.lat);
    var c = unproject(W / 2 + after.x - x, H / 2 + after.y - y);
    view.lon = c.lon; view.lat = c.lat;
    request();
  }
  var pointers = new Map(), drag = null, last = null;
  canvas.addEventListener("pointerdown", function (ev) {
    var p = local(ev);
    pointers.set(ev.pointerId, p);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    if (pointers.size === 1) {
      drag = { start: p, prev: p, moved: false };
      fire(C.ScreenSpaceEventType.LEFT_DOWN, { position: p });
    } else if (pointers.size === 2) {
      var a = Array.from(pointers.values());
      drag = { start: p, prev: p, moved: true, pinch: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) };
    }
  });
  canvas.addEventListener("pointermove", function (ev) {
    var p = local(ev);
    if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, p);
    fire(C.ScreenSpaceEventType.MOUSE_MOVE, { startPosition: last || p, endPosition: p });
    last = p;
    var coords = document.getElementById("map-coords");
    if (coords) { var q = unproject(p.x, p.y); coords.textContent = format(q.lat, q.lon); }
    if (!drag) return;
    if (pointers.size === 2 && drag.pinch) {
      var a = Array.from(pointers.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (d > 0) zoom(d / drag.pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2);
      drag.pinch = d;
      return;
    }
    if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 5) drag.moved = true;
    if (drag.moved && viewer.scene.screenSpaceCameraController.enableInputs) {
      cancelFlight();
      panBy(p.x - drag.prev.x, p.y - drag.prev.y);
      request();
    }
    drag.prev = p;
  });
  function end(ev) {
    if (!pointers.has(ev.pointerId)) return;
    var p = local(ev);
    pointers.delete(ev.pointerId);
    fire(C.ScreenSpaceEventType.LEFT_UP, { position: p });
    if (drag && !drag.moved && ev.type !== "pointercancel" && ev.button === 0) {
      fire(C.ScreenSpaceEventType.LEFT_CLICK, { position: p });
      if (clickHandler) clickHandler(p);
    }
    if (!pointers.size) drag = null;
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("wheel", function (ev) {
    ev.preventDefault();
    var p = local(ev);
    zoom(Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.04 : 0.0015)), p.x, p.y);
  }, { passive: false });
  canvas.addEventListener("keydown", function (ev) {
    var step = 60;
    if (ev.key === "+" || ev.key === "=") zoom(1.5);
    else if (ev.key === "-" || ev.key === "_") zoom(1 / 1.5);
    else if (ev.key === "ArrowLeft") panBy(step, 0);
    else if (ev.key === "ArrowRight") panBy(-step, 0);
    else if (ev.key === "ArrowUp") panBy(0, step);
    else if (ev.key === "ArrowDown") panBy(0, -step);
    else if (ev.key === "Enter") { var p = new Cartesian2(W / 2, H / 2); fire(C.ScreenSpaceEventType.LEFT_CLICK, { position: p }); if (clickHandler) clickHandler(p); }
    else return;
    ev.preventDefault(); request();
  });
  function format(lat, lon) {
    return Math.abs(lat).toFixed(3) + "° " + (lat >= 0 ? "N" : "S") + ", " + Math.abs(lon).toFixed(3) + "° " + (lon >= 0 ? "E" : "W");
  }

  function getJSON(path) { return fetch(path + "?v=" + V).then(function (r) { if (!r.ok) throw new Error("Could not load " + path); return r.json(); }); }
  getJSON("/geo/world-cities.json").then(function (d) { cities = d.rows || []; request(); }).catch(report);

  if (window.ResizeObserver) new ResizeObserver(function () { resize(); request(); }).observe(canvas);
  window.addEventListener("resize", request);
  var lastFrame = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (!dirty || document.hidden) return;
    if (t - lastFrame < 30) return;
    lastFrame = t; dirty = false;
    render();
  }
  requestAnimationFrame(frame);

  setBasemap(savedBase);
  var simulatorLocation = null;
  window.Cesium = C;
  window.Sims2D = {
    viewer: viewer,
    leaflet: leaflet,
    onClick: function (f) { clickHandler = f; },
    zoom: zoom,
    reset: function () { animate({ lon: -30, lat: 15, mpp: Math.max(360 * D2R * R * Math.cos(15 * D2R) / W, 2 * merc(75) * R * Math.cos(15 * D2R) / H) }, 350); },
    focus: function (lon, lat, km) {
      var r = (km || 100) * 1000;
      animate({ lon: lon, lat: lat, mpp: Math.max(0.5, 2 * r / Math.max(100, Math.min(W, H))) }, 350);
    },
    screen: function (lon, lat) { return project(lon, lat); },
    setGrid: function (on) { grid = !!on; request(); },
    cities: function () { return cities; },
    format: format,
    setSimulatorLocation: function (location) { simulatorLocation = location || null; request(); },
    request: request,
    setBasemap: setBasemap,
    stats: function () {
      var tiles = Array.prototype.slice.call(tileHost.querySelectorAll(".leaflet-tile"));
      var lp = leaflet.latLngToContainerPoint([view.lat, view.lon]);
      return Object.assign({
        view: Object.assign({}, view), errors: errors.slice(),
        basemap: baseName, fallback: usingFallback, tileZoom: leaflet.getZoom(),
        tiles: tiles.length, loadedTiles: tiles.filter(function (t) { return t.complete && t.naturalWidth > 0; }).length,
        tileCenter: {x:lp.x, y:lp.y}
      }, rendered);
    }
  };
})();
