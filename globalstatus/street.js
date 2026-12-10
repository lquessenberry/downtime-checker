/* Street view. The bottom icon arms the next map click.
   That click asks the site for the nearest Mapillary photo and opens it here.
   A 360 photo can be dragged. A flat photo is shown as a picture.
   The icon stays the same color as the other map buttons. */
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
  }

  function clearAll() {
    requestId += 1;
    busy = false;
    on = false;
    hideStage();
    showNote("");
    releaseDoubleClick();
    setCursor(savedCursor || "");
    savedCursor = "";
    syncButton();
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

  function openPhoto(info) {
    var box = stage();
    if (!box) return;
    showNote("");
    box.hidden = false;
    var hint = el("street-hint");
    if (hint) hint.hidden = !info.pano;
    var image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = function () {
      if (!on) return;
      if (info.pano) showPano(image);
      else showFlat(image.src);
    };
    image.onerror = function () {
      if (!on) return;
      hideStage();
      showNote("That street photo did not open.");
    };
    image.src = info.image;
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
    if (event.target && event.target.closest && event.target.closest("button")) return;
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
    var close = el("street-view-close");
    if (close && !close._gsaStreet) {
      close._gsaStreet = true;
      close.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        clearAll();
      });
    }
    root.addEventListener("resize", function () { if (texture) draw(); });
    syncButton();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", function (event) {
      if (!on || event.key !== "Escape") return;
      clearAll();
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  root.GsaStreet = {
    attach: attach,
    active: function () { return on; },
    pick: pick,
    clear: clearAll,
    show: openPhoto,
  };
})(typeof window !== "undefined" ? window : globalThis);
