/*
 * Switchable MapProjection for one CesiumJS 1.128 Viewer.
 *
 * Pass the object FlatEarth.installProjection(Cesium) returns as the Viewer
 * constructor's mapProjection. Cesium 1.128 copies that reference once and
 * ignores a later write to viewer.scene.mapProjection.
 *
 * The same object serves 3D, Columbus View (2.5D), and 2D. Its mode flag
 * selects the stock geographic projection (plate carrée, the Viewer default)
 * or the polar azimuthal equidistant disc. Only "flat" uses the disc.
 * 3D, 2.5D, and 2D keep Cesium's geographic project and unproject, so the
 * main thread matches the 1.128 geometry workers. Those workers keep a
 * projection only when `instanceof GeographicProjection` is true and
 * otherwise assume Web Mercator. This class extends GeographicProjection
 * for that test. It does not modify the vendor tree.
 *
 * Flat project and unproject are the ESRI:102016 formulas, not proj4.
 * The class shape follows Cesium PR 13471 (Apache-2.0) CustomProjection,
 * Proj4Projection, SerializedMapProjection, and deserializeMapProjection,
 * and the constructor shape of flat-cesium AzimuthalEquidistantProjection
 * at commit cbed6b3 (Apache-2.0). The disc radius is WGS84's R, 6378137 m,
 * not that demo's 20000000/π scale.
 *
 *   +proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs +type=crs
 *
 *   c = π/2 - lat
 *   x = R * c * sin(lon)
 *   y = -R * c * cos(lon)
 *   z = height
 *
 *   c = min(π, sqrt(x*x + y*y) / R)
 *   lat = π/2 - c
 *   lon = atan2(x, -y)
 *
 * Longitude 0 is -Y. Cesium's 2D camera already treats +Y as screen-up, so
 * the prime meridian points down without a heading change.
 *
 * Flat mode adds a radial camera and picking guard on that same object.
 * Cesium 1.128 stores camera._maxCoord once, from project(π, π/2). At
 * construction this projection is still geographic, so the square is ±πR
 * by ±πR/2, and the default INFINITE_SCROLL map wraps X. PR 13471 widens
 * that square for a non-cylindrical projection and uses MapMode2D.ROTATE.
 * That patch is Step 5 and is not applied to the vendor tree. While the
 * mode is flat, this file sets the same square, then keeps the camera
 * center inside x² + y² <= (πR)² for pan, zoom, and touch-pinch.
 * pickEllipsoid rejects a click past the 90°S rim. The rim itself still hits.
 *
 * frameDisc looks straight down at the North Pole with up along +Y, so
 * longitude 0 stays on −Y. The shorter side of the viewport covers the rim
 * plus 4 percent of the rim radius. The longer side follows the canvas
 * aspect, so the whole disc fits a 16:9 screen, a laptop, and a 390×844 phone.
 *
 * screenToCartographic returns a Cartographic, or undefined when the pointer
 * is off the map. Flat mode reads the orthographic ray and inverts the
 * azimuthal formulas. A point with x² + y² > (πR)² is not unprojected.
 * 3D, Columbus View, and 2D use the camera's ellipsoid pick.
 *
 * setIceWallVisible and setGraticuleVisible are optional hairlines on that
 * disc. Both default off. The ice wall is a screen-space polyline on
 * x² + y² = (πR)². The graticule is the 30° meridians and the parallels
 * 60°N, 30°N, 0°, 30°S, and 60°S, with IBM Plex Mono degree labels.
 * Longitude 0 is the downward ray. The stored flags survive 3D, 2.5D, and
 * 2D, and the strokes are shown again only while the mode is flat. A click
 * on either stroke is not a pick.
 */
(function (root) {
  "use strict";

  var PROJ =
    "+proj=aeqd +lat_0=90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs +type=crs";

  // WGS84 semi-major axis. The disc scale and the 90°S rim both use this R.
  var R = 6378137;
  var RIM = Math.PI * R;

  // South-cap outer ring, the ice wall, and every parallel. 128 steps, both
  // ends included, so the first and last vertex are the upward ray.
  var RING_SEGMENTS = 128;

  // PolylineCollection recovers longitude with cartesianToCartographic.
  // Latitude -π/2 is one ECEF point, so a sample exactly on 90°S loses its
  // longitude. This lift keeps the longitude. The overlay project snaps that
  // band back onto the rim.
  var RIM_SAMPLE_LIFT = 1e-6;
  var RIM_SNAP = 1e-5;

  // Longitude labels sit just inside the ice wall.
  var LABEL_RIM_SCALE = 0.96;

  // The projected rim can land about 1e-8 m outside (πR)². A micron still
  // counts as the rim. A real miss is kilometers past it.
  function outsideDisc(x, y) {
    var r2 = x * x + y * y;
    if (r2 <= RIM * RIM) {
      return false;
    }
    // A non-finite radius is off the map. A rim point a micron outside is not.
    if (Math.sqrt(r2) <= RIM + 1e-6) {
      return false;
    }
    return true;
  }

  // Cesium PR 13471 MapProjectionType. Values are the wire numbers workers use.
  var MapProjectionType = Object.freeze({
    GEOGRAPHIC: 0,
    WEBMERCATOR: 1,
    PROJ4: 2,
    CUSTOM: 3,
    MATRIX4: 4,
  });

  // Live setSceneMode durations. 2.5D is instant because an animated Columbus
  // morph flies the camera to the origin. Flat uses an instant 2D morph for
  // the same reason, then moves the camera from plate carrée to the disc.
  var MORPH_3D_SECONDS = 0.5;
  var MORPH_2D_SECONDS = 0.5;
  var MORPH_COLUMBUS_SECONDS = 0;
  var MORPH_FLAT_SECONDS = 0;

  var AEQD_PROJECT_SOURCE =
    "function(cartographic,result){" +
    "var R=6378137;" +
    "var c=Math.PI/2-cartographic.latitude;" +
    "var x=R*c*Math.sin(cartographic.longitude);" +
    "var y=-R*c*Math.cos(cartographic.longitude);" +
    "var z=cartographic.height;" +
    "if(result===void 0||result===null){return {x:x,y:y,z:z};}" +
    "result.x=x;result.y=y;result.z=z;return result;}";

  var AEQD_UNPROJECT_SOURCE =
    "function(cartesian,result){" +
    "var R=6378137;" +
    "var x=cartesian.x;var y=cartesian.y;" +
    "var rho=Math.sqrt(x*x+y*y);" +
    "var c=rho/R;if(c>Math.PI){c=Math.PI;}" +
    "var latitude=Math.PI/2-c;" +
    "var ny=-y;if(ny===0){ny=0;}" +
    "var longitude=rho===0?0:Math.atan2(x,ny);" +
    "var height=cartesian.z;" +
    "if(result===void 0||result===null){return {longitude:longitude,latitude:latitude,height:height};}" +
    "result.longitude=longitude;result.latitude=latitude;result.height=height;return result;}";

  var cesiumRef = null;
  var Projection = null;
  var singleton = null;

  function defined(value) {
    return value !== undefined && value !== null;
  }

  function developerError(Cesium, message) {
    if (defined(Cesium) && defined(Cesium.DeveloperError)) {
      return new Cesium.DeveloperError(message);
    }
    return new Error(message);
  }

  function createSerialized(type, json) {
    return {
      mapProjectionType: type,
      json: json,
    };
  }

  function compileFunction(source) {
    // Same reconstruction CustomProjection.deserialize uses. The source is
    // produced by this file and has no free variables.
    return new Function("return " + source)();
  }

  function packEllipsoid(Cesium, ellipsoid) {
    return Cesium.Ellipsoid.pack(ellipsoid, []);
  }

  function unpackEllipsoid(Cesium, packed) {
    if (!defined(packed)) {
      return Cesium.Ellipsoid.default || Cesium.Ellipsoid.WGS84;
    }
    return Cesium.Ellipsoid.unpack(packed);
  }

  function geographicProjectSource(radius) {
    return (
      "function(cartographic,result){" +
      "var a=" + radius + ";" +
      "var x=cartographic.longitude*a;" +
      "var y=cartographic.latitude*a;" +
      "var z=cartographic.height;" +
      "if(result===void 0||result===null){return {x:x,y:y,z:z};}" +
      "result.x=x;result.y=y;result.z=z;return result;}"
    );
  }

  function geographicUnprojectSource(radius) {
    return (
      "function(cartesian,result){" +
      "var a=" + radius + ";" +
      "var longitude=cartesian.x/a;" +
      "var latitude=cartesian.y/a;" +
      "var height=cartesian.z;" +
      "if(result===void 0||result===null){return {longitude:longitude,latitude:latitude,height:height};}" +
      "result.longitude=longitude;result.latitude=latitude;result.height=height;return result;}"
    );
  }

  function projectAeqd(Cesium, cartographic, result) {
    var c = Math.PI / 2 - cartographic.latitude;
    var x = R * c * Math.sin(cartographic.longitude);
    var y = -R * c * Math.cos(cartographic.longitude);
    var z = cartographic.height;
    if (!defined(result)) {
      return new Cesium.Cartesian3(x, y, z);
    }
    result.x = x;
    result.y = y;
    result.z = z;
    return result;
  }

  function unprojectAeqd(Cesium, cartesian, result) {
    var x = cartesian.x;
    var y = cartesian.y;
    var rho = Math.sqrt(x * x + y * y);
    var c = rho / R;
    if (c > Math.PI) {
      c = Math.PI;
    }
    var latitude = Math.PI / 2 - c;
    // rho === 0 is the North Pole. Longitude is undefined there; the value is 0.
    // Math.atan2(x, -0) is ±π because -0 is signed. The real atan2(x, 0) is ±π/2,
    // which is 90°E and 90°W. Coerce that zero before the call.
    var ny = -y;
    if (ny === 0) {
      ny = 0;
    }
    var longitude = rho === 0 ? 0 : Math.atan2(x, ny);
    var height = cartesian.z;
    if (!defined(result)) {
      return new Cesium.Cartographic(longitude, latitude, height);
    }
    result.longitude = longitude;
    result.latitude = latitude;
    result.height = height;
    return result;
  }

  function createProjectionClass(Cesium) {
    var Geographic = Cesium.GeographicProjection;

    function FlatEarthProjection(ellipsoid) {
      Geographic.call(this, ellipsoid);
      this._flat = false;
      this._mode = "3d";
    }

    FlatEarthProjection.prototype = Object.create(Geographic.prototype);
    FlatEarthProjection.prototype.constructor = FlatEarthProjection;

    Object.defineProperties(FlatEarthProjection.prototype, {
      /**
       * False while the disc formulas are active. True for 3D, 2.5D, and 2D,
       * which stay on the geographic fast path.
       */
      isNormalCylindrical: {
        get: function () {
          return !this._flat;
        },
      },
      flat: {
        get: function () {
          return this._flat;
        },
      },
      mode: {
        get: function () {
          return this._mode;
        },
      },
      /**
       * "geographic" or "aeqd". 3D, 2.5D, and 2D are geographic.
       */
      kind: {
        get: function () {
          return this._flat ? "aeqd" : "geographic";
        },
      },
      /**
       * ESRI:102016. Stored for serialization. The math below does not call proj4.
       */
      sourceProjection: {
        get: function () {
          return PROJ;
        },
      },
      /**
       * Scale R in rho = R * (π/2 - lat). This is 6378137, not the rim.
       */
      discRadius: {
        get: function () {
          return R;
        },
      },
      /**
       * Radius of the 90°S parallel, π * R.
       */
      rimRadius: {
        get: function () {
          return RIM;
        },
      },
      isFlatEarthProjection: {
        get: function () {
          return true;
        },
      },
    });

    FlatEarthProjection.prototype.project = function (cartographic, result) {
      if (!this._flat) {
        return Geographic.prototype.project.call(this, cartographic, result);
      }
      if (!defined(cartographic)) {
        throw developerError(Cesium, "cartographic is required");
      }
      return projectAeqd(Cesium, cartographic, result);
    };

    FlatEarthProjection.prototype.unproject = function (cartesian, result) {
      if (!this._flat) {
        return Geographic.prototype.unproject.call(this, cartesian, result);
      }
      if (!defined(cartesian)) {
        throw developerError(Cesium, "cartesian is required");
      }
      return unprojectAeqd(Cesium, cartesian, result);
    };

    /**
     * Map-plane test. The rim is included. Clicks outside are off the map.
     * Accepts either (x, y) or one object with x and y.
     */
    FlatEarthProjection.prototype.insideDisc = function (x, y) {
      if (defined(x) && !defined(y) && defined(x.x)) {
        y = x.y;
        x = x.x;
      }
      return !outsideDisc(x, y);
    };

    FlatEarthProjection.prototype._setFlat = function (flat) {
      this._flat = !!flat;
    };

    FlatEarthProjection.prototype._setMode = function (mode) {
      this._mode = mode;
      this._flat = mode === "flat";
    };

    /**
     * SerializedMapProjection. Flat mode is CUSTOM with a self-contained
     * function body, which is what a PR 13471 worker can rebuild. The
     * flatEarth record lets this file rebuild the switchable object instead
     * of a frozen snapshot. Non-flat mode is GEOGRAPHIC so the cylindrical
     * fast path stays in effect.
     */
    FlatEarthProjection.prototype.serialize = function () {
      var radius = this._semimajorAxis;
      var flatEarth = {
        flat: this._flat,
        mode: this._mode,
        cylindrical: "geographic",
        radius: R,
        sourceProjection: PROJ,
      };
      var ellipsoid = packEllipsoid(Cesium, this.ellipsoid);
      if (this._flat) {
        return createSerialized(MapProjectionType.CUSTOM, {
          projectSource: AEQD_PROJECT_SOURCE,
          unprojectSource: AEQD_UNPROJECT_SOURCE,
          ellipsoid: ellipsoid,
          sourceProjection: PROJ,
          flatEarth: flatEarth,
        });
      }
      return createSerialized(MapProjectionType.GEOGRAPHIC, {
        ellipsoid: ellipsoid,
        projectSource: geographicProjectSource(radius),
        unprojectSource: geographicUnprojectSource(radius),
        sourceProjection: PROJ,
        flatEarth: flatEarth,
      });
    };

    FlatEarthProjection.deserialize = function (json) {
      var ellipsoid = unpackEllipsoid(Cesium, json && json.ellipsoid);
      var projection = new FlatEarthProjection(ellipsoid);
      var record = json && json.flatEarth;
      if (defined(record)) {
        projection._mode = record.mode || (record.flat ? "flat" : "3d");
        projection._flat = !!record.flat || projection._mode === "flat";
      }
      return projection;
    };

    return FlatEarthProjection;
  }

  function frozenCustom(Cesium, project, unproject, ellipsoid) {
    function FrozenCustomProjection() {
      this._ellipsoid = ellipsoid;
      this._project = project;
      this._unproject = unproject;
    }
    FrozenCustomProjection.prototype.project = function (cartographic, result) {
      return this._project(cartographic, result);
    };
    FrozenCustomProjection.prototype.unproject = function (cartesian, result) {
      if (!defined(cartesian)) {
        throw developerError(Cesium, "cartesian is required");
      }
      return this._unproject(cartesian, result);
    };
    Object.defineProperties(FrozenCustomProjection.prototype, {
      ellipsoid: {
        get: function () {
          return this._ellipsoid;
        },
      },
      isNormalCylindrical: {
        get: function () {
          return false;
        },
      },
      sourceProjection: {
        get: function () {
          return PROJ;
        },
      },
    });
    return new FrozenCustomProjection();
  }

  function installProjection(Cesium) {
    if (!defined(Cesium) || typeof Cesium.GeographicProjection !== "function") {
      throw developerError(
        Cesium,
        "FlatEarth.installProjection requires the CesiumJS 1.128 global.",
      );
    }
    if (!defined(Cesium.Cartesian3) || !defined(Cesium.Cartographic)) {
      throw developerError(
        Cesium,
        "FlatEarth.installProjection requires Cesium.Cartesian3 and Cesium.Cartographic.",
      );
    }
    if (cesiumRef === Cesium && defined(singleton)) {
      return singleton;
    }
    cesiumRef = Cesium;
    Projection = createProjectionClass(Cesium);
    Cesium.FlatEarthProjection = Projection;
    var ellipsoid = Cesium.Ellipsoid.default || Cesium.Ellipsoid.WGS84;
    singleton = new Projection(ellipsoid);
    api.projection = singleton;
    api.Projection = Projection;
    return singleton;
  }

  function resolveCesium() {
    if (defined(cesiumRef)) {
      return cesiumRef;
    }
    if (defined(root.Cesium)) {
      return root.Cesium;
    }
    throw new Error("FlatEarth.installProjection(Cesium) has not been called.");
  }

  function isMode(mode) {
    return mode === "3d" || mode === "2.5d" || mode === "2d" || mode === "flat";
  }

  /*
   * Pan, zoom, and pinch all end in Camera.update, which runs after
   * ScreenSpaceCameraController.update. The stock clamp is the rectangle
   * in camera._maxCoord. The hook below pulls the corners of that rectangle
   * back onto the disc. It also puts the 2D up vector back to +Y: setView
   * in ROTATE mode copies camera.heading into that vector, and the heading
   * getter is not stable for a projected position that is not on the ellipsoid.
   * PR 13471 skips that setView. Resetting the basis here is the same fix
   * without editing Camera.js. 0° longitude stays on -Y, straight down.
   */
  var discGuards = new WeakMap();

  function clampDiscCenter(position) {
    var x = position.x;
    var y = position.y;
    var r2 = x * x + y * y;
    var limit = RIM * RIM;
    if (r2 <= limit) {
      return;
    }
    var scale = RIM / Math.sqrt(r2);
    position.x = x * scale;
    position.y = y * scale;
  }

  // Global Status integration (Dec 14): the disc may be turned about the screen
  // centre. camera._gsDiscHeading (radians, 0 = 0° longitude straight down) sets the
  // in-plane up vector. camera._gsDiscTilt (radians, 0 = straight down, the default)
  // leans the orthographic view toward screen-up so the disc is seen at an angle like
  // a tabletop (the 2.5D disc). The map itself stays on the z = 0 plane; only the
  // camera basis changes, so every pin, line and tile keeps its true disc position.
  var MAX_DISC_TILT = (60 * Math.PI) / 180;
  function discTilt(camera) {
    var t = camera._gsDiscTilt;
    if (typeof t !== "number" || !isFinite(t) || t <= 0) {
      return 0;
    }
    return Math.min(t, MAX_DISC_TILT);
  }
  function lockDiscHeading(camera) {
    var h = camera._gsDiscHeading;
    h = typeof h === "number" && isFinite(h) ? h : 0;
    var s = Math.sin(h);
    var c = Math.cos(h);
    var t = discTilt(camera);
    var st = t === 0 ? 0 : Math.sin(t);
    var ct = t === 0 ? 1 : Math.cos(t);
    // Untilted: direction -Z, up (-s, c, 0). Tilted: both turn about right.
    var dx = -s * st;
    var dy = c * st;
    var dz = -ct;
    var ux = -s * ct;
    var uy = c * ct;
    var uz = st;
    var direction = camera.direction;
    var up = camera.up;
    var right = camera.right;
    if (
      direction.z === dz &&
      direction.x === dx &&
      direction.y === dy &&
      up.x === ux &&
      up.y === uy &&
      up.z === uz &&
      right.x === c &&
      right.y === s &&
      right.z === 0
    ) {
      return;
    }
    direction.x = dx;
    direction.y = dy;
    direction.z = dz;
    up.x = ux;
    up.y = uy;
    up.z = uz;
    right.x = c;
    right.y = s;
    right.z = 0;
  }

  // Map point (disc metres) where the orthographic ray from the near-plane offset
  // (h along right, v along up) meets the z = 0 map plane. Straight down this is
  // just position + h * right + v * up.
  function groundPoint(camera, h, v) {
    var p = camera.position;
    var r = camera.right;
    var u = camera.up;
    var d = camera.direction;
    var ox = p.x + r.x * h + u.x * v;
    var oy = p.y + r.y * h + u.y * v;
    var oz = p.z + r.z * h + u.z * v;
    if (!(d.z < -1e-9) || (d.x === 0 && d.y === 0)) {
      return { x: ox, y: oy };
    }
    var l = -oz / d.z;
    return { x: ox + l * d.x, y: oy + l * d.y };
  }

  // Keep the point in the middle of the screen on the disc, then rebuild the basis
  // (heading + tilt) and, when tilted, put the camera back along the view ray so the
  // whole visible map sits in front of the near plane.
  function placeDiscCamera(camera) {
    var t = discTilt(camera);
    var position = camera.position;
    if (t === 0) {
      if (camera._gsTiltWas) {
        var c0 = groundPoint(camera, 0, 0);
        position.x = c0.x;
        position.y = c0.y;
        position.z = R * 2.0;
        camera._gsTiltWas = false;
        assignMaxCoord(camera, RIM, RIM);
      }
      clampDiscCenter(position);
      lockDiscHeading(camera);
      return;
    }
    var centre = groundPoint(camera, 0, 0);
    clampDiscCenter(centre);
    lockDiscHeading(camera);
    var l = tiltDistance(camera, t);
    position.x = centre.x - camera.direction.x * l;
    position.y = centre.y - camera.direction.y * l;
    position.z = l * Math.cos(t);
    if (!camera._gsTiltWas) {
      // Camera.move clamps the camera itself to _maxCoord; tilted, the camera sits
      // off the point it looks at, so widen that square (the centre is clamped above).
      assignMaxCoord(camera, RIM * 16, RIM * 16);
      camera._gsTiltWas = true;
    }
  }

  // Distance along the view from the camera to the map point in the middle of the
  // screen: just far enough that the bottom edge of the view is still in front.
  function tiltDistance(camera, t) {
    var f = camera.frustum;
    var halfH = f && f.top !== undefined ? Math.max(Math.abs(f.top), Math.abs(f.bottom)) : RIM;
    return halfH * Math.tan(t) * 1.05 + 1000;
  }

  // Lean the disc (radians, 0..60°) about the point in the middle of the screen.
  function setDiscTilt(viewer, radians) {
    var camera = viewer.scene.camera;
    var t = typeof radians === "number" && isFinite(radians) ? Math.max(0, Math.min(MAX_DISC_TILT, radians)) : 0;
    var centre = groundPoint(camera, 0, 0);
    camera._gsDiscTilt = t;
    var position = camera.position;
    if (t === 0 && camera._gsTiltWas) {
      position.x = centre.x;
      position.y = centre.y;
      position.z = R * 2.0;
      camera._gsTiltWas = false;
      assignMaxCoord(camera, RIM, RIM);
      lockDiscHeading(camera);
    } else if (t > 0) {
      // Rebuild around the same centre.
      lockDiscHeading(camera);
      var l = tiltDistance(camera, t);
      position.x = centre.x - camera.direction.x * l;
      position.y = centre.y - camera.direction.y * l;
      position.z = l * Math.cos(t);
      if (!camera._gsTiltWas) {
        assignMaxCoord(camera, RIM * 16, RIM * 16);
        camera._gsTiltWas = true;
      }
    }
    viewer.scene.requestRender();
    return t;
  }
  function getDiscTilt(viewer) {
    return discTilt(viewer.scene.camera);
  }

  function assignMaxCoord(target, x, y) {
    target._maxCoord.x = x;
    target._maxCoord.y = y;
    target._maxCoord.z = 0;
  }

  function discMapPoint(camera, windowPosition) {
    var canvas = camera._scene && camera._scene.canvas;
    var frustum = camera.frustum;
    if (defined(frustum) && defined(frustum.offCenterFrustum)) {
      frustum = frustum.offCenterFrustum;
    }
    if (
      defined(canvas) && canvas.clientWidth > 0 && canvas.clientHeight > 0 &&
      defined(frustum) && isFinite(frustum.right) && isFinite(frustum.top)
    ) {
      // Same offsets as Camera.getPickRay (orthographic), followed to the map plane.
      var x = ((2.0 / canvas.clientWidth) * windowPosition.x - 1.0) * (frustum.right - frustum.left) * 0.5;
      var y = ((2.0 / canvas.clientHeight) * (canvas.clientHeight - windowPosition.y) - 1.0) * (frustum.top - frustum.bottom) * 0.5;
      return groundPoint(camera, x, y);
    }
    var ray = camera.getPickRay(windowPosition);
    if (!defined(ray) || !defined(ray.origin)) {
      return undefined;
    }
    // pickMap2D converts the orthographic ray origin with (y, z) -> (east, north).
    return { x: ray.origin.y, y: ray.origin.z };
  }

  function engageDiscGuard(viewer) {
    if (discGuards.has(viewer)) {
      return;
    }
    var Cesium = resolveCesium();
    var scene = viewer.scene;
    var camera = scene.camera;
    var controller = scene.screenSpaceCameraController;
    var projection = scene.mapProjection;
    var SceneMode = Cesium.SceneMode;
    var rotate = defined(Cesium.MapMode2D) ? Cesium.MapMode2D.ROTATE : 0;

    var guard = {
      cameraUpdate: camera.update,
      pickEllipsoid: camera.pickEllipsoid,
      mapMode2D: scene._mapMode2D,
      enableRotate: controller.enableRotate,
      enableTilt: controller.enableTilt,
      cameraMaxX: camera._maxCoord.x,
      cameraMaxY: camera._maxCoord.y,
      controllerMaxX: controller._maxCoord.x,
      controllerMaxY: controller._maxCoord.y,
    };

    // Square of the disc, matching approximateMaximumCoordinate for this
    // projection. Y was πR/2, which cut off the prime meridian and the date line.
    assignMaxCoord(camera, RIM, RIM);
    assignMaxCoord(controller, RIM, RIM);
    // ROTATE clamps X. INFINITE_SCROLL would wrap the right rim to the left rim.
    scene._mapMode2D = rotate;
    // 2D twist is wired to enableRotate, including the pinch tilt gesture.
    controller.enableRotate = false;
    controller.enableTilt = false;

    camera.update = function (mode) {
      var result = guard.cameraUpdate.apply(this, arguments);
      if (projection.flat && this._mode === SceneMode.SCENE2D) {
        placeDiscCamera(this);
      }
      return result;
    };

    // Tilted disc: Scene's 2D render (and every pick render) slides the camera along
    // Z to sit just before each frustum, which is only right when looking straight
    // down. While tilted, turn that write into the same move along the view ray,
    // open the depth range to the whole tilted view, and put the camera back after.
    guard.ownExecute = Object.prototype.hasOwnProperty.call(scene, "updateAndExecuteCommands");
    guard.execute = scene.updateAndExecuteCommands;
    guard.nearToFar2D = scene.nearToFarDistance2D;
    scene.updateAndExecuteCommands = function () {
      var t = discTilt(camera);
      if (!projection.flat || scene.mode !== SceneMode.SCENE2D || t === 0 || !camera._gsTiltWas) {
        if (scene.nearToFarDistance2D !== guard.nearToFar2D) {
          scene.nearToFarDistance2D = guard.nearToFar2D;
        }
        return guard.execute.apply(this, arguments);
      }
      var pos = camera.position;
      var bx = pos.x;
      var by = pos.y;
      var bz = pos.z;
      var d = camera.direction;
      var dx = d.x;
      var dy = d.y;
      var dz = d.z;
      var f = camera.frustum;
      var halfH = Math.max(Math.abs(f.top), Math.abs(f.bottom));
      var depth = (2 * halfH * Math.sin(t)) + bz / Math.cos(t) + RIM * 0.05;
      scene.nearToFarDistance2D = depth;
      f.near = 1.0;
      f.far = depth;
      var cur = bz;
      Object.defineProperty(pos, "z", {
        configurable: true,
        enumerable: true,
        get: function () {
          return cur;
        },
        set: function (v) {
          // Scene writes z = z0 - near + 1: move forward (near - 1) along the view.
          var forward = bz - v;
          pos.x = bx + dx * forward;
          pos.y = by + dy * forward;
          cur = bz + dz * forward;
        },
      });
      try {
        return guard.execute.apply(this, arguments);
      } finally {
        delete pos.z;
        pos.x = bx;
        pos.y = by;
        pos.z = bz;
      }
    };

    camera.pickEllipsoid = function (windowPosition, ellipsoid, result) {
      if (!projection.flat || this._mode !== SceneMode.SCENE2D) {
        return guard.pickEllipsoid.apply(this, arguments);
      }
      var canvas = this._scene && this._scene.canvas;
      if (
        defined(canvas) &&
        (canvas.clientWidth === 0 || canvas.clientHeight === 0)
      ) {
        return undefined;
      }
      var point = discMapPoint(this, windowPosition);
      // Outside the rim. Do not unproject: the inverse would clamp to 90°S.
      if (!defined(point) || outsideDisc(point.x, point.y)) {
        return undefined;
      }
      // Tilted, the stock 2D pick reads the ray's near-plane origin, not the map.
      var picked = discTilt(this) > 0 ? undefined : guard.pickEllipsoid.apply(this, arguments);
      // Interior misses stay misses (empty canvas, no ray). Only the outer
      // ring needs a fallback: latitude -π/2 can fall a ulp under the stock
      // `< -π/2` test, and that click is still on the disc.
      if (defined(picked) || (discTilt(this) === 0 && point.x * point.x + point.y * point.y < RIM * RIM)) {
        return picked;
      }
      var cartographic = projection.unproject({
        x: point.x,
        y: point.y,
        z: 0,
      });
      var body = defined(ellipsoid) ? ellipsoid : projection.ellipsoid;
      if (!defined(body) || typeof body.cartographicToCartesian !== "function") {
        return undefined;
      }
      return body.cartographicToCartesian(cartographic, result);
    };

    discGuards.set(viewer, guard);
    if (scene.mode === SceneMode.SCENE2D) {
      clampDiscCenter(camera.position);
      lockDiscHeading(camera);
    }
  }

  function releaseDiscGuard(viewer) {
    var guard = discGuards.get(viewer);
    if (!defined(guard)) {
      return;
    }
    var scene = viewer.scene;
    var camera = scene.camera;
    var controller = scene.screenSpaceCameraController;
    assignMaxCoord(camera, guard.cameraMaxX, guard.cameraMaxY);
    assignMaxCoord(controller, guard.controllerMaxX, guard.controllerMaxY);
    scene._mapMode2D = guard.mapMode2D;
    controller.enableRotate = guard.enableRotate;
    controller.enableTilt = guard.enableTilt;
    camera.update = guard.cameraUpdate;
    camera.pickEllipsoid = guard.pickEllipsoid;
    if (guard.ownExecute) {
      scene.updateAndExecuteCommands = guard.execute;
    } else {
      delete scene.updateAndExecuteCommands;
    }
    scene.nearToFarDistance2D = guard.nearToFar2D;
    discGuards.delete(viewer);
  }

  /**
   * The 2D and Columbus cameras store map meters in camera.position:
   * x easting, y northing, z up. In SCENE2D, z is Cesium's 2*R sentinel and
   * the visible height is the orthographic frustum, so only x and y move.
   * Unproject with the old formulas, flip the flag, project with the new ones.
   */
  function reprojectCamera(scene, projection, toFlat) {
    var Cesium = resolveCesium();
    var camera = scene.camera;
    var position = camera.position;
    var cartographic = projection.unproject(position);
    projection._setFlat(toFlat);
    var projected = projection.project(cartographic);
    position.x = projected.x;
    position.y = projected.y;
    if (scene.mode !== Cesium.SceneMode.SCENE2D) {
      position.z = projected.z;
    }
  }

  // Disc meshes, the Blue Marble texture, and in-flight tile requests belong
  // to flat. Drop them on the way out. 3D, 2.5D, and 2D still morph as before.
  // Entering flat does not allocate tiles; attach does that, and the previous
  // GPU objects are already gone.
  function releaseFlatTiles(viewer) {
    var tiles = root.FlatEarthTiles;
    if (!defined(tiles) || typeof tiles.destroy !== "function") {
      return;
    }
    try {
      tiles.destroy(viewer);
    } catch (ignore) {}
  }

  function setMode(viewer, mode) {
    var Cesium = resolveCesium();
    if (!isMode(mode)) {
      throw developerError(
        Cesium,
        'FlatEarth.setMode mode must be "3d", "2.5d", "2d", or "flat".',
      );
    }
    if (!defined(viewer) || !defined(viewer.scene)) {
      throw developerError(Cesium, "viewer is required");
    }

    var scene = viewer.scene;
    var SceneMode = Cesium.SceneMode;
    if (scene.mode === SceneMode.MORPHING) {
      return;
    }

    var projection = scene.mapProjection;
    var ours = defined(projection) && projection.isFlatEarthProjection === true;
    if (mode === "flat" && !ours) {
      throw developerError(
        Cesium,
        "Pass the FlatEarth projection to the Viewer constructor as mapProjection. Cesium 1.128 ignores a later write to scene.mapProjection.",
      );
    }

    if (mode === "flat") {
      // Land in SCENE2D with geographic math first. Duration 0 keeps the
      // camera on the current geographic point. Cesium's animated 2D morph
      // would replace it with the origin. Then slide that point onto the disc.
      if (ours && projection.flat && scene.mode !== SceneMode.SCENE3D) {
        reprojectCamera(scene, projection, false);
      } else if (ours && projection.flat) {
        projection._setFlat(false);
      }
      if (scene.mode !== SceneMode.SCENE2D) {
        scene.morphTo2D(MORPH_FLAT_SECONDS);
      }
      if (!projection.flat) {
        reprojectCamera(scene, projection, true);
      }
      projection._setMode("flat");
      engageDiscGuard(viewer);
      syncDiscChrome(viewer);
      return;
    }

    if (ours && projection.flat === true) {
      releaseFlatTiles(viewer);
    }

    // Restore the rectangular 2D limits before the position leaves the disc.
    releaseDiscGuard(viewer);

    // 3D, 2.5D, and 2D morph while the projection is geographic.
    if (ours && projection.flat) {
      if (scene.mode === SceneMode.SCENE3D) {
        projection._setFlat(false);
      } else {
        reprojectCamera(scene, projection, false);
      }
    }
    if (ours) {
      projection._setMode(mode);
    }

    if (mode === "3d") {
      if (scene.mode !== SceneMode.SCENE3D) {
        scene.morphTo3D(MORPH_3D_SECONDS);
      }
    } else if (mode === "2.5d") {
      if (scene.mode !== SceneMode.COLUMBUS_VIEW) {
        scene.morphToColumbusView(MORPH_COLUMBUS_SECONDS);
      }
    } else if (scene.mode !== SceneMode.SCENE2D) {
      scene.morphTo2D(MORPH_2D_SECONDS);
    }
    syncDiscChrome(viewer);
  }

  // Shorter viewport side. 0.04 * πR of padding keeps the rim inside the
  // canvas on a 32-inch 16:9 screen, a laptop, and a 390×844 phone.
  var FRAME_PAD = 1.04;

  function canvasCssSize(scene) {
    var canvas = scene.canvas;
    var width = defined(canvas) ? canvas.clientWidth : 0;
    var height = defined(canvas) ? canvas.clientHeight : 0;
    if (width > 0 && height > 0) {
      return { width: width, height: height };
    }
    var ratio = scene.pixelRatio > 0 ? scene.pixelRatio : 1;
    width = scene.drawingBufferWidth / ratio;
    height = scene.drawingBufferHeight / ratio;
    if (width > 0 && height > 0) {
      return { width: width, height: height };
    }
    return undefined;
  }

  /**
   * Top-down on the North Pole. Longitude 0 points down. The full disc,
   * out to 90°S, sits inside the canvas with FRAME_PAD on the short side.
   * Switches the viewer to flat when it is not already there. 3D, 2.5D,
   * and 2D are unchanged until this is called.
   */
  function frameDisc(viewer) {
    var Cesium = resolveCesium();
    if (!defined(viewer) || !defined(viewer.scene)) {
      throw developerError(Cesium, "viewer is required");
    }
    var scene = viewer.scene;
    if (scene.mode === Cesium.SceneMode.MORPHING) {
      return;
    }

    var projection = scene.mapProjection;
    var onDisc =
      defined(projection) &&
      projection.flat === true &&
      scene.mode === Cesium.SceneMode.SCENE2D;
    if (!onDisc) {
      setMode(viewer, "flat");
    }
    if (scene.mode !== Cesium.SceneMode.SCENE2D) {
      return;
    }

    var size = canvasCssSize(scene);
    if (!defined(size)) {
      return;
    }

    var camera = scene.camera;
    if (typeof camera.cancelFlight === "function") {
      camera.cancelFlight();
    }
    if (
      defined(Cesium.Matrix4) &&
      typeof camera.lookAtTransform === "function"
    ) {
      camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
    }

    // complete2DCallback stores this sentinel in position.z. The visible
    // span is the orthographic frustum, not z.
    var sentinel = R * 2.0;
    if (defined(scene.ellipsoid) && scene.ellipsoid.maximumRadius > 0) {
      sentinel = scene.ellipsoid.maximumRadius * 2.0;
    }
    camera.position.x = 0.0;
    camera.position.y = 0.0;
    camera.position.z = sentinel;
    camera._gsDiscHeading = 0;
    camera._gsDiscTilt = 0;
    if (camera._gsTiltWas) {
      camera._gsTiltWas = false;
      assignMaxCoord(camera, RIM, RIM);
    }
    lockDiscHeading(camera);

    var frustum = camera.frustum;
    if (!(frustum instanceof Cesium.OrthographicOffCenterFrustum)) {
      return;
    }

    var pad = RIM * FRAME_PAD;
    var halfWidth;
    var halfHeight;
    if (size.width >= size.height) {
      halfHeight = pad;
      halfWidth = pad * (size.width / size.height);
    } else {
      halfWidth = pad;
      halfHeight = pad * (size.height / size.width);
    }
    frustum.left = -halfWidth;
    frustum.right = halfWidth;
    frustum.bottom = -halfHeight;
    frustum.top = halfHeight;

    // The map plane is position.z along the view. Keep a near/far pair that
    // contains it when the previous frustum was perspective or empty.
    if (!(frustum.near > 0) || !(frustum.far > sentinel)) {
      frustum.near = 1.0;
      frustum.far = sentinel + RIM;
    }
  }

  function flatScreenToCartographic(Cesium, camera, windowPosition) {
    var point = discMapPoint(camera, windowPosition);
    if (!defined(point) || !isFinite(point.x) || !isFinite(point.y)) {
      return undefined;
    }
    // Outside the rim. The inverse would clamp c to π and report 90°S.
    if (outsideDisc(point.x, point.y)) {
      return undefined;
    }
    return unprojectAeqd(Cesium, { x: point.x, y: point.y, z: 0 });
  }

  function globeScreenToCartographic(Cesium, scene, windowPosition) {
    var ellipsoid = scene.ellipsoid;
    var projection = scene.mapProjection;
    if (!defined(ellipsoid) && defined(projection)) {
      ellipsoid = projection.ellipsoid;
    }
    if (!defined(ellipsoid)) {
      ellipsoid = Cesium.Ellipsoid.default || Cesium.Ellipsoid.WGS84;
    }
    var cartesian = scene.camera.pickEllipsoid(windowPosition, ellipsoid);
    if (!defined(cartesian)) {
      return undefined;
    }
    if (typeof ellipsoid.cartesianToCartographic !== "function") {
      return undefined;
    }
    return ellipsoid.cartesianToCartographic(cartesian);
  }

  /**
   * Cartographic under the pointer, or undefined off the map.
   * Flat mode inverts the azimuthal formulas. 3D, 2.5D, and 2D use the
   * same pick the camera already uses for that mode. The rim is a hit.
   * Past it, in flat mode, the result is undefined.
   */
  function screenToCartographic(viewer, windowPosition) {
    var Cesium = resolveCesium();
    if (
      !defined(viewer) ||
      !defined(viewer.scene) ||
      !defined(windowPosition)
    ) {
      return undefined;
    }
    var scene = viewer.scene;
    if (scene.mode === Cesium.SceneMode.MORPHING) {
      return undefined;
    }
    var projection = scene.mapProjection;
    if (
      defined(projection) &&
      projection.flat === true &&
      scene.mode === Cesium.SceneMode.SCENE2D
    ) {
      return flatScreenToCartographic(Cesium, scene.camera, windowPosition);
    }
    return globeScreenToCartographic(Cesium, scene, windowPosition);
  }

  // One record per viewer. The flags outlive the primitive: 3D, 2.5D, and 2D
  // hide the strokes, and the next flat view shows a stroke only if its flag
  // is still on. Both flags start off, and no primitive exists until one is on.
  var discChrome = new WeakMap();

  function chromeRecord(viewer) {
    var state = discChrome.get(viewer);
    if (!defined(state)) {
      state = { iceOn: false, gratOn: false, overlay: null };
      discChrome.set(viewer, state);
    }
    return state;
  }

  function requireViewer(viewer) {
    var Cesium = resolveCesium();
    if (
      !defined(viewer) ||
      !defined(viewer.scene) ||
      !defined(viewer.scene.primitives)
    ) {
      throw developerError(Cesium, "viewer is required");
    }
    return Cesium;
  }

  function isFlatView(viewer) {
    var scene = viewer.scene;
    var projection = scene.mapProjection;
    if (!defined(projection) || projection.flat !== true) {
      return false;
    }
    var Cesium = resolveCesium();
    return scene.mode === Cesium.SceneMode.SCENE2D;
  }

  function discEllipsoid(Cesium, viewer) {
    var projection = viewer.scene.mapProjection;
    if (defined(projection) && defined(projection.ellipsoid)) {
      return projection.ellipsoid;
    }
    return Cesium.Ellipsoid.WGS84 || Cesium.Ellipsoid.default;
  }

  function cssColor(Cesium, red, green, blue, alpha) {
    return new Cesium.Color(red / 255, green / 255, blue / 255, alpha);
  }

  function destroyMember(member) {
    if (
      defined(member) &&
      typeof member.isDestroyed === "function" &&
      !member.isDestroyed()
    ) {
      member.destroy();
    }
  }

  function addStroke(collection, positions, width, material) {
    collection.add({
      positions: positions,
      width: width,
      material: material,
    });
  }

  // Longitude, not a math angle. θ = 0 on +X is a different rim.
  // x = r sin λ, y = -r cos λ, so λ = 0 is -Y.
  function ringSamples(Cesium, ellipsoid, latitude) {
    var positions = new Array(RING_SEGMENTS + 1);
    for (var i = 0; i <= RING_SEGMENTS; i++) {
      var longitude = -Math.PI + (2 * Math.PI * i) / RING_SEGMENTS;
      if (i === RING_SEGMENTS) {
        longitude = Math.PI;
      }
      positions[i] = Cesium.Cartesian3.fromRadians(
        longitude,
        latitude,
        0,
        ellipsoid,
      );
    }
    return positions;
  }

  function meridianSamples(Cesium, ellipsoid, longitude) {
    return [
      Cesium.Cartesian3.fromRadians(longitude, Math.PI / 2, 0, ellipsoid),
      Cesium.Cartesian3.fromRadians(
        longitude,
        -Math.PI / 2 + RIM_SAMPLE_LIFT,
        0,
        ellipsoid,
      ),
    ];
  }

  function colorMaterial(Cesium, color) {
    return Cesium.Material.fromType(Cesium.Material.ColorType, {
      color: color,
    });
  }

  function addLabel(Cesium, labels, ellipsoid, longitude, latitude, text, offset, align) {
    labels.add({
      position: Cesium.Cartesian3.fromRadians(longitude, latitude, 0, ellipsoid),
      text: text,
      font: '11px "IBM Plex Mono", monospace',
      fillColor: cssColor(Cesium, 203, 213, 225, 0.85),
      outlineColor: cssColor(Cesium, 15, 23, 42, 0.45),
      outlineWidth: 1,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      horizontalOrigin: align,
      verticalOrigin: Cesium.VerticalOrigin.CENTER,
      pixelOffset: offset,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    });
  }

  function createDiscChrome(Cesium, viewer) {
    var ellipsoid = discEllipsoid(Cesium, viewer);
    var scene = viewer.scene;

    var gratOutline = new Cesium.PolylineCollection();
    var gratLine = new Cesium.PolylineCollection();
    var wallOutline = new Cesium.PolylineCollection();
    var wallLine = new Cesium.PolylineCollection();
    var labels = new Cesium.LabelCollection({ scene: scene });

    var outlineMaterial = colorMaterial(
      Cesium,
      cssColor(Cesium, 15, 23, 42, 0.45),
    );
    var lightMaterial = colorMaterial(
      Cesium,
      cssColor(Cesium, 226, 232, 240, 0.45),
    );
    var strongMaterial = colorMaterial(
      Cesium,
      cssColor(Cesium, 226, 232, 240, 0.8),
    );
    var wallMaterial = colorMaterial(
      Cesium,
      cssColor(Cesium, 232, 242, 248, 0.7),
    );

    // 12 rays. 180° is drawn once. -180° is that same upward ray.
    var meridians = [
      { longitude: 0, text: "0°", strong: true },
      { longitude: Math.PI / 6, text: "30°E", strong: false },
      { longitude: Math.PI / 3, text: "60°E", strong: false },
      { longitude: Math.PI / 2, text: "90°E", strong: false },
      { longitude: (2 * Math.PI) / 3, text: "120°E", strong: false },
      { longitude: (5 * Math.PI) / 6, text: "150°E", strong: false },
      { longitude: Math.PI, text: "180°", strong: false },
      { longitude: (-5 * Math.PI) / 6, text: "150°W", strong: false },
      { longitude: (-2 * Math.PI) / 3, text: "120°W", strong: false },
      { longitude: -Math.PI / 2, text: "90°W", strong: false },
      { longitude: -Math.PI / 3, text: "60°W", strong: false },
      { longitude: -Math.PI / 6, text: "30°W", strong: false },
    ];
    // No 90°N parallel (the origin) and no 90°S parallel (the ice wall).
    var parallels = [
      { latitude: Math.PI / 3, text: "60°N", strong: false, prime: true },
      { latitude: Math.PI / 6, text: "30°N", strong: false, prime: true },
      { latitude: 0, text: "0°", strong: true, prime: false },
      { latitude: -Math.PI / 6, text: "30°S", strong: false, prime: true },
      { latitude: -Math.PI / 3, text: "60°S", strong: false, prime: true },
    ];

    var labelLatitude = Math.PI / 2 - LABEL_RIM_SCALE * Math.PI;
    var eastOffset = new Cesium.Cartesian2(8, 0);
    var equatorOffset = new Cesium.Cartesian2(-12, 0);
    var noOffset = new Cesium.Cartesian2(0, 0);
    var alignLeft = Cesium.HorizontalOrigin.LEFT;
    var alignCenter = Cesium.HorizontalOrigin.CENTER;

    var i;
    for (i = 0; i < meridians.length; i++) {
      var meridian = meridians[i];
      var ray = meridianSamples(Cesium, ellipsoid, meridian.longitude);
      var rayWidth = meridian.strong ? 1.25 : 1;
      addStroke(gratOutline, ray, rayWidth + 2, outlineMaterial);
      addStroke(gratLine, ray.slice(), rayWidth, meridian.strong ? strongMaterial : lightMaterial);
      addLabel(
        Cesium,
        labels,
        ellipsoid,
        meridian.longitude,
        labelLatitude,
        meridian.text,
        noOffset,
        alignCenter,
      );
    }

    for (i = 0; i < parallels.length; i++) {
      var parallel = parallels[i];
      var ring = ringSamples(Cesium, ellipsoid, parallel.latitude);
      var ringWidth = parallel.strong ? 1.25 : 1;
      addStroke(gratOutline, ring, ringWidth + 2, outlineMaterial);
      addStroke(
        gratLine,
        ring.slice(),
        ringWidth,
        parallel.strong ? strongMaterial : lightMaterial,
      );
      // The equator label sits on the 90°E ray. The other latitude labels
      // sit just east of the prime meridian, in screen +X.
      if (parallel.prime) {
        addLabel(
          Cesium,
          labels,
          ellipsoid,
          0,
          parallel.latitude,
          parallel.text,
          eastOffset,
          alignLeft,
        );
      } else {
        addLabel(
          Cesium,
          labels,
          ellipsoid,
          Math.PI / 2,
          parallel.latitude,
          parallel.text,
          equatorOffset,
          alignCenter,
        );
      }
    }

    var wall = ringSamples(Cesium, ellipsoid, -Math.PI / 2 + RIM_SAMPLE_LIFT);
    // 1 px of slate halo around the 2 px core, so the hairline reads on ice
    // and on the night basemap. The core is the second stroke.
    addStroke(wallOutline, wall, 4, outlineMaterial);
    addStroke(wallLine, wall.slice(), 2, wallMaterial);

    var chrome = {
      show: false,
      gratOutline: gratOutline,
      gratLine: gratLine,
      wallOutline: wallOutline,
      wallLine: wallLine,
      labels: labels,
      _destroyed: false,
    };

    chrome.isDestroyed = function () {
      return chrome._destroyed;
    };

    chrome.destroy = function () {
      if (chrome._destroyed) {
        return undefined;
      }
      chrome._destroyed = true;
      destroyMember(chrome.gratOutline);
      destroyMember(chrome.gratLine);
      destroyMember(chrome.wallOutline);
      destroyMember(chrome.wallLine);
      destroyMember(chrome.labels);
      return undefined;
    };

    // Screen-space Cesium polylines. The pick pass is skipped, so a click
    // falls through to the disc. Depth test is off in SCENE2D because
    // PolylineCollection keys it to morphTime, which is 0 there. Labels use
    // disableDepthTestDistance for the same reason.
    chrome.update = function (frameState) {
      if (!chrome.show || chrome._destroyed) {
        return;
      }
      var passes = frameState.passes;
      if (defined(passes) && passes.pick && !passes.render) {
        return;
      }
      var CesiumNow = resolveCesium();
      if (frameState.mode !== CesiumNow.SceneMode.SCENE2D) {
        return;
      }
      var projection = frameState.mapProjection;
      if (
        !defined(projection) ||
        projection.flat !== true ||
        typeof projection.project !== "function"
      ) {
        return;
      }

      var original = projection.project;
      var owned = Object.prototype.hasOwnProperty.call(projection, "project");
      projection.project = function (cartographic, result) {
        var latitude = cartographic.latitude;
        if (latitude < -Math.PI / 2 + RIM_SNAP) {
          latitude = -Math.PI / 2;
        }
        return original.call(
          projection,
          {
            longitude: cartographic.longitude,
            latitude: latitude,
            height: 0,
          },
          result,
        );
      };
      try {
        chrome.gratOutline.update(frameState);
        chrome.gratLine.update(frameState);
        chrome.wallOutline.update(frameState);
        chrome.wallLine.update(frameState);
        chrome.labels.update(frameState);
      } finally {
        if (owned) {
          projection.project = original;
        } else {
          delete projection.project;
        }
      }
    };

    return chrome;
  }

  function syncDiscChrome(viewer) {
    var state = discChrome.get(viewer);
    if (!defined(state)) {
      return;
    }
    var scene = viewer.scene;
    var primitives = scene.primitives;
    var showIce = isFlatView(viewer) && state.iceOn;
    var showGrat = isFlatView(viewer) && state.gratOn;

    if (!defined(state.overlay) || state.overlay.isDestroyed()) {
      if (!showIce && !showGrat) {
        return;
      }
      state.overlay = createDiscChrome(resolveCesium(), viewer);
      primitives.add(state.overlay);
    } else if (
      (showIce || showGrat) &&
      typeof primitives.contains === "function" &&
      !primitives.contains(state.overlay)
    ) {
      primitives.add(state.overlay);
    }

    state.overlay.show = showIce || showGrat;
    state.overlay.wallOutline.show = showIce;
    state.overlay.wallLine.show = showIce;
    state.overlay.gratOutline.show = showGrat;
    state.overlay.gratLine.show = showGrat;
    state.overlay.labels.show = showGrat;
    if (
      state.overlay.show &&
      typeof primitives.raiseToTop === "function" &&
      typeof primitives.contains === "function" &&
      primitives.contains(state.overlay)
    ) {
      primitives.raiseToTop(state.overlay);
    }
  }

  function setIceWallVisible(viewer, on) {
    requireViewer(viewer);
    chromeRecord(viewer).iceOn = !!on;
    syncDiscChrome(viewer);
  }

  function setGraticuleVisible(viewer, on) {
    requireViewer(viewer);
    chromeRecord(viewer).gratOn = !!on;
    syncDiscChrome(viewer);
  }

  function deserializeMapProjection(serialized) {
    var Cesium = resolveCesium();
    if (!defined(serialized) || !defined(serialized.mapProjectionType)) {
      throw developerError(Cesium, "serialized map projection is required");
    }
    var type = serialized.mapProjectionType;
    var json = serialized.json || {};

    if (defined(json.flatEarth)) {
      if (!defined(Projection)) {
        throw developerError(Cesium, "FlatEarth.installProjection(Cesium) has not been called.");
      }
      return Projection.deserialize(json);
    }

    if (type === MapProjectionType.GEOGRAPHIC) {
      return new Cesium.GeographicProjection(unpackEllipsoid(Cesium, json.ellipsoid));
    }
    if (type === MapProjectionType.WEBMERCATOR) {
      return new Cesium.WebMercatorProjection(unpackEllipsoid(Cesium, json.ellipsoid));
    }
    if (type === MapProjectionType.PROJ4) {
      if (json.sourceProjection === PROJ) {
        if (!defined(Projection)) {
          throw developerError(Cesium, "FlatEarth.installProjection(Cesium) has not been called.");
        }
        var aeqd = new Projection(unpackEllipsoid(Cesium, json.ellipsoid));
        aeqd._setMode("flat");
        return aeqd;
      }
      throw developerError(
        Cesium,
        "flat-earth.js implements ESRI:102016 directly and does not load proj4.",
      );
    }
    if (type === MapProjectionType.CUSTOM) {
      if (!defined(json.projectSource) || !defined(json.unprojectSource)) {
        throw developerError(Cesium, "custom projection function source is required");
      }
      return frozenCustom(
        Cesium,
        compileFunction(json.projectSource),
        compileFunction(json.unprojectSource),
        unpackEllipsoid(Cesium, json.ellipsoid),
      );
    }
    if (type === MapProjectionType.MATRIX4) {
      throw developerError(Cesium, "Matrix4Projection is not part of this projection.");
    }
    throw developerError(Cesium, "Unknown map projection type: " + type);
  }

  var api = {
    PROJ: PROJ,
    R: R,
    RIM_RADIUS: RIM,
    MapProjectionType: MapProjectionType,
    projection: null,
    Projection: null,
    installProjection: installProjection,
    setMode: setMode,
    frameDisc: frameDisc,
    setDiscTilt: setDiscTilt,
    getDiscTilt: getDiscTilt,
    MAX_DISC_TILT: MAX_DISC_TILT,
    screenToCartographic: screenToCartographic,
    setIceWallVisible: setIceWallVisible,
    setGraticuleVisible: setGraticuleVisible,
    deserializeMapProjection: deserializeMapProjection,
  };

  root.FlatEarth = api;
})(typeof window !== "undefined" ? window : globalThis);
