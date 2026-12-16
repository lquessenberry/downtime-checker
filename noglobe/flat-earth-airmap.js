/* Global Status: FLAT EARTH layer "1943 AIR MAP OF THE WORLD" (Dec 15, 2026).
 * The 1943 "Air Map of the World" (Polar Azimuthal Equidistant Projection, J. W. Clement Co.,
 * Matthews-Northrup Works, Buffalo, N. Y.), fitted to the disc's north-polar azimuthal
 * equidistant projection, with a pale ring from the printed map edge (near 20 S) to the disc rim.
 * Same card as the other Flat Earth tests: opacity slider, minimize, close.
 * ABOUT THIS MAP shows the map's four printed text panels and the history notes. The panels are
 * cut out of the warped overlay; always-on title labels open each one as an unwarped crop of the scan.
 * Tap a red airline line: the card shows Point A, Point B, the 1943 printed miles and
 * today's great-circle distance in miles and km.
 */
(function () {
  "use strict";
  var T = window.GsaFlatEarthTests;
  if (!T) return;
  var C = window.Cesium;
  var V = "ng20261215i";
  var KEY = "fe-airmap";
  var WORLD = [{ lon: 0, lat: 0 }, { lon: 90, lat: 0 }, { lon: 180, lat: 0 }, { lon: -90, lat: 0 }, { lon: 0, lat: 80 }, { lon: 0, lat: -80 }];
  function viewer() { try { return window.GsaFlatEarth.viewer(); } catch (e) { return null; } }

  // [Point A, Point B, printed 1943 statute miles, line end A lon, lat, line end B lon, lat, city A lon, lat, city B lon, lat, warped polyline samples [lon, lat]]
  var LINES = [
    ["Los Angeles", "Papeete", 4000, -119.31, 34.618, -149.604, -17.329, -118.24, 34.05, -149.57, -17.53, [[-119.31, 34.618], [-122.666, 32.188], [-125.741, 29.576], [-128.554, 26.805], [-131.125, 23.895], [-133.475, 20.862], [-135.624, 17.724], [-137.592, 14.492], [-139.396, 11.178], [-141.054, 7.793], [-142.579, 4.344], [-143.985, 0.839], [-145.284, -2.715], [-146.486, -6.314], [-147.602, -9.951], [-148.639, -13.624], [-149.604, -17.329]]],
    ["Pearl Harbor (Honolulu)", "San Francisco", 2400, -161.897, 17.041, -121.566, 37.014, -157.95, 21.35, -122.42, 37.77, [[-161.897, 17.041], [-160.166, 19.044], [-158.336, 20.979], [-156.403, 22.839], [-154.362, 24.618], [-152.21, 26.31], [-149.944, 27.907], [-147.562, 29.402], [-145.065, 30.788], [-142.452, 32.055], [-139.729, 33.197], [-136.901, 34.205], [-133.977, 35.072], [-130.966, 35.793], [-127.883, 36.359], [-124.744, 36.768], [-121.566, 37.014]]],
    ["Chungking", "Tashkent", 2325, 110.784, 25.182, 67.646, 41.128, 106.55, 29.56, 69.24, 41.3, [[110.784, 25.182], [108.885, 26.97], [106.878, 28.684], [104.758, 30.319], [102.521, 31.868], [100.167, 33.323], [97.692, 34.677], [95.099, 35.924], [92.388, 37.054], [89.567, 38.061], [86.641, 38.938], [83.621, 39.676], [80.52, 40.271], [77.354, 40.717], [74.139, 41.01], [70.896, 41.148], [67.646, 41.128]]],
    ["Azores (Portugal)", "Bermuda", 2050, -23.082, 36.921, -65.155, 32.062, -25.67, 37.74, -64.78, 32.3, [[-23.082, 36.921], [-25.731, 37.494], [-28.432, 37.953], [-31.175, 38.295], [-33.948, 38.516], [-36.739, 38.616], [-39.534, 38.593], [-42.319, 38.449], [-45.083, 38.184], [-47.812, 37.799], [-50.495, 37.298], [-53.122, 36.684], [-55.684, 35.96], [-58.174, 35.131], [-60.585, 34.202], [-62.913, 33.177], [-65.155, 32.062]]],
    ["Novosibirsk", "Spitsbergen", 2350, 85.097, 53.698, -13.194, 77.329, 82.92, 55.03, 15.65, 78.22, [[85.097, 53.698], [83.773, 56.072], [82.252, 58.425], [80.486, 60.753], [78.418, 63.047], [75.969, 65.301], [73.035, 67.5], [69.477, 69.627], [65.111, 71.658], [59.698, 73.556], [52.953, 75.271], [44.583, 76.73], [34.427, 77.843], [22.68, 78.506], [10.093, 78.642], [-2.195, 78.232], [-13.194, 77.329]]],
    ["Guam", "Tokyo", 1625, 145.066, 10.574, 134.442, 48.815, 144.79, 13.44, 139.69, 35.68, [[145.066, 10.574], [144.713, 13.007], [144.337, 15.436], [143.935, 17.863], [143.506, 20.285], [143.045, 22.703], [142.551, 25.117], [142.018, 27.525], [141.443, 29.927], [140.819, 32.323], [140.142, 34.712], [139.404, 37.092], [138.596, 39.462], [137.709, 41.822], [136.731, 44.168], [135.648, 46.5], [134.442, 48.815]]],
    ["Bathurst (Gambia)", "Natal (Brazil)", 1850, -16.341, 14.935, -36.508, -9.682, -16.58, 13.45, -35.21, -5.79, [[-16.341, 14.935], [-17.955, 13.748], [-19.519, 12.503], [-21.032, 11.201], [-22.494, 9.847], [-23.908, 8.442], [-25.272, 6.989], [-26.589, 5.491], [-27.86, 3.949], [-29.085, 2.367], [-30.266, 0.746], [-31.404, -0.911], [-32.502, -2.604], [-33.559, -4.328], [-34.579, -6.084], [-35.561, -7.869], [-36.508, -9.682]]],
    ["Freetown (Sierra Leone)", "Natal (Brazil)", 1850, -7.121, 9.194, -36.899, -8.936, -13.23, 8.48, -35.21, -5.79, [[-7.121, 9.194], [-9.289, 8.819], [-11.434, 8.329], [-13.55, 7.727], [-15.633, 7.013], [-17.678, 6.192], [-19.681, 5.267], [-21.638, 4.24], [-23.546, 3.115], [-25.404, 1.897], [-27.209, 0.588], [-28.961, -0.806], [-30.658, -2.283], [-32.3, -3.838], [-33.887, -5.468], [-35.42, -7.168], [-36.899, -8.936]]],
    ["Spitsbergen", "Fairbanks (Alaska)", 2550, 18.066, 77.514, -149.2, 63.226, 15.65, 78.22, -147.72, 64.84, [[18.066, 77.514], [15.969, 79.92], [12.566, 82.304], [6.16, 84.636], [-9.423, 86.803], [-59.015, 88.108], [-113.889, 87.024], [-131.541, 84.897], [-138.521, 82.574], [-142.147, 80.194], [-144.351, 77.79], [-145.829, 75.373], [-146.887, 72.95], [-147.682, 70.523], [-148.3, 68.092], [-148.795, 65.66], [-149.2, 63.226]]],
    ["Tokyo", "Midway", 2500, 130.126, 33.338, -177.322, 27.961, 139.69, 35.68, -177.38, 28.21, [[130.126, 33.338], [133.302, 34.436], [136.595, 35.358], [139.99, 36.092], [143.466, 36.633], [147.0, 36.974], [150.565, 37.111], [154.136, 37.042], [157.683, 36.769], [161.181, 36.294], [164.605, 35.623], [167.934, 34.763], [171.151, 33.722], [174.241, 32.511], [177.196, 31.14], [-179.991, 29.62], [-177.322, 27.961]]],
    ["Guam", "Wake Island", 1500, 143.922, 13.454, 168.389, 18.917, 144.79, 13.44, 166.65, 19.28, [[143.922, 13.454], [145.312, 14.172], [146.729, 14.845], [148.17, 15.47], [149.634, 16.048], [151.12, 16.577], [152.627, 17.056], [154.153, 17.484], [155.696, 17.859], [157.254, 18.182], [158.824, 18.451], [160.406, 18.667], [161.995, 18.827], [163.591, 18.932], [165.19, 18.983], [166.79, 18.978], [168.389, 18.917]]],
    ["Natal (Brazil)", "Rio de Janeiro", 1300, -31.702, -1.768, -43.894, -22.987, -35.21, -5.79, -43.17, -22.91, [[-31.702, -1.768], [-32.621, -2.947], [-33.517, -4.149], [-34.391, -5.374], [-35.242, -6.62], [-36.071, -7.887], [-36.879, -9.174], [-37.666, -10.48], [-38.432, -11.805], [-39.179, -13.147], [-39.906, -14.507], [-40.615, -15.883], [-41.305, -17.274], [-41.978, -18.681], [-42.633, -20.103], [-43.272, -21.538], [-43.894, -22.987]]],
    ["Manila", "Guam", 1600, 118.097, 13.198, 145.706, 13.108, 120.98, 14.6, 144.79, 13.44, [[118.097, 13.198], [119.77, 13.707], [121.464, 14.15], [123.176, 14.526], [124.904, 14.835], [126.644, 15.074], [128.394, 15.244], [130.15, 15.343], [131.91, 15.373], [133.669, 15.332], [135.424, 15.22], [137.173, 15.039], [138.911, 14.789], [140.637, 14.469], [142.346, 14.082], [144.037, 13.628], [145.706, 13.108]]],
    ["Natal (Brazil)", "Belém", 975, -34.21, -6.451, -49.241, -1.281, -35.21, -5.79, -48.5, -1.46, [[-34.21, -6.451], [-35.094, -5.944], [-35.986, -5.46], [-36.888, -5.0], [-37.798, -4.563], [-38.717, -4.15], [-39.643, -3.762], [-40.577, -3.399], [-41.517, -3.06], [-42.465, -2.747], [-43.418, -2.459], [-44.377, -2.197], [-45.342, -1.961], [-46.311, -1.752], [-47.284, -1.568], [-48.261, -1.411], [-49.241, -1.281]]],
    ["St. Helena", "Ascension Island", 800, -4.399, -16.404, -16.207, -7.114, -5.72, -15.92, -14.36, -7.95, [[-4.399, -16.404], [-5.072, -15.702], [-5.754, -15.015], [-6.445, -14.343], [-7.145, -13.687], [-7.854, -13.046], [-8.572, -12.421], [-9.298, -11.812], [-10.033, -11.22], [-10.776, -10.645], [-11.528, -10.087], [-12.288, -9.546], [-13.056, -9.023], [-13.832, -8.518], [-14.616, -8.032], [-15.408, -7.563], [-16.207, -7.114]]],
    ["Belém", "Rio de Janeiro", 1500, -49.104, -0.423, -43.544, -22.879, -48.5, -1.46, -43.17, -22.91, [[-49.104, -0.423], [-48.677, -1.796], [-48.263, -3.174], [-47.861, -4.556], [-47.471, -5.943], [-47.092, -7.335], [-46.723, -8.73], [-46.365, -10.13], [-46.017, -11.533], [-45.678, -12.94], [-45.348, -14.35], [-45.027, -15.764], [-44.715, -17.181], [-44.411, -18.601], [-44.114, -20.024], [-43.825, -21.45], [-43.544, -22.879]]],
    ["Canton (Hong Kong)", "Chungking", 725, 119.311, 16.959, 97.599, 34.281, 114.17, 22.3, 106.55, 29.56, [[119.311, 16.959], [118.282, 18.277], [117.214, 19.571], [116.107, 20.84], [114.96, 22.082], [113.769, 23.296], [112.536, 24.48], [111.257, 25.632], [109.933, 26.751], [108.561, 27.835], [107.142, 28.883], [105.675, 29.891], [104.158, 30.859], [102.592, 31.784], [100.976, 32.664], [99.312, 33.497], [97.599, 34.281]]],
    ["Azores (Portugal)", "New York", 2400, -25.648, 37.175, -75.723, 40.21, -25.67, 37.74, -74.01, 40.71, [[-25.648, 37.175], [-28.3, 38.424], [-31.077, 39.558], [-33.975, 40.567], [-36.986, 41.445], [-40.099, 42.184], [-43.299, 42.778], [-46.571, 43.221], [-49.894, 43.509], [-53.247, 43.639], [-56.607, 43.61], [-59.952, 43.422], [-63.259, 43.076], [-66.506, 42.577], [-69.676, 41.929], [-72.753, 41.137], [-75.723, 40.21]]],
    ["Wake Island", "Midway", 1200, 167.837, 18.476, -177.741, 28.691, 166.65, 19.28, -177.38, 28.21, [[167.837, 18.476], [168.61, 19.229], [169.399, 19.968], [170.205, 20.694], [171.027, 21.406], [171.867, 22.104], [172.724, 22.787], [173.599, 23.454], [174.491, 24.106], [175.4, 24.741], [176.327, 25.359], [177.272, 25.961], [178.235, 26.544], [179.215, 27.11], [-179.788, 27.656], [-178.773, 28.183], [-177.741, 28.691]]],
    ["Dutch Harbor (Alaska)", "Honolulu", 2300, -165.514, 54.582, -158.035, 21.147, -166.54, 53.89, -157.86, 21.31, [[-165.514, 54.582], [-164.658, 52.525], [-163.89, 50.46], [-163.2, 48.389], [-162.574, 46.312], [-162.006, 44.231], [-161.487, 42.145], [-161.011, 40.056], [-160.574, 37.964], [-160.17, 35.869], [-159.797, 33.772], [-159.45, 31.672], [-159.128, 29.57], [-158.827, 27.467], [-158.546, 25.361], [-158.282, 23.255], [-158.035, 21.147]]],
    ["Panama", "Quito", 675, -79.38, 11.209, -78.644, -2.113, -79.52, 8.98, -78.47, -0.18, [[-79.38, 11.209], [-79.327, 10.377], [-79.275, 9.545], [-79.224, 8.712], [-79.174, 7.88], [-79.125, 7.047], [-79.077, 6.215], [-79.029, 5.382], [-78.983, 4.55], [-78.938, 3.717], [-78.894, 2.884], [-78.85, 2.052], [-78.807, 1.219], [-78.765, 0.386], [-78.724, -0.447], [-78.684, -1.28], [-78.644, -2.113]]],
    ["Singapore", "Colombo (Ceylon)", 1750, 104.522, 1.461, 76.81, 6.217, 103.85, 1.29, 79.85, 6.93, [[104.522, 1.461], [102.93, 2.325], [101.309, 3.12], [99.658, 3.844], [97.981, 4.496], [96.279, 5.073], [94.556, 5.574], [92.814, 5.999], [91.056, 6.344], [89.285, 6.611], [87.504, 6.797], [85.717, 6.902], [83.928, 6.927], [82.139, 6.87], [80.354, 6.733], [78.576, 6.515], [76.81, 6.217]]],
    ["New York", "Bermuda", 775, -75.196, 42.146, -64.532, 31.72, -74.01, 40.71, -64.78, 32.3, [[-75.196, 42.146], [-74.399, 41.553], [-73.621, 40.95], [-72.862, 40.339], [-72.122, 39.719], [-71.4, 39.091], [-70.696, 38.455], [-70.009, 37.811], [-69.339, 37.16], [-68.685, 36.502], [-68.047, 35.838], [-67.425, 35.167], [-66.818, 34.489], [-66.225, 33.805], [-65.647, 33.116], [-65.083, 32.421], [-64.532, 31.72]]],
    ["Nouméa", "Suva (Fiji)", 850, 163.655, -23.616, 179.899, -18.062, 166.46, -22.28, 178.44, -18.14, [[163.655, -23.616], [164.613, -23.015], [165.581, -22.446], [166.558, -21.909], [167.545, -21.406], [168.54, -20.935], [169.543, -20.498], [170.554, -20.096], [171.572, -19.728], [172.597, -19.395], [173.627, -19.097], [174.663, -18.834], [175.704, -18.608], [176.748, -18.417], [177.796, -18.262], [178.847, -18.144], [179.899, -18.062]]],
    ["Tashkent", "Novosibirsk", 1100, 69.049, 40.56, 84.827, 55.08, 69.24, 41.3, 82.92, 55.03, [[69.049, 40.56], [69.751, 41.546], [70.482, 42.525], [71.243, 43.495], [72.037, 44.457], [72.865, 45.41], [73.728, 46.353], [74.63, 47.286], [75.572, 48.207], [76.556, 49.117], [77.584, 50.014], [78.659, 50.898], [79.784, 51.768], [80.96, 52.622], [82.191, 53.459], [83.479, 54.279], [84.827, 55.08]]],
    ["Perth", "Bandoeng (Java)", 1750, 116.433, -31.652, 105.853, -3.492, 115.86, -31.95, 107.61, -6.91, [[116.433, -31.652], [115.92, -29.797], [115.391, -27.953], [114.845, -26.119], [114.281, -24.295], [113.7, -22.483], [113.099, -20.683], [112.478, -18.896], [111.837, -17.122], [111.175, -15.361], [110.49, -13.616], [109.781, -11.885], [109.049, -10.171], [108.291, -8.473], [107.506, -6.794], [106.694, -5.133], [105.853, -3.492]]]
  ];

  var st = { layer: null, alpha: 1, sel: -1, api: null };

  // ---------------------------------------------------------------- printed text panels
  // The map's four printed text panels sit in the sheet corners, outside the round world. They are
  // cut out of the warped overlay (filled with map/ocean) and shown instead as their printed titles
  // (straight, screen-aligned labels) at the panel's place on the disc; tapping a title opens the panel as an unwarped crop of the scan.
  var BOXES = [
    { id: "tl", title: "Global War Strategy Map", lon: 150.16, lat: -71.37, w: 1235, h: 1477 },
    { id: "tr", title: "Explanation of Projection", lon: 29.24, lat: -71.77, w: 1239, h: 1477 },
    { id: "bl", title: "Airline Distances", lon: -150.67, lat: -71.58, w: 1240, h: 1470 },
    { id: "br", title: "Air Map of the World", lon: -29.82, lat: -71.74, w: 1248, h: 1475 }
  ];
  var titleIcons = {};
  // The panel's printed title as a straight, screen-aligned label in the map's own title style
  // (bold condensed serif, dark ink, thin paper halo so it reads over the print).
  function titleIcon(b) {
    if (titleIcons[b.id]) return titleIcons[b.id];
    var s = 3, fs = 17, sx = 0.8, text = b.title.toUpperCase();
    var font = "700 " + fs + "px 'Bodoni 72', 'Didot', 'Century Schoolbook', 'Times New Roman', Georgia, serif";
    var m = document.createElement("canvas").getContext("2d"); m.font = font;
    var tw = Math.ceil(m.measureText(text).width * sx) + 10, th = fs + 10;
    var c = document.createElement("canvas"); c.width = tw * s; c.height = th * s;
    var g = c.getContext("2d"); g.scale(s, s);
    g.font = font; g.textBaseline = "middle"; g.textAlign = "center";
    g.save(); g.translate(tw / 2, th / 2 + 0.5); g.scale(sx, 1);
    g.lineJoin = "round"; g.lineWidth = 3.2; g.strokeStyle = "rgba(246,236,210,0.92)"; g.strokeText(text, 0, 0);
    g.fillStyle = "#1f150c"; g.fillText(text, 0, 0);
    g.restore();
    titleIcons[b.id] = { url: c.toDataURL("image/png"), w: tw, h: th };
    return titleIcons[b.id];
  }
  function addPins(v) {
    if (st.pins || !v) return;
    st.pins = BOXES.map(function (b) {
      var ic = titleIcon(b);
      return v.entities.add({
        id: "gs-airmap-box-" + b.id,
        position: C.Cartesian3.fromDegrees(b.lon, b.lat),
        billboard: { image: ic.url, width: ic.w, height: ic.h, verticalOrigin: C.VerticalOrigin.CENTER, horizontalOrigin: C.HorizontalOrigin.CENTER,
          disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
    });
    // A plain DOM click on the map canvas (mouse click or finger tap), then a Cesium pick.
    var cv = v.scene.canvas;
    st.pinClick = function (ev) {
      var r = cv.getBoundingClientRect();
      var p = v.scene.pick(new C.Cartesian2(ev.clientX - r.left, ev.clientY - r.top)), id = p && p.id && p.id.id;
      if (typeof id === "string" && id.indexOf("gs-airmap-box-") === 0) {
        st.pinTap = Date.now();
        openBox(id.slice(14));
      }
    };
    cv.addEventListener("click", st.pinClick);
    v.scene.requestRender();
  }
  function removePins(v) {
    if (st.pinClick && v) { v.scene.canvas.removeEventListener("click", st.pinClick); }
    st.pinClick = null;
    if (st.pins && v) st.pins.forEach(function (e) { v.entities.remove(e); });
    st.pins = null;
    closeBox();
  }
  function closeBox() { var d = document.getElementById("gs-airmap-box"); if (d) d.remove(); }
  function openBox(bid) {
    var b = BOXES.filter(function (x) { return x.id === bid; })[0];
    if (!b) return;
    ensureStyle();
    closeBox();
    var d = document.createElement("div");
    d.id = "gs-airmap-box"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", b.title);
    d.innerHTML = '<div class="gs-amb-head"><span>' + esc(b.title.toUpperCase()) + '</span><button type="button" class="gs-amb-x" aria-label="Close">&#x2715;</button></div>' +
      '<div class="gs-amb-body"><img alt="' + esc(b.title) + ' (printed panel, 1943 Air Map of the World)" width="' + b.w + '" height="' + b.h + '" src="/images/air-map-1943-box-' + b.id + '.webp?v=' + V + '"></div>' +
      '<div class="gs-amb-foot">Printed panel from the 1943 map. Tap the text to zoom; pinch or scroll to read.</div>';
    d.querySelector(".gs-amb-x").addEventListener("click", function (ev) { ev.stopPropagation(); closeBox(); });
    var img = d.querySelector("img");
    var opened = Date.now();
    img.addEventListener("click", function () { if (Date.now() - opened > 600) d.classList.toggle("is-zoom"); });
    ["pointerdown", "pointerup", "click", "wheel", "touchstart", "touchend", "dblclick"].forEach(function (t) { d.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
    document.body.appendChild(d);
  }
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeBox(); });

  function remove() {
    var v = viewer();
    if (st.layer && v) st.layer.forEach(function (l) { try { v.imageryLayers.remove(l, true); } catch (e) { /* gone */ } });
    st.layer = null;
    removePins(v);
  }
  var mapTiles = function (prefix, nt, ver) {
    // Hi-res printed map in latitude bands of 30 degrees; each band is split into tiles whose
    // width follows the band's circumference on the disc, so the map has about the same
    // sharpness everywhere (7 to 12 km per pixel where the map is printed) and no texture is wider than 2048 px.
    var out = [];
    nt.forEach(function (n, b) {
      // neighbouring tiles overlap by OV degrees on inner edges (the images include it), so no hairline seams
      var OV = 0.15, top = 90 - 30 * b + (b > 0 ? OV : 0), bot = b < 5 ? 60 - 30 * b - OV : -89.9;
      for (var t = 0; t < n; t++) out.push(C.SingleTileImageryProvider.fromUrl("/images/" + prefix + "-b" + b + "-" + t + ".webp?v=" + ver,
        { rectangle: C.Rectangle.fromDegrees(-180 + 360 * t / n - (t > 0 ? OV : 0), bot, -180 + 360 * (t + 1) / n + (t < n - 1 ? OV : 0), top) }));
    });
    return out;
  };
  function add() {
    var v = viewer();
    if (!v || st.layer) return;
    Promise.all(mapTiles("air-map-1943-hd", [2, 3, 5, 6, 5, 6], V)).then(function (prs) {
      if (!window.GsaFlatEarthTests.overlayWanted(KEY)) return;
      st.layer = prs.map(function (pr) { var l = v.imageryLayers.addImageryProvider(pr); l.alpha = st.alpha; l._gsOpaqueMap = true; return l; });
      addPins(v);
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
      "#gs-airmap-box { position: fixed; z-index: 2147483000; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, calc(100vw - 20px)); max-height: calc(100vh - 40px); max-height: calc(100dvh - 40px); display: flex; flex-direction: column; background: #10181c; border: 1px solid #3c5560; border-radius: 10px; box-shadow: 0 10px 40px rgba(0,0,0,.6); color: #e8eef0; font: 12px/1.4 system-ui, sans-serif; }",
      "#gs-airmap-box .gs-amb-head { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 12px; font-weight: 600; letter-spacing: .08em; color: #ffd166; }",
      "#gs-airmap-box .gs-amb-x { width: 36px; height: 36px; border: 0; border-radius: 8px; background: #22343c; color: #fff; font-size: 16px; cursor: pointer; }",
      "#gs-airmap-box .gs-amb-body { overflow: auto; -webkit-overflow-scrolling: touch; touch-action: pan-x pan-y pinch-zoom; padding: 0 8px; flex: 1 1 auto; min-height: 0; }",
      "#gs-airmap-box .gs-amb-body img { display: block; width: 100%; height: auto; image-rendering: auto; cursor: zoom-in; border-radius: 4px; }",
      "#gs-airmap-box.is-zoom .gs-amb-body img { width: 200%; max-width: none; cursor: zoom-out; }",
      "#gs-airmap-box .gs-amb-foot { padding: 6px 12px 10px; color: #9fb4bc; font-size: 11px; }",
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
        if (Date.now() - (st.pinTap || 0) < 600 || document.getElementById("gs-airmap-box")) return;
        var i = nearest(api, ll);
        if (i >= 0) showLine(api, i);
      });
    },
    stop: function () { remove(); clearExtra(); st.sel = -1; st.api = null; }
  });
})();
