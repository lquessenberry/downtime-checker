/* globalsims.app Website View: connect the existing simulators to the 2D map. */
(function () {
  "use strict";
  var effects = false;
  function setLayer(layer, on) {
    if (layer !== "effects") return;
    on = !!on;
    if (on === effects) {
      if (on && window.GsaEffectsRadius) window.GsaEffectsRadius.showHud();
      return;
    }
    effects = on;
    if (on && window.GsaHazardSim) window.GsaHazardSim.clearAll();
    if (window.GsaEffectsRadius) window.GsaEffectsRadius.setActive(on);
    if (window.GsaHazardSim && window.GsaHazardSim.setNukePins) window.GsaHazardSim.setNukePins(on);
    document.dispatchEvent(new CustomEvent("sims-change"));
  }
  window.GsaMap = { setLayer: setLayer, isOn: function (layer) { return layer === "effects" && effects; } };
  window.GsaInfra = { viewer: function () { return window.Sims2D ? window.Sims2D.viewer : null; } };
})();
