/* Global Status · GLOBAL POPULATION > WORLD
   GPWv4 2015 population density, about 1 km, tiled ArcGIS map.
   The picture loads only after the layer is turned on. */
(function (root) {
  "use strict";

  const KEY = "worldpop";
  const LABEL = "WORLD";
  const URL = "https://tiles.arcgis.com/tiles/nzS0F0zdNLvs7nc8/arcgis/rest/services/GPW_PopulationDensity2015_1km/MapServer";

  let ctx = null;
  let imagery = null;
  let loading = null;
  const st = { on: false, ready: false, error: "" };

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
    else note.textContent = "2015 population density for the whole Earth, about 1 km. Brighter color is more crowded. Source: CIESIN GPWv4.";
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
    if (!st.on && ctx && ctx.setCount) ctx.setCount(KEY, "—");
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

  root.GsaWorldPop = { KEYS: [KEY], init, setActive, statusParts, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
