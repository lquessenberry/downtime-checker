/* Global Bible History only: links between the Website View and the 3D globe. */
(function () {
  "use strict";
  var q = new URLSearchParams(location.search);
  var requested = q.get("layer") || "";
  var lat = q.has("lat") && q.get("lat") !== "" ? Number(q.get("lat")) : NaN;
  var lon = q.has("lon") && q.get("lon") !== "" ? Number(q.get("lon")) : NaN;
  var hasPoint = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  var name = q.get("name") || "";
  var viewer = null, active = requested, catalog = null, started = Date.now();
  var userMoved = false;

  if (window.GsaMapLink && window.GsaMapLink.arm) {
    var arm = window.GsaMapLink.arm;
    window.GsaMapLink.arm = function (v) {
      viewer = v || viewer;
      return arm.apply(this, arguments);
    };
  }

  function extra() { return window.GsaExtraLayers; }
  function isOn(id) {
    var x = extra();
    try { if (x && x.isOn(id)) return true; } catch (e) {}
    var b = toggle(id);
    return Boolean(b && b.getAttribute("aria-pressed") === "true");
  }
  function toggle(id) {
    if (!id) return null;
    var all = document.querySelectorAll("[data-xl-toggle]");
    for (var i = 0; i < all.length; i++) if (all[i].getAttribute("data-xl-toggle") === id) return all[i];
    return null;
  }
  function returnUrl() {
    var id = active && isOn(active) ? active : "";
    if (!id && catalog) {
      var ids = Object.keys(catalog.layers);
      for (var i = 0; i < ids.length; i++) if (isOn(ids[i])) { id = ids[i]; break; }
    }
    return "/app/" + (id ? "#layer=" + encodeURIComponent(id) : "");
  }
  function updateReturn() {
    var a = document.getElementById("gbh-website-view");
    if (a) a.href = returnUrl();
  }
  function addButton() {
    var header = document.querySelector("header.hud-top");
    if (!header || document.getElementById("gbh-website-view")) return;
    var a = document.createElement("a");
    a.id = "gbh-website-view";
    a.href = "/app/";
    a.setAttribute("aria-label", "Switch to Website View");
    a.innerHTML = '<span aria-hidden="true">📖</span> <span>Website View</span>';
    var brand = header.querySelector(".brand");
    if (brand && brand.nextSibling) header.insertBefore(a, brand.nextSibling);
    else header.appendChild(a);
    a.addEventListener("click", updateReturn);
    a.addEventListener("pointerdown", updateReturn);
    a.addEventListener("focus", updateReturn);
    a.addEventListener("contextmenu", updateReturn);
    updateReturn();
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("[data-xl-toggle],[data-welcome-xl]");
    if (t) {
      var id = t.getAttribute("data-welcome-xl") || t.getAttribute("data-xl-toggle");
      setTimeout(function () {
        if (isOn(id)) active = id;
        else if (active === id) active = "";
        updateReturn();
      }, 0);
    }
    if (ev.isTrusted && ev.target.closest && ev.target.closest("#cesium")) userMoved = true;
  }, true);
  document.addEventListener("pointerdown", function (ev) {
    if (ev.isTrusted && ev.target.closest && ev.target.closest("#cesium")) userMoved = true;
  }, true);
  document.addEventListener("wheel", function (ev) {
    if (ev.isTrusted && ev.target.closest && ev.target.closest("#cesium")) userMoved = true;
  }, {capture:true, passive:true});

  function fly() {
    if (!viewer || !window.Cesium || !hasPoint || userMoved) return;
    var C = window.Cesium, w = window.GsaWelcome;
    try {
      if (w && w.releaseCamera) w.releaseCamera();
      if (w && w.stopSpin) w.stopSpin();
    } catch (e) {}
    viewer.camera.cancelFlight();
    viewer.camera.flyTo({
      destination: C.Cartesian3.fromDegrees(lon, lat, 650000),
      orientation: {heading:0, pitch:C.Math.toRadians(-90), roll:0},
      duration:1.8
    });
  }
  function marker() {
    if (!viewer || !window.Cesium || !hasPoint) return;
    var C = window.Cesium;
    viewer.entities.add({
      id:"gbh-reader-selected-location",
      name:name || "Selected location",
      position:C.Cartesian3.fromDegrees(lon, lat, 0),
      point:{pixelSize:14, color:C.Color.fromCssColorString("#f3d58a"), outlineColor:C.Color.fromCssColorString("#07101f"), outlineWidth:3,
        heightReference:C.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance:Number.POSITIVE_INFINITY},
      label:{text:name || "Selected location", font:"bold 15px sans-serif", fillColor:C.Color.WHITE,
        outlineColor:C.Color.fromCssColorString("#07101f"), outlineWidth:3, style:C.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin:C.VerticalOrigin.BOTTOM, pixelOffset:new C.Cartesian2(0,-14),
        heightReference:C.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance:Number.POSITIVE_INFINITY}
    });
  }

  function launch() {
    if (!requested && !hasPoint) return;
    var x = extra();
    var b = toggle(requested);
    var ready = viewer && window.Cesium && x && (!requested || b || (x.registry && x.registry.layers.some(function(l){return l.key===requested;})));
    if (!ready) {
      if (Date.now()-started < 60000) setTimeout(launch, 200);
      return;
    }
    try {
      var w = window.GsaWelcome;
      if (w && w.isOpen && w.isOpen()) w.close();
    } catch (e) {}
    if (requested) {
      if (!isOn(requested)) {
        if (b) b.click();
        if (!isOn(requested) && x.setActive) x.setActive(requested, true);
      }
      try { if (window.GsaWelcome && window.GsaWelcome.syncSwitches) window.GsaWelcome.syncSwitches(); } catch(e) {}
    }
    var activated = Date.now();
    function afterLoad() {
      var s = x.state && x.state[requested];
      if (requested && s && s.loading && Date.now()-activated < 15000) {
        setTimeout(afterLoad, 200);
        return;
      }
      setTimeout(function () {
        if (hasPoint) {
          marker();
          fly();
          // Some study layers frame their whole route shortly after loading.
          // Restore the requested pin once, unless the visitor has moved the map.
          setTimeout(function () {
            if (userMoved || !viewer) return;
            var C = window.Cesium;
            var target = C.Cartesian3.fromDegrees(lon, lat, 0);
            var ray = viewer.camera.getPickRay(new C.Cartesian2(viewer.canvas.clientWidth/2, viewer.canvas.clientHeight/2));
            var center = ray && viewer.camera.pickEllipsoid(new C.Cartesian2(viewer.canvas.clientWidth/2, viewer.canvas.clientHeight/2));
            if (!center || C.Cartesian3.distance(center,target) > 150000) fly();
          }, 2600);
        } else if (requested && x.frame) {
          // Clicking the layer normally frames it. Frame generic pin layers as a fallback.
          try {
            var c = viewer.camera.positionCartographic;
            if (c && c.height > 12000000) x.frame(requested);
          } catch(e) {}
        }
        document.body.dataset.gbhDeepLink = "ready";
        updateReturn();
      }, 700);
    }
    afterLoad();
  }

  function start() {
    addButton();
    var script = document.getElementById("gbh-globe-bridge");
    var v = script ? script.dataset.version : "";
    fetch("/bible-reader/data/catalog.json?v=" + encodeURIComponent(v || "")).then(function(r){return r.json();}).then(function(d){catalog=d;updateReturn();}).catch(function(){});
    setInterval(updateReturn, 1000);
    if (document.readyState === "complete") setTimeout(launch, 300);
    else window.addEventListener("load", function(){setTimeout(launch,300);}, {once:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
