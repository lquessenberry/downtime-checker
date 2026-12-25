/* Global Status / SDR Mesh — Live RF Map Layers & Terrain LOS Tool (GS-248)
 *
 * Self-contained module adding three real-data RF map layers & tools:
 *   1. HF DIGITAL SPOTS (FT8/WSPR/CW)  — WSPR.live, DXSummit, POTA propagation arcs & pins
 *   2. HAM REPEATERS (VHF/UHF)         — Hearham repeater directory pins with SDR Tune + Scan Bank
 *   3. RF COVERAGE / LINE OF SIGHT     — Open-Meteo DEM terrain-blocked LOS & Fresnel coverage
 *
 * Integrates cleanly with window.GsaSdr, window.GsaScanBank, and Cesium without modifying
 * sdr-driver.js, sdr-popup.js, mesh-chat.js, cesium.css, or sky.js.
 */
(function (root) {
  "use strict";

  var API_URL = "/api/rf-feeds.php";
  var SCANBANK_KEY = "gsa.scanbank.v1";

  var BAND_COLORS = {
    "160m": "#a78bfa", "80m": "#60a5fa", "60m": "#38bdf8", "40m": "#34d399",
    "30m": "#2dd4bf", "20m": "#fbbf24", "17m": "#fb923c", "15m": "#f87171",
    "12m": "#f472b6", "10m": "#e879f9", "6m": "#c084fc", "2m": "#38bdf8",
    "1.25m": "#a78bfa", "70cm": "#fbbf24", "33cm": "#34d399", "23cm": "#f472b6",
    "HF": "#94a3b8"
  };

  var COV_PRESETS = [
    { id: "lora", label: "LoRa 915 MHz", freqMhz: 915, radiusMi: 25 },
    { id: "vhf", label: "VHF 146 MHz", freqMhz: 146, radiusMi: 35 },
    { id: "uhf", label: "UHF 446 MHz", freqMhz: 446, radiusMi: 25 },
    { id: "tv", label: "ATSC TV UHF", freqMhz: 533, radiusMi: 45 }
  ];

  var state = {
    viewerFn: null,
    started: false,
    hf: { on: false, mode: "ALL", band: "all", spots: [], sources: {}, loading: false, timer: 0, pins: null, arcs: null, bar: null },
    rep: { on: false, band: "all", mode: "ALL", radiusMi: 100, center: null, repeaters: [], loading: false, pins: null, bar: null },
    cov: { on: false, lat: 35.8423, lon: -90.7043, heightVal: 35, heightUnit: "ft", preset: "lora", freqMhz: 915, radiusMi: 25, pickArmed: false, loading: false, lastData: null, polyPrim: null, lines: null, pins: null, popup: null }
  };

  var iconCache = new Map();

  function C() { return root.Cesium; }
  function viewer() { return state.viewerFn ? state.viewerFn() : null; }
  function requestRender() {
    var v = viewer();
    if (v && v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pinIcon(kind, color) {
    var key = kind + ":" + color;
    if (iconCache.has(key)) return iconCache.get(key);
    var svg;
    if (kind === "rep") {
      svg = "<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'>" +
        "<polygon points='13,2 24,13 13,24 2,13' fill='" + color + "' stroke='#081018' stroke-width='2'/>" +
        "<circle cx='13' cy='13' r='3.4' fill='#081018'/></svg>";
    } else if (kind === "tx") {
      svg = "<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>" +
        "<circle cx='14' cy='14' r='12' fill='rgba(18,183,106,0.28)' stroke='#12b76a' stroke-width='2'/>" +
        "<circle cx='14' cy='14' r='5' fill='#12b76a' stroke='#ffffff' stroke-width='1.8'/></svg>";
    } else {
      svg = "<svg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 18 18'>" +
        "<circle cx='9' cy='9' r='6' fill='" + color + "' stroke='#081018' stroke-width='1.8'/></svg>";
    }
    var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    iconCache.set(key, url);
    return url;
  }

  function bearingToCompass(deg) {
    var dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    var idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return dirs[idx] + " (" + Math.round(deg) + "°)";
  }

  function getCameraCenter() {
    var v = viewer();
    var Cs = C();
    if (!v || !Cs) return { lat: 35.8423, lon: -90.7043, altM: 500000 };
    try {
      var canvas = v.scene.canvas;
      var ray = v.camera.getPickRay(new Cs.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2));
      var cart = ray ? v.scene.globe.pick(ray, v.scene) : null;
      if (!cart) {
        var cp = v.camera.positionCartographic;
        if (cp) {
          return { lat: Cs.Math.toDegrees(cp.latitude), lon: Cs.Math.toDegrees(cp.longitude), altM: cp.height || 500000 };
        }
      }
      if (cart) {
        var c = Cs.Cartographic.fromCartesian(cart);
        var cp2 = v.camera.positionCartographic;
        return { lat: Cs.Math.toDegrees(c.latitude), lon: Cs.Math.toDegrees(c.longitude), altM: cp2 ? cp2.height : 500000 };
      }
    } catch (e) { /* ignore */ }
    return { lat: 35.8423, lon: -90.7043, altM: 500000 };
  }

  function updateLayerButton(key, on, countText) {
    var btns = document.querySelectorAll("[data-rf-layer=\"" + key + "\"]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      btns[i].classList.toggle("on", Boolean(on));
    }
    if (countText !== undefined) {
      var els = document.querySelectorAll("[data-rf-count=\"" + key + "\"]");
      for (var j = 0; j < els.length; j++) els[j].textContent = countText;
    }
  }

  function repositionRailButtons() {
    var g = document.getElementById("group-sdr");
    if (!g) return;
    var rfBtns = Array.prototype.slice.call(g.querySelectorAll(":scope > button[data-rf-layer]"));
    if (!rfBtns.length) return;
    var sdrRows = g.querySelectorAll(":scope > button.gsr-rail-layer");
    if (!sdrRows.length) return;
    var anchor = sdrRows[sdrRows.length - 1];
    for (var i = 0; i < rfBtns.length; i++) {
      if (anchor.nextSibling !== rfBtns[i]) anchor.after(rfBtns[i]);
      anchor = rfBtns[i];
    }
  }

  // =========================================================================
  // 1. HF DIGITAL SPOTS (WSPR.live + DXSummit + POTA)
  // =========================================================================
  function ensureHfBar() {
    if (state.hf.bar) return state.hf.bar;
    var bar = document.createElement("div");
    bar.id = "rf-hf-bar";
    bar.className = "rf-bar rf-bar-hf";
    bar.hidden = true;
    bar.innerHTML =
      "<span class=\"rf-bar-title\"><span class=\"rf-dot\"></span> HF Digital Spots</span>" +
      "<div class=\"rf-pills\" role=\"group\" aria-label=\"HF Mode filter\">" +
      "<button type=\"button\" class=\"rf-pill\" data-hf-mode=\"ALL\" aria-pressed=\"true\">ALL</button>" +
      "<button type=\"button\" class=\"rf-pill\" data-hf-mode=\"FT8\" aria-pressed=\"false\">FT8</button>" +
      "<button type=\"button\" class=\"rf-pill\" data-hf-mode=\"WSPR\" aria-pressed=\"false\">WSPR</button>" +
      "<button type=\"button\" class=\"rf-pill\" data-hf-mode=\"CW\" aria-pressed=\"false\">CW</button>" +
      "</div>" +
      "<select class=\"rf-select\" data-hf-band aria-label=\"HF Band filter\">" +
      "<option value=\"all\">All Bands</option>" +
      "<option value=\"160m\">160m</option><option value=\"80m\">80m</option><option value=\"60m\">60m</option>" +
      "<option value=\"40m\">40m</option><option value=\"30m\">30m</option><option value=\"20m\">20m</option>" +
      "<option value=\"17m\">17m</option><option value=\"15m\">15m</option><option value=\"12m\">12m</option>" +
      "<option value=\"10m\">10m</option></select>" +
      "<span class=\"rf-legend\">" +
      "<span class=\"rf-leg-item\"><span class=\"rf-leg-sw\" style=\"background:#60a5fa\"></span>80m</span>" +
      "<span class=\"rf-leg-item\"><span class=\"rf-leg-sw\" style=\"background:#34d399\"></span>40m</span>" +
      "<span class=\"rf-leg-item\"><span class=\"rf-leg-sw\" style=\"background:#fbbf24\"></span>20m</span>" +
      "<span class=\"rf-leg-item\"><span class=\"rf-leg-sw\" style=\"background:#f87171\"></span>15m</span>" +
      "<span class=\"rf-leg-item\"><span class=\"rf-leg-sw\" style=\"background:#e879f9\"></span>10m</span>" +
      "</span>" +
      "<span class=\"rf-meta\" data-hf-status>Loading…</span>" +
      "<button type=\"button\" class=\"rf-btn\" data-hf-refresh>Refresh</button>" +
      "<button type=\"button\" class=\"rf-close-x\" data-hf-close title=\"Turn off HF Digital Spots\" aria-label=\"Close\">×</button>";

    bar.addEventListener("click", function (e) {
      var m = e.target.closest("[data-hf-mode]");
      if (m) {
        state.hf.mode = m.dataset.hfMode;
        var pills = bar.querySelectorAll("[data-hf-mode]");
        for (var i = 0; i < pills.length; i++) {
          pills[i].setAttribute("aria-pressed", pills[i].dataset.hfMode === state.hf.mode ? "true" : "false");
        }
        fetchHfSpots();
        return;
      }
      if (e.target.closest("[data-hf-refresh]")) { fetchHfSpots(); return; }
      if (e.target.closest("[data-hf-close]")) { setHfLayer(false); }
    });
    bar.querySelector("[data-hf-band]").addEventListener("change", function (e) {
      state.hf.band = e.target.value || "all";
      fetchHfSpots();
    });
    document.body.appendChild(bar);
    state.hf.bar = bar;
    return bar;
  }

  function clearHfPrimitives() {
    var v = viewer();
    if (!v || !v.scene) return;
    if (state.hf.pins) { try { v.scene.primitives.remove(state.hf.pins); } catch (e) {} state.hf.pins = null; }
    if (state.hf.arcs) { try { v.scene.primitives.remove(state.hf.arcs); } catch (e) {} state.hf.arcs = null; }
    requestRender();
  }

  function buildArcPositions(lat1, lon1, lat2, lon2, distKm) {
    var Cs = C();
    var g = new Cs.EllipsoidGeodesic(
      Cs.Cartographic.fromDegrees(lon1, lat1),
      Cs.Cartographic.fromDegrees(lon2, lat2)
    );
    var steps = 20;
    var peakM = Math.min(1600000, Math.max(40000, (distKm || 1000) * 160));
    var pts = [];
    for (var i = 0; i <= steps; i++) {
      var f = i / steps;
      var c = g.interpolateUsingFraction(f);
      var h = Math.sin(Math.PI * f) * peakM;
      pts.push(Cs.Cartesian3.fromRadians(c.longitude, c.latitude, h));
    }
    return pts;
  }

  function drawHfSpots() {
    clearHfPrimitives();
    if (!state.hf.on) return;
    var v = viewer();
    var Cs = C();
    if (!v || !Cs) return;

    var pins = v.scene.primitives.add(new Cs.BillboardCollection());
    var arcs = v.scene.primitives.add(new Cs.PolylineCollection());
    state.hf.pins = pins;
    state.hf.arcs = arcs;

    for (var i = 0; i < state.hf.spots.length; i++) {
      var s = state.hf.spots[i];
      var hex = BAND_COLORS[s.band] || BAND_COLORS.HF;
      var col = Cs.Color.fromCssColorString(hex);
      var item = { rf: true, rfKind: "hfspot", sdr: true, data: s };

      if (typeof s.txLat === "number" && typeof s.txLon === "number") {
        pins.add({
          position: Cs.Cartesian3.fromDegrees(s.txLon, s.txLat, 1500),
          image: pinIcon("hf", hex),
          scale: 0.72,
          id: item
        });
      }
      if (typeof s.rxLat === "number" && typeof s.rxLon === "number") {
        pins.add({
          position: Cs.Cartesian3.fromDegrees(s.rxLon, s.rxLat, 1500),
          image: pinIcon("hf", hex),
          scale: 0.56,
          id: item
        });
        try {
          var positions = buildArcPositions(s.txLat, s.txLon, s.rxLat, s.rxLon, s.distKm);
          arcs.add({
            positions: positions,
            width: 1.8,
            material: Cs.Material.fromType("Color", { color: col.withAlpha(0.72) }),
            id: item
          });
        } catch (e) { /* skip degenerate arc */ }
      }
    }
    requestRender();
  }

  async function fetchHfSpots() {
    if (!state.hf.on) return;
    var bar = ensureHfBar();
    var stEl = bar.querySelector("[data-hf-status]");
    state.hf.loading = true;
    if (stEl) stEl.textContent = "Fetching live spots…";
    updateLayerButton("hfspots", true, "…");
    try {
      var qs = new URLSearchParams({ action: "hf_spots", mode: state.hf.mode, band: state.hf.band, limit: "220" });
      var resp = await fetch(API_URL + "?" + qs.toString(), { cache: "no-store" });
      var data = await resp.json();
      if (!state.hf.on) return;
      state.hf.spots = Array.isArray(data.spots) ? data.spots : [];
      state.hf.sources = data.sources || {};
      drawHfSpots();
      var count = state.hf.spots.length;
      updateLayerButton("hfspots", true, String(count));
      if (stEl) {
        stEl.textContent = count > 0
          ? count + " live spots (WSPR " + (state.hf.sources.wspr || 0) + " · DX " + (state.hf.sources.dxsummit || 0) + " · POTA " + (state.hf.sources.pota || 0) + ")"
          : (data.error || "No matching spots right now");
      }
    } catch (err) {
      if (stEl) stEl.textContent = "Feed error — retry shortly";
      updateLayerButton("hfspots", true, "err");
    } finally {
      state.hf.loading = false;
    }
  }

  function setHfLayer(on) {
    state.hf.on = Boolean(on);
    var bar = ensureHfBar();
    bar.hidden = !state.hf.on;
    if (state.hf.timer) { clearInterval(state.hf.timer); state.hf.timer = 0; }
    if (state.hf.on) {
      updateLayerButton("hfspots", true, "…");
      fetchHfSpots();
      state.hf.timer = setInterval(fetchHfSpots, 90000);
    } else {
      clearHfPrimitives();
      updateLayerButton("hfspots", false, "—");
    }
  }

  // =========================================================================
  // 2. HAM REPEATER DIRECTORY (Hearham)
  // =========================================================================
  function ensureRepBar() {
    if (state.rep.bar) return state.rep.bar;
    var bar = document.createElement("div");
    bar.id = "rf-rep-bar";
    bar.className = "rf-bar rf-bar-rep";
    bar.hidden = true;
    bar.innerHTML =
      "<span class=\"rf-bar-title\"><span class=\"rf-dot\"></span> Ham Repeaters</span>" +
      "<select class=\"rf-select\" data-rep-band aria-label=\"Repeater band\">" +
      "<option value=\"all\">All Bands</option><option value=\"2m\">2m (144 MHz)</option>" +
      "<option value=\"70cm\">70cm (440 MHz)</option><option value=\"6m\">6m (50 MHz)</option>" +
      "<option value=\"1.25m\">1.25m (220 MHz)</option></select>" +
      "<select class=\"rf-select\" data-rep-mode aria-label=\"Repeater mode\">" +
      "<option value=\"ALL\">All Modes</option><option value=\"FM\">FM</option>" +
      "<option value=\"DMR\">DMR</option><option value=\"D-STAR\">D-Star</option>" +
      "<option value=\"FUSION\">Fusion</option></select>" +
      "<select class=\"rf-select\" data-rep-radius aria-label=\"Search radius\">" +
      "<option value=\"50\">50 mi</option><option value=\"100\" selected>100 mi</option><option value=\"200\">200 mi</option></select>" +
      "<span class=\"rf-meta\" data-rep-status>Loading…</span>" +
      "<button type=\"button\" class=\"rf-btn\" data-rep-reload>Reload Here</button>" +
      "<button type=\"button\" class=\"rf-close-x\" data-rep-close title=\"Turn off Ham Repeaters\" aria-label=\"Close\">×</button>";

    bar.addEventListener("click", function (e) {
      if (e.target.closest("[data-rep-reload]")) { fetchRepeaters(true); return; }
      if (e.target.closest("[data-rep-close]")) { setRepLayer(false); }
    });
    bar.querySelector("[data-rep-band]").addEventListener("change", function (e) {
      state.rep.band = e.target.value || "all";
      fetchRepeaters(false);
    });
    bar.querySelector("[data-rep-mode]").addEventListener("change", function (e) {
      state.rep.mode = e.target.value || "ALL";
      fetchRepeaters(false);
    });
    bar.querySelector("[data-rep-radius]").addEventListener("change", function (e) {
      state.rep.radiusMi = Number(e.target.value) || 100;
      fetchRepeaters(false);
    });
    document.body.appendChild(bar);
    state.rep.bar = bar;
    return bar;
  }

  function clearRepPrimitives() {
    var v = viewer();
    if (!v || !v.scene) return;
    if (state.rep.pins) { try { v.scene.primitives.remove(state.rep.pins); } catch (e) {} state.rep.pins = null; }
    requestRender();
  }

  function drawRepeaters() {
    clearRepPrimitives();
    if (!state.rep.on) return;
    var v = viewer();
    var Cs = C();
    if (!v || !Cs) return;
    var pins = v.scene.primitives.add(new Cs.BillboardCollection());
    state.rep.pins = pins;
    for (var i = 0; i < state.rep.repeaters.length; i++) {
      var r = state.rep.repeaters[i];
      var hex = r.mode === "DMR" ? "#10b981" : (BAND_COLORS[r.band] || "#38bdf8");
      pins.add({
        position: Cs.Cartesian3.fromDegrees(r.lon, r.lat, 800),
        image: pinIcon("rep", hex),
        scale: 0.78,
        id: { rf: true, rfKind: "repeater", sdr: true, data: r }
      });
    }
    requestRender();
  }

  async function fetchRepeaters(useCameraCenter) {
    if (!state.rep.on) return;
    var bar = ensureRepBar();
    var stEl = bar.querySelector("[data-rep-status]");
    var cam = getCameraCenter();
    var lat = cam.lat;
    var lon = cam.lon;
    if (!useCameraCenter && cam.altM > 4500000 && !state.rep.center) {
      lat = 35.8423;
      lon = -90.7043;
    }
    state.rep.center = { lat: lat, lon: lon };
    state.rep.loading = true;
    if (stEl) stEl.textContent = "Loading repeaters…";
    updateLayerButton("repeaters", true, "…");
    try {
      var qs = new URLSearchParams({
        action: "repeaters",
        lat: lat.toFixed(4),
        lon: lon.toFixed(4),
        radius_km: String(Math.round(state.rep.radiusMi * 1.60934)),
        band: state.rep.band,
        mode: state.rep.mode,
        limit: "180"
      });
      var resp = await fetch(API_URL + "?" + qs.toString(), { cache: "no-store" });
      var data = await resp.json();
      if (!state.rep.on) return;
      state.rep.repeaters = Array.isArray(data.repeaters) ? data.repeaters : [];
      drawRepeaters();
      var count = state.rep.repeaters.length;
      updateLayerButton("repeaters", true, String(count));
      if (stEl) {
        stEl.textContent = count > 0
          ? count + " repeaters within " + state.rep.radiusMi + " mi (" + lat.toFixed(2) + ", " + lon.toFixed(2) + ")"
          : (data.error || "0 repeaters here — pan & click Reload Here");
      }
      if (!useCameraCenter && count > 0 && cam.altM > 4500000) {
        flyToPoint(lat, lon, Math.max(180000, state.rep.radiusMi * 4500));
      }
    } catch (err) {
      if (stEl) stEl.textContent = "Repeater feed error";
      updateLayerButton("repeaters", true, "err");
    } finally {
      state.rep.loading = false;
    }
  }

  function setRepLayer(on) {
    state.rep.on = Boolean(on);
    var bar = ensureRepBar();
    bar.hidden = !state.rep.on;
    if (state.rep.on) {
      updateLayerButton("repeaters", true, "…");
      fetchRepeaters(false);
    } else {
      clearRepPrimitives();
      updateLayerButton("repeaters", false, "—");
    }
  }

  // =========================================================================
  // 3. TERRAIN-AWARE RF COVERAGE / LINE OF SIGHT
  // =========================================================================
  function flyToPoint(lat, lon, heightM) {
    var v = viewer();
    var Cs = C();
    if (!v || !Cs) return;
    try {
      v.camera.flyTo({ destination: Cs.Cartesian3.fromDegrees(lon, lat, heightM), duration: 0.9 });
    } catch (e) { /* ignore */ }
  }

  function clearCovPrimitives() {
    var v = viewer();
    if (!v || !v.scene) return;
    if (state.cov.polyPrim) { try { v.scene.primitives.remove(state.cov.polyPrim); } catch (e) {} state.cov.polyPrim = null; }
    if (state.cov.lines) { try { v.scene.primitives.remove(state.cov.lines); } catch (e) {} state.cov.lines = null; }
    if (state.cov.pins) { try { v.scene.primitives.remove(state.cov.pins); } catch (e) {} state.cov.pins = null; }
    requestRender();
  }

  function drawCoverage(data) {
    clearCovPrimitives();
    if (!state.cov.on || !data || !data.ok) return;
    var v = viewer();
    var Cs = C();
    if (!v || !Cs) return;

    var flatCoords = [];
    var poly = data.polygon || [];
    for (var i = 0; i < poly.length; i++) flatCoords.push(poly[i][0], poly[i][1]);

    if (flatCoords.length >= 6) {
      try {
        var polyGeom = new Cs.PolygonGeometry({
          polygonHierarchy: new Cs.PolygonHierarchy(Cs.Cartesian3.fromDegreesArray(flatCoords)),
          height: 80,
          perPositionHeight: false
        });
        var inst = new Cs.GeometryInstance({
          geometry: polyGeom,
          attributes: {
            color: Cs.ColorGeometryInstanceAttribute.fromColor(Cs.Color.fromCssColorString("#12b76a").withAlpha(0.28))
          }
        });
        state.cov.polyPrim = v.scene.primitives.add(new Cs.Primitive({
          geometryInstances: inst,
          appearance: new Cs.PerInstanceColorAppearance({ flat: true, translucent: true }),
          asynchronous: false
        }));
      } catch (e) { /* ignore polygon geometry error */ }
    }

    var lines = v.scene.primitives.add(new Cs.PolylineCollection());
    state.cov.lines = lines;

    if (flatCoords.length >= 6) {
      var ring = flatCoords.slice();
      ring.push(flatCoords[0], flatCoords[1]);
      var ringH = [];
      for (var k = 0; k < ring.length; k += 2) ringH.push(ring[k], ring[k + 1], 140);
      lines.add({
        positions: Cs.Cartesian3.fromDegreesArrayHeights(ringH),
        width: 2.5,
        material: Cs.Material.fromType("Color", { color: Cs.Color.fromCssColorString("#34d399").withAlpha(0.95) })
      });
    }

    var oLat = data.origin.lat;
    var oLon = data.origin.lon;
    var clearColor = Cs.Color.fromCssColorString("#10b981").withAlpha(0.55);
    var blockedColor = Cs.Color.fromCssColorString("#ef4444").withAlpha(0.45);
    var rays = data.rays || [];
    for (var r = 0; r < rays.length; r++) {
      var ray = rays[r];
      lines.add({
        positions: Cs.Cartesian3.fromDegreesArrayHeights([oLon, oLat, 160, ray.edgeLon, ray.edgeLat, 140]),
        width: 1.3,
        material: Cs.Material.fromType("Color", { color: clearColor })
      });
      if (ray.blocked) {
        lines.add({
          positions: Cs.Cartesian3.fromDegreesArrayHeights([ray.edgeLon, ray.edgeLat, 140, ray.farLon, ray.farLat, 120]),
          width: 1.1,
          material: Cs.Material.fromType("Color", { color: blockedColor })
        });
      }
    }

    var pins = v.scene.primitives.add(new Cs.BillboardCollection());
    state.cov.pins = pins;
    pins.add({
      position: Cs.Cartesian3.fromDegrees(oLon, oLat, 240),
      image: pinIcon("tx", "#12b76a"),
      scale: 1.0,
      id: { rf: true, rfKind: "covtx", sdr: true, data: data }
    });

    requestRender();
  }

  function populateMeshOriginSelect(sel) {
    if (!sel) return;
    var opts = ["<option value=\"\">— Pick active Mesh node —</option>"];
    try {
      if (root.GsaMeshChat && typeof root.GsaMeshChat.nodes === "function") {
        var nodes = root.GsaMeshChat.nodes() || [];
        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          if (typeof n.lat === "number" && typeof n.lon === "number") {
            var label = (n.name || n.shortName || n.id || "Mesh Node") + " (" + n.lat.toFixed(3) + ", " + n.lon.toFixed(3) + ")";
            opts.push("<option value=\"" + n.lat.toFixed(5) + "," + n.lon.toFixed(5) + "\">" + esc(label) + "</option>");
          }
        }
      }
    } catch (e) { /* ignore */ }
    sel.innerHTML = opts.join("");
  }

  function ensureCovPopup() {
    if (state.cov.popup) return state.cov.popup;
    var pop = document.createElement("section");
    pop.id = "rf-cov-popup";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Terrain-Aware RF Coverage and Line of Sight");
    pop.hidden = true;
    var presetHtml = COV_PRESETS.map(function (p) {
      return "<button type=\"button\" class=\"rf-preset\" data-cov-preset=\"" + p.id + "\" aria-pressed=\"" + (p.id === state.cov.preset ? "true" : "false") + "\">" + esc(p.label) + "</button>";
    }).join("");
    pop.innerHTML =
      "<div class=\"rf-cov-head\" data-cov-drag>" +
      "<span class=\"rf-cov-title\"><span class=\"rf-dot\"></span> RF Coverage / Line of Sight</span>" +
      "<div class=\"rf-cov-winbtns\">" +
      "<button type=\"button\" class=\"rf-winbtn\" data-cov-fs title=\"Full Screen\" aria-label=\"Full Screen\">⛶</button>" +
      "<button type=\"button\" class=\"rf-winbtn\" data-cov-min title=\"Minimize\" aria-label=\"Minimize\">—</button>" +
      "<button type=\"button\" class=\"rf-winbtn\" data-cov-close title=\"Close\" aria-label=\"Close\">×</button>" +
      "</div></div>" +
      "<div class=\"rf-cov-body\">" +
      "<div class=\"rf-cov-row\">" +
      "<div class=\"rf-cov-label\"><span>Transmitter Origin</span><span data-cov-elev>Elev: —</span></div>" +
      "<div class=\"rf-cov-row-inline\">" +
      "<button type=\"button\" class=\"rf-btn\" data-cov-use-cam>Map Center</button>" +
      "<button type=\"button\" class=\"rf-btn\" data-cov-use-geo>My Location</button>" +
      "<button type=\"button\" class=\"rf-btn rf-btn-warn\" data-cov-pick>Click on Map</button>" +
      "</div>" +
      "<select class=\"rf-select\" data-cov-mesh style=\"margin-top:4px\"><option value=\"\">— Pick active Mesh node —</option></select>" +
      "<div class=\"rf-cov-row-inline\" style=\"margin-top:4px\">" +
      "<input type=\"number\" step=\"0.0001\" class=\"rf-cov-input\" data-cov-lat placeholder=\"Lat\" style=\"flex:1\" value=\"" + state.cov.lat.toFixed(4) + "\"/>" +
      "<input type=\"number\" step=\"0.0001\" class=\"rf-cov-input\" data-cov-lon placeholder=\"Lon\" style=\"flex:1\" value=\"" + state.cov.lon.toFixed(4) + "\"/>" +
      "</div></div>" +
      "<div class=\"rf-cov-row\">" +
      "<div class=\"rf-cov-label\"><span>Band / RF Preset</span><span data-cov-freq-lbl>915 MHz</span></div>" +
      "<div class=\"rf-cov-presets\">" + presetHtml + "</div></div>" +
      "<div class=\"rf-cov-row-inline\">" +
      "<div class=\"rf-cov-row\" style=\"flex:1\">" +
      "<div class=\"rf-cov-label\"><span>Antenna Height AGL</span></div>" +
      "<div class=\"rf-cov-row-inline\">" +
      "<input type=\"number\" min=\"3\" max=\"1500\" class=\"rf-cov-input\" data-cov-height value=\"" + state.cov.heightVal + "\" style=\"width:76px\"/>" +
      "<select class=\"rf-select\" data-cov-unit><option value=\"ft\" selected>ft</option><option value=\"m\">m</option></select>" +
      "</div></div>" +
      "<div class=\"rf-cov-row\" style=\"flex:1.2\">" +
      "<div class=\"rf-cov-label\"><span>Max Radius</span><span data-cov-rad-lbl>" + state.cov.radiusMi + " mi</span></div>" +
      "<input type=\"range\" min=\"5\" max=\"60\" step=\"1\" data-cov-radius value=\"" + state.cov.radiusMi + "\"/>" +
      "</div></div>" +
      "<div class=\"rf-cov-row-inline\">" +
      "<button type=\"button\" class=\"rf-btn rf-btn-go\" data-cov-run style=\"flex:1\">Run Terrain LOS</button>" +
      "<button type=\"button\" class=\"rf-btn\" data-cov-frame>Frame Map</button>" +
      "</div>" +
      "<div class=\"rf-cov-status\" data-cov-status>Ready — pick origin and run terrain LOS.</div>" +
      "<div class=\"rf-cov-stats\">" +
      "<div class=\"rf-stat\"><span>Est. Max LOS</span><strong data-cov-max>—</strong></div>" +
      "<div class=\"rf-stat\"><span>Avg LOS Range</span><strong data-cov-avg>—</strong></div>" +
      "<div class=\"rf-stat\"><span>Best Direction</span><strong data-cov-best>—</strong></div>" +
      "<div class=\"rf-stat\"><span>Blocked / Clear</span><strong data-cov-rays>—</strong></div>" +
      "</div>" +
      "<div class=\"rf-meta\" style=\"font-size:10px;line-height:1.35\">Green polygon = terrain-clear LOS (4/3 Earth + Fresnel). Red segments = terrain-obstructed bearings via Open-Meteo DEM.</div>" +
      "</div>";

    var head = pop.querySelector("[data-cov-drag]");
    var drag = null;
    head.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || pop.classList.contains("is-fullscreen")) return;
      var r = pop.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      pop.style.right = "auto";
      pop.style.bottom = "auto";
      pop.style.left = r.left + "px";
      pop.style.top = r.top + "px";
      if (head.setPointerCapture) head.setPointerCapture(e.pointerId);
    });
    head.addEventListener("pointermove", function (e) {
      if (!drag) return;
      pop.style.left = Math.max(6, Math.min(root.innerWidth - 100, e.clientX - drag.dx)) + "px";
      pop.style.top = Math.max(6, Math.min(root.innerHeight - 60, e.clientY - drag.dy)) + "px";
    });
    head.addEventListener("pointerup", function () { drag = null; });
    head.addEventListener("pointercancel", function () { drag = null; });

    pop.querySelector("[data-cov-fs]").addEventListener("click", function () {
      pop.classList.remove("is-min");
      pop.classList.toggle("is-fullscreen");
    });
    pop.querySelector("[data-cov-min]").addEventListener("click", function () {
      pop.classList.remove("is-fullscreen");
      pop.classList.toggle("is-min");
    });
    pop.querySelector("[data-cov-close]").addEventListener("click", function () {
      setCovLayer(false);
    });

    pop.querySelector("[data-cov-use-cam]").addEventListener("click", function () {
      var c = getCameraCenter();
      setCovOrigin(c.lat, c.lon, true);
    });
    pop.querySelector("[data-cov-use-geo]").addEventListener("click", function () {
      var stEl = pop.querySelector("[data-cov-status]");
      if (!navigator.geolocation) {
        if (stEl) { stEl.textContent = "Geolocation unavailable in this browser."; stEl.className = "rf-cov-status is-err"; }
        return;
      }
      if (stEl) { stEl.textContent = "Locating…"; stEl.className = "rf-cov-status"; }
      navigator.geolocation.getCurrentPosition(
        function (pos) { setCovOrigin(pos.coords.latitude, pos.coords.longitude, true); },
        function () { if (stEl) { stEl.textContent = "Location permission denied."; stEl.className = "rf-cov-status is-err"; } },
        { timeout: 8000 }
      );
    });
    pop.querySelector("[data-cov-pick]").addEventListener("click", function () {
      state.cov.pickArmed = !state.cov.pickArmed;
      updatePickBtn();
    });
    pop.querySelector("[data-cov-mesh]").addEventListener("change", function (e) {
      var val = e.target.value;
      if (!val) return;
      var parts = val.split(",");
      var la = Number(parts[0]);
      var lo = Number(parts[1]);
      if (Number.isFinite(la) && Number.isFinite(lo)) setCovOrigin(la, lo, true);
    });
    pop.querySelector("[data-cov-lat]").addEventListener("change", function (e) {
      var v = Number(e.target.value);
      if (Number.isFinite(v)) state.cov.lat = Math.max(-80, Math.min(80, v));
    });
    pop.querySelector("[data-cov-lon]").addEventListener("change", function (e) {
      var v = Number(e.target.value);
      if (Number.isFinite(v)) state.cov.lon = Math.max(-180, Math.min(180, v));
    });

    var presetBtns = pop.querySelectorAll("[data-cov-preset]");
    for (var i = 0; i < presetBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var p = null;
          for (var j = 0; j < COV_PRESETS.length; j++) if (COV_PRESETS[j].id === btn.dataset.covPreset) p = COV_PRESETS[j];
          if (!p) return;
          state.cov.preset = p.id;
          state.cov.freqMhz = p.freqMhz;
          state.cov.radiusMi = p.radiusMi;
          for (var k = 0; k < presetBtns.length; k++) {
            presetBtns[k].setAttribute("aria-pressed", presetBtns[k].dataset.covPreset === p.id ? "true" : "false");
          }
          pop.querySelector("[data-cov-freq-lbl]").textContent = p.freqMhz + " MHz";
          pop.querySelector("[data-cov-radius]").value = String(p.radiusMi);
          pop.querySelector("[data-cov-rad-lbl]").textContent = p.radiusMi + " mi";
          runCoverageProfile(false);
        });
      })(presetBtns[i]);
    }

    pop.querySelector("[data-cov-height]").addEventListener("change", function (e) {
      var v = Number(e.target.value);
      if (Number.isFinite(v) && v > 0) state.cov.heightVal = v;
    });
    pop.querySelector("[data-cov-unit]").addEventListener("change", function (e) {
      state.cov.heightUnit = e.target.value === "m" ? "m" : "ft";
    });
    pop.querySelector("[data-cov-radius]").addEventListener("input", function (e) {
      state.cov.radiusMi = Number(e.target.value) || 25;
      pop.querySelector("[data-cov-rad-lbl]").textContent = state.cov.radiusMi + " mi";
    });
    pop.querySelector("[data-cov-run]").addEventListener("click", function () { runCoverageProfile(true); });
    pop.querySelector("[data-cov-frame]").addEventListener("click", function () {
      flyToPoint(state.cov.lat, state.cov.lon, Math.max(60000, state.cov.radiusMi * 4200));
    });

    document.body.appendChild(pop);
    state.cov.popup = pop;
    return pop;
  }

  function updatePickBtn() {
    var pop = state.cov.popup;
    if (!pop) return;
    var btn = pop.querySelector("[data-cov-pick]");
    var stEl = pop.querySelector("[data-cov-status]");
    if (btn) btn.classList.toggle("rf-btn-active", state.cov.pickArmed);
    if (stEl && state.cov.pickArmed) {
      stEl.textContent = "Click anywhere on the globe to set transmitter origin…";
      stEl.className = "rf-cov-status";
    }
  }

  function setCovOrigin(lat, lon, autoRun) {
    state.cov.lat = Math.max(-80, Math.min(80, Number(lat)));
    state.cov.lon = Math.max(-180, Math.min(180, Number(lon)));
    state.cov.pickArmed = false;
    updatePickBtn();
    var pop = ensureCovPopup();
    pop.querySelector("[data-cov-lat]").value = state.cov.lat.toFixed(4);
    pop.querySelector("[data-cov-lon]").value = state.cov.lon.toFixed(4);
    if (autoRun) runCoverageProfile(true);
  }

  async function runCoverageProfile(flyAfter) {
    if (!state.cov.on) return;
    var pop = ensureCovPopup();
    var stEl = pop.querySelector("[data-cov-status]");
    var heightM = state.cov.heightUnit === "ft" ? state.cov.heightVal * 0.3048 : state.cov.heightVal;
    var radiusKm = state.cov.radiusMi * 1.60934;
    state.cov.loading = true;
    if (stEl) { stEl.textContent = "Fetching Open-Meteo terrain elevations (36 bearings)…"; stEl.className = "rf-cov-status"; }
    updateLayerButton("rfcov", true, "…");
    try {
      var qs = new URLSearchParams({
        action: "elevation_profile",
        lat: state.cov.lat.toFixed(5),
        lon: state.cov.lon.toFixed(5),
        radius_km: radiusKm.toFixed(1),
        height_m: Math.max(1, heightM).toFixed(1),
        freq_mhz: String(state.cov.freqMhz),
        rays: "36",
        samples: "13"
      });
      var resp = await fetch(API_URL + "?" + qs.toString(), { cache: "no-store" });
      var data = await resp.json();
      if (!state.cov.on) return;
      if (!data.ok) {
        if (stEl) { stEl.textContent = data.error || "Terrain LOS failed"; stEl.className = "rf-cov-status is-err"; }
        updateLayerButton("rfcov", true, "err");
        return;
      }
      state.cov.lastData = data;
      drawCoverage(data);
      var s = data.summary || {};
      var maxMi = ((s.maxClearKm || 0) / 1.60934).toFixed(1);
      var avgMi = ((s.avgClearKm || 0) / 1.60934).toFixed(1);
      var elevFt = Math.round((data.origin.elevM || 0) * 3.28084);
      pop.querySelector("[data-cov-elev]").textContent = "Elev: " + elevFt + " ft (" + Math.round(data.origin.elevM || 0) + " m)";
      pop.querySelector("[data-cov-max]").textContent = maxMi + " mi (" + s.maxClearKm + " km)";
      pop.querySelector("[data-cov-avg]").textContent = avgMi + " mi (" + s.avgClearKm + " km)";
      pop.querySelector("[data-cov-best]").textContent = bearingToCompass(s.bestBearing || 0);
      pop.querySelector("[data-cov-rays]").textContent = (s.blockedRays || 0) + " blk / " + (s.clearRays || 0) + " clr";
      if (stEl) {
        stEl.textContent = "Terrain LOS ready · " + data.params.freqMhz + " MHz · " + state.cov.heightVal + " " + state.cov.heightUnit + " AGL";
        stEl.className = "rf-cov-status is-ok";
      }
      updateLayerButton("rfcov", true, maxMi + " mi");
      if (flyAfter) {
        flyToPoint(state.cov.lat, state.cov.lon, Math.max(60000, state.cov.radiusMi * 4200));
      }
    } catch (err) {
      if (stEl) { stEl.textContent = "Elevation request error"; stEl.className = "rf-cov-status is-err"; }
      updateLayerButton("rfcov", true, "err");
    } finally {
      state.cov.loading = false;
    }
  }

  function setCovLayer(on, opts) {
    state.cov.on = Boolean(on);
    var pop = ensureCovPopup();
    pop.hidden = !state.cov.on;
    if (state.cov.on) {
      pop.classList.remove("is-min");
      populateMeshOriginSelect(pop.querySelector("[data-cov-mesh]"));
      if (opts && Number.isFinite(opts.lat) && Number.isFinite(opts.lon)) {
        setCovOrigin(opts.lat, opts.lon, false);
      } else {
        var cam = getCameraCenter();
        if (cam.altM < 3500000) setCovOrigin(cam.lat, cam.lon, false);
      }
      updateLayerButton("rfcov", true, "…");
      runCoverageProfile(true);
    } else {
      state.cov.pickArmed = false;
      updatePickBtn();
      clearCovPrimitives();
      updateLayerButton("rfcov", false, "—");
    }
  }

  // =========================================================================
  // SDR WORKBENCH & SCAN BANK INTEGRATION
  // =========================================================================
  function tuneInSdr(freqHz, mode) {
    var hz = Number(freqHz);
    if (!Number.isFinite(hz) || hz <= 0) return;
    var normMode = /DMR|P25|NXDN/i.test(mode || "") ? "NFM" : (/CW/i.test(mode || "") ? "CW" : (/FT8|WSPR|JS8|USB/i.test(mode || "") ? "USB" : "NFM"));
    if (root.GsaSdr && typeof root.GsaSdr.openWorkbench === "function") {
      try { root.GsaSdr.openWorkbench("tuner"); } catch (e) {}
    }
    if (root.GsaSdrScanHost && typeof root.GsaSdrScanHost.tune === "function") {
      try { root.GsaSdrScanHost.tune(hz, normMode); } catch (e) {}
    }
  }

  function addToScanBank(rep) {
    if (!rep || !rep.freqMhz) return false;
    try {
      var raw = root.localStorage ? root.localStorage.getItem(SCANBANK_KEY) : null;
      var parsed = raw ? JSON.parse(raw) : { v: 1, dwell: 3, items: [] };
      var items = Array.isArray(parsed.items) ? parsed.items : [];
      var mhz = Number(rep.freqMhz);
      var exists = items.some(function (x) { return Math.abs(Number(x.freq || x.mhz || 0) - mhz) < 0.0005; });
      if (!exists) {
        items.push({
          freq: mhz, mhz: mhz,
          mode: rep.mode === "DMR" ? "DMR" : "NFM",
          tone: rep.tone || "",
          label: (rep.callsign + " " + (rep.city || rep.band || "")).trim(),
          desc: (rep.callsign + " (" + rep.mode + (rep.tone ? " PL " + rep.tone : "") + ") " + (rep.city || "")).trim()
        });
        parsed.items = items;
        if (root.localStorage) root.localStorage.setItem(SCANBANK_KEY, JSON.stringify(parsed));
        if (root.GsaScanBank && typeof root.GsaScanBank.render === "function") root.GsaScanBank.render();
      }
      return true;
    } catch (e) { return false; }
  }

  // =========================================================================
  // PICKING & POPUP HTML (hooks into shared #selected Cesium card)
  // =========================================================================
  function pickRf(position) {
    var v = viewer();
    if (!v || !position) return null;
    if (!state.hf.on && !state.rep.on && !state.cov.on) return null;
    try {
      var hits = v.scene.drillPick(position, 8, 9, 9) || [];
      for (var i = 0; i < hits.length; i++) {
        var id = hits[i] && hits[i].id;
        if (id && id.rf) return stampRfItem(id, hits[i] && hits[i].primitive);
      }
    } catch (e) {}
    return null;
  }

  // GS-248 fix: give the picked RF item the kind / name / lat / lon that the shared #selected card
  // header in cesium.js liveHtml() prints (otherwise it shows "NaN, NaN").
  function stampRfItem(item, primitive) {
    if (!item || !item.rf) return item;
    var d = item.data || {};
    var lat = NaN, lon = NaN;
    try {
      var Cs = C();
      if (primitive && primitive.position && Cs) {
        var c = Cs.Cartographic.fromCartesian(primitive.position);
        lat = Cs.Math.toDegrees(c.latitude);
        lon = Cs.Math.toDegrees(c.longitude);
      }
    } catch (e) { /* fall back to the data below */ }
    if (item.rfKind === "repeater") {
      item.kind = "HAM REPEATER";
      item.name = String(d.callsign || "Repeater") + (Number.isFinite(Number(d.freqMhz)) ? " · " + Number(d.freqMhz).toFixed(4) + " MHz" : "");
      if (!Number.isFinite(lat)) { lat = Number(d.lat); lon = Number(d.lon); }
    } else if (item.rfKind === "hfspot") {
      item.kind = "HF DIGITAL SPOT";
      item.name = String(d.txCall || "Spot") + (d.rxCall ? " → " + d.rxCall : "");
      if (!Number.isFinite(lat)) {
        if (typeof d.txLat === "number") { lat = d.txLat; lon = d.txLon; }
        else if (typeof d.rxLat === "number") { lat = d.rxLat; lon = d.rxLon; }
      }
    } else if (item.rfKind === "covtx") {
      item.kind = "RF COVERAGE";
      item.name = "Line-of-Sight origin";
      var o = d.origin || {};
      if (!Number.isFinite(lat)) { lat = Number(o.lat); lon = Number(o.lon); }
    }
    item.lat = Number.isFinite(lat) ? lat : 0;
    item.lon = Number.isFinite(lon) ? lon : 0;
    return item;
  }

  function num(v, digits) {
    var n = Number(v);
    return Number.isFinite(n) ? n.toFixed(digits) : "—";
  }

  // GS-248 fix: returns an HTML string for the shared card body (it used to return
  // {kicker, title, body}, which liveHtml() printed as "[object Object]").
  function rfPopupHtml(item) {
    var card = rfCardParts(item);
    if (!card) return "";
    return '<p class="rf-pop-kicker" style="margin:6px 0 2px;font-size:11px;letter-spacing:.06em;color:#7dd3fc">' + card.kicker + "</p>" +
      '<div class="rf-pop-title" style="margin:0 0 6px;font-weight:700;color:#f8fafc">' + card.title + "</div>" + card.body;
  }

  function rfCardParts(item) {
    if (!item || !item.rf) return null;
    if (item.rfKind === "hfspot") {
      var s = item.data;
      var freqMhz = num(Number(s.freqKhz) / 1000, 4);
      var freqHz = Math.round(Number(s.freqKhz) * 1000) || 0;
      var distStr = s.distKm ? s.distKm + " km (" + Math.round(s.distKm * 0.621371) + " mi)" : "—";
      var snrStr = s.snr != null ? (s.snr > 0 ? "+" : "") + s.snr + " dB" : "—";
      return {
        kicker: "HF DIGITAL SPOT · " + esc(s.mode) + " · " + esc(s.band),
        title: esc(s.txCall) + (s.rxCall ? " → " + esc(s.rxCall) : ""),
        body:
          "<div class=\"meta-grid\">" +
          "<div><span>Frequency</span><strong>" + esc(s.freqKhz) + " kHz (" + freqMhz + " MHz)</strong></div>" +
          "<div><span>Mode / Band</span><strong>" + esc(s.mode) + " · " + esc(s.band) + "</strong></div>" +
          "<div><span>SNR</span><strong>" + esc(snrStr) + "</strong></div>" +
          "<div><span>Distance</span><strong>" + esc(distStr) + "</strong></div>" +
          "<div><span>Grids</span><strong>" + esc(s.txGrid || "—") + " → " + esc(s.rxGrid || "—") + "</strong></div>" +
          "<div><span>Source</span><strong>" + esc(s.source) + "</strong></div>" +
          "</div>" +
          (s.info ? "<p style=\"margin:6px 0 0;font-size:12px;color:#cbd5e1\">" + esc(s.info) + "</p>" : "") +
          "<div class=\"rf-pop-actions\">" +
          "<button type=\"button\" class=\"rf-pop-btn\" data-rf-tune=\"" + freqHz + "\" data-rf-mode=\"" + esc(s.mode) + "\">TUNE IN SDR</button>" +
          "</div>"
      };
    }
    if (item.rfKind === "repeater") {
      var r = item.data;
      var offStr = r.offsetMhz ? (r.offsetMhz > 0 ? "+" : "") + r.offsetMhz + " MHz" : "Simplex";
      var repJson = esc(JSON.stringify(r));
      return {
        kicker: "HAM REPEATER · " + esc(r.band) + " · " + esc(r.mode),
        title: esc(r.callsign) + " · " + num(r.freqMhz, 4) + " MHz",
        body:
          "<div class=\"meta-grid\">" +
          "<div><span>Output Freq</span><strong>" + num(r.freqMhz, 4) + " MHz</strong></div>" +
          "<div><span>Input Offset</span><strong>" + esc(offStr) + "</strong></div>" +
          "<div><span>CTCSS / Tone</span><strong>" + esc(r.tone || "None") + "</strong></div>" +
          "<div><span>Mode</span><strong>" + esc(r.mode) + " (" + esc(r.band) + ")</strong></div>" +
          "<div><span>Location</span><strong>" + esc(r.city || "—") + "</strong></div>" +
          "<div><span>Distance</span><strong>" + (Number.isFinite(Number(r.distKm)) && r.distKm != null ? r.distKm + " km (" + (Number(r.distKm) * 0.621371).toFixed(1) + " mi)" : "—") + "</strong></div>" +
          "</div>" +
          (r.description ? "<p style=\"margin:6px 0 0;font-size:12px;color:#cbd5e1\">" + esc(r.description) + "</p>" : "") +
          "<div class=\"rf-pop-actions\">" +
          "<button type=\"button\" class=\"rf-pop-btn\" data-rf-tune=\"" + r.freqHz + "\" data-rf-mode=\"" + esc(r.mode) + "\">TUNE IN SDR</button>" +
          "<button type=\"button\" class=\"rf-pop-btn rf-pop-scan\" data-rf-scanbank=\"" + repJson + "\">+ SCAN BANK</button>" +
          "<button type=\"button\" class=\"rf-pop-btn\" data-rf-cov-from=\"" + r.lat + "," + r.lon + "\">RF LOS HERE</button>" +
          "</div>"
      };
    }
    if (item.rfKind === "covtx") {
      var d = item.data;
      return {
        kicker: "TERRAIN RF COVERAGE ORIGIN",
        title: d.params.freqMhz + " MHz · " + d.origin.txHeightM + " m AGL",
        body:
          "<div class=\"meta-grid\">" +
          "<div><span>Ground Elev</span><strong>" + Math.round(d.origin.elevM * 3.28084) + " ft (" + d.origin.elevM + " m)</strong></div>" +
          "<div><span>Max LOS</span><strong>" + (d.summary.maxClearKm / 1.60934).toFixed(1) + " mi (" + d.summary.maxClearKm + " km)</strong></div>" +
          "<div><span>Avg LOS</span><strong>" + (d.summary.avgClearKm / 1.60934).toFixed(1) + " mi</strong></div>" +
          "<div><span>Best Bearing</span><strong>" + bearingToCompass(d.summary.bestBearing) + "</strong></div>" +
          "</div>"
      };
    }
    return null;
  }

  function wireGlobeClickForCoverage() {
    var v = viewer();
    var Cs = C();
    if (!v || !Cs || !v.scene || !v.scene.canvas) return;
    v.scene.canvas.addEventListener("click", function (e) {
      if (!state.cov.on || !state.cov.pickArmed) return;
      var rect = v.scene.canvas.getBoundingClientRect();
      var pos = new Cs.Cartesian2(e.clientX - rect.left, e.clientY - rect.top);
      var ray = v.camera.getPickRay(pos);
      var cart = ray ? v.scene.globe.pick(ray, v.scene) : null;
      if (!cart) return;
      var c = Cs.Cartographic.fromCartesian(cart);
      setCovOrigin(Cs.Math.toDegrees(c.latitude), Cs.Math.toDegrees(c.longitude), true);
    }, true);
  }

  function watchWorkbenchForCovBtn() {
    var inject = function () {
      var wb = document.getElementById("sdr-workbench");
      if (!wb || wb.querySelector("[data-rf-launch-cov]")) return;
      var actions = wb.querySelector(".gsr-wb-actions, .gsr-wb-head");
      if (!actions) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rf-btn";
      btn.dataset.rfLaunchCov = "1";
      btn.textContent = "RF LOS";
      btn.title = "Open Terrain-Aware RF Coverage / Line-of-Sight tool";
      btn.style.marginRight = "4px";
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setCovLayer(true);
      });
      actions.insertBefore(btn, actions.firstChild);
    };
    var mo = new MutationObserver(inject);
    mo.observe(document.body, { childList: true, subtree: true });
    inject();
  }

  function installSdrHooks() {
    var sdr = root.GsaSdr;
    if (!sdr || sdr.__rfWrapped) return;
    sdr.__rfWrapped = true;

    var origInit = sdr.init;
    sdr.init = function (opts) {
      if (opts && opts.viewer) {
        state.viewerFn = typeof opts.viewer === "function" ? opts.viewer : function () { return opts.viewer; };
      }
      var ret = origInit ? origInit.apply(this, arguments) : undefined;
      repositionRailButtons();
      wireGlobeClickForCoverage();
      return ret;
    };

    var origPick = sdr.pick;
    sdr.pick = function (position) {
      var hit = pickRf(position);
      if (hit) return hit;
      return origPick ? origPick.apply(this, arguments) : null;
    };

    var origPopupHtml = sdr.popupHtml;
    sdr.popupHtml = function (item) {
      if (item && item.rf) { if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon) || !item.kind) stampRfItem(item, null); return rfPopupHtml(item); }
      return origPopupHtml ? origPopupHtml.apply(this, arguments) : null;
    };
  }

  function boot() {
    if (state.started) return;
    state.started = true;
    installSdrHooks();
    repositionRailButtons();
    watchWorkbenchForCovBtn();

    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var rfLayerBtn = t.closest("[data-rf-layer]");
      if (rfLayerBtn) {
        e.preventDefault();
        e.stopPropagation();
        var k = rfLayerBtn.dataset.rfLayer;
        if (k === "hfspots") setHfLayer(!state.hf.on);
        else if (k === "repeaters") setRepLayer(!state.rep.on);
        else if (k === "rfcov") setCovLayer(!state.cov.on);
        return;
      }

      var tuneBtn = t.closest("[data-rf-tune]");
      if (tuneBtn) {
        e.preventDefault();
        tuneInSdr(tuneBtn.dataset.rfTune, tuneBtn.dataset.rfMode);
        tuneBtn.textContent = "✓ TUNED";
        setTimeout(function () { tuneBtn.textContent = "TUNE IN SDR"; }, 1800);
        return;
      }

      var sbBtn = t.closest("[data-rf-scanbank]");
      if (sbBtn) {
        e.preventDefault();
        try {
          var rep = JSON.parse(sbBtn.dataset.rfScanbank);
          if (addToScanBank(rep)) sbBtn.textContent = "✓ IN SCAN BANK";
        } catch (err) {}
        return;
      }

      var covBtn = t.closest("[data-rf-cov-from]");
      if (covBtn) {
        e.preventDefault();
        var parts = String(covBtn.dataset.rfCovFrom || "").split(",");
        var la = Number(parts[0]);
        var lo = Number(parts[1]);
        if (Number.isFinite(la) && Number.isFinite(lo)) setCovLayer(true, { lat: la, lon: lo });
      }
    }, true);
  }

  root.GsaRfLayers = {
    setHfLayer: setHfLayer,
    setRepLayer: setRepLayer,
    setCovLayer: setCovLayer,
    openCoverage: function (opts) { setCovLayer(true, opts); },
    refreshHf: fetchHfSpots,
    refreshRepeaters: function () { fetchRepeaters(true); },
    state: state
  };

  installSdrHooks();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
