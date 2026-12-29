/* Global Status Nuke Simulator: 3D mushroom cloud drawn to true scale on the Cesium globe.
 *
 * Size versus yield (W in kilotons). These are the stabilized-cloud curve fits that
 * NUKEMAP (A. Wellerstein) uses, which fit Glasstone & Dolan, The Effects of Nuclear
 * Weapons (1977), fig. 9.96. Results are in feet; anything over about 30 Mt is an
 * extrapolation of that figure.
 *   cloud top     W <= 100:        H = 1000 * (9.0356 * W^(0.32095 - 4.7081e-5 * W) + 0.08178)
 *                 100 < W <= 4000: H = 1000 * (23.037 * W^(0.15120 - 4.6347 / W) + 1.47099)
 *                 W > 4000:        H = 1000 * (6.5358 * (1.0817e288)^(1/W) * W^0.28416)
 *   cloud bottom  B = 1000 * (171.55 * (W / 524030)^0.25445 * e^(W / 524030) - 0.32665)
 *   head radius   R = 2340 * W^0.431          (final horizontal semi-axis)
 * Examples: 15 kt tops out near 6.6 km with a 4.6 km wide head, 1 Mt near 19.8 km and
 * 28 km wide, 50 Mt near 44 km and 151 km wide.
 *
 * Growth over time. The cloud stabilizes about 10 minutes after the burst.
 *   rise of the top:   approximate values from Glasstone & Dolan Table 2.12 (1 Mt air burst),
 *                      normalized to the stabilized height
 *   head width:        grows as t^(3/7) to its final size at 10 minutes (the time exponent of
 *                      the cloud-top diameter relation in Northrop, Handbook of Nuclear
 *                      Weapons Effects)
 *   fireball:          starts at the maximum fireball radius (Glasstone & Dolan 2.127, twice
 *                      the breakaway radius), the same value as the simulator's Fireball ring
 * Playback compresses the first 10 minutes into GROW_S seconds, slower at the start so the
 * flash and the fireball can be seen.
 *
 * Drawing: one BillboardCollection in an east-north-up frame at ground zero. Every puff is
 * sized in meters, so the cloud is in proportion to the globe at any zoom. Puffs are sorted
 * back to front every frame. The soft puff texture is generated on a canvas (no assets).
 */
(function (root) {
  "use strict";

  var FT = 0.3048;
  var GROW_S = 14;          // seconds of playback for the first 10 minutes
  var REAL_S = 600;         // the cloud stabilizes about 10 minutes after the burst
  var HOLD_S = 26;          // stabilized cloud stays this long (playback seconds) ...
  var FADE_S = 7;           // ... then drifts apart over this long

  function cloudTopM(W) {
    var ft;
    if (W <= 100) ft = 1000 * (9.0355598798544854 * Math.pow(W, 0.32095070520890268 - 4.7081309288753766e-5 * W) + 0.081777330384279173);
    else if (W <= 4000) ft = 1000 * (23.037246630847605 * Math.pow(W, 0.15119655810555122 - 4.6347426409373220 / W) + 1.4709881303279233);
    else ft = 1000 * (6.5357594810058774 * Math.exp(Math.log(1.0817408033549503e288) / W) * Math.pow(W, 0.28416073403767877));
    return ft * FT;
  }
  function cloudBottomM(W) {
    var x = W / 524029.66478808509;
    return 1000 * (171.54976807456771 * Math.pow(x, 0.25445292192920910) * Math.exp(x) - 0.32665357749287349) * FT;
  }
  function headRadiusM(W) {
    return 2340 * Math.pow(W, 0.431) * FT;
  }

  // Final (stabilized) dimensions in meters.
  function dimensions(kt) {
    var W = Math.max(0.001, Math.min(100000, Number(kt) || 0));
    var top = cloudTopM(W);
    var bottom = Math.max(0.35 * top, Math.min(0.8 * top, cloudBottomM(W)));
    return { kt: W, topM: top, bottomM: bottom, headRadiusM: headRadiusM(W), headThicknessM: top - bottom };
  }

  // Glasstone & Dolan Table 2.12, 1 Mt: about 2, 4.5, 6.5, 7.5, 8.5, 9, 10, 12 miles at
  // 0.5, 1, 1.5, 2, 2.5, 3, 4, 6 minutes, final about 12.3 miles.
  var RISE = [[0, 0], [30, 0.16], [60, 0.37], [90, 0.53], [120, 0.61], [150, 0.69], [180, 0.73], [240, 0.81], [360, 0.95], [600, 1]];
  function riseFraction(tau) {
    if (tau <= 0) return 0;
    if (tau >= 600) return 1;
    for (var i = 1; i < RISE.length; i += 1) {
      if (tau <= RISE[i][0]) {
        var a = RISE[i - 1], b = RISE[i];
        var u = (tau - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * (u * u * (3 - 2 * u) * 0.5 + u * 0.5);
      }
    }
    return 1;
  }

  // Playback seconds to real seconds after the burst.
  function realTime(s) {
    var p = Math.max(0, Math.min(1, s / GROW_S));
    return REAL_S * Math.pow(p, 2.2);
  }

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mixRgb(c1, c2, t) { return [mix(c1[0], c2[0], t), mix(c1[1], c2[1], t), mix(c1[2], c2[2], t)]; }

  // Simple seeded random so every launch of the same yield looks the same.
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- textures ------------------------------------------------------------
  var puffCanvas = null, glowCanvas = null;
  function puffTexture() {
    if (puffCanvas) return puffCanvas;
    var size = 128, c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var r = rng(7);
    // Cauliflower puff: many soft lobes, brighter on top, darker underneath.
    for (var i = 0; i < 26; i += 1) {
      var a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * size * 0.26;
      var x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d * 0.9;
      var rad = size * (0.13 + r() * 0.13);
      var shade = clamp(0.78 + (size / 2 - y) / size * 0.9 + (r() - 0.5) * 0.12, 0.45, 1);
      var v = Math.round(255 * shade);
      var grd = g.createRadialGradient(x - rad * 0.25, y - rad * 0.3, rad * 0.1, x, y, rad);
      grd.addColorStop(0, "rgba(" + v + "," + v + "," + v + ",0.8)");
      grd.addColorStop(0.7, "rgba(" + Math.round(v * 0.92) + "," + Math.round(v * 0.92) + "," + Math.round(v * 0.92) + ",0.55)");
      grd.addColorStop(1, "rgba(" + Math.round(v * 0.85) + "," + Math.round(v * 0.85) + "," + Math.round(v * 0.85) + ",0)");
      g.fillStyle = grd;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    // Soft round edge so neighbouring puffs blend.
    g.globalCompositeOperation = "destination-in";
    var edge = g.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size * 0.5);
    edge.addColorStop(0, "rgba(0,0,0,1)");
    edge.addColorStop(0.8, "rgba(0,0,0,0.85)");
    edge.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = edge;
    g.fillRect(0, 0, size, size);
    puffCanvas = c;
    return c;
  }
  function glowTexture() {
    if (glowCanvas) return glowCanvas;
    var size = 128, c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,255,255,0.85)");
    grd.addColorStop(0.55, "rgba(255,255,255,0.3)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    glowCanvas = c;
    return c;
  }

  // ---- colors ----------------------------------------------------------------
  var WHITE_HOT = [1.0, 0.98, 0.92];
  var YELLOW = [1.0, 0.82, 0.42];
  var ORANGE = [1.0, 0.52, 0.18];
  var RED_BROWN = [0.62, 0.30, 0.17];   // nitrogen dioxide tint of the young cloud
  var TAN = [0.70, 0.60, 0.52];
  var CLOUD = [0.86, 0.84, 0.82];       // condensed, sunlit cloud
  var STEM = [0.62, 0.52, 0.44];
  var DUST = [0.55, 0.40, 0.27];
  var WILSON = [0.95, 0.96, 0.98];

  // Color of the cloud head by time since the burst. tTh is the thermal-pulse time scale,
  // which grows with yield, so big fireballs glow longer.
  function headColor(tau, tTh) {
    var u = tau / tTh;
    if (u < 0.15) return WHITE_HOT.slice();
    if (u < 0.8) return mixRgb(WHITE_HOT, YELLOW, smooth(0.15, 0.8, u));
    if (u < 3) return mixRgb(YELLOW, ORANGE, smooth(0.8, 3, u));
    var brownAt = Math.min(10 * tTh, 40), greyAt = Math.min(40 * tTh, 120);
    if (tau < brownAt) return mixRgb(ORANGE, RED_BROWN, smooth(3 * tTh, brownAt, tau));
    if (tau < greyAt) return mixRgb(RED_BROWN, TAN, smooth(brownAt, greyAt, tau));
    return mixRgb(TAN, CLOUD, smooth(greyAt, greyAt * 2.5, tau));
  }
  function glowAmount(tau, tTh) {
    return 1 - smooth(0.5 * tTh, 6 * tTh, tau);
  }

  var SUN = (function () { var x = 0.35, y = -0.25, z = 0.9, l = Math.sqrt(x * x + y * y + z * z); return [x / l, y / l, z / l]; })();

  // ---- the cloud --------------------------------------------------------------
  function supported(viewer) {
    return Boolean(viewer && viewer.scene && typeof Cesium !== "undefined" && Cesium.BillboardCollection &&
      typeof document !== "undefined" && document.createElement("canvas").getContext);
  }

  function start(viewer, opts) {
    if (!supported(viewer)) return null;
    opts = opts || {};
    var dims = dimensions(opts.kt);
    var W = dims.kt;
    var surface = Boolean(opts.surface);
    var mobile = Boolean(opts.mobile);
    var fireballR = Math.max(5, Number(opts.fireballM) || (2 * (surface ? 145 : 110) * Math.pow(W, 0.4) * FT));
    var burstZ = surface ? 0 : Math.max(0, Number(opts.burstHeightM) || 0);
    var tTh = Math.max(0.15, 0.32 * Math.pow(W, 0.42));   // thermal pulse scale, seconds
    var scene = viewer.scene;
    var origin = Cesium.Cartesian3.fromDegrees(opts.lon, opts.lat, 0);
    var model = Cesium.Transforms.eastNorthUpToFixedFrame(origin);
    var inverse = Cesium.Matrix4.inverseTransformation(model, new Cesium.Matrix4());
    var coll = new Cesium.BillboardCollection({ scene: scene, blendOption: Cesium.BlendOption.TRANSLUCENT });
    coll.modelMatrix = model;
    scene.primitives.add(coll);
    var puff = puffTexture(), glow = glowTexture();

    var R = rng(1000 + Math.round(Math.log(W + 1) * 97));
    var N = mobile ? 340 : 560;
    var parts = [];
    function add(kind, count) {
      for (var i = 0; i < count; i += 1) {
        parts.push({ kind: kind, a: R() * Math.PI * 2, b: R() * Math.PI * 2, j: R(), k: R(), s: 0.75 + R() * 0.6, rot: (R() - 0.5) * 0.6, x: 0, y: 0, z: 0, size: 0, c: [1, 1, 1], alpha: 0, d: 0 });
      }
    }
    var wilson = W >= 50;
    add("torus", Math.round(N * 0.50));
    add("dome", Math.round(N * 0.16));
    add("stem", Math.round(N * 0.17));
    add("skirt", Math.round(N * (surface ? 0.11 : 0.08)));
    if (wilson) add("wilson", Math.round(N * 0.06));
    var bbs = [];
    for (var i = 0; i < parts.length; i += 1) {
      var bb = coll.add({ position: Cesium.Cartesian3.ZERO, sizeInMeters: true, width: 1, height: 1, color: Cesium.Color.WHITE.withAlpha(0) });
      bb.setImage("gsa-mushroom-puff", puff);
      bbs.push(bb);
    }
    // Fireball core glow (meters) and the flash (pixels, drawn over everything).
    var core = coll.add({ position: new Cesium.Cartesian3(0, 0, burstZ + fireballR), sizeInMeters: true, width: 1, height: 1, color: Cesium.Color.WHITE.withAlpha(0) });
    core.setImage("gsa-mushroom-glow", glow);
    var flash = coll.add({ position: new Cesium.Cartesian3(0, 0, burstZ + fireballR), width: 10, height: 10, color: Cesium.Color.WHITE.withAlpha(0), disableDepthTestDistance: Number.POSITIVE_INFINITY });
    flash.setImage("gsa-mushroom-glow", glow);

    var t0 = null, lastNow = null, destroyed = false, alive = true;
    var order = new Array(parts.length);
    var cam = new Cesium.Cartesian3(), tmp = new Cesium.Cartesian3(), color = new Cesium.Color();
    var stats = { frames: 0, cpuMs: 0, particles: parts.length };
    var fadeStart = null;
    // Big camera-facing puffs cut hard lines where they cross the ground behind
    // them, so the cloud skips the depth test while its middle is in view and
    // keeps it when the blast is over the horizon (far side of the globe).
    var occluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84, Cesium.Cartesian3.ZERO);
    var mid = new Cesium.Cartesian3(), noDepth = null;

    function shape(s) {
      var tau = realTime(s);
      var rise = riseFraction(tau);
      var grow = Math.pow(Math.max(tau, 0.01) / REAL_S, 3 / 7);
      var ignite = smooth(0, 0.35 * tTh, tau);
      var rCap = Math.max(fireballR * (0.35 + 0.65 * ignite), dims.headRadiusM * Math.min(1, grow));
      var thick = Math.min(dims.headThicknessM * (0.4 + 0.6 * rise), 1.25 * rCap);
      thick = Math.max(thick, Math.min(2 * rCap, 2 * fireballR));
      var top = Math.max(dims.topM * rise, burstZ + 2 * fireballR * (0.35 + 0.65 * ignite));
      var zc = Math.max(burstZ + fireballR, top - thick / 2);
      return { tau: tau, rise: rise, rCap: rCap, thick: thick, top: top, zc: zc };
    }

    function update(sceneArg, time) {
      if (destroyed) return;
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      if (t0 === null) { t0 = now; lastNow = now; }
      var dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      var s = (now - t0) / 1000 * (opts.speed || 1);
      var c0 = now;
      var sh = shape(Math.min(s, GROW_S));
      var tau = sh.tau;
      var fade = 1;
      if (opts.persist !== true && s > GROW_S + HOLD_S) {
        fade = 1 - clamp((s - GROW_S - HOLD_S) / FADE_S, 0, 1);
        if (fade <= 0) { destroy(); return; }
      }
      if (fadeStart !== null) {
        fade = Math.min(fade, 1 - clamp((now - fadeStart) / 1500, 0, 1));
        if (fade <= 0) { destroy(); return; }
      }
      var spread = 1 + (1 - fade) * 0.25;
      var hc = headColor(tau, tTh);
      var glowA = glowAmount(tau, tTh);
      var roll = (s < GROW_S ? 0.9 - 0.65 * (s / GROW_S) : 0.18) * dt;
      var rT = 0.58 * sh.rCap * spread, aT = 0.42 * sh.rCap * spread, bT = sh.thick / 2;
      var stemTop = sh.zc - bT * 0.55;
      var rStem = Math.max(fireballR * 0.5, 0.17 * sh.rCap) * mix(1.25, 1, smooth(0, 120, tau));
      var stemShow = smooth(0.6 * tTh, 3 * tTh + 2, tau) * (surface ? 1 : smooth(1, 20, tau));
      var rSkirt = (surface ? 0.5 : 0.32) * sh.rCap;
      var wilsonA = wilson ? smooth(2, 8, tau) * (1 - smooth(25, 70, tau)) : 0;
      var ambient = mix(0.62, 0.48, smooth(10, 120, tau));

      for (var i = 0; i < parts.length; i += 1) {
        var p = parts[i], nx = 0, ny = 0, nz = 1, base = hc, alpha = 0.8, size = 1, hot = glowA;
        if (p.kind === "torus") {
          p.a -= roll * (0.8 + 0.4 * p.k);
          var jr = 0.7 + 0.36 * Math.sqrt(p.j);
          var cr = Math.cos(p.a), sr = Math.sin(p.a);
          var ring = rT + aT * jr * cr;
          p.x = ring * Math.cos(p.b); p.y = ring * Math.sin(p.b); p.z = sh.zc + bT * jr * sr;
          nx = cr * Math.cos(p.b); ny = cr * Math.sin(p.b); nz = sr * (aT / Math.max(bT, 1)) * 0.6;
          size = aT * (0.62 + 0.4 * p.s);
          alpha = 0.86;
        } else if (p.kind === "dome") {
          var rr = 0.62 * rT * Math.sqrt(p.j);
          p.x = rr * Math.cos(p.b); p.y = rr * Math.sin(p.b);
          p.z = sh.zc + bT * (0.25 + 0.7 * (1 - p.j * p.j)) + bT * 0.15 * Math.sin(p.a + s * 0.4);
          nx = 0.3 * Math.cos(p.b) * p.j; ny = 0.3 * Math.sin(p.b) * p.j; nz = 1;
          size = aT * (0.7 + 0.4 * p.s);
          alpha = 0.8;
        } else if (p.kind === "stem") {
          p.k += dt * (s < GROW_S ? 0.12 : 0.03);
          if (p.k > 1) p.k -= 1;
          var f = p.k;
          var flare = f > 0.75 ? Math.pow((f - 0.75) / 0.25, 2) : 0;
          var rs = rStem * (0.35 + 0.65 * p.j) * (1 + 2.2 * flare) * spread;
          p.x = rs * Math.cos(p.b + f * 3); p.y = rs * Math.sin(p.b + f * 3); p.z = f * stemTop;
          nx = Math.cos(p.b + f * 3); ny = Math.sin(p.b + f * 3); nz = 0.1;
          base = mixRgb(STEM, hc, flare * 0.6);
          size = rStem * (1.3 + 0.8 * p.s) * (1 + 1.2 * flare);
          alpha = 0.85 * stemShow;
          hot = glowA * 0.4;
        } else if (p.kind === "skirt") {
          var rk = rSkirt * (0.25 + 0.75 * Math.sqrt(p.j)) * spread;
          p.x = rk * Math.cos(p.b); p.y = rk * Math.sin(p.b);
          p.z = (0.15 + 0.85 * p.k) * Math.min(0.09 * sh.top, rSkirt * 0.35);
          nx = Math.cos(p.b); ny = Math.sin(p.b); nz = 0.4;
          base = DUST;
          size = rSkirt * (0.35 + 0.3 * p.s);
          alpha = 0.55 * smooth(0.5 * tTh, 4 * tTh + 3, tau) * (surface ? 1 : 0.75);
          hot = 0;
        } else if (p.kind === "wilson") {
          var rw = (0.95 + 0.25 * p.j) * Math.max(0.55 * sh.rCap, rStem * 3) * spread;
          p.x = rw * Math.cos(p.b); p.y = rw * Math.sin(p.b); p.z = 0.45 * sh.zc + (p.k - 0.5) * 0.06 * sh.zc;
          nx = Math.cos(p.b); ny = Math.sin(p.b); nz = 0.5;
          base = WILSON;
          size = 0.35 * rw * (0.7 + 0.4 * p.s);
          alpha = 0.45 * wilsonA;
          hot = 0;
        }
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        var lit = ambient + (1 - ambient) * Math.max(0, (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) / nl);
        if (p.kind === "torus" || p.kind === "dome") {
          // Underside of the cap is in its own shadow.
          var under = clamp((sh.zc - p.z) / Math.max(bT, 1), 0, 1);
          lit *= 1 - 0.5 * under;
        }
        var cr2 = base[0] * lit, cg = base[1] * lit, cb = base[2] * lit;
        if (hot > 0) {
          // A hot cloud lights itself: blend toward the glowing head color.
          var inner = p.kind === "torus" ? clamp(1 - p.j, 0.2, 1) : 0.7;
          var hg = hot * inner;
          cr2 = mix(cr2, hc[0], hg); cg = mix(cg, hc[1], hg); cb = mix(cb, hc[2], hg);
        }
        var tv = 0.94 + 0.12 * p.k;
        p.c[0] = cr2 * tv; p.c[1] = cg * tv; p.c[2] = cb * tv;
        p.alpha = alpha * fade;
        p.size = size * p.s * 1.05;
      }

      tmp.x = 0; tmp.y = 0; tmp.z = Math.max(1, sh.zc * 0.6);
      Cesium.Matrix4.multiplyByPoint(model, tmp, mid);
      occluder.cameraPosition = scene.camera.positionWC;
      var nd = occluder.isPointVisible(mid) ? Number.POSITIVE_INFINITY : 0;
      if (nd !== noDepth) {
        noDepth = nd;
        for (var u = 0; u < bbs.length; u += 1) bbs[u].disableDepthTestDistance = nd;
        core.disableDepthTestDistance = nd;
        flash.disableDepthTestDistance = nd;
      }

      // Back-to-front order from the camera.
      Cesium.Matrix4.multiplyByPoint(inverse, scene.camera.positionWC, cam);
      for (var q = 0; q < parts.length; q += 1) {
        var pp = parts[q], dx = pp.x - cam.x, dy = pp.y - cam.y, dz = pp.z - cam.z;
        pp.d = dx * dx + dy * dy + dz * dz;
        order[q] = q;
      }
      order.sort(function (m, n) { return parts[n].d - parts[m].d; });
      for (var o = 0; o < order.length; o += 1) {
        var P = parts[order[o]], B = bbs[o];
        tmp.x = P.x; tmp.y = P.y; tmp.z = P.z;
        B.position = tmp;
        B.width = P.size; B.height = P.size;
        B.rotation = P.rot;
        color.red = clamp(P.c[0], 0, 1); color.green = clamp(P.c[1], 0, 1); color.blue = clamp(P.c[2], 0, 1); color.alpha = clamp(P.alpha, 0, 1);
        B.color = color;
      }

      // Fireball core glow, then the flash.
      var coreA = glowA * fade;
      tmp.x = 0; tmp.y = 0; tmp.z = sh.zc;
      core.position = tmp;
      var coreSize = Math.max(2.2 * fireballR, 1.3 * sh.rCap);
      core.width = coreSize; core.height = coreSize;
      color.red = 1; color.green = mix(0.55, 0.98, clamp(1 - tau / (2 * tTh), 0, 1)); color.blue = mix(0.2, 0.9, clamp(1 - tau / tTh, 0, 1)); color.alpha = clamp(coreA * 0.85, 0, 1);
      core.color = color;
      var fl = 1 - smooth(0, 0.55, s);
      tmp.x = 0; tmp.y = 0; tmp.z = burstZ + fireballR;
      flash.position = tmp;
      var px = Math.max(scene.canvas.clientWidth, scene.canvas.clientHeight) * (0.4 + 1.6 * (1 - fl));
      flash.width = px; flash.height = px;
      color.red = 1; color.green = 0.97; color.blue = 0.9; color.alpha = clamp(fl * 0.95, 0, 1);
      flash.color = color;
      flash.show = fl > 0.01;

      stats.frames += 1;
      stats.cpuMs += ((window.performance && performance.now) ? performance.now() : Date.now()) - c0;
      stats.s = s; stats.tau = tau; stats.top = sh.top; stats.rCap = sh.rCap;
      if (scene.requestRender) scene.requestRender();
    }

    scene.preUpdate.addEventListener(update);

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      alive = false;
      try { scene.preUpdate.removeEventListener(update); } catch (e) {}
      try { scene.primitives.remove(coll); } catch (e) {}
    }

    return {
      dimensions: dims,
      stats: stats,
      isAlive: function () { return alive; },
      fadeOut: function () { if (fadeStart === null) fadeStart = (window.performance && performance.now) ? performance.now() : Date.now(); },
      destroy: destroy
    };
  }

  root.GsaMushroom = {
    dimensions: dimensions,
    riseFraction: riseFraction,
    realTime: realTime,
    supported: supported,
    start: start,
    GROW_S: GROW_S
  };
})(typeof window !== "undefined" ? window : globalThis);
