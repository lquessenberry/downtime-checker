/* Global Status · land mask for the simulators.
   Natural Earth land, minor islands and large lakes (public domain), drawn to
   1 arc-minute cells (about 1.85 km) in 10-degree tiles under /geo/land/.
   Only the tiles around a chosen spot are loaded.
   GsaLand.prepare(lon, lat, km) -> Promise, then isLand(lon, lat) and
   area(lon, lat, km, n) -> land connected to the spot by land, with the
   distance over land to each cell. */
(function (root) {
  "use strict";
  var BASE = "/geo/land/";
  var index = null, indexLoad = null;
  var tiles = {}; // key -> Uint8Array (RES*TILE)^2, or Promise
  function getIndex() {
    if (index) return Promise.resolve(index);
    if (!indexLoad) {
      indexLoad = fetch(BASE + "index.json").then(function (r) {
        if (!r.ok) throw new Error("land index " + r.status);
        return r.json();
      }).then(function (j) { index = j; return j; }).catch(function (e) { indexLoad = null; throw e; });
    }
    return indexLoad;
  }
  function tileOf(lon, lat) {
    var T = index.tile;
    lon = ((lon + 180) % 360 + 360) % 360 - 180;
    lat = Math.max(-89.9999, Math.min(89.9999, lat));
    var tx = Math.min(360 / T - 1, Math.floor((lon + 180) / T));
    var ty = Math.min(180 / T - 1, Math.floor((90 - lat) / T));
    return { tx: tx, ty: ty, key: tx + "_" + ty, kind: index.rows[ty].charAt(tx), lon: lon, lat: lat };
  }
  function loadTile(key) {
    if (tiles[key]) return tiles[key] instanceof Promise ? tiles[key] : Promise.resolve(tiles[key]);
    var P = index.res * index.tile;
    tiles[key] = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas");
          c.width = P; c.height = P;
          var g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          var px = g.getImageData(0, 0, P, P).data;
          var bits = new Uint8Array(P * P);
          for (var i = 0; i < bits.length; i += 1) bits[i] = px[i * 4] > 127 ? 1 : 0;
          tiles[key] = bits;
          resolve(bits);
        } catch (e) { delete tiles[key]; reject(e); }
      };
      img.onerror = function () { delete tiles[key]; reject(new Error("land tile " + key)); };
      img.src = BASE + key + ".png";
    });
    return tiles[key];
  }
  // Load every tile that a box of km around the spot touches.
  function prepare(lon, lat, km) {
    return getIndex().then(function () {
      var dLat = km / 111.2;
      var dLon = km / (111.2 * Math.max(0.05, Math.cos(lat * Math.PI / 180)));
      var seen = {}, jobs = [];
      var T = index.tile;
      for (var y = lat - dLat; y <= lat + dLat + T; y += T) {
        for (var x = lon - dLon; x <= lon + dLon + T; x += T) {
          var t = tileOf(Math.min(x, lon + dLon), Math.min(y, lat + dLat));
          if (seen[t.key]) continue;
          seen[t.key] = 1;
          if (t.kind === "2") jobs.push(loadTile(t.key));
        }
      }
      return Promise.all(jobs);
    });
  }
  function ready() { return Boolean(index); }
  // true / false, or null while the tile is not loaded yet.
  function isLand(lon, lat) {
    if (!index) return null;
    var t = tileOf(lon, lat);
    if (t.kind === "0") return false;
    if (t.kind === "1") return true;
    var bits = tiles[t.key];
    if (!bits || bits instanceof Promise) return null;
    var R = index.res, P = R * index.tile;
    var lon0 = -180 + t.tx * index.tile, lat1 = 90 - t.ty * index.tile;
    var px = Math.min(P - 1, Math.floor((t.lon - lon0) * R));
    var py = Math.min(P - 1, Math.floor((lat1 - t.lat) * R));
    return bits[py * P + px] === 1;
  }
  // Nearest land within a cell or two, so a tap right on a coast still counts.
  function snap(lon, lat, km) {
    if (isLand(lon, lat)) return { lon: lon, lat: lat };
    var stepKm = km || 2;
    for (var ring = 1; ring <= 2; ring += 1) {
      for (var a = 0; a < 8; a += 1) {
        var b = a * Math.PI / 4;
        var y = lat + Math.sin(b) * ring * stepKm / 111.2;
        var x = lon + Math.cos(b) * ring * stepKm / (111.2 * Math.max(0.05, Math.cos(lat * Math.PI / 180)));
        if (isLand(x, y)) return { lon: x, lat: y };
      }
    }
    return null;
  }
  // Grid of n x n cells over [-km, km] around the spot. dist[i] = shortest path
  // over land cells from the spot, in km (Infinity = water or not connected).
  function area(lon, lat, km, n) {
    n = n || 128;
    var half = n / 2;
    var dLat = (km / 111.2) / half;
    var coslat = Math.max(0.05, Math.cos(lat * Math.PI / 180));
    var dLon = dLat / coslat;
    var cellKm = km / half;
    var land = new Uint8Array(n * n);
    var radial = new Float32Array(n * n);
    for (var r = 0; r < n; r += 1) {
      var y = lat + (half - r - 0.5) * dLat;
      for (var c = 0; c < n; c += 1) {
        var x = lon + (c + 0.5 - half) * dLon;
        land[r * n + c] = isLand(x, y) ? 1 : 0;
        var dy = (half - r - 0.5), dx = (c + 0.5 - half);
        radial[r * n + c] = Math.sqrt(dx * dx + dy * dy) * cellKm;
      }
    }
    var dist = new Float64Array(n * n);
    for (var i = 0; i < dist.length; i += 1) dist[i] = Infinity;
    var sr = Math.floor(half), sc = Math.floor(half);
    var start = sr * n + sc;
    if (!land[start]) {
      // The spot itself may sit on a coast cell; start from the nearest land cell next to it.
      var best = -1, bd = Infinity;
      for (var rr = sr - 2; rr <= sr + 2; rr += 1) for (var cc = sc - 2; cc <= sc + 2; cc += 1) {
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        var k = rr * n + cc;
        if (land[k] && radial[k] < bd) { bd = radial[k]; best = k; }
      }
      if (best < 0) return { n: n, km: km, cellKm: cellKm, lon: lon, lat: lat, dLon: dLon, dLat: dLat, land: land, radial: radial, dist: dist, onLand: false };
      start = best;
    }
    // Dijkstra on 8 neighbours with a small binary heap.
    var heap = [], hd = [];
    function push(k, d) {
      heap.push(k); hd.push(d);
      var i = heap.length - 1;
      while (i > 0) {
        var p = (i - 1) >> 1;
        if (hd[p] <= hd[i]) break;
        var tk = heap[p]; heap[p] = heap[i]; heap[i] = tk;
        var td = hd[p]; hd[p] = hd[i]; hd[i] = td;
        i = p;
      }
    }
    function pop() {
      var k = heap[0], d = hd[0];
      var lk = heap.pop(), ld = hd.pop();
      if (heap.length) {
        heap[0] = lk; hd[0] = ld;
        var i = 0;
        for (;;) {
          var l = 2 * i + 1, rgt = l + 1, m = i;
          if (l < heap.length && hd[l] < hd[m]) m = l;
          if (rgt < heap.length && hd[rgt] < hd[m]) m = rgt;
          if (m === i) break;
          var tk = heap[m]; heap[m] = heap[i]; heap[i] = tk;
          var td = hd[m]; hd[m] = hd[i]; hd[i] = td;
          i = m;
        }
      }
      return [k, d];
    }
    dist[start] = 0;
    push(start, 0);
    var D = Math.SQRT2 * cellKm;
    var K = Math.sqrt(5) * cellKm;
    // 16 neighbours keep the spread close to round on open land. A long step only
    // counts when both cells it passes are land, so it never hops over water.
    var nb = [[-1, 0, cellKm], [1, 0, cellKm], [0, -1, cellKm], [0, 1, cellKm], [-1, -1, D], [-1, 1, D], [1, -1, D], [1, 1, D],
      [-2, -1, K, -1, 0, -1, -1], [-2, 1, K, -1, 0, -1, 1], [2, -1, K, 1, 0, 1, -1], [2, 1, K, 1, 0, 1, 1],
      [-1, -2, K, 0, -1, -1, -1], [1, -2, K, 0, -1, 1, -1], [-1, 2, K, 0, 1, -1, 1], [1, 2, K, 0, 1, 1, 1]];
    while (heap.length) {
      var top = pop();
      var k0 = top[0], d0 = top[1];
      if (d0 > dist[k0]) continue;
      var r0 = (k0 / n) | 0, c0 = k0 - r0 * n;
      for (var j = 0; j < nb.length; j += 1) {
        var m = nb[j];
        var r1 = r0 + m[0], c1 = c0 + m[1];
        if (r1 < 0 || c1 < 0 || r1 >= n || c1 >= n) continue;
        var k1 = r1 * n + c1;
        if (!land[k1]) continue;
        if (m.length > 3 && (!land[(r0 + m[3]) * n + c0 + m[4]] || !land[(r0 + m[5]) * n + c0 + m[6]])) continue;
        // A diagonal step between two water cells would cut a narrow strait.
        if (m.length === 3 && m[0] && m[1] && !land[r0 * n + c1] && !land[r1 * n + c0]) continue;
        var d1 = d0 + nb[j][2];
        if (d1 < dist[k1]) { dist[k1] = d1; push(k1, d1); }
      }
    }
    return { n: n, km: km, cellKm: cellKm, lon: lon, lat: lat, dLon: dLon, dLat: dLat, land: land, radial: radial, dist: dist, onLand: true };
  }
  root.GsaLand = {
    prepare: prepare,
    ready: ready,
    isLand: isLand,
    snap: snap,
    area: area,
    SOURCE: "Natural Earth land, minor islands and lakes · Natural Earth"
  };
})(window);
