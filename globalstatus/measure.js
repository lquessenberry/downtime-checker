/* Measuring tape. A bottom-right icon. Tap the map to drop points.
   The line follows the ground and the label is the total distance.
   Tap the icon again, or press Escape, to clear it.
   The icon stays the same color as the other map buttons. */
(function (root) {
  "use strict";

  var viewer = null;
  var button = null;
  var on = false;
  var points = [];
  var drawn = [];
  var savedCursor = "";
  var savedDouble = null;
  var doubleHeld = false;
  var ink = "#d7e6ea";

  function formatDistance(meters) {
    if (!isFinite(meters) || meters <= 0) return "";
    var feet = meters * 3.280839895;
    if (meters < 1000) return group(Math.round(meters)) + " m · " + group(Math.round(feet)) + " ft";
    var km = meters / 1000;
    var miles = meters / 1609.344;
    return group(km < 100 ? km.toFixed(1) : Math.round(km)) + " km · " + group(miles < 100 ? miles.toFixed(1) : Math.round(miles)) + " mi";
  }

  function group(value) {
    var text = String(value);
    var parts = text.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }

  function paint() {
    if (viewer && viewer.scene && typeof viewer.scene.requestRender === "function") viewer.scene.requestRender();
  }

  function removeDrawn() {
    if (!viewer) {
      drawn = [];
      return;
    }
    for (var i = 0; i < drawn.length; i += 1) viewer.entities.remove(drawn[i]);
    drawn = [];
    paint();
  }

  function syncButton() {
    if (!button) return;
    button.setAttribute("aria-pressed", on ? "true" : "false");
    var label = on ? "Clear measurement" : "Measure distance";
    button.setAttribute("aria-label", label);
    button.title = on ? "Tap the map to measure. Tap here to clear." : "Measure distance";
  }

  function holdDoubleClick() {
    if (doubleHeld || !viewer || !viewer.screenSpaceEventHandler) return;
    var type = Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK;
    savedDouble = viewer.screenSpaceEventHandler.getInputAction(type);
    viewer.screenSpaceEventHandler.setInputAction(function () {}, type);
    doubleHeld = true;
  }

  function releaseDoubleClick() {
    if (!doubleHeld || !viewer || !viewer.screenSpaceEventHandler) return;
    var type = Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK;
    if (savedDouble) viewer.screenSpaceEventHandler.setInputAction(savedDouble, type);
    else viewer.screenSpaceEventHandler.removeInputAction(type);
    savedDouble = null;
    doubleHeld = false;
  }

  function setCursor(next) {
    if (!viewer || !viewer.scene || !viewer.scene.canvas) return;
    viewer.scene.canvas.style.cursor = next;
  }

  function begin() {
    if (root.GsaStreet && root.GsaStreet.active && root.GsaStreet.active()) root.GsaStreet.clear();
    points = [];
    removeDrawn();
    on = true;
    holdDoubleClick();
    if (viewer && viewer.scene && viewer.scene.canvas) savedCursor = viewer.scene.canvas.style.cursor || "";
    setCursor("crosshair");
    syncButton();
  }

  function clearAll() {
    points = [];
    removeDrawn();
    on = false;
    releaseDoubleClick();
    setCursor(savedCursor || "");
    savedCursor = "";
    syncButton();
  }

  function groundPoint(screen) {
    if (!viewer || !screen) return null;
    var scene = viewer.scene;
    var ray = viewer.camera.getPickRay(screen);
    var cartesian = ray && scene.globe && scene.globe.pick(ray, scene);
    if (!cartesian) cartesian = viewer.camera.pickEllipsoid(screen, scene.globe.ellipsoid);
    if (!cartesian) return null;
    return Cesium.Cartographic.fromCartesian(cartesian);
  }

  function pathMeters() {
    var total = 0;
    for (var i = 1; i < points.length; i += 1) {
      total += new Cesium.EllipsoidGeodesic(points[i - 1], points[i]).surfaceDistance;
    }
    return total;
  }

  function redraw() {
    removeDrawn();
    if (!viewer || !points.length) return;
    var positions = [];
    var i;
    for (i = 0; i < points.length; i += 1) {
      positions.push(Cesium.Cartesian3.fromRadians(points[i].longitude, points[i].latitude, 0));
    }
    var color = Cesium.Color.fromCssColorString(ink);
    var dark = Cesium.Color.fromCssColorString("#080e14");
    for (i = 0; i < positions.length; i += 1) {
      drawn.push(viewer.entities.add({
        position: positions[i],
        point: {
          pixelSize: 8,
          color: color,
          outlineColor: dark,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }));
    }
    if (positions.length > 1) {
      drawn.push(viewer.entities.add({
        polyline: {
          positions: positions,
          width: 2,
          material: color,
          arcType: Cesium.ArcType.GEODESIC,
          clampToGround: true,
        },
      }));
      var text = formatDistance(pathMeters());
      if (text) {
        drawn.push(viewer.entities.add({
          position: positions[positions.length - 1],
          label: {
            text: text,
            font: '600 13px "IBM Plex Mono", ui-monospace, monospace',
            fillColor: color,
            outlineColor: dark,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            showBackground: true,
            backgroundColor: dark.withAlpha(0.92),
            backgroundPadding: new Cesium.Cartesian2(8, 5),
            pixelOffset: new Cesium.Cartesian2(0, -18),
            horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        }));
      }
    }
    paint();
  }

  function addPoint(screen) {
    if (!on || !viewer) return false;
    var carto = groundPoint(screen);
    if (!carto) return true;
    if (points.length) {
      var gap = new Cesium.EllipsoidGeodesic(points[points.length - 1], carto).surfaceDistance;
      if (gap < 20) return true;
    }
    points.push(carto);
    redraw();
    return true;
  }

  function attach(next) {
    viewer = next;
    button = typeof document !== "undefined" ? document.getElementById("measure-tape") : null;
    if (button && !button._gsaMeasure) {
      button._gsaMeasure = true;
      button.addEventListener("click", function () {
        if (on) clearAll();
        else begin();
      });
    }
    syncButton();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", function (ev) {
      if (!on || ev.key !== "Escape") return;
      clearAll();
      ev.preventDefault();
      ev.stopPropagation();
    }, true);
  }

  root.GsaMeasure = {
    attach: attach,
    active: function () { return on; },
    addPoint: addPoint,
    format: formatDistance,
    count: function () { return points.length; },
    clear: clearAll,
  };
})(typeof window !== "undefined" ? window : globalThis);
