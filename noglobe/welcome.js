// First launch "Choose your first view" picker (GS-47).
// SIMULATORS comes first (Nuke, Disease, Chemical & Biological Weapons and Tornado
// rows; the last two are hazard-sim.js), then SDR & MESH (your own radio, sdr-popup.js), then one row for
// every other sidebar layer category, then EXPLORE MANUALLY.
// A category row opens that category. Each layer has an on/off switch. Turning a
// layer on or off leaves the picker open; only the close control dismisses it.
// "Don't show this again" is kept in localStorage; QUICK VIEWS / VIEWS reopens it.
// Fresh launches open like God's Eye View: the Aerial photo map, a dive from about
// 24,000 km down to a low view over downtown Austin. The picker opens when that dive
// lands. A slow circle then keeps the globe moving until the visitor picks, closes,
// or touches the map.
(function (root) {
  "use strict";

  var STORE_KEY = "gsa_welcome_dismissed";
  // Opening dive: straight down over North America, then a low landing over downtown
  // Austin, tilted a little so the streets and buildings read like an aerial photo.
  var INTRO = {
    from: { lon: -97.7431, lat: 33.5, km: 24000 },
    target: { lon: -97.7431, lat: 30.2672, name: "Austin, TX" },
    heading: 0, // degrees, looking north up Congress Avenue
    pitch: -62, // degrees below the horizon
    altM: 650, // camera height above the ground in meters
    seconds: 3.4,
    orbitDegPerSec: 1.4, // slow circle over the city after the picker opens
    basemap: "satellite", // Aerial photo (Esri World Imagery), like God's Eye View
  };

  // [west, south, east, north] in degrees for each view.
  var VIEW_US = [-127, 22, -65, 51];
  var VIEW_WORLD = [-168, -48, 150, 72]; // the site's normal startup framing
  // Map presets. "Global" uses the site's normal framing. The others frame one region.
  var REGIONS = [
    { id: "global", name: "Global", rect: VIEW_WORLD },
    { id: "americas", name: "Americas", rect: [-170, -56, -30, 75] },
    { id: "europe", name: "Europe", rect: [-25, 34, 45, 72] },
    { id: "mena", name: "MENA", rect: [-18, 12, 63, 43] },
    { id: "asia", name: "Asia", rect: [60, -12, 155, 75] },
    { id: "africa", name: "Africa", rect: [-20, -36, 52, 38] },
    { id: "oceania", name: "Oceania", rect: [110, -48, 180, 5] },
    { id: "latin-america", name: "Latin America", rect: [-118, -56, -34, 33] },
  ];
  var I = {
    nuke: '<path d="M 5.01 10.74 L 4.75 10.63 L 4.51 10.51 L 4.29 10.37 L 4.11 10.21 L 3.97 10.03 L 3.86 9.74 L 3.88 9.43 L 3.95 9.21 L 4.07 9.00 L 4.23 8.80 L 4.42 8.60 L 4.56 8.42 L 4.57 8.14 L 4.59 7.87 L 4.62 7.60 L 4.67 7.33 L 4.73 7.06 L 4.80 6.79 L 4.88 6.53 L 4.98 6.27 L 4.89 5.94 L 4.80 5.69 L 4.74 5.44 L 4.73 5.09 L 4.82 4.78 L 4.94 4.61 L 5.11 4.47 L 5.32 4.36 L 5.56 4.28 L 5.82 4.23 L 6.11 4.20 L 6.34 4.15 L 6.55 3.94 L 6.76 3.75 L 6.98 3.56 L 7.21 3.38 L 7.45 3.21 L 7.69 3.04 L 7.95 2.89 L 8.21 2.74 L 8.33 2.55 L 8.42 2.28 L 8.53 2.04 L 8.67 1.82 L 8.83 1.64 L 9.02 1.51 L 9.23 1.42 L 9.57 1.39 L 9.81 1.44 L 10.06 1.53 L 10.31 1.66 L 10.56 1.81 L 10.78 1.91 L 11.08 1.87 L 11.39 1.84 L 11.69 1.82 L 12.00 1.82 L 12.31 1.82 L 12.61 1.84 L 12.92 1.87 L 13.22 1.91 L 13.44 1.81 L 13.69 1.66 L 13.94 1.53 L 14.19 1.44 L 14.43 1.39 L 14.77 1.42 L 14.98 1.51 L 15.17 1.64 L 15.33 1.82 L 15.47 2.04 L 15.58 2.28 L 15.67 2.55 L 15.79 2.74 L 16.05 2.89 L 16.31 3.04 L 16.55 3.21 L 16.79 3.38 L 17.02 3.56 L 17.24 3.75 L 17.45 3.94 L 17.66 4.15 L 17.89 4.20 L 18.18 4.23 L 18.44 4.28 L 18.68 4.36 L 18.89 4.47 L 19.06 4.61 L 19.18 4.78 L 19.27 5.09 L 19.26 5.44 L 19.20 5.69 L 19.11 5.94 L 19.00 6.18 L 19.09 6.44 L 19.17 6.71 L 19.25 6.97 L 19.31 7.24 L 19.36 7.51 L 19.40 7.78 L 19.43 8.05 L 19.44 8.33 L 19.58 8.60 L 19.77 8.80 L 19.93 9.00 L 20.05 9.21 L 20.12 9.43 L 20.14 9.74 L 20.03 10.03 L 19.89 10.21 L 19.71 10.37 L 19.49 10.51 L 19.25 10.63 L 18.99 10.74 L 18.70 10.67 L 18.41 10.59 L 18.12 10.52 L 17.83 10.45 L 17.54 10.37 L 17.24 10.30 L 16.95 10.24 L 16.66 10.17 L 16.37 10.11 L 16.08 10.05 L 15.79 9.99 L 15.50 9.93 L 15.20 9.88 L 14.91 9.83 L 14.62 9.79 L 14.33 9.75 L 14.04 9.72 L 13.75 9.69 L 13.46 9.66 L 13.17 9.64 L 12.87 9.62 L 12.58 9.61 L 12.29 9.60 L 12.00 9.60 L 11.71 9.60 L 11.42 9.61 L 11.13 9.62 L 10.83 9.64 L 10.54 9.66 L 10.25 9.69 L 9.96 9.72 L 9.67 9.75 L 9.38 9.79 L 9.09 9.83 L 8.80 9.88 L 8.50 9.93 L 8.21 9.99 L 7.92 10.05 L 7.63 10.11 L 7.34 10.17 L 7.05 10.24 L 6.76 10.30 L 6.46 10.37 L 6.17 10.45 L 5.88 10.52 L 5.59 10.59 L 5.30 10.67 Z"/><path d="M11.08 9.75 V16.57"/><path d="M12.92 9.75 V16.57"/><path d="M 8.53 17.40 L 8.77 17.18 L 9.00 16.98 L 9.23 16.82 L 9.46 16.71 L 9.92 16.71 L 10.15 16.82 L 10.38 16.98 L 10.61 17.18 L 10.84 17.40 L 11.31 17.40 L 11.77 17.40 L 12.23 17.40 L 12.69 17.40 L 13.16 17.40 L 13.39 17.18 L 13.62 16.98 L 13.85 16.82 L 14.08 16.71 L 14.54 16.71 L 14.77 16.82 L 15.00 16.98 L 15.23 17.18 L 15.47 17.40"/><path d="M 4.46 19.90 L 4.67 19.64 L 4.89 19.41 L 5.10 19.23 L 5.32 19.11 L 5.75 19.11 L 5.97 19.23 L 6.18 19.41 L 6.40 19.64 L 6.61 19.90 L 7.04 19.90 L 7.47 19.90 L 7.91 19.90 L 8.34 19.90 L 8.77 19.90 L 8.98 19.64 L 9.20 19.41 L 9.41 19.23 L 9.63 19.11 L 10.06 19.11 L 10.28 19.23 L 10.49 19.41 L 10.71 19.64 L 10.92 19.90 L 11.35 19.90 L 11.78 19.90 L 12.22 19.90 L 12.65 19.90 L 13.08 19.90 L 13.29 19.64 L 13.51 19.41 L 13.72 19.23 L 13.94 19.11 L 14.37 19.11 L 14.59 19.23 L 14.80 19.41 L 15.02 19.64 L 15.23 19.90 L 15.66 19.90 L 16.09 19.90 L 16.53 19.90 L 16.96 19.90 L 17.39 19.90 L 17.60 19.64 L 17.82 19.41 L 18.03 19.23 L 18.25 19.11 L 18.68 19.11 L 18.90 19.23 L 19.11 19.41 L 19.33 19.64 L 19.54 19.90"/>',
    plane: '<path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5v2l7.5-2.3v3.6L8.5 20.3v1.2l3.5-.9 3.5.9v-1.2l-2-1.5v-3.6l7.5 2.3z" stroke-linejoin="round"/>',
    space: '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="9.5" ry="3.6" transform="rotate(-25 12 12)"/><circle cx="19.3" cy="7.4" r="1" fill="currentColor"/>',
    cloud: '<path d="M7 17.5h10.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.3 3.3 0 0 0 7 17.5z" stroke-linejoin="round"/><path d="m12.5 18.5-1.6 3.2" stroke-linecap="round"/>',
    quake: '<path d="M2.5 12h4l2-5 3.5 10 2.5-7 1.5 2h5.5" stroke-linejoin="round" stroke-linecap="round"/>',
    water: '<path d="M12 3.2c3 3.8 5.6 7 5.6 10.1a5.6 5.6 0 0 1-11.2 0C6.4 10.2 9 7 12 3.2z" stroke-linejoin="round"/><path d="M9.4 14.2a2.7 2.7 0 0 0 2.6 2.4" stroke-linecap="round"/>',
    bolt: '<path d="M13 2.5 5.5 13.2h5.2L9.8 21.5l8.7-11.3h-5.4z" stroke-linejoin="round"/>',
    shield: '<path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.1 8.5 7.5 10 4.4-1.5 7.5-5.4 7.5-10V5.6z" stroke-linejoin="round"/><path d="M12 8.2v6.4M8.8 11.4h6.4" stroke-linecap="round"/>',
    flag: '<path d="M5.5 21V3.5M5.5 4.5h11l-2.2 3.7 2.2 3.8h-11" stroke-linejoin="round" stroke-linecap="round"/>',
    health: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" stroke-linejoin="round"/><path d="M8.6 12.2h2l1-2 1.6 3.6.9-1.6h1.4" stroke-linejoin="round" stroke-linecap="round"/>',
    target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" stroke-linecap="round"/>',
    group: '<circle cx="8.5" cy="8.6" r="2.6"/><circle cx="16" cy="9.6" r="2.2"/><path d="M3.5 19c.4-3.2 2.4-5 5-5s4.6 1.8 5 5M13.2 14.6c.8-.5 1.7-.8 2.8-.8 2.2 0 3.9 1.6 4.3 4.6" stroke-linecap="round"/>',
    pop: '<circle cx="12" cy="6.7" r="2.15"/><circle cx="5.7" cy="9" r="1.55"/><circle cx="18.3" cy="9" r="1.55"/><path d="M8.3 19.4c.35-2.9 1.8-4.5 3.7-4.5s3.35 1.6 3.7 4.5M2.5 19.4c.25-2.2 1.25-3.3 2.85-3.3s2.45 1.1 2.75 3.3M15.9 19.4c.25-2.2 1.25-3.3 2.85-3.3s2.45 1.1 2.75 3.3" stroke-linecap="round"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z" stroke-linejoin="round"/>',
    spark: '<path d="M12 2.6 14.1 8.8h6.5l-5.3 3.9 2 6.3L12 15.2 6.7 19l2-6.3L3.4 8.8h6.5z" stroke-linejoin="round"/>',
    column: '<path d="M3.5 8.2 12 3.5l8.5 4.7z" stroke-linejoin="round"/><path d="M5.5 10.5v7M9.8 10.5v7M14.2 10.5v7M18.5 10.5v7M3.5 20.5h17" stroke-linecap="round"/>',
    factory: '<path d="M3.5 20.5V11l5 3v-3l5 3v-3l5 3V4.5h2v16z" stroke-linejoin="round"/><path d="M7 17.5h2M11.5 17.5h2" stroke-linecap="round"/>',
    wave: '<circle cx="12" cy="12" r="8.5"/><path d="M4 13.2c1.6-1.4 3.2-1.4 4.8 0s3.2 1.4 4.8 0 3.2-1.4 4.8 0M5.2 16.6c1.4-1.1 2.8-1.1 4.2 0s2.8 1.1 4.2 0 2.8-1.1 4.2 0" stroke-linecap="round"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" stroke-linejoin="round"/><circle cx="12" cy="12" r="3"/>',
    capitol: '<path d="M12 3v2.2M8 10.2a4 4 0 0 1 8 0z" stroke-linejoin="round"/><path d="M5 10.2h14M6.5 10.2v7.6M10 10.2v7.6M14 10.2v7.6M17.5 10.2v7.6M4 20.5h16M4.8 17.8h14.4" stroke-linecap="round"/>',
    feed: '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M7.4 7.4a6.6 6.6 0 0 0 0 9.2M16.6 7.4a6.6 6.6 0 0 1 0 9.2" stroke-linecap="round"/><path d="M4.6 4.6a10.6 10.6 0 0 0 0 14.8M19.4 4.6a10.6 10.6 0 0 1 0 14.8" stroke-linecap="round"/>',
    radio: '<rect x="3" y="10" width="13" height="8" rx="1.6"/><path d="M16 12.2h3.6v3.6H16M19.6 13.3h1.4M19.6 14.7h1.4" stroke-linejoin="round"/><path d="M6.5 10V3.2" stroke-linecap="round"/><path d="M4 5.4a3.6 3.6 0 0 1 5 0M2.6 3.6a5.6 5.6 0 0 1 7.8 0" stroke-linecap="round"/><circle cx="6.5" cy="14" r="1.3"/><path d="M10 14h3.5" stroke-linecap="round"/>',
    cam: '<rect x="2.6" y="7" width="13.4" height="10" rx="1.8"/><path d="m16 10.6 5.2-3v8.8l-5.2-3z" stroke-linejoin="round"/><circle cx="7.4" cy="12" r="1.6" fill="currentColor"/>',
    bag: '<path d="M6.2 8.2h11.6l-.9 11.4a1.3 1.3 0 0 1-1.3 1.2H8.4a1.3 1.3 0 0 1-1.3-1.2z" stroke-linejoin="round"/><path d="M9 8.2V6.6a3 3 0 0 1 6 0v1.6" stroke-linecap="round"/>',
    web: '<circle cx="12" cy="6.4" r="3.5"/><path d="M12 3.1v6.6M9.1 5.1h5.8M9.4 7.7h5.2M12 9.9v2M4.2 11.9h15.6M4.2 11.9v1.8M12 11.9v1.8M19.8 11.9v1.8M2.2 18.5h4.6M9.7 18.5h4.6M17.2 18.5h4.6"/><rect x="2.2" y="14.3" width="4.6" height="3.4" rx="0.7"/><rect x="9.7" y="14.3" width="4.6" height="3.4" rx="0.7"/><rect x="17.2" y="14.3" width="4.6" height="3.4" rx="0.7"/>',

    scope: '<circle cx="12" cy="12" r="8.7"/><circle cx="12" cy="12" r="5.3"/><circle cx="12" cy="12" r="1.5"/><path d="M12 3.3v2.8M12 17.9v2.8M3.3 12h2.8M17.9 12h2.8" stroke-linecap="round"/><path d="M12 12 L16.6 6.3" stroke-linecap="round"/><circle cx="16.2" cy="9.6" r="0.85" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.6" r="0.7" fill="currentColor" stroke="none"/>',
    tornado: '<path d="M3 4.5h18M5 8.2h14.5M7.4 11.9h10.4M9.6 15.6h6.4M11.4 19.1h3.2M12.6 22h1" stroke-linecap="round"/>',
    asteroid: '<circle cx="16" cy="12" r="4.1"/><path d="M10.2 7.4 6.6 5.2M9.4 12H4.4M10.2 16.6 6.6 18.8" stroke-linecap="round"/>',
    volcano: '<path d="M4.5 19.5 12 6.5 19.5 19.5Z"/><path d="M12 6.5c1.6-2.4 1.5-4.6-.2-6.2" stroke-linecap="round"/><path d="M12.4 5.2c2.2-.6 4.2-.2 5.8 1.2" stroke-linecap="round"/>',
    wildfire: '<path d="M12 21c-3.6 0-6-2.7-6-6.2 0-2.2 1.2-3.9 2.4-5.3.5 1.5 1.4 2.2 2.3 2.3C10 8.8 11.2 5.4 12 3.2c.8 2.2 2 5.6 1.3 8.6.9-.1 1.8-1 2.3-2.3C16.8 10.9 18 12.6 18 14.8 18 18.3 15.6 21 12 21Z"/><path d="M12 21c-1.4 0-2.4-1.1-2.4-2.6 0-.9.4-1.6.9-2.2.3.7.8 1 1.2.9.2-1.1.7-2.4 1.1-3.3.3 1 .8 2.2 1.1 3.3.4.1.9-.2 1.2-.9.5.6.9 1.3.9 2.2 0 1.5-1 2.6-2.4 2.6Z"/>',
    hurricane: '<circle cx="12" cy="12" r="1.45"/><path d="M12 9.2c2.1.2 3.4 1.5 3.3 3.2-.2 2-1.8 3.2-3.6 3" stroke-linecap="round"/><path d="M12 6.3c3.8.4 6.2 2.6 5.9 5.6-.4 3.6-3.3 5.8-6.6 5.4" stroke-linecap="round"/><path d="M12 3.4c5.4.5 8.8 3.8 8.4 8" stroke-linecap="round"/>',
    flood: '<path d="M8 14.2V8.6h8v5.6"/><path d="M6.6 8.6 12 4.2l5.4 4.4"/><path d="M3.2 17.2c1.5-1.15 2.9-1.15 4.4 0s2.9 1.15 4.4 0 2.9-1.15 4.4 0 2.9 1.15 4.4 0" stroke-linecap="round"/><path d="M3.2 20.4c1.5-1.15 2.9-1.15 4.4 0s2.9 1.15 4.4 0 2.9-1.15 4.4 0 2.9 1.15 4.4 0" stroke-linecap="round"/>',
    earthquake: '<path d="M2.5 12h3.2l1.6-4.2 2.4 9.4 2.6-13 2.4 11.6 1.8-6.2 1.3 2.4h3.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20.5 9.5 18l2.5 2.2 3-3 5 2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    dambreak: '<path d="M8 15.2V6.2h3.2v9"/><path d="M6.4 15.2h12.4"/><path d="M3.2 18.2c1.5-1.1 2.9-1.1 4.4 0s2.9 1.1 4.4 0 2.9-1.1 4.4 0 2.9 1.1 4.4 0" stroke-linecap="round"/><path d="M3.2 21.2c1.5-1.1 2.9-1.1 4.4 0s2.9 1.1 4.4 0 2.9-1.1 4.4 0 2.9 1.1 4.4 0" stroke-linecap="round"/>',
    virus: '<circle cx="12" cy="12" r="4.05"/><path d="M12 7.95V4.7M12 19.3v-3.25M7.95 12H4.7M19.3 12h-3.25M8.85 8.85 6.55 6.55M17.45 17.45 15.15 15.15M15.15 8.85 17.45 6.55M6.55 17.45 8.85 15.15" stroke-linecap="round"/><circle cx="12" cy="3.7" r="1.15"/><circle cx="12" cy="20.3" r="1.15"/><circle cx="3.7" cy="12" r="1.15"/><circle cx="20.3" cy="12" r="1.15"/><circle cx="6.05" cy="6.05" r="1.15"/><circle cx="17.95" cy="17.95" r="1.15"/><circle cx="17.95" cy="6.05" r="1.15"/><circle cx="6.05" cy="17.95" r="1.15"/>',
    chem: '<path d="M5.3 9.2c0-3.2 2.95-5.55 6.7-5.55s6.7 2.35 6.7 5.55" stroke-linecap="round"/><circle cx="8.05" cy="11.15" r="2.9"/><circle cx="15.95" cy="11.15" r="2.9"/><path d="M5.35 11.4c.3 2.7 2.35 4.55 4.7 5.15" stroke-linecap="round"/><path d="M18.65 11.4c-.35 2.05-1.55 3.4-3.15 4.25" stroke-linecap="round"/><circle cx="18.05" cy="18.2" r="4.75"/><circle cx="18.05" cy="16.85" r="1.35"/><circle cx="16.88" cy="18.88" r="1.35"/><circle cx="19.22" cy="18.88" r="1.35"/><circle cx="18.05" cy="18.2" r="0.42" fill="currentColor" stroke="none"/>',

  };
  // group: the sidebar <details> id whose layers the row turns on (read from the page,
  // so a layer added to a sidebar group later is picked up here too).
  var PRESETS = [
    {
      id: "simulators",
      group: "group-simulators",
      featured: true,
      title: "SIMULATORS",
      sub: "Nuke, disease, chemical & biological weapons, tornado, asteroid, volcano, wildfire, hurricane, flood, dam break, and earthquake simulators",
      view: [-128, 18, -62, 54],
      // Phones: the simulator panel covers the lower half, so the US sits higher on screen.
      phoneView: [-132, -8, -60, 56],
      icon: I.scope,
    },
    // SDR (sdr-popup.js): your own USB radio, listed directly under SIMULATORS.
    { id: "sdr", group: "group-sdr", sdr: true, title: "SDR & MESH", sub: "Plug in your SDR or mesh radio to see live signals on the map", icon: I.radio },
    { id: "community", group: "group-community", community: true, title: "COMMUNITY FEED", sub: "Live aircraft, ships, mesh and radio pins shared from users' devices", icon: I.feed },
    // FLAT EARTH (flat-earth-boot.js): flat-only layers; turning one on switches to the Flat Earth view.
    { id: "flat-earth", group: "group-flat-earth", title: "FLAT EARTH", sub: "Seasons and historical tests on the Flat Earth disc: a year timeline with the daylight and darkness rings, and globe model, flat model and observed results side by side", icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" stroke-linecap="round"/>' },
    { id: "transportation", group: "group-transportation", title: "TRANSPORTATION", sub: "Live aircraft, aircraft emergencies, ships, airports, FAA TFRs, flight delays, and airport weather", view: VIEW_US, icon: I.plane },
    { id: "news", group: "group-news", news: true, title: "NEWS", sub: "Live Global News: physical violence reported in the news over the last 24 hours (GDELT)", view: VIEW_WORLD, icon: I.feed },
    { id: "livecams", group: "group-livecams", livecams: true, title: "LIVE CAMS", sub: "Public road, city, border crossing and volcano cameras", view: VIEW_WORLD, icon: I.cam },
    { id: "space", group: "group-space", title: "SPACE", sub: "ISS, satellites, upcoming rocket launches, aurora, the day / night line, and the Sun, Moon and stars", view: VIEW_WORLD, icon: I.space },
    { id: "weather", group: "group-weather", title: "WEATHER", sub: "Global radar, US weather alerts and hurricanes", view: [-168, 5, -48, 74], icon: I.cloud },
    { id: "disasters", group: "group-natural-disasters", title: "NATURAL DISASTERS", sub: "Earthquakes, volcanoes, tsunamis, wildfires and disasters", view: VIEW_WORLD, icon: I.quake },
    { id: "floods", group: "group-floods-water", title: "FLOODS & WATER", sub: "US river gauges in flood, coastal water levels, and major dams across the globe", view: VIEW_US, icon: I.water },
    { id: "power", group: "group-power-comms", title: "POWER & COMMUNICATIONS", sub: "Outages, internet, scanners, towers, power grid and GPS jamming", view: [-130, 8, 5, 62], icon: I.bolt },
    { id: "emergency", group: "group-emergency", title: "EMERGENCY SERVICES", sub: "USA police, sheriff, fire departments, hospitals, tornado and emergency sirens, EMS and ambulance stations, and jails and prisons", view: VIEW_US, icon: I.shield },
    { id: "surveillance", group: "group-surveillance", title: "SURVEILLANCE", sub: "License plate readers, CCTV, speed and red-light cameras, and the agencies that use them", view: VIEW_US, icon: I.eye },
    { id: "conflict", group: "group-conflict-military", title: "CONFLICT & MILITARY", sub: "Global conflict tracker and military bases", view: VIEW_WORLD, icon: I.flag },
    { id: "health", group: "group-health", title: "HEALTH & HUMANITARIAN", sub: "Disease and animal outbreaks, hunger and US air quality", view: VIEW_WORLD, icon: I.health },
    { id: "firearms", group: "group-firearms", title: "FIREARMS", sub: "USA and global gun ownership and carry reciprocity", view: VIEW_US, icon: I.target },
    { id: "crime", group: "group-crime", title: "CRIME", sub: "U.S. crime rates by state, global homicide and organized crime rates, and maritime piracy incidents", view: VIEW_WORLD, icon: I.shield },
    { id: "history", group: "group-history-archaeology", title: "HISTORY & ARCHAEOLOGY", sub: "Ancient ruins, shipwrecks, battles, explorers and fossil sites", view: VIEW_WORLD, icon: I.column },
    { id: "environment", group: "group-environment-energy", title: "ENVIRONMENT & ENERGY", sub: "Pollution, nuclear disasters, fracking, Superfund and geoengineering", view: VIEW_WORLD, icon: I.factory },
    { id: "earth", group: "group-earth-oceans", title: "EARTH & OCEANS", sub: "Oceans, polar research, climate, biomes and geology", view: VIEW_WORLD, icon: I.wave },
    { id: "government", group: "group-government-infrastructure", title: "GOVERNMENT & INFRASTRUCTURE", sub: "Borders, government sites, native lands and drone no-fly zones", view: VIEW_US, icon: I.capitol },
    { id: "militias", group: "group-militias", title: "MILITIAS", sub: "National, statewide, local and inactive groups", view: VIEW_US, icon: I.group },
    { id: "population", group: "group-global-population", title: "POPULATION", sub: "US census population density by state", view: VIEW_US, icon: I.pop },
    { id: "paranormal", group: "group-paranormal", title: "PARANORMAL", sub: "UFO reports and Bigfoot sightings", view: VIEW_WORLD, icon: I.spark },
    {
      id: "manual",
      title: "EXPLORE MANUALLY",
      sub: "Begin with a clean globe",
      layers: [],
      view: null,
      icon: I.compass,
    },
  ];

  var hooks = { viewer: null, setLayer: null, phone: null, setBasemap: null, openGridTester: null, syncGridTester: null, syncLayers: null };
  var orbit = { heading: 0 };
  var box = null;
  var spinning = false;
  var spinFrame = 0;
  var spinLast = 0;
  var lastFocus = null;
  var openedAt = 0;
  var intro = { phase: "none", startedAt: 0, endedAt: 0, timer: 0, fromKm: 0, toKm: 0, landed: false };

  // Layers a row turns on: its own list, or every toggle in its sidebar group.
  function presetLayers(p) {
    if (p.layers) return p.layers.slice();
    var group = p.group && document.getElementById(p.group);
    if (!group) return [];
    var seen = {};
    var out = [];
    var buttons = group.querySelectorAll("[data-layer-toggle]");
    for (var i = 0; i < buttons.length; i += 1) {
      var key = buttons[i].dataset.layerToggle;
      if (!seen[key]) { seen[key] = true; out.push(key); }
    }
    return out;
  }

  function storeGet() {
    try { return root.localStorage.getItem(STORE_KEY) === "1"; } catch (e) { return false; }
  }
  function storeSet(on) {
    try {
      if (on) root.localStorage.setItem(STORE_KEY, "1");
      else root.localStorage.removeItem(STORE_KEY);
    } catch (e) { /* private mode: the choice just lasts this visit */ }
  }
  function reducedMotion() {
    return Boolean(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function svg(inner) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false">' + inner + "</svg>";
  }

  function layerChoices(p) {
    var group = p.group && document.getElementById(p.group);
    if (!group) return [];
    var seen = {};
    var out = [];
    var buttons = group.querySelectorAll("[data-layer-toggle]");
    for (var i = 0; i < buttons.length; i += 1) {
      var key = buttons[i].dataset.layerToggle;
      if (!key || seen[key]) continue;
      seen[key] = true;
      var nameEl = buttons[i].querySelector(".layer-name");
      var name = nameEl ? nameEl.textContent.replace(/\s+/g, " ").trim() : key;
      out.push({ key: key, name: name, title: buttons[i].getAttribute("title") || "" });
    }
    return out;
  }

  function escText(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // First switch in every category: ALL plus the category name. It turns every
  // layer in that category on, or off when they are already all on. It is not a
  // map layer, so it uses data-cat-all instead of data-layer-toggle.
  var CAT_MEMBER = "[data-layer-toggle], [data-xl-toggle], [data-sdr-toggle], [data-cf-toggle], [data-lc-toggle], [data-gn-toggle], [data-sim-toggle]";

  function categoryMembers(group) {
    return group ? group.querySelectorAll(CAT_MEMBER) : [];
  }
  function memberIsOn(btn) {
    return btn.getAttribute("aria-pressed") === "true";
  }
  // Disease and chemical simulators cannot stay on together with the nuke
  // simulator. The All switch follows the layers that can stay on together.
  function categoryAllOn(group) {
    var list = categoryMembers(group);
    var tracked = 0;
    var onCount = 0;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].hasAttribute("data-sim-toggle")) continue;
      tracked += 1;
      if (memberIsOn(list[i])) onCount += 1;
    }
    if (tracked) return onCount === tracked;
    var simOn = 0;
    for (i = 0; i < list.length; i += 1) if (memberIsOn(list[i])) simOn += 1;
    return list.length > 0 && simOn === list.length;
  }
  function setMember(btn, on) {
    if (memberIsOn(btn) === Boolean(on)) return;
    if (btn.hasAttribute("data-layer-toggle")) {
      var fn = root.GsaMap && root.GsaMap.setLayer;
      if (fn) fn(btn.getAttribute("data-layer-toggle"), Boolean(on), { fly: false });
      return;
    }
    btn.click();
  }
  function toggleCategory(groupId) {
    var group = document.getElementById(groupId);
    if (!group) return;
    var list = categoryMembers(group);
    if (!list.length) return;
    var turnOn = !categoryAllOn(group);
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (turnOn && list[i].hasAttribute("data-sim-toggle")) continue;
      setMember(list[i], turnOn);
    }
    syncCategoryAll();
  }
  function syncCategoryAll() {
    var groups = document.querySelectorAll(".rail .layer-group");
    var i, j;
    for (i = 0; i < groups.length; i += 1) {
      var group = groups[i];
      var list = categoryMembers(group);
      var tracked = 0;
      var onCount = 0;
      var anyOn = 0;
      for (j = 0; j < list.length; j += 1) {
        var pressed = memberIsOn(list[j]);
        if (pressed) anyOn += 1;
        if (list[j].hasAttribute("data-sim-toggle")) continue;
        tracked += 1;
        if (pressed) onCount += 1;
      }
      var allOn = tracked ? onCount === tracked : (list.length > 0 && anyOn === list.length);
      var buttons = document.querySelectorAll('[data-cat-all="' + group.id + '"], [data-welcome-cat-all="' + group.id + '"]');
      for (j = 0; j < buttons.length; j += 1) {
        buttons[j].classList.toggle("on", allOn);
        buttons[j].setAttribute("aria-pressed", allOn ? "true" : "false");
      }
      var counts = document.querySelectorAll('[data-cat-items="' + group.id + '"]');
      var itemLabel = (root.GsaLayerCounts && root.GsaLayerCounts.groupTotal)
        ? (function () { var n = root.GsaLayerCounts.groupTotal(group.id); return n != null ? root.GsaLayerCounts.fmt(n) : "—"; }())
        : "—";
      for (j = 0; j < counts.length; j += 1) {
        if (counts[j].textContent === "—" || counts[j].textContent === "–" || /^\d[\d,]*$/.test(counts[j].textContent)) {
          if (itemLabel !== "—" && counts[j].textContent !== itemLabel) counts[j].textContent = itemLabel;
        }
      }
    }
  }
  // ------------------------------------------------------------------ subcategory ALL
  // Bulk on/off for a subcategory runs a few layers per frame so heavy imagery groups
  // (43 NASA overlays) do not freeze the page, phones included.
  var SUB_BATCH = 1;
  var subJobs = new WeakMap();
  var subSeq = 0;
  var SUB_MEMBER = "[data-welcome-xl], [data-xl-toggle]";

  function subMembers(details) {
    if (!details) return [];
    return Array.prototype.filter.call(details.querySelectorAll(SUB_MEMBER), function (b) {
      return b.closest("details.welcome-xsub, details.gsx-sub") === details;
    });
  }
  function subKey(btn) {
    return btn.getAttribute("data-welcome-xl") || btn.getAttribute("data-xl-toggle");
  }
  function subLayerOn(btn) {
    var key = subKey(btn);
    if (root.GsaExtraLayers && root.GsaExtraLayers.isOn) return Boolean(root.GsaExtraLayers.isOn(key));
    return btn.getAttribute("aria-pressed") === "true";
  }
  function subState(details) {
    var list = subMembers(details);
    var on = 0;
    for (var i = 0; i < list.length; i += 1) if (subLayerOn(list[i])) on += 1;
    if (!list.length || on === 0) return "off";
    return on === list.length ? "on" : "mixed";
  }
  function paintSubAll(btn, state) {
    var on = state === "on";
    btn.classList.toggle("on", on);
    btn.classList.toggle("is-mixed", state === "mixed");
    btn.setAttribute("aria-checked", on ? "true" : state === "mixed" ? "mixed" : "false");
  }
  function syncSubAll() {
    var subs = document.querySelectorAll("details.welcome-xsub, details.gsx-sub");
    for (var i = 0; i < subs.length; i += 1) {
      var btn = subs[i].querySelector(":scope > summary > [data-sub-all]");
      if (btn) paintSubAll(btn, subState(subs[i]));
    }
  }
  function toggleSubAll(details) {
    if (!details) return;
    var list = subMembers(details);
    if (list.length < 2) return;
    var job = subJobs.get(details);
    if (job) job.cancelled = true;
    // All on -> turn all off. Off or partly on -> turn the rest on (like the category ALL switch).
    var turnOn = subState(details) !== "on";
    var keys = [];
    for (var i = 0; i < list.length; i += 1) {
      if (subLayerOn(list[i]) !== turnOn) keys.push(subKey(list[i]));
    }
    var mine = { cancelled: false, id: ++subSeq };
    subJobs.set(details, mine);
    var at = 0;
    function step() {
      if (mine.cancelled) return;
      var end = Math.min(keys.length, at + SUB_BATCH);
      for (; at < end; at += 1) {
        if (root.GsaExtraLayers) root.GsaExtraLayers.setActive(keys[at], turnOn);
      }
      syncSwitches();
      if (at < keys.length) root.setTimeout(step, 16);
      else subJobs.delete(details);
    }
    step();
  }
  // The sidebar has the same subcategories (details.gsx-sub). Add the switch there too.
  function installRailSubAll() {
    var subs = document.querySelectorAll(".rail details.gsx-sub");
    for (var i = 0; i < subs.length; i += 1) {
      var sum = subs[i].querySelector(":scope > summary");
      if (!sum || sum.querySelector("[data-sub-all]")) continue;
      var n = subMembers(subs[i]).length;
      if (n < 2) continue;
      var nameEl = sum.querySelector("span");
      sum.insertAdjacentHTML("beforeend", subAllSwitch(nameEl ? nameEl.textContent.trim() : "this group", n));
    }
    syncSubAll();
  }
  if (!installRailSubAll.bound) {
    installRailSubAll.bound = true;
    // Capture phase, so the <summary> default (fold / unfold) never runs for a switch tap.
    document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest(".rail [data-sub-all]");
      if (!b) return;
      ev.preventDefault();
      ev.stopPropagation();
      toggleSubAll(b.closest("details"));
    }, true);
  }

  function allRailButton(groupId, title) {
    return '<button type="button" class="layer" data-cat-all="' + escText(groupId) + '" aria-pressed="false" title="Turns every layer in this category on or off">' +
      '<span class="layer-name"><span class="swatch" style="background:#e2e8f0"></span> ' + escText("ALL " + title) + '</span>' +
      '<span class="layer-meta"><em data-cat-items="' + escText(groupId) + '">—</em><span class="switch" aria-hidden="true"></span></span></button>';
  }
  function allPickerButton(p) {
    // Simulators run one at a time, so this category has no master switch.
    if (!p || !p.group || p.id === "simulators") return "";
    return '<button type="button" class="welcome-cat-all" data-welcome-cat-all="' + escText(p.group) + '" aria-pressed="false" title="Turns every layer in this category on or off">' +
      '<span class="welcome-layer-name">' + escText("ALL " + p.title) + '</span>' +
      '<em class="welcome-xl-count" data-cat-items="' + escText(p.group) + '">—</em>' +
      '<span class="switch" aria-hidden="true"></span></button>';
  }
  function installCategoryAll() {
    var groups = document.querySelectorAll(".rail .layer-group");
    var i;
    for (i = 0; i < groups.length; i += 1) {
      var g = groups[i];
      if (g.id === "group-simulators") continue;
      // No ALL FLAT EARTH master switch (Will, Dec 16 2026).
      if (g.id === "group-flat-earth") continue;
      if (g.querySelector("[data-cat-all]")) continue;
      var span = g.querySelector(".layer-group-head span");
      var title = span ? span.textContent.replace(/\s+/g, " ").trim() : "LAYERS";
      var summary = g.querySelector("summary");
      if (!summary) continue;
      summary.insertAdjacentHTML("afterend", allRailButton(g.id, title));
    }
    if (!installCategoryAll.bound) {
      installCategoryAll.bound = true;
      document.addEventListener("click", function (ev) {
        var b = ev.target && ev.target.closest && ev.target.closest("[data-cat-all]");
        if (!b) return;
        ev.preventDefault();
        toggleCategory(b.getAttribute("data-cat-all"));
      });
    }
  }

  // One ALL switch on each subcategory header (2+ layers), like the category ALL switches.
  function subAllSwitch(name, n) {
    if (n < 2) return "";
    return '<button type="button" class="sub-all" data-sub-all role="switch" aria-checked="false" aria-label="Turn every layer in ' + escText(name) + ' on or off" title="Turns every layer in this group on or off">' +
      '<span class="switch" aria-hidden="true"></span></button>';
  }

  // EXTRA LAYERS (extra-layers.js): the sidebar group's layers as one flat list, each
  // layer with its own switch (data-welcome-xl). Read from the page like the rest.
  function xlChoices(p) {
    var group = p.group && document.getElementById(p.group);
    if (!group) return "";
    // Flat list: every layer in the category is shown directly, with no nested
    // collapsible subcategory (▸) headers. The former subcategory name stays on
    // each row as data-welcome-sub so the search box can still match it.
    var buttons = group.querySelectorAll("[data-xl-toggle]");
    var html = "";
    for (var j = 0; j < buttons.length; j += 1) {
      var key = buttons[j].getAttribute("data-xl-toggle");
      var nameEl = buttons[j].querySelector(".layer-name");
      var name = nameEl ? nameEl.textContent.replace(/\s+/g, " ").trim() : key;
      html += '<button type="button" class="welcome-xl" data-welcome-xl="' + escText(key) + '" data-welcome-sub="' + escText(buttons[j].getAttribute("data-xl-sub") || "") + '" aria-pressed="false" title="' + escText(buttons[j].getAttribute("title") || "") + '">' +
        '<span class="welcome-layer-name">' + escText(name) + '</span><em class="welcome-xl-count" data-xl-count="' + escText(key) + '">—</em>' +
        '<span class="switch" aria-hidden="true"></span></button>' +
        '<div class="gsx-note" data-xl-note="' + escText(key) + '" hidden></div>';
    }
    return html;
  }

  // One search box for every layer in every category (old and new).
  var filterSaved = null;
  function showSoonToast(name) {
    var label = String(name || "This simulator").replace(/\s+/g, " ").trim();
    var t = document.getElementById("gsa-coming-soon-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "gsa-coming-soon-toast";
      t.className = "gsa-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = label + " is coming soon.";
    t.hidden = false;
    clearTimeout(showSoonToast.timer);
    showSoonToast.timer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function applyFilter(q) {
    if (!box) return;
    var words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
    var cats = box.querySelectorAll(".welcome-cat");
    var out = box.querySelector("[data-welcome-filter-n]");
    var rest = box.querySelectorAll(".welcome-list > .welcome-row, .welcome-list > .welcome-section");
    var i, j;
    if (!words.length) {
      box.classList.remove("is-filtering");
      var hidden = box.querySelectorAll(".welcome-hide");
      for (i = 0; i < hidden.length; i += 1) hidden[i].classList.remove("welcome-hide");
      if (filterSaved) {
        for (i = 0; i < filterSaved.length; i += 1) {
          var rec = filterSaved[i];
          if (rec.node.tagName === "DETAILS") rec.node.open = rec.open;
          else { rec.node.hidden = rec.hidden; }
          if (rec.head) rec.head.setAttribute("aria-expanded", rec.hidden ? "false" : "true");
        }
        filterSaved = null;
      }
      if (out) out.textContent = "";
      return;
    }
    if (!filterSaved) {
      filterSaved = [];
      var drops = box.querySelectorAll(".welcome-drop");
      for (i = 0; i < drops.length; i += 1) filterSaved.push({ node: drops[i], hidden: drops[i].hidden, head: drops[i].parentNode.querySelector("[data-welcome-toggle]") });
      var subsAll = box.querySelectorAll(".welcome-xsub");
      for (i = 0; i < subsAll.length; i += 1) filterSaved.push({ node: subsAll[i], open: subsAll[i].open });
    }
    box.classList.add("is-filtering");
    for (i = 0; i < rest.length; i += 1) rest[i].classList.add("welcome-hide");
    var total = 0;
    for (i = 0; i < cats.length; i += 1) {
      var head = cats[i].querySelector("[data-welcome-toggle]");
      var strong = head && head.querySelector("strong");
      var catName = strong ? strong.textContent.toLowerCase() : "";
      var drop = cats[i].querySelector(".welcome-drop");
      var hits = 0;
      var layers = cats[i].querySelectorAll("[data-welcome-layer], [data-welcome-soon], [data-welcome-hz], [data-welcome-xl], [data-welcome-sdr], [data-welcome-cf], [data-welcome-lc], [data-welcome-gn], [data-welcome-cat-all], [data-lc-allusa]");
      for (j = 0; j < layers.length; j += 1) {
        var sub = layers[j].closest(".welcome-xsub");
        var subName = (sub && sub.getAttribute("data-welcome-sub")) || layers[j].getAttribute("data-welcome-sub") || "";
        var subText = (head && head.querySelector("em") && head.querySelector("em").textContent) || "";
        var hay = (layers[j].textContent + " " + catName + " " + subText + " " + subName + " " + (layers[j].getAttribute("title") || "")).toLowerCase();
        var ok = words.every(function (w) { return hay.indexOf(w) !== -1; });
        layers[j].classList.toggle("welcome-hide", !ok);
        if (ok) hits += 1;
      }
      var subs = cats[i].querySelectorAll(".welcome-xsub");
      for (j = 0; j < subs.length; j += 1) {
        var n = subs[j].querySelectorAll("[data-welcome-xl]:not(.welcome-hide)").length;
        subs[j].classList.toggle("welcome-hide", n === 0);
        subs[j].open = n > 0;
      }
      cats[i].classList.toggle("welcome-hide", hits === 0);
      if (drop) drop.hidden = hits === 0;
      if (head) head.setAttribute("aria-expanded", hits ? "true" : "false");
      total += hits;
    }
    var sec = box.querySelector(".welcome-section");
    if (sec) sec.classList.remove("welcome-hide");
    if (out) out.textContent = total ? total + (total === 1 ? " match" : " matches") : "No matches";
  }


  // Flat earth layers without the FLAT EARTH category (Will, Dec 16 2026). The rows keep the
  // same attributes as before (data-welcome-layer / data-welcome-cat-all), so the switches,
  // the ALL FLAT EARTH master switch and the search behave exactly as before.
  var FE_ICONS = {
    "seasons": '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><path d="M12 7.5c2.5 0 4 1.2 4 2.5" stroke-linecap="round"/>',
    "fe-antarctic": '<circle cx="12" cy="9" r="3.4"/><path d="M12 2.6v1.6M5.4 9H3.8M20.2 9h-1.6M7.3 4.3l1.1 1.1M16.7 4.3l-1.1 1.1" stroke-linecap="round"/><path d="M3 15.5c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1M3 19.5c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1" stroke-linecap="round"/>',
    "flight-paths": '<circle cx="4.5" cy="18.5" r="1.8"/><circle cx="19.5" cy="5.5" r="1.8"/><path d="M6 17C8 9.5 12 6.5 17.8 6.2" stroke-dasharray="2 1.6" stroke-linecap="round"/><path d="M5.5 8.5c3 .5 5 2 6.5 4.5 1.3 2.2 3.5 3.6 6.5 4" stroke-linecap="round"/>',
    "fe-airmap": '<path d="M12 2.8c-1 0-1.6 1-1.6 2.4v3.2L3 12.6v2l7.4-2.2v4.3l-2.3 1.6v1.5l3.9-1.1 3.9 1.1v-1.5l-2.3-1.6v-4.3l7.4 2.2v-2l-7.4-4.2V5.2c0-1.4-.6-2.4-1.6-2.4z" stroke-linejoin="round"/>',
    "fe-rim": '<circle cx="12" cy="12" r="9"/><path d="M6.5 14.5c1.5-2 3-1 4.5-2.5s2-3.5 4-3" stroke-linecap="round"/><path d="M8 9.5l1 1M14.5 15l1 1" stroke-linecap="round"/><circle cx="15.5" cy="8" r="1"/>',
    "fe-bedford": '<path d="M3 14h18M3 17.5h18" stroke-linecap="round"/><path d="M7 6v8M12 6v8M17 6v8" stroke-linecap="round"/><path d="M5 6h14" stroke-linecap="round"/>',
    "fe-chicago": '<path d="M3 20h18" stroke-linecap="round"/><path d="M4.5 20v-7h3v7M9 20V6h3.5v14M14 20V9h3v11M18.5 20v-5H21v5"/><path d="M10.75 3.2V6"/>',
    "fe-ruler": '<path d="M3.5 15.5 15.5 3.5l5 5-12 12z" stroke-linejoin="round"/><path d="M7 12l1.8 1.8M9.5 9.5l2.6 2.6M12 7l1.8 1.8M14.5 4.5l2.6 2.6" stroke-linecap="round"/>',
    "fe-sightline": '<path d="M2.5 17c1.6 0 1.6 1 3.2 1s1.6-1 3.2-1 1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.2 1 1.6-1 3.1-1" stroke-linecap="round"/><path d="M4 15V7M20 15v-5" stroke-linecap="round"/><path d="M4 7.5 20 10.5" stroke-dasharray="2 1.6" stroke-linecap="round"/><circle cx="4" cy="7" r="1.4"/>',
    "fe-eclipse": '<circle cx="9" cy="12" r="6.5"/><path d="M14.6 6.6a6.5 6.5 0 0 1 0 10.8" /><circle cx="17" cy="12" r="4" stroke-dasharray="1.6 1.4"/>',
    "fe-gyro": '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.2"/><path d="M12 2v20" stroke-linecap="round"/><path d="M17.5 4.5l1.6 1.6-2.2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    "fe-balloon": '<path d="M12 2.8a5.2 5.2 0 0 1 5.2 5.2c0 3.4-3.2 6.2-5.2 7.4-2-1.2-5.2-4-5.2-7.4A5.2 5.2 0 0 1 12 2.8z" stroke-linejoin="round"/><path d="M10.6 15.6 11 17.5h2l.4-1.9M11.2 17.5h1.6v1.8h-1.6z" stroke-linejoin="round"/><path d="M2.5 21.2c3-1.4 6.2-2 9.5-2s6.5.6 9.5 2" stroke-linecap="round"/>',
    "fe-eratosthenes": '<circle cx="6" cy="6" r="2.4"/><path d="M3 20h18" stroke-linecap="round"/><path d="M9 20V9M17 20v-7" stroke-linecap="round"/><path d="M9 9 4.2 4.2M17 13 9.5 5.5" stroke-dasharray="1.5 1.5"/><path d="M9 16.5h3.5" stroke-linecap="round"/>',
    "fe-foucault": '<path d="M4 4h16" stroke-linecap="round"/><path d="M12 4 8.5 15.5"/><circle cx="8" cy="17.3" r="2"/><path d="M13.5 19.5c2.5 1 5.5.5 7-1.5" stroke-linecap="round"/><path d="M20.5 18v-2.2h-2.2" stroke-linecap="round"/>',
    "fe-gleason": '<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" stroke-linejoin="round"/><path d="M5 17a3 3 0 0 1 3-3h11"/><circle cx="12" cy="9.5" r="3"/><path d="M9 9.5h6M12 6.5v6"/>',
    "fe-polaris": '<path d="M12 2.8l1.9 5.3 5.3 1.9-5.3 1.9L12 17.2l-1.9-5.3L4.8 10l5.3-1.9z" stroke-linejoin="round"/><path d="M4 21h16" stroke-linecap="round"/><path d="M8 21a4 4 0 0 1 2.6-3.7"/>',
    "fe-south-flights": '<path d="M3 11.5 21 4l-4.5 16-4-6.5z" stroke-linejoin="round"/><path d="M12.5 13.5 21 4"/>',
    "fe-stars": '<circle cx="12" cy="12" r="2"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5M12 18.5A6.5 6.5 0 0 1 5.5 12" stroke-linecap="round"/><path d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5M12 21.5A9.5 9.5 0 0 1 2.5 12" stroke-linecap="round"/>',
    "fe-spotlights": '<circle cx="8" cy="9" r="3"/><path d="M8 3.2v1.4M2.2 9h1.4M3.9 4.9l1 1M12.1 4.9l-1 1" stroke-linecap="round"/><path d="M20.5 12.5a4.5 4.5 0 1 1-4.8-6.3 3.6 3.6 0 0 0 4.8 6.3z" stroke-linejoin="round"/><path d="M5 14.5 3.5 21M11 14.5l1.5 6.5M15 17.5 13.5 21M20 17.5l1 3.5" stroke-linecap="round" stroke-dasharray="1.5 1.5"/>'
  };
  var FE_DEFAULT_ICON = '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5S14.5 18.1 12 20.5C9.5 18.1 8.2 15.2 8.2 12S9.5 5.9 12 3.5z"/>';
  function feRow(attrs, icon, name, sub, title) {
    return '<button type="button" class="welcome-row welcome-sim-layer ng-fe-row" data-welcome-preset="flat-earth" ' + attrs + ' aria-pressed="false"' +
      (title ? ' title="' + escText(title) + '"' : "") + ">" +
      '<span class="welcome-icon">' + svg(icon) + "</span>" +
      '<span class="welcome-text"><strong>' + escText(name) + "</strong>" + (sub ? "<em>" + escText(sub) + "</em>" : "") + "</span>" +
      '<span class="switch" aria-hidden="true"></span></button>';
  }
  function flatEarthRows() {
    var p = PRESETS.filter(function (x) { return x.id === "flat-earth"; })[0];
    if (!p || !p.group || !document.getElementById(p.group)) return "";
    // No ALL FLAT EARTH master switch (Will, Dec 16 2026).
    var html = "";
    layerChoices(p).forEach(function (item) {
      html += feRow('data-welcome-layer="' + escText(item.key) + '"', FE_ICONS[item.key] || FE_DEFAULT_ICON, item.name, item.title, item.title);
    });
    return '<div class="welcome-cat"><div class="welcome-drop">' + html + "</div></div>";
  }

  function build() {
    if (box) return box;
    box = document.getElementById("welcome");
    if (!box) return null;
    var list = box.querySelector("[data-welcome-list]");
    var row = function (p, i) {
      var switched = p.layers && p.layers.length;
      var tail = switched
        ? '<span class="switch" aria-hidden="true"></span>'
        : '<span class="welcome-arrow" aria-hidden="true">→</span>';
      return '<button type="button" class="welcome-row' + (i === 0 ? " is-primary" : "") + '" data-welcome-preset="' + p.id + '"' +
        (switched ? ' aria-pressed="false"' : '') + '>' +
        '<span class="welcome-icon">' + svg(p.icon) + "</span>" +
        '<span class="welcome-text"><strong>' + p.title.replace(/&/g, "&amp;") + "</strong><em>" + p.sub + "</em></span>" +
        tail + "</button>";
    };
    var simLayerButton = function (item) {
      var soon = Boolean(item.soon);
      var attr = soon
        ? 'data-welcome-soon="' + escText(item.key) + '" aria-disabled="true"'
        : item.hz
          ? 'data-welcome-hz="' + escText(item.hz) + '" aria-pressed="false"'
          : 'data-welcome-layer="' + escText(item.key) + '" aria-pressed="false"';
      return '<button type="button" class="welcome-row welcome-sim-layer" data-welcome-preset="simulators" ' + attr + ">" +
        '<span class="welcome-icon">' + svg(item.icon) + "</span>" +
        '<span class="welcome-text"><strong>' + escText(item.name) +
        (soon ? ' <span class="coming-soon-tag">COMING SOON</span>' : "") +
        "</strong><em>" + escText(item.sub) + "</em></span>" +
        '<span class="switch' + (soon ? " is-disabled" : "") + '" aria-hidden="true"></span></button>';
    };
    var cat = function (p) {
      var choices = layerChoices(p);
      var items;
      if (p.id === "simulators") {
        items = [
          { key: "effects", name: "NUKE SIMULATOR", sub: "Interactive blast radius and fallout simulator", icon: I.nuke },
          { key: "disease-sim", hz: "disease", name: "DISEASE SIMULATOR", sub: "Pick a disease and place it on the map", icon: I.virus },
          { key: "chem-bio-sim", hz: "chembio", name: "CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR", sub: "Pick a chemical or biological agent and place it on the map", icon: I.chem },
          { key: "tornado-sim", hz: "tornado", name: "TORNADO SIMULATOR", sub: "Pick a strength and path, then watch it move with deaths and damage", icon: I.tornado },
          { key: "asteroid-sim", hz: "asteroid", name: "ASTEROID SIMULATOR", sub: "Pick a size, click the impact point, and watch the blast rings", icon: I.asteroid },
          { key: "volcano-sim", hz: "volcano", name: "VOLCANO SIMULATOR", sub: "Pick a volcano and a wind, then watch the ash spread", icon: I.volcano },
          { key: "wildfire-sim", hz: "wildfire", name: "WILDFIRE SIMULATOR", sub: "Click an assumed fire start and watch the outline grow", icon: I.wildfire },
          { key: "hurricane-sim", hz: "hurricane", name: "HURRICANE SIMULATOR", sub: "Click a coast and watch the surge, highest to the right of the track", icon: I.hurricane },
          { key: "flood-sim", hz: "flood", name: "FLOOD & SEA-LEVEL RISE", sub: "Click a coastal window and set a water level above today's high water", icon: I.flood },
          { key: "dambreak-sim", hz: "dambreak", name: "DAM BREAK", sub: "Click above a valley and watch the water follow the slope", icon: I.dambreak },
          { key: "earthquake-sim", hz: "earthquake", name: "EARTHQUAKE SIMULATOR", sub: "Pick a historical or future earthquake and watch the seismic waves and shaking", icon: I.earthquake }
        ].map(simLayerButton).join("");
      } else {
        items = choices.map(function (item) {
          var titleAttr = item.title ? ' title="' + escText(item.title) + '"' : "";
          var row = '<button type="button" data-welcome-layer="' + item.key + '" data-welcome-preset="' + p.id + '" aria-pressed="false"' + titleAttr + '>' +
            '<span class="welcome-layer-name">' + item.name.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>" +
            '<em class="welcome-xl-count" data-count="' + escText(item.key) + '">—</em>' +
            '<span class="switch" aria-hidden="true"></span></button>';
          if (item.key === "sky") row += '<p class="sw-note" data-sky-note="sky" hidden></p>';
          return row;
        }).join("");
      }
      // No ALL FLAT EARTH master switch (Will, Dec 16 2026).
      items = (p.id === "flat-earth" ? "" : allPickerButton(p)) + items;
      items += xlChoices(p);
      if (p.sdr) items += root.GsaSdr && root.GsaSdr.pickerHtml ? root.GsaSdr.pickerHtml() : "";
      if (p.community) items += root.GsaCommunity && root.GsaCommunity.pickerHtml ? root.GsaCommunity.pickerHtml() : "";
      if (p.livecams) items += root.GsaLiveCams && root.GsaLiveCams.pickerHtml ? root.GsaLiveCams.pickerHtml() : "";
      if (p.news) items += root.GsaNews && root.GsaNews.pickerHtml ? root.GsaNews.pickerHtml() : "";
      return '<div class="welcome-cat' + (p.sdr ? " welcome-sdr-cat" : "") + (p.community ? " welcome-community-cat" : "") + (p.livecams ? " welcome-livecams-cat" : "") + (p.news ? " welcome-news-cat" : "") + '">' +
        '<button type="button" class="welcome-row is-category" data-welcome-toggle="' + p.id + '" aria-expanded="false">' +
        '<span class="welcome-icon">' + svg(p.icon) + "</span>" +
        '<span class="welcome-text"><strong>' + p.title.replace(/&/g, "&amp;") + "</strong><em>" + p.sub + "</em></span>" +
        '<span class="welcome-arrow" aria-hidden="true">▾</span></button>' +
        '<div class="welcome-drop" hidden>' + items + "</div></div>";
    };
    var cats = PRESETS.filter(function (p) { var g = p.group && document.getElementById(p.group); return p.group && !p.sdr && !p.community && !p.featured && !(g && g.hidden); });
    var simPreset = PRESETS.filter(function (p) { return p.id === "simulators"; })[0];
    var simRow = simPreset ? '<div class="welcome-cats welcome-sims">' + cat(simPreset) + "</div>" : "";
    var sdrPreset = PRESETS.filter(function (p) { return p.sdr; })[0];
    var sdrRow = sdrPreset ? '<div class="welcome-cats welcome-sdr">' + cat(sdrPreset) + "</div>" : "";
    var communityPreset = PRESETS.filter(function (p) { return p.community; })[0];
    var communityRow = communityPreset ? '<div class="welcome-cats welcome-sdr welcome-community">' + cat(communityPreset) + "</div>" : "";
    var gridRow = '<button type="button" class="welcome-row" data-welcome-grid="1">' +
      '<span class="welcome-icon">' + svg(I.web) + "</span>" +
      '<span class="welcome-text"><strong>INTERNET GRID STATUS</strong><em>Check which bank, government, military and infrastructure websites are up or down</em></span>' +
      '<span class="welcome-arrow" aria-hidden="true">→</span></button>';
    var filter = '<div class="welcome-filter"><input type="search" data-welcome-filter placeholder="Search all layers" aria-label="Search all layers" autocomplete="off" spellcheck="false">' +
      '<span data-welcome-filter-n aria-live="polite"></span></div>';
    var regions = '<p class="welcome-section">REGIONS</p><div class="welcome-regions" role="group" aria-label="Map regions">' +
      REGIONS.map(function (r) {
        return '<button type="button" class="welcome-region" data-welcome-region="' + r.id + '" aria-pressed="false">' + r.name + "</button>";
      }).join("") + "</div>";
    // No Globe: only the FLAT EARTH category, opened. No regions, simulators or grid tester.
    list.innerHTML = filter +
      // MESSAGE BOARD (board.js): one switch for everyone's topic pins.
      '<p class="welcome-section">MESSAGE BOARD</p><div class="welcome-cats">' +
      '<button type="button" class="welcome-row welcome-sim-layer" data-welcome-preset="board" data-welcome-layer="board" aria-pressed="false">' +
      '<span class="welcome-icon">' + svg('<path d="M4 5.5h16v10H10l-4.5 3.8V15.5H4z"/><path d="M8 9.5h8M8 12.5h5"/>') + "</span>" +
      '<span class="welcome-text"><strong>MESSAGE BOARD</strong><em>Discussion pins from everyone. Tap the map to start a topic at that spot.</em></span>' +
      '<span class="switch" aria-hidden="true"></span></button></div>' +
      // No categories (Will, Dec 16 2026): the flat earth layers are one flat list,
      // each row styled like the MESSAGE BOARD row (icon tile, name, description, switch).
      '<div class="welcome-cats ng-fe-flat">' + flatEarthRows() + "</div>";
    list.addEventListener("click", function (event) {
      // A tap that stopped the dive must not land on a row of the picker that opened
      // under the same finger, so rows ignore clicks for a moment after opening.
      var subBtn = event.target.closest("[data-sub-all]");
      if (subBtn) {
        // A switch inside <summary>: never let the tap fold or unfold the group.
        event.preventDefault();
        event.stopPropagation();
        stopSpin();
        toggleSubAll(subBtn.closest("details"));
        return;
      }
      if (root.performance.now() - openedAt < 450) return;
      var regionBtn = event.target.closest("[data-welcome-region]");
      if (regionBtn) {
        flyRegion(regionBtn.getAttribute("data-welcome-region"));
        close();
        return;
      }
      // The SDR category's own controls are handled by sdr-popup.js.
      if (event.target.closest("[data-sdr-ui], [data-welcome-sdr], [data-cf-ui], [data-welcome-cf]")) { stopSpin(); return; }
      var allBtn = event.target.closest("[data-welcome-cat-all]");
      if (allBtn) {
        stopSpin();
        toggleCategory(allBtn.getAttribute("data-welcome-cat-all"));
        return;
      }
      var gridBtn = event.target.closest("[data-welcome-grid]");
      if (gridBtn) {
        if (typeof hooks.openGridTester === "function") hooks.openGridTester();
        return;
      }
      var hzBtn = event.target.closest("[data-welcome-hz]");
      if (hzBtn) {
        stopSpin();
        if (root.GsaHazardSim) {
          var hzOn = !root.GsaHazardSim.isOn(hzBtn.dataset.welcomeHz);
          root.GsaHazardSim.setActive(hzBtn.dataset.welcomeHz, hzOn);
          // The docked card covers the left of the map, and on a phone it covers the map.
          // Leave it open and the first click never places a case.
          if (hzOn) close();
        }
        syncSwitches();
        return;
      }
      var usaBtn = event.target.closest("[data-lc-allusa]");
      if (usaBtn) {
        stopSpin();
        if (root.GsaLiveCams && root.GsaLiveCams.setAllUsa) {
          root.GsaLiveCams.setAllUsa(!root.GsaLiveCams.isAllUsaOn());
        }
        syncSwitches();
        return;
      }
      var gnBtn = event.target.closest("[data-welcome-gn]");
      if (gnBtn) {
        stopSpin();
        if (root.GsaNews) root.GsaNews.setActive(!root.GsaNews.isOn());
        syncSwitches();
        return;
      }
      if (event.target.closest("[data-gn-ui]")) return;
      var lcBtn = event.target.closest("[data-welcome-lc]");
      if (lcBtn) {
        stopSpin();
        if (root.GsaLiveCams) root.GsaLiveCams.setActive(lcBtn.dataset.welcomeLc, !root.GsaLiveCams.isOn(lcBtn.dataset.welcomeLc));
        syncSwitches();
        return;
      }
      if (event.target.closest("[data-lc-ui]")) return;
      var xlBtn = event.target.closest("[data-welcome-xl]");
      if (xlBtn) {
        stopSpin();
        if (root.GsaExtraLayers) root.GsaExtraLayers.setActive(xlBtn.dataset.welcomeXl, !root.GsaExtraLayers.isOn(xlBtn.dataset.welcomeXl));
        syncSwitches();
        return;
      }
      if (event.target.closest(".welcome-xsub > summary, .gsx-note, .sw-note, .welcome-filter")) return;
      var soonBtn = event.target.closest("[data-welcome-soon]");
      if (soonBtn) {
        stopSpin();
        showSoonToast(soonBtn.querySelector("strong") ? soonBtn.querySelector("strong").childNodes[0].textContent : "This simulator");
        return;
      }
      var layerBtn = event.target.closest("[data-welcome-layer]");
      if (layerBtn) {
        chooseLayer(layerBtn.dataset.welcomePreset, layerBtn.dataset.welcomeLayer);
        return;
      }
      var toggle = event.target.closest("[data-welcome-toggle]");
      if (toggle) {
        toggleDrop(toggle);
        return;
      }
      var picked = event.target.closest("[data-welcome-preset]");
      if (picked && !picked.closest(".welcome-drop")) choose(picked.dataset.welcomePreset);
    });
    var filterInput = list.querySelector("[data-welcome-filter]");
    if (filterInput) {
      filterInput.addEventListener("input", function () { applyFilter(filterInput.value); });
      filterInput.addEventListener("keydown", function (event) {
        if (event.key === "Escape") { event.stopPropagation(); filterInput.value = ""; applyFilter(""); }
      });
    }
    var closers = box.querySelectorAll("[data-welcome-close]");
    for (var c = 0; c < closers.length; c += 1) {
      closers[c].addEventListener("click", function () { close(); });
    }
    var check = box.querySelector("[data-welcome-dismiss]");
    check.addEventListener("change", function () { storeSet(check.checked); });
    if (root.GsaLayerCounts && root.GsaLayerCounts.apply) root.GsaLayerCounts.apply();
    return box;
  }

  function isOpen() {
    return Boolean(box && !box.hidden);
  }

  function open(opts) {
    if (!build()) return;
    var check = box.querySelector("[data-welcome-dismiss]");
    check.checked = storeGet();
    lastFocus = document.activeElement;
    box.hidden = false;
    openedAt = root.performance.now();
    if (opts && opts.fade && !reducedMotion()) {
      box.classList.add("is-entering");
      void box.offsetWidth; // start the fade from the hidden state
      box.classList.remove("is-entering");
    }
    document.body.classList.add("welcome-open");
    // Desktop keeps the picker on the left. A phone keeps the centered popup.
    // It stays until the close control. Layer switches do not dismiss it.
    var phone = typeof hooks.phone === "function" && hooks.phone();
    var dock = !phone && !(opts && opts.dock === false);
    box.classList.toggle("is-docked", dock);
    var home = box.querySelector("[data-welcome-home]");
    var grid = document.getElementById("grid-tester");
    if (home) home.hidden = false;
    if (grid) grid.hidden = true;
    box.setAttribute("aria-labelledby", "welcome-title");
    if (home) home.scrollTop = 0;
    var first = box.querySelector(".welcome-row");
    if (first && !(opts && opts.noFocus)) {
      try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
    }
    if (opts && opts.spin) startSpin();
    if (typeof hooks.syncGridTester === "function") hooks.syncGridTester();
    if (typeof hooks.syncLayers === "function") hooks.syncLayers();
    syncSwitches();
  }

  function close() {
    stopSpin();
    endIntro("closed");
    if (box) box.classList.remove("is-docked");
    if (!box || box.hidden) {
      if (typeof hooks.syncLayers === "function") hooks.syncLayers();
      return;
    }
    box.hidden = true;
    document.documentElement.classList.remove("welcome-pending");
    document.body.classList.remove("welcome-open");
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    if (typeof hooks.syncGridTester === "function") hooks.syncGridTester();
    if (typeof hooks.syncLayers === "function") hooks.syncLayers();
  }

  function viewer() {
    return typeof hooks.viewer === "function" ? hooks.viewer() : hooks.viewer;
  }

  function toggleDrop(button) {
    var cat = button.closest(".welcome-cat");
    var drop = cat && cat.querySelector(".welcome-drop");
    if (!drop) return;
    var open = drop.hidden;
    var drops = box.querySelectorAll(".welcome-drop");
    for (var i = 0; i < drops.length; i += 1) {
      drops[i].hidden = true;
      var head = drops[i].parentNode.querySelector("[data-welcome-toggle]");
      if (head) head.setAttribute("aria-expanded", "false");
    }
    drop.hidden = !open;
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function layerOn(key) {
    var side = document.querySelector('[data-layer-toggle="' + key + '"]');
    return Boolean(side && side.getAttribute("aria-pressed") === "true");
  }

  // Mirror the sidebar switches. The picker stays open either way.
  function syncSwitches() {
    syncSubAll();
    if (!box) return;
    var layers = box.querySelectorAll("[data-welcome-layer]");
    for (var i = 0; i < layers.length; i += 1) {
      var on = layerOn(layers[i].dataset.welcomeLayer);
      layers[i].classList.toggle("on", on);
      layers[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var xl = box.querySelectorAll("[data-welcome-xl]");
    for (var x = 0; x < xl.length; x += 1) {
      var xon = Boolean(root.GsaExtraLayers && root.GsaExtraLayers.isOn(xl[x].dataset.welcomeXl));
      xl[x].classList.toggle("on", xon);
      xl[x].setAttribute("aria-pressed", xon ? "true" : "false");
    }
    if (root.GsaSdr && root.GsaSdr.render) root.GsaSdr.render();
    if (root.GsaCommunity && root.GsaCommunity.render) root.GsaCommunity.render();
    if (root.GsaLiveCams && root.GsaLiveCams.render) root.GsaLiveCams.render();
    var hz = box.querySelectorAll("[data-welcome-hz]");
    for (var h = 0; h < hz.length; h += 1) {
      var hon = Boolean(root.GsaHazardSim && root.GsaHazardSim.isOn(hz[h].dataset.welcomeHz));
      hz[h].classList.toggle("on", hon);
      hz[h].setAttribute("aria-pressed", hon ? "true" : "false");
    }
    var rows = box.querySelectorAll(".welcome-row[data-welcome-preset]");
    for (var r = 0; r < rows.length; r += 1) {
      if (!rows[r].querySelector(".switch")) continue;
      // MESSAGE BOARD is a single-layer row, already mirrored above; it is not a preset.
      if (rows[r].hasAttribute("data-welcome-layer")) continue;
      if (rows[r].hasAttribute("data-welcome-soon") || rows[r].hasAttribute("data-welcome-hz")) continue;
      var preset = PRESETS.filter(function (p) { return p.id === rows[r].dataset.welcomePreset; })[0];
      var keys = preset ? presetLayers(preset) : [];
      var allOn = keys.length > 0;
      for (var k = 0; k < keys.length; k += 1) {
        if (!layerOn(keys[k])) allOn = false;
      }
      rows[r].classList.toggle("on", allOn);
      rows[r].setAttribute("aria-pressed", allOn ? "true" : "false");
    }
    syncCategoryIcons();
  }

  // Green icon tile when any layer in that category is on. An open category
  // with nothing on paints that same tile red in CSS.
  function categoryHasOn(cat) {
    return Boolean(cat.querySelector(
      "[data-welcome-layer][aria-pressed='true'], [data-welcome-xl][aria-pressed='true'], " +
      "[data-welcome-sdr][aria-pressed='true'], [data-welcome-cf][aria-pressed='true'], " +
      "[data-welcome-lc][aria-pressed='true'], [data-welcome-hz][aria-pressed='true'], " +
      "[data-welcome-layer].on, [data-welcome-xl].on, [data-welcome-sdr].on, [data-welcome-cf].on, [data-welcome-lc].on, [data-welcome-gn].on, [data-welcome-hz].on"
    ));
  }
  function syncCategoryIcons() {
    syncCategoryAll();
    if (!box) return;
    var cats = box.querySelectorAll(".welcome-cat");
    var i, r;
    for (i = 0; i < cats.length; i += 1) {
      var head = cats[i].querySelector(".welcome-row.is-category");
      if (head) head.classList.toggle("is-active", categoryHasOn(cats[i]));
    }
    var subs = box.querySelectorAll(".welcome-xsub");
    for (i = 0; i < subs.length; i += 1) {
      subs[i].classList.toggle("is-active", Boolean(subs[i].querySelector(
        "[data-welcome-xl].on, [data-welcome-xl][aria-pressed='true']"
      )));
    }
    var rows = box.querySelectorAll(".welcome-row[data-welcome-preset]");
    for (r = 0; r < rows.length; r += 1) {
      if (rows[r].hasAttribute("data-welcome-soon") || rows[r].hasAttribute("data-welcome-hz")) continue;
      var preset = PRESETS.filter(function (p) { return p.id === rows[r].dataset.welcomePreset; })[0];
      var keys = preset ? presetLayers(preset) : [];
      var any = false;
      var k;
      for (k = 0; k < keys.length; k += 1) {
        if (layerOn(keys[k])) any = true;
      }
      if (keys.length) rows[r].classList.toggle("is-active", any);
    }
  }

  function chooseLayer(presetId, key) {
    var preset = PRESETS.filter(function (p) { return p.id === presetId; })[0];
    stopSpin();
    if (hooks.setLayer && key) hooks.setLayer(key, !layerOn(key), { fly: false });
    var group = preset && preset.group && document.getElementById(preset.group);
    if (group) group.open = true;
    var host = document.getElementById("cesium");
    if (host && preset) host.dataset.welcomePreset = preset.id + ":" + key;
    syncSwitches();
  }

  function markRegion(id) {
    if (box) {
      var chips = box.querySelectorAll("[data-welcome-region]");
      for (var i = 0; i < chips.length; i += 1) {
        var on = chips[i].getAttribute("data-welcome-region") === id;
        chips[i].setAttribute("aria-pressed", on ? "true" : "false");
        chips[i].classList.toggle("on", on);
      }
    }
    var host = document.getElementById("cesium");
    if (host) host.dataset.mapRegion = id || "";
  }

  // Fly the globe to a regional preset. Does not turn layers on.
  function flyRegion(id) {
    var region = null;
    for (var i = 0; i < REGIONS.length; i += 1) {
      if (REGIONS[i].id === id) region = REGIONS[i];
    }
    if (!region) return false;
    stopSpin();
    endIntro("closed");
    if (root.GsaMapLink && root.GsaMapLink.allow) root.GsaMapLink.allow();
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C) return false;
    if (v.camera.cancelFlight) v.camera.cancelFlight();
    var r = region.rect;
    v.camera.flyTo({
      destination: C.Rectangle.fromDegrees(r[0], r[1], r[2], r[3]),
      orientation: { heading: 0, pitch: -C.Math.PI_OVER_TWO, roll: 0 },
      duration: 1.6,
    });
    markRegion(id);
    return true;
  }

  function choose(id) {
    var preset = PRESETS.filter(function (p) { return p.id === id; })[0];
    stopSpin();
    if (!preset || preset.group) return;
    var keys = presetLayers(preset);
    if (!keys.length) return;
    var turnOn = false;
    for (var i = 0; i < keys.length; i += 1) {
      if (!layerOn(keys[i])) turnOn = true;
    }
    for (var j = 0; j < keys.length; j += 1) {
      if (hooks.setLayer) hooks.setLayer(keys[j], turnOn, { fly: false });
    }
    var host = document.getElementById("cesium");
    if (host) host.dataset.welcomePreset = preset.id;
    syncSwitches();
  }

  // Camera position for the aerial view at a given heading: behind the target along the
  // heading, at the landing height, so the pitch looks straight at the target.
  function aerialPose(headingDeg) {
    var C = root.Cesium;
    var t = INTRO.target;
    var center = C.Cartesian3.fromDegrees(t.lon, t.lat, 0);
    var enu = C.Transforms.eastNorthUpToFixedFrame(center);
    var h = C.Math.toRadians(headingDeg);
    var d = INTRO.altM / Math.tan(C.Math.toRadians(-INTRO.pitch));
    var local = new C.Cartesian3(-d * Math.sin(h), -d * Math.cos(h), INTRO.altM);
    return {
      destination: C.Matrix4.multiplyByPoint(enu, local, new C.Cartesian3()),
      orientation: { heading: h, pitch: C.Math.toRadians(INTRO.pitch), roll: 0 },
    };
  }

  // After landing, the camera circles the city slowly at the same height and tilt.
  function spinStep(now) {
    if (!spinning) return;
    var v = viewer();
    if (v && root.Cesium && spinLast) {
      var dt = Math.min(0.1, (now - spinLast) / 1000);
      orbit.heading = (orbit.heading + INTRO.orbitDegPerSec * dt) % 360;
      v.camera.setView(aerialPose(orbit.heading));
      if (v.scene.requestRender) v.scene.requestRender();
    }
    spinLast = now;
    spinFrame = root.requestAnimationFrame(spinStep);
  }

  function startSpin() {
    if (spinning || reducedMotion() || !viewer() || !intro.landed) return;
    spinning = true;
    spinLast = 0;
    document.body.classList.add("welcome-spin");
    spinFrame = root.requestAnimationFrame(spinStep);
  }

  function stopSpin() {
    if (!spinning) return;
    spinning = false;
    if (spinFrame) root.cancelAnimationFrame(spinFrame);
    spinFrame = 0;
    document.body.classList.remove("welcome-spin");
  }

  // Hand the camera back before a layer or grid test flies somewhere else.
  function releaseCamera() {
    stopSpin();
    endIntro("closed");
    var v = viewer();
    if (v && v.camera) v.camera.cancelFlight();
  }

  // Any touch, drag, click or wheel on the globe hands the camera back right away.
  function watchGlobe(v) {
    var canvas = v && v.scene && v.scene.canvas;
    if (!canvas) return;
    var handBack = function () {
      stopSpin();
      if (intro.phase === "flying") interruptIntro();
    };
    ["pointerdown", "mousedown", "touchstart", "wheel"].forEach(function (type) {
      canvas.addEventListener(type, handBack, { capture: true, passive: true });
    });
    root.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) { close(); return; }
      if (/^Arrow|^[+\-=wasdqe]$/i.test(event.key) && !isOpen()) handBack();
    });
  }

  function endIntro(phase) {
    if (intro.timer) root.clearTimeout(intro.timer);
    intro.timer = 0;
    // The dive class hides the phone controls. Drop it as soon as the dive ends
    // or the picker closes, or those buttons stay gone.
    document.body.classList.remove("welcome-intro");
    if (intro.phase === "flying") {
      intro.phase = phase || "done";
      intro.endedAt = root.performance.now();
    }
  }

  // A tap, drag or wheel during the fly-in stops the camera where it is and shows the
  // picker at once, without the spin, so nothing moves under the visitor's hand.
  function interruptIntro() {
    var v = viewer();
    if (v) v.camera.cancelFlight();
    endIntro("interrupted");
    if (!isOpen()) open({ spin: false, noFocus: true });
  }

  function showSpace() {
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C) return false;
    var f = INTRO.from;
    v.camera.cancelFlight();
    v.camera.setView({
      destination: C.Cartesian3.fromDegrees(f.lon, f.lat, f.km * 1000),
      orientation: { heading: 0, pitch: -C.Math.PI_OVER_TWO, roll: 0 },
    });
    return true;
  }

  function playIntro() {
    document.body.classList.add("welcome-open");
    var v = viewer();
    var C = root.Cesium;
    if (!v || !C || !showSpace()) { open({ spin: false, noFocus: true }); return; }
    // Open on the Aerial photo map like God's Eye View. Lighting, atmosphere, terrain
    // and layers stay on the site's normal defaults (no layers on).
    if (typeof hooks.setBasemap === "function" && INTRO.basemap) {
      try { hooks.setBasemap(INTRO.basemap); } catch (e) { /* keep the current map */ }
    }
    var f = INTRO.from;
    intro.phase = "flying";
    intro.startedAt = root.performance.now();
    intro.fromKm = f.km;
    intro.toKm = INTRO.altM / 1000;
    orbit.heading = INTRO.heading;
    var land = aerialPose(INTRO.heading);
    document.body.classList.add("welcome-intro");
    v.camera.flyTo({
      destination: land.destination,
      orientation: land.orientation,
      duration: INTRO.seconds,
      maximumHeight: f.km * 1000,
      easingFunction: C.EasingFunction.QUADRATIC_OUT, // fast drop from space, slow glide into the city
      complete: function () {
        if (intro.phase !== "flying") return;
        endIntro("done");
        intro.landed = true;
        document.body.classList.remove("welcome-intro");
        if (!isOpen()) open({ spin: true, fade: true, noFocus: true });
        else startSpin();
      },
      cancel: function () {
        document.body.classList.remove("welcome-intro");
      },
    });
  }

  // The splash covers the globe. Hold the dive until that picture is gone so the
  // zoom is on screen, then open the picker only when the dive lands.
  function whenSplashClear(fn) {
    var fired = false;
    function go() {
      if (fired) return;
      fired = true;
      fn();
    }
    var splash = document.getElementById("boot-splash");
    if (!splash) { go(); return; }
    root.setTimeout(go, 45000);
    function check() {
      if (fired) return;
      var node = document.getElementById("boot-splash");
      if (!node) { go(); return; }
      if (node.classList.contains("is-done") || node.dataset.done === "1") {
        node.addEventListener("transitionend", function (event) {
          if (event.propertyName === "opacity") go();
        });
        var wait = (window.__bootSkipped || node.classList.contains("is-quick")) ? 250 : 800;
        root.setTimeout(go, wait);
        return;
      }
      root.setTimeout(check, 150);
    }
    check();
  }

  function shouldShowOnLoad() {
    return false; // No Globe: no Global Status quick-views picker on load.
    if (storeGet()) return false;
    try {
      var params = new URLSearchParams(root.location.search);
      if (params.get("welcome") === "0") return false;
      if (root.GsaMapLink && root.GsaMapLink.hasView && root.GsaMapLink.hasView()) return false;
    } catch (e) { /* ignore */ }
    return true;
  }

  function init(opts) {
    opts = opts || {};
    hooks.viewer = opts.viewer || hooks.viewer;
    hooks.setLayer = opts.setLayer || hooks.setLayer;
    hooks.phone = opts.phone || hooks.phone;
    hooks.setBasemap = opts.setBasemap || hooks.setBasemap;
    hooks.openGridTester = opts.openGridTester || hooks.openGridTester;
    hooks.syncGridTester = opts.syncGridTester || hooks.syncGridTester;
    hooks.syncLayers = opts.syncLayers || hooks.syncLayers;
    installCategoryAll();
    build();
    installRailSubAll();
    var buttons = document.querySelectorAll("[data-welcome-open]");
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener("click", function () {
        if (typeof opts.closePanels === "function") opts.closePanels();
        open({ spin: false });
      });
    }
    watchGlobe(viewer());
    if (!shouldShowOnLoad()) return;
    if (reducedMotion()) {
      whenSplashClear(function () { open({ spin: false, noFocus: true }); });
      return;
    }
    if (typeof hooks.setBasemap === "function" && INTRO.basemap) {
      try { hooks.setBasemap(INTRO.basemap); } catch (e) { /* keep the current map */ }
    }
    showSpace();
    whenSplashClear(playIntro);
  }

  if (!root.__gsaSoonBound) {
    root.__gsaSoonBound = true;
    document.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-coming-soon]");
      if (!btn) return;
      event.preventDefault();
      event.stopPropagation();
      var nameEl = btn.querySelector(".layer-name");
      var raw = nameEl ? nameEl.textContent : btn.getAttribute("data-coming-soon");
      var name = String(raw || "").replace(/COMING SOON/g, "").replace(/\s+/g, " ").trim();
      showSoonToast(name || "This simulator");
    }, true);
  }

  root.GsaWelcome = {
    init: init,
    open: open,
    close: close,
    flyRegion: flyRegion,
    regions: REGIONS,
    choose: choose,
    isOpen: isOpen,
    isSpinning: function () { return spinning; },
    introState: function () {
      return { phase: intro.phase, startedAt: intro.startedAt, endedAt: intro.endedAt, fromKm: intro.fromKm, toKm: intro.toKm, seconds: INTRO.seconds, landed: intro.landed, city: INTRO.target.name, pitch: INTRO.pitch, altM: INTRO.altM };
    },
    stopSpin: stopSpin,
    syncSwitches: syncSwitches,
    syncCategoryIcons: syncCategoryIcons,
    applyFilter: applyFilter,
    releaseCamera: releaseCamera,
    presets: function () { return PRESETS.map(function (p) { return { id: p.id, title: p.title, group: p.group || "", layers: presetLayers(p) }; }); },
    storeKey: STORE_KEY,
  };
})(window);
