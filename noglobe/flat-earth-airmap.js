/* Global Status: FLAT EARTH layer "1943 AIR MAP OF THE WORLD" (Dec 15, 2026).
 * The 1943 "Air Map of the World" (Polar Azimuthal Equidistant Projection, J. W. Clement Co.,
 * Matthews-Northrup Works, Buffalo, N. Y.), fitted to the disc's north-polar azimuthal
 * equidistant projection, with a pale ring from the printed map edge (near 20 S) to the disc rim.
 * Same card as the other Flat Earth tests: opacity slider, minimize, close.
 * ABOUT THIS MAP shows the map's four printed text panels and the history notes.
 * Tap a red airline line: the card shows Point A, Point B, the 1943 printed miles and
 * today's great-circle distance in miles and km.
 */
(function () {
  "use strict";
  var T = window.GsaFlatEarthTests;
  if (!T) return;
  var C = window.Cesium;
  var V = "ng20261215g";
  var KEY = "fe-airmap";
  var WORLD = [{ lon: 0, lat: 0 }, { lon: 90, lat: 0 }, { lon: 180, lat: 0 }, { lon: -90, lat: 0 }, { lon: 0, lat: 80 }, { lon: 0, lat: -80 }];
  function viewer() { try { return window.GsaFlatEarth.viewer(); } catch (e) { return null; } }

  // [Point A, Point B, printed 1943 statute miles, line end A lon, lat, line end B lon, lat, city A lon, lat, city B lon, lat, warped polyline samples [lon, lat]]
  var LINES = [
    ["Los Angeles", "Papeete", 4000, -119.31, 34.618, -149.604, -17.694, -118.24, 34.05, -149.57, -17.53, [[-119.31, 34.618], [-122.666, 32.188], [-125.741, 29.573], [-128.554, 26.631], [-131.125, 23.336], [-133.475, 19.817], [-135.624, 16.254], [-137.592, 12.758], [-139.396, 9.373], [-141.054, 6.17], [-142.579, 2.988], [-143.985, -0.263], [-145.284, -3.471], [-146.486, -6.912], [-147.602, -10.391], [-148.639, -14.003], [-149.604, -17.694]]],
    ["Pearl Harbor (Honolulu)", "San Francisco", 2400, -161.897, 16.589, -121.566, 37.014, -157.95, 21.35, -122.42, 37.77, [[-161.897, 16.589], [-160.166, 18.771], [-158.336, 20.832], [-156.403, 22.775], [-154.362, 24.595], [-152.21, 26.304], [-149.944, 27.906], [-147.562, 29.402], [-145.065, 30.788], [-142.452, 32.055], [-139.729, 33.197], [-136.901, 34.205], [-133.977, 35.072], [-130.966, 35.793], [-127.883, 36.359], [-124.744, 36.768], [-121.566, 37.014]]],
    ["Chungking", "Tashkent", 2325, 110.784, 24.534, 67.646, 41.128, 106.55, 29.56, 69.24, 41.3, [[110.784, 24.534], [108.885, 26.717], [106.878, 28.637], [104.758, 30.319], [102.521, 31.868], [100.167, 33.323], [97.692, 34.677], [95.099, 35.924], [92.388, 37.054], [89.567, 38.061], [86.641, 38.938], [83.621, 39.676], [80.52, 40.271], [77.354, 40.717], [74.139, 41.01], [70.896, 41.148], [67.646, 41.128]]],
    ["Azores (Portugal)", "Bermuda", 2050, -23.082, 36.921, -65.155, 32.062, -25.67, 37.74, -64.78, 32.3, [[-23.082, 36.921], [-25.731, 37.494], [-28.432, 37.953], [-31.175, 38.295], [-33.948, 38.516], [-36.739, 38.616], [-39.534, 38.593], [-42.319, 38.449], [-45.083, 38.184], [-47.812, 37.799], [-50.495, 37.298], [-53.122, 36.684], [-55.684, 35.96], [-58.174, 35.131], [-60.585, 34.202], [-62.913, 33.177], [-65.155, 32.062]]],
    ["Novosibirsk", "Spitsbergen", 2350, 85.097, 53.698, -13.194, 77.329, 82.92, 55.03, 15.65, 78.22, [[85.097, 53.698], [83.773, 56.072], [82.252, 58.425], [80.486, 60.753], [78.418, 63.047], [75.969, 65.301], [73.035, 67.5], [69.477, 69.627], [65.111, 71.658], [59.698, 73.556], [52.953, 75.271], [44.583, 76.73], [34.427, 77.843], [22.68, 78.506], [10.093, 78.642], [-2.195, 78.232], [-13.194, 77.329]]],
    ["Guam", "Tokyo", 1625, 145.066, 10.233, 134.442, 48.815, 144.79, 13.44, 139.69, 35.68, [[145.066, 10.233], [144.713, 12.676], [144.337, 15.156], [143.935, 17.618], [143.506, 20.105], [143.045, 22.577], [142.551, 25.047], [142.018, 27.503], [141.443, 29.927], [140.819, 32.323], [140.142, 34.712], [139.404, 37.092], [138.596, 39.462], [137.709, 41.822], [136.731, 44.168], [135.648, 46.5], [134.442, 48.815]]],
    ["Bathurst (Gambia)", "Natal (Brazil)", 1850, -16.341, 14.27, -36.508, -11.393, -16.58, 13.45, -35.21, -5.79, [[-16.341, 14.27], [-17.955, 13.089], [-19.519, 11.895], [-21.032, 10.656], [-22.494, 9.363], [-23.908, 8.056], [-25.272, 6.698], [-26.589, 5.26], [-27.86, 3.761], [-29.085, 2.198], [-30.266, 0.571], [-31.404, -1.122], [-32.502, -2.91], [-33.559, -4.79], [-34.579, -6.804], [-35.561, -8.992], [-36.508, -11.393]]],
    ["Freetown (Sierra Leone)", "Natal (Brazil)", 1850, -7.121, 7.46, -36.899, -10.75, -13.23, 8.48, -35.21, -5.79, [[-7.121, 7.46], [-9.289, 7.134], [-11.434, 6.703], [-13.55, 6.203], [-15.633, 5.606], [-17.678, 4.94], [-19.681, 4.213], [-21.638, 3.421], [-23.546, 2.541], [-25.404, 1.503], [-27.209, 0.322], [-28.961, -1.01], [-30.658, -2.488], [-32.3, -4.138], [-33.887, -5.997], [-35.42, -8.166], [-36.899, -10.75]]],
    ["Spitsbergen", "Fairbanks (Alaska)", 2550, 18.066, 77.514, -149.2, 63.226, 15.65, 78.22, -147.72, 64.84, [[18.066, 77.514], [15.969, 79.92], [12.566, 82.304], [6.16, 84.636], [-9.423, 86.803], [-59.015, 88.108], [-113.889, 87.024], [-131.541, 84.897], [-138.521, 82.574], [-142.147, 80.194], [-144.351, 77.79], [-145.829, 75.373], [-146.887, 72.95], [-147.682, 70.523], [-148.3, 68.092], [-148.795, 65.66], [-149.2, 63.226]]],
    ["Tokyo", "Midway", 2500, 130.126, 33.338, -177.322, 27.935, 139.69, 35.68, -177.38, 28.21, [[130.126, 33.338], [133.302, 34.436], [136.595, 35.358], [139.99, 36.092], [143.466, 36.633], [147.0, 36.974], [150.565, 37.111], [154.136, 37.042], [157.683, 36.769], [161.181, 36.294], [164.605, 35.623], [167.934, 34.763], [171.151, 33.722], [174.241, 32.511], [177.196, 31.14], [-179.991, 29.619], [-177.322, 27.935]]],
    ["Guam", "Wake Island", 1500, 143.922, 13.04, 168.389, 18.372, 144.79, 13.44, 166.65, 19.28, [[143.922, 13.04], [145.312, 13.95], [146.729, 14.715], [148.17, 15.394], [149.634, 15.99], [151.12, 16.516], [152.627, 16.977], [154.153, 17.372], [155.696, 17.704], [157.254, 17.966], [158.824, 18.183], [160.406, 18.347], [161.995, 18.461], [163.591, 18.514], [165.19, 18.523], [166.79, 18.472], [168.389, 18.372]]],
    ["Natal (Brazil)", "Rio de Janeiro", 1300, -31.702, -1.997, -43.894, -35.939, -35.21, -5.79, -43.17, -22.91, [[-31.702, -1.997], [-32.621, -3.258], [-33.517, -4.607], [-34.391, -6.01], [-35.242, -7.509], [-36.071, -9.235], [-36.879, -11.003], [-37.666, -12.914], [-38.432, -14.974], [-39.179, -17.189], [-39.906, -19.56], [-40.615, -22.082], [-41.305, -24.753], [-41.978, -27.192], [-42.633, -30.12], [-43.272, -33.185], [-43.894, -35.939]]],
    ["Manila", "Guam", 1600, 118.097, 5.638, 145.706, 12.883, 120.98, 14.6, 144.79, 13.44, [[118.097, 5.638], [119.77, 7.034], [121.464, 8.192], [123.176, 9.251], [124.904, 10.159], [126.644, 10.931], [128.394, 11.578], [130.15, 12.112], [131.91, 12.546], [133.669, 12.889], [135.424, 13.153], [137.173, 13.345], [138.911, 13.469], [140.637, 13.513], [142.346, 13.452], [144.037, 13.255], [145.706, 12.883]]],
    ["Natal (Brazil)", "Belém", 975, -34.21, -7.055, -49.241, -12.115, -35.21, -5.79, -48.5, -1.46, [[-34.21, -7.055], [-35.094, -6.81], [-35.986, -6.584], [-36.888, -6.564], [-37.798, -6.67], [-38.717, -6.715], [-39.643, -7.014], [-40.577, -7.393], [-41.517, -7.834], [-42.465, -8.1], [-43.418, -8.618], [-44.377, -9.166], [-45.342, -9.741], [-46.311, -10.344], [-47.284, -10.976], [-48.261, -11.64], [-49.241, -12.115]]],
    ["St. Helena", "Ascension Island", 800, -4.399, -22.291, -16.207, -9.868, -5.72, -15.92, -14.36, -7.95, [[-4.399, -22.291], [-5.072, -21.418], [-5.754, -20.555], [-6.445, -19.726], [-7.145, -18.885], [-7.854, -18.055], [-8.572, -17.237], [-9.298, -16.432], [-10.033, -15.639], [-10.776, -14.861], [-11.528, -14.098], [-12.288, -13.35], [-13.056, -12.619], [-13.832, -11.904], [-14.616, -11.207], [-15.408, -10.528], [-16.207, -9.868]]],
    ["Belém", "Rio de Janeiro", 1500, -49.104, -10.806, -43.544, -35.356, -48.5, -1.46, -43.17, -22.91, [[-49.104, -10.806], [-48.677, -12.443], [-48.263, -14.276], [-47.861, -15.831], [-47.471, -17.337], [-47.092, -19.079], [-46.723, -20.497], [-46.365, -22.18], [-46.017, -23.84], [-45.678, -25.131], [-45.348, -26.728], [-45.027, -28.301], [-44.715, -29.463], [-44.411, -30.973], [-44.114, -32.459], [-43.825, -33.92], [-43.544, -35.356]]],
    ["Canton (Hong Kong)", "Chungking", 725, 119.311, 12.617, 97.599, 34.281, 114.17, 22.3, 106.55, 29.56, [[119.311, 12.617], [118.282, 14.676], [117.214, 16.646], [116.107, 18.556], [114.96, 20.355], [113.769, 22.057], [112.536, 23.639], [111.257, 25.108], [109.933, 26.463], [108.561, 27.709], [107.142, 28.849], [105.675, 29.891], [104.158, 30.859], [102.592, 31.784], [100.976, 32.664], [99.312, 33.497], [97.599, 34.281]]],
    ["Azores (Portugal)", "New York", 2400, -25.648, 37.175, -75.723, 40.21, -25.67, 37.74, -74.01, 40.71, [[-25.648, 37.175], [-28.3, 38.424], [-31.077, 39.558], [-33.975, 40.567], [-36.986, 41.445], [-40.099, 42.184], [-43.299, 42.778], [-46.571, 43.221], [-49.894, 43.509], [-53.247, 43.639], [-56.607, 43.61], [-59.952, 43.422], [-63.259, 43.076], [-66.506, 42.577], [-69.676, 41.929], [-72.753, 41.137], [-75.723, 40.21]]],
    ["Wake Island", "Midway", 1200, 167.837, 17.903, -177.741, 28.68, 166.65, 19.28, -177.38, 28.21, [[167.837, 17.903], [168.61, 18.706], [169.399, 19.496], [170.205, 20.272], [171.027, 21.031], [171.867, 21.777], [172.724, 22.506], [173.599, 23.216], [174.491, 23.909], [175.4, 24.58], [176.327, 25.232], [177.272, 25.863], [178.235, 26.472], [179.215, 27.058], [-179.788, 27.622], [-178.773, 28.163], [-177.741, 28.68]]],
    ["Dutch Harbor (Alaska)", "Honolulu", 2300, -165.514, 54.582, -158.035, 21.011, -166.54, 53.89, -157.86, 21.31, [[-165.514, 54.582], [-164.658, 52.525], [-163.89, 50.46], [-163.2, 48.389], [-162.574, 46.312], [-162.006, 44.231], [-161.487, 42.145], [-161.011, 40.056], [-160.574, 37.964], [-160.17, 35.869], [-159.797, 33.772], [-159.45, 31.672], [-159.128, 29.57], [-158.827, 27.452], [-158.546, 25.317], [-158.282, 23.168], [-158.035, 21.011]]],
    ["Panama", "Quito", 675, -79.38, -2.657, -78.644, -38.604, -79.52, 8.98, -78.47, -0.18, [[-79.38, -2.657], [-79.327, -4.777], [-79.275, -6.933], [-79.224, -9.065], [-79.174, -11.273], [-79.125, -13.504], [-79.077, -15.754], [-79.029, -18.022], [-78.983, -20.222], [-78.938, -22.51], [-78.894, -24.808], [-78.85, -27.114], [-78.807, -29.427], [-78.765, -31.746], [-78.724, -33.955], [-78.684, -36.278], [-78.644, -38.604]]],
    ["Singapore", "Colombo (Ceylon)", 1750, 104.522, -27.73, 76.81, -15.666, 103.85, 1.29, 79.85, 6.93, [[104.522, -27.73], [102.93, -26.231], [101.309, -24.65], [99.658, -23.22], [97.981, -21.845], [96.279, -20.505], [94.556, -19.324], [92.814, -18.264], [91.056, -17.35], [89.285, -16.601], [87.504, -16.023], [85.717, -15.594], [83.928, -15.333], [82.139, -15.218], [80.354, -15.242], [78.576, -15.394], [76.81, -15.666]]],
    ["New York", "Bermuda", 775, -75.196, 42.146, -64.532, 31.72, -74.01, 40.71, -64.78, 32.3, [[-75.196, 42.146], [-74.399, 41.553], [-73.621, 40.95], [-72.862, 40.339], [-72.122, 39.719], [-71.4, 39.091], [-70.696, 38.455], [-70.009, 37.811], [-69.339, 37.16], [-68.685, 36.502], [-68.047, 35.838], [-67.425, 35.167], [-66.818, 34.489], [-66.225, 33.805], [-65.647, 33.116], [-65.083, 32.421], [-64.532, 31.72]]],
    ["Nouméa", "Suva (Fiji)", 850, 163.655, -28.364, 179.899, -24.684, 166.46, -22.28, 178.44, -18.14, [[163.655, -28.364], [164.613, -28.051], [165.581, -27.741], [166.558, -27.436], [167.545, -27.138], [168.54, -26.849], [169.543, -26.569], [170.554, -26.301], [171.572, -26.047], [172.597, -25.808], [173.627, -25.585], [174.663, -25.379], [175.704, -25.193], [176.748, -25.028], [177.796, -24.894], [178.847, -24.775], [179.899, -24.684]]],
    ["Tashkent", "Novosibirsk", 1100, 69.049, 40.56, 84.827, 55.08, 69.24, 41.3, 82.92, 55.03, [[69.049, 40.56], [69.751, 41.546], [70.482, 42.525], [71.243, 43.495], [72.037, 44.457], [72.865, 45.41], [73.728, 46.353], [74.63, 47.286], [75.572, 48.207], [76.556, 49.117], [77.584, 50.014], [78.659, 50.898], [79.784, 51.768], [80.96, 52.622], [82.191, 53.459], [83.479, 54.279], [84.827, 55.08]]],
    ["Perth", "Bandoeng (Java)", 1750, 116.433, -90.0, 105.853, -40.349, 115.86, -31.95, 107.61, -6.91, [[116.433, -90.0], [115.92, -90.0], [115.391, -88.421], [114.845, -85.2], [114.281, -81.912], [113.7, -79.019], [113.099, -75.578], [112.478, -72.487], [111.837, -68.908], [111.175, -65.634], [110.49, -62.262], [109.781, -58.493], [109.049, -54.969], [108.291, -51.366], [107.506, -47.692], [106.694, -44.164], [105.853, -40.349]]]
  ];

  var st = { layer: null, alpha: 1, sel: -1, api: null };

  function remove() {
    var v = viewer();
    if (st.layer && v) st.layer.forEach(function (l) { try { v.imageryLayers.remove(l, true); } catch (e) { /* gone */ } });
    st.layer = null;
  }
  var mapTiles = function (prefix, nt, ver) {
    // Hi-res printed map in latitude bands of 30 degrees; each band is split into tiles whose
    // width follows the band's circumference on the disc, so the map has about the same
    // sharpness everywhere (7 to 12 km per pixel where the map is printed) and no texture is wider than 2048 px.
    var out = [];
    nt.forEach(function (n, b) {
      var top = 90 - 30 * b, bot = Math.max(60 - 30 * b, -89.9);
      for (var t = 0; t < n; t++) out.push(C.SingleTileImageryProvider.fromUrl("/images/" + prefix + "-b" + b + "-" + t + ".webp?v=" + ver,
        { rectangle: C.Rectangle.fromDegrees(-180 + 360 * t / n, bot, -180 + 360 * (t + 1) / n, top) }));
    });
    return out;
  };
  function add() {
    var v = viewer();
    if (!v || st.layer) return;
    Promise.all(mapTiles("air-map-1943-hd", [2, 3, 5, 6, 5, 6], V)).then(function (prs) {
      if (!window.GsaFlatEarthTests.overlayWanted(KEY)) return;
      st.layer = prs.map(function (pr) { var l = v.imageryLayers.addImageryProvider(pr); l.alpha = st.alpha; l._gsOpaqueMap = true; return l; });
      v.scene.requestRender();
    }).catch(function (e) { console.warn("1943 Air Map", e); });
  }

  // ---------------------------------------------------------------- card content
  function ensureStyle() {
    if (document.getElementById("gsa-airmap-style")) return;
    var s = document.createElement("style");
    s.id = "gsa-airmap-style";
    s.textContent = [
      ".gs-airmap-info { padding: 4px 0 2px; }",
      ".gs-airmap-info h3 { margin: 10px 0 4px; font-size: 11.5px; font-weight: 600; letter-spacing: 0.08em; color: #ffd166; }",
      ".gs-airmap-info h4 { margin: 8px 0 3px; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; color: #9fd4e2; }",
      ".gs-airmap-info p { margin: 0 0 6px; }",
      ".gs-airmap-info ul { margin: 0 0 6px; padding-left: 18px; }",
      ".gs-airmap-info li { margin: 0 0 3px; }",
      ".gs-airmap-line { padding: 4px 0 2px; }",
      ".gs-airmap-line .gs-fet-row { grid-template-columns: 1.3fr 1.4fr; }",
      ".gs-airmap-line .v { color: #f2f7f8; }",
      ".gs-fet.is-min .gs-airmap-info, .gs-fet.is-min .gs-airmap-line { display: none !important; }"
    ].join("\n");
    document.head.appendChild(s);
  }
  function card() { return document.getElementById("gsa-fe-test-card"); }
  function clearExtra() {
    var c = card();
    if (!c) return;
    c.querySelectorAll(".gs-airmap-info, .gs-airmap-line").forEach(function (n) { n.remove(); });
  }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmtN(n) { return Math.round(n).toLocaleString("en-US"); }

  function highlight(api) {
    api.redraw();
    if (st.sel < 0) return;
    var L = LINES[st.sel];
    // The warped printed line, as a polyline through its stored warped samples (L[11]).
    var P = (L[11] && L[11].length > 1) ? L[11] : [[L[3], L[4]], [L[5], L[6]]];
    for (var k = 1; k < P.length; k++) api.draw.flatLine({ lon: P[k - 1][0], lat: P[k - 1][1] }, { lon: P[k][0], lat: P[k][1] }, "#ffe14d", 5, false);
    var v = viewer(); if (v) v.scene.requestRender();
  }

  function showLine(api, i) {
    st.sel = i;
    var L = LINES[i];
    api.render({ title: "1943 AIR MAP OF THE WORLD", sub: "Red airline line tapped on the 1943 map." });
    var c = card();
    clearExtra();
    c.querySelector(".gs-fet-rows").style.display = "none";
    var m = api.geom.globeDistance({ lon: L[7], lat: L[8] }, { lon: L[9], lat: L[10] });
    var box = document.createElement("div");
    box.className = "gs-airmap-line";
    var rows = [
      ["Point A", L[0]],
      ["Point B", L[1]],
      ["1943 printed distance", fmtN(L[2]) + " statute miles (" + fmtN(L[2] * 1.609344) + " km)"],
      ["Today's great-circle distance", fmtN(m / 1609.344) + " mi (" + fmtN(m / 1000) + " km)"]
    ];
    rows.forEach(function (r) {
      var d = document.createElement("div");
      d.className = "gs-fet-row";
      d.innerHTML = '<span class="gs-fet-label">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + "</span>";
      box.appendChild(d);
    });
    c.querySelector(".gs-fet-rows").after(box);
    c.querySelector(".gs-fet-src").textContent = "Printed miles are statute miles as printed on the 1943 map. Today's distance is the great-circle distance between the two places.";
    highlight(api);
  }

  var INFO_HTML = "<h3>GLOBAL WAR STRATEGY MAP</h3><p>Much of the strategy of this war is based upon the modern airplane. Its speed, size and dependability permit military operations across areas impassable to surface transport.</p><p>The great land areas of the world are grouped around the North Pole. The shortest routes between many of the world&#x27;s great centers lies across polar regions.</p><p>Conventional maps do not bring out these facts. They do not show the trans-polar relationship of the continents. In many ways they are actually misleading.</p><p>This map has the North Pole as its center. It is an air strategy map. It clearly indicates the immense savings of distance which air transport would make possible. It shows the reasons why the world powers are fighting for, and building, air bases in the Arctic regions.</p><p>Study of this map also shows why there is much concern over post-war control of the air. The use of transport planes will undoubtedly alter the movement of the world&#x27;s commerce. The nation controlling the vital bases will control the world&#x27;s air commerce.</p><p>The airplane has re-drawn the map of the world. It has changed its size and shape — made us look at the world from a new viewpoint.</p><h3>EXPLANATION OF PROJECTION</h3><p>This map is made on the North Polar Azimuthal Equidistant Projection. This means that the world has been projected on a plane tangent to the North Pole, with the parallels of latitude as concentric circles, equally spaced from the pole outward. The meridians of longitude are straight lines radiating from the pole. Every point on the map has a true direction, or azimuth, from the pole and also a true distance from the pole.</p><p>Since it is impossible to spread the surface of a globe on a flat surface without distortion, all maps are distorted in some respects. In this map the distortion occurs in the east and west distances. This distortion increases gradually from the North Pole to the Equator, and then quite rapidly to the outer limits. The distortion of the Antarctic land areas would be so great that these are not shown. The amount of distortion in east and west distances may be estimated from the scales in the panel below. The length of the meridians is the same as it would be on a globe. Therefore north and south distances are true.</p><p>On this projection, the large land masses surrounding the North Pole are reasonably true in shape and relationship. So the map is excellent for studying the possibilities of global war strategy based on trans-Arctic air transport.</p><h3>AIRLINE DISTANCES</h3><p>Airline distances are indicated by the red figures above and below the straight red lines joining the principal cities and air bases.</p><p>In studying the map, it must be remembered that these lines are not intended to show air routes in actual operation. In time of war, actual air routes are military secrets.</p><p>However, it is common knowledge that many of these routes, or routes closely approximating them, are in service. It is well known, too, that many Arctic region bases have been developed and that others are in the process of completion. Unquestionably, many Arctic air routes are in regular operation.</p><p>To avoid confusion, straight lines have been used to indicate air distances. Actually, the shortest distances between most of the points would not be straight lines on the map, but would be arcs of great circles. Only lines running exactly north and south would remain straight. All other great circle (shortest distance) routes would curve to the south.</p><p>All air distances are given in statute miles. If these distances are compared with sea route distances from other sources, it must be remembered that sea route distances are given in nautical miles. A nautical mile equals 1.15 statute miles.</p><h3>AIR MAP OF THE WORLD</h3><p>AIR MAP OF THE WORLD<br>Polar Azimuthal Equidistant Projection</p><p>LATITUDE SCALE — Statute Miles: 0, 200, 400, 600, 800, 1000</p><p>LONGITUDE SCALES — 500 Statute Miles<br>&quot;Number of miles in each 10° of Longitude&quot;<br>North Pole 0; 80° N. 120; 70° N. 237; 60° N. 347; 50° N. 445; 40° N. 531; 30° N. 600; 20° N. 650; 10° N. 681; Equator 692; 10° S. 681; 20° S. 650; 30° S. 600; 40° S. 531; 50° S. 445</p><p>Copyright, 1943, J. W. Clement Co.,<br>Matthews-Northrup Works, Buffalo, N. Y</p><h3>ABOUT THE 1943 AIR MAP</h3><p>This is the Air Map of the World (full title: Map of the World, Polar Azimuthal Equidistant Projection), copyrighted in 1943 by the J.W. Clement Co., Matthews-Northrup Works, Buffalo, New York. It appeared in The New Matthews-Northrup Global Atlas of the World at War (published by the World Publishing Company).</p><h4>Who made it</h4><p>It was produced by the Matthews-Northrup Division of the J.W. Clement Co., a well-established American commercial printer and mapmaker based in Buffalo. Matthews-Northrup specialized in high-quality color lithography and produced numerous wartime atlases and wall maps for both civilian and military-related audiences.</p><h4>Why it was made</h4><p>The map was created during World War II to illustrate the new strategic realities of the “air age.” With long-range aircraft becoming central to global warfare and future commerce, conventional cylindrical projections (such as Mercator) failed to show the true relationships between the major landmasses.</p><p>By centering the map on the North Pole and using an azimuthal equidistant projection, the cartographers demonstrated that:</p><ul><li>The shortest air routes between many of the world’s great population and industrial centers cross the Arctic.</li><li>The northern continents (North America, Europe, and Asia) are clustered around the pole.</li><li>Control of Arctic air bases would give enormous strategic and commercial advantages.</li></ul><p>The map explicitly labels itself a “Global War Strategy Map” and an “Air Strategy Map.” Its text boxes explain that the airplane had “re-drawn the map of the world” and that the nation controlling vital Arctic bases would control postwar air commerce. Red lines show approximate airline distances between major cities and bases (drawn straight for clarity, with the note that true great-circle routes would curve southward).</p><h4>Who used it</h4><ul><li>Military planners and strategists used polar projections of this type to study trans-Arctic air routes, bomber ranges, and the defense of North America.</li><li>Educators and the general public encountered it in wartime atlases and educational materials that sought to teach the new geography of air power.</li><li>Airlines and postwar planners referenced similar polar maps when considering future commercial routes over the Arctic.</li></ul><p>The map is not a “flat Earth” chart. Its own explanatory panels state that it is a projection of the globe, that east-west distances become increasingly distorted toward the outer edge, and that Antarctica is omitted because the distortion would be extreme. It remains one of the best-known wartime examples of the North Polar azimuthal equidistant projection and is frequently cited in discussions of mid-20th-century air-age cartography.</p>";

  function showInfo(api) {
    api.render({ title: "1943 AIR MAP OF THE WORLD", sub: "The map's printed text panels and notes on its history." });
    var c = card();
    clearExtra();
    c.querySelector(".gs-fet-rows").style.display = "none";
    var box = document.createElement("div");
    box.className = "gs-airmap-info";
    box.innerHTML = INFO_HTML;
    c.querySelector(".gs-fet-rows").after(box);
    c.querySelector(".gs-fet-src").textContent = "";
  }

  function showMain(api) {
    st.sel = -1;
    api.render({
      title: "1943 AIR MAP OF THE WORLD",
      sub: "The 1943 \"Air Map of the World\" (polar azimuthal equidistant projection) laid over the disc. Use the slider to fade it. Tap a red airline line for its distances, or ABOUT THIS MAP for the map's text.",
      rows: [
        { label: "Map layout", globe: "\u2014", flat: "North Pole at the centre, the printed circle ending near 20\u00b0 S", observed: "Published in 1943 as a polar projection of the globe for air strategy" },
        { label: "Red airline lines", globe: "Great-circle distance between the two places today", flat: "Straight red lines with the 1943 distance printed in statute miles", observed: "Tap a red line to compare the two" }
      ],
      sources: "Air Map of the World, Polar Azimuthal Equidistant Projection, copyright 1943, J. W. Clement Co., Matthews-Northrup Works, Buffalo, N. Y."
    });
    var c = card();
    clearExtra();
    if (c) c.querySelector(".gs-fet-rows").style.display = "";
    highlight(api);
  }

  function nearest(api, ll) {
    var p = api.geom.aeqd(ll.lon, ll.lat);
    var best = -1, bestD = Infinity;
    LINES.forEach(function (L, i) {
      // Distance to the warped polyline, segment by segment.
      var P = (L[11] && L[11].length > 1) ? L[11] : [[L[3], L[4]], [L[5], L[6]]];
      for (var k = 1; k < P.length; k++) {
        var a = api.geom.aeqd(P[k - 1][0], P[k - 1][1]), b = api.geom.aeqd(P[k][0], P[k][1]);
        var dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
        var t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
        t = Math.max(0, Math.min(1, t));
        var d = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
        if (d < bestD) { bestD = d; best = i; }
      }
    });
    // Tolerance: about 220 km on the disc, wider when zoomed out is not needed.
    return bestD < 220000 ? best : -1;
  }

  T.register(KEY, {
    start: function (api) {
      st.api = api;
      st.sel = -1;
      ensureStyle();
      api.frameDisc();
      api.slider({ label: "MAP OPACITY", min: 0, max: 100, step: 5, value: Math.round(st.alpha * 100), format: function (v) { return v + "%"; },
        onInput: function (v) { st.alpha = v / 100; if (st.layer) { st.layer.forEach(function (l) { l.alpha = st.alpha; }); var vv = viewer(); if (vv) vv.scene.requestRender(); } } });
      api.buttons([
        { label: "ABOUT THIS MAP", onClick: function () { showInfo(api); } },
        { label: "MAP SUMMARY", onClick: function () { showMain(api); } }
      ]);
      add();
      showMain(api);
      api.onTap(function (ll) {
        if (!window.GsaFlatEarthTests.overlayWanted(KEY)) return;
        var i = nearest(api, ll);
        if (i >= 0) showLine(api, i);
      });
    },
    stop: function () { remove(); clearExtra(); st.sel = -1; st.api = null; }
  });
})();
