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
    ["Los Angeles", "Papeete", 4000, -119.235, 34.867, -149.492, -17.46, -118.24, 34.05, -149.57, -17.53, [[-119.235, 34.867], [-125.695, 29.755], [-131.107, 24.005], [-135.594, 17.799], [-139.346, 11.198], [-142.528, 4.257], [-145.232, -2.898], [-147.518, -10.138], [-149.492, -17.46]]],
    ["Pearl Harbor (Honolulu)", "San Francisco", 2400, -161.796, 16.951, -121.543, 37.26, -157.95, 21.35, -122.42, 37.77, [[-161.796, 16.951], [-158.225, 20.936], [-154.205, 24.699], [-149.786, 27.958], [-144.872, 30.919], [-139.556, 33.351], [-133.848, 35.232], [-127.782, 36.568], [-121.543, 37.26]]],
    ["Chungking", "Tashkent", 2325, 110.719, 25.319, 67.493, 41.437, 106.55, 29.56, 69.24, 41.3, [[110.719, 25.319], [106.77, 28.838], [102.487, 32.003], [97.593, 34.834], [92.383, 37.226], [86.531, 39.142], [80.485, 40.525], [73.963, 41.281], [67.493, 41.437]]],
    ["Azores (Portugal)", "Bermuda", 2050, -23.126, 37.048, -65.269, 32.476, -25.67, 37.74, -64.78, 32.3, [[-23.126, 37.048], [-28.49, 38.155], [-33.948, 38.719], [-39.526, 38.841], [-45.169, 38.492], [-50.604, 37.58], [-55.771, 36.263], [-60.704, 34.581], [-65.269, 32.476]]],
    ["Novosibirsk", "Spitsbergen", 2350, 85.037, 53.865, -13.209, 77.358, 82.92, 55.03, 15.65, 78.22, [[85.037, 53.865], [82.282, 58.567], [78.541, 63.212], [73.112, 67.682], [65.058, 71.786], [52.994, 75.348], [34.719, 77.929], [10.321, 78.737], [-13.209, 77.358]]],
    ["Guam", "Tokyo", 1625, 145.199, 10.427, 134.395, 48.957, 144.79, 13.44, 139.69, 35.68, [[145.199, 10.427], [144.444, 15.364], [143.602, 20.284], [142.656, 25.169], [141.556, 30.019], [140.248, 34.84], [138.663, 39.605], [136.734, 44.312], [134.395, 48.957]]],
    ["Bathurst (Gambia)", "Natal (Brazil)", 1850, -16.336, 14.911, -36.539, -9.762, -16.58, 13.45, -35.21, -5.79, [[-16.336, 14.911], [-19.5, 12.472], [-22.461, 9.793], [-25.228, 6.908], [-27.82, 3.846], [-30.247, 0.644], [-32.506, -2.705], [-34.599, -6.179], [-36.539, -9.762]]],
    ["Freetown (Sierra Leone)", "Natal (Brazil)", 1850, -7.077, 9.109, -36.918, -9.019, -13.23, 8.48, -35.21, -5.79, [[-7.077, 9.109], [-11.437, 8.224], [-15.583, 6.91], [-19.663, 5.15], [-23.531, 3.025], [-27.184, 0.551], [-30.683, -2.335], [-33.878, -5.493], [-36.918, -9.019]]],
    ["Spitsbergen", "Fairbanks (Alaska)", 2550, 18.253, 77.599, -149.081, 63.342, 15.65, 78.22, -147.72, 64.84, [[18.253, 77.599], [12.346, 82.372], [-9.124, 86.793], [-114.497, 87.055], [-137.934, 82.629], [-144.239, 77.888], [-146.807, 73.06], [-147.969, 68.233], [-149.081, 63.342]]],
    ["Tokyo", "Midway", 2500, 130.072, 33.526, -177.256, 27.772, 139.69, 35.68, -177.38, 28.21, [[130.072, 33.526], [136.674, 35.502], [143.547, 36.817], [150.697, 37.185], [157.774, 36.771], [164.673, 35.502], [171.181, 33.564], [177.234, 31.003], [-177.256, 27.772]]],
    ["Guam", "Wake Island", 1500, 144.094, 13.315, 168.457, 18.68, 144.79, 13.44, 166.65, 19.28, [[144.094, 13.315], [146.932, 14.706], [149.853, 15.898], [152.831, 16.891], [155.879, 17.662], [158.97, 18.235], [162.112, 18.59], [165.279, 18.743], [168.457, 18.68]]],
    ["Natal (Brazil)", "Rio de Janeiro", 1300, -31.692, -1.866, -43.941, -23.053, -35.21, -5.79, -43.17, -22.91, [[-31.692, -1.866], [-33.535, -4.174], [-35.234, -6.708], [-36.903, -9.204], [-38.44, -11.874], [-39.931, -14.558], [-41.334, -17.332], [-42.659, -20.188], [-43.941, -23.053]]],
    ["Manila", "Guam", 1600, 117.996, 13.181, 145.855, 12.946, 120.98, 14.6, 144.79, 13.44, [[117.996, 13.181], [121.395, 14.166], [124.843, 14.945], [128.377, 15.289], [131.93, 15.361], [135.479, 15.27], [139.022, 14.795], [142.478, 13.956], [145.855, 12.946]]],
    ["Natal (Brazil)", "Belém", 975, -34.191, -6.518, -49.274, -1.255, -35.21, -5.79, -48.5, -1.46, [[-34.191, -6.518], [-35.978, -5.514], [-37.816, -4.565], [-39.65, -3.787], [-41.518, -3.102], [-43.449, -2.444], [-45.38, -1.937], [-47.297, -1.579], [-49.274, -1.255]]],
    ["St. Helena", "Ascension Island", 800, -4.317, -16.382, -16.152, -7.142, -5.72, -15.92, -14.36, -7.95, [[-4.317, -16.382], [-5.699, -14.996], [-7.067, -13.621], [-8.535, -12.426], [-9.952, -11.249], [-11.506, -10.084], [-12.989, -9.023], [-14.59, -8.113], [-16.152, -7.142]]],
    ["Belém", "Rio de Janeiro", 1500, -49.141, -0.428, -43.591, -23.038, -48.5, -1.46, -43.17, -22.91, [[-49.141, -0.428], [-48.315, -3.24], [-47.504, -6.005], [-46.737, -8.782], [-46.049, -11.64], [-45.389, -14.49], [-44.738, -17.294], [-44.134, -20.133], [-43.591, -23.038]]],
    ["Canton (Hong Kong)", "Chungking", 725, 119.227, 17.057, 97.512, 34.509, 114.17, 22.3, 106.55, 29.56, [[119.227, 17.057], [117.165, 19.696], [114.889, 22.219], [112.422, 24.616], [109.808, 26.875], [107.075, 28.995], [104.121, 31.007], [100.91, 32.869], [97.512, 34.509]]],
    ["Azores (Portugal)", "New York", 2400, -25.7, 37.344, -75.774, 40.59, -25.67, 37.74, -74.01, 40.71, [[-25.7, 37.344], [-31.08, 39.818], [-36.991, 41.62], [-43.338, 42.984], [-49.936, 43.845], [-56.671, 43.942], [-63.3, 43.41], [-69.744, 42.359], [-75.774, 40.59]]],
    ["Wake Island", "Midway", 1200, 167.936, 18.26, -177.726, 28.549, 166.65, 19.28, -177.38, 28.21, [[167.936, 18.26], [169.515, 19.773], [171.085, 21.178], [172.799, 22.541], [174.595, 23.863], [176.357, 25.158], [178.277, 26.4], [-179.711, 27.528], [-177.726, 28.549]]],
    ["Dutch Harbor (Alaska)", "Honolulu", 2300, -165.455, 54.591, -157.962, 21.131, -166.54, 53.89, -157.86, 21.31, [[-165.455, 54.591], [-163.892, 50.461], [-162.512, 46.307], [-161.381, 42.151], [-160.502, 38.004], [-159.756, 33.831], [-159.029, 29.595], [-158.43, 25.356], [-157.962, 21.131]]],
    ["Panama", "Quito", 675, -79.329, 11.503, -78.575, -2.031, -79.52, 8.98, -78.47, -0.18, [[-79.329, 11.503], [-79.217, 9.865], [-79.106, 8.206], [-79.02, 6.471], [-78.921, 4.756], [-78.835, 3.118], [-78.729, 1.434], [-78.673, -0.306], [-78.575, -2.031]]],
    ["Singapore", "Colombo (Ceylon)", 1750, 104.458, 1.34, 76.704, 6.316, 103.85, 1.29, 79.85, 6.93, [[104.458, 1.34], [101.29, 2.986], [97.937, 4.394], [94.565, 5.558], [91.018, 6.289], [87.492, 6.845], [83.869, 6.951], [80.279, 6.786], [76.704, 6.316]]],
    ["New York", "Bermuda", 775, -75.251, 42.551, -64.612, 32.114, -74.01, 40.71, -64.78, 32.3, [[-75.251, 42.551], [-73.674, 41.388], [-72.126, 40.131], [-70.767, 38.853], [-69.46, 37.537], [-68.119, 36.183], [-66.9, 34.843], [-65.774, 33.514], [-64.612, 32.114]]],
    ["Nouméa", "Suva (Fiji)", 850, 163.685, -23.946, 179.899, -18.361, 166.46, -22.28, 178.44, -18.14, [[163.685, -23.946], [165.64, -22.784], [167.605, -21.774], [169.574, -20.908], [171.592, -20.132], [173.672, -19.462], [175.743, -18.932], [177.804, -18.566], [179.899, -18.361]]],
    ["Tashkent", "Novosibirsk", 1100, 68.902, 40.863, 84.775, 55.296, 69.24, 41.3, 82.92, 55.03, [[68.902, 40.863], [70.356, 42.783], [71.902, 44.742], [73.614, 46.586], [75.443, 48.469], [77.482, 50.22], [79.68, 52.007], [82.114, 53.639], [84.775, 55.296]]],
    ["Perth", "Bandoeng (Java)", 1750, 116.341, -32.059, 105.815, -3.76, 115.86, -31.95, 107.61, -6.91, [[116.341, -32.059], [115.3, -28.415], [114.222, -24.7], [113.037, -21.087], [111.763, -17.484], [110.407, -13.908], [108.956, -10.486], [107.456, -7.013], [105.815, -3.76]]]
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
    Promise.all(mapTiles("air-map-1943-hd", [2, 3, 5, 6, 4, 5], V)).then(function (prs) {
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
