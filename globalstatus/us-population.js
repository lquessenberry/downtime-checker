/* Global Status · POPULATION > UNITED STATES POPULATION
 *
 * Live Esri state shapes. Loaded in the browser only. Nothing is saved on the server.
 * Fifty states, colored by people per square mile. The District of Columbia is left out.
 * A click uses the shared #selected card (close ×, scrolls). The card is plain text.
 */
(function (root) {
  const KEY = "uspop";
  const KEYS = [KEY];
  const LABEL = "UNITED STATES POPULATION";
  const URL = "https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis/rest/services/USA_States_Generalized_Boundaries/FeatureServer/0/query?where=1%3D1&outFields=STATE_NAME,STATE_ABBR,POPULATION,POP_SQMI&f=geojson";

  let ctx = null;
  let source = null;
  let loading = null;
  const st = { on: false, ready: false, error: "", count: null };

  function shown() {
    return st.on && !(root.gsProbeHidden && root.gsProbeHidden(KEY));
  }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  function prop(entity, name) {
    const bag = entity.properties;
    const value = bag && bag[name];
    if (value == null) return null;
    if (typeof value.getValue === "function") {
      try { return value.getValue(root.Cesium.JulianDate.now()); } catch (err) { return value.getValue(); }
    }
    return value;
  }
  function densityColor(density) {
    const Cesium = root.Cesium;
    const base = density > 500 ? Cesium.Color.DARKRED
      : density > 200 ? Cesium.Color.ORANGERED
      : density > 100 ? Cesium.Color.ORANGE
      : density > 50 ? Cesium.Color.GOLD
      : Cesium.Color.LIGHTYELLOW;
    return base.withAlpha(0.6);
  }
  function ringPositions(entity) {
    const Cesium = root.Cesium;
    const poly = entity.polygon;
    if (!poly || !poly.hierarchy) return null;
    const hierarchy = poly.hierarchy.getValue(Cesium.JulianDate.now());
    const positions = hierarchy && hierarchy.positions;
    return positions && positions.length ? positions : null;
  }
  function centroid(positions) {
    const Cesium = root.Cesium;
    let lon = 0;
    let lat = 0;
    for (let i = 0; i < positions.length; i += 1) {
      const carto = Cesium.Cartographic.fromCartesian(positions[i]);
      lon += Cesium.Math.toDegrees(carto.longitude);
      lat += Cesium.Math.toDegrees(carto.latitude);
    }
    return { lon: lon / positions.length, lat: lat / positions.length };
  }
  function people(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "Not reported";
    return Math.round(n).toLocaleString("en-US");
  }
  function densityText(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "Not reported";
    return n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " people per square mile";
  }

  function renderNote() {
    const note = document.querySelector(`[data-uspop-note="${KEY}"]`);
    if (!note) return;
    note.hidden = !shown();
    if (!shown()) {
      note.textContent = "";
      return;
    }
    if (st.error) note.textContent = st.error;
    else if (!st.ready) note.textContent = "Loading state population…";
    else note.textContent = "50 states, colored by people per square mile. Light yellow is lower. Dark red is higher. Source: Esri.";
  }

  function style(ds) {
    const Cesium = root.Cesium;
    const entities = ds.entities.values.slice();
    const states = new Set();
    for (const entity of entities) {
      const abbr = String(prop(entity, "STATE_ABBR") || "").toUpperCase();
      if (abbr === "DC") {
        ds.entities.remove(entity);
        continue;
      }
      const name = String(prop(entity, "STATE_NAME") || abbr || "State");
      const population = prop(entity, "POPULATION");
      const density = Number(prop(entity, "POP_SQMI"));
      const positions = ringPositions(entity);
      const center = positions ? centroid(positions) : { lon: 0, lat: 0 };
      if (entity.polygon) {
        entity.polygon.material = densityColor(Number.isFinite(density) ? density : 0);
        entity.polygon.outline = true;
        entity.polygon.outlineColor = Cesium.Color.WHITE;
        entity.polygon.outlineWidth = 1.5;
        // Flat on the ellipsoid, same as the other state shapes. Ground-clamped
        // polygons are not hit by a tap when the phone globe is drawn at half resolution.
        entity.polygon.perPositionHeight = false;
        entity.polygon.height = 0;
      }
      if (positions) {
        entity.polyline = new Cesium.PolylineGraphics({
          positions: positions.concat([positions[0]]),
          width: 1.2,
          material: Cesium.Color.WHITE.withAlpha(0.85),
          clampToGround: true,
        });
        entity.position = new Cesium.ConstantPositionProperty(Cesium.Cartesian3.fromDegrees(center.lon, center.lat, 0));
      }
      entity._live = {
        uspop: true,
        layer: KEY,
        kind: LABEL,
        name,
        lat: center.lat,
        lon: center.lon,
        population,
        density,
      };
      if (abbr) states.add(abbr);
    }
    st.count = states.size;
    st.ready = true;
    st.error = "";
    if (ctx && ctx.setCount) ctx.setCount(KEY, String(states.size));
  }

  function ensureLoaded() {
    const v = viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium) return Promise.resolve();
    if (st.ready && source) {
      source.show = shown();
      return Promise.resolve();
    }
    if (!loading) {
      loading = Cesium.GeoJsonDataSource.load(URL, {
        stroke: Cesium.Color.WHITE,
        strokeWidth: 1,
        fill: Cesium.Color.LIGHTYELLOW.withAlpha(0.35),
      }).then((ds) => {
        source = ds;
        source.show = shown();
        v.dataSources.add(source);
        style(source);
        renderNote();
      }).catch((error) => {
        st.error = "United States population is temporarily unavailable. Switch it off and on to try again.";
        st.ready = false;
        if (ctx && ctx.setCount) ctx.setCount(KEY, "ERR");
        renderNote();
        if (ctx && ctx.statusLive) ctx.statusLive();
        throw error;
      }).finally(() => { loading = null; });
    }
    return loading;
  }

  function hideCard() {
    const box = document.getElementById("selected");
    if (box && document.querySelector("#selected-body [data-uspop-card]")) box.hidden = true;
    const v = viewer();
    const selected = v && v.selectedEntity;
    if (selected && selected._live && selected._live.layer === KEY) v.selectedEntity = undefined;
  }

  function popupHtml(item) {
    return `<span data-uspop-card></span><br><b>Population</b> ${esc(people(item.population))}<br><b>Density</b> ${esc(densityText(item.density))}`;
  }

  function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    if (source) source.show = shown();
    if (!st.on) hideCard();
    renderNote();
    if (st.on) ensureLoaded().catch(() => {});
    else if (ctx && ctx.setCount) ctx.setCount(KEY, "—");
  }

  function sourceFor(key) { return key === KEY ? source : null; }

  function statusParts() {
    if (!shown() || !st.ready) return [];
    return [`${LABEL} ${st.count == null ? "" : st.count}`.trim()];
  }

  function init(options) {
    ctx = options;
    renderNote();
  }

  root.GsaUsPop = { KEYS, init, setActive, sourceFor, popupHtml, statusParts, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
