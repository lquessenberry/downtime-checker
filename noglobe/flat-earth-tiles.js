/*
 * Live basemap tiles for the polar azimuthal equidistant disc.
 *
 * There is no full-disc AEQD tile server. This script reuses a CesiumJS 1.128
 * Web Mercator ImageryProvider, or builds a UrlTemplateImageryProvider from a
 * {z}/{x}/{y} template, and asks that provider for the original tile image.
 * It does not draw the image to a canvas and it does not call getImageData.
 * WebWorldWind's MercatorTiledImageLayer CPU unprojection stays unused.
 *
 * The visible set comes from the Cesium SCENE2D orthographic frustum while
 * FlatEarth's projection is in flat mode. camera.position.x/y are azimuthal
 * meters (the same x/y frameDisc writes) and the frustum width is the zoom.
 * Position.z is Cesium's 2R sentinel, so it is not a distance. Pixel size is
 * the frustum edge divided by the drawing-buffer pixels.
 *
 * Traversal is WebWorldWind's quadtree (Apache-2.0): start at the z=0 tile,
 * keep a tile when tileMeetsRenderCriteria is true, otherwise visit its four
 * children. TiledImageLayer.detailControl is 1.75, so a texel larger than
 * 1.75 screen pixels forces a split. Tessellator doubles that factor when a
 * sector lies entirely at |lat| >= 75°. On this north-polar disc the south
 * rim is the long arc, so the ×2 relaxation applies only when the whole tile
 * is at or north of 75°N (section 1.1). The south cap is not relaxed.
 * MercatorTiledImageLayer.createTile supplies the sector: latitude comes from
 * the inverse mercator, so a row has its real height.
 *
 * createTileMesh builds one GeometryInstance per tile and draws it with a
 * custom command, not Cesium.Primitive. The 1.128 worker would reproject a
 * primitive as plate carrée. The bitmap is the provider image, sampled by UV.
 * Positions are the azimuthal projection of a mercator-uniform grid. Interior
 * vertices are inserted only where that warp exceeds 0.125 source pixels. A
 * tile edge is not split, so neighbors share the 16×16 boundary. Latitude
 * above the Web Mercator band, and below it, is a ring mesh filled from the
 * Blue Marble disc, not from {z}/{x}/{y}. Those meshes are hidden when the
 * view is not flat.
 *
 * Ready images are an LRU of 384. A visible tile, and the ancestor image it
 * is sampling, moves to most-recent. In-flight requests and the on-screen
 * set stay. At most 12 provider requests run at once. A failed tile is asked
 * again on a backoff clock. Until its own image is ready, the mesh samples
 * the closest ready ancestor, one quadrant of that image. With no ancestor,
 * the Blue Marble underlay remains, so a miss is not a hole. setBasemap drops
 * this cache and the tile meshes in the same turn and requests the new Web
 * Mercator URL. The overview image stays. satellite, streets, and night are
 * the live Aerial photo, Street map, and Earth at night services. There is
 * no basemap id named dark, and there is no AEQD endpoint to switch to.
 *
 * destroy(viewer) ends that session. It removes the preRender listener,
 * cancels in-flight Cesium tile requests, aborts the Blue Marble download,
 * and destroys the tile meshes, the cap meshes, the overview texture, and
 * the vertex buffers. A later attach builds a new set. FlatEarth.setMode
 * calls destroy when the disc is left for 3D, 2.5D, or 2D. Those three
 * modes are otherwise unchanged. The disc shader is one program on the
 * context and is reused on the next visit.
 *
 *   c = π/2 - lat
 *   x = R * c * sin(lon)
 *   y = -R * c * cos(lon)
 *
 * R = 6378137 m. The disc is x² + y² <= (π R)². Longitude 0 is -Y.
 * Web Mercator images stop at ±85.05112877980659°. Those open caps are meshed.
 */
(function (root) {
  "use strict";

  var R = 6378137;
  var TWO_PI = Math.PI * 2;
  var RIM = Math.PI * R;
  var DETAIL_CONTROL = 1.75;
  var POLAR_DETAIL_SCALE = 2;
  var POLAR_LATITUDE = 75 * Math.PI / 180;
  // Cesium WebMercatorProjection.mercatorAngleToGeodeticLatitude(π).
  var MERCATOR_LATITUDE = Math.PI / 2 - 2 * Math.atan(Math.exp(-Math.PI));
  var TILE_PIXELS = 256;
  var DEFAULT_MAXIMUM_LEVEL = 19;
  // Safety stop for a runaway quadtree. A framed disc is a few dozen tiles.
  var MAX_TILES = 4096;
  var MAX_IN_FLIGHT = 12;
  var MAX_IMAGE_CACHE = 384;
  var MAX_MESH_CACHE = 256;
  var MAX_RETRIES = 1024;
  // First miss waits 400 ms, then doubles, and stops growing at 30 s.
  // The tile is asked again. A miss does not stay failed.
  var RETRY_BASE_MS = 400;
  var RETRY_MAX_MS = 30000;

  // Shared edge. N vertices, so 15 intervals. Interior inserts stay off it.
  var GRID_N = 16;
  // raster-reproject output-mode default. Error is in source pixels.
  var MAX_MESH_ERROR = 0.125;
  var MAX_MESH_ITERATIONS = 10000;
  // Inclusive samples from −π to +π. 127 chords. Used when no tile edge is attached.
  var CAP_N = 128;
  // SCENE2D world is (height, east, north). A larger height is closer to the
  // camera, which sits on +X looking toward −X. These lifts only break the
  // depth tie with the stock 2D globe. They are not geographic height.
  var UNDERLAY_LIFT = 0.25;
  var CAP_LIFT = 0.5;
  var TILE_LIFT = 1;
  var ENCODE_STEP = 65536;
  // Global Status integration (Dec 14): north cap colours. 64 samples around the 85.05N edge
  // (one per 5.625 degrees of longitude from -180), averaged from the top pixel rows of
  // each basemap's zoom-3 tiles on Dec 14 2026. The cap blends from these edge colours
  // to their mean at the pole, so the disc centre matches the tiles instead of showing
  // the dark Arctic ocean of the 2002 Blue Marble (the "dark spot").
  var CAP_EDGE_COLORS = {"satellite":["1b5f6e","1b5d6d","1a5c6c","185a6a","195b6b","175969","175969","1a5c6c","195a69","155260","175260","1c5e6d","1e616f","1c606d","1b5e6e","1a5a6a","195b6b","1c6070","226977","276f7d","286d7c","246975","185563","125264","135566","195c6c","1f6473","1f6372","226776","032f3e","023f51","023b4e","094456","033041","084456","013749","003a4c","004052","004052","004052","004154","004255","004256","004254","004356","004457","004457","024457","014356","003c50","013f52","003f52","003a4e","003a4e","003a4e","003b4f","013d50","0d4c5c","1d616e","185a6a","09485a","0a495a","0e4a5c","155667"],"streets":["b4e3f6","bbe6f7","bae5f7","abe0f4","b2e3f5","a8dff4","a8dff4","b5e3f6","b7e4f6","b2e3f6","bbe6f7","bbe6f7","bbe6f7","bbe6f7","b1e2f5","b7e4f6","aee1f5","b8e5f6","bee7f7","caebfa","caebfa","c9ebf9","b4e3f6","a8dff4","a8dff4","afe1f5","bbe6f7","bbe6f7","c4e9f8","a0dbf3","99d9f2","99d9f2","9cdaf2","99d8f1","9cdaf2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","99d9f2","a2dcf3","bde7f7","b3e3f5","9bdaf2","99d9f2","9cdaf2","a8dff4"],"night":["0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52","0f1f52"],"osm":["aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df","aad3df"],"sentinel":["162542","172643","162542","162542","162541","152440","152441","162542","162541","152540","162542","182744","172744","172644","162542","162542","162542","162643","172846","172a4a","1a2a4b","192949","15233f","14243e","15253f","152540","172844","172745","172845","111e37","112038","121f38","132039","121e37","132039","111e37","112038","12203a","112037","122138","122138","122039","12203a","12203a","12203a","12203a","12203a","13213b","111f39","121f38","12203a","121f38","121e36","121e36","131f37","131f37","121f38","14223c","172643","14243f","12203a","13213b","13233d","14243f"],"marble":["020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514","020514"]};
  var CAP_RADIUS = R * (Math.PI / 2 - MERCATOR_LATITUDE);
  var CAP_CANVAS = 256;
  // CC0 Blue Marble azimuthal disc, resized from the 10800² master. WebP keeps
  // the transparent corners. JPG is the stand-in. The master is not decoded.
  var OVERVIEW_REMOTE =
    "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Blue_Marble_2002_Azimuthal_Highres.png/2048px-Blue_Marble_2002_Azimuthal_Highres.png";

  // Live MAP control, 2026-12-14. Service URLs keep World_Imagery and
  // World_Street_Map. Labels are the on-screen names, which do not say World.
  // satellite, streets, and night are the basemaps the disc warps. osm,
  // sentinel, and marble are the other Web Mercator entries on that control.
  var IMAGERY_URL = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer";
  var STREET_URL = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer";
  var ESRI_CREDIT = "Esri, Maxar, Earthstar Geographics, and the GIS User Community";

  var BASEMAPS = Object.freeze({
    satellite: Object.freeze({
      id: "satellite",
      label: "Aerial photo",
      url: IMAGERY_URL + "/tile/{z}/{y}/{x}",
      credit: ESRI_CREDIT,
      maximumLevel: 19,
    }),
    streets: Object.freeze({
      id: "streets",
      label: "Street map",
      url: STREET_URL + "/tile/{z}/{y}/{x}",
      credit: "Esri",
      maximumLevel: 19,
    }),
    night: Object.freeze({
      id: "night",
      label: "Earth at night",
      url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg",
      credit: "NASA Earth at Night",
      maximumLevel: 8,
    }),
    osm: Object.freeze({
      id: "osm",
      label: "OpenStreetMap",
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      credit: "© OpenStreetMap",
      maximumLevel: 19,
    }),
    sentinel: Object.freeze({
      id: "sentinel",
      label: "Sentinel-2",
      url: "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg",
      credit: "Sentinel-2 cloudless by EOX",
      maximumLevel: 14,
    }),
    marble: Object.freeze({
      id: "marble",
      label: "Blue Marble",
      url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg",
      credit: "NASA Blue Marble",
      maximumLevel: 8,
    }),
  });

  var NAMED_IDS = Object.keys(BASEMAPS).join(", ");
  var POW2 = new Array(31);
  for (var powIndex = 0; powIndex <= 30; powIndex++) {
    POW2[powIndex] = Math.pow(2, powIndex);
  }

  var sessions = new WeakMap();
  var tileGeometryCache = new Map();
  var TILE_GEOMETRY_CACHE_MAX = 256;
  var discShaders = new WeakMap();
  var discRenderStates = new WeakMap();

  // Captured while this classic script runs. Overview files sit next to it.
  var SCRIPT_BASE = "";
  try {
    if (root.document && root.document.currentScript && root.document.currentScript.src) {
      SCRIPT_BASE = root.document.currentScript.src;
    }
  } catch (scriptError) {
    SCRIPT_BASE = "";
  }

  function defined(value) {
    return value !== undefined && value !== null;
  }

  function fail(message) {
    var Cesium = root.Cesium;
    if (defined(Cesium) && defined(Cesium.DeveloperError)) {
      return new Cesium.DeveloperError(message);
    }
    return new Error(message);
  }

  function levelCount(z) {
    if (z >= 0 && z < POW2.length) {
      return POW2[z];
    }
    return Math.pow(2, z);
  }

  function mercatorToLatitude(mercatorY) {
    return Math.PI / 2 - 2 * Math.atan(Math.exp(-mercatorY));
  }

  // Web Mercator y, radians, in [-π, π]. Undefined outside the tile band,
  // including both poles. The caps have no {z}/{x}/{y} tile.
  function latitudeToMercator(latitude) {
    var sinLatitude = Math.sin(latitude);
    if (sinLatitude <= -1 || sinLatitude >= 1) {
      return undefined;
    }
    var mercator = 0.5 * Math.log((1 + sinLatitude) / (1 - sinLatitude));
    if (mercator > Math.PI || mercator < -Math.PI) {
      return undefined;
    }
    return mercator;
  }

  function tileBounds(z, x, y) {
    var n = levelCount(z);
    var west = (x / n) * (Math.PI * 2) - Math.PI;
    var east = ((x + 1) / n) * (Math.PI * 2) - Math.PI;
    var northMerc = Math.PI * (1 - (2 * y) / n);
    var southMerc = Math.PI * (1 - (2 * (y + 1)) / n);
    return {
      west: west,
      east: east,
      north: mercatorToLatitude(northMerc),
      south: mercatorToLatitude(southMerc),
    };
  }

  function detailControlFor(south, north) {
    // Whole tile at or north of 75°N. A tile that merely crosses 75°N, and
    // every southern tile, keeps 1.75. WW also doubles maxLatitude <= -75.
    // Those outer arcs are the long ones on this disc, so they stay sharp.
    if (south >= POLAR_LATITUDE && north >= POLAR_LATITUDE) {
      return DETAIL_CONTROL * POLAR_DETAIL_SCALE;
    }
    return DETAIL_CONTROL;
  }

  // Longest image texel on the disc, in meters. The parallel length is the
  // arc, not the chord: the southern edge of a low zoom tile is a long curve.
  function texelMeters(bounds, tileWidth, tileHeight) {
    var dLon = bounds.east - bounds.west;
    if (dLon < 0) {
      dLon += Math.PI * 2;
    }
    var rNorth = R * (Math.PI / 2 - bounds.north);
    var rSouth = R * (Math.PI / 2 - bounds.south);
    if (rNorth < 0) {
      rNorth = 0;
    }
    if (rSouth < 0) {
      rSouth = 0;
    }
    var parallel = Math.max(rNorth * dLon, rSouth * dLon) / tileWidth;
    var meridian = (R * (bounds.north - bounds.south)) / tileHeight;
    return Math.max(parallel, meridian);
  }

  function mustSubdivide(bounds, level, maximumLevel, pixelSize, tileWidth, tileHeight) {
    if (level >= maximumLevel) {
      return false;
    }
    var detail = detailControlFor(bounds.south, bounds.north);
    var cell = texelMeters(bounds, tileWidth, tileHeight);
    return cell > detail * pixelSize;
  }

  function tileAabb(bounds) {
    var rIn = R * (Math.PI / 2 - bounds.north);
    var rOut = R * (Math.PI / 2 - bounds.south);
    if (rIn < 0) {
      rIn = 0;
    }
    if (rOut < 0) {
      rOut = 0;
    }
    var lons = [bounds.west, bounds.east];
    var cuts = [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI];
    var i;
    for (i = 0; i < cuts.length; i++) {
      if (cuts[i] > bounds.west && cuts[i] < bounds.east) {
        lons.push(cuts[i]);
      }
    }
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    var radii = [rIn, rOut];
    var r;
    var j;
    for (r = 0; r < radii.length; r++) {
      for (j = 0; j < lons.length; j++) {
        var x = radii[r] * Math.sin(lons[j]);
        var y = -radii[r] * Math.cos(lons[j]);
        if (x < minX) {
          minX = x;
        }
        if (y < minY) {
          minY = y;
        }
        if (x > maxX) {
          maxX = x;
        }
        if (y > maxY) {
          maxY = y;
        }
      }
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function aabbHits(a, b) {
    return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
  }

  function lonOverlaps(west, east, limitWest, limitEast) {
    if (limitEast < limitWest) {
      return (
        lonOverlaps(west, east, limitWest, Math.PI) ||
        lonOverlaps(west, east, -Math.PI, limitEast)
      );
    }
    return east >= limitWest && west <= limitEast;
  }

  function inProviderRectangle(bounds, rectangle) {
    if (!defined(rectangle)) {
      return true;
    }
    if (bounds.north < rectangle.south || bounds.south > rectangle.north) {
      return false;
    }
    return lonOverlaps(bounds.west, bounds.east, rectangle.west, rectangle.east);
  }

  function containsLonLat(bounds, longitude, latitude) {
    if (latitude > bounds.north || latitude < bounds.south) {
      return false;
    }
    return longitude >= bounds.west && longitude <= bounds.east;
  }

  function expandTemplate(template, z, x, y) {
    if (!defined(template)) {
      return undefined;
    }
    var n = levelCount(z);
    var reverseY = String(n - 1 - y);
    return String(template)
      .replace(/\{z\}/g, String(z))
      .replace(/\{x\}/g, String(x))
      .replace(/\{y\}/g, String(y))
      .replace(/\{-y\}/g, reverseY)
      .replace(/\{reverseY\}/g, reverseY);
  }

  function closestRadius(bounds) {
    var x = 0;
    var y = 0;
    if (bounds.minX > 0) {
      x = bounds.minX;
    } else if (bounds.maxX < 0) {
      x = bounds.maxX;
    }
    if (bounds.minY > 0) {
      y = bounds.minY;
    } else if (bounds.maxY < 0) {
      y = bounds.maxY;
    }
    return Math.sqrt(x * x + y * y);
  }

  function farthestRadius(bounds) {
    var x = Math.max(Math.abs(bounds.minX), Math.abs(bounds.maxX));
    var y = Math.max(Math.abs(bounds.minY), Math.abs(bounds.maxY));
    return Math.sqrt(x * x + y * y);
  }

  function unproject(x, y) {
    var rho = Math.sqrt(x * x + y * y);
    if (rho > RIM + 1e-6) {
      return null;
    }
    var c = rho / R;
    if (c > Math.PI) {
      c = Math.PI;
    }
    return {
      longitude: rho === 0 ? 0 : Math.atan2(x, -y),
      latitude: Math.PI / 2 - c,
    };
  }

  function emptySelection(partial) {
    var result = {
      flat: true,
      zoom: 0,
      minZoom: 0,
      maxZoom: 0,
      centerZoom: null,
      pixelSize: 0,
      tiles: [],
      truncated: false,
      coversDisc: false,
      showNorthCap: false,
      showSouthCap: false,
      center: null,
      centerTile: null,
      bounds: null,
      basemap: null,
    };
    if (defined(partial)) {
      var key;
      for (key in partial) {
        if (Object.prototype.hasOwnProperty.call(partial, key)) {
          result[key] = partial[key];
        }
      }
    }
    return result;
  }

  /**
   * Tiles that intersect an azimuthal view rectangle.
   * bounds are disc meters. pixelSize is meters per screen pixel.
   * Pass widthPx and heightPx instead of pixelSize to derive it from the
   * rectangle. maximumLevel defaults to 19. template, when set, fills tile.url.
   * The returned tiles are the accepted quadtree leaves, not every ancestor.
   */
  function selectTiles(view) {
    if (!defined(view)) {
      throw fail("view is required");
    }
    var minX = view.minX;
    var minY = view.minY;
    var maxX = view.maxX;
    var maxY = view.maxY;
    if (![minX, minY, maxX, maxY].every(isFiniteNumber)) {
      throw fail("view minX, minY, maxX, and maxY are required");
    }
    if (!(maxX > minX) || !(maxY > minY)) {
      return emptySelection({ bounds: { minX: minX, minY: minY, maxX: maxX, maxY: maxY } });
    }

    var pixelSize = view.pixelSize;
    if (!(pixelSize > 0)) {
      if (!(view.widthPx > 0) || !(view.heightPx > 0)) {
        throw fail("view.pixelSize or view widthPx and heightPx is required");
      }
      var mppX = (maxX - minX) / view.widthPx;
      var mppY = (maxY - minY) / view.heightPx;
      pixelSize = Math.min(mppX, mppY);
    }

    var maximumLevel = finiteOr(view.maximumLevel, DEFAULT_MAXIMUM_LEVEL);
    var minimumLevel = finiteOr(view.minimumLevel, 0);
    if (minimumLevel < 0) {
      minimumLevel = 0;
    }
    if (maximumLevel < minimumLevel) {
      maximumLevel = minimumLevel;
    }
    if (maximumLevel > 30) {
      maximumLevel = 30;
    }
    var tileWidth = finiteOr(view.tileWidth, TILE_PIXELS);
    var tileHeight = finiteOr(view.tileHeight, TILE_PIXELS);
    if (tileWidth < 1) {
      tileWidth = TILE_PIXELS;
    }
    if (tileHeight < 1) {
      tileHeight = TILE_PIXELS;
    }
    var template = view.template;
    var rectangle = view.rectangle;
    var bounds = { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
    var rCap = R * (Math.PI / 2 - MERCATOR_LATITUDE);
    var rSouthEdge = R * (Math.PI / 2 + MERCATOR_LATITUDE);
    var near = closestRadius(bounds);
    var far = farthestRadius(bounds);
    var centerX = (minX + maxX) / 2;
    var centerY = (minY + maxY) / 2;
    var center = unproject(centerX, centerY);
    var tiles = [];
    var truncated = false;
    var centerTile = null;

    function visit(z, x, y) {
      var sector = tileBounds(z, x, y);
      if (!aabbHits(tileAabb(sector), bounds)) {
        return;
      }
      if (!inProviderRectangle(sector, rectangle)) {
        return;
      }
      var split =
        z < minimumLevel ||
        mustSubdivide(sector, z, maximumLevel, pixelSize, tileWidth, tileHeight);
      if (split && tiles.length < MAX_TILES && z < maximumLevel) {
        var cx = x * 2;
        var cy = y * 2;
        var childZ = z + 1;
        visit(childZ, cx, cy);
        visit(childZ, cx + 1, cy);
        visit(childZ, cx, cy + 1);
        visit(childZ, cx + 1, cy + 1);
        return;
      }
      if (tiles.length >= MAX_TILES) {
        truncated = true;
        return;
      }
      var detail = detailControlFor(sector.south, sector.north);
      var record = {
        z: z,
        x: x,
        y: y,
        level: z,
        key: z + "/" + x + "/" + y,
        parentKey: z === 0 ? null : z - 1 + "/" + Math.floor(x / 2) + "/" + Math.floor(y / 2),
        west: sector.west,
        south: sector.south,
        east: sector.east,
        north: sector.north,
        relaxed: detail !== DETAIL_CONTROL,
        detail: detail,
        texelMeters: texelMeters(sector, tileWidth, tileHeight),
        url: expandTemplate(template, z, x, y),
        image: null,
        imageState: "empty",
        mesh: null,
      };
      tiles.push(record);
      if (
        defined(center) &&
        !defined(centerTile) &&
        containsLonLat(sector, center.longitude, center.latitude)
      ) {
        centerTile = record;
      }
    }

    visit(0, 0, 0);

    tiles.sort(function (a, b) {
      if (a.z !== b.z) {
        return a.z - b.z;
      }
      if (a.y !== b.y) {
        return a.y - b.y;
      }
      return a.x - b.x;
    });

    var minZoom = 0;
    var maxZoom = 0;
    if (tiles.length > 0) {
      minZoom = tiles[0].z;
      maxZoom = tiles[0].z;
      var t;
      for (t = 1; t < tiles.length; t++) {
        if (tiles[t].z < minZoom) {
          minZoom = tiles[t].z;
        }
        if (tiles[t].z > maxZoom) {
          maxZoom = tiles[t].z;
        }
      }
    }
    var centerZoom = defined(centerTile) ? centerTile.z : null;
    // The pole and the ice-wall ring have no Web Mercator tile. The zoom
    // under the camera is that tile's level; a cap uses the sharpest tile
    // still on screen.
    var zoom = defined(centerZoom) ? centerZoom : maxZoom;

    return {
      flat: true,
      zoom: zoom,
      minZoom: minZoom,
      maxZoom: maxZoom,
      centerZoom: centerZoom,
      pixelSize: pixelSize,
      tiles: tiles,
      truncated: truncated,
      coversDisc: minX <= -RIM && maxX >= RIM && minY <= -RIM && maxY >= RIM,
      showNorthCap: near <= rCap && far >= 0,
      showSouthCap: far >= rSouthEdge && near <= RIM,
      center: center,
      centerTile: centerTile
        ? { z: centerTile.z, x: centerTile.x, y: centerTile.y, key: centerTile.key }
        : null,
      bounds: bounds,
      basemap: null,
    };
  }

  function isFiniteNumber(value) {
    return typeof value === "number" && isFinite(value);
  }

  function finiteOr(value, fallback) {
    return isFiniteNumber(value) ? value : fallback;
  }

  function isTemplate(value) {
    return (
      typeof value === "string" &&
      value.indexOf("{z}") !== -1 &&
      value.indexOf("{x}") !== -1 &&
      (value.indexOf("{y}") !== -1 ||
        value.indexOf("{-y}") !== -1 ||
        value.indexOf("{reverseY}") !== -1)
    );
  }

  function isImageryProvider(value) {
    return defined(value) && typeof value.requestImage === "function";
  }

  function resolveBasemap(basemap) {
    if (typeof basemap === "string") {
      if (isTemplate(basemap)) {
        return {
          id: null,
          label: null,
          url: basemap,
          credit: undefined,
          maximumLevel: undefined,
          minimumLevel: undefined,
          tileWidth: undefined,
          tileHeight: undefined,
          provider: null,
        };
      }
      var known = BASEMAPS[basemap];
      if (!defined(known)) {
        throw fail(
          "FlatEarthTiles warps Web Mercator tiles. \"" +
            basemap +
            "\" is not a live tile basemap (" +
            NAMED_IDS +
            "). Pass one of those ids, a {z}/{x}/{y} URL template, or a Web Mercator ImageryProvider.",
        );
      }
      return {
        id: known.id,
        label: known.label,
        url: known.url,
        credit: known.credit,
        maximumLevel: known.maximumLevel,
        minimumLevel: 0,
        tileWidth: TILE_PIXELS,
        tileHeight: TILE_PIXELS,
        provider: null,
      };
    }
    if (isImageryProvider(basemap)) {
      return {
        id: null,
        label: null,
        url: null,
        credit: undefined,
        maximumLevel: undefined,
        minimumLevel: undefined,
        tileWidth: undefined,
        tileHeight: undefined,
        provider: basemap,
      };
    }
    if (defined(basemap) && typeof basemap === "object") {
      var id = typeof basemap.id === "string" ? basemap.id : null;
      var named = defined(id) ? BASEMAPS[id] : undefined;
      var provider = isImageryProvider(basemap.provider) ? basemap.provider : null;
      var url = typeof basemap.url === "string" ? basemap.url : null;
      if (!defined(url) && !defined(provider) && defined(named)) {
        url = named.url;
      }
      if (!defined(url) && !defined(provider)) {
        throw fail("basemap needs a url template, a live id, or an ImageryProvider");
      }
      if (defined(url) && !isTemplate(url)) {
        throw fail("basemap url must be a Web Mercator template with {z}, {x}, and {y}");
      }
      return {
        id: id || (defined(named) ? named.id : null),
        label: basemap.label || (defined(named) ? named.label : null),
        url: url,
        credit: defined(basemap.credit) ? basemap.credit : defined(named) ? named.credit : undefined,
        maximumLevel: isFiniteNumber(basemap.maximumLevel)
          ? basemap.maximumLevel
          : defined(named)
            ? named.maximumLevel
            : undefined,
        minimumLevel: isFiniteNumber(basemap.minimumLevel) ? basemap.minimumLevel : 0,
        tileWidth: isFiniteNumber(basemap.tileWidth) ? basemap.tileWidth : TILE_PIXELS,
        tileHeight: isFiniteNumber(basemap.tileHeight) ? basemap.tileHeight : TILE_PIXELS,
        provider: provider,
      };
    }
    throw fail(
      "basemap must be a live id (" +
        NAMED_IDS +
        "), a {z}/{x}/{y} URL template, or a Cesium ImageryProvider",
    );
  }

  function sceneMode(name, fallback) {
    var Cesium = root.Cesium;
    if (defined(Cesium) && defined(Cesium.SceneMode) && defined(Cesium.SceneMode[name])) {
      return Cesium.SceneMode[name];
    }
    return fallback;
  }

  function isWebMercatorScheme(scheme) {
    if (!defined(scheme)) {
      return false;
    }
    var Cesium = root.Cesium;
    if (
      defined(Cesium) &&
      defined(Cesium.WebMercatorTilingScheme) &&
      scheme instanceof Cesium.WebMercatorTilingScheme
    ) {
      return true;
    }
    var projection = scheme.projection;
    if (!defined(projection)) {
      return false;
    }
    if (
      defined(Cesium) &&
      defined(Cesium.WebMercatorProjection) &&
      projection instanceof Cesium.WebMercatorProjection
    ) {
      return true;
    }
    return defined(projection.constructor) && projection.constructor.name === "WebMercatorProjection";
  }

  function assertWebMercator(provider) {
    if (!defined(provider.tilingScheme)) {
      throw fail("ImageryProvider.tilingScheme is required");
    }
    if (!isWebMercatorScheme(provider.tilingScheme)) {
      throw fail(
        "FlatEarthTiles warps Web Mercator tiles. This ImageryProvider uses a different tiling scheme.",
      );
    }
  }

  function providerReady(provider) {
    if (!defined(provider.ready)) {
      return true;
    }
    return provider.ready === true;
  }

  function numberField(provider, name) {
    if (!defined(provider)) {
      return undefined;
    }
    var value = provider[name];
    return isFiniteNumber(value) ? value : undefined;
  }

  function providerRectangle(provider) {
    if (!defined(provider)) {
      return undefined;
    }
    var scheme = provider.tilingScheme;
    if (defined(scheme) && defined(scheme.rectangle)) {
      return scheme.rectangle;
    }
    return provider.rectangle;
  }

  function mergedLimits(spec, provider) {
    var providerMax = numberField(provider, "maximumLevel");
    var providerMin = numberField(provider, "minimumLevel");
    var providerW = numberField(provider, "tileWidth");
    var providerH = numberField(provider, "tileHeight");
    var maximumLevel = DEFAULT_MAXIMUM_LEVEL;
    if (defined(providerMax)) {
      maximumLevel = providerMax;
    }
    if (isFiniteNumber(spec.maximumLevel)) {
      maximumLevel = defined(providerMax)
        ? Math.min(spec.maximumLevel, providerMax)
        : spec.maximumLevel;
    }
    var minimumLevel = 0;
    if (defined(providerMin)) {
      minimumLevel = providerMin;
    }
    if (isFiniteNumber(spec.minimumLevel)) {
      minimumLevel = Math.max(minimumLevel, spec.minimumLevel);
    }
    return {
      ready: !defined(provider) || providerReady(provider),
      maximumLevel: maximumLevel,
      minimumLevel: minimumLevel,
      tileWidth: defined(providerW) ? providerW : finiteOr(spec.tileWidth, TILE_PIXELS),
      tileHeight: defined(providerH) ? providerH : finiteOr(spec.tileHeight, TILE_PIXELS),
      rectangle: providerRectangle(provider),
    };
  }

  function jpegUrl(url) {
    return typeof url === "string" && /\.jpe?g(\?|#|$)/i.test(url);
  }

  function makeProvider(spec) {
    var Cesium = root.Cesium;
    if (
      !defined(Cesium) ||
      typeof Cesium.UrlTemplateImageryProvider !== "function" ||
      typeof Cesium.WebMercatorTilingScheme !== "function"
    ) {
      throw fail("CesiumJS 1.128 is required to build a UrlTemplateImageryProvider.");
    }
    var options = {
      url: spec.url,
      tilingScheme: new Cesium.WebMercatorTilingScheme(),
      enablePickFeatures: false,
      tileWidth: finiteOr(spec.tileWidth, TILE_PIXELS),
      tileHeight: finiteOr(spec.tileHeight, TILE_PIXELS),
      hasAlphaChannel: !jpegUrl(spec.url),
    };
    if (defined(spec.credit)) {
      options.credit = spec.credit;
    }
    if (isFiniteNumber(spec.maximumLevel)) {
      options.maximumLevel = spec.maximumLevel;
    }
    if (isFiniteNumber(spec.minimumLevel)) {
      options.minimumLevel = spec.minimumLevel;
    }
    return new Cesium.UrlTemplateImageryProvider(options);
  }

  function destroyMesh(mesh) {
    if (!defined(mesh) || typeof mesh.destroy !== "function") {
      return;
    }
    if (typeof mesh.isDestroyed === "function" && mesh.isDestroyed()) {
      return;
    }
    try {
      mesh.destroy();
    } catch (ignore) {}
  }

  function tileKey(z, x, y) {
    return z + "/" + x + "/" + y;
  }

  function clockNow() {
    if (defined(root.performance) && typeof root.performance.now === "function") {
      return root.performance.now();
    }
    return Date.now();
  }

  function retryDelay(attempts) {
    var exp = attempts - 1;
    if (exp < 0) {
      exp = 0;
    }
    if (exp > 6) {
      exp = 6;
    }
    var delay = RETRY_BASE_MS * Math.pow(2, exp);
    if (delay > RETRY_MAX_MS) {
      return RETRY_MAX_MS;
    }
    return delay;
  }

  // Map iteration order is oldest first. A hit deletes and reinserts, so the
  // key that was used last sits at the end. keep() pins an entry.
  function evictLeastRecent(map, max, keep) {
    if (!(max >= 0) || map.size <= max) {
      return 0;
    }
    var victims = [];
    map.forEach(function (entry, key) {
      if (typeof keep === "function" && keep(key, entry)) {
        return;
      }
      victims.push(key);
    });
    var removed = 0;
    var n = 0;
    while (map.size > max && n < victims.length) {
      map.delete(victims[n]);
      removed += 1;
      n += 1;
    }
    return removed;
  }

  function cacheTouch(map, key) {
    var entry = map.get(key);
    if (!defined(entry)) {
      return undefined;
    }
    map.delete(key);
    map.set(key, entry);
    return entry;
  }

  function levelAllowed(session, level) {
    var limits = session.limits;
    if (!defined(limits)) {
      return level >= 0 && level <= DEFAULT_MAXIMUM_LEVEL;
    }
    return level >= limits.minimumLevel && level <= limits.maximumLevel;
  }

  // Child UVs run 0..1 across that tile. st.t is 1 at north because the
  // bitmap is uploaded flipY. The child is cell (dx, dy) of the ancestor,
  // and dy 0 is the north row, which is the high-t half.
  function ancestorPlacement(tileZ, tileX, tileY, ancestorZ, ancestorX, ancestorY) {
    if (!isFiniteNumber(tileZ) || !isFiniteNumber(tileX) || !isFiniteNumber(tileY)) {
      return null;
    }
    if (!isFiniteNumber(ancestorZ) || !isFiniteNumber(ancestorX) || !isFiniteNumber(ancestorY)) {
      return null;
    }
    var k = tileZ - ancestorZ;
    if (k <= 0 || k > 30) {
      return null;
    }
    var span = levelCount(k);
    var dx = tileX - ancestorX * span;
    var dy = tileY - ancestorY * span;
    if (dx < 0 || dy < 0 || dx >= span || dy >= span) {
      return null;
    }
    var scale = 1 / span;
    return {
      scaleX: scale,
      scaleY: scale,
      offsetX: dx * scale,
      offsetY: 1 - dy * scale - scale,
    };
  }

  function findAncestor(session, tile, touch) {
    var z = tile.z;
    var x = tile.x;
    var y = tile.y;
    var guard = 0;
    while (z > 0 && guard < 24) {
      x = Math.floor(x / 2);
      y = Math.floor(y / 2);
      z -= 1;
      guard += 1;
      if (!levelAllowed(session, z)) {
        continue;
      }
      var key = tileKey(z, x, y);
      var entry = session.images.get(key);
      if (!defined(entry) || entry.state !== "ready" || !defined(entry.image)) {
        continue;
      }
      var place = ancestorPlacement(tile.z, tile.x, tile.y, z, x, y);
      if (!defined(place)) {
        continue;
      }
      if (touch) {
        cacheTouch(session.images, key);
      }
      return {
        key: key,
        image: entry.image,
        scale: [place.scaleX, place.scaleY],
        offset: [place.offsetX, place.offsetY],
      };
    }
    return null;
  }

  function ancestorToFetch(session, tile) {
    var z = tile.z;
    var x = tile.x;
    var y = tile.y;
    var guard = 0;
    while (z > 0 && guard < 24) {
      x = Math.floor(x / 2);
      y = Math.floor(y / 2);
      z -= 1;
      guard += 1;
      if (!levelAllowed(session, z)) {
        continue;
      }
      var key = tileKey(z, x, y);
      var entry = session.images.get(key);
      // A ready or in-flight ancestor already covers this branch.
      if (defined(entry) && (entry.state === "ready" || entry.state === "loading")) {
        return null;
      }
      // A failed ancestor stays out of the image map. Walk up while it cools.
      var retry = session.retries.get(key);
      if (defined(retry) && clockNow() < retry.nextTry) {
        continue;
      }
      return { z: z, x: x, y: y, key: key };
    }
    return null;
  }

  function rememberRetry(session, key, error, attempts) {
    var retries = session.retries;
    if (retries.has(key)) {
      retries.delete(key);
    }
    retries.set(key, {
      attempts: attempts,
      nextTry: clockNow() + retryDelay(attempts),
      error: error,
    });
    while (retries.size > MAX_RETRIES) {
      var oldest = retries.keys().next().value;
      retries.delete(oldest);
    }
  }

  function canStart(session, key) {
    var entry = session.images.get(key);
    if (defined(entry) && (entry.state === "loading" || entry.state === "ready")) {
      return false;
    }
    var retry = session.retries.get(key);
    if (defined(retry) && clockNow() < retry.nextTry) {
      return false;
    }
    return true;
  }

  function isBackingOff(session, key) {
    var entry = session.images.get(key);
    if (defined(entry) && (entry.state === "loading" || entry.state === "ready")) {
      return false;
    }
    var retry = session.retries.get(key);
    return defined(retry) && clockNow() < retry.nextTry;
  }

  // ImageBitmap keeps a decoded copy beside the WebGL texture. close()
  // drops that copy. HTMLImageElement has no close method.
  function releaseBitmap(image) {
    if (!defined(image) || typeof image.close !== "function") {
      return;
    }
    try {
      image.close();
    } catch (ignore) {}
  }

  // UrlTemplateImageryProvider forwards the fourth requestImage argument to
  // Resource. Holding that Cesium.Request is what makes cancel real: the
  // promise returned by fetchImage has no cancel method in 1.128.
  // throttle stays off so the provider still issues immediately. The cap
  // of 12 is this module's, not the globe scheduler's.
  function makeTileRequest() {
    var Cesium = root.Cesium;
    if (!defined(Cesium) || typeof Cesium.Request !== "function") {
      return null;
    }
    var type = defined(Cesium.RequestType) ? Cesium.RequestType.IMAGERY : undefined;
    try {
      return new Cesium.Request({
        throttle: false,
        throttleByServer: false,
        type: type,
      });
    } catch (ignore) {
      return null;
    }
  }

  // Cesium assigns Request.cancelFunction when the XHR actually opens, which
  // can be a microtask after requestImage returns. A cancel that already
  // happened has to abort that XHR at the moment the handle appears.
  function armAbort(request) {
    if (!defined(request) || request._flatArmed === true) {
      return;
    }
    request._flatArmed = true;
    var stored = request.cancelFunction;
    function abortNow(fn) {
      if (request.cancelled !== true || request._flatAborted === true || typeof fn !== "function") {
        return;
      }
      request._flatAborted = true;
      try {
        fn();
      } catch (ignore) {}
    }
    try {
      Object.defineProperty(request, "cancelFunction", {
        configurable: true,
        enumerable: true,
        get: function () {
          return stored;
        },
        set: function (fn) {
          stored = fn;
          abortNow(fn);
        },
      });
    } catch (ignore) {}
  }

  // Request.cancel only sets a flag. The scheduler aborts the XHR on its
  // next update, which is the next frame while the globe is still drawing.
  // Calling cancelFunction here aborts an XHR that already exists, and one
  // scheduler update catches a request whose XHR starts a microtask later.
  function abortRequest(request) {
    if (!defined(request) || request.cancelled === true) {
      if (defined(request) && request._flatAborted !== true && typeof request.cancelFunction === "function") {
        request._flatAborted = true;
        try {
          request.cancelFunction();
        } catch (ignore) {}
      }
      return;
    }
    if (typeof request.cancel === "function") {
      try {
        request.cancel();
      } catch (ignore) {}
    } else {
      request.cancelled = true;
    }
    if (request._flatAborted !== true && typeof request.cancelFunction === "function") {
      request._flatAborted = true;
      try {
        request.cancelFunction();
      } catch (ignoreAbort) {}
    }
  }

  var flushingCancels = false;

  function flushCancelledRequests() {
    if (flushingCancels) {
      return;
    }
    var Cesium = root.Cesium;
    var scheduler = defined(Cesium) ? Cesium.RequestScheduler : null;
    if (!defined(scheduler) || typeof scheduler.update !== "function") {
      return;
    }
    flushingCancels = true;
    try {
      scheduler.update();
    } catch (ignore) {
    } finally {
      flushingCancels = false;
    }
  }

  function cancelPending(entry) {
    if (!defined(entry)) {
      return;
    }
    var request = entry.request;
    entry.request = null;
    abortRequest(request);
    var pending = entry.pending;
    entry.pending = null;
    if (defined(pending) && typeof pending.cancel === "function") {
      try {
        pending.cancel();
      } catch (ignore) {}
    }
  }

  function cancelImageLoads(session) {
    session.images.forEach(function (entry) {
      cancelPending(entry);
    });
    flushCancelledRequests();
  }

  function dropImages(session) {
    cancelImageLoads(session);
    session.images.forEach(function (entry) {
      releaseBitmap(entry.image);
      entry.image = null;
      entry.pending = null;
      entry.request = null;
    });
    session.images.clear();
    if (defined(session.retries)) {
      session.retries.clear();
    }
    session.inFlight = 0;
  }

  function dropMeshes(session) {
    session.meshes.forEach(function (mesh) {
      destroyMesh(mesh);
    });
    session.meshes.clear();
  }

  function releaseOwnedProvider(session) {
    var provider = session.provider;
    var owns = session.ownsProvider === true;
    session.provider = null;
    session.ownsProvider = false;
    if (!owns || !defined(provider) || typeof provider.destroy !== "function") {
      return;
    }
    if (typeof provider.isDestroyed === "function" && provider.isDestroyed()) {
      return;
    }
    try {
      provider.destroy();
    } catch (ignore) {
      return;
    }
  }

  function requestRender(session) {
    var viewer = session.viewer;
    if (
      defined(viewer) &&
      defined(viewer.scene) &&
      typeof viewer.scene.requestRender === "function"
    ) {
      viewer.scene.requestRender();
    }
  }

  function viewOrigin(session) {
    var bounds = session.view && session.view.bounds;
    if (!defined(bounds)) {
      return { x: 0, y: 0 };
    }
    return {
      x: (bounds.minX + bounds.maxX) / 2,
      y: (bounds.minY + bounds.maxY) / 2,
    };
  }

  function jobRank(z, x, y, originX, originY) {
    var bounds = tileBounds(z, x, y);
    var lon = (bounds.west + bounds.east) * 0.5;
    var lat = (bounds.south + bounds.north) * 0.5;
    var projected = projectForward(lon, lat);
    if (!projected) {
      return 1e30;
    }
    var dx = projected.x - originX;
    var dy = projected.y - originY;
    return dx * dx + dy * dy;
  }

  function publishTileImage(session, tile) {
    var entry = session.images.get(tile.key);
    tile.fallbackImage = null;
    tile.fallbackKey = null;
    tile.fallbackScale = null;
    tile.fallbackOffset = null;
    if (defined(entry) && (entry.state === "ready" || entry.state === "loading")) {
      cacheTouch(session.images, tile.key);
    }
    if (defined(entry) && entry.state === "ready" && defined(entry.image)) {
      tile.image = entry.image;
      tile.imageState = "ready";
      return;
    }
    var fallback = findAncestor(session, tile, true);
    if (defined(fallback)) {
      tile.fallbackImage = fallback.image;
      tile.fallbackKey = fallback.key;
      tile.fallbackScale = fallback.scale;
      tile.fallbackOffset = fallback.offset;
    }
    tile.image = null;
    if (defined(entry) && entry.state === "loading") {
      // The ancestor mesh covers the tile until its own bitmap arrives.
      tile.imageState = defined(fallback) ? "parent" : "loading";
      return;
    }
    if (isBackingOff(session, tile.key)) {
      // Overview underlay covers a tile that has no ancestor yet.
      tile.imageState = defined(fallback) ? "parent" : "failed";
      return;
    }
    if (defined(fallback)) {
      tile.imageState = "parent";
      return;
    }
    if (session.inFlight >= MAX_IN_FLIGHT) {
      tile.imageState = "queued";
      return;
    }
    tile.imageState = "empty";
  }

  function pumpImages(session) {
    var provider = session.provider;
    var tiles = session.tiles;
    if (!defined(provider) || typeof provider.requestImage !== "function") {
      return;
    }
    if (!defined(session.limits) || !session.limits.ready) {
      return;
    }
    var origin = viewOrigin(session);
    var leafJobs = [];
    var i;
    for (i = 0; i < tiles.length; i++) {
      var tile = tiles[i];
      if (!canStart(session, tile.key)) {
        continue;
      }
      leafJobs.push({
        z: tile.z,
        x: tile.x,
        y: tile.y,
        key: tile.key,
        rank: jobRank(tile.z, tile.x, tile.y, origin.x, origin.y),
      });
    }
    leafJobs.sort(function (a, b) {
      if (a.rank !== b.rank) {
        return a.rank - b.rank;
      }
      return a.z - b.z;
    });
    // Leaves first. The center of the view wins a slot over the rim.
    issueJobs(session, leafJobs);

    // Leaves already took their slots. Anything still uncovered borrows a
    // parent request: a failed tile, a tile waiting on its clock, or a tile
    // that has not started because the cap was full. The Blue Marble underlay
    // is what shows until that parent image arrives.
    var coverJobs = [];
    var seen = {};
    for (i = 0; i < tiles.length; i++) {
      var coverTile = tiles[i];
      var own = session.images.get(coverTile.key);
      if (defined(own) && own.state === "ready") {
        continue;
      }
      if (defined(findAncestor(session, coverTile, false))) {
        continue;
      }
      var ancestor = ancestorToFetch(session, coverTile);
      if (!defined(ancestor) || seen[ancestor.key]) {
        continue;
      }
      seen[ancestor.key] = true;
      ancestor.rank = jobRank(ancestor.z, ancestor.x, ancestor.y, origin.x, origin.y);
      coverJobs.push(ancestor);
    }
    coverJobs.sort(function (a, b) {
      if (a.rank !== b.rank) {
        return a.rank - b.rank;
      }
      return a.z - b.z;
    });
    issueJobs(session, coverJobs);

    for (i = 0; i < tiles.length; i++) {
      publishTileImage(session, tiles[i]);
    }
    trimImages(session);
  }

  function issueJobs(session, jobs) {
    // A request that settles inside this loop must not free its slot for
    // another start. Otherwise a synchronous provider bursts past the cap.
    var budget = MAX_IN_FLIGHT - session.inFlight;
    if (budget < 1) {
      return;
    }
    var started = 0;
    var i;
    for (i = 0; i < jobs.length; i++) {
      if (started >= budget || session.inFlight >= MAX_IN_FLIGHT) {
        return;
      }
      var job = jobs[i];
      var result = startImage(session, job.z, job.x, job.y, job.key);
      // The provider's own scheduler said not this frame. Stop issuing.
      if (result === "throttled") {
        return;
      }
      if (result === "started") {
        started += 1;
      }
    }
  }

  function startImage(session, z, x, y, key) {
    if (session.inFlight >= MAX_IN_FLIGHT) {
      return "capped";
    }
    if (!levelAllowed(session, z)) {
      return "skip";
    }
    var existing = session.images.get(key);
    if (defined(existing) && (existing.state === "loading" || existing.state === "ready")) {
      return "skip";
    }
    var retry = session.retries.get(key);
    var attempts = 0;
    if (defined(retry)) {
      if (clockNow() < retry.nextTry) {
        return "skip";
      }
      attempts = retry.attempts;
    }
    var provider = session.provider;
    var generation = session.generation;
    var request = makeTileRequest();
    armAbort(request);
    var entry = { state: "loading", image: null, pending: null, request: request };
    session.images.delete(key);
    session.images.set(key, entry);
    session.inFlight += 1;
    var pending;
    try {
      // Provider fetches the Web Mercator bitmap. No canvas resample.
      // The Request is the handle destroy uses to abort the XHR.
      pending = defined(request)
        ? provider.requestImage(x, y, z, request)
        : provider.requestImage(x, y, z);
    } catch (error) {
      cancelPending(entry);
      session.inFlight = Math.max(0, session.inFlight - 1);
      session.images.delete(key);
      rememberRetry(session, key, error, attempts + 1);
      return "started";
    }
    if (!defined(pending)) {
      // Cesium returns undefined when its request scheduler declines.
      // That is not a failed tile. The next frame asks again.
      cancelPending(entry);
      session.inFlight = Math.max(0, session.inFlight - 1);
      session.images.delete(key);
      return "throttled";
    }
    if (typeof pending.then !== "function") {
      entry.image = pending;
      entry.state = "ready";
      session.inFlight = Math.max(0, session.inFlight - 1);
      session.retries.delete(key);
      return "started";
    }
    entry.pending = pending;
    var settled = false;
    function finish(ok, image, error) {
      if (settled) {
        return;
      }
      settled = true;
      settleImage(session, generation, key, entry, ok, image, error, attempts);
    }
    pending.then(
      function (image) {
        finish(true, image, null);
      },
      function (error) {
        finish(false, null, error);
      },
    );
    return "started";
  }

  function settleImage(session, generation, key, entry, ok, image, error, attempts) {
    // A destroy or a basemap switch already retired this fetch. Drop the
    // bitmap so it cannot become a texture on a later visit.
    if (session.closed || session.generation !== generation) {
      releaseBitmap(image);
      return;
    }
    if (session.images.get(key) !== entry) {
      session.inFlight = Math.max(0, session.inFlight - 1);
      releaseBitmap(image);
      return;
    }
    session.inFlight = Math.max(0, session.inFlight - 1);
    entry.pending = null;
    if (ok && defined(image)) {
      entry.image = image;
      entry.state = "ready";
      session.retries.delete(key);
      cacheTouch(session.images, key);
    } else {
      session.images.delete(key);
      rememberRetry(session, key, error, attempts + 1);
    }
    requestRender(session);
  }

  function trimImages(session) {
    var pin = {};
    var tiles = session.tiles;
    var i;
    for (i = 0; i < tiles.length; i++) {
      pin[tiles[i].key] = true;
      if (defined(tiles[i].fallbackKey)) {
        pin[tiles[i].fallbackKey] = true;
      }
    }
    evictLeastRecent(session.images, MAX_IMAGE_CACHE, function (key, entry) {
      if (defined(entry) && entry.state === "loading") {
        return true;
      }
      return pin[key] === true;
    });
  }

  function meshSourceKey(tile) {
    if (tile.imageState === "ready" && defined(tile.image)) {
      return "own:" + tile.key;
    }
    if (defined(tile.fallbackKey) && defined(tile.fallbackImage)) {
      return "parent:" + tile.fallbackKey + ":" + tile.key;
    }
    return null;
  }

  function trimMeshes(session, live) {
    if (session.meshes.size <= MAX_MESH_CACHE) {
      return;
    }
    var victims = [];
    session.meshes.forEach(function (mesh, key) {
      if (live[key]) {
        return;
      }
      victims.push(key);
    });
    var n = 0;
    while (session.meshes.size > MAX_MESH_CACHE && n < victims.length) {
      destroyMesh(session.meshes.get(victims[n]));
      session.meshes.delete(victims[n]);
      n += 1;
    }
  }

  function syncMeshes(session, viewer, tiles, show) {
    var live = {};
    var i;
    for (i = 0; i < tiles.length; i++) {
      var tile = tiles[i];
      var sourceKey = meshSourceKey(tile);
      var cached = session.meshes.get(tile.key);
      if (defined(cached) && cached.sourceKey !== sourceKey) {
        destroyMesh(cached);
        session.meshes.delete(tile.key);
        cached = undefined;
      }
      if (!defined(cached) && show && defined(sourceKey)) {
        var mesh = api.createTileMesh(viewer, tile);
        if (defined(mesh)) {
          mesh.sourceKey = sourceKey;
          session.meshes.set(tile.key, mesh);
          cached = mesh;
        }
      }
      if (defined(cached)) {
        session.meshes.delete(tile.key);
        session.meshes.set(tile.key, cached);
        if (typeof cached.show !== "undefined") {
          cached.show = show;
        }
        tile.mesh = cached;
      } else {
        tile.mesh = null;
      }
      live[tile.key] = true;
    }
    session.meshes.forEach(function (mesh, key) {
      if (!live[key] && defined(mesh) && typeof mesh.show !== "undefined") {
        mesh.show = false;
      }
    });
    trimMeshes(session, live);
  }

  function watchReady(session, provider) {
    if (!defined(provider) || providerReady(provider)) {
      return;
    }
    var generation = session.generation;
    var done = function () {
      if (session.generation !== generation || sessions.get(session.viewer) !== session) {
        return;
      }
      session.limits = mergedLimits(session.spec, session.provider);
      session.viewKey = "";
      update(session.viewer);
    };
    if (defined(provider.readyPromise) && typeof provider.readyPromise.then === "function") {
      provider.readyPromise.then(done, function () {});
    }
  }

  function isFlatView(viewer) {
    var scene = viewer.scene;
    if (!defined(scene)) {
      return false;
    }
    if (scene.mode === sceneMode("MORPHING", 0)) {
      return false;
    }
    var projection = scene.mapProjection;
    if (!defined(projection) || projection.flat !== true) {
      return false;
    }
    return scene.mode === sceneMode("SCENE2D", 2);
  }

  function bufferSize(scene) {
    var width = scene.drawingBufferWidth;
    var height = scene.drawingBufferHeight;
    if (width > 0 && height > 0) {
      return { width: width, height: height };
    }
    var canvas = scene.canvas;
    if (!defined(canvas)) {
      return null;
    }
    var ratio = scene.pixelRatio > 0 ? scene.pixelRatio : 1;
    width = canvas.clientWidth * ratio;
    height = canvas.clientHeight * ratio;
    if (width > 0 && height > 0) {
      return { width: width, height: height };
    }
    return null;
  }

  function frustumSpan(frustum) {
    if (!defined(frustum)) {
      return null;
    }
    if (
      isFiniteNumber(frustum.left) &&
      isFiniteNumber(frustum.right) &&
      isFiniteNumber(frustum.bottom) &&
      isFiniteNumber(frustum.top) &&
      frustum.right > frustum.left &&
      frustum.top > frustum.bottom
    ) {
      return {
        left: frustum.left,
        right: frustum.right,
        bottom: frustum.bottom,
        top: frustum.top,
      };
    }
    if (isFiniteNumber(frustum.width) && frustum.width > 0) {
      var aspect = frustum.aspectRatio > 0 ? frustum.aspectRatio : 1;
      var halfW = frustum.width * 0.5;
      var halfH = halfW / aspect;
      return { left: -halfW, right: halfW, bottom: -halfH, top: halfH };
    }
    return null;
  }

  // Axis-aligned bounds of the orthographic rectangle in disc meters.
  // Flat mode locks right to +X and up to +Y. A twisted basis still contributes
  // its four corners, and the bounds overscan that rotated rectangle.
  function viewBounds(camera, span) {
    var position = camera.position;
    var px = defined(position) && isFiniteNumber(position.x) ? position.x : 0;
    var py = defined(position) && isFiniteNumber(position.y) ? position.y : 0;
    var right = camera.right;
    var up = camera.up;
    var rx = defined(right) && isFiniteNumber(right.x) ? right.x : 1;
    var ry = defined(right) && isFiniteNumber(right.y) ? right.y : 0;
    var ux = defined(up) && isFiniteNumber(up.x) ? up.x : 0;
    var uy = defined(up) && isFiniteNumber(up.y) ? up.y : 1;
    // Tilted disc (FlatEarth.setDiscTilt): follow each corner ray down to the map
    // plane. Straight down the direction has no x / y and this adds nothing.
    var pz = defined(position) && isFiniteNumber(position.z) ? position.z : 0;
    var rz = defined(right) && isFiniteNumber(right.z) ? right.z : 0;
    var uz = defined(up) && isFiniteNumber(up.z) ? up.z : 0;
    var dir = camera.direction;
    var dx = defined(dir) && isFiniteNumber(dir.x) ? dir.x : 0;
    var dy = defined(dir) && isFiniteNumber(dir.y) ? dir.y : 0;
    var dz = defined(dir) && isFiniteNumber(dir.z) ? dir.z : -1;
    var tilted = dz < -1e-9 && (dx !== 0 || dy !== 0);
    var hs = [span.left, span.right];
    var vs = [span.bottom, span.top];
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    var i;
    var j;
    for (i = 0; i < 2; i++) {
      for (j = 0; j < 2; j++) {
        var x = px + hs[i] * rx + vs[j] * ux;
        var y = py + hs[i] * ry + vs[j] * uy;
        if (tilted) {
          var l = -(pz + hs[i] * rz + vs[j] * uz) / dz;
          x += l * dx;
          y += l * dy;
        }
        if (x < minX) {
          minX = x;
        }
        if (y < minY) {
          minY = y;
        }
        if (x > maxX) {
          maxX = x;
        }
        if (y > maxY) {
          maxY = y;
        }
      }
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function readFrustum(viewer) {
    if (!isFlatView(viewer)) {
      return null;
    }
    var scene = viewer.scene;
    var camera = scene.camera;
    if (!defined(camera)) {
      return null;
    }
    var span = frustumSpan(camera.frustum);
    var size = bufferSize(scene);
    if (!defined(span) || !defined(size)) {
      return null;
    }
    var bounds = viewBounds(camera, span);
    var mppX = (span.right - span.left) / size.width;
    var mppY = (span.top - span.bottom) / size.height;
    return {
      minX: bounds.minX,
      minY: bounds.minY,
      maxX: bounds.maxX,
      maxY: bounds.maxY,
      pixelSize: Math.min(mppX, mppY),
      widthPx: size.width,
      heightPx: size.height,
    };
  }

  function viewSignature(frustum, limits, generation) {
    var step = Math.max(frustum.pixelSize * 0.25, 1);
    function q(value) {
      return Math.round(value / step);
    }
    return [
      generation,
      limits.maximumLevel,
      limits.minimumLevel,
      limits.tileWidth,
      limits.tileHeight,
      q(frustum.minX),
      q(frustum.minY),
      q(frustum.maxX),
      q(frustum.maxY),
      Math.round(frustum.widthPx),
      Math.round(frustum.heightPx),
    ].join(":");
  }

  function publish(session, selection) {
    selection.basemap = session.spec && session.spec.id;
    session.view = selection;
    session.tiles = selection.tiles;
  }

  function idle(session) {
    publish(session, emptySelection({ flat: false, basemap: session.spec ? session.spec.id : null }));
    syncMeshes(session, session.viewer, [], false);
    syncDiscFill(session, false);
  }

  function update(viewer) {
    var session = sessions.get(viewer);
    if (!defined(session)) {
      throw fail("FlatEarthTiles.attach(viewer, basemap) has not been called.");
    }
    if (defined(viewer.isDestroyed) && viewer.isDestroyed()) {
      destroy(viewer);
      return emptySelection({ flat: false });
    }
    if (!isFlatView(viewer)) {
      if (session.view && session.view.flat) {
        idle(session);
      }
      return session.view;
    }
    var frustum = readFrustum(viewer);
    if (!defined(frustum)) {
      publish(session, emptySelection({ basemap: session.spec.id }));
      return session.view;
    }
    var limits = session.limits;
    var signature = viewSignature(frustum, limits, session.generation);
    if (signature !== session.viewKey) {
      var selection = selectTiles({
        minX: frustum.minX,
        minY: frustum.minY,
        maxX: frustum.maxX,
        maxY: frustum.maxY,
        pixelSize: frustum.pixelSize,
        widthPx: frustum.widthPx,
        heightPx: frustum.heightPx,
        maximumLevel: limits.maximumLevel,
        minimumLevel: limits.minimumLevel,
        tileWidth: limits.tileWidth,
        tileHeight: limits.tileHeight,
        template: session.spec.url,
        rectangle: limits.rectangle,
      });
      publish(session, selection);
      session.viewKey = signature;
    }
    // Global Status integration (Dec 15): while a full-disc opaque map overlay (Gleason
    // 1892, 1943 Air Map) is on, the basemap is hidden and not fetched, so no tile of any
    // level can show through the overlay at any zoom.
    var shown = !session.hidden;
    if (shown) pumpImages(session);
    syncMeshes(session, viewer, session.tiles, shown);
    syncDiscFill(session, shown);
    return session.view;
  }

  function setHidden(viewer, hidden) {
    var session = sessions.get(viewer);
    if (!defined(session)) return false;
    hidden = !!hidden;
    if (session.hidden === hidden) return true;
    session.hidden = hidden;
    session.viewKey = "";
    if (hidden) {
      session.meshes.forEach(function (mesh) { if (defined(mesh) && typeof mesh.show !== "undefined") mesh.show = false; });
      syncDiscFill(session, false);
    }
    requestRender(session);
    return true;
  }

  function bindTick(session, viewer) {
    if (defined(session.removeTick)) {
      return;
    }
    var scene = viewer.scene;
    if (!defined(scene) || !defined(scene.preRender) || typeof scene.preRender.addEventListener !== "function") {
      return;
    }
    session.onTick = function () {
      if (sessions.get(viewer) !== session) {
        return;
      }
      update(viewer);
    };
    var remover = scene.preRender.addEventListener(session.onTick);
    if (typeof remover === "function") {
      session.removeTick = remover;
      return;
    }
    session.removeTick = function () {
      if (typeof scene.preRender.removeEventListener === "function") {
        scene.preRender.removeEventListener(session.onTick);
      }
    };
  }

  function requireViewer(viewer) {
    if (!defined(viewer) || !defined(viewer.scene)) {
      throw fail("viewer is required");
    }
  }

  /**
   * Start selecting Web Mercator tiles for this viewer. basemap is a live id
   * (satellite, streets, night, and the other XYZ ids), a {z}/{x}/{y} template,
   * a Cesium ImageryProvider, or { id, url, provider, maximumLevel, credit }.
   * The listener recomputes the set from the flat-mode frustum. 3D, 2.5D, and
   * 2D leave the set empty and do not request tiles. The image LRU, the
   * 12-request cap, and setBasemap belong to the session this creates.
   */
  function attach(viewer, basemap) {
    requireViewer(viewer);
    if (!defined(basemap)) {
      throw fail("basemap is required");
    }
    var session = sessions.get(viewer);
    if (!defined(session)) {
      session = {
        viewer: viewer,
        generation: 0,
        spec: null,
        provider: null,
        limits: null,
        tiles: [],
        view: emptySelection({ flat: false }),
        viewKey: "",
        images: new Map(),
        meshes: new Map(),
        retries: new Map(),
        inFlight: 0,
        ownsProvider: false,
        onTick: null,
        removeTick: null,
        overviewImage: null,
        overviewState: "empty",
        overviewTexture: null,
        overviewRequest: null,
        overviewToken: 0,
        textureToken: 0,
        underlay: null,
        northCap: null,
        southCap: null,
        capKey: "",
        closed: false,
        destroying: false,
      };
      sessions.set(viewer, session);
      bindTick(session, viewer);
    }
    setBasemap(viewer, basemap);
    return session.view;
  }

  function sameSpec(a, b) {
    if (!defined(a) || !defined(b)) {
      return false;
    }
    if (defined(a.url) || defined(b.url)) {
      return (
        a.url === b.url &&
        finiteOr(a.maximumLevel, -1) === finiteOr(b.maximumLevel, -1) &&
        a.provider === b.provider
      );
    }
    return defined(a.provider) && a.provider === b.provider;
  }

  function setBasemap(viewer, basemap) {
    requireViewer(viewer);
    var session = sessions.get(viewer);
    if (!defined(session)) {
      throw fail("FlatEarthTiles.attach(viewer, basemap) has not been called.");
    }
    var spec = resolveBasemap(basemap);
    if (defined(session.spec) && sameSpec(session.spec, spec) && defined(session.provider)) {
      return update(viewer);
    }
    var provider = spec.provider;
    var ownsProvider = !defined(provider);
    if (!defined(provider)) {
      provider = makeProvider(spec);
    }
    assertWebMercator(provider);
    // Bump before cancel so a synchronous abort cannot refill the old cache.
    session.generation += 1;
    cancelImageLoads(session);
    session.spec = spec;
    if (session.provider !== provider) {
      releaseOwnedProvider(session);
    }
    session.provider = provider;
    session.ownsProvider = ownsProvider;
    session.limits = mergedLimits(spec, provider);
    session.viewKey = "";
    dropImages(session);
    dropMeshes(session);
    // The Blue Marble overview stays. Old Web Mercator tiles do not.
    watchReady(session, provider);
    requestRender(session);
    return update(viewer);
  }

  /**
   * Release the disc's WebGL resources and pending fetches for this viewer.
   * Primitives, tile textures, the Blue Marble overview texture, and vertex
   * buffers are destroyed. In-flight tile requests are cancelled and the
   * overview download is aborted. Safe to call twice. The next attach starts
   * a new session, so a return to flat does not keep the previous GPU objects.
   * The one shared disc shader stays on the context.
   */
  function destroy(viewer) {
    if (!defined(viewer)) {
      return;
    }
    var session;
    try {
      session = sessions.get(viewer);
    } catch (ignore) {
      return;
    }
    if (!defined(session) || session.destroying === true) {
      return;
    }
    // closed stops a late onload from uploading. generation retires a fetch
    // that ignores cancel. The listener is removed before any GPU object so
    // this turn cannot rebuild what it is freeing.
    session.destroying = true;
    session.closed = true;
    session.generation += 1;
    if (typeof session.removeTick === "function") {
      try {
        session.removeTick();
      } catch (ignoreTick) {}
    }
    session.removeTick = null;
    session.onTick = null;
    try {
      cancelImageLoads(session);
    } catch (ignoreLoads) {}
    try {
      dropImages(session);
    } catch (ignoreImages) {}
    try {
      dropMeshes(session);
    } catch (ignoreMeshes) {}
    try {
      destroyDisc(session);
    } catch (ignoreDisc) {}
    try {
      releaseOwnedProvider(session);
    } catch (ignoreProvider) {}
    var oldTiles = session.tiles;
    if (Array.isArray(oldTiles)) {
      var ti;
      for (ti = 0; ti < oldTiles.length; ti++) {
        var tile = oldTiles[ti];
        if (!defined(tile)) {
          continue;
        }
        tile.mesh = null;
        tile.image = null;
        tile.fallbackImage = null;
      }
      oldTiles.length = 0;
    }
    session.tiles = [];
    session.view = emptySelection({ flat: false });
    session.viewKey = "";
    session.spec = null;
    session.limits = null;
    session.provider = null;
    session.ownsProvider = false;
    sessions.delete(viewer);
  }

  function visibleTiles(viewer) {
    var session = sessions.get(viewer);
    if (!defined(session)) {
      return [];
    }
    return session.tiles;
  }

  function currentView(viewer) {
    var session = sessions.get(viewer);
    if (!defined(session)) {
      return null;
    }
    return session.view;
  }

  /*
   * Disc meshes. Web Mercator tiles are refined in UV, then every vertex is
   * projected with the preamble formula. Caps and the overview are rings on
   * the Blue Marble disc. They are not run through the reprojector.
   *
   * The insert loop is the MIT RasterReprojector (developmentseed/raster-reproject,
   * itself adapted from mapbox/delatin, ISC): centroid and three edge midpoints,
   * output-pixel error, legalize in UV. Two disc rules sit on top of that loop.
   * A sample on the tile rectangle is not inserted, so the 16×16 edge stays put
   * (the stock loop would split it). A corner outside the disc skips the loop,
   * keeps the dense grid, and drops triangles that touch it (deck.gl-raster PR 636).
   * An image that crosses ±180 is unwrapped with nearestCopy / unwrapAlong and
   * cut on the antimeridian ray before that loop (PR 703). AEQD x is not shifted
   * by a map width. The z=0 tile is two hemispheres, because both side edges
   * are that ray.
   */

  var SAMPLE_B = [1 / 3, 1 / 3, 1 / 3, 0.5, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0.5];

  function projectForward(longitude, latitude) {
    var lon = longitude;
    var pi = Math.PI;
    // +π and −π are one ray. Snap only that pair so both tile edges share
    // one sin/cos argument. Every other longitude uses the formula as written.
    var k = Math.round(lon / pi);
    if ((k & 1) !== 0 && Math.abs(lon - k * pi) <= 1e-8) {
      lon = pi;
    }
    var c = pi / 2 - latitude;
    var x = R * c * Math.sin(lon);
    var y = -R * c * Math.cos(lon);
    var r2 = x * x + y * y;
    var limit = RIM + 1e-4;
    if (r2 > limit * limit) {
      return null;
    }
    if (r2 > RIM * RIM) {
      var scale = RIM / Math.sqrt(r2);
      x *= scale;
      y *= scale;
    }
    return { x: x, y: y, z: 0 };
  }

  function nearestCopy(value, target) {
    return value + TWO_PI * Math.round((target - value) / TWO_PI);
  }

  // Walk from the image center toward (u, v). Each step snaps the source
  // longitude onto the copy nearest the running sample, so a corner stored
  // as −170° arrives on the same turn as a center near 180°.
  function unwrapAlong(lonAt, u, v, originU, originV, originLon) {
    var steps = 16;
    var lon = originLon;
    var i;
    for (i = 1; i <= steps; i++) {
      var t = i / steps;
      var su = originU + (u - originU) * t;
      var sv = originV + (v - originV) * t;
      lon = nearestCopy(lonAt(su, sv), lon);
    }
    return lon;
  }

  function wrapToPi(lon) {
    var y = (lon + Math.PI) % TWO_PI;
    if (y < 0) {
      y += TWO_PI;
    }
    return y - Math.PI;
  }

  function sourceLongitude(west, east, u) {
    var span = east >= west ? east - west : east + TWO_PI - west;
    if (span >= TWO_PI - 1e-8) {
      return wrapToPi(-Math.PI + u * TWO_PI);
    }
    return wrapToPi(west + u * span);
  }

  function tilePieces(west, east) {
    var span = east >= west ? east - west : east + TWO_PI - west;
    if (!(span > 0)) {
      return [{ u0: 0, u1: 1, lon0: west, lon1: west }];
    }
    // Both side edges are the upward ray. One rectangle has a zero-length edge.
    if (span >= TWO_PI - 1e-8) {
      return [
        { u0: 0, u1: 0.5, lon0: -Math.PI, lon1: 0 },
        { u0: 0.5, u1: 1, lon0: 0, lon1: Math.PI },
      ];
    }
    function lonAt(u) {
      return sourceLongitude(west, east, u);
    }
    var origin = lonAt(0.5);
    var lonWest = unwrapAlong(lonAt, 0, 0.5, 0.5, 0.5, origin);
    var lonEast = unwrapAlong(lonAt, 1, 0.5, 0.5, 0.5, origin);
    if (lonEast < lonWest) {
      lonEast += TWO_PI;
    }
    if (lonEast < lonWest) {
      lonEast += TWO_PI;
    }
    var pieces = [];
    var cursorLon = lonWest;
    var cursorU = 0;
    var k = Math.ceil((lonWest - Math.PI) / TWO_PI - 1e-12);
    var cut = Math.PI + TWO_PI * k;
    var guard = 0;
    while (cut <= lonWest + 1e-9 && guard < 8) {
      k += 1;
      cut = Math.PI + TWO_PI * k;
      guard += 1;
    }
    while (cut < lonEast - 1e-9 && pieces.length < 8) {
      var uCut = (cut - lonWest) / (lonEast - lonWest);
      pieces.push({ u0: cursorU, u1: uCut, lon0: cursorLon, lon1: cut });
      cursorU = uCut;
      cursorLon = cut;
      k += 1;
      cut = Math.PI + TWO_PI * k;
    }
    pieces.push({ u0: cursorU, u1: 1, lon0: cursorLon, lon1: lonEast });
    return pieces;
  }

  function mercatorLimit(latitude, other) {
    var merc = latitudeToMercator(latitude);
    if (defined(merc)) {
      return merc;
    }
    if (latitude >= MERCATOR_LATITUDE - 1e-8) {
      return Math.PI;
    }
    if (latitude <= -MERCATOR_LATITUDE + 1e-8) {
      return -Math.PI;
    }
    return other;
  }

  function tileMercatorSpan(tile) {
    if (isFiniteNumber(tile.z) && isFiniteNumber(tile.y) && tile.z >= 0 && tile.y >= 0) {
      var n = levelCount(tile.z);
      if (tile.y < n) {
        return {
          north: Math.PI * (1 - (2 * tile.y) / n),
          south: Math.PI * (1 - (2 * (tile.y + 1)) / n),
        };
      }
    }
    var north = mercatorLimit(tile.north, undefined);
    var south = mercatorLimit(tile.south, undefined);
    if (!defined(north) || !defined(south)) {
      return null;
    }
    return { north: north, south: south };
  }

  function mercatorProjector(piece, northMerc, southMerc) {
    var dlon = piece.lon1 - piece.lon0;
    var dmerc = southMerc - northMerc;
    return function (u, v) {
      var lon = piece.lon0 + u * dlon;
      lon = nearestCopy(lon, piece.lon0 + u * dlon);
      var mercY = northMerc + v * dmerc;
      if (mercY > Math.PI) {
        if (mercY > Math.PI + 1e-6) {
          return null;
        }
        mercY = Math.PI;
      } else if (mercY < -Math.PI) {
        if (mercY < -Math.PI - 1e-6) {
          return null;
        }
        mercY = -Math.PI;
      }
      return projectForward(lon, mercatorToLatitude(mercY));
    };
  }

  function onOuter(u, v) {
    // Keep inserts off the shared edge. A closer sample rounds onto 0 or 1 in
    // the float32 UV buffer and splits that edge on one tile only.
    var margin = 1e-5;
    return u <= margin || v <= margin || u >= 1 - margin || v >= 1 - margin;
  }

  function orient2(ax, ay, bx, by, cx, cy) {
    return (bx - cx) * (ay - cy) - (by - cy) * (ax - cx);
  }

  function inCircle(ax, ay, bx, by, cx, cy, px, py) {
    var dx = ax - px;
    var dy = ay - py;
    var ex = bx - px;
    var ey = by - py;
    var fx = cx - px;
    var fy = cy - py;
    var ap = dx * dx + dy * dy;
    var bp = ex * ex + ey * ey;
    var cp = fx * fx + fy * fy;
    return dx * (ey * cp - bp * fy) - dy * (ex * cp - bp * fx) + ap * (ex * fy - ey * fx) < 0;
  }

  function mix3(a, b, c, t0, t1, t2) {
    return t0 * a + t1 * b + t2 * c;
  }

  function pixelSizeAt(project, u, v, width, height) {
    var du = 0.5 / width;
    var dv = 0.5 / height;
    var left = project(u - du, v);
    var right = project(u + du, v);
    var up = project(u, v - dv);
    var down = project(u, v + dv);
    if (!left || !right || !up || !down) {
      return 0;
    }
    if (!isFiniteNumber(left.x) || !isFiniteNumber(right.x) || !isFiniteNumber(up.x) || !isFiniteNumber(down.x)) {
      return 0;
    }
    var rx = right.x - left.x;
    var ry = right.y - left.y;
    var dx = down.x - up.x;
    var dy = down.y - up.y;
    return Math.sqrt(Math.abs(rx * dy - ry * dx));
  }

  function measurePixelSize(project, width, height) {
    var center = pixelSizeAt(project, 0.5, 0.5, width, height);
    if (center > 0 && isFiniteNumber(center)) {
      return center;
    }
    var sizes = [];
    var i;
    var j;
    for (i = 0; i <= 4; i++) {
      for (j = 0; j <= 4; j++) {
        var size = pixelSizeAt(project, i / 4, j / 4, width, height);
        if (size > 0 && isFiniteNumber(size)) {
          sizes.push(size);
        }
      }
    }
    if (sizes.length === 0) {
      throw fail("FlatEarthTiles has no source-pixel size for this mesh.");
    }
    sizes.sort(function (a, b) {
      return a - b;
    });
    return sizes[sizes.length >> 1];
  }

  function cornersOutOfDomain(project) {
    var samples = [0, 0, 1, 0, 0, 1, 1, 1];
    var i;
    for (i = 0; i < samples.length; i += 2) {
      var p = project(samples[i], samples[i + 1]);
      if (!p || !isFiniteNumber(p.x) || !isFiniteNumber(p.y)) {
        return true;
      }
    }
    return false;
  }

  function createRefiner(project, width, height) {
    return {
      project: project,
      width: width,
      height: height,
      uvs: [],
      xs: [],
      ys: [],
      triangles: [],
      halfedges: [],
      candidatesU: [],
      candidatesV: [],
      candidatesX: [],
      candidatesY: [],
      queue: [],
      errors: [],
      queueIndex: [],
      pending: [],
      pendingLen: 0,
      pixelSize: 1,
      iterations: 0,
      error: 0,
      skippedRefine: false,
    };
  }

  function queueLess(mesh, i, j) {
    return mesh.errors[i] > mesh.errors[j];
  }

  function queueSwap(mesh, i, j) {
    var pi = mesh.queue[i];
    var pj = mesh.queue[j];
    mesh.queue[i] = pj;
    mesh.queue[j] = pi;
    mesh.queueIndex[pi] = j;
    mesh.queueIndex[pj] = i;
    var err = mesh.errors[i];
    mesh.errors[i] = mesh.errors[j];
    mesh.errors[j] = err;
  }

  function queueUp(mesh, j0) {
    var j = j0;
    while (true) {
      var i = (j - 1) >> 1;
      if (i === j || !queueLess(mesh, j, i)) {
        break;
      }
      queueSwap(mesh, i, j);
      j = i;
    }
  }

  function queueDown(mesh, i0, n) {
    var i = i0;
    while (true) {
      var j1 = 2 * i + 1;
      if (j1 >= n || j1 < 0) {
        break;
      }
      var j2 = j1 + 1;
      var j = j1;
      if (j2 < n && queueLess(mesh, j2, j1)) {
        j = j2;
      }
      if (!queueLess(mesh, j, i)) {
        break;
      }
      queueSwap(mesh, i, j);
      i = j;
    }
    return i > i0;
  }

  function queuePush(mesh, t, error) {
    var i = mesh.queue.length;
    mesh.queueIndex[t] = i;
    mesh.queue.push(t);
    mesh.errors.push(error);
    queueUp(mesh, i);
  }

  function queuePopBack(mesh) {
    var t = mesh.queue.pop();
    mesh.errors.pop();
    mesh.queueIndex[t] = -1;
    return t;
  }

  function queuePop(mesh) {
    var n = mesh.queue.length - 1;
    queueSwap(mesh, 0, n);
    queueDown(mesh, 0, n);
    return queuePopBack(mesh);
  }

  function queueRemove(mesh, t) {
    var i = mesh.queueIndex[t];
    if (!(i >= 0)) {
      var it = mesh.pending.indexOf(t);
      if (it !== -1) {
        mesh.pending[it] = mesh.pending[mesh.pendingLen - 1];
        mesh.pendingLen -= 1;
      }
      return;
    }
    var n = mesh.queue.length - 1;
    if (n !== i) {
      queueSwap(mesh, i, n);
      if (!queueDown(mesh, i, n)) {
        queueUp(mesh, i);
      }
    }
    queuePopBack(mesh);
  }

  function maxErrorOf(mesh) {
    return mesh.errors.length ? mesh.errors[0] : 0;
  }

  function addPoint(mesh, u, v, exactX, exactY) {
    var index = mesh.uvs.length >> 1;
    mesh.uvs.push(u, v);
    if (isFiniteNumber(exactX) && isFiniteNumber(exactY)) {
      mesh.xs.push(exactX);
      mesh.ys.push(exactY);
      return index;
    }
    var p = mesh.project(u, v);
    if (p && isFiniteNumber(p.x) && isFiniteNumber(p.y)) {
      mesh.xs.push(p.x);
      mesh.ys.push(p.y);
    } else {
      mesh.xs.push(NaN);
      mesh.ys.push(NaN);
    }
    return index;
  }

  function addTriangle(mesh, a, b, c, ab, bc, ca, e) {
    if (!isFiniteNumber(e)) {
      e = mesh.triangles.length;
    }
    var t = e / 3;
    mesh.triangles[e] = a;
    mesh.triangles[e + 1] = b;
    mesh.triangles[e + 2] = c;
    mesh.halfedges[e] = ab;
    mesh.halfedges[e + 1] = bc;
    mesh.halfedges[e + 2] = ca;
    if (ab >= 0) {
      mesh.halfedges[ab] = e;
    }
    if (bc >= 0) {
      mesh.halfedges[bc] = e + 1;
    }
    if (ca >= 0) {
      mesh.halfedges[ca] = e + 2;
    }
    mesh.candidatesU[t] = 0;
    mesh.candidatesV[t] = 0;
    mesh.candidatesX[t] = 0;
    mesh.candidatesY[t] = 0;
    mesh.queueIndex[t] = -1;
    mesh.pending[mesh.pendingLen] = t;
    mesh.pendingLen += 1;
    return e;
  }

  function seedGrid(mesh, n) {
    var denom = n - 1;
    var j;
    var i;
    for (j = 0; j < n; j++) {
      for (i = 0; i < n; i++) {
        var u = i / denom;
        var v = j / denom;
        if (i === 0) {
          u = 0;
        }
        if (j === 0) {
          v = 0;
        }
        if (i === denom) {
          u = 1;
        }
        if (j === denom) {
          v = 1;
        }
        addPoint(mesh, u, v);
      }
    }
    var edgeTo = {};
    function link(p0, p1, he) {
      var key = p0 < p1 ? p0 + ":" + p1 : p1 + ":" + p0;
      if (Object.prototype.hasOwnProperty.call(edgeTo, key)) {
        var other = edgeTo[key];
        mesh.halfedges[he] = other;
        mesh.halfedges[other] = he;
      } else {
        edgeTo[key] = he;
      }
    }
    for (j = 0; j < n - 1; j++) {
      for (i = 0; i < n - 1; i++) {
        var a = j * n + i;
        var b = a + 1;
        var c = a + n;
        var d = c + 1;
        var base = mesh.triangles.length;
        // Same winding as raster-reproject's rectangle seed, which is clockwise
        // in (u, v). inCircle is signed for that order. Emit flips each
        // triangle so the disc is counter-clockwise in azimuthal x, y.
        mesh.triangles.push(a, c, d);
        mesh.halfedges.push(-1, -1, -1);
        link(a, c, base);
        link(c, d, base + 1);
        link(d, a, base + 2);
        base = mesh.triangles.length;
        mesh.triangles.push(a, d, b);
        mesh.halfedges.push(-1, -1, -1);
        link(a, d, base);
        link(d, b, base + 1);
        link(b, a, base + 2);
      }
    }
    var triCount = mesh.triangles.length / 3;
    for (i = 0; i < triCount; i++) {
      mesh.candidatesU[i] = 0;
      mesh.candidatesV[i] = 0;
      mesh.candidatesX[i] = 0;
      mesh.candidatesY[i] = 0;
      mesh.queueIndex[i] = -1;
      mesh.pending[mesh.pendingLen] = i;
      mesh.pendingLen += 1;
    }
  }

  function findCandidate(mesh, t) {
    var a = mesh.triangles[t * 3];
    var b = mesh.triangles[t * 3 + 1];
    var c = mesh.triangles[t * 3 + 2];
    var p0u = mesh.uvs[2 * a];
    var p0v = mesh.uvs[2 * a + 1];
    var p1u = mesh.uvs[2 * b];
    var p1v = mesh.uvs[2 * b + 1];
    var p2u = mesh.uvs[2 * c];
    var p2v = mesh.uvs[2 * c + 1];
    var x0 = mesh.xs[a];
    var y0 = mesh.ys[a];
    var x1 = mesh.xs[b];
    var y1 = mesh.ys[b];
    var x2 = mesh.xs[c];
    var y2 = mesh.ys[c];
    var maxErr = 0;
    var maxU = 0;
    var maxV = 0;
    var maxX = 0;
    var maxY = 0;
    if (!isFiniteNumber(x0) || !isFiniteNumber(y0) || !isFiniteNumber(x1) || !isFiniteNumber(y1) || !isFiniteNumber(x2) || !isFiniteNumber(y2)) {
      mesh.candidatesU[t] = 0;
      mesh.candidatesV[t] = 0;
      mesh.candidatesX[t] = 0;
      mesh.candidatesY[t] = 0;
      queuePush(mesh, t, 0);
      return;
    }
    var s;
    for (s = 0; s < SAMPLE_B.length; s += 3) {
      var t0 = SAMPLE_B[s];
      var t1 = SAMPLE_B[s + 1];
      var t2 = SAMPLE_B[s + 2];
      var su = mix3(p0u, p1u, p2u, t0, t1, t2);
      var sv = mix3(p0v, p1v, p2v, t0, t1, t2);
      // The rectangle edge is the shared 16×16 boundary. Do not chase its bow.
      if (onOuter(su, sv)) {
        continue;
      }
      var gx = mix3(x0, x1, x2, t0, t1, t2);
      var gy = mix3(y0, y1, y2, t0, t1, t2);
      var exact = mesh.project(su, sv);
      if (!exact || !isFiniteNumber(exact.x) || !isFiniteNumber(exact.y)) {
        continue;
      }
      var err = Math.hypot(exact.x - gx, exact.y - gy) / mesh.pixelSize;
      if (err > maxErr) {
        maxErr = err;
        maxU = su;
        maxV = sv;
        maxX = exact.x;
        maxY = exact.y;
      }
    }
    if (
      (maxU === p0u && maxV === p0v) ||
      (maxU === p1u && maxV === p1v) ||
      (maxU === p2u && maxV === p2v)
    ) {
      maxErr = 0;
    }
    mesh.candidatesU[t] = maxU;
    mesh.candidatesV[t] = maxV;
    mesh.candidatesX[t] = maxX;
    mesh.candidatesY[t] = maxY;
    queuePush(mesh, t, maxErr);
  }

  function flushPending(mesh) {
    var i;
    for (i = 0; i < mesh.pendingLen; i++) {
      findCandidate(mesh, mesh.pending[i]);
    }
    mesh.pendingLen = 0;
  }

  function vertexAt(mesh, u, v) {
    var i;
    for (i = 0; i < mesh.uvs.length; i += 2) {
      if (Math.abs(mesh.uvs[i] - u) <= 1e-12 && Math.abs(mesh.uvs[i + 1] - v) <= 1e-12) {
        return true;
      }
    }
    return false;
  }

  function legalize(mesh, a) {
    var b = mesh.halfedges[a];
    if (!(b >= 0)) {
      return;
    }
    var a0 = a - (a % 3);
    var b0 = b - (b % 3);
    var al = a0 + ((a + 1) % 3);
    var ar = a0 + ((a + 2) % 3);
    var bl = b0 + ((b + 2) % 3);
    var br = b0 + ((b + 1) % 3);
    var p0 = mesh.triangles[ar];
    var pr = mesh.triangles[a];
    var pl = mesh.triangles[al];
    var p1 = mesh.triangles[bl];
    var uvs = mesh.uvs;
    if (
      !inCircle(
        uvs[2 * p0],
        uvs[2 * p0 + 1],
        uvs[2 * pr],
        uvs[2 * pr + 1],
        uvs[2 * pl],
        uvs[2 * pl + 1],
        uvs[2 * p1],
        uvs[2 * p1 + 1],
      )
    ) {
      return;
    }
    var hal = mesh.halfedges[al];
    var har = mesh.halfedges[ar];
    var hbl = mesh.halfedges[bl];
    var hbr = mesh.halfedges[br];
    queueRemove(mesh, a0 / 3);
    queueRemove(mesh, b0 / 3);
    var t0 = addTriangle(mesh, p0, p1, pl, -1, hbl, hal, a0);
    var t1 = addTriangle(mesh, p1, p0, pr, t0, har, hbr, b0);
    legalize(mesh, t0 + 1);
    legalize(mesh, t1 + 2);
  }

  function handleCollinear(mesh, pn, a) {
    var a0 = a - (a % 3);
    var al = a0 + ((a + 1) % 3);
    var ar = a0 + ((a + 2) % 3);
    var p0 = mesh.triangles[ar];
    var pr = mesh.triangles[a];
    var pl = mesh.triangles[al];
    var hal = mesh.halfedges[al];
    var har = mesh.halfedges[ar];
    var b = mesh.halfedges[a];
    // A boundary edge stays on the 16×16 lattice. The new vertex is left
    // unused and the original triangle is measured again at error 0.
    if (!(b >= 0)) {
      queuePush(mesh, a0 / 3, 0);
      return;
    }
    var b0 = b - (b % 3);
    var bl = b0 + ((b + 2) % 3);
    var br = b0 + ((b + 1) % 3);
    var p1 = mesh.triangles[bl];
    var hbl = mesh.halfedges[bl];
    var hbr = mesh.halfedges[br];
    queueRemove(mesh, b0 / 3);
    var t0 = addTriangle(mesh, p0, pr, pn, har, -1, -1, a0);
    var t1 = addTriangle(mesh, pr, p1, pn, hbr, -1, t0 + 1, b0);
    var t2 = addTriangle(mesh, p1, pl, pn, hbl, -1, t1 + 1);
    var t3 = addTriangle(mesh, pl, p0, pn, hal, t0 + 2, t2 + 1);
    legalize(mesh, t0);
    legalize(mesh, t1);
    legalize(mesh, t2);
    legalize(mesh, t3);
  }

  function refineStep(mesh) {
    if (mesh.queue.length === 0) {
      return;
    }
    var t = queuePop(mesh);
    var e0 = t * 3;
    var e1 = e0 + 1;
    var e2 = e0 + 2;
    var p0 = mesh.triangles[e0];
    var p1 = mesh.triangles[e1];
    var p2 = mesh.triangles[e2];
    var pu = mesh.candidatesU[t];
    var pv = mesh.candidatesV[t];
    if (onOuter(pu, pv) || vertexAt(mesh, pu, pv)) {
      queuePush(mesh, t, 0);
      return;
    }
    var ax = mesh.uvs[2 * p0];
    var ay = mesh.uvs[2 * p0 + 1];
    var bx = mesh.uvs[2 * p1];
    var by = mesh.uvs[2 * p1 + 1];
    var cx = mesh.uvs[2 * p2];
    var cy = mesh.uvs[2 * p2 + 1];
    if (
      (orient2(ax, ay, bx, by, pu, pv) === 0 && mesh.halfedges[e0] < 0) ||
      (orient2(bx, by, cx, cy, pu, pv) === 0 && mesh.halfedges[e1] < 0) ||
      (orient2(cx, cy, ax, ay, pu, pv) === 0 && mesh.halfedges[e2] < 0)
    ) {
      queuePush(mesh, t, 0);
      return;
    }
    var pn = addPoint(mesh, pu, pv, mesh.candidatesX[t], mesh.candidatesY[t]);
    if (!isFiniteNumber(mesh.xs[pn]) || !isFiniteNumber(mesh.ys[pn])) {
      queuePush(mesh, t, 0);
      return;
    }
    if (orient2(ax, ay, bx, by, pu, pv) === 0) {
      handleCollinear(mesh, pn, e0);
    } else if (orient2(bx, by, cx, cy, pu, pv) === 0) {
      handleCollinear(mesh, pn, e1);
    } else if (orient2(cx, cy, ax, ay, pu, pv) === 0) {
      handleCollinear(mesh, pn, e2);
    } else {
      var h0 = mesh.halfedges[e0];
      var h1 = mesh.halfedges[e1];
      var h2 = mesh.halfedges[e2];
      var t0 = addTriangle(mesh, p0, p1, pn, h0, -1, -1, e0);
      var t1 = addTriangle(mesh, p1, p2, pn, h1, -1, t0 + 1);
      var t2 = addTriangle(mesh, p2, p0, pn, h2, t0 + 2, t1 + 1);
      legalize(mesh, t0);
      legalize(mesh, t1);
      legalize(mesh, t2);
    }
  }

  function refineMesh(project, width, height, maxError, gridN) {
    var mesh = createRefiner(project, width, height);
    mesh.pixelSize = measurePixelSize(project, width, height);
    var ood = cornersOutOfDomain(project);
    seedGrid(mesh, gridN);
    if (ood) {
      // PR 636: do not spend the iteration budget on a corner past the rim.
      mesh.skippedRefine = true;
      mesh.iterations = 0;
      mesh.error = 0;
      return mesh;
    }
    flushPending(mesh);
    var guard = 0;
    while (maxErrorOf(mesh) > maxError && guard < MAX_MESH_ITERATIONS && mesh.uvs.length < 50000) {
      refineStep(mesh);
      flushPending(mesh);
      guard += 1;
    }
    mesh.iterations = guard;
    mesh.error = maxErrorOf(mesh);
    return mesh;
  }

  function emitMesh(mesh, mapU, mapV) {
    var count = mesh.uvs.length >> 1;
    var remap = new Array(count);
    var positions = [];
    var sts = [];
    var uvs = [];
    var i;
    for (i = 0; i < count; i++) {
      var x = mesh.xs[i];
      var y = mesh.ys[i];
      if (!isFiniteNumber(x) || !isFiniteNumber(y)) {
        remap[i] = -1;
        continue;
      }
      var iu = mapU(mesh.uvs[2 * i]);
      var iv = mapV(mesh.uvs[2 * i + 1]);
      remap[i] = positions.length / 3;
      positions.push(x, y, 0);
      uvs.push(iu, iv);
      sts.push(iu, 1 - iv);
    }
    var indices = [];
    var triCount = mesh.triangles.length / 3;
    for (i = 0; i < triCount; i++) {
      var ia = mesh.triangles[i * 3];
      var ib = mesh.triangles[i * 3 + 1];
      var ic = mesh.triangles[i * 3 + 2];
      if (!isFiniteNumber(ia) || !isFiniteNumber(ib) || !isFiniteNumber(ic)) {
        continue;
      }
      var ra = remap[ia];
      var rb = remap[ib];
      var rc = remap[ic];
      if (!(ra >= 0) || !(rb >= 0) || !(rc >= 0)) {
        continue;
      }
      var ax = positions[ra * 3];
      var ay = positions[ra * 3 + 1];
      var bx = positions[rb * 3];
      var by = positions[rb * 3 + 1];
      var cx = positions[rc * 3];
      var cy = positions[rc * 3 + 1];
      if (
        Math.hypot(bx - ax, by - ay) < 1e-3 ||
        Math.hypot(cx - bx, cy - by) < 1e-3 ||
        Math.hypot(ax - cx, ay - cy) < 1e-3
      ) {
        continue;
      }
      var cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (cross < 0) {
        indices.push(ra, rc, rb);
      } else if (cross > 0) {
        indices.push(ra, rb, rc);
      }
    }
    return {
      positions: positions,
      sts: sts,
      uvs: uvs,
      indices: indices,
      iterations: mesh.iterations,
      error: mesh.error,
      skippedRefine: mesh.skippedRefine,
    };
  }

  function packMesh(positions, sts, uvs, indices, extra) {
    var pos = new Float64Array(positions);
    var st = new Float32Array(sts);
    var uv = new Float32Array(uvs);
    var maxIndex = 0;
    var i;
    for (i = 0; i < indices.length; i++) {
      if (indices[i] > maxIndex) {
        maxIndex = indices[i];
      }
    }
    var idx = maxIndex > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    var n = pos.length / 3;
    var cx = 0;
    var cy = 0;
    for (i = 0; i < n; i++) {
      cx += pos[i * 3];
      cy += pos[i * 3 + 1];
    }
    if (n > 0) {
      cx /= n;
      cy /= n;
    }
    var packed = {
      positions: pos,
      sts: st,
      uvs: uv,
      indices: idx,
      centerX: cx,
      centerY: cy,
    };
    if (defined(extra)) {
      var key;
      for (key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key)) {
          packed[key] = extra[key];
        }
      }
    }
    return packed;
  }

  function meshFromProjector(project, options) {
    if (typeof project !== "function") {
      throw fail("project is required");
    }
    var opts = options || {};
    var width = finiteOr(opts.width, TILE_PIXELS);
    var height = finiteOr(opts.height, TILE_PIXELS);
    if (width < 2) {
      width = TILE_PIXELS;
    }
    if (height < 2) {
      height = TILE_PIXELS;
    }
    var gridN = finiteOr(opts.gridN, GRID_N);
    if (gridN < 2) {
      gridN = 2;
    }
    var maxError = finiteOr(opts.maxError, MAX_MESH_ERROR);
    var mapU = typeof opts.mapU === "function" ? opts.mapU : function (u) { return u; };
    var mapV = typeof opts.mapV === "function" ? opts.mapV : function (v) { return v; };
    var mesh = refineMesh(project, width, height, maxError, gridN);
    var emitted = emitMesh(mesh, mapU, mapV);
    if (emitted.indices.length === 0) {
      return null;
    }
    return packMesh(emitted.positions, emitted.sts, emitted.uvs, emitted.indices, {
      iterations: emitted.iterations,
      error: emitted.error,
      skippedRefine: emitted.skippedRefine,
    });
  }

  function geometryCacheKey(tile, width, height) {
    return [
      tile.z,
      tile.x,
      tile.y,
      tile.west,
      tile.south,
      tile.east,
      tile.north,
      width,
      height,
    ].join("|");
  }

  function rememberGeometry(key, value) {
    if (tileGeometryCache.has(key)) {
      tileGeometryCache.delete(key);
    }
    tileGeometryCache.set(key, value);
    if (tileGeometryCache.size > TILE_GEOMETRY_CACHE_MAX) {
      var oldest = tileGeometryCache.keys().next().value;
      tileGeometryCache.delete(oldest);
    }
  }

  function buildTileGeometry(tile, options) {
    if (!defined(tile)) {
      return null;
    }
    var opts = options || {};
    var width = finiteOr(opts.tileWidth, finiteOr(tile.tileWidth, TILE_PIXELS));
    var height = finiteOr(opts.tileHeight, finiteOr(tile.tileHeight, TILE_PIXELS));
    var key = geometryCacheKey(tile, width, height);
    if (tileGeometryCache.has(key)) {
      return tileGeometryCache.get(key);
    }
    var merc = tileMercatorSpan(tile);
    if (!defined(merc)) {
      return null;
    }
    var pieces = tilePieces(tile.west, tile.east);
    var positions = [];
    var sts = [];
    var uvs = [];
    var indices = [];
    var iterations = 0;
    var error = 0;
    var skipped = false;
    var p;
    for (p = 0; p < pieces.length; p++) {
      var piece = pieces[p];
      var project = mercatorProjector(piece, merc.north, merc.south);
      var du = piece.u1 - piece.u0;
      var built = meshFromProjector(project, {
        width: width,
        height: height,
        mapU: function (u) {
          return piece.u0 + u * du;
        },
        mapV: function (v) {
          return v;
        },
      });
      if (!defined(built)) {
        continue;
      }
      var base = positions.length / 3;
      var i;
      for (i = 0; i < built.positions.length; i++) {
        positions.push(built.positions[i]);
      }
      for (i = 0; i < built.sts.length; i++) {
        sts.push(built.sts[i]);
      }
      for (i = 0; i < built.uvs.length; i++) {
        uvs.push(built.uvs[i]);
      }
      for (i = 0; i < built.indices.length; i++) {
        indices.push(built.indices[i] + base);
      }
      iterations += built.iterations;
      if (built.error > error) {
        error = built.error;
      }
      if (built.skippedRefine) {
        skipped = true;
      }
    }
    if (indices.length === 0) {
      return null;
    }
    var packed = packMesh(positions, sts, uvs, indices, {
      iterations: iterations,
      error: error,
      skippedRefine: skipped,
    });
    rememberGeometry(key, packed);
    return packed;
  }

  function uniformLongitudes(count) {
    var out = new Array(count);
    var i;
    for (i = 0; i < count; i++) {
      out[i] = -Math.PI + (TWO_PI * i) / (count - 1);
    }
    out[0] = -Math.PI;
    out[count - 1] = Math.PI;
    return out;
  }

  function ringLon(lon) {
    if (lon >= Math.PI - 1e-8) {
      return Math.PI;
    }
    if (lon <= -Math.PI + 1e-8) {
      return -Math.PI;
    }
    var turns = Math.floor((lon + Math.PI) / TWO_PI);
    var y = lon - turns * TWO_PI;
    if (y >= Math.PI - 1e-8) {
      return Math.PI;
    }
    if (y <= -Math.PI + 1e-8) {
      return -Math.PI;
    }
    return y;
  }

  function lonKey(lon) {
    return Math.round(lon * 1e8);
  }

  function uniqueSorted(values) {
    values.sort(function (a, b) {
      return a - b;
    });
    var out = [];
    var i;
    for (i = 0; i < values.length; i++) {
      if (out.length === 0 || Math.abs(values[i] - out[out.length - 1]) > 1e-8) {
        out.push(values[i]);
      }
    }
    return out;
  }

  // Tile edges that sit on ±85.05112877980659° contribute their own 16
  // longitudes and nothing between them. Gaps between those spans use the
  // N=128 ring. An empty attachment is the uniform ring.
  function capLongitudes(tiles, edge) {
    var target = edge === "north" ? MERCATOR_LATITUDE : -MERCATOR_LATITUDE;
    var samples = [-Math.PI, Math.PI];
    var locked = {};
    var attached = false;
    var i;
    if (tiles && tiles.length) {
      for (i = 0; i < tiles.length; i++) {
        var tile = tiles[i];
        var lat = edge === "north" ? tile.north : tile.south;
        if (Math.abs(lat - target) > 1e-5) {
          continue;
        }
        attached = true;
        var pieces = tilePieces(tile.west, tile.east);
        var p;
        for (p = 0; p < pieces.length; p++) {
          var piece = pieces[p];
          var lons = new Array(GRID_N);
          var s;
          for (s = 0; s < GRID_N; s++) {
            var lon = piece.lon0 + (s / (GRID_N - 1)) * (piece.lon1 - piece.lon0);
            if (s === 0) {
              lon = piece.lon0;
            }
            if (s === GRID_N - 1) {
              lon = piece.lon1;
            }
            lons[s] = ringLon(lon);
            samples.push(lons[s]);
          }
          for (s = 0; s < lons.length - 1; s++) {
            var a = lons[s];
            var b = lons[s + 1];
            if (b < a) {
              var swap = a;
              a = b;
              b = swap;
            }
            locked[lonKey(a) + ":" + lonKey(b)] = true;
          }
        }
      }
    }
    if (!attached) {
      return uniformLongitudes(CAP_N);
    }
    samples = uniqueSorted(samples);
    var step = TWO_PI / (CAP_N - 1);
    var out = [];
    for (i = 0; i < samples.length - 1; i++) {
      var left = samples[i];
      var right = samples[i + 1];
      out.push(left);
      if (!locked[lonKey(left) + ":" + lonKey(right)] && right - left > step * 1.01) {
        var n = Math.round((right - left) / step);
        if (n < 2) {
          n = 2;
        }
        var k;
        for (k = 1; k < n; k++) {
          out.push(left + ((right - left) * k) / n);
        }
      }
    }
    out.push(samples[samples.length - 1]);
    return out;
  }

  function overviewST(x, y) {
    var u = 0.5 + x / (2 * RIM);
    var v = 0.5 - y / (2 * RIM);
    if (u < 0) {
      u = 0;
    } else if (u > 1) {
      u = 1;
    }
    if (v < 0) {
      v = 0;
    } else if (v > 1) {
      v = 1;
    }
    return { s: u, t: 1 - v };
  }

  function capST(x, y) {
    return { s: 0.5 + x / (2 * CAP_RADIUS), t: 0.5 + y / (2 * CAP_RADIUS) };
  }

  function pushCapVertex(dst, x, y) {
    var st = capST(x, y);
    var index = dst.positions.length / 3;
    dst.positions.push(x, y, 0);
    dst.sts.push(st.s, st.t);
    dst.uvs.push(st.s, st.t);
    return index;
  }

  // Global Status integration (Dec 14): paints the north cap texture for a basemap id, or null.
  function paintNorthCap(id) {
    var edge = CAP_EDGE_COLORS[id];
    if (!edge || !root.document || typeof root.document.createElement !== "function") {
      return null;
    }
    var canvas = root.document.createElement("canvas");
    canvas.width = CAP_CANVAS;
    canvas.height = CAP_CANVAS;
    var g = canvas.getContext("2d");
    if (!g) {
      return null;
    }
    var n = edge.length;
    var rgb = new Array(n);
    var mean = [0, 0, 0];
    var i;
    var raw = new Array(n);
    for (i = 0; i < n; i++) {
      var v = parseInt(edge[i], 16);
      raw[i] = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
      mean[0] += raw[i][0] / n;
      mean[1] += raw[i][1] / n;
      mean[2] += raw[i][2] / n;
    }
    // Smooth around the ring (5 samples, about 28 degrees) so the cap shows no spokes.
    for (i = 0; i < n; i++) {
      var acc = [0, 0, 0];
      var wsum = 0;
      for (var d = -2; d <= 2; d++) {
        var wd = 3 - Math.abs(d);
        var q = raw[(((i + d) % n) + n) % n];
        acc[0] += q[0] * wd;
        acc[1] += q[1] * wd;
        acc[2] += q[2] * wd;
        wsum += wd;
      }
      rgb[i] = [acc[0] / wsum, acc[1] / wsum, acc[2] / wsum];
    }
    var data = g.createImageData(CAP_CANVAS, CAP_CANVAS);
    var px = data.data;
    for (var j = 0; j < CAP_CANVAS; j++) {
      for (i = 0; i < CAP_CANVAS; i++) {
        var x = ((i + 0.5) / CAP_CANVAS - 0.5) * 2;
        var y = (0.5 - (j + 0.5) / CAP_CANVAS) * 2;
        var r = Math.min(1, Math.sqrt(x * x + y * y));
        var lon = Math.atan2(x, -y);
        var f = ((lon + Math.PI) / (2 * Math.PI)) * n - 0.5;
        var k0 = Math.floor(f);
        var a = f - k0;
        var c0 = rgb[((k0 % n) + n) % n];
        var c1 = rgb[(((k0 + 1) % n) + n) % n];
        // Uniform mean inside 40% of the cap radius, the edge colours at the 85.05N edge.
        var rr = Math.max(0, Math.min(1, (r - 0.4) / 0.6));
        var w = rr * rr * (3 - 2 * rr);
        var o = (j * CAP_CANVAS + i) * 4;
        for (var ch = 0; ch < 3; ch++) {
          px[o + ch] = Math.round(mean[ch] * (1 - w) + (c0[ch] * (1 - a) + c1[ch] * a) * w);
        }
        px[o + 3] = 255;
      }
    }
    g.putImageData(data, 0, 0);
    return canvas;
  }

  function pushOverviewVertex(dst, x, y) {
    var st = overviewST(x, y);
    var index = dst.positions.length / 3;
    dst.positions.push(x, y, 0);
    dst.sts.push(st.s, st.t);
    dst.uvs.push(st.s, st.t);
    return index;
  }

  function pushFront(dst, a, b, c) {
    var ax = dst.positions[a * 3];
    var ay = dst.positions[a * 3 + 1];
    var bx = dst.positions[b * 3];
    var by = dst.positions[b * 3 + 1];
    var cx = dst.positions[c * 3];
    var cy = dst.positions[c * 3 + 1];
    var cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(cross) < 1e-2) {
      return;
    }
    if (cross < 0) {
      dst.indices.push(a, c, b);
    } else {
      dst.indices.push(a, b, c);
    }
  }

  function buildRingMesh(longitudes, innerLat, outerLat, fan, capTexture) {
    var dst = { positions: [], sts: [], uvs: [], indices: [] };
    var i;
    var pushFan = capTexture ? pushCapVertex : pushOverviewVertex;
    if (fan) {
      pushFan(dst, 0, 0);
      for (i = 0; i < longitudes.length; i++) {
        var ring = projectForward(longitudes[i], outerLat);
        if (!ring) {
          continue;
        }
        pushFan(dst, ring.x, ring.y);
      }
      var count = dst.positions.length / 3;
      for (i = 1; i < count - 1; i++) {
        pushFront(dst, 0, i, i + 1);
      }
    } else {
      var inner = new Array(longitudes.length);
      var outer = new Array(longitudes.length);
      for (i = 0; i < longitudes.length; i++) {
        var innerP = projectForward(longitudes[i], innerLat);
        if (!innerP) {
          inner[i] = -1;
        } else {
          inner[i] = pushOverviewVertex(dst, innerP.x, innerP.y);
        }
      }
      for (i = 0; i < longitudes.length; i++) {
        var outerP = projectForward(longitudes[i], outerLat);
        if (!outerP) {
          outer[i] = -1;
        } else {
          outer[i] = pushOverviewVertex(dst, outerP.x, outerP.y);
        }
      }
      for (i = 0; i < longitudes.length - 1; i++) {
        if (inner[i] < 0 || inner[i + 1] < 0 || outer[i] < 0 || outer[i + 1] < 0) {
          continue;
        }
        pushFront(dst, inner[i], outer[i], outer[i + 1]);
        pushFront(dst, inner[i], outer[i + 1], inner[i + 1]);
      }
    }
    if (dst.indices.length === 0) {
      return null;
    }
    return packMesh(dst.positions, dst.sts, dst.uvs, dst.indices, null);
  }

  function buildCapGeometry(tiles, kind, capTexture) {
    if (kind === "underlay") {
      return buildRingMesh(uniformLongitudes(CAP_N), 0, -Math.PI / 2, true);
    }
    if (kind === "north") {
      // TODO The north fan uses the full overview image, not the 512px center
      // crop described in 01-reference-notes.md. The pole texel is the middle
      // of Blue Marble (dark Arctic ocean) and goes soft when zoomed. A failed
      // overview stays on the #0f172a slate from makeSlate.
      // Global Status integration (Dec 14): with capTexture the fan samples the painted cap
      // (paintNorthCap) instead of the overview; see CAP_EDGE_COLORS.
      return buildRingMesh(capLongitudes(tiles, "north"), 0, MERCATOR_LATITUDE, true, capTexture);
    }
    if (kind === "south") {
      return buildRingMesh(capLongitudes(tiles, "south"), -MERCATOR_LATITUDE, -Math.PI / 2, false);
    }
    return null;
  }

  var DISC_VS = [
    "in vec3 positionHigh;",
    "in vec3 positionLow;",
    "in vec2 st;",
    "out vec2 v_st;",
    "void main() {",
    "  v_st = st;",
    "  vec4 p = czm_translateRelativeToEye(positionHigh, positionLow);",
    "  gl_Position = czm_modelViewProjectionRelativeToEye * p;",
    "}",
  ].join("\n");

  var DISC_FS = [
    "in vec2 v_st;",
    "uniform sampler2D u_image;",
    "void main() {",
    "  out_FragColor = texture(u_image, v_st);",
    "}",
  ].join("\n");

  function encodeComponent(value) {
    var high;
    var low;
    if (value >= 0) {
      high = Math.floor(value / ENCODE_STEP) * ENCODE_STEP;
      low = value - high;
    } else {
      var doubleHigh = Math.floor(-value / ENCODE_STEP) * ENCODE_STEP;
      high = -doubleHigh;
      low = value + doubleHigh;
    }
    return [high, low];
  }

  function discProgram(Cesium, context) {
    var cached = discShaders.get(context);
    if (defined(cached)) {
      return cached;
    }
    var program = Cesium.ShaderProgram.fromCache({
      context: context,
      vertexShaderSource: DISC_VS,
      fragmentShaderSource: DISC_FS,
      attributeLocations: {
        positionHigh: 0,
        positionLow: 1,
        st: 2,
      },
    });
    discShaders.set(context, program);
    return program;
  }

  function discState(Cesium, context) {
    var cached = discRenderStates.get(context);
    if (defined(cached)) {
      return cached;
    }
    var state = Cesium.RenderState.fromCache({
      depthTest: {
        enabled: true,
        func: Cesium.DepthFunction.LESS,
      },
      depthMask: true,
      blending: Cesium.BlendingState.ALPHA_BLEND,
      cull: {
        enabled: true,
        face: Cesium.CullFace.BACK,
      },
    });
    discRenderStates.set(context, state);
    return state;
  }

  function makeTexture(Cesium, context, image) {
    return new Cesium.Texture({
      context: context,
      source: image,
      flipY: true,
      sampler: new Cesium.Sampler({
        minificationFilter: Cesium.TextureMinificationFilter.LINEAR,
        magnificationFilter: Cesium.TextureMagnificationFilter.LINEAR,
        wrapS: Cesium.TextureWrap.CLAMP_TO_EDGE,
        wrapT: Cesium.TextureWrap.CLAMP_TO_EDGE,
      }),
    });
  }

  function destroyGl(resource) {
    if (!defined(resource) || typeof resource.destroy !== "function") {
      return;
    }
    if (typeof resource.isDestroyed === "function" && resource.isDestroyed()) {
      return;
    }
    try {
      resource.destroy();
    } catch (ignore) {}
  }

  function removePrimitive(viewer, primitive) {
    var scene = viewer && viewer.scene;
    var prims = scene && scene.primitives;
    if (!defined(prims)) {
      return;
    }
    if (typeof prims.isDestroyed === "function" && prims.isDestroyed()) {
      return;
    }
    if (typeof prims.contains === "function" && !prims.contains(primitive)) {
      return;
    }
    if (typeof prims.remove === "function") {
      prims.remove(primitive);
    }
  }

  // positions are AEQD (x, y, 0). The drawn vertex is world (lift, x, y),
  // encoded per vertex. A float32 model matrix at the rim swims by about 2 m,
  // so the command does not use one. The GeometryInstance still carries the
  // tile-center relative positions for the shared API.
  // Global Status integration (Dec 14): tilted disc (FlatEarth.setDiscTilt). Seen at an
  // angle, one depth step covers metres, so the 0.25 / 0.5 / 1 m lifts would tie and
  // flicker. While tilted the underlay and caps drop further below the tiles, in
  // proportion to the depth the view spans; tiles stay at TILE_LIFT, under the app's
  // overlays. Straight down nothing moves.
  var TILT_SPREAD_MATRIX = null;
  function tiltSpread(viewer, command, lift) {
    var Cesium = root.Cesium;
    var camera = viewer.scene.camera;
    var t = camera._gsDiscTilt;
    var k = 1;
    if (typeof t === "number" && t > 0 && lift < TILE_LIFT) {
      var f = camera.frustum;
      var halfH = defined(f) && isFiniteNumber(f.top) ? Math.max(Math.abs(f.top), Math.abs(f.bottom)) : 2e7;
      k = Math.max(1, 2 * halfH * Math.sin(t) * 1e-4);
    }
    var dz = (lift - TILE_LIFT) * (k - 1);
    if (dz === 0) {
      if (command.modelMatrix !== Cesium.Matrix4.IDENTITY && !Cesium.Matrix4.equals(command.modelMatrix, Cesium.Matrix4.IDENTITY)) {
        command.modelMatrix = Cesium.Matrix4.clone(Cesium.Matrix4.IDENTITY);
      }
      return;
    }
    if (!TILT_SPREAD_MATRIX) {
      TILT_SPREAD_MATRIX = new Cesium.Cartesian3();
    }
    TILT_SPREAD_MATRIX.x = dz;
    TILT_SPREAD_MATRIX.y = 0;
    TILT_SPREAD_MATRIX.z = 0;
    command.modelMatrix = Cesium.Matrix4.fromTranslation(TILT_SPREAD_MATRIX, command.modelMatrix);
  }

  function makeTexturedMesh(viewer, built, image, lift, ownsTexture, sharedTexture) {
    var Cesium = root.Cesium;
    var context = viewer.scene.context;
    var n = built.positions.length / 3;
    var high = new Float32Array(n * 3);
    var low = new Float32Array(n * 3);
    var world = new Float64Array(n * 3);
    var relative = new Float32Array(n * 3);
    var i;
    for (i = 0; i < n; i++) {
      var wx = lift;
      var wy = built.positions[i * 3];
      var wz = built.positions[i * 3 + 1];
      world[i * 3] = wx;
      world[i * 3 + 1] = wy;
      world[i * 3 + 2] = wz;
      var ex = encodeComponent(wx);
      var ey = encodeComponent(wy);
      var ez = encodeComponent(wz);
      high[i * 3] = ex[0];
      high[i * 3 + 1] = ey[0];
      high[i * 3 + 2] = ez[0];
      low[i * 3] = ex[1];
      low[i * 3 + 1] = ey[1];
      low[i * 3 + 2] = ez[1];
      relative[i * 3] = 0;
      relative[i * 3 + 1] = wy - built.centerX;
      relative[i * 3 + 2] = wz - built.centerY;
    }
    var sphere = Cesium.BoundingSphere.fromVertices(world);
    var drawGeometry = new Cesium.Geometry({
      attributes: {
        positionHigh: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: high,
        }),
        positionLow: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: low,
        }),
        st: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 2,
          values: built.sts,
        }),
      },
      indices: built.indices,
      primitiveType: Cesium.PrimitiveType.TRIANGLES,
      boundingSphere: sphere,
    });
    var apiGeometry = new Cesium.Geometry({
      attributes: {
        position: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: relative,
        }),
        st: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 2,
          values: built.sts,
        }),
      },
      indices: built.indices,
      primitiveType: Cesium.PrimitiveType.TRIANGLES,
      boundingSphere: sphere,
    });
    var modelMatrix = Cesium.Matrix4.fromTranslation(new Cesium.Cartesian3(lift, built.centerX, built.centerY));
    var geometryInstance = new Cesium.GeometryInstance({
      geometry: apiGeometry,
      modelMatrix: modelMatrix,
    });
    var vertexArray = Cesium.VertexArray.fromGeometry({
      context: context,
      geometry: drawGeometry,
      attributeLocations: {
        positionHigh: 0,
        positionLow: 1,
        st: 2,
      },
      bufferUsage: Cesium.BufferUsage.STATIC_DRAW,
    });
    var texture = sharedTexture;
    if (!defined(texture)) {
      texture = makeTexture(Cesium, context, image);
      ownsTexture = true;
    }
    var command = new Cesium.DrawCommand({
      vertexArray: vertexArray,
      shaderProgram: discProgram(Cesium, context),
      uniformMap: {
        u_image: function () {
          return texture;
        },
      },
      renderState: discState(Cesium, context),
      // Global Status integration (Dec 14): tile and cap meshes draw in the opaque pass so the app's
      // translucent overlays (simulator rings, fills, night shade) always draw on top.
      pass: Cesium.Pass.OPAQUE,
      boundingVolume: sphere,
      modelMatrix: Cesium.Matrix4.clone(Cesium.Matrix4.IDENTITY),
      cull: false,
      owner: null,
    });
    var destroyed = false;
    var record = {
      show: true,
      geometry: apiGeometry,
      geometryInstance: geometryInstance,
      boundingSphere: sphere,
      update: function (frameState) {
        if (destroyed || !record.show) {
          return;
        }
        if (!defined(frameState) || !defined(frameState.passes) || !frameState.passes.render) {
          return;
        }
        if (!isFlatView(viewer)) {
          return;
        }
        tiltSpread(viewer, command, lift);
        frameState.commandList.push(command);
      },
      isDestroyed: function () {
        return destroyed;
      },
      destroy: function () {
        if (destroyed) {
          return;
        }
        destroyed = true;
        record.show = false;
        removePrimitive(viewer, record);
        destroyGl(vertexArray);
        if (ownsTexture) {
          destroyGl(texture);
        }
      },
    };
    command.owner = record;
    try {
      viewer.scene.primitives.add(record);
    } catch (addError) {
      record.destroy();
      throw addError;
    }
    return record;
  }

  function abortOverview(session) {
    session.overviewToken = (session.overviewToken || 0) + 1;
    var img = session.overviewRequest;
    session.overviewRequest = null;
    if (!defined(img)) {
      return;
    }
    img.onload = null;
    img.onerror = null;
    try {
      // Stops the download and drops the decoded bitmap.
      img.src = "";
    } catch (ignore) {}
  }

  function overviewUrlList() {
    var list = [];
    // Global Status integration (Dec 14): the overview is hosted on globalstatus.app
    // (assets/flat-earth/blue-marble-2048.webp, CC0). No Wikimedia fetch at runtime.
    if (typeof root.FlatEarthOverviewUrl === "string" && root.FlatEarthOverviewUrl.length > 0) {
      return [root.FlatEarthOverviewUrl];
    }
    if (typeof root.FlatEarthOverviewUrl === "string" && root.FlatEarthOverviewUrl.length > 0) {
      list.push(root.FlatEarthOverviewUrl);
    }
    function pushRelative(name) {
      if (SCRIPT_BASE) {
        try {
          list.push(new URL(name, SCRIPT_BASE).href);
        } catch (urlError) {
          list.push(name);
        }
      }
      list.push(name);
    }
    pushRelative("overview/blue-marble-2048.webp");
    pushRelative("overview/blue-marble-2048.jpg");
    return list;
  }

  function makeSlate() {
    if (!root.document || typeof root.document.createElement !== "function") {
      return null;
    }
    var canvas = root.document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    var g = canvas.getContext("2d");
    if (!g) {
      return null;
    }
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 2, 2);
    return canvas;
  }

  function releaseOverviewTexture(session) {
    destroyGl(session.overviewTexture);
    session.overviewTexture = null;
  }

  function ensureOverview(session) {
    if (session.closed) {
      return;
    }
    if (session.overviewState === "ready" || session.overviewState === "failed") {
      return;
    }
    if (session.overviewState === "loading") {
      if (!defined(session.overviewImage)) {
        session.overviewImage = makeSlate();
      }
      return;
    }
    session.overviewImage = makeSlate();
    session.overviewState = "loading";
    session.textureToken += 1;
    if (typeof root.Image !== "function") {
      session.overviewState = defined(session.overviewImage) ? "failed" : "empty";
      return;
    }
    var urls = overviewUrlList();
    var index = 0;
    var token = session.overviewToken || 0;
    function overviewLive() {
      return (
        !session.closed &&
        !session.destroying &&
        token === session.overviewToken &&
        sessions.get(session.viewer) === session
      );
    }
    function next() {
      if (!overviewLive()) {
        return;
      }
      if (index >= urls.length) {
        session.overviewState = "failed";
        requestRender(session);
        return;
      }
      var img = new root.Image();
      session.overviewRequest = img;
      img.crossOrigin = "anonymous";
      img.onload = function () {
        if (!overviewLive()) {
          return;
        }
        if (session.overviewRequest === img) {
          session.overviewRequest = null;
        }
        if (!(img.width > 0) || !(img.height > 0)) {
          index += 1;
          next();
          return;
        }
        session.overviewImage = img;
        session.overviewState = "ready";
        session.textureToken += 1;
        releaseOverviewTexture(session);
        requestRender(session);
      };
      img.onerror = function () {
        if (!overviewLive()) {
          return;
        }
        index += 1;
        next();
      };
      img.src = urls[index];
    }
    next();
  }

  function discSignature(session) {
    var parts = [String(session.textureToken), defined(session.spec) ? String(session.spec.id) : "-"];
    var tiles = session.tiles || [];
    var i;
    for (i = 0; i < tiles.length; i++) {
      var tile = tiles[i];
      if (Math.abs(tile.north - MERCATOR_LATITUDE) <= 1e-5) {
        parts.push("N" + tile.key);
      }
      if (Math.abs(tile.south + MERCATOR_LATITUDE) <= 1e-5) {
        parts.push("S" + tile.key);
      }
    }
    return parts.join("|");
  }

  function setMeshShow(mesh, on) {
    if (defined(mesh)) {
      mesh.show = on;
    }
  }

  function rebuildDisc(session) {
    var viewer = session.viewer;
    var Cesium = root.Cesium;
    if (!defined(Cesium) || !defined(viewer.scene) || !defined(viewer.scene.context) || !defined(session.overviewImage)) {
      return;
    }
    var texture = session.overviewTexture;
    if (!defined(texture)) {
      texture = makeTexture(Cesium, viewer.scene.context, session.overviewImage);
      session.overviewTexture = texture;
    }
    var tiles = session.tiles || [];
    var capId = defined(session.spec) ? session.spec.id : null;
    if (session.northCapId !== capId) {
      destroyGl(session.northCapTexture);
      session.northCapTexture = null;
      session.northCapId = capId;
      var capCanvas = paintNorthCap(capId);
      if (defined(capCanvas)) {
        session.northCapTexture = makeTexture(Cesium, viewer.scene.context, capCanvas);
      }
    }
    var capTexture = session.northCapTexture || null;
    var underBuilt = buildCapGeometry(tiles, "underlay");
    var northBuilt = buildCapGeometry(tiles, "north", !!capTexture);
    var southBuilt = buildCapGeometry(tiles, "south");
    if (!defined(underBuilt) || !defined(northBuilt) || !defined(southBuilt)) {
      return;
    }
    var under = null;
    var north = null;
    var south = null;
    try {
      under = makeTexturedMesh(viewer, underBuilt, session.overviewImage, UNDERLAY_LIFT, false, texture);
      north = makeTexturedMesh(viewer, northBuilt, session.overviewImage, CAP_LIFT, false, capTexture || texture);
      south = makeTexturedMesh(viewer, southBuilt, session.overviewImage, CAP_LIFT, false, texture);
    } catch (meshError) {
      destroyMesh(under);
      destroyMesh(north);
      destroyMesh(south);
      throw meshError;
    }
    destroyMesh(session.underlay);
    destroyMesh(session.northCap);
    destroyMesh(session.southCap);
    session.underlay = under;
    session.northCap = north;
    session.southCap = south;
  }

  function syncDiscFill(session, show) {
    if (!show || !isFlatView(session.viewer)) {
      setMeshShow(session.underlay, false);
      setMeshShow(session.northCap, false);
      setMeshShow(session.southCap, false);
      return;
    }
    ensureOverview(session);
    if (!defined(session.overviewImage)) {
      return;
    }
    var key = discSignature(session);
    if (key !== session.capKey || !defined(session.underlay)) {
      try {
        rebuildDisc(session);
      } catch (discError) {
        // One attempt per view. A later tile set or overview image retries.
      }
      session.capKey = key;
    }
    setMeshShow(session.underlay, defined(session.underlay));
    var view = session.view;
    var northOn = !defined(view) || view.showNorthCap !== false;
    var southOn = !defined(view) || view.showSouthCap !== false;
    setMeshShow(session.northCap, northOn);
    setMeshShow(session.southCap, southOn);
  }

  function destroyDisc(session) {
    session.closed = true;
    destroyMesh(session.underlay);
    destroyMesh(session.northCap);
    destroyMesh(session.southCap);
    session.underlay = null;
    session.northCap = null;
    session.southCap = null;
    session.capKey = "";
    releaseOverviewTexture(session);
    destroyGl(session.northCapTexture);
    session.northCapTexture = null;
    session.northCapId = undefined;
    abortOverview(session);
    releaseBitmap(session.overviewImage);
    session.overviewImage = null;
    session.overviewState = "empty";
    session.textureToken += 1;
  }

  // The cached mesh stores child UVs, 0..1 across that tile. Sampling an
  // ancestor uses the same vertices and a copied st range, so the shared
  // geometry stays in child space.
  function placedGeometry(built, scaleX, scaleY, offsetX, offsetY) {
    if (scaleX === 1 && scaleY === 1 && offsetX === 0 && offsetY === 0) {
      return built;
    }
    var sts = new Float32Array(built.sts.length);
    var i;
    for (i = 0; i < sts.length; i += 2) {
      sts[i] = built.sts[i] * scaleX + offsetX;
      sts[i + 1] = built.sts[i + 1] * scaleY + offsetY;
    }
    return {
      positions: built.positions,
      sts: sts,
      uvs: built.uvs,
      indices: built.indices,
      centerX: built.centerX,
      centerY: built.centerY,
    };
  }

  function tileDraw(tile) {
    if (!defined(tile)) {
      return null;
    }
    if (tile.imageState === "ready" && defined(tile.image)) {
      return {
        image: tile.image,
        sourceKey: "own:" + tile.key,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
      };
    }
    if (defined(tile.fallbackImage) && defined(tile.fallbackKey)) {
      var scale = tile.fallbackScale || [1, 1];
      var offset = tile.fallbackOffset || [0, 0];
      return {
        image: tile.fallbackImage,
        sourceKey: "parent:" + tile.fallbackKey + ":" + tile.key,
        scaleX: scale[0],
        scaleY: scale[1],
        offsetX: offset[0],
        offsetY: offset[1],
      };
    }
    return null;
  }

  function createTileMesh(viewer, tile) {
    var draw = tileDraw(tile);
    if (!defined(draw)) {
      return null;
    }
    var Cesium = root.Cesium;
    if (!defined(Cesium) || !defined(viewer) || !defined(viewer.scene) || !defined(viewer.scene.context)) {
      return null;
    }
    if (!defined(viewer.scene.primitives) || typeof viewer.scene.primitives.add !== "function") {
      return null;
    }
    var session = sessions.get(viewer);
    var width = TILE_PIXELS;
    var height = TILE_PIXELS;
    if (defined(session) && defined(session.limits)) {
      width = finiteOr(session.limits.tileWidth, TILE_PIXELS);
      height = finiteOr(session.limits.tileHeight, TILE_PIXELS);
    }
    var built;
    try {
      built = buildTileGeometry(tile, { tileWidth: width, tileHeight: height });
    } catch (meshError) {
      return null;
    }
    if (!defined(built) || !defined(built.indices) || built.indices.length === 0) {
      return null;
    }
    var placed = placedGeometry(built, draw.scaleX, draw.scaleY, draw.offsetX, draw.offsetY);
    var mesh;
    try {
      mesh = makeTexturedMesh(viewer, placed, draw.image, TILE_LIFT, true, null);
    } catch (drawError) {
      return null;
    }
    if (defined(mesh)) {
      mesh.sourceKey = draw.sourceKey;
    }
    return mesh;
  }

  var api = {
    R: R,
    RIM: RIM,
    DETAIL_CONTROL: DETAIL_CONTROL,
    POLAR_DETAIL_SCALE: POLAR_DETAIL_SCALE,
    POLAR_LATITUDE: POLAR_LATITUDE,
    MERCATOR_LATITUDE: MERCATOR_LATITUDE,
    TILE_PIXELS: TILE_PIXELS,
    BASEMAPS: BASEMAPS,
    detailControlFor: detailControlFor,
    selectTiles: selectTiles,
    expandTemplate: expandTemplate,
    ancestorPlacement: ancestorPlacement,
    evictLeastRecent: evictLeastRecent,
    retryDelay: retryDelay,
    MAX_IN_FLIGHT: MAX_IN_FLIGHT,
    MAX_IMAGE_CACHE: MAX_IMAGE_CACHE,
    MAX_MESH_CACHE: MAX_MESH_CACHE,
    attach: attach,
    setBasemap: setBasemap,
    setHidden: setHidden,
    destroy: destroy,
    update: update,
    visibleTiles: visibleTiles,
    view: currentView,
    createTileMesh: createTileMesh,
    projectForward: projectForward,
    nearestCopy: nearestCopy,
    unwrapAlong: unwrapAlong,
    tilePieces: tilePieces,
    meshFromProjector: meshFromProjector,
    buildTileGeometry: buildTileGeometry,
    buildCapGeometry: buildCapGeometry,
    GRID_N: GRID_N,
    CAP_N: CAP_N,
    MAX_MESH_ERROR: MAX_MESH_ERROR,
    OVERVIEW_REMOTE: OVERVIEW_REMOTE,
  };

  root.FlatEarthTiles = api;
})(typeof window !== "undefined" ? window : globalThis);
