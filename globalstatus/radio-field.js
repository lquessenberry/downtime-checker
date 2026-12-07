/* Global Status · Radio field test.
 *
 * Dish look angles use the spherical-Earth geostationary formulas
 * (longitude difference, central angle, elevation with q = RE / RGEO,
 * true azimuth from atan2, LNB skew). RE = 6378 km, RGEO = 42164 km.
 * A full WGS84 solution is usually within 0.2° of these angles.
 * Magnetic azimuth = true azimuth − declination (east positive), the
 * value an operator reads from WMM or a GPS.
 *
 * Line of sight uses a 4/3-Earth bulge, the first Fresnel zone, and
 * free-space path loss. HF skip is the same virtual-height geometry:
 * flat-Earth hop distance, MUF(D) ≈ foF2 · sqrt(1 + (D / 2h)^2), and
 * great-circle hop markers. It is not a VOACAP forecast.
 *
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";

  const RE_KM = 6378;
  const RGEO_KM = 42164;
  const Q = RE_KM / RGEO_KM;
  const R_GROUND = 6371.0088;
  const SLOTS = [
    ["99°W", -99],
    ["101°W", -101],
    ["103°W", -103],
    ["110°W", -110],
    ["119°W", -119],
  ];

  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  function normalize360(v) {
    const x = v % 360;
    return x < 0 ? x + 360 : x;
  }

  function wrapLon(lon) {
    return ((lon + 180) % 360 + 360) % 360 - 180;
  }

  function dishLook(o) {
    const lat = o.lat;
    const lon = o.lon;
    const satLon = o.satLon;
    const dL = rad(satLon - lon);
    const p = rad(lat);
    const cosg = Math.min(1, Math.max(-1, Math.cos(p) * Math.cos(dL)));
    const sing = Math.sqrt(Math.max(0, 1 - cosg * cosg));
    const elevation = deg(Math.atan2(cosg - Q, sing));
    let azimuth = deg(Math.atan2(Math.sin(dL), -Math.sin(p) * Math.cos(dL)));
    if (sing < 1e-8) azimuth = 0;
    azimuth = normalize360(azimuth);
    const skew = deg(Math.atan2(Math.sin(dL), Math.tan(p)));
    const slantKm = RGEO_KM * Math.sqrt(Math.max(0, 1 + Q * Q - 2 * Q * cosg));
    const declination = o.declination;
    const magneticAzimuth = Number.isFinite(declination) ? normalize360(azimuth - declination) : null;
    return {
      azimuth, elevation, skew, slantKm, magneticAzimuth,
      visible: elevation > 0,
      deltaLon: satLon - lon,
    };
  }

  function gridFromLatLon(lat, lon) {
    let x = lon + 180;
    let y = lat + 90;
    if (x < 0) x = 0;
    if (x >= 360) x = 359.999999;
    if (y < 0) y = 0;
    if (y >= 180) y = 179.999999;
    const A = "ABCDEFGHIJKLMNOPQRSTUVWX";
    const field = A[Math.floor(x / 20)] + A[Math.floor(y / 10)];
    const sqLon = Math.floor((x % 20) / 2);
    const sqLat = Math.floor(y % 10);
    const remLon = (x % 20) - sqLon * 2;
    const remLat = (y % 10) - sqLat;
    const subL = Math.min(23, Math.floor((remLon / 2) * 24));
    const subA = Math.min(23, Math.floor(remLat * 24));
    return field + String(sqLon) + String(sqLat) + A[subL].toLowerCase() + A[subA].toLowerCase();
  }

  function latLonFromGrid(grid) {
    const g = String(grid || "").trim();
    if (!/^[A-R][A-R]\d\d([a-x][a-x])?$/i.test(g)) return null;
    const u = g.toUpperCase();
    let lon = (u.charCodeAt(0) - 65) * 20 - 180;
    let lat = (u.charCodeAt(1) - 65) * 10 - 90;
    lon += Number(u[2]) * 2;
    lat += Number(u[3]);
    let lonSize = 2;
    let latSize = 1;
    if (u.length >= 6) {
      lon += (u.charCodeAt(4) - 65) * (2 / 24);
      lat += (u.charCodeAt(5) - 65) * (1 / 24);
      lonSize = 2 / 24;
      latSize = 1 / 24;
    }
    return { lat: lat + latSize / 2, lon: lon + lonSize / 2 };
  }

  function gcDistanceKm(lat1, lon1, lat2, lon2) {
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R_GROUND * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function gcBearing(lat1, lon1, lat2, lon2) {
    const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
    const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
    return normalize360(deg(Math.atan2(y, x)));
  }

  function gcPoint(lat, lon, bearing, km) {
    const d = km / R_GROUND;
    const b = rad(bearing);
    const la = rad(lat);
    const lo = rad(lon);
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
    const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    return { lat: deg(la2), lon: wrapLon(deg(lo2)) };
  }

  function radioHorizonKm(heightM, k) {
    const kk = k > 0 ? k : 4 / 3;
    const hKm = Math.max(0, heightM) / 1000;
    return Math.sqrt(2 * kk * R_GROUND * hKm);
  }

  function fsplDb(distKm, freqMHz) {
    if (!(distKm > 0) || !(freqMHz > 0)) return NaN;
    return 20 * Math.log10(distKm) + 20 * Math.log10(freqMHz) + 32.44;
  }

  function fresnelM(d1Km, d2Km, freqMHz) {
    const D = d1Km + d2Km;
    const fGHz = freqMHz / 1000;
    if (!(d1Km > 0) || !(d2Km > 0) || !(fGHz > 0)) return 0;
    return 17.32 * Math.sqrt((d1Km * d2Km) / (fGHz * D));
  }

  function earthBulgeM(d1Km, d2Km, k) {
    const kk = k > 0 ? k : 4 / 3;
    if (!(d1Km > 0) || !(d2Km > 0)) return 0;
    return (d1Km * d2Km * 1000) / (2 * R_GROUND * kk);
  }

  function losProfile(o) {
    const D = gcDistanceKm(o.tx.lat, o.tx.lon, o.rx.lat, o.rx.lon);
    const bearing = gcBearing(o.tx.lat, o.tx.lon, o.rx.lat, o.rx.lon);
    const k = o.k > 0 ? o.k : 4 / 3;
    const h1 = Number.isFinite(o.h1) ? o.h1 : 0;
    const h2 = Number.isFinite(o.h2) ? o.h2 : 0;
    const freq = o.freqMHz;
    const n = 24;
    const terrain = o.terrainM;
    let minClear = Infinity;
    const samples = [];
    for (let i = 0; i <= n; i += 1) {
      const t = n === 0 ? 0 : i / n;
      const d1 = D * t;
      const d2 = D - d1;
      const p = gcPoint(o.tx.lat, o.tx.lon, bearing, d1);
      const bulge = earthBulgeM(d1, d2, k);
      const ray = h1 + (h2 - h1) * t - bulge;
      const terr = terrain && Number.isFinite(terrain[i]) ? terrain[i] : 0;
      const fr = fresnelM(d1, d2, freq);
      const clearance = ray - terr - 0.6 * fr;
      if (clearance < minClear) minClear = clearance;
      samples.push({
        dKm: d1, lat: p.lat, lon: p.lon, rayM: ray, bulgeM: bulge,
        terrainM: terr, fresnelM: fr, clearanceM: clearance,
      });
    }
    const horizonKm = radioHorizonKm(h1, k) + radioHorizonKm(h2, k);
    return {
      distanceKm: D,
      bearing,
      backBearing: normalize360(bearing + 180),
      horizonKm,
      beyondHorizon: D > horizonKm,
      fsplDb: fsplDb(D, freq),
      fresnelMidM: fresnelM(D / 2, D / 2, freq),
      bulgeMidM: earthBulgeM(D / 2, D / 2, k),
      minClearanceM: minClear,
      blocked: minClear < 0,
      terrain: Boolean(terrain),
      samples,
    };
  }

  function mufMHz(o) {
    if (!(o.foF2 > 0) || !(o.heightKm > 0) || !(o.distKm >= 0)) return NaN;
    return o.foF2 * Math.sqrt(1 + (o.distKm / (2 * o.heightKm)) ** 2);
  }

  function skipDistanceKm(o) {
    if (!(o.freqMHz > o.foF2) || !(o.foF2 > 0) || !(o.heightKm > 0)) return 0;
    return 2 * o.heightKm * Math.sqrt((o.freqMHz / o.foF2) ** 2 - 1);
  }

  function flatHopKm(o) {
    const a = rad(o.takeoffDeg);
    if (!(o.heightKm > 0) || !(a > 0) || a >= Math.PI / 2) return NaN;
    return (2 * o.heightKm) / Math.tan(a);
  }

  function takeoffDeg(o) {
    if (!(o.heightKm > 0) || !(o.hopKm > 0)) return NaN;
    return deg(Math.atan((2 * o.heightKm) / o.hopKm));
  }

  function skywave(o) {
    const D = gcDistanceKm(o.tx.lat, o.tx.lon, o.rx.lat, o.rx.lon);
    if (!(D > 1)) return null;
    const bearing = gcBearing(o.tx.lat, o.tx.lon, o.rx.lat, o.rx.lon);
    let hops = o.hops;
    if (!(hops >= 1)) hops = Math.min(5, Math.max(1, Math.ceil(D / 3500)));
    hops = Math.min(5, Math.max(1, Math.round(hops)));
    const hopKm = D / hops;
    const heightKm = o.heightKm > 0 ? o.heightKm : 300;
    const ground = [];
    for (let i = 0; i <= hops; i += 1) ground.push(gcPoint(o.tx.lat, o.tx.lon, bearing, hopKm * i));
    const ion = [];
    for (let i = 0; i < hops; i += 1) {
      const mid = gcPoint(o.tx.lat, o.tx.lon, bearing, hopKm * (i + 0.5));
      mid.heightM = heightKm * 1000;
      ion.push(mid);
    }
    const arcs = [];
    for (let i = 0; i < hops; i += 1) {
      const pts = [];
      const steps = 16;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const p = gcPoint(o.tx.lat, o.tx.lon, bearing, hopKm * (i + t));
        p.heightM = 4 * heightKm * 1000 * t * (1 - t);
        pts.push(p);
      }
      arcs.push(pts);
    }
    const skipKm = skipDistanceKm({ freqMHz: o.freqMHz, foF2: o.foF2, heightKm });
    return {
      distanceKm: D,
      bearing,
      hops,
      hopKm,
      heightKm,
      ground,
      ion,
      arcs,
      skipKm,
      mufHop: mufMHz({ distKm: hopKm, foF2: o.foF2, heightKm }),
      inSkip: skipKm > 0 && D < skipKm,
      takeoff: takeoffDeg({ heightKm, hopKm }),
    };
  }

  const math = {
    RE_KM, RGEO_KM, Q, R_GROUND, SLOTS,
    normalize360, dishLook, gridFromLatLon, latLonFromGrid,
    gcDistanceKm, gcBearing, gcPoint,
    radioHorizonKm, fsplDb, fresnelM, earthBulgeM, losProfile,
    mufMHz, skipDistanceKm, flatHopKm, takeoffDeg, skywave,
  };

  let viewerFn = null;
  let panel = null;
  let lines = null;
  let labels = null;
  let pickMode = null;
  let terrainToken = 0;
  let forecast = null;
  let forecastKey = "";
  let forecastToken = 0;

  function viewer() { return viewerFn ? viewerFn() : null; }
  function C() { return root.Cesium; }

  function num(raw) {
    const s = String(raw == null ? "" : raw).trim();
    if (!s) return NaN;
    const m = s.match(/^([+-]?\d+(?:\.\d+)?)\s*([NSEW])?$/i);
    if (!m) return NaN;
    let v = Number(m[1]);
    const h = (m[2] || "").toUpperCase();
    if (h === "S" || h === "W") v = -Math.abs(v);
    if (h === "N" || h === "E") v = Math.abs(v);
    return v;
  }

  function place(latRaw, lonRaw) {
    const grid = latLonFromGrid(latRaw);
    if (grid && String(lonRaw || "").trim() === "") return grid;
    const lat = num(latRaw);
    const lon = num(lonRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
  }

  function fmt(v, d) { return Number.isFinite(v) ? v.toFixed(d) : "—"; }

  function compass(az) {
    const names = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    if (!Number.isFinite(az)) return "";
    return names[Math.round(normalize360(az) / 22.5) % 16];
  }

  function skewWords(skew) {
    if (!Number.isFinite(skew) || Math.abs(skew) < 0.05) return "LNB vertical";
    const turn = skew > 0 ? "clockwise" : "counterclockwise";
    return Math.abs(skew).toFixed(2) + "° " + turn + " when looking from behind the dish toward the satellite";
  }

  function elWords(el) {
    if (!Number.isFinite(el)) return "";
    if (el <= 0) return "Below the horizon.";
    if (el < 5) return "Just above the horizon. Often unusable.";
    if (el < 10) return "Low look angle. Trees, buildings, and rain fade matter.";
    return "Above the horizon.";
  }

  function readForm() {
    const q = (sel) => panel.querySelector(sel);
    const station = place(q("[data-rf-lat]").value, q("[data-rf-lon]").value);
    const far = place(q("[data-rf-flat]").value, q("[data-rf-flon]").value);
    return {
      station,
      far,
      dec: num(q("[data-rf-dec]").value),
      h1: num(q("[data-rf-h1]").value),
      h2: num(q("[data-rf-h2]").value),
      sat: num(q("[data-rf-sat]").value),
      losMhz: num(q("[data-rf-losmhz]").value),
      k: num(q("[data-rf-k]").value),
      hopH: num(q("[data-rf-hoph]").value),
      foF2: num(q("[data-rf-fof2]").value),
      hfMhz: num(q("[data-rf-hfmhz]").value),
      power: num(q("[data-rf-power]").value),
      hops: num(q("[data-rf-hops]").value),
      takeoff: num(q("[data-rf-takeoff]").value),
      showDish: q("[data-rf-show-dish]").checked,
      showLos: q("[data-rf-show-los]").checked,
      showHf: q("[data-rf-show-hf]").checked,
    };
  }

  function knownOrigin() {
    const o = root.GsaOrigin && root.GsaOrigin.get && root.GsaOrigin.get();
    return o && Number.isFinite(o.lat) && Number.isFinite(o.lon) ? o : null;
  }

  function fillStation(lat, lon) {
    const latEl = panel.querySelector("[data-rf-lat]");
    const lonEl = panel.querySelector("[data-rf-lon]");
    latEl.value = lat.toFixed(5);
    lonEl.value = lon.toFixed(5);
    panel.querySelector("[data-rf-grid]").value = gridFromLatLon(lat, lon);
  }

  function setNote(text) {
    const n = panel.querySelector("[data-rf-note]");
    n.textContent = text || "";
  }

  function compute(form) {
    const out = { form };
    if (form.station) {
      out.grid = gridFromLatLon(form.station.lat, form.station.lon);
      if (Number.isFinite(form.sat)) {
        out.dish = dishLook({
          lat: form.station.lat,
          lon: form.station.lon,
          satLon: form.sat,
          declination: form.dec,
        });
      }
    }
    if (form.station && form.far) {
      const k = Number.isFinite(form.k) ? form.k : 4 / 3;
      const freq = Number.isFinite(form.losMhz) ? form.losMhz : 146.52;
      out.los = losProfile({
        tx: form.station,
        rx: form.far,
        h1: Number.isFinite(form.h1) ? form.h1 : 10,
        h2: Number.isFinite(form.h2) ? form.h2 : 10,
        freqMHz: freq,
        k,
      });
      out.hf = skywave({
        tx: form.station,
        rx: form.far,
        heightKm: Number.isFinite(form.hopH) ? form.hopH : 300,
        foF2: Number.isFinite(form.foF2) ? form.foF2 : 8,
        freqMHz: Number.isFinite(form.hfMhz) ? form.hfMhz : 14.074,
        hops: form.hops,
      });
      out.hf = forecastedWave(form, out.hf);
      out.flatHop = flatHopKm({
        heightKm: Number.isFinite(form.hopH) ? form.hopH : 300,
        takeoffDeg: Number.isFinite(form.takeoff) ? form.takeoff : 15,
      });
    }
    return out;
  }

  function dishText(model) {
    const d = model.dish;
    if (!model.form.station) return "Set the station.";
    if (!d) return "Enter a satellite longitude. West is negative.";
    const mag = d.magneticAzimuth == null ? "Enter declination (east positive) for a compass bearing." : "Magnetic azimuth " + fmt(d.magneticAzimuth, 2) + "°";
    return [
      "True azimuth " + fmt(d.azimuth, 2) + "° " + compass(d.azimuth),
      mag,
      "Elevation " + fmt(d.elevation, 2) + "°",
      elWords(d.elevation),
      "Skew " + skewWords(d.skew),
      "Slant range " + fmt(d.slantKm, 0) + " km",
    ].join("\n");
  }

  function losText(model) {
    const p = model.los;
    if (!model.form.station || !model.form.far) return "Set the station and a second point.";
    if (!p || !(p.distanceKm > 0.05)) return "The two points are the same.";
    const clear = p.blocked ? "Blocked on this model." : "Clears 0.6 of the first Fresnel zone.";
    const horizon = p.beyondHorizon ? "Beyond the radio horizon." : "Inside the radio horizon.";
    const ground = p.terrain ? "Terrain heights are in the profile." : "Smooth Earth. No terrain heights yet.";
    return [
      fmt(p.distanceKm, 1) + " km (" + fmt(p.distanceKm * 0.621371, 1) + " mi)",
      "Bearing " + fmt(p.bearing, 1) + "° " + compass(p.bearing) + " · back " + fmt(p.backBearing, 1) + "°",
      "Radio horizon " + fmt(p.horizonKm, 1) + " km. " + horizon,
      "Free-space loss " + fmt(p.fsplDb, 1) + " dB",
      "Mid-path Fresnel " + fmt(p.fresnelMidM, 0) + " m · Earth bulge " + fmt(p.bulgeMidM, 0) + " m",
      "Tightest clearance " + fmt(p.minClearanceM, 0) + " m. " + clear,
      ground,
    ].join("\n");
  }

  function hfText(model) {
    const s = model.hf;
    if (!model.form.station || !model.form.far) return "Set both ends of the path.";
    if (!s) return "The path is too short to draw a hop.";
    const zone = s.skipKm > 0
      ? (s.inSkip ? "This distance is inside the skip zone for " + fmt(model.form.hfMhz, 3) + " MHz." : "Outside the skip zone. Skip distance " + fmt(s.skipKm, 0) + " km.")
      : "At or below foF2 this model has no skip zone.";
    const one = Number.isFinite(model.flatHop) ? "One flat-Earth hop at " + fmt(model.form.takeoff, 0) + "° takeoff is " + fmt(model.flatHop, 0) + " km." : "";
    return [
      fmt(s.distanceKm, 0) + " km · " + s.hops + " hop" + (s.hops === 1 ? "" : "s") + " of " + fmt(s.hopKm, 0) + " km at " + fmt(s.heightKm, 0) + " km",
      "Takeoff for that hop (flat Earth) " + fmt(s.takeoff, 1) + "°",
      "MUF for one hop " + fmt(s.mufHop, 2) + " MHz (foF2 " + fmt(model.form.foF2, 2) + ")",
      zone,
      one,
      forecastLine(model),
    ].filter(Boolean).join("\n");
  }

  function pathKey(form) {
    if (!form.station || !form.far) return "";
    const power = Number.isFinite(form.power) ? form.power : 100;
    return [
      form.station.lat.toFixed(2), form.station.lon.toFixed(2),
      form.far.lat.toFixed(2), form.far.lon.toFixed(2),
      power.toFixed(0),
    ].join("|");
  }

  function forecastFresh(form) {
    return Boolean(forecast && forecast.available && forecastKey === pathKey(form));
  }

  function chosenBand(form) {
    if (!forecast || !forecast.bands || !forecast.bands.length) return null;
    const want = Number.isFinite(form.hfMhz) ? form.hfMhz : 14.074;
    let best = forecast.bands[0];
    let gap = Math.abs(best.mhz - want);
    forecast.bands.forEach((band) => {
      const next = Math.abs(band.mhz - want);
      if (next < gap) { gap = next; best = band; }
    });
    return best;
  }

  function forecastedWave(form, wave) {
    if (!wave || !forecastFresh(form)) return wave;
    const band = chosenBand(form);
    if (!band) return wave;
    const height = band.virtualHeightKm > 0 ? band.virtualHeightKm : (Number.isFinite(form.hopH) ? form.hopH : 300);
    const next = skywave({
      tx: form.station,
      rx: form.far,
      heightKm: height,
      foF2: Number.isFinite(form.foF2) ? form.foF2 : 8,
      freqMHz: Number.isFinite(form.hfMhz) ? form.hfMhz : 14.074,
      hops: band.hops >= 1 ? band.hops : form.hops,
    });
    if (!next) return wave;
    next.reliability = band.rel;
    next.mode = band.mode;
    next.forecastBand = band;
    return next;
  }

  function forecastLine(model) {
    if (!forecastFresh(model.form) || !model.hf || !model.hf.forecastBand) return "";
    const band = model.hf.forecastBand;
    const rel = Number.isFinite(band.rel) ? Math.round(band.rel * 100) + "%" : "—";
    const snr = Number.isFinite(band.snr) ? Math.round(band.snr) + " dB" : "—";
    const when = String(forecast.hour).padStart(2, "0") + ":00 UTC";
    const ssn = Number.isFinite(forecast.ssn) ? " · sunspot " + forecast.ssn : "";
    return "VOACAP " + band.name + " · reliability " + rel + " · SNR " + snr + " · mode " + (band.mode || "—")
      + "\nMonthly median for " + when + ssn + ". Ignores today's Kp.";
  }

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  }

  function relClass(rel) {
    if (!(rel >= 0.2)) return "rf-rel-bad";
    if (rel >= 0.5) return "rf-rel-good";
    return "rf-rel-mid";
  }

  function voaHint(form) {
    if (!forecast) return "Geometry until you ask for a forecast. The forecast is a monthly median for this UTC hour and ignores today's Kp.";
    if (!forecast.available) return forecast.note || "This copy has no VOACAP engine. The arcs stay geometric.";
    if (!forecastFresh(form)) return "The path changed. Forecast again. The arcs are back to geometry.";
    return "Arcs follow the VOACAP mode and virtual height for the typed frequency. " + (forecast.credit || "");
  }

  function bandTable(form) {
    if (!forecast || !forecast.available || !forecast.bands) return "";
    const picked = forecastFresh(form) ? chosenBand(form) : null;
    const rows = forecast.bands.map((band) => {
      const on = picked && picked.mhz === band.mhz ? " rf-band-on" : "";
      const rel = Number.isFinite(band.rel) ? Math.round(band.rel * 100) + "%" : "—";
      const snr = Number.isFinite(band.snr) ? Math.round(band.snr) : "—";
      return `<tr class="${relClass(band.rel)}${on}"><td>${esc(band.name)}</td><td>${esc(rel)}</td><td>${esc(snr)}</td><td>${esc(band.mode || "—")}</td></tr>`;
    }).join("");
    const stale = forecastFresh(form) ? "" : `<p class="rf-hint">The path changed. Forecast again.</p>`;
    return stale + `<table class="rf-bands"><thead><tr><th>Band</th><th>REL</th><th>SNR</th><th>Mode</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function paint(model) {
    panel.querySelector("[data-rf-dish]").textContent = dishText(model);
    panel.querySelector("[data-rf-los]").textContent = losText(model);
    panel.querySelector("[data-rf-hf]").textContent = hfText(model);
    const bands = panel.querySelector("[data-rf-bands]");
    const hint = panel.querySelector("[data-rf-voahint]");
    if (bands) bands.innerHTML = bandTable(model.form);
    if (hint) hint.textContent = voaHint(model.form);
    const gridEl = panel.querySelector("[data-rf-grid]");
    if (model.grid && root.document.activeElement !== gridEl) gridEl.value = model.grid;
    draw(model);
    maybeTerrain(model);
  }

  function refresh() {
    if (!panel) return;
    paint(compute(readForm()));
  }

  function maybeTerrain(model) {
    const p = model.los;
    const v = viewer();
    const Cs = C();
    if (!p || !model.form.showLos || !v || !Cs || !Cs.sampleTerrainMostDetailed) return;
    const tp = v.terrainProvider;
    if (!tp || (tp.constructor && tp.constructor.name === "EllipsoidTerrainProvider")) return;
    const token = ++terrainToken;
    const carts = p.samples.map((s) => Cs.Cartographic.fromDegrees(s.lon, s.lat));
    Cs.sampleTerrainMostDetailed(tp, carts).then((out) => {
      if (token !== terrainToken || !panel) return;
      const heights = out.map((c) => c.height);
      if (!heights.some((h) => Number.isFinite(h) && Math.abs(h) > 1)) return;
      const form = readForm();
      if (!form.station || !form.far) return;
      const again = compute(form);
      if (!again.los) return;
      again.los = losProfile({
        tx: form.station,
        rx: form.far,
        h1: Number.isFinite(form.h1) ? form.h1 : 10,
        h2: Number.isFinite(form.h2) ? form.h2 : 10,
        freqMHz: Number.isFinite(form.losMhz) ? form.losMhz : 146.52,
        k: Number.isFinite(form.k) ? form.k : 4 / 3,
        terrainM: heights,
      });
      panel.querySelector("[data-rf-los]").textContent = losText(again);
      draw(again);
    }).catch(() => {});
  }

  function ensureCols() {
    const v = viewer();
    const Cs = C();
    if (!v || !Cs || lines) return Boolean(lines);
    lines = v.scene.primitives.add(new Cs.PolylineCollection());
    labels = v.scene.primitives.add(new Cs.LabelCollection({ scene: v.scene }));
    return true;
  }

  function clearDraw() {
    if (lines) lines.removeAll();
    if (labels) labels.removeAll();
  }

  function cssColor(hex, a) {
    const c = C().Color.fromCssColorString(hex);
    return a == null ? c : c.withAlpha(a);
  }

  function cart(lon, lat, h) {
    return C().Cartesian3.fromDegrees(lon, lat, h || 0);
  }

  function addLine(positions, color, width, dashed) {
    const Cs = C();
    const material = dashed
      ? Cs.Material.fromType("PolylineDash", { color, dashLength: 16 })
      : Cs.Material.fromType("Color", { color });
    lines.add({ positions, width: width || 2, material });
  }

  function addLabel(lon, lat, h, text, color) {
    const Cs = C();
    labels.add({
      position: cart(lon, lat, h),
      text,
      font: "600 12px ui-monospace, SFMono-Regular, Menlo, monospace",
      fillColor: cssColor(color || "#e2e8f0"),
      outlineColor: cssColor("#0b1117"),
      outlineWidth: 3,
      style: Cs.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cs.Cartesian2(10, -8),
      horizontalOrigin: Cs.HorizontalOrigin.LEFT,
      verticalOrigin: Cs.VerticalOrigin.CENTER,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    });
  }

  function ring(lat, lon, km) {
    const pts = [];
    for (let a = 0; a <= 360; a += 6) {
      const p = gcPoint(lat, lon, a, km);
      pts.push(cart(p.lon, p.lat, 0));
    }
    return pts;
  }

  function draw(model) {
    if (!ensureCols()) return;
    clearDraw();
    const form = model.form;
    if (form.showDish && model.dish && form.station && Number.isFinite(form.sat)) drawDish(form, model.dish);
    if (form.showLos && model.los && model.los.distanceKm > 0.05) drawLos(model.los);
    if (form.showHf && model.hf) drawHf(form, model.hf);
  }

  function drawDish(form, dish) {
    const s = form.station;
    const el = dish.elevation;
    const hue = el <= 0 ? "#f87171" : el < 10 ? "#fbbf24" : "#38bdf8";
    const ground = [];
    for (let km = 0; km <= 80; km += 8) {
      const p = gcPoint(s.lat, s.lon, dish.azimuth, km);
      ground.push(cart(p.lon, p.lat, 2));
    }
    addLine(ground, cssColor(hue, 0.95), 3, false);
    if (el > 0) {
      const h1 = Number.isFinite(form.h1) ? form.h1 : 0;
      const aim = [cart(s.lon, s.lat, h1)];
      for (let i = 1; i <= 8; i += 1) {
        const dist = i * 5;
        const p = gcPoint(s.lat, s.lon, dish.azimuth, dist * Math.cos(rad(el)));
        aim.push(cart(p.lon, p.lat, h1 + dist * 1000 * Math.sin(rad(el))));
      }
      addLine(aim, cssColor(hue, 0.7), 2, false);
      addLine([
        cart(s.lon, s.lat, h1),
        cart(form.sat, 0, (RGEO_KM - RE_KM) * 1000),
      ], cssColor(hue, 0.45), 1.5, false);
    }
    addLabel(s.lon, s.lat, 30, "DISH " + fmt(dish.azimuth, 1) + "° / " + fmt(dish.elevation, 1) + "°", hue);
    addLabel(form.sat, 0, 0, fmt(Math.abs(form.sat), 1) + "°" + (form.sat < 0 ? "W" : "E"), hue);
  }

  function drawLos(profile) {
    const hue = profile.blocked ? "#f87171" : profile.minClearanceM < 10 ? "#fbbf24" : "#34d399";
    const pts = profile.samples.map((s) => cart(s.lon, s.lat, Math.max(0, s.rayM)));
    addLine(pts, cssColor(hue, 0.95), 3, false);
    const a = profile.samples[0];
    const b = profile.samples[profile.samples.length - 1];
    addLabel(a.lon, a.lat, Math.max(0, a.rayM), "TX", hue);
    addLabel(b.lon, b.lat, Math.max(0, b.rayM), "RX " + fmt(profile.distanceKm, 1) + " km", hue);
  }

  function relColor(rel) {
    if (!(rel >= 0)) return "#c4b5fd";
    if (rel >= 0.5) return "#34d399";
    if (rel >= 0.2) return "#fbbf24";
    return "#f87171";
  }

  function drawHf(form, wave) {
    const hue = relColor(wave.reliability);
    wave.arcs.forEach((arc) => {
      addLine(arc.map((p) => cart(p.lon, p.lat, p.heightM)), cssColor(hue, 0.9), 2, false);
    });
    wave.ground.forEach((p, i) => {
      const name = i === 0 ? "TX" : i === wave.ground.length - 1 ? "RX" : "G" + i;
      addLabel(p.lon, p.lat, 0, name, "#e2e8f0");
    });
    wave.ion.forEach((p, i) => addLabel(p.lon, p.lat, p.heightM, "F" + (i + 1), hue));
    if (wave.skipKm > 50 && wave.skipKm < 8000 && form.station) {
      addLine(ring(form.station.lat, form.station.lon, wave.skipKm), cssColor("#fbbf24", 0.8), 1.5, true);
    }
  }

  function report(model) {
    return ["RADIO FIELD", "", "DISH", dishText(model), "", "LINE OF SIGHT", losText(model), "", "HF SKIP", hfText(model)].join("\n");
  }

  function buildPanel() {
    if (panel) return panel;
    const host = root.document.querySelector(".stage") || root.document.body;
    const el = root.document.createElement("section");
    el.className = "rf-panel";
    el.id = "radio-field";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Radio field test");
    el.hidden = true;
    const slots = SLOTS.map(([name, lon]) => `<option value="${lon}">${name}</option>`).join("");
    el.innerHTML =
      `<header class="rf-head"><strong>RADIO FIELD</strong>` +
      `<button type="button" class="rf-x" data-rf="close" aria-label="Close radio field">×</button></header>` +
      `<p class="rf-banner" data-rf-note></p>` +
      `<section class="rf-sec"><h3>Station</h3>` +
      `<div class="rf-grid"><label>Latitude<input data-rf-lat inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Station latitude"></label>` +
      `<label>Longitude<input data-rf-lon inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Station longitude"></label></div>` +
      `<div class="rf-grid"><label>Grid<input data-rf-grid maxlength="6" autocomplete="off" spellcheck="false" aria-label="Maidenhead grid"></label>` +
      `<label>Height m<input data-rf-h1 inputmode="decimal" value="10" aria-label="Station antenna height in meters"></label></div>` +
      `<label class="rf-full">Declination ° east<input data-rf-dec inputmode="decimal" placeholder="from WMM or GPS" aria-label="Magnetic declination degrees east"></label>` +
      `<div class="rf-row"><button type="button" class="rf-btn" data-rf="mine">MY LOCATION</button>` +
      `<button type="button" class="rf-btn" data-rf="pick-station" aria-pressed="false">PICK ON MAP</button></div>` +
      `<p class="rf-hint">Decimal degrees. West and south are negative. A 6-character grid fills the station.</p></section>` +
      `<section class="rf-sec"><h3>Dish / LNB</h3>` +
      `<div class="rf-grid"><label>Slot<select data-rf-preset aria-label="Geostationary slot"><option value="">Custom</option>${slots}</select></label>` +
      `<label>Satellite °<input data-rf-sat inputmode="decimal" value="-101" aria-label="Satellite orbital longitude"></label></div>` +
      `<label class="rf-check"><input type="checkbox" data-rf-show-dish checked> Show the aim line</label>` +
      `<pre class="rf-out" data-rf-dish></pre>` +
      `<p class="rf-hint">Spherical Earth, q = 6378 / 42164. Positive skew is clockwise from behind the dish.</p></section>` +
      `<section class="rf-sec"><h3>Line of sight</h3>` +
      `<div class="rf-grid"><label>Far latitude<input data-rf-flat inputmode="decimal" autocomplete="off" aria-label="Far latitude"></label>` +
      `<label>Far longitude<input data-rf-flon inputmode="decimal" autocomplete="off" aria-label="Far longitude"></label></div>` +
      `<div class="rf-grid"><label>Far height m<input data-rf-h2 inputmode="decimal" value="10" aria-label="Far antenna height in meters"></label>` +
      `<label>MHz<input data-rf-losmhz inputmode="decimal" value="146.52" aria-label="Path frequency in megahertz"></label></div>` +
      `<label class="rf-full">k factor<input data-rf-k inputmode="decimal" value="1.333" aria-label="Effective Earth k factor"></label>` +
      `<div class="rf-row"><button type="button" class="rf-btn" data-rf="pick-far" aria-pressed="false">PICK FAR END</button>` +
      `<button type="button" class="rf-btn" data-rf="show">SHOW ON GLOBE</button></div>` +
      `<label class="rf-check"><input type="checkbox" data-rf-show-los checked> Show the path</label>` +
      `<pre class="rf-out" data-rf-los></pre></section>` +
      `<section class="rf-sec"><h3>HF skip</h3>` +
      `<div class="rf-grid"><label>Height km<input data-rf-hoph inputmode="decimal" value="300" aria-label="Virtual reflection height in kilometers"></label>` +
      `<label>foF2 MHz<input data-rf-fof2 inputmode="decimal" value="8" aria-label="foF2 in megahertz"></label></div>` +
      `<div class="rf-grid"><label>Frequency<input data-rf-hfmhz inputmode="decimal" value="14.074" aria-label="HF frequency in megahertz"></label>` +
      `<label>Hops<input data-rf-hops inputmode="numeric" placeholder="auto" aria-label="Number of hops"></label></div>` +
      `<label class="rf-full">Takeoff ° for one flat hop<input data-rf-takeoff inputmode="decimal" value="15" aria-label="Takeoff angle in degrees"></label>` +
      `<label class="rf-check"><input type="checkbox" data-rf-show-hf checked> Show hops and the skip ring</label>` +
      `<div class="rf-grid"><label>Power W<input data-rf-power inputmode="decimal" value="100" aria-label="Transmitter power in watts"></label>` +
      `<button type="button" class="rf-btn rf-primary" data-rf="forecast">FORECAST</button></div>` +
      `<pre class="rf-out" data-rf-hf></pre>` +
      `<div class="rf-bands-wrap" data-rf-bands></div>` +
      `<p class="rf-hint" data-rf-voahint>Geometry until you ask for a forecast. The forecast is a monthly median for this UTC hour and ignores today's Kp.</p></section>` +
      `<div class="rf-row"><button type="button" class="rf-btn rf-primary" data-rf="copy">COPY</button>` +
      `<button type="button" class="rf-btn" data-rf="clear">CLEAR LINES</button></div>`;
    host.appendChild(el);
    panel = el;
    el.addEventListener("input", onInput);
    el.addEventListener("change", onInput);
    el.addEventListener("click", onClick);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
    });
    return el;
  }

  function onInput(e) {
    const t = e.target;
    if (t && t.matches && t.matches("[data-rf-preset]")) {
      if (t.value) panel.querySelector("[data-rf-sat]").value = t.value;
    }
    if (t && t.matches && t.matches("[data-rf-grid]")) {
      const g = latLonFromGrid(t.value);
      if (g) {
        panel.querySelector("[data-rf-lat]").value = g.lat.toFixed(5);
        panel.querySelector("[data-rf-lon]").value = g.lon.toFixed(5);
      }
    }
    if (t && t.matches && (t.matches("[data-rf-lat]") || t.matches("[data-rf-lon]"))) {
      const s = place(panel.querySelector("[data-rf-lat]").value, panel.querySelector("[data-rf-lon]").value);
      panel.querySelector("[data-rf-grid]").value = s ? gridFromLatLon(s.lat, s.lon) : "";
    }
    refresh();
  }

  function setPick(mode) {
    pickMode = pickMode === mode ? null : mode;
    const station = panel.querySelector("[data-rf='pick-station']");
    const far = panel.querySelector("[data-rf='pick-far']");
    station.setAttribute("aria-pressed", pickMode === "station" ? "true" : "false");
    far.setAttribute("aria-pressed", pickMode === "far" ? "true" : "false");
    setNote(pickMode === "station" ? "Click the globe to set the station." : pickMode === "far" ? "Click the globe to set the far end." : "");
  }

  function onClick(e) {
    const b = e.target.closest("[data-rf]");
    if (!b || b.matches("input, select")) return;
    const act = b.getAttribute("data-rf");
    if (act === "close") close();
    else if (act === "pick-station") setPick("station");
    else if (act === "pick-far") setPick("far");
    else if (act === "mine") useMyLocation();
    else if (act === "show") showOnGlobe();
    else if (act === "clear") { clearDraw(); setNote("Lines cleared."); }
    else if (act === "copy") copyReport();
    else if (act === "forecast") requestForecast();
  }

  function requestForecast() {
    const form = readForm();
    if (!form.station || !form.far) {
      setNote("Set both ends of the path.");
      return;
    }
    const token = ++forecastToken;
    const btn = panel.querySelector("[data-rf='forecast']");
    btn.disabled = true;
    setNote("Running the monthly forecast…");
    const q = new URLSearchParams();
    q.set("txlat", form.station.lat.toFixed(4));
    q.set("txlon", form.station.lon.toFixed(4));
    q.set("rxlat", form.far.lat.toFixed(4));
    q.set("rxlon", form.far.lon.toFixed(4));
    if (Number.isFinite(form.hfMhz)) q.set("mhz", String(form.hfMhz));
    q.set("powerW", String(Number.isFinite(form.power) ? form.power : 100));
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 25000);
    const finish = () => {
      clearTimeout(timer);
      if (panel && token === forecastToken) btn.disabled = false;
    };
    fetch("/api/hf/circuit?" + q.toString(), { signal: ctrl ? ctrl.signal : undefined, headers: { Accept: "application/json" } })
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then((res) => {
        if (token !== forecastToken || !panel) return;
        if (!res.ok || !res.body || typeof res.body !== "object") {
          setNote(res.body && res.body.error ? res.body.error : "The forecast was rejected.");
          return;
        }
        forecast = res.body;
        forecastKey = pathKey(form);
        if (!forecast.available) setNote(forecast.note || "This copy has no VOACAP engine. The arcs stay geometric.");
        else setNote("Forecast ready for " + String(forecast.hour).padStart(2, "0") + ":00 UTC.");
        refresh();
      })
      .catch(() => {
        if (token !== forecastToken || !panel) return;
        setNote("The forecast service did not answer. The arcs stay geometric.");
      })
      .then(finish, finish);
  }

  function useMyLocation() {
    const known = knownOrigin();
    if (known) {
      fillStation(known.lat, known.lon);
      refresh();
      setNote("Station set from the globe pin.");
      return;
    }
    if (!root.navigator || !root.navigator.geolocation) {
      setNote("This browser has no location fix. Enter the coordinates.");
      return;
    }
    setNote("Waiting for a location fix…");
    root.navigator.geolocation.getCurrentPosition((pos) => {
      fillStation(pos.coords.latitude, pos.coords.longitude);
      refresh();
      setNote("Station set from this device.");
    }, () => setNote("Location was blocked. Enter the coordinates."));
  }

  function showOnGlobe() {
    const v = viewer();
    const Cs = C();
    const form = panel ? readForm() : null;
    if (!v || !Cs || !form || !form.station) {
      setNote("Set a station first.");
      return;
    }
    v.camera.flyTo({
      destination: Cs.Cartesian3.fromDegrees(form.station.lon, form.station.lat, 40000),
    });
  }

  function copyReport() {
    const text = report(compute(readForm()));
    const clip = root.navigator && root.navigator.clipboard;
    if (clip && clip.writeText) {
      clip.writeText(text).then(() => setNote("Copied."), () => setNote("Copy was blocked."));
      return;
    }
    setNote("Copy is not available in this browser.");
  }

  function open() {
    const el = buildPanel();
    el.hidden = false;
    if (root.GsaWelcome && root.GsaWelcome.stopSpin) root.GsaWelcome.stopSpin();
    const latEl = el.querySelector("[data-rf-lat]");
    if (!latEl.value) {
      const known = knownOrigin();
      if (known) fillStation(known.lat, known.lon);
    }
    refresh();
  }

  function close() {
    pickMode = null;
    if (!panel) return;
    panel.hidden = true;
    setNote("");
    const station = panel.querySelector("[data-rf='pick-station']");
    const far = panel.querySelector("[data-rf='pick-far']");
    if (station) station.setAttribute("aria-pressed", "false");
    if (far) far.setAttribute("aria-pressed", "false");
  }

  function takeClick(click, v) {
    if (!pickMode || !v || !C()) return false;
    const ray = v.camera.getPickRay(click.position);
    if (!ray) return true;
    const hit = v.scene.globe.pick(ray, v.scene);
    if (!hit) return true;
    const c = C().Cartographic.fromCartesian(hit);
    const lat = C().Math.toDegrees(c.latitude);
    const lon = C().Math.toDegrees(c.longitude);
    if (!panel) buildPanel();
    const mode = pickMode;
    if (mode === "station") fillStation(lat, lon);
    else {
      panel.querySelector("[data-rf-flat]").value = lat.toFixed(5);
      panel.querySelector("[data-rf-flon]").value = lon.toFixed(5);
    }
    setPick(mode);
    setNote(mode === "station" ? "Station set from the map." : "Far end set from the map.");
    refresh();
    return true;
  }

  function init(opts) {
    const v = opts && opts.viewer;
    viewerFn = typeof v === "function" ? v : () => v;
  }

  const api = Object.assign({ init, open, close, takeClick }, math);
  root.GsaRadioField = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
