/* Global Status · SUN MOON AND STARS
 *
 * One SPACE layer that shows where the Sun, Moon, planets and stars are in
 * relation to the Earth, for the current time:
 *   - a pin where the Sun is directly overhead (sub-solar point)
 *   - a pin where the Moon is directly overhead (sub-lunar point), drawn with
 *     the real phase and the percent illuminated
 *   - Mercury to Neptune as small labelled sky markers in their true direction
 *     (not to scale; Astronomy Engine, MIT, vendored)
 *   - about 5,000 naked-eye stars, the bright named ones tappable, and the
 *     Western constellation lines (HYG Database, CC BY-SA 4.0; Stellarium
 *     sky cultures Western line data, CC BY-SA). Data lives in /sky/.
 * The sky objects sit on a sphere around the camera, so, like the real sky,
 * they have no parallax: a direction is the same wherever you look from.
 * The sky background, Sun, Moon and lighting come from Cesium and are shared
 * with DAY / NIGHT (cesium.js applyDayNight). This file never moves the camera.
 * Pin cards stay on this site and contain no outbound link.
 */
(function (root) {
  "use strict";
  const KEY = "sky";
  const SKY_RADIUS = 4.0e8; // metres from the camera; Cesium's far plane is 5e8
  const DATA = "/sky/";
  const DATA_V = "20261204s1";
  const AE_URL = "/vendor/astronomy-engine/astronomy.browser.min.js?v=" + DATA_V;
  const UPDATE_MS = 15000;
  const LABEL = "SUN MOON AND STARS";
  const CREDIT = "Sun, Moon, planets and about 5,000 stars for the current time. The two pins mark where the Sun and Moon are directly overhead. Planet sizes and distances are not to scale.";
  const SOURCES = "Sources: Tycho Catalog Skymap (NASA/GSFC Scientific Visualization Studio), CesiumJS (Cesium), Astronomy Engine (Don Cross, MIT), HYG Database (Astronomy Nexus, CC BY-SA 4.0), Western constellation lines (Stellarium sky cultures, CC BY-SA).";
  const PLANETS = [
    { body: "Mercury", color: "#b9b2a8", size: 15 },
    { body: "Venus", color: "#f1dfae", size: 18 },
    { body: "Mars", color: "#e2724a", size: 17 },
    { body: "Jupiter", color: "#d9b88f", size: 22 },
    { body: "Saturn", color: "#e6cf8a", size: 22, ring: true },
    { body: "Uranus", color: "#8fe0e6", size: 17 },
    { body: "Neptune", color: "#5b8dee", size: 17 },
  ];

  let ctx = null;
  const st = { on: false, token: 0, loading: false, error: "", stars: null, cons: null, ae: null, aeLoading: false, built: false, starCount: 0 };
  let lastShown = null;
  let timer = 0;
  const parts = { surface: null, surfaceLabels: null, sunPin: null, moonPin: null, moonLabel: null, sunLabel: null, sunItem: null, moonItem: null, moonKey: "", planets: [], planetBills: null, planetLabels: null, starPts: null, starLabels: null, lines: null };
  const frame = { rot: null, vis: null, mat: null, camKey: "", rotAt: 0, have: false };
  let twilightAt = 0;
  let nightSky = true;
  let sunDirFixed = null;

  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function C() { return root.Cesium; }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function fmt(n, digits) {
    const num = Number(n);
    return Number.isFinite(num) ? num.toLocaleString("en-US", { maximumFractionDigits: digits == null ? 0 : digits }) : "";
  }
  function deg(rad) { return rad * 180 / Math.PI; }
  function fontCss(px, weight) {
    let family = "sans-serif";
    try {
      const v = root.getComputedStyle(root.document.documentElement).getPropertyValue("--font");
      if (v && v.trim()) family = v.trim();
    } catch (e) { /* default */ }
    return (weight || 600) + " " + px + "px " + family;
  }
  function clockTime() {
    const v = viewer();
    return v && v.clock ? v.clock.currentTime : C().JulianDate.now();
  }

  // ---------- astronomy ----------
  function icrfToFixed(time) {
    const Cesium = C();
    if (!frame.rot) frame.rot = new Cesium.Matrix3();
    let m = Cesium.Transforms.computeIcrfToFixedMatrix(time, frame.rot);
    if (!Cesium.defined(m)) m = Cesium.Transforms.computeTemeToPseudoFixedMatrix(time, frame.rot);
    return m;
  }

  // The frame Cesium draws its star background in (its skybox is laid out in TEME axes, a
  // fraction of a degree from true J2000). The star points, lines and planet markers use it
  // so they sit exactly on the stars you can see. Positions on the Earth use the true ICRF frame.
  function skyRotation(time) {
    const Cesium = C();
    if (!frame.vis) frame.vis = new Cesium.Matrix3();
    return Cesium.Transforms.computeTemeToPseudoFixedMatrix(time, frame.vis);
  }

  // Latitude and longitude (degrees) of the point on Earth below a direction in the fixed frame.
  function subPoint(fixedVec) {
    const Cesium = C();
    const n = Cesium.Cartesian3.normalize(fixedVec, new Cesium.Cartesian3());
    const carto = Cesium.Cartographic.fromCartesian(Cesium.Cartesian3.multiplyByScalar(n, 7.0e6, new Cesium.Cartesian3()));
    return { lat: Cesium.Math.toDegrees(carto.latitude), lon: Cesium.Math.toDegrees(carto.longitude) };
  }

  function sunMoon(time) {
    const Cesium = C();
    const sunI = Cesium.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time, new Cesium.Cartesian3());
    const moonI = Cesium.Simon1994PlanetaryPositions.computeMoonPositionInEarthInertialFrame(time, new Cesium.Cartesian3());
    const rot = icrfToFixed(time);
    const sunF = Cesium.Matrix3.multiplyByVector(rot, sunI, new Cesium.Cartesian3());
    const moonF = Cesium.Matrix3.multiplyByVector(rot, moonI, new Cesium.Cartesian3());
    return { sunI, moonI, sunF, moonF };
  }

  const PHASES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];

  function moonPhase(sunI, moonI) {
    const Cesium = C();
    const sm = Cesium.Cartesian3.subtract(sunI, moonI, new Cesium.Cartesian3());
    const me = Cesium.Cartesian3.negate(moonI, new Cesium.Cartesian3());
    const cosI = Cesium.Cartesian3.dot(sm, me) / (Cesium.Cartesian3.magnitude(sm) * Cesium.Cartesian3.magnitude(me));
    const k = Math.min(1, Math.max(0, (1 + cosI) / 2)); // illuminated fraction
    // Elongation (Sun-Earth-Moon) and whether the Moon is east of the Sun (waxing).
    const cosE = Cesium.Cartesian3.dot(sunI, moonI) / (Cesium.Cartesian3.magnitude(sunI) * Cesium.Cartesian3.magnitude(moonI));
    const elong = deg(Math.acos(Math.min(1, Math.max(-1, cosE))));
    const eps = 23.4393 * Math.PI / 180;
    const pole = new Cesium.Cartesian3(0, -Math.sin(eps), Math.cos(eps));
    const waxing = Cesium.Cartesian3.dot(Cesium.Cartesian3.cross(sunI, moonI, new Cesium.Cartesian3()), pole) > 0;
    const angle = waxing ? elong : 360 - elong; // 0 new, 180 full
    const name = PHASES[Math.floor(((angle + 22.5) % 360) / 45)];
    return { k, waxing, angle, name, pct: Math.round(k * 100) };
  }

  // ---------- icons (drawn, no files) ----------
  function canvas(size) {
    const c = root.document.createElement("canvas");
    c.width = size; c.height = size;
    return c;
  }

  function sunIcon() {
    const s = 64;
    const c = canvas(s);
    const g = c.getContext("2d");
    g.translate(s / 2, s / 2);
    g.strokeStyle = "#ffd36a";
    g.lineWidth = 3;
    g.lineCap = "round";
    for (let i = 0; i < 12; i += 1) {
      const a = i * Math.PI / 6;
      g.beginPath();
      g.moveTo(Math.cos(a) * 19, Math.sin(a) * 19);
      g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
      g.stroke();
    }
    const grad = g.createRadialGradient(0, 0, 2, 0, 0, 17);
    grad.addColorStop(0, "#fff6c9");
    grad.addColorStop(1, "#ffb627");
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#0f1722"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, 16.5, 0, Math.PI * 2); g.stroke();
    return c;
  }

  // The lit part of the Moon, as seen from the Northern Hemisphere: right side when waxing.
  function moonIcon(k, waxing) {
    const s = 64;
    const c = canvas(s);
    const g = c.getContext("2d");
    const img = g.createImageData(s, s);
    const r = 25;
    const cx = s / 2 - 0.5;
    const cy = s / 2 - 0.5;
    const SS = 3;
    for (let y = 0; y < s; y += 1) {
      for (let x = 0; x < s; x += 1) {
        let lit = 0;
        let inside = 0;
        for (let sy = 0; sy < SS; sy += 1) {
          for (let sx = 0; sx < SS; sx += 1) {
            const nx = (x + (sx + 0.5) / SS - 0.5 - cx) / r;
            const ny = (y + (sy + 0.5) / SS - 0.5 - cy) / r;
            if (nx * nx + ny * ny > 1) continue;
            inside += 1;
            const xx = waxing ? nx : -nx;
            if (xx >= (1 - 2 * k) * Math.sqrt(1 - ny * ny)) lit += 1;
          }
        }
        const i = (y * s + x) * 4;
        const cover = inside / (SS * SS);
        const litShare = inside ? lit / inside : 0;
        // dark side slate-navy, lit side pale grey-white
        img.data[i] = Math.round(44 + (236 - 44) * litShare);
        img.data[i + 1] = Math.round(58 + (238 - 58) * litShare);
        img.data[i + 2] = Math.round(80 + (244 - 80) * litShare);
        img.data[i + 3] = Math.round(255 * cover);
      }
    }
    g.putImageData(img, 0, 0);
    g.strokeStyle = "#9fb4cc";
    g.lineWidth = 2;
    g.beginPath(); g.arc(s / 2, s / 2, r + 1, 0, Math.PI * 2); g.stroke();
    return c;
  }

  function planetIcon(p) {
    const s = 48;
    const c = canvas(s);
    const g = c.getContext("2d");
    g.translate(s / 2, s / 2);
    const R = 12;
    if (p.ring) {
      g.strokeStyle = "rgba(230,207,138,0.9)";
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(0, 0, 21, 6.5, -0.35, 0, Math.PI * 2); g.stroke();
    }
    const grad = g.createRadialGradient(-4, -4, 1, 0, 0, R);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, p.color);
    grad.addColorStop(1, "#1b2230");
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#0f1722"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, R + 0.5, 0, Math.PI * 2); g.stroke();
    if (p.ring) {
      // the front half of the ring crosses over the planet
      g.strokeStyle = "rgba(230,207,138,0.95)";
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(0, 0, 21, 6.5, -0.35, 0.1, Math.PI - 0.1); g.stroke();
    }
    return c;
  }

  // B-V colour index to a star colour.
  const BV = [[-0.3, [155, 176, 255]], [0.0, [190, 208, 255]], [0.3, [248, 247, 255]], [0.6, [255, 244, 224]], [1.0, [255, 214, 160]], [1.5, [255, 178, 110]], [2.0, [255, 150, 90]]];
  function starColor(bv, alpha) {
    const Cesium = C();
    let a = BV[0];
    let b = BV[BV.length - 1];
    if (bv <= BV[0][0]) b = BV[0];
    else if (bv >= BV[BV.length - 1][0]) a = BV[BV.length - 1];
    else {
      for (let i = 0; i < BV.length - 1; i += 1) {
        if (bv >= BV[i][0] && bv <= BV[i + 1][0]) { a = BV[i]; b = BV[i + 1]; break; }
      }
    }
    const t = a === b || a[0] === b[0] ? 0 : Math.min(1, Math.max(0, (bv - a[0]) / (b[0] - a[0])));
    const c = [0, 1, 2].map((i) => (a[1][i] + (b[1][i] - a[1][i]) * t) / 255);
    return new Cesium.Color(c[0], c[1], c[2], alpha);
  }

  function unit(raDeg, decDeg, radius) {
    const ra = raDeg * Math.PI / 180;
    const de = decDeg * Math.PI / 180;
    const cd = Math.cos(de);
    return new (C().Cartesian3)(cd * Math.cos(ra) * radius, cd * Math.sin(ra) * radius, Math.sin(de) * radius);
  }

  // ---------- build ----------
  function build() {
    if (st.built) return true;
    const v = viewer();
    const Cesium = C();
    if (!v || !Cesium) return false;
    const prims = v.scene.primitives;
    parts.surface = prims.add(new Cesium.BillboardCollection({ scene: v.scene }));
    parts.surfaceLabels = prims.add(new Cesium.LabelCollection({ scene: v.scene }));
    parts.planetBills = prims.add(new Cesium.BillboardCollection({ scene: v.scene }));
    parts.planetLabels = prims.add(new Cesium.LabelCollection({ scene: v.scene }));
    parts.starPts = prims.add(new Cesium.PointPrimitiveCollection());
    parts.starLabels = prims.add(new Cesium.LabelCollection({ scene: v.scene }));
    parts.lines = prims.add(new Cesium.PolylineCollection());
    for (const c of [parts.surface, parts.surfaceLabels, parts.planetBills, parts.planetLabels, parts.starPts, parts.starLabels, parts.lines]) c.show = false;

    const labelStyle = {
      font: fontCss(12, 600),
      fillColor: Cesium.Color.fromCssColorString("#dbe7f3"),
      outlineColor: Cesium.Color.fromCssColorString("#070b10"),
      outlineWidth: 3,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      verticalOrigin: Cesium.VerticalOrigin.TOP,
      pixelOffset: new Cesium.Cartesian2(0, 14),
    };
    parts.labelStyle = labelStyle;

    parts.sunItem = { name: "Sub-solar point", kind: "SUN", layer: KEY, sky: true, prio: 0, lat: 0, lon: 0, lines: [] };
    parts.moonItem = { name: "Sub-lunar point", kind: "MOON", layer: KEY, sky: true, prio: 0, lat: 0, lon: 0, lines: [] };
    const zero = Cesium.Cartesian3.fromDegrees(0, 0, 0);
    parts.sunPin = parts.surface.add({ position: zero, image: sunIcon(), width: 42, height: 42, id: parts.sunItem, disableDepthTestDistance: Number.POSITIVE_INFINITY });
    parts.moonPin = parts.surface.add({ position: zero, image: moonIcon(0.5, true), width: 42, height: 42, id: parts.moonItem, disableDepthTestDistance: Number.POSITIVE_INFINITY });
    parts.sunLabel = parts.surfaceLabels.add({ position: zero, text: "SUN OVERHEAD", id: parts.sunItem, disableDepthTestDistance: Number.POSITIVE_INFINITY, ...labelStyle, pixelOffset: new Cesium.Cartesian2(0, 22) });
    parts.moonLabel = parts.surfaceLabels.add({ position: zero, text: "MOON OVERHEAD", id: parts.moonItem, disableDepthTestDistance: Number.POSITIVE_INFINITY, ...labelStyle, pixelOffset: new Cesium.Cartesian2(0, 20) });

    for (const p of PLANETS) {
      const item = { name: p.body, kind: "PLANET", layer: KEY, sky: true, prio: 1, lat: 0, lon: 0, lines: [], planet: p.body };
      const bill = parts.planetBills.add({ position: new Cesium.Cartesian3(SKY_RADIUS, 0, 0), image: planetIcon(p), width: p.size * 1.5, height: p.size * 1.5, id: item });
      const label = parts.planetLabels.add({ position: new Cesium.Cartesian3(SKY_RADIUS, 0, 0), text: p.body.toUpperCase(), id: item, ...labelStyle, pixelOffset: new Cesium.Cartesian2(0, 15) });
      parts.planets.push({ def: p, item, bill, label });
    }
    frame.mat = new Cesium.Matrix4();
    v.scene.preRender.addEventListener(preRender);
    st.built = true;
    return true;
  }

  async function getJson(url) {
    const response = await fetch(url, { cache: "default" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = root.document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error("Astronomy Engine did not load"));
      root.document.head.appendChild(el);
    });
  }

  function loadEngine() {
    if (root.Astronomy) { st.ae = root.Astronomy; return Promise.resolve(); }
    if (st.aeLoading) return st.aeLoading;
    st.aeLoading = loadScript(AE_URL).then(() => { st.ae = root.Astronomy; }).catch((e) => { st.aeLoading = false; throw e; });
    return st.aeLoading;
  }

  function addStars(data, cons) {
    const Cesium = C();
    const stars = data.stars;
    const named = data.named || {};
    const conName = {};
    const hipIndex = {};
    for (const c of (cons && cons.constellations) || []) conName[c[0]] = { latin: c[1], english: c[2] };
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const mag = s[2];
      const size = Math.max(1.7, 1.6 + Math.max(0, 6.2 - mag) * 0.62);
      const info = named[String(i)];
      let id;
      if (info) {
        const cn = conName[info[1]];
        id = {
          name: info[0], kind: "STAR", layer: KEY, sky: true, prio: 2, lat: 0, lon: 0, lines: [], star: true,
          ra: s[0], dec: s[1], mag, con: cn ? cn.latin : info[1], conEnglish: cn ? cn.english : "", ly: info[2], spect: info[3],
        };
      }
      const pt = parts.starPts.add({
        position: unit(s[0], s[1], SKY_RADIUS),
        pixelSize: size,
        color: starColor(s[3], mag > 5 ? 0.78 : 0.95),
        id,
        disableDepthTestDistance: 0,
      });
      if (s[4]) hipIndex[s[4]] = pt.position;
      if (info && mag <= 1.6) {
        parts.starLabels.add({ position: unit(s[0], s[1], SKY_RADIUS), text: info[0].toUpperCase(), id, ...parts.labelStyle, font: fontCss(11, 500), fillColor: Cesium.Color.fromCssColorString("#b9c9db") });
      }
    }
    st.starCount = stars.length;
    // constellation lines: one polyline per segment chain
    const lineColor = Cesium.Color.fromCssColorString("#8fa8c4").withAlpha(0.55);
    const material = Cesium.Material.fromType("Color", { color: lineColor });
    for (const c of (cons && cons.constellations) || []) {
      for (const chain of c[3]) {
        const pos = [];
        for (const hip of chain) {
          const p = hipIndex[hip];
          if (p) pos.push(Cesium.Cartesian3.clone(p));
          else { if (pos.length > 1) parts.lines.add({ positions: pos.splice(0), width: 1.2, material }); else pos.length = 0; }
        }
        if (pos.length > 1) parts.lines.add({ positions: pos, width: 1.2, material });
      }
    }
    st.constellationNames = conName;
  }

  // ---------- updates ----------
  function updatePins() {
    const Cesium = C();
    const time = clockTime();
    const sm = sunMoon(time);
    sunDirFixed = Cesium.Cartesian3.normalize(sm.sunF, new Cesium.Cartesian3());
    const sp = subPoint(sm.sunF);
    const mp = subPoint(sm.moonF);
    const ph = moonPhase(sm.sunI, sm.moonI);
    const sunDistAu = Cesium.Cartesian3.magnitude(sm.sunI) / 1.495978707e11;
    const moonKm = Cesium.Cartesian3.magnitude(sm.moonI) / 1000;
    const when = Cesium.JulianDate.toDate(time);
    const hhmm = String(when.getUTCHours()).padStart(2, "0") + ":" + String(when.getUTCMinutes()).padStart(2, "0") + " UTC";
    const dec = sp.lat;
    parts.sunItem.lat = sp.lat; parts.sunItem.lon = sp.lon;
    parts.sunItem.lines = [
      "The Sun is directly overhead at these coordinates",
      "Local solar noon here. The dark half of the Earth is the night side.",
      "Solar declination " + (dec >= 0 ? "+" : "−") + Math.abs(dec).toFixed(1) + "°",
      "Distance " + sunDistAu.toFixed(3) + " AU (" + fmt(sunDistAu * 149.5978707, 1) + " million km)",
      "Position at " + hhmm,
    ];
    parts.moonItem.lat = mp.lat; parts.moonItem.lon = mp.lon;
    parts.moonItem.phase = ph;
    parts.moonItem.moonKm = moonKm;
    parts.moonItem.hhmm = hhmm;
    parts.moonItem.lines = moonLines();
    const Cesium2 = Cesium;
    parts.sunPin.position = Cesium2.Cartesian3.fromDegrees(sp.lon, sp.lat, 0);
    parts.sunLabel.position = parts.sunPin.position;
    parts.moonPin.position = Cesium2.Cartesian3.fromDegrees(mp.lon, mp.lat, 0);
    parts.moonLabel.position = parts.moonPin.position;
    parts.moonLabel.text = "MOON " + ph.pct + "%";
    const key = ph.pct + (ph.waxing ? "w" : "n");
    if (key !== parts.moonKey) {
      parts.moonKey = key;
      parts.moonPin.image = moonIcon(ph.k, ph.waxing);
    }
  }

  function moonLines() {
    const ph = parts.moonItem.phase;
    if (!ph) return [];
    const out = [
      "The Moon is directly overhead at these coordinates",
      "Phase: " + ph.name + ", " + ph.pct + "% illuminated",
      "Distance " + fmt(parts.moonItem.moonKm) + " km (" + fmt(parts.moonItem.moonKm * 0.621371) + " mi)",
    ];
    if (parts.moonItem.next) out.push(...parts.moonItem.next);
    out.push("Position at " + parts.moonItem.hhmm);
    return out;
  }

  function utcText(date) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[date.getUTCMonth()] + " " + date.getUTCDate() + ", " + date.getUTCFullYear() + " " + String(date.getUTCHours()).padStart(2, "0") + ":" + String(date.getUTCMinutes()).padStart(2, "0") + " UTC";
  }

  function updatePlanets() {
    const A = st.ae;
    if (!A || !parts.planets.length) return;
    const Cesium = C();
    const time = clockTime();
    const date = Cesium.JulianDate.toDate(time);
    const rot = icrfToFixed(time);
    for (const pl of parts.planets) {
      try {
        const vec = A.GeoVector(A.Body[pl.def.body], date, true); // J2000 equatorial, AU
        const eq = A.EquatorFromVector(vec);
        const dir = Cesium.Cartesian3.normalize(new Cesium.Cartesian3(vec.x, vec.y, vec.z), new Cesium.Cartesian3());
        const p = Cesium.Cartesian3.multiplyByScalar(dir, SKY_RADIUS, new Cesium.Cartesian3());
        pl.bill.position = p;
        pl.label.position = p;
        const ill = A.Illumination(A.Body[pl.def.body], date);
        const fixed = Cesium.Matrix3.multiplyByVector(rot, dir, new Cesium.Cartesian3());
        const sp = subPoint(fixed);
        const au = Math.sqrt(vec.x * vec.x + vec.y * vec.y + vec.z * vec.z);
        const con = A.Constellation(eq.ra, eq.dec);
        pl.item.lat = sp.lat;
        pl.item.lon = sp.lon;
        pl.item.lines = [
          "Directly overhead at these coordinates right now",
          con && con.name ? "In the constellation " + con.name : "",
          "Apparent magnitude " + ill.mag.toFixed(1),
          "Distance " + au.toFixed(2) + " AU (" + fmt(au * 8.317, 1) + " light-minutes)",
          "Lit side facing Earth: " + Math.round(ill.phase_fraction * 100) + "%",
          "Marker is not to scale",
        ].filter(Boolean);
        pl.ready = true;
      } catch (e) {
        pl.ready = false;
      }
    }
  }

  function updateNextMoon() {
    const A = st.ae;
    if (!A) return;
    try {
      const date = C().JulianDate.toDate(clockTime());
      const full = A.SearchMoonPhase(180, date, 40);
      const neu = A.SearchMoonPhase(0, date, 40);
      const next = [];
      if (full) next.push("Next full moon " + utcText(full.date));
      if (neu) next.push("Next new moon " + utcText(neu.date));
      parts.moonItem.next = next;
      parts.moonItem.lines = moonLines();
    } catch (e) { /* the card still shows the phase */ }
  }

  function tick() {
    if (!st.on || !st.built) return;
    if (root.document && root.document.hidden) return;
    updatePins();
    updatePlanets();
    updateNextMoon();
    requestRender();
  }

  function requestRender() {
    const v = viewer();
    if (v && v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  // Runs before every frame while the layer is on.
  const occluder = { o: null };
  function preRender(scene) {
    if (!st.on || !st.built) return;
    const Cesium = C();
    const flat = scene.mode !== Cesium.SceneMode.SCENE3D;
    const v = viewer();
    const cam = scene.camera;
    // Sky sphere follows the camera and turns with the stars (ICRF to Earth-fixed).
    const now = root.performance && root.performance.now ? root.performance.now() : Date.now();
    const skyShow = !flat;
    if (skyShow) {
      if (now - frame.rotAt > 400 || !frame.have) {
        frame.rotAt = now;
        frame.have = true;
        skyRotation(clockTime());
        frame.camKey = "";
      }
      const cp = cam.positionWC;
      const key = cp.x + "," + cp.y + "," + cp.z + "," + frame.rotAt;
      if (key !== frame.camKey) {
        frame.camKey = key;
        Cesium.Matrix4.fromRotationTranslation(frame.vis, cp, frame.mat);
        for (const c of [parts.planetBills, parts.planetLabels, parts.starPts, parts.starLabels, parts.lines]) c.modelMatrix = frame.mat;
      }
      // By day, low over the ground, the blue sky hides stars: drop the star field there.
      if (now - twilightAt > 500) {
        twilightAt = now;
        nightSky = true;
        const h = cam.positionCartographic ? cam.positionCartographic.height : 1e9;
        if (h < 1.5e6 && sunDirFixed) {
          const up = Cesium.Ellipsoid.WGS84.geodeticSurfaceNormal(cp, new Cesium.Cartesian3());
          const elev = deg(Math.asin(Math.min(1, Math.max(-1, Cesium.Cartesian3.dot(up, sunDirFixed)))));
          nightSky = elev < -3;
        }
      }
    }
    const starsOn = skyShow && nightSky && st.stars != null;
    parts.starPts.show = starsOn;
    parts.starLabels.show = starsOn;
    parts.lines.show = starsOn;
    parts.planetBills.show = skyShow;
    parts.planetLabels.show = skyShow;
    parts.surface.show = true;
    parts.surfaceLabels.show = true;
    // Surface pins: hide on the far side of the Earth.
    if (!flat) {
      occluder.o = occluder.o || new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84);
      occluder.o.cameraPosition = cam.positionWC;
      for (const [pin, lab] of [[parts.sunPin, parts.sunLabel], [parts.moonPin, parts.moonLabel]]) {
        const vis = occluder.o.isPointVisible(pin.position);
        pin.show = vis;
        lab.show = vis;
      }
    } else {
      parts.sunPin.show = parts.sunLabel.show = parts.moonPin.show = parts.moonLabel.show = true;
    }
    void v;
  }

  // ---------- note ----------
  function render() {
    const notes = root.document.querySelectorAll('[data-sky-note="' + KEY + '"]');
    let html = "";
    if (st.on) {
      const bits = [esc(CREDIT)];
      if (st.loading) bits.push("Loading the star catalog…");
      if (st.error) bits.push('<span class="sw-err">' + esc(st.error) + "</span>");
      bits.push(esc(SOURCES));
      html = bits.join(" ");
    }
    for (let i = 0; i < notes.length; i += 1) {
      notes[i].hidden = !st.on;
      if (st.on) notes[i].innerHTML = html;
    }
    if (ctx && ctx.setCount) {
      let count = "—";
      if (st.on) count = st.stars ? fmt(st.starCount + 2 + PLANETS.length) : (st.error ? "!" : "…");
      ctx.setCount(KEY, count);
    }
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
  }

  function hidePopup() {
    if (!lastShown || lastShown.layer !== KEY) return;
    const box = root.document.getElementById("selected");
    if (box) box.hidden = true;
    lastShown = null;
  }

  async function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    if (!st.on) {
      st.token += 1;
      clearInterval(timer);
      timer = 0;
      for (const c of [parts.surface, parts.surfaceLabels, parts.planetBills, parts.planetLabels, parts.starPts, parts.starLabels, parts.lines]) if (c) c.show = false;
      hidePopup();
      render();
      requestRender();
      return;
    }
    if (!build()) { st.on = false; return; }
    const token = st.token + 1;
    st.token = token;
    updatePins();
    if (!timer) timer = setInterval(tick, UPDATE_MS);
    render();
    requestRender();
    // Planets (Astronomy Engine) and the star catalog load only now, in parallel.
    if (!st.ae) loadEngine().then(() => { if (st.on) { updatePlanets(); updateNextMoon(); requestRender(); } }).catch((e) => { st.error = e.message || String(e); render(); });
    else { updatePlanets(); updateNextMoon(); }
    if (!st.stars && !st.loading) {
      st.loading = true;
      st.error = "";
      render();
      try {
        const [stars, cons] = await Promise.all([
          getJson(DATA + "stars.json?v=" + DATA_V),
          getJson(DATA + "constellations.json?v=" + DATA_V).catch(() => null),
        ]);
        addStars(stars, cons);
        st.stars = stars;
        st.cons = cons;
      } catch (e) {
        st.error = (e && e.message ? e.message : String(e)) + ". Switch it off and on to try again.";
      }
      st.loading = false;
      render();
      requestRender();
    }
  }

  // ---------- card ----------
  function hmsRa(raDeg) {
    const h = raDeg / 15;
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return hh + "h " + String(mm === 60 ? 59 : mm).padStart(2, "0") + "m";
  }

  function refreshStar(item) {
    const Cesium = C();
    const rot = icrfToFixed(clockTime());
    const fixed = Cesium.Matrix3.multiplyByVector(rot, unit(item.ra, item.dec, 1), new Cesium.Cartesian3());
    const sp = subPoint(fixed);
    item.lat = sp.lat;
    item.lon = sp.lon;
    const lines = ["Directly overhead at these coordinates right now"];
    if (item.con) lines.push("Constellation: " + item.con + (item.conEnglish ? " (" + item.conEnglish + ")" : ""));
    lines.push("Apparent magnitude " + item.mag.toFixed(1));
    if (item.ly) lines.push("Distance about " + fmt(item.ly) + " light-years");
    const spect = /^[OBAFGKM][0-9](?:\.[0-9])?(?:I{1,3}V?|IV|V)?/.exec(item.spect || "");
    if (spect) lines.push("Spectral type " + spect[0]);
    lines.push("Right ascension " + hmsRa(item.ra) + ", declination " + (item.dec >= 0 ? "+" : "−") + Math.abs(item.dec).toFixed(1) + "°");
    item.lines = lines;
  }

  function pick(position) {
    const v = viewer();
    if (!v || !st.on || !st.built) return null;
    let best = null;
    const hits = v.scene.drillPick(position, 16, 13, 13) || [];
    for (const picked of hits) {
      const id = picked && picked.id;
      if (id && id.sky && st.on && (!best || id.prio < best.prio)) best = id;
    }
    if (!best) return null;
    if (best.star) refreshStar(best);
    return best;
  }

  function popupHtml(item, opts) {
    if (!(opts && opts.list)) lastShown = item;
    return (item.lines || []).map((line) => "<br>" + esc(line)).join("");
  }

  function init(options) {
    ctx = options;
    render();
  }

  root.GsaSky = {
    KEYS: [KEY],
    init, setActive, pick, popupHtml, state: st,
    // read-only handle for tests
    _parts: parts,
  };
})(window);
