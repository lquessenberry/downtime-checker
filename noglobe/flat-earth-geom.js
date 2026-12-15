/* Global Status: Flat Earth geometry helpers (pure functions, no Cesium).
 *
 * Turns true lon/lat shapes into flat-disc geometry for the north-polar azimuthal
 * equidistant view (see flat-earth-proj.js for the projection contract):
 *   - geodesic circles and ellipses (nuke, earthquake, disease, dam-break rings),
 *     built with an ellipsoidal (Vincenty) direct solution and densified adaptively
 *     until each projected chord is within tolerance of the true curve;
 *   - great-circle polylines (flight and satellite tracks) and polygon edges,
 *     densified adaptively in projected space;
 *   - splitting: at +/-180 for lon/lat consumers (splitAntimeridian), and on the disc
 *     wherever a line passes over the South Pole (the only seam this projection has);
 *   - pole-enclosing polygons: a ring around the South Pole becomes the rim circle with
 *     the ring as a hole; a ring around the North Pole stays a plain disc-shaped ring;
 *   - clipping at the 90S rim: nothing is ever placed outside rho <= RIM.
 * Outputs are aeqd meters {x, y}; flat-earth-mode.js converts them to scene positions.
 *
 * Original code for this project. The adaptive densify idea follows the common
 * approach in d3-geo's resample (ISC) but no d3 code is copied.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./flat-earth-proj.js"));
  else root.GsaFlatGeom = factory(root.GsaFlatProj);
})(typeof self !== "undefined" ? self : this, function (P) {
  "use strict";
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var A = P.A, F = P.F, B = A * (1 - F);

  // Vincenty direct on WGS84: start lon/lat (deg), azimuth (deg from north, clockwise),
  // distance (m) -> {lon, lat} degrees.
  function direct(lon1, lat1, azDeg, s) {
    var a1 = azDeg * D2R, sa1 = Math.sin(a1), ca1 = Math.cos(a1);
    var tanU1 = (1 - F) * Math.tan(lat1 * D2R);
    var cU1 = 1 / Math.sqrt(1 + tanU1 * tanU1), sU1 = tanU1 * cU1;
    var s1 = Math.atan2(tanU1, ca1);
    var sa = cU1 * sa1, c2a = 1 - sa * sa;
    var u2 = c2a * (A * A - B * B) / (B * B);
    var AA = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
    var BB = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
    var sig = s / (B * AA), sigP, c2sm, ss, cs, it = 0;
    do {
      c2sm = Math.cos(2 * s1 + sig); ss = Math.sin(sig); cs = Math.cos(sig);
      var ds = BB * ss * (c2sm + BB / 4 * (cs * (-1 + 2 * c2sm * c2sm) - BB / 6 * c2sm * (-3 + 4 * ss * ss) * (-3 + 4 * c2sm * c2sm)));
      sigP = sig; sig = s / (B * AA) + ds;
    } while (Math.abs(sig - sigP) > 1e-12 && ++it < 200);
    c2sm = Math.cos(2 * s1 + sig); ss = Math.sin(sig); cs = Math.cos(sig);
    var t = sU1 * ss - cU1 * cs * ca1;
    var lat2 = Math.atan2(sU1 * cs + cU1 * ss * ca1, (1 - F) * Math.sqrt(sa * sa + t * t));
    var lam = Math.atan2(ss * sa1, cU1 * cs - sU1 * ss * ca1);
    var C = F / 16 * c2a * (4 + F * (4 - 3 * c2a));
    var L = lam - (1 - C) * F * sa * (sig + C * ss * (c2sm + C * cs * (-1 + 2 * c2sm * c2sm)));
    return { lon: P.normLon(lon1 + L * R2D), lat: lat2 * R2D };
  }

  function dist2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }

  // Radius of an ellipse (semi-axes a, b; rotation counter-clockwise from north, as
  // Cesium's EllipseGraphics) toward compass bearing az (deg).
  function ellipseRadius(a, b, rotDeg, az) {
    if (!(b > 0) || a === b) return a;
    // Cesium: semi-major axis lies along north rotated counter-clockwise by rotation.
    var t = (az + rotDeg) * D2R;
    var c = Math.cos(t), s = Math.sin(t);
    return a * b / Math.sqrt(b * b * c * c + a * a * s * s);
  }

  // Geodesic circle or ellipse -> closed ring of true {lon, lat} (first point not repeated).
  // opts: semiMinor (m), rotation (deg), tol (projected meters), minPoints, maxDepth.
  function geodesicRing(lon, lat, radius, opts) {
    opts = opts || {};
    var minor = opts.semiMinor > 0 ? opts.semiMinor : radius;
    var rot = opts.rotation || 0;
    var r = Math.min(Math.max(radius, 0), P.POLE_TO_POLE * 0.9999);
    var tol = opts.tol > 0 ? opts.tol : Math.max(5, Math.min(r * 0.0015, 2500));
    var n0 = Math.max(opts.minPoints || 72, 8), depthMax = opts.maxDepth || 7;
    function at(az) {
      var ll = direct(lon, lat, az, ellipseRadius(r, Math.min(minor, P.POLE_TO_POLE * 0.9999), rot, az));
      ll.az = az; ll.p = P.forward(ll.lon, ll.lat); return ll;
    }
    var out = [];
    function refine(a, b, depth) {
      var m = at((a.az + b.az) / 2);
      var mid = { x: (a.p.x + b.p.x) / 2, y: (a.p.y + b.p.y) / 2 };
      if (depth < depthMax && dist2(m.p, mid) > tol * tol) { refine(a, m, depth + 1); refine(m, b, depth + 1); }
      else out.push(b);
    }
    var pts = [];
    for (var i = 0; i <= n0; i++) pts.push(at(360 * i / n0));
    out.push(pts[0]);
    for (var k = 0; k < n0; k++) refine(pts[k], pts[k + 1], 0);
    out.pop(); // last equals first
    return out.map(function (q) { return { lon: q.lon, lat: q.lat }; });
  }

  // Unit vector helpers (spherical great circle; geodetic lat used directly, which is
  // well within display tolerance for interpolation between two known vertices).
  function vec(ll) { var la = ll.lat * D2R, lo = ll.lon * D2R; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; }
  function unvec(v) { return { lon: Math.atan2(v[1], v[0]) * R2D, lat: Math.atan2(v[2], Math.sqrt(v[0] * v[0] + v[1] * v[1])) * R2D }; }
  function slerp(a, b, t, ang) {
    if (ang < 1e-12) return a.slice();
    var s = Math.sin(ang), wa = Math.sin((1 - t) * ang) / s, wb = Math.sin(t * ang) / s;
    return [wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]];
  }
  function angleBetween(a, b) {
    var cx = a[1] * b[2] - a[2] * b[1], cy = a[2] * b[0] - a[0] * b[2], cz = a[0] * b[1] - a[1] * b[0];
    return Math.atan2(Math.sqrt(cx * cx + cy * cy + cz * cz), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  }

  // Densify one great-circle edge a->b ({lon,lat}); returns points after a, ending at b.
  function densifyEdge(a, b, opts) {
    var tol = (opts && opts.tol) || 1000, maxStep = ((opts && opts.maxStepDeg) || 2) * D2R, depthMax = 8;
    var va = vec(a), vb = vec(b), ang = angleBetween(va, vb);
    if (ang < 1e-12) return [{ lon: b.lon, lat: b.lat }];
    if (Math.abs(ang - Math.PI) < 1e-9) return [{ lon: b.lon, lat: b.lat }]; // antipodal: no unique path
    var n = Math.max(1, Math.ceil(ang / maxStep));
    var out = [];
    function pt(t) { var ll = unvec(slerp(va, vb, t, ang)); ll.t = t; ll.p = P.forward(ll.lon, ll.lat); return ll; }
    function refine(p, q, depth) {
      var m = pt((p.t + q.t) / 2);
      var mid = { x: (p.p.x + q.p.x) / 2, y: (p.p.y + q.p.y) / 2 };
      if (depth < depthMax && dist2(m.p, mid) > tol * tol) { refine(p, m, depth + 1); refine(m, q, depth + 1); }
      else out.push(q);
    }
    var prev = pt(0);
    for (var i = 1; i <= n; i++) { var cur = pt(i / n); refine(prev, cur, 0); prev = cur; }
    out[out.length - 1] = { lon: b.lon, lat: b.lat, p: P.forward(b.lon, b.lat) };
    return out.map(function (q) { return { lon: q.lon, lat: q.lat }; });
  }

  function densifyLine(lls, opts) {
    if (!lls.length) return [];
    var out = [{ lon: lls[0].lon, lat: lls[0].lat }];
    for (var i = 1; i < lls.length; i++) { var seg = densifyEdge(lls[i - 1], lls[i], opts); for (var j = 0; j < seg.length; j++) out.push(seg[j]); }
    return out;
  }

  // Split a lon/lat line where it crosses +/-180 (for lon/lat consumers). The crossing
  // latitude is taken on the great circle between the two vertices.
  function splitAntimeridian(lls) {
    var parts = [], cur = [];
    for (var i = 0; i < lls.length; i++) {
      var p = lls[i];
      if (cur.length) {
        var q = cur[cur.length - 1];
        if (Math.abs(p.lon - q.lon) > 180) {
          var vq = vec(q), vp = vec(p);
          // Plane of the 180 meridian is y = 0 with x < 0; find t where y crosses 0.
          var t = vq[1] / (vq[1] - vp[1]);
          var ang = angleBetween(vq, vp);
          var c = unvec(slerp(vq, vp, t, ang));
          var latc = c.lat, sideQ = q.lon > 0 ? 180 : -180;
          cur.push({ lon: sideQ, lat: latc });
          parts.push(cur);
          cur = [{ lon: -sideQ, lat: latc }];
        }
      }
      cur.push({ lon: p.lon, lat: p.lat });
    }
    if (cur.length) parts.push(cur);
    return parts;
  }

  var SOUTH_SEAM_LAT = -80; // only lines this far south can jump across the disc

  // Project a polyline to disc meters, densified, split where it crosses the South
  // Pole seam, and clipped at the rim. Returns an array of parts (arrays of {x,y}).
  function projectLine(lls, opts) {
    var dense = (opts && opts.densify === false) ? lls : densifyLine(lls, opts);
    var parts = [], cur = [], prev = null;
    for (var i = 0; i < dense.length; i++) {
      var ll = dense[i];
      if (ll.lat <= -90 + 1e-9) { if (cur.length > 1) parts.push(cur); cur = []; prev = null; continue; }
      var p = P.forward(ll.lon, ll.lat);
      if (prev) {
        var jump = Math.sqrt(dist2(p, prev.p)) > P.RIM * 0.5;
        var dAng = Math.abs(P.normLon(ll.lon - prev.ll.lon));
        if (jump || (ll.lat < SOUTH_SEAM_LAT && prev.ll.lat < SOUTH_SEAM_LAT && dAng > 90)) {
          if (cur.length > 1) parts.push(cur);
          cur = [];
        }
      }
      cur.push(p); prev = { p: p, ll: ll };
    }
    if (cur.length > 1) parts.push(cur);
    return parts;
  }

  // Total longitude winding of a closed ring (degrees); about +/-360 if it encircles a pole.
  function lonWinding(ring) {
    var w = 0;
    for (var i = 0; i < ring.length; i++) {
      var a = ring[i], b = ring[(i + 1) % ring.length];
      w += P.normLon(b.lon - a.lon);
    }
    return w;
  }

  function rimRing(n) {
    var out = [], r = P.RIM * (1 - 1e-9);
    for (var i = 0; i < n; i++) { var t = 2 * Math.PI * i / n; out.push({ x: r * Math.sin(t), y: -r * Math.cos(t) }); }
    return out;
  }

  function projectRing(ring, opts) {
    var closed = ring.concat([ring[0]]);
    var dense = densifyLine(closed, opts);
    dense.pop();
    var out = [];
    for (var i = 0; i < dense.length; i++) {
      var ll = dense[i];
      out.push(P.forward(ll.lon, Math.max(ll.lat, -90 + 1e-7)));
    }
    return out;
  }

  // Does a closed lon/lat ring contain the South Pole? (Encircles a pole and lies on
  // the southern side; for a ring around a pole the smaller cap is taken as inside.)
  function containsSouthPole(ring) {
    if (Math.abs(lonWinding(ring)) < 180) return false;
    var s = 0; for (var i = 0; i < ring.length; i++) s += ring[i].lat;
    return s / ring.length < 0;
  }

  // Project a polygon (outer ring + holes, lon/lat, rings not closed) to the disc.
  // Returns {outer:[{x,y}], holes:[[{x,y}]]}. South-Pole polygons become rim + hole.
  function projectPolygon(outer, holes, opts) {
    holes = holes || [];
    var southPole = opts && opts.containsSouthPole != null ? !!opts.containsSouthPole : containsSouthPole(outer);
    var o = projectRing(outer, opts);
    var hs = holes.map(function (h) { return projectRing(h, opts); });
    if (southPole) return { outer: rimRing(720), holes: [o].concat(hs), southPole: true };
    return { outer: o, holes: hs, southPole: false };
  }

  // Geodesic circle/ellipse straight to a disc polygon (handles rings over the South Pole).
  function projectCircle(lon, lat, radius, opts) {
    var ring = geodesicRing(lon, lat, radius, opts);
    // Exact test for circles: the South Pole is inside when it is closer than the radius.
    var dS = P.meridianArc(lat * D2R) - P.meridianArc(-Math.PI / 2);
    var o = Object.assign({}, opts || {}, { containsSouthPole: dS < radius, densify: false });
    var proj = ring.map(function (ll) { return P.forward(ll.lon, Math.max(ll.lat, -90 + 1e-7)); });
    if (o.containsSouthPole) return { outer: rimRing(720), holes: [proj], southPole: true, ring: ring };
    return { outer: proj, holes: [], southPole: false, ring: ring };
  }

  // Disc points back to true lon/lat (for Cesium, which projects them itself). Points
  // on the rim are lifted 1e-6 rad off 90S so their longitude survives ECEF.
  function toLonLat(points) {
    var out = [];
    for (var i = 0; i < points.length; i++) {
      var ll = P.inverse(points[i].x, points[i].y);
      if (!ll) continue;
      if (ll.lat < -90 + 5.7e-5) ll.lat = -90 + 5.7e-5;
      out.push(ll);
    }
    return out;
  }

  // Split triangles (indices into points {x,y}) until no edge is longer than maxEdge
  // disc meters. Shared edges share their midpoint, so the mesh stays watertight.
  function subdivideTriangles(points, indices, maxEdge, maxPoints) {
    var pts = points.slice(), tris = Array.prototype.slice.call(indices), cap = maxPoints || 200000;
    var mids = new Map(), max2 = maxEdge * maxEdge;
    function mid(a, b) {
      var key = a < b ? a + "," + b : b + "," + a;
      var m = mids.get(key);
      if (m === undefined) { m = pts.length; pts.push({ x: (pts[a].x + pts[b].x) / 2, y: (pts[a].y + pts[b].y) / 2 }); mids.set(key, m); }
      return m;
    }
    for (var pass = 0; pass < 12; pass++) {
      var next = [], split = false;
      for (var i = 0; i < tris.length; i += 3) {
        var a = tris[i], b = tris[i + 1], c = tris[i + 2];
        var ab = dist2(pts[a], pts[b]), bc = dist2(pts[b], pts[c]), ca = dist2(pts[c], pts[a]);
        if (pts.length < cap && (ab > max2 || bc > max2 || ca > max2)) {
          var m1 = mid(a, b), m2 = mid(b, c), m3 = mid(c, a);
          next.push(a, m1, m3, m1, b, m2, m3, m2, c, m1, m2, m3);
          split = true;
        } else next.push(a, b, c);
      }
      tris = next;
      if (!split) break;
    }
    return { points: pts, indices: tris };
  }

  return {
    toLonLat: toLonLat, subdivideTriangles: subdivideTriangles,
    direct: direct, ellipseRadius: ellipseRadius, geodesicRing: geodesicRing,
    densifyEdge: densifyEdge, densifyLine: densifyLine, splitAntimeridian: splitAntimeridian,
    projectLine: projectLine, projectRing: projectRing, projectPolygon: projectPolygon,
    projectCircle: projectCircle, containsSouthPole: containsSouthPole, lonWinding: lonWinding,
    rimRing: rimRing
  };
});
