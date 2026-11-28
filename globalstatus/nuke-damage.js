/* Global Status Nuke Simulator: damage FX before the rings appear.
 *
 * Flash, expanding shockwave, building damage, fire/smoke/debris particles,
 * and a short post-process pulse. Then the existing mushroom cloud starts
 * (mushroom-cloud.js) and the rings are drawn by effects-radius.js.
 *
 * This file is the home for that sequence so the work stays off the
 * effects-radius.js / index.html edits on feat/nuke-gz-ring-info.
 *
 * Building tiles: the site does not currently load Cesium OSM Buildings or
 * Google Photorealistic 3D Tiles (no Cesium ion token is wired; terrain is
 * ArcGIS, imagery is GIBS). If a Cesium3DTileset is later added to the
 * viewer, it is styled by distance from ground zero. Until then a keyless
 * procedural downtown stands in so the damage can be seen. Optional OSM
 * footprints are prefetched if Overpass answers in time; they are not required.
 */
(function (root) {
  "use strict";

  var M_PER_MILE = 1609.344;
  var viewer = null;
  var running = null;
  var proxies = [];
  var proxyPrim = null;
  var stages = [];
  var particles = [];
  var shockEntities = [];
  var tileListeners = [];
  var touchedFeatures = [];
  var osmCache = {};
  var uniforms = { flash: 0, tint: 0, desat: 0 };

  function now() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function isMobileFlag(explicit) {
    if (explicit != null) return Boolean(explicit);
    try { return window.matchMedia && window.matchMedia("(max-width: 800px)").matches; } catch (e) { return false; }
  }

  function ringMiles(effects, name) {
    var rings = (effects && effects.rings) || [];
    for (var i = 0; i < rings.length; i += 1) {
      if (rings[i].name === name && rings[i].miles > 0) return rings[i].miles;
    }
    return 0;
  }

  function radiiM(effects) {
    var fireball = ringMiles(effects, "Fireball") * M_PER_MILE;
    var psi20 = ringMiles(effects, "20 psi") * M_PER_MILE;
    var psi5 = ringMiles(effects, "5 psi") * M_PER_MILE;
    var psi1 = ringMiles(effects, "1 psi") * M_PER_MILE;
    var thermal = ringMiles(effects, "3rd-degree burns") * M_PER_MILE;
    if (!(fireball > 0)) fireball = 200;
    if (!(psi20 > 0)) psi20 = fireball * 1.6;
    if (!(psi5 > 0)) psi5 = Math.max(psi20 * 2.2, fireball * 4);
    if (!(psi1 > 0)) psi1 = Math.max(psi5 * 2.4, fireball * 8);
    if (!(thermal > 0)) thermal = psi1;
    return {
      fireball: fireball,
      psi20: Math.max(psi20, fireball),
      psi5: Math.max(psi5, psi20),
      psi1: Math.max(psi1, psi5),
      thermal: Math.max(thermal, psi5 * 0.8)
    };
  }

  // 15 kt ~ 2.1 s, 1 Mt ~ 4 s, clamped to 2–4 s.
  function damageSeconds(kt) {
    var w = Math.max(0.001, Number(kt) || 15);
    var t = 2.1 + 1.9 * clamp(Math.log(w / 15) / Math.log(1000 / 15), 0, 1);
    return clamp(t, 2, 4);
  }

  function bind(opts) {
    opts = opts || {};
    if (opts.viewer) viewer = opts.viewer;
  }

  function requestRender() {
    try {
      if (viewer && viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  function enu(lon, lat) {
    var origin = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
    return Cesium.Transforms.eastNorthUpToFixedFrame(origin);
  }

  function makePuffTexture(fill) {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, fill || "rgba(255,255,255,0.95)");
    grd.addColorStop(0.45, fill || "rgba(255,200,120,0.55)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function addStages() {
    if (!viewer || !Cesium.PostProcessStage) return;
    var fs =
      "uniform sampler2D colorTexture;\n" +
      "in vec2 v_textureCoordinates;\n" +
      "uniform float u_flash;\n" +
      "uniform float u_tint;\n" +
      "uniform float u_desat;\n" +
      "void main() {\n" +
      "  vec4 color = texture(colorTexture, v_textureCoordinates);\n" +
      "  float g = dot(color.rgb, vec3(0.299, 0.587, 0.114));\n" +
      "  vec3 rgb = mix(color.rgb, vec3(g), clamp(u_desat, 0.0, 1.0));\n" +
      "  rgb = mix(rgb, rgb * vec3(1.25, 0.48, 0.18), clamp(u_tint, 0.0, 1.0));\n" +
      "  rgb = mix(rgb, vec3(1.0), clamp(u_flash, 0.0, 1.0));\n" +
      "  out_FragColor = vec4(rgb, 1.0);\n" +
      "}\n";
    try {
      var stage = new Cesium.PostProcessStage({
        name: "gsa-nuke-damage",
        fragmentShader: fs,
        uniforms: {
          u_flash: function () { return uniforms.flash; },
          u_tint: function () { return uniforms.tint; },
          u_desat: function () { return uniforms.desat; }
        }
      });
      viewer.scene.postProcessStages.add(stage);
      stages.push(stage);
    } catch (err) {
      stages = [];
    }
  }

  function removeStages() {
    if (!viewer) { stages = []; return; }
    stages.forEach(function (s) {
      try { viewer.scene.postProcessStages.remove(s); } catch (e) {}
      try { if (s.destroy) s.destroy(); } catch (e) {}
    });
    stages = [];
    uniforms.flash = uniforms.tint = uniforms.desat = 0;
  }

  var shockRadius = 10;
  var shockLon = 0;
  var shockLat = 0;

  function shockPositions(radiusM, heightM) {
    var r = Math.max(8, radiusM);
    var pts = [];
    var n = 96;
    var model = enu(shockLon, shockLat);
    var i, ang, local, world;
    for (i = 0; i <= n; i += 1) {
      ang = (i / n) * Math.PI * 2;
      local = new Cesium.Cartesian3(Math.cos(ang) * r, Math.sin(ang) * r, heightM);
      world = Cesium.Matrix4.multiplyByPoint(model, local, new Cesium.Cartesian3());
      pts.push(world);
    }
    return pts;
  }

  function addShock(gz) {
    if (!viewer) return;
    shockLon = gz.lon;
    shockLat = gz.lat;
    shockRadius = 10;
    var src = viewer.entities;
    shockEntities.push(src.add({
      id: "gsa-nuke-shock-ring",
      polyline: {
        positions: new Cesium.CallbackProperty(function () { return shockPositions(shockRadius, 35); }, false),
        width: 8,
        material: new Cesium.ColorMaterialProperty(Cesium.Color.fromCssColorString("#fff4c0").withAlpha(0.95)),
        clampToGround: false
      }
    }));
    shockEntities.push(src.add({
      id: "gsa-nuke-shock-rim",
      polyline: {
        positions: new Cesium.CallbackProperty(function () { return shockPositions(shockRadius * 0.97, 18); }, false),
        width: 4,
        material: new Cesium.ColorMaterialProperty(Cesium.Color.fromCssColorString("#ffb347").withAlpha(0.7)),
        clampToGround: false
      }
    }));
  }

  function updateShock(radiusM) {
    shockRadius = Math.max(8, radiusM);
  }

  function removeShock() {
    if (!viewer) { shockEntities = []; return; }
    shockEntities.forEach(function (e) {
      try { viewer.entities.remove(e); } catch (err) {}
    });
    shockEntities = [];
  }

  function puffUp(boost) {
    return function (p, dt) {
      if (p.velocity) p.velocity.z += boost * dt;
    };
  }

  function addParticles(gz, R, mobile) {
    if (!viewer || !Cesium.ParticleSystem) return;
    var scene = viewer.scene;
    var model = enu(gz.lon, gz.lat);
    var scale = Math.max(0.35, Math.min(8, R.fireball / 200));
    var cut = mobile ? 0.35 : 1;
    var texFlash = makePuffTexture("rgba(255,255,255,1)");
    var texFire = makePuffTexture("rgba(255,160,40,1)");
    var texSmoke = makePuffTexture("rgba(70,70,70,1)");
    var texDebris = makePuffTexture("rgba(40,28,18,1)");

    function sys(opts) {
      var ps = scene.primitives.add(new Cesium.ParticleSystem({
        image: opts.image,
        startColor: opts.startColor,
        endColor: opts.endColor,
        startScale: opts.startScale,
        endScale: opts.endScale,
        minimumParticleLife: opts.minLife,
        maximumParticleLife: opts.maxLife,
        minimumSpeed: opts.minSpeed,
        maximumSpeed: opts.maxSpeed,
        emissionRate: opts.rate * cut,
        emitter: opts.emitter,
        emitterModelMatrix: Cesium.Matrix4.IDENTITY,
        modelMatrix: model,
        lifetime: opts.lifetime,
        sizeInMeters: true,
        updateCallback: opts.update
      }));
      particles.push(ps);
      return ps;
    }

    sys({
      image: texFlash,
      startColor: Cesium.Color.WHITE.withAlpha(0.95),
      endColor: Cesium.Color.fromCssColorString("#ffe9a0").withAlpha(0),
      startScale: 40 * scale, endScale: 160 * scale,
      minLife: 0.12, maxLife: 0.35,
      minSpeed: 20 * scale, maxSpeed: 80 * scale,
      rate: 220,
      emitter: new Cesium.SphereEmitter(Math.max(8, R.fireball * 0.25)),
      lifetime: 0.45,
      update: puffUp(4)
    });
    sys({
      image: texFire,
      startColor: Cesium.Color.fromCssColorString("#fff2c4").withAlpha(0.9),
      endColor: Cesium.Color.fromCssColorString("#e04a00").withAlpha(0),
      startScale: 18 * scale, endScale: 70 * scale,
      minLife: 0.5, maxLife: 1.4,
      minSpeed: 8 * scale, maxSpeed: 40 * scale,
      rate: 90,
      emitter: new Cesium.SphereEmitter(Math.max(12, R.fireball * 0.55)),
      lifetime: 2.2,
      update: puffUp(12)
    });
    sys({
      image: texFire,
      startColor: Cesium.Color.fromCssColorString("#ff7a18").withAlpha(0.75),
      endColor: Cesium.Color.fromCssColorString("#3a1000").withAlpha(0),
      startScale: 12 * scale, endScale: 48 * scale,
      minLife: 0.8, maxLife: 2.0,
      minSpeed: 4 * scale, maxSpeed: 22 * scale,
      rate: 50,
      emitter: new Cesium.SphereEmitter(Math.max(20, R.psi20 * 0.35)),
      lifetime: 3.5,
      update: puffUp(20)
    });
    sys({
      image: texSmoke,
      startColor: Cesium.Color.fromCssColorString("#5a5a5a").withAlpha(0.55),
      endColor: Cesium.Color.fromCssColorString("#1a1a1a").withAlpha(0),
      startScale: 22 * scale, endScale: 90 * scale,
      minLife: 1.2, maxLife: 3.2,
      minSpeed: 6 * scale, maxSpeed: 18 * scale,
      rate: 40,
      emitter: new Cesium.CircleEmitter(Math.max(30, R.psi5 * 0.25)),
      lifetime: 4.5,
      update: puffUp(28)
    });
    sys({
      image: texDebris,
      startColor: Cesium.Color.fromCssColorString("#3a2a1c").withAlpha(0.85),
      endColor: Cesium.Color.fromCssColorString("#1a120c").withAlpha(0),
      startScale: 6 * scale, endScale: 16 * scale,
      minLife: 0.6, maxLife: 1.8,
      minSpeed: 30 * scale, maxSpeed: 90 * scale,
      rate: 70,
      emitter: new Cesium.SphereEmitter(Math.max(10, R.fireball * 0.4)),
      lifetime: 2.4,
      update: puffUp(6)
    });
  }

  function removeParticles() {
    if (!viewer) { particles = []; return; }
    particles.forEach(function (ps) {
      try { viewer.scene.primitives.remove(ps); } catch (e) {}
      try { if (ps.destroy) ps.destroy(); } catch (e) {}
    });
    particles = [];
  }

  function eachTileset(cb) {
    if (!viewer || !Cesium.Cesium3DTileset) return;
    var prims = viewer.scene.primitives;
    for (var i = 0; i < prims.length; i += 1) {
      var p = prims.get(i);
      if (p instanceof Cesium.Cesium3DTileset) cb(p);
    }
  }

  function featureDistanceM(feature, gzCartesian) {
    try {
      var lon = feature.getProperty("longitude") || feature.getProperty("cesium#longitude");
      var lat = feature.getProperty("latitude") || feature.getProperty("cesium#latitude");
      if (lon != null && lat != null) {
        return Cesium.Cartesian3.distance(
          Cesium.Cartesian3.fromDegrees(Number(lon), Number(lat)),
          gzCartesian
        );
      }
    } catch (e) {}
    try {
      var tile = feature.content && feature.content.tile;
      if (tile && tile.boundingSphere) {
        return Cesium.Cartesian3.distance(tile.boundingSphere.center, gzCartesian);
      }
    } catch (e) {}
    return null;
  }

  function damageForDistance(d, R) {
    if (!(d >= 0)) return "ok";
    var vapor = Math.max(R.fireball, R.psi20);
    if (d <= vapor) return "vapor";
    if (d <= R.psi5) return "collapse";
    var scorchR = Math.max(R.psi1, R.thermal);
    if (d <= scorchR) return "scorch";
    return "ok";
  }

  function attachTilesetStyling(gz, R) {
    var gzCartesian = Cesium.Cartesian3.fromDegrees(gz.lon, gz.lat);
    var count = 0;
    eachTileset(function (tileset) {
      count += 1;
      var onVis = function (tile) {
        if (!running) return;
        var content = tile.content;
        if (!content || !content.featuresLength) return;
        var front = running.frontM;
        for (var i = 0; i < content.featuresLength; i += 1) {
          var f = content.getFeature(i);
          if (!f) continue;
          if (f._gsaOrigColor === undefined) {
            f._gsaOrigColor = Cesium.Color.clone(f.color || Cesium.Color.WHITE);
            f._gsaOrigShow = f.show !== false;
            touchedFeatures.push(f);
          }
          var d = featureDistanceM(f, gzCartesian);
          if (d == null || d > front) {
            f.color = f._gsaOrigColor;
            f.show = f._gsaOrigShow;
            continue;
          }
          var kind = damageForDistance(d, R);
          if (kind === "vapor" || kind === "collapse") {
            f.show = false;
          } else if (kind === "scorch") {
            f.show = f._gsaOrigShow;
            f.color = Cesium.Color.fromCssColorString("#2a1a12");
          } else {
            f.color = f._gsaOrigColor;
            f.show = f._gsaOrigShow;
          }
        }
      };
      tileset.tileVisible.addEventListener(onVis);
      tileListeners.push({ tileset: tileset, fn: onVis });
    });
    return count;
  }

  function restoreTilesets() {
    tileListeners.forEach(function (rec) {
      try { rec.tileset.tileVisible.removeEventListener(rec.fn); } catch (e) {}
    });
    tileListeners = [];
    touchedFeatures.forEach(function (f) {
      try {
        if (f._gsaOrigColor) f.color = f._gsaOrigColor;
        if (f._gsaOrigShow !== undefined) f.show = f._gsaOrigShow;
        delete f._gsaOrigColor;
        delete f._gsaOrigShow;
      } catch (e) {}
    });
    touchedFeatures = [];
  }

  function hash(i) {
    var x = (i * 1103515245 + 12345) & 0x7fffffff;
    return x / 0x7fffffff;
  }

  function buildProxyCity(gz, R, mobile) {
    if (proxyPrim) removeProxies();
    var model = enu(gz.lon, gz.lat);
    var cap = mobile ? 420 : 900;
    var core = Math.min(
      Math.max(R.psi5 * 1.7, (R.thermal || R.psi1) * 0.55, 1200),
      mobile ? 4000 : 14000
    );
    var n = Math.floor(Math.sqrt(cap * 1.25));
    if (n < 9) n = 9;
    if (n % 2 === 0) n += 1;
    var step = (core * 2) / n;
    var block = Math.max(28, step * 0.62);
    var mid = (n - 1) / 2;
    var candidates = [];
    var iy, ix, east, north, d;
    for (iy = 0; iy < n; iy += 1) {
      for (ix = 0; ix < n; ix += 1) {
        east = (ix - mid) * step + (hash(ix * 17 + iy) - 0.5) * step * 0.12;
        north = (iy - mid) * step + (hash(ix + iy * 31) - 0.5) * step * 0.12;
        d = Math.sqrt(east * east + north * north);
        if (d > core) continue;
        if (hash(ix * 13 + iy * 7) < 0.1) continue;
        candidates.push({ ix: ix, iy: iy, east: east, north: north, d: d });
      }
    }
    candidates.sort(function (a, b) { return a.d - b.d; });
    if (candidates.length > cap) candidates.length = cap;
    var instances = [];
    var meta = [];
    var added, h, w, l, geometry, local, world, color, id;
    for (added = 0; added < candidates.length; added += 1) {
      var c = candidates[added];
      h = 28 + hash(c.ix * 3 + c.iy * 11) * 40;
      if (c.d < core * 0.28) h += 80 + hash(c.ix + c.iy) * 140;
      else if (c.d < core * 0.55) h += 24 + hash(c.ix * 5 + c.iy) * 50;
      w = block * (0.7 + hash(c.ix + 40) * 0.35);
      l = block * (0.7 + hash(c.iy + 90) * 0.35);
      id = added;
      geometry = Cesium.BoxGeometry.fromDimensions({
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        dimensions: new Cesium.Cartesian3(w, l, h)
      });
      local = Cesium.Matrix4.fromTranslation(new Cesium.Cartesian3(c.east, c.north, h / 2), new Cesium.Matrix4());
      world = Cesium.Matrix4.multiply(model, local, new Cesium.Matrix4());
      color = Cesium.Color.fromCssColorString("#d8d2c6").withAlpha(1);
      instances.push(new Cesium.GeometryInstance({
        geometry: geometry,
        modelMatrix: world,
        id: "gsa-bldg-" + id,
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(color),
          show: new Cesium.ShowGeometryInstanceAttribute(true)
        }
      }));
      meta.push({ i: id, d: c.d, h: h, state: "ok" });
    }
    if (!instances.length) return 0;
    var prim = viewer.scene.primitives.add(new Cesium.Primitive({
      geometryInstances: instances,
      appearance: new Cesium.PerInstanceColorAppearance({
        translucent: false,
        closed: true
      }),
      asynchronous: false,
      shadows: Cesium.ShadowMode.DISABLED
    }));
    proxyPrim = prim;
    proxies = meta;
    return meta.length;
  }

  function updateProxies(frontM, R) {
    if (!proxyPrim || !proxies.length) return;
    for (var i = 0; i < proxies.length; i += 1) {
      var b = proxies[i];
      if (b.d > frontM) continue;
      var kind = damageForDistance(b.d, R);
      if (kind === b.state) continue;
      b.state = kind;
      try {
        var attr = proxyPrim.getGeometryInstanceAttributes("gsa-bldg-" + b.i);
        if (!attr) continue;
        if (kind === "vapor" || kind === "collapse") {
          if (attr.show) attr.show = Cesium.ShowGeometryInstanceAttribute.toValue(false, attr.show);
        } else if (kind === "scorch") {
          if (attr.color) attr.color = Cesium.ColorGeometryInstanceAttribute.toValue(Cesium.Color.fromCssColorString("#2a1810"), attr.color);
        }
      } catch (e) {}
    }
  }

  function removeProxies() {
    if (proxyPrim && viewer) {
      try { viewer.scene.primitives.remove(proxyPrim); } catch (e) {}
      try { if (proxyPrim.destroy) proxyPrim.destroy(); } catch (e) {}
    }
    proxyPrim = null;
    proxies = [];
  }

  function prefetch(lon, lat) {
    var key = Number(lat).toFixed(3) + "," + Number(lon).toFixed(3);
    if (viewer && !proxyPrim && !running) {
      var modest = { rings: [
        { name: "Fireball", miles: 0.12 },
        { name: "20 psi", miles: 0.35 },
        { name: "5 psi", miles: 1.1 },
        { name: "1 psi", miles: 2.4 },
        { name: "3rd-degree burns", miles: 1.9 }
      ]};
      try { buildProxyCity({ lon: lon, lat: lat }, radiiM(modest), isMobileFlag()); } catch (e) {}
      requestRender();
    }
    if (osmCache[key] || osmCache[key + ":pending"]) return;
    osmCache[key + ":pending"] = true;
    var q = "[out:json][timeout:12];way[\"building\"](around:1200," + lat + "," + lon + ");out geom 80;";
    var url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q);
    try {
      fetch(url, { mode: "cors" }).then(function (res) {
        return res.ok ? res.json() : null;
      }).then(function (data) {
        osmCache[key + ":pending"] = false;
        osmCache[key] = data;
      }).catch(function () { osmCache[key + ":pending"] = false; });
    } catch (e) { osmCache[key + ":pending"] = false; }
  }

  function releaseCamera() {
    if (!viewer) return;
    try { viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY); } catch (e) {}
  }

  function flyClose(gz, R) {
    if (!viewer) return;
    var range = Math.max(900, Math.min(Math.max(R.psi5 * 0.7, 1100), 4500));
    var target = Cesium.Cartesian3.fromDegrees(gz.lon, gz.lat, 0);
    try {
      viewer.camera.cancelFlight();
      var transform = Cesium.Transforms.eastNorthUpToFixedFrame(target);
      viewer.camera.lookAtTransform(
        transform,
        new Cesium.HeadingPitchRange(Cesium.Math.toRadians(-48), Cesium.Math.toRadians(-26), range)
      );
    } catch (e) {}
  }

  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }

  function updateFx(s, dur, R) {
    var flash = 0, tint = 0, desat = 0;
    if (s < 0.12) flash = 1;
    else if (s < 0.55) flash = 1 - (s - 0.12) / 0.43;
    if (s < 0.2) tint = 0.15 * (s / 0.2);
    else if (s < 1.6) tint = 0.15 + 0.55 * (1 - (s - 0.2) / 1.4);
    else if (s < dur) tint = 0.15 * (1 - (s - 1.6) / Math.max(0.2, dur - 1.6));
    if (s > 0.25 && s < 1.1) desat = 0.55 * ((s - 0.25) / 0.85);
    else if (s >= 1.1 && s < dur) desat = 0.55 * (1 - (s - 1.1) / Math.max(0.2, dur - 1.1));
    uniforms.flash = clamp(flash, 0, 1);
    uniforms.tint = clamp(tint, 0, 0.75);
    uniforms.desat = clamp(desat, 0, 0.65);

    var front;
    if (s < 0.08) front = R.fireball * 0.2;
    else {
      front = R.fireball * 0.4 + easeOut((s - 0.08) / Math.max(0.4, dur - 0.15)) * (Math.max(R.psi1, R.thermal) - R.fireball * 0.4);
    }
    if (running) running.frontM = front;
    updateShock(front);
    updateProxies(front, R);
  }

  function stopFx() {
    uniforms.flash = uniforms.tint = uniforms.desat = 0;
    removeStages();
    removeParticles();
    removeShock();
    requestRender();
  }

  function clear() {
    running = null;
    stopFx();
    restoreTilesets();
    removeProxies();
    requestRender();
  }

  function stop() {
    running = null;
    stopFx();
  }

  function play(opts) {
    opts = opts || {};
    if (!viewer && opts.viewer) viewer = opts.viewer;
    if (!viewer || !opts.gz || !opts.effects) return false;
    clear();
    var gz = opts.gz;
    var effects = opts.effects;
    var R = radiiM(effects);
    var mobile = isMobileFlag(opts.mobile);
    var dur = damageSeconds(effects.kt);
    flyClose(gz, R);
    addStages();
    addShock(gz);
    addParticles(gz, R, mobile);
    var tiles = attachTilesetStyling(gz, R);
    var nProxy = 0;
    if (tiles === 0) nProxy = buildProxyCity(gz, R, mobile);
    var t0 = now();
    var cloudStarted = false;
    running = {
      t0: t0, job: opts.job, frontM: 0, dur: dur, R: R, tiles: tiles, proxies: nProxy,
      stats: { tiles: tiles, proxies: nProxy, mobile: mobile, dur: dur, kt: effects.kt }
    };

    function tick() {
      if (!running || running.t0 !== t0) return;
      var s = (now() - t0) / 1000;
      updateFx(s, dur, R);
      requestRender();
      if (s >= dur && !cloudStarted) {
        cloudStarted = true;
        stopFx();
        releaseCamera();
        try { if (typeof opts.startCloud === "function") opts.startCloud(); } catch (e) {}
        if (running) running.cloudStarted = true;
        return;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return true;
  }

  function hasTilesets() {
    var n = 0;
    eachTileset(function () { n += 1; });
    return n;
  }

  root.GsaNukeDamage = {
    bind: bind,
    prefetch: prefetch,
    play: play,
    stop: stop,
    clear: clear,
    hasTilesets: hasTilesets,
    damageSeconds: damageSeconds,
    radiiM: radiiM,
    getRunning: function () { return running; }
  };
})(typeof window !== "undefined" ? window : globalThis);
