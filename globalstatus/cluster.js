/* Shared pin clustering and cluster-click zoom-to-fit (GsaCluster).
 *
 * Every clustered layer — current and future — should use this helper so a
 * cluster click frames every pin in the group, not a fixed zoom step. The
 * shared LEFT_CLICK handler in cesium.js calls GsaCluster.handleClick()
 * first. New layers should either:
 *   - build clusters with GsaCluster.group() and tag picks with
 *     GsaCluster.tag(group, extra), or
 *   - use GsaCluster.bind() for draw / pick / cull / redraw.
 * Do not add a per-layer cluster-click flyTo.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";

  const CLUSTER_PX = 64;
  // The one grouping setting. Pins group only while the camera is higher than
  // unclusterM metres; lower than that every pin shows on its own.
  //   120000        group when far out, split when close (the old behaviour)
  //   Infinity      never group by distance: every pin always shows
  //   0             always group by distance, however close the camera is
  // Now Infinity: no pin is ever grouped, every pin shows on its own (Will, t719u).
  // Pins on one spot are drawn on top of each other; a tap on them opens a list (see pick).
  // sameSpotBundle: true turns on a counted pin for pins on one spot (about 11 m).
  // Change at runtime with GsaCluster.settings.unclusterM = n, then redraw.
  const settings = { unclusterM: Infinity, sameSpotBundle: false };
  const DEFAULT_SCALE = 2.4;
  const DEFAULT_MIN_RANGE = 3000;
  // Pins closer together than this share one spot: zooming cannot pull them apart.
  const SAME_SPOT_DEG = 0.0001; // about 11 m
  const SAME_SPOT_M = 150;
  const DEFAULT_DURATION = 0.8;

  function C() { return root.Cesium; }
  const binds = []; // each bound layer's moveEnd redraw
  const scopedRedraws = [];
  let scopeHooked = false;
  function hookScopePins() {
    if (scopeHooked) return;
    scopeHooked = true;
    root.addEventListener("gsa-scope-pins", () => {
      for (let i = 0; i < scopedRedraws.length; i += 1) scopedRedraws[i]();
    });
  }

  function cellSize(viewer, opts) {
    if (!viewer) return 10;
    const h = viewer.camera.positionCartographic.height;
    const uncluster = opts && opts.unclusterM != null ? opts.unclusterM : settings.unclusterM;
    if (h < uncluster) return 0;
    const canvas = viewer.scene.canvas;
    const px = Math.max(240, Math.min(canvas.clientWidth || 800, canvas.clientHeight || 800));
    const clusterPx = (opts && opts.clusterPx) || CLUSTER_PX;
    const deg = (clusterPx * h * 1.15) / px / 111000;
    return Math.pow(2, Math.round(Math.log2(Math.max(0.05, Math.min(deg, 32)))));
  }

  // Grid cells, then merge neighbours whose centres ended up close together
  // across a cell edge, so clusters do not sit on top of each other.
  // Each group keeps its member items so zoom-to-fit can frame them.
  function group(items, cell) {
    const listItems = items || [];
    // Fully zoomed in (no cell), pins that sit on the same spot still bundle into one
    // pin with a count, so none hides under another. The tap then opens a list.
    const tiny = !cell;
    if (tiny && !settings.sameSpotBundle) {
      return listItems.map((it) => ({ n: 1, lat: it.lat, lon: it.lon, members: [it], first: it, cy: it.lat, cx: it.lon }));
    }
    if (tiny) cell = SAME_SPOT_DEG;
    const cells = new Map();
    for (const c of listItems) {
      const k = Math.floor(c.lat / cell) + ":" + Math.floor(c.lon / cell);
      let g = cells.get(k);
      if (!g) { g = { n: 0, lat: 0, lon: 0, members: [], first: c }; cells.set(k, g); }
      g.n += 1;
      g.lat += c.lat;
      g.lon += c.lon;
      g.members.push(c);
    }
    const list = Array.from(cells.values());
    for (const g of list) { g.cy = g.lat / g.n; g.cx = g.lon / g.n; }
    if (tiny || list.length > 1500) return list;
    list.sort((a, b) => b.n - a.n);
    const kept = [];
    const near = cell * 0.9;
    for (const g of list) {
      let into = null;
      for (const k of kept) {
        const dx = (g.cx - k.cx) * Math.cos(k.cy * Math.PI / 180);
        if (Math.abs(g.cy - k.cy) < near && Math.abs(dx) < near) { into = k; break; }
      }
      if (!into) { kept.push(g); continue; }
      into.n += g.n;
      into.lat += g.lat;
      into.lon += g.lon;
      for (let i = 0; i < g.members.length; i += 1) into.members.push(g.members[i]);
    }
    for (const g of kept) { g.cy = g.lat / g.n; g.cx = g.lon / g.n; }
    return kept;
  }

  // Tag a pick id as a shared cluster so GsaCluster.handleClick / zoomToFit
  // will frame group.members. extra is merged onto the id (layer flags, etc.).
  function tag(group, extra) {
    const id = {
      cluster: true,
      n: group.n,
      lat: group.cy,
      lon: group.cx,
      members: group.members,
    };
    if (extra) Object.assign(id, extra);
    return id;
  }

  function isCluster(hit) {
    return !!(hit && hit.cluster && (hit.members || (Number.isFinite(hit.lat) && Number.isFinite(hit.lon))));
  }

  function cartesiansOf(members) {
    const Cesium = C();
    const out = [];
    const list = members || [];
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
      if (p.pos && p.pos.x != null) { out.push(p.pos); continue; }
      if (p.x != null && p.y != null && p.z != null) { out.push(p); continue; }
      if (Number.isFinite(p.lon) && Number.isFinite(p.lat)) {
        out.push(Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 0));
      }
    }
    return out;
  }

  // Frame every member of the cluster in the view (zoom-to-fit).
  function zoomToFit(viewer, members, opts) {
    if (!viewer || !C()) return false;
    const Cesium = C();
    const pts = cartesiansOf(members);
    if (!pts.length) return false;
    // Redraw right when the flight lands so bundles split at once.
    const landed = () => { for (let i = 0; i < binds.length; i += 1) { try { binds[i](); } catch (e) { /* a layer's redraw failed */ } } };
    const duration = (opts && opts.duration != null) ? opts.duration : DEFAULT_DURATION;
    const scale = (opts && opts.scale) || DEFAULT_SCALE;
    const minRange = (opts && opts.minRange) || DEFAULT_MIN_RANGE;
    if (pts.length === 1) {
      const carto = Cesium.Cartographic.fromCartesian(pts[0]);
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, Math.max(minRange, 25000)),
        duration, complete: landed,
      });
      return true;
    }
    const sphere = Cesium.BoundingSphere.fromPoints(pts);
    if (!sphere || !Number.isFinite(sphere.radius)) return false;
    const heading = viewer.camera.heading;
    const range = Math.max(sphere.radius * scale, minRange);
    viewer.camera.flyToBoundingSphere(sphere, {
      duration,
      complete: landed,
      offset: new Cesium.HeadingPitchRange(heading, -Math.PI / 2, range),
    });
    return true;
  }

  // Radius in metres of the smallest sphere around the members.
  function spreadM(members) {
    const Cesium = C();
    const pts = cartesiansOf(members);
    if (pts.length < 2) return 0;
    const sphere = Cesium.BoundingSphere.fromPoints(pts);
    return sphere && Number.isFinite(sphere.radius) ? sphere.radius : 0;
  }

  // A layer registers a list opener here (GsaCluster.onSameSpot = fn(hit, members)).
  // It runs when a tapped bundle sits on one spot, where zooming cannot split it.
  function activate(viewer, hit) {
    const members = hit.members && hit.members.length ? hit.members : [{ lat: hit.lat, lon: hit.lon }];
    if (members.length > 1 && spreadM(members) < SAME_SPOT_M) {
      zoomToFit(viewer, members, { minRange: 2500 });
      if (typeof root.GsaCluster.onSameSpot === "function") root.GsaCluster.onSameSpot(hit, members);
      return true;
    }
    return zoomToFit(viewer, members);
  }

  function pickCluster(position, viewer) {
    if (!viewer || !position) return null;
    const hits = viewer.scene.drillPick(position, 8, 10, 10) || [];
    for (let i = 0; i < hits.length; i += 1) {
      const id = hits[i] && hits[i].id;
      if (isCluster(id)) return id;
    }
    return null;
  }

  // Shared LEFT_CLICK entry: if the tap is a tagged cluster, zoom to fit it.
  // Returns true when the click was handled.
  function handleClick(position, viewer) {
    const hit = pickCluster(position, viewer);
    if (!hit) return false;
    return activate(viewer, hit);
  }

  function bind(opts) {
    const st = { prims: new Map(), lastCell: null, dirty: true, lastCam: { x: 0, y: 0, z: 0 }, attached: false };
    const viewerOf = () => (opts && typeof opts.viewer === "function" ? opts.viewer() : opts && opts.viewer);

    function sources() { return (opts.sources && opts.sources()) || []; }

    function remove(key) {
      const v = viewerOf();
      const p = st.prims.get(key);
      if (p && v && !v.isDestroyed()) {
        v.scene.primitives.remove(p.points);
        v.scene.primitives.remove(p.labels);
      }
      st.prims.delete(key);
      if (typeof opts.onPrims === "function") opts.onPrims(key, null);
    }

    function prims(key) {
      let p = st.prims.get(key);
      if (p) return p;
      const v = viewerOf();
      const Cesium = C();
      p = {
        points: v.scene.primitives.add(new Cesium.PointPrimitiveCollection()),
        labels: v.scene.primitives.add(new Cesium.LabelCollection()),
      };
      st.prims.set(key, p);
      if (typeof opts.onPrims === "function") opts.onPrims(key, p);
      return p;
    }

    function draw() {
      const v = viewerOf();
      if (!v) return;
      const Cesium = C();
      const cell = cellSize(v, opts);
      st.lastCell = cell;
      st.dirty = false;
      const outline = Cesium.Color.fromCssColorString("#0b1218");
      const white = Cesium.Color.fromCssColorString("#f1f5f9");
      const present = {};
      for (const src of sources()) {
        if (!src || !src.key || !src.items || !src.items.length) continue;
        present[src.key] = true;
        const p = prims(src.key);
        p.points.removeAll();
        p.labels.removeAll();
        const color = Cesium.Color.fromCssColorString(src.color || "#60a5fa");
        let items = src.items;
        // LAYER SCOPE: surveillance and live-cam pins follow the same circle as the
        // standard layers. The check reads the current miles, so a radius change redraws now.
        if (opts.obeyScope && root.GsaNearby && typeof root.GsaNearby.keepsPin === "function") {
          const scopeKey = src.scopeKey || opts.scopeKey || src.key;
          items = items.filter((it) => root.GsaNearby.keepsPin(scopeKey, it.lat, it.lon));
        }
        if (!items.length) continue;
        const groups = group(items, cell);
        for (const g of groups) {
          if (g.n === 1) {
            const item = g.first;
            const pos = item.pos || Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 0);
            const id = src.pinId ? src.pinId(item) : { pin: item };
            p.points.add({
              position: pos, color, pixelSize: src.pinSize || 9,
              outlineColor: outline, outlineWidth: 1.5,
              disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
            });
            continue;
          }
          const lat = g.cy;
          const lon = g.cx;
          const pos = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
          const size = Math.min(34, 15 + Math.log10(g.n) * 7);
          const extra = src.clusterExtra ? src.clusterExtra(g) : { layerKey: src.key };
          const id = tag(g, extra);
          p.points.add({
            position: pos, color: color.withAlpha(0.9), pixelSize: size,
            outlineColor: outline, outlineWidth: 2,
            disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
          });
          p.labels.add({
            position: pos,
            text: g.n >= 1000 ? (g.n / 1000).toFixed(g.n >= 10000 ? 0 : 1) + "k" : String(g.n),
            font: "600 11px ui-monospace, SFMono-Regular, Menlo, monospace",
            fillColor: Cesium.Color.fromCssColorString("#0b1218"),
            outlineColor: white, outlineWidth: 0, style: Cesium.LabelStyle.FILL,
            horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
            verticalOrigin: Cesium.VerticalOrigin.CENTER,
            disableDepthTestDistance: Number.POSITIVE_INFINITY, id,
          });
        }
      }
      for (const key of Array.from(st.prims.keys())) {
        if (!present[key]) remove(key);
      }
      cullNow();
      if (v.scene.requestRender) v.scene.requestRender();
    }

    // Horizon test on a point raised a little, so pins on hills or near the edge of a
    // tilted view are not dropped while their ground is still in sight.
    const liftTmp = {};
    function lifted(occ, p) {
      const Cesium = C();
      const len = Cesium.Cartesian3.magnitude(p);
      return occ.isPointVisible(Cesium.Cartesian3.multiplyByScalar(p, 1 + 4000 / (len || 6378137), liftTmp.v || (liftTmp.v = new Cesium.Cartesian3())));
    }

    function cullNow() {
      const v = viewerOf();
      if (!v) return;
      const Cesium = C();
      const flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
      const occ = st.occ || (st.occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
      occ.cameraPosition = v.camera.positionWC;
      st.prims.forEach((p) => {
        for (let i = 0, n = p.points.length; i < n; i += 1) {
          const q = p.points.get(i);
          q.show = flat || lifted(occ, q.position);
        }
        for (let i = 0, n = p.labels.length; i < n; i += 1) {
          const q = p.labels.get(i);
          q.show = flat || lifted(occ, q.position);
        }
      });
    }

    function onFrame() {
      if (!st.prims.size) return;
      const v = viewerOf();
      if (!v) return;
      const c = v.camera.positionWC;
      if (c.x === st.lastCam.x && c.y === st.lastCam.y && c.z === st.lastCam.z && !st.dirty) return;
      st.lastCam.x = c.x; st.lastCam.y = c.y; st.lastCam.z = c.z;
      cullNow();
    }

    function onMoveEnd() {
      if (!sources().length && !st.prims.size) return;
      if (st.dirty || cellSize(viewerOf(), opts) !== st.lastCell) draw();
    }

    function markDirty() { st.dirty = true; }

    function pick(position) {
      const v = viewerOf();
      if (!v || !st.prims.size) return null;
      const hits = v.scene.drillPick(position, 8, 10, 10) || [];
      const accept = opts.acceptId || ((id) => !!id && (id.cluster || id.cam || id.pin));
      const found = [];
      for (let i = 0; i < hits.length; i += 1) {
        const id = hits[i] && hits[i].id;
        if (accept(id)) found.push(id);
      }
      if (!found.length) return null;
      if (found[0].cluster) return found[0];
      // Several single pins under one tap (same spot, or too close to tell apart):
      // hand back a bundle so the tap zooms in on them, or lists them if they share a spot.
      const seen = new Set();
      const pinsHit = found.filter((id) => {
        const m = id.cam || id.pin;
        if (!m || seen.has(m)) return false;
        seen.add(m);
        return true;
      });
      if (pinsHit.length > 1) {
        const members = pinsHit.map((id) => id.cam || id.pin);
        const first = pinsHit[0];
        const g = { n: members.length, cy: members[0].lat, cx: members[0].lon, members };
        return tag(g, Object.assign({}, first.lc ? { lc: true } : {}, { layerKey: (first.cam && first.cam.layerKey) || undefined }));
      }
      return found[0];
    }

    function attach() {
      if (st.attached) return;
      const v = viewerOf();
      if (!v || !v.scene) return;
      v.scene.preRender.addEventListener(onFrame);
      v.camera.moveEnd.addEventListener(onMoveEnd);
      st.attached = true;
    }

    function removeAll() {
      for (const key of Array.from(st.prims.keys())) remove(key);
    }

    binds.push(onMoveEnd);
    if (opts.obeyScope) {
      hookScopePins();
      scopedRedraws.push(() => { markDirty(); draw(); });
    }
    return { draw, pick, cull: cullNow, onFrame, onMoveEnd, attach, markDirty, remove, removeAll, primsOf: (key) => st.prims.get(key) };
  }

  root.GsaCluster = {
    settings,
    cellSize,
    group,
    tag,
    isCluster,
    zoomToFit,
    activate,
    handleClick,
    pickCluster,
    bind,
  };
})(window);
