/* Global Status: Flat Earth view mode, overlay and app integration (test build).
 *
 * Loaded only when the test flag is on (see the loader in index.html):
 *   ?flat=1 once (remembered in localStorage "gsFlatEarth"), ?flat=0 to clear it.
 * Normal visitors never download this file, the FLAT button never appears, and
 * the Viewer keeps Cesium's default projection.
 *
 * Source of truth for projection, camera and picking: flat-earth.js (FlatEarth),
 * built alongside the basemap. This file never projects inside Cesium itself:
 *   - viewerProjection() hands FlatEarth.installProjection(Cesium) to the Viewer.
 *     It is geographic in 3D / 2.5D / 2D and the ESRI:102016 disc only in "flat".
 *   - FLAT runs FlatEarth.frameDisc(viewer) (mode "flat", camera clamp, rim pick guard,
 *     heading lock, touch pinch on the disc). Leaving uses FlatEarth.setMode().
 * What this file adds on top (items A, B, D of the split):
 *   A. Entity shapes (polylines, polygons, ellipse rings from the simulators, rectangles)
 *      are redrawn for the disc: densified, split over the South Pole, South-Pole
 *      polygons as rim + hole, triangulated on the disc and subdivided so Cesium's
 *      per-vertex projection draws them exactly. Simulator math is untouched; only the
 *      output geometry is redrawn. Built synchronously on the main thread because the
 *      1.128 geometry workers would project plate carree.
 *   B. Points, pins, ships and labels are placed by Cesium through the projection at
 *      their true lon/lat. Heading icons get rotation + longitude (parallel-scale
 *      corrected) while flat, so they point along their track on the disc.
 *   C. Extra guards on top of FlatEarth's: scene.pick / drillPick outside the rim return
 *      nothing, computeViewRectangle reports true lon/lat bounds of the view.
 *   D. FLAT button next to 3D / 2.5D / 2D, badge, basemap hook (setBasemap), and the
 *      FlatEarthTiles basemap when it loads; a plain dark disc otherwise.
 * Anything that cannot be projected yet (raw Primitives, models, 3D tiles, corridors,
 * walls, cylinders, boxes, paths) is hidden while flat and restored after.
 *
 * Original code for this project.
 */
(function () {
  "use strict";
  var P = window.GsaFlatProj, G = window.GsaFlatGeom;
  var FLAG_KEY = "gsFlatEarth";
  var TICK_MS = 250;

  function readFlag() {
    try {
      var q = new URLSearchParams(location.search).get("flat");
      if (q === "1") { localStorage.setItem(FLAG_KEY, "1"); return true; }
      if (q === "0") { localStorage.removeItem(FLAG_KEY); return false; }
      return localStorage.getItem(FLAG_KEY) === "1";
    } catch (e) { return false; }
  }
  function FE() { return window.FlatEarth; }
  function FT() { return window.FlatEarthTiles; }

  var S = {
    viewer: null, C: null, active: false, busy: false, error: null,
    rot: new Set(), recs: new Map(), hidden: [], layer: null, disc: null,
    basemap: undefined, tiles: false, tilesError: null, timer: 0, saved: {},
    stats: { shapes: 0, fills: 0, lines: 0, hiddenPrimitives: 0 }
  };

  // ------------------------------------------------------------ Viewer projection
  function viewerProjection() {
    if (!readFlag() || !FE() || !window.Cesium) return undefined;
    try { return FE().installProjection(window.Cesium); }
    catch (e) { console.warn("Flat Earth projection not installed", e); S.error = String(e); return undefined; }
  }

  // ------------------------------------------------------------ B: heading icons
  // Cesium's Billboard properties cannot be redefined, so heading icons are fixed up
  // once per frame in preRender (after the entity visualizers have written their own
  // rotation). A rotation that differs from the one we applied is the layer's new
  // north-up value. Points and pins with no rotation are left alone.
  var ROT = new WeakMap();
  function isHeadingIcon(b, rot, axis) {
    var id = b.id;
    if (id && id.billboard && id.billboard.rotation !== undefined && id.billboard.rotation !== null) return true;
    return rot !== 0 || !S.C.Cartesian3.equals(axis, S.C.Cartesian3.ZERO);
  }
  function fixBillboard(b) {
    var C = S.C, st = ROT.get(b), rot = b.rotation, axis = b.alignedAxis;
    if (!st) {
      if (!isHeadingIcon(b, rot, axis)) return;
      st = { rot: rot, axis: C.Cartesian3.clone(axis), applied: NaN, pos: new C.Cartesian3(NaN, 0, 0) };
      ROT.set(b, st); S.rot.add(b);
    } else {
      if (rot !== st.applied) st.rot = rot;
      if (!C.Cartesian3.equals(axis, C.Cartesian3.ZERO)) st.axis = C.Cartesian3.clone(axis);
    }
    var pos = b.position;
    if (!pos) return;
    if (!C.Cartesian3.equals(pos, st.pos) || rot !== st.applied) {
      C.Cartesian3.clone(pos, st.pos);
      var c = C.Cartographic.fromCartesian(pos);
      if (!c) return;
      st.applied = P.flatRotation(st.rot, C.Math.toDegrees(c.longitude), C.Math.toDegrees(c.latitude));
    }
    if (b.rotation !== st.applied) b.rotation = st.applied;
    if (!C.Cartesian3.equals(b.alignedAxis, C.Cartesian3.ZERO)) b.alignedAxis = C.Cartesian3.ZERO;
  }
  // Pins, points and labels sit on the map plane; the basemap tile meshes are lifted a
  // metre above it, so markers draw without the depth test while flat (restored after).
  var DEPTH = new Map();
  function noDepth(o) {
    if (o.disableDepthTestDistance === Number.POSITIVE_INFINITY) return;
    if (!DEPTH.has(o)) DEPTH.set(o, o.disableDepthTestDistance);
    o.disableDepthTestDistance = Number.POSITIVE_INFINITY;
  }
  function walkMarkers(coll, depth) {
    var C = S.C;
    if (!coll || depth > 10 || coll.show === false || (coll.isDestroyed && coll.isDestroyed()) || coll === S.layer) return;
    var i;
    if (coll instanceof C.BillboardCollection) { for (i = 0; i < coll.length; i++) { var b = coll.get(i); fixBillboard(b); noDepth(b); } return; }
    if (coll instanceof C.PointPrimitiveCollection || coll instanceof C.LabelCollection) { for (i = 0; i < coll.length; i++) noDepth(coll.get(i)); return; }
    // Entity markers live in each data source's EntityCluster, not in a PrimitiveCollection.
    if (C.EntityCluster && coll instanceof C.EntityCluster) {
      walkMarkers(coll._billboardCollection, depth + 1); walkMarkers(coll._pointCollection, depth + 1); walkMarkers(coll._labelCollection, depth + 1);
      return;
    }
    if (coll instanceof C.PrimitiveCollection) for (var j = 0; j < coll.length; j++) walkMarkers(coll.get(j), depth + 1);
  }
  function restoreDepth() {
    DEPTH.forEach(function (v, o) { try { o.disableDepthTestDistance = v; } catch (e) { /* destroyed */ } });
    DEPTH.clear();
  }
  // Zoom-out limit: the whole disc plus a margin, on wide and tall screens alike.
  function clampZoom() {
    var cam = S.viewer.camera, f = cam.frustum, canvas = S.viewer.scene.canvas;
    if (!f || f.right === undefined) return;
    var aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    var maxW = 2.5 * P.RIM * Math.max(1, aspect), w = f.right - f.left;
    if (w > maxW) { var k = maxW / w; f.left *= k; f.right *= k; f.top *= k; f.bottom *= k; }
  }
  function onPreRender() {
    if (!S.active) return;
    try { clampZoom(); walkMarkers(S.viewer.scene.primitives, 0); } catch (e) { /* keep rendering */ }
  }
  function restoreRotations() {
    S.rot.forEach(function (b) {
      var st = ROT.get(b);
      try { if (st) { b.rotation = st.rot; b.alignedAxis = st.axis; } } catch (e) { /* destroyed by its layer */ }
      ROT.delete(b);
    });
    S.rot.clear();
  }

  // ------------------------------------------------------------ A: shapes on the disc
  var SHAPES = ["polyline", "polygon", "ellipse", "rectangle"];
  var HIDE = ["corridor", "wall", "cylinder", "box", "model", "path", "ellipsoid", "plane", "polylineVolume"];
  var LIFT = 8; // metres: above the basemap tile meshes (they lift 0.25-1 m in SCENE2D)

  function val(p, t) { return p && typeof p.getValue === "function" ? p.getValue(t) : p; }
  function colorOf(mat, t, fallback) {
    var C = S.C;
    if (!mat) return fallback;
    if (mat instanceof C.Color) return mat;
    var c = mat.color !== undefined ? val(mat.color, t) : undefined;
    if (c instanceof C.Color) return c;
    var v = val(mat, t);
    if (v instanceof C.Color) return v;
    if (v && v.color instanceof C.Color) return v.color;
    return fallback;
  }
  function lonLatOf(carts) {
    var C = S.C, out = [];
    for (var i = 0; i < (carts || []).length; i++) {
      var c = carts[i] && C.Cartographic.fromCartesian(carts[i]);
      if (c) out.push({ lon: C.Math.toDegrees(c.longitude), lat: C.Math.toDegrees(c.latitude) });
    }
    return out;
  }
  function cartsOf(points) {
    var C = S.C, lls = G.toLonLat(points), out = [];
    for (var i = 0; i < lls.length; i++) out.push(C.Cartesian3.fromDegrees(lls[i].lon, lls[i].lat, LIFT));
    return out;
  }

  // Disc polygon {outer, holes} (metres) -> one synchronous Primitive.
  function fillPrimitive(res, color, id) {
    var C = S.C;
    var rings = [res.outer].concat(res.holes || []), flat = [], holeIdx = [];
    rings.forEach(function (r, k) {
      if (k > 0) holeIdx.push(flat.length);
      r.forEach(function (p) { flat.push(p); });
    });
    if (res.outer.length < 3) return null;
    var tri = C.PolygonPipeline.triangulate(flat.map(function (p) { return new C.Cartesian2(p.x, p.y); }), holeIdx);
    if (!tri || !tri.length) return null;
    var xs = flat.map(function (p) { return p.x; }), ys = flat.map(function (p) { return p.y; });
    var diag = Math.hypot(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys));
    var sub = G.subdivideTriangles(flat, tri, Math.min(400000, Math.max(20000, diag / 16)), 60000);
    var values = new Float64Array(sub.points.length * 3);
    for (var i = 0; i < sub.points.length; i++) {
      var ll = P.inverse(sub.points[i].x, sub.points[i].y) || { lon: 0, lat: -90 };
      var lat = Math.max(ll.lat, -90 + 5.7e-5);
      var c = C.Cartesian3.fromDegrees(ll.lon, lat, LIFT);
      values[i * 3] = c.x; values[i * 3 + 1] = c.y; values[i * 3 + 2] = c.z;
    }
    var geometry = new C.Geometry({
      attributes: { position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: values }) },
      indices: C.IndexDatatype.createTypedArray(sub.points.length, sub.indices),
      primitiveType: C.PrimitiveType.TRIANGLES,
      boundingSphere: C.BoundingSphere.fromVertices(values)
    });
    var prim = new C.Primitive({
      geometryInstances: new C.GeometryInstance({ geometry: geometry, id: id, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(color) } }),
      // No depth test: shapes always draw over the basemap tile meshes (which carry their
      // own small lifts in SCENE2D), in the order the layers added them.
      appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: color.alpha < 1, closed: false, renderState: { depthTest: { enabled: false }, depthMask: false } }),
      asynchronous: false, compressVertices: false
    });
    prim.__gsFlatOwn = true;
    S.stats.fills++;
    return prim;
  }
  function addLine(group, points, color, width, id) {
    if (points.length < 2) return;
    var C = S.C;
    group.lines.add({ positions: cartsOf(points), width: width || 2, material: C.Material.fromType("Color", { color: color }), id: id });
    S.stats.lines++;
  }

  function newGroup() {
    var C = S.C, group = { fills: new C.PrimitiveCollection(), lines: new C.PolylineCollection() };
    group.fills.__gsFlatOwn = true; group.lines.__gsFlatOwn = true;
    S.layer.add(group.fills); S.layer.add(group.lines);
    return group;
  }
  function dropGroup(group) {
    if (!group) return;
    try { S.layer.remove(group.fills); S.layer.remove(group.lines); } catch (e) { /* already gone */ }
  }

  // Inputs that decide an entity's disc geometry at time t, as a short string.
  function signature(e, t) {
    var parts = [];
    function carts(a) { if (!a) return "-"; var s = a.length + ":"; var step = Math.max(1, Math.floor(a.length / 64)); for (var i = 0; i < a.length; i += step) s += a[i].x.toFixed(0) + "," + a[i].y.toFixed(0) + ";"; return s; }
    if (e.polyline) parts.push("L" + carts(val(e.polyline.positions, t)) + val(e.polyline.show, t));
    if (e.polygon) { var h = val(e.polygon.hierarchy, t); parts.push("P" + carts(h && (h.positions || h)) + ((h && h.holes) ? h.holes.length : 0) + val(e.polygon.show, t)); }
    if (e.ellipse) { var p = val(e.position, t); parts.push("E" + (p ? p.x.toFixed(0) + "," + p.y.toFixed(0) : "-") + "|" + val(e.ellipse.semiMajorAxis, t) + "|" + val(e.ellipse.semiMinorAxis, t) + "|" + val(e.ellipse.rotation, t) + val(e.ellipse.show, t)); }
    if (e.rectangle) { var r = val(e.rectangle.coordinates, t); parts.push("R" + (r ? [r.west, r.south, r.east, r.north].join(",") : "-") + val(e.rectangle.show, t)); }
    return parts.join("#");
  }

  function rectRing(r) {
    var D2 = 180 / Math.PI, w = r.west * D2, s = r.south * D2, e = r.east * D2, n = r.north * D2, out = [];
    if (e < w) e += 360;
    var nx = Math.max(2, Math.ceil((e - w) / 1)), ny = Math.max(2, Math.ceil((n - s) / 1));
    for (var i = 0; i < nx; i++) out.push({ lon: P.normLon(w + (e - w) * i / nx), lat: s });
    for (var j = 0; j < ny; j++) out.push({ lon: P.normLon(e), lat: s + (n - s) * j / ny });
    for (var k = 0; k < nx; k++) out.push({ lon: P.normLon(e - (e - w) * k / nx), lat: n });
    for (var m = 0; m < ny; m++) out.push({ lon: P.normLon(w), lat: n - (n - s) * m / ny });
    return out;
  }

  function buildShapes(e, t, group, original) {
    var C = S.C, def = C.Color.fromCssColorString("#9fd4e2");
    function shown(k) { var v = val(original[k], t); return v === undefined ? true : !!v; }
    function polyFill(res, g, k) {
      var fillOn = g.fill === undefined ? true : !!val(g.fill, t);
      if (fillOn) { var prim = fillPrimitive(res, colorOf(g.material, t, def.withAlpha(0.4)), e); if (prim) group.fills.add(prim); }
      if (val(g.outline, t)) {
        var oc = colorOf(g.outlineColor, t, C.Color.BLACK);
        if (!res.southPole) addLine(group, res.outer.concat([res.outer[0]]), oc, 1.5, e);
        (res.holes || []).forEach(function (h) { addLine(group, h.concat([h[0]]), oc, 1.5, e); });
      }
      void k;
    }
    if (e.polyline && shown("polyline")) {
      var lls = lonLatOf(val(e.polyline.positions, t));
      if (lls.length > 1) {
        var w = val(e.polyline.width, t) || 2, lc = colorOf(e.polyline.material, t, def);
        G.projectLine(lls, { tol: 1500 }).forEach(function (part) { addLine(group, part, lc, w, e); });
      }
    }
    if (e.polygon && shown("polygon")) {
      var h = val(e.polygon.hierarchy, t);
      var outer = lonLatOf(h && (h.positions || h));
      if (outer.length > 2) {
        var holes = ((h && h.holes) || []).map(function (x) { return lonLatOf(x.positions || x); }).filter(function (x) { return x.length > 2; });
        polyFill(G.projectPolygon(outer, holes, { tol: 1500 }), e.polygon, "polygon");
      }
    }
    if (e.ellipse && shown("ellipse")) {
      var c = lonLatOf([val(e.position, t)])[0], a = val(e.ellipse.semiMajorAxis, t), b = val(e.ellipse.semiMinorAxis, t);
      if (c && a > 0) {
        var res = G.projectCircle(c.lon, c.lat, a, { semiMinor: b > 0 ? b : a, rotation: C.Math.toDegrees(val(e.ellipse.rotation, t) || 0) });
        polyFill(res, e.ellipse, "ellipse");
      }
    }
    if (e.rectangle && shown("rectangle")) {
      var r = val(e.rectangle.coordinates, t);
      if (r) polyFill(G.projectPolygon(rectRing(r), [], { tol: 1500 }), e.rectangle, "rectangle");
    }
  }

  function syncEntity(e, dsShow, t, seen) {
    var hasShape = false, k;
    for (k = 0; k < SHAPES.length; k++) if (e[SHAPES[k]]) { hasShape = true; break; }
    var hasHidden = false;
    for (k = 0; k < HIDE.length; k++) if (e[HIDE[k]]) { hasHidden = true; break; }
    if (!hasShape && !hasHidden) return;
    seen.add(e);
    var rec = S.recs.get(e);
    if (!rec) { rec = { original: {}, group: null, sig: null }; S.recs.set(e, rec); }
    // Hide the stock graphics (their geometry is built for plate carree) once each.
    SHAPES.concat(HIDE).forEach(function (name) {
      var g = e[name];
      if (g && !(name in rec.original)) { rec.original[name] = g.show; g.show = false; }
    });
    if (!hasShape) return;
    var visible = dsShow && e.isShowing;
    var sig = visible ? signature(withOriginalShow(e, rec), t) : "hidden";
    if (sig === rec.sig) return;
    rec.sig = sig;
    dropGroup(rec.group); rec.group = null;
    if (!visible) return;
    rec.group = newGroup();
    try { buildShapes(e, t, rec.group, rec.original); S.stats.shapes++; }
    catch (err) { console.warn("Flat Earth shape", e.id, err); }
  }
  // signature() reads e.<shape>.show, which we set false; read the layer's own value.
  function withOriginalShow(e, rec) {
    var proxy = Object.create(e);
    SHAPES.forEach(function (name) {
      if (!e[name]) return;
      var g = Object.create(e[name]);
      Object.defineProperty(g, "show", { value: rec.original[name] });
      Object.defineProperty(proxy, name, { value: g });
    });
    Object.defineProperty(proxy, "position", { value: e.position });
    return proxy;
  }

  function restoreEntities() {
    S.recs.forEach(function (rec, e) {
      dropGroup(rec.group);
      Object.keys(rec.original).forEach(function (name) { try { if (e[name]) e[name].show = rec.original[name]; } catch (err) { /* removed */ } });
    });
    S.recs.clear();
  }

  // ------------------------------------------------------------ hide what cannot be projected
  function stalePrimitive(p) {
    var C = S.C;
    return p instanceof C.Primitive || (C.GroundPrimitive && p instanceof C.GroundPrimitive) ||
      (C.GroundPolylinePrimitive && p instanceof C.GroundPolylinePrimitive) ||
      (C.ClassificationPrimitive && p instanceof C.ClassificationPrimitive) ||
      (C.Model && p instanceof C.Model) || (C.Cesium3DTileset && p instanceof C.Cesium3DTileset);
  }
  function hideStale(coll, depth, entityTree) {
    var C = S.C, dsd = S.viewer.dataSourceDisplay;
    if (!coll || depth > 10) return;
    for (var i = 0; i < coll.length; i++) {
      var p = coll.get(i);
      if (!p || p.__gsFlatOwn || p === S.layer) continue;
      var inEntities = entityTree || p === dsd._primitives || p === dsd._groundPrimitives;
      if (p instanceof C.PrimitiveCollection) { hideStale(p, depth + 1, inEntities); continue; }
      if (inEntities || !stalePrimitive(p) || p.__gsFlatHidden || !p.show) continue;
      p.__gsFlatHidden = true; p.show = false; S.hidden.push(p); S.stats.hiddenPrimitives++;
    }
  }
  function restoreHidden() {
    S.hidden.forEach(function (p) { try { if (!(p.isDestroyed && p.isDestroyed())) p.show = true; } catch (e) { /* gone */ } p.__gsFlatHidden = false; });
    S.hidden = [];
  }

  // ------------------------------------------------------------ basemap
  function currentBasemapId() {
    var sel = document.getElementById("basemap"), id = sel && sel.value;
    var known = FT() && FT().BASEMAPS;
    return known && id && known[id] ? id : "streets";
  }
  function wantTiles() {
    try { return new URLSearchParams(location.search).get("flattiles") !== "0"; } catch (e) { return true; }
  }
  function startBasemap() {
    var v = S.viewer;
    if (FT() && wantTiles() && !S.tilesError) {
      try {
        var source = S.basemap !== undefined && S.basemap !== null ? S.basemap : currentBasemapId();
        if (!S.tiles) { FT().attach(v, source); S.tiles = true; } else FT().setBasemap(v, source);
        return;
      } catch (e) { S.tilesError = String(e && e.message || e); console.warn("Flat Earth basemap tiles failed; using the plain disc", e); }
    }
    if (!S.disc) {
      var res = { outer: G.rimRing(720), holes: [] };
      var prim = fillPrimitive(res, S.C.Color.fromCssColorString("#0f1b25"), undefined);
      S.disc = prim;
      if (prim) { S.layer.add(prim); S.layer.lowerToBottom(prim); }
    }
  }
  function stopBasemap() {
    if (S.disc) { try { S.layer.remove(S.disc); } catch (e) { /* gone */ } S.disc = null; }
    // FlatEarthTiles keeps its session; it shows nothing outside flat mode.
  }
  // Hook for the basemap tile disc. source: a FlatEarthTiles basemap id ("streets",
  // "satellite", "night", ...), an XYZ {z}/{x}/{y} template, a Web Mercator Cesium
  // ImageryProvider, or { id, url, provider, maximumLevel, credit }. null = the app's
  // current MAP choice. Takes effect now when flat, else on the next FLAT.
  function setBasemap(source) {
    S.basemap = source;
    if (S.active) { stopBasemap(); startBasemap(); S.viewer.scene.requestRender(); }
  }

  // ------------------------------------------------------------ C: extra guards
  function installGuards() {
    var v = S.viewer, scene = v.scene, cam = v.camera, C = S.C;
    S.saved.pick = scene.pick; S.saved.drillPick = scene.drillPick; S.saved.cvr = cam.computeViewRectangle;
    function off(win) { return S.active && !lonLatAt(win); }
    scene.pick = function (win) { return off(win) ? undefined : S.saved.pick.apply(this, arguments); };
    scene.drillPick = function (win) { return off(win) ? [] : S.saved.drillPick.apply(this, arguments); };
    cam.computeViewRectangle = function () {
      if (!S.active) return S.saved.cvr.apply(this, arguments);
      var w = scene.canvas.clientWidth, h = scene.canvas.clientHeight, lats = [], lons = [];
      for (var i = 0; i <= 6; i++) for (var j = 0; j <= 6; j++) {
        var ll = lonLatAt(new C.Cartesian2(w * i / 6, h * j / 6));
        if (ll) { lats.push(ll.lat); lons.push(ll.lon); }
      }
      if (!lats.length) return undefined;
      var south = Math.min.apply(null, lats), north = Math.max.apply(null, lats), west = Math.min.apply(null, lons), east = Math.max.apply(null, lons);
      var toWin = C.SceneTransforms.worldToWindowCoordinates || C.SceneTransforms.wgs84ToWindowCoordinates;
      var pole = toWin(scene, C.Cartesian3.fromDegrees(0, 90));
      if (pole && pole.x >= 0 && pole.y >= 0 && pole.x <= w && pole.y <= h) { north = 90; west = -180; east = 180; }
      else if (east - west > 180) { west = -180; east = 180; }
      return C.Rectangle.fromDegrees(west, Math.max(-90, south), east, Math.min(90, north));
    };
  }
  // True {lon, lat} degrees under a window position, undefined off the disc.
  function lonLatAt(win) {
    if (!S.active || !FE()) return undefined;
    var c = FE().screenToCartographic(S.viewer, win);
    return c ? { lon: c.longitude * 180 / Math.PI, lat: c.latitude * 180 / Math.PI } : undefined;
  }

  // ------------------------------------------------------------ enter / exit
  function eachEntity(fn) {
    var v = S.viewer, t = v.clock.currentTime, seen = new Set();
    v.entities.values.forEach(function (e) { fn(e, true, t, seen); });
    for (var i = 0; i < v.dataSources.length; i++) {
      var ds = v.dataSources.get(i);
      ds.entities.values.forEach(function (e) { fn(e, ds.show !== false, t, seen); });
    }
    return seen;
  }
  function tick() {
    if (!S.active) return;
    try {
      var seen = eachEntity(syncEntity);
      S.recs.forEach(function (rec, e) { if (!seen.has(e)) { dropGroup(rec.group); S.recs.delete(e); } });
      hideStale(S.viewer.scene.primitives, 0, false);
      hideStale(S.viewer.scene.groundPrimitives, 0, false);
      S.viewer.scene.requestRender();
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
    if (!v || S.active || S.busy || !FE()) return false;
    var scene = v.scene, proj = scene.mapProjection;
    if (!proj || proj.isFlatEarthProjection !== true) { console.warn("Flat Earth: Viewer was built without the FlatEarth projection"); return false; }
    if (scene.mode === C.SceneMode.MORPHING) return false;
    S.busy = true;
    try {
      // Hand the camera back from the welcome intro orbit, as the other mode buttons do.
      var W = window.GsaWelcome;
      try { if (W && W.releaseCamera) W.releaseCamera(); else if (W && W.stopSpin) W.stopSpin(); } catch (e) { /* intro not running */ }
      // From 2D, pass through 3D first so every collection reprojects on the next frame.
      if (scene.mode === C.SceneMode.SCENE2D) scene.morphTo3D(0);
      FE().frameDisc(v);
      S.active = true;
      S.stats = { shapes: 0, fills: 0, lines: 0, hiddenPrimitives: 0 };
      S.saved.globeShow = scene.globe.show;
      scene.globe.show = false; // the stock globe tiles are plate carree; the disc replaces them
      S.layer = scene.primitives.add(new C.PrimitiveCollection());
      S.layer.__gsFlatOwn = true;
      startBasemap();
      try { FE().setGraticuleVisible(v, true); FE().setIceWallVisible(v, true); } catch (e) { /* optional chrome */ }
      tick();
      S.timer = setInterval(tick, TICK_MS);
      setButtons(true);
      scene.requestRender();
    } catch (e) {
      console.warn("Flat Earth enter failed", e); S.error = String(e && e.message || e);
    } finally { S.busy = false; }
    return S.active;
  }

  // target: "3d", "2.5d" or "2d". 2D goes through an instant Columbus View so the
  // existing 2D button then runs exactly as it does today.
  function exit(target) {
    var v = S.viewer;
    if (!v || !S.active) return;
    S.busy = true;
    clearInterval(S.timer); S.timer = 0;
    S.active = false;
    try {
      restoreRotations();
      restoreDepth();
      restoreEntities();
      restoreHidden();
      stopBasemap();
      if (S.layer) { v.scene.primitives.remove(S.layer); S.layer = null; }
      v.scene.globe.show = S.saved.globeShow !== false;
      FE().setMode(v, target === "3d" ? "3d" : "2.5d");
    } catch (e) { console.warn("Flat Earth exit", e); }
    finally { S.busy = false; }
    setButtons(false);
    v.scene.requestRender();
  }

  // ------------------------------------------------------------ D: UI
  function addButton() {
    var row = document.querySelector(".view-settings .mode-row") || document.querySelector(".mode-row");
    if (!row || document.getElementById("mode-flat")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "mode-flat"; btn.className = "chip";
    btn.setAttribute("aria-pressed", "false");
    btn.title = "Flat Earth: north-polar azimuthal equidistant map (test build)";
    btn.textContent = "FLAT";
    btn.addEventListener("click", function () { if (!S.active) enter(); });
    row.appendChild(btn);
    // Leave flat mode before the existing 3D / 2.5D / 2D handlers run (capture phase).
    [["mode-3d", "3d"], ["mode-25d", "2.5d"], ["mode-2d", "2d"]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.addEventListener("click", function () { if (S.active) exit(pair[1]); }, true);
    });
    var badge = document.createElement("div");
    badge.id = "flat-earth-badge"; badge.hidden = true;
    badge.textContent = "FLAT EARTH \u00b7 TEST BUILD";
    document.body.appendChild(badge);
    var sel = document.getElementById("basemap");
    if (sel) sel.addEventListener("change", function () { if (S.active && S.tiles && (S.basemap === undefined || S.basemap === null)) startBasemap(); });
  }

  function attach(viewer) {
    if (!readFlag() || !viewer || S.viewer) return false;
    try {
      S.viewer = viewer; S.C = window.Cesium;
      installGuards();
      viewer.scene.preRender.addEventListener(onPreRender);
      viewer.scene.morphStart.addEventListener(function () { if (S.active && !S.busy) exit("3d"); });
      addButton();
      return true;
    } catch (e) { console.warn("Flat Earth attach failed", e); S.error = String(e && e.message || e); return false; }
  }

  window.GsaFlatEarth = {
    attach: attach, viewerProjection: viewerProjection, enter: enter, exit: exit,
    isActive: function () { return S.active; },
    flagOn: readFlag, setBasemap: setBasemap, lonLatAt: lonLatAt,
    viewer: function () { return S.viewer; },
    stats: function () {
      return { active: S.active, error: S.error, tiles: S.tiles, tilesError: S.tilesError, shapesTracked: S.recs.size,
        hiddenPrimitives: S.hidden.length, headingIcons: S.rot.size, built: Object.assign({}, S.stats) };
    },
    proj: P, geom: G
  };
})();
