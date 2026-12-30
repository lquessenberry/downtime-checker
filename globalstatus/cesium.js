const state = {
  results: [],
  running: false,
  total: 0,
  done: 0,
  up: 0,
  down: 0,
  startedAt: 0,
  heading: "",
  filter: "all",
  selected: null,
  viewer: null,
  points: new Map(),
  arcs: new Map(),
  origin: null,
  outageSource: null,
  ukOutSource: null,
  caOutSource: null,
  auOutSource: null,
  hungerSource: null,
  streamSource: null,
  conflictSource: null,
  highlightSource: null,
  countryIndex: null,
  scanSource: null,
  mapReady: false,
  gridTester: false,
  catalogSearches: [],
  outagePoints: [],
  outageMeta: null,
  regionOut: {
    ukout: { api: "/api/outages-uk", points: [], meta: null },
    caout: { api: "/api/outages-ca", points: [], meta: null },
    auout: { api: "/api/outages-au", points: [], meta: null },
  },
  hungerPoints: [],
  hungerMeta: null,
  streamPoints: [],
  streamOpenId: "",
  conflicts: [],
  conflictsReady: false,
  live: {
    jamming: { source: null, points: [] },
    aircraft: { source: null, points: [] },
    airemerg: { source: null, points: [] },
    ships: { source: null, points: [] },
    mesh: { source: null, points: [] },
    disease: { source: null, points: [] },
    animal: { source: null, points: [] },
    amfm: { source: null, points: [] },
    effects: { source: null, points: [] },
    quakes: { source: null, points: [] },
    sats: { source: null, points: [] },
    // SPACE & WEATHER (spaceweather.js). radar and aurora draw imagery, not pins.
    iss: { source: null, points: [] },
    volcanoes: { source: null, points: [] },
    disasters: { source: null, points: [] },
    radar: { source: null, points: [] },
    nwsalerts: { source: null, points: [] },
    aurora: { source: null, points: [] },
    hurricanes: { source: null, points: [] },
    wildfires: { source: null, points: [] },
    rivers: { source: null, points: [] },
    coastal: { source: null, points: [] },
    tsunami: { source: null, points: [] },
  },
  layers: {
    // FLAT EARTH category (flat-earth-boot.js): flat-only layers, off by default.
    seasons: false,
    // FLAT EARTH historical tests (flat-earth-tests.js): flat-only layers, off by default.
    "fe-eratosthenes": false,
    "fe-bedford": false,
    "fe-polaris": false,
    "fe-south-flights": false,
    "fe-chicago": false,
    "fe-antarctic": false,
    "fe-foucault": false,
    "fe-stars": false,
    "fe-spotlights": false,
    "fe-gleason": false,
    "fe-airmap": false,
    "fe-rim": false,
    "fe-ruler": false,
    outages: false,
    ukout: false,
    caout: false,
    auout: false,
    hunger: false,
    stream: false,
    jamming: false,
    aircraft: false,
    // AIRCRAFT EMERGENCIES: squawk 7500, 7600 and 7700 from the same adsb.lol feed. Off until asked.
    airemerg: false,
    ships: false,
    conflicts: false,
    mesh: false,
    disease: false,
    animal: false,
    amfm: false,
    effects: false,
    quakes: false,
    daynight: false,
    // SUN MOON AND STARS (sky.js): shares the sky with DAY / NIGHT.
    sky: false,
    sats: false,
    iss: false,
    volcanoes: false,
    disasters: false,
    radar: false,
    nwsalerts: false,
    aurora: false,
    hurricanes: false,
    wildfires: false,
    rivers: false,
    coastal: false,
    tsunami: false,
    // INFRASTRUCTURE (infra.js): static point layers.
    airports: false,
    bases: false,
    // USA CELL TOWERS (infra.js): FCC tower records, point primitives in tiles.
    celltowers: false,
    // GLOBAL POWER PLANTS (infra.js): WRI + EIA plants, point primitives in tiles.
    powerplants: false,
    // EMERGENCY SERVICES (infra.js): USGS police, sheriff and fire / EMS stations, point primitives in tiles.
    police: false,
    sheriff: false,
    fire: false,
    hospitals: false,
    // USA POWER LINES (powerlines.js): HIFLD transmission lines, batched polylines.
    powerlines: false,
    // FIREARMS (firearms.js): saved static pin layers, not a live feed.
    gunsusa: false,
    gunsworld: false,
    // USA CONCEALED CARRY RECIPROCITY (ccw.js): saved state rules, colored by a chosen permit state.
    ccw: false,
    // INTERNET OUTAGES (internet.js): live IODA (Georgia Tech) outage pins.
    inetusa: false,
    inetglobal: false,
    // FAA TFR (tfr.js): live FAA temporary flight restriction areas.
    tfr: false,
    // FLIGHT DELAYS (delays.js): live FAA NAS Status airport delays.
    delays: false,
    // GLOBAL AIRPORT WEATHER (airport-wx.js): NOAA METAR and TAF for the area on screen.
    airportwx: false,
    // GLOBAL UPCOMING LAUNCHES (launches.js): The Space Devs Launch Library, next 30 days.
    launches: false,
    // GLOBAL MAJOR DAMS (dams.js): saved list of named OpenStreetMap dams, not a live water level.
    dams: false,
    // USA AIR QUALITY (airquality.js): live EPA AirNow monitors + NOAA HMS smoke.
    airquality: false,
    // MILITIAS (militias.js): saved static pin layers, not a live feed.
    militianational: false,
    militiastate: false,
    militialocal: false,
    militiainactive: false,
    // PARANORMAL (paranormal.js): UFO reports and Bigfoot sightings.
    ufo: false,
    bigfoot: false,
    // POPULATION > UNITED STATES (us-population.js): live Esri state shapes.
    uspop: false,
    // POPULATION > GLOBAL (world-population.js): GPWv4 2015 density tiles.
    worldpop: false,
  },
  openKind: "",
  openId: "",
  openLayer: "",
  feedMode: "outages",
  airFilter: "all",
  aircraftFeed: [],
  militaryPoints: null,
  aircraftUpdated: null,
  aircraftSnapMs: 0,
  aircraftStale: false,
  shipFilter: "underway",
  amfmReady: false,
  trafficPane: "air",
  scanWanted: false,
  scanLive: false,
  replayGen: 0,
  replayTimer: 0,
  scanCheckedAt: 0,
};

// SPACE & WEATHER layer keys (spaceweather.js owns their data and timers).
const SPACE_KEYS = ["iss", "volcanoes", "disasters", "radar", "nwsalerts", "rivers", "coastal", "aurora", "tsunami", "hurricanes", "wildfires"];
// INFRASTRUCTURE layer keys (infra.js draws them as point primitives, not entities).
const INFRA_KEYS = ["airports", "bases", "celltowers", "powerplants", "police", "sheriff", "fire", "hospitals"];
const FIREARMS_KEYS = ["gunsusa", "gunsworld"];
const CCW_KEYS = ["ccw"];
const MILITIAS_KEYS = ["militianational", "militiastate", "militialocal", "militiainactive"];
const INTERNET_KEYS = ["inetusa", "inetglobal"];
const TFR_KEYS = ["tfr"];
const DELAYS_KEYS = ["delays"];
const AIRPORTWX_KEYS = ["airportwx"];
const LAUNCHES_KEYS = ["launches"];
const DAMS_KEYS = ["dams"];
const AIRQUALITY_KEYS = ["airquality"];
const POWERLINES_KEYS = ["powerlines"];
const PARANORMAL_KEYS = ["ufo", "bigfoot"];
// WORLD CRYPTIDS (cryptids.js): one static pin layer per Bigfoot-like creature, all off at start.
const CRYPTID_KEYS = ["crbigfoot", "crskunkape", "crfouke", "crgrassman", "crmomo", "crwoodbooger", "crurayuli", "cryeti", "cryeren", "crorangpendek", "crhibagon", "cralmas", "cralmasty", "crchuchunya", "crnguoirung", "crbarmanu", "crmandeburung", "crnittaewo", "cryowie", "crmaero", "crmapinguari", "crsisimite", "crgreyman", "cragogwe", "crnandibear"];
for (const key of CRYPTID_KEYS) state.layers[key] = false;
const USPOP_KEYS = ["uspop"];

const COLORS = {
  up: Cesium.Color.fromCssColorString("#3dff9a"),
  down: Cesium.Color.fromCssColorString("#ff4d4d"),
  pending: Cesium.Color.fromCssColorString("#ffb020"),
};

// Blue hub pin and World Grid scan-line start. There is no default city:
// a pin appears only after a fresh per-visitor lookup (see locateStartup).
let visitorOrigin = null;
const IMAGERY_URL = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer";
const STREET_URL = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer";
const TERRAIN_URL = "https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer";
const ESRI_CREDIT = "Esri, Maxar, Earthstar Geographics, and the GIS User Community";
// One imagery layer at a time. Street map is the startup map on desktop and mobile.
// Natural Earth II stays the offline fallback when that street service fails.
const BASEMAPS = {
  natural: { kind: "natural" },
  plain: { kind: "none" },
  osm: {
    kind: "xyz",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    credit: "© OpenStreetMap",
    maximumLevel: 19,
  },
  streets: {
    kind: "xyz",
    url: `${STREET_URL}/tile/{z}/{y}/{x}`,
    credit: "Esri",
    maximumLevel: 19,
  },
  satellite: {
    kind: "xyz",
    url: `${IMAGERY_URL}/tile/{z}/{y}/{x}`,
    credit: ESRI_CREDIT,
    maximumLevel: 19,
  },
  sentinel: {
    kind: "xyz",
    url: "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg",
    credit: "Sentinel-2 cloudless by EOX",
    maximumLevel: 14,
  },
  marble: {
    kind: "xyz",
    url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg",
    credit: "NASA Blue Marble",
    maximumLevel: 8,
  },
  night: {
    kind: "xyz",
    url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg",
    credit: "NASA Earth at Night",
    maximumLevel: 8,
  },
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function dismissBootSplash() {
  const splash = document.getElementById("boot-splash");
  if (!splash || splash.dataset.done === "1") return;
  if (!window.__bootLogDone) {
    window.setTimeout(dismissBootSplash, 200);
    return;
  }
  splash.dataset.done = "1";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const quick = window.__bootSkipped || splash.classList.contains("is-quick");
  if (quick) splash.classList.add("is-quick");
  splash.classList.add("is-done");
  const remove = () => { if (splash.parentNode) splash.remove(); };
  if (reduce) remove();
  else {
    splash.addEventListener("transitionend", remove, { once: true });
    window.setTimeout(remove, quick ? 400 : 1300);
  }
}

async function boot() {
  try {
    const [catalog] = await Promise.all([
      fetch("/api/catalog").then((response) => response.json()),
      startGlobe(),
    ]);
    renderSearches(catalog);
    fillCountries(catalog.countries);
    hookUi();
    // LOCK & SCAN replays the server's scheduled pass (#34), so the page no
    // longer holds the /api/events stream open. connectEvents() is kept for
    // debugging a live pass.
    tickClock();
    setInterval(syncCheckedNote, 30000);
    const _sg = window.SITE_LAYERS && window.SITE_LAYERS.groups;
    const _hasGrp = (g) => !_sg || Boolean(_sg[g]);
    const bootTasks = [];
    if (_hasGrp("power-comms")) bootTasks.push(loadOutages());
    if (_hasGrp("health")) bootTasks.push(loadHunger());
    if (_hasGrp("livecams")) bootTasks.push(loadStreams());
    if (_hasGrp("conflict-military")) bootTasks.push(loadConflicts());
    if (!_sg || _hasGrp("emergency") || _hasGrp("natural-disasters") || _hasGrp("floods-water") || _hasGrp("weather") || _hasGrp("space")) bootTasks.push(pollLiveFeeds());
    Promise.allSettled(bootTasks).then((results) => {
      const failed = results.find((result) => result.status === "rejected");
      if (failed) statusLive(failed.reason?.message || String(failed.reason));
      else statusLive();
    });
    if (_hasGrp("transportation") || _hasGrp("conflict-military")) {
      setInterval(() => {
        if (!document.hidden) pollAircraft().catch((error) => statusLive(error.message || String(error)));
      }, 45000);
      setInterval(() => {
        if (!document.hidden) pollJamming().catch((error) => statusLive(error.message || String(error)));
      }, 60000);
      setInterval(tickAircraft, 1000);
    }
    if (_hasGrp("power-comms")) {
      setInterval(() => {
        if (document.hidden) return;
        loadOutages().catch((error) => statusLive(error.message || String(error)));
      for (const key of ["ukout", "caout", "auout"]) {
        if (state.regionOut[key].meta) {
          loadRegionOutages(key).catch((error) => statusLive(error.message || String(error)));
        }
      }
    }, 600000);
    }
  } catch (error) {
    const log = document.getElementById("boot-log");
    if (log && !log.querySelector("[data-boot-error]")) {
      const row = document.createElement("p");
      row.dataset.bootError = "1";
      row.textContent = "> THE GLOBE DID NOT OPEN. REFRESH THE PAGE.";
      log.appendChild(row);
    }
    throw error;
  }
}

function phoneLayout() {
  return window.matchMedia("(max-width: 800px)").matches;
}

// ALL GRAPHICS in the VIEW panel. Off until chosen, so startup stays on the fast globe.
let graphicsHigh = false;
let terrainBeforeHigh = "ellipsoid";
let basemapBeforeHigh = "";

function tuneQuality(basemapId) {
  const viewer = state.viewer;
  if (!viewer) return;
  viewer.useBrowserRecommendedResolution = false;
  if (graphicsHigh) {
    // Lower error draws a denser mesh and sharper photos. Phone stays under 2x pixels.
    viewer.scene.globe.maximumScreenSpaceError = 1;
    const dpr = window.devicePixelRatio || 1;
    const cap = phoneLayout() ? 2 : dpr;
    viewer.resolutionScale = Math.min(dpr, cap) / dpr;
    if (phoneLayout()) viewer.scene.globe.tileCacheSize = 100;
    return;
  }
  const sharp = basemapId === "satellite" || basemapId === "sentinel" || basemapId === "streets" || basemapId === "osm";
  viewer.scene.globe.maximumScreenSpaceError = sharp ? 2 : 4;
  const dpr = window.devicePixelRatio || 1;
  const cap = sharp ? (phoneLayout() ? 1.25 : 2) : (phoneLayout() ? 1 : 1.5);
  // Pixel ratio is devicePixelRatio times resolutionScale only when this is false.
  viewer.resolutionScale = Math.min(dpr, cap) / dpr;
  if (phoneLayout()) viewer.scene.globe.tileCacheSize = 50;
}

async function imageryProvider(id) {
  const spec = BASEMAPS[id] || BASEMAPS.natural;
  if (spec.kind === "natural") {
    return Cesium.TileMapServiceImageryProvider.fromUrl(
      Cesium.buildModuleUrl("Assets/Textures/NaturalEarthII"),
    );
  }
  if (spec.kind !== "xyz") return null;
  return new Cesium.UrlTemplateImageryProvider({
    url: spec.url,
    credit: spec.credit,
    maximumLevel: spec.maximumLevel,
    tilingScheme: new Cesium.WebMercatorTilingScheme(),
  });
}

let basemapToken = 0;
let terrainToken = 0;
let graphicsToken = 0;

async function applyBasemap(id) {
  const viewer = state.viewer;
  if (!viewer || !BASEMAPS[id]) return;
  const token = ++basemapToken;
  const layers = viewer.imageryLayers;
  try {
    const provider = BASEMAPS[id].kind === "none" ? null : await imageryProvider(id);
    if (token !== basemapToken || state.viewer !== viewer) return;
    layers.removeAll();
    if (!provider) {
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#143044");
      viewer.scene.globe.showGroundAtmosphere = false;
    } else {
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#10202c");
      viewer.scene.globe.showGroundAtmosphere = true;
      layers.addImageryProvider(provider);
    }
    if (window.GsaSpaceWeather) window.GsaSpaceWeather.reapplyImagery();
  } catch (error) {
    if (token !== basemapToken) return;
    console.warn(error);
    layers.removeAll();
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#143044");
    viewer.scene.globe.showGroundAtmosphere = false;
    if (id !== "natural") {
      setStatus("MAP UNAVAILABLE · USING NATURAL EARTH");
      applyBasemap("natural");
      return;
    }
    setStatus("MAP UNAVAILABLE · PLAIN GLOBE");
    id = "plain";
  }
  state.basemap = id;
  tuneQuality(id);
  const select = document.getElementById("basemap");
  if (select && select.value !== id) select.value = id;
}

function syncGlobeLighting() {
  const viewer = state.viewer;
  if (!viewer) return;
  // Sun shading needs terrain normals. ArcGIS elevation does not provide them.
  // Day / Night keeps the sun on even when the globe is simple.
  viewer.scene.globe.enableLighting = Boolean(state.layers.daynight || state.layers.sky) || state.terrain === "world";
}

function syncGraphicsButton() {
  const button = document.getElementById("graphics-high");
  if (!button) return;
  button.classList.toggle("on", graphicsHigh);
  button.setAttribute("aria-pressed", graphicsHigh ? "true" : "false");
}

function worldTerrainProvider() {
  if (Cesium.Terrain && typeof Cesium.Terrain.fromWorldTerrain === "function") {
    const terrain = Cesium.Terrain.fromWorldTerrain({
      requestVertexNormals: true,
      requestWaterMask: true,
    });
    if (terrain.ready && terrain.provider) return Promise.resolve(terrain.provider);
    return new Promise((resolve, reject) => {
      let settled = false;
      let removeReady = function () {};
      let removeError = function () {};
      let timer = 0;
      const finish = (error, provider) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        removeReady();
        removeError();
        if (error) reject(error);
        else resolve(provider);
      };
      timer = setTimeout(() => finish(new Error("Cesium terrain timed out")), 25000);
      removeReady = terrain.readyEvent.addEventListener((provider) => finish(null, provider));
      removeError = terrain.errorEvent.addEventListener((error) => {
        finish(error || new Error("Cesium terrain failed"));
      });
      if (terrain.ready && terrain.provider) finish(null, terrain.provider);
    });
  }
  return Cesium.CesiumTerrainProvider.fromIonAssetId(1, {
    requestVertexNormals: true,
    requestWaterMask: true,
  });
}

function useSimpleGlobe(viewer) {
  viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
  viewer.scene.globe.depthTestAgainstTerrain = false;
  state.terrain = "ellipsoid";
  syncGlobeLighting();
}

async function applyTerrain(id) {
  const viewer = state.viewer;
  if (!viewer) return;
  const token = ++terrainToken;
  if (id === "elevation") {
    try {
      const provider = await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(TERRAIN_URL);
      if (token !== terrainToken || state.viewer !== viewer) return;
      viewer.terrainProvider = provider;
      viewer.scene.globe.depthTestAgainstTerrain = true;
      state.terrain = "elevation";
      syncGlobeLighting();
    } catch (error) {
      if (token !== terrainToken) return;
      console.warn(error);
      useSimpleGlobe(viewer);
      graphicsHigh = false;
      syncGraphicsButton();
      tuneQuality(state.basemap || "natural");
      const select = document.getElementById("terrain");
      if (select) select.value = "ellipsoid";
      setStatus("ELEVATION UNAVAILABLE · USING THE SIMPLE GLOBE");
      return;
    }
  } else if (id === "world") {
    try {
      const provider = await worldTerrainProvider();
      if (token !== terrainToken || state.viewer !== viewer) return;
      if (!provider) throw new Error("Cesium terrain missing");
      viewer.terrainProvider = provider;
      viewer.scene.globe.depthTestAgainstTerrain = true;
      state.terrain = "world";
      syncGlobeLighting();
    } catch (error) {
      if (token !== terrainToken) return;
      console.warn(error);
      useSimpleGlobe(viewer);
      graphicsHigh = false;
      syncGraphicsButton();
      tuneQuality(state.basemap || "natural");
      const select = document.getElementById("terrain");
      if (select) select.value = "ellipsoid";
      setStatus("CESIUM TERRAIN UNAVAILABLE · USING SIMPLE GLOBE");
      return;
    }
  } else if (token === terrainToken) {
    useSimpleGlobe(viewer);
    id = "ellipsoid";
  }
  const select = document.getElementById("terrain");
  if (select && select.value !== id) select.value = id;
}

async function setAllGraphics(on) {
  if (!state.viewer) return;
  const token = ++graphicsToken;
  if (on) {
    if (state.terrain !== "world") terrainBeforeHigh = state.terrain || "ellipsoid";
    basemapBeforeHigh = state.basemap || "satellite";
    graphicsHigh = true;
    syncGraphicsButton();
    tuneQuality(state.basemap || "natural");
    if (state.basemap !== "satellite") await applyBasemap("satellite");
    if (token !== graphicsToken) return;
    await applyTerrain("world");
    if (token !== graphicsToken) return;
    if (state.terrain !== "world") {
      graphicsHigh = false;
      syncGraphicsButton();
      if (basemapBeforeHigh && state.basemap === "satellite" && basemapBeforeHigh !== "satellite") {
        await applyBasemap(basemapBeforeHigh);
      } else tuneQuality(state.basemap || "natural");
    }
    return;
  }
  graphicsHigh = false;
  syncGraphicsButton();
  const backMap = basemapBeforeHigh;
  const backTerrain = terrainBeforeHigh || "ellipsoid";
  basemapBeforeHigh = "";
  if (backMap && state.basemap === "satellite" && backMap !== "satellite") await applyBasemap(backMap);
  if (token !== graphicsToken) return;
  tuneQuality(state.basemap || "natural");
  if ((state.terrain || "ellipsoid") !== backTerrain) await applyTerrain(backTerrain);
}

function setSceneMode(mode) {
  const viewer = state.viewer;
  const scene = viewer && viewer.scene;
  if (!scene) return;
  const wanted = mode === "2d" ? "2d" : mode === "2.5d" ? "2.5d" : "3d";
  const target = wanted === "2d"
    ? Cesium.SceneMode.SCENE2D
    : wanted === "2.5d"
      ? Cesium.SceneMode.COLUMBUS_VIEW
      : Cesium.SceneMode.SCENE3D;
  if (scene.mode !== target && scene.mode !== Cesium.SceneMode.MORPHING) {
    if (wanted === "2d") scene.morphTo2D(0.5);
    else if (wanted === "2.5d") {
      columbusFocus = columbusScreenCenter(viewer);
      // Instant switch: the animated morph pulls the camera out to a world view at 0,0.
      scene.morphToColumbusView(0);
    }
    else scene.morphTo3D(0.5);
  }
  syncSceneModeButtons(wanted);
}

// VIEW panel: 3D globe, 2.5D Columbus View (tilted flat map), 2D flat map.
function syncSceneModeButtons(mode) {
  for (const [id, value] of [["mode-3d", "3d"], ["mode-25d", "2.5d"], ["mode-2d", "2d"]]) {
    const el = document.getElementById(id);
    if (!el) continue;
    const on = mode === value;
    el.classList.toggle("on", on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

// Ground spot at the middle of the screen (lat/lon) plus the camera height, saved
// before switching into Columbus View so the tilted view stays over the same place.
let columbusFocus = null;
function columbusScreenCenter(viewer) {
  const camera = viewer.camera;
  const canvas = viewer.scene.canvas;
  const ellipsoid = viewer.scene.globe.ellipsoid;
  const center = new Cesium.Cartesian2(canvas.clientWidth * 0.5, canvas.clientHeight * 0.5);
  let picked = null;
  try { picked = camera.pickEllipsoid(center, ellipsoid); } catch (error) { picked = null; }
  const ground = picked ? Cesium.Cartographic.fromCartesian(picked, ellipsoid) : null;
  const here = camera.positionCartographic;
  const height = here && Number.isFinite(here.height) ? here.height : 4000000;
  if (ground) return { longitude: ground.longitude, latitude: ground.latitude, height };
  if (here && viewer.scene.mode === Cesium.SceneMode.SCENE3D) {
    return { longitude: here.longitude, latitude: here.latitude, height };
  }
  return null;
}

// In Columbus View, tilt the camera so the flat map is seen in perspective
// (about 45 degrees down) over the saved spot.
function frameColumbusView(viewer) {
  if (!viewer || viewer.scene.mode !== Cesium.SceneMode.COLUMBUS_VIEW) return;
  const focus = columbusFocus;
  columbusFocus = null;
  if (!focus) return;
  const target = Cesium.Cartesian3.fromRadians(focus.longitude, focus.latitude, 0);
  const range = Math.min(Math.max(focus.height * 1.3, 300), 18000000);
  viewer.camera.lookAt(target, new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-45), range));
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
}

function setViewOpen(open) {
  const panel = document.getElementById("view-settings");
  const reopen = document.getElementById("open-view");
  if (panel) panel.classList.toggle("is-closed", !open);
  if (reopen) {
    reopen.classList.toggle("is-on", open);
    reopen.setAttribute("aria-pressed", open ? "true" : "false");
    reopen.setAttribute("aria-label", open ? "Close view" : "View");
  }
}

function setPanel(which) {
  const rail = document.querySelector(".rail");
  const feed = document.querySelector(".feed-col");
  const backdrop = document.getElementById("panel-backdrop");
  const openMenu = which === "menu";
  const openList = which === "list";
  rail.classList.toggle("is-open", openMenu);
  feed.classList.toggle("is-open", openList);
  // The results list sits beside the categories. Do not dim them.
  backdrop.hidden = !openMenu;
  const menuBtn = document.getElementById("open-menu");
  const listBtn = document.getElementById("open-list");
  if (menuBtn) menuBtn.classList.toggle("is-on", openMenu);
  if (listBtn) listBtn.classList.toggle("is-on", openList);
}

function openGridFeed() {
  setFeedMode("returns");
  const welcome = document.getElementById("welcome");
  const grid = document.getElementById("grid-tester");
  const home = welcome && welcome.querySelector("[data-welcome-home]");
  if (welcome && !welcome.hidden) {
    if (grid) grid.hidden = true;
    if (home) home.hidden = false;
    welcome.setAttribute("aria-labelledby", "welcome-title");
    syncGridTesterButton();
  }
  setPanel("list");
}

async function startGlobe() {
  let startupMap = "satellite"; // Aerial photo (Esri World Imagery), same as the welcome intro and No Globe.
  let imagery;
  try {
    imagery = await imageryProvider(startupMap);
  } catch (error) {
    startupMap = "natural";
    imagery = await imageryProvider(startupMap);
  }
  const viewer = new Cesium.Viewer("cesium", {
    animation: false,
    timeline: false,
    baseLayerPicker: false,
    // Address search: Cesium's own Geocoder widget with a Mapbox service (geocoder.js).
    geocoder: window.GsaSearch ? window.GsaSearch.viewerOption() : false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    infoBox: false,
    selectionIndicator: false,
    baseLayer: new Cesium.ImageryLayer(imagery),
    // Flat Earth: a plain GeographicProjection (same as the default) that FLAT upgrades when it loads.
    mapProjection: window.GsaFlatBoot ? window.GsaFlatBoot.hostProjection() : undefined,
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    skyBox: false,
    orderIndependentTranslucency: false,
    useBrowserRecommendedResolution: false,
    contextOptions: {
      webgl: { antialias: !phoneLayout() },
    },
  });
  const controller = viewer.scene.screenSpaceCameraController;
  controller.minimumZoomDistance = 1;
  controller.maximumZoomDistance = 40000000;
  viewer.scene.globe.maximumScreenSpaceError = 4;
  viewer.scene.globe.depthTestAgainstTerrain = false;
  viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#070b10");
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#10202c");
  viewer.scene.globe.enableLighting = false;
  state.viewer = viewer;
  if (window.GsaSearch) window.GsaSearch.attach(viewer);
  state.basemap = startupMap;
  state.terrain = "ellipsoid";
  tuneQuality(startupMap);
  const basemapSelect = document.getElementById("basemap");
  if (basemapSelect) basemapSelect.value = startupMap;
  state.outageSource = new Cesium.CustomDataSource("outages");
  state.ukOutSource = new Cesium.CustomDataSource("ukout");
  state.caOutSource = new Cesium.CustomDataSource("caout");
  state.auOutSource = new Cesium.CustomDataSource("auout");
  state.hungerSource = new Cesium.CustomDataSource("hunger");
  state.streamSource = new Cesium.CustomDataSource("hpdb-streams");
  state.conflictSource = new Cesium.CustomDataSource("conflicts");
  state.scanSource = new Cesium.CustomDataSource("scan");
  state.scanSource.show = true;
  viewer.dataSources.add(state.outageSource);
  viewer.dataSources.add(state.ukOutSource);
  viewer.dataSources.add(state.caOutSource);
  viewer.dataSources.add(state.auOutSource);
  viewer.dataSources.add(state.hungerSource);
  viewer.dataSources.add(state.streamSource);
  viewer.dataSources.add(state.conflictSource);
  viewer.dataSources.add(state.scanSource);
  viewer.camera.changed.addEventListener(refreshPhoneArcs);
  for (const key of ["jamming", "aircraft", "airemerg", "ships", "mesh", "disease", "animal", "amfm", "effects", "quakes", "sats", ...SPACE_KEYS]) {
    state.live[key].source = new Cesium.CustomDataSource(key);
    viewer.dataSources.add(state.live[key].source);
  }
  viewer.scene.preRender.addEventListener(cullAircraftHorizon);
  viewer.scene.preRender.addEventListener(keepFlatMapIntact);
  viewer.scene.morphComplete.addEventListener(() => {
    if (viewer.scene.mode === Cesium.SceneMode.COLUMBUS_VIEW) frameColumbusView(viewer);
  });
  viewer.scene.preRender.addEventListener(placeCreditBehindGlobe);
  viewer.scene.preRender.addEventListener(keepPinsOnMap);
  viewer.camera.moveEnd.addEventListener(() => {
    if (state.layers.ships) scheduleShips();
  });
  setInterval(() => {
    if (state.layers.ships) loadShips();
  }, 45000);
  setInterval(() => {
    if (state.layers.mesh) loadMesh();
  }, 60000);
  setInterval(() => {
    if (state.layers.disease) loadDisease();
  }, 180000);
  setInterval(() => {
    if (state.layers.animal) loadAnimal();
  }, 600000);
  // EARTHQUAKES: USGS updates the feed every minute.
  setInterval(() => {
    if (state.layers.quakes && !document.hidden) loadQuakes({ force: true }).catch((error) => statusLive(error.message || String(error)));
  }, (window.GsaQuakes && window.GsaQuakes.POLL_MS) || 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (state.layers.quakes) scheduleQuakes();
    if (state.layers.aircraft) {
      tickAircraft();
      pollAircraft().catch((error) => statusLive(error.message || String(error)));
    }
  });
  if (window.GsaSpaceWeather) {
    window.GsaSpaceWeather.init({
      viewer: () => state.viewer,
      sourceFor: (key) => state.live[key] && state.live[key].source,
      setCount,
      statusLive: () => statusLive(),
      showLive,
    });
  }
  if (window.GsaInfra) {
    window.GsaInfra.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaFirearms) {
    window.GsaFirearms.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaCcw) {
    window.GsaCcw.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaUsPop) {
    window.GsaUsPop.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaWorldPop) {
    window.GsaWorldPop.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: (error) => statusLive(error),
      showCard: fillSelected,
      closePopups: closeMapPopups,
    });
  }
  if (window.GsaInternet) {
    window.GsaInternet.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaDelays) {
    window.GsaDelays.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaAirportWx) {
    window.GsaAirportWx.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaLaunches) {
    window.GsaLaunches.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaDams) {
    window.GsaDams.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaAirQuality) {
    window.GsaAirQuality.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaTfr) {
    window.GsaTfr.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaMilitias) {
    window.GsaMilitias.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaPowerLines) {
    window.GsaPowerLines.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaSky) {
    window.GsaSky.init({ viewer: () => state.viewer, setCount });
  }
  if (window.GsaParanormal) {
    window.GsaParanormal.init({
      viewer: () => state.viewer,
      setCount,
      statusLive: () => statusLive(),
    });
  }
  if (window.GsaCryptids) {
    window.GsaCryptids.init({ viewer: () => state.viewer, setCount, fly: (rect) => flyOverview(rect) });
  }
  // EXTRA LAYERS (extra-layers.js): ClimateViewer-equivalent packs, NASA GIBS, live feeds.
  if (window.GsaExtraLayers) {
    window.GsaExtraLayers.init({ viewer: () => state.viewer });
  }
  // SDR (sdr-popup.js): your own USB radio. Nothing touches USB until Connect SDR.
  if (window.GsaSdr) {
    try { window.GsaSdr.init({ viewer: () => state.viewer }); } catch (error) { console.warn("SDR init failed", error); }
  }
  if (window.GsaCommunity) {
    try { window.GsaCommunity.init({ viewer: () => state.viewer }); } catch (error) { console.warn("Community Feed init failed", error); }
  }
  // LIVE CAMS (live-cams.js): public camera pins, loaded per layer when switched on.
  if (window.GsaLiveCams) {
    try { window.GsaLiveCams.init({ viewer: () => state.viewer }); } catch (error) { console.warn("Live Cams init failed", error); }
  }
  // NEWS (gdelt-news.js): Live Global News from the GDELT Project, off by default.
  if (window.GsaNews) {
    try { window.GsaNews.init({ viewer: () => state.viewer }); } catch (error) { console.warn("News init failed", error); }
  }
  // DISEASE and CHEMICAL & BIOLOGICAL WEAPONS simulators (hazard-sim.js).
  if (window.GsaHazardSim) {
    try { window.GsaHazardSim.init({ viewer: () => state.viewer }); } catch (error) { console.warn("Simulators init failed", error); }
  }
  for (const key of Object.keys(state.layers)) setLayer(key, state.layers[key]);
  state.mapReady = true;
  viewer.camera.setView({
    destination: Cesium.Rectangle.fromDegrees(-168, -48, 150, 72),
  });
  // A shared link replaces that wide view before the welcome intro can start.
  if (window.GsaMapLink && window.GsaMapLink.hasView()) window.GsaMapLink.applyCamera(viewer);
  // First launch view picker (welcome.js): turns on preset layers and flies the camera.
  if (window.GsaWelcome) {
    // GS-239: a failure in the Welcome/Layers picker must never stop the rest of
    // startGlobe() or boot()'s hookUi() from wiring the Layers and header buttons.
    try {
    window.GsaWelcome.init({
      viewer: () => state.viewer,
      setLayer,
      phone: phoneLayout,
      setBasemap: (id) => applyBasemap(id),
      closePanels: () => setPanel(""),
      openGridTester,
      syncGridTester: syncGridTesterButton,
      syncLayers: syncLayersButton,
    });
    } catch (error) { console.warn("Welcome/Layers init failed", error); }
  }
  if (window.GsaMapLink) {
    window.GsaMapLink.arm(viewer);
    window.GsaMapLink.applyLayers();
  }
  initEarthSpin(viewer);
  initEarthZoom(viewer);
  initGlobeLevelControls(viewer);
  initPinZoomAndLabels(viewer);
  if (window.GsaStreet) window.GsaStreet.attach(viewer);
  if (window.GsaMeasure) window.GsaMeasure.attach(viewer);
  // Flat Earth view: adds the FLAT button; its code loads only when FLAT is pressed (?flat=0 turns it off).
  if (window.GsaFlatBoot) window.GsaFlatBoot.attach(viewer, { dayNight: () => Boolean(state.layers.daynight || state.layers.sky) });
  dismissBootSplash();
  // Do not pin a hardcoded city. Place the location pin only after a fresh lookup.
  if (window.GsaSearch && window.GsaSearch.locateStartup) {
    window.GsaSearch.locateStartup().then((info) => {
      if (info) setVisitorOrigin(info);
    });
  }
  // Take over LEFT_CLICK. Cesium's default picker uses scene.pick (first hit only),
  // and pins are drawn with disableDepthTestDistance so they stay visible while the
  // globe is still the first pick. This handler drill-picks and prefers layer pins.
  // Empty ground is not a pin; a temporary imagery entity is not a layer pin either.
  viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
  const popupClicks = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  popupClicks.setInputAction((click) => {
    // Street view owns the click while it is on, including taps on pins.
    if (window.GsaStreet && window.GsaStreet.active() && window.GsaStreet.pick(click.position)) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      return;
    }
    // Measuring tape owns the click while it is on, including taps on pins.
    if (window.GsaMeasure && window.GsaMeasure.active() && window.GsaMeasure.addPoint(click.position)) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      return;
    }
    // Cluster click: zoom-to-fit via GsaCluster (cluster.js). Any layer that
    // tags a pick with GsaCluster.tag() gets this automatically.
    if (window.GsaCluster && window.GsaCluster.handleClick && window.GsaCluster.handleClick(click.position, viewer)) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      return;
    }
    const sdrHit = window.GsaSdr && window.GsaSdr.pick(click.position);
    if (sdrHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(sdrHit);
      return;
    }
    const infraHit = window.GsaInfra && window.GsaInfra.pick(click.position);
    if (infraHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(infraHit);
      return;
    }
    // USA POWER LINES: a line under the tap opens the shared card (details load on first click).
    const powerHit = window.GsaPowerLines && window.GsaPowerLines.pick(click.position);
    if (powerHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      window.GsaPowerLines.open(powerHit, showLive);
      return;
    }
    const skyHit = window.GsaSky && window.GsaSky.pick(click.position);
    if (skyHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(skyHit);
      return;
    }
    const paranormalHit = window.GsaParanormal && window.GsaParanormal.pick(click.position);
    if (paranormalHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(paranormalHit);
      return;
    }
    const cryptidHit = window.GsaCryptids && window.GsaCryptids.pick(click.position);
    if (cryptidHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(cryptidHit);
      return;
    }
    const newsHit = window.GsaNews && window.GsaNews.pick(click.position);
    if (newsHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      if (!newsHit.cluster) closeMapPopups();
      window.GsaNews.open(newsHit, showLive);
      return;
    }
    const camHit = window.GsaLiveCams && window.GsaLiveCams.pick(click.position);
    if (camHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      if (!camHit.cluster) closeMapPopups();
      window.GsaLiveCams.open(camHit, showLive);
      return;
    }
    const extraHit = window.GsaExtraLayers && window.GsaExtraLayers.pick(click.position);
    if (extraHit) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      showLive(extraHit);
      return;
    }
    // Simulator zones and historical markers (hazard-sim.js) open their own cards.
    if (window.GsaHazardSim && window.GsaHazardSim.isOn() && window.GsaHazardSim.ownsPick(click.position)) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      window.GsaHazardSim.handleClick(click.position);
      return;
    }
    if (window.GsaHazardSim && window.GsaHazardSim.ownsNukePick && window.GsaHazardSim.ownsNukePick(click.position)) {
      if (viewer.selectedEntity) viewer.selectedEntity = undefined;
      closeMapPopups();
      window.GsaHazardSim.handleNukeClick(click.position);
      return;
    }
    const pinEntity = pickedMapPin(click.position);
    if (pinEntity) {
      // A state click should open the shared card beside that state, not in the corner.
      pendingUsPopClick = pinEntity._live && pinEntity._live.uspop ? usPopAnchorFromClick(click.position) : null;
      if (!pendingUsPopClick) usPopAnchor = null;
      if (viewer.selectedEntity === pinEntity) openPickedEntity(pinEntity);
      else viewer.selectedEntity = pinEntity;
      return;
    }
    // A click on the aircraft path line does nothing: it is not a pin and not empty ground.
    if (!pinEntity && aircraftPathHit(click.position)) return;
    if (window.GsaHazardSim && window.GsaHazardSim.isOn() && window.GsaHazardSim.handleClick(click.position)) return;
    if (state.layers.effects && window.GsaEffectsRadius && window.GsaEffectsRadius.handleClick(click.position)) return;
    // WORLD: empty ground asks for the 2015 people-per-km² number in that ~1 km square.
    // Clear a previous pin first. selectedEntityChanged closes cards, and that
    // must happen before the world card opens.
    if (viewer.selectedEntity) viewer.selectedEntity = undefined;
    if (window.GsaWorldPop && window.GsaWorldPop.handleClick(click.position)) return;
    // No layer pin in the drill-pick list: this is empty ground.
    closeMapPopups();
    if (viewer.selectedEntity) viewer.selectedEntity = undefined;
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  bindEffectsHud();
  viewer.scene.preRender.addEventListener(cullHorizonPins);
  viewer.scene.preRender.addEventListener(placeUsPopCard);
  viewer.selectedEntityChanged.addEventListener((entity) => {
    if (entity && (entity._hz || entity._nk)) {
      if (viewer.selectedEntity === entity) viewer.selectedEntity = undefined;
      return;
    }
    if (entity && entity._aircraftPath) return;
    if (!entity || !isMapPin(entity)) {
      // placeConflictMarkers() rebuilds entities and clears the selection; ignore that.
      if (pinOpenLock) return;
      closeMapPopups();
      if (entity && viewer.selectedEntity === entity) viewer.selectedEntity = undefined;
      return;
    }
    openPickedEntity(entity);
  });
}

function renderSearches(catalog) {
  const global = catalog.searches.filter((item) => item.group === "global");
  const unitedStates = catalog.searches.filter((item) => item.group === "us");
  const grid = document.createElement("div");
  grid.className = "grid-status";
  const caption = document.createElement("span");
  caption.textContent = "INTERNET GRID STATUS";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "grid-status-toggle";
  toggle.id = "grid-status";
  toggle.textContent = "Choose a test";
  toggle.dataset.scanId = "";
  toggle.setAttribute("aria-haspopup", "true");
  toggle.setAttribute("aria-expanded", "false");
  const scan = document.createElement("button");
  scan.type = "button";
  scan.id = "btn-grid-scan";
  scan.className = "grid-scan";
  scan.textContent = "LOCK & SCAN";
  const menu = document.createElement("div");
  menu.className = "grid-menu";
  menu.hidden = true;

  function closeMenus() {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }

  function addChoice(parent, item, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.id = item.id;
    button.textContent = label || item.label;
    button.addEventListener("click", () => {
      closeMenus();
      toggle.textContent = button.textContent;
      toggle.dataset.scanId = item.id;
    });
    parent.append(button);
    return button;
  }

  for (const item of global) {
    if (item.id === "united-states") continue;
    addChoice(menu, item);
  }

  toggle.addEventListener("click", () => {
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    toggle.setAttribute("aria-expanded", String(willOpen));
  });
  scan.addEventListener("click", () => {
    const id = toggle.dataset.scanId;
    if (!id) {
      setStatus("CHOOSE A TEST");
      return;
    }
    closeMenus();
    if (phoneLayout()) setPanel("");
    startScan(id);
  });
  document.addEventListener("click", (event) => {
    if (grid.contains(event.target)) return;
    closeMenus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenus();
  });
  grid.append(caption, toggle, scan, menu);
  fillUsTests(unitedStates);
  fillGridTester(catalog);
  document.querySelector(".country-pick").before(grid);
}

function fillUsTests(tests) {
  const select = document.getElementById("us-test");
  if (!select) return;
  const all = tests.find((item) => item.id === "us-everything");
  const rest = tests.filter((item) => item.id !== "us-everything");
  const options = [`<option value="">Choose a test</option>`];
  if (all) options.push(`<option value="${esc(all.id)}">All of the United States</option>`);
  for (const item of rest) options.push(`<option value="${esc(item.id)}">${esc(item.label)}</option>`);
  select.innerHTML = options.join("");
}

function syncUsTests() {
  const country = document.getElementById("country");
  const tests = document.getElementById("us-test");
  if (!country || !tests) return;
  const show = country.value === "United States";
  tests.hidden = !show;
  if (!show) tests.value = "";
}

function syncLayersButton() {
  const arrow = document.getElementById("open-menu");
  if (arrow) {
    arrow.classList.remove("is-on");
    arrow.setAttribute("aria-pressed", "false");
    arrow.setAttribute("aria-label", "Reset map");
  }
  const btn = document.getElementById("open-categories");
  if (!btn) return;
  btn.setAttribute("aria-label", "Layers");
  const on = Boolean(window.GsaWelcome && window.GsaWelcome.isOpen && window.GsaWelcome.isOpen());
  btn.classList.toggle("is-on", on);
  btn.setAttribute("aria-pressed", on ? "true" : "false");
}

// The header stats bar (CHECKED / ONLINE / OFFLINE / UPTIME) shows only while the Grid Tester
// panel is open or a grid pass is running or still drawn on the map.
function syncGridMeters() {
  const welcome = document.getElementById("welcome");
  const grid = document.getElementById("grid-tester");
  const panelOpen = Boolean(welcome && !welcome.hidden && grid && !grid.hidden);
  const passOnMap = Boolean(state.running || state.scanLive || state.scanWanted);
  document.body.classList.toggle("grid-tester-active", panelOpen || passOnMap);
}

function syncGridTesterButton() {
  syncGridMeters();
  const btn = document.getElementById("open-grid-tester");
  if (!btn) return;
  const welcome = document.getElementById("welcome");
  const grid = document.getElementById("grid-tester");
  const overlayOpen = Boolean(welcome && !welcome.hidden);
  const gridOpen = Boolean(grid && !grid.hidden && overlayOpen);
  btn.hidden = !state.gridTester || gridOpen || overlayOpen;
}

function openGridTester() {
  const welcome = document.getElementById("welcome");
  const grid = document.getElementById("grid-tester");
  const home = welcome && welcome.querySelector("[data-welcome-home]");
  if (!welcome || !grid) return;
  if (window.GsaWelcome && window.GsaWelcome.releaseCamera) window.GsaWelcome.releaseCamera();
  if (home) home.hidden = true;
  grid.hidden = false;
  welcome.hidden = false;
  welcome.setAttribute("aria-labelledby", "grid-tester-title");
  document.documentElement.classList.remove("welcome-pending");
  document.body.classList.add("welcome-open");
  state.gridTester = true;
  grid.scrollTop = 0;
  syncGridTesterButton();
}

function fillGridTester(catalog) {
  const list = document.getElementById("grid-tester-list");
  if (!list || !catalog) return;
  state.catalogSearches = catalog.searches || [];
  const icon = '<span class="welcome-icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><circle cx="12" cy="6.4" r="3.5"/><path d="M12 3.1v6.6M9.1 5.1h5.8M9.4 7.7h5.2M12 9.9v2M4.2 11.9h15.6M4.2 11.9v1.8M12 11.9v1.8M19.8 11.9v1.8M2.2 18.5h4.6M9.7 18.5h4.6M17.2 18.5h4.6"/><rect x="2.2" y="14.3" width="4.6" height="3.4" rx="0.7"/><rect x="9.7" y="14.3" width="4.6" height="3.4" rx="0.7"/><rect x="17.2" y="14.3" width="4.6" height="3.4" rx="0.7"/></svg></span>';
  const row = (item) => `<button type="button" class="welcome-row" data-grid-test="${esc(item.id)}">${icon}<span class="welcome-text"><strong>${esc(item.label)}</strong></span><span class="welcome-arrow" aria-hidden="true">→</span></button>`;
  const global = state.catalogSearches.filter((item) => item.group === "global");
  const us = state.catalogSearches.filter((item) => item.group === "us");
  list.innerHTML = `<p class="welcome-section">GLOBAL</p>${global.map(row).join("")}<p class="welcome-section">UNITED STATES</p>${us.map(row).join("")}`;
  if (list.dataset.bound === "1") return;
  list.dataset.bound = "1";
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-grid-test]");
    if (!button) return;
    for (const el of list.querySelectorAll("[data-grid-test]")) el.classList.toggle("is-primary", el === button);
    startScan(button.dataset.gridTest);
  });
}

function fillCountries(list) {
  const select = document.getElementById("country");
  const options = [`<option value="">Choose a Country</option>`];
  for (const name of list) options.push(`<option value="${esc(name)}">${esc(name)}</option>`);
  select.innerHTML = options.join("");
  syncUsTests();
}

function bindEffectsHud() {
  if (window.GsaEffectsRadius && state.viewer) {
    window.GsaEffectsRadius.bind({
      viewer: state.viewer,
      source: state.live.effects && state.live.effects.source,
      setCount,
      statusLive,
    });
  }
}

// ROTATE EARTH button: a slow continuous spin the visitor turns on and off.
// Any touch, click, drag or wheel on the globe, any camera flight, or the welcome
// picker stops it. Reduced motion is respected by default, but a press of this
// button is an explicit request, so it still spins (at the same gentle pace).
const earthSpin = { on: false, frame: 0, last: 0, viewer: null };

function earthSpinRate(camera) {
  // Degrees per second: one turn a minute from far out, slower as the camera nears the ground.
  const h = camera.positionCartographic ? camera.positionCartographic.height : 2e7;
  return Math.max(0.05, Math.min(6, (6 * h) / 6.0e6));
}

function earthSpinStep(now) {
  if (!earthSpin.on) return;
  const v = earthSpin.viewer;
  const b = document.body.classList;
  if (!v || b.contains("welcome-intro") || b.contains("welcome-spin")) {
    stopEarthSpin();
    return;
  }
  if (earthSpin.last) {
    const dt = Math.min(0.1, (now - earthSpin.last) / 1000);
    const cam = v.camera;
    if (!Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
    cam.rotate(Cesium.Cartesian3.UNIT_Z, Cesium.Math.toRadians(earthSpinRate(cam) * dt));
    if (v.scene.requestRender) v.scene.requestRender();
  }
  earthSpin.last = now;
  earthSpin.frame = requestAnimationFrame(earthSpinStep);
}

function paintEarthSpin() {
  const btn = document.getElementById("earth-spin");
  if (!btn) return;
  btn.setAttribute("aria-pressed", earthSpin.on ? "true" : "false");
  btn.setAttribute("aria-label", earthSpin.on ? "Stop rotating Earth" : "Rotate Earth");
  btn.title = earthSpin.on ? "Stop rotating Earth" : "Rotate Earth";
}

function startEarthSpin() {
  const v = earthSpin.viewer;
  if (!v || earthSpin.on) return;
  if (window.GsaWelcome && window.GsaWelcome.stopSpin) window.GsaWelcome.stopSpin();
  levelClearStepMemory();
  v.camera.cancelFlight();
  earthSpin.on = true;
  earthSpin.last = 0;
  earthSpin.frame = requestAnimationFrame(earthSpinStep);
  paintEarthSpin();
}

function stopEarthSpin() {
  if (earthSpin.frame) cancelAnimationFrame(earthSpin.frame);
  earthSpin.frame = 0;
  earthSpin.last = 0;
  if (!earthSpin.on) return;
  earthSpin.on = false;
  paintEarthSpin();
}

// Safety net: if any camera update (a wheel zoom right after the spin, for example) ever
// leaves the camera at NaN, Cesium stops rendering for good. Put the camera back on the
// last good pose before the frame draws, so the globe keeps working.
function guardCameraFinite(viewer) {
  const finite = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
  const good = { p: new Cesium.Cartesian3(), d: new Cesium.Cartesian3(), u: new Cesium.Cartesian3(), ok: false };
  viewer.scene.preRender.addEventListener(() => {
    const c = viewer.camera;
    if (finite(c.positionWC) && finite(c.directionWC) && finite(c.upWC)) {
      Cesium.Cartesian3.clone(c.positionWC, good.p);
      Cesium.Cartesian3.clone(c.directionWC, good.d);
      Cesium.Cartesian3.clone(c.upWC, good.u);
      good.ok = true;
      return;
    }
    if (!good.ok) return;
    stopEarthSpin();
    c.cancelFlight();
    c.setView({
      destination: Cesium.Cartesian3.clone(good.p),
      orientation: { direction: Cesium.Cartesian3.clone(good.d), up: Cesium.Cartesian3.clone(good.u) },
      endTransform: Cesium.Matrix4.IDENTITY,
    });
  });
}

// Far zoom: whole globe, top-down, centered in the free map area (GS-112).
// A tilted view (the aerial landing over Austin, for example) zoomed straight out
// kept its tilt, so the globe slid to the bottom of the screen and out of sight.
// Past FAR_START the camera eases toward looking at the center of the Earth, and
// by FAR_FULL the globe sits in the middle of the map area that panels leave
// free (right of the left panel, above a bottom sheet). Only the camera's aim
// changes, never its position, so flights, picking and panning work as before.
// Flights are left alone. The farthest zoom also grows when a short or narrow
// window needs more room to fit the whole globe; otherwise it matches the zoom
// slider's OUT end, so wheel, pinch and slider all stop at the same full globe.
const FAR_START = 3500000; // m above the ground
const FAR_FULL = 9000000;
const FAR_MID = 1500000;
const FAR_KEEP = 100000; // zooming out above this keeps the camera over the same spot
const far = { flightUntil: 0, free: null, freeAt: 0, zoomOut: false, zoomAt: 0, ptrs: new Map(), upAt: 0, inputAt: 0, prev: null, prevAt: 0, hdg: null, aimAt: 0, aimUntil: 0, pinch: null };
const FAR_QUIET_MS = 700; // after a drag, wheel or pinch ends, leave the camera alone this long (Cesium inertia)
const FAR_AIM_MS = 900; // the far-view re-centering runs only this long after a wheel or pinch, or after a flight lands
const FAR_ZOOM_MS = 450; // a wheel or pinch zoom-out counts as active this long after its last event

// Is the visitor dragging, or still coasting after a drag, wheel or pinch? Corrections that
// move the camera on their own stay out of the way then.
function farPointerHeld() {
  const now = performance.now();
  for (const [id, t] of far.ptrs) { if (now - t > 60000) far.ptrs.delete(id); }
  return far.ptrs.size > 0;
}
// A single-pointer drag, or the coast after one (a pinch with two pointers is not a drag).
function farDragBusy() {
  const now = performance.now();
  for (const [id, t] of far.ptrs) { if (now - t > 60000) far.ptrs.delete(id); }
  return far.ptrs.size === 1 || (far.ptrs.size === 0 && now - far.upAt < FAR_QUIET_MS);
}
function farUserBusy() {
  return farPointerHeld() || performance.now() - far.inputAt < FAR_QUIET_MS;
}
// Panels that sit over the map. Each one that hugs an edge narrows the free area.
const FAR_PANELS = ["#welcome:not([hidden]) .welcome-card", "#hz-hud:not([hidden])", "#effects-hud:not([hidden])",
  "#effects-results:not([hidden])", "#view-settings:not(.is-closed)"];
function farFreeArea(viewer) {
  const now = performance.now();
  if (far.free && now - far.freeAt < 400) return far.free;
  const canvas = viewer.scene.canvas;
  const c = canvas.getBoundingClientRect();
  let left = 0, right = 0, bottom = 0, top = 0;
  FAR_PANELS.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (!(r.width > 0 && r.height > 0) || st.visibility === "hidden" || st.display === "none" || Number(st.opacity) === 0) return;
      const x0 = Math.max(r.left, c.left), x1 = Math.min(r.right, c.right);
      const y0 = Math.max(r.top, c.top), y1 = Math.min(r.bottom, c.bottom);
      if (x1 - x0 < 20 || y1 - y0 < 20) return;
      const wide = (x1 - x0) > c.width * 0.6;
      if (!wide && x0 <= c.left + 24 && (y1 - y0) > c.height * 0.4) left = Math.max(left, x1 - c.left);
      else if (!wide && x1 >= c.right - 24 && (y1 - y0) > c.height * 0.4) right = Math.max(right, c.right - x0);
      else if (wide && y1 >= c.bottom - 24 && y0 > c.top + c.height * 0.2) bottom = Math.max(bottom, c.bottom - y0);
      else if (wide && y0 <= c.top + 24 && y1 < c.top + c.height * 0.5) top = Math.max(top, y1 - c.top);
    });
  });
  // Keep at least 40% of each side for the globe.
  left = Math.min(left, c.width * 0.6); right = Math.min(right, c.width * 0.6 - left);
  bottom = Math.min(bottom, c.height * 0.6); top = Math.min(top, c.height * 0.6 - bottom);
  far.free = { w: c.width, h: c.height, x: left, y: top, fw: c.width - left - right, fh: c.height - top - bottom };
  far.freeAt = now;
  return far.free;
}
function farFocal(viewer, free) {
  const fr = viewer.camera.frustum;
  const fovy = fr && Number.isFinite(fr.fovy) ? fr.fovy : Cesium.Math.toRadians(60);
  return (free.h / 2) / Math.tan(fovy / 2);
}
// Height that fits the whole globe in the free area with a margin.
function farFitHeight(viewer, free) {
  const R = 6378137;
  const rpx = 0.42 * Math.min(free.fw, free.fh);
  if (!(rpx > 20)) return 0;
  const a = Math.atan(rpx / farFocal(viewer, free));
  return R / Math.sin(a) - R;
}
function initFarView(viewer) {
  const cam = viewer.camera;
  const controller = viewer.scene.screenSpaceCameraController;
  const flyTo = cam.flyTo.bind(cam);
  cam.flyTo = (options) => {
    const o = Object.assign({}, options || {});
    const secs = Number.isFinite(o.duration) ? o.duration : 3;
    far.flightUntil = performance.now() + secs * 1000 + 400;
    const done = o.complete, cancel = o.cancel;
    o.complete = function () { far.flightUntil = 0; far.aimUntil = performance.now() + 1500; if (done) done.apply(this, arguments); };
    o.cancel = function () { far.flightUntil = 0; if (cancel) cancel.apply(this, arguments); };
    return flyTo(o);
  };
  const tmp = { d0: new Cesium.Cartesian3(), u0: new Cesium.Cartesian3(), r0: new Cesium.Cartesian3(), d: new Cesium.Cartesian3(), u: new Cesium.Cartesian3(), t: new Cesium.Cartesian3() };
  // Zooming out keeps the globe where the visitor left it. Cesium zooms along the ray
  // through the cursor (or along the tilt), so a zoom-out from an off-center cursor or a
  // tilted view slides the camera sideways over the Earth. The view then looks like the
  // globe turned by itself, and zooming back in lands somewhere else. From FAR_KEEP (100 km) up,
  // while the visitor is zooming (wheel, pinch, right or middle drag), each frame's
  // sideways slide is undone so the camera only moves straight up over the same spot.
  // Zooming in, panning, flights and the zoom slider are left alone.
  // Which gesture is active, from the input events themselves (never from camera motion):
  // a wheel zoom-out, or a pinch that closes the fingers. A drag, a two-finger pan, a wheel
  // zoom-in or a key press ends it. Times are wall-clock, so the frame rate does not matter.
  const canvasEl = viewer.scene.canvas;
  const cap = { capture: true, passive: true };
  const stamp = () => { far.inputAt = performance.now(); };
  canvasEl.addEventListener("wheel", (e) => {
    stamp();
    far.zoomOut = e.deltaY > 0 && !farPointerHeld();
    far.zoomAt = performance.now();
    far.aimUntil = far.zoomAt + FAR_AIM_MS;
  }, cap);
  canvasEl.addEventListener("pointerdown", (e) => { far.ptrs.set(e.pointerId, performance.now()); far.zoomOut = false; stamp(); }, cap);
  const release = (e) => { if (far.ptrs.delete(e.pointerId)) { far.upAt = performance.now(); stamp(); } };
  window.addEventListener("pointerup", release, cap);
  window.addEventListener("pointercancel", release, cap);
  window.addEventListener("blur", () => { far.ptrs.clear(); far.zoomOut = false; });
  window.addEventListener("contextmenu", () => { far.ptrs.clear(); });
  window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.buttons === 0 && far.ptrs.size) far.ptrs.clear(); }, cap);
  window.addEventListener("keydown", () => { far.zoomOut = false; }, cap);
  const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const touchMid = (t) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  canvasEl.addEventListener("touchstart", () => { far.pinch = null; far.zoomOut = false; stamp(); }, cap);
  canvasEl.addEventListener("touchmove", (e) => {
    stamp();
    if (!e.touches || e.touches.length !== 2) { far.pinch = null; far.zoomOut = false; return; }
    far.aimUntil = performance.now() + FAR_AIM_MS;
    const d = touchDist(e.touches), m = touchMid(e.touches), last = far.pinch;
    far.pinch = { d, m };
    if (!last) return;
    const dd = d - last.d, dm = Math.hypot(m[0] - last.m[0], m[1] - last.m[1]);
    // Fingers closing, and closing more than the pair slides: a pinch zoom-out.
    far.zoomOut = dd < -2 && -dd > dm;
    if (far.zoomOut) far.zoomAt = performance.now();
  }, cap);
  const touchEnd = () => { far.pinch = null; far.zoomOut = false; stamp(); };
  canvasEl.addEventListener("touchend", touchEnd, cap);
  canvasEl.addEventListener("touchcancel", touchEnd, cap);
  // Heading of the view (0 = north up), read from "up" when looking steeply down so it
  // stays exact at a straight-down view, where Cesium's own heading is noisy.
  const farHeading = (c) => {
    const enu = Cesium.Transforms.eastNorthUpToFixedFrame(c.positionWC);
    const inv = Cesium.Matrix4.getMatrix3(Cesium.Matrix4.inverseTransformation(enu, new Cesium.Matrix4()), new Cesium.Matrix3());
    const dirL = Cesium.Matrix3.multiplyByVector(inv, c.directionWC, new Cesium.Cartesian3());
    const v = dirL.z < -0.7 ? Cesium.Matrix3.multiplyByVector(inv, c.upWC, new Cesium.Cartesian3()) : dirL;
    const h = Math.atan2(v.x, v.y);
    return Number.isFinite(h) ? h : null;
  };
  viewer.scene.preRender.addEventListener(() => {
    const prev = far.prev;
    far.prev = null;
    // Never touch the camera during a flight, in a flat map, or while another feature
    // (a simulator's ground-zero view, for example) holds the camera in its own frame.
    if (performance.now() < far.flightUntil || cam._currentFlight) { far.hdg = null; return; }
    if (viewer.scene.mode !== Cesium.SceneMode.SCENE3D) { far.hdg = null; return; }
    if (!Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) { far.hdg = null; return; }
    const now = cam.positionCartographic;
    if (!now || !Number.isFinite(now.height) || !Number.isFinite(now.longitude) || !Number.isFinite(now.latitude)) { far.hdg = null; return; }
    let lon = now.longitude, lat = now.latitude;
    const tNow = performance.now();
    // Only during a live wheel or pinch zoom-out, never during a drag or its coast. A frame
    // that follows a long stall (a slow device with many pins) is not trusted either.
    // The gesture stays live while the wheel is turning, and while the camera keeps rising
    // from it (Cesium's zoom coasts for a while, longer at a low frame rate). Any other input
    // ends it. It never runs on its own camera motion without a zoom-out input first.
    const rising = prev && now.height > prev.height * 1.0005;
    if (far.zoomOut && tNow - far.zoomAt >= FAR_ZOOM_MS && !rising) far.zoomOut = false;
    const zooming = far.zoomOut && !farPointerHeld();
    const fresh = prev && tNow - far.prevAt < 1500;
    let kept = false;
    if (zooming && fresh && now.height > FAR_KEEP && now.height > prev.height * 1.0005 && !(typeof earthZoom !== "undefined" && earthZoom.dragging)) {
      if (Math.abs(lon - prev.longitude) + Math.abs(lat - prev.latitude) > 1e-9) {
        // Move the camera back over the old spot, carrying aim and "up" with it (tilt and
        // roll stay), then put the heading back exactly where it was.
        const E = Cesium.Ellipsoid.WGS84;
        const n1 = E.geodeticSurfaceNormal(cam.positionWC, new Cesium.Cartesian3());
        const n0 = E.geodeticSurfaceNormal(Cesium.Cartesian3.fromRadians(prev.longitude, prev.latitude, 0), new Cesium.Cartesian3());
        const axis = Cesium.Cartesian3.cross(n1, n0, new Cesium.Cartesian3());
        const sinA = Cesium.Cartesian3.magnitude(axis);
        const hdg0 = far.hdg;
        if (sinA > 1e-12 && sinA < 0.85 && hdg0 !== null) { // a slide of more than ~58 deg is not a zoom ray
          const ang = Math.atan2(sinA, Cesium.Cartesian3.dot(n1, n0));
          const rot = Cesium.Matrix3.fromQuaternion(Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.divideByScalar(axis, sinA, axis), ang));
          let dir = Cesium.Matrix3.multiplyByVector(rot, cam.directionWC, new Cesium.Cartesian3());
          let up = Cesium.Matrix3.multiplyByVector(rot, cam.upWC, new Cesium.Cartesian3());
          const dest = Cesium.Cartesian3.fromRadians(prev.longitude, prev.latitude, now.height);
          // Heading as it would be at the new spot, then turn about the local vertical.
          const enu = Cesium.Transforms.eastNorthUpToFixedFrame(dest);
          const inv = Cesium.Matrix4.getMatrix3(Cesium.Matrix4.inverseTransformation(enu, new Cesium.Matrix4()), new Cesium.Matrix3());
          const dl = Cesium.Matrix3.multiplyByVector(inv, dir, new Cesium.Cartesian3());
          const ul = Cesium.Matrix3.multiplyByVector(inv, up, new Cesium.Cartesian3());
          const vv = dl.z < -0.7 ? ul : dl;
          const h1 = Math.atan2(vv.x, vv.y);
          if (Number.isFinite(h1)) {
            // Heading grows clockwise (east of north); a counter-clockwise turn about up lowers it.
            const turn = Cesium.Math.negativePiToPi(h1 - hdg0);
            const spin = Cesium.Matrix3.fromQuaternion(Cesium.Quaternion.fromAxisAngle(n0, turn));
            dir = Cesium.Matrix3.multiplyByVector(spin, dir, dir);
            up = Cesium.Matrix3.multiplyByVector(spin, up, up);
            Cesium.Cartesian3.normalize(dir, dir);
            // Keep "up" exactly square to the aim.
            Cesium.Cartesian3.subtract(up, Cesium.Cartesian3.multiplyByScalar(dir, Cesium.Cartesian3.dot(up, dir), new Cesium.Cartesian3()), up);
            Cesium.Cartesian3.normalize(up, up);
            if ([dir.x, dir.y, dir.z, up.x, up.y, up.z].every(Number.isFinite)) {
              lon = prev.longitude; lat = prev.latitude; kept = true;
              cam.setView({ destination: dest, orientation: { direction: dir, up: up }, endTransform: Cesium.Matrix4.IDENTITY });
            }
          }
        }
      }
    }
    // The heading is only re-read when the correction did not run, so it cannot drift.
    if (!kept) far.hdg = farHeading(cam);
    far.prev = { height: now.height, longitude: lon, latitude: lat };
    far.prevAt = tNow;
  });
  viewer.scene.preRender.addEventListener(() => {
    const tAim = performance.now();
    const dtAim = far.aimAt ? Math.min(1000, tAim - far.aimAt) : 16.7;
    far.aimAt = tAim;
    if (tAim < far.flightUntil) return;
    if (viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
    const carto = cam.positionCartographic;
    const h = carto && carto.height;
    const free = farFreeArea(viewer);
    const fit = farFitHeight(viewer, free);
    // Same farthest zoom as the OUT end of the zoom slider (the phone path that
    // already worked), raised only if this window needs more room for the globe.
    const overview = (typeof earthZoom !== "undefined" && earthZoom.overviewHeight) || ZOOM_OUT_FALLBACK;
    const maxZoom = Math.max(overview, fit);
    if (Math.abs(controller.maximumZoomDistance - maxZoom) > 1000) controller.maximumZoomDistance = maxZoom;
    if (!(h > FAR_MID)) return;
    // Re-centering the aim moves the camera on its own, so it waits while the visitor drags or
    // the globe coasts after a drag (the aim catches up right after, at the same pace).
    if (farDragBusy()) return;
    // At rest the camera never moves by itself: only a live wheel or pinch, or a flight that
    // just landed, may re-center (the free area is read from the page layout, which can flicker).
    if (tAim > far.aimUntil) return;
    let t = Math.min(1, Math.max(0, (h - FAR_START) / (FAR_FULL - FAR_START)));
    if (h <= FAR_START) {
      // Safety net between FAR_MID and FAR_START: only step in when the Earth's
      // center has left the screen (a steep tilt), and then ease it back gently.
      const w = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, Cesium.Cartesian3.ZERO);
      const facing = Cesium.Cartesian3.dot(cam.directionWC, Cesium.Cartesian3.negate(cam.positionWC, tmp.t)) > 0;
      if (facing && w && w.x > 0 && w.y > 0 && w.x < free.w && w.y < free.h) return;
      t = 0.3;
    }
    const pos = cam.positionWC;
    // Straight at the Earth's center, keeping the current "up" (heading) as far as possible.
    Cesium.Cartesian3.normalize(Cesium.Cartesian3.negate(pos, tmp.d0), tmp.d0);
    Cesium.Cartesian3.subtract(cam.upWC, Cesium.Cartesian3.multiplyByScalar(tmp.d0, Cesium.Cartesian3.dot(cam.upWC, tmp.d0), tmp.t), tmp.u0);
    if (Cesium.Cartesian3.magnitude(tmp.u0) < 1e-6) {
      // Looking along "up": fall back to north.
      Cesium.Cartesian3.subtract(Cesium.Cartesian3.UNIT_Z, Cesium.Cartesian3.multiplyByScalar(tmp.d0, Cesium.Cartesian3.dot(Cesium.Cartesian3.UNIT_Z, tmp.d0), tmp.t), tmp.u0);
    }
    Cesium.Cartesian3.normalize(tmp.u0, tmp.u0);
    Cesium.Cartesian3.cross(tmp.d0, tmp.u0, tmp.r0);
    // Aim off center so the Earth's center lands in the middle of the free area.
    const f = farFocal(viewer, free);
    const dx = (free.x + free.fw / 2 - free.w / 2) / f;
    const dy = (free.y + free.fh / 2 - free.h / 2) / f;
    Cesium.Cartesian3.clone(tmp.d0, tmp.d);
    Cesium.Cartesian3.add(tmp.d, Cesium.Cartesian3.multiplyByScalar(tmp.r0, -dx, tmp.t), tmp.d);
    Cesium.Cartesian3.add(tmp.d, Cesium.Cartesian3.multiplyByScalar(tmp.u0, dy, tmp.t), tmp.d);
    Cesium.Cartesian3.normalize(tmp.d, tmp.d);
    // Blend from the current aim, a little per frame, harder the farther out.
    // Same pace at any frame rate: the per-frame blend is defined for 60 fps and scaled by the real time.
    const k0 = t >= 1 ? 0.5 : 0.25 * t;
    const k = 1 - Math.pow(1 - k0, Math.max(0.25, Math.min(8, dtAim / 16.7)));
    const dir = Cesium.Cartesian3.lerp(cam.directionWC, tmp.d, k, new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(dir, dir);
    if (Cesium.Cartesian3.dot(dir, cam.directionWC) > 0.9999999 && t < 1) return;
    if (Cesium.Cartesian3.dot(tmp.d, cam.directionWC) > 0.99999995) return;
    const up = Cesium.Cartesian3.subtract(tmp.u0, Cesium.Cartesian3.multiplyByScalar(dir, Cesium.Cartesian3.dot(tmp.u0, dir), tmp.t), new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(up, up);
    cam.setView({ destination: Cesium.Cartesian3.clone(pos), orientation: { direction: dir, up: up }, endTransform: Cesium.Matrix4.IDENTITY });
    if (viewer.scene.requestRender) viewer.scene.requestRender();
  });
  window.addEventListener("resize", () => { far.free = null; });
  window.GsaFarView = {
    state: () => {
      const c = cam.positionCartographic;
      return { heightKm: c ? Math.round(c.height / 1000) : null, pitchDeg: Math.round(Cesium.Math.toDegrees(cam.pitch) * 10) / 10, maxZoomKm: Math.round(controller.maximumZoomDistance / 1000), free: farFreeArea(viewer) };
    },
    centerXY: () => {
      const w = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, Cesium.Cartesian3.ZERO);
      return w ? { x: Math.round(w.x), y: Math.round(w.y) } : null;
    },
  };
}

function initEarthSpin(viewer) {
  earthSpin.viewer = viewer;
  const btn = document.getElementById("earth-spin");
  if (btn) btn.addEventListener("click", () => (earthSpin.on ? stopEarthSpin() : startEarthSpin()));
  const canvas = viewer.scene && viewer.scene.canvas;
  if (canvas) {
    ["pointerdown", "mousedown", "touchstart", "wheel"].forEach((type) => {
      canvas.addEventListener(type, stopEarthSpin, { capture: true, passive: true });
    });
  }
  window.addEventListener("keydown", (event) => {
    if (/^Arrow|^[+\-=wasdqe]$/i.test(event.key) && event.target === document.body) stopEarthSpin();
  });
  // Every flight (presets, search, pins, welcome) goes through camera.flyTo; stop the spin first.
  const cam = viewer.camera;
  const flyTo = cam.flyTo.bind(cam);
  cam.flyTo = (options) => {
    stopEarthSpin();
    return flyTo(options);
  };
  guardCameraFinite(viewer);
  initFarView(viewer);
  window.GsaEarthSpin = { start: startEarthSpin, stop: stopEarthSpin, isOn: () => earthSpin.on };
}

// ZOOM slider: the bottom-right magnifying-glass button only opens or closes
// a compact logarithmic zoom slider. IN / OUT on the bar fly the camera.
const ZOOM_IN_HEIGHT = 1800;
const ZOOM_OUT_FALLBACK = 18000000;
const ZOOM_FLY_SECONDS = 1.4;
const earthZoom = { viewer: null, dragging: false, overviewHeight: ZOOM_OUT_FALLBACK };

function zoomOverviewHeight(viewer) {
  // Always pull back at least 18,000 km so "all the way out" is a full globe on
  // both desktop and mobile. The default VIEW_WORLD rectangle sits much closer
  // on a tall phone and would only frame a region, not the whole Earth.
  let computed = 0;
  if (viewer && window.Cesium) {
    try {
      const world = (typeof VIEW_WORLD !== "undefined") ? VIEW_WORLD : [-168, -48, 150, 72];
      const rect = Cesium.Rectangle.fromDegrees(world[0], world[1], world[2], world[3]);
      const pos = viewer.camera.getRectangleCameraCoordinates(rect);
      if (pos) {
        const carto = Cesium.Cartographic.fromCartesian(pos);
        if (carto && Number.isFinite(carto.height) && carto.height > 1e6) computed = carto.height;
      }
    } catch (error) {
      /* fall through to the 18,000 km default */
    }
  }
  const height = Math.max(computed, ZOOM_OUT_FALLBACK);
  earthZoom.overviewHeight = height;
  return height;
}

function zoomCameraHeight(viewer) {
  const pos = viewer && viewer.camera && viewer.camera.positionCartographic;
  const height = pos && pos.height;
  return Number.isFinite(height) ? height : zoomOverviewHeight(viewer);
}

function zoomGroundTarget(viewer) {
  const camera = viewer.camera;
  const canvas = viewer.scene.canvas;
  const center = new Cesium.Cartesian2(canvas.clientWidth * 0.5, canvas.clientHeight * 0.5);
  let cartesian = camera.pickEllipsoid(center, viewer.scene.globe.ellipsoid);
  if (!cartesian && camera.getPickRay) {
    const ray = camera.getPickRay(center);
    if (ray && viewer.scene.globe && viewer.scene.globe.pick) {
      cartesian = viewer.scene.globe.pick(ray, viewer.scene);
    }
  }
  if (cartesian) {
    const carto = Cesium.Cartographic.fromCartesian(cartesian);
    if (carto && Number.isFinite(carto.latitude) && Number.isFinite(carto.longitude)) return carto;
  }
  const pos = camera.positionCartographic;
  if (pos && Number.isFinite(pos.latitude) && Number.isFinite(pos.longitude)) return pos;
  return null;
}

function zoomDestination(viewer, height) {
  const target = zoomGroundTarget(viewer);
  if (!target) return null;
  const ceiling = Math.max(zoomOverviewHeight(viewer), ZOOM_OUT_FALLBACK);
  const h = Math.max(ZOOM_IN_HEIGHT, Math.min(Number(height), ceiling));
  if (!Number.isFinite(h)) return null;
  return Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, h);
}

function zoomFlyDuration() {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0.2;
  } catch (error) {
    /* use the standard duration */
  }
  return ZOOM_FLY_SECONDS;
}

function zoomFlyTo(viewer, height) {
  const dest = zoomDestination(viewer, height);
  if (!dest) return;
  viewer.camera.flyTo({
    destination: dest,
    orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    duration: zoomFlyDuration(),
    complete: () => { paintEarthZoom(); syncZoomSlider(); },
    cancel: () => { paintEarthZoom(); syncZoomSlider(); },
  });
}

function zoomSetHeight(viewer, height) {
  const dest = zoomDestination(viewer, height);
  if (!dest) return;
  levelClearStepMemory();
  viewer.camera.cancelFlight();
  stopEarthSpin();
  viewer.camera.setView({
    destination: dest,
    orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  const pos = viewer.camera.position;
  if (!(pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z))) return;
  if (viewer.scene.requestRender) viewer.scene.requestRender();
}

function heightToSlider(height, viewer) {
  const hMax = zoomOverviewHeight(viewer);
  const hMin = ZOOM_IN_HEIGHT;
  const h = Math.min(hMax, Math.max(hMin, height));
  const t = (Math.log(h) - Math.log(hMax)) / (Math.log(hMin) - Math.log(hMax));
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(100, t * 100));
}

function sliderToHeight(value, viewer) {
  const hMax = zoomOverviewHeight(viewer);
  const hMin = ZOOM_IN_HEIGHT;
  const t = Math.max(0, Math.min(100, Number(value))) / 100;
  const height = Math.exp(Math.log(hMax) + t * (Math.log(hMin) - Math.log(hMax)));
  return Number.isFinite(height) ? height : hMax;
}

function paintEarthZoom() {
  const btn = document.getElementById("earth-zoom");
  if (!btn) return;
  const panel = document.getElementById("zoom-slider");
  const open = Boolean(panel && !panel.hidden);
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.setAttribute("aria-label", "Zoom controls");
  btn.title = "Zoom controls";
}

function zoomRangeEls() {
  return ["zoom-slider-range", "level-zoom-range"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
}

function isMobileGlobeControls() {
  return window.matchMedia("(max-width: 800px)").matches;
}

function syncZoomSlider() {
  if (earthZoom.dragging) return;
  const v = earthZoom.viewer;
  if (!v) return;
  const mobileVal = heightToSlider(zoomCameraHeight(v), v);
  const mobile = document.getElementById("zoom-slider-range");
  if (mobile && Math.abs(Number(mobile.value) - mobileVal) > 0.15) mobile.value = String(mobileVal);
  const level = document.getElementById("level-zoom-range");
  if (!level) return;
  const cap = levelCaptureLook(v);
  const basis = cap ? cap.range : zoomCameraHeight(v);
  const levelVal = heightToSlider(basis, v);
  if (Math.abs(Number(level.value) - levelVal) > 0.15) level.value = String(levelVal);
}

function openZoomSlider() {
  if (!isMobileGlobeControls()) return;
  const panel = document.getElementById("zoom-slider");
  if (!panel) return;
  panel.hidden = false;
  paintEarthZoom();
  syncZoomSlider();
}

function closeZoomSlider() {
  const panel = document.getElementById("zoom-slider");
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  earthZoom.dragging = false;
  paintEarthZoom();
}

function toggleZoomSlider() {
  const panel = document.getElementById("zoom-slider");
  if (!panel || panel.hidden) openZoomSlider();
  else closeZoomSlider();
}

function initEarthZoom(viewer) {
  earthZoom.viewer = viewer;
  zoomOverviewHeight(viewer);
  const btn = document.getElementById("earth-zoom");
  if (btn) btn.addEventListener("click", toggleZoomSlider);
  const close = document.getElementById("zoom-slider-close");
  if (close) close.addEventListener("click", closeZoomSlider);
  const bindRange = (range) => {
    if (!range) return;
    range.addEventListener("pointerdown", () => { earthZoom.dragging = true; });
    range.addEventListener("input", (event) => {
      earthZoom.dragging = true;
      zoomSetHeight(viewer, sliderToHeight(event.target.value, viewer));
    });
    const endDrag = () => {
      earthZoom.dragging = false;
      paintEarthZoom();
      syncZoomSlider();
    };
    range.addEventListener("pointerup", endDrag);
    range.addEventListener("pointercancel", endDrag);
    range.addEventListener("change", endDrag);
  };
  zoomRangeEls().forEach((range) => {
    if (range.id === "level-zoom-range") return;
    bindRange(range);
  });
  const onGlobeControlsBreak = () => {
    if (isMobileGlobeControls()) closeLevelPanel();
    else closeZoomSlider();
  };
  const mq = window.matchMedia("(max-width: 800px)");
  if (mq.addEventListener) mq.addEventListener("change", onGlobeControlsBreak);
  else if (mq.addListener) mq.addListener(onGlobeControlsBreak);
  const outBtn = document.getElementById("zoom-slider-out");
  const inBtn = document.getElementById("zoom-slider-in");
  if (outBtn) outBtn.addEventListener("click", () => zoomFlyTo(viewer, zoomOverviewHeight(viewer)));
  if (inBtn) inBtn.addEventListener("click", () => zoomFlyTo(viewer, ZOOM_IN_HEIGHT));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeZoomSlider();
  });
  viewer.camera.changed.addEventListener(() => {
    paintEarthZoom();
    syncZoomSlider();
  });
  viewer.camera.moveEnd.addEventListener(() => {
    if (!earthZoom.dragging) {
      paintEarthZoom();
      syncZoomSlider();
    }
  });
  paintEarthZoom();
  syncZoomSlider();
  window.GsaEarthZoom = {
    isOpen: () => {
      const panel = document.getElementById("zoom-slider");
      return Boolean(panel && !panel.hidden);
    },
    close: closeZoomSlider,
    open: openZoomSlider,
    height: () => zoomCameraHeight(earthZoom.viewer),
    overviewHeight: () => zoomOverviewHeight(earthZoom.viewer),
    inHeight: ZOOM_IN_HEIGHT,
  };
}

// Keep the globe upright (GS-115). Cesium's default Shift+left-drag is a camera
// "look" that adds roll, and tilt/pinch can fall back to the same look when a
// pick misses, which is how the globe ended up sideways with no way back.
// Shift+left-drag is remapped to the existing tilt control (heading from
// horizontal movement, pitch from vertical, including straight down). Roll is
// eased the short way to 0, and never during an intro flight, the welcome
// auto-orbit, the Rotate Earth spin, or far-zoom centering. Releasing a Ctrl
// or Shift drag near north eases heading to 0. Right-drag stays zoom.
// initFarView, picking and flights are left alone.
const LEVEL_ROLL_EPS = 0.007; // ~0.4 deg; leave tiny initFarView offsets alone
const LEVEL_ROLL_TAU = 0.16; // seconds; eases roll out in about half a second at any frame rate
const LEVEL_STEEP_PITCH = -1.13; // ~-65 deg; steeper than this the roll reading is not a real tilt
const LEVEL_NORTH_SNAP = 0.14; // ~8 deg
const LEVEL_NORTH_SECONDS = 0.45;
let levelRollEaseAt = 0;

function levelMotionDuration(seconds) {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Math.min(0.2, seconds);
  } catch (error) {
    /* use the standard duration */
  }
  return seconds;
}

function levelFlightBusy(camera) {
  if (performance.now() < far.flightUntil) return true;
  if (camera && camera._currentFlight) return true;
  return false;
}

function levelIdleBusy() {
  if (earthSpin.on) return true;
  const b = document.body.classList;
  if (b.contains("welcome-intro") || b.contains("welcome-spin") || b.contains("welcome-open")) return true;
  if (window.GsaWelcome && window.GsaWelcome.isSpinning && window.GsaWelcome.isSpinning()) return true;
  return false;
}

function levelNormalizedRoll(camera) {
  // Cesium often reports a near-zero roll as ±2π. Easing that "the long way"
  // to 0 tumbles the globe, which is what made the Earth spin on first load.
  const roll = Cesium.Math.negativePiToPi(camera.roll);
  return Number.isFinite(roll) ? roll : 0;
}

function levelEaseRoll(viewer) {
  const cam = viewer.camera;
  if (!cam || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  if (levelFlightBusy(cam) || levelIdleBusy()) return;
  // Never while the visitor drags, pinches or scrolls, or while Cesium coasts after that: the
  // ease would fight the gesture. It runs once the camera has been still for a moment.
  if (farUserBusy()) { levelRollEaseAt = 0; return; }
  const carto = cam.positionCartographic;
  // Far zoom is owned by initFarView (GS-112); do not rewrite the camera there.
  if (carto && carto.height > FAR_MID) return;
  // Looking steeply down, Cesium splits the turn of the map into heading and roll, so a
  // north-up view can read a roll near 90 deg (the far-zoom aim sits off center when a
  // simulator panel is open). Easing that "roll" to 0 turned the map sideways.
  if (cam.pitch < LEVEL_STEEP_PITCH) return;
  const roll = levelNormalizedRoll(cam);
  if (Math.abs(roll) < LEVEL_ROLL_EPS) {
    levelRollEaseAt = 0;
    return;
  }
  const now = performance.now();
  const dt = levelRollEaseAt ? Math.min(0.1, (now - levelRollEaseAt) / 1000) : 1 / 60;
  levelRollEaseAt = now;
  const next = roll * Math.exp(-dt / LEVEL_ROLL_TAU);
  const target = Math.abs(next) < LEVEL_ROLL_EPS * 0.25 ? 0 : next;
  const delta = target - roll;
  if (Math.abs(delta) < 1e-6) return;
  // Twist around the view direction only. Do not rewrite heading or pitch.
  // twistRight(amount) is look(direction, -amount), which increases roll by amount.
  cam.twistRight(delta);
}

function levelNorthDestination(viewer) {
  const cam = viewer.camera;
  const target = zoomGroundTarget(viewer);
  if (!target || !cam) return null;
  const heading = Cesium.Math.negativePiToPi(cam.heading);
  if (!Number.isFinite(heading) || Math.abs(heading) < 1e-4 || Math.abs(heading) > LEVEL_NORTH_SNAP) return null;
  const pitch = cam.pitch;
  const lookTarget = Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, target.height || 0);
  const range = Cesium.Cartesian3.distance(cam.positionWC, lookTarget);
  if (!(range > 1) || !Number.isFinite(pitch)) return null;
  const saved = {
    position: Cesium.Cartesian3.clone(cam.positionWC),
    heading: cam.heading,
    pitch,
    roll: cam.roll,
  };
  cam.lookAt(lookTarget, new Cesium.HeadingPitchRange(0, pitch, range));
  const dest = Cesium.Cartesian3.clone(cam.positionWC);
  const destPitch = cam.pitch;
  cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  cam.setView({
    destination: saved.position,
    orientation: { heading: saved.heading, pitch: saved.pitch, roll: saved.roll },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (!(dest && Number.isFinite(dest.x))) return null;
  return { dest, pitch: Number.isFinite(destPitch) ? destPitch : pitch };
}

function levelSnapNorth(viewer) {
  if (levelFlightBusy(viewer.camera)) return;
  if (viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const pose = levelNorthDestination(viewer);
  if (!pose) return;
  viewer.camera.cancelFlight();
  stopEarthSpin();
  viewer.camera.flyTo({
    destination: pose.dest,
    orientation: { heading: 0, pitch: pose.pitch, roll: 0 },
    duration: levelMotionDuration(LEVEL_NORTH_SECONDS),
  });
}

const LEVEL_FLY_SECONDS = 0.7;
const LEVEL_STEP_DEG = 10;
const LEVEL_STEP_SECONDS = 0.18;
const LEVEL_STEP_HOLD = 40; // degrees per second while the arrow is held
const earthLevel = { viewer: null, dragging: false };
let levelStepAnim = null;
let levelStepLast = null; // last intended camera heading/pitch, so steps stay on the 10° ladder

function levelCancelStepAnim() {
  if (!levelStepAnim) return;
  if (levelStepAnim.raf) cancelAnimationFrame(levelStepAnim.raf);
  levelStepAnim = null;
}

function levelClearStepMemory() {
  levelCancelStepAnim();
  levelStepLast = null;
}

// Do not let far-view re-centering undo an explicit heading or tilt change
// (it stays armed for 1.5s after Reset Orientation's flight).
function levelSuspendFarAim() {
  if (typeof far !== "undefined" && far) far.aimUntil = 0;
}

function levelHeadingDeg(camera) {
  const deg = Cesium.Math.toDegrees(Cesium.Math.zeroToTwoPi(camera.heading));
  if (!Number.isFinite(deg)) return 0;
  return deg >= 359.5 ? 0 : deg;
}

function levelTiltDeg(camera) {
  const tilt = Cesium.Math.toDegrees(camera.pitch) + 90;
  if (!Number.isFinite(tilt)) return 0;
  return Math.max(0, Math.min(90, tilt));
}

function levelHeadingLabel(deg) {
  const d = ((Math.round(deg) % 360) + 360) % 360;
  if (d === 0) return "0° N";
  if (d === 90) return "90° E";
  if (d === 180) return "180° S";
  if (d === 270) return "270° W";
  return `${d}°`;
}

function levelTiltLabel(tilt) {
  return `${Math.round(tilt)}°`;
}

// NSEW arrows nudge heading (left/right) or tilt (up/down) by 10° per click.
// Labels under the arrows are the fixed step, "−10°" / "+10°".
function paintEarthLevel() {
  if (earthLevel.dragging) return;
  const viewer = earthLevel.viewer;
  const headingEl = document.getElementById("level-heading");
  const tiltEl = document.getElementById("level-tilt");
  const headingVal = document.getElementById("level-heading-val");
  const tiltVal = document.getElementById("level-tilt-val");
  if (!viewer || !viewer.camera || !headingEl || !tiltEl) return;
  const heading = levelHeadingDeg(viewer.camera);
  const tilt = levelTiltDeg(viewer.camera);
  headingEl.value = String(Math.round(heading));
  tiltEl.value = String(Math.round(tilt * 2) / 2);
  if (headingVal) headingVal.value = levelHeadingLabel(heading);
  if (tiltVal) tiltVal.value = levelTiltLabel(tilt);
  const needle = document.getElementById("level-needle");
  if (needle) needle.setAttribute("transform", `rotate(${heading} 32 32)`);
  paintLevelGlobes(heading);
  levelMiniSchedule();
  const readout = document.getElementById("level-compass-readout");
  if (readout) readout.textContent = `${levelHeadingLabel(heading)} · ${levelTiltLabel(tilt)}`;
}

// Globe icons on the rotate and pan buttons turn with the Earth on screen
// (north up at heading 0). Only the globe art turns; arrows stay fixed.
// Writes only when the whole-degree heading changes.
let levelGlobeDeg = null;
function paintLevelGlobes(heading) {
  const deg = Math.round(((360 - heading) % 360 + 360) % 360) % 360;
  if (deg === levelGlobeDeg) return;
  levelGlobeDeg = deg;
  for (const g of document.querySelectorAll(".gs-globe-rot")) {
    g.setAttribute("transform", `rotate(${deg} ${g.dataset.cx} ${g.dataset.cy})`);
  }
}

// Live mini-globe for the rotate/pan icons (GS-115): Natural Earth 110m land
// (public domain), orthographic, centred on the view centre. Lazy-loaded when
// the popup opens; redrawn at most ~10 fps and only when the centre moves >1°.
const levelMini = { land: null, loading: false, lon: null, lat: null, timer: 0, last: 0 };
function levelMiniCentre() {
  const v = earthLevel.viewer;
  if (!v) return null;
  let c = zoomGroundTarget(v);
  if (!c) c = Cesium.Cartographic.fromCartesian(v.camera.positionWC);
  if (!c) return null;
  return { lon: Cesium.Math.toDegrees(c.longitude), lat: Cesium.Math.toDegrees(c.latitude) };
}
function levelMiniDraw() {
  levelMini.timer = 0;
  levelMini.last = performance.now();
  if (!levelMini.land || !levelPanelOpen()) return;
  const c = levelMiniCentre();
  if (!c) return;
  if (levelMini.lon !== null && Math.abs(c.lat - levelMini.lat) < 1 &&
      Math.abs(((c.lon - levelMini.lon + 540) % 360) - 180) < 1) return;
  levelMini.lon = c.lon;
  levelMini.lat = c.lat;
  const S = 128, R = 60, K = Math.PI / 180;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d");
  g.translate(S / 2, S / 2);
  const ocean = g.createRadialGradient(-R * 0.25, -R * 0.35, R * 0.1, 0, 0, R);
  ocean.addColorStop(0, "#3f6680");
  ocean.addColorStop(0.7, "#22394d");
  ocean.addColorStop(1, "#0f1c27");
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = ocean; g.fill();
  g.save(); g.clip();
  const l0 = c.lon * K, p0 = c.lat * K, sp0 = Math.sin(p0), cp0 = Math.cos(p0);
  g.beginPath();
  for (const ring of levelMini.land) {
    const pts = [];
    let any = false;
    for (let i = 0; i < ring.length; i += 2) {
      const l = ring[i] * 0.1 * K - l0, p = ring[i + 1] * 0.1 * K;
      const cp = Math.cos(p), sp = Math.sin(p);
      let x = cp * Math.sin(l), y = cp0 * sp - sp0 * cp * Math.cos(l);
      if (sp0 * sp + cp0 * cp * Math.cos(l) >= 0) any = true;
      else { const n = Math.hypot(x, y) || 1; x /= n; y /= n; }
      pts.push(x * R, -y * R);
    }
    if (!any) continue;
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
  }
  g.fillStyle = "#7fa894"; g.fill("nonzero");
  g.strokeStyle = "rgba(185, 220, 203, 0.8)"; g.lineWidth = 1; g.stroke();
  g.restore();
  const limb = g.createRadialGradient(-R * 0.25, -R * 0.35, R * 0.55, 0, 0, R);
  limb.addColorStop(0, "rgba(0,0,0,0)");
  limb.addColorStop(1, "rgba(0,0,0,0.55)");
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = limb; g.fill();
  g.lineWidth = 3; g.strokeStyle = "#9fd4e2"; g.stroke();
  const url = cv.toDataURL("image/png");
  for (const img of document.querySelectorAll(".gs-globe-live")) {
    img.setAttribute("href", url);
    img.setAttribute("visibility", "visible");
    const use = img.previousElementSibling;
    if (use && use.tagName.toLowerCase() === "use") use.setAttribute("visibility", "hidden");
  }
}
function levelMiniSchedule() {
  if (!levelPanelOpen()) return;
  if (!levelMini.land) {
    if (levelMini.loading) return;
    levelMini.loading = true;
    fetch("/ne-land-110m.json?v=20261204o")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (Array.isArray(d)) { levelMini.land = d; levelMiniSchedule(); } })
      .catch(() => {})
      .finally(() => { levelMini.loading = false; });
    return;
  }
  if (levelMini.timer) return;
  const wait = Math.max(0, 100 - (performance.now() - levelMini.last));
  levelMini.timer = setTimeout(levelMiniDraw, wait);
}

function levelLookDestination(viewer, heading, pitch) {
  const cam = viewer.camera;
  const target = zoomGroundTarget(viewer);
  if (!target || !cam) return null;
  const lookTarget = Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, target.height || 0);
  const range = Cesium.Cartesian3.distance(cam.positionWC, lookTarget);
  if (!(range > 1) || !Number.isFinite(heading) || !Number.isFinite(pitch)) return null;
  const saved = {
    position: Cesium.Cartesian3.clone(cam.positionWC),
    heading: cam.heading,
    pitch: cam.pitch,
    roll: cam.roll,
  };
  cam.lookAt(lookTarget, new Cesium.HeadingPitchRange(heading, pitch, range));
  const dest = Cesium.Cartesian3.clone(cam.positionWC);
  const destHeading = cam.heading;
  const destPitch = cam.pitch;
  cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  cam.setView({
    destination: saved.position,
    orientation: { heading: saved.heading, pitch: saved.pitch, roll: saved.roll },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (!(dest && Number.isFinite(dest.x))) return null;
  return {
    dest,
    heading: Number.isFinite(destHeading) ? destHeading : heading,
    pitch: Number.isFinite(destPitch) ? destPitch : pitch,
  };
}

function levelSetOrientation(viewer, heading, pitch) {
  const pose = levelLookDestination(viewer, heading, pitch);
  if (!pose) return;
  levelClearStepMemory();
  levelSuspendFarAim();
  viewer.camera.cancelFlight();
  stopEarthSpin();
  viewer.camera.setView({
    destination: pose.dest,
    orientation: { heading: pose.heading, pitch: pose.pitch, roll: 0 },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (viewer.scene.requestRender) viewer.scene.requestRender();
}

function levelGlobe(viewer) {
  // Reset orientation: heading north, straight down, roll 0, all in one
  // smooth flight from any start (sideways, upside down, aimed at the sky).
  if (!viewer || !viewer.camera) return;
  if (viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const cam = viewer.camera;
  let target = zoomGroundTarget(viewer);
  let height = zoomCameraHeight(viewer);
  const here = Cesium.Cartographic.fromCartesian(cam.positionWC);
  if (!target && here) target = here;
  if ((!Number.isFinite(height) || height < 1) && here) height = here.height;
  if (!target || !Number.isFinite(height) || height < 1) return;
  const dest = Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, height);
  if (!dest) return;
  if (window.GsaWelcome && window.GsaWelcome.stopSpin) window.GsaWelcome.stopSpin();
  levelClearStepMemory();
  cam.cancelFlight();
  stopEarthSpin();
  if (!Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  let painting = true;
  const tick = () => { if (!painting) return; paintEarthLevel(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const done = () => { painting = false; paintEarthLevel(); };
  cam.flyTo({
    destination: dest,
    orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    duration: levelMotionDuration(LEVEL_FLY_SECONDS),
    complete: done,
    cancel: done,
  });
}

function levelPanelOpen() {
  const panel = document.getElementById("level-panel");
  return Boolean(panel && !panel.hidden);
}

function openLevelPanel() {
  if (isMobileGlobeControls()) return;
  const panel = document.getElementById("level-panel");
  const btn = document.getElementById("earth-level");
  if (!panel) return;
  panel.hidden = false;
  if (btn) btn.setAttribute("aria-expanded", "true");
  paintEarthLevel();
  syncZoomSlider();
}

function closeLevelPanel() {
  const panel = document.getElementById("level-panel");
  const btn = document.getElementById("earth-level");
  if (panel) panel.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function toggleLevelPanel() {
  if (levelPanelOpen()) closeLevelPanel();
  else openLevelPanel();
}


const LEVEL_ROTATE_TAP = 15;
const LEVEL_ROTATE_HOLD = 40; // degrees per second while held
const LEVEL_HOLD_MS = 400;
const LEVEL_ZOOM_FACTOR = 0.55;

function bindHoldControl(el, onStep, onFrame) {
  if (!el) return;
  let down = false;
  let held = false;
  let timer = 0;
  let raf = 0;
  let last = 0;
  const stop = () => {
    down = false;
    held = false;
    if (timer) { clearTimeout(timer); timer = 0; }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const tick = (now) => {
    if (!down) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    onFrame(dt);
    raf = requestAnimationFrame(tick);
  };
  el.addEventListener("pointerdown", (event) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    try { el.setPointerCapture(event.pointerId); } catch (error) { /* not required */ }
    down = true;
    held = false;
    onStep();
    timer = setTimeout(() => {
      if (!down) return;
      held = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }, LEVEL_HOLD_MS);
  });
  ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"].forEach((type) => {
    el.addEventListener(type, stop);
  });
  el.addEventListener("contextmenu", (event) => event.preventDefault());
}

function levelRotateBy(viewer, degrees) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const heading = viewer.camera.heading + Cesium.Math.toRadians(degrees);
  // Exactly straight down (e.g. right after Reset Orientation) makes the
  // look-at heading degenerate, so nudge a hair off -90 for the turn.
  const pitch = Math.max(viewer.camera.pitch, -Cesium.Math.PI_OVER_TWO + 1e-3);
  levelSetOrientation(viewer, heading, pitch);
  paintEarthLevel();
}

function levelNorthUp(viewer) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const pose = levelLookDestination(viewer, 0, viewer.camera.pitch);
  if (!pose) return;
  levelClearStepMemory();
  viewer.camera.cancelFlight();
  stopEarthSpin();
  viewer.camera.flyTo({
    destination: pose.dest,
    orientation: { heading: 0, pitch: pose.pitch, roll: 0 },
    duration: levelMotionDuration(LEVEL_NORTH_SECONDS),
    complete: () => paintEarthLevel(),
    cancel: () => paintEarthLevel(),
  });
}

function levelPanBy(viewer, eastM, northM) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const target = zoomGroundTarget(viewer);
  if (!target) return;
  const radius = 6378137;
  const lat = target.latitude + northM / radius;
  const cosLat = Math.max(0.15, Math.cos(target.latitude));
  const lon = target.longitude + eastM / (radius * cosLat);
  const lookTarget = Cesium.Cartesian3.fromRadians(lon, lat, target.height || 0);
  const range = Cesium.Cartesian3.distance(viewer.camera.positionWC, Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, target.height || 0));
  if (!(range > 1)) return;
  levelSetOrientationAt(viewer, lookTarget, viewer.camera.heading, viewer.camera.pitch, range);
  paintEarthLevel();
}

function levelSetOrientationAt(viewer, lookTarget, heading, pitch, range) {
  const cam = viewer.camera;
  const saved = {
    position: Cesium.Cartesian3.clone(cam.positionWC),
    heading: cam.heading,
    pitch: cam.pitch,
    roll: cam.roll,
  };
  cam.lookAt(lookTarget, new Cesium.HeadingPitchRange(heading, pitch, range));
  const dest = Cesium.Cartesian3.clone(cam.positionWC);
  const destHeading = cam.heading;
  const destPitch = cam.pitch;
  cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  cam.setView({
    destination: saved.position,
    orientation: { heading: saved.heading, pitch: saved.pitch, roll: saved.roll },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (!(dest && Number.isFinite(dest.x))) return;
  levelClearStepMemory();
  cam.cancelFlight();
  stopEarthSpin();
  cam.setView({
    destination: dest,
    orientation: { heading: Number.isFinite(destHeading) ? destHeading : heading, pitch: Number.isFinite(destPitch) ? destPitch : pitch, roll: 0 },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (viewer.scene.requestRender) viewer.scene.requestRender();
}

function levelStepClampPitch(pitch, range) {
  const minP = -Cesium.Math.PI_OVER_TWO + 1e-3;
  // pitch 0 (tilt 90°) puts the camera at the look-at point's height, which is
  // on the ground. Keep a little elevation so lookAt stays valid at any range.
  let maxP = -1e-3;
  if (Number.isFinite(range) && range > 400) {
    const maxTilt = Math.acos(Math.min(1, 200 / range));
    if (Number.isFinite(maxTilt)) maxP = Math.min(maxP, maxTilt - Cesium.Math.PI_OVER_TWO);
  }
  if (!Number.isFinite(pitch)) return minP;
  return Math.max(minP, Math.min(maxP, pitch));
}

function levelStepEase(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

// Orbit around the same ground point so a heading/tilt step cannot slide the globe sideways.
// heading/pitch are the desired CAMERA values (what the sliders show). lookAt uses a
// different frame, so we solve for the look-at HPR that yields those camera values.
function levelApplyLook(viewer, lookTarget, heading, pitch, range) {
  const cam = viewer.camera;
  if (!cam || !lookTarget || !(range > 1)) return false;
  const wantP = levelStepClampPitch(pitch, range);
  const saved = {
    position: Cesium.Cartesian3.clone(cam.positionWC),
    heading: cam.heading,
    pitch: cam.pitch,
    roll: cam.roll,
  };
  let lookH = heading;
  let lookP = wantP;
  let dest, destHeading, destPitch;
  for (let i = 0; i < 8; i++) {
    lookP = levelStepClampPitch(lookP, range);
    cam.lookAt(lookTarget, new Cesium.HeadingPitchRange(lookH, lookP, range));
    dest = Cesium.Cartesian3.clone(cam.positionWC);
    destHeading = cam.heading;
    destPitch = cam.pitch;
    if (!(dest && Number.isFinite(dest.x) && Number.isFinite(destHeading) && Number.isFinite(destPitch))) break;
    const eH = Cesium.Math.negativePiToPi(heading - destHeading);
    const eP = wantP - destPitch;
    if (Math.abs(eH) < 1e-4 && Math.abs(eP) < 1e-4) break;
    lookH += eH;
    lookP += eP;
  }
  cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  if (!(dest && Number.isFinite(dest.x) && Number.isFinite(destHeading) && Number.isFinite(destPitch))) {
    cam.setView({
      destination: saved.position,
      orientation: { heading: saved.heading, pitch: saved.pitch, roll: saved.roll },
      endTransform: Cesium.Matrix4.IDENTITY,
    });
    return false;
  }
  cam.setView({
    destination: dest,
    orientation: { heading: destHeading, pitch: destPitch, roll: 0 },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (viewer.scene.requestRender) viewer.scene.requestRender();
  return true;
}

function levelCaptureLook(viewer) {
  const cam = viewer.camera;
  const target = zoomGroundTarget(viewer);
  if (!target || !cam) return null;
  const lookTarget = Cesium.Cartesian3.fromRadians(target.longitude, target.latitude, target.height || 0);
  const range = Cesium.Cartesian3.distance(cam.positionWC, lookTarget);
  if (!(range > 1)) return null;
  return { lookTarget, range };
}

// Left/right change heading, up/down change tilt, 10° per click. Repeated clicks
// add to the in-flight target so they accumulate instead of cancelling each other.
function levelNudgeOrientation(viewer, dHeadingDeg, dTiltDeg) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const cam = viewer.camera;
  const fromH = levelStepAnim && Number.isFinite(levelStepAnim.curH) ? levelStepAnim.curH : cam.heading;
  const fromP = levelStepAnim && Number.isFinite(levelStepAnim.curP) ? levelStepAnim.curP : cam.pitch;
  const baseH = levelStepAnim && Number.isFinite(levelStepAnim.toH)
    ? levelStepAnim.toH
    : (levelStepLast && Number.isFinite(levelStepLast.heading) ? levelStepLast.heading : cam.heading);
  const tilt0 = levelStepAnim && Number.isFinite(levelStepAnim.toP)
    ? Cesium.Math.toDegrees(levelStepAnim.toP) + 90
    : (levelStepLast && Number.isFinite(levelStepLast.tilt) ? levelStepLast.tilt : levelTiltDeg(cam));
  const tilt = Math.max(0, Math.min(90, tilt0 + dTiltDeg));
  const toH = baseH + Cesium.Math.toRadians(dHeadingDeg);
  if (Math.abs(toH - baseH) < 1e-8 && Math.abs(tilt - tilt0) < 1e-8) return;

  let lookTarget = levelStepAnim && levelStepAnim.lookTarget;
  let range = levelStepAnim && levelStepAnim.range;
  if (!lookTarget) {
    const cap = levelCaptureLook(viewer);
    if (!cap) {
      levelSetOrientation(viewer, toH, levelStepClampPitch(Cesium.Math.toRadians(tilt - 90)));
      paintEarthLevel();
      return;
    }
    lookTarget = cap.lookTarget;
    range = cap.range;
  }
  const toPClamped = levelStepClampPitch(Cesium.Math.toRadians(tilt - 90), range);
  const basePClamped = levelStepClampPitch(Cesium.Math.toRadians(tilt0 - 90), range);
  if (Math.abs(toH - baseH) < 1e-8 && Math.abs(toPClamped - basePClamped) < 1e-8) return;

  if (levelStepAnim && levelStepAnim.raf) cancelAnimationFrame(levelStepAnim.raf);
  levelSuspendFarAim();
  cam.cancelFlight();
  stopEarthSpin();

  const dur = levelMotionDuration(LEVEL_STEP_SECONDS) * 1000;
  const start = performance.now();
  const anim = {
    fromH,
    fromP,
    toH,
    toP: toPClamped,
    curH: fromH,
    curP: fromP,
    lookTarget,
    range,
    raf: 0,
  };
  levelStepAnim = anim;
  const tick = (now) => {
    if (levelStepAnim !== anim) return;
    const t = dur <= 0 ? 1 : Math.max(0, Math.min(1, (now - start) / dur));
    const e = levelStepEase(t);
    anim.curH = anim.fromH + (anim.toH - anim.fromH) * e;
    anim.curP = anim.fromP + (anim.toP - anim.fromP) * e;
    levelApplyLook(viewer, anim.lookTarget, anim.curH, anim.curP, anim.range);
    paintEarthLevel();
    if (t >= 1) {
      levelStepLast = { heading: anim.toH, tilt: Cesium.Math.toDegrees(anim.toP) + 90 };
      levelStepAnim = null;
      paintEarthLevel();
      return;
    }
    anim.raf = requestAnimationFrame(tick);
  };
  anim.raf = requestAnimationFrame(tick);
}

// Pan arrows are screen-relative: "up" moves toward the current heading.
function levelPanStep(viewer, rightSign, upSign, fraction) {
  const height = zoomCameraHeight(viewer);
  const step = Math.max(40, (Number.isFinite(height) ? height : 1000) * (fraction || 0.12));
  const h = viewer.camera.heading;
  const east = rightSign * Math.cos(h) + upSign * Math.sin(h);
  const north = -rightSign * Math.sin(h) + upSign * Math.cos(h);
  levelPanBy(viewer, east * step, north * step);
}

const levelZoomDrag = { cap: null };

function levelZoomHeight(viewer, height) {
  const cam = viewer.camera;
  const carto = cam && cam.positionCartographic;
  if (!carto) return false;
  const hMax = zoomOverviewHeight(viewer);
  const hMin = ZOOM_IN_HEIGHT;
  const next = Math.max(hMin, Math.min(hMax, Number(height)));
  if (!Number.isFinite(next) || Math.abs(next - carto.height) < 1) return false;
  const dest = Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, next);
  levelClearStepMemory();
  levelSuspendFarAim();
  cam.cancelFlight();
  stopEarthSpin();
  if (!Cesium.Matrix4.equals(cam.transform, Cesium.Matrix4.IDENTITY)) cam.lookAtTransform(Cesium.Matrix4.IDENTITY);
  cam.setView({
    destination: dest,
    orientation: { heading: cam.heading, pitch: cam.pitch, roll: 0 },
    endTransform: Cesium.Matrix4.IDENTITY,
  });
  if (viewer.scene.requestRender) viewer.scene.requestRender();
  paintEarthLevel();
  syncZoomSlider();
  return true;
}

function levelZoomByFactor(viewer, factor) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const cap = levelCaptureLook(viewer);
  const hMax = zoomOverviewHeight(viewer);
  const hMin = ZOOM_IN_HEIGHT;
  if (cap) {
    const next = Math.max(hMin, Math.min(hMax, cap.range * factor));
    if (Number.isFinite(next) && Math.abs(next - cap.range) >= 1) {
      levelClearStepMemory();
      levelSuspendFarAim();
      viewer.camera.cancelFlight();
      stopEarthSpin();
      if (levelApplyLook(viewer, cap.lookTarget, viewer.camera.heading, viewer.camera.pitch, next)) {
        paintEarthLevel();
        syncZoomSlider();
        return;
      }
    }
  }
  levelZoomHeight(viewer, zoomCameraHeight(viewer) * factor);
}

function levelZoomToSlider(viewer, value) {
  if (!viewer || !viewer.camera || viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return;
  const cap = levelZoomDrag.cap || levelCaptureLook(viewer);
  if (!cap) return;
  if (!Number.isFinite(cap.heading)) cap.heading = viewer.camera.heading;
  if (!Number.isFinite(cap.pitch)) cap.pitch = viewer.camera.pitch;
  levelZoomDrag.cap = cap;
  const next = sliderToHeight(value, viewer);
  if (!Number.isFinite(next)) return;
  levelClearStepMemory();
  levelSuspendFarAim();
  viewer.camera.cancelFlight();
  stopEarthSpin();
  if (!levelApplyLook(viewer, cap.lookTarget, cap.heading, cap.pitch, next)) levelZoomHeight(viewer, next);
  else paintEarthLevel();
}

function initEarthLevelUi(viewer) {
  earthLevel.viewer = viewer;
  const canvas = viewer.scene && viewer.scene.canvas;
  if (canvas) {
    canvas.addEventListener("pointerdown", () => levelClearStepMemory());
    canvas.addEventListener("wheel", () => levelClearStepMemory(), { passive: true });
  }
  document.addEventListener("pointerdown", (event) => {
    if (!event.target || !event.target.closest) return;
    if (!event.target.closest(".earth-level, .level-panel")) return;
    if (window.GsaWelcome && window.GsaWelcome.stopSpin) window.GsaWelcome.stopSpin();
  }, true);
  const btn = document.getElementById("earth-level");
  const closeBtn = document.getElementById("level-panel-close");
  const resetBtn = document.getElementById("level-reset");
  const headingEl = document.getElementById("level-heading");
  const tiltEl = document.getElementById("level-tilt");
  if (btn) btn.addEventListener("click", () => toggleLevelPanel());
  if (closeBtn) closeBtn.addEventListener("click", () => closeLevelPanel());
  if (resetBtn) resetBtn.addEventListener("click", () => levelGlobe(viewer));
  const compass = document.getElementById("level-compass");
  if (compass) compass.addEventListener("click", () => levelNorthUp(viewer));
  bindHoldControl(
    document.getElementById("level-ccw"),
    () => levelRotateBy(viewer, -LEVEL_ROTATE_TAP),
    (dt) => levelRotateBy(viewer, -LEVEL_ROTATE_HOLD * dt),
  );
  bindHoldControl(
    document.getElementById("level-cw"),
    () => levelRotateBy(viewer, LEVEL_ROTATE_TAP),
    (dt) => levelRotateBy(viewer, LEVEL_ROTATE_HOLD * dt),
  );
  bindHoldControl(
    document.getElementById("level-pan-n"),
    () => levelNudgeOrientation(viewer, 0, LEVEL_STEP_DEG),
    (dt) => levelNudgeOrientation(viewer, 0, LEVEL_STEP_HOLD * dt),
  );
  bindHoldControl(
    document.getElementById("level-pan-s"),
    () => levelNudgeOrientation(viewer, 0, -LEVEL_STEP_DEG),
    (dt) => levelNudgeOrientation(viewer, 0, -LEVEL_STEP_HOLD * dt),
  );
  bindHoldControl(
    document.getElementById("level-pan-e"),
    () => levelNudgeOrientation(viewer, LEVEL_STEP_DEG, 0),
    (dt) => levelNudgeOrientation(viewer, LEVEL_STEP_HOLD * dt, 0),
  );
  bindHoldControl(
    document.getElementById("level-pan-w"),
    () => levelNudgeOrientation(viewer, -LEVEL_STEP_DEG, 0),
    (dt) => levelNudgeOrientation(viewer, -LEVEL_STEP_HOLD * dt, 0),
  );
  bindHoldControl(
    document.getElementById("level-zoom-in"),
    () => levelZoomByFactor(viewer, LEVEL_ZOOM_FACTOR),
    (dt) => levelZoomByFactor(viewer, Math.pow(LEVEL_ZOOM_FACTOR, dt / 0.35)),
  );
  bindHoldControl(
    document.getElementById("level-zoom-out"),
    () => levelZoomByFactor(viewer, 1 / LEVEL_ZOOM_FACTOR),
    (dt) => levelZoomByFactor(viewer, Math.pow(1 / LEVEL_ZOOM_FACTOR, dt / 0.35)),
  );
  const levelZoom = document.getElementById("level-zoom-range");
  if (levelZoom) {
    levelZoom.addEventListener("pointerdown", () => {
      earthZoom.dragging = true;
      const cap = levelCaptureLook(viewer);
      if (cap && viewer.camera) {
        cap.heading = viewer.camera.heading;
        cap.pitch = viewer.camera.pitch;
      }
      levelZoomDrag.cap = cap;
    });
    levelZoom.addEventListener("input", (event) => {
      earthZoom.dragging = true;
      levelZoomToSlider(viewer, event.target.value);
    });
    const endZoomDrag = () => {
      earthZoom.dragging = false;
      levelZoomDrag.cap = null;
      paintEarthLevel();
      syncZoomSlider();
    };
    levelZoom.addEventListener("pointerup", endZoomDrag);
    levelZoom.addEventListener("pointercancel", endZoomDrag);
    levelZoom.addEventListener("change", endZoomDrag);
  }
  const applySliders = () => {
    if (!headingEl || !tiltEl) return;
    const heading = Cesium.Math.toRadians(Number(headingEl.value) % 360);
    const pitch = Cesium.Math.toRadians(Number(tiltEl.value) - 90);
    const headingVal = document.getElementById("level-heading-val");
    const tiltVal = document.getElementById("level-tilt-val");
    if (headingVal) headingVal.value = levelHeadingLabel(Number(headingEl.value));
    if (tiltVal) tiltVal.value = levelTiltLabel(Number(tiltEl.value));
    levelSetOrientation(viewer, heading, pitch);
  };
  const startDrag = () => { earthLevel.dragging = true; };
  const endDrag = () => {
    if (!earthLevel.dragging) return;
    if (headingEl) {
      const deg = Number(headingEl.value);
      if (deg <= 8 || deg >= 352) {
        headingEl.value = "0";
        const headingVal = document.getElementById("level-heading-val");
        if (headingVal) headingVal.value = levelHeadingLabel(0);
        const pitch = tiltEl ? Cesium.Math.toRadians(Number(tiltEl.value) - 90) : -Cesium.Math.PI_OVER_TWO;
        const pose = levelLookDestination(viewer, 0, pitch);
        earthLevel.dragging = false;
        if (pose) {
          viewer.camera.cancelFlight();
          stopEarthSpin();
          viewer.camera.flyTo({
            destination: pose.dest,
            orientation: { heading: 0, pitch: pose.pitch, roll: 0 },
            duration: levelMotionDuration(LEVEL_NORTH_SECONDS),
            complete: () => paintEarthLevel(),
            cancel: () => paintEarthLevel(),
          });
          return;
        }
      }
    }
    earthLevel.dragging = false;
    paintEarthLevel();
  };
  [headingEl, tiltEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("pointerdown", startDrag);
    el.addEventListener("input", () => {
      earthLevel.dragging = true;
      applySliders();
    });
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("change", endDrag);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLevelPanel();
  });
  viewer.camera.changed.addEventListener(() => paintEarthLevel());
  viewer.camera.moveEnd.addEventListener(() => {
    if (!earthLevel.dragging) paintEarthLevel();
  });
  paintEarthLevel();
}

// Issue #84: mobile pinch-zoom, icons that scale with zoom, short labels under icons.
// Pinch stays a zoom gesture. Cesium lists PINCH under both zoom and tilt, so a
// two-finger pinch that drifts up or down also tilts (and twists) the globe, which
// is what makes pinch-zoom feel awkward on a phone in 3D and 2D. Drop PINCH from
// tilt only; wheel, right-drag, middle-drag, Ctrl-drag and Shift-drag tilt as before.
const PIN_ZOOM_SCALE = Object.freeze({ near: 2.5e5, nearValue: 1.3, far: 2.0e7, farValue: 0.6 });
const PIN_LABEL_MAX_CHARS = 22;
const PIN_LABEL_FAR = 1.2e6; // labels hide when the camera is farther than this from the pin
const PIN_LABEL_GAP = 4;
// Mesh chat dots belong to the mesh chat code; leave them exactly as drawn.
const PIN_SKIP_SOURCES = new Set(["gs-mesh-chat"]);
const pinDecorated = new WeakSet();
const pinWatched = new WeakSet();

function pinchZoomsOnly(viewer) {
  const controller = viewer && viewer.scene && viewer.scene.screenSpaceCameraController;
  if (!controller || !window.Cesium) return;
  const isPinch = (item) => item === Cesium.CameraEventType.PINCH
    || Boolean(item && typeof item === "object" && item.eventType === Cesium.CameraEventType.PINCH);
  const types = controller.tiltEventTypes;
  if (Array.isArray(types)) controller.tiltEventTypes = types.filter((item) => !isPinch(item));
  else if (isPinch(types)) controller.tiltEventTypes = [];
}

function pinZoomScalar() {
  return new Cesium.NearFarScalar(PIN_ZOOM_SCALE.near, PIN_ZOOM_SCALE.nearValue, PIN_ZOOM_SCALE.far, PIN_ZOOM_SCALE.farValue);
}

function pinPropNumber(prop, time, fallback) {
  try {
    const value = prop && typeof prop.getValue === "function" ? prop.getValue(time) : prop;
    return Number.isFinite(value) ? value : fallback;
  } catch (error) {
    return fallback;
  }
}

function pinLabelText(entity, time) {
  let raw = "";
  try {
    const name = entity.name;
    raw = name && typeof name.getValue === "function" ? name.getValue(time) : name;
  } catch (error) {
    raw = "";
  }
  if (typeof raw !== "string") raw = raw == null ? "" : String(raw);
  raw = raw.replace(/\s+/g, " ").trim();
  if (!raw) {
    const live = entity._live || entity._pin;
    const alt = live && (live.callsign || live.name || live.title);
    if (typeof alt === "string") raw = alt.replace(/\s+/g, " ").trim();
  }
  if (!raw) return "";
  return raw.length > PIN_LABEL_MAX_CHARS ? raw.slice(0, PIN_LABEL_MAX_CHARS - 1).trimEnd() + "\u2026" : raw;
}

// Distance in pixels from the pin position down to the bottom of its icon.
function pinLabelDrop(entity, time) {
  const billboard = entity.billboard;
  if (billboard) {
    const height = pinPropNumber(billboard.height, time, 0) || PIN_SIZE;
    const scale = pinPropNumber(billboard.scale, time, 1) || 1;
    const origin = pinPropNumber(billboard.verticalOrigin, time, Cesium.VerticalOrigin.CENTER);
    const size = height * scale;
    if (origin === Cesium.VerticalOrigin.BOTTOM) return PIN_LABEL_GAP;
    if (origin === Cesium.VerticalOrigin.TOP) return size + PIN_LABEL_GAP;
    return size / 2 + PIN_LABEL_GAP;
  }
  const point = entity.point;
  const pixelSize = pinPropNumber(point && point.pixelSize, time, MARKER_SIZE) || MARKER_SIZE;
  const outline = pinPropNumber(point && point.outlineWidth, time, 0) || 0;
  return (pixelSize / 2 + outline) * PIN_ZOOM_SCALE.nearValue + PIN_LABEL_GAP;
}

function decoratePinEntity(entity) {
  if (!entity || pinDecorated.has(entity) || !window.Cesium) return;
  const point = entity.point;
  const billboard = entity.billboard;
  if (!point && !billboard) return;
  pinDecorated.add(entity);
  // Icons scale with zoom. Keep any scale-by-distance a layer already set (satellites).
  if (point && !point.scaleByDistance) point.scaleByDistance = pinZoomScalar();
  if (billboard && !billboard.scaleByDistance) billboard.scaleByDistance = pinZoomScalar();
  if (entity.label) return; // keep existing captions (visitor location)
  const time = state.viewer ? state.viewer.clock.currentTime : Cesium.JulianDate.now();
  const text = pinLabelText(entity, time);
  if (!text) return;
  const drop = pinLabelDrop(entity, time);
  entity.label = {
    text,
    font: '600 11px "IBM Plex Mono", ui-monospace, monospace',
    fillColor: Cesium.Color.fromCssColorString("#e6f1f5"),
    outlineColor: Cesium.Color.fromCssColorString("#070b10"),
    outlineWidth: 3,
    style: Cesium.LabelStyle.FILL_AND_OUTLINE,
    showBackground: true,
    backgroundColor: Cesium.Color.fromCssColorString("rgba(7,11,16,0.72)"),
    backgroundPadding: new Cesium.Cartesian2(4, 2),
    horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
    verticalOrigin: Cesium.VerticalOrigin.TOP,
    pixelOffset: new Cesium.Cartesian2(0, drop),
    // Keep the label just under the icon as the icon grows or shrinks with zoom.
    pixelOffsetScaleByDistance: pinZoomScalar(),
    scaleByDistance: pinZoomScalar(),
    distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, PIN_LABEL_FAR),
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  };
  entity._gs84Label = true;
}

function watchPinCollection(collection, sourceName) {
  if (!collection || pinWatched.has(collection) || PIN_SKIP_SOURCES.has(sourceName)) return;
  pinWatched.add(collection);
  collection.values.forEach(decoratePinEntity);
  collection.collectionChanged.addEventListener((coll, added) => {
    if (added) added.forEach(decoratePinEntity);
  });
}

function watchPinDataSource(dataSource) {
  if (dataSource) watchPinCollection(dataSource.entities, dataSource.name);
}

function initPinZoomAndLabels(viewer) {
  if (!viewer || !window.Cesium) return;
  pinchZoomsOnly(viewer);
  watchPinCollection(viewer.entities, "");
  const sources = viewer.dataSources;
  for (let i = 0; i < sources.length; i++) watchPinDataSource(sources.get(i));
  sources.dataSourceAdded.addEventListener((coll, dataSource) => watchPinDataSource(dataSource));
  window.GsaPinZoom = {
    scale: PIN_ZOOM_SCALE,
    labelFar: PIN_LABEL_FAR,
    tiltEventTypes: () => viewer.scene.screenSpaceCameraController.tiltEventTypes,
  };
}

function initGlobeLevelControls(viewer) {
  const controller = viewer.scene.screenSpaceCameraController;
  // Shift+left-drag was LOOK (the source of sideways roll). Make it tilt, like
  // middle-drag and Ctrl+drag already are. Right-drag without a modifier stays zoom.
  controller.enableLook = false;
  controller.lookEventTypes = undefined;
  controller.tiltEventTypes = [
    Cesium.CameraEventType.MIDDLE_DRAG,
    Cesium.CameraEventType.PINCH,
    { eventType: Cesium.CameraEventType.LEFT_DRAG, modifier: Cesium.KeyboardEventModifier.CTRL },
    { eventType: Cesium.CameraEventType.RIGHT_DRAG, modifier: Cesium.KeyboardEventModifier.CTRL },
    { eventType: Cesium.CameraEventType.LEFT_DRAG, modifier: Cesium.KeyboardEventModifier.SHIFT },
  ];
  viewer.scene.preRender.addEventListener(() => levelEaseRoll(viewer));
  const canvas = viewer.scene.canvas;
  let drag = null;
  const startDrag = (event) => {
    if (!canvas || event.target !== canvas && !canvas.contains(event.target)) return;
    const shift = event.shiftKey;
    const ctrl = event.ctrlKey || event.metaKey;
    const middle = event.button === 1;
    if (!shift && !ctrl && !middle) return;
    if (event.button !== 0 && event.button !== 1 && !(ctrl && event.button === 2)) return;
    drag = { x: event.clientX, y: event.clientY, shift, ctrl };
  };
  const endDrag = (event) => {
    if (!drag) return;
    const moved = Math.hypot((event.clientX || 0) - drag.x, (event.clientY || 0) - drag.y);
    const shouldSnap = drag.shift || drag.ctrl;
    drag = null;
    if (!shouldSnap || moved < 6) return;
    levelSnapNorth(viewer);
  };
  if (canvas) {
    canvas.addEventListener("pointerdown", startDrag);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
  }
  initEarthLevelUi(viewer);
  window.GsaGlobeLevel = {
    snapNorth: () => levelSnapNorth(viewer),
    northUp: () => levelNorthUp(viewer),
    level: () => levelGlobe(viewer),
    rotate: (deg) => levelRotateBy(viewer, deg),
    pan: (east, north) => levelPanStep(viewer, east, north),
    zoomBy: (factor) => levelZoomByFactor(viewer, factor),
    open: openLevelPanel,
    close: closeLevelPanel,
    isOpen: levelPanelOpen,
    roll: () => (viewer.camera ? viewer.camera.roll : null),
    heading: () => (viewer.camera ? viewer.camera.heading : null),
    pitch: () => (viewer.camera ? viewer.camera.pitch : null),
  };
}

function hookUi() {
  document.getElementById("btn-stop").addEventListener("click", stopReplay);
  document.getElementById("btn-reset").addEventListener("click", resetMap);
  document.getElementById("reset-mobile").addEventListener("click", resetMap);
  document.getElementById("close-view").addEventListener("click", () => setViewOpen(false));
  document.getElementById("open-view").addEventListener("click", () => {
    const panel = document.getElementById("view-settings");
    setViewOpen(panel.classList.contains("is-closed"));
  });
  const openGrid = document.getElementById("open-grid-tester");
  if (openGrid) openGrid.addEventListener("click", openGridTester);
  document.getElementById("open-grid-results").addEventListener("click", () => setGridResultsOpen(true));
  document.getElementById("close-grid-results").addEventListener("click", () => setGridResultsOpen(false));
  hookServiceWorker();
  document.getElementById("country").addEventListener("change", syncUsTests);
  document.getElementById("btn-country").addEventListener("click", () => {
    const country = document.getElementById("country").value;
    if (!country) {
      setStatus("CHOOSE A COUNTRY");
      return;
    }
    if (country === "United States") {
      const id = document.getElementById("us-test").value;
      if (!id) {
        setStatus("CHOOSE A TEST");
        return;
      }
      if (phoneLayout()) setPanel("");
      startScan(id);
      return;
    }
    if (phoneLayout()) setPanel("");
    startScan("country", country);
  });
  document.getElementById("sdr-back").addEventListener("click", closePin);
  document.getElementById("outage-filter").addEventListener("input", renderOutageList);
  const emergFilter = document.getElementById("airemerg-filter");
  if (emergFilter) emergFilter.addEventListener("input", renderEmergencyList);
  const aircraftFilter = document.getElementById("aircraft-filter");
  if (aircraftFilter) aircraftFilter.addEventListener("input", renderAircraftList);
  const aircraftPhoto = document.getElementById("ac-photo");
  if (aircraftPhoto) {
    aircraftPhoto.addEventListener("error", () => {
      aircraftPhoto.hidden = true;
      aircraftPhoto.removeAttribute("src");
    });
  }
  document.getElementById("outage-close").addEventListener("click", hideOutageCard);
  document.getElementById("hunger-filter").addEventListener("input", renderHungerList);
  document.getElementById("hunger-close").addEventListener("click", hideHungerCard);
  document.getElementById("stream-filter").addEventListener("input", renderStreamList);
  document.getElementById("conflict-filter").addEventListener("input", renderConflictList);
  document.getElementById("cc-close").addEventListener("click", closeConflict);
  document.getElementById("cc-photo").addEventListener("error", () => {
    document.getElementById("cc-photo").hidden = true;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!keepSelectedSatellite()) closeMapPopups();
      setPanel("");
    }
  });
  document.getElementById("selected-close").addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    // A satellite stays selected after its card closes, so its ground path stays
    // on the map (phone). Tapping it again reopens the card.
    if (keepSelectedSatellite()) return;
    closeMapPopups();
    if (state.viewer && state.viewer.selectedEntity) state.viewer.selectedEntity = undefined;
  });
  document.getElementById("effects-hud-close").addEventListener("click", () => {
    if (window.GsaEffectsRadius && window.GsaEffectsRadius.hideHud) window.GsaEffectsRadius.hideHud();
  });
  document.getElementById("ac-close").addEventListener("click", closeAircraft);
  document.getElementById("mode-3d").addEventListener("click", () => setSceneMode("3d"));
  document.getElementById("mode-25d").addEventListener("click", () => setSceneMode("2.5d"));
  document.getElementById("mode-2d").addEventListener("click", () => setSceneMode("2d"));
  document.getElementById("basemap").addEventListener("change", (event) => {
    applyBasemap(event.target.value);
  });
  document.getElementById("terrain").addEventListener("change", (event) => {
    const id = event.target.value;
    if (graphicsHigh && id !== "world") {
      graphicsHigh = false;
      syncGraphicsButton();
      tuneQuality(state.basemap || "natural");
    }
    applyTerrain(id);
  });
  const graphicsButton = document.getElementById("graphics-high");
  if (graphicsButton) {
    graphicsButton.addEventListener("click", () => setAllGraphics(!graphicsHigh));
  }
  document.getElementById("close-menu").addEventListener("click", () => setPanel(""));
  document.getElementById("close-list").addEventListener("click", () => setPanel(""));
  document.getElementById("open-menu").addEventListener("click", resetMap);
  document.getElementById("open-categories").addEventListener("click", () => {
    setPanel("");
    if (!window.GsaWelcome) return;
    const dock = !phoneLayout();
    const welcome = document.getElementById("welcome");
    const docked = Boolean(welcome && welcome.classList.contains("is-docked"));
    if (window.GsaWelcome.isOpen()) {
      if (dock && !docked) {
        window.GsaWelcome.open({ spin: false, noFocus: true, dock: true });
        return;
      }
      window.GsaWelcome.close();
      return;
    }
    window.GsaWelcome.open({ spin: false, dock: dock });
  });
  document.getElementById("open-list").addEventListener("click", () => {
    const open = document.querySelector(".feed-col").classList.contains("is-open");
    setPanel(open ? "" : "list");
  });
  document.getElementById("panel-backdrop").addEventListener("click", () => setPanel(""));
  window.addEventListener("resize", () => {
    tuneQuality(state.basemap || "natural");
    restyleArcs();
    restyleSatTrack();
    syncGridTesterButton();
    syncLayersButton();
    if (!phoneLayout()) {
      setGridResultsOpen(false);
    } else syncGridResultsButton();
  });
  setupLegendScroll();
  for (const button of document.querySelectorAll("[data-layer-toggle]")) {
    button.addEventListener("click", () => {
      const layer = button.dataset.layerToggle;
      setLayer(layer, !state.layers[layer], { fly: false });
    });
  }
  for (const button of document.querySelectorAll("[data-feed]")) {
    button.addEventListener("click", () => setFeedMode(button.dataset.feed));
  }
  for (const chip of document.querySelectorAll("[data-filter]")) {
    chip.addEventListener("click", () => {
      for (const other of document.querySelectorAll("[data-filter]")) other.classList.remove("on");
      chip.classList.add("on");
      state.filter = chip.dataset.filter;
      renderFeed();
    });
  }
  for (const button of document.querySelectorAll("[data-air-filter]")) {
    button.addEventListener("click", () => setAirFilter(button.dataset.airFilter, true));
  }
  const airToggle = document.getElementById("air-filters-toggle");
  if (airToggle) airToggle.addEventListener("click", () => toggleAirFiltersBar());
  for (const button of document.querySelectorAll("[data-ship-filter]")) {
    button.addEventListener("click", () => setShipFilter(button.dataset.shipFilter, true));
  }
  for (const button of document.querySelectorAll("[data-traffic-pane]")) {
    button.addEventListener("click", () => {
      state.trafficPane = button.dataset.trafficPane === "ships" ? "ships" : "air";
      syncTrafficBars();
    });
  }
}

async function startScan(id, country) {
  if (state.running) return;
  noteScanView(id, country);
  state.scanWanted = true;
  let response;
  let body = {};
  try {
    response = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, country: country || "" }),
    });
    body = await response.json().catch(() => ({}));
  } catch (error) {
    response = { ok: false };
  }
  if (!response.ok) {
    state.scanWanted = false;
    state.scanLive = false;
    setStatus(body.error || "SCAN REFUSED");
    return;
  }
  if (body.pending || !body.state || !(body.state.results || []).some(Boolean)) {
    state.scanWanted = false;
    setStatus("GRID PASS IN PROGRESS · TRY AGAIN IN A FEW MINUTES");
    return;
  }
  replayScan(body.state);
}

// Server checks every site on a schedule; the page plays that pass back the
// way a live scan arrives: groups of 20, arcs and dots, counters and feed.
function replayPace(snap) {
  const pace = snap.pace || {};
  const realSize = Math.max(1, Number(pace.batchSize) || 20);
  const realMs = Number(pace.batchMs) || 0;
  // Time for 20 sites on the real pass, held to 660-800 ms so a full World
  // pass (1,344 sites, 68 groups) plays in about 45-55 s.
  const per20 = realMs ? (realMs * 20) / realSize : 760;
  return { size: 20, batchMs: Math.min(800, Math.max(660, per20)) };
}

function checkedAgo(at) {
  if (!at) return "";
  const sec = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (sec < 90) return "CHECKED JUST NOW";
  const min = Math.round(sec / 60);
  if (min < 90) return `CHECKED ${min} MIN AGO`;
  const hr = Math.round(min / 60);
  return `CHECKED ${hr} HR AGO`;
}

function syncCheckedNote() {
  if (state.feedMode !== "returns") return;
  const title = document.getElementById("feed-title");
  if (!title) return;
  const note = !state.running && state.scanCheckedAt ? checkedAgo(state.scanCheckedAt) : "";
  title.textContent = note ? `LIVE RETURNS · ${note}` : "LIVE RETURNS";
  const bar = document.querySelector("#grid-results .grid-results-bar span");
  if (bar) bar.textContent = note ? `GRID RESULTS · ${note}` : "GRID RESULTS";
}

function stopReplay() {
  state.replayGen += 1;
  if (state.replayTimer) clearTimeout(state.replayTimer);
  state.replayTimer = 0;
  if (!state.running) return;
  state.running = false;
  state.scanWanted = false;
  document.getElementById("btn-stop").hidden = true;
  setStatus("SCAN ABORTED");
  renderFeed();
  updateHud();
  syncCheckedNote();
  syncGridResultsButton();
}

function replayScan(snap) {
  const results = (snap.results || []).filter(Boolean);
  const gen = ++state.replayGen;
  if (state.replayTimer) clearTimeout(state.replayTimer);
  // The server sends its own age so a wrong clock on this device doesn't matter.
  const ageSec = Number.isFinite(snap.ageSec) ? snap.ageSec : null;
  state.scanCheckedAt = ageSec === null ? 0 : Date.now() - ageSec * 1000;
  state.scanLive = true;
  clearPoints();
  state.results = [];
  state.running = true;
  state.total = results.length;
  state.done = 0;
  state.up = 0;
  state.down = 0;
  state.startedAt = Date.now();
  state.selected = null;
  paintHeading(snap.heading || "GRID");
  document.getElementById("btn-stop").hidden = false;
  if (state.scanSource) state.scanSource.show = true;
  openGridFeed();
  document.getElementById("link-dot").className = "pulse-dot live";
  document.getElementById("selected").hidden = true;
  setStatus(`TASKING ${results.length} NODES · ${state.heading.toUpperCase()}`);
  renderFeed();
  updateHud();
  syncGridResultsButton();
  const { size, batchMs } = replayPace(snap);
  const groups = Math.ceil(results.length / size);
  // Each group gets a due time on the wall clock (with a +/- 25% wobble, as
  // real groups never finish on a metronome). A slow phone catches up instead
  // of stretching the run.
  const due = [];
  let at = batchMs * 0.6; // short "tasking" beat before the first group
  for (let g = 0; g < groups; g += 1) {
    due.push(at);
    at += batchMs * (0.75 + Math.random() * 0.5);
  }
  const t0 = performance.now();
  let i = 0;
  let g = 0;
  function step() {
    if (gen !== state.replayGen) return;
    const elapsed = performance.now() - t0;
    while (g < groups && due[g] <= elapsed) {
      const end = Math.min(results.length, i + size);
      for (; i < end; i += 1) {
        const result = results[i];
        result.index = result.index ?? i;
        state.results[result.index] = result;
        if (result.status === "up") state.up += 1;
        else state.down += 1;
        state.done = i + 1;
        upsertPoint(result);
        prependFeed(result);
      }
      g += 1;
    }
    updateHud();
    syncGridResultsButton();
    if (g < groups) {
      state.replayTimer = setTimeout(step, Math.max(0, due[g] - (performance.now() - t0)));
      return;
    }
    state.replayTimer = 0;
    state.running = false;
    document.getElementById("btn-stop").hidden = true;
    document.getElementById("link-dot").className = state.down ? "pulse-dot hot" : "pulse-dot live";
    const sec = ((performance.now() - t0) / 1000).toFixed(1);
    const note = checkedAgo(state.scanCheckedAt);
    setStatus(`COMPLETE · ${state.up} UP · ${state.down} DOWN · ${sec}s${note ? " · " + note : ""}`);
    updateHud();
    syncCheckedNote();
    syncGridResultsButton();
  }
  state.replayTimer = setTimeout(step, due[0] || 0);
}

function connectEvents() {
  const stream = new EventSource("/api/events");
  stream.onmessage = (message) => {
    const event = JSON.parse(message.data);
    if (event.type === "hello") {
      if (state.scanLive) applySnapshot(event.state);
      return;
    }
    if (event.type === "scan-start") {
      if (!state.scanWanted) return;
      state.scanLive = true;
      clearPoints();
      state.results = [];
      state.running = true;
      state.total = event.total;
      state.done = 0;
      state.up = 0;
      state.down = 0;
      state.startedAt = Date.now();
      state.selected = null;
      paintHeading(event.heading);
      document.getElementById("btn-stop").hidden = false;
      if (state.scanSource) state.scanSource.show = true;
      openGridFeed();
      document.getElementById("link-dot").className = "pulse-dot live";
      document.getElementById("selected").hidden = true;
      setStatus(`TASKING ${event.total} NODES · ${event.heading.toUpperCase()}`);
      renderFeed();
      updateHud();
      syncGridResultsButton();
    }
    if (!state.scanLive) return;
    if (event.type === "result") {
      state.results[event.result.index] = event.result;
      state.done = event.done;
      state.up = event.up;
      state.down = event.down;
      upsertPoint(event.result);
      prependFeed(event.result);
      updateHud();
      syncGridResultsButton();
    }
    if (event.type === "location") {
      state.results[event.result.index] = event.result;
      upsertPoint(event.result);
      if (state.selected?.address === event.result.address) showSelected(event.result);
    }
    if (event.type === "locating") setStatus(`RESOLVING ${event.count} COORDINATES`);
    if (event.type === "scan-done") {
      state.running = false;
      document.getElementById("btn-stop").hidden = true;
      document.getElementById("link-dot").className = event.down ? "pulse-dot hot" : "pulse-dot live";
      setStatus(`COMPLETE · ${event.up} UP · ${event.down} DOWN · ${(event.ms / 1000).toFixed(1)}s`);
      updateHud();
      syncGridResultsButton();
    }
    if (event.type === "scan-stop") {
      state.running = false;
      document.getElementById("btn-stop").hidden = true;
      setStatus("SCAN ABORTED");
      updateHud();
      syncGridResultsButton();
    }
    if (event.type === "error") setStatus(event.message);
  };
  stream.onerror = () => setStatus("EVENT STREAM DROPPED · RECONNECTING");
}

function applySnapshot(snap) {
  clearPoints();
  state.results = snap.results || [];
  state.running = Boolean(snap.running);
  state.total = snap.total || 0;
  state.done = snap.done || 0;
  state.up = snap.up || 0;
  state.down = snap.down || 0;
  paintHeading(snap.heading || state.heading);
  document.getElementById("btn-stop").hidden = !snap.running;
  for (const result of state.results) {
    if (result) upsertPoint(result);
  }
  renderFeed();
  updateHud();
  syncGridResultsButton();
}

let scanClearGen = 0;

function clearPoints() {
  if (!state.viewer) return;
  const source = state.scanSource;
  state.points.clear();
  state.arcs.clear();
  const gen = ++scanClearGen;
  if (source) {
    // Hide the lines immediately. Destroying every glow arc in this click
    // is what freezes Reset, so the leftovers go in small batches.
    const pending = source.entities.values.slice();
    source.show = false;
    const step = () => {
      if (gen !== scanClearGen) return;
      for (let i = 0; i < 8 && pending.length; i += 1) source.entities.remove(pending.pop());
      if (pending.length) requestAnimationFrame(step);
      else if (gen === scanClearGen) source.show = true;
    };
    if (pending.length) requestAnimationFrame(step);
    else source.show = true;
  }
  ensureOrigin();
}

function originLabel(info) {
  if (!info) return "";
  if (info.approx) return "Approximate, from your internet connection";
  return "Your exact location";
}

function setVisitorOrigin(info) {
  if (!info || !Number.isFinite(info.lat) || !Number.isFinite(info.lon)) return;
  if (Math.abs(info.lat) > 90 || Math.abs(info.lon) > 180 || (info.lat === 0 && info.lon === 0)) return;
  visitorOrigin = {
    lat: info.lat,
    lon: info.lon,
    exact: !info.approx,
    approx: !!info.approx,
    label: originLabel(info),
    name: info.name || "",
    service: info.service || "",
  };
  paintOrigin();
  announceOrigin();
}

// The location pin stays until the visitor turns it off on purpose (tap the lit
// MY EXACT LOCATION / MY AREA button again). Closing panels, clearing layers or a
// search, and RESET MAP never come through here.
function clearVisitorOrigin() {
  if (!visitorOrigin && !state.origin) return;
  visitorOrigin = null;
  if (state.origin && state.viewer) state.viewer.entities.remove(state.origin);
  state.origin = null;
  announceOrigin();
}

function announceOrigin() {
  try {
    window.dispatchEvent(new CustomEvent("gsa-origin", { detail: visitorOrigin ? { ...visitorOrigin } : null }));
  } catch (error) { /* older browsers: the buttons still work, they just do not relight */ }
}

// Visitor location marker (MY AREA / MY EXACT LOCATION).
// The PNG is 3× (180×198) of a 60×66 viewBox. Display size 56×62 px, clearly
// larger than layer dots and the 44 px address-search pin. The hotspot is the
// pin tip / ellipse centre, so pixelOffset shifts the bottom of the image down
// past the ring that hangs below the tip. eyeOffset + disableDepthTestDistance
// keep it in front of terrain and other billboards without passing the camera at close range.
// Red = approximate (MY AREA, from the internet address). Green = exact (device location).
const ORIGIN_ICON_APPROX = "icons/my-location.png?v=20261206lp1";
const ORIGIN_ICON_EXACT = "icons/my-location-green.png?v=20261206rs1";
const ORIGIN_ICON = ORIGIN_ICON_APPROX;
const ORIGIN_W = 56;
const ORIGIN_H = 62;
const ORIGIN_TIP_FROM_BOTTOM = 15; // (66 - 49.6) / 66 * 62

function originIcon() {
  return visitorOrigin && visitorOrigin.exact ? ORIGIN_ICON_EXACT : ORIGIN_ICON_APPROX;
}

function originBillboard() {
  return {
    image: originIcon(),
    width: ORIGIN_W,
    height: ORIGIN_H,
    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
    horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
    pixelOffset: new Cesium.Cartesian2(0, ORIGIN_TIP_FROM_BOTTOM),
    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
    eyeOffset: new Cesium.Cartesian3(0, 0, -80),
  };
}

function originCaption(text) {
  return {
    text,
    font: '600 13px "IBM Plex Mono", ui-monospace, monospace',
    fillColor: Cesium.Color.fromCssColorString("#d7e6ea"),
    showBackground: true,
    backgroundColor: Cesium.Color.fromCssColorString("rgba(7,11,16,0.85)"),
    backgroundPadding: new Cesium.Cartesian2(6, 4),
    verticalOrigin: Cesium.VerticalOrigin.TOP,
    pixelOffset: new Cesium.Cartesian2(0, 16),
    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
    eyeOffset: new Cesium.Cartesian3(0, 0, -80),
  };
}

function paintOrigin() {
  if (!state.viewer || !visitorOrigin) return;
  const pos = Cesium.Cartesian3.fromDegrees(visitorOrigin.lon, visitorOrigin.lat, 0);
  const label = visitorOrigin.label;
  const caption = visitorOrigin.name || label;
  if (state.origin) {
    state.origin.position = pos;
    state.origin.name = label;
    state.origin.description = label;
    if (state.origin.label) state.origin.label.text = caption;
    if (state.origin.billboard) state.origin.billboard.image = originIcon();
    return;
  }
  state.origin = state.viewer.entities.add({
    id: "gsa-visitor-origin",
    name: label,
    description: label,
    position: pos,
    billboard: originBillboard(),
    label: originCaption(caption),
  });
  state.origin._gsaOrigin = true;
}

function ensureOrigin() {
  paintOrigin();
}

function arcPositions(lat, lon) {
  if (!visitorOrigin) return null;
  const start = Cesium.Cartesian3.fromDegrees(visitorOrigin.lon, visitorOrigin.lat, 0);
  const end = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
  const distance = Cesium.Cartesian3.distance(start, end);
  if (distance < 1500) return null;
  const height = Math.min(Math.max(distance * 0.18, 25000), 900000);
  const radius = Cesium.Ellipsoid.WGS84.maximumRadius;
  const steps = 40;
  const positions = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const cart = new Cesium.Cartesian3();
    Cesium.Cartesian3.lerp(start, end, t, cart);
    Cesium.Cartesian3.normalize(cart, cart);
    Cesium.Cartesian3.multiplyByScalar(cart, radius + Math.sin(t * Math.PI) * height, cart);
    positions.push(cart);
  }
  return positions;
}

function arcMaterial(color) {
  return new Cesium.PolylineGlowMaterialProperty({ glowPower: 0.28, color });
}

function arcStyle(color) {
  // Phone GPUs bake a glowing polyline into the screen. A solid color stays on the globe.
  if (phoneLayout()) return { width: 2.5, material: color, depthFail: color };
  const glow = arcMaterial(color);
  return { width: 4, material: glow, depthFail: arcMaterial(color) };
}

function applyArcStyle(entity) {
  if (!entity || !entity.polyline || !entity._arcColor) return;
  const style = arcStyle(entity._arcColor);
  entity.polyline.width = style.width;
  entity.polyline.material = style.material;
  entity.polyline.depthFailMaterial = style.depthFail;
  if (entity._arcPositions) entity.polyline.positions = entity._arcPositions.slice();
}

function restyleArcs() {
  for (const entity of state.arcs.values()) applyArcStyle(entity);
}

function refreshPhoneArcs() {
  if (!phoneLayout() || !state.arcs.size) return;
  for (const entity of state.arcs.values()) {
    if (!entity._arcPositions || !entity.polyline) continue;
    entity.polyline.positions = entity._arcPositions.slice();
  }
  if (state.viewer && state.viewer.scene.requestRender) state.viewer.scene.requestRender();
}

function upsertArc(result) {
  if (!state.viewer || !state.scanSource || result.lat == null || result.lon == null) return;
  state.scanSource.show = true;
  const positions = arcPositions(result.lat, result.lon);
  if (!positions) return;
  const color = COLORS[result.status] || COLORS.pending;
  const style = arcStyle(color);
  let entity = state.arcs.get(result.index);
  if (!entity) {
    entity = state.scanSource.entities.add({
      polyline: {
        positions: positions.slice(),
        width: style.width,
        material: style.material,
        depthFailMaterial: style.depthFail,
        arcType: Cesium.ArcType.NONE,
      },
    });
    entity._arcPositions = positions;
    entity._arcColor = color;
    state.arcs.set(result.index, entity);
    return;
  }
  entity._arcPositions = positions;
  entity._arcColor = color;
  applyArcStyle(entity);
}

function upsertPoint(result) {
  if (!state.viewer || !state.scanSource || result.lat == null || result.lon == null) return;
  const color = COLORS[result.status] || COLORS.pending;
  const pixelSize = result.status === "down" ? 16 : 12;
  let entity = state.points.get(result.index);
  const position = Cesium.Cartesian3.fromDegrees(result.lon, result.lat, 0);
  if (!entity) {
    entity = state.scanSource.entities.add({
      position,
      point: markerPoint(color, pixelSize),
    });
    entity._resultIndex = result.index;
    state.points.set(result.index, entity);
    upsertArc(result);
    return;
  }
  entity.position = position;
  entity.point.pixelSize = pixelSize;
  entity.point.color = color;
  upsertArc(result);
}

function visibleResults() {
  return state.results.filter((result) => result && (state.filter === "all" || result.status === state.filter));
}

function prependFeed(result) {
  if (state.filter !== "all" && result.status !== state.filter) return;
  const feed = document.getElementById("feed");
  feed.prepend(rowEl(result));
  while (feed.children.length > 400) feed.lastChild.remove();
}

function renderFeed() {
  const feed = document.getElementById("feed");
  feed.innerHTML = "";
  const items = visibleResults().slice().reverse().slice(0, 400);
  for (const result of items) feed.append(rowEl(result));
}

function rowEl(result) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = `
    <div class="badge ${esc(result.status)}">${esc(result.status.toUpperCase())}</div>
    <div>
      <div class="name">${esc(result.name)}</div>
      <div class="host">${esc(result.address)}${result.method && result.method !== "none" ? " · " + esc(result.method) : ""}</div>
    </div>
    <div>${result.ms || 0}ms</div>`;
  row.addEventListener("click", () => focusResult(result));
  return row;
}

function focusResult(result) {
  showSelected(result);
  if (phoneLayout()) setGridResultsOpen(false);
  const entity = state.points.get(result.index);
  if (!entity || !state.viewer) return;
  state.viewer.selectedEntity = entity;
  state.viewer.flyTo(entity, { duration: 0.8 });
}


// Close the nuke / disease / chemical-bio control panels without turning the
// simulator off, so a pin card can open full screen and not sit on top of them.
// Also close the Layers/welcome picker: it docks on the left over the pin cards.
function hideSimulatorPanels() {
  if (window.GsaEffectsRadius && window.GsaEffectsRadius.hideHud) {
    try { window.GsaEffectsRadius.hideHud(); } catch (error) {}
  }
  if (window.GsaHazardSim && window.GsaHazardSim.hideHud) {
    try { window.GsaHazardSim.hideHud(); } catch (error) {}
  }
  if (window.GsaWelcome && window.GsaWelcome.close) {
    try { window.GsaWelcome.close(); } catch (error) {}
  }
}

function fillSelected(html) {
  const box = document.getElementById("selected");
  const body = document.getElementById("selected-body");
  if (!box) return;
  hideSimulatorPanels();
  // A card the visitor dragged (drag-popups.js) keeps its spot when its content changes.
  if ((!html || html.indexOf("data-worldpop-card") === -1) && !box.classList.contains("gsa-dragged")) {
    box.style.left = "";
    box.style.top = "";
    box.style.right = "";
    box.style.bottom = "";
  }
  box.hidden = false;
  if (body) body.innerHTML = html;
  else box.innerHTML = html;
}

function showSelected(result) {
  state.selected = result;
  fillSelected(`<b>${esc(result.status.toUpperCase())}</b> ${esc(result.name)}<br>${esc(result.address)}${result.ip ? " · " + esc(result.ip) : ""}<br>${esc(result.location || result.country || "location pending")}<br>${result.ms || 0}ms · ${esc(result.method || "—")}`);
}

function updateHud() {
  syncGridMeters();
  document.getElementById("stat-done").textContent = state.done;
  document.getElementById("stat-total").textContent = `/ ${state.total}`;
  document.getElementById("stat-up").textContent = state.up;
  document.getElementById("stat-down").textContent = state.down;
  document.getElementById("stat-pct").textContent = state.done ? `${Math.round((state.up / state.done) * 100)}%` : "—";
  document.getElementById("progress").style.width = state.total ? `${(state.done / state.total) * 100}%` : "0%";
  setCount("scan", state.results.filter(Boolean).length);
}

function paintHeading(text) {
  const heading = document.getElementById("heading");
  const value = String(text || "").trim();
  const idle = !value || value.toUpperCase() === "AWAITING TASKING";
  state.heading = idle ? "" : value;
  if (!heading) return;
  heading.textContent = idle ? "" : state.heading.toUpperCase();
  heading.hidden = idle;
}

function setStatus(text) {
  const track = document.getElementById("status-track");
  // News owns this line. Layer counts and scan notes must not replace the headlines.
  if (track && track.dataset.news === "1") return;
  if (track) track.textContent = text;
  else document.getElementById("status-line").textContent = text;
}

function tickClock() {
  document.getElementById("clock").textContent = new Date().toISOString().slice(11, 19) + "Z";
  setTimeout(tickClock, 1000);
}

function setFeedMode(mode) {
  const allowed = ["outages", "hunger", "stream", "conflicts", "returns", "airemerg", "aircraft"];
  state.feedMode = allowed.includes(mode) ? mode : "outages";
  for (const name of allowed) {
    const pane = document.getElementById(`${name}-pane`);
    if (!pane) continue;
    const heldOpen = name === "returns" && gridSheetOpen();
    pane.hidden = state.feedMode !== name && !heldOpen;
  }
  for (const button of document.querySelectorAll("[data-feed]")) {
    button.classList.toggle("on", button.dataset.feed === state.feedMode);
  }
  const title = document.getElementById("feed-title");
  if (state.feedMode === "outages") title.textContent = `POWER OUTAGES ${outageListPoints().length}`;
  else if (state.feedMode === "airemerg") title.textContent = `AIRCRAFT EMERGENCIES ${emergencyPoints().length}`;
  else if (state.feedMode === "aircraft") {
    title.textContent = `LIVE AIRCRAFT ${aircraftListPoints().length}`;
    renderAircraftList();
    if (!(state.aircraftFeed || []).length) pollAircraft().catch((error) => statusLive(error.message || String(error)));
  }
  else if (state.feedMode === "hunger") title.textContent = `GLOBAL HUNGER ${state.hungerPoints.length}`;
  else if (state.feedMode === "stream") title.textContent = `SCANNERS ${state.streamPoints.length}`;
  else if (state.feedMode === "conflicts") title.textContent = `CONFLICT TRACKER ${state.conflicts.length}`;
  else title.textContent = "LIVE RETURNS";
  syncCheckedNote();
}

function sourceFor(layer) {
  if (layer === "outages") return state.outageSource;
  if (layer === "ukout") return state.ukOutSource;
  if (layer === "caout") return state.caOutSource;
  if (layer === "auout") return state.auOutSource;
  if (layer === "hunger") return state.hungerSource;
  if (layer === "conflicts") return state.conflictSource;
  if (layer === "stream") return state.streamSource;
  if (layer === "scan") return state.scanSource;
  if (state.live[layer]?.source) return state.live[layer].source;
  if (window.GsaCcw && window.GsaCcw.sourceFor) {
    const ccwSource = window.GsaCcw.sourceFor(layer);
    if (ccwSource) return ccwSource;
  }
  if (window.GsaUsPop && window.GsaUsPop.sourceFor) {
    const uspopSource = window.GsaUsPop.sourceFor(layer);
    if (uspopSource) return uspopSource;
  }
  if (window.GsaFirearms && window.GsaFirearms.sourceFor) {
    const firearmsSource = window.GsaFirearms.sourceFor(layer);
    if (firearmsSource) return firearmsSource;
  }
  if (window.GsaMilitias && window.GsaMilitias.sourceFor) {
    const militiasSource = window.GsaMilitias.sourceFor(layer);
    if (militiasSource) return militiasSource;
  }
  if (window.GsaInternet && window.GsaInternet.sourceFor) {
    const internetSource = window.GsaInternet.sourceFor(layer);
    if (internetSource) return internetSource;
  }
  if (window.GsaTfr && window.GsaTfr.sourceFor) {
    const tfrSource = window.GsaTfr.sourceFor(layer);
    if (tfrSource) return tfrSource;
  }
  if (window.GsaDelays && window.GsaDelays.sourceFor) {
    const delaysSource = window.GsaDelays.sourceFor(layer);
    if (delaysSource) return delaysSource;
  }
  if (window.GsaAirportWx && window.GsaAirportWx.sourceFor) {
    const airportWxSource = window.GsaAirportWx.sourceFor(layer);
    if (airportWxSource) return airportWxSource;
  }
  if (window.GsaLaunches && window.GsaLaunches.sourceFor) {
    const launchesSource = window.GsaLaunches.sourceFor(layer);
    if (launchesSource) return launchesSource;
  }
  if (window.GsaDams && window.GsaDams.sourceFor) {
    const damsSource = window.GsaDams.sourceFor(layer);
    if (damsSource) return damsSource;
  }
  if (window.GsaAirQuality && window.GsaAirQuality.sourceFor) {
    const aqSource = window.GsaAirQuality.sourceFor(layer);
    if (aqSource) return aqSource;
  }
  return null;
}

function setCount(key, value) {
  let text = String(value);
  if ((text === "—" || text === "–" || text === "-" || text === "") && window.GsaLayerCounts && typeof window.GsaLayerCounts.get === "function") {
    const known = window.GsaLayerCounts.get(key);
    if (known != null) text = window.GsaLayerCounts.fmt(known);
  }
  for (const el of document.querySelectorAll(`[data-count="${key}"]`)) el.textContent = text;
}

function resetMap() {
  stopEarthSpin();
  // Local view only. The scheduled server pass is never stopped from a page.
  stopReplay();
  state.scanCheckedAt = 0;
  state.running = false;
  state.scanWanted = false;
  state.scanLive = false;
  state.results = [];
  state.total = 0;
  state.done = 0;
  state.up = 0;
  state.down = 0;
  state.selected = null;
  paintHeading("");
  const stop = document.getElementById("btn-stop");
  if (stop) stop.hidden = true;
  const grid = document.getElementById("grid-status");
  if (grid) {
    grid.textContent = "Choose a test";
    grid.dataset.scanId = "";
  }
  const country = document.getElementById("country");
  if (country) country.value = "";
  const usTests = document.getElementById("us-test");
  if (usTests) {
    usTests.value = "";
    usTests.hidden = true;
  }
  const selected = document.getElementById("selected");
  if (selected) selected.hidden = true;
  clearPoints();
  // Keep the visitor hub pin if we already know this visitor's location.
  // It is not a map layer, and RESET should not fall back to a default city.
  if (state.viewer) state.viewer.selectedEntity = undefined;
  // A layer switch turns off one layer. Reset used to run that for every
  // layer, including ones already off, and redrew the category list each time.
  for (const key of Object.keys(state.layers)) {
    if (state.layers[key]) setLayer(key, false, { quiet: true });
  }
  syncLayerGroups();
  if (window.GsaWelcome && window.GsaWelcome.syncSwitches) window.GsaWelcome.syncSwitches();
  if (window.GsaExtraLayers) window.GsaExtraLayers.clearAll();
  if (window.GsaSdr) window.GsaSdr.clearAll();
  // Reset also turns off every simulator (nuke, chemical, biological, disease)
  // and their pins, rings, and control panels. setLayer(effects, false) above
  // already deactivates the Nuke Simulator when that layer was on; these calls
  // still run if a chem/bio/disease sim is on (that path turns effects off).
  if (window.GsaHazardSim) {
    window.GsaHazardSim.clearAll();
    if (window.GsaHazardSim.setNukePins) window.GsaHazardSim.setNukePins(false);
  }
  if (window.GsaEffectsRadius && window.GsaEffectsRadius.setActive) {
    window.GsaEffectsRadius.setActive(false);
  }
  closeAircraft();
  closeConflict();
  hideOutageCard();
  hideHungerCard();
  closePin();
  if (window.GsaSearch) window.GsaSearch.clear();
  state.trafficPane = "air";
  setAirFilter("all", false);
  setShipFilter("underway", false);
  renderFeed();
  updateHud();
  setGridResultsOpen(false);
  setPanel("");
  setStatus("MAP RESET · LAYERS OFF");
}

function gridSheetOpen() {
  const panel = document.getElementById("grid-results");
  return Boolean(panel && !panel.hidden);
}

function hasGridResults() {
  return state.running || state.results.some(Boolean);
}

function placeReturnsPane(open) {
  const pane = document.getElementById("returns-pane");
  if (!pane) return;
  if (open) {
    document.getElementById("grid-results-body").append(pane);
    pane.hidden = false;
    return;
  }
  document.querySelector(".feed-col").append(pane);
  pane.hidden = state.feedMode !== "returns";
}

function setGridResultsOpen(open) {
  const panel = document.getElementById("grid-results");
  const button = document.getElementById("open-grid-results");
  if (!panel || !button) return;
  if (!phoneLayout()) open = false;
  if (open) {
    placeReturnsPane(true);
    panel.hidden = false;
    button.hidden = true;
    setPanel("");
    return;
  }
  placeReturnsPane(false);
  panel.hidden = true;
  button.hidden = !(phoneLayout() && hasGridResults());
}

function syncGridResultsButton() {
  if (gridSheetOpen()) return;
  const button = document.getElementById("open-grid-results");
  if (!button) return;
  button.hidden = !(phoneLayout() && hasGridResults());
}

// PWA: keep the service worker so the existing manifest still works offline
// on phones. The INSTALL MOBILE APP button and its help dialog were removed
// to give the map more vertical room.
function hookServiceWorker() {
  if (phoneLayout() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

// MENU categories (<details class="layer-group">): each header shows how many
// of its own layers are switched on, e.g. "2 ON". Groups stay as the user
// left them (all start collapsed); only the count changes.
// nearby.js loads layers for an area check with nothing drawn and the switch still
// showing OFF: their keys sit in probeHidden until the check decides.
state.probeHidden = new Set();
function layerShown(key) {
  return Boolean(state.layers[key]) && !state.probeHidden.has(key);
}
window.gsProbeHidden = (key) => state.probeHidden.has(key);

function syncLayerGroups() {
  for (const group of document.querySelectorAll(".rail .layer-group")) {
    const el = group.querySelector(".layer-group-count");
    if (!el) continue;
    const n = group.querySelectorAll('[data-layer-toggle][aria-pressed="true"], [data-xl-toggle][aria-pressed="true"], [data-sdr-toggle][aria-pressed="true"], [data-cf-toggle][aria-pressed="true"], [data-lc-toggle][aria-pressed="true"], [data-gn-toggle][aria-pressed="true"], [data-sim-toggle][aria-pressed="true"]').length;
    el.textContent = n ? `${n} ON` : "";
  }
}
window.gsSyncLayerGroups = syncLayerGroups;

function clearLayers() {
  closeMapPopups();
  if (state.viewer && state.viewer.selectedEntity) state.viewer.selectedEntity = undefined;
  for (const key of Object.keys(state.layers)) {
    if (state.layers[key]) setLayer(key, false);
  }
  if (window.GsaExtraLayers) window.GsaExtraLayers.clearAll();
  if (window.GsaSdr) window.GsaSdr.clearAll();
  if (window.GsaCommunity) window.GsaCommunity.clearAll();
  if (window.GsaLiveCams) window.GsaLiveCams.clearAll();
  if (window.GsaHazardSim) window.GsaHazardSim.clearAll();
}

const VIEW_US = [-127, 22, -65, 51];
const VIEW_UK = [-9, 49.5, 2.5, 61];
const VIEW_CA = [-141, 41, -52, 72];
const VIEW_AU = [112, -44, 154, -10];
const VIEW_WORLD = [-168, -48, 150, 72];
const VIEW_NUKE = [-128, 18, -62, 54];
const VIEW_NUKE_PHONE = [-132, -8, -60, 56];
const US_LAYERS = new Set([
  "tfr", "delays", "nwsalerts", "rivers", "coastal", "outages", "inetusa", "stream",
  "celltowers", "powerlines", "police", "sheriff", "fire", "hospitals", "airquality",
  "gunsusa", "ccw", "uspop", "militianational", "militiastate", "militialocal", "militiainactive",
  "bigfoot",
]);

function flyOverview(rect) {
  const viewer = state.viewer;
  if (!viewer || !rect || !window.Cesium) return;
  if (window.GsaWelcome && window.GsaWelcome.releaseCamera) window.GsaWelcome.releaseCamera();
  else viewer.camera.cancelFlight();
  viewer.camera.flyTo({
    destination: Cesium.Rectangle.fromDegrees(rect[0], rect[1], rect[2], rect[3]),
    orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    duration: 1.6,
  });
}

function layerOverview(layer) {
  if (layer === "effects") return phoneLayout() ? VIEW_NUKE_PHONE : VIEW_NUKE;
  if (layer === "ukout") return VIEW_UK;
  if (layer === "caout") return VIEW_CA;
  if (layer === "auout") return VIEW_AU;
  if (US_LAYERS.has(layer)) return VIEW_US;
  return VIEW_WORLD;
}

function flyLayerOverview(layer) {
  flyOverview(layerOverview(layer));
}

function noteScanView(id, country) {
  state.gridTester = true;
  const key = String(id || "");
  const us = key === "united-states" || key.startsWith("us-") || country === "United States";
  flyOverview(us ? VIEW_US : VIEW_WORLD);
  const toggle = document.getElementById("grid-status");
  if (toggle && key && key !== "country") {
    toggle.dataset.scanId = key;
    const item = (state.catalogSearches || []).find((entry) => entry.id === key);
    if (item) toggle.textContent = item.label;
  }
  syncGridTesterButton();
}

function setLayer(layer, on, options) {
  if (!Object.prototype.hasOwnProperty.call(state.layers, layer)) return;
  const wasOn = Boolean(state.layers[layer]);
  state.layers[layer] = Boolean(on);
  const source = sourceFor(layer);
  if (source) source.show = state.layers[layer];
  if (layer === "conflicts" && !state.layers.conflicts) closeConflict();
  if ((layer === "outages" || layer === "ukout" || layer === "caout" || layer === "auout") && !state.layers[layer]) {
    if (state.openKind === "outage" && (state.openLayer === layer || (layer === "outages" && !state.openLayer))) hideOutageCard();
  }
  if (layer === "hunger" && !state.layers.hunger) hideHungerCard();
  for (const button of document.querySelectorAll(`[data-layer-toggle="${layer}"]`)) {
    button.classList.toggle("on", layerShown(layer));
    button.setAttribute("aria-pressed", layerShown(layer) ? "true" : "false");
  }
  syncLayerGroups();
  const host = document.getElementById("cesium");
  if (host) {
    host.dataset.visibleLayers = Object.keys(state.layers).filter((key) => layerShown(key)).join(" ");
  }
  if (layer === "aircraft" || layer === "ships") {
    if (state.layers.aircraft && state.layers.ships && state.layers[layer]) {
      state.trafficPane = layer === "ships" ? "ships" : "air";
    }
    syncTrafficBars();
  }
  if (layer === "aircraft" && !state.layers.aircraft) clearAircraftPath();
  if (layer === "aircraft" && state.layers.aircraft) {
    if (!wasOn) {
      setFeedMode("aircraft");
      setPanel("list");
    }
    tickAircraft();
    if (!state.aircraftFeed.length) pollAircraft().catch((error) => statusLive(error.message || String(error)));
  }
  if (layer === "airemerg") {
    if (state.layers.airemerg) {
      setFeedMode("airemerg");
      if (!state.aircraftFeed.length) pollAircraft().catch((error) => statusLive(error.message || String(error)));
      else publishEmergencies();
    } else {
      publishEmergencies();
      const selected = state.viewer && state.viewer.selectedEntity;
      if (selected && selected._live && selected._live.layer === "airemerg") {
        state.viewer.selectedEntity = undefined;
        const box = document.getElementById("selected");
        if (box) box.hidden = true;
      }
    }
  }
  if (layer === "jamming") {
    const jamCreditLine = document.querySelector(".jam-credit");
    if (jamCreditLine) jamCreditLine.hidden = !layerShown("jamming");
    if (state.layers.jamming && !(state.live.jamming.points || []).length) {
      pollJamming().catch((error) => statusLive(error.message || String(error)));
    }
  }
  if (layer === "ships" && state.layers.ships) scheduleShips();
  if (layer === "mesh" && state.layers.mesh) scheduleMesh();
  if (layer === "disease" && state.layers.disease) scheduleDisease();
  if (layer === "animal" && state.layers.animal) scheduleAnimal();
  if (layer === "amfm") {
    if (state.layers.amfm) {
      loadAmfm().catch((error) => statusLive(error.message || String(error)));
    } else {
      const selected = state.viewer && state.viewer.selectedEntity;
      if (selected && selected._live && selected._live.layer === "amfm") {
        state.viewer.selectedEntity = undefined;
        const box = document.getElementById("selected");
        if (box) box.hidden = true;
      }
    }
  }
  if (layer === "effects") {
    // One simulator at a time: the Nuke Simulator and hazard-sim.js both use globe taps.
    if (state.layers.effects && window.GsaHazardSim) window.GsaHazardSim.clearAll();
    if (window.GsaEffectsRadius) window.GsaEffectsRadius.setActive(state.layers.effects);
    // Nuclear history pins (Los Alamos, Trinity, Hiroshima, Nagasaki, nuclear-armed states).
    if (window.GsaHazardSim && window.GsaHazardSim.setNukePins) window.GsaHazardSim.setNukePins(state.layers.effects);
  }
  if (layer === "quakes" && state.layers.quakes) scheduleQuakes();
  if (layer === "daynight" || layer === "sky") applyDayNight(Boolean(state.layers.daynight || state.layers.sky));
  if (layer === "sky" && window.GsaSky) window.GsaSky.setActive(layer, state.layers.sky);
  if (layer === "sats") {
    if (state.layers.sats) startSats();
    else stopSats();
  }
  if (SPACE_KEYS.includes(layer) && window.GsaSpaceWeather) {
    window.GsaSpaceWeather.setActive(layer, state.layers[layer]);
  }
  if (INFRA_KEYS.includes(layer) && window.GsaInfra) {
    window.GsaInfra.setActive(layer, state.layers[layer]);
  }
  if (FIREARMS_KEYS.includes(layer) && window.GsaFirearms) {
    window.GsaFirearms.setActive(layer, state.layers[layer]);
  }
  if (CCW_KEYS.includes(layer) && window.GsaCcw) {
    window.GsaCcw.setActive(layer, state.layers[layer]);
  }
  if (USPOP_KEYS.includes(layer) && window.GsaUsPop) {
    window.GsaUsPop.setActive(layer, state.layers[layer]);
  }
  if (layer === "worldpop" && window.GsaWorldPop) {
    window.GsaWorldPop.setActive(layer, state.layers[layer]);
  }
  if (MILITIAS_KEYS.includes(layer) && window.GsaMilitias) {
    window.GsaMilitias.setActive(layer, state.layers[layer]);
  }
  if (INTERNET_KEYS.includes(layer) && window.GsaInternet) {
    window.GsaInternet.setActive(layer, state.layers[layer]);
  }
  if (TFR_KEYS.includes(layer) && window.GsaTfr) {
    window.GsaTfr.setActive(layer, state.layers[layer]);
  }
  if (DELAYS_KEYS.includes(layer) && window.GsaDelays) {
    window.GsaDelays.setActive(layer, state.layers[layer]);
  }
  if (AIRPORTWX_KEYS.includes(layer) && window.GsaAirportWx) {
    window.GsaAirportWx.setActive(layer, state.layers[layer]);
  }
  if (LAUNCHES_KEYS.includes(layer) && window.GsaLaunches) {
    window.GsaLaunches.setActive(layer, state.layers[layer]);
  }
  if (DAMS_KEYS.includes(layer) && window.GsaDams) {
    window.GsaDams.setActive(layer, state.layers[layer]);
  }
  if (AIRQUALITY_KEYS.includes(layer) && window.GsaAirQuality) {
    window.GsaAirQuality.setActive(layer, state.layers[layer]);
  }
  if (POWERLINES_KEYS.includes(layer) && window.GsaPowerLines) {
    window.GsaPowerLines.setActive(layer, state.layers[layer]);
  }
  if (PARANORMAL_KEYS.includes(layer) && window.GsaParanormal) {
    window.GsaParanormal.setActive(layer, state.layers[layer]);
  }
  if (CRYPTID_KEYS.includes(layer) && window.GsaCryptids) {
    window.GsaCryptids.setActive(layer, state.layers[layer]);
  }
  if ((layer === "quakes" || layer === "sats") && window.GsaSpaceWeather && window.GsaSpaceWeather.renderGroupCount) {
    window.GsaSpaceWeather.renderGroupCount();
  }
  if ((layer === "quakes" || layer === "sats" || SPACE_KEYS.includes(layer)) && !state.layers[layer]) {
    const selected = state.viewer && state.viewer.selectedEntity;
    if (selected && selected._live && selected._live.layer === layer) {
      state.viewer.selectedEntity = undefined;
      const box = document.getElementById("selected");
      if (box) box.hidden = true;
    }
  }
  if (layer === "outages" && state.layers.outages && !state.outageMeta) {
    loadOutages().catch((error) => statusLive(error.message || String(error)));
  }
  if ((layer === "ukout" || layer === "caout" || layer === "auout") && state.layers[layer] && !state.regionOut[layer].meta) {
    loadRegionOutages(layer).catch((error) => statusLive(error.message || String(error)));
  }
  if (layer === "ukout" || layer === "caout" || layer === "auout") paintRegionOutageNote(layer);
  if (layer === "hunger" && state.layers.hunger && !state.hungerMeta) {
    loadHunger().catch((error) => statusLive(error.message || String(error)));
  }
  syncMobilePick(layer);
  if (!(options && options.quiet) && window.GsaWelcome && window.GsaWelcome.syncSwitches) window.GsaWelcome.syncSwitches();
  if (["aircraft", "ships", "mesh", "amfm"].includes(layer) && window.GsaCommunity && window.GsaCommunity.syncRegular) {
    window.GsaCommunity.syncRegular();
  }
  // Layer on/off must not move the camera. Pin clicks, search, simulators,
  // Quick Views, and the welcome intro fly on their own when the user asks.
  if (state.mapReady && options && options.fly === true && state.layers[layer] && !wasOn) flyLayerOverview(layer);
  if (state.mapReady && window.GsaMapLink && window.GsaMapLink.note) window.GsaMapLink.note();
}

const LAYER_LABEL = {
  "fe-chicago": "CHICAGO SKYLINE FROM MICHIGAN",
  "fe-antarctic": "24-HOUR ANTARCTIC SUN",
  "fe-foucault": "FOUCAULT PENDULUM",
  "fe-stars": "STAR TRAILS",
  "fe-spotlights": "SUN AND MOON SPOTLIGHTS",
  "fe-gleason": "GLEASON'S 1892 MAP",
  "fe-airmap": "1943 AIR MAP OF THE WORLD",
  "fe-rim": "ANTARCTIC RIM",
  "fe-ruler": "DISTANCE RULER",
  "fe-eratosthenes": "ERATOSTHENES SHADOWS",
  "fe-bedford": "BEDFORD LEVEL",
  "fe-polaris": "POLARIS ALTITUDE",
  "fe-south-flights": "SOUTHERN FLIGHT TIMES",
  outages: "POWER OUTAGES",
  ukout: "UNITED KINGDOM POWER OUTAGES",
  caout: "CANADA POWER OUTAGES",
  auout: "AUSTRALIA POWER OUTAGES",
  stream: "SCANNERS",
  jamming: "GLOBAL JAMMED GPS SIGNALS",
  aircraft: "LIVE AIR TRAFFIC",
  airemerg: "AIRCRAFT EMERGENCIES",
  ships: "GLOBAL MARITIME TRAFFIC",
  conflicts: "GLOBAL CONFLICT TRACKER",
  hunger: "GLOBAL HUNGER",
  mesh: "GLOBAL MESH NODES",
  disease: "GLOBAL DISEASE OUTBREAK",
  animal: "GLOBAL ANIMAL DISEASE OUTBREAK",
  amfm: "GLOBAL AM FM TOWERS",
  effects: "NUKE SIMULATOR",
  quakes: "GLOBAL EARTHQUAKES",
  daynight: "DAY / NIGHT",
  sky: "SUN MOON AND STARS",
  sats: "SATELLITES",
  iss: "ISS POSITION",
  volcanoes: "VOLCANO ALERTS",
  disasters: "GLOBAL DISASTERS",
  radar: "GLOBAL WEATHER RADAR",
  nwsalerts: "US WEATHER ALERTS",
  aurora: "AURORA / SPACE WEATHER",
  hurricanes: "HURRICANES",
  wildfires: "GLOBAL WILDFIRES",
  rivers: "RIVER GAUGES IN FLOOD (US)",
  coastal: "COASTAL WATER LEVELS (US)",
  tsunami: "TSUNAMI ALERTS",
  airports: "GLOBAL AIRPORTS",
  bases: "GLOBAL MILITARY BASES",
  celltowers: "USA CELL TOWERS",
  powerlines: "USA POWER LINES",
  powerplants: "GLOBAL POWER PLANTS",
  police: "USA POLICE DEPARTMENTS",
  sheriff: "USA SHERIFF DEPARTMENTS",
  fire: "USA FIRE DEPARTMENTS",
  hospitals: "USA HOSPITALS & TRAUMA CENTERS",
  gunsusa: "USA GUN OWNERSHIP",
  gunsworld: "GLOBAL GUN OWNERSHIP",
  ccw: "USA CONCEALED CARRY RECIPROCITY",
  inetusa: "USA INTERNET OUTAGES",
  inetglobal: "GLOBAL INTERNET OUTAGES",
  tfr: "FAA TFR",
  delays: "FLIGHT DELAYS",
  airportwx: "GLOBAL AIRPORT WEATHER",
  launches: "GLOBAL UPCOMING LAUNCHES",
  dams: "GLOBAL MAJOR DAMS",
  airquality: "USA AIR QUALITY",
  militianational: "NATIONAL GROUPS",
  militiastate: "STATEWIDE GROUPS",
  militialocal: "LOCAL GROUPS",
  militiainactive: "INACTIVE GROUPS",
  ufo: "UFO SIGHTINGS",
  bigfoot: "BIGFOOT",
  uspop: "UNITED STATES",
  worldpop: "GLOBAL",
};
// WORLD CRYPTIDS (cryptids.js): names come from their rows in the LAYERS list.
function cryptidLabel(key) {
  const el = document.querySelector('[data-layer-toggle="' + key + '"] .layer-name');
  return el ? el.textContent.replace(/\s+/g, " ").trim() : key;
}

function setupLegendScroll() {
  // Phone bottom bar: the layer dots scroll sideways. Fade an edge only when
  // more dots are hidden past it, so the end dots are never dimmed.
  const row = document.querySelector(".hud-bot .legend");
  if (!row) return;
  const sync = () => {
    const max = row.scrollWidth - row.clientWidth;
    row.classList.toggle("fade-l", max > 1 && row.scrollLeft > 1);
    row.classList.toggle("fade-r", max > 1 && row.scrollLeft < max - 1);
  };
  row.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync);
  sync();
}

function syncMobilePick(just) {
  const line = document.getElementById("mobile-pick");
  if (!line) return;
  const order = ["outages", "ukout", "caout", "auout", "inetusa", "inetglobal", "stream", "jamming", "aircraft", "airemerg", "ships", "tfr", "delays", "airportwx", "conflicts", "hunger", "mesh", "disease", "animal", "airquality", "amfm", "effects", "daynight", "sky", "iss", "sats", "launches", "volcanoes", "disasters", "quakes", "radar", "nwsalerts", "rivers", "coastal", "aurora", "tsunami", "hurricanes", "wildfires", "airports", "bases", "celltowers", "powerlines", "powerplants", "police", "sheriff", "fire", "hospitals", "gunsusa", "gunsworld", "ccw", "uspop", "militianational", "militiastate", "militialocal", "militiainactive", "ufo", "bigfoot", ...CRYPTID_KEYS];
  const on = order.filter((key) => layerShown(key));
  if (just && layerShown(just)) {
    const rest = on.filter((key) => key !== just);
    on.length = 0;
    on.push(just, ...rest);
  }
  if (!on.length) {
    line.hidden = true;
    line.textContent = "";
    return;
  }
  line.hidden = false;
  line.textContent = on.map((key) => LAYER_LABEL[key] || (CRYPTID_KEYS.includes(key) ? cryptidLabel(key) : key)).join(" · ");
}

// Screen disk of the 3D globe, in canvas pixels. Credit text uses it as a mask
// so the line is visible in the space beside the earth and hidden across it.
function globeScreenDisk(viewer) {
  const C = window.Cesium;
  const scene = viewer.scene;
  if (!C || scene.mode !== C.SceneMode.SCENE3D) return null;
  const camera = scene.camera;
  const radius = scene.globe.ellipsoid.maximumRadius;
  const cam = camera.positionWC;
  const dist = C.Cartesian3.magnitude(cam);
  if (!(dist > radius + 1000)) return null;
  const center = C.SceneTransforms.worldToWindowCoordinates(scene, C.Cartesian3.ZERO);
  if (!center) return null;
  const dist2 = dist * dist;
  const side = new C.Cartesian3();
  C.Cartesian3.cross(cam, camera.upWC, side);
  if (C.Cartesian3.magnitudeSquared(side) < 1) C.Cartesian3.cross(cam, camera.rightWC, side);
  if (C.Cartesian3.magnitudeSquared(side) < 1) return null;
  C.Cartesian3.normalize(side, side);
  const along = C.Cartesian3.multiplyByScalar(cam, (radius * radius) / dist2, new C.Cartesian3());
  const perp = (radius / dist) * Math.sqrt(dist2 - radius * radius);
  const limb = C.Cartesian3.add(along, C.Cartesian3.multiplyByScalar(side, perp, new C.Cartesian3()), new C.Cartesian3());
  const edge = C.SceneTransforms.worldToWindowCoordinates(scene, limb);
  if (!edge) return null;
  const px = Math.hypot(edge.x - center.x, edge.y - center.y);
  if (!(px > 2)) return null;
  return { x: center.x, y: center.y, r: px };
}

let creditMaskAt = 0;
function placeCreditBehindGlobe() {
  const now = performance.now();
  if (now - creditMaskAt < 80) return;
  creditMaskAt = now;
  const viewer = state.viewer;
  if (!viewer) return;
  const lines = document.querySelectorAll(".ship-credit, .air-credit, .jam-credit, .sw-credit, .infra-credit");
  let visible = false;
  for (const el of lines) {
    if (!el.hidden) visible = true;
  }
  if (!visible) return;
  const disk = globeScreenDisk(viewer);
  const canvas = viewer.scene.canvas.getBoundingClientRect();
  for (const el of lines) {
    if (el.hidden || el.getClientRects().length === 0 || !disk) {
      el.classList.remove("is-behind-globe");
      el.style.removeProperty("--globe-x");
      el.style.removeProperty("--globe-y");
      el.style.removeProperty("--globe-r");
      continue;
    }
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--globe-x", `${(canvas.left + disk.x - rect.left).toFixed(1)}px`);
    el.style.setProperty("--globe-y", `${(canvas.top + disk.y - rect.top).toFixed(1)}px`);
    el.style.setProperty("--globe-r", `${disk.r.toFixed(1)}px`);
    el.classList.add("is-behind-globe");
  }
}


const AIR_FILTERS_STORE = "gsa_air_filters_open";

function airFiltersWanted() {
  try {
    return localStorage.getItem(AIR_FILTERS_STORE) === "1";
  } catch (err) {
    return false;
  }
}

function setAirFiltersWanted(on) {
  try {
    localStorage.setItem(AIR_FILTERS_STORE, on ? "1" : "0");
  } catch (err) { /* private mode */ }
}

function airFiltersBarOpen() {
  const airOn = layerShown("aircraft");
  const shipOn = layerShown("ships");
  const pane = state.trafficPane === "ships" ? "ships" : "air";
  return Boolean(airOn && airFiltersWanted() && (!shipOn || pane === "air"));
}

function syncAirFiltersToggle() {
  const airOn = layerShown("aircraft");
  const barOpen = airFiltersBarOpen();
  const airBar = document.querySelector(".air-filters");
  if (airBar) airBar.classList.toggle("is-open", barOpen);
  const btn = document.getElementById("air-filters-toggle");
  if (!btn) return;
  btn.hidden = !airOn;
  btn.classList.toggle("is-on", barOpen);
  btn.setAttribute("aria-expanded", barOpen ? "true" : "false");
  btn.setAttribute("aria-pressed", barOpen ? "true" : "false");
  const filtered = (state.airFilter || "all") !== "all";
  btn.classList.toggle("has-filter", Boolean(airOn && filtered && !barOpen));
  btn.title = !airOn
    ? "Show aircraft options"
    : (barOpen ? "Hide aircraft options" : (filtered ? "Show aircraft options (filter on)" : "Show aircraft options"));
}

function toggleAirFiltersBar() {
  const next = !airFiltersWanted();
  setAirFiltersWanted(next);
  if (next && layerShown("aircraft") && layerShown("ships")) state.trafficPane = "air";
  syncTrafficBars();
}

function syncTrafficBars() {
  const airOn = layerShown("aircraft");
  const shipOn = layerShown("ships");
  const pane = state.trafficPane === "ships" ? "ships" : "air";
  const switcher = document.querySelector(".traffic-switch");
  if (switcher) switcher.hidden = !(airOn && shipOn);
  const shipBar = document.querySelector(".ship-filters");
  if (shipBar) shipBar.classList.toggle("is-open", shipOn && (!airOn || pane === "ships"));
  syncAirFiltersToggle();
  const shipCreditLine = document.querySelector(".ship-credit");
  if (shipCreditLine) shipCreditLine.hidden = !shipOn;
  const airCreditLine = document.querySelector(".air-credit");
  if (airCreditLine) airCreditLine.hidden = !airOn;
  const jamCreditLine = document.querySelector(".jam-credit");
  if (jamCreditLine) jamCreditLine.hidden = !layerShown("jamming");
  for (const button of document.querySelectorAll("[data-traffic-pane]")) {
    const on = button.dataset.trafficPane === pane;
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function layerStatus(error) {
  statusLive(error);
}

function outageCustomers(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function outagePlace(point) {
  const place = `${point.name || ""}, ${point.state || ""}`.replace(/^,\s*|,\s*$/g, "");
  if (point.country && point.country !== "United States") return `${place} · ${point.country}`;
  return place;
}

function outageColor(customers) {
  const n = Number(customers) || 0;
  if (n >= 5000) return "#8b1e12";
  if (n >= 1000) return "#c43212";
  if (n >= 250) return "#e25b12";
  if (n >= 50) return "#f08a24";
  return "#f6c27a";
}

function outageListPoints() {
  const rows = state.outagePoints.map((point) => Object.assign({ layer: "outages" }, point));
  for (const key of ["ukout", "caout", "auout"]) {
    const pack = state.regionOut[key];
    if (!pack || !pack.meta || !state.layers[key]) continue;
    for (const point of pack.points) rows.push(Object.assign({ layer: key }, point));
  }
  return rows;
}

function paintRegionOutageNote(key) {
  const note = document.querySelector(`[data-outage-note="${key}"]`);
  const pack = state.regionOut[key];
  if (!note || !pack) return;
  if (!layerShown(key) || !pack.meta) {
    note.hidden = true;
    note.textContent = "";
    return;
  }
  const body = pack.meta;
  const failed = (body.feeds || []).filter((feed) => feed && feed.ok === false).map((feed) => feed.name);
  const bits = [];
  if (body.note) bits.push(body.note);
  if (failed.length) bits.push(`Temporarily unavailable: ${failed.join(", ")}.`);
  if (body.error && !failed.length) bits.push(body.error);
  note.hidden = bits.length === 0;
  note.textContent = bits.join(" ");
}

async function loadOutages() {
  const response = await fetch("/api/outages");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Power outages failed");
  state.outagePoints = (Array.isArray(body.points) ? body.points : []).map((point) => Object.assign({ layer: "outages" }, point));
  state.outageMeta = body;
  setCount("outages", state.outagePoints.length);
  placeOutageMarkers();
  const credit = document.getElementById("outage-credit");
  if (credit) {
    const when = body.updated ? ` · ${String(body.updated).replace("T", " ").slice(0, 16)}Z` : "";
    const stale = body.stale ? "Cached. " : "";
    const note = body.note || "US counties from utilities that report to DOE/ORNL ODIN.";
    credit.textContent = `${stale}${outageCustomers(body.customers)} customers across ${state.outagePoints.length} pins. ${note}${when}`;
  }
  renderOutageList();
  layerStatus(body.stale ? "OUTAGES CACHED" : (body.error ? "US OUTAGES UNAVAILABLE" : ""));
}

async function loadRegionOutages(key) {
  const pack = state.regionOut[key];
  if (!pack) return;
  const response = await fetch(pack.api);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Power outages failed");
  pack.points = (Array.isArray(body.points) ? body.points : []).map((point) => Object.assign({ layer: key }, point));
  pack.meta = body;
  setCount(key, pack.points.length);
  placeRegionOutageMarkers(key);
  paintRegionOutageNote(key);
  renderOutageList();
  if (body.error) layerStatus(`${LAYER_LABEL[key] || "OUTAGES"} UNAVAILABLE`);
  else if (body.stale) layerStatus("OUTAGES CACHED");
}

function placeOutageMarkers() {
  const source = state.outageSource;
  if (!state.viewer || !source) return;
  source.entities.removeAll();
  source.show = Boolean(state.layers.outages);
  for (const point of state.outagePoints) {
    if (point.lat == null || point.lon == null) continue;
    const entity = source.entities.add({
      name: outagePlace(point),
      position: Cesium.Cartesian3.fromDegrees(Number(point.lon), Number(point.lat), 0),
      point: markerPoint(outageColor(point.customers)),
    });
    entity._outage = point;
  }
  const host = document.getElementById("cesium");
  if (host) host.dataset.outages = String(source.entities.values.length);
}

function placeRegionOutageMarkers(key) {
  const pack = state.regionOut[key];
  const source = sourceFor(key);
  if (!state.viewer || !pack || !source) return;
  source.entities.removeAll();
  source.show = Boolean(state.layers[key]);
  for (const point of pack.points) {
    if (point.lat == null || point.lon == null) continue;
    const entity = source.entities.add({
      name: outagePlace(point),
      position: Cesium.Cartesian3.fromDegrees(Number(point.lon), Number(point.lat), 0),
      point: markerPoint(outageColor(point.customers)),
    });
    entity._outage = point;
  }
}

async function loadConflicts() {
  const response = await fetch("/api/conflicts");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Conflict tracker failed");
  state.conflicts = Array.isArray(body.conflicts) ? body.conflicts : [];
  state.conflictsReady = true;
  setCount("conflicts", state.conflicts.length);
  const credit = document.getElementById("conflict-credit");
  if (credit) {
    credit.textContent = `${body.stale ? "cached · " : ""}cfr.org/global-conflict-tracker`;
    credit.title = body.credit || "";
  }
  placeConflictMarkers();
  const host = document.getElementById("cesium");
  if (host && state.conflictSource) host.dataset.conflicts = String(state.conflictSource.entities.values.length);
  renderConflictList();
  layerStatus(body.stale ? "CONFLICT TRACKER CACHED" : "");
}

// Aircraft pictures use this screen size. It does not change with zoom.
const PIN_SIZE = 48;
// Same circle as the Conflict Tracker markers.
const MARKER_SIZE = 18;
const MARKER_OUTLINE = "#2A2E3C";

function markerPoint(color, pixelSize = MARKER_SIZE) {
  return {
    pixelSize,
    color: typeof color === "string" ? Cesium.Color.fromCssColorString(color) : color,
    outlineColor: Cesium.Color.fromCssColorString(MARKER_OUTLINE),
    outlineWidth: 1,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  };
}

function placeMarkers(source, layer, items, color) {
  if (!state.viewer || !source) return;
  source.entities.removeAll();
  source.show = Boolean(state.layers[layer]);
  const stacks = new Map();
  for (const item of items) {
    if (item.lat == null || item.lon == null) continue;
    let lat = Number(item.lat);
    let lon = Number(item.lon);
    const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
    const n = stacks.get(key) || 0;
    stacks.set(key, n + 1);
    if (n > 0) {
      const angle = n * 2.399963;
      const radius = 0.02 * Math.sqrt(n);
      lat += Math.sin(angle) * radius;
      lon += (Math.cos(angle) * radius) / Math.max(0.2, Math.cos(lat * Math.PI / 180));
    }
    const entity = source.entities.add({
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
      point: markerPoint(color),
    });
    entity._pin = item;
  }
}

function renderOutageList() {
  const list = document.getElementById("outage-list");
  if (!list) return;
  const query = (document.getElementById("outage-filter").value || "").trim().toLowerCase();
  const points = outageListPoints()
    .filter((point) => {
      if (!query) return true;
      const hay = `${point.name} ${point.state} ${point.country || ""} ${(point.utilities || []).join(" ")} ${point.source || ""} ${point.detail || ""} ${point.ref || ""}`.toLowerCase();
      return hay.includes(query);
    })
    .slice()
    .sort((a, b) => (b.customers || 0) - (a.customers || 0) || String(a.name).localeCompare(String(b.name)));
  list.innerHTML = "";
  for (const point of points) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sdr-row";
    if (state.openKind === "outage" && point.id === state.openId && point.layer === state.openLayer) row.classList.add("on");
    const utils = (point.utilities || []).slice(0, 2).join(", ");
    const count = Number(point.customers) > 0 ? `${outageCustomers(point.customers)} customers` : "Customers not reported";
    row.innerHTML = `<div class="name">${esc(outagePlace(point))}</div><div class="host">${esc(count)}${utils ? " · " + esc(utils) : ""}</div>`;
    row.addEventListener("click", () => openOutage(point, { fly: true }));
    list.append(row);
  }
  if (state.feedMode === "outages") {
    document.getElementById("feed-title").textContent = `POWER OUTAGES ${points.length}`;
  }
}

function findOutageEntity(id, layer) {
  const sources = layer ? [sourceFor(layer)] : [state.outageSource, state.ukOutSource, state.caOutSource, state.auOutSource];
  for (const source of sources) {
    if (!source) continue;
    for (const entity of source.entities.values) {
      if (entity._outage && entity._outage.id === id) return entity;
    }
  }
  return null;
}

function hideOutageCard() {
  const card = document.getElementById("outage-card");
  if (card) card.hidden = true;
  if (state.openKind === "outage") {
    state.openKind = "";
    state.openId = "";
    state.openLayer = "";
    renderOutageList();
  }
}

// Outage card text (also listed in the nearby card's pin list). No links leave the site.
function outageText(point) {
  const n = Number(point.customers) || 0;
  const customers = n > 0 ? `${outageCustomers(n)} customers out` : "Customer count not reported";
  const utils = (point.utilities || []).join(", ");
  const sourceName = point.source || "DOE/ORNL ODIN";
  const bits = [customers];
  if (utils && utils !== sourceName) bits.push(utils);
  if (sourceName) bits.push(sourceName);
  if (point.detail) bits.push(point.detail);
  if (point.etr) bits.push(`Estimated restoration ${point.etr}`);
  if (point.ref) bits.push(`Reference ${point.ref}`);
  return bits.join(" · ").replace(/https?:\/\/\S+/gi, "").replace(/\btel:\S+/gi, "");
}

function openOutage(point, options = {}) {
  if (!point) return;
  hideSimulatorPanels();
  if (state.openKind === "conflict") closeConflict();
  closeAircraft();
  closePin();
  hideHungerCard();
  const key = point.layer && state.layers[point.layer] !== undefined ? point.layer : "outages";
  state.openKind = "outage";
  state.openId = point.id;
  state.openLayer = key;
  if (state.layers[key] === false) setLayer(key, true, { fly: false });
  setFeedMode("outages");
  const selected = document.getElementById("selected");
  if (selected) selected.hidden = true;
  const card = document.getElementById("outage-card");
  const title = document.getElementById("outage-title");
  const body = document.getElementById("outage-body");
  if (card && title && body) {
    title.textContent = outagePlace(point);
    body.textContent = outageText(point);
    card.hidden = false;
  }
  renderOutageList();
  const entity = findOutageEntity(point.id, key);
  if (entity && state.viewer && state.viewer.selectedEntity !== entity) {
    state.viewer.selectedEntity = entity;
  }
  if (options.fly && state.viewer && Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lon))) {
    state.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(Number(point.lon), Number(point.lat), 420000),
      duration: 0.9,
    });
  }
}

const HUNGER_COLORS = {
  "#fff1ef": true,
  "#ffd7ca": true,
  "#ffaa8e": true,
  "#ff7648": true,
  "#af4729": true,
  "#7f321b": true,
};

function hungerColor(point) {
  const color = String(point.color || "").toLowerCase();
  return HUNGER_COLORS[color] ? color : "#ff7648";
}

function hungerRate(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.endsWith("%") ? text : `${text}%`;
}

async function loadHunger() {
  const response = await fetch("/api/hunger");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Global hunger failed");
  state.hungerPoints = Array.isArray(body.points) ? body.points : [];
  state.hungerMeta = body;
  setCount("hunger", state.hungerPoints.length);
  placeHungerMarkers();
  const credit = document.getElementById("hunger-credit");
  if (credit) {
    const note = body.note || "Prevalence of undernourishment from the FAO Hunger Map.";
    credit.innerHTML = `${state.hungerPoints.length} countries. <a href="https://www.fao.org/interactive/hunger-map/en/" target="_blank" rel="noopener noreferrer">FAO Hunger Map</a>. ${esc(note)}`;
  }
  renderHungerList();
  layerStatus(body.stale ? "GLOBAL HUNGER CACHED" : "");
}

function placeHungerMarkers() {
  const source = state.hungerSource;
  if (!state.viewer || !source) return;
  source.entities.removeAll();
  source.show = Boolean(state.layers.hunger);
  for (const point of state.hungerPoints) {
    if (point.lat == null || point.lon == null) continue;
    const entity = source.entities.add({
      name: point.name,
      position: Cesium.Cartesian3.fromDegrees(Number(point.lon), Number(point.lat), 0),
      point: markerPoint(hungerColor(point)),
    });
    entity._hunger = point;
  }
  const host = document.getElementById("cesium");
  if (host) host.dataset.hunger = String(source.entities.values.length);
}

function renderHungerList() {
  const list = document.getElementById("hunger-list");
  if (!list) return;
  const query = (document.getElementById("hunger-filter").value || "").trim().toLowerCase();
  const points = state.hungerPoints
    .filter((point) => {
      if (!query) return true;
      return `${point.name} ${point.region || ""} ${point.id || ""}`.toLowerCase().includes(query);
    })
    .slice()
    .sort((a, b) => (b.pouValue || 0) - (a.pouValue || 0) || String(a.name).localeCompare(String(b.name)));
  list.innerHTML = "";
  for (const point of points) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sdr-row";
    if (state.openKind === "hunger" && point.id === state.openId) row.classList.add("on");
    const region = point.region ? ` · ${esc(point.region)}` : "";
    row.innerHTML = `<div class="name">${esc(point.name)}</div><div class="host">${esc(hungerRate(point.pou))} undernourished${region}</div>`;
    row.addEventListener("click", () => openHunger(point, { fly: true }));
    list.append(row);
  }
  if (state.feedMode === "hunger") {
    document.getElementById("feed-title").textContent = `GLOBAL HUNGER ${points.length}`;
  }
}

function findHungerEntity(id) {
  if (!state.hungerSource) return null;
  for (const entity of state.hungerSource.entities.values) {
    if (entity._hunger && entity._hunger.id === id) return entity;
  }
  return null;
}

function hideHungerCard() {
  const card = document.getElementById("hunger-card");
  if (card) card.hidden = true;
  if (state.openKind === "hunger") {
    state.openKind = "";
    state.openId = "";
    renderHungerList();
  }
}

function hungerText(point) {
  const fies = point.fies ? ` Moderate or severe food insecurity ${hungerRate(point.fies)}.` : "";
  const region = point.region ? ` · ${point.region}` : "";
  return `${hungerRate(point.pou)} of people undernourished${region}. The ${point.year || "latest"} figure is a 3-year average.${fies}`;
}

function openHunger(point, options = {}) {
  if (!point) return;
  hideSimulatorPanels();
  if (state.openKind === "conflict") closeConflict();
  closeAircraft();
  closePin();
  hideOutageCard();
  state.openKind = "hunger";
  state.openId = point.id;
  if (state.layers.hunger === false) setLayer("hunger", true);
  setFeedMode("hunger");
  const selected = document.getElementById("selected");
  if (selected) selected.hidden = true;
  const card = document.getElementById("hunger-card");
  const title = document.getElementById("hunger-title");
  const body = document.getElementById("hunger-body");
  if (card && title && body) {
    title.textContent = point.name;
    body.textContent = hungerText(point);
    card.hidden = false;
  }
  renderHungerList();
  const entity = findHungerEntity(point.id);
  if (entity && state.viewer && state.viewer.selectedEntity !== entity) {
    state.viewer.selectedEntity = entity;
  }
  if (options.fly && state.viewer && Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lon))) {
    state.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(Number(point.lon), Number(point.lat), 2200000),
      duration: 0.9,
    });
  }
}

function renderConflictList() {
  const list = document.getElementById("conflict-list");
  if (!list) return;
  const query = (document.getElementById("conflict-filter").value || "").trim().toLowerCase();
  const conflicts = state.conflicts.filter((conflict) => {
    if (!query) return true;
    return `${conflict.name} ${conflict.region} ${conflict.status} ${conflict.types} ${conflict.description}`.toLowerCase().includes(query);
  });
  list.innerHTML = "";
  for (const conflict of conflicts) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sdr-row";
    row.dataset.lat = String(conflict.lat);
    row.dataset.lon = String(conflict.lon);
    row.dataset.url = conflict.url;
    if (state.openKind === "conflict" && conflict.id === state.openId) row.classList.add("on");
    const status = String(conflict.status || "").toLowerCase().replace(/\s+/g, "-");
    row.innerHTML = `<div class="name">${esc(conflict.name)}</div><div class="host"><span class="st-${esc(status)}">${esc(conflict.status || "")}</span>${conflict.region ? " · " + esc(conflict.region) : ""}${conflict.types ? " · " + esc(conflict.types) : ""}</div>`;
    row.addEventListener("click", () => openConflict(conflict, { fly: true }));
    list.append(row);
  }
  if (state.feedMode === "conflicts") {
    document.getElementById("feed-title").textContent = `CONFLICT TRACKER ${conflicts.length}`;
  }
}

const CONFLICT_COLOR = {
  Worsening: "#D65B29",
  Improving: "#39BC85",
  Unchanging: "#648FC7",
  Developing: "#979595",
};
const CONFLICT_OUTLINE = "#2A2E3C";
const CONFLICT_SELECTED = "#ffffff";

function placeConflictMarkers() {
  const source = state.conflictSource;
  if (!state.viewer || !source) return;
  source.entities.removeAll();
  source.show = Boolean(state.layers.conflicts);
  const selected = state.openKind === "conflict" ? state.openId : "";
  const used = {};
  let points = 0;
  for (const item of state.conflicts) {
    if (item.lat == null || item.lon == null) continue;
    const on = item.id === selected;
    const color = on ? CONFLICT_SELECTED : (CONFLICT_COLOR[item.status] || CONFLICT_COLOR.Developing);
    used[color] = (used[color] || 0) + 1;
    points += 1;
    const entity = source.entities.add({
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(Number(item.lon), Number(item.lat), 0),
      point: markerPoint(color, on ? 20 : MARKER_SIZE),
    });
    entity._pin = item;
  }
  horizonCull.dirty = true;
  cullConflictMarkers();
  const host = document.getElementById("cesium");
  if (host) {
    host.dataset.marker = selected ? CONFLICT_SELECTED : "";
    host.dataset.conflictStyle = points ? "point" : "";
    host.dataset.conflictColors = Object.entries(used).map(([color, count]) => `${color}:${count}`).join(" ");
  }
}

let highlightRequest = 0;

async function highlightCountries(codes) {
  const request = ++highlightRequest;
  const viewer = state.viewer;
  const host = document.getElementById("cesium");
  if (!viewer) return;
  if (state.highlightSource) {
    viewer.dataSources.remove(state.highlightSource, true);
    state.highlightSource = null;
  }
  const wanted = (codes || []).map((code) => String(code || "").toUpperCase()).filter(Boolean);
  if (!wanted.length) {
    if (host) host.dataset.highlight = "";
    return;
  }
  if (!state.countryIndex) {
    try {
      const data = await fetch("/geo/countries.geojson").then((response) => response.json());
      state.countryIndex = new Map();
      for (const feature of data.features || []) {
        const iso = String(feature.properties?.iso || "").toUpperCase();
        if (iso) state.countryIndex.set(iso, feature);
      }
    } catch (error) {
      console.warn(error);
      return;
    }
  }
  if (request !== highlightRequest) return;
  const features = wanted.map((code) => state.countryIndex.get(code)).filter(Boolean);
  if (host) host.dataset.highlight = features.map((feature) => feature.properties.iso).join(",");
  if (!features.length) return;
  try {
    const dataSource = await Cesium.GeoJsonDataSource.load(
      { type: "FeatureCollection", features },
      {
        stroke: Cesium.Color.fromCssColorString("#8F3602"),
        fill: Cesium.Color.fromCssColorString("#FFCAA7").withAlpha(0.72),
        strokeWidth: 2,
        clampToGround: true,
      },
    );
    if (request !== highlightRequest) return;
    state.highlightSource = dataSource;
    viewer.dataSources.add(dataSource);
  } catch (error) {
    console.warn(error);
  }
}

function renderConflictCard(conflict) {
  const card = document.getElementById("conflict-card");
  card.hidden = false;
  document.getElementById("cc-title").textContent = conflict.name || "";
  document.getElementById("cc-type").textContent = conflict.types || "";
  document.getElementById("cc-impact").textContent = conflict.impact || "";
  const status = document.getElementById("cc-status");
  status.textContent = conflict.status || "";
  const tone = String(conflict.status || "").toLowerCase().replace(/\s+/g, "-");
  status.className = `cc-status cc-${tone}`;
  document.getElementById("cc-desc").textContent = conflict.description || "";
  const more = document.getElementById("cc-more");
  more.href = conflict.url || "https://www.cfr.org/global-conflict-tracker";
  const photo = document.getElementById("cc-photo");
  const src = String(conflict.image || "");
  if (src.startsWith("https://")) {
    photo.alt = conflict.imageAlt || conflict.name || "";
    photo.hidden = false;
    photo.src = src;
  } else {
    photo.hidden = true;
    photo.removeAttribute("src");
    photo.alt = "";
  }
  const host = document.getElementById("cesium");
  if (host) host.dataset.conflictOpen = conflict.slug || "";
}

function openConflict(conflict, options = {}) {
  if (!conflict) return;
  hideSimulatorPanels();
  // Selecting the pin fires this again. Returning keeps that from looping.
  if (state.openKind === "conflict" && state.openId === conflict.id) return;
  hideOutageCard();
  hideHungerCard();
  closeAircraft();
  const listen = document.getElementById("sdr-listen");
  if (listen) listen.hidden = true;
  const selected = document.getElementById("selected");
  if (selected) selected.hidden = true;
  state.openKind = "conflict";
  state.openId = conflict.id;
  if (state.layers.conflicts === false) setLayer("conflicts", true);
  setFeedMode("conflicts");
  renderConflictCard(conflict);
  placeConflictMarkers();
  highlightCountries(conflict.countries || []);
  renderConflictList();
  const entity = findPin("conflict", conflict.id);
  if (entity && state.viewer && state.viewer.selectedEntity !== entity) {
    state.viewer.selectedEntity = entity;
  }
  if (options.fly && state.viewer && Number.isFinite(Number(conflict.lat)) && Number.isFinite(Number(conflict.lon))) {
    state.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(Number(conflict.lon), Number(conflict.lat), 2200000),
      duration: 0.9,
    });
  }
}

function closeConflict() {
  const card = document.getElementById("conflict-card");
  if (card) card.hidden = true;
  const host = document.getElementById("cesium");
  if (host) host.dataset.conflictOpen = "";
  const wasOpen = state.openKind === "conflict";
  if (wasOpen) {
    state.openKind = "";
    state.openId = "";
  }
  highlightCountries([]);
  if (wasOpen) placeConflictMarkers();
  renderConflictList();
}

function findPin(kind, id) {
  const source = sourceFor(kind === "conflict" ? "conflicts" : kind);
  if (!source) return null;
  for (const entity of source.entities.values) {
    if (entity._pin && entity._pin.kind === kind && entity._pin.id === id) return entity;
  }
  return null;
}

function openPin(pin, options = {}) {
  if (!pin || !pin.url) return;
  hideSimulatorPanels();
  if (pin.kind === "conflict") {
    openConflict(pin, options);
    return;
  }
  if (state.openKind === "conflict") closeConflict();
  state.openKind = pin.kind;
  state.openId = pin.id;
  const layer = pin.kind === "conflict" ? "conflicts" : pin.kind;
  if (state.layers[layer] === false) setLayer(layer, true);
  document.getElementById("sdr-title").textContent = pin.name;
  document.getElementById("sdr-meta").textContent = pin.meta || "";
  const frame = document.getElementById("sdr-frame");
  frame.title = pin.name;
  showListenFrame(pin.url);
  document.getElementById("sdr-listen").hidden = false;
  renderConflictList();
  renderStreamList();
  const entity = findPin(pin.kind, pin.id);
  if (entity && state.viewer && state.viewer.selectedEntity !== entity) {
    state.viewer.selectedEntity = entity;
  }
  if (options.fly && state.viewer && Number.isFinite(Number(pin.lat)) && Number.isFinite(Number(pin.lon))) {
    const height = pin.kind === "sdr" ? 280000 : 800000;
    state.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(pin.lon, pin.lat, height),
      duration: 0.9,
    });
  }
}

function listenInFrame(url) {
  // These receivers are http and bind the stream to the browser's own address.
  // A secure page is not allowed to draw that inside the map.
  return location.protocol !== "https:" || /^https:\/\//i.test(url || "");
}

function showListenFrame(url) {
  const frame = document.getElementById("sdr-frame");
  const direct = document.getElementById("sdr-direct");
  const pop = document.getElementById("sdr-pop");
  const go = document.getElementById("sdr-listen-now");
  const framed = listenInFrame(url);
  if (pop) {
    pop.href = url || "#";
    pop.textContent = framed ? "OPEN IN WINDOW" : "LISTEN";
  }
  if (go) go.href = url || "#";
  if (direct) direct.hidden = framed;
  if (!frame) return;
  frame.hidden = !framed;
  if (!framed) {
    frame.src = "about:blank";
    frame.dataset.url = "";
    return;
  }
  if (frame.dataset.url !== url) {
    frame.dataset.url = url;
    frame.src = url;
  }
}

function closePin() {
  hideHungerCard();
  const frame = document.getElementById("sdr-frame");
  frame.src = "about:blank";
  frame.dataset.url = "";
  frame.hidden = false;
  const direct = document.getElementById("sdr-direct");
  if (direct) direct.hidden = true;
  const pop = document.getElementById("sdr-pop");
  if (pop) pop.textContent = "OPEN IN WINDOW";
  state.openKind = "";
  state.openId = "";
  document.getElementById("sdr-listen").hidden = true;
  renderConflictList();
  renderStreamList();
}

async function loadStreams() {
  const response = await fetch("/api/streams");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Stream overlay failed");
  state.streamPoints = Array.isArray(body.points) ? body.points : [];
  setCount("stream", state.streamPoints.length);
  placeStreamPins(state.streamPoints);
  renderStreamList();
}

function placeStreamPins(points) {
  if (!state.viewer || !state.streamSource) return;
  state.streamSource.entities.removeAll();
  state.streamSource.show = Boolean(state.layers.stream);
  const groups = new Map();
  for (const site of points) {
    if (site.lat == null || site.lon == null) continue;
    const key = `${Number(site.lat).toFixed(2)}|${Number(site.lon).toFixed(2)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(site);
  }
  for (const group of groups.values()) {
    group.forEach((site, index) => {
    const angle = (index / Math.max(group.length, 1)) * Math.PI * 2;
    const radius = group.length === 1 ? 0 : 0.035 * Math.sqrt(index + 1);
    const lat = Number(site.lat) + Math.sin(angle) * radius;
    const lon = Number(site.lon) + (Math.cos(angle) * radius) / Math.max(0.2, Math.cos(Number(site.lat) * Math.PI / 180));
    const entity = state.streamSource.entities.add({
      name: site.name,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
      point: markerPoint(site.online === false ? "#c084fc59" : "#c084fc"),
    });
    entity._stream = site;
    });
  }
}

function renderStreamList() {
  const list = document.getElementById("stream-list");
  if (!list) return;
  const query = (document.getElementById("stream-filter").value || "").trim().toLowerCase();
  const sites = state.streamPoints
    .filter((site) => {
      if (!query) return true;
      const hay = `${site.name} ${site.county || ""} ${site.city || ""} ${site.state || ""} ${site.source || ""} ${site.description || ""}`.toLowerCase();
      return hay.includes(query);
    })
    .slice()
    .sort((a, b) => (b.listeners || 0) - (a.listeners || 0) || a.name.localeCompare(b.name))
    .slice(0, 500);
  list.innerHTML = "";
  for (const site of sites) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "stream-row";
    if (site.id === state.streamOpenId) row.classList.add("on");
    const where = [site.city, site.county, site.state, site.source].filter((part, index, all) => part && all.indexOf(part) === index).join(" · ");
    row.innerHTML = `<div class="name">${esc(site.name)}</div><div class="host">${esc(where)}${site.listeners ? " · " + site.listeners + " listening" : ""}</div>`;
    row.addEventListener("click", () => openStream(site, { fly: true }));
    list.append(row);
  }
  if (state.feedMode === "stream") {
    document.getElementById("feed-title").textContent = `SCANNERS ${state.streamPoints.length}`;
  }
}

function findStreamEntity(id) {
  if (!state.streamSource) return null;
  for (const entity of state.streamSource.entities.values) {
    if (entity._stream && entity._stream.id === id) return entity;
  }
  return null;
}

function streamHtml(site) {
  const where = [site.city, site.county, site.state, site.source].filter((part, index, all) => part && all.indexOf(part) === index).join(" · ");
  const coords = Number.isFinite(Number(site.lat)) && Number.isFinite(Number(site.lon))
    ? `${Number(site.lat).toFixed(4)}, ${Number(site.lon).toFixed(4)}`
    : "";
  return `OpenMHz${where ? " · " + esc(where) : ""}${coords ? "<br>" + coords : ""}`;
}

function openStream(site, options = {}) {
  if (!site || !site.url) return;
  if (state.openKind === "conflict") closeConflict();
  state.streamOpenId = site.id;
  setFeedMode("stream");
  const coords = Number.isFinite(Number(site.lat)) && Number.isFinite(Number(site.lon))
    ? `${Number(site.lat).toFixed(4)}, ${Number(site.lon).toFixed(4)}`
    : "";
  fillSelected(`<b>SCANNER</b> ${esc(site.name)}<br>${streamHtml(site)}`);
  renderStreamList();
  const entity = findStreamEntity(site.id);
  if (entity && state.viewer && state.viewer.selectedEntity !== entity) {
    state.viewer.selectedEntity = entity;
  }
  if (options.fly && state.viewer && coords) {
    state.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(Number(site.lon), Number(site.lat), 180000),
      duration: 0.9,
    });
  }
  const panel = document.getElementById("sdr-listen");
  document.getElementById("sdr-title").textContent = site.name;
  document.getElementById("sdr-meta").textContent = ["OpenMHz", site.city, site.county, site.state].filter((part, index, all) => part && all.indexOf(part) === index).join(" · ");
  const frame = document.getElementById("sdr-frame");
  frame.title = site.name;
  showListenFrame(site.url);
  panel.hidden = false;
}

const ALT_HUE = [[0, 20], [2000, 32.5], [4000, 43], [6000, 54], [8000, 72], [9000, 85], [11000, 140], [40000, 300], [51000, 360]];
const ALT_LIGHT = [[0, 53], [20, 50], [32, 54], [40, 52], [46, 51], [50, 46], [60, 43], [80, 41], [100, 41], [120, 41], [140, 41], [160, 40], [180, 40], [190, 44], [198, 50], [200, 58], [220, 58], [240, 58], [255, 55], [266, 55], [270, 58], [280, 58], [290, 47], [300, 43], [310, 48], [320, 48], [340, 52], [360, 53]];
const aircraftIconCache = new Map();

function lerpStops(stops, value) {
  if (value <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    if (value <= stops[i][0]) {
      const span = stops[i][0] - stops[i - 1][0];
      const t = span ? (value - stops[i - 1][0]) / span : 0;
      return stops[i - 1][1] + t * (stops[i][1] - stops[i - 1][1]);
    }
  }
  return stops[stops.length - 1][1];
}

function altitudeColor(alt) {
  if (alt === "ground") return "hsl(220, 0%, 30%)";
  if (!Number.isFinite(Number(alt))) return "hsl(0, 0%, 75%)";
  const hue = lerpStops(ALT_HUE, Number(alt));
  const light = lerpStops(ALT_LIGHT, hue);
  return `hsl(${hue.toFixed(1)}, 88%, ${light.toFixed(1)}%)`;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Missing ${url}`));
    image.src = url;
  });
}

async function loadAdsbIcons() {
  if (state.adsbIcons) return state.adsbIcons;
  const [meta, image] = await Promise.all([
    fetch("/icons/adsb-shapes.json").then((response) => response.json()),
    loadImage("/icons/adsb-sprites.png"),
  ]);
  state.adsbIcons = { meta, image };
  return state.adsbIcons;
}

// Shared with the COMMUNITY FEED category so shared-feed aircraft draw the same icon.
window.gsEnsureAircraftIcons = loadAdsbIcons;
window.gsAircraftIconsReady = () => Boolean(state.adsbIcons);
window.gsAircraftIcon = (point) => (state.adsbIcons ? aircraftIcon(point || {}) : null);

function spriteIndex(point) {
  const meta = state.adsbIcons.meta;
  const type = String(point.t || "").toUpperCase();
  if (type && meta.types[type]) return meta.types[type][0];
  const category = String(point.category || "").toUpperCase();
  if (category && meta.categories[category]) return meta.categories[category][0];
  return meta.unknown;
}

function aircraftIcon(point) {
  const index = spriteIndex(point);
  const cached = aircraftIconCache.get(index);
  if (cached) return cached;
  const { image, meta } = state.adsbIcons;
  const column = index % meta.cols;
  const row = Math.floor(index / meta.cols);
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(image, column * meta.cell, row * meta.cell, meta.cell, meta.cell, 1, 1, size - 2, size - 2);
  const frame = ctx.getImageData(0, 0, size, size);
  const px = frame.data;
  for (let i = 0; i < px.length; i += 4) {
    // Cells are a white shape and a black edge on a clear background.
    // A unique colored PNG per aircraft overflows the map texture and
    // draws a black square. Keep one white shape per sprite and tint it.
    const alpha = px[i + 3];
    const lum = px[i];
    if (alpha < 16 || lum < 48) {
      px[i] = 0;
      px[i + 1] = 0;
      px[i + 2] = 0;
      px[i + 3] = 0;
      continue;
    }
    px[i] = 255;
    px[i + 1] = 255;
    px[i + 2] = 255;
    px[i + 3] = alpha;
  }
  ctx.putImageData(frame, 0, 0);
  const url = canvas.toDataURL("image/png");
  aircraftIconCache.set(index, url);
  return url;
}

const LIVE_STYLE = {
  jamming: { color: "#ff7a3a", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "JAMMED GPS SIGNALS" },
  aircraft: { color: "#7ec8ff", outline: "#082033", size: () => 5, kind: "ADS-B" },
  airemerg: { color: "#ff5c5c", outline: "#3a0810", size: () => 11, kind: "ADS-B EMERG" },
  ships: { color: "#3dffd0", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "MARITIME" },
  mesh: { color: "#8fe04a", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "MESH NODES" },
  disease: { color: "#ff4d6a", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "DISEASE OUTBREAK" },
  animal: { color: "#e2b340", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "ANIMAL DISEASE OUTBREAK" },
  amfm: { color: "#7aa2ff", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "AM FM TOWERS" },
  effects: { color: "#ff8f1f", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "NUKE SIMULATOR" },
  quakes: { color: "#f08a24", outline: MARKER_OUTLINE, size: () => MARKER_SIZE, kind: "EARTHQUAKES" },
  sats: { color: "#7fe0ff", outline: MARKER_OUTLINE, size: () => 6, kind: "SATELLITES" },
};

function aircraftOnGround(point) {
  return point.alt === "ground" || Number(point.alt) <= 0;
}

function aircraftMatches(point) {
  const filter = state.airFilter || "all";
  if (filter === "all") return true;
  if (filter === "mil") return Boolean(point.mil);
  const category = String(point.category || "").toUpperCase();
  if (filter === "airliner") return category === "A3" || category === "A5";
  if (filter === "heli") return category === "A7";
  if (filter === "ground") return aircraftOnGround(point);
  return true;
}

function aircraftFlag(reg) {
  const raw = String(reg || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!raw) return "";
  const mark = (cc) => String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
  if (raw.startsWith("BH") || raw.startsWith("BK") || raw.startsWith("BL")) return mark("HK");
  if (raw.startsWith("BM")) return mark("MO");
  if (/^B\d/.test(raw)) return mark("TW");
  if (raw.startsWith("B")) return mark("CN");
  const pairs = [
    ["A9C", "BH"], ["A4O", "OM"], ["A6", "AE"], ["A7", "QA"],
    ["VH", "AU"], ["ZK", "NZ"], ["ZL", "NZ"], ["9V", "SG"], ["9M", "MY"], ["9K", "KW"],
    ["HS", "TH"], ["HL", "KR"], ["JA", "JP"], ["PK", "ID"], ["RP", "PH"], ["VT", "IN"],
    ["XA", "MX"], ["XB", "MX"], ["XC", "MX"], ["LV", "AR"], ["HK", "CO"], ["OB", "PE"],
    ["YV", "VE"], ["PP", "BR"], ["PR", "BR"], ["PT", "BR"], ["PU", "BR"],
    ["CC", "CL"], ["CN", "MA"], ["CS", "PT"], ["CU", "CU"], ["CX", "UY"], ["C6", "BS"],
    ["EI", "IE"], ["EJ", "IE"], ["PH", "NL"], ["OO", "BE"], ["OE", "AT"], ["OH", "FI"],
    ["OY", "DK"], ["LN", "NO"], ["SE", "SE"], ["HB", "CH"], ["EC", "ES"], ["TC", "TR"],
    ["SP", "PL"], ["OK", "CZ"], ["HA", "HU"], ["YR", "RO"], ["UR", "UA"], ["LZ", "BG"],
    ["SX", "GR"], ["TF", "IS"], ["LX", "LU"], ["SU", "EG"], ["ET", "ET"], ["5Y", "KE"],
    ["5N", "NG"], ["4X", "IL"], ["HZ", "SA"], ["JY", "JO"], ["ZS", "ZA"], ["RA", "RU"],
    ["D", "DE"], ["F", "FR"], ["G", "GB"], ["I", "IT"], ["N", "US"], ["C", "CA"],
  ];
  for (const pair of pairs) {
    if (raw.startsWith(pair[0])) return mark(pair[1]);
  }
  return "";
}

function aircraftListPoints() {
  const rows = [];
  for (const point of state.live.aircraft.points || []) {
    if (!point || point.lat == null || point.lon == null) continue;
    if (!aircraftMatches(point)) continue;
    rows.push(point);
  }
  rows.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")) || String(a.hex || "").localeCompare(String(b.hex || "")));
  return rows;
}

function aircraftCell(value) {
  const text = value == null ? "" : String(value);
  return text;
}

function renderAircraftList() {
  const list = document.getElementById("aircraft-list");
  if (!list) return;
  const query = (document.getElementById("aircraft-filter")?.value || "").trim().toLowerCase();
  const points = aircraftListPoints().filter((point) => {
    if (!query) return true;
    const hay = `${point.name || ""} ${point.r || ""} ${point.hex || ""} ${point.t || ""}`.toLowerCase();
    return hay.includes(query);
  });
  list.replaceChildren();
  if (!points.length) {
    const empty = document.createElement("p");
    empty.className = "layer-credit";
    empty.textContent = (state.aircraftFeed || []).length
      ? "No aircraft match that filter."
      : "Waiting for the aircraft feed.";
    list.append(empty);
  } else {
    const table = document.createElement("table");
    table.className = "air-table";
    const head = document.createElement("thead");
    const headRow = document.createElement("tr");
    for (const label of ["Hex ID", "Callsign", "Type", "Alt (ft)", "Spd (kt)", "Wind D.", "Wind (kt)"]) {
      const cell = document.createElement("th");
      cell.textContent = label;
      headRow.append(cell);
    }
    head.append(headRow);
    table.append(head);
    const body = document.createElement("tbody");
    for (const point of points) {
      const row = document.createElement("tr");
      row.tabIndex = 0;
      const call = String(point.name || "").trim();
      const flag = aircraftFlag(point.r);
      const alt = point.alt === "ground" ? "0" : aircraftCell(aircraftNumber(point.alt, 0, "")).replace(/[^\d.-]/g, "");
      const spd = aircraftCell(aircraftNumber(point.gs, 0, "")).replace(/[^\d.-]/g, "");
      const windDir = point.wd == null || point.wd === "" || !Number.isFinite(Number(point.wd)) ? "" : `${Math.round(Number(point.wd))}°`;
      const windKt = point.ws == null || point.ws === "" || !Number.isFinite(Number(point.ws)) ? "" : String(Math.round(Number(point.ws)));
      const values = [
        String(point.hex || "").toUpperCase(),
        flag ? `${flag} ${call}` : call,
        String(point.t || ""),
        alt,
        spd,
        windDir,
        windKt,
      ];
      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      const open = () => openAircraftFromList(point);
      row.addEventListener("click", open);
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
      body.append(row);
    }
    table.append(body);
    list.append(table);
  }
  if (state.feedMode === "aircraft") {
    const title = document.getElementById("feed-title");
    if (title) title.textContent = `LIVE AIRCRAFT ${aircraftListPoints().length}`;
  }
}

function openAircraftFromList(point) {
  if (!point) return;
  openAircraft(Object.assign({ layer: "aircraft" }, point));
  if (!state.viewer) return;
  const lat = Number(point.lat);
  const lon = Number(point.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const h = Math.max(80000, Math.min(state.viewer.camera.positionCartographic.height, 400000));
  state.viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, h), duration: 0.9 });
}

function aircraftVisibleCount(points) {
  let count = 0;
  for (const point of points || []) {
    if (point.lat == null || point.lon == null) continue;
    if (aircraftMatches(point)) count += 1;
  }
  return count;
}

function setAirFilter(filter, turnOn) {
  state.airFilter = filter || "all";
  for (const button of document.querySelectorAll("[data-air-filter]")) {
    const on = button.dataset.airFilter === state.airFilter;
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
  if (turnOn && !state.layers.aircraft) setLayer("aircraft", true);
  if (state.airFilter === "mil") {
    const mil = state.militaryPoints || (state.aircraftFeed || []).filter((point) => point.mil);
    publishAircraft(mil);
    refreshMilitary().catch((error) => statusLive(error.message || String(error)));
  } else {
    publishAircraft(state.aircraftFeed || []);
  }
  syncAirFiltersToggle();
  if (!state.running) statusLive();
}

function publishAircraft(points) {
  state.live.aircraft.points = points || [];
  const total = state.live.aircraft.points.length;
  setCount("aircraft", state.airFilter === "all" ? total : aircraftVisibleCount(state.live.aircraft.points));
  placeLiveLayer("aircraft", state.live.aircraft.points);
  if (state.feedMode === "aircraft") renderAircraftList();
}

const SHIP_TILES = "https://ais.openwaters.io/v1/vessels/tiles";
const SHIP_DRAW_CAP = 3200;
let shipLoadToken = 0;
let shipMoveTimer = 0;

function shipSpeed(point) {
  const speed = Number(point.sog);
  return Number.isFinite(speed) ? speed : 0;
}

function shipTypeBucket(point) {
  const code = Number(point.type);
  if (!Number.isFinite(code)) return "other";
  if (code >= 70 && code <= 79) return "cargo";
  if (code >= 80 && code <= 89) return "tanker";
  if (code >= 60 && code <= 69) return "passenger";
  if (code === 30) return "fishing";
  return "other";
}

function shipTypeLabel(point) {
  const names = {
    cargo: "Cargo",
    tanker: "Tanker",
    passenger: "Passenger",
    fishing: "Fishing",
    other: "Vessel",
  };
  return names[shipTypeBucket(point)] || "Vessel";
}

function shipMatches(point) {
  const filter = state.shipFilter || "underway";
  const speed = shipSpeed(point);
  if (filter === "all") return true;
  if (filter === "stopped") return speed < 1;
  if (filter === "underway") return speed >= 1;
  if (filter === "fast") return speed >= 15;
  if (filter === "cargo" || filter === "tanker" || filter === "passenger" || filter === "fishing") {
    return shipTypeBucket(point) === filter;
  }
  return true;
}

function shipDrawList(points) {
  const matched = [];
  for (const point of points || []) {
    if (point.lat == null || point.lon == null) continue;
    if (shipMatches(point)) matched.push(point);
  }
  if (matched.length <= SHIP_DRAW_CAP) return { matched: matched.length, draw: matched };
  const step = Math.ceil(matched.length / SHIP_DRAW_CAP);
  const draw = [];
  for (let i = 0; i < matched.length && draw.length < SHIP_DRAW_CAP; i += step) draw.push(matched[i]);
  return { matched: matched.length, draw };
}

function readVarint(buf, index) {
  let shift = 0;
  let value = 0;
  let i = index;
  while (i < buf.length) {
    const byte = buf[i];
    i += 1;
    value += (byte & 0x7f) * (2 ** shift);
    if (byte < 128) return [value, i];
    shift += 7;
    if (shift > 35) break;
  }
  return [value, i];
}

function zigzag(value) {
  return (value & 1) ? -((value + 1) / 2) : value / 2;
}

function parseFields(buf) {
  const fields = [];
  let i = 0;
  while (i < buf.length) {
    let key;
    [key, i] = readVarint(buf, i);
    const field = Math.floor(key / 8);
    const wire = key & 7;
    if (wire === 0) {
      let value;
      [value, i] = readVarint(buf, i);
      fields.push([field, value]);
    } else if (wire === 5) {
      const value = new DataView(buf.buffer, buf.byteOffset + i, 4).getFloat32(0, true);
      i += 4;
      fields.push([field, value]);
    } else if (wire === 1) {
      const value = new DataView(buf.buffer, buf.byteOffset + i, 8).getFloat64(0, true);
      i += 8;
      fields.push([field, value]);
    } else if (wire === 2) {
      let length;
      [length, i] = readVarint(buf, i);
      fields.push([field, buf.subarray(i, i + length)]);
      i += length;
    } else {
      break;
    }
  }
  return fields;
}

function shipValue(raw) {
  for (const [field, value] of parseFields(raw)) {
    if (field === 1) return new TextDecoder().decode(value);
    if (field === 6) return zigzag(value);
    if (field === 2 || field === 3 || field === 4 || field === 5 || field === 7) return value;
  }
  return null;
}

function unpackVarints(value) {
  if (typeof value === "number") return [value];
  const out = [];
  let i = 0;
  while (i < value.length) {
    let number;
    [number, i] = readVarint(value, i);
    out.push(number);
  }
  return out;
}

function tileLonLat(z, x, y, px, py, extent) {
  const n = 2 ** z;
  const lon = ((x + px / extent) / n) * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + py / extent) / n))) * (180 / Math.PI);
  return [lon, lat];
}

function decodeShipTile(buf, tile) {
  const points = [];
  for (const [field, value] of parseFields(buf)) {
    if (field !== 3) continue;
    const layer = parseFields(value);
    let name = "";
    let extent = 4096;
    const keys = [];
    const values = [];
    const features = [];
    for (const [layerField, layerValue] of layer) {
      if (layerField === 1) name = new TextDecoder().decode(layerValue);
      else if (layerField === 3) keys.push(new TextDecoder().decode(layerValue));
      else if (layerField === 4) values.push(shipValue(layerValue));
      else if (layerField === 5 && typeof layerValue === "number") extent = layerValue;
      else if (layerField === 2) features.push(layerValue);
    }
    if (name !== "vessels") continue;
    for (const raw of features) {
      const feature = parseFields(raw);
      let tags = [];
      let geom = [];
      for (const [featureField, featureValue] of feature) {
        if (featureField === 2) tags = unpackVarints(featureValue);
        else if (featureField === 4) geom = unpackVarints(featureValue);
      }
      const props = {};
      for (let i = 0; i + 1 < tags.length; i += 2) {
        const key = keys[tags[i]];
        const prop = values[tags[i + 1]];
        if (key != null) props[key] = prop;
      }
      if (props.kind && props.kind !== "vessel") continue;
      let cursorX = 0;
      let cursorY = 0;
      let px = null;
      let py = null;
      let g = 0;
      while (g < geom.length) {
        const command = geom[g];
        g += 1;
        const op = command & 7;
        const count = command >> 3;
        if (op === 1 || op === 2) {
          for (let n = 0; n < count && g + 1 < geom.length; n += 1) {
            cursorX += zigzag(geom[g]);
            cursorY += zigzag(geom[g + 1]);
            g += 2;
            if (op === 1) {
              px = cursorX;
              py = cursorY;
            }
          }
        } else if (op !== 7) {
          break;
        }
      }
      if (px == null || py == null) continue;
      const [lon, lat] = tileLonLat(tile.z, tile.x, tile.y, px, py, extent);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      if (Math.abs(lat) < 0.001 && Math.abs(lon) < 0.001) continue;
      const mmsi = props.mmsi == null ? "" : String(props.mmsi);
      points.push({
        lat,
        lon,
        name: props.name || mmsi || "VESSEL",
        sog: Number(props.sog) || 0,
        cog: Number.isFinite(Number(props.cog)) ? Number(props.cog) : Number(props.heading) || 0,
        type: Number(props.type),
        source: props.source || "",
        mmsi,
      });
    }
  }
  return points;
}

function shipTilesForView(viewer) {
  const world = [];
  for (let x = 0; x < 4; x += 1) {
    for (let y = 0; y < 4; y += 1) world.push({ z: 2, x, y });
  }
  const rect = viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid);
  if (!rect) return world;
  let west = Cesium.Math.toDegrees(rect.west);
  let east = Cesium.Math.toDegrees(rect.east);
  let south = Math.max(-85, Cesium.Math.toDegrees(rect.south));
  let north = Math.min(85, Cesium.Math.toDegrees(rect.north));
  let lonSpan = east - west;
  if (lonSpan <= 0) lonSpan += 360;
  const latSpan = Math.max(0.2, north - south);
  if (lonSpan > 150 || latSpan > 100) return world;
  let z = 2;
  for (let tryZ = 6; tryZ >= 2; tryZ -= 1) {
    const tileDeg = 360 / (2 ** tryZ);
    const nx = Math.ceil(lonSpan / tileDeg) + 1;
    const ny = Math.ceil(latSpan / tileDeg) + 1;
    if (nx * ny <= 16) {
      z = tryZ;
      break;
    }
  }
  const n = 2 ** z;
  const yFor = (lat) => {
    const rad = lat * Math.PI / 180;
    const merc = Math.log(Math.tan(Math.PI / 4 + rad / 2));
    return Math.max(0, Math.min(n - 1, Math.floor((1 - merc / Math.PI) / 2 * n)));
  };
  const tiles = [];
  const seen = new Set();
  const x0 = Math.floor(((west + 180) / 360) * n);
  const x1 = Math.floor(((west + lonSpan + 180) / 360) * n);
  const y0 = yFor(north);
  const y1 = yFor(south);
  for (let x = x0; x <= x1; x += 1) {
    const wrapped = ((x % n) + n) % n;
    for (let y = y0; y <= y1; y += 1) {
      const key = `${wrapped},${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      tiles.push({ z, x: wrapped, y });
      if (tiles.length >= 16) return tiles;
    }
  }
  return tiles.length ? tiles : world;
}

function mergeShipPoints(groups) {
  const byId = new Map();
  for (const group of groups) {
    for (const point of group) {
      const key = point.mmsi || `${point.lat.toFixed(3)},${point.lon.toFixed(3)}`;
      if (!byId.has(key)) byId.set(key, point);
    }
  }
  return [...byId.values()];
}

function shipCredit(points) {
  const sources = new Set((points || []).map((point) => point.source));
  const parts = ['Positions from <a href="https://openwaters.io/ais/#license" target="_blank" rel="noreferrer">Open Waters AIS</a>'];
  if (sources.has("kystverket") || sources.has("barentswatch")) {
    parts.push("Contains data under the Norwegian licence for Open Government data (NLOD) distributed by the Norwegian Coastal Administration.");
  }
  if (sources.has("barentswatch")) parts.push("Data delivered by BarentsWatch.");
  if (sources.has("digitraffic")) parts.push("Source: Fintraffic / digitraffic.fi, license CC BY 4.0.");
  if (sources.has("aishub")) parts.push("AISHub.");
  if (sources.has("aisstream")) parts.push("aisstream.io.");
  return parts.join(" ");
}

function publishShips(points) {
  state.live.ships.points = points;
  placeLiveLayer("ships", points);
  setCount("ships", shipDrawList(points).draw.length);
  const credit = document.querySelector(".ship-credit");
  if (credit) credit.innerHTML = `<span class="ship-credit-track">${shipCredit(points)}</span>`;
  if (!state.running) statusLive();
}

function scheduleShips() {
  clearTimeout(shipMoveTimer);
  shipMoveTimer = setTimeout(loadShips, 600);
}

async function loadShips() {
  const viewer = state.viewer;
  if (!viewer || !state.layers.ships) return;
  const token = ++shipLoadToken;
  const tiles = shipTilesForView(viewer);
  try {
    const settled = await Promise.allSettled(tiles.map(async (tile) => {
      const response = await fetch(`${SHIP_TILES}/${tile.z}/${tile.x}/${tile.y}`);
      if (!response.ok) throw new Error(String(response.status));
      return decodeShipTile(new Uint8Array(await response.arrayBuffer()), tile);
    }));
    if (token !== shipLoadToken || !state.layers.ships) return;
    const groups = settled.filter((item) => item.status === "fulfilled").map((item) => item.value);
    const community = await communityShips();
    if (token !== shipLoadToken || !state.layers.ships) return;
    if (community.length) groups.push(community);
    if (!groups.length) {
      if (!state.live.ships.points.length) setStatus("MARITIME FEED UNAVAILABLE");
      return;
    }
    publishShips(mergeShipPoints(groups));
  } catch (error) {
    if (token !== shipLoadToken) return;
    if (!state.live.ships.points.length) setStatus("MARITIME FEED UNAVAILABLE");
  }
}

let meshTimer = 0;
let meshToken = 0;

function scheduleMesh() {
  clearTimeout(meshTimer);
  meshTimer = setTimeout(loadMesh, 400);
}

async function loadMesh() {
  if (!state.layers.mesh) return;
  const token = ++meshToken;
  try {
    const response = await fetch("/api/mesh");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Mesh Nodes failed");
    if (token !== meshToken || !state.layers.mesh) return;
    const points = Array.isArray(body.points) ? body.points : [];
    state.live.mesh.points = points;
    placeLiveLayer("mesh", points);
    setCount("mesh", points.length);
  } catch (error) {
    if (token !== meshToken) return;
    setCount("mesh", state.live.mesh.points.length || "—");
  }
}

let diseaseTimer = 0;
let diseaseToken = 0;

function scheduleDisease() {
  clearTimeout(diseaseTimer);
  diseaseTimer = setTimeout(loadDisease, 400);
}

async function loadDisease() {
  if (!state.layers.disease) return;
  const token = ++diseaseToken;
  try {
    const response = await fetch("/api/disease");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Disease Outbreak failed");
    if (token !== diseaseToken || !state.layers.disease) return;
    const points = Array.isArray(body.points) ? body.points : [];
    state.live.disease.points = points;
    placeLiveLayer("disease", points);
    setCount("disease", points.length);
    if (!state.running) statusLive();
  } catch (error) {
    if (token !== diseaseToken) return;
    setCount("disease", state.live.disease.points.length || "—");
    if (!state.running) statusLive(error.message || String(error));
  }
}

let animalTimer = 0;
let animalToken = 0;

function scheduleAnimal() {
  clearTimeout(animalTimer);
  animalTimer = setTimeout(loadAnimal, 400);
}

async function loadAnimal() {
  if (!state.layers.animal) return;
  const token = ++animalToken;
  try {
    const response = await fetch("/api/animal");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Animal Disease Outbreak failed");
    if (token !== animalToken || !state.layers.animal) return;
    const points = Array.isArray(body.points) ? body.points : [];
    state.live.animal.points = points;
    placeLiveLayer("animal", points);
    setCount("animal", points.length);
    if (!state.running) statusLive();
  } catch (error) {
    if (token !== animalToken) return;
    setCount("animal", state.live.animal.points.length || "—");
    if (!state.running) statusLive(error.message || String(error));
  }
}

function shipVisibleCount(points) {
  let count = 0;
  for (const point of points || []) {
    if (point.lat == null || point.lon == null) continue;
    if (shipMatches(point)) count += 1;
  }
  return count;
}

function setShipFilter(filter, turnOn) {
  state.shipFilter = filter || "underway";
  for (const button of document.querySelectorAll("[data-ship-filter]")) {
    const on = button.dataset.shipFilter === state.shipFilter;
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
  if (turnOn && !state.layers.ships) setLayer("ships", true);
  const points = state.live.ships.points || [];
  placeLiveLayer("ships", points);
  setCount("ships", shipDrawList(points).draw.length);
  if (turnOn && !state.running) statusLive();
}

function aircraftStyle(point) {
  if (point.emergency || point.squawk === "7700") {
    return { color: "#ff5c5c", outline: "#3a0810", size: 10, kind: "ADS-B EMERG" };
  }
  if (point.squawk === "7600" || point.squawk === "7500") {
    return { color: "#ffb020", outline: "#3a2808", size: 9, kind: "ADS-B SQK" };
  }
  if (point.mil) {
    return { color: "#d4e06a", outline: "#2a3008", size: 7, kind: "ADS-B MIL" };
  }
  return { color: "#7ec8ff", outline: "#082033", size: 5, kind: "ADS-B" };
}

let militaryToken = 0;

function aircraftDest(lat, lon, trackDeg, distNm) {
  const radiusNm = 3440.065;
  const d = distNm / radiusNm;
  const lat1 = (Number(lat) * Math.PI) / 180;
  const lon1 = (Number(lon) * Math.PI) / 180;
  const brng = ((Number(trackDeg) || 0) * Math.PI) / 180;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng));
  const lon2 = lon1 + Math.atan2(
    Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
    Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
  );
  return {
    lat: (lat2 * 180) / Math.PI,
    lon: (((lon2 * 180) / Math.PI + 540) % 360) - 180,
  };
}

const AIRCRAFT_COAST_MS = 6 * 60 * 1000;

function aircraftCoasted(point, now) {
  const originMs = Number(point.ts) || state.aircraftSnapMs || now;
  const age = Math.max(0, now - originMs);
  const coast = Math.min(age, AIRCRAFT_COAST_MS);
  const gs = Number(point.gs) || 0;
  const ground = aircraftOnGround(point);
  const track = Number(point.track) || 0;
  let altM = Number(point.altM) || 0;
  if (ground || gs < 5 || coast <= 0 || point.lat == null || point.lon == null) {
    return { lat: point.lat, lon: point.lon, altM, track };
  }
  const moved = aircraftDest(point.lat, point.lon, track, gs * (coast / 3600000));
  const rate = Number(point.baro_rate);
  if (Number.isFinite(rate)) {
    altM = Math.max(0, altM + rate * 0.3048 * (coast / 60000));
  }
  return { lat: moved.lat, lon: moved.lon, altM, track };
}

function tickAircraft() {
  if (document.hidden || !state.layers.aircraft) return;
  const source = state.live.aircraft && state.live.aircraft.source;
  if (!source || !window.Cesium) return;
  const now = Date.now();
  const entities = source.entities.values;
  for (let i = 0; i < entities.length; i += 1) {
    const entity = entities[i];
    const item = entity._live;
    if (!item || item.layer !== "aircraft") continue;
    const pos = aircraftCoasted(item, now);
    if (pos.lat == null || pos.lon == null) continue;
    entity.position = Cesium.Cartesian3.fromDegrees(pos.lon, pos.lat, pos.altM || 0);
    if (entity.billboard) entity.billboard.rotation = -Cesium.Math.toRadians(pos.track || 0);
  }
}

function aircraftAgeLabel() {
  if (!state.aircraftSnapMs) return "";
  const min = Math.max(0, Math.round((Date.now() - state.aircraftSnapMs) / 60000));
  if (state.aircraftStale) return min ? `stale, ${min} min ago` : "stale";
  if (min <= 0) return "just now";
  return `${min} min ago`;
}

function applyAircraftSnapshot(body) {
  const points = Array.isArray(body && body.points) ? body.points : [];
  if (body && body.updated) {
    const parsed = Date.parse(body.updated);
    state.aircraftSnapMs = Number.isFinite(parsed) ? parsed : (Number(body.at) || Date.now());
    state.aircraftUpdated = body.updated;
  } else if (body && body.at) {
    state.aircraftSnapMs = Number(body.at) || Date.now();
  } else if (points.length && points[0].ts) {
    state.aircraftSnapMs = Number(points[0].ts);
  }
  state.aircraftStale = Boolean(body && body.stale);
  state.aircraftFeed = points;
  state.militaryPoints = points.filter((point) => point.mil);
  if (state.airFilter === "mil") publishAircraft(state.militaryPoints);
  else publishAircraft(state.aircraftFeed);
  publishEmergencies();
}

function emergencySquawk(point) {
  const code = String((point && point.squawk) || "");
  if (code === "7500" || code === "7600" || code === "7700") return code;
  return "";
}

function emergencyMeaning(code) {
  if (code === "7500") return "unlawful interference";
  if (code === "7600") return "radio failure";
  if (code === "7700") return "general emergency";
  return "";
}

function emergencyPoints() {
  const rows = [];
  for (const point of state.aircraftFeed || []) {
    if (!emergencySquawk(point)) continue;
    if (point.lat == null || point.lon == null) continue;
    rows.push(point);
  }
  rows.sort((a, b) => emergencySquawk(a).localeCompare(emergencySquawk(b)) || String(a.name || "").localeCompare(String(b.name || "")));
  return rows;
}

function emergencyStyle(point) {
  const code = emergencySquawk(point);
  if (code === "7600") return { color: "#ffb020", outline: "#3a2808", size: 11, kind: "ADS-B 7600" };
  if (code === "7500") return { color: "#ff4d6a", outline: "#3a0810", size: 12, kind: "ADS-B 7500" };
  return { color: "#ff5c5c", outline: "#3a0810", size: 11, kind: "ADS-B 7700" };
}

function publishEmergencies() {
  const points = emergencyPoints();
  if (state.live.airemerg) state.live.airemerg.points = points;
  setCount("airemerg", points.length);
  placeLiveLayer("airemerg", state.layers.airemerg ? points : []);
  renderEmergencyList();
}

function renderEmergencyList() {
  const list = document.getElementById("airemerg-list");
  if (!list) return;
  const query = (document.getElementById("airemerg-filter")?.value || "").trim().toLowerCase();
  const points = emergencyPoints().filter((point) => {
    if (!query) return true;
    const code = emergencySquawk(point);
    const hay = `${point.name || ""} ${point.r || ""} ${point.hex || ""} ${point.t || ""} ${code} ${emergencyMeaning(code)}`.toLowerCase();
    return hay.includes(query);
  });
  list.innerHTML = "";
  if (!points.length) {
    const empty = document.createElement("p");
    empty.className = "layer-credit";
    empty.textContent = state.aircraftFeed.length
      ? "No aircraft are squawking 7500, 7600, or 7700."
      : "Waiting for the aircraft feed.";
    list.append(empty);
  }
  for (const point of points) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sdr-row";
    const code = emergencySquawk(point);
    const name = String(point.name || point.hex || "Aircraft").trim();
    row.innerHTML = `<div class="name">${esc(name)}</div><div class="host">${esc(code)} · ${esc(emergencyMeaning(code))}</div>`;
    row.addEventListener("click", () => openEmergency(point, { fly: true }));
    list.append(row);
  }
  if (state.feedMode === "airemerg") {
    const title = document.getElementById("feed-title");
    if (title) title.textContent = `AIRCRAFT EMERGENCIES ${emergencyPoints().length}`;
  }
}

function emergencyHtml(point) {
  const code = emergencySquawk(point);
  const name = String(point.name || point.hex || "Aircraft").trim();
  const facts = [
    aircraftFact("Squawk", code ? `${code} · ${emergencyMeaning(code)}` : ""),
    aircraftFact("Reg.", point.r || ""),
    aircraftFact("Type", point.t || ""),
    aircraftFact("ICAO", point.hex ? String(point.hex).toUpperCase() : ""),
    aircraftFact("Groundspeed", aircraftNumber(point.gs, 0, " kt")),
    aircraftFact("Baro. alt.", point.alt === "ground" ? "ground" : aircraftNumber(point.alt, 0, " ft")),
    aircraftFact("Track", aircraftNumber(point.track, 1, "°")),
  ].join("");
  return `<b>${esc(name)}</b><br>Aircraft emergency<br><dl class="nearby-facts">${facts}</dl><p>Aircraft positions<br>adsb.lol, ODbL 1.0</p>`;
}

function openEmergency(point, options = {}) {
  if (!point) return;
  hideSimulatorPanels();
  closeAircraft();
  if (state.openKind === "conflict") closeConflict();
  hideOutageCard();
  hideHungerCard();
  if (phoneLayout()) setPanel("");
  fillSelected(emergencyHtml(point));
  if (!(options && options.fly) || !state.viewer) return;
  const lat = Number(point.lat);
  const lon = Number(point.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const h = Math.max(80000, Math.min(state.viewer.camera.positionCartographic.height, 400000));
  state.viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, h), duration: 0.9 });
}

async function refreshMilitary() {
  const token = ++militaryToken;
  try {
    await loadAdsbIcons();
  } catch (error) {
    if (!state.adsbIcons) state.adsbIcons = null;
  }
  const response = await fetch("/api/mil");
  const body = await response.json();
  if (token !== militaryToken) return;
  const points = Array.isArray(body.points) ? body.points : [];
  if (points.length) state.militaryPoints = points;
  if (state.airFilter !== "mil") return;
  publishAircraft(state.militaryPoints || (state.aircraftFeed || []).filter((point) => point.mil));
}

async function pollJamming() {
  const data = await fetch("/api/feeds").then((response) => response.json());
  const jam = data.jamming || {};
  state.live.jamming.points = jam.points || [];
  setCount("jamming", jam.count ?? state.live.jamming.points.length);
  placeLiveLayer("jamming", state.live.jamming.points);
}

async function pollAircraft() {
  try {
    await loadAdsbIcons();
  } catch (error) {
    state.adsbIcons = null;
  }
  const data = await fetch("/api/aircraft").then((response) => response.json());
  applyAircraftSnapshot(data);
  statusLive();
}

async function pollLiveFeeds() {
  await pollJamming();
  await pollAircraft();
  statusLive();
}

// 2D and 2.5D: a pin clamped to the ground (heightReference CLAMP_TO_GROUND or
// RELATIVE_TO_GROUND) is placed from the 3D surface, so on the flat map it is drawn far
// from its spot (the visitor's Chicago pin sat in the Atlantic, a Tokyo pin in Africa).
// Off the 3D globe every pin, label and point sits on the map itself (heightReference
// NONE); the original setting comes back on returning to 3D. Flat Earth does the same
// for the disc. Checked twice a second and on every mode change, so pins added later
// are covered too.
const PIN_CLAMP = new Map();
let pinClampAt = 0;
let pinClampMode = null;
let pinClampCount = -1;
function pinUnclamp(o, t) {
  if (!o) return;
  const hr = o.heightReference;
  if (hr === undefined || hr === null) return;
  const val = typeof hr.getValue === "function" ? hr.getValue(t) : hr;
  if (val === undefined || val === Cesium.HeightReference.NONE) return;
  if (!PIN_CLAMP.has(o)) PIN_CLAMP.set(o, hr);
  o.heightReference = Cesium.HeightReference.NONE;
}
function pinUnclampPrimitives(coll, depth) {
  if (!coll || depth > 6) return;
  if (coll instanceof Cesium.BillboardCollection || coll instanceof Cesium.LabelCollection || coll instanceof Cesium.PointPrimitiveCollection) {
    for (let i = 0; i < coll.length; i++) pinUnclamp(coll.get(i));
    return;
  }
  if (coll instanceof Cesium.PrimitiveCollection) for (let i = 0; i < coll.length; i++) pinUnclampPrimitives(coll.get(i), depth + 1);
}
function keepPinsOnMap(scene) {
  const mode = scene.mode;
  if (mode === Cesium.SceneMode.MORPHING) return;
  if (mode === Cesium.SceneMode.SCENE3D) {
    if (PIN_CLAMP.size) {
      PIN_CLAMP.forEach((hr, o) => { try { o.heightReference = hr; } catch (e) { /* destroyed */ } });
      PIN_CLAMP.clear();
    }
    pinClampMode = mode;
    pinClampCount = -1;
    return;
  }
  const v = state.viewer, t = v.clock.currentTime;
  // A pin added since the last pass (location, search, a layer) is fixed on its first frame.
  let count = v.entities.values.length;
  for (let i = 0; i < v.dataSources.length; i++) count += v.dataSources.get(i).entities.values.length;
  const now = performance.now();
  if (mode === pinClampMode && count === pinClampCount && now - pinClampAt < 500) return;
  pinClampMode = mode;
  pinClampAt = now;
  pinClampCount = count;
  const fix = (e) => { pinUnclamp(e.billboard, t); pinUnclamp(e.label, t); pinUnclamp(e.point, t); pinUnclamp(e.model, t); };
  v.entities.values.forEach(fix);
  for (let i = 0; i < v.dataSources.length; i++) v.dataSources.get(i).entities.values.forEach(fix);
  pinUnclampPrimitives(scene.primitives, 0);
}
function keepFlatMapIntact() {
  const viewer = state.viewer;
  if (!viewer || viewer.scene.mode !== Cesium.SceneMode.SCENE2D) return;
  const z = viewer.camera.position.z;
  const frustum = viewer.camera.frustum;
  if (!(z > 1) || !frustum) return;
  // Markers report a bounding sphere as wide as the Earth. On the flat
  // map that splits drawing into horizontal strips. Android draws those
  // strips out of line once you zoom in. One tight depth window keeps
  // the map in a single strip. The ground sits at this camera height,
  // and aircraft are only a few kilometers above it.
  const near = Math.max(1, z - 80000);
  const far = z + 200000;
  if (frustum.near !== near) frustum.near = near;
  if (frustum.far !== far) frustum.far = far;
}

function cullAircraftHorizon() {
  const viewer = state.viewer;
  if (!viewer) return;
  const sources = [
    state.live.jamming.source,
    state.live.aircraft.source,
    state.live.airemerg.source,
    state.live.ships.source,
    state.live.mesh.source,
    state.live.disease.source,
    state.live.animal.source,
    state.live.amfm.source,
    state.live.quakes.source,
    state.live.sats.source,
    state.live.volcanoes.source,
    state.live.disasters.source,
    state.live.nwsalerts.source,
    state.live.hurricanes.source,
    state.live.wildfires.source,
    state.live.rivers.source,
    state.live.coastal.source,
    state.live.tsunami.source,
    state.outageSource,
    state.ukOutSource,
    state.caOutSource,
    state.auOutSource,
    state.hungerSource,
  ];
  // FIREARMS use the same depth-test-off point markers. Without this cull,
  // pins on the far side of the earth show through and look stuck on the
  // screen when the globe is panned or rotated. USA state pins usually
  // looked fine because they sit together on one side of the globe.
  // USA CONCEALED CARRY RECIPROCITY state shapes (each carries its state center).
  if (window.GsaCcw && window.GsaCcw.KEYS) {
    for (const key of window.GsaCcw.KEYS) {
      const ccwSource = window.GsaCcw.sourceFor(key);
      if (ccwSource) sources.push(ccwSource);
    }
  }
  if (window.GsaUsPop && window.GsaUsPop.KEYS) {
    for (const key of window.GsaUsPop.KEYS) {
      const uspopSource = window.GsaUsPop.sourceFor(key);
      if (uspopSource) sources.push(uspopSource);
    }
  }
  if (window.GsaFirearms && window.GsaFirearms.KEYS) {
    for (const key of window.GsaFirearms.KEYS) {
      const firearmsSource = window.GsaFirearms.sourceFor(key);
      if (firearmsSource) sources.push(firearmsSource);
    }
  }
  if (window.GsaInternet && window.GsaInternet.KEYS) {
    for (const key of window.GsaInternet.KEYS) {
      const internetSource = window.GsaInternet.sourceFor(key);
      if (internetSource) sources.push(internetSource);
    }
  }
  // FLIGHT DELAYS airport pins and code labels.
  if (window.GsaDelays && window.GsaDelays.KEYS) {
    for (const key of window.GsaDelays.KEYS) {
      const delaysSource = window.GsaDelays.sourceFor(key);
      if (delaysSource) sources.push(delaysSource);
    }
  }
  if (window.GsaAirportWx && window.GsaAirportWx.KEYS) {
    for (const key of window.GsaAirportWx.KEYS) {
      const airportWxSource = window.GsaAirportWx.sourceFor(key);
      if (airportWxSource) sources.push(airportWxSource);
    }
  }
  // GLOBAL UPCOMING LAUNCHES pads.
  if (window.GsaLaunches && window.GsaLaunches.KEYS) {
    for (const key of window.GsaLaunches.KEYS) {
      const launchesSource = window.GsaLaunches.sourceFor(key);
      if (launchesSource) sources.push(launchesSource);
    }
  }
  // GLOBAL MAJOR DAMS pins.
  if (window.GsaDams && window.GsaDams.KEYS) {
    for (const key of window.GsaDams.KEYS) {
      const damsSource = window.GsaDams.sourceFor(key);
      if (damsSource) sources.push(damsSource);
    }
  }
  // USA AIR QUALITY monitor pins and smoke plumes (plumes carry their center).
  if (window.GsaAirQuality && window.GsaAirQuality.KEYS) {
    for (const key of window.GsaAirQuality.KEYS) {
      const aqSource = window.GsaAirQuality.sourceFor(key);
      if (aqSource) sources.push(aqSource);
    }
  }
  // FAA TFR center pins (and their flat areas, which carry the same center).
  if (window.GsaTfr && window.GsaTfr.KEYS) {
    for (const key of window.GsaTfr.KEYS) {
      const tfrSource = window.GsaTfr.sourceFor(key);
      if (tfrSource) sources.push(tfrSource);
    }
  }
  if (window.GsaMilitias && window.GsaMilitias.KEYS) {
    for (const key of window.GsaMilitias.KEYS) {
      const militiasSource = window.GsaMilitias.sourceFor(key);
      if (militiasSource) sources.push(militiasSource);
    }
  }
  const scene = viewer.scene;
  // Depth-testing these icons at globe distance eats them. Leaving the
  // depth test off draws far-side icons through the earth, so they look
  // stuck on the front when the globe turns. Hide the jammed GPS signals,
  // aircraft, ships, power outages, world hunger, firearms, and militias pins the
  // ellipsoid blocks.
  if (scene.mode !== Cesium.SceneMode.SCENE3D) {
    for (const source of sources) {
      if (!source) continue;
      const entities = source.entities.values;
      for (let i = 0; i < entities.length; i += 1) entities[i].show = !entities[i]._gsHide;
    }
    return;
  }
  const occluder = state.aircraftOccluder
    || (state.aircraftOccluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
  occluder.cameraPosition = scene.camera.positionWC;
  const time = viewer.clock.currentTime;
  for (const source of sources) {
    if (!source || !source.show) continue;
    const entities = source.entities.values;
    for (let i = 0; i < entities.length; i += 1) {
      const entity = entities[i];
      const position = entity.position && entity.position.getValue(time);
      // _gsHide: nearby.js keeps this pin hidden (outside the search circle, or mid-check).
      entity.show = !entity._gsHide && Boolean(position) && occluder.isPointVisible(position);
    }
  }
}

function amfmStations(point) {
  return Array.isArray(point && point.stations) ? point.stations : [];
}

function amfmVisibleCount(points) {
  let count = 0;
  for (const point of points || []) count += amfmStations(point).length;
  return count;
}

function publishAmfm() {
  const points = state.live.amfm.points || [];
  setCount("amfm", amfmVisibleCount(points));
  placeLiveLayer("amfm", points);
}

let amfmLoading = null;

async function loadAmfm() {
  if (state.amfmReady) {
    publishAmfm();
    return;
  }
  if (amfmLoading) return amfmLoading;
  amfmLoading = (async () => {
    const response = await fetch("/api/amfm");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "AM FM towers failed");
    const places = Array.isArray(body.places) ? body.places : [];
    state.live.amfm.points = places
      .filter((place) => place.lat != null && place.lon != null)
      .map((place) => ({
        name: place.city || place.name || "",
        country: place.country || "",
        lat: Number(place.lat),
        lon: Number(place.lon),
        stations: Array.isArray(place.stations) ? place.stations : [],
      }));
    const hd = await communityHd();
    if (hd.length) state.live.amfm.points = mergeAmfmCommunity(state.live.amfm.points, hd);
    state.amfmReady = true;
    publishAmfm();
    statusLive();
  })();
  try {
    await amfmLoading;
  } finally {
    amfmLoading = null;
  }
}

// A live layer refresh (ships reload when the camera settles, also after the
// resize that full screen sends) removes every pin and draws it again. If the open
// card's pin is one of them, keep the selection on the new copy so the card stays open.
function livePinKey(live) {
  if (!live) return "";
  const id = live.mmsi || live.hex || live.id || live.name || "";
  return id ? `${live.layer}|${id}` : "";
}

function placeLiveLayer(key, points) {
  const layer = state.live[key];
  if (!layer?.source) return;
  const viewer = state.viewer;
  const selected = viewer && viewer.selectedEntity;
  const keepKey = selected && selected._live && selected._live.layer === key && layer.source.entities.contains(selected)
    ? livePinKey(selected._live) : "";
  if (!keepKey) {
    placeLiveLayerBody(key, points);
    return;
  }
  pinOpenLock += 1;
  try {
    placeLiveLayerBody(key, points);
    let again = null;
    for (const entity of layer.source.entities.values) {
      if (entity._live && livePinKey(entity._live) === keepKey) { again = entity; break; }
    }
    if (again) {
      if (viewer.selectedEntity !== again) viewer.selectedEntity = again;
    }
  } finally {
    pinOpenLock -= 1;
  }
  if (!viewer.selectedEntity) {
    // The pin is gone from the refreshed list: close its card as before.
    closeMapPopups();
  }
}

function placeLiveLayerBody(key, points) {
  const layer = state.live[key];
  if (!layer?.source) return;
  layer.source.entities.removeAll();
  layer.source.show = Boolean(state.layers[key]);
  const base = LIVE_STYLE[key];
  const drawPoints = key === "ships" ? shipDrawList(points).draw : points;
  for (const point of drawPoints) {
    if (point.lat == null || point.lon == null) continue;
    if (key === "aircraft" && !aircraftMatches(point)) continue;
    if (key === "ships" && !shipMatches(point)) continue;
    if (key === "amfm" && !amfmStations(point).length) continue;
    let height = key === "aircraft" || key === "airemerg" ? Number(point.altM) || 0 : 0;
    let lon = point.lon;
    let lat = point.lat;
    let track = Number(point.track) || 0;
    if (key === "aircraft" || key === "airemerg") {
      const coasted = aircraftCoasted(point, Date.now());
      lon = coasted.lon;
      lat = coasted.lat;
      height = coasted.altM || 0;
      track = coasted.track || 0;
    }
    const entityOptions = {
      name: point.name,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, height),
    };
    let kind = base.kind;
    if (key === "aircraft" && state.adsbIcons) {
      entityOptions.billboard = {
        image: aircraftIcon(point),
        color: Cesium.Color.fromCssColorString(point.community ? COMMUNITY_COLOR : altitudeColor(point.alt)),
        rotation: -Cesium.Math.toRadians(track),
        width: PIN_SIZE,
        height: PIN_SIZE,
        sizeInMeters: false,
        scale: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        alignedAxis: Cesium.Cartesian3.ZERO,
        verticalOrigin: Cesium.VerticalOrigin.CENTER,
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
      };
      kind = "ADS-B";
    } else {
      const style = key === "airemerg" ? emergencyStyle(point) : key === "aircraft" ? aircraftStyle(point) : {
        color: base.color,
        outline: base.outline,
        size: MARKER_SIZE,
        kind: base.kind,
      };
      kind = style.kind;
      entityOptions.point = key === "aircraft" || key === "airemerg"
        ? {
          pixelSize: style.size,
          color: Cesium.Color.fromCssColorString(style.color),
          outlineColor: Cesium.Color.fromCssColorString(style.outline),
          outlineWidth: 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        }
        : key === "quakes"
          ? markerPoint(point.color || style.color, point.size || MARKER_SIZE)
          : markerPoint(point.community ? COMMUNITY_COLOR : style.color);
      if (point.community && key === "aircraft") entityOptions.point.color = Cesium.Color.fromCssColorString(COMMUNITY_COLOR);
    }
    if (point.community) kind = "COMMUNITY SDR";
    const entity = layer.source.entities.add(entityOptions);
    entity._live = { ...point, kind, layer: key };
  }
  if (key === "aircraft") hideFilteredAircraft(points);
  if (key === "ships") hideFilteredShips();
}

function hideFilteredShips() {
  const selected = state.viewer && state.viewer.selectedEntity;
  if (!selected || !selected._live || selected._live.layer !== "ships") return;
  if (shipMatches(selected._live)) return;
  state.viewer.selectedEntity = undefined;
  const box = document.getElementById("selected");
  if (box) box.hidden = true;
}

function hideFilteredAircraft(points) {
  const card = document.getElementById("aircraft-card");
  if (!card || card.hidden) return;
  const hex = (document.getElementById("ac-hex").textContent || "").trim().toLowerCase();
  if (!hex) return;
  const open = (points || []).find((point) => String(point.hex || "").toLowerCase() === hex);
  if (open && !aircraftMatches(open)) {
    if (state.viewer && state.viewer.selectedEntity && state.viewer.selectedEntity._live && state.viewer.selectedEntity._live.layer === "aircraft") {
      state.viewer.selectedEntity = undefined;
    }
    closeAircraft();
  }
}

let aircraftRequest = 0;

function closeAircraft() {
  aircraftRequest += 1;
  clearAircraftPath();
  const card = document.getElementById("aircraft-card");
  if (card) card.hidden = true;
}

// AIRCRAFT PATH ON CLICK: one ground line for the plane whose card is open,
// drawn from the recent trace (about the last 30 minutes) that
// /api/aircraft/{hex} returns as "path". Not a pin: a click on it does nothing.
let aircraftPathEntity = null;

function clearAircraftPath() {
  const viewer = state.viewer;
  if (aircraftPathEntity && viewer) viewer.entities.remove(aircraftPathEntity);
  aircraftPathEntity = null;
}

function drawAircraftPath(path) {
  clearAircraftPath();
  const viewer = state.viewer;
  if (!viewer || !Array.isArray(path)) return;
  const positions = [];
  for (const point of path) {
    if (!point || typeof point !== "object") continue;
    const lat = point.lat;
    const lon = point.lon;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    positions.push(Cesium.Cartesian3.fromDegrees(lon, lat, 0));
  }
  if (positions.length < 2) return;
  const entity = viewer.entities.add({
    polyline: {
      positions,
      width: 3,
      material: Cesium.Color.fromCssColorString("#9fd4e2").withAlpha(0.92),
      arcType: Cesium.ArcType.GEODESIC,
      clampToGround: true,
    },
  });
  entity._aircraftPath = true;
  aircraftPathEntity = entity;
}

function aircraftPathHit(position) {
  if (!aircraftPathEntity) return false;
  for (const hit of drillHits(position)) {
    if (pickHitId(hit) === aircraftPathEntity) return true;
  }
  return false;
}

function drillHits(position, limit = 8, width = 11, height = 11) {
  const viewer = state.viewer;
  if (!viewer || !position) return [];
  try {
    return viewer.scene.drillPick(position, limit, width, height) || [];
  } catch (error) {
    return [];
  }
}

function pickHitId(hit) {
  return hit && (hit.id ?? (hit.primitive && hit.primitive.id));
}

// Prefer a layer pin over the globe when several objects sit under the tap.
function pickedMapPin(position) {
  const viewer = state.viewer;
  if (!viewer) return null;
  for (const hit of drillHits(position)) {
    const id = pickHitId(hit);
    if (id instanceof Cesium.Entity && isMapPin(id)) return id;
  }
  return null;
}

let pinOpenLock = 0;

function openPickedEntity(entity) {
  pinOpenLock += 1;
  try {
    openPickedEntityBody(entity);
  } finally {
    pinOpenLock -= 1;
  }
}

function openPickedEntityBody(entity) {
  if (entity._outage) {
    openOutage(entity._outage, { fly: false });
    return;
  }
  if (entity._hunger) {
    openHunger(entity._hunger, { fly: false });
    return;
  }
  if (entity._pin) {
    openPin(entity._pin);
    return;
  }
  if (entity._stream) {
    openStream(entity._stream, { fly: false });
    return;
  }
  if (entity._live) {
    showLive(entity._live);
    return;
  }
  if (entity._resultIndex == null) return;
  const result = state.results[entity._resultIndex];
  if (result) showSelected(result);
}

function isMapPin(entity) {
  const viewer = state.viewer;
  if (!entity || !viewer) return false;
  if (entity._gsaOrigin || entity.id === "gsa-visitor-origin" || entity._satTrack || entity._aircraftPath) return false;
  if (entity._outage || entity._hunger || entity._pin || entity._stream || entity._live || entity._resultIndex != null) return true;
  const sources = viewer.dataSources;
  for (let i = 0; i < sources.length; i += 1) {
    if (sources.get(i).entities.contains(entity)) return true;
  }
  return viewer.entities.contains(entity);
}

// Pin cards use [data-map-popup]. A later layer closes on empty ground the same way
// when its card has that attribute, or when it reuses one of the close functions below.
// Closing a satellite's card (the x or Escape) only hides the card. The satellite stays
// selected and its ground path stays drawn until empty ground, another object, or
// turning the layer off clears the selection.
function keepSelectedSatellite() {
  const viewer = state.viewer;
  const selected = viewer && viewer.selectedEntity;
  const box = document.getElementById("selected");
  if (!selected || !selected._live || selected._live.layer !== "sats") return false;
  if (!state.layers.sats) return false;
  if (!box || box.hidden) return false;
  // Hide the card without rebuilding the ground path: a rebuilt clamped line can
  // stay unpainted until the camera moves.
  keepSatTrackOnClose = true;
  try {
    closeMapPopups();
  } finally {
    keepSatTrackOnClose = false;
  }
  if (!satTrackEntities.length) showSatTrack(selected._live);
  if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
  return true;
}

function closeMapPopups() {
  const open = Array.from(document.querySelectorAll("[data-map-popup]")).some((popup) => !popup.hidden);
  if (!open && !state.selected && !state.openKind && !state.streamOpenId) {
    const sel = state.viewer && state.viewer.selectedEntity;
    if (!(sel && sel._live && sel._live.layer === "sats")) clearSatTrack();
    return;
  }
  state.streamOpenId = "";
  closeAircraft();
  closeConflict();
  hideOutageCard();
  hideHungerCard();
  closePin();
  state.selected = null;
  const box = document.getElementById("selected");
  if (box) box.hidden = true;
  usPopAnchor = null;
  pendingUsPopClick = null;
  clearUsPopAnchorStyle();
  for (const popup of document.querySelectorAll("[data-map-popup]")) popup.hidden = true;
  // The card may already be closed while its satellite is still selected (phone):
  // keep that path until the satellite is deselected.
  const stillSelected = state.viewer && state.viewer.selectedEntity;
  const satKept = Boolean(stillSelected && stillSelected._live && stillSelected._live.layer === "sats" && state.layers.sats);
  if (!keepSatTrackOnClose && !satKept) clearSatTrack();
}
let keepSatTrackOnClose = false;

// COMMUNITY LIVE SDR FEED (GS-58). Points shared from visitors' own radios, merged into
// LIVE AIR TRAFFIC / GLOBAL MESH NODES by the server and GLOBAL MARITIME TRAFFIC here,
// only when the regular feed does not already have that aircraft, vessel or node.
const COMMUNITY_COLOR = "#c084fc";
const COMMUNITY_KINDS = { adsb: "ADS-B 1090", uat: "UAT 978", ais: "AIS VESSEL", mesh: "MESH NODE", aprs: "APRS STATION", sonde: "WEATHER BALLOON", acars: "ACARS / VDL2", hd: "HD RADIO TOWER" };
function communityHtml(item) {
  const age = Number(item.ageSec);
  const onAir = item.layer === "aircraft" || item.k === "adsb" || item.k === "uat";
  const onShip = item.layer === "ships" || item.k === "ais";
  const onMesh = item.layer === "mesh" || item.k === "mesh";
  const facts = [
    aircraftFact("Heard", Number.isFinite(age) ? (age < 60 ? `${Math.round(age)} s ago` : `${Math.round(age / 60)} min ago`) : ""),
    aircraftFact("Signal", COMMUNITY_KINDS[item.k] || ""),
    aircraftFact("ICAO", onAir && item.hex ? String(item.hex).toUpperCase() : ""),
    aircraftFact("Altitude", onAir ? (aircraftOnGround(item) ? "on the ground" : aircraftNumber(item.alt, 0, " ft")) : ""),
    aircraftFact("Groundspeed", onAir ? aircraftNumber(item.gs, 0, " kt") : ""),
    aircraftFact("Track", onAir ? aircraftNumber(item.track, 0, "°") : ""),
    aircraftFact("MMSI", onShip ? (item.mmsi || item.id) : ""),
    aircraftFact("Speed", onShip && Number.isFinite(Number(item.sog)) ? `${Number(item.sog).toFixed(1)} kn` : ""),
    aircraftFact("Ship type", onShip ? shipTypeLabel(item) : ""),
    aircraftFact("Node", onMesh ? item.id : ""),
    aircraftFact("Short name", onMesh ? item.short : ""),
    aircraftFact("Protocol", onMesh ? (item.hw || item.proto) : ""),
    aircraftFact("Call", item.k === "aprs" ? item.id : ""),
    aircraftFact("Balloon", item.k === "sonde" ? item.id : ""),
    aircraftFact("Altitude", item.k === "sonde" && Number.isFinite(Number(item.alt)) ? `${Number(item.alt)} ft` : ""),
    aircraftFact("Flight", item.k === "acars" ? (item.call || item.id) : ""),
    aircraftFact("Call sign", item.k === "hd" ? item.id : ""),
    aircraftFact("Receivers", Number(item.reports) > 1 ? `${item.reports} contributors` : ""),
  ].join("");
  const note = item.communityView
    ? "Shared live by a Global Status visitor's own radio. Not verified."
    : "Shared live by a Global Status visitor's own radio. Not verified. Shown because the regular feed does not have it right now.";
  return `<b>COMMUNITY SDR</b> ${esc(item.name || "")}<br>${Number(item.lat).toFixed(2)}, ${Number(item.lon).toFixed(2)}`
    + `<dl class="nearby-facts">${facts}</dl>`
    + `<p class="community-note">${note}</p>`;
}

let communityShipsCache = { at: 0, points: [] };
async function communityShips() {
  if (Date.now() - communityShipsCache.at < 20000) return communityShipsCache.points;
  try {
    const response = await fetch("/api/community/feed?k=ais");
    const body = await response.json();
    const points = (Array.isArray(body.points) ? body.points : []).map((c) => ({
      lat: c.lat, lon: c.lon, name: c.name || `MMSI ${c.id}`, sog: Number(c.sog) || 0,
      cog: Number(c.cog) || 0, type: Number(c.type), source: "contributor", mmsi: String(c.id),
      community: true, k: "ais", ageSec: c.ageSec, reports: c.reports,
    }));
    communityShipsCache = { at: Date.now(), points };
  } catch (error) {
    communityShipsCache.at = Date.now();
  }
  return communityShipsCache.points;
}

function communityMeshKeys(id) {
  const raw = String(id || "").toLowerCase();
  const keys = new Set([raw]);
  const m = raw.match(/^!?([0-9a-f]{8})$/);
  if (m) {
    keys.add("!" + m[1]);
    keys.add(m[1]);
    keys.add(String(parseInt(m[1], 16)));
  } else if (/^\d+$/.test(raw)) {
    keys.add("!" + parseInt(raw, 10).toString(16).padStart(8, "0"));
  }
  return keys;
}

function gsLiveIdentityKeys(layer) {
  const points = (state.live[layer] && state.live[layer].points) || [];
  const keys = new Set();
  for (const p of points) {
    if (layer === "aircraft") {
      const hex = String(p.hex || p.id || "").toLowerCase();
      if (hex) keys.add(hex);
    } else if (layer === "ships") {
      const mmsi = String(p.mmsi || p.id || "");
      if (mmsi) keys.add(mmsi);
    } else if (layer === "mesh") {
      for (const k of communityMeshKeys(p.id)) keys.add(k);
    } else if (layer === "amfm") {
      if (p.id) keys.add(String(p.id).toUpperCase());
      for (const s of amfmStations(p)) {
        if (s.call) keys.add(String(s.call).toUpperCase());
        if (s.name) keys.add(String(s.name).toLowerCase());
      }
    }
  }
  return keys;
}
window.gsLiveIdentityKeys = gsLiveIdentityKeys;

let communityHdCache = { at: 0, points: [] };
async function communityHd() {
  if (Date.now() - communityHdCache.at < 20000) return communityHdCache.points;
  try {
    const response = await fetch("/api/community/feed?k=hd");
    const body = await response.json();
    const points = Array.isArray(body.points) ? body.points : [];
    communityHdCache = { at: Date.now(), points };
  } catch (error) {
    communityHdCache.at = Date.now();
  }
  return communityHdCache.points;
}

function mergeAmfmCommunity(places, contrib) {
  const have = gsLiveIdentityKeys("amfm");
  // Seed from the just-loaded regular list (state may not be set yet).
  for (const place of places || []) {
    if (place.id) have.add(String(place.id).toUpperCase());
    for (const s of amfmStations(place)) {
      if (s.call) have.add(String(s.call).toUpperCase());
      if (s.name) have.add(String(s.name).toLowerCase());
    }
  }
  const out = (places || []).slice();
  for (const c of contrib || []) {
    const call = String(c.id || "").toUpperCase();
    const name = String(c.name || "").toLowerCase();
    let dupe = (call && have.has(call)) || (name && have.has(name));
    if (!dupe && call) {
      const re = new RegExp("\\b" + call.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      for (const place of out) {
        for (const s of amfmStations(place)) {
          if (re.test(String(s.name || ""))) dupe = true;
        }
      }
    }
    if (dupe) continue;
    if (call) have.add(call);
    out.push({
      name: c.name || call || "HD TOWER",
      lat: c.lat, lon: c.lon,
      community: true, source: "contributor", k: "hd", id: call,
      ageSec: c.ageSec, reports: c.reports,
      stations: [{ name: (call + (c.name ? " " + c.name : "") + " HD").trim(), band: "fm", call }],
    });
  }
  return out;
}

function showLive(item) {
  noteUsPopAnchor(item);
  // The ground line belongs to the open satellite. Any other card takes it off.
  if (item && item.layer !== "sats") clearSatTrack();
  if (item.community) {
    fillSelected(liveHtml(item));
    return;
  }
  if (item.layer === "aircraft") {
    openAircraft(item);
    return;
  }
  if (item.layer === "sats" && window.GsaSats && window.GsaSats.cardHtml) {
    fillSelected(window.GsaSats.cardHtml(item, satObserver()));
    showSatTrack(item);
    return;
  }
  if (item.layer === "airemerg") {
    openEmergency(item, { fly: false });
    return;
  }
  // Write into #selected-body so the shared close button and scroll box stay in place
  // for every current and future layer that uses this card.
  fillSelected(liveHtml(item));
  if (item.uspop) placeUsPopCard();
}

// United States population: the shared #selected card, parked beside the click.
// Other layers keep the corner card. A phone still uses the full-screen card.
let usPopAnchor = null;
let pendingUsPopClick = null;

function clearUsPopAnchorStyle() {
  const box = document.getElementById("selected");
  if (!box) return;
  // Runs on every frame (placeUsPopCard). Leave a card the visitor dragged where they put it.
  if (box.classList.contains("gsa-dragged")) return;
  box.style.left = "";
  box.style.top = "";
  box.style.right = "";
  box.style.bottom = "";
}

function usPopAnchorFromClick(position) {
  const viewer = state.viewer;
  if (!viewer || !position) return null;
  let cartesian = null;
  try {
    cartesian = viewer.camera.pickEllipsoid(position, Cesium.Ellipsoid.WGS84);
  } catch (error) {
    cartesian = null;
  }
  if (!cartesian) return null;
  const carto = Cesium.Cartographic.fromCartesian(cartesian);
  return {
    lat: Cesium.Math.toDegrees(carto.latitude),
    lon: Cesium.Math.toDegrees(carto.longitude),
  };
}

function noteUsPopAnchor(item) {
  if (item && item.uspop) {
    if (pendingUsPopClick) {
      usPopAnchor = pendingUsPopClick;
      pendingUsPopClick = null;
    } else if (!usPopAnchor && Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon))) {
      usPopAnchor = { lat: Number(item.lat), lon: Number(item.lon) };
    }
    return;
  }
  pendingUsPopClick = null;
  usPopAnchor = null;
  clearUsPopAnchorStyle();
}

function placeUsPopCard() {
  const box = document.getElementById("selected");
  const viewer = state.viewer;
  const keep = box && !box.hidden && usPopAnchor && box.querySelector("[data-uspop-card]");
  if (!keep || phoneLayout() || !viewer || viewer.isDestroyed()) {
    if (!keep) usPopAnchor = null;
    clearUsPopAnchorStyle();
    return;
  }
  const cartesian = Cesium.Cartesian3.fromDegrees(usPopAnchor.lon, usPopAnchor.lat, 0);
  const pos = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, cartesian);
  const stage = box.offsetParent || document.querySelector(".stage");
  if (!pos || !stage) return;
  const crect = viewer.scene.canvas.getBoundingClientRect();
  const srect = stage.getBoundingClientRect();
  const cx = crect.left - srect.left + pos.x;
  const cy = crect.top - srect.top + pos.y;
  const w = box.offsetWidth || 280;
  const h = box.offsetHeight || 110;
  const pad = 12;
  const clamp = (x, y) => [
    Math.max(pad, Math.min(x, srect.width - w - pad)),
    Math.max(pad, Math.min(y, srect.height - h - pad)),
  ];
  const candidates = [
    [cx + 18, cy - h / 2],
    [cx - w - 18, cy - h / 2],
    [cx + 18, cy + 16],
    [cx - w - 18, cy + 16],
    [cx - w / 2, cy - h - 16],
  ];
  let chosen = null;
  for (let i = 0; i < candidates.length; i += 1) {
    const next = clamp(candidates[i][0], candidates[i][1]);
    if (Math.abs(next[0] - candidates[i][0]) < 2 && Math.abs(next[1] - candidates[i][1]) < 2) {
      chosen = next;
      break;
    }
  }
  if (!chosen) chosen = clamp(cx + 18, cy - 24);
  box.style.left = Math.round(chosen[0]) + "px";
  box.style.top = Math.round(chosen[1]) + "px";
  box.style.right = "auto";
  box.style.bottom = "auto";
}

// The text of a live pin's info box. opts.list: for the nearby card's pin list (no
// popup bookkeeping in the layer modules).
function liveHtml(item, opts = {}) {
  if (item.community) return communityHtml(item);
  let extra = "";
  if (item.layer === "aircraft") {
    // Same facts as the aircraft card (renderAircraft), from the live feed row.
    extra = `<dl class="nearby-facts">${[
      aircraftFact("Type", item.t || ""),
      aircraftFact("Reg.", item.r || ""),
      aircraftFact("Squawk", item.squawk || ""),
      aircraftFact("Groundspeed", aircraftNumber(item.gs, 0, " kt")),
      aircraftFact("Baro. alt.", aircraftNumber(item.alt, 0, " ft")),
      aircraftFact("Track", aircraftNumber(item.track, 1, "°")),
      aircraftFact("ICAO", item.hex ? String(item.hex).toUpperCase() : ""),
    ].join("")}</dl>`;
    if (item.hex) extra += `<a href="https://adsb.lol/?icao=${encodeURIComponent(String(item.hex).toLowerCase())}" target="_blank" rel="noreferrer">adsb.lol</a>`;
  }
  else if (item.sw && window.GsaSpaceWeather) {
    extra = window.GsaSpaceWeather.popupHtml(item, opts);
  }
  else if (item.infra && window.GsaInfra) {
    extra = window.GsaInfra.popupHtml(item, opts);
  }
  else if (item.firearms && window.GsaFirearms) {
    extra = window.GsaFirearms.popupHtml(item, opts);
  }
  else if (item.ccw && window.GsaCcw) {
    extra = window.GsaCcw.popupHtml(item, opts);
  }
  else if (item.uspop && window.GsaUsPop) {
    extra = window.GsaUsPop.popupHtml(item, opts);
  }
  else if (item.militias && window.GsaMilitias) {
    extra = window.GsaMilitias.popupHtml(item, opts);
  }
  else if (item.internet && window.GsaInternet) {
    extra = window.GsaInternet.popupHtml(item, opts);
  }
  else if (item.tfr && window.GsaTfr) {
    extra = window.GsaTfr.popupHtml(item, opts);
  }
  else if (item.delays && window.GsaDelays) {
    extra = window.GsaDelays.popupHtml(item, opts);
  }
  else if (item.airportwx && window.GsaAirportWx) {
    extra = window.GsaAirportWx.popupHtml(item, opts);
  }
  else if (item.launches && window.GsaLaunches) {
    extra = window.GsaLaunches.popupHtml(item, opts);
  }
  else if (item.dams && window.GsaDams) {
    extra = window.GsaDams.popupHtml(item, opts);
  }
  else if (item.airquality && window.GsaAirQuality) {
    extra = window.GsaAirQuality.popupHtml(item, opts);
  }
  else if (item.power && window.GsaPowerLines) {
    extra = window.GsaPowerLines.popupHtml(item, opts);
  }
  else if (item.gdeltnews && window.GsaNews) {
    extra = window.GsaNews.popupHtml(item, opts);
  }
  else if (item.livecam && window.GsaLiveCams) {
    extra = window.GsaLiveCams.popupHtml(item, opts);
  }
  else if (item.xl && window.GsaExtraLayers) {
    extra = window.GsaExtraLayers.popupHtml(item, opts);
  }
  else if (item.sdr && window.GsaSdr) {
    extra = window.GsaSdr.popupHtml(item, opts);
  }
  else if (item.sky && window.GsaSky) {
    extra = window.GsaSky.popupHtml(item, opts);
  }
  else if (item.cryptid && window.GsaCryptids) {
    extra = window.GsaCryptids.popupHtml(item, opts);
  }
  else if (item.paranormal && window.GsaParanormal) {
    extra = window.GsaParanormal.popupHtml(item, opts);
  }
  else if (item.layer === "quakes") {
    const mag = item.mag != null ? `Magnitude ${Number(item.mag).toFixed(1)}` : "";
    const depth = Number.isFinite(item.depthKm) ? `Depth ${Math.round(item.depthKm)} km` : "";
    const bits = [mag, item.place, item.timeText, depth].filter(Boolean).map((part) => esc(String(part)));
    extra = bits.length ? `<br>${bits.join("<br>")}` : "";
    if (item.url) extra += `<br><a href="${esc(item.url)}" target="_blank" rel="noreferrer">USGS event page</a>`;
  }
  else if (item.layer === "sats") {
    const bits = [
      `NORAD ${item.norad}${item.intl ? ` · ${item.intl}` : ""}`,
      Number.isFinite(item.altKm) ? `Altitude ${Math.round(item.altKm).toLocaleString("en-US")} km (${Math.round(item.altKm * 0.621371).toLocaleString("en-US")} mi)` : "",
      Number.isFinite(item.speedKms) ? `Speed ${item.speedKms.toFixed(2)} km/s` : "",
      item.groupLabel,
      item.docked && item.docked.length ? `Docked here: ${item.docked.join(", ")}` : "",
    ].filter(Boolean).map((part) => esc(String(part)));
    extra = `<br>${bits.join("<br>")}`;
  }
  else if (item.url) extra = `<br><a href="${esc(item.url)}" target="_blank" rel="noreferrer">CFR briefing</a>`;
  else if (item.pct != null) extra = `<br>${item.pct}% bad NACp · ${item.bad || 0} degraded`;
  else if (item.layer === "mesh") {
    const bits = [item.short, item.hw, item.role].filter(Boolean).map((part) => esc(part));
    extra = bits.length ? `<br>${bits.join(" · ")}` : "";
    extra += `<br><a href="https://meshmap.net/#${encodeURIComponent(item.id || "")}" target="_blank" rel="noreferrer">meshmap.net</a>`;
  }
  else if (item.layer === "disease") {
    const bits = [item.place, item.date, item.summary].filter(Boolean).map((part) => esc(part));
    extra = bits.length ? `<br>${bits.join("<br>")}` : "";
    extra += `<br><a href="https://www.healthmap.org/en/" target="_blank" rel="noreferrer">healthmap.org</a>`;
  }
  else if (item.layer === "animal") {
    const bits = [item.place, item.when, item.note].filter(Boolean).map((part) => esc(part));
    extra = bits.length ? `<br>${bits.join("<br>")}` : "";
    extra += `<br><a href="https://app.gideononline.com/updates/outbreaks" target="_blank" rel="noreferrer">gideononline.com</a>`;
  }
  else if (item.layer === "amfm") {
    const names = amfmStations(item).map((station) => esc(station.name));
    const shown = names.slice(0, 12);
    extra = item.country ? `<br>${esc(item.country)}` : "";
    if (shown.length) extra += `<br>${shown.join("<br>")}`;
    if (names.length > shown.length) extra += `<br>and ${names.length - shown.length} more`;
  }
  else if (item.sog != null) extra = `<br>${esc(shipTypeLabel(item))} · ${esc(item.sog)} kn`;
  return `<b>${esc(item.kind)}</b> ${esc(item.name)}<br>${Number(item.lat).toFixed(2)}, ${Number(item.lon).toFixed(2)}${extra}`;
}

// Name + info-box text for any map pin (nearby.js pin list). Same builders as the
// pin cards and the info box; nothing is opened.
function pinInfo(entity) {
  if (!entity) return null;
  if (entity._outage) return { name: outagePlace(entity._outage), html: esc(outageText(entity._outage)) };
  if (entity._hunger) return { name: entity._hunger.name, html: esc(hungerText(entity._hunger)) };
  if (entity._stream) return { name: entity._stream.name, html: streamHtml(entity._stream) };
  if (entity._pin) return { name: entity._pin.name, html: esc(entity._pin.meta || "") + (entity._pin.url ? `${entity._pin.meta ? "<br>" : ""}<a href="${esc(entity._pin.url)}" target="_blank" rel="noreferrer">Source</a>` : "") };
  if (entity._live) {
    const html = liveHtml(entity._live, { list: true });
    // The info box leads with "<b>KIND</b> name<br>"; the list shows the name itself.
    return { name: entity._live.name || entity.name || "", html: html.replace(/^<b>[^<]*<\/b>[^<]*<br>/, "") };
  }
  const d = entity.description && entity.description.getValue ? entity.description.getValue(Cesium.JulianDate.now()) : "";
  return { name: entity.name || "", html: d ? esc(String(d).replace(/<[^>]+>/g, " ")) : "" };
}

// Fly to a pin and open its usual card / info box, as if it were tapped on the map.
function showPinOnMap(entity, lat, lon) {
  const viewer = state.viewer;
  if (!viewer) return;
  if (entity) viewer.selectedEntity = entity;
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    const h = Math.max(20000, Math.min(viewer.camera.positionCartographic.height, 150000));
    viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, h), duration: 0.9 });
  }
}
window.gsPinInfo = pinInfo;
window.gsLiveHtml = liveHtml;
window.gsShowPinOnMap = showPinOnMap;
window.gsShowLive = (item) => showLive(item);

function aircraftFact(label, value) {
  if (value == null || value === "") return "";
  return `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
}

function aircraftNumber(value, digits, suffix) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  const text = digits == null ? String(Math.round(number)) : number.toFixed(digits);
  return `${text}${suffix || ""}`;
}

function renderAircraft(item, detail) {
  const live = detail?.live || {};
  const flight = String(live.flight || item.name || "AIRCRAFT").trim();
  const hex = String(live.hex || item.hex || "").toLowerCase();
  document.getElementById("ac-flight").textContent = flight;
  document.getElementById("ac-hex").textContent = hex.toUpperCase();
  const link = document.getElementById("ac-link");
  link.href = hex ? `https://adsb.lol/?icao=${hex}` : "https://adsb.lol/";
  const photo = document.getElementById("ac-photo");
  const credit = document.getElementById("ac-credit");
  const src = detail?.photo?.src || "";
  if (src.startsWith("https://")) {
    photo.src = src;
    photo.hidden = false;
    credit.hidden = false;
    credit.textContent = detail.photo.photographer ? `Image © ${detail.photo.photographer}` : "Image";
  } else {
    photo.hidden = true;
    photo.removeAttribute("src");
    credit.hidden = true;
    credit.textContent = "";
  }
  const type = live.t || item.t || "";
  const desc = detail?.typeInfo?.desc || "";
  const route = detail?.route?.iata || detail?.route?.icao || "";
  const facts = [
    aircraftFact("Reg.", live.r || item.r || ""),
    aircraftFact("Type", type),
    desc ? aircraftFact("Type desc.", desc) : "",
    aircraftFact("Squawk", live.squawk || item.squawk || ""),
    aircraftFact("Route", route ? route.replace("-", " - ") : ""),
    `<div class="ac-section">SPATIAL</div>`,
    aircraftFact("Groundspeed", aircraftNumber(live.gs ?? item.gs, 0, " kt")),
    aircraftFact("Baro. alt.", aircraftNumber(live.alt_baro ?? item.alt, 0, " ft")),
    aircraftFact("Geom. alt.", aircraftNumber(live.alt_geom, 0, " ft")),
    aircraftFact("Vert. rate", aircraftNumber(live.baro_rate ?? item.baro_rate, 0, " ft/min")),
    aircraftFact("Track", aircraftNumber(live.track ?? item.track, 1, "°")),
    aircraftFact("Pos.", `${Number(live.lat ?? item.lat).toFixed(3)}, ${Number(live.lon ?? item.lon).toFixed(3)}`),
    `<div class="ac-section">SIGNAL</div>`,
    aircraftFact("Source", live.type || item.src || ""),
    aircraftFact("RSSI", aircraftNumber(live.rssi, 1)),
    aircraftFact("Messages", live.messages == null ? "" : String(live.messages)),
    aircraftFact("Last pos.", aircraftNumber(live.seen_pos ?? item.seen_pos, 1, " s")),
    `<div class="ac-section">FMS SEL</div>`,
    aircraftFact("Sel. alt.", aircraftNumber(live.nav_altitude_mcp, 0, " ft")),
    aircraftFact("Sel. hdg.", aircraftNumber(live.nav_heading, 1, "°")),
  ];
  document.getElementById("ac-facts").innerHTML = facts.filter(Boolean).join("");
}

async function openAircraft(item) {
  if (state.openKind === "conflict") closeConflict();
  hideOutageCard();
  hideHungerCard();
  const request = ++aircraftRequest;
  // Another plane (or the same one again) replaces the previous line.
  clearAircraftPath();
  hideSimulatorPanels();
  document.getElementById("aircraft-card").hidden = false;
  document.getElementById("selected").hidden = true;
  renderAircraft(item, null);
  const hex = String(item.hex || "").toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(hex)) return;
  const params = new URLSearchParams();
  if (item.name) params.set("callsign", String(item.name).trim());
  if (item.r) params.set("reg", String(item.r).trim());
  if (item.lat != null) params.set("lat", String(item.lat));
  if (item.lon != null) params.set("lon", String(item.lon));
  if (item.t) params.set("type", String(item.t));
  try {
    const detail = await fetch(`/api/aircraft/${hex}?${params}`).then((response) => response.json());
    if (request !== aircraftRequest) return;
    renderAircraft(item, detail);
    if (state.layers.aircraft) drawAircraftPath(detail && detail.path);
  } catch (error) {
    if (request === aircraftRequest) renderAircraft(item, null);
  }
}

// EARTHQUAKES · USGS M2.5+ past day (quakes.js, from Lee's PR #95).
let quakesLoading = null;

function scheduleQuakes() {
  loadQuakes().catch((error) => statusLive(error.message || String(error)));
}

async function loadQuakes(opts) {
  if (!window.GsaQuakes) return;
  if (document.hidden) return;
  if (quakesLoading) return quakesLoading;
  quakesLoading = (async () => {
    const result = await window.GsaQuakes.fetchFeed(opts);
    state.live.quakes.points = result.points || [];
    setCount("quakes", state.live.quakes.points.length);
    placeLiveLayer("quakes", state.live.quakes.points);
    statusLive();
  })();
  try {
    await quakesLoading;
  } finally {
    quakesLoading = null;
  }
}

// DAY / NIGHT and SUN MOON AND STARS share Cesium's own sun lighting, sun, moon, and star
// background. Either layer on keeps the sky; both off hides it. The clock is set to the
// real time (no animation or timeline widget) and refreshed every 15 seconds. Sun shading stays on while Cesium World Terrain is selected.
let dayNightTimer = 0;

function applyDayNight(on) {
  const viewer = state.viewer;
  if (!viewer) return;
  const scene = viewer.scene;
  if (on) {
    if (!state.dayNightSky) state.dayNightSky = Cesium.SkyBox.createEarthSkyBox();
    if (!scene.sun) scene.sun = new Cesium.Sun();
    if (!scene.moon) scene.moon = new Cesium.Moon();
    scene.skyBox = state.dayNightSky;
    scene.skyBox.show = true;
    scene.sun.show = true;
    scene.moon.show = true;
    if (!(window.GsaFlatEarthSeasons && window.GsaFlatEarthSeasons.holdingClock())) viewer.clock.currentTime = Cesium.JulianDate.now();
    syncGlobeLighting();
    if (!dayNightTimer) {
      dayNightTimer = setInterval(() => {
        if (window.GsaFlatEarthSeasons && window.GsaFlatEarthSeasons.holdingClock()) return;
        if (state.viewer) state.viewer.clock.currentTime = Cesium.JulianDate.now();
      }, 15000);
    }
    setCount("daynight", state.layers.daynight ? "ON" : "—");
  } else {
    syncGlobeLighting();
    setCount("daynight", "—");
    if (scene.skyBox) scene.skyBox.show = false;
    if (scene.sun) scene.sun.show = false;
    if (scene.moon) scene.moon.show = false;
    if (dayNightTimer) {
      clearInterval(dayNightTimer);
      dayNightTimer = 0;
    }
  }
  if (scene.requestRender) scene.requestRender();
}

// Hide far-side satellite and conflict pins. They are drawn with
// disableDepthTestDistance so they stay visible through the Earth, but a click
// still hits the globe. Live Cams / infra already do this per-frame.
const horizonCull = { occ: null, x: NaN, y: NaN, z: NaN, dirty: true };

function horizonOccluder() {
  const viewer = state.viewer;
  if (!viewer) return null;
  const Cesium = window.Cesium;
  const occ = horizonCull.occ || (horizonCull.occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
  occ.cameraPosition = viewer.camera.positionWC;
  return occ;
}

function pointOnFront(position) {
  const viewer = state.viewer;
  if (!viewer || !position) return false;
  if (viewer.scene.mode !== Cesium.SceneMode.SCENE3D) return true;
  const occ = horizonOccluder();
  return Boolean(occ && occ.isPointVisible(position));
}

function cullSatEntities() {
  const layer = state.live.sats;
  if (!layer || !layer.records) return;
  const now = Cesium.JulianDate.now();
  for (const rec of layer.records) {
    if (!rec.entity) continue;
    if (!Number.isFinite(rec.lat)) { rec.entity.show = false; continue; }
    const pos = rec.entity.position && rec.entity.position.getValue(now);
    rec.entity.show = pointOnFront(pos);
  }
}

function cullConflictMarkers() {
  const source = state.conflictSource;
  if (!source || !source.show) return;
  const now = Cesium.JulianDate.now();
  for (const entity of source.entities.values) {
    const pos = entity.position && entity.position.getValue(now);
    entity.show = pointOnFront(pos);
  }
}

function cullHorizonPins() {
  const viewer = state.viewer;
  if (!viewer) return;
  const satsOn = Boolean(state.layers.sats && state.live.sats && state.live.sats.records);
  const conflictsOn = Boolean(state.layers.conflicts && state.conflictSource && state.conflictSource.show);
  if (!satsOn && !conflictsOn) return;
  const c = viewer.camera.positionWC;
  if (!horizonCull.dirty && c.x === horizonCull.x && c.y === horizonCull.y && c.z === horizonCull.z) return;
  horizonCull.x = c.x; horizonCull.y = c.y; horizonCull.z = c.z; horizonCull.dirty = false;
  if (satsOn) cullSatEntities();
  if (conflictsOn) cullConflictMarkers();
}

// SATELLITES · CelesTrak orbits, positions worked out in the browser with satellite.js (sats.js).
const SAT_TICK_MS = 1500;
let satTimer = 0;
let satToken = 0;

async function startSats() {
  const viewer = state.viewer;
  const layer = state.live.sats;
  if (!viewer || !window.GsaSats) return;
  const token = ++satToken;
  // Orbits older than the cache window are fetched again when the layer is turned back on.
  if (layer.records && Date.now() - (layer.fetchedAt || 0) > window.GsaSats.CACHE_MS) {
    layer.records = null;
    layer.entitiesBuilt = false;
  }
  if (!layer.records) {
    setCount("sats", "…");
    try {
      const [lib, data] = await Promise.all([window.GsaSats.loadLib(), window.GsaSats.fetchElements()]);
      if (token !== satToken || !state.layers.sats) return;
      layer.lib = lib;
      layer.records = window.GsaSats.buildRecords(lib, data.groups, phoneLayout());
      layer.fetchedAt = data.fetchedAt;
      if (data.errors && data.errors.length) console.warn("SATELLITES:", data.errors.join("; "));
    } catch (error) {
      if (token !== satToken) return;
      setCount("sats", "—");
      statusLive(error.message || String(error));
      return;
    }
  }
  if (!layer.entitiesBuilt) buildSatEntities();
  tickSats();
  if (!satTimer) satTimer = setInterval(tickSats, SAT_TICK_MS);
}

function stopSats() {
  satToken += 1;
  if (satTimer) {
    clearInterval(satTimer);
    satTimer = 0;
  }
  clearSatTrack();
}

// Same satellite silhouette the orbit tracker draws: body, panel wings, cell lines.
// White pixels take the group color. Black lines stay black.
function satPinCanvas() {
  if (satPinCanvas.image) return satPinCanvas.image;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const half = size / 2;
  const shrink = 0.9;
  const panels = [[6, 25, 13, 14], [45, 25, 13, 14], [19, 30, 4, 4], [41, 30, 4, 4], [23, 21, 18, 22]];
  const cells = [[10, 25, 1.5, 14], [14.5, 25, 1.5, 14], [48, 25, 1.5, 14], [52.5, 25, 1.5, 14]];
  ctx.save();
  ctx.translate(half, half);
  ctx.scale(shrink, shrink);
  ctx.translate(-half, -half);
  ctx.fillStyle = "#000000";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = (2 * 3.5) / shrink;
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (const box of panels) ctx.rect(box[0], box[1], box[2], box[3]);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  for (const box of panels) ctx.fillRect(box[0], box[1], box[2], box[3]);
  ctx.fillStyle = "#000000";
  for (const box of cells) ctx.fillRect(box[0], box[1], box[2], box[3]);
  ctx.restore();
  satPinCanvas.image = canvas;
  return canvas;
}

function satBillboard(rec) {
  const near = rec.size >= 9 ? 0.56 : rec.size >= 7 ? 0.48 : rec.size >= 6 ? 0.44 : 0.36;
  const far = rec.size >= 9 ? 0.40 : rec.size >= 7 ? 0.32 : rec.size >= 6 ? 0.28 : 0.24;
  return {
    image: satPinCanvas(),
    color: Cesium.Color.fromCssColorString(rec.color).withAlpha(0.95),
    scaleByDistance: new Cesium.NearFarScalar(4e5, near, 2.2e7, far),
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  };
}

function buildSatEntities() {
  const layer = state.live.sats;
  const source = layer.source;
  source.entities.removeAll();
  const lib = layer.lib;
  window.GsaSats.propagateAll(lib, layer.records, new Date());
  // Modules and visiting craft docked at a station share its position. Draw one pin
  // (the station, listed first by CelesTrak) and name the docked ones in its popup.
  const hubs = [];
  for (const rec of layer.records) {
    rec.docked = [];
    rec.dockedTo = null;
    if (rec.group !== "stations" || !Number.isFinite(rec.lat)) continue;
    const here = Cesium.Cartesian3.fromDegrees(rec.lon, rec.lat, rec.altKm * 1000);
    const hub = hubs.find((item) => Cesium.Cartesian3.distance(item.at, here) < 5000);
    if (hub) {
      rec.dockedTo = hub.rec;
      hub.rec.docked.push(rec.name);
    } else hubs.push({ rec, at: here });
  }
  for (const rec of layer.records) {
    rec.entity = null;
    if (rec.dockedTo) continue;
    rec.layer = "sats";
    rec.kind = "SATELLITES";
    const start = Number.isFinite(rec.lat)
      ? Cesium.Cartesian3.fromDegrees(rec.lon, rec.lat, rec.altKm * 1000)
      : Cesium.Cartesian3.ZERO;
    const entity = source.entities.add({
      id: rec.id,
      name: rec.name,
      position: new Cesium.ConstantPositionProperty(start),
      billboard: satBillboard(rec),
    });
    entity._live = rec;
    rec.entity = entity;
  }
  layer.entitiesBuilt = true;
}

function tickSats() {
  const layer = state.live.sats;
  if (!state.layers.sats || !layer.records || document.hidden) return;
  window.GsaSats.propagateAll(layer.lib, layer.records, new Date());
  const shown = [];
  for (const rec of layer.records) {
    if (!rec.entity) continue;
    if (!Number.isFinite(rec.lat)) continue;
    rec.entity.position.setValue(Cesium.Cartesian3.fromDegrees(rec.lon, rec.lat, rec.altKm * 1000));
    shown.push(rec);
  }
  horizonCull.dirty = true;
  cullSatEntities();
  const countChanged = layer.points.length !== shown.length;
  layer.points = shown;
  setCount("sats", shown.length);
  if (countChanged) statusLive();
  const selected = state.viewer && state.viewer.selectedEntity;
  const box = document.getElementById("selected");
  // Also while the card is closed but the satellite is still selected.
  if (selected && selected._live && selected._live.layer === "sats" && box && (!box.hidden || satTrackNorad)) {
    const observer = satObserver();
    if (!(window.GsaSats && window.GsaSats.patchCard && window.GsaSats.patchCard(selected._live, observer))) showLive(selected._live);
    else showSatTrack(selected._live);
  }
}

// The ground path of the open satellite. One orbit, redrawn about once a minute.
// Closing the card or turning the layer off removes it. The camera stays put.
let satTrackNorad = "";
let satTrackAt = 0;
let satTrackEntities = [];
let satTrackRec = null;

function clearSatTrack() {
  satTrackNorad = "";
  satTrackAt = 0;
  satTrackRec = null;
  const viewer = state.viewer;
  if (!viewer) {
    satTrackEntities = [];
    return;
  }
  for (const entity of satTrackEntities) viewer.entities.remove(entity);
  satTrackEntities = [];
}

// Same stroke as the grid-tester arcs. A ground polyline drops the glow, so
// the desktop line rides the ellipsoid. Phones keep the solid color on the ground.
// Selected satellite path: clear red, thicker than before, with a dark outline so it
// reads on light map imagery and on the dark Flat Earth disc. Solid color on every
// device (a glow washes the red out), so phones, desktop, 2D and the flat disc match.
function satTrackStroke(color) {
  const phone = phoneLayout();
  return {
    width: phone ? 4 : 5,
    outlineWidth: phone ? 1.5 : 2,
    material: color,
    depthFail: color,
    clamp: true,
  };
}

function showSatTrack(rec) {
  const viewer = state.viewer;
  if (!viewer || !rec || !window.GsaSats || !window.GsaSats.groundTrack || !window.satellite) return;
  const norad = String(rec.norad || "");
  if (satTrackNorad === norad && satTrackEntities.length && Date.now() - satTrackAt < 60000) return;
  clearSatTrack();
  let segments = [];
  try {
    segments = window.GsaSats.groundTrack(window.satellite, rec, new Date()) || [];
  } catch (error) {
    return;
  }
  const color = Cesium.Color.fromCssColorString("#ff3b3b").withAlpha(1);
  const outline = Cesium.Color.fromCssColorString("#3a0000").withAlpha(0.9);
  for (const seg of segments) {
    if (!seg || seg.length < 2) continue;
    const positions = [];
    for (const point of seg) {
      if (!Number.isFinite(point.lat) || !Number.isFinite(point.lon)) continue;
      positions.push(Cesium.Cartesian3.fromDegrees(point.lon, point.lat, 0));
    }
    if (positions.length < 2) continue;
    const stroke = satTrackStroke(color);
    const polyline = {
      positions,
      width: stroke.width,
      material: new Cesium.PolylineOutlineMaterialProperty({
        color: stroke.material,
        outlineColor: outline,
        outlineWidth: stroke.outlineWidth,
      }),
      depthFailMaterial: stroke.depthFail,
      arcType: Cesium.ArcType.GEODESIC,
    };
    if (stroke.clamp) polyline.clampToGround = true;
    const entity = viewer.entities.add({ polyline });
    entity._satTrack = true;
    satTrackEntities.push(entity);
  }
  satTrackNorad = norad;
  satTrackAt = Date.now();
  satTrackRec = rec;
}

function restyleSatTrack() {
  const rec = satTrackRec;
  if (!rec || !satTrackEntities.length) return;
  satTrackAt = 0;
  showSatTrack(rec);
}

// Passes are timed from the visitor's pin when they have turned location on,
// and from the point under the camera otherwise.
function satObserver() {
  const origin = window.GsaOrigin && window.GsaOrigin.get && window.GsaOrigin.get();
  if (origin && Number.isFinite(Number(origin.lat)) && Number.isFinite(Number(origin.lon))) {
    return { lat: Number(origin.lat), lon: Number(origin.lon), mine: true };
  }
  const viewer = state.viewer;
  if (!viewer) return null;
  try {
    const carto = viewer.camera.positionCartographic;
    if (carto && Number.isFinite(carto.latitude) && Number.isFinite(carto.longitude)) {
      return {
        lat: Cesium.Math.toDegrees(carto.latitude),
        lon: Cesium.Math.toDegrees(carto.longitude),
        mine: false,
      };
    }
  } catch (error) {
    return null;
  }
  return null;
}

function statusLive(error) {
  const jam = state.live.jamming.points.length;
  const airPoints = state.live.aircraft.points;
  const airNames = { mil: "MILITARY", airliner: "AIRLINERS", heli: "HELICOPTERS", ground: "GROUND" };
  const airAge = aircraftAgeLabel();
  const air = state.airFilter === "all"
    ? `LIVE AIR TRAFFIC ${airPoints.length}${airAge ? ` · ${airAge}` : ""}`
    : `LIVE AIR TRAFFIC ${aircraftVisibleCount(airPoints)} ${airNames[state.airFilter] || ""}`.trim() + (airAge ? ` · ${airAge}` : "");
  const shipPoints = state.live.ships.points;
  const shipNames = {
    underway: "UNDERWAY",
    stopped: "STOPPED",
    fast: "FAST",
    cargo: "CARGO",
    tanker: "TANKER",
    passenger: "PASSENGER",
    fishing: "FISHING",
  };
  const shipPick = shipDrawList(shipPoints);
  const shipLabel = shipNames[state.shipFilter] || "";
  const ships = !state.layers.ships && !shipPoints.length
    ? "GLOBAL MARITIME TRAFFIC"
    : shipPick.matched > shipPick.draw.length
      ? `GLOBAL MARITIME TRAFFIC ${shipPick.draw.length} OF ${shipPick.matched} ${shipLabel}`.trim()
      : `GLOBAL MARITIME TRAFFIC ${shipPick.draw.length} ${shipLabel}`.trim();
  const war = state.conflictsReady ? `GLOBAL CONFLICT TRACKER ${state.conflicts.length}` : "GLOBAL CONFLICT TRACKER …";
  const parts = [
    state.outagePoints.length
      ? `POWER OUTAGES ${state.outagePoints.length} COUNTIES · ${outageCustomers(state.outageMeta && state.outageMeta.customers)}`
      : "POWER OUTAGES",
    `${state.streamPoints.length} SCANNERS`,
    `GLOBAL JAMMED GPS SIGNALS ${jam}`,
    air,
    ships,
    war,
    state.live.disease.points.length
      ? `GLOBAL DISEASE OUTBREAK ${state.live.disease.points.length}`
      : "GLOBAL DISEASE OUTBREAK",
    state.live.animal.points.length
      ? `GLOBAL ANIMAL DISEASE OUTBREAK ${state.live.animal.points.length}`
      : "GLOBAL ANIMAL DISEASE OUTBREAK",
    state.amfmReady
      ? `GLOBAL AM FM TOWERS ${amfmVisibleCount(state.live.amfm.points)}`
      : "GLOBAL AM FM TOWERS",
    state.layers.effects && window.GsaEffectsRadius && window.GsaEffectsRadius.hasResult()
      ? "NUKE SIMULATOR 1"
      : "NUKE SIMULATOR",
    state.live.quakes.points.length
      ? `GLOBAL EARTHQUAKES ${state.live.quakes.points.length}`
      : "GLOBAL EARTHQUAKES",
    state.layers.daynight ? "DAY / NIGHT ON" : "DAY / NIGHT",
    state.live.sats.points.length
      ? `SATELLITES ${state.live.sats.points.length}`
      : "SATELLITES",
  ];
  if (window.GsaSpaceWeather) parts.push(...window.GsaSpaceWeather.statusParts());
  if (window.GsaInfra) parts.push(...window.GsaInfra.statusParts());
  if (window.GsaFirearms) parts.push(...window.GsaFirearms.statusParts());
  if (window.GsaCcw) parts.push(...window.GsaCcw.statusParts());
  if (window.GsaUsPop) parts.push(...window.GsaUsPop.statusParts());
  if (window.GsaWorldPop) parts.push(...window.GsaWorldPop.statusParts());
  if (window.GsaMilitias) parts.push(...window.GsaMilitias.statusParts());
  if (window.GsaInternet) parts.push(...window.GsaInternet.statusParts());
  if (window.GsaTfr) parts.push(...window.GsaTfr.statusParts());
  if (window.GsaDelays) parts.push(...window.GsaDelays.statusParts());
  if (window.GsaAirportWx) parts.push(...window.GsaAirportWx.statusParts());
  if (window.GsaLaunches) parts.push(...window.GsaLaunches.statusParts());
  if (window.GsaDams) parts.push(...window.GsaDams.statusParts());
  if (window.GsaAirQuality) parts.push(...window.GsaAirQuality.statusParts());
  if (window.GsaPowerLines) parts.push(...window.GsaPowerLines.statusParts());
  if (error) parts.push(error);
  setStatus(parts.join(" · "));
}

// Poll as soon as this file loads so a skip tap can fade the splash
// without waiting for the globe (startGlobe) to finish — that was stalling
// ACCESS COMMAND CENTER on phones.
window.__dismissBootSplash = dismissBootSplash;
dismissBootSplash();
boot().catch((error) => setStatus(error.message || String(error)));

window.GsaOrigin = {
  get: () => (visitorOrigin ? { ...visitorOrigin } : null),
  set: setVisitorOrigin,
  clear: clearVisitorOrigin,
};
window.GsaMap = {
  setLayer: (layer, on, options) => setLayer(layer, on, options),
  isOn: (layer) => Boolean(layerShown(layer)),
  layerKeys: () => Object.keys(state.layers),
  onKeys: () => Object.keys(state.layers).filter((key) => layerShown(key)),
  scanVisible: () => {
    const src = state.scanSource;
    if (!src || !src.show) return false;
    const grid = document.getElementById("grid-tester");
    if (grid && !grid.hidden) return true;
    try { return src.entities.values.length > 0; } catch (error) { return false; }
  },
  setScanVisible: (on) => { if (state.scanSource) state.scanSource.show = Boolean(on); },
  closeGridIfOpen: () => {
    const welcome = document.getElementById("welcome");
    const grid = document.getElementById("grid-tester");
    if (!grid || grid.hidden) return;
    const home = welcome && welcome.querySelector("[data-welcome-home]");
    grid.hidden = true;
    if (home) home.hidden = false;
    if (welcome) welcome.setAttribute("aria-labelledby", "welcome-title");
    syncGridTesterButton();
  },
  // pin= deep links (map-link.js) open the pin card through this; it was never exported, so pin cards never opened.
  showCard: (html) => fillSelected(html),
};

// On phones, move the simulator reopen icons (nuke mushroom, blast rings,
// disease / chemical-bio reopen) into an open pin-card header, just left of ×.
(function dockReopenIconsToCard() {
  const BAR_ID = "effects-reopen";
  const CARD_IDS = ["hz-card", "selected", "outage-card", "hunger-card", "conflict-card", "aircraft-card"];
  let homeParent = null;
  let homeNext = null;

  function bar() { return document.getElementById(BAR_ID); }

  function rememberHome() {
    const el = bar();
    if (!el || homeParent) return;
    homeParent = el.parentNode;
    homeNext = el.nextSibling;
  }

  function openCard() {
    for (const id of CARD_IDS) {
      const card = document.getElementById(id);
      if (card && !card.hidden) return card;
    }
    return null;
  }

  function syncDock() {
    const el = bar();
    if (!el) return;
    rememberHome();
    const mobile = window.matchMedia("(max-width: 800px)").matches;
    const card = openCard();
    if (card && mobile) {
      const close = card.querySelector(".pin-card-close, #cc-close, #selected-close, #outage-close, #hunger-close");
      const host = (close && close.parentNode) || card;
      if (el.parentNode !== host || (close && el.nextSibling !== close)) {
        if (close) host.insertBefore(el, close);
        else host.appendChild(el);
      }
      el.classList.add("is-docked-to-card");
    } else {
      if (homeParent && el.parentNode !== homeParent) {
        if (homeNext && homeNext.parentNode === homeParent) homeParent.insertBefore(el, homeNext);
        else homeParent.appendChild(el);
      }
      el.classList.remove("is-docked-to-card");
    }
  }

  function start() {
    const stage = document.querySelector(".stage") || document.body;
    const obs = new MutationObserver(syncDock);
    obs.observe(stage, { attributes: true, attributeFilter: ["hidden"], subtree: true, childList: true });
    const mq = window.matchMedia("(max-width: 800px)");
    if (mq.addEventListener) mq.addEventListener("change", syncDock);
    else if (mq.addListener) mq.addListener(syncDock);
    syncDock();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
