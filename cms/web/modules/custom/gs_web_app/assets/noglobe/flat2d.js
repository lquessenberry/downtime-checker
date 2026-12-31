/* noglobe.app Website View: lightweight 2D canvas disc.
 * Runs the existing Flat Earth tests without loading the 3D engine. */
(function () {
  "use strict";
  var R = 6378137, RIM = Math.PI * R, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var canvas = document.getElementById("disc");
  var ctx = canvas.getContext("2d");
  var dirty = true, grid = false, baseMode = "aerial";
  var view = { cx: 0, cy: 0, half: RIM * 1.04 };
  var W = 600, H = 600, dpr = 1;
  var V = document.body.dataset.version || "";

  function project(lon, lat) {
    var c = (90 - lat) * D2R;
    return { x: R * c * Math.sin(lon * D2R), y: -R * c * Math.cos(lon * D2R) };
  }
  function unproject(x, y) {
    var rho = Math.hypot(x, y);
    if (rho > RIM * 1.000001) return null;
    return { lon: Math.atan2(x, -y) * R2D, lat: 90 - rho / R * R2D };
  }
  function scale() { return Math.min(W, H) / (2 * view.half); }
  // The whole disc keeps the prime meridian pointing down, as in the 3D view.
  // Regional views turn north up so that street and place names are readable.
  var rot = 0, rotC = 1, rotS = 0, orientPending = true;
  function orient() { orientPending = true; }
  function updateOrientation() {
    if (!orientPending) return;
    orientPending = false;
    var a = 0;
    var historical = typeof imagery !== "undefined" && imagery.some(function (l) { return l.show; });
    if (baseMode !== "plain" && baseMode !== "overview" && !historical &&
        view.half < RIM * .55 && Math.hypot(view.cx, view.cy) > 1000) {
      a = Math.atan2(view.cx, -view.cy);
    }
    rot = a; rotC = Math.cos(a); rotS = Math.sin(a);
  }
  function toScreen(p) {
    updateOrientation();
    var s = scale(), u = (p.x - view.cx) * s, v = -(p.y - view.cy) * s;
    return { x: W / 2 + rotC * u - rotS * v, y: H / 2 + rotS * u + rotC * v };
  }
  function fromScreen(x, y) {
    updateOrientation();
    var s = scale(), dx = x - W / 2, dy = y - H / 2;
    var u = rotC * dx + rotS * dy, v = -rotS * dx + rotC * dy;
    return { x: view.cx + u / s, y: view.cy - v / s };
  }
  function screenDelta(dx, dy) {
    var s = scale();
    return { x: (rotC * dx + rotS * dy) / s, y: -(-rotS * dx + rotC * dy) / s };
  }
  function lonLatAt(pos) {
    var p = fromScreen(pos.x, pos.y);
    return unproject(p.x, p.y);
  }
  function request() { dirty = true; }

  function Cartesian2(x, y) { this.x = x || 0; this.y = y || 0; }
  function Cartesian3(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  Cartesian3.fromDegrees = function (lon, lat, h, ellipsoid, result) {
    var r = result || new Cartesian3(), la = lat * D2R, lo = lon * D2R, rad = R + (h || 0);
    r.x = rad * Math.cos(la) * Math.cos(lo);
    r.y = rad * Math.cos(la) * Math.sin(lo);
    r.z = rad * Math.sin(la);
    r.lon = lon; r.lat = lat;
    return r;
  };
  Cartesian3.fromDegreesArray = function (a) {
    var out = [];
    for (var i = 0; i < a.length; i += 2) out.push(Cartesian3.fromDegrees(a[i], a[i + 1]));
    return out;
  };
  function set3(r, x, y, z) {
    r = r || new Cartesian3();
    r.x = x; r.y = y; r.z = z;
    delete r.lon; delete r.lat;
    return r;
  }
  Cartesian3.normalize = function (a, r) { var m = Math.hypot(a.x, a.y, a.z) || 1; return set3(r, a.x / m, a.y / m, a.z / m); };
  Cartesian3.cross = function (a, b, r) { return set3(r, a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); };
  Cartesian3.add = function (a, b, r) { return set3(r, a.x + b.x, a.y + b.y, a.z + b.z); };
  Cartesian3.multiplyByScalar = function (a, k, r) { return set3(r, a.x * k, a.y * k, a.z * k); };
  Cartesian3.negate = function (a, r) { return set3(r, -a.x, -a.y, -a.z); };
  Cartesian3.dot = function (a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; };
  function ll(p) {
    if (!p) return null;
    if (typeof p.getValue === "function") p = p.getValue();
    if (!p) return null;
    if (p.lon !== undefined) return { lon: p.lon, lat: p.lat };
    var m = Math.hypot(p.x, p.y, p.z) || 1;
    return { lon: Math.atan2(p.y, p.x) * R2D, lat: Math.asin(Math.max(-1, Math.min(1, p.z / m))) * R2D };
  }
  function val(p) { return p && typeof p.getValue === "function" ? p.getValue() : p; }

  var colorProbe = document.createElement("canvas").getContext("2d");
  function Color(r, g, b, a) { this.red = r; this.green = g; this.blue = b; this.alpha = a == null ? 1 : a; }
  Color.prototype.withAlpha = function (a) { return new Color(this.red, this.green, this.blue, a); };
  Color.prototype.toCssColorString = function () {
    return "rgba(" + Math.round(this.red * 255) + "," + Math.round(this.green * 255) + "," + Math.round(this.blue * 255) + "," + this.alpha + ")";
  };
  Color.prototype.toCssHexString = Color.prototype.toCssColorString;
  Color.fromCssColorString = function (s) {
    s = String(s || "#ffffff").trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return new Color(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, 1);
    }
    colorProbe.fillStyle = "#ffffff";
    colorProbe.fillStyle = s;
    var c = colorProbe.fillStyle;
    if (c !== s && /^#/.test(c)) return Color.fromCssColorString(c);
    var q = /rgba?\(([^)]+)\)/.exec(c);
    if (q) { var p = q[1].split(",").map(Number); return new Color(p[0] / 255, p[1] / 255, p[2] / 255, p.length > 3 ? p[3] : 1); }
    return new Color(1, 1, 1, 1);
  };
  function css(c, fallback) {
    c = val(c);
    if (!c) return fallback || "#ffd166";
    if (typeof c === "string") return c;
    if (c instanceof Color) return c.toCssColorString();
    if (c.color) return css(c.color, fallback);
    if (c.uniforms && c.uniforms.color) return css(c.uniforms.color, fallback);
    return fallback || "#ffd166";
  }

  // Low-precision Sun and Moon positions (orbital elements with the main lunar perturbations).
  function sn(d) { return Math.sin(d * D2R); }
  function cs(d) { return Math.cos(d * D2R); }
  function days(t) { return (t.ms / 86400000) + 2440587.5 - 2451543.5; }
  function equatorial(lon, lat, d, result) {
    var e = 23.4393 - 3.563e-7 * d;
    var x = cs(lon) * cs(lat), y = sn(lon) * cs(lat), z = sn(lat);
    return set3(result, x, y * cs(e) - z * sn(e), y * sn(e) + z * cs(e));
  }
  function sunPos(t, result) {
    var d = days(t), w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d;
    var M = 356.0470 + 0.9856002585 * d;
    var E = M + R2D * e * sn(M) * (1 + e * cs(M));
    var x = cs(E) - e, y = Math.sqrt(1 - e * e) * sn(E);
    var lon = Math.atan2(y, x) * R2D + w;
    return equatorial(lon, 0, d, result);
  }
  function moonPos(t, result) {
    var d = days(t);
    var N = 125.1228 - 0.0529538083 * d, i = 5.1454;
    var w = 318.0634 + 0.1643573223 * d, e = 0.0549;
    var M = 115.3654 + 13.0649929509 * d;
    var E = M + R2D * e * sn(M) * (1 + e * cs(M));
    for (var k = 0; k < 4; k++) E = E - (E - R2D * e * sn(E) - M) / (1 - e * cs(E));
    var x = cs(E) - e, y = Math.sqrt(1 - e * e) * sn(E);
    var r = Math.hypot(x, y), v = Math.atan2(y, x) * R2D;
    var xh = r * (cs(N) * cs(v + w) - sn(N) * sn(v + w) * cs(i));
    var yh = r * (sn(N) * cs(v + w) + cs(N) * sn(v + w) * cs(i));
    var zh = r * sn(v + w) * sn(i);
    var lon = Math.atan2(yh, xh) * R2D, lat = Math.atan2(zh, Math.hypot(xh, yh)) * R2D;
    var Ms = 356.0470 + 0.9856002585 * d, Ls = Ms + 282.9404 + 4.70935e-5 * d;
    var Lm = M + w + N, D = Lm - Ls, F = Lm - N, Mm = M;
    lon += -1.274 * sn(Mm - 2 * D) + 0.658 * sn(2 * D) - 0.186 * sn(Ms)
      - 0.059 * sn(2 * Mm - 2 * D) - 0.057 * sn(Mm - 2 * D + Ms) + 0.053 * sn(Mm + 2 * D)
      + 0.046 * sn(2 * D - Ms) + 0.041 * sn(Mm - Ms) - 0.035 * sn(D) - 0.031 * sn(Mm + Ms)
      - 0.015 * sn(2 * F - 2 * D) + 0.011 * sn(Mm - 4 * D);
    lat += -0.173 * sn(F - 2 * D) - 0.055 * sn(Mm - F - 2 * D) - 0.046 * sn(Mm + F - 2 * D)
      + 0.033 * sn(F + 2 * D) + 0.017 * sn(2 * Mm + F);
    return equatorial(lon, lat, d, result);
  }
  function fixedMatrix(t) {
    var jd = t.ms / 86400000 + 2440587.5;
    var g = (280.46061837 + 360.98564736629 * (jd - 2451545.0)) * D2R;
    return { c: Math.cos(g), s: Math.sin(g) };
  }

  function Event() { this.listeners = []; }
  Event.prototype.addEventListener = function (f) { this.listeners.push(f); return function () {}; };
  Event.prototype.removeEventListener = function (f) { this.listeners = this.listeners.filter(function (x) { return x !== f; }); };
  Event.prototype.raise = function () { this.listeners.slice().forEach(function (f) { f(); }); };

  function Entity(o) { Object.assign(this, o || {}); if (this.show === undefined) this.show = true; }
  function CustomDataSource(name) {
    this.name = name; this.show = true;
    var list = [];
    this.entities = {
      values: list,
      add: function (o) { var e = o instanceof Entity ? o : new Entity(o); list.push(e); request(); return e; },
      remove: function (e) { var i = list.indexOf(e); if (i >= 0) list.splice(i, 1); request(); return i >= 0; },
      removeAll: function () { list.length = 0; request(); },
      suspendEvents: function () {}, resumeEvents: function () {},
      getById: function (id) { return list.filter(function (e) { return e.id === id; })[0]; }
    };
  }

  var handlers = [];
  function Handler(element) { this._element = element; this.actions = {}; handlers.push(this); }
  Handler.prototype.setInputAction = function (f, type) { this.actions[type] = f; };
  Handler.prototype.getInputAction = function (type) { return this.actions[type]; };
  Handler.prototype.removeInputAction = function (type) { delete this.actions[type]; };
  Handler.prototype.destroy = function () { this.actions = {}; this.destroyed = true; handlers = handlers.filter(function (h) { return h !== this; }, this); };
  Handler.prototype.isDestroyed = function () { return !!this.destroyed; };

  function Collection() { this.items = []; }
  Collection.prototype.add = function (o) { this.items.push(o); request(); return o; };
  Collection.prototype.remove = function (o) { var i = this.items.indexOf(o); if (i >= 0) this.items.splice(i, 1); request(); return i >= 0; };
  Collection.prototype.removeAll = function () { this.items.length = 0; request(); };
  function Lines() { Collection.call(this); this.kind = "lines"; }
  Lines.prototype = Object.create(Collection.prototype);
  function Points() { Collection.call(this); this.kind = "points"; }
  Points.prototype = Object.create(Collection.prototype);
  function Obj(o) { Object.assign(this, o || {}); }
  function Primitive(o) { Object.assign(this, o || {}); this.kind = "mesh"; }

  var overlays = {};
  function loadImage(src) {
    var im = new Image();
    im.decoding = "async";
    im.onload = request;
    im.src = src;
    return im;
  }
  function ready(im) { return im && im.complete && im.naturalWidth > 0; }

  var C = {
    Cartesian2: Cartesian2, Cartesian3: Cartesian3, Color: Color,
    VerticalOrigin: { CENTER: 0, TOP: 1, BOTTOM: -1 },
    HorizontalOrigin: { CENTER: 0, LEFT: 1, RIGHT: -1 },
    LabelStyle: { FILL_AND_OUTLINE: 2 },
    ArcType: { GEODESIC: 0, NONE: 1, RHUMB: 2 },
    PolylineDashMaterialProperty: function (o) { this.color = o && o.color; this.dashLength = (o && o.dashLength) || 12; this.dashed = true; },
    JulianDate: {
      fromDate: function (d) { return { ms: d.getTime() }; },
      now: function () { return { ms: Date.now() }; },
      toDate: function (t) { return new Date(t.ms); },
      clone: function (t) { return { ms: t.ms }; }
    },
    Simon1994PlanetaryPositions: {
      computeMoonPositionInEarthInertialFrame: moonPos,
      computeSunPositionInEarthInertialFrame: sunPos
    },
    Transforms: { computeIcrfToFixedMatrix: fixedMatrix, computeTemeToPseudoFixedMatrix: fixedMatrix },
    Matrix3: function () {},
    Matrix4: { IDENTITY: {} },
    Cartographic: { fromCartesian: function (p) { var q = ll(p); return { longitude: q.lon * D2R, latitude: q.lat * D2R, height: 0 }; } },
    Math: { toDegrees: function (r) { return r * R2D; }, toRadians: function (d) { return d * D2R; } },
    CustomDataSource: CustomDataSource, Entity: Entity,
    ScreenSpaceEventHandler: Handler, ScreenSpaceEventType: { LEFT_CLICK: 0 },
    CallbackProperty: function (f) { this.getValue = f; },
    Rectangle: { fromDegrees: function (w, s, e, n) { return { west: w, south: s, east: e, north: n }; } },
    SingleTileImageryProvider: {
      fromUrl: function (url, opts) {
        var name = url.indexOf("gleason") >= 0 ? "gleason" : "airmap";
        if (!overlays[name]) {
          overlays[name] = new Promise(function (resolve, reject) {
            var im = new Image();
            im.onload = function () { resolve(im); request(); };
            im.onerror = function () { delete overlays[name]; reject(new Error("Map image could not load")); };
            im.src = "/web-view/" + name + "-disc.webp?v=" + V;
          });
        }
        return overlays[name].then(function (im) { return { name: name, image: im, rectangle: opts && opts.rectangle }; });
      }
    },
    Material: { fromType: function (type, uniforms) { return { type: type, uniforms: uniforms }; } },
    Geometry: Obj, GeometryAttribute: Obj, GeometryInstance: Obj, PerInstanceColorAppearance: Obj,
    ComponentDatatype: { DOUBLE: 0, UNSIGNED_BYTE: 1 },
    IndexDatatype: { createTypedArray: function (n, idx) { return idx; } },
    PrimitiveType: { TRIANGLES: 0 },
    BoundingSphere: { fromVertices: function () { return {}; } },
    Primitive: Primitive, PrimitiveCollection: Collection,
    PolylineCollection: Lines, PointPrimitiveCollection: Points
  };
  C.Matrix3.multiplyByVector = function (m, p, r) {
    var x = p.x, y = p.y, z = p.z;
    return set3(r, m.c * x + m.s * y, -m.s * x + m.c * y, z);
  };

  var sources = [];
  var imagery = [];
  var frustum = {
    _l: -RIM, _r: RIM, _t: RIM, _b: -RIM,
    get left() { return this._l; }, set left(v) { this._l = v; syncFrustum(); },
    get right() { return this._r; }, set right(v) { this._r = v; syncFrustum(); },
    get top() { return this._t; }, set top(v) { this._t = v; syncFrustum(); },
    get bottom() { return this._b; }, set bottom(v) { this._b = v; syncFrustum(); }
  };
  // The shared tests frame points by writing camera.position and frustum values.
  var camPos = {
    _x: 0, _y: 0, z: 0,
    get x() { return this._x; }, set x(v) { this._x = v; view.cx = v; orient(); request(); },
    get y() { return this._y; }, set y(v) { this._y = v; view.cy = v; orient(); request(); }
  };
  function syncFrustum() {
    // focus() sets left/right from the canvas aspect ratio; use the horizontal span
    // only as a measure of the requested extent.
    var hw = Math.abs(frustum._r - frustum._l) / 2;
    if (hw > 0) {
      var aspect = W / H;
      view.half = Math.max(RIM / 80, Math.min(RIM * 1.04, aspect >= 1 ? hw / aspect : hw));
      orient();
      request();
    }
  }

  var viewer = {
    canvas: canvas,
    clock: { currentTime: { ms: Date.now() }, shouldAnimate: false },
    camera: {
      position: camPos, frustum: frustum,
      flyTo: function (o) {
        var q = ll(o.destination);
        if (q) { var p = project(q.lon, q.lat); view.cx = p.x; view.cy = p.y; view.half = RIM / 3; orient(); request(); }
      },
      setView: function () {}, cancelFlight: function () {}
    },
    scene: {
      canvas: canvas, preRender: new Event(), postRender: new Event(),
      primitives: new Collection(),
      requestRender: request,
      globe: { ellipsoid: {} },
      drillPick: function (pos) {
        var hits = [];
        sources.forEach(function (ds) {
          if (!ds.show) return;
          ds.entities.values.forEach(function (e) {
            if (!e._ngb || e.show === false) return;
            var q = ll(e.position), p = toScreen(project(q.lon, q.lat));
            if (Math.abs(pos.x - p.x) <= 16 && pos.y >= p.y - 32 && pos.y <= p.y + 4) hits.push({ id: e });
          });
        });
        return hits;
      }
    },
    dataSources: {
      get length() { return sources.length; },
      add: function (ds) { if (sources.indexOf(ds) < 0) sources.push(ds); request(); return Promise.resolve(ds); },
      get: function (i) { return sources[i]; },
      contains: function (ds) { return sources.indexOf(ds) >= 0; },
      remove: function (ds) { var i = sources.indexOf(ds); if (i >= 0) sources.splice(i, 1); request(); return i >= 0; }
    },
    imageryLayers: {
      addImageryProvider: function (pr) {
        var l = { provider: pr, alpha: 1, show: true };
        orient();
        imagery.push(l); request(); return l;
      },
      remove: function (l) { var i = imagery.indexOf(l); if (i >= 0) imagery.splice(i, 1); orient(); request(); return i >= 0; }
    },
    isDestroyed: function () { return false; }
  };

  var base = loadImage("/assets/flat-earth/blue-marble-2048.webp?v=" + V);
  var countries = null;
  var countryPath = null;
  fetch("/geo/countries.geojson?v=" + V).then(function (r) { return r.json(); }).then(function (d) {
    countries = d.features || [];
    countryPath = new Path2D();
    countries.forEach(function (f) {
      var g = f.geometry; if (!g) return;
      var polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      polys.forEach(function (poly) {
        poly.forEach(function (ring) {
          var prev = null;
          ring.forEach(function (c) {
            var p = project(c[0], c[1]);
            if (!prev || Math.abs(c[0] - prev[0]) > 180) countryPath.moveTo(p.x, p.y);
            else countryPath.lineTo(p.x, p.y);
            prev = c;
          });
        });
      });
    });
    request();
  }).catch(function () { /* The aerial base map remains available. */ });

  var imageCache = {};
  function cached(src) {
    if (!imageCache[src]) imageCache[src] = loadImage(src);
    return imageCache[src];
  }

  function worldTransform() {
    updateOrientation();
    var s = scale();
    var a = rotC * s, b = rotS * s, c = rotS * s, d = -rotC * s;
    ctx.setTransform(dpr * a, dpr * b, dpr * c, dpr * d,
      dpr * (W / 2 - a * view.cx - c * view.cy),
      dpr * (H / 2 - b * view.cx - d * view.cy));
  }
  function drawDiscImage(im) {
    ctx.save();
    ctx.scale(1, -1);
    ctx.drawImage(im, -RIM, -RIM, 2 * RIM, 2 * RIM);
    ctx.restore();
  }
  function screenTransform() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function discClip() { ctx.beginPath(); ctx.arc(0, 0, RIM, 0, Math.PI * 2); ctx.clip(); }

  function slerp(a, b, t) {
    var dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
    var th = Math.acos(dot);
    if (th < 1e-8) return a;
    var s = Math.sin(th);
    if (Math.abs(s) < 1e-8) return a;
    var k1 = Math.sin((1 - t) * th) / s, k2 = Math.sin(t * th) / s;
    return { x: a.x * k1 + b.x * k2, y: a.y * k1 + b.y * k2, z: a.z * k1 + b.z * k2 };
  }
  function unit(q) {
    var la = q.lat * D2R, lo = q.lon * D2R;
    return { x: Math.cos(la) * Math.cos(lo), y: Math.cos(la) * Math.sin(lo), z: Math.sin(la) };
  }

  // Add a geographic polyline to a path, interpolating long geodesic segments.
  function addGeoLine(path, pts, geodesic) {
    var prev = null, prevLL = null;
    function put(q) {
      var p = project(q.lon, q.lat);
      if (!prev) path.moveTo(p.x, p.y);
      else if (Math.abs(q.lon - prevLL.lon) > 180 && q.lat < -60 && prevLL.lat < -60) path.moveTo(p.x, p.y);
      else path.lineTo(p.x, p.y);
      prev = p; prevLL = q;
    }
    for (var i = 0; i < pts.length; i++) {
      var q = pts[i];
      if (!q) continue;
      if (geodesic && prevLL) {
        var a = unit(prevLL), b = unit(q);
        var ang = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
        if (ang > 2 * D2R) {
          var n = Math.min(90, Math.ceil(ang / (2 * D2R)));
          for (var k = 1; k < n; k++) put(ll(slerp(a, b, k / n)));
        }
      }
      put(q);
    }
  }

  function strokePath(path, color, width, dash) {
    worldTransform();
    var s = scale();
    ctx.strokeStyle = color;
    ctx.lineWidth = width / s;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.setLineDash(dash ? dash.map(function (d) { return d / s; }) : []);
    ctx.stroke(path);
    ctx.setLineDash([]);
    screenTransform();
  }

  var meshCanvas = document.createElement("canvas");
  var meshCtx = meshCanvas.getContext("2d");
  var meshCache = null, meshSource = null;
  var MN = 360;
  var meshLookup = null;
  function drawMesh(prim) {
    var geo = prim.geometryInstances && prim.geometryInstances.geometry;
    if (!geo) return;
    if (meshSource !== prim) {
      if (!meshLookup) {
        meshLookup = new Int32Array(MN * MN);
        for (var y = 0; y < MN; y++) for (var x = 0; x < MN; x++) {
          var q = unproject(((x + .5) / MN * 2 - 1) * RIM, ((y + .5) / MN * 2 - 1) * RIM);
          if (!q) { meshLookup[y * MN + x] = -1; continue; }
          var r = Math.max(0, Math.min(90, Math.round((90 - q.lat) / 2)));
          var c = Math.max(0, Math.min(120, Math.round((q.lon + 180) / 3)));
          meshLookup[y * MN + x] = r * 121 + c;
        }
        meshCanvas.width = MN; meshCanvas.height = MN;
        meshCache = meshCtx.createImageData(MN, MN);
      }
      var col = geo.attributes.color.values, data = meshCache.data;
      for (var i = 0; i < meshLookup.length; i++) {
        var j = meshLookup[i], o = i * 4;
        if (j < 0) { data[o + 3] = 0; continue; }
        data[o] = col[j * 4]; data[o + 1] = col[j * 4 + 1]; data[o + 2] = col[j * 4 + 2]; data[o + 3] = col[j * 4 + 3];
      }
      meshCtx.putImageData(meshCache, 0, 0);
      meshSource = prim;
    }
    worldTransform();
    ctx.drawImage(meshCanvas, -RIM, -RIM, 2 * RIM, 2 * RIM);
    screenTransform();
  }

  function drawLine(positions, material, width) {
    positions = val(positions);
    if (!positions || positions.length < 2) return;
    var path = new Path2D();
    addGeoLine(path, positions.map(ll), true);
    var dashed = material && material.dashed;
    strokePath(path, css(material), width || 2, dashed ? [material.dashLength * .6, material.dashLength * .4] : null);
  }
  function dot(p, size, color, outline, ow) {
    ctx.beginPath(); ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = css(color); ctx.fill();
    if (outline) { ctx.strokeStyle = css(outline); ctx.lineWidth = ow || 1; ctx.stroke(); }
  }

  var extraDraw = [];
  var tiles = window.NGTiles ? window.NGTiles({ R: R, RIM: RIM, fromScreen: fromScreen, request: request }) : null;
  function render() {
    var rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    W = Math.round(rect.width); H = Math.round(rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    updateOrientation();
    screenTransform();
    ctx.fillStyle = "#07101e"; ctx.fillRect(0, 0, W, H);
    worldTransform();
    ctx.save();
    discClip();
    ctx.fillStyle = baseMode === "plain" ? "#12324d" : "#0a1730";
    ctx.fillRect(-RIM, -RIM, 2 * RIM, 2 * RIM);
    if (baseMode === "aerial" || baseMode === "overview") {
      if (ready(base)) drawDiscImage(base);
    } else if (baseMode !== "plain") {
      // The southern polar area lies beyond Web Mercator tiles.
      if (ready(base)) {
        ctx.globalAlpha = .35; drawDiscImage(base); ctx.globalAlpha = 1;
      }
    }
    // The dedicated polar image gives the full aerial disc a seamless Antarctic rim.
    var polarOverview = baseMode === "aerial" && view.half >= RIM * .8 && ready(base);
    if (tiles && tiles.has(baseMode) && !polarOverview) {
      tiles.draw(ctx, { cx: view.cx, cy: view.cy, half: view.half, W: W, H: H, dpr: dpr, rot: rot, scale: scale() }, baseMode);
      worldTransform();
    }

    var drawn = {};
    imagery.forEach(function (l) {
      var pr = l.provider;
      if (!l.show || drawn[pr.name]) return;
      drawn[pr.name] = true;
      worldTransform();
      ctx.globalAlpha = l.alpha;
      drawDiscImage(pr.image);
      ctx.globalAlpha = 1;
    });

    if (countryPath) {
      if (baseMode === "plain") {
        worldTransform();
        ctx.fillStyle = "#315b59";
        // Fill each country separately would be needed for complex rings; stroke boundaries only
        // for Antarctica and draw the remaining land fills.
        countries.forEach(function (f) {
          if (f.properties && f.properties.iso === "ATA") return;
          var g = f.geometry; if (!g) return;
          var polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
          var path = new Path2D();
          polys.forEach(function (poly) { poly.forEach(function (ring) {
            ring.forEach(function (c, i) { var p = project(c[0], c[1]); if (i) path.lineTo(p.x, p.y); else path.moveTo(p.x, p.y); });
            path.closePath();
          }); });
          ctx.fill(path);
        });
      }
      if (baseMode === "plain" || baseMode === "overview" || view.half > RIM * .55)
        strokePath(countryPath, baseMode === "plain" ? "rgba(190,220,220,.55)" : "rgba(190,220,235,.28)", .7);
    }

    if (grid) {
      var gp = new Path2D();
      var latStep = 30, lonStep = 30;
      var degrees = view.half / R * R2D;
      if (degrees < .15) { latStep = .05; lonStep = .05; }
      else if (degrees < .4) { latStep = .1; lonStep = .2; }
      else if (degrees < 1) { latStep = .25; lonStep = .5; }
      else if (degrees < 3) { latStep = 1; lonStep = 1; }
      else if (degrees < 8) { latStep = 2; lonStep = 2; }
      else if (degrees < 20) { latStep = 5; lonStep = 10; }
      else if (degrees < 45) { latStep = 10; lonStep = 15; }
      var latitudes = [], longitudes = [];
      if (latStep === 30) {
        latitudes = [60, 30, 0, -30, -60];
        for (var lo0 = -180; lo0 < 180; lo0 += 30) longitudes.push(lo0);
      } else {
        // Only draw the detailed grid around the visible region.
        var minLat = 90, maxLat = -90, center = unproject(view.cx, view.cy);
        [[0, 0], [W, 0], [0, H], [W, H], [W / 2, 0], [W / 2, H], [0, H / 2], [W, H / 2]].forEach(function (q) {
          var p = fromScreen(q[0], q[1]), rho = Math.hypot(p.x, p.y);
          var la = 90 - Math.min(rho, RIM) / R * R2D;
          minLat = Math.min(minLat, la); maxLat = Math.max(maxLat, la);
        });
        var centerRho = Math.hypot(view.cx, view.cy);
        var reach = Math.hypot(W, H) / 2 / scale();
        if (centerRho <= reach) maxLat = 90;
        if (centerRho + reach >= RIM) minLat = -90;
        for (var la0 = Math.ceil(minLat / latStep) * latStep; la0 <= maxLat + 1e-9; la0 += latStep)
          if (la0 < 90 && la0 > -90) latitudes.push(la0);
        var centerLon = center ? center.lon : Math.atan2(view.cx, -view.cy) * R2D;
        var lonRange = 180;
        if (centerRho > reach) {
          lonRange = Math.asin(Math.min(1, reach / centerRho)) * R2D + lonStep;
        }
        while (360 / lonStep > 0 && lonRange * 2 / lonStep > 120) lonStep *= 2;
        if (lonRange >= 180) {
          for (var lo1 = -180; lo1 < 180; lo1 += lonStep) longitudes.push(lo1);
        } else {
          for (var lo2 = Math.floor((centerLon - lonRange) / lonStep) * lonStep; lo2 <= centerLon + lonRange; lo2 += lonStep)
            longitudes.push(lo2);
        }
      }
      latitudes.forEach(function (la) {
        var r = R * (90 - la) * D2R;
        gp.moveTo(r, 0); gp.arc(0, 0, r, 0, Math.PI * 2);
      });
      longitudes.forEach(function (lo) {
        var e = project(lo, -90);
        gp.moveTo(0, 0); gp.lineTo(e.x, e.y);
      });
      strokePath(gp, "rgba(220,235,245,.22)", .8);
    }

    viewer.scene.primitives.items.forEach(function walk(group) {
      if (!group || group.show === false) return;
      if (group.kind === "mesh") { drawMesh(group); return; }
      if (group.kind === "lines") {
        group.items.forEach(function (l) { if (l.show !== false) drawLine(l.positions, l.material, l.width); });
        return;
      }
      if (group.kind === "points") {
        group.items.forEach(function (p) {
          var q = ll(p.position); screenTransform();
          dot(toScreen(project(q.lon, q.lat)), p.pixelSize || 8, p.color, p.outlineColor, p.outlineWidth);
        });
        return;
      }
      if (group.items) group.items.forEach(walk);
    });

    extraDraw.forEach(function (f) { f(); });

    var labels = [];
    sources.forEach(function (ds) {
      if (!ds.show) return;
      ds.entities.values.forEach(function (e) {
        if (e.show === false) return;
        if (e.polyline && e.polyline.show !== false) drawLine(e.polyline.positions, e.polyline.material, val(e.polyline.width));
        if (e.position) labels.push(e);
      });
    });
    ctx.restore();

    worldTransform();
    ctx.beginPath(); ctx.arc(0, 0, RIM, 0, Math.PI * 2);
    ctx.strokeStyle = "#b9c8d6"; ctx.lineWidth = 1.5 / scale(); ctx.stroke();
    screenTransform();

    labels.forEach(function (e) {
      var q = ll(e.position); if (!q) return;
      var p = toScreen(project(q.lon, q.lat));
      if (e.point) dot(p, val(e.point.pixelSize) || 10, e.point.color, e.point.outlineColor, e.point.outlineWidth);
      if (e.billboard) {
        var b = e.billboard, src = val(b.image), im = cached(src);
        if (ready(im)) {
          var bw = b.width || 22, bh = b.height || 22;
          var off = b.pixelOffset || { x: 0, y: 0 };
          var by = b.verticalOrigin === C.VerticalOrigin.BOTTOM ? p.y + off.y - bh : p.y + off.y - bh / 2;
          ctx.drawImage(im, p.x + off.x - bw / 2, by, bw, bh);
        }
      }
      if (e.label && val(e.label.text)) {
        var L = e.label, text = String(val(L.text)), o = L.pixelOffset || { x: 0, y: 0 };
        ctx.font = "600 " + (W < 450 ? 10 : 12) + "px system-ui, sans-serif";
        ctx.textAlign = L.horizontalOrigin === C.HorizontalOrigin.RIGHT ? "right" : L.horizontalOrigin === C.HorizontalOrigin.LEFT ? "left" : "center";
        ctx.textBaseline = L.verticalOrigin === C.VerticalOrigin.TOP ? "top" : "bottom";
        var tw = ctx.measureText(text).width;
        var tx = p.x + o.x, ty = p.y + o.y;
        var left = ctx.textAlign === "center" ? tx - tw / 2 : ctx.textAlign === "right" ? tx - tw : tx;
        if (left < 4) tx += 4 - left;
        if (left + tw > W - 4) tx -= left + tw - (W - 4);
        ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(5,10,18,.95)"; ctx.lineJoin = "round";
        ctx.strokeText(text, tx, ty);
        ctx.fillStyle = css(L.fillColor, "#fff"); ctx.fillText(text, tx, ty);
      }
    });
    // Reference locations for tools and overview layers that otherwise draw no pins.
    screenTransform();
    var referencePins = {
      'fe-ruler': [[40.64,-73.78,'New York'],[51.47,-0.45,'London']],
      'seasons': [[23.44,0,'Tropic of Cancer'],[-23.44,0,'Tropic of Capricorn']],
      'fe-airmap': [[40.7,-74,'New York'],[64.1,-21.9,'Reykjavik'],[55.7,37.6,'Moscow']],
      'fe-gleason': [[40,-40,'Atlantic reference point']],
      'fe-rim': [[-72,0,'Antarctic coast'],[-78.5,166.7,'Ross Ice Shelf']],
      'flight-paths': [[33.94,-118.41,'Los Angeles'],[-33.94,151.18,'Sydney']]
    };
    if (window.GsaMap && typeof window.GsaMap.isOn === 'function') {
      Object.keys(referencePins).forEach(function (k) {
        if (!window.GsaMap.isOn(k)) return;
        referencePins[k].forEach(function (ref) {
          var p = toScreen(project(ref[1], ref[0]));
          if (!p || p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
          ctx.save();
          ctx.beginPath(); ctx.arc(p.x,p.y,6,0,Math.PI*2);
          ctx.fillStyle='#ffd166';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#07101e';ctx.stroke();
          ctx.font='600 12px system-ui, sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
          var text='Layer: '+ref[2];
          ctx.lineWidth=3.5;ctx.strokeText(text,p.x+10,p.y);ctx.fillStyle='#fff';ctx.fillText(text,p.x+10,p.y);
          ctx.restore();
        });
      });
    }
  }

  function reset() { view.cx = 0; view.cy = 0; view.half = RIM * 1.04; orient(); request(); }
  function zoom(f, x, y) {
    if (x == null) { x = W / 2; y = H / 2; }
    var before = fromScreen(x, y);
    var wasRegional = view.half < RIM * .55;
    view.half = Math.max(RIM / 4000, Math.min(RIM * 1.6, view.half / f));
    var isRegional = view.half < RIM * .55;
    if (wasRegional !== isRegional) orient();
    var after = fromScreen(x, y);
    view.cx += before.x - after.x; view.cy += before.y - after.y;
    request();
  }

  var pointers = new Map(), moved = false, start = null, pinch = 0, suppressClick = false;
  function local(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  canvas.addEventListener("pointerdown", function (ev) {
    var p = local(ev);
    canvas.setPointerCapture(ev.pointerId);
    pointers.set(ev.pointerId, p);
    if (pointers.size === 1) { moved = false; start = p; }
    if (pointers.size === 2) {
      var a = Array.from(pointers.values());
      pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      moved = true;
    }
  });
  canvas.addEventListener("pointermove", function (ev) {
    var p = local(ev);
    var q = lonLatAt(p);
    var out = document.getElementById("map-coords");
    if (out) out.textContent = q ? formatLL(q) : "";
    if (!pointers.has(ev.pointerId)) return;
    var old = pointers.get(ev.pointerId);
    pointers.set(ev.pointerId, p);
    if (pointers.size === 1) {
      if (start && Math.hypot(p.x - start.x, p.y - start.y) > 5) moved = true;
      if (moved) {
        var delta = screenDelta(p.x - old.x, p.y - old.y);
        view.cx -= delta.x; view.cy -= delta.y;
        request();
      }
    } else if (pointers.size === 2) {
      var a = Array.from(pointers.values());
      var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinch > 0 && d > 0) zoom(d / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2);
      pinch = d;
    }
  });
  function endPointer(ev) {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (moved) { suppressClick = true; setTimeout(function () { suppressClick = false; }, 0); }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("click", function (ev) {
    if (suppressClick) { ev.stopImmediatePropagation(); suppressClick = false; }
  }, true);
  var clickHooks = [];
  canvas.addEventListener("click", function (ev) {
    var p = local(ev);
    for (var i = 0; i < clickHooks.length; i++) if (clickHooks[i](p)) return;
    handlers.slice().forEach(function (h) {
      if (h.actions[0]) h.actions[0]({ position: new Cartesian2(p.x, p.y) });
    });
  });
  canvas.addEventListener("wheel", function (ev) {
    // Zoom with Ctrl/Cmd + wheel or trackpad pinch; plain wheel keeps page scrolling.
    if (!ev.ctrlKey && !ev.metaKey && document.activeElement !== canvas) return;
    ev.preventDefault();
    var p = local(ev);
    zoom(Math.exp(-ev.deltaY * .002), p.x, p.y);
  }, { passive: false });
  canvas.addEventListener("dblclick", function (ev) { var p = local(ev); zoom(1.8, p.x, p.y); });
  canvas.addEventListener("keydown", function (ev) {
    var step = view.half * .15;
    if (ev.key === "+" || ev.key === "=") zoom(1.3);
    else if (ev.key === "-") zoom(1 / 1.3);
    else if (ev.key === "ArrowLeft" || ev.key === "ArrowRight" || ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      var kd = screenDelta(ev.key === "ArrowLeft" ? -1 : ev.key === "ArrowRight" ? 1 : 0,
                           ev.key === "ArrowUp" ? -1 : ev.key === "ArrowDown" ? 1 : 0);
      view.cx += kd.x * step * scale(); view.cy += kd.y * step * scale();
    }
    else if (ev.key === "0") reset();
    else return;
    ev.preventDefault(); request();
  });
  function formatLL(q) {
    return Math.abs(q.lat).toFixed(2) + "°" + (q.lat >= 0 ? "N" : "S") + ", " + Math.abs(q.lon).toFixed(2) + "°" + (q.lon >= 0 ? "E" : "W");
  }
  if (window.ResizeObserver) new ResizeObserver(request).observe(canvas);
  window.addEventListener("resize", request);

  function frame() {
    viewer.scene.preRender.raise();
    if (dirty) { dirty = false; render(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  viewer.scene.camera = viewer.camera;
  window.Cesium = C;
  window.GsaFlatEarth = {
    isActive: function () { return true; },
    isAttached: function () { return true; },
    viewer: function () { return viewer; },
    lonLatAt: lonLatAt,
    tilt: function () { return 0; },
    setTilt: function () {},
    enter: function () {}, exit: function () {}
  };
  window.FlatEarth = { frameDisc: reset };

  window.NG2D = {
    R: R, RIM: RIM, viewer: viewer, canvas: canvas, ctx: ctx,
    project: project, unproject: unproject, toScreen: toScreen, fromScreen: fromScreen,
    lonLatAt: lonLatAt, formatLL: formatLL, request: request, reset: reset, zoom: zoom,
    addGeoLine: addGeoLine, strokePath: strokePath, view: view, scale: scale,
    extraDraw: extraDraw, clickHooks: clickHooks,
    setGrid: function (on) { grid = !!on; request(); },
    orient: function () { orient(); request(); },
    setBase: function (m) { baseMode = m; orient(); request(); },
    stats: function () {
      var entities = 0;
      sources.forEach(function (ds) { if (ds.show) entities += ds.entities.values.length; });
      return { entities: entities, imagery: imagery.map(function (l) { return l.provider.name; }).filter(function (v, i, a) { return a.indexOf(v) === i; }),
        primitives: viewer.scene.primitives.items.length, view: { cx: view.cx, cy: view.cy, half: view.half },
        base: baseMode, grid: grid, rotation: rot, tiles: tiles && tiles.has(baseMode) && !(baseMode === "aerial" && view.half >= RIM * .8 && ready(base)) ? tiles.stats() : null };
    }
  };
})();
