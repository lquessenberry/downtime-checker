/* Global Status: Flat Earth view mode (test build, hidden behind a flag).
 *
 * Turn on:  add ?flat=1 to the URL once (remembered in localStorage "gsFlatEarth"),
 *           or run localStorage.setItem("gsFlatEarth", "1") and reload.
 * Turn off: ?flat=0 (clears the flag). Without the flag nothing here runs and no
 *           button is shown, so normal visitors see no change.
 *
 * How it works (no Cesium patches, Cesium 1.128 as shipped):
 *   - FLAT puts Cesium in its stock 2D mode and lays the north-polar azimuthal
 *     equidistant disc (ESRI:102016, flat-earth-proj.js) into the 2D plane as
 *     "scene" coordinates. Straight lines there are straight lines on the disc.
 *   - Points (pins, ships, aircraft, labels) keep their true positions in every layer's
 *     own code. Small hooks on Billboard / PointPrimitive / Polyline setters project
 *     them on the way into Cesium while flat mode is on, and give the true values back
 *     to anyone who reads them. Heading icons get rotation + longitude (with the
 *     parallel-scale correction), so they point along their track on the disc.
 *   - Entity shapes (polylines, polygons, ellipse rings from the simulators) are
 *     re-fed with projected, densified, pole-split geometry from flat-earth-geom.js.
 *     Simulator math is untouched; only the output geometry is projected.
 *   - Things not projected yet (raw Primitives, models, 3D tiles, imagery layers,
 *     corridors, walls, cylinders, boxes, paths) are hidden while flat and restored after.
 *   - The camera is clamped to the disc, picks outside the 90S rim return undefined,
 *     and pick/fly/view-rectangle calls are translated between true and disc space.
 *   - Basemap hook: GsaFlatEarth.setBasemap(source) plugs in the basemap tile disc.
 *     Until then a plain dark disc is drawn, with a graticule on top.
 *
 * Everything is restored on leaving flat mode. Original code for this project.
 */
(function () {
  "use strict";
  var P = window.GsaFlatProj, G = window.GsaFlatGeom;
  var FLAG_KEY = "gsFlatEarth";

  function readFlag() {
    try {
      var q = new URLSearchParams(location.search).get("flat");
      if (q === "1") { localStorage.setItem(FLAG_KEY, "1"); return true; }
      if (q === "0") { localStorage.removeItem(FLAG_KEY); return false; }
      return localStorage.getItem(FLAG_KEY) === "1";
    } catch (e) { return false; }
  }

  var S = {
    flag: false, viewer: null, C: null, active: false, busy: false,
    patched: new Set(), entities: new Map(), hidden: [], imagery: [],
    basemapLayer: null, graticuleLayer: null, basemapSource: null, graticule: true,
    timer: 0, removers: [], saved: {}, stats: { hiddenPrimitives: 0, entityShapes: 0 }
  };

  // ---------------------------------------------------------------- conversions
  var scratchCarto;
  function trueLonLat(cart) {
    if (!cart) return undefined;
    var c = S.C.Cartographic.fromCartesian(cart, undefined, scratchCarto);
    if (!c) return undefined;
    scratchCarto = c;
    return { lon: c.longitude * 180 / Math.PI, lat: c.latitude * 180 / Math.PI, h: c.height };
  }
  function sceneCart(lon, lat, result) {
    var s = P.lonLatToScene(lon, lat);
    return S.C.Cartesian3.fromRadians(s.lon, s.lat, 0, undefined, result);
  }
  function xyToCart(p) { var s = P.toScene(p.x, p.y); return S.C.Cartesian3.fromRadians(s.lon, s.lat, 0); }
  // A scene-space Cartesian (on the 2D plane) -> true lon/lat, undefined outside the rim.
  function sceneCartToLonLat(cart) {
    if (!cart) return undefined;
    var c = S.C.Cartographic.fromCartesian(cart);
    return c ? P.sceneToLonLat(c.longitude, c.latitude) : undefined;
  }

  // ---------------------------------------------------------------- property hooks
  function hookProperty(proto, name, makeGet, makeSet) {
    var d = Object.getOwnPropertyDescriptor(proto, name);
    if (!d || !d.get || !d.set || d.get.__gsFlat) return d;
    var get = makeGet(d), set = makeSet(d);
    get.__gsFlat = true;
    Object.defineProperty(proto, name, { configurable: true, enumerable: d.enumerable, get: get, set: set });
    return d;
  }

  var D = {};
  function installHooks(C) {
    var ZERO = C.Cartesian3.ZERO;
    function positionHook(proto, key) {
      D[key] = hookProperty(proto, "position",
        function (d) { return function () { return S.active && this.__gsFlatPos ? this.__gsFlatPos : d.get.call(this); }; },
        function (d) {
          return function (v) {
            if (!S.active || !v) { if (this.__gsFlatPos) this.__gsFlatPos = undefined; return d.set.call(this, v); }
            if (this.__gsFlatPos && C.Cartesian3.equals(this.__gsFlatPos, v)) return;
            var ll = trueLonLat(v);
            if (!ll) return d.set.call(this, v);
            this.__gsFlatPos = C.Cartesian3.clone(v, this.__gsFlatPos);
            this.__gsFlatLL = ll;
            S.patched.add(this);
            d.set.call(this, sceneCart(ll.lon, ll.lat));
            if (this.__gsFlatKind === "billboard") applyRotation(this);
          };
        });
    }
    positionHook(C.Billboard.prototype, "billboardPosition");
    positionHook(C.PointPrimitive.prototype, "pointPosition");
    C.Billboard.prototype.__gsFlatKind = "billboard";

    D.rotation = hookProperty(C.Billboard.prototype, "rotation",
      function (d) { return function () { return S.active && this.__gsFlatRot !== undefined ? this.__gsFlatRot : d.get.call(this); }; },
      function (d) { return function (v) { if (!S.active) { this.__gsFlatRot = undefined; return d.set.call(this, v); } this.__gsFlatRot = v; S.patched.add(this); applyRotation(this); }; });
    D.alignedAxis = hookProperty(C.Billboard.prototype, "alignedAxis",
      function (d) { return function () { return S.active && this.__gsFlatAxis ? this.__gsFlatAxis : d.get.call(this); }; },
      function (d) { return function (v) { if (!S.active) { this.__gsFlatAxis = undefined; return d.set.call(this, v); } this.__gsFlatAxis = C.Cartesian3.clone(v || ZERO); S.patched.add(this); applyRotation(this); }; });

    D.polyline = hookProperty(C.Polyline.prototype, "positions",
      function (d) { return function () { return S.active && this.__gsFlatLine ? this.__gsFlatLine : d.get.call(this); }; },
      function (d) {
        return function (v) {
          if (!S.active || !v || v.length < 2 || isFlatEntity(this.id)) { this.__gsFlatLine = undefined; return d.set.call(this, v); }
          this.__gsFlatLine = v.slice();
          S.patched.add(this);
          d.set.call(this, projectCartLine(v));
        };
      });

    // Primitives added while flat mode is on: run their initial values through the hooks.
    function hookAdd(proto, refresh) {
      var add = proto.add;
      if (!add || add.__gsFlat) return;
      proto.add = function () { var item = add.apply(this, arguments); if (S.active && item) { try { refresh(item); } catch (e) { /* keep the layer running */ } } return item; };
      proto.add.__gsFlat = true;
    }
    hookAdd(C.BillboardCollection.prototype, refreshPoint);
    hookAdd(C.PointPrimitiveCollection.prototype, refreshPoint);
    hookAdd(C.PolylineCollection.prototype, refreshLine);
  }

  function refreshPoint(b) { var v = b.position; if (v) b.position = v; }
  function refreshLine(l) { var v = l.positions; if (v && v.length > 1) l.positions = v; }

  function isFlatEntity(id) { return !!(id && S.entities.has(id)); }

  function isHeadingIcon(b, rot, axis) {
    var id = b.id;
    if (id && id.billboard && id.billboard.rotation !== undefined && id.billboard.rotation !== null) return true;
    return rot !== 0 || !S.C.Cartesian3.equals(axis, S.C.Cartesian3.ZERO);
  }

  function applyRotation(b) {
    var ll = b.__gsFlatLL;
    if (!ll) return;
    if (b.__gsFlatRot === undefined) b.__gsFlatRot = D.rotation.get.call(b);
    if (!b.__gsFlatAxis) b.__gsFlatAxis = S.C.Cartesian3.clone(D.alignedAxis.get.call(b));
    if (!isHeadingIcon(b, b.__gsFlatRot, b.__gsFlatAxis)) return;
    D.rotation.set.call(b, P.flatRotation(b.__gsFlatRot, ll.lon, ll.lat));
    D.alignedAxis.set.call(b, S.C.Cartesian3.ZERO);
  }

  function restorePatched() {
    S.patched.forEach(function (o) {
      try {
        if (o.__gsFlatPos) { var p = o.__gsFlatPos; o.__gsFlatPos = undefined; (o.__gsFlatKind === "billboard" ? D.billboardPosition : D.pointPosition).set.call(o, p); }
        if (o.__gsFlatRot !== undefined) { D.rotation.set.call(o, o.__gsFlatRot); o.__gsFlatRot = undefined; }
        if (o.__gsFlatAxis) { D.alignedAxis.set.call(o, o.__gsFlatAxis); o.__gsFlatAxis = undefined; }
        if (o.__gsFlatLine) { var l = o.__gsFlatLine; o.__gsFlatLine = undefined; D.polyline.set.call(o, l); }
        o.__gsFlatLL = undefined;
      } catch (e) { /* object was destroyed by its layer */ }
    });
    S.patched.clear();
  }

  // ---------------------------------------------------------------- geometry
  function cartsToLonLat(carts) {
    var out = [];
    for (var i = 0; i < carts.length; i++) { var ll = trueLonLat(carts[i]); if (ll) out.push({ lon: ll.lon, lat: ll.lat }); }
    return out;
  }
  function longestPart(parts) {
    var best = [];
    for (var i = 0; i < parts.length; i++) if (parts[i].length > best.length) best = parts[i];
    return best;
  }
  function projectCartLine(carts) {
    var lls = cartsToLonLat(carts);
    if (lls.length < 2) return [];
    // One Cesium polyline is one strip; a line over the South Pole keeps its longest part.
    return longestPart(G.projectLine(lls, { tol: 1500 })).map(xyToCart);
  }
  function hierarchyToFlat(h) {
    if (!h) return undefined;
    var C = S.C;
    var outer = Array.isArray(h) ? h : h.positions;
    var holes = Array.isArray(h) ? [] : (h.holes || []);
    var o = cartsToLonLat(outer || []);
    if (o.length < 3) return new C.PolygonHierarchy([]);
    var hs = holes.map(function (x) { return cartsToLonLat(x.positions || x); }).filter(function (x) { return x.length > 2; });
    var res = G.projectPolygon(o, hs, { tol: 1500 });
    return new C.PolygonHierarchy(res.outer.map(xyToCart), res.holes.map(function (r) { return new C.PolygonHierarchy(r.map(xyToCart)); }));
  }
  function circleToFlat(center, a, b, rotRad) {
    var ll = trueLonLat(center);
    if (!ll || !(a > 0)) return new S.C.PolygonHierarchy([]);
    var res = G.projectCircle(ll.lon, ll.lat, a, { semiMinor: b > 0 ? b : a, rotation: (rotRad || 0) * 180 / Math.PI });
    var C = S.C;
    return new C.PolygonHierarchy(res.outer.map(xyToCart), res.holes.map(function (r) { return new C.PolygonHierarchy(r.map(xyToCart)); }));
  }

  // ---------------------------------------------------------------- entities
  var HIDE_GRAPHICS = ["corridor", "wall", "cylinder", "box", "model", "path", "ellipsoid", "plane", "polylineVolume", "rectangle", "tileset"];
  function now() { return S.viewer.clock.currentTime; }
  function constOrCallback(props, fn) {
    var C = S.C;
    var isConst = props.every(function (p) { return !p || p.isConstant !== false; });
    if (isConst) {
      var t = now();
      return new C.ConstantProperty(fn(t));
    }
    return new C.CallbackProperty(fn, false);
  }
  function val(p, t) { return p && p.getValue ? p.getValue(t) : p; }

  function patchEntity(e) {
    var C = S.C, rec = S.entities.get(e);
    if (!rec) { rec = { hidden: {} }; S.entities.set(e, rec); }
    var pl = e.polyline;
    if (pl && pl.positions && pl.positions !== rec.plProp) {
      var src = pl.positions;
      if (!rec.pl) rec.pl = { arcType: pl.arcType, clampToGround: pl.clampToGround };
      rec.pl.positions = src;
      rec.plProp = constOrCallback([src], function (t) { var v = val(src, t); return v && v.length > 1 ? projectCartLine(v) : []; });
      pl.positions = rec.plProp;
      pl.arcType = C.ArcType.NONE;
      pl.clampToGround = false;
      S.stats.entityShapes++;
    }
    var pg = e.polygon;
    if (pg && pg !== rec.ellipsePolygon && pg.hierarchy && pg.hierarchy !== rec.pgProp) {
      var hs = pg.hierarchy;
      if (!rec.pg) rec.pg = { arcType: pg.arcType, perPositionHeight: pg.perPositionHeight, height: pg.height };
      rec.pg.hierarchy = hs;
      rec.pgProp = constOrCallback([hs], function (t) { return hierarchyToFlat(val(hs, t)); });
      pg.hierarchy = rec.pgProp;
      pg.arcType = C.ArcType.RHUMB;
      pg.perPositionHeight = false;
      if (pg.height === undefined) pg.height = 0;
      S.stats.entityShapes++;
    }
    var el = e.ellipse;
    if (el && !rec.el) {
      rec.el = { show: el.show };
      if (!e.polygon) {
        var pos = e.position;
        var hier = constOrCallback([pos, el.semiMajorAxis, el.semiMinorAxis, el.rotation], function (t) {
          return circleToFlat(val(pos, t), val(el.semiMajorAxis, t), val(el.semiMinorAxis, t), val(el.rotation, t));
        });
        e.polygon = new C.PolygonGraphics({
          hierarchy: hier, material: el.material, fill: el.fill, outline: el.outline,
          outlineColor: el.outlineColor, outlineWidth: el.outlineWidth, height: 0,
          arcType: C.ArcType.RHUMB, show: el.show === undefined ? true : el.show
        });
        rec.ellipsePolygon = e.polygon;
      }
      el.show = false;
      S.stats.entityShapes++;
    }
    for (var i = 0; i < HIDE_GRAPHICS.length; i++) {
      var k = HIDE_GRAPHICS[i], g = e[k];
      if (g && !(k in rec.hidden)) { rec.hidden[k] = g.show; g.show = false; }
    }
  }

  function restoreEntities() {
    S.entities.forEach(function (rec, e) {
      try {
        if (rec.pl && e.polyline) { e.polyline.positions = rec.pl.positions; e.polyline.arcType = rec.pl.arcType; e.polyline.clampToGround = rec.pl.clampToGround; }
        if (rec.pg && e.polygon && e.polygon !== rec.ellipsePolygon) { e.polygon.hierarchy = rec.pg.hierarchy; e.polygon.arcType = rec.pg.arcType; e.polygon.perPositionHeight = rec.pg.perPositionHeight; e.polygon.height = rec.pg.height; }
        if (rec.el && e.ellipse) { if (rec.ellipsePolygon && e.polygon === rec.ellipsePolygon) e.polygon = undefined; e.ellipse.show = rec.el.show; }
        Object.keys(rec.hidden).forEach(function (k) { if (e[k]) e[k].show = rec.hidden[k]; });
      } catch (err) { /* entity removed by its layer */ }
    });
    S.entities.clear();
  }

  function eachEntity(fn) {
    var v = S.viewer;
    v.entities.values.forEach(fn);
    for (var i = 0; i < v.dataSources.length; i++) v.dataSources.get(i).entities.values.forEach(fn);
  }

  // ---------------------------------------------------------------- primitives, imagery
  function isPointCollection(p) {
    var C = S.C;
    return p instanceof C.BillboardCollection || p instanceof C.PointPrimitiveCollection || p instanceof C.PolylineCollection;
  }
  function walkCollections(coll, fn, depth) {
    var C = S.C;
    if (!coll || depth > 10) return;
    if (isPointCollection(coll)) { for (var i = 0; i < coll.length; i++) fn(coll.get(i)); return; }
    if (coll instanceof C.LabelCollection) { walkCollections(coll._billboardCollection, fn, depth + 1); walkCollections(coll._backgroundBillboardCollection, fn, depth + 1); return; }
    if (coll instanceof C.PrimitiveCollection) for (var j = 0; j < coll.length; j++) walkCollections(coll.get(j), fn, depth + 1);
  }
  function hideUnprojected(coll, depth, isEntityTree) {
    var C = S.C;
    if (!coll || depth > 10) return;
    for (var i = 0; i < coll.length; i++) {
      var p = coll.get(i);
      if (!p) continue;
      var entityTree = isEntityTree || p === S.viewer.dataSourceDisplay._primitives || p === S.viewer.dataSourceDisplay._groundPrimitives;
      if (p instanceof C.PrimitiveCollection) { hideUnprojected(p, depth + 1, entityTree); continue; }
      if (isPointCollection(p) || p instanceof C.LabelCollection) continue;
      if (entityTree) continue; // entity geometry is rebuilt from projected properties
      if (p.__gsFlatHidden || p.show === false || !("show" in p)) continue;
      p.__gsFlatHidden = true; p.show = false; S.hidden.push(p); S.stats.hiddenPrimitives++;
    }
  }
  function restoreHidden() {
    S.hidden.forEach(function (p) { try { if (!p.isDestroyed || !p.isDestroyed()) p.show = true; p.__gsFlatHidden = false; } catch (e) { /* destroyed */ } });
    S.hidden = [];
  }
  function hideImagery() {
    var layers = S.viewer.imageryLayers;
    for (var i = 0; i < layers.length; i++) {
      var l = layers.get(i);
      if (l === S.basemapLayer || l === S.graticuleLayer || l.__gsFlatHidden || !l.show) continue;
      l.__gsFlatHidden = true; l.show = false; S.imagery.push(l);
    }
  }
  function restoreImagery() {
    S.imagery.forEach(function (l) { try { l.show = true; l.__gsFlatHidden = false; } catch (e) { /* removed */ } });
    S.imagery = [];
  }

  // ---------------------------------------------------------------- disc imagery
  // A canvas-drawn imagery provider in scene space. drawTile(ctx, b, level, size) gets
  // the tile bounds in aeqd meters: {west, south, east, north} and a helper b.px(x, y).
  function DiscProvider(drawTile, opts) {
    var C = S.C;
    opts = opts || {};
    this._drawTile = drawTile;
    this._tilingScheme = new C.GeographicTilingScheme();
    var r = P.SCENE_RIM * 1.0005;
    this._rectangle = new C.Rectangle(-r, -r, r, r);
    this._errorEvent = new C.Event();
    this._max = opts.maximumLevel || 19;
    this._credit = opts.credit ? new C.Credit(opts.credit) : undefined;
  }
  Object.defineProperties(DiscProvider.prototype, {
    tilingScheme: { get: function () { return this._tilingScheme; } },
    rectangle: { get: function () { return this._rectangle; } },
    tileWidth: { get: function () { return 256; } },
    tileHeight: { get: function () { return 256; } },
    maximumLevel: { get: function () { return this._max; } },
    minimumLevel: { get: function () { return 0; } },
    tileDiscardPolicy: { get: function () { return undefined; } },
    errorEvent: { get: function () { return this._errorEvent; } },
    credit: { get: function () { return this._credit; } },
    proxy: { get: function () { return undefined; } },
    hasAlphaChannel: { get: function () { return true; } },
    ready: { get: function () { return true; } }
  });
  DiscProvider.prototype.getTileCredits = function () { return undefined; };
  DiscProvider.prototype.pickFeatures = function () { return undefined; };
  DiscProvider.prototype.requestImage = function (x, y, level) {
    var rect = this._tilingScheme.tileXYToRectangle(x, y, level);
    var sw = P.fromScene(rect.west, rect.south), ne = P.fromScene(rect.east, rect.north);
    var size = 256, canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    var ctx = canvas.getContext("2d");
    var b = {
      west: sw.x, south: sw.y, east: ne.x, north: ne.y, size: size,
      px: function (mx, my) { return [(mx - sw.x) / (ne.x - sw.x) * size, (ne.y - my) / (ne.y - sw.y) * size]; },
      scale: size / (ne.x - sw.x)
    };
    var out = this._drawTile(ctx, b, level, size, canvas);
    return out && typeof out.then === "function" ? out.then(function (c) { return c || canvas; }) : (out || canvas);
  };

  function drawPlainDisc(ctx, b) {
    var o = b.px(0, 0), r = P.RIM * b.scale;
    ctx.fillStyle = "#0f1b25";
    ctx.beginPath(); ctx.arc(o[0], o[1], r, 0, Math.PI * 2); ctx.fill();
  }

  function drawGraticule(ctx, b, level) {
    var o = b.px(0, 0), sc = b.scale;
    var step = level >= 6 ? 1 : level >= 4 ? 5 : 15;
    ctx.lineWidth = 1;
    // Tile corner distances from the pole decide which parallels can cross this tile.
    var xs = [b.west, b.east], ys = [b.south, b.north], rmin = Infinity, rmax = 0;
    xs.forEach(function (x) { ys.forEach(function (y) { var d = Math.hypot(x, y); rmax = Math.max(rmax, d); }); });
    var cx = Math.max(b.west, Math.min(0, b.east)), cy = Math.max(b.south, Math.min(0, b.north));
    rmin = Math.hypot(cx, cy);
    for (var lat = 90 - step; lat >= -90; lat -= step) {
      var rho = P.rhoOfLat(lat);
      if (rho < rmin || rho > rmax) continue;
      ctx.strokeStyle = lat === 0 ? "rgba(159,212,226,0.55)" : lat === -90 ? "rgba(159,212,226,0.7)" : lat % 15 === 0 ? "rgba(120,150,170,0.38)" : "rgba(120,150,170,0.18)";
      ctx.beginPath(); ctx.arc(o[0], o[1], rho * sc, 0, Math.PI * 2); ctx.stroke();
    }
    for (var lon = -180; lon < 180; lon += step) {
      var t = lon * Math.PI / 180, e = b.px(P.RIM * Math.sin(t), -P.RIM * Math.cos(t));
      ctx.strokeStyle = lon === 0 ? "rgba(159,212,226,0.55)" : lon % 15 === 0 ? "rgba(120,150,170,0.38)" : "rgba(120,150,170,0.18)";
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
    }
  }

  function addDiscLayers() {
    var C = S.C, layers = S.viewer.imageryLayers;
    var base = S.basemapSource;
    var provider = base && base.imageryProvider ? base.imageryProvider
      : new DiscProvider(base && base.drawTile ? function (ctx, b, level, size, canvas) { drawPlainDisc(ctx, b); return base.drawTile(ctx, b, level, size, canvas); } : drawPlainDisc,
        base ? { credit: base.credit, maximumLevel: base.maximumLevel } : undefined);
    S.basemapLayer = layers.addImageryProvider(provider);
    if (S.graticule) S.graticuleLayer = layers.addImageryProvider(new DiscProvider(drawGraticule));
  }
  function removeDiscLayers() {
    var layers = S.viewer.imageryLayers;
    if (S.graticuleLayer) { layers.remove(S.graticuleLayer, true); S.graticuleLayer = null; }
    if (S.basemapLayer) { layers.remove(S.basemapLayer, true); S.basemapLayer = null; }
  }

  // ---------------------------------------------------------------- camera and picking
  function maxWidth() {
    var canvas = S.viewer.scene.canvas, aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    // Whole disc fits with a margin, on wide and on tall screens.
    // Capped below one 2D world width so Cesium's infinite-scroll copies never show.
    return Math.min(2.3 * P.RIM * P.SCALE * Math.max(1, aspect), 0.95 * 2 * Math.PI * P.A);
  }
  function clampCamera() {
    if (!S.active) return;
    var cam = S.viewer.camera, f = cam.frustum, pos = cam.position;
    var rimScene = P.RIM * P.SCALE; // projected meters in Cesium's 2D plane
    var d = Math.hypot(pos.x, pos.y);
    if (d > rimScene) { pos.x *= rimScene / d; pos.y *= rimScene / d; }
    if (f && f.right !== undefined) {
      var w = f.right - f.left, maxW = maxWidth(), minW = 150;
      var k = w > maxW ? maxW / w : w < minW ? minW / w : 1;
      if (k !== 1) { f.left *= k; f.right *= k; f.top *= k; f.bottom *= k; }
    }
    // Heading stays 0 (Prime Meridian down): Cesium's default 2D map mode has no twist.
  }

  function frameWholeDisc(cam) {
    var r = P.SCENE_RIM * 1.08;
    S.saved.setView.call(cam, { destination: new S.C.Rectangle(-r, -r, r, r) });
  }

  // Window position -> true {lon, lat} or undefined outside the rim / off the map.
  function pickLonLat(win) {
    var v = S.viewer;
    if (!S.active) return undefined;
    var c = S.saved.pickEllipsoid.call(v.camera, win, v.scene.globe.ellipsoid);
    return sceneCartToLonLat(c);
  }

  function toSceneDestination(dest) {
    var C = S.C;
    if (!dest) return dest;
    if (dest instanceof C.Rectangle) {
      var west = dest.west * 180 / Math.PI, east = dest.east * 180 / Math.PI, south = dest.south * 180 / Math.PI, north = dest.north * 180 / Math.PI;
      if (east < west) east += 360;
      var xs = [], ys = [];
      for (var i = 0; i <= 8; i++) for (var j = 0; j <= 8; j++) {
        var p = P.forward(west + (east - west) * i / 8, south + (north - south) * j / 8);
        xs.push(p.x); ys.push(p.y);
      }
      var a = P.toScene(Math.min.apply(null, xs), Math.min.apply(null, ys)), b = P.toScene(Math.max.apply(null, xs), Math.max.apply(null, ys));
      return new C.Rectangle(a.lon, a.lat, b.lon, b.lat);
    }
    var ll = trueLonLat(dest);
    if (!ll) return dest;
    var s = P.lonLatToScene(ll.lon, ll.lat);
    // In Cesium 2D the destination is a 2D-plane position; keep the height for zoom.
    return C.Cartesian3.fromRadians(s.lon, s.lat, Math.max(ll.h, 200));
  }

  function installCameraHooks() {
    var v = S.viewer, cam = v.camera, scene = v.scene, C = S.C;
    S.saved.pickEllipsoid = cam.pickEllipsoid;
    S.saved.setView = cam.setView;
    S.saved.flyTo = cam.flyTo;
    S.saved.flyToBoundingSphere = cam.flyToBoundingSphere;
    S.saved.computeViewRectangle = cam.computeViewRectangle;
    S.saved.scenePick = scene.pick;
    S.saved.drillPick = scene.drillPick;
    S.saved.pickPosition = scene.pickPosition;
    cam.pickEllipsoid = function (win, ell, result) {
      var c = S.saved.pickEllipsoid.call(this, win, ell, result);
      if (!S.active) return c;
      var ll = sceneCartToLonLat(c);
      return ll ? C.Cartesian3.fromDegrees(ll.lon, ll.lat, 0, ell, result) : undefined;
    };
    scene.pickPosition = function (win, result) {
      var c = S.saved.pickPosition.call(this, win, result);
      if (!S.active) return c;
      var ll = pickLonLat(win);
      return ll ? C.Cartesian3.fromDegrees(ll.lon, ll.lat, 0, undefined, result) : undefined;
    };
    scene.pick = function (win) {
      if (S.active && !pickLonLat(win)) return undefined;
      return S.saved.scenePick.apply(this, arguments);
    };
    scene.drillPick = function (win) {
      if (S.active && !pickLonLat(win)) return [];
      return S.saved.drillPick.apply(this, arguments);
    };
    cam.setView = function (o) {
      if (!S.active || !o) return S.saved.setView.apply(this, arguments);
      return S.saved.setView.call(this, Object.assign({}, o, { destination: toSceneDestination(o.destination), orientation: undefined }));
    };
    cam.flyTo = function (o) {
      if (!S.active || !o) return S.saved.flyTo.apply(this, arguments);
      return S.saved.flyTo.call(this, Object.assign({}, o, { destination: toSceneDestination(o.destination), orientation: undefined }));
    };
    cam.flyToBoundingSphere = function (sphere, o) {
      if (!S.active || !sphere) return S.saved.flyToBoundingSphere.apply(this, arguments);
      var ll = trueLonLat(sphere.center);
      if (!ll) return S.saved.flyToBoundingSphere.apply(this, arguments);
      var s = new C.BoundingSphere(sceneCart(ll.lon, ll.lat), Math.max(sphere.radius * P.SCALE, 1000));
      return S.saved.flyToBoundingSphere.call(this, s, Object.assign({}, o || {}, { offset: undefined }));
    };
    cam.computeViewRectangle = function () {
      if (!S.active) return S.saved.computeViewRectangle.apply(this, arguments);
      var canvas = scene.canvas, w = canvas.clientWidth, h = canvas.clientHeight, pts = [];
      for (var i = 0; i <= 6; i++) for (var j = 0; j <= 6; j++) {
        var ll = pickLonLat(new C.Cartesian2(w * i / 6, h * j / 6));
        if (ll) pts.push(ll);
      }
      if (!pts.length) return undefined;
      var lats = pts.map(function (p) { return p.lat; }), lons = pts.map(function (p) { return p.lon; });
      var south = Math.min.apply(null, lats), north = Math.max.apply(null, lats);
      var west = Math.min.apply(null, lons), east = Math.max.apply(null, lons);
      // The pole in view, or a view across 180: report all longitudes.
      var toWin = C.SceneTransforms.worldToWindowCoordinates || C.SceneTransforms.wgs84ToWindowCoordinates;
      var poleWin = toWin(scene, sceneCart(0, 90));
      var poleIn = poleWin && poleWin.x >= 0 && poleWin.y >= 0 && poleWin.x <= w && poleWin.y <= h;
      if (poleIn) { north = 90; west = -180; east = 180; }
      else if (east - west > 180) { west = -180; east = 180; }
      return C.Rectangle.fromDegrees(west, Math.max(-90, south), east, Math.min(90, north));
    };
    // Report the true lon/lat under the screen centre while flat.
    var proto = Object.getPrototypeOf(cam);
    var pc = Object.getOwnPropertyDescriptor(proto, "positionCartographic");
    if (pc && pc.get) {
      Object.defineProperty(cam, "positionCartographic", {
        configurable: true,
        get: function () {
          if (!S.active) return pc.get.call(this);
          var p = this.position, ll = P.sceneToLonLat(p.x / P.A, p.y / P.A), f = this.frustum;
          var width = f && f.right !== undefined ? (f.right - f.left) / P.SCALE : 1e7;
          return ll ? C.Cartographic.fromDegrees(ll.lon, ll.lat, width) : pc.get.call(this);
        }
      });
    }
  }

  // ---------------------------------------------------------------- enter / exit
  function sync() {
    if (!S.active) return;
    try {
      eachEntity(patchEntity);
      hideUnprojected(S.viewer.scene.primitives, 0, false);
      hideUnprojected(S.viewer.scene.groundPrimitives, 0, false);
      hideImagery();
    } catch (e) { console.warn("Flat Earth sync", e); }
  }

  function setButtons(on) {
    var btn = document.getElementById("mode-flat");
    if (btn) { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on ? "true" : "false"); }
    if (on) ["mode-3d", "mode-25d", "mode-2d"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.classList.remove("on"); el.setAttribute("aria-pressed", "false"); }
    });
    var badge = document.getElementById("flat-earth-badge");
    if (badge) badge.hidden = !on;
    document.documentElement.classList.toggle("gs-flat-earth", on);
  }

  function enter() {
    var v = S.viewer, C = S.C;
    if (!v || S.active || S.busy) return Promise.resolve(false);
    S.busy = true;
    var scene = v.scene;
    S.saved.prevMode = scene.mode;
    return new Promise(function (resolve) {
      function go() {
        S.busy = false;
        S.active = true;
        S.stats = { hiddenPrimitives: 0, entityShapes: 0 };
        S.saved.baseColor = scene.globe.baseColor.clone();
        S.saved.groundAtmosphere = scene.globe.showGroundAtmosphere;
        scene.globe.baseColor = C.Color.fromCssColorString("#070b10");
        scene.globe.showGroundAtmosphere = false;
        hideImagery();
        addDiscLayers();
        walkCollections(scene.primitives, function (o) { if (o instanceof C.Polyline) refreshLine(o); else refreshPoint(o); }, 0);
        sync();
        frameWholeDisc(v.camera);
        S.timer = setInterval(sync, 700);
        setButtons(true);
        scene.requestRender();
        resolve(true);
      }
      if (scene.mode === C.SceneMode.SCENE2D) return go();
      var off = scene.morphComplete.addEventListener(function () { off(); go(); });
      scene.morphTo2D(0);
    });
  }

  function exit(opts) {
    var v = S.viewer, C = S.C;
    if (!v || !S.active) return;
    clearInterval(S.timer); S.timer = 0;
    S.active = false;
    restorePatched();
    restoreEntities();
    restoreHidden();
    removeDiscLayers();
    restoreImagery();
    v.scene.globe.baseColor = S.saved.baseColor || v.scene.globe.baseColor;
    v.scene.globe.showGroundAtmosphere = S.saved.groundAtmosphere;
    setButtons(false);
    if (!(opts && opts.keepView)) S.saved.setView.call(v.camera, { destination: C.Rectangle.fromDegrees(-180, -70, 180, 80) });
    v.scene.requestRender();
  }

  // ---------------------------------------------------------------- basemap hook
  // setBasemap(source):
  //   null / undefined         -> plain dark disc (default)
  //   { drawTile(ctx, b, level, size, canvas) } -> canvas drawing per 256px tile;
  //        b = {west, south, east, north} in ESRI:102016 meters, b.px(x, y) -> pixel,
  //        b.scale = pixels per meter. Return nothing, a canvas, or a Promise of one.
  //   { imageryProvider }      -> any Cesium ImageryProvider whose tiles are in
  //        flat-mode scene radians (GsaFlatProj.toScene / fromScene convert).
  //   optional: credit (string), maximumLevel (number).
  function setBasemap(source) {
    S.basemapSource = source || null;
    if (S.active) { removeDiscLayers(); addDiscLayers(); S.viewer.scene.requestRender(); }
  }
  function setGraticule(on) {
    S.graticule = !!on;
    if (S.active) { removeDiscLayers(); addDiscLayers(); }
  }

  // ---------------------------------------------------------------- UI
  function addButton() {
    var row = document.querySelector(".view-settings .mode-row");
    if (!row || document.getElementById("mode-flat")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "mode-flat"; btn.className = "chip";
    btn.setAttribute("aria-pressed", "false");
    btn.title = "Flat Earth: north-polar azimuthal equidistant map (test build)";
    btn.textContent = "FLAT";
    btn.addEventListener("click", function () { if (!S.active) enter(); });
    row.appendChild(btn);
    // Leave flat mode before the existing 3D / 2.5D / 2D handlers run.
    ["mode-3d", "mode-25d", "mode-2d"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", function () { if (S.active) exit({ keepView: id !== "mode-2d" }); }, true);
    });
    var badge = document.createElement("div");
    badge.id = "flat-earth-badge"; badge.hidden = true;
    badge.textContent = "FLAT EARTH \u00b7 TEST BUILD";
    document.body.appendChild(badge);
  }

  function attach(viewer) {
    S.flag = readFlag();
    if (!S.flag || !viewer || S.viewer || !window.Cesium || !P || !G) return false;
    S.viewer = viewer; S.C = window.Cesium;
    installHooks(S.C);
    installCameraHooks();
    viewer.scene.preRender.addEventListener(clampCamera);
    // Any other mode change (links, scripts) leaves flat mode cleanly.
    viewer.scene.morphStart.addEventListener(function () { if (S.active) exit({ keepView: true }); });
    addButton();
    return true;
  }

  window.GsaFlatEarth = {
    attach: attach, enter: enter, exit: exit,
    isActive: function () { return S.active; },
    flagOn: function () { return readFlag(); },
    setBasemap: setBasemap, setGraticule: setGraticule,
    pickLonLat: pickLonLat,
    viewCenter: function () { if (!S.active) return undefined; var p = S.viewer.camera.position; return P.sceneToLonLat(p.x / P.A, p.y / P.A); },
    stats: function () { return { active: S.active, patched: S.patched.size, entities: S.entities.size, hiddenPrimitives: S.hidden.length, hiddenImagery: S.imagery.length, entityShapes: S.stats.entityShapes }; },
    proj: P, geom: G
  };
})();
