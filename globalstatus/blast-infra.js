/* Global Status · sites inside the existing nuke blast rings.
 *
 * Counts saved map sites that already fall inside the 20 / 5 / 1 psi rings.
 * It does not add a blast formula. A transmission line counts when the line
 * crosses the ring. US lines and hospitals come from the US files only.
 */
(function (root) {
  "use strict";
  var PLANT = "/infra/power-plants/";
  var PLANT_V = "20261124p";
  var LINE = "/infra/power-lines/";
  var LINE_V = "20261124n";
  var HOSP = "/infra/hospitals/";
  var HOSP_V = "20261125d";
  var AIR = "/infra/airports-major.json?v=20261123t";
  var cache = {};

  function getJson(url) {
    if (!cache[url]) {
      cache[url] = fetch(url).then(function (res) {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      });
    }
    return cache[url];
  }

  function kmBetween(lon1, lat1, lon2, lat2) {
    var R = 6371.0088;
    var p1 = lat1 * Math.PI / 180;
    var p2 = lat2 * Math.PI / 180;
    var dphi = (lat2 - lat1) * Math.PI / 180;
    var dl = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dphi / 2) * Math.sin(dphi / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function tileKeys(lon, lat, km, deg, known) {
    var dLat = km / 111.32;
    var dLon = km / (111.32 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
    var r0 = Math.floor((lat - dLat + 90) / deg);
    var r1 = Math.floor((lat + dLat + 90) / deg);
    var c0 = Math.floor((lon - dLon + 180) / deg);
    var c1 = Math.floor((lon + dLon + 180) / deg);
    var keys = [];
    var r, c, key;
    for (r = r0; r <= r1; r += 1) {
      for (c = c0; c <= c1; c += 1) {
        key = r + "_" + c;
        if (!known || known[key]) keys.push(key);
      }
    }
    return keys.slice(0, 12);
  }

  function psiRings(rings) {
    return (rings || []).filter(function (ring) {
      return ring && ring.miles > 0 && /psi/i.test(ring.name || "");
    }).map(function (ring) {
      return { name: ring.name, km: ring.miles * 1.609344 };
    }).sort(function (a, b) { return a.km - b.km; });
  }

  function tallyPoints(rows, latI, lonI, gzLon, gzLat, rings, seen) {
    var counts = rings.map(function () { return 0; });
    (rows || []).forEach(function (row) {
      var lat = Number(row[latI]);
      var lon = Number(row[lonI]);
      if (!isFinite(lat) || !isFinite(lon)) return;
      var id = lat.toFixed(3) + "," + lon.toFixed(3);
      if (seen[id]) return;
      seen[id] = true;
      var d = kmBetween(gzLon, gzLat, lon, lat);
      rings.forEach(function (ring, i) { if (d <= ring.km + 1e-6) counts[i] += 1; });
    });
    return counts;
  }

  function addCounts(into, extra) {
    extra.forEach(function (n, i) { into[i] += n; });
  }

  function decodePairs(flat, q) {
    var out = [];
    var x = 0;
    var y = 0;
    var i;
    for (i = 0; i < flat.length; i += 2) {
      x += flat[i];
      y += flat[i + 1];
      out.push(x / q, y / q);
    }
    return out;
  }

  function segmentHits(pts, gzLon, gzLat, km) {
    var cos = Math.cos(gzLat * Math.PI / 180);
    var gx = gzLon * 111.32 * cos;
    var gy = gzLat * 111.32;
    var i, ax, ay, bx, by, dx, dy, len2, t, px, py;
    for (i = 0; i < pts.length; i += 2) {
      if (kmBetween(gzLon, gzLat, pts[i], pts[i + 1]) <= km) return true;
    }
    for (i = 0; i + 3 < pts.length; i += 2) {
      ax = pts[i] * 111.32 * cos;
      ay = pts[i + 1] * 111.32;
      bx = pts[i + 2] * 111.32 * cos;
      by = pts[i + 3] * 111.32;
      dx = bx - ax;
      dy = by - ay;
      len2 = dx * dx + dy * dy;
      t = len2 ? Math.max(0, Math.min(1, ((gx - ax) * dx + (gy - ay) * dy) / len2)) : 0;
      px = ax + t * dx;
      py = ay + t * dy;
      if (Math.sqrt((px - gx) * (px - gx) + (py - gy) * (py - gy)) <= km) return true;
    }
    return false;
  }

  function tallyLines(body, gzLon, gzLat, rings) {
    var counts = rings.map(function () { return 0; });
    var q = Number(body && body.q) || 1000;
    var rows = body && Array.isArray(body.lines) ? body.lines : [];
    rows.forEach(function (row) {
      var parts = Array.isArray(row[1]) ? row[1] : [];
      var hit = rings.map(function () { return false; });
      parts.forEach(function (part) {
        if (!Array.isArray(part) || part.length < 4) return;
        var pts = decodePairs(part, q);
        rings.forEach(function (ring, i) {
          if (!hit[i] && segmentHits(pts, gzLon, gzLat, ring.km)) hit[i] = true;
        });
      });
      hit.forEach(function (yes, i) { if (yes) counts[i] += 1; });
    });
    return counts;
  }

  function outerKm(rings) {
    var km = 0;
    rings.forEach(function (ring) { if (ring.km > km) km = ring.km; });
    return km;
  }

  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }

  function lineFor(ring, plants, lines, hospitals, airports) {
    return ring.name + ": " + fmt(plants) + " power plants, " + fmt(lines) + " transmission lines, " +
      fmt(hospitals) + " hospitals, " + fmt(airports) + " major airports";
  }

  function report(lon, lat, rings) {
    var psi = psiRings(rings);
    if (!isFinite(lon) || !isFinite(lat) || !psi.length) return Promise.resolve("");
    var km = outerKm(psi);
    var plants = psi.map(function () { return 0; });
    var lines = psi.map(function () { return 0; });
    var hospitals = psi.map(function () { return 0; });
    var airports = psi.map(function () { return 0; });
    var seenPlants = {};
    var plantJob = getJson(PLANT + "index.json?v=" + PLANT_V).then(function (index) {
      var deg = Number(index.tile_deg) || 10;
      var keys = tileKeys(lon, lat, km, deg, index.tiles);
      return Promise.all([getJson(PLANT + "overview.json?v=" + PLANT_V)].concat(keys.map(function (key) {
        return getJson(PLANT + key + ".json?v=" + PLANT_V);
      }))).then(function (bodies) {
        bodies.forEach(function (body) {
          addCounts(plants, tallyPoints(body.rows, 0, 1, lon, lat, psi, seenPlants));
        });
      });
    }).catch(function () { plants.failed = true; });
    var lineJob = getJson(LINE + "index.json?v=" + LINE_V).then(function (index) {
      var deg = Number(index.tile_deg) || 5;
      var keys = tileKeys(lon, lat, km, deg, index.tiles);
      return Promise.all([getJson(LINE + "overview.json?v=" + LINE_V)].concat(keys.map(function (key) {
        return getJson(LINE + key + ".json?v=" + LINE_V);
      }))).then(function (bodies) {
        bodies.forEach(function (body) { addCounts(lines, tallyLines(body, lon, lat, psi)); });
      });
    }).catch(function () { lines.failed = true; });
    var hospJob = getJson(HOSP + "index.json?v=" + HOSP_V).then(function (index) {
      var deg = Number(index.tile_deg) || 2;
      var keys = tileKeys(lon, lat, km, deg, index.tiles);
      if (!keys.length) return;
      return Promise.all(keys.map(function (key) {
        return getJson(HOSP + key + ".json?v=" + HOSP_V);
      })).then(function (bodies) {
        var seen = {};
        bodies.forEach(function (body) {
          addCounts(hospitals, tallyPoints(body.rows, 0, 1, lon, lat, psi, seen));
        });
      });
    }).catch(function () { hospitals.failed = true; });
    var airJob = getJson(AIR).then(function (body) {
      addCounts(airports, tallyPoints(body.rows, 3, 4, lon, lat, psi, {}));
    }).catch(function () { airports.failed = true; });
    return Promise.all([plantJob, lineJob, hospJob, airJob]).then(function () {
      var text = psi.map(function (ring, i) {
        return lineFor(ring, plants[i], lines[i], hospitals[i], airports[i]);
      }).join("\n");
      text += "\nSaved sites inside the existing blast rings: global power plants, US transmission lines, US hospitals, and major airports. A line counts when it crosses the ring. This is not a structural damage model, and it does not add a death rate.";
      return text;
    });
  }

  root.GsaBlastInfra = { report: report };
})(window);
