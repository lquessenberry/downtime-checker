/* noglobe.app Website View: layer registry, loaded before the shared tests. */
(function () {
  "use strict";
  var handlers = {}, state = {};
  function isOn(k) { return !!state[k]; }
  function notify(k) {
    GSMobileView.set(Object.keys(state).some(function (key) { return state[key]; }));
    document.querySelectorAll('[data-layer-toggle="' + k + '"]').forEach(function (b) {
      b.setAttribute("aria-pressed", state[k] ? "true" : "false");
    });
    document.dispatchEvent(new CustomEvent("ng-layer-change", { detail: { key: k, on: !!state[k] } }));
  }
  function setLayer(k, on) {
    on = !!on;
    if (isOn(k) === on) return;
    state[k] = on;
    notify(k);
    var h = handlers[k];
    if (h) {
      try { if (on) h.on(); else h.off(); }
      catch (e) { console.error("Layer " + k, e); }
    }
    document.dispatchEvent(new CustomEvent("ng-layer-applied", { detail: { key: k, on: !!state[k] } }));
  }
  window.GsaFlatLayers = {
    register: function (k, h) { handlers[k] = h; if (isOn(k)) h.on(); },
    isOn: isOn,
    turnedOff: function (k) { if (state[k]) { state[k] = false; notify(k); } },
    keys: function () { return Object.keys(handlers); }
  };
  window.GsaMap = { setLayer: setLayer, isOn: isOn };
})();
