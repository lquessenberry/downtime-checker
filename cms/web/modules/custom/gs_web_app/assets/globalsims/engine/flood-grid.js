/* Global Status · flood grid (GsaFloodGrid)
 *
 * Shared terrain grid for the flood, storm-surge, and dam-break
 * illustrations. No panel of its own. Public-safety estimate, not a
 * prediction. Levees are not in the elevation.
 */
(function (root) {
  "use strict";

  var EARTH_KM = 6371;
  var MAX_KM = 120;
  var MAX_CELLS = 256;
  var PHONE_CELLS = 160;
  var TERRAIN_URL = "https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer";
  var CLASSES = [
    { id: "shallow", lo: 0, hi: 0.5, label: "Under 0.5 m" },
    { id: "wade", lo: 0.5, hi: 2, label: "0.5 to 2 m" },
    { id: "deep", lo: 2, hi: 5, label: "2 to 5 m" },
    { id: "severe", lo: 5, hi: Infinity, label: "Over 5 m" }
  ];
  var NOTES = [
    "Illustrative estimate for public-safety education, not a prediction.",
    "Heights come from the ArcGIS elevation service, with Cesium World Terrain as the fallback. A sampled height can be off by several metres, so a thin sheet of water is the least certain part.",
    "The grid does not include levees, seawalls, or tide gates. Low land behind one of those can draw as flooded when it would stay dry, or the reverse.",
    "Water spreads only through cells connected to the sea, or to a seed you pass in. A low hollow with no connection stays dry.",
    "Deaths are a wide range by depth. The 2008 Journal of Flood Risk Management lognormal constants could not be read from an open copy, so this is not that fitted curve. A faster rise uses the high side of the range.",
    "Building loss is a wide range by depth, in the manner of a FEMA Hazus and U.S. Army Corps of Engineers depth-damage table. The foot-by-foot percentages were not in the Hazus Flood Model Technical Manual pages that could be read, so the shares are not a copied table. The manual does say a one-story contents function from the New Orleans District reaches about 91 percent at 5 feet. That figure is not used as a structure share here."
  ];

  function kmNorth(lat1, lat2) {
    return Math.abs(lat2 - lat1) * Math.PI / 180 * EARTH_KM;
  }
  function kmEast(lon1, lon2, lat) {
    return Math.abs(lon2 - lon1) * Math.PI / 180 * EARTH_KM * Math.cos(lat * Math.PI / 180);
  }
  function planGrid(bbox, maxCells) {
    var cap = Math.max(2, Math.min(MAX_CELLS, maxCells || MAX_CELLS));
    var west = Number(bbox.west);
    var east = Number(bbox.east);
    var south = Number(bbox.south);
    var north = Number(bbox.north);
    if (!(east > west) || !(north > south)) throw new Error("bbox is empty");
    var midLat = (south + north) / 2;
    var widthKm = kmEast(west, east, midLat);
    var heightKm = kmNorth(south, north);
    var clamped = false;
    if (widthKm > MAX_KM) {
      var halfLon = (MAX_KM / widthKm) * (east - west) / 2;
      var lonMid = (west + east) / 2;
      west = lonMid - halfLon;
      east = lonMid + halfLon;
      widthKm = MAX_KM;
      clamped = true;
    }
    if (heightKm > MAX_KM) {
      var halfLat = (MAX_KM / heightKm) * (north - south) / 2;
      var latMid = (south + north) / 2;
      south = latMid - halfLat;
      north = latMid + halfLat;
      heightKm = MAX_KM;
      clamped = true;
    }
    var cellKm = Math.max(widthKm, heightKm) / cap;
    var cols = Math.max(2, Math.min(cap, Math.round(widthKm / cellKm)));
    var rows = Math.max(2, Math.min(cap, Math.round(heightKm / cellKm)));
    return {
      west: west, east: east, south: south, north: north,
      cols: cols, rows: rows, widthKm: widthKm, heightKm: heightKm,
      cellKm: cellKm, clamped: clamped, maxCells: cap
    };
  }
  function cellCenter(grid, col, row) {
    return {
      lon: grid.west + (col + 0.5) / grid.cols * (grid.east - grid.west),
      lat: grid.north - (row + 0.5) / grid.rows * (grid.north - grid.south)
    };
  }
  function cellAreaKm2(grid, row) {
    var lat = cellCenter(grid, 0, row).lat;
    var dLat = (grid.north - grid.south) / grid.rows;
    var dLon = (grid.east - grid.west) / grid.cols;
    var next = Math.min(90, lat + dLat / 2);
    var prev = Math.max(-90, lat - dLat / 2);
    return kmEast(0, dLon, lat) * kmNorth(prev, next);
  }
  function fillHeights(heights, cols, rows, levelM, opts) {
    opts = opts || {};
    var sea = opts.seaLevel == null ? 0 : opts.seaLevel;
    var n = cols * rows;
    var flooded = new Uint8Array(n);
    var depth = new Float32Array(n);
    var queue = [];
    function open(i) {
      if (i < 0 || i >= n || flooded[i]) return;
      var h = heights[i];
      if (h !== h || !(h < levelM)) return;
      flooded[i] = 1;
      depth[i] = levelM - h;
      queue.push(i);
    }
    var seeds = opts.seeds || [];
    for (var s = 0; s < seeds.length; s += 1) {
      var seed = seeds[s];
      open(typeof seed === "number" ? seed : seed.row * cols + seed.col);
    }
    if (opts.sea !== false) {
      var edge, c, r;
      for (c = 0; c < cols; c += 1) {
        edge = heights[c];
        if (edge === edge && edge <= sea) open(c);
        edge = heights[(rows - 1) * cols + c];
        if (edge === edge && edge <= sea) open((rows - 1) * cols + c);
      }
      for (r = 0; r < rows; r += 1) {
        edge = heights[r * cols];
        if (edge === edge && edge <= sea) open(r * cols);
        edge = heights[r * cols + cols - 1];
        if (edge === edge && edge <= sea) open(r * cols + cols - 1);
      }
    }
    var k = 0;
    while (k < queue.length) {
      var i = queue[k];
      k += 1;
      var col = i % cols;
      var row = (i - col) / cols;
      if (col > 0) open(i - 1);
      if (col + 1 < cols) open(i + 1);
      if (row > 0) open(i - cols);
      if (row + 1 < rows) open(i + cols);
    }
    return { depth: depth, flooded: flooded };
  }
  function tileLayout(cols, rows) {
    var best = { across: 1, down: 1, waste: Infinity };
    var aspect = cols / Math.max(1, rows);
    var a, b;
    for (a = 1; a <= 24; a += 1) {
      for (b = 1; a * b <= 24 && b <= 24; b += 1) {
        var waste = Math.abs(a / b - aspect);
        if (waste < best.waste) best = { across: a, down: b, waste: waste };
      }
    }
    return { across: best.across, down: best.down, tiles: best.across * best.down };
  }
  function classOf(depthM) {
    if (!(depthM > 0)) return null;
    for (var i = 0; i < CLASSES.length; i += 1) {
      if (depthM >= CLASSES[i].lo && depthM < CLASSES[i].hi) return CLASSES[i].id;
    }
    return CLASSES[CLASSES.length - 1].id;
  }
  function fatalityFraction(depthM, rise) {
    var d = Math.max(0, Number(depthM) || 0);
    var lo = 0;
    var hi = 0;
    if (d >= 0.3 && d < 1) { lo = 0.0002; hi = 0.02; }
    else if (d >= 1 && d < 2) { lo = 0.001; hi = 0.08; }
    else if (d >= 2 && d < 5) { lo = 0.01; hi = 0.25; }
    else if (d >= 5) { lo = 0.03; hi = 0.6; }
    else if (d > 0) { lo = 0; hi = 0.002; }
    if (rise === "fast") {
      lo = Math.min(0.8, lo * 2);
      hi = Math.min(0.8, Math.max(hi * 1.25, lo));
    } else if (rise === "slow") {
      hi = hi * 0.5;
      lo = Math.min(lo, hi);
    }
    return { lo: lo, hi: hi, wide: true };
  }
  function structureFraction(depthM) {
    var d = Math.max(0, Number(depthM) || 0);
    if (d <= 0) return { lo: 0, hi: 0 };
    if (d < 0.3) return { lo: 0, hi: 0.15 };
    if (d < 1) return { lo: 0.05, hi: 0.4 };
    if (d < 2) return { lo: 0.15, hi: 0.65 };
    if (d < 4) return { lo: 0.3, hi: 0.85 };
    return { lo: 0.4, hi: 0.9 };
  }
  function buildingShares(depthM) {
    var loss = structureFraction(depthM);
    return {
      destLo: loss.lo * 0.25,
      destHi: Math.min(0.85, loss.hi * 0.55),
      dmgLo: loss.lo * 0.5,
      dmgHi: Math.min(0.95, loss.hi),
      repairLo: 0.1,
      repairHi: 0.45
    };
  }
  function paintRgba(depth, cols, rows) {
    var data = new Uint8ClampedArray(cols * rows * 4);
    var i, o, t;
    for (i = 0; i < cols * rows; i += 1) {
      if (!(depth[i] > 0)) continue;
      t = Math.min(1, depth[i] / 5);
      o = i * 4;
      data[o] = 47;
      data[o + 1] = 111;
      data[o + 2] = 237;
      data[o + 3] = Math.round(70 + 150 * t);
    }
    return data;
  }
  function ringFor(grid, c0, c1, r0, r1) {
    var west = grid.west + c0 / grid.cols * (grid.east - grid.west);
    var east = grid.west + c1 / grid.cols * (grid.east - grid.west);
    var north = grid.north - r0 / grid.rows * (grid.north - grid.south);
    var south = grid.north - r1 / grid.rows * (grid.north - grid.south);
    return [[west, south], [east, south], [east, north], [west, north], [west, south]];
  }

  var model = {
    MAX_KM: MAX_KM,
    MAX_CELLS: MAX_CELLS,
    PHONE_CELLS: PHONE_CELLS,
    CLASSES: CLASSES,
    NOTES: NOTES,
    planGrid: planGrid,
    cellCenter: cellCenter,
    cellAreaKm2: cellAreaKm2,
    fillHeights: fillHeights,
    tileLayout: tileLayout,
    classOf: classOf,
    fatalityFraction: fatalityFraction,
    structureFraction: structureFraction,
    buildingShares: buildingShares,
    paintRgba: paintRgba,
    ringFor: ringFor,
    cellsForWidth: cellsForWidth
  };

  root.GsaFloodGrid = { model: model };
  if (typeof document === "undefined") return;

  var state = { grid: null, filled: null, layer: null, viewer: null };

  function cesium() { return root.Cesium; }
  function viewer() {
    if (state.viewer) return state.viewer;
    try {
      if (root.GsaInfra && root.GsaInfra.viewer) return root.GsaInfra.viewer();
    } catch (e) { /* the globe is not up yet */ }
    return null;
  }
  function cellsForWidth(width) {
    return width < 800 ? PHONE_CELLS : MAX_CELLS;
  }
  function maxCells() {
    return cellsForWidth(root.innerWidth || 1000);
  }
  function worldProvider(C) {
    if (C.Terrain && typeof C.Terrain.fromWorldTerrain === "function") {
      var terrain = C.Terrain.fromWorldTerrain({ requestVertexNormals: false, requestWaterMask: true });
      if (terrain.ready && terrain.provider) return Promise.resolve(terrain.provider);
      return new Promise(function (resolve, reject) {
        var done = false;
        var offReady = function () {};
        var offError = function () {};
        function finish(err, provider) {
          if (done) return;
          done = true;
          offReady();
          offError();
          if (err) reject(err);
          else resolve(provider);
        }
        offReady = terrain.readyEvent.addEventListener(function (provider) { finish(null, provider); });
        offError = terrain.errorEvent.addEventListener(function (err) { finish(err || new Error("Cesium terrain failed")); });
        if (terrain.ready && terrain.provider) finish(null, terrain.provider);
      });
    }
    return Promise.resolve(C.CesiumTerrainProvider.fromIonAssetId(1, { requestWaterMask: true }));
  }
  function sample(C, provider, positions, level) {
    // A caller can ask for one terrain level. The finest tiles are the default.
    // A wide window at the finest level asks for hundreds of tiles, one at a time.
    if (typeof level === "number" && level >= 0 && typeof C.sampleTerrain === "function") {
      return C.sampleTerrain(provider, level, positions);
    }
    return C.sampleTerrainMostDetailed(provider, positions);
  }
  async function load(bbox, opts) {
    opts = opts || {};
    var C = cesium();
    if (!C) throw new Error("Cesium is not loaded");
    var grid = planGrid(bbox, opts.maxCells || maxCells());
    var level = typeof opts.level === "number" ? opts.level : null;
    var positions = [];
    var row, col, at;
    for (row = 0; row < grid.rows; row += 1) {
      for (col = 0; col < grid.cols; col += 1) {
        at = cellCenter(grid, col, row);
        positions.push(C.Cartographic.fromDegrees(at.lon, at.lat));
      }
    }
    var source = "arcgis";
    try {
      var arc = await C.ArcGISTiledElevationTerrainProvider.fromUrl(TERRAIN_URL);
      await sample(C, arc, positions, level);
    } catch (err) {
      source = "world";
      var world = await worldProvider(C);
      await sample(C, world, positions, level);
    }
    var heights = positions.map(function (p) {
      var h = p && p.height;
      return h === h ? h : NaN;
    });
    grid.heights = heights;
    grid.source = source;
    grid.level = level;
    state.grid = grid;
    state.filled = null;
    return grid;
  }
  function fill(levelM, opts) {
    var grid = (opts && opts.grid) || state.grid;
    if (!grid || !grid.heights) throw new Error("Load a grid first");
    var filled = fillHeights(grid.heights, grid.cols, grid.rows, levelM, opts || {});
    filled.levelM = levelM;
    state.grid = grid;
    state.filled = filled;
    return filled;
  }
  function paint(depth) {
    var grid = state.grid;
    var C = cesium();
    var v = viewer();
    if (!grid || !C || !v) return Promise.resolve(null);
    var values = depth || (state.filled && state.filled.depth);
    if (!values) return Promise.resolve(null);
    clear();
    var canvas = document.createElement("canvas");
    canvas.width = grid.cols;
    canvas.height = grid.rows;
    var g = canvas.getContext("2d");
    var img = g.createImageData(grid.cols, grid.rows);
    var rgba = paintRgba(values, grid.cols, grid.rows);
    img.data.set(rgba);
    g.putImageData(img, 0, 0);
    return C.SingleTileImageryProvider.fromUrl(canvas.toDataURL("image/png"), {
      rectangle: C.Rectangle.fromDegrees(grid.west, grid.south, grid.east, grid.north)
    }).then(function (provider) {
      if (!viewer()) return null;
      var layer = viewer().imageryLayers.addImageryProvider(provider);
      layer.alpha = 0.85;
      state.layer = layer;
      return layer;
    });
  }
  function clear() {
    var v = viewer();
    if (state.layer && v && v.imageryLayers) {
      try { v.imageryLayers.remove(state.layer, true); } catch (e) { /* already gone */ }
    }
    state.layer = null;
  }
  function reset() {
    clear();
    state.grid = null;
    state.filled = null;
  }
  async function stats(depth) {
    var grid = state.grid;
    var values = depth || (state.filled && state.filled.depth);
    var pop = root.GsaWorldPop;
    if (!grid || !values) throw new Error("Load and fill a grid first");
    var layout = tileLayout(grid.cols, grid.rows);
    var classes = {};
    CLASSES.forEach(function (item) {
      classes[item.id] = { id: item.id, label: item.label, areaKm2: 0, people: 0 };
    });
    var tiles = [];
    var status = "ok";
    var misses = 0;
    var a, b, c0, c1, r0, r1, col, row, idx, area, id, ring, looked, floodedArea, classArea;
    for (b = 0; b < layout.down; b += 1) {
      for (a = 0; a < layout.across; a += 1) {
        c0 = Math.floor(a * grid.cols / layout.across);
        c1 = Math.floor((a + 1) * grid.cols / layout.across);
        r0 = Math.floor(b * grid.rows / layout.down);
        r1 = Math.floor((b + 1) * grid.rows / layout.down);
        floodedArea = 0;
        classArea = {};
        for (row = r0; row < r1; row += 1) {
          area = cellAreaKm2(grid, row);
          for (col = c0; col < c1; col += 1) {
            idx = row * grid.cols + col;
            id = classOf(values[idx]);
            if (!id) continue;
            floodedArea += area;
            classArea[id] = (classArea[id] || 0) + area;
            classes[id].areaKm2 += area;
          }
        }
        if (floodedArea <= 0) continue;
        ring = ringFor(grid, c0, c1, r0, r1);
        looked = { mean: null, status: "skipped" };
        if (pop && pop.densityInPolygon) {
          try {
            looked = await pop.densityInPolygon(ring);
          } catch (err) {
            looked = { mean: null, status: "error" };
          }
        }
        if (!looked || looked.status === "error" || !(looked.mean >= 0)) {
          misses += 1;
          tiles.push({ ring: ring, areaKm2: floodedArea, people: null, status: "error" });
          continue;
        }
        if (looked.status === "partial") status = "partial";
        Object.keys(classArea).forEach(function (key) {
          classes[key].people += looked.mean * classArea[key];
        });
        tiles.push({ ring: ring, areaKm2: floodedArea, people: looked.mean * floodedArea, status: looked.status || "ok" });
      }
    }
    if (tiles.length && misses === tiles.length) status = "error";
    else if (misses) status = "partial";
    var people = 0;
    Object.keys(classes).forEach(function (key) { people += classes[key].people; });
    return {
      status: status,
      people: people,
      classes: CLASSES.map(function (item) { return classes[item.id]; }),
      tiles: tiles,
      tileCount: tiles.length,
      notes: NOTES
    };
  }

  root.GsaFloodGrid = {
    model: model,
    load: load,
    fill: fill,
    paint: paint,
    clear: clear,
    reset: reset,
    stats: stats,
    notes: NOTES,
    state: state
  };
})(typeof window !== "undefined" ? window : globalThis);
