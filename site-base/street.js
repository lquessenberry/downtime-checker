/* Street view. The bottom icon arms the next map click.
   That click asks the site for the nearest Mapillary photo and opens it here.
   A 360 photo can be dragged. A flat photo is shown as a picture.
   The icon stays the same color as the other map buttons.

   Mapillary additions (20261214ml1):
   - While street view is armed, green lines show where Mapillary street photos exist
     (coverage tiles, served by /api/street/tile/coverage). They go away when it is disarmed.
   - The viewer shows the capture date, ‹ › arrows step back and forward along the
     sequence, and OTHER PHOTOS HERE lists other photos taken near the same spot.
   - A small dot on the map marks where the open photo was taken. */
(function (root) {
  "use strict";

  var viewer = null;
  var button = null;
  var on = false;
  var busy = false;
  var requestId = 0;
  var gl = null;
  var texture = null;
  var program = null;
  var yaw = 0;
  var pitch = 0;
  var fov = 1.05;
  var dragging = false;
  var lastX = 0;
  var lastY = 0;
  var savedCursor = "";
  var savedDouble = null;
  var doubleHeld = false;

  // Current photo and its sequence.
  var current = null;
  var seqId = "";
  var seqList = null;
  var seqIndex = -1;
  var seqToken = 0;
  var altToken = 0;
  var photoToken = 0;
  var marker = null;

  // Coverage overlay.
  var covLines = null;
  var covTiles = {};      // key -> { lines, prims: [] }
  var covWanted = {};
  var covTimer = null;
  var covBusy = 0;
  var covHooked = false;
  var covNote = "";
  var COV_MAX_TILES = 16;
  var COV_PARALLEL = 4;

  function el(id) { return document.getElementById(id); }

  function stage() { return el("street-stage"); }
  function canvas() { return el("street-view-canvas"); }
  function flat() { return el("street-view-flat"); }
  function note() { return el("street-note"); }

  function paintGlobe() {
    if (viewer && viewer.scene && typeof viewer.scene.requestRender === "function") viewer.scene.requestRender();
  }

  function syncButton() {
    if (!button) return;
    button.setAttribute("aria-pressed", on ? "true" : "false");
    var label = on ? "Close street view" : "Street view";
    button.setAttribute("aria-label", label);
    button.title = on ? "Tap the map for a street photo. Tap here to close." : "Street view";
  }

  function setCursor(next) {
    if (!viewer || !viewer.scene || !viewer.scene.canvas) return;
    viewer.scene.canvas.style.cursor = next;
  }

  function holdDoubleClick() {
    if (doubleHeld || !viewer || !viewer.screenSpaceEventHandler || !root.Cesium) return;
    var type = Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK;
    savedDouble = viewer.screenSpaceEventHandler.getInputAction(type);
    viewer.screenSpaceEventHandler.setInputAction(function () {}, type);
    doubleHeld = true;
  }

  function releaseDoubleClick() {
    if (!doubleHeld || !viewer || !viewer.screenSpaceEventHandler || !root.Cesium) return;
    var type = Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK;
    if (savedDouble) viewer.screenSpaceEventHandler.setInputAction(savedDouble, type);
    else viewer.screenSpaceEventHandler.removeInputAction(type);
    savedDouble = null;
    doubleHeld = false;
  }

  function showNote(text) {
    var box = note();
    if (!box) return;
    box.textContent = text || "";
    box.hidden = !text;
  }

  // ------------------------------------------------------------ coverage overlay
  function viewRect() {
    if (!viewer || !root.Cesium) return null;
    var C = Cesium.Math;
    var r = viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid);
    if (!r) return null;
    var w = C.toDegrees(r.west), e = C.toDegrees(r.east), s = C.toDegrees(r.south), n = C.toDegrees(r.north);
    if (e < w) return null; // crosses the date line: skip rather than fetch the globe
    return { w: w, e: e, s: s, n: n };
  }

  function lonToTileX(lon, z) { return Math.floor((lon + 180) / 360 * Math.pow(2, z)); }
  function latToTileY(lat, z) {
    var l = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return Math.floor((1 - Math.asinh(Math.tan(l)) / Math.PI) / 2 * Math.pow(2, z));
  }

  function tilesFor(rect, z) {
    var n = Math.pow(2, z);
    var x0 = Math.max(0, lonToTileX(rect.w, z)), x1 = Math.min(n - 1, lonToTileX(rect.e, z));
    var y0 = Math.max(0, latToTileY(rect.n, z)), y1 = Math.min(n - 1, latToTileY(rect.s, z));
    var out = [];
    for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) out.push({ z: z, x: x, y: y, key: z + "/" + x + "/" + y });
    return out;
  }

  function coverageTiles() {
    var rect = viewRect();
    if (!rect) return null;
    for (var z = 14; z >= 11; z--) {
      var tiles = tilesFor(rect, z);
      if (tiles.length <= COV_MAX_TILES) return tiles;
    }
    return null;
  }

  function ensureCovLines() {
    if (covLines || !viewer || !root.Cesium) return covLines;
    covLines = viewer.scene.primitives.add(new Cesium.PolylineCollection());
    return covLines;
  }

  function dropTile(key) {
    var t = covTiles[key];
    if (!t) return;
    if (covLines) for (var i = 0; i < t.prims.length; i++) covLines.remove(t.prims[i]);
    delete covTiles[key];
  }

  function drawTile(key, lines) {
    if (!on || !covWanted[key] || covTiles[key]) return;
    var coll = ensureCovLines();
    if (!coll) return;
    var color = Cesium.Color.fromCssColorString("#39ff88").withAlpha(0.85);
    var prims = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (!l || l.length < 4) continue;
      prims.push(coll.add({
        positions: Cesium.Cartesian3.fromDegreesArray(l),
        width: 2.5,
        material: Cesium.Material.fromType("Color", { color: color }),
      }));
    }
    covTiles[key] = { lines: lines, prims: prims };
    paintGlobe();
  }

  var covQueue = [];
  function pumpCoverage() {
    while (covBusy < COV_PARALLEL && covQueue.length) {
      (function (tile) {
        covBusy++;
        fetch("/api/street/tile/coverage/" + tile.key).then(function (res) {
          return res.ok ? res.json() : null;
        }).then(function (body) {
          covBusy--;
          if (body && body.ok && Array.isArray(body.lines)) drawTile(tile.key, body.lines);
          pumpCoverage();
        }).catch(function () {
          covBusy--;
          pumpCoverage();
        });
      })(covQueue.shift());
    }
  }

  function refreshCoverage() {
    if (!on) return;
    var tiles = coverageTiles();
    covWanted = {};
    if (!tiles) {
      for (var k in covTiles) dropTile(k);
      covQueue = [];
      setCoverageNote("Zoom in to see where street photos are.");
      paintGlobe();
      return;
    }
    setCoverageNote("");
    var want = {};
    for (var i = 0; i < tiles.length; i++) { want[tiles[i].key] = true; covWanted[tiles[i].key] = true; }
    for (var key in covTiles) if (!want[key]) dropTile(key);
    covQueue = [];
    for (var j = 0; j < tiles.length; j++) {
      var t = tiles[j];
      if (covTiles[t.key]) continue;
      if (covQueue.some(function (q) { return q.key === t.key; })) continue;
      covQueue.push(t);
    }
    pumpCoverage();
    paintGlobe();
  }

  function setCoverageNote(text) {
    var box = note();
    if (!box) return;
    // Do not overwrite a photo message ("No street photo near that point.").
    if (text) {
      if (!box.hidden && box.textContent && box.textContent !== covNote) return;
      covNote = text;
      showNote(text);
    } else if (covNote && box.textContent === covNote) {
      covNote = "";
      showNote("");
    }
  }

  function scheduleCoverage() {
    if (!on) return;
    if (covTimer) clearTimeout(covTimer);
    covTimer = setTimeout(function () { covTimer = null; refreshCoverage(); }, 250);
  }

  function startCoverage() {
    if (viewer && viewer.camera && !covHooked) {
      viewer.camera.moveEnd.addEventListener(scheduleCoverage);
      covHooked = true;
    }
    refreshCoverage();
  }

  function stopCoverage() {
    if (covTimer) { clearTimeout(covTimer); covTimer = null; }
    covQueue = [];
    covWanted = {};
    for (var key in covTiles) dropTile(key);
    if (covLines && viewer && !viewer.isDestroyed()) viewer.scene.primitives.remove(covLines);
    covLines = null;
    if (covNote) { setCoverageNote(""); }
    paintGlobe();
  }

  function coverageCount() {
    var n = 0;
    for (var key in covTiles) n += covTiles[key].prims.length;
    return n;
  }

  // ------------------------------------------------------------ photo marker
  function showMarker(info) {
    if (!viewer || !root.Cesium || !info || !Number.isFinite(info.lat) || !Number.isFinite(info.lon)) return;
    var pos = Cesium.Cartesian3.fromDegrees(info.lon, info.lat, 0);
    if (!marker) {
      marker = viewer.entities.add({
        position: pos,
        point: {
          pixelSize: 12,
          color: Cesium.Color.fromCssColorString("#39ff88"),
          outlineColor: Cesium.Color.fromCssColorString("#06140c"),
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    } else {
      marker.position = pos;
      marker.show = true;
    }
    paintGlobe();
  }

  function hideMarker() {
    if (marker && viewer && !viewer.isDestroyed()) viewer.entities.remove(marker);
    marker = null;
  }

  // ------------------------------------------------------------ stage
  function hideStage() {
    var box = stage();
    if (box) box.hidden = true;
    var photo = flat();
    if (photo) {
      photo.hidden = true;
      photo.removeAttribute("src");
    }
    if (texture && gl) {
      gl.deleteTexture(texture);
      texture = null;
    }
    dragging = false;
    hideAlts();
  }

  function clearAll() {
    requestId += 1;
    seqToken += 1;
    altToken += 1;
    photoToken += 1;
    busy = false;
    on = false;
    current = null;
    seqId = "";
    seqList = null;
    seqIndex = -1;
    hideStage();
    showNote("");
    covNote = "";
    stopCoverage();
    hideMarker();
    releaseDoubleClick();
    setCursor(savedCursor || "");
    savedCursor = "";
    syncButton();
    syncControls();
    paintGlobe();
  }

  function begin() {
    if (root.GsaMeasure && root.GsaMeasure.active && root.GsaMeasure.active()) root.GsaMeasure.clear();
    on = true;
    hideStage();
    showNote("");
    holdDoubleClick();
    if (viewer && viewer.scene && viewer.scene.canvas) savedCursor = viewer.scene.canvas.style.cursor || "";
    setCursor("crosshair");
    syncButton();
    startCoverage();
  }

  function groundPoint(screen) {
    if (!viewer || !screen || !root.Cesium) return null;
    var scene = viewer.scene;
    var ray = viewer.camera.getPickRay(screen);
    var cartesian = ray && scene.globe && scene.globe.pick(ray, scene);
    if (!cartesian) cartesian = viewer.camera.pickEllipsoid(screen, scene.globe.ellipsoid);
    if (!cartesian) return null;
    var carto = Cesium.Cartographic.fromCartesian(cartesian);
    return {
      lat: Cesium.Math.toDegrees(carto.latitude),
      lon: Cesium.Math.toDegrees(carto.longitude),
    };
  }

  function compile(glContext, type, source) {
    var shader = glContext.createShader(type);
    glContext.shaderSource(shader, source);
    glContext.compileShader(shader);
    if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
      glContext.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function ensureGl() {
    var surface = canvas();
    if (!surface) return null;
    if (gl && program) return gl;
    gl = surface.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    var vs = compile(gl, gl.VERTEX_SHADER, "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}");
    var fs = compile(gl, gl.FRAGMENT_SHADER, [
      "precision mediump float;",
      "uniform sampler2D uTex;",
      "uniform vec2 uRes;",
      "uniform float uYaw;",
      "uniform float uPitch;",
      "uniform float uFov;",
      "void main(){",
      "vec2 ndc=(gl_FragCoord.xy/uRes)*2.0-1.0;",
      "float aspect=uRes.x/max(uRes.y,1.0);",
      "vec3 dir=normalize(vec3(ndc.x*aspect*tan(uFov*0.5), ndc.y*tan(uFov*0.5), -1.0));",
      "float cy=cos(uYaw), sy=sin(uYaw), cp=cos(uPitch), sp=sin(uPitch);",
      "vec3 pitched=vec3(dir.x, dir.y*cp+dir.z*sp, dir.z*cp-dir.y*sp);",
      "vec3 turned=vec3(pitched.x*cy-pitched.z*sy, pitched.y, pitched.x*sy+pitched.z*cy);",
      "float lon=atan(turned.x, -turned.z);",
      "float lat=asin(clamp(turned.y,-1.0,1.0));",
      "vec2 uv=vec2(lon/(2.0*3.14159265)+0.5, 0.5-lat/3.14159265);",
      "gl_FragColor=texture2D(uTex, uv);",
      "}",
    ].join(""));
    if (!vs || !fs) {
      gl = null;
      return null;
    }
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl = null;
      program = null;
      return null;
    }
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return gl;
  }

  function draw() {
    var surface = canvas();
    if (!gl || !program || !texture || !surface) return;
    var width = Math.max(2, surface.clientWidth || surface.width);
    var height = Math.max(2, surface.clientHeight || surface.height);
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    gl.viewport(0, 0, surface.width, surface.height);
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, "uRes"), surface.width, surface.height);
    gl.uniform1f(gl.getUniformLocation(program, "uYaw"), yaw);
    gl.uniform1f(gl.getUniformLocation(program, "uPitch"), pitch);
    gl.uniform1f(gl.getUniformLocation(program, "uFov"), fov);
    gl.uniform1i(gl.getUniformLocation(program, "uTex"), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function showFlat(url) {
    var surface = canvas();
    var photo = flat();
    if (surface) surface.hidden = true;
    if (!photo) return;
    photo.hidden = false;
    photo.src = url;
  }

  function showPano(image) {
    var surface = canvas();
    var photo = flat();
    if (photo) photo.hidden = true;
    if (surface) surface.hidden = false;
    yaw = 0;
    pitch = 0;
    fov = 1.05;
    var context = ensureGl();
    if (!context) {
      showFlat(image.src);
      return;
    }
    if (texture) context.deleteTexture(texture);
    texture = context.createTexture();
    context.bindTexture(context.TEXTURE_2D, texture);
    // The image top is the sky. Leave this off so texture row 0 stays the top.
    context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, 0);
    context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, image);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
    draw();
    requestAnimationFrame(draw);
  }

  function formatDate(ms) {
    if (!ms || !Number.isFinite(Number(ms))) return "";
    var d = new Date(Number(ms));
    if (isNaN(d.getTime())) return "";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear();
  }

  function syncControls() {
    var open = on && stage() && !stage().hidden && current;
    var prev = el("street-prev"), next = el("street-next"), date = el("street-date"), alts = el("street-alts");
    if (prev) prev.hidden = !open;
    if (next) next.hidden = !open;
    var ready = seqList && seqId && current && seqId === current.sequence;
    if (prev) {
      prev.disabled = !(ready && seqIndex > 0);
      prev.title = ready ? "Previous photo (" + (seqIndex + 1) + " of " + seqList.length + ")" : "Loading sequence…";
    }
    if (next) {
      next.disabled = !(ready && seqIndex >= 0 && seqIndex < seqList.length - 1);
      next.title = ready ? "Next photo (" + (seqIndex + 1) + " of " + seqList.length + ")" : "Loading sequence…";
    }
    if (date) {
      var text = "";
      if (open) {
        var when = formatDate(current.captured_at);
        text = when ? "Captured " + when : "Capture date unknown";
        if (ready && seqIndex >= 0) text += " · " + (seqIndex + 1) + " / " + seqList.length;
        if (current.pano) text += " · 360°";
      }
      date.textContent = text;
      date.hidden = !text;
    }
    if (alts) alts.hidden = !open;
  }

  function loadSequence(info) {
    var seq = info.sequence || "";
    if (seq && seq === seqId && seqList) {
      seqIndex = -1;
      for (var i = 0; i < seqList.length; i++) if (seqList[i].id === info.id) { seqIndex = i; break; }
      syncControls();
      return;
    }
    seqId = seq;
    seqList = null;
    seqIndex = -1;
    syncControls();
    if (!info.id) return;
    var token = ++seqToken;
    fetch("/api/street/sequence?id=" + encodeURIComponent(info.id)).then(function (res) { return res.json(); }).then(function (body) {
      if (token !== seqToken || !on || !current || current.id !== info.id && (!body || body.sequence !== seqId)) return;
      if (!body || !body.ok || !Array.isArray(body.images)) { syncControls(); return; }
      seqId = body.sequence || seq;
      seqList = body.images;
      seqIndex = -1;
      for (var i = 0; i < seqList.length; i++) if (seqList[i].id === current.id) { seqIndex = i; break; }
      if (seqIndex < 0 && seqList.length) {
        // The opened photo was filtered out (no usable image); place it by capture time.
        seqList.push(current);
        seqList.sort(function (a, b) { return (a.captured_at || 0) - (b.captured_at || 0); });
        seqIndex = seqList.indexOf(current);
      }
      syncControls();
    }).catch(function () { syncControls(); });
  }

  function openPhoto(info, keepAlts) {
    var box = stage();
    if (!box) return;
    showNote("");
    covNote = "";
    box.hidden = false;
    current = info;
    if (!keepAlts) hideAlts();
    var hint = el("street-hint");
    if (hint) hint.hidden = !info.pano;
    showMarker(info);
    loadSequence(info);
    syncControls();
    var token = ++photoToken;
    var image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = function () {
      if (!on || token !== photoToken) return;
      if (info.pano) showPano(image);
      else showFlat(image.src);
    };
    image.onerror = function () {
      if (!on || token !== photoToken) return;
      hideStage();
      showNote("That street photo did not open.");
      syncControls();
    };
    image.src = info.image;
  }

  function step(delta) {
    if (!on || !seqList || !current || seqId !== current.sequence) return;
    var idx = seqIndex + delta;
    if (idx < 0 || idx >= seqList.length) return;
    seqIndex = idx;
    openPhoto(seqList[idx], false);
  }

  // ------------------------------------------------------------ other photos here
  function hideAlts() {
    var list = el("street-alt-list"), btn = el("street-alts");
    if (list) { list.hidden = true; list.innerHTML = ""; }
    if (btn) btn.setAttribute("aria-expanded", "false");
    altToken++;
  }

  function altLabel(row) {
    var when = formatDate(row.captured_at) || "Date unknown";
    var dir = "";
    if (Number.isFinite(row.compass)) {
      var dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      dir = " · facing " + dirs[Math.round((((row.compass % 360) + 360) % 360) / 45) % 8];
    }
    var same = current && row.sequence && row.sequence === current.sequence ? " · same sequence" : "";
    return when + (row.pano ? " · 360°" : "") + dir + " · " + Math.round(row.meters || 0) + " m" + same;
  }

  function toggleAlts() {
    var list = el("street-alt-list"), btn = el("street-alts");
    if (!list || !current) return;
    if (!list.hidden) { hideAlts(); return; }
    if (btn) btn.setAttribute("aria-expanded", "true");
    list.hidden = false;
    list.textContent = "Looking for other photos…";
    var token = ++altToken;
    var url = "/api/street/nearby?lat=" + encodeURIComponent(Number(current.lat).toFixed(6)) +
      "&lng=" + encodeURIComponent(Number(current.lon).toFixed(6)) + "&exclude=" + encodeURIComponent(current.id);
    fetch(url).then(function (res) { return res.json(); }).then(function (body) {
      if (token !== altToken) return;
      list.innerHTML = "";
      var rows = body && body.ok && Array.isArray(body.images) ? body.images : [];
      if (!rows.length) { list.textContent = "No other photos near this spot."; return; }
      rows.forEach(function (row) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "street-alt-item";
        b.setAttribute("role", "listitem");
        b.setAttribute("data-street-alt", row.id);
        b.textContent = altLabel(row);
        b.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
          hideAlts();
          openPhoto(row, false);
        });
        list.appendChild(b);
      });
    }).catch(function () {
      if (token !== altToken) return;
      list.textContent = "Other photos are not available right now.";
    });
  }

  function pick(screen) {
    if (!on) return false;
    var point = groundPoint(screen);
    if (!point) return true;
    if (busy) return true;
    busy = true;
    var id = ++requestId;
    showNote("Looking for a street photo…");
    var url = "/api/street?lat=" + encodeURIComponent(point.lat.toFixed(6)) + "&lng=" + encodeURIComponent(point.lon.toFixed(6));
    fetch(url).then(function (res) { return res.json(); }).then(function (body) {
      if (id !== requestId || !on) return;
      busy = false;
      if (!body || !body.ok || !body.image) {
        showNote(body && body.error === "unavailable"
          ? "Street photos are not available right now."
          : "No street photo near that point.");
        return;
      }
      openPhoto(body);
    }).catch(function () {
      if (id !== requestId || !on) return;
      busy = false;
      showNote("Street photos are not available right now.");
    });
    return true;
  }

  function pointerDown(event) {
    if (!stage() || stage().hidden) return;
    if (event.target && event.target.closest && event.target.closest("button, .street-alt-list")) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    if (event.pointerId != null && event.currentTarget.setPointerCapture) {
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) {}
    }
  }

  function pointerMove(event) {
    if (!dragging || !texture) return;
    yaw -= (event.clientX - lastX) * 0.004;
    pitch -= (event.clientY - lastY) * 0.004;
    if (pitch > 1.15) pitch = 1.15;
    if (pitch < -1.15) pitch = -1.15;
    lastX = event.clientX;
    lastY = event.clientY;
    draw();
  }

  function pointerUp() { dragging = false; }

  function onWheel(event) {
    if (!texture || !stage() || stage().hidden) return;
    event.preventDefault();
    fov += event.deltaY * 0.001;
    if (fov < 0.4) fov = 0.4;
    if (fov > 1.5) fov = 1.5;
    draw();
  }

  function bindButton(id, fn) {
    var b = el(id);
    if (!b || b._gsaStreet) return;
    b._gsaStreet = true;
    b.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      fn();
    });
  }

  function attach(next) {
    viewer = next;
    button = el("street-view");
    if (button && !button._gsaStreet) {
      button._gsaStreet = true;
      button.addEventListener("click", function () {
        if (on) clearAll();
        else begin();
      });
    }
    var box = stage();
    if (box && !box._gsaStreet) {
      box._gsaStreet = true;
      box.addEventListener("pointerdown", pointerDown);
      box.addEventListener("pointermove", pointerMove);
      box.addEventListener("pointerup", pointerUp);
      box.addEventListener("pointercancel", pointerUp);
      box.addEventListener("wheel", onWheel, { passive: false });
    }
    bindButton("street-view-close", clearAll);
    bindButton("street-prev", function () { step(-1); });
    bindButton("street-next", function () { step(1); });
    bindButton("street-alts", toggleAlts);
    root.addEventListener("resize", function () { if (texture) draw(); if (on) scheduleCoverage(); });
    syncButton();
    syncControls();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", function (event) {
      if (!on || event.key !== "Escape") return;
      clearAll();
      event.preventDefault();
      event.stopPropagation();
    }, true);
    document.addEventListener("keydown", function (event) {
      if (!on || !stage() || stage().hidden) return;
      if (event.key === "ArrowLeft") { step(-1); event.preventDefault(); }
      else if (event.key === "ArrowRight") { step(1); event.preventDefault(); }
    });
  }

  root.GsaStreet = {
    attach: attach,
    active: function () { return on; },
    pick: pick,
    clear: clearAll,
    show: openPhoto,
    current: function () { return current; },
    sequence: function () { return { id: seqId, index: seqIndex, length: seqList ? seqList.length : 0 }; },
    coverage: function () { return { on: !!covLines, tiles: Object.keys(covTiles).length, lines: coverageCount() }; },
    step: step,
  };
})(typeof window !== "undefined" ? window : globalThis);
