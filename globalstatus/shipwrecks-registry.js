/* Global Status · SHIPWRECKS layer registry entry.
 * Adds the layer to window.GSX_REGISTRY (bundled) and to the CMS registry when that one is cached
 * and does not have it yet, so the layer is present whichever catalogue wins. The Drupal CMS row
 * (gs_layer "shipwrecks") is the source of truth when it exists; this is the fallback. Loaded before
 * extra-layers.js. Plain data only.
 */
(function (root) {
  var L = {
    key: "shipwrecks",
    name: "Shipwrecks",
    group: "earth-oceans",
    sub: "Maritime Hazards",
    kind: "shipwrecks",
    color: "#e0a458",
    desc: "Charted and recorded shipwrecks: US waters from NOAA charts and the retired AWOIS database, plus Wikidata wrecks worldwide. Grouped when zoomed out; year sunk is shown only where a source records it.",
    credit: "NOAA Office of Coast Survey ENC Direct (public domain); NOAA AWOIS via MarineCadastre.gov Wrecks and Obstructions (CC0); Wikidata (CC0). Not for navigation.",
    manifest: "/layers-data/shipwrecks/manifest.json",
    phase: 5
  };
  [root.GSX_REGISTRY, root.GSX_CMS_REGISTRY].forEach(function (r) {
    if (r && r.layers && !r.layers.some(function (l) { return l.key === L.key; })) r.layers.push(L);
  });
  root.GSX_SHIPWRECKS_LAYER = L;
})(window);
