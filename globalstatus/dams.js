/* Global Status · FLOODS & WATER > GLOBAL MAJOR DAMS (saved place list).
 *
 * Named dams from OpenStreetMap (man_made=dam). A saved list, not a live water
 * level: the pack /infra/dams.json was pulled once from Overpass while building
 * it (scripts/dams/build_dams.py). Visitors never call Overpass; this page reads
 * the one static file the first time the layer is switched on.
 *
 * Rows are [lat, lon, name, height in metres or null, river or ""]. Weirs and
 * dams with no name are not in the pack. No pin clustering. Depth test is off, so
 * cesium.js cullAircraftHorizon hides the pins the earth is covering. Cards use
 * the shared #selected box with on-screen text only: no links. This layer does
 * not start or touch the DAM BREAK simulator.
 */
(function (root) {
  const KEY = "dams";
  const KEYS = [KEY];
  const URL = "/infra/dams.json";
  const V = "20261211dm1";
  const LABEL = "GLOBAL MAJOR DAMS";
  const PIN = "#e0b567";
  const PIN_BIG = "#f2cf8a";
  const OUTLINE = "#1a1d27";

  let ctx = null;
  let pack = null;
  let loading = null;
  let lastShown = null;
  let source = null;
  const st = { on: false, ready: false, error: "", count: null };

  function hidden() { return Boolean(root.gsProbeHidden && root.gsProbeHidden(KEY)); }
  function shown() { return st.on && !hidden(); }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function rows() { return (pack && Array.isArray(pack.rows)) ? pack.rows : []; }

  // 135 -> "135 m (443 ft)"; 12.5 -> "12.5 m (41 ft)"
  function heightText(m) {
    const n = Number(m);
    if (!Number.isFinite(n) || n <= 0) return "";
    const metres = n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
    return `${metres} m (${fmt(Math.round(n * 3.28084))} ft)`;
  }

  function countText() {
    if (!shown()) return "—";
    if (st.count == null) return "…";
    return fmt(st.count);
  }

  function render() {
    const note = document.querySelector(`[data-dams-note="${KEY}"]`);
    if (note) {
      note.hidden = !shown();
      if (shown()) {
        // On-screen credit only: no links that leave globalstatus.app.
        const bits = ["Source: OpenStreetMap contributors. Named dams from a saved list, not a live water level. Weirs and unnamed dams are left out. This is not the dam break simulator."];
        if (st.ready) {
          bits.push(`${fmt(rows().length)} dams on the map`);
          if (pack && pack.built) bits.push(`List built ${esc(pack.built)}`);
        }
        if (!st.ready && !st.error) bits.push("Loading…");
        if (st.error) bits.push(`<span class="sw-err">${esc(st.error)}</span>`);
        note.innerHTML = bits.join(" · ");
      }
    }
    if (ctx && ctx.setCount) ctx.setCount(KEY, countText());
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
    const host = document.getElementById("cesium");
    if (host) host.dataset[KEY] = String(source ? source.entities.values.length : 0);
  }

  function itemFrom(row) {
    return {
      dams: true,
      layer: KEY,
      kind: "DAM",
      name: row[2],
      lat: row[0],
      lon: row[1],
      place: { name: row[2], height: row[3], river: row[4] || "" },
    };
  }

  function place() {
    const Cesium = root.Cesium;
    if (!source || !Cesium) return;
    source.entities.removeAll();
    source.show = shown();
    const base = Cesium.Color.fromCssColorString(PIN);
    const big = Cesium.Color.fromCssColorString(PIN_BIG);
    const outline = Cesium.Color.fromCssColorString(OUTLINE);
    let total = 0;
    for (const row of rows()) {
      if (typeof row[0] !== "number" || typeof row[1] !== "number") continue;
      const tall = Number(row[3]) >= 100;
      const entity = source.entities.add({
        name: row[2],
        position: Cesium.Cartesian3.fromDegrees(row[1], row[0], 0),
        // Depth test is off so pins show at globe distance; cesium.js
        // cullAircraftHorizon hides the ones the earth is covering.
        point: {
          pixelSize: tall ? 8 : 6,
          color: tall ? big : base,
          outlineColor: outline,
          outlineWidth: 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      const item = itemFrom(row);
      entity._live = item;
      entity._dams = item;
      total += 1;
    }
    st.count = total;
  }

  function applyPack(body) {
    pack = body && typeof body === "object" ? body : {};
    st.ready = true;
    st.error = rows().length ? "" : "The dam list is empty.";
    place();
    render();
  }

  async function load() {
    const response = await fetch(`${URL}?v=${V}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch (err) { throw new Error("the server sent a page instead of data"); }
    applyPack(body);
  }

  function ensureLoaded() {
    if (pack) return Promise.resolve();
    if (!loading) {
      loading = load()
        .catch((error) => {
          if (st.on) {
            st.error = `${LABEL}: ${error && error.message ? error.message : String(error)}. Switch it off and on to try again.`;
            st.ready = false;
            render();
          }
        })
        .finally(() => { loading = null; });
    }
    return loading;
  }

  // The shared card: name, then height and river when the map has them.
  function popupHtml(item, opts) {
    if (!(opts && opts.list)) lastShown = item;
    const p = item.place || {};
    let html = "";
    const h = heightText(p.height);
    if (h) html += `<br>Height: ${esc(h)}`;
    if (p.river) html += `<br>River: ${esc(p.river)}`;
    html += "<br>Source: OpenStreetMap contributors";
    return html;
  }

  function hidePopup() {
    if (!lastShown) return;
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    lastShown = null;
  }

  function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    if (source) source.show = shown();
    if (!st.on) hidePopup();
    if (st.on && !st.ready) {
      st.error = "";
      render();
      ensureLoaded().then(() => render());
    } else if (st.on && source && !source.entities.values.length) {
      place();
    }
    render();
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
    }
    render();
  }

  root.GsaDams = { KEYS, init, setActive, sourceFor, popupHtml, statusParts, heightText, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
