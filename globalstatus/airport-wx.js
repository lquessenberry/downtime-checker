/* Global Status · TRANSPORTATION > GLOBAL AIRPORT WEATHER.
 *
 * Current conditions (METAR) for the area on the map, from NOAA Aviation
 * Weather Center. The same pin shows the short forecast (TAF). The server
 * caches the feed. Cards stay on this site: no links.
 */
(function (root) {
  const KEY = "airportwx";
  const KEYS = [KEY];
  const LABEL = "GLOBAL AIRPORT WEATHER";
  const URL = "/api/airport-weather";
  const CATS = {
    VFR: { color: "#12b76a", size: 11 },
    MVFR: { color: "#3b82f6", size: 11 },
    IFR: { color: "#d92d20", size: 12 },
    LIFR: { color: "#c026d3", size: 13 },
  };
  const OUTLINE = "#1a1d27";

  let ctx = null;
  let source = null;
  let stations = [];
  let timer = null;
  let moveTimer = 0;
  let loading = null;
  let pending = null;
  let lastKey = "";
  let lastAt = 0;
  let lastShown = null;
  let hooked = false;
  const st = { on: false, ready: false, error: "", count: null, clipped: false, stale: false };
  let wideView = false;

  function hidden() { return Boolean(root.gsProbeHidden && root.gsProbeHidden(KEY)); }
  function shown() { return st.on && !hidden(); }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function catOf(station) { return CATS[station.cat] || { color: "#8fb3d9", size: 8 }; }

  function countText() {
    if (!shown()) return "—";
    if (st.count == null) return "…";
    return fmt(st.count);
  }

  function render() {
    const note = document.querySelector(`[data-airportwx-note="${KEY}"]`);
    if (note) {
      note.hidden = !shown();
      if (shown()) {
        const bits = [
          "Source: NOAA Aviation Weather Center. Current airport conditions for the area on the map.",
          `<span class="io-key" style="--io:${CATS.VFR.color}"></span>Clear`,
          `<span class="io-key" style="--io:${CATS.MVFR.color}"></span>Marginal`,
          `<span class="io-key" style="--io:${CATS.IFR.color}"></span>Instrument`,
          `<span class="io-key" style="--io:${CATS.LIFR.color}"></span>Low instrument`,
        ];
        if (st.ready) bits.push(`${fmt(st.count)} ${st.count === 1 ? "airport" : "airports"} in view`);
        if (st.clipped) bits.push("Zoom in to load airports farther from the center of the map");
        if (st.stale) bits.push("Showing the last saved reports");
        if (!st.ready && !st.error) bits.push("Loading…");
        if (st.error) bits.push(`<span class="sw-err">${esc(st.error)}</span>`);
        note.innerHTML = bits.join(" · ");
      }
    }
    if (ctx && ctx.setCount) ctx.setCount(KEY, countText());
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
  }

  function lookBox() {
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium) return null;
    let lat = null;
    let lon = null;
    try {
      const center = new Cesium.Cartesian2(v.canvas.clientWidth / 2, v.canvas.clientHeight / 2);
      const cart = v.camera.pickEllipsoid(center, Cesium.Ellipsoid.WGS84);
      if (cart) {
        const geo = Cesium.Cartographic.fromCartesian(cart);
        lat = Cesium.Math.toDegrees(geo.latitude);
        lon = Cesium.Math.toDegrees(geo.longitude);
      }
    } catch (error) {
      lat = null;
    }
    const geo = v.camera.positionCartographic;
    if (lat == null && geo) {
      lat = Cesium.Math.toDegrees(geo.latitude);
      lon = Cesium.Math.toDegrees(geo.longitude);
    }
    if (lat == null || lon == null) return null;
    const height = geo ? geo.height : 2e6;
    let span = 10;
    if (height < 2.5e5) span = 2.5;
    else if (height < 8e5) span = 5;
    else if (height < 2e6) span = 8;
    return {
      s: Math.max(-85, lat - span / 2),
      n: Math.min(85, lat + span / 2),
      w: lon - span * 0.6,
      e: lon + span * 0.6,
    };
  }

  // The corners of the picture, not the camera's view rectangle. That rectangle
  // was a small box around the look point, so a wide photo of the countryside
  // only drew the few airports at the center.
  function screenBox() {
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium || !v.scene || !v.scene.canvas) return null;
    const canvas = v.scene.canvas;
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const hits = [];
    for (let row = 0; row <= 6; row += 1) {
      for (let col = 0; col <= 6; col += 1) {
        let cart = null;
        try {
          cart = v.camera.pickEllipsoid(new Cesium.Cartesian2((width * col) / 6, (height * row) / 6), Cesium.Ellipsoid.WGS84);
        } catch (error) {
          cart = null;
        }
        if (!cart) continue;
        const geo = Cesium.Cartographic.fromCartesian(cart);
        hits.push({
          lat: Cesium.Math.toDegrees(geo.latitude),
          lon: Cesium.Math.toDegrees(geo.longitude),
        });
      }
    }
    if (hits.length < 4) return null;
    let south = 90;
    let north = -90;
    for (const hit of hits) {
      if (hit.lat < south) south = hit.lat;
      if (hit.lat > north) north = hit.lat;
    }
    const origin = hits[0].lon;
    let min = 0;
    let max = 0;
    for (const hit of hits) {
      let delta = hit.lon - origin;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      if (delta < min) min = delta;
      if (delta > max) max = delta;
    }
    const latSpan = north - south;
    const lonSpan = max - min;
    if (latSpan <= 0 || lonSpan <= 0) return null;
    const latPad = Math.max(0.2, latSpan * 0.06);
    const lonPad = Math.max(0.2, lonSpan * 0.06);
    return {
      s: Math.max(-85, south - latPad),
      n: Math.min(85, north + latPad),
      w: origin + min - lonPad,
      e: origin + max + lonPad,
    };
  }

  function viewBox() {
    const box = screenBox();
    if (box) {
      let lonSpan = box.e - box.w;
      if (lonSpan < 0) lonSpan += 360;
      wideView = box.n - box.s > 10 || lonSpan > 12;
      return box;
    }
    wideView = true;
    return lookBox();
  }

  function boxKey(box) {
    const q = (n) => Math.round(n * 5) / 5;
    return [q(box.s), q(box.w), q(box.n), q(box.e)].join(",");
  }

  function place() {
    const Cesium = root.Cesium;
    const v = viewer();
    if (!source || !Cesium) return;
    source.entities.removeAll();
    source.show = shown();
    const height = v && v.camera.positionCartographic ? v.camera.positionCartographic.height : 2e6;
    const labels = height < 1.2e6;
    for (const station of stations) {
      if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
      const cat = catOf(station);
      const entity = source.entities.add({
        name: station.id,
        position: Cesium.Cartesian3.fromDegrees(station.lon, station.lat, 0),
        point: {
          pixelSize: cat.size,
          color: Cesium.Color.fromCssColorString(cat.color),
          outlineColor: Cesium.Color.fromCssColorString(station.cat === "IFR" || station.cat === "LIFR" ? "#ffffff" : OUTLINE),
          outlineWidth: station.cat === "IFR" || station.cat === "LIFR" ? 2 : 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: labels ? {
          text: station.id,
          font: "bold 12px monospace",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -16),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        } : undefined,
      });
      const item = {
        airportwx: true,
        layer: KEY,
        kind: `AIRPORT WEATHER · ${String(station.rules || "UNKNOWN").toUpperCase()}`,
        name: `${station.id}${station.name && station.name !== station.id ? ` · ${station.name}` : ""}`,
        lat: station.lat,
        lon: station.lon,
        place: station,
      };
      entity._live = item;
      entity._airportwx = item;
    }
    st.count = stations.length;
  }

  function line(label, value) {
    if (!value) return "";
    return `<br>${esc(label)}: ${esc(value)}`;
  }

  function popupHtml(item, opts) {
    const station = item.place || {};
    if (!(opts && opts.list)) lastShown = item;
    let html = '<span data-airportwx-card="1"></span>';
    html += line("Flight rules", station.rules);
    html += line("Wind", station.wind);
    html += line("Visibility", station.vis);
    html += line("Ceiling", station.ceiling);
    html += line("Clouds", station.clouds);
    html += line("Temperature", station.temp);
    html += line("Altimeter", station.altimeter);
    html += line("Observed", station.obs);
    if (station.metar) html += `<br>Report: ${esc(station.metar)}`;
    html += "<br><b>Forecast</b>";
    if (station.tafFrom || station.tafTo) {
      html += `<br>Valid ${esc(station.tafFrom || "—")} to ${esc(station.tafTo || "—")}`;
    }
    const lines = Array.isArray(station.tafLines) ? station.tafLines : [];
    if (!lines.length && !station.taf) html += "<br>No forecast published for this airport.";
    for (const row of lines) html += `<br>${esc(row)}`;
    if (station.taf) html += `<br>${esc(station.taf)}`;
    html += "<br>Source: NOAA Aviation Weather Center";
    return html;
  }

  function applyBody(body) {
    stations = body && Array.isArray(body.stations) ? body.stations : [];
    st.ready = true;
    st.clipped = Boolean(body && body.clipped) || wideView;
    st.stale = Boolean(body && body.stale);
    st.error = body && body.ok === false
      ? (body.error === "unavailable" ? "Airport weather is not available right now." : "Airport weather could not be loaded for this view.")
      : "";
    if (st.error) stations = [];
    place();
    render();
  }

  async function load(box, force) {
    const key = boxKey(box);
    if (!force && key === lastKey && Date.now() - lastAt < 60000) return;
    const params = new URLSearchParams({
      s: box.s.toFixed(3),
      w: box.w.toFixed(3),
      n: box.n.toFixed(3),
      e: box.e.toFixed(3),
    });
    const response = await fetch(`${URL}?${params}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch (error) { throw new Error("the server sent a page instead of data"); }
    lastKey = key;
    lastAt = Date.now();
    applyBody(body);
  }

  function ensure(force) {
    if (!shown()) return Promise.resolve();
    const box = viewBox();
    if (!box) return Promise.resolve();
    pending = { box, force: Boolean(force) || Boolean(pending && pending.force) };
    if (loading) return loading;
    loading = (async () => {
      while (pending && st.on) {
        const job = pending;
        pending = null;
        try {
          await load(job.box, job.force);
        } catch (error) {
          if (!st.on) return;
          st.error = `${LABEL}: ${error && error.message ? error.message : String(error)}. Move the map to try again.`;
          if (!stations.length) st.ready = false;
          render();
        }
      }
    })().finally(() => {
      loading = null;
      if (pending && st.on) ensure(false);
    });
    return loading;
  }

  function onMove() {
    if (!st.on) return;
    place();
    if (moveTimer) clearTimeout(moveTimer);
    moveTimer = setTimeout(() => ensure(false), 700);
  }

  function hookCamera() {
    const v = viewer();
    if (!v || hooked) return;
    hooked = true;
    v.camera.moveEnd.addEventListener(onMove);
  }

  function hidePopup() {
    const box = document.getElementById("selected");
    const body = document.getElementById("selected-body");
    if (box && body && body.querySelector("[data-airportwx-card]")) box.hidden = true;
    lastShown = null;
  }

  function schedule() {
    if (st.on && !timer) timer = setInterval(() => ensure(true), 5 * 60 * 1000);
    if (!st.on && timer) { clearInterval(timer); timer = null; }
  }

  function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    hookCamera();
    if (source) source.show = shown();
    if (!st.on) {
      hidePopup();
      if (moveTimer) { clearTimeout(moveTimer); moveTimer = 0; }
    }
    schedule();
    if (st.on) {
      st.error = "";
      render();
      ensure(false);
    } else render();
  }

  function sourceFor(key) { return key === KEY ? source : null; }

  function statusParts() {
    return shown() ? [st.count == null ? LABEL : `${LABEL} ${countText()}`] : [];
  }

  function init(options) {
    ctx = options;
    const v = viewer();
    const Cesium = root.Cesium;
    if (v && Cesium) {
      source = new Cesium.CustomDataSource(KEY);
      source.show = false;
      v.dataSources.add(source);
      hookCamera();
    }
    render();
  }

  root.GsaAirportWx = { KEYS, init, setActive, sourceFor, popupHtml, statusParts, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
