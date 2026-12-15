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
  var V = "ng20261215f";
  var KEY = "fe-airmap";
  var WORLD = [{ lon: 0, lat: 0 }, { lon: 90, lat: 0 }, { lon: 180, lat: 0 }, { lon: -90, lat: 0 }, { lon: 0, lat: 80 }, { lon: 0, lat: -80 }];
  function viewer() { try { return window.GsaFlatEarth.viewer(); } catch (e) { return null; } }

  // [Point A, Point B, printed 1943 statute miles, line end A lon, lat, line end B lon, lat, city A lon, lat, city B lon, lat, warped polyline samples [lon, lat]]
  var LINES = [
    ["Los Angeles", "Papeete", 4000, -119.29, 34.882, -149.52, -65.388, -118.24, 34.05, -149.57, -17.53, [[-119.29, 34.882], [-125.714, 29.785], [-131.087, 24.037], [-135.578, 17.786], [-139.343, 11.146], [-142.518, 4.219], [-145.22, -2.881], [-147.526, -10.102], [-149.52, -65.388]]],
    ["Pearl Harbor (Honolulu)", "San Francisco", 2400, -161.821, 16.965, -121.52, 37.258, -157.95, 21.35, -122.42, 37.77, [[-161.821, 16.965], [-121.52, 37.258]]],
    ["Chungking", "Tashkent", 2325, 110.697, 25.317, 67.47, 41.399, 106.55, 29.56, 69.24, 41.3, [[110.697, 25.317], [67.47, 41.399]]],
    ["Azores (Portugal)", "Bermuda", 2050, -23.086, 37.051, -65.253, 32.425, -25.67, 37.74, -64.78, 32.3, [[-23.086, 37.051], [-65.253, 32.425]]],
    ["Novosibirsk", "Spitsbergen", 2350, 85.09, 53.894, -13.154, 77.386, 82.92, 55.03, 15.65, 78.22, [[85.09, 53.894], [-13.154, 77.386]]],
    ["Guam", "Tokyo", 1625, 145.227, 10.404, 134.466, 48.961, 144.79, 13.44, 139.69, 35.68, [[145.227, 10.404], [134.466, 48.961]]],
    ["Bathurst (Gambia)", "Natal (Brazil)", 1850, -16.337, 14.883, -36.524, -9.742, -16.58, 13.45, -35.21, -5.79, [[-16.337, 14.883], [-36.524, -9.742]]],
    ["Freetown (Sierra Leone)", "Natal (Brazil)", 1850, -7.098, 9.071, -36.916, -8.995, -13.23, 8.48, -35.21, -5.79, [[-7.098, 9.071], [-36.916, -8.995]]],
    ["Spitsbergen", "Fairbanks (Alaska)", 2550, 18.111, 77.594, -149.003, 63.351, 15.65, 78.22, -147.72, 64.84, [[18.111, 77.594], [-149.003, 63.351]]],
    ["Tokyo", "Midway", 2500, 130.114, 33.517, -177.283, 27.815, 139.69, 35.68, -177.38, 28.21, [[130.114, 33.517], [-177.283, 27.815]]],
    ["Guam", "Wake Island", 1500, 144.071, 13.345, 168.489, 18.674, 144.79, 13.44, 166.65, 19.28, [[144.071, 13.345], [168.489, 18.674]]],
    ["Natal (Brazil)", "Rio de Janeiro", 1300, -31.697, -1.833, -43.944, -90.0, -35.21, -5.79, -43.17, -22.91, [[-31.697, -1.833], [-33.52, -4.209], [-35.251, -6.678], [-36.896, -9.233], [-38.457, -11.869], [-39.938, -20.932], [-41.343, -54.088], [-42.677, -87.828], [-43.944, -90.0]]],
    ["Manila", "Guam", 1600, 118.003, 13.213, 145.869, 12.964, 120.98, 14.6, 144.79, 13.44, [[118.003, 13.213], [145.869, 12.964]]],
    ["Natal (Brazil)", "Belém", 975, -34.216, -6.51, -49.292, -1.285, -35.21, -5.79, -48.5, -1.46, [[-34.216, -6.51], [-49.292, -1.285]]],
    ["St. Helena", "Ascension Island", 800, -4.326, -43.319, -16.17, -7.156, -5.72, -15.92, -14.36, -7.95, [[-4.326, -43.319], [-5.686, -26.15], [-7.082, -13.662], [-8.513, -12.41], [-9.979, -11.223], [-11.478, -10.102], [-13.011, -9.048], [-14.576, -8.066], [-16.17, -7.156]]],
    ["Belém", "Rio de Janeiro", 1500, -49.155, -0.421, -43.593, -90.0, -48.5, -1.46, -43.17, -22.91, [[-49.155, -0.421], [-48.312, -3.193], [-47.517, -5.982], [-46.768, -8.786], [-46.061, -11.603], [-45.393, -19.17], [-44.761, -53.006], [-44.162, -86.872], [-43.593, -90.0]]],
    ["Canton (Hong Kong)", "Chungking", 725, 119.221, 17.038, 97.547, 34.468, 114.17, 22.3, 106.55, 29.56, [[119.221, 17.038], [97.547, 34.468]]],
    ["Azores (Portugal)", "New York", 2400, -25.655, 37.334, -75.757, 40.607, -25.67, 37.74, -74.01, 40.71, [[-25.655, 37.334], [-75.757, 40.607]]],
    ["Wake Island", "Midway", 1200, 167.94, 18.23, -177.703, 28.545, 166.65, 19.28, -177.38, 28.21, [[167.94, 18.23], [-177.703, 28.545]]],
    ["Dutch Harbor (Alaska)", "Honolulu", 2300, -165.474, 54.579, -157.945, 21.143, -166.54, 53.89, -157.86, 21.31, [[-165.474, 54.579], [-157.945, 21.143]]],
    ["Panama", "Quito", 675, -79.326, 11.541, -78.581, -1.99, -79.52, 8.98, -78.47, -0.18, [[-79.326, 11.541], [-78.581, -1.99]]],
    ["Singapore", "Colombo (Ceylon)", 1750, 104.47, 1.308, 76.699, 6.288, 103.85, 1.29, 79.85, 6.93, [[104.47, 1.308], [76.699, 6.288]]],
    ["New York", "Bermuda", 775, -75.226, 42.534, -64.633, 32.078, -74.01, 40.71, -64.78, 32.3, [[-75.226, 42.534], [-64.633, 32.078]]],
    ["Nouméa", "Suva (Fiji)", 850, 163.703, -90.0, 179.917, -82.199, 166.46, -22.28, 178.44, -18.14, [[163.703, -90.0], [165.627, -90.0], [167.588, -90.0], [169.582, -90.0], [171.607, -90.0], [173.657, -90.0], [175.728, -90.0], [177.817, -85.516], [179.917, -82.199]]],
    ["Tashkent", "Novosibirsk", 1100, 68.88, 40.833, 84.829, 55.27, 69.24, 41.3, 82.92, 55.03, [[68.88, 40.833], [84.829, 55.27]]],
    ["Perth", "Bandoeng (Java)", 1750, 116.348, -90.0, 105.796, -3.712, 115.86, -31.95, 107.61, -6.91, [[116.348, -90.0], [115.309, -90.0], [114.203, -90.0], [113.023, -90.0], [111.764, -65.083], [110.419, -13.941], [108.981, -10.465], [107.443, -7.053], [105.796, -3.712]]]
  ];

  var st = { layer: null, alpha: 0.7, sel: -1, api: null };

  function remove() {
    var v = viewer();
    if (st.layer && v) st.layer.forEach(function (l) { try { v.imageryLayers.remove(l, true); } catch (e) { /* gone */ } });
    st.layer = null;
  }
  function add() {
    var v = viewer();
    if (!v || st.layer) return;
    Promise.all([
      C.SingleTileImageryProvider.fromUrl("/images/air-map-1943-w.webp?v=" + V, { rectangle: C.Rectangle.fromDegrees(-180, -89.9, 0, 90) }),
      C.SingleTileImageryProvider.fromUrl("/images/air-map-1943-e1.webp?v=" + V, { rectangle: C.Rectangle.fromDegrees(0, -89.9, 90, 90) }),
      C.SingleTileImageryProvider.fromUrl("/images/air-map-1943-e2.webp?v=" + V, { rectangle: C.Rectangle.fromDegrees(90, -89.9, 180, 90) })
    ]).then(function (prs) {
      if (!window.GsaFlatEarthTests.overlayWanted(KEY)) return;
      st.layer = prs.map(function (pr) { var l = v.imageryLayers.addImageryProvider(pr); l.alpha = st.alpha; return l; });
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
