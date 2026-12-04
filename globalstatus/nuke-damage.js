/* global Cesium */
/**
 * Nuke Simulator damage FX: flash, shockwave, 3D Tiles building damage,
 * ground scar, and particles, played before the mushroom cloud and rings.
 *
 * Cesium OSM Buildings load lazily while the nuke layer is on, and stay as a
 * subtle city layer for that mode only. No procedural stand-in buildings.
 */
(function (root) {
  "use strict";

  var viewer = null;
  var running = null;
  var cameraLocked = false;
  var uniforms = { flash: 0, tint: 0, desat: 0 };
  var stages = [];
  var particles = [];
  var shockEntities = [];
  var scarEntities = [];
  var tileListeners = [];
  var touchedFeatures = [];
  var osmTileset = null;
  var osmPromise = null;
  var osmWanted = false;
  var osmError = "";
  var damageShader = null;
  var shockRadius = 10;
  var shockLon = 0;
  var shockLat = 0;
  var scarRadii = { inner: 8, mid: 8, outer: 8 };
  var scarCanvases = { inner: null, mid: null, outer: null };

  function now() {
    return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  }

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function isMobileFlag(explicit) {
    if (typeof explicit === "boolean") return explicit;
    return !!(root.matchMedia && root.matchMedia("(max-width: 800px)").matches);
  }

  function ringMiles(effects, name) {
    var rings = (effects && effects.rings) || [];
    var i, ring;
    for (i = 0; i < rings.length; i += 1) {
      ring = rings[i];
      if (ring && ring.name === name && ring.miles > 0) return ring.miles;
    }
    return 0;
  }

  function radiiM(effects) {
    var M = 1609.344;
    return {
      fireball: ringMiles(effects, "Fireball") * M,
      psi20: ringMiles(effects, "20 psi") * M,
      psi5: ringMiles(effects, "5 psi") * M,
      psi1: ringMiles(effects, "1 psi") * M,
      thermal: ringMiles(effects, "3rd-degree burns") * M
    };
  }

  function damageSeconds(kt) {
    var y = Number(kt) || 15;
    var t = Math.log(Math.max(y, 1) / 15) / Math.log(1000 / 15);
    return 2.1 + 1.9 * clamp(t, 0, 1);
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

  function enu(lon, lat, h) {
    var origin = Cesium.Cartesian3.fromDegrees(lon, lat, h || 0);
    return Cesium.Transforms.eastNorthUpToFixedFrame(origin);
  }

  function makePuffTexture(inner, mid) {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    grd.addColorStop(0, inner || "rgba(255,255,255,0.95)");
    grd.addColorStop(0.35, mid || inner || "rgba(255,200,120,0.7)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function RingEmitter(radius, thickness) {
    this.radius = Math.max(8, radius || 8);
    this.thickness = thickness || 40;
  }
  RingEmitter.prototype.emit = function (particle) {
    var r = Math.max(4, this.radius + (Math.random() - 0.5) * this.thickness);
    var a = Math.random() * Math.PI * 2;
    var c = Math.cos(a);
    var s = Math.sin(a);
    particle.position = Cesium.Cartesian3.fromElements(c * r, s * r, 8 + Math.random() * 28, particle.position);
    var up = 0.4 + Math.random() * 0.5;
    var len = Math.sqrt(c * c + s * s + up * up) || 1;
    particle.velocity = Cesium.Cartesian3.fromElements(c / len, s / len, up / len, particle.velocity);
  };

  function makeScarCanvas(kind) {
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(256, 256, 8, 256, 256, 248);
    if (kind === "inner") {
      grd.addColorStop(0, "rgba(6,4,3,0.96)");
      grd.addColorStop(0.45, "rgba(18,10,7,0.88)");
      grd.addColorStop(0.8, "rgba(28,14,8,0.4)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
    } else if (kind === "mid") {
      grd.addColorStop(0, "rgba(12,8,6,0.8)");
      grd.addColorStop(0.35, "rgba(32,16,10,0.72)");
      grd.addColorStop(0.7, "rgba(48,22,10,0.38)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      grd.addColorStop(0, "rgba(28,12,6,0.42)");
      grd.addColorStop(0.4, "rgba(50,20,8,0.32)");
      grd.addColorStop(0.75, "rgba(70,28,10,0.12)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
    }
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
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
      "  vec4 c = texture(colorTexture, v_textureCoordinates);\n" +
      "  float g = dot(c.rgb, vec3(0.299, 0.587, 0.114));\n" +
      "  vec3 col = mix(c.rgb, vec3(g), u_desat);\n" +
      "  col = mix(col, vec3(1.0, 0.55, 0.18), u_tint * 0.85);\n" +
      "  col = mix(col, vec3(1.0), u_flash);\n" +
      "  out_FragColor = vec4(col, 1.0);\n" +
      "}\n";
    try {
      var stage = new Cesium.PostProcessStage({
        fragmentShader: fs,
        uniforms: {
          u_flash: function () { return uniforms.flash; },
          u_tint: function () { return uniforms.tint; },
          u_desat: function () { return uniforms.desat; }
        }
      });
      viewer.scene.postProcessStages.add(stage);
      stages.push(stage);
    } catch (e) {}
  }

  function removeStages() {
    if (!viewer) { stages = []; return; }
    stages.forEach(function (s) {
      try { viewer.scene.postProcessStages.remove(s); } catch (e) {}
    });
    stages = [];
  }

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

  function addScar(gz) {
    if (!viewer) return;
    scarCanvases.inner = scarCanvases.inner || makeScarCanvas("inner");
    scarCanvases.mid = scarCanvases.mid || makeScarCanvas("mid");
    scarCanvases.outer = scarCanvases.outer || makeScarCanvas("outer");
    scarRadii.inner = scarRadii.mid = scarRadii.outer = 8;
    var pos = Cesium.Cartesian3.fromDegrees(gz.lon, gz.lat);
    function band(id, key, maxAlpha) {
      return viewer.entities.add({
        id: id,
        position: pos,
        ellipse: {
          semiMajorAxis: new Cesium.CallbackProperty(function () { return Math.max(8, scarRadii[key]); }, false),
          semiMinorAxis: new Cesium.CallbackProperty(function () { return Math.max(8, scarRadii[key]); }, false),
          height: 1,
          material: new Cesium.ImageMaterialProperty({
            image: scarCanvases[key],
            transparent: true,
            color: Cesium.Color.WHITE.withAlpha(maxAlpha)
          })
        }
      });
    }
    scarEntities.push(band("gsa-nuke-scar-outer", "outer", 0.95));
    scarEntities.push(band("gsa-nuke-scar-mid", "mid", 1));
    scarEntities.push(band("gsa-nuke-scar-inner", "inner", 1));
  }

  function updateScar(frontM, R) {
    var vapor = Math.max(R.fireball, R.psi20);
    var mid = Math.max(vapor, R.psi5);
    var outer = Math.max(mid, R.psi1, R.thermal);
    scarRadii.inner = Math.max(8, Math.min(frontM, vapor));
    scarRadii.mid = Math.max(8, Math.min(frontM, mid));
    scarRadii.outer = Math.max(8, Math.min(frontM, outer));
  }

  function removeScar() {
    if (!viewer) { scarEntities = []; return; }
    scarEntities.forEach(function (e) {
      try { viewer.entities.remove(e); } catch (err) {}
    });
    scarEntities = [];
  }

  function puffUp(boost) {
    return function (p, dt) {
      if (p.velocity) p.velocity.z += boost * dt;
    };
  }

  function addParticles(gz, R, mobile) {
    if (!viewer || !Cesium.ParticleSystem) return;
    var scene = viewer.scene;
    var model = enu(gz.lon, gz.lat, 8);
    // Yield scale: 15 kt ~ 1, 1 Mt caps around 3. Modest meter sizes so
    // particles stay visible when the camera pulls back, without a giant card.
    var yScale = Math.max(0.75, Math.min(3, Math.sqrt(Math.max(R.fireball, 80) / 180)));
    var cut = mobile ? 0.28 : 1;
    var texFlash = makePuffTexture("rgba(255,255,255,1)", "rgba(255,230,160,0.85)");
    var texFire = makePuffTexture("rgba(255,250,210,1)", "rgba(255,90,10,0.95)");
    var texEmber = makePuffTexture("rgba(255,220,80,1)", "rgba(255,60,0,0.9)");
    var texSmoke = makePuffTexture("rgba(20,18,16,0.95)", "rgba(40,40,40,0.8)");
    var texDebris = makePuffTexture("rgba(70,40,20,1)", "rgba(30,18,10,0.7)");
    var front0 = Math.max(24, R.fireball * 0.8);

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
        sizeInMeters: opts.sizeInMeters !== false,
        updateCallback: opts.update
      }));
      ps._gsaKind = opts.kind || "core";
      particles.push(ps);
      return ps;
    }

    sys({
      kind: "core",
      image: texFlash,
      startColor: Cesium.Color.WHITE.withAlpha(0.95),
      endColor: Cesium.Color.fromCssColorString("#ffe9a0").withAlpha(0),
      startScale: 10 * yScale, endScale: 22 * yScale,
      minLife: 0.1, maxLife: 0.28,
      minSpeed: 8, maxSpeed: 28,
      rate: mobile ? 40 : 90,
      emitter: new Cesium.SphereEmitter(Math.max(10, R.fireball * 0.15)),
      lifetime: 0.4,
      update: puffUp(12)
    });
    sys({
      kind: "edge-fire",
      image: texFire,
      startColor: Cesium.Color.fromCssColorString("#fff6c8").withAlpha(1),
      endColor: Cesium.Color.fromCssColorString("#ff3a00").withAlpha(0),
      startScale: 8 * yScale, endScale: 20 * yScale,
      minLife: 0.6, maxLife: 1.5,
      minSpeed: 8, maxSpeed: 26,
      rate: 150,
      emitter: new RingEmitter(front0, Math.max(30, front0 * 0.15)),
      lifetime: 4.2,
      update: puffUp(28)
    });
    sys({
      kind: "scorch-ember",
      image: texEmber,
      startColor: Cesium.Color.fromCssColorString("#ffe070").withAlpha(1),
      endColor: Cesium.Color.fromCssColorString("#c42000").withAlpha(0),
      startScale: 5 * yScale, endScale: 12 * yScale,
      minLife: 0.5, maxLife: 1.3,
      minSpeed: 4, maxSpeed: 16,
      rate: 130,
      emitter: new RingEmitter(front0 * 0.8, Math.max(40, front0 * 0.25)),
      lifetime: 4.2,
      update: puffUp(16)
    });
    sys({
      kind: "zone-fire",
      image: texFire,
      startColor: Cesium.Color.fromCssColorString("#fff4b0").withAlpha(1),
      endColor: Cesium.Color.fromCssColorString("#ff2a00").withAlpha(0),
      startScale: 7 * yScale, endScale: 16 * yScale,
      minLife: 0.5, maxLife: 1.4,
      minSpeed: 6, maxSpeed: 20,
      rate: 120,
      emitter: new Cesium.CircleEmitter(Math.max(40, R.psi5 * 0.5)),
      lifetime: 4.2,
      update: puffUp(24)
    });
    sys({
      kind: "smoke",
      image: texSmoke,
      startColor: Cesium.Color.fromCssColorString("#2a2a2a").withAlpha(0.92),
      endColor: Cesium.Color.fromCssColorString("#0a0a0a").withAlpha(0),
      startScale: 16 * yScale, endScale: 42 * yScale,
      minLife: 1.6, maxLife: 3.6,
      minSpeed: 4, maxSpeed: 12,
      rate: 110,
      emitter: new Cesium.CircleEmitter(Math.max(40, R.psi5 * 0.45)),
      lifetime: 5,
      update: puffUp(46)
    });
    if (!mobile) {
      sys({
        kind: "edge-fire",
        image: texDebris,
        startColor: Cesium.Color.fromCssColorString("#6a3a18").withAlpha(0.95),
        endColor: Cesium.Color.fromCssColorString("#1a1008").withAlpha(0),
        startScale: 3 * yScale, endScale: 8 * yScale,
        minLife: 0.5, maxLife: 1.4,
        minSpeed: 20, maxSpeed: 55,
        rate: 70,
        emitter: new RingEmitter(front0, Math.max(20, front0 * 0.1)),
        lifetime: 3,
        update: puffUp(14)
      });
    }
  }

  function updateParticles(frontM, R) {
    var edge = Math.max(24, Math.min(frontM, Math.max(R.psi5, R.thermal, R.psi1) || frontM));
    var scorched = Math.max(24, Math.min(frontM * 0.88, Math.max(R.psi5 * 1.05, edge * 0.85)));
    var burned = Math.max(24, Math.min(frontM * 0.7, Math.max(R.psi5, edge * 0.55)));
    particles.forEach(function (ps) {
      if (!ps.emitter) return;
      try {
        if (ps._gsaKind === "edge-fire") {
          ps.emitter.radius = edge;
          if (ps.emitter.thickness == null) ps.emitter = new RingEmitter(edge, Math.max(30, edge * 0.08));
        } else if (ps._gsaKind === "scorch-ember") {
          ps.emitter.radius = scorched;
          if (ps.emitter.thickness == null) ps.emitter = new RingEmitter(scorched, Math.max(50, scorched * 0.2));
        } else if (ps._gsaKind === "zone-fire" || ps._gsaKind === "smoke") {
          if (Cesium.CircleEmitter) ps.emitter = new Cesium.CircleEmitter(burned);
        }
      } catch (e) {}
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
    if (osmTileset && !osmTileset.isDestroyed()) cb(osmTileset);
    var prims = viewer.scene.primitives;
    var i, p;
    for (i = 0; i < prims.length; i += 1) {
      p = prims.get(i);
      if (p && p !== osmTileset && p instanceof Cesium.Cesium3DTileset) cb(p);
    }
  }

  function featureDistanceM(feature, gzCartesian) {
    var lon, lat, tile;
    try {
      lon = feature.getProperty("cesium#longitude");
      if (lon == null) lon = feature.getProperty("longitude");
      if (lon == null) lon = feature.getProperty("Longitude");
      lat = feature.getProperty("cesium#latitude");
      if (lat == null) lat = feature.getProperty("latitude");
      if (lat == null) lat = feature.getProperty("Latitude");
      if (lon != null && lat != null) {
        return Cesium.Cartesian3.distance(
          Cesium.Cartesian3.fromDegrees(Number(lon), Number(lat), 0),
          gzCartesian
        );
      }
    } catch (e) {}
    try {
      tile = feature.content && feature.content.tile;
      if (tile && tile.boundingSphere) {
        return Cesium.Cartesian3.distance(tile.boundingSphere.center, gzCartesian);
      }
    } catch (e2) {}
    return Number.POSITIVE_INFINITY;
  }

  function damageForDistance(d, R) {
    var vapor = Math.max(R.fireball, R.psi20);
    if (d <= vapor) return "vapor";
    if (d <= R.psi5) return "collapse";
    if (d <= Math.max(R.psi1, R.thermal)) return "scorch";
    return "ok";
  }

  function rememberFeature(feature) {
    if (feature._gsaSaved) return;
    feature._gsaSaved = true;
    try {
      feature._gsaShow = feature.show;
      feature._gsaColor = feature.color ? Cesium.Color.clone(feature.color) : undefined;
    } catch (e) {}
    touchedFeatures.push(feature);
  }

  function applyFeatureDamage(feature, kind, glow) {
    rememberFeature(feature);
    try {
      if (kind === "vapor") {
        feature.show = false;
      } else if (kind === "collapse") {
        feature.show = false;
      } else if (kind === "scorch") {
        feature.show = true;
        var dark = Cesium.Color.fromCssColorString("#2a1810");
        var ember = Cesium.Color.fromCssColorString("#c45a12");
        feature.color = Cesium.Color.lerp(dark, ember, clamp(glow, 0, 0.7), new Cesium.Color());
      }
    } catch (e) {}
  }

  function attachTilesetStyling(gz, R) {
    var gzCartesian = Cesium.Cartesian3.fromDegrees(gz.lon, gz.lat, 0);
    var n = 0;
    eachTileset(function (tileset) {
      n += 1;
      attachShader(tileset, gzCartesian, R);
      var onVis = function (tile) {
        var content = tile.content;
        if (!content || !content.featuresLength) return;
        var i, feature, d, kind, glow;
        glow = running && running.glow != null ? running.glow : 0;
        var front = running && running.frontM != null ? running.frontM : 0;
        for (i = 0; i < content.featuresLength; i += 1) {
          try {
            feature = content.getFeature(i);
            d = featureDistanceM(feature, gzCartesian);
            if (d > front) continue;
            kind = damageForDistance(d, R);
            if (kind !== "ok") applyFeatureDamage(feature, kind, glow);
          } catch (e) {}
        }
      };
      try { tileset.tileVisible.addEventListener(onVis); } catch (e) {}
      tileListeners.push({ tileset: tileset, fn: onVis });
    });
    return n;
  }

  function attachShader(tileset, gzCartesian, R) {
    if (!tileset || !Cesium.CustomShader || !Cesium.UniformType) return;
    var vapor = Math.max(R.fireball, R.psi20);
    var scorch = Math.max(R.psi1, R.thermal);
    try {
      var shader = new Cesium.CustomShader({
        uniforms: {
          u_gz: { type: Cesium.UniformType.VEC3, value: Cesium.Cartesian3.clone(gzCartesian) },
          u_front: { type: Cesium.UniformType.FLOAT, value: 0 },
          u_psi20: { type: Cesium.UniformType.FLOAT, value: vapor },
          u_psi5: { type: Cesium.UniformType.FLOAT, value: R.psi5 },
          u_scorch: { type: Cesium.UniformType.FLOAT, value: scorch },
          u_glow: { type: Cesium.UniformType.FLOAT, value: 0 }
        },
        mode: Cesium.CustomShaderMode.MODIFY_MATERIAL,
        fragmentShaderText:
          "void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {\n" +
          "  vec3 p = fsInput.attributes.positionWC;\n" +
          "  float d = length(p - u_gz);\n" +
          "  if (d > u_front) return;\n" +
          "  if (d <= u_psi20) {\n" +
          "    material.diffuse = vec3(0.0);\n" +
          "    material.alpha = 0.0;\n" +
          "  } else if (d <= u_psi5) {\n" +
          "    material.diffuse = vec3(0.08, 0.055, 0.045);\n" +
          "    material.emissive = vec3(0.03, 0.012, 0.004);\n" +
          "  } else if (d <= u_scorch) {\n" +
          "    vec3 charred = vec3(0.11, 0.06, 0.04);\n" +
          "    vec3 glow = vec3(0.9, 0.3, 0.04);\n" +
          "    material.diffuse = mix(charred, charred + glow * 0.35, u_glow);\n" +
          "    material.emissive = glow * u_glow * 0.4;\n" +
          "  }\n" +
          "}\n"
      });
      tileset.customShader = shader;
      damageShader = shader;
    } catch (e) {
      damageShader = null;
    }
  }

  function updateShader(frontM, glow) {
    if (!damageShader || !damageShader.uniforms) return;
    try {
      if (damageShader.uniforms.u_front) damageShader.uniforms.u_front.value = frontM;
      if (damageShader.uniforms.u_glow) damageShader.uniforms.u_glow.value = glow;
    } catch (e) {}
  }

  function restoreTilesets() {
    tileListeners.forEach(function (rec) {
      try { rec.tileset.tileVisible.removeEventListener(rec.fn); } catch (e) {}
    });
    tileListeners = [];
    touchedFeatures.forEach(function (f) {
      try {
        if (f._gsaShow !== undefined) f.show = f._gsaShow;
        if (f._gsaColor) f.color = f._gsaColor;
        else if (f.color) f.color = Cesium.Color.WHITE;
        f._gsaSaved = false;
      } catch (e) {}
    });
    touchedFeatures = [];
    eachTileset(function (tileset) {
      try { tileset.customShader = undefined; } catch (e) {}
    });
    damageShader = null;
  }

  function ensureOsmBuildings() {
    if (!viewer || typeof Cesium.createOsmBuildingsAsync !== "function") {
      osmError = "createOsmBuildingsAsync unavailable";
      return osmPromise;
    }
    if (osmTileset && !osmTileset.isDestroyed()) {
      osmTileset.show = true;
      requestRender();
      return Promise.resolve(osmTileset);
    }
    if (osmPromise) return osmPromise;
    osmError = "";
    osmPromise = Cesium.createOsmBuildingsAsync()
      .then(function (ts) {
        osmTileset = ts;
        try {
          ts.maximumScreenSpaceError = isMobileFlag() ? 32 : 16;
        } catch (e) {}
        viewer.scene.primitives.add(ts);
        ts.show = osmWanted || !!running;
        requestRender();
        return ts;
      })
      .catch(function (err) {
        osmPromise = null;
        osmError = (err && err.message) ? String(err.message) : "osm buildings failed";
        return null;
      });
    return osmPromise;
  }

  function hideOsmBuildings() {
    if (osmTileset && !osmTileset.isDestroyed()) {
      osmTileset.show = false;
      requestRender();
    }
  }

  function setLayerActive(on) {
    osmWanted = !!on;
    if (on) ensureOsmBuildings();
    else if (!running) hideOsmBuildings();
  }

  function prefetch(lon, lat) {
    if (!viewer) return;
    ensureOsmBuildings();
    requestRender();
  }

  function releaseCamera() {
    if (!viewer) {
      cameraLocked = false;
      return;
    }
    try {
      var cam = viewer.camera;
      // Unlock the local ground-zero frame without moving the camera, so a
      // drag the visitor already started is not pulled back.
      if (cameraLocked || !Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) {
        cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
      }
    } catch (e) {}
    cameraLocked = false;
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
        new Cesium.HeadingPitchRange(Cesium.Math.toRadians(-48), Cesium.Math.toRadians(-28), range)
      );
      cameraLocked = true;
    } catch (e) {}
  }

  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }

  function updateFx(s, dur, R) {
    var flash = 0, tint = 0, desat = 0, glow = 0;
    if (s < 0.12) flash = 1;
    else if (s < 0.55) flash = 1 - (s - 0.12) / 0.43;
    if (s < 0.2) tint = 0.15 * (s / 0.2);
    else if (s < 1.6) tint = 0.15 + 0.55 * (1 - (s - 0.2) / 1.4);
    else if (s < dur) tint = 0.15 * (1 - (s - 1.6) / Math.max(0.2, dur - 1.6));
    if (!(running && running.stats && running.stats.mobile)) {
      if (s > 0.25 && s < 1.1) desat = 0.55 * ((s - 0.25) / 0.85);
      else if (s >= 1.1 && s < dur) desat = 0.55 * (1 - (s - 1.1) / Math.max(0.2, dur - 1.1));
    }
    if (s < 0.3) glow = s / 0.3;
    else if (s < dur) glow = 1 - (s - 0.3) / Math.max(0.4, dur - 0.3);
    uniforms.flash = clamp(flash, 0, 1);
    uniforms.tint = clamp(tint, 0, 0.75);
    uniforms.desat = clamp(desat, 0, 0.65);
    glow = clamp(glow, 0, 1);

    var front;
    if (s < 0.08) front = R.fireball * 0.2;
    else {
      front = R.fireball * 0.4 + easeOut((s - 0.08) / Math.max(0.4, dur - 0.15)) * (Math.max(R.psi1, R.thermal) - R.fireball * 0.4);
    }
    if (running) {
      running.frontM = front;
      running.glow = glow;
    }
    updateShock(front);
    updateScar(front, R);
    updateParticles(front, R);
    updateShader(front, glow);
  }

  function stopFx() {
    uniforms.flash = uniforms.tint = uniforms.desat = 0;
    removeStages();
    removeParticles();
    removeShock();
    requestRender();
  }

  function clear() {
    releaseCamera();
    running = null;
    stopFx();
    restoreTilesets();
    removeScar();
    if (!osmWanted) hideOsmBuildings();
    requestRender();
  }

  function stop() {
    releaseCamera();
    running = null;
    stopFx();
    // Leave damaged buildings and the ground scar until the blast is cleared.
  }

  function play(opts) {
    opts = opts || {};
    if (!viewer && opts.viewer) viewer = opts.viewer;
    if (!viewer || !opts.gz || !opts.effects) return false;
    // Drop transient FX and prior damage styling, keep the OSM tileset.
    running = null;
    stopFx();
    restoreTilesets();
    removeScar();
    var gz = opts.gz;
    var effects = opts.effects;
    var R = radiiM(effects);
    var mobile = isMobileFlag(opts.mobile);
    var dur = damageSeconds(effects.kt);
    ensureOsmBuildings();
    // Play the damage FX at the visitor's current zoom. Do not swoop to
    // street level (flyClose left the camera a few hundred meters up).
    addStages();
    addShock(gz);
    addScar(gz);
    addParticles(gz, R, mobile);
    var tiles = attachTilesetStyling(gz, R);
    var t0 = now();
    var cloudStarted = false;
    running = {
      t0: t0, job: opts.job, frontM: 0, glow: 0, dur: dur, R: R, tiles: tiles, proxies: 0,
      stats: { tiles: tiles, proxies: 0, mobile: mobile, dur: dur, kt: effects.kt }
    };

    function tick() {
      if (!running || running.t0 !== t0) return;
      var s = (now() - t0) / 1000;
      if (tiles === 0) {
        tiles = attachTilesetStyling(gz, R);
        if (running) running.tiles = tiles;
      }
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

  function getOsmStatus() {
    var ready = false, loaded = false, show = false, err = osmError || "";
    try {
      if (osmTileset && !osmTileset.isDestroyed()) {
        ready = osmTileset.ready !== false;
        loaded = !!osmTileset.tilesLoaded;
        show = !!osmTileset.show;
      }
    } catch (e) {}
    return { ready: ready, tilesLoaded: loaded, show: show, error: err, wanted: osmWanted, count: hasTilesets() };
  }

  root.GsaNukeDamage = {
    bind: bind,
    prefetch: prefetch,
    setLayerActive: setLayerActive,
    ensureOsmBuildings: ensureOsmBuildings,
    play: play,
    stop: stop,
    clear: clear,
    hasTilesets: hasTilesets,
    getOsmStatus: getOsmStatus,
    damageSeconds: damageSeconds,
    radiiM: radiiM,
    getRunning: function () { return running; }
  };
})(typeof window !== "undefined" ? window : globalThis);
