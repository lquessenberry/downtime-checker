
/* noglobe.app Website View: multi-zoom raster tiles reprojected onto the flat disc. */
(function () {
  "use strict";
  var ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  var PROVIDERS = {
    aerial: { layers: ["World_Imagery", "Reference/World_Boundaries_and_Places"], max: 19 },
    street: { layers: ["World_Street_Map"], max: 19 },
    topo: { layers: ["World_Topo_Map"], max: 17 },
    dark: { layers: ["Canvas/World_Dark_Gray_Base", "Canvas/World_Dark_Gray_Reference"], max: 16 }
  };

  window.NGTiles = function (opts) {
    var cache = new Map(), queue = [], active = 0, wanted = new Set();
    var revision = 0, lastKey = "", lastStats = {};
    var surface = document.createElement("canvas");
    var gl = null, ctx2d = null, lost = false;
    var program, buffer, attrs = {}, uniforms = {};
    var MAX_CACHE = 180, MAX_ACTIVE = 12;

    function initGL() {
      try {
        gl = surface.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
      } catch (e) { gl = null; }
      if (!gl) { ctx2d = surface.getContext("2d"); return; }
      function shader(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      try {
        var vs = shader(gl.VERTEX_SHADER,
          "attribute vec2 aPos;attribute vec2 aUV;attribute float aLat;uniform vec2 uSize;varying vec2 vUV;varying float vLat;" +
          "void main(){gl_Position=vec4(aPos.x/uSize.x*2.0-1.0,1.0-aPos.y/uSize.y*2.0,0.0,1.0);vUV=aUV;vLat=aLat;}");
        var fs = shader(gl.FRAGMENT_SHADER,
          "precision mediump float;uniform sampler2D uTex;uniform vec4 uParent;varying vec2 vUV;varying float vLat;" +
          "void main(){if(vUV.x< -0.001||vUV.y< -0.001||vUV.x>1.001||vUV.y>1.001||abs(vLat)>85.0511)discard;" +
          "float edge=smoothstep(-85.0511,-80.0,vLat);gl_FragColor=texture2D(uTex,uParent.xy+clamp(vUV,0.0,1.0)*uParent.zw)*edge;}");
        program = gl.createProgram();
        gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        [["aPos", 2, 0], ["aUV", 2, 8], ["aLat", 1, 16]].forEach(function (a) {
          var loc = gl.getAttribLocation(program, a[0]);
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, a[1], gl.FLOAT, false, 20, a[2]);
        });
        uniforms.size = gl.getUniformLocation(program, "uSize");
        uniforms.parent = gl.getUniformLocation(program, "uParent");
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      } catch (e) {
        gl = null;
        surface = document.createElement("canvas");
        ctx2d = surface.getContext("2d");
      }
    }
    initGL();
    surface.addEventListener("webglcontextlost", function (e) {
      e.preventDefault(); lost = true; lastKey = "";
      cache.forEach(function (t) { t.texture = null; });
    });
    surface.addEventListener("webglcontextrestored", function () {
      lost = false; initGL(); revision++; lastKey = ""; opts.request();
    });

    function wrap(x, n) { return ((x % n) + n) % n; }
    function keyOf(layer, z, x, y) { return layer + "/" + z + "/" + y + "/" + wrap(x, Math.pow(2, z)); }

    function pump() {
      while (active < MAX_ACTIVE && queue.length) {
        var t = queue.shift();
        if (t.state !== "queued") continue;
        if (!wanted.has(t.key)) { cache.delete(t.key); continue; }
        load(t);
      }
    }
    function load(t) {
      active++;
      t.state = "loading";
      var im = new Image();
      im.crossOrigin = "anonymous";
      im.decoding = "async";
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true; active--;
        t.state = ok ? "ready" : "error";
        if (ok) t.image = im;
        else t.failedAt = Date.now();
        revision++;
        opts.request();
        pump();
      }
      im.onload = function () { finish(im.naturalWidth > 0); };
      im.onerror = function () { finish(false); };
      im.src = ESRI + t.layer + "/MapServer/tile/" + t.z + "/" + t.y + "/" + t.x;
    }
    function get(layer, z, x, y, priority) {
      var n = Math.pow(2, z);
      if (y < 0 || y >= n) return null;
      var key = keyOf(layer, z, x, y);
      wanted.add(key);
      var t = cache.get(key);
      if (t && t.state === "error" && Date.now() - t.failedAt > 30000) { cache.delete(key); t = null; }
      if (t) {
        cache.delete(key); cache.set(key, t);
        return t;
      }
      t = { key: key, layer: layer, z: z, x: wrap(x, n), y: y, state: "queued", priority: priority || 0 };
      cache.set(key, t);
      queue.push(t);
      return t;
    }
    function evict() {
      if (cache.size <= MAX_CACHE) return;
      var it = cache.keys(), k;
      var remove = [];
      while (cache.size - remove.length > MAX_CACHE) {
        var next = it.next();
        if (next.done) break;
        k = next.value;
        var t = cache.get(k);
        if (wanted.has(k) || t.state === "loading") continue;
        remove.push(k);
      }
      remove.forEach(function (key) {
        var t = cache.get(key);
        if (t && t.texture && gl && !lost) gl.deleteTexture(t.texture);
        cache.delete(key);
      });
    }

    function mercY(lat) {
      var l = Math.max(-85.051128, Math.min(85.051128, lat)) * Math.PI / 180;
      return (1 - Math.log(Math.tan(Math.PI / 4 + l / 2)) / Math.PI) / 2;
    }

    function build(v, z) {
      var n = Math.pow(2, z);
      var step = v.half > opts.RIM * .5 ? 20 : 32;
      var cols = Math.ceil(v.W / step), rows = Math.ceil(v.H / step);
      var pts = [];
      for (var j = 0; j <= rows; j++) {
        var row = [];
        for (var i = 0; i <= cols; i++) {
          var sx = Math.min(v.W, i * step), sy = Math.min(v.H, j * step);
          var p = opts.fromScreen(sx, sy);
          var rho = Math.hypot(p.x, p.y);
          var lat = 90 - rho / opts.R * 180 / Math.PI;
          var lon = Math.atan2(p.x, -p.y) * 180 / Math.PI;
          row.push({ x: sx, y: sy, mx: (lon + 180) / 360, my: mercY(lat), lat: lat });
        }
        pts.push(row);
      }
      var batches = new Map(), overflow = false;
      function triangle(a, b, c) {
        if (a.lat < -85.051128 && b.lat < -85.051128 && c.lat < -85.051128) return;
        var tri = [a, b, c].map(function (p) {
          var x = p.mx;
          while (x - a.mx > .5) x -= 1;
          while (x - a.mx < -.5) x += 1;
          return { x: p.x, y: p.y, mx: x * n, my: p.my * n, lat: p.lat };
        });
        var minX = Math.floor(Math.min(tri[0].mx, tri[1].mx, tri[2].mx));
        var maxX = Math.floor(Math.max(tri[0].mx, tri[1].mx, tri[2].mx));
        var minY = Math.max(0, Math.floor(Math.min(tri[0].my, tri[1].my, tri[2].my)));
        var maxY = Math.min(n - 1, Math.floor(Math.max(tri[0].my, tri[1].my, tri[2].my)));
        if ((maxX - minX + 1) * (maxY - minY + 1) > 64) { overflow = true; return; }
        for (var ty = minY; ty <= maxY; ty++) for (var tx = minX; tx <= maxX; tx++) {
          // Skip tiles that the triangle's edges exclude.
          if (!overlaps(tri, tx, ty)) continue;
          var wx = wrap(tx, n), key = wx + "/" + ty;
          var batch = batches.get(key);
          if (!batch) { batch = { x: wx, y: ty, data: [], distance: Infinity }; batches.set(key, batch); }
          for (var q = 0; q < 3; q++) {
            var p = tri[q];
            batch.data.push(p.x, p.y, p.mx - tx, p.my - ty, p.lat);
            var d = Math.hypot(p.x - v.W / 2, p.y - v.H / 2);
            if (d < batch.distance) batch.distance = d;
          }
        }
      }
      for (var y = 0; y < rows && !overflow; y++) {
        for (var x = 0; x < cols && !overflow; x++) {
          var a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
          triangle(a, b, c);
          triangle(b, d, c);
          if (batches.size > 96) overflow = true;
        }
      }
      return { batches: Array.from(batches.values()), overflow: overflow };
    }

    // Separating-axis test between a triangle and a unit tile.
    function overlaps(t, x, y) {
      var axes = [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]];
      for (var i = 0; i < 3; i++) {
        var a = axes[i][0], b = axes[i][1];
        var nx = -(b.my - a.my), ny = b.mx - a.mx;
        var p0 = nx * t[0].mx + ny * t[0].my;
        var p1 = nx * t[1].mx + ny * t[1].my;
        var p2 = nx * t[2].mx + ny * t[2].my;
        var c0 = nx * x + ny * y, c1 = nx * (x + 1) + ny * y;
        var c2 = nx * x + ny * (y + 1), c3 = nx * (x + 1) + ny * (y + 1);
        var eps = 1e-9;
        if (Math.max(p0, p1, p2) < Math.min(c0, c1, c2, c3) - eps) return false;
        if (Math.min(p0, p1, p2) > Math.max(c0, c1, c2, c3) + eps) return false;
      }
      return true;
    }

    function chooseZoom(v, provider) {
      var best = 0;
      var samples = [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]];
      samples.forEach(function (sm) {
        var p = opts.fromScreen(v.W * sm[0], v.H * sm[1]);
        var rho = Math.hypot(p.x, p.y);
        if (rho > opts.RIM) return;
        var c = rho / opts.R;
        var lat = Math.PI / 2 - c;
        if (Math.abs(lat) > 85 * Math.PI / 180) return;
        var stretch = c < 1e-6 ? 1 : c / Math.sin(c);
        // Limit the extra detail requested by the stretched southern rim.
        stretch = Math.min(stretch, 3);
        var worldPixels = v.scale * 2 * Math.PI * opts.R * Math.cos(lat) * stretch;
        var z = Math.log2(Math.max(1, worldPixels) / 256);
        if (z > best) best = z;
      });
      best += Math.log2(Math.min(v.dpr, 2));
      return Math.max(0, Math.min(provider.max, Math.ceil(best + .15)));
    }

    function texture(t) {
      if (t.texture) return t.texture;
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.image);
      t.texture = tex;
      return tex;
    }

    function parentOf(layer, z, x, y) {
      for (var pz = z - 1; pz >= 0; pz--) {
        var f = Math.pow(2, z - pz);
        var px = Math.floor(x / f), py = Math.floor(y / f);
        var t = cache.get(keyOf(layer, pz, px, py));
        if (t && t.state === "ready") {
          return { tile: t, transform: [(x - px * f) / f, (y - py * f) / f, 1 / f, 1 / f] };
        }
      }
      return null;
    }

    function draw2D(data, t, tr, v) {
      var c = ctx2d;
      for (var i = 0; i < data.length; i += 15) {
        var p = [];
        for (var j = 0; j < 3; j++) {
          var o = i + j * 5;
          p.push({ x: data[o], y: data[o + 1], u: (tr[0] + data[o + 2] * tr[2]) * 256, v: (tr[1] + data[o + 3] * tr[3]) * 256 });
        }
        var du1 = p[1].u - p[0].u, dv1 = p[1].v - p[0].v;
        var du2 = p[2].u - p[0].u, dv2 = p[2].v - p[0].v;
        var det = du1 * dv2 - du2 * dv1;
        if (Math.abs(det) < 1e-9) continue;
        var dx1 = p[1].x - p[0].x, dy1 = p[1].y - p[0].y;
        var dx2 = p[2].x - p[0].x, dy2 = p[2].y - p[0].y;
        var a = (dx1 * dv2 - dx2 * dv1) / det, cc = (du1 * dx2 - du2 * dx1) / det;
        var b = (dy1 * dv2 - dy2 * dv1) / det, d = (du1 * dy2 - du2 * dy1) / det;
        var e = p[0].x - a * p[0].u - cc * p[0].v;
        var f = p[0].y - b * p[0].u - d * p[0].v;
        c.save();
        c.setTransform(v.dpr * a, v.dpr * b, v.dpr * cc, v.dpr * d, v.dpr * e, v.dpr * f);
        c.beginPath();
        c.rect(tr[0] * 256, tr[1] * 256, tr[2] * 256, tr[3] * 256);
        c.clip();
        c.beginPath(); c.moveTo(p[0].u, p[0].v); c.lineTo(p[1].u, p[1].v); c.lineTo(p[2].u, p[2].v); c.closePath(); c.clip();
        c.drawImage(t.image, 0, 0, 256, 256);
        c.restore();
      }
    }

    function draw(target, v, mode) {
      var provider = PROVIDERS[mode];
      if (!provider || lost) return false;
      var key = [mode, v.cx, v.cy, v.half, v.W, v.H, v.dpr, v.rot, revision].join("|");
      if (key !== lastKey) {
        var started = performance.now();
        var z = chooseZoom(v, provider);
        var mesh = build(v, z);
        var limit = v.half > opts.RIM * .5 ? 64 : 80;
        while ((mesh.overflow || mesh.batches.length > limit) && z > 0) {
          z--;
          mesh = build(v, z);
        }
        wanted = new Set();
        var pw = Math.round(v.W * v.dpr), ph = Math.round(v.H * v.dpr);
        if (surface.width !== pw) surface.width = pw;
        if (surface.height !== ph) surface.height = ph;

        var all = [];
        mesh.batches.forEach(function (b) {
          b.offset = all.length / 5;
          b.count = b.data.length / 5;
          for (var i = 0; i < b.data.length; i++) all.push(b.data[i]);
        });
        if (gl) {
          gl.viewport(0, 0, pw, ph);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.DYNAMIC_DRAW);
          gl.uniform2f(uniforms.size, v.W, v.H);
        } else if (ctx2d) {
          ctx2d.setTransform(1, 0, 0, 1, 0, 0);
          ctx2d.clearRect(0, 0, pw, ph);
        }

        var ordered = mesh.batches.slice().sort(function (a, b) { return a.distance - b.distance; });
        var loaded = 0, fallback = 0, failed = 0;
        provider.layers.forEach(function (layer, li) {
          ordered.forEach(function (b) {
            var t = get(layer, z, b.x, b.y, li);
            var use = null, tr = [0, 0, 1, 1];
            if (t && t.state === "ready") {
              use = t;
              if (li === 0) loaded++;
            } else {
              // Request a coarser tile so the area is covered while detail loads.
              if (z >= 2) {
                var pz = Math.max(0, z - 3), f = Math.pow(2, z - pz);
                get(layer, pz, Math.floor(b.x / f), Math.floor(b.y / f), -1);
              }
              var parent = parentOf(layer, z, b.x, b.y);
              if (parent) { use = parent.tile; tr = parent.transform; if (li === 0) fallback++; }
              if (li === 0 && t && t.state === "error") failed++;
            }
            if (!use) return;
            if (gl) {
              gl.bindTexture(gl.TEXTURE_2D, texture(use));
              gl.uniform4f(uniforms.parent, tr[0], tr[1], tr[2], tr[3]);
              gl.drawArrays(gl.TRIANGLES, b.offset, b.count);
            } else if (ctx2d) draw2D(b.data, use, tr, v);
          });
        });
        queue = queue.filter(function (t) {
          if (wanted.has(t.key)) return true;
          if (t.state === "queued") cache.delete(t.key);
          return false;
        });
        queue.sort(function (a, b) { return a.priority - b.priority; });
        pump();
        evict();
        lastStats = {
          mode: mode, zoom: z, tiles: mesh.batches.length, loaded: loaded, fallback: fallback, failed: failed,
          pending: Array.from(wanted).filter(function (k) { var t = cache.get(k); return t && (t.state === "queued" || t.state === "loading"); }).length,
          renderer: gl ? "webgl" : "canvas", ms: Math.round(performance.now() - started)
        };
        lastKey = key;
      }
      target.save();
      target.setTransform(1, 0, 0, 1, 0, 0);
      target.drawImage(surface, 0, 0);
      target.restore();
      return true;
    }
    return {
      draw: draw,
      has: function (m) { return !!PROVIDERS[m]; },
      stats: function () { return Object.assign({}, lastStats); }
    };
  };
})();
