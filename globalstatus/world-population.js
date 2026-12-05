/* Global Status · POPULATION > GLOBAL
   GPWv4 2015 population density, about 1 km, tiled ArcGIS map.
   The picture loads only after the layer is turned on. */
(function (root) {
  "use strict";

  const KEY = "worldpop";
  const LABEL = "GLOBAL";
  const URL = "https://tiles.arcgis.com/tiles/nzS0F0zdNLvs7nc8/arcgis/rest/services/GPW_PopulationDensity2015_1km/MapServer";

  const IDENTIFY = "https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/identify";
  const AREA_STATS = "https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/computeStatisticsHistograms";

  let ctx = null;
  let imagery = null;
  let loading = null;
  let clickSeq = 0;
  const st = { on: false, ready: false, error: "" };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function cardHtml(body) {
    return `<span data-worldpop-card></span><b>${LABEL}</b><br>${body}`;
  }

  function formatPeople(n) {
    if (!Number.isFinite(n) || n < 0) return "";
    if (n === 0) return "0";
    if (n < 1) return "under 1";
    if (n >= 100) return Math.round(n).toLocaleString("en-US");
    return (Math.round(n * 10) / 10).toLocaleString("en-US");
  }

  let clickAt = null;

  function resetCardPlace() {
    const box = document.getElementById("selected");
    if (!box) return;
    box.style.left = "";
    box.style.top = "";
    box.style.right = "";
    box.style.bottom = "";
  }

  function placeCard(position) {
    const box = document.getElementById("selected");
    const canvas = document.querySelector("canvas");
    if (!box || !canvas || !position) return;
    const canvasBox = canvas.getBoundingClientRect();
    const parent = box.offsetParent || box.parentElement;
    if (!parent) return;
    const parentBox = parent.getBoundingClientRect();
    const clickX = canvasBox.left + position.x;
    const clickY = canvasBox.top + position.y;
    box.style.right = "auto";
    box.style.bottom = "auto";
    box.style.left = "0px";
    box.style.top = "0px";
    const rect = box.getBoundingClientRect();
    let left = clickX - parentBox.left + 14;
    let top = clickY - parentBox.top + 14;
    if (left + rect.width > parentBox.width - 8) left = clickX - parentBox.left - rect.width - 14;
    if (top + rect.height > parentBox.height - 8) top = clickY - parentBox.top - rect.height - 14;
    const maxLeft = Math.max(8, parentBox.width - rect.width - 8);
    const maxTop = Math.max(8, parentBox.height - rect.height - 8);
    box.style.left = Math.max(8, Math.min(left, maxLeft)) + "px";
    box.style.top = Math.max(8, Math.min(top, maxTop)) + "px";
  }

  function showCard(html) {
    if (ctx && ctx.showCard) ctx.showCard(html);
    placeCard(clickAt);
  }

  function hideCard() {
    const body = document.getElementById("selected-body");
    if (!body || !body.querySelector("[data-worldpop-card]")) return;
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    body.textContent = "";
    resetCardPlace();
  }

  function peopleInSquare(density, lat) {
    const heightKm = 111.32 / 120;
    const widthKm = heightKm * Math.cos(lat * Math.PI / 180);
    return density * heightKm * Math.abs(widthKm);
  }

  function cellAreaKm2(lat) {
    const heightKm = 111.32 / 120;
    const widthKm = heightKm * Math.cos(lat * Math.PI / 180);
    return heightKm * Math.abs(widthKm);
  }

  function ringGeometry(lon, lat, km) {
    const ring = [];
    const R = 6371.0088;
    const d = km / R;
    const la = lat * Math.PI / 180;
    const lo = lon * Math.PI / 180;
    const n = 48;
    for (let i = 0; i <= n; i += 1) {
      const b = (i / n) * 2 * Math.PI;
      const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
      const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
      ring.push([lo2 * 180 / Math.PI, la2 * 180 / Math.PI]);
    }
    return ring;
  }

  // People inside a circle. GPW density is people per km² on about 1 km cells.
  // Sum of cell densities times one cell's area. Coasts are overstated.
  function peopleInRadius(lon, lat, km) {
    const radius = Number(km);
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || !(radius > 0)) return Promise.resolve(null);
    const geometry = {
      rings: [ringGeometry(lon, lat, radius)],
      spatialReference: { wkid: 4326 },
    };
    const url = AREA_STATS
      + "?geometry=" + encodeURIComponent(JSON.stringify(geometry))
      + "&geometryType=esriGeometryPolygon&f=json";
    return fetch(url).then((res) => {
      if (!res.ok) throw new Error("population area " + res.status);
      return res.json();
    }).then((data) => {
      const stats = data && data.statistics && data.statistics[0];
      const sum = stats && Number(stats.sum);
      if (!stats || !(stats.count > 0) || !Number.isFinite(sum) || sum < 0) return null;
      return sum * cellAreaKm2(lat);
    });
  }

  // Mean GPW density (people per km²) over any polygon ring [[lon, lat], ...], plus the
  // number of ~1 km cells it covered. Used by the Tornado Simulator for its damage path.
  function densityInPolygon(ring) {
    if (!Array.isArray(ring) || ring.length < 4) return Promise.resolve(null);
    const geometry = { rings: [ring], spatialReference: { wkid: 4326 } };
    const url = AREA_STATS
      + "?geometry=" + encodeURIComponent(JSON.stringify(geometry))
      + "&geometryType=esriGeometryPolygon&f=json";
    return fetch(url).then((res) => {
      if (!res.ok) throw new Error("population area " + res.status);
      return res.json();
    }).then((data) => {
      const stats = data && data.statistics && data.statistics[0];
      if (!stats || !(stats.count > 0)) return { mean: 0, count: 0, sum: 0, people: 0 };
      const mean = Number(stats.mean);
      const sum = Number(stats.sum);
      const lat = ring.reduce((acc, pt) => acc + pt[1], 0) / ring.length;
      // Same arithmetic as peopleInRadius: the sum of cell densities times one cell's area.
      // (sum = mean x count, so people / (count x cell area) is the mean density.)
      return {
        mean: Number.isFinite(mean) && mean > 0 ? mean : 0,
        count: Number(stats.count) || 0,
        sum: Number.isFinite(sum) && sum > 0 ? sum : 0,
        people: Number.isFinite(sum) && sum > 0 ? sum * cellAreaKm2(lat) : 0,
      };
    });
  }

  function groundPoint(position) {
    const viewer = ctx && ctx.viewer();
    const Cesium = root.Cesium;
    if (!viewer || !Cesium || !position || !viewer.camera || !viewer.scene || !viewer.scene.globe) return null;
    const ray = viewer.camera.getPickRay(position);
    if (!ray) return null;
    const cartesian = viewer.scene.globe.pick(ray, viewer.scene);
    if (!cartesian) return null;
    const carto = Cesium.Cartographic.fromCartesian(cartesian);
    if (!carto) return null;
    return {
      lon: Cesium.Math.toDegrees(carto.longitude),
      lat: Cesium.Math.toDegrees(carto.latitude),
    };
  }

  function identifyUrl(lon, lat) {
    const geometry = JSON.stringify({
      x: lon,
      y: lat,
      spatialReference: { wkid: 4326 },
    });
    const params = new URLSearchParams({
      geometry: geometry,
      geometryType: "esriGeometryPoint",
      returnGeometry: "false",
      f: "json",
    });
    return IDENTIFY + "?" + params.toString();
  }

  function handleClick(position) {
    if (!st.on) return false;
    const point = groundPoint(position);
    if (!point) return false;
    const seq = ++clickSeq;
    clickAt = position;
    if (ctx && ctx.closePopups) ctx.closePopups();
    showCard(cardHtml("Looking up this square…"));
    fetch(identifyUrl(point.lon, point.lat))
      .then((response) => {
        if (!response.ok) throw new Error("lookup failed");
        return response.json();
      })
      .then((data) => {
        if (seq !== clickSeq || !st.on) return;
        const raw = data && data.value;
        const missing = raw == null || String(raw).toLowerCase() === "nodata" || (data && data.error);
        const n = missing ? NaN : Number(raw);
        if (!Number.isFinite(n)) {
          showCard(cardHtml("No population estimate for this square.<br>2015 · about 1 km · CIESIN GPWv4"));
          return;
        }
        const count = peopleInSquare(n, point.lat);
        showCard(cardHtml(`<b>${esc(formatPeople(count))} people</b><br>in this about 1 km square<br>${esc(formatPeople(n))} per square kilometer · 2015<br>CIESIN GPWv4`));
      })
      .catch(() => {
        if (seq !== clickSeq || !st.on) return;
        showCard(cardHtml("The population number for this square did not load."));
      });
    return true;
  }

  function renderNote() {
    const note = document.querySelector(`[data-worldpop-note="${KEY}"]`);
    if (!note) return;
    note.hidden = !st.on;
    if (!st.on) {
      note.textContent = "";
      return;
    }
    if (st.error) note.textContent = st.error;
    else if (!st.ready) note.textContent = "Loading world population density…";
    else note.textContent = "2015 population for the whole Earth, about 1 km. Brighter color is more crowded. Click the map for the people in that square. Source: CIESIN GPWv4.";
  }

  function paint() {
    const viewer = ctx && ctx.viewer();
    if (imagery) imagery.show = st.on && st.ready;
    if (viewer && viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    renderNote();
  }

  async function ensureLoaded() {
    if (imagery) return imagery;
    if (loading) return loading;
    const viewer = ctx && ctx.viewer();
    const Cesium = root.Cesium;
    const Provider = Cesium && Cesium.ArcGisMapServerImageryProvider;
    if (!viewer || !Provider) {
      st.error = "World population density could not be added.";
      renderNote();
      return null;
    }
    loading = (async () => {
      let provider;
      if (typeof Provider.fromUrl === "function") {
        provider = await Provider.fromUrl(URL, { enablePickFeatures: false });
      } else {
        provider = new Provider({ url: URL, enablePickFeatures: false });
        if (provider.readyPromise) await provider.readyPromise;
      }
      const layer = viewer.imageryLayers.addImageryProvider(provider);
      layer.alpha = 0.65;
      imagery = layer;
      st.ready = true;
      st.error = "";
      if (ctx.setCount) ctx.setCount(KEY, "2015");
      paint();
      return layer;
    })().catch((error) => {
      loading = null;
      st.ready = false;
      st.error = "World population density did not load.";
      if (ctx && ctx.setCount) ctx.setCount(KEY, "ERR");
      renderNote();
      if (ctx && ctx.statusLive) ctx.statusLive(error && error.message ? error.message : "World population density did not load.");
      return null;
    });
    return loading;
  }

  function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    if (!st.on) {
      clickSeq += 1;
      hideCard();
      if (ctx && ctx.setCount) ctx.setCount(KEY, "—");
    }
    paint();
    if (st.on) ensureLoaded();
  }

  function statusParts() {
    if (!st.on || !st.ready) return [];
    return [LABEL];
  }

  function init(options) {
    ctx = options;
    renderNote();
  }

  root.GsaWorldPop = { KEYS: [KEY], init, setActive, handleClick, peopleInRadius, densityInPolygon, peopleInPolygon: densityInPolygon, statusParts, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
