/* Global Status: Flat Earth view mode, overlay and app integration.
 *
 * Lazy: flat-earth-boot.js (always loaded, small) adds the FLAT button and loads this
 * file, flat-earth.js, flat-earth-tiles.js, flat-earth-proj.js and flat-earth-geom.js only
 * when FLAT is pressed. ?flat=0 is the kill switch (no button, nothing loads).
 *
 * Source of truth for projection, camera and picking: flat-earth.js (FlatEarth), built
 * alongside the basemap. The Viewer was built with the boot file's plain
 * GeographicProjection; adopt() upgrades that same instance to FlatEarth's projection
 * class (geographic in 3D / 2.5D / 2D, the spherical polar disc only in "flat"), because
 * Cesium 1.128 keeps the constructor's projection for the life of the scene.
 *
 * What this file adds on top of FlatEarth:
 *   A. Entity shapes (polylines, polygons, ellipses, rectangles, corridors, walls,
 *      polyline volumes) redrawn for the disc: great-circle densified, split over the
 *      South Pole, South-Pole polygons as rim + hole, triangulated on the disc and
 *      subdivided so Cesium's per-vertex projection draws them exactly. Dashed, glowing,
 *      arrow and outline line materials are kept. 3D models, boxes, cylinders and
 *      ellipsoids become a flat dot. Simulator math is untouched; only output geometry
 *      is redrawn, synchronously, because the 1.128 geometry workers project plate carree.
 *   A2. Raw Primitives (power lines, ALPR camera cones, ...) are captured when they are
 *      added and mirrored on the disc; the plate-carree originals are paused while flat.
 *      Other layers' PolylineCollections are densified along great circles while flat.
 *   B. Points, pins, ships and labels are placed by Cesium through the projection at their
 *      true lon/lat. Heading icons get rotation + longitude (parallel-scale corrected).
 *   C. Extra guards: scene.pick / drillPick outside the rim return nothing, and
 *      computeViewRectangle reports true lon/lat bounds of the view.
 *   D. FLAT button (from the boot file), badge, basemap hook (setBasemap), FlatEarthTiles
 *      basemap (plain dark disc if it fails), DAY / NIGHT night shade on the disc.
 * Still hidden while flat: entity path trails, 3D tiles, and any raw primitive that was
 * built before FLAT loaded and cannot be rebuilt (see stats().hiddenPrimitives).
 *
 * Original code for this project.
 */
(function () {
  "use strict";
  var P = window.GsaFlatProj, G = window.GsaFlatGeom;
  var TICK_MS = 250;
  var OVERVIEW_URL = "/assets/flat-earth/blue-marble-2048.webp?v=20261214fe2";

  function FE() { return window.FlatEarth; }
  function FT() { return window.FlatEarthTiles; }

  var S = {
    viewer: null, C: null, opts: {}, active: false, busy: false, error: null,
    rot: new Set(), recs: new Map(), hidden: new Map(), layer: null, disc: null, night: null, nightKey: "",
    basemap: undefined, tiles: false, tilesError: null, timer: 0, saved: {},
    dense: new Map(),
    stats: { shapes: 0, fills: 0, lines: 0, dots: 0, mirrored: 0, hiddenPrimitives: 0, densified: 0, night: false }
  };

  // ------------------------------------------------------------ projection
  // Upgrade the Viewer's own GeographicProjection instance to FlatEarthProjection.
  function adopt(viewer, host) {
    var C = window.Cesium, proj = viewer.scene.mapProjection;
    if (!proj) throw new Error("no map projection");
    if (proj.isFlatEarthProjection === true) return proj;
    if (host && proj !== host) throw new Error("the Viewer was not built with the Flat Earth host projection");
    if (Object.getPrototypeOf(proj) !== C.GeographicProjection.prototype) throw new Error("the map projection is not geographic");
    FE().installProjection(C);
    var Proj = FE().Projection;
    Object.setPrototypeOf(proj, Proj.prototype);
    proj._flat = false; proj._mode = "3d";
    FE().projection = proj;
    return proj;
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
  function discHeading() { var h = S.viewer && S.viewer.camera._gsDiscHeading; return typeof h === "number" && isFinite(h) ? h : 0; }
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
    var hd = discHeading();
    if (!C.Cartesian3.equals(pos, st.pos) || rot !== st.applied || st.hd !== hd) {
      C.Cartesian3.clone(pos, st.pos);
      var c = C.Cartographic.fromCartesian(pos);
      if (!c) return;
      st.hd = hd;
      // The disc turned by hd (camera up rotated counter-clockwise) turns the map clockwise on screen.
      st.applied = P.flatRotation(st.rot, C.Math.toDegrees(c.longitude), C.Math.toDegrees(c.latitude)) - hd;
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
    if (coll instanceof C.BillboardCollection) { for (i = 0; i < coll.length; i++) { var b = coll.get(i); fixBillboard(b); noDepth(b); noClamp(b); zoomScale(b, false); } return; }
    if (coll instanceof C.PointPrimitiveCollection) { for (i = 0; i < coll.length; i++) { var q = coll.get(i); noDepth(q); noClamp(q); zoomScale(q, true); } return; }
    if (coll instanceof C.LabelCollection) { for (i = 0; i < coll.length; i++) { var l = coll.get(i); noDepth(l); noClamp(l); } return; }
    // Entity markers live in each data source's EntityCluster, not in a PrimitiveCollection.
    if (C.EntityCluster && coll instanceof C.EntityCluster) {
      walkMarkers(coll._billboardCollection, depth + 1); walkMarkers(coll._pointCollection, depth + 1); walkMarkers(coll._labelCollection, depth + 1);
      return;
    }
    if (coll instanceof C.PrimitiveCollection) for (var j = 0; j < coll.length; j++) walkMarkers(coll.get(j), depth + 1);
  }
  // Pin size by zoom (Will, Dec 16 2026): every pin, billboard and point marker on the flat
  // earth disc keeps its normal size at the whole-disc view and grows steadily as you zoom in,
  // never shrinks, up to 2.6x close in. The flat view is Cesium 2D, so the zoom is read from
  // the view width (frustum right - left) against the whole-disc width (fullWidth), not from
  // camera height. Each marker's own size is kept as its base; on exit the base is restored.
  // zoom = whole-disc width / view width: 1 at the whole disc, larger closer in.
  var ZOOM_STOPS = [[1, 1], [4, 1.2], [16, 1.45], [64, 1.7], [256, 1.95], [1024, 2.2], [4096, 2.45], [16384, 2.6]];
  var ZS = new Map();
  var zoomFactorApplied = 1;
  function zoomFactor() {
    var f = S.viewer.camera.frustum;
    if (!f || f.right === undefined) return 1;
    var w = f.right - f.left;
    if (!(w > 0)) return 1;
    var z = fullWidth() / w, T = ZOOM_STOPS;
    if (!(z > T[0][0])) return T[0][1];
    for (var i = 1; i < T.length; i++) {
      if (z <= T[i][0]) {
        var t = (Math.log(z) - Math.log(T[i - 1][0])) / (Math.log(T[i][0]) - Math.log(T[i - 1][0]));
        return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t;
      }
    }
    return T[T.length - 1][1];
  }
  function zoomScale(o, isPoint) {
    var k = zoomFactorApplied, st = ZS.get(o), cur;
    if (isPoint) {
      cur = o.pixelSize;
      if (!st) { st = { base: cur, applied: NaN, ow: o.outlineWidth }; ZS.set(o, st); }
      else if (cur !== st.applied) st.base = cur;
      if (typeof st.base !== "number" || !(st.base > 0)) return;
      st.applied = st.base * k;
      if (cur !== st.applied) o.pixelSize = st.applied;
      if (typeof st.ow === "number" && st.ow > 0) { var ow = st.ow * Math.sqrt(k); if (o.outlineWidth !== ow) o.outlineWidth = ow; }
    } else {
      cur = o.scale;
      if (!st) { st = { base: typeof cur === "number" ? cur : 1, applied: NaN }; ZS.set(o, st); }
      else if (cur !== st.applied) st.base = cur;
      st.applied = st.base * k;
      if (cur !== st.applied) o.scale = st.applied;
    }
  }
  function restoreZoomScale() {
    ZS.forEach(function (st, o) {
      try {
        if ("ow" in st) { if (o.pixelSize === st.applied) o.pixelSize = st.base; o.outlineWidth = st.ow; }
        else if (o.scale === st.applied) o.scale = st.base;
      } catch (e) { /* destroyed */ }
    });
    ZS.clear();
  }

  function restoreDepth() {
    DEPTH.forEach(function (v, o) { try { o.disableDepthTestDistance = v; } catch (e) { /* destroyed */ } });
    DEPTH.clear();
    HREF.forEach(function (v, o) { try { o.heightReference = v; } catch (e) { /* destroyed */ } });
    HREF.clear();
  }
  // Markers clamped to the ground (heightReference CLAMP_TO_GROUND / RELATIVE_TO_GROUND)
  // take their place from the hidden plate-carree globe tiles, not the disc, so a pin
  // lands far from its spot (the visitor's own location pin sat in the ocean). While
  // flat every marker sits on the map plane: heightReference NONE, restored on exit.
  var HREF = new Map();
  function noClamp(o) {
    var C = S.C, hr = o.heightReference;
    if (hr === undefined || hr === null) return;
    if (C.Property && typeof hr.getValue === "function") {
      var val = hr.getValue(S.viewer.clock.currentTime);
      if (val === undefined || val === C.HeightReference.NONE) return;
    } else if (hr === C.HeightReference.NONE) return;
    if (!HREF.has(o)) HREF.set(o, hr);
    o.heightReference = C.HeightReference.NONE;
  }
  function unclampEntity(e) {
    if (e.billboard) noClamp(e.billboard);
    if (e.label) noClamp(e.label);
    if (e.point) noClamp(e.point);
    if (e.model) noClamp(e.model);
  }
  // Zoom-out limit: the whole disc plus a margin, on wide and tall screens alike.
  function clampZoom() {
    var cam = S.viewer.camera, f = cam.frustum, canvas = S.viewer.scene.canvas;
    if (!f || f.right === undefined) return;
    var aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    var maxW = 2.5 * P.RIM * Math.max(1, aspect), w = f.right - f.left;
    if (w > maxW) { var k = maxW / w; f.left *= k; f.right *= k; f.top *= k; f.bottom *= k; }
    // In 2D the wheel and pinch zoom stop at maximumZoomDistance, measured as the larger
    // frustum side. cesium.js sets it for the 3D globe (about 18,000 km), which held the
    // disc far inside the whole-disc view after any zoom in. While flat it is the
    // whole-disc limit above (restored on exit).
    var ctl = S.viewer.scene.screenSpaceCameraController, lim = Math.max(maxW, maxW / Math.max(aspect, 1e-3));
    if (Math.abs(ctl.maximumZoomDistance - lim) > 1) ctl.maximumZoomDistance = lim;
    if (ctl.minimumZoomDistance < 50) ctl.minimumZoomDistance = 50;
    // Desktop wheel zoom-out (Will, Dec 16 2026). Cesium's 2D zoom also caps the view width at
    // camera._maxCoord.x (the disc radius) times camera.maximumZoomFactor (1.5), so the widest
    // wheel view was 3 disc radii across. On a landscape screen that is shorter than the disc,
    // so the rim was cut off top and bottom (worse on a widescreen) and the wheel could never
    // get back to the whole disc the page opens on. Raise the factor so the wheel stops at the
    // same whole-disc view as the zoom slider OUT end (fullWidth). Phones are left as they were
    // (portrait screens use the height cap, and touch screens keep the stock factor).
    var base = typeof S.zoomFactor0 === "number" ? S.zoomFactor0 : 1.5, want = base;
    if (aspect > 1 && !coarsePointer() && cam._maxCoord && cam._maxCoord.x > 0) {
      want = Math.max(base, fullWidth() / 2 / cam._maxCoord.x);
    }
    if (cam.maximumZoomFactor !== want) cam.maximumZoomFactor = want;
  }
  function coarsePointer() {
    try { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); } catch (e) { return false; }
  }
  // Entering FLAT from 2D passes through 3D in the same frame (morphTo3D(0), then the
  // instant 2D morph), so billboard and point collections never see a mode change and
  // keep the vertex positions they projected for the plate-carree 2D map: pins drew in
  // the wrong place on the disc although their labels were right. On the first frame
  // after enter, mark every billboard, point and label collection (shown or not) as stale so Cesium
  // re-projects it through the disc projection.
  function remodeMarkers(coll, depth) {
    var C = S.C;
    if (!coll || depth > 10 || (coll.isDestroyed && coll.isDestroyed())) return;
    var stale = C.SceneMode.MORPHING;
    if (coll instanceof C.BillboardCollection || coll instanceof C.PointPrimitiveCollection) { coll._mode = stale; return; }
    // Labels draw through two inner billboard collections (glyphs and background box).
    if (coll instanceof C.LabelCollection) {
      if (coll._glyphBillboardCollection) coll._glyphBillboardCollection._mode = stale;
      if (coll._backgroundBillboardCollection) coll._backgroundBillboardCollection._mode = stale;
      return;
    }
    if (C.EntityCluster && coll instanceof C.EntityCluster) {
      remodeMarkers(coll._billboardCollection, depth + 1); remodeMarkers(coll._pointCollection, depth + 1); remodeMarkers(coll._labelCollection, depth + 1);
      return;
    }
    if (coll instanceof C.PrimitiveCollection || coll._primitives) for (var i = 0; i < coll.length; i++) remodeMarkers(coll.get(i), depth + 1);
  }
  function remodeAll() {
    var v = S.viewer;
    remodeMarkers(v.scene.primitives, 0);
    remodeMarkers(v.dataSourceDisplay.defaultDataSource.clustering, 0);
    for (var i = 0; i < v.dataSources.length; i++) remodeMarkers(v.dataSources.get(i).clustering, 0);
  }
  function onPreRender() {
    if (!S.active) return;
    if (S.remode > 0) { S.remode--; try { remodeAll(); } catch (e) { /* keep rendering */ } }
    try { clampZoom(); zoomFactorApplied = zoomFactor(); walkMarkers(S.viewer.scene.primitives, 0); syncControls(); } catch (e) { /* keep rendering */ }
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
  var SHAPES = ["polyline", "polygon", "ellipse", "rectangle", "corridor", "wall", "polylineVolume"];
  var DOTS = ["model", "box", "cylinder", "ellipsoid", "plane"];
  var HIDE = ["path"];
  var LIFT = 8; // metres: above the basemap tile meshes (they lift 0.25-1 m in SCENE2D)
  var LINE_TYPES = { Color: 1, PolylineDash: 1, PolylineGlow: 1, PolylineArrow: 1, PolylineOutline: 1 };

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
  // Line material for the disc: dashed, glow, arrow and outline lines keep their look.
  function lineMaterial(mat, t, fallback) {
    var C = S.C;
    try {
      if (mat && typeof mat.getType === "function") {
        var type = mat.getType(t);
        if (LINE_TYPES[type] && type !== "Color") {
          var u = mat.getValue(t, {}) || {};
          var clean = {};
          Object.keys(u).forEach(function (k) { if (u[k] !== undefined) clean[k] = u[k]; });
          return C.Material.fromType(type, clean);
        }
      }
      if (mat instanceof C.Material) return mat;
    } catch (e) { /* fall back to a solid colour */ }
    return C.Material.fromType("Color", { color: colorOf(mat, t, fallback) });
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

  // Disc polygon {outer, holes} (metres) -> one GeometryInstance on true positions.
  function fillInstance(res, color, id) {
    var C = S.C;
    if (!res || !res.outer || res.outer.length < 3) return null;
    var rings = [res.outer].concat(res.holes || []), flat = [], holeIdx = [];
    rings.forEach(function (r, k) {
      if (k > 0) holeIdx.push(flat.length);
      r.forEach(function (p) { flat.push(p); });
    });
    var tri = C.PolygonPipeline.triangulate(flat.map(function (p) { return new C.Cartesian2(p.x, p.y); }), holeIdx);
    if (!tri || !tri.length) return null;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    flat.forEach(function (p) { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; });
    var diag = Math.hypot(maxX - minX, maxY - minY);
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
    S.stats.fills++;
    return new C.GeometryInstance({ geometry: geometry, id: id, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(color) } });
  }
  // All fills of a group in one synchronous Primitive. No depth test: shapes always draw
  // over the basemap tile meshes, in the order the layers added them.
  function flushFills(group) {
    var C = S.C;
    if (!group.pending.length) return;
    var prim = new C.Primitive({
      geometryInstances: group.pending.map(function (x) { return x.inst; }),
      appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: true, closed: false, renderState: { depthTest: { enabled: false }, depthMask: false } }),
      asynchronous: false, compressVertices: false
    });
    prim.__gsFlatOwn = true;
    group.fills.add(prim);
    group.pending = [];
  }
  function addFill(group, res, color, id) {
    var inst = fillInstance(res, color, id);
    if (inst) group.pending.push({ inst: inst, alpha: color.alpha });
  }
  function addLine(group, points, material, width, id) {
    if (points.length < 2) return;
    // Translucent pass: opaque lines would lose the depth tie with the basemap tile meshes.
    material.translucent = true;
    group.lines.add({ positions: cartsOf(points), width: width || 2, material: material, id: id });
    S.stats.lines++;
  }
  function addLonLatLine(group, lls, material, width, id) {
    if (lls.length < 2) return;
    G.projectLine(lls, { tol: 1500 }).forEach(function (part) { addLine(group, part, material, width, id); });
  }
  function addDot(group, ll, color, id) {
    var C = S.C;
    if (!ll) return;
    if (!group.points) { group.points = new C.PointPrimitiveCollection(); group.points.__gsFlatOwn = true; group.root.add(group.points); }
    group.points.add({ position: C.Cartesian3.fromDegrees(ll.lon, Math.max(ll.lat, -90 + 5.7e-5), LIFT), pixelSize: 9, color: color,
      outlineColor: C.Color.fromCssColorString("#0f172a"), outlineWidth: 1.5, disableDepthTestDistance: Number.POSITIVE_INFINITY, id: id });
    S.stats.dots++;
  }

  function newGroup(parent) {
    var C = S.C, group = { root: new C.PrimitiveCollection(), fills: new C.PrimitiveCollection(), lines: new C.PolylineCollection(), points: null, pending: [] };
    group.root.__gsFlatOwn = true; group.fills.__gsFlatOwn = true; group.lines.__gsFlatOwn = true;
    group.root.add(group.fills); group.root.add(group.lines);
    (parent || S.layer).add(group.root);
    return group;
  }
  function dropGroup(group) {
    if (!group) return;
    try { S.layer.remove(group.root); } catch (e) { /* already gone */ }
  }

  // Inputs that decide an entity's disc geometry at time t, as a short string.
  function signature(e, t, rec) {
    var parts = [];
    function carts(a) { if (!a) return "-"; var s = a.length + ":"; var step = Math.max(1, Math.floor(a.length / 64)); for (var i = 0; i < a.length; i += step) s += a[i].x.toFixed(0) + "," + a[i].y.toFixed(0) + ";"; if (a.length) s += a[a.length - 1].x.toFixed(0); return s; }
    function show(name) { return name in rec.original ? val(rec.original[name], t) : undefined; }
    function pos() { var p = val(e.position, t); return p ? p.x.toFixed(0) + "," + p.y.toFixed(0) + "," + p.z.toFixed(0) : "-"; }
    function mat(m) { var c = colorOf(m, t, null); return (m && typeof m.getType === "function" ? m.getType(t) : "") + (c ? c.toCssHexString() : ""); }
    if (e.polyline) parts.push("L" + carts(val(e.polyline.positions, t)) + show("polyline") + val(e.polyline.width, t) + mat(e.polyline.material));
    if (e.polygon) { var h = val(e.polygon.hierarchy, t); parts.push("P" + carts(h && (h.positions || h)) + ((h && h.holes) ? h.holes.length : 0) + show("polygon") + mat(e.polygon.material) + val(e.polygon.outline, t)); }
    if (e.ellipse) parts.push("E" + pos() + "|" + val(e.ellipse.semiMajorAxis, t) + "|" + val(e.ellipse.semiMinorAxis, t) + "|" + val(e.ellipse.rotation, t) + show("ellipse") + mat(e.ellipse.material) + val(e.ellipse.outline, t));
    if (e.rectangle) { var r = val(e.rectangle.coordinates, t); parts.push("R" + (r ? [r.west, r.south, r.east, r.north].join(",") : "-") + show("rectangle") + mat(e.rectangle.material)); }
    if (e.corridor) parts.push("C" + carts(val(e.corridor.positions, t)) + show("corridor") + mat(e.corridor.material));
    if (e.wall) parts.push("W" + carts(val(e.wall.positions, t)) + show("wall") + mat(e.wall.material));
    if (e.polylineVolume) parts.push("V" + carts(val(e.polylineVolume.positions, t)) + show("polylineVolume") + mat(e.polylineVolume.material));
    DOTS.forEach(function (k) { if (e[k]) parts.push(k + pos() + show(k)); });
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
    function polyFill(res, g) {
      var fillOn = g.fill === undefined ? true : !!val(g.fill, t);
      if (fillOn) addFill(group, res, colorOf(g.material, t, def.withAlpha(0.4)), e);
      if (val(g.outline, t)) {
        var om = C.Material.fromType("Color", { color: colorOf(g.outlineColor, t, C.Color.BLACK) });
        if (!res.southPole) addLine(group, res.outer.concat([res.outer[0]]), om, 1.5, e);
        (res.holes || []).forEach(function (h) { addLine(group, h.concat([h[0]]), om, 1.5, e); });
      }
    }
    if (e.polyline && shown("polyline")) {
      var lls = lonLatOf(val(e.polyline.positions, t));
      if (lls.length > 1) addLonLatLine(group, lls, lineMaterial(e.polyline.material, t, def), val(e.polyline.width, t) || 2, e);
    }
    if (e.polygon && shown("polygon")) {
      var h = val(e.polygon.hierarchy, t);
      var outer = lonLatOf(h && (h.positions || h));
      if (outer.length > 2) {
        var holes = ((h && h.holes) || []).map(function (x) { return lonLatOf(x.positions || x); }).filter(function (x) { return x.length > 2; });
        polyFill(G.projectPolygon(outer, holes, { tol: 1500 }), e.polygon);
      }
    }
    if (e.ellipse && shown("ellipse")) {
      var c = lonLatOf([val(e.position, t)])[0], a = val(e.ellipse.semiMajorAxis, t), b = val(e.ellipse.semiMinorAxis, t);
      if (c && a > 0) polyFill(G.projectCircle(c.lon, c.lat, a, { semiMinor: b > 0 ? b : a, rotation: C.Math.toDegrees(val(e.ellipse.rotation, t) || 0) }), e.ellipse);
    }
    if (e.rectangle && shown("rectangle")) {
      var r = val(e.rectangle.coordinates, t);
      if (r) polyFill(G.projectPolygon(rectRing(r), [], { tol: 1500 }), e.rectangle);
    }
    // Corridors, walls and polyline volumes: their centre line, in their colour.
    ["corridor", "wall", "polylineVolume"].forEach(function (k) {
      if (!e[k] || !shown(k)) return;
      var pl = lonLatOf(val(e[k].positions, t));
      var w = k === "corridor" ? 4 : 3;
      if (pl.length > 1) addLonLatLine(group, pl, C.Material.fromType("Color", { color: colorOf(e[k].material, t, def).withAlpha(Math.max(0.6, colorOf(e[k].material, t, def).alpha)) }), w, e);
    });
    // 3D models and solids: a flat dot at the entity's position.
    var dotDone = false;
    DOTS.forEach(function (k) {
      if (dotDone || !e[k] || !shown(k)) return;
      var ll = lonLatOf([val(e.position, t)])[0];
      var col = k === "model" ? (val(e.model.color, t) || def) : colorOf(e[k].material, t, def);
      addDot(group, ll, col.withAlpha(1), e); dotDone = true;
    });
    flushFills(group);
  }

  function syncEntity(e, dsShow, t, seen) {
    var hasShape = false, k, all = SHAPES.concat(DOTS);
    for (k = 0; k < all.length; k++) if (e[all[k]]) { hasShape = true; break; }
    var hasHidden = false;
    for (k = 0; k < HIDE.length; k++) if (e[HIDE[k]]) { hasHidden = true; break; }
    if (!hasShape && !hasHidden) return;
    seen.add(e);
    var rec = S.recs.get(e);
    if (!rec) { rec = { original: {}, group: null, sig: null }; S.recs.set(e, rec); }
    // Hide the stock graphics (their geometry is built for plate carree) once each.
    all.concat(HIDE).forEach(function (name) {
      var g = e[name];
      if (g && !(name in rec.original)) { rec.original[name] = g.show; g.show = false; }
    });
    if (!hasShape) return;
    var visible = dsShow && e.isShowing;
    var sig = visible ? signature(e, t, rec) : "hidden";
    if (sig === rec.sig) return;
    rec.sig = sig;
    dropGroup(rec.group); rec.group = null;
    if (!visible) return;
    rec.group = newGroup();
    try { buildShapes(e, t, rec.group, rec.original); S.stats.shapes++; }
    catch (err) { console.warn("Flat Earth shape", e.id, err); }
  }

  function restoreEntities() {
    S.recs.forEach(function (rec, e) {
      dropGroup(rec.group);
      Object.keys(rec.original).forEach(function (name) { try { if (e[name]) e[name].show = rec.original[name]; } catch (err) { /* removed */ } });
    });
    S.recs.clear();
  }

  // ------------------------------------------------------------ A2: raw primitives
  // Captured when a layer adds them (geometry instances are released after the first
  // build), then mirrored on the disc while flat. The plate-carree original is paused
  // (its update() does nothing) while flat, so its own show flag keeps working and
  // decides whether the mirror shows.
  var CAP = new WeakMap();
  var addHooked = false;
  function isRaw(p) {
    var C = S.C;
    return p instanceof C.Primitive || (C.GroundPrimitive && p instanceof C.GroundPrimitive) ||
      (C.GroundPolylinePrimitive && p instanceof C.GroundPolylinePrimitive) ||
      (C.ClassificationPrimitive && p instanceof C.ClassificationPrimitive) ||
      (C.Model && p instanceof C.Model) || (C.Cesium3DTileset && p instanceof C.Cesium3DTileset);
  }
  function bytesColor(v) {
    var C = S.C;
    if (!v || v.length < 4) return null;
    return C.Color.fromBytes(v[0], v[1], v[2], v[3]);
  }
  function captureRaw(p) {
    var C = S.C, gi = p.geometryInstances;
    if (!gi) return null;
    var list = Array.isArray(gi) ? gi : [gi], out = [];
    var app = p.appearance, appColor = null;
    try { appColor = app && app.material && app.material.uniforms && app.material.uniforms.color; } catch (e) { appColor = null; }
    for (var i = 0; i < list.length; i++) {
      var inst = list[i], g = inst && inst.geometry;
      if (!g) continue;
      var col = bytesColor(inst.attributes && inst.attributes.color && inst.attributes.color.value) || (appColor instanceof C.Color ? appColor : null);
      var it = { id: inst.id, color: col || C.Color.fromCssColorString("#9fd4e2") };
      if (C.PolygonGeometry && g instanceof C.PolygonGeometry && g._polygonHierarchy) { it.kind = "polygon"; it.h = g._polygonHierarchy; }
      else if (C.GroundPolylineGeometry && g instanceof C.GroundPolylineGeometry) { it.kind = "line"; it.pos = g._positions; it.width = g.width; }
      else if (C.PolylineGeometry && g instanceof C.PolylineGeometry) { it.kind = "line"; it.pos = g._positions; it.width = g._width; }
      else if (C.SimplePolylineGeometry && g instanceof C.SimplePolylineGeometry) { it.kind = "line"; it.pos = g._positions; it.width = 1.5; }
      else if ((C.CorridorGeometry && g instanceof C.CorridorGeometry) || (C.WallGeometry && g instanceof C.WallGeometry)) { it.kind = "line"; it.pos = g._positions; it.width = 3; }
      else if (C.CircleGeometry && g instanceof C.CircleGeometry && g._ellipseGeometry) { var ce = g._ellipseGeometry; it.kind = "ellipse"; it.c = ce._center; it.a = ce._semiMajorAxis; it.b = ce._semiMinorAxis; it.rot = ce._rotation; }
      else if (C.EllipseGeometry && g instanceof C.EllipseGeometry) { it.kind = "ellipse"; it.c = g._center; it.a = g._semiMajorAxis; it.b = g._semiMinorAxis; it.rot = g._rotation; }
      else if (C.RectangleGeometry && g instanceof C.RectangleGeometry && g._rectangle) { it.kind = "rect"; it.r = g._rectangle; }
      else if (inst.modelMatrix && !C.Matrix4.equals(inst.modelMatrix, C.Matrix4.IDENTITY)) { it.kind = "dot"; it.c = C.Matrix4.getTranslation(inst.modelMatrix, new C.Cartesian3()); }
      else continue;
      out.push(it);
    }
    return out.length ? out : null;
  }
  function hookAdds() {
    if (addHooked) return;
    addHooked = true;
    var C = S.C, proto = C.PrimitiveCollection.prototype, orig = proto.add;
    proto.add = function (p) {
      try {
        var dsd = S.viewer && S.viewer.dataSourceDisplay;
        if (dsd && (this === dsd._primitives || this === dsd._groundPrimitives)) return orig.apply(this, arguments);
        if (p && !p.__gsFlatOwn && p.geometryInstances && !CAP.has(p) && (p instanceof C.Primitive || p instanceof C.GroundPrimitive || p instanceof C.GroundPolylinePrimitive)) {
          var cap = captureRaw(p);
          if (cap) CAP.set(p, cap);
        }
      } catch (e) { /* capture is best effort */ }
      return orig.apply(this, arguments);
    };
  }
  // Power lines built before FLAT loaded: rebuild their capture from the same saved
  // file the layer fetched (browser cache), using the layer's class colours.
  var POWER = [["#4fa3ff", 1.4], ["#35d08a", 1.6], ["#ffd24a", 2.0], ["#ff9a3c", 2.4], ["#ff4f4f", 2.8], ["#ff4fd8", 3.2], ["#b48cff", 2.8], ["#a7b0ba", 1.4]];
  var powerJobs = new Map();
  function powerFile(p) {
    var ids = p._instanceIds || (p._primitive && p._primitive._instanceIds);
    if (!ids || !ids.length) return null;
    for (var i = 0; i < Math.min(ids.length, 8); i++) if (ids[i] && ids[i].__power) return ids[i].__power;
    return null;
  }
  function recapturePower(p) {
    var file = powerFile(p);
    if (!file || powerJobs.has(p)) return;
    var url = "/infra/power-lines/" + file + ".json";
    try {
      var hit = performance.getEntriesByType("resource").filter(function (r) { return r.name.indexOf(url) >= 0; }).pop();
      if (hit) url = hit.name;
    } catch (e) { /* use the bare path */ }
    var job = fetch(url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (body) {
      var C = S.C, q = Number(body.q) || 1000, out = [];
      (body.lines || []).forEach(function (row, i) {
        var cls = POWER[row[0]] ? row[0] : 7;
        (Array.isArray(row[1]) ? row[1] : []).forEach(function (part) {
          if (!Array.isArray(part) || part.length < 4) return;
          var x = 0, y = 0, lls = [];
          for (var k = 0; k < part.length; k += 2) { x += part[k]; y += part[k + 1]; lls.push({ lon: x / q, lat: y / q }); }
          out.push({ kind: "lonlat", lls: lls, width: POWER[cls][1], color: C.Color.fromCssColorString(POWER[cls][0]), id: { __power: file, i: i } });
        });
      });
      CAP.set(p, out);
    }).catch(function (e) { console.warn("Flat Earth power lines", file, e); });
    powerJobs.set(p, job);
  }
  function buildRaw(items, group) {
    var C = S.C;
    items.forEach(function (it) {
      try {
        var solid = C.Material.fromType("Color", { color: it.color });
        if (it.kind === "lonlat") addLonLatLine(group, it.lls, solid, it.width, it.id);
        else if (it.kind === "line") addLonLatLine(group, lonLatOf(it.pos), solid, it.width || 2, it.id);
        else if (it.kind === "polygon") {
          var outer = lonLatOf(it.h.positions || it.h);
          var holes = (it.h.holes || []).map(function (x) { return lonLatOf(x.positions || x); }).filter(function (x) { return x.length > 2; });
          if (outer.length > 2) addFill(group, G.projectPolygon(outer, holes, { tol: 1500 }), it.color, it.id);
        } else if (it.kind === "ellipse") {
          var c = lonLatOf([it.c])[0];
          if (c && it.a > 0) addFill(group, G.projectCircle(c.lon, c.lat, it.a, { semiMinor: it.b > 0 ? it.b : it.a, rotation: C.Math.toDegrees(it.rot || 0) }), it.color, it.id);
        } else if (it.kind === "rect") addFill(group, G.projectPolygon(rectRing(it.r), [], { tol: 1500 }), it.color, it.id);
        else if (it.kind === "dot") addDot(group, lonLatOf([it.c])[0], it.color.withAlpha(1), it.id);
      } catch (e) { /* skip one bad instance */ }
    });
    flushFills(group);
  }
  function modelDot(p) {
    var C = S.C, m = p.modelMatrix;
    if (!m) return null;
    var c = C.Matrix4.getTranslation(m, new C.Cartesian3());
    return C.Cartesian3.magnitude(c) > 1e6 ? [{ kind: "dot", c: c, color: C.Color.fromCssColorString("#9fd4e2"), id: p.id }] : null;
  }
  function pause(p) {
    if (S.hidden.has(p)) return S.hidden.get(p);
    var rec = { group: null, built: false };
    p.update = function () {}; // own property: the prototype's update is back on exit
    S.hidden.set(p, rec);
    return rec;
  }
  function walkRaw(coll, depth, entityTree, visible) {
    var C = S.C, dsd = S.viewer.dataSourceDisplay;
    if (!coll || depth > 10 || (coll.isDestroyed && coll.isDestroyed())) return;
    for (var i = 0; i < coll.length; i++) {
      var p = coll.get(i);
      if (!p || p.__gsFlatOwn || p === S.layer) continue;
      var inEntities = entityTree || p === dsd._primitives || p === dsd._groundPrimitives;
      if (p instanceof C.PrimitiveCollection) { walkRaw(p, depth + 1, inEntities, visible && p.show !== false); continue; }
      if (inEntities || !isRaw(p)) continue;
      var rec = pause(p);
      if (!rec.built) {
        var items = CAP.get(p) || ((C.Model && p instanceof C.Model) ? modelDot(p) : null);
        if (!items && C.GroundPolylinePrimitive && p instanceof C.GroundPolylinePrimitive) recapturePower(p);
        if (items) {
          rec.group = newGroup(); rec.built = true;
          buildRaw(items, rec.group);
          S.stats.mirrored++;
        }
      }
      if (rec.group) rec.group.root.show = visible && p.show !== false;
    }
  }
  function rawName(p) {
    var C = S.C;
    if (C.Cesium3DTileset && p instanceof C.Cesium3DTileset) return "3D tiles";
    if (C.Model && p instanceof C.Model) return "model";
    if (C.GroundPolylinePrimitive && p instanceof C.GroundPolylinePrimitive) return "ground polyline (built before FLAT)";
    if (C.GroundPrimitive && p instanceof C.GroundPrimitive) return "ground primitive (built before FLAT)";
    if (C.ClassificationPrimitive && p instanceof C.ClassificationPrimitive) return "classification";
    return "primitive (built before FLAT)";
  }
  function restoreHidden() {
    S.hidden.forEach(function (rec, p) {
      try { delete p.update; } catch (e) { /* gone */ }
      dropGroup(rec.group);
    });
    S.hidden.clear();
  }

  // Other layers' PolylineCollections: Cesium projects each vertex, so long segments
  // would cut straight across the disc. Densify them along great circles while flat.
  function densifyCollections(coll, depth) {
    var C = S.C;
    if (!coll || depth > 10 || (coll.isDestroyed && coll.isDestroyed())) return;
    for (var i = 0; i < coll.length; i++) {
      var p = coll.get(i);
      if (!p || p.__gsFlatOwn || p === S.layer) continue;
      if (p instanceof C.PrimitiveCollection) { densifyCollections(p, depth + 1); continue; }
      if (!(p instanceof C.PolylineCollection)) continue;
      for (var k = 0; k < p.length; k++) densifyPolyline(p.get(k));
    }
  }
  function posKey(a) {
    if (!a || !a.length) return "";
    var f = a[0], l = a[a.length - 1];
    return a.length + ":" + f.x.toFixed(1) + "," + f.y.toFixed(1) + ":" + l.x.toFixed(1) + "," + l.z.toFixed(1);
  }
  function densifyPolyline(line) {
    var C = S.C, pos = line.positions;
    if (!pos || pos.length < 2) return;
    var rec = S.dense.get(line), key = posKey(pos);
    if (rec && rec.key === key) return;            // still our densified copy
    var r0 = C.Cartesian3.magnitude(pos[0]);
    if (r0 < 6.2e6 || r0 > 6.6e6) { S.dense.set(line, { key: key, orig: null }); return; } // sky or space lines
    var long = false;
    for (var i = 1; i < pos.length && !long; i++) if (C.Cartesian3.distance(pos[i - 1], pos[i]) > 150000) long = true;
    if (!long) { S.dense.set(line, { key: key, orig: null }); return; }
    var lls = [], hs = [];
    for (var j = 0; j < pos.length; j++) {
      var c = C.Cartographic.fromCartesian(pos[j]);
      if (!c) return;
      lls.push({ lon: C.Math.toDegrees(c.longitude), lat: C.Math.toDegrees(c.latitude) }); hs.push(c.height);
    }
    var dense = G.densifyLine(lls, { tol: 3000 });
    if (dense.length <= pos.length) { S.dense.set(line, { key: key, orig: null }); return; }
    var h = hs.reduce(function (a, b) { return a + b; }, 0) / hs.length;
    var out = dense.map(function (ll) { return C.Cartesian3.fromDegrees(ll.lon, ll.lat, h); });
    var orig = rec && rec.orig ? rec.orig : pos;
    if (rec && rec.orig && rec.key !== key) orig = pos; // the layer wrote new positions
    line.positions = out;
    S.dense.set(line, { key: posKey(line.positions), orig: orig });
    S.stats.densified++;
  }
  function restoreDense() {
    S.dense.forEach(function (rec, line) {
      try { if (rec.orig && posKey(line.positions) === rec.key) line.positions = rec.orig; } catch (e) { /* removed */ }
    });
    S.dense.clear();
  }

  // ------------------------------------------------------------ image overlays
  // Single-image overlays on the globe (flood, storm surge and dam-break water from
  // flood-grid.js) are imagery layers, which the hidden globe cannot show. Draw each one
  // as a textured mesh over its rectangle on the disc.
  var IMG = new Map();
  function imageMesh(layer, provider, src) {
    var C = S.C, r = provider.rectangle;
    var span = Math.max(r.north - r.south, Math.abs((r.east < r.west ? r.east + 2 * Math.PI : r.east) - r.west));
    var geometry = new C.RectangleGeometry({
      rectangle: r, height: LIFT,
      // Each vertex is placed on the disc; the image is linear between them, so large
      // overlays (whole-globe satellite layers) use steps of at most 1.5 degrees.
      // Full-disc map tiles share one granularity that divides every tile width (360/n
      // for n up to 8 divides 360/840), so neighbouring tiles put their edge vertices at
      // the same points and no hairline crack opens along a band edge.
      granularity: layer._gsOpaqueMap ? (360 / 840) * 1.0001 * Math.PI / 180 : Math.max(Math.min(span / 32, 1.5 * Math.PI / 180), 1e-5),
      vertexFormat: C.MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat
    });
    var alpha = typeof layer.alpha === "number" ? layer.alpha : 1;
    var tex = layer._gsOpaqueMap ? mapTexture(src) : null;
    var prim = new C.Primitive({
      geometryInstances: new C.GeometryInstance({ geometry: geometry }),
      appearance: new C.MaterialAppearance({
        material: C.Material.fromType("Image", { image: tex || src, color: new C.Color(1, 1, 1, alpha) }),
        materialSupport: C.MaterialAppearance.MaterialSupport.TEXTURED,
        flat: true, translucent: true, faceForward: false, closed: false,
        renderState: { depthTest: { enabled: false }, depthMask: false }
      }),
      asynchronous: false, compressVertices: false, allowPicking: false
    });
    prim.__gsFlatOwn = true;
    return prim;
  }
  // Full-disc printed maps (Gleason 1892, 1943 Air Map) mark their layers _gsOpaqueMap.
  // Their textures get mipmaps and anisotropic filtering, so text stays crisp when
  // zoomed out and the tiles stay sharp when zoomed in (the stock Image material
  // samples without mipmaps). The material owns and destroys the texture.
  function mapTexture(src) {
    var C = S.C, ctx = S.viewer && S.viewer.scene && S.viewer.scene.context;
    try {
      if (!ctx || !C.Texture || !C.Sampler || !C.Texture.prototype.generateMipmap) return null;
      if (!(src instanceof HTMLImageElement || src instanceof HTMLCanvasElement)) return null;
      var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
      var pot = (w & (w - 1)) === 0 && (h & (h - 1)) === 0, mip = !!ctx.webgl2 || pot;
      var tex = new C.Texture({ context: ctx, source: src });
      if (mip) tex.generateMipmap(C.MipmapHint ? C.MipmapHint.NICEST : undefined);
      tex.sampler = new C.Sampler({
        wrapS: C.TextureWrap.CLAMP_TO_EDGE, wrapT: C.TextureWrap.CLAMP_TO_EDGE,
        minificationFilter: mip ? C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR : C.TextureMinificationFilter.LINEAR,
        magnificationFilter: C.TextureMagnificationFilter.LINEAR,
        maximumAnisotropy: Math.min(8, ctx.maximumTextureFilterAnisotropy || 1)
      });
      S.stats.mapTextures = (S.stats.mapTextures || 0) + 1;
      return tex;
    } catch (e) { console.warn("Flat Earth map texture", e); return null; }
  }
  // While a full-disc map is on at full opacity: hide the basemap (nothing can bleed
  // through at any zoom) and render at up to 2x device pixels so the map stays sharp
  // on phones (cesium.js tuneQuality renders plain basemaps at 1x there).
  function syncOpaqueMap(on) {
    var v = S.viewer;
    if (!v || on === !!S.mapOn) return;
    S.mapOn = on;
    try { if (FT() && FT().setHidden) FT().setHidden(v, on); } catch (e) { /* no tiles session */ }
    var dpr = window.devicePixelRatio || 1;
    if (on) {
      S.mapRes = { before: v.resolutionScale };
      var want = Math.min(dpr, 2) / dpr;
      if (want > v.resolutionScale) { v.resolutionScale = want; S.mapRes.set = want; }
    } else if (S.mapRes) {
      if (S.mapRes.set !== undefined && v.resolutionScale === S.mapRes.set) v.resolutionScale = S.mapRes.before;
      S.mapRes = null;
    }
    v.scene.requestRender();
  }
  // Decode the overlay image first and keep the last mesh on screen until the new one
  // is ready, so an animated overlay (a new provider each step) never flashes empty.
  function loadOverlay(layer, rec, pr, key, src) {
    var real = pr._flatPr || pr; // tiled overlays pass their composite's rectangle
    var want = { pr: real, key: key };
    rec.want = want;
    var done = function (img) {
      if (rec.want !== want || !S.active || IMG.get(layer) !== rec) return;
      rec.want = null;
      var g = newGroup();
      try { g.fills.add(imageMesh(layer, pr, img)); S.stats.images++; } catch (e) { console.warn("Flat Earth image overlay", e); }
      if (rec.group) dropGroup(rec.group);
      rec.group = g; rec.pr = real; rec.key = key;
      S.viewer.scene.requestRender();
    };
    if (typeof src !== "string") { done(src); return; }
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () { done(img); };
    img.onerror = function () { if (rec.want === want) rec.want = null; };
    img.src = src;
  }
  // Tiled overlays (NASA GIBS / WMTS, WMS, ArcGIS image, space weather, population)
  // cannot draw on the hidden globe either. Build one plate-carree picture of the
  // layer from its own tiles at a low level (about 2048 px across the globe, at most
  // 128 tiles), warping Web Mercator rows to latitude, then draw it with imageMesh,
  // which places every vertex on the disc. Rebuilt when the provider changes.
  var COMP_W = 2048, COMP_MAX_TILES = 128;
  function compositeImage(pr) {
    var C = S.C, ts = pr.tilingScheme, rect = pr.rectangle;
    if (!ts || !rect || typeof pr.requestImage !== "function") return Promise.reject(new Error("no tiling"));
    var merc = ts instanceof C.WebMercatorTilingScheme;
    var tw = pr.tileWidth || 256, th = pr.tileHeight || 256;
    var level = Math.max(0, pr.minimumLevel || 0), maxL = typeof pr.maximumLevel === "number" ? pr.maximumLevel : 18;
    var full = ts.rectangle, frac = Math.max(0.05, (rect.east - rect.west + (rect.east < rect.west ? 2 * Math.PI : 0)) / (full.east - full.west));
    function tilesAt(l) {
      // Sample just inside the corners, so an edge on a tile seam (-180) picks the tile
      // inside the rectangle.
      var e = 1e-7, ee = rect.east < rect.west ? rect.east + 2 * Math.PI : rect.east;
      var nw = ts.positionToTileXY(C.Cartographic.fromRadians(rect.west + e, rect.north - e), l);
      var se = ts.positionToTileXY(C.Cartographic.fromRadians(C.Math.negativePiToPi(ee - e), rect.south + e), l);
      if (!nw || !se) return null;
      var x1 = se.x >= nw.x ? se.x : se.x + ts.getNumberOfXTilesAtLevel(l);
      return { x0: nw.x, x1: x1, y0: nw.y, y1: se.y, n: (x1 - nw.x + 1) * (se.y - nw.y + 1) };
    }
    while (level < maxL) {
      var nx = ts.getNumberOfXTilesAtLevel(level + 1) * frac, t = tilesAt(level + 1);
      if (!t || t.n > COMP_MAX_TILES || ts.getNumberOfXTilesAtLevel(level) * frac * tw >= COMP_W) break;
      level++;
      void nx;
    }
    var span = tilesAt(level);
    if (!span) return Promise.reject(new Error("no tiles"));
    var nX = ts.getNumberOfXTilesAtLevel(level);
    var west = rect.west, east = rect.east < rect.west ? rect.east + 2 * Math.PI : rect.east;
    var w = Math.max(64, Math.min(4096, Math.round((span.x1 - span.x0 + 1) * tw)));
    var h = Math.max(32, Math.round(w * (rect.north - rect.south) / (east - west)));
    var canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext("2d");
    function lonToX(lon) { while (lon < west - 1e-5) lon += 2 * Math.PI; return (lon - west) / (east - west) * w; }
    function latToY(lat) { return (rect.north - lat) / (rect.north - rect.south) * h; }
    var jobs = [];
    for (var y = span.y0; y <= span.y1; y++) for (var xx = span.x0; xx <= span.x1; xx++) jobs.push([xx % nX, y]);
    function one(job, tries) {
      // An unthrottled request, so the request scheduler never hands back nothing.
      var p = pr.requestImage(job[0], job[1], level, C.Request ? new C.Request({ throttle: false, throttleByServer: false, type: C.RequestType ? C.RequestType.IMAGERY : undefined }) : undefined);
      if (!p) return tries % 1000 > 200 ? Promise.resolve(void missed++) : new Promise(function (res) { setTimeout(res, 150); }).then(function () { return one(job, tries + 1); });
      return Promise.resolve(p).then(function (img) {
        if (!img) throw new Error("empty tile");
        var tr = ts.tileXYToRectangle(job[0], job[1], level);
        var x0 = lonToX(tr.west), x1 = x0 + (tr.east - tr.west) / (east - west) * w;
        var iw = img.width || tw, ih = img.height || th;
        // Cesium decodes imagery tiles as ImageBitmaps flipped for WebGL (flipY), so
        // read those bottom-up.
        var flip = typeof ImageBitmap !== "undefined" && img instanceof ImageBitmap;
        if (!merc) {
          var yA = latToY(tr.north), yB = latToY(tr.south);
          if (!flip) { ctx.drawImage(img, x0, yA, x1 - x0, yB - yA); return; }
          ctx.save(); ctx.translate(0, yA + yB); ctx.scale(1, -1);
          ctx.drawImage(img, x0, yA, x1 - x0, yB - yA); ctx.restore(); return;
        }
        // Web Mercator: copy one output row at a time from its mercator source row.
        var yN = Math.max(0, Math.floor(latToY(tr.north))), yS = Math.min(h, Math.ceil(latToY(tr.south)));
        var mN = Math.log(Math.tan(Math.PI / 4 + tr.north / 2)), mS = Math.log(Math.tan(Math.PI / 4 + tr.south / 2));
        for (var py = yN; py < yS; py++) {
          var lat = rect.north - (py + 0.5) / h * (rect.north - rect.south);
          if (lat > tr.north || lat < tr.south) continue;
          var m = Math.log(Math.tan(Math.PI / 4 + lat / 2)), sy = Math.max(0, Math.min(ih - 1, Math.floor((mN - m) / (mN - mS) * ih)));
          ctx.drawImage(img, 0, flip ? ih - 1 - sy : sy, iw, 1, x0, py, x1 - x0, 1);
        }
      }).catch(function () {
        // Busy tile servers answer 429; try again a little later before leaving a gap.
        if (tries >= 1000 + 3) { missed++; return; }
        return new Promise(function (res) { setTimeout(res, 700 * (tries >= 1000 ? tries - 998 : 1)); })
          .then(function () { return one(job, tries >= 1000 ? tries + 1 : 1000); });
      });
    }
    var i = 0, running = [], missed = 0;
    function next() { if (i >= jobs.length) return Promise.resolve(); var j = jobs[i++]; return one(j, 0).then(next); }
    for (var k = 0; k < 6; k++) running.push(next());
    return Promise.all(running).then(function () {
      if (missed) console.warn("Flat Earth tiled overlay: " + missed + " of " + jobs.length + " tiles missing at level " + level);
      return { canvas: canvas, rectangle: C.Rectangle.fromRadians(west, rect.south, Math.min(east, west + 2 * Math.PI), rect.north) };
    });
  }
  function isBasemapLayer(L, layer) {
    if (L.indexOf(layer) !== 0) return false;
    var sel = document.getElementById("basemap");
    return !(sel && /^(plain|none)$/.test(sel.value));
  }
  function syncTiledOverlay(layer, pr, seen) {
    var C = S.C;
    seen.add(layer);
    var key = String(layer.alpha), rec = IMG.get(layer);
    if (!rec) { rec = { pr: null, key: "", group: null, want: null }; IMG.set(layer, rec); }
    if ((rec.pr === pr && rec.key === key) || (rec.want && rec.want.pr === pr && rec.want.key === key)) return;
    if (rec.pr === pr && rec.canvas && rec.rect) { loadOverlay(layer, rec, { rectangle: rec.rect, _flatPr: pr }, key, rec.canvas); return; }
    var want = { pr: pr, key: key };
    rec.want = want;
    compositeImage(pr).then(function (out) {
      if (rec.want !== want || !S.active || IMG.get(layer) !== rec) return;
      rec.want = null; rec.canvas = out.canvas; rec.rect = out.rectangle;
      loadOverlay(layer, rec, { rectangle: out.rectangle, _flatPr: pr }, key, out.canvas);
    }).catch(function (e) { if (rec.want === want) { rec.want = null; rec.pr = pr; rec.key = key; } console.warn("Flat Earth tiled overlay", e); });
    void C;
  }
  function syncImagery() {
    var C = S.C, L = S.viewer.imageryLayers, seen = new Set(), mapOn = false;
    if (!C.SingleTileImageryProvider) return;
    for (var m = 0; m < L.length; m++) { var ml = L.get(m); if (ml._gsOpaqueMap && ml.show && ml.alpha >= 0.999) mapOn = true; }
    syncOpaqueMap(mapOn);
    for (var i = 0; i < L.length; i++) {
      var layer = L.get(i), pr = layer.imageryProvider;
      if (pr && layer.show && !(pr instanceof C.SingleTileImageryProvider) && pr.tilingScheme && !isBasemapLayer(L, layer)) { syncTiledOverlay(layer, pr, seen); continue; }
      if (!pr || !(pr instanceof C.SingleTileImageryProvider) || !layer.show || !pr.rectangle) continue;
      // The URL (a data URL for flood-grid.js) loads as a material image; a decoded
      // ImageBitmap would not.
      var src = (pr._resource && pr._resource.url) || pr.url || (pr._image instanceof HTMLImageElement || pr._image instanceof HTMLCanvasElement ? pr._image : null);
      if (!src) continue;
      seen.add(layer);
      var key = String(layer.alpha), rec = IMG.get(layer);
      if (!rec) { rec = { pr: null, key: "", group: null, want: null }; IMG.set(layer, rec); }
      if ((rec.pr === pr && rec.key === key) || (rec.want && rec.want.pr === pr && rec.want.key === key)) continue;
      loadOverlay(layer, rec, pr, key, src);
    }
    IMG.forEach(function (rec, layer) { if (!seen.has(layer)) { if (rec.group) dropGroup(rec.group); IMG.delete(layer); } });
  }
  function restoreImagery() { IMG.forEach(function (rec) { if (rec.group) dropGroup(rec.group); }); IMG.clear(); syncOpaqueMap(false); }

  // ------------------------------------------------------------ DAY / NIGHT on the disc
  // Reuses the app's own DAY / NIGHT switch (cesium.js applyDayNight and the viewer
  // clock it keeps on real time). The stock globe lighting cannot show while the globe
  // is hidden, so the night side is shaded on the disc: per-vertex alpha from the sun's
  // elevation, full night below -12 degrees, clear above 0. The sun's point is a dot.
  function dayNightOn() { try { return !!(S.opts.dayNight && S.opts.dayNight()); } catch (e) { return false; } }
  function sunDir(t) {
    var C = S.C, p = C.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(t, new C.Cartesian3());
    var m = C.Transforms.computeIcrfToFixedMatrix(t, new C.Matrix3()) || C.Transforms.computeTemeToPseudoFixedMatrix(t, new C.Matrix3());
    C.Matrix3.multiplyByVector(m, p, p);
    return C.Cartesian3.normalize(p, p);
  }
  function buildNight(t) {
    var C = S.C, s = sunDir(t), D = Math.PI / 180, STEP_LAT = 2, STEP_LON = 3;
    var rows = [], lat;
    for (lat = 90; lat >= -90; lat -= STEP_LAT) rows.push(lat);
    var nr = rows.length, nc = 360 / STEP_LON + 1, n = nr * nc;
    var pos = new Float64Array(n * 3), col = new Uint8Array(n * 4), idx = [];
    var tmp = new C.Cartesian3();
    for (var r = 0; r < nr; r++) {
      var la = Math.max(rows[r], -90 + 5.7e-5);
      for (var c = 0; c < nc; c++) {
        var lo = -180 + c * STEP_LON, v = r * nc + c;
        C.Cartesian3.fromDegrees(lo, la, LIFT, undefined, tmp);
        pos[v * 3] = tmp.x; pos[v * 3 + 1] = tmp.y; pos[v * 3 + 2] = tmp.z;
        var nx = Math.cos(la * D) * Math.cos(lo * D), ny = Math.cos(la * D) * Math.sin(lo * D), nz = Math.sin(la * D);
        var elev = Math.asin(Math.max(-1, Math.min(1, nx * s.x + ny * s.y + nz * s.z))) / D;
        var k = elev >= 0 ? 0 : Math.min(1, -elev / 12);
        col[v * 4] = 3; col[v * 4 + 1] = 8; col[v * 4 + 2] = 22; col[v * 4 + 3] = Math.round(190 * k * k * (3 - 2 * k));
      }
    }
    for (var rr = 0; rr < nr - 1; rr++) for (var cc = 0; cc < nc - 1; cc++) {
      var a = rr * nc + cc, b = a + 1, d = a + nc, e2 = d + 1;
      idx.push(a, d, b, b, d, e2);
    }
    var geometry = new C.Geometry({
      attributes: {
        position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: pos }),
        color: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.UNSIGNED_BYTE, componentsPerAttribute: 4, normalize: true, values: col })
      },
      indices: C.IndexDatatype.createTypedArray(n, idx),
      primitiveType: C.PrimitiveType.TRIANGLES,
      boundingSphere: C.BoundingSphere.fromVertices(pos)
    });
    var group = newGroup();
    var prim = new C.Primitive({
      geometryInstances: new C.GeometryInstance({ geometry: geometry }),
      appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: true, closed: false, renderState: { depthTest: { enabled: false }, depthMask: false } }),
      asynchronous: false, compressVertices: false, allowPicking: false
    });
    prim.__gsFlatOwn = true;
    group.fills.add(prim);
    var sc = C.Cartographic.fromCartesian(C.Cartesian3.multiplyByScalar(s, 6378137, new C.Cartesian3()));
    if (sc) addDot(group, { lon: C.Math.toDegrees(sc.longitude), lat: C.Math.toDegrees(sc.latitude) }, C.Color.fromCssColorString("#ffd24a"), { __flatSun: true });
    if (group.points && group.points.length) { var sp = group.points.get(0); sp.pixelSize = 12; }
    S.layer.lowerToBottom(group.root);
    return group;
  }
  function syncNight() {
    // Seasons draws its own shade (Observed or Flat model) while it is on.
    var SE = window.GsaFlatEarthSeasons;
    if (SE && SE.drawingOwnNight && SE.drawingOwnNight()) {
      if (S.night) { dropGroup(S.night); S.night = null; S.stats.night = false; }
      S.nightKey = "seasons";
      return;
    }
    var on = dayNightOn(), t = S.viewer.clock.currentTime;
    var key = on ? "on" + Math.floor(S.C.JulianDate.toDate(t).getTime() / 60000) : "off";
    if (key === S.nightKey) return;
    S.nightKey = key;
    dropGroup(S.night); S.night = null; S.stats.night = false;
    if (!on) return;
    try { S.night = buildNight(t); S.stats.night = true; } catch (e) { console.warn("Flat Earth night", e); }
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
      var group = newGroup();
      addFill(group, { outer: G.rimRing(720), holes: [] }, S.C.Color.fromCssColorString("#0f1b25"), undefined);
      flushFills(group);
      S.disc = group;
      S.layer.lowerToBottom(group.root);
    }
  }
  function stopBasemap() {
    if (S.disc) { dropGroup(S.disc); S.disc = null; }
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
  // Gleason 1892 / 1943 Air Map overlays are translucent meshes in S.layer, which sits
  // above the pin, billboard, label and point collections, so at full opacity they hid
  // other layers' pins and the search / location pin. While flat, keep those marker
  // collections above S.layer (still below nothing else that matters: they end on top).
  function markersAboveDisc() {
    var C = S.C, P = S.viewer.scene.primitives;
    if (!S.layer) return;
    var li = -1, i, p;
    for (i = 0; i < P.length; i++) if (P.get(i) === S.layer) { li = i; break; }
    if (li < 0) return;
    var isMarker = function (q) {
      return !!q && !q.__gsFlatOwn && (q instanceof C.BillboardCollection || q instanceof C.LabelCollection || q instanceof C.PointPrimitiveCollection || q instanceof C.PrimitiveCollection);
    };
    // Wanted order, bottom to top: basemap tile meshes, S.layer (overlays), markers.
    // Basemap tiles load later and are appended at the end, so check both sides.
    var ok = true, mv = [];
    for (i = 0; i < P.length; i++) {
      p = P.get(i);
      if (i === li) continue;
      if (isMarker(p)) { mv.push(p); if (i < li) ok = false; }
      else if (i > li) ok = false; // a basemap tile (or disc chrome) above the overlays
    }
    if (ok || !mv.length) return;
    P.raiseToTop(S.layer);
    for (i = 0; i < mv.length; i++) P.raiseToTop(mv[i]);
  }

  function tick() {
    if (!S.active) return;
    try {
      var seen = eachEntity(function (e, dsShow, t, seenSet) { unclampEntity(e); syncEntity(e, dsShow, t, seenSet); });
      S.recs.forEach(function (rec, e) { if (!seen.has(e)) { dropGroup(rec.group); S.recs.delete(e); } });
      var scene = S.viewer.scene;
      walkRaw(scene.primitives, 0, false, true);
      walkRaw(scene.groundPrimitives, 0, false, true);
      // Raw primitives removed by their layer: drop their mirrors.
      S.hidden.forEach(function (rec, p) {
        if ((p.isDestroyed && p.isDestroyed()) || !inCollection(p)) { dropGroup(rec.group); S.hidden.delete(p); }
      });
      densifyCollections(scene.primitives, 0);
      syncNight();
      syncImagery();
      markersAboveDisc();
      S.stats.hiddenPrimitives = 0; S.stats.hiddenKinds = [];
      S.hidden.forEach(function (rec, p) { if (!rec.built) { S.stats.hiddenPrimitives++; S.stats.hiddenKinds.push(rawName(p)); } });
      scene.requestRender();
    } catch (e) { console.warn("Flat Earth sync", e); }
  }
  // Still in some PrimitiveCollection (Cesium records each owner in _external._composites).
  function inCollection(p) {
    var comp = p && p._external && p._external._composites;
    return !comp || Object.keys(comp).length > 0;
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
    syncGridButton();
    syncTiltButton();
    document.documentElement.classList.toggle("gs-flat-earth", on);
  }

  // GRID: the latitude rings and meridians with degree labels. Off by default; the choice
  // is kept in this browser (localStorage gsFlatGrid = "1" when on).
  function gridOn() { try { return localStorage.getItem("gsFlatGrid") === "1"; } catch (e) { return false; } }
  function syncGridButton() {
    var b = document.getElementById("flat-grid");
    if (!b) return;
    var on = gridOn();
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function setGrid(on) {
    try { if (on) localStorage.setItem("gsFlatGrid", "1"); else localStorage.removeItem("gsFlatGrid"); } catch (e) { /* private mode */ }
    if (S.active && S.viewer) { try { FE().setGraticuleVisible(S.viewer, !!on); } catch (e) { /* optional chrome */ } S.viewer.scene.requestRender(); }
    syncGridButton();
  }

  // 2.5D: lean the disc like a tabletop (FlatEarth.setDiscTilt). Off by default and
  // not remembered: FLAT always opens straight down. The VIEW panel's 2.5D button
  // beside FLAT EARTH (flat-earth-boot.js) toggles TILT_DEG; the LEVEL panel's tilt
  // slider sets any angle up to 60 degrees. Only one of the two buttons shows as on.
  var TILT_DEG = 50;
  function tiltDeg() { try { return S.viewer && FE() && FE().getDiscTilt ? FE().getDiscTilt(S.viewer) * 180 / Math.PI : 0; } catch (e) { return 0; } }
  function syncTiltButton() {
    var tilted = S.active && tiltDeg() > 0.5;
    [["mode-flat", S.active && !tilted], ["mode-flat-tilt", tilted]].forEach(function (pair) {
      var b = document.getElementById(pair[0]);
      if (!b) return;
      b.classList.toggle("on", pair[1]);
      b.setAttribute("aria-pressed", pair[1] ? "true" : "false");
    });
  }
  function setTilt(deg) {
    if (!S.viewer || !FE() || !FE().setDiscTilt) return 0;
    var d = S.active ? Math.max(0, Math.min(60, Number(deg) || 0)) : 0;
    FE().setDiscTilt(S.viewer, d * Math.PI / 180);
    syncTiltButton();
    S.viewer.scene.requestRender();
    return d;
  }

  function enter() {
    var v = S.viewer, C = S.C;
    if (!v || S.active || S.busy || !FE()) return false;
    var scene = v.scene, proj = scene.mapProjection;
    if (!proj || proj.isFlatEarthProjection !== true) { console.warn("Flat Earth: the map projection was not upgraded"); return false; }
    if (scene.mode === C.SceneMode.MORPHING) return false;
    S.busy = true;
    try {
      // Hand the camera back from the welcome intro orbit, as the other mode buttons do.
      var W = window.GsaWelcome;
      try { if (W && W.releaseCamera) W.releaseCamera(); else if (W && W.stopSpin) W.stopSpin(); } catch (e) { /* intro not running */ }
      // From 2D, pass through 3D first so every collection reprojects on the next frame.
      if (scene.mode === C.SceneMode.SCENE2D) scene.morphTo3D(0);
      window.FlatEarthOverviewUrl = OVERVIEW_URL;
      FE().frameDisc(v);
      S.active = true;
      S.stats = { shapes: 0, fills: 0, lines: 0, dots: 0, mirrored: 0, images: 0, hiddenPrimitives: 0, hiddenKinds: [], densified: 0, night: false };
      S.nightKey = "";
      S.saved.globeShow = scene.globe.show;
      S.saved.maxZoom = scene.screenSpaceCameraController.maximumZoomDistance;
      S.saved.zoomTypes = scene.screenSpaceCameraController.zoomEventTypes;
      // Right-drag turns the disc here (it zooms on the stock 2D map).
      scene.screenSpaceCameraController.zoomEventTypes = [C.CameraEventType.WHEEL, C.CameraEventType.PINCH];
      S.saved.minZoom = scene.screenSpaceCameraController.minimumZoomDistance;
      S.zoomFactor0 = typeof v.camera.maximumZoomFactor === "number" ? v.camera.maximumZoomFactor : 1.5;
      scene.globe.show = false; // the stock globe tiles are plate carree; the disc replaces them
      S.layer = scene.primitives.add(new C.PrimitiveCollection());
      S.layer.__gsFlatOwn = true;
      startBasemap();
      // The rim edge always shows; the latitude / longitude grid is off unless GRID is on.
      try { FE().setGraticuleVisible(v, gridOn()); FE().setIceWallVisible(v, true); } catch (e) { /* optional chrome */ }
      tick();
      S.remode = 2; // the next two frames (see remodeMarkers)
      S.timer = setInterval(tick, TICK_MS);
      setButtons(true);
      if (window.GsaFlatEarthSeasons) { try { window.GsaFlatEarthSeasons.attach(v); } catch (e) { console.warn("Flat Earth seasons", e); } }
      scene.requestRender();
    } catch (e) {
      console.warn("Flat Earth enter failed", e); S.error = String(e && e.message || e);
    } finally { S.busy = false; }
    return S.active;
  }

  // target: "3d", "2.5d" or "2d". Every exit lands in 3D at once, over the place that
  // was in the middle of the disc, so the existing 3D / 2.5D / 2D button handler then
  // runs exactly as it does from 3D today.
  function exit(target) {
    var v = S.viewer, C = S.C;
    if (!v || !S.active) return;
    var cv = v.scene.canvas, f = v.camera.frustum;
    var centre = lonLatAt(new C.Cartesian2(cv.clientWidth / 2, cv.clientHeight / 2));
    var width = f && f.right !== undefined ? f.right - f.left : 2e7;
    S.busy = true;
    try { if (FE().setDiscTilt) FE().setDiscTilt(v, 0); } catch (e) { /* straight down already */ }
    clearInterval(S.timer); S.timer = 0;
    S.active = false;
    try {
      restoreRotations();
      restoreDepth();
      restoreZoomScale();
      restoreEntities();
      restoreHidden();
      restoreDense();
      restoreImagery();
      dropGroup(S.night); S.night = null; S.nightKey = "";
      stopBasemap();
      if (S.layer) { v.scene.primitives.remove(S.layer); S.layer = null; }
      v.scene.globe.show = S.saved.globeShow !== false;
      var ctl = v.scene.screenSpaceCameraController;
      if (typeof S.saved.maxZoom === "number") ctl.maximumZoomDistance = S.saved.maxZoom;
      if (typeof S.saved.minZoom === "number") ctl.minimumZoomDistance = S.saved.minZoom;
      if (S.saved.zoomTypes) ctl.zoomEventTypes = S.saved.zoomTypes;
      if (typeof S.zoomFactor0 === "number") v.camera.maximumZoomFactor = S.zoomFactor0;
      v.camera._gsDiscHeading = 0;
      FE().setMode(v, "3d");
      S.tiles = false; // FlatEarth.setMode released the tile session (FlatEarthTiles.destroy)
      try { v.scene.completeMorph(); } catch (e) { /* not morphing */ }
      // Columbus View then frames this spot at 45 degrees (cesium.js frameColumbusView),
      // so keep it off the map's north edge and low enough for the map to fill the view.
      var cv25 = target === "2.5d";
      // Near the pole (the disc centre) Columbus View would sit on the map's edge.
      if (cv25 && centre && Math.abs(centre.lat) > 60) centre = { lon: -98, lat: 39 };
      var h = Math.max(3000, Math.min(cv25 ? 6e6 : 2.2e7, width * (cv25 ? 0.4 : 0.8)));
      var latMax = cv25 ? 65 : 89;
      if (centre) v.camera.setView({ destination: C.Cartesian3.fromDegrees(centre.lon, Math.max(-latMax, Math.min(latMax, centre.lat)), h) });
    } catch (e) { console.warn("Flat Earth exit", e); }
    finally { S.busy = false; }
    setButtons(false);
    stopDiscSpin();
    // Flat-only layers (FLAT EARTH category) turn off when Flat Earth is left.
    try { if (window.GsaFlatLayers && window.GsaFlatLayers.left) window.GsaFlatLayers.left(); } catch (e) { /* optional */ }
    v.scene.requestRender();
  }

  // ------------------------------------------------------------ D0b: auto-spin on the disc
  // The right-column Rotate Earth button (earth-spin) turns the globe in 3D. On the Flat
  // Earth disc it turns the disc counter-clockwise as seen from above instead. The disc is
  // drawn by turning the camera basis (camera._gsDiscHeading), so every pin, line and tile
  // stays on its true disc position while it turns. Pressing the button again stops it, and
  // so does touching, dragging or zooming the disc, or leaving Flat Earth.
  var SPIN_DEG_PER_SEC = 6; // one turn a minute, like the globe from far out
  var spin = { on: false, frame: 0, last: 0, wired: false };
  function paintSpinButton() {
    var btn = document.getElementById("earth-spin");
    if (!btn || !S.active) return;
    btn.setAttribute("aria-pressed", spin.on ? "true" : "false");
    btn.setAttribute("aria-label", spin.on ? "Stop rotating the Flat Earth disc" : "Rotate the Flat Earth disc counter-clockwise");
    btn.title = spin.on ? "Stop rotating the Flat Earth disc" : "Rotate the Flat Earth disc counter-clockwise";
  }
  function discSpinStep(now) {
    if (!spin.on) return;
    if (!S.active) { stopDiscSpin(); return; }
    if (spin.last) {
      var dt = Math.min(0.1, (now - spin.last) / 1000);
      // Increasing _gsDiscHeading turns the camera up counter-clockwise, so the map turns
      // clockwise on screen. Decreasing it turns the disc counter-clockwise.
      turnBy(-SPIN_DEG_PER_SEC * Math.PI / 180 * dt);
    }
    spin.last = now;
    spin.frame = requestAnimationFrame(discSpinStep);
  }
  function startDiscSpin() {
    if (spin.on || !S.active) return;
    spin.on = true;
    spin.last = 0;
    spin.frame = requestAnimationFrame(discSpinStep);
    paintSpinButton();
  }
  function stopDiscSpin() {
    if (spin.frame) cancelAnimationFrame(spin.frame);
    spin.frame = 0;
    spin.last = 0;
    if (!spin.on) return;
    spin.on = false;
    var btn = document.getElementById("earth-spin");
    if (btn) { btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-label", "Rotate Earth"); btn.title = "Rotate Earth"; }
  }
  function onSpinClick(ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("#earth-spin") : null;
    if (!t) return;
    if (!S.active) { if (spin.on) stopDiscSpin(); return; }
    ev.stopImmediatePropagation();
    ev.preventDefault();
    if (spin.on) stopDiscSpin(); else startDiscSpin();
  }
  function wireDiscSpin() {
    if (spin.wired) return;
    spin.wired = true;
    document.addEventListener("click", onSpinClick, true);
    var cv = S.viewer && S.viewer.scene && S.viewer.scene.canvas;
    if (cv) {
      ["pointerdown", "mousedown", "touchstart", "wheel"].forEach(function (type) {
        cv.addEventListener(type, function () { if (spin.on) stopDiscSpin(); }, { capture: true, passive: true });
      });
    }
  }

  // ------------------------------------------------------------ D: UI
  // ------------------------------------------------------------ D0: moving the disc
  // Drag pans (Cesium's 2D translate). Wheel and pinch zoom (Cesium, limited by clampZoom).
  // Turning: right-drag or Ctrl-drag on desktop, two-finger twist on touch, and the
  // rotate / pan / zoom / reset buttons and sliders of the app's LEVEL and ZOOM panels,
  // which drive the 3D globe camera and would otherwise do nothing (or misplace it) here.
  // Tilt: the badge's 2.5D button or the LEVEL tilt slider (0 to 60 degrees); the
  // reset and compass buttons put the disc back north-up and straight down.
  var MIN_W = 300; // metres across at the closest zoom
  function turnBy(rad) {
    var cam = S.viewer.camera;
    cam._gsDiscHeading = C2PI(discHeading() + rad);
    S.viewer.scene.requestRender();
  }
  function C2PI(a) { var t = 2 * Math.PI; a %= t; return a < 0 ? a + t : a; }
  function fullWidth() {
    var cv = S.viewer.scene.canvas, aspect = cv.clientWidth / Math.max(1, cv.clientHeight);
    return 2 * P.RIM * 1.04 * Math.max(1, aspect);
  }
  function setWidth(w) {
    var f = S.viewer.camera.frustum;
    if (!f || f.right === undefined) return;
    w = Math.max(MIN_W, Math.min(fullWidth() * 1.2, w));
    var k = w / (f.right - f.left);
    f.left *= k; f.right *= k; f.top *= k; f.bottom *= k;
    S.viewer.scene.requestRender();
  }
  function widthToSlider(w) {
    var a = Math.log(fullWidth()), b = Math.log(MIN_W);
    return Math.max(0, Math.min(100, (Math.log(Math.max(MIN_W, w)) - a) / (b - a) * 100));
  }
  function sliderToWidth(v) {
    var a = Math.log(fullWidth()), b = Math.log(MIN_W), t = Math.max(0, Math.min(100, Number(v))) / 100;
    return Math.exp(a + t * (b - a));
  }
  function panScreen(ux, uy) {
    var cam = S.viewer.camera, f = cam.frustum, d = (f.top - f.bottom) * 0.25;
    cam.position.x += (cam.right.x * ux + cam.up.x * uy) * d;
    cam.position.y += (cam.right.y * ux + cam.up.y * uy) * d;
    S.viewer.scene.requestRender();
  }
  function resetDisc() { FE().frameDisc(S.viewer); syncTiltButton(); S.viewer.scene.requestRender(); }
  // Whole disc again, keeping any 2.5D lean (reset untilts).
  function zoomOutDisc() { var t = tiltDeg(); FE().frameDisc(S.viewer); if (t > 0.5) setTilt(t); else syncTiltButton(); S.viewer.scene.requestRender(); }
  var CONTROL_IDS = {
    "zoom-slider-in": function () { setWidth(MIN_W); },
    "zoom-slider-out": function () { zoomOutDisc(); },
    "level-zoom-in": function () { var f = S.viewer.camera.frustum; setWidth((f.right - f.left) / 2); },
    "level-zoom-out": function () { var f = S.viewer.camera.frustum; setWidth((f.right - f.left) * 2); },
    "level-ccw": function () { turnBy(-Math.PI / 12); },
    "level-cw": function () { turnBy(Math.PI / 12); },
    "level-pan-n": function () { panScreen(0, 1); },
    "level-pan-s": function () { panScreen(0, -1); },
    "level-pan-e": function () { panScreen(1, 0); },
    "level-pan-w": function () { panScreen(-1, 0); },
    "level-reset": function () { resetDisc(); },
    "level-compass": function () { resetDisc(); }
  };
  function controlTarget(ev) {
    var el = ev.target;
    for (var i = 0; el && i < 6; i++, el = el.parentElement) if (el.id && (CONTROL_IDS[el.id] || el.id === "zoom-slider-range" || el.id === "level-zoom-range" || el.id === "level-heading" || el.id === "level-tilt")) return el;
    return null;
  }
  function onControl(ev) {
    if (!S.active) return;
    var el = controlTarget(ev);
    if (!el) return;
    var id = el.id;
    if (ev.type === "click" && CONTROL_IDS[id]) { ev.stopImmediatePropagation(); ev.preventDefault(); try { CONTROL_IDS[id](); } catch (e) { console.warn("Flat Earth control", e); } return; }
    if (ev.type === "input" || ev.type === "change") {
      if (id === "zoom-slider-range" || id === "level-zoom-range") { ev.stopImmediatePropagation(); setWidth(sliderToWidth(el.value)); }
      else if (id === "level-heading") { ev.stopImmediatePropagation(); S.viewer.camera._gsDiscHeading = C2PI(-Number(el.value) * Math.PI / 180); S.viewer.scene.requestRender(); }
      else if (id === "level-tilt") { ev.stopImmediatePropagation(); el.value = String(setTilt(el.value)); }
    }
  }
  var lastSync = 0;
  function syncControls() {
    var now = Date.now();
    if (now - lastSync < 200) return;
    lastSync = now;
    var f = S.viewer.camera.frustum;
    if (!f || f.right === undefined) return;
    var val = String(Math.round(widthToSlider(f.right - f.left) * 10) / 10);
    ["zoom-slider-range", "level-zoom-range"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el && el.value !== val) el.value = val; });
    var deg = Math.round((360 - discHeading() * 180 / Math.PI) % 360);
    var hEl = document.getElementById("level-heading");
    if (hEl && document.activeElement !== hEl && hEl.value !== String(deg % 360)) hEl.value = String(deg % 360);
    var needle = document.getElementById("level-needle");
    if (needle) needle.setAttribute("transform", "rotate(" + (deg % 360) + " 32 32)");
    var tEl = document.getElementById("level-tilt"), td = String(Math.round(tiltDeg() * 2) / 2);
    if (tEl && document.activeElement !== tEl && tEl.value !== td) tEl.value = td;
    var tVal = document.getElementById("level-tilt-val");
    if (tVal) tVal.value = tiltDeg() > 0.5 ? Math.round(tiltDeg()) + "\u00b0" : "Down";
  }
  // Pointer turning: the angle of the pointer about the screen centre.
  var turn = null;
  function screenAngle(x, y) {
    var r = S.viewer.scene.canvas.getBoundingClientRect();
    return Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2));
  }
  function addTurning() {
    var C = S.C, v = S.viewer, cv = v.scene.canvas, ctl = v.scene.screenSpaceCameraController;
    cv.addEventListener("pointerdown", function (ev) {
      if (!S.active || ev.pointerType === "touch") return;
      if (ev.button === 2 || (ev.button === 0 && (ev.ctrlKey || ev.metaKey))) turn = { id: ev.pointerId, a: screenAngle(ev.clientX, ev.clientY) };
    }, true);
    window.addEventListener("pointermove", function (ev) {
      if (!turn || ev.pointerId !== turn.id || !S.active) return;
      var a = screenAngle(ev.clientX, ev.clientY), d = a - turn.a;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      turn.a = a; turnBy(d);
    }, true);
    window.addEventListener("pointerup", function (ev) { if (turn && ev.pointerId === turn.id) turn = null; }, true);
    cv.addEventListener("contextmenu", function (ev) { if (S.active) ev.preventDefault(); });
    var twist = null;
    function fingers(ev) { var t = ev.touches; return Math.atan2(t[1].clientY - t[0].clientY, t[1].clientX - t[0].clientX); }
    cv.addEventListener("touchstart", function (ev) { twist = S.active && ev.touches.length === 2 ? fingers(ev) : null; }, { passive: true, capture: true });
    cv.addEventListener("touchmove", function (ev) {
      if (!S.active || ev.touches.length !== 2 || twist === null) return;
      var a = fingers(ev), d = a - twist;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      twist = a;
      if (Math.abs(d) < 0.3) turnBy(d);
    }, { passive: true, capture: true });
    cv.addEventListener("touchend", function (ev) { if (ev.touches.length !== 2) twist = null; }, { passive: true, capture: true });
    void C; void ctl;
    ["click", "input", "change"].forEach(function (type) { document.addEventListener(type, onControl, true); });
  }

  function addUi() {
    addTurning();
    wireDiscSpin();
    // Leave flat mode before the existing 3D / 2.5D / 2D handlers run (capture phase).
    [["mode-3d", "3d"], ["mode-25d", "2.5d"], ["mode-2d", "2d"]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.addEventListener("click", function () { if (S.active) exit(pair[1]); }, true);
    });
    if (!document.getElementById("flat-earth-badge")) {
      var badge = document.createElement("div");
      badge.id = "flat-earth-badge"; badge.hidden = true;
      var txt = document.createElement("span");
      txt.textContent = "FLAT EARTH \u00b7 AZIMUTHAL EQUIDISTANT";
      badge.appendChild(txt);
      var grid = document.createElement("button");
      grid.type = "button"; grid.id = "flat-grid"; grid.textContent = "GRID";
      grid.title = "Show or hide the latitude and longitude grid";
      grid.setAttribute("aria-pressed", "false");
      grid.addEventListener("click", function (ev) { ev.stopPropagation(); setGrid(!gridOn()); });
      badge.appendChild(grid);
      document.body.appendChild(badge);
    }
    var sel = document.getElementById("basemap");
    if (sel) sel.addEventListener("change", function () { if (S.active && S.tiles && (S.basemap === undefined || S.basemap === null)) startBasemap(); });
  }

  // Desktop double-click on a pin (Will, Dec 16 2026). Cesium's default LEFT_DOUBLE_CLICK sets
  // viewer.trackedEntity, which puts the 2D camera in the pin's reference frame: the disc turns,
  // and on a wide desktop the wheel cannot zoom back out to the whole disc (at 3440x1440 it
  // stopped about 3M m wide on a blank view), so zooming felt stuck. On a desktop (fine pointer)
  // a double-click on a pin now flies to the pin the way picking a search result does, with the
  // camera kept in the map frame and never left following the pin. Touch screens and phone-width
  // screens keep Cesium's default.
  function releaseTracking(v) {
    try {
      if (v.trackedEntity) v.trackedEntity = undefined;
      var C = S.C;
      if (C && C.Matrix4 && !C.Matrix4.equals(v.camera.transform, C.Matrix4.IDENTITY)) v.camera.lookAtTransform(C.Matrix4.IDENTITY);
    } catch (e) { /* camera stays as it is */ }
  }
  // Desktop: a mouse (fine pointer) on a screen wider than the phone layout (800 px).
  function desktopPointer() {
    try {
      if (coarsePointer()) return false;
      return !(window.matchMedia && window.matchMedia("(max-width: 800px)").matches);
    } catch (e) { return false; }
  }
  function pinAt(v, pos) {
    var C = S.C, hits = [];
    try { hits = v.scene.drillPick(pos, 12, 7, 7) || []; } catch (e) { hits = []; }
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var id = h && (h.id !== undefined ? h.id : (h.primitive && h.primitive.id));
      if (id && id instanceof C.Entity && id.position && C.defined(id.position.getValue(v.clock.currentTime))) return id;
    }
    return null;
  }
  function onDesktopDoubleClick(click) {
    var v = S.viewer;
    if (!v || !S.active) { if (S.dblDefault) S.dblDefault(click); return; }
    if (!desktopPointer()) { if (S.dblDefault) S.dblDefault(click); return; }
    var ent = pinAt(v, click.position);
    releaseTracking(v);
    if (!ent) return;
    try { v.selectedEntity = ent; } catch (e) { /* selection is optional */ }
    try {
      var p = v.flyTo(ent, { duration: 0.8 });
      var done = function () { releaseTracking(v); v.scene.requestRender(); };
      if (p && typeof p.then === "function") p.then(done, done); else done();
    } catch (e) { releaseTracking(v); }
  }
  function installDoubleClick(viewer) {
    var C = S.C;
    if (!C || !viewer.screenSpaceEventHandler) return;
    var type = C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK;
    S.dblDefault = viewer.screenSpaceEventHandler.getInputAction(type) || null;
    viewer.screenSpaceEventHandler.setInputAction(onDesktopDoubleClick, type);
  }

  // Called by flat-earth-boot.js once these files have loaded.
  function attach(viewer, host, opts) {
    if (!viewer) return false;
    if (S.viewer) return S.viewer === viewer;
    try {
      S.C = window.Cesium;
      adopt(viewer, host);
      S.viewer = viewer; S.opts = opts || {};
      hookAdds();
      installGuards();
      installDoubleClick(viewer);
      viewer.scene.preRender.addEventListener(onPreRender);
      viewer.scene.morphStart.addEventListener(function () { if (S.active && !S.busy) exit("3d"); });
      addUi();
      return true;
    } catch (e) { console.warn("Flat Earth attach failed", e); S.error = String(e && e.message || e); S.viewer = null; return false; }
  }

  window.GsaFlatEarth = {
    attach: attach, enter: enter, exit: exit,
    isActive: function () { return S.active; },
    isAttached: function () { return !!S.viewer; },
    setBasemap: setBasemap, lonLatAt: lonLatAt,
    viewer: function () { return S.viewer; },
    stats: function () {
      return { active: S.active, error: S.error, tiles: S.tiles, tilesError: S.tilesError, shapesTracked: S.recs.size,
        paused: S.hidden.size, hiddenPrimitives: S.stats.hiddenPrimitives, headingIcons: S.rot.size, night: !!S.night,
        built: Object.assign({}, S.stats) };
    },
    proj: P, geom: G,
    setGrid: setGrid,
    gridOn: gridOn,
    setTilt: setTilt,
    tilt: tiltDeg,
    _state: function () { return S; }
  };
})();
