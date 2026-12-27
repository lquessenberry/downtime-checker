/* globalbiblehistory.app only — Play Tribe Migrations Timeline (GS-273).
 * Animated timeline: color-coded tribal allotments in Israel (c. 1400 BC), colored ground
 * corridors advancing along each tribe's traditional migration route, destination lands filling
 * in the same tribal color, and dated crossed-swords battle markers ("who they fought along the
 * way"). Tribe selector dropdown, play/pause, reset, speed, scrub slider, follow camera.
 * Reuses tribe data & local heraldry artwork from bible-migrations.js. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-migrations-timeline";
  var IMG_BASE = "/bible-migrations/img/";
  var KEYS = ["bm-play-tribe-migrations", "bt-play-tribe-migrations"];

  var LAYER_DEFS = [
    {
      key: "bm-play-tribe-migrations",
      name: "Play Tribe Migrations Timeline",
      group: "bible-migrations",
      sub: "Migrations & Heraldry",
      color: "#f3c969",
      desc: "Play the tribal migrations as a timeline: color-coded tribal lands in Israel (c. 1400 BC), each tribe's color traveling along its migration corridor, destination lands filling in the same color, and dated battle markers showing who they fought along the way. Choose a tribe from the dropdown before pressing Play.",
      credit: "Traditional migration corridors and heraldry as mapped in Tribe Migrations & Heraldry. Local artwork; zero outbound links."
    },
    {
      key: "bt-play-tribe-migrations",
      name: "Play Timeline: Tribe Migrations & Heraldry",
      group: "bible-timeline",
      sub: "Tribe Migrations & Heraldry",
      color: "#f3c969",
      desc: "Play the tribal migrations as a timeline: color-coded tribal lands in Israel (c. 1400 BC), each tribe's color traveling along its migration corridor, destination lands filling in the same color, and dated battle markers showing who they fought along the way. Choose a tribe from the dropdown before pressing Play.",
      credit: "Traditional migration corridors and heraldry as mapped in Tribe Migrations & Heraldry. Local artwork; zero outbound links."
    }
  ];
  LAYER_DEFS.forEach(function (def) {
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 13 + 7, desc: def.desc, credit: def.credit });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------------------------------------------------------------- data
  // Israel tribal allotments, rings as [lon, lat] (from Territories: 12 Tribes of Israel).
  var HOMELANDS = {
    asher: [[[34.97,32.83],[35.07,32.93],[35.10,33.09],[35.20,33.27],[35.38,33.25],[35.30,32.95],[35.14,32.76]]],
    naphtali: [[[35.30,32.95],[35.38,33.25],[35.56,33.30],[35.60,33.15],[35.60,32.89],[35.55,32.72],[35.40,32.72],[35.36,32.88]]],
    dan: [[[35.56,33.30],[35.78,33.34],[35.80,33.14],[35.60,33.15]], [[34.67,31.86],[34.75,32.05],[34.80,32.22],[34.95,32.10],[34.98,31.94],[34.98,31.78],[34.82,31.78]]],
    zebulun: [[[35.14,32.76],[35.30,32.95],[35.36,32.88],[35.40,32.72],[35.28,32.64],[35.12,32.66]]],
    issachar: [[[35.12,32.66],[35.28,32.64],[35.40,32.72],[35.55,32.72],[35.56,32.50],[35.34,32.48],[35.18,32.54]]],
    manasseh: [[[35.60,33.15],[35.80,33.14],[36.35,33.05],[36.45,32.55],[36.15,32.22],[35.55,32.22],[35.56,32.50],[35.57,32.71],[35.60,32.89]], [[34.80,32.22],[34.89,32.50],[34.97,32.83],[35.14,32.76],[35.12,32.66],[35.18,32.54],[35.34,32.48],[35.56,32.50],[35.55,32.16],[35.28,32.15],[34.98,32.18]]],
    ephraim: [[[34.80,32.22],[34.98,32.18],[35.28,32.15],[35.55,32.16],[35.55,31.95],[35.25,31.92],[34.98,31.94],[34.95,32.10]]],
    benjamin: [[[34.98,31.94],[35.25,31.92],[35.55,31.95],[35.55,31.77],[35.23,31.77],[34.98,31.78]]],
    gad: [[[35.55,32.22],[36.15,32.22],[36.02,32.02],[35.82,31.82],[35.55,31.80],[35.55,31.95],[35.55,32.16]]],
    reuben: [[[35.55,31.80],[35.82,31.82],[36.02,31.68],[35.95,31.45],[35.54,31.45],[35.50,31.76]]],
    judah: [[[34.82,31.78],[34.98,31.78],[35.23,31.77],[35.50,31.76],[35.42,31.45],[35.40,31.08],[35.22,30.82],[34.78,30.80],[34.48,31.05],[34.68,31.40],[34.78,31.62]]],
    simeon: [[[34.56,31.34],[34.88,31.36],[35.02,31.18],[34.86,30.96],[34.58,31.06]]]
  };
  // Levi had no land allotment (Joshua 13:33); shown by its Levitical cities.
  var LEVI_CITIES = [
    ["Hebron", 31.53, 35.10], ["Shechem", 32.21, 35.28], ["Libnah", 31.62, 34.87], ["Gezer", 31.86, 34.92],
    ["Gibeon", 31.85, 35.18], ["Debir", 31.42, 34.97], ["Kedesh", 33.11, 35.53], ["Golan", 32.80, 35.83],
    ["Ramoth-gilead", 32.50, 36.00], ["Heshbon", 31.80, 35.81], ["Bezer", 31.62, 35.89], ["Taanach", 32.52, 35.22]
  ];

  var COUNTRIES = {"RUS":[[[22.73,54.33],[20.89,54.31],[19.66,54.43],[19.89,54.87],[21.27,55.19],[22.32,55.02],[22.76,54.86],[22.65,54.58],[22.73,54.33]],[[49.1,46.4],[46.68,44.61],[48.58,41.81],[47.82,41.15],[46.4,41.86],[44.54,42.71],[42.39,43.22],[39.96,43.43],[36.68,45.24],[37.67,46.64],[38.22,47.1],[39.74,47.9],[40.08,49.31],[38.01,49.92],[35.36,50.58],[34.22,51.26],[33.75,52.34],[32.16,52.06],[31.54,52.74],[32.3,53.13],[31.73,53.79],[30.76,54.81],[29.9,55.79],[28.18,56.17],[27.29,57.47],[28.13,59.3],[29.12,60.03],[30.21,61.78],[30.04,63.55],[30.22,65.81],[28.45,68.36],[31.1,69.56],[33.78,69.3],[41.06,67.46],[38.38,66.0],[34.81,65.9],[36.23,64.11],[36.54,64.76],[40.44,64.76],[43.02,66.42],[43.7,67.35],[46.25,68.25],[45.56,67.01],[48.14,67.52],[54.47,68.81],[55.44,68.44],[59.94,68.28],[60.55,69.85],[61.7,52.98],[59.97,51.96],[59.93,50.84],[56.78,51.04],[52.33,51.72],[48.58,49.87],[47.04,49.15],[48.06,47.74],[49.1,46.4],[49.1,46.4]]],"NOR":[[[31.1,69.56],[29.4,69.16],[28.59,69.06],[29.02,69.77],[27.73,70.16],[26.18,69.83],[25.69,69.09],[24.74,68.65],[23.66,68.89],[22.36,68.84],[21.24,69.37],[20.65,69.11],[20.03,69.07],[19.88,68.41],[17.99,68.57],[17.73,68.01],[16.77,68.01],[16.11,67.3],[15.11,66.19],[13.56,64.79],[13.92,64.45],[13.57,64.05],[12.58,64.07],[11.93,63.13],[11.99,61.8],[12.63,61.29],[12.3,60.12],[11.47,59.43],[11.03,58.86],[10.36,59.47],[8.38,58.31],[7.05,58.08],[5.67,58.59],[5.31,59.66],[4.99,61.97],[5.91,62.61],[8.55,63.45],[10.53,64.49],[12.36,65.88],[14.76,67.81],[16.44,68.56],[19.18,69.82],[21.38,70.26],[23.02,70.2],[24.55,71.03],[26.37,70.99],[28.17,71.19],[31.29,70.45],[30.01,70.19],[31.1,69.56]]],"FRA":[[[6.19,49.46],[6.66,49.2],[8.1,49.02],[7.59,48.33],[7.47,47.62],[7.19,47.45],[6.74,47.54],[6.77,47.29],[6.04,46.73],[6.02,46.27],[6.5,46.43],[6.84,45.99],[6.8,45.71],[7.1,45.33],[6.75,45.03],[7.01,44.25],[7.55,44.13],[7.44,43.69],[6.53,43.13],[4.56,43.4],[3.1,43.08],[2.99,42.47],[1.83,42.34],[0.7,42.8],[0.34,42.58],[-1.5,43.03],[-1.9,43.42],[-1.38,44.02],[-1.19,46.01],[-2.23,47.06],[-2.96,47.57],[-4.49,47.95],[-4.59,48.68],[-3.3,48.9],[-1.62,48.64],[-1.93,49.78],[-0.99,49.35],[1.34,50.13],[1.64,50.95],[2.51,51.15],[2.66,50.8],[3.12,50.78],[3.59,50.38],[4.29,49.91],[4.8,49.99],[5.67,49.53],[5.9,49.44],[6.19,49.46]],[[8.75,42.63],[9.39,43.01],[9.56,42.15],[9.23,41.38],[8.78,41.58],[8.54,42.26],[8.75,42.63]]],"SWE":[[[11.03,58.86],[11.47,59.43],[12.3,60.12],[12.63,61.29],[11.99,61.8],[11.93,63.13],[12.58,64.07],[13.57,64.05],[13.92,64.45],[13.56,64.79],[15.11,66.19],[16.11,67.3],[16.77,68.01],[17.73,68.01],[17.99,68.57],[19.88,68.41],[20.03,69.07],[20.65,69.11],[21.98,68.62],[23.54,67.94],[23.57,66.4],[23.9,66.01],[22.18,65.72],[21.21,65.03],[21.37,64.41],[19.78,63.61],[17.85,62.75],[17.12,61.34],[17.83,60.64],[18.79,60.08],[17.87,58.95],[16.83,58.72],[16.45,57.04],[15.88,56.1],[14.67,56.2],[14.1,55.41],[12.94,55.36],[12.63,56.31],[11.79,57.44],[11.03,58.86]]],"POL":[[[23.48,53.91],[23.53,53.47],[23.8,53.09],[23.8,52.69],[23.2,52.49],[23.51,52.02],[23.53,51.58],[24.03,50.71],[23.92,50.42],[23.43,50.31],[22.52,49.48],[22.78,49.03],[22.56,49.09],[21.61,49.47],[20.89,49.33],[20.42,49.43],[19.83,49.22],[19.32,49.57],[18.91,49.44],[18.85,49.5],[18.39,49.99],[17.65,50.05],[17.55,50.36],[16.87,50.47],[16.72,50.22],[16.18,50.42],[16.24,50.7],[15.49,50.78],[15.02,51.11],[14.61,51.75],[14.69,52.09],[14.44,52.62],[14.07,52.98],[14.35,53.25],[14.12,53.76],[14.8,54.05],[16.36,54.51],[17.62,54.85],[18.62,54.68],[18.7,54.44],[19.66,54.43],[20.89,54.31],[22.73,54.33],[23.24,54.22],[23.48,53.91]]],"LTU":[[[26.49,55.62],[26.59,55.17],[25.77,54.85],[25.54,54.28],[24.45,53.91],[23.48,53.91],[23.24,54.22],[22.73,54.33],[22.65,54.58],[22.76,54.86],[22.32,55.02],[21.27,55.19],[21.06,56.03],[22.2,56.34],[23.88,56.27],[24.86,56.37],[25.0,56.16],[25.53,56.1],[26.49,55.62]]],"DEU":[[[14.12,53.76],[14.35,53.25],[14.07,52.98],[14.44,52.62],[14.69,52.09],[14.61,51.75],[15.02,51.11],[14.57,51.0],[14.31,51.12],[14.06,50.93],[13.34,50.73],[12.97,50.48],[12.24,50.27],[12.42,49.97],[12.52,49.55],[13.03,49.31],[13.6,48.88],[13.24,48.42],[12.88,48.29],[13.03,47.64],[12.93,47.47],[12.62,47.67],[12.14,47.7],[11.43,47.52],[10.54,47.57],[10.4,47.3],[9.9,47.58],[9.59,47.53],[8.52,47.83],[8.32,47.61],[7.47,47.62],[7.59,48.33],[8.1,49.02],[6.66,49.2],[6.19,49.46],[6.24,49.9],[6.04,50.13],[6.16,50.8],[5.99,51.85],[6.59,51.85],[6.84,52.23],[7.09,53.14],[6.91,53.48],[7.1,53.69],[7.94,53.75],[8.12,53.53],[8.8,54.02],[8.57,54.4],[8.53,54.96],[9.28,54.83],[9.92,54.98],[9.94,54.6],[10.95,54.36],[10.94,54.01],[11.96,54.2],[12.52,54.47],[13.65,54.08],[14.12,53.76]]],"BEL":[[[6.16,50.8],[6.04,50.13],[5.78,50.09],[5.67,49.53],[4.8,49.99],[4.29,49.91],[3.59,50.38],[3.12,50.78],[2.66,50.8],[2.51,51.15],[3.31,51.35],[3.32,51.35],[3.31,51.35],[4.05,51.27],[4.97,51.48],[5.61,51.04],[6.16,50.8]]],"NLD":[[[6.91,53.48],[7.09,53.14],[6.84,52.23],[6.59,51.85],[5.99,51.85],[6.16,50.8],[5.61,51.04],[4.97,51.48],[4.05,51.27],[3.31,51.35],[3.32,51.35],[3.83,51.62],[4.71,53.09],[6.07,53.51],[6.91,53.48]]],"PRT":[[[-9.03,41.88],[-8.67,42.13],[-8.26,42.28],[-8.01,41.79],[-7.42,41.79],[-7.25,41.92],[-6.67,41.88],[-6.39,41.38],[-6.85,41.11],[-6.86,40.33],[-7.03,40.18],[-7.07,39.71],[-7.5,39.63],[-7.1,39.03],[-7.37,38.37],[-7.03,38.08],[-7.17,37.8],[-7.54,37.43],[-7.45,37.1],[-7.86,36.84],[-8.38,36.98],[-8.9,36.87],[-8.75,37.65],[-8.84,38.27],[-9.29,38.36],[-9.53,38.74],[-9.45,39.39],[-9.05,39.76],[-8.98,40.16],[-8.77,40.76],[-8.79,41.18],[-8.99,41.54],[-9.03,41.88]]],"ESP":[[[-7.45,37.1],[-7.54,37.43],[-7.17,37.8],[-7.03,38.08],[-7.37,38.37],[-7.1,39.03],[-7.5,39.63],[-7.07,39.71],[-7.03,40.18],[-6.86,40.33],[-6.85,41.11],[-6.39,41.38],[-6.67,41.88],[-7.25,41.92],[-7.42,41.79],[-8.01,41.79],[-8.26,42.28],[-8.67,42.13],[-9.03,41.88],[-8.98,42.59],[-9.39,43.03],[-7.98,43.75],[-6.75,43.57],[-5.41,43.57],[-4.35,43.4],[-3.52,43.46],[-1.9,43.42],[-1.5,43.03],[0.34,42.58],[0.7,42.8],[1.83,42.34],[2.99,42.47],[3.04,41.89],[2.09,41.23],[0.81,41.01],[0.72,40.68],[0.11,40.12],[-0.28,39.31],[0.11,38.74],[-0.47,38.29],[-0.68,37.64],[-1.44,37.44],[-2.15,36.67],[-3.42,36.66],[-4.37,36.68],[-5.0,36.32],[-5.38,35.95],[-5.87,36.03],[-6.24,36.37],[-6.52,36.94],[-7.45,37.1]]],"IRL":[[[-6.2,53.87],[-6.03,53.15],[-6.79,52.26],[-8.56,51.67],[-9.98,51.82],[-9.17,52.86],[-9.69,53.88],[-8.33,54.66],[-7.57,55.13],[-7.37,54.6],[-7.57,54.06],[-6.95,54.07],[-6.2,53.87]]],"DNK":[[[9.92,54.98],[9.28,54.83],[8.53,54.96],[8.12,55.52],[8.09,56.54],[8.26,56.81],[8.54,57.11],[9.42,57.17],[9.78,57.45],[10.58,57.73],[10.55,57.22],[10.25,56.89],[10.37,56.61],[10.91,56.46],[10.67,56.08],[10.37,56.19],[9.65,55.47],[9.92,54.98]],[[12.37,56.11],[12.69,55.61],[12.09,54.8],[11.04,55.36],[10.9,55.78],[12.37,56.11]]],"GBR":[[[-6.2,53.87],[-6.95,54.07],[-7.57,54.06],[-7.37,54.6],[-7.57,55.13],[-6.73,55.17],[-5.66,54.55],[-6.2,53.87]],[[-3.09,53.4],[-3.09,53.4],[-2.95,53.98],[-3.61,54.6],[-3.63,54.62],[-4.84,54.79],[-5.08,55.06],[-4.72,55.51],[-5.05,55.78],[-5.59,55.31],[-5.64,56.28],[-6.15,56.79],[-5.79,57.82],[-5.01,58.63],[-4.21,58.55],[-3.01,58.63],[-4.07,57.55],[-3.06,57.69],[-1.96,57.68],[-2.22,56.87],[-3.12,55.97],[-2.09,55.91],[-2.01,55.8],[-1.11,54.62],[-0.43,54.46],[0.18,53.33],[0.47,52.93],[1.68,52.74],[1.56,52.1],[1.05,51.81],[1.45,51.29],[0.55,50.77],[-0.79,50.77],[-2.49,50.5],[-2.96,50.7],[-3.62,50.23],[-4.54,50.34],[-5.25,49.96],[-5.78,50.16],[-4.31,51.21],[-3.41,51.43],[-3.42,51.43],[-4.98,51.59],[-5.27,51.99],[-4.22,52.3],[-4.77,52.84],[-4.58,53.5],[-3.09,53.4]]],"USA":[[[-122.84,49],[-117.03,49],[-113,49],[-107.05,49],[-100.65,49],[-95.16,49],[-94.82,49.39],[-94.33,48.67],[-92.61,48.45],[-90.83,48.27],[-89.27,48.02],[-87.44,47.94],[-85.65,47.22],[-84.78,46.64],[-84.6,46.44],[-84.14,46.51],[-83.89,46.12],[-83.47,45.99],[-82.55,45.35],[-82.14,43.57],[-82.9,42.43],[-83.14,41.98],[-82.69,41.68],[-81.28,42.21],[-78.94,42.86],[-79.01,43.27],[-78.72,43.63],[-76.82,43.63],[-76.38,44.1],[-74.87,45.0],[-71.51,45.01],[-71.08,45.31],[-70.31,45.91],[-69.24,47.45],[-68.23,47.35],[-67.79,45.7],[-66.96,44.81],[-69.06,43.98],[-70.65,43.09],[-70.83,42.34],[-70.08,41.78],[-69.88,41.92],[-70.64,41.48],[-71.86,41.32],[-72.88,41.22],[-72.24,41.12],[-73.34,40.63],[-73.95,40.75],[-73.96,40.43],[-74.91,38.94],[-75.2,39.25],[-75.32,38.96],[-75.06,38.4],[-75.94,37.22],[-75.72,37.94],[-76.35,39.15],[-76.33,38.08],[-76.3,37.92],[-75.97,36.9],[-75.73,35.55],[-77.4,34.51],[-78.55,33.86],[-79.2,33.16],[-80.86,32.03],[-81.49,30.73],[-80.98,29.18],[-80.53,28.04],[-80.09,26.21],[-80.38,25.21],[-81.17,25.2],[-81.71,25.87],[-82.71,27.5],[-82.65,28.55],[-83.71,29.94],[-85.11,29.64],[-85.77,30.15],[-87.53,30.27],[-89.18,30.32],[-89.41,29.89],[-89.22,29.29],[-89.78,29.31],[-90.88,29.15],[-92.5,29.55],[-93.85,29.71],[-95.6,28.74],[-97.14,27.83],[-97.38,26.69],[-97.14,25.87],[-98.24,26.06],[-99.3,26.84],[-100.11,28.11],[-100.96,29.38],[-102.48,29.76],[-103.94,29.27],[-104.71,30.12],[-105.63,31.08],[-106.51,31.75],[-108.24,31.34],[-111.02,31.33],[-114.81,32.53],[-115.99,32.61],[-117.3,33.05],[-118.41,33.74],[-119.08,34.08],[-120.37,34.45],[-120.74,35.16],[-122.55,37.55],[-122.95,38.11],[-123.87,39.77],[-124.18,41.14],[-124.53,42.77],[-124.02,44.62],[-124.08,46.86],[-124.69,48.18],[-123.12,48.04],[-122.34,47.36],[-122.84,49],[-122.84,49]]]};

  // Per-tribe timeline settings. Colors are distinct & high-contrast and stay constant from
  // Israel to the destination.
  var META = {
    reuben:   { color: "#ff4d4d", label: "Reuben → France", dest: ["FRA"], destName: "France" },
    simeon:   { color: "#2ecc71", label: "Simeon → Spain & Portugal", dest: ["ESP", "PRT"], destName: "Spain & Portugal" },
    levi:     { color: "#b18cff", label: "Levi → Western Europe & Britain", dest: ["BEL"], destName: "Western Europe & Britain" },
    judah:    { color: "#3b6cff", label: "Judah → Britain & Ireland", dest: ["IRL", "GBR-NI", "SCT"], destName: "Britain & Ireland" },
    dan:      { color: "#00e5ff", label: "Dan → Denmark (via Black Sea & Danube)", dest: ["DNK"], destName: "Denmark" },
    naphtali: { color: "#ff4fa3", label: "Naphtali → Northern & Western Europe", dest: ["POL"], destName: "Northern & Western Europe" },
    gad:      { color: "#c0392b", label: "Gad → Russia & Lithuania", dest: ["RUS", "LTU"], destName: "Russia & Lithuania" },
    asher:    { color: "#00a86b", label: "Asher → Maritime Ports & Nordic Coast", dest: ["SWE"], destName: "Maritime Ports & Nordic Coast (Sweden)" },
    issachar: { color: "#ffb000", label: "Issachar → Germany & Central Europe", dest: ["DEU"], destName: "Germany & Central Europe" },
    zebulun:  { color: "#9be7ff", label: "Zebulun → Netherlands", dest: ["NLD"], destName: "Netherlands" },
    ephraim:  { color: "#c04dff", label: "Ephraim → Great Britain", dest: ["ENG"], destName: "Great Britain" },
    manasseh: { color: "#d4e157", label: "Manasseh → United States", dest: ["USA"], destName: "United States" },
    benjamin: { color: "#ff8a2b", label: "Benjamin → Norway", dest: ["NOR"], destName: "Norway" }
  };
  var ORDER = ["reuben", "simeon", "levi", "judah", "dan", "naphtali", "gad", "asher", "issachar", "zebulun", "ephraim", "manasseh", "benjamin"];

  function destRings(code) {
    if (code === "GBR-NI") return (COUNTRIES.GBR || []).filter(function (r) { return Math.min.apply(null, r.map(function (c) { return c[0]; })) < -5.6 && Math.max.apply(null, r.map(function (c) { return c[0]; })) < -5.0; });
    if (code === "SCT") return (COUNTRIES.GBR || []).filter(function (r) { return r.length > 20; }).map(function (r) { return r.filter(function (c) { return c[1] >= 55.75; }); }).filter(function (r) { return r.length > 3; });
    if (code === "ENG") return (COUNTRIES.GBR || []).filter(function (r) { return r.length > 20; }).map(function (r) { return r.filter(function (c) { return c[1] < 55.8; }); }).filter(function (r) { return r.length > 3; });
    return COUNTRIES[code] || [];
  }

  // Battles: p = timeline position (0..1) when the marker appears.
  var ALL13 = ORDER.slice();
  var NORTH = ["reuben", "gad", "manasseh", "naphtali", "zebulun", "issachar", "asher", "ephraim", "dan", "levi"];
  var OVERLAND = ["reuben", "levi", "dan", "naphtali", "gad", "issachar", "zebulun", "ephraim", "manasseh", "benjamin"];
  var BATTLES = [
    { id: "tiglath", p: 0.171, name: "Assyrian Campaigns of Tiglath-Pileser III", date: "c. 734–732 BC", year: -733,
      tribes: ["reuben", "gad", "manasseh", "naphtali", "zebulun"], opponent: "Assyria under Tiglath-Pileser III",
      location: "Galilee, Gilead & Transjordan", lat: 32.95, lon: 35.75,
      outcome: "Tiglath-Pileser III overran Galilee and the lands east of the Jordan and carried away the Reubenites, the Gadites, and the half-tribe of Manasseh, with captives from Naphtali (2 Kings 15:29; 1 Chronicles 5:26). This opened the exile of the northern tribes." },
    { id: "samaria", p: 0.19, name: "Siege & Fall of Samaria", date: "c. 725–722 BC", year: -722,
      tribes: NORTH.concat(["simeon", "benjamin", "judah"]).filter(function (v, i, a) { return a.indexOf(v) === i; }), opponent: "Assyria under Shalmaneser V & Sargon II",
      location: "Samaria, capital of the northern kingdom", lat: 32.276, lon: 35.195,
      outcome: "After a three-year siege Samaria fell, and Israel was carried away to Assyria and placed in Halah, by the Habor, on the river of Gozan, and in the cities of the Medes (2 Kings 17:5–6; 18:9–11). The starting point of the migration corridors." },
    { id: "urartu", p: 0.2356, name: "Cimmerian & Scythian Clashes with Assyria & Urartu", date: "c. 714–679 BC", year: -700,
      tribes: OVERLAND, opponent: "Assyria (Sargon II, Esarhaddon) & the Kingdom of Urartu",
      location: "Caucasus passes & Lake Urmia region", lat: 41.6, lon: 45.3,
      outcome: "Assyrian royal records report Cimmerian and Scythian forces moving through the Caucasus and fighting Assyria and Urartu. Migration traditions place the exiled northern tribes among these northward-moving peoples." },
    { id: "sardis", p: 0.2622, name: "Cimmerian Capture of Sardis", date: "c. 652 BC", year: -652,
      tribes: ["dan", "asher", "naphtali", "zebulun"], opponent: "Lydia under King Gyges",
      location: "Sardis, western Anatolia", lat: 38.49, lon: 28.04,
      outcome: "Cimmerian raiders swept into western Anatolia and took Sardis, and the Lydian king Gyges fell in the fighting (reported by Herodotus and Assyrian annals)." },
    { id: "medes", p: 0.285, name: "Scythian Struggles with the Median Empire", date: "c. 625 BC", year: -625,
      tribes: OVERLAND, opponent: "Median Empire under Cyaxares",
      location: "Media & the northern Zagros", lat: 36.6, lon: 47.5,
      outcome: "Herodotus recounts that the Scythians ruled Upper Asia for 28 years before Cyaxares of Media overthrew their leaders, pushing the steppe peoples farther west and north." },
    { id: "cyrus", p: 0.3192, name: "Battle of Cyrus the Great against the Massagetae", date: "c. 530 BC", year: -530,
      tribes: ["gad", "dan", "benjamin"], opponent: "Achaemenid Persia under Cyrus the Great",
      location: "East of the Caspian Sea (Massagetae lands)", lat: 43.3, lon: 55.5,
      outcome: "Cyrus crossed the river to fight the Massagetae queen Tomyris and was defeated and killed, according to Herodotus." },
    { id: "darius", p: 0.3382, name: "Darius I's Scythian Campaign", date: "c. 513 BC", year: -513,
      tribes: OVERLAND, opponent: "Achaemenid Persia under Darius I",
      location: "North of the Danube, Pontic steppe", lat: 46.3, lon: 29.6,
      outcome: "Darius crossed the Danube into Scythian lands; the Scythians avoided pitched battle and wore down the Persian army, which withdrew back across the Danube." },
    { id: "moytura1", p: 0.3572, name: "First Battle of Moytura (Mag Tuired)", date: "Legendary era (Lebor Gabála Érenn)", year: -450,
      tribes: ["dan"], opponent: "The Fir Bolg",
      location: "Moytura, County Mayo, Ireland", lat: 53.63, lon: -9.25,
      outcome: "Irish tradition tells that the seafaring Tuatha Dé Danann landed in Ireland and defeated the Fir Bolg at the First Battle of Moytura. Danite migration studies connect this tradition with Dan's sea routes." },
    { id: "noreia", p: 0.38, name: "Battle of Noreia", date: "113 BC", year: -113,
      tribes: ["issachar", "naphtali", "zebulun", "benjamin"], opponent: "Roman Republic under Gnaeus Papirius Carbo",
      location: "Noreia, Noricum (Austria)", lat: 47.0, lon: 14.4,
      outcome: "The migrating Cimbri and Teutones defeated a Roman consular army at Noreia, beginning the Cimbrian War." },
    { id: "arausio", p: 0.399, name: "Battle of Arausio", date: "105 BC", year: -105,
      tribes: ["reuben", "levi", "ephraim", "manasseh"], opponent: "Roman Republic",
      location: "Arausio (Orange), southern Gaul", lat: 44.14, lon: 4.81,
      outcome: "The Cimbri and Teutones destroyed two Roman armies near Arausio on the Rhône, one of Rome's worst defeats." },
    { id: "aquae", p: 0.4142, name: "Battle of Aquae Sextiae", date: "102 BC", year: -102,
      tribes: ["reuben", "levi"], opponent: "Roman Republic under Gaius Marius",
      location: "Aquae Sextiae (Aix-en-Provence), Gaul", lat: 43.53, lon: 5.45,
      outcome: "Marius defeated the Teutones and Ambrones near Aquae Sextiae, ending their push toward Italy." },
    { id: "numantia", p: 0.4294, name: "Siege of Numantia", date: "133 BC", year: -133,
      tribes: ["simeon"], opponent: "Roman Republic under Scipio Aemilianus (after earlier wars with Carthage)",
      location: "Numantia, near Soria, Spain", lat: 41.81, lon: -2.44,
      outcome: "The Celtiberians of Numantia resisted Rome for years until Scipio Aemilianus starved the city into surrender in 133 BC." },
    { id: "teutoburg", p: 0.456, name: "Battle of the Teutoburg Forest", date: "AD 9", year: 9,
      tribes: ["issachar", "naphtali", "zebulun", "benjamin"], opponent: "Roman Empire under Publius Quinctilius Varus",
      location: "Teutoburg Forest / Kalkriese, Germania", lat: 52.41, lon: 8.13,
      outcome: "A Germanic alliance led by Arminius ambushed and destroyed three Roman legions, halting Roman expansion east of the Rhine." },
    { id: "danube378", p: 0.494, name: "Gothic Crossing of the Danube & Battle of Adrianople", date: "AD 376–378", year: 378,
      tribes: OVERLAND, opponent: "Eastern Roman Empire under Emperor Valens",
      location: "Danube frontier & Adrianople (Edirne)", lat: 41.68, lon: 26.56,
      outcome: "Goths crossed the Danube in AD 376 and defeated and killed the emperor Valens at Adrianople in AD 378." },
    { id: "britain", p: 0.513, name: "Celtic Britons Resist Rome: Caratacus & Boudica", date: "AD 43–61", year: 60,
      tribes: ["ephraim", "judah", "levi"], opponent: "Roman Empire (Claudian invasion & governors)",
      location: "Southern Britain & Wales", lat: 52.2, lon: -3.3,
      outcome: "Caratacus led British resistance in Wales until AD 51, and Boudica's revolt in AD 60–61 burned Camulodunum and Londinium before Rome prevailed." },
    { id: "vouille", p: 0.5396, name: "Battle of Vouillé", date: "AD 507", year: 507,
      tribes: ["reuben"], opponent: "Visigoths under Alaric II (and earlier Roman Gaul)",
      location: "Vouillé, near Poitiers, Gaul", lat: 46.64, lon: 0.17,
      outcome: "Clovis and the Franks defeated the Visigoths at Vouillé and took most of Gaul, laying the foundation of the Frankish kingdom of France." },
    { id: "moytura2", p: 0.5548, name: "Second Battle of Moytura (Mag Tuired)", date: "Legendary era (Cath Maige Tuired)", year: 520,
      tribes: ["dan"], opponent: "The Fomorians",
      location: "Moytura, County Sligo, Ireland", lat: 54.1, lon: -8.4,
      outcome: "In Irish saga the Tuatha Dé Danann defeated the Fomorians at the Second Battle of Moytura, led by Lugh." },
    { id: "tailtiu", p: 0.5814, name: "Battle of Tailtiu against the Milesians", date: "Legendary era (Lebor Gabála Érenn)", year: 560,
      tribes: ["dan"], opponent: "The Milesians (Sons of Míl)",
      location: "Tailtiu (Teltown), County Meath, Ireland", lat: 53.73, lon: -6.75,
      outcome: "Irish tradition says the Milesians defeated the Tuatha Dé Danann at Tailtiu, after which the Tuatha Dé Danann withdrew into the fairy mounds." },
    { id: "nordic", p: 0.608, name: "Early Nordic & Viking-Age Clashes", date: "c. AD 700–1000", year: 850,
      tribes: ["dan", "benjamin", "asher"], opponent: "Rival Nordic kingdoms & North Sea neighbors",
      location: "Scandinavia & the North Sea coasts", lat: 57.6, lon: 10.3,
      outcome: "The early Nordic kingdoms fought rival chieftains and neighboring peoples for control of the Scandinavian and North Sea coasts through the Viking Age." },
    { id: "bannockburn", p: 0.684, name: "Battle of Bannockburn", date: "AD 1314", year: 1314,
      tribes: ["judah", "ephraim"], opponent: "England under King Edward II",
      location: "Bannockburn, near Stirling, Scotland", lat: 56.09, lon: -3.91,
      outcome: "Robert the Bruce defeated Edward II at Bannockburn, securing Scottish independence and leading to the Declaration of Arbroath (April 6, 1320)." }
  ];

  var DAN_TRAIL = [
    { name: "Don River (Tanais)", lat: 47.222, lon: 39.720 },
    { name: "Dnieper River (Danapris)", lat: 47.839, lon: 35.140 },
    { name: "Dniester River (Danastris)", lat: 46.480, lon: 30.250 },
    { name: "Danube River (Danubius)", lat: 47.498, lon: 19.040 },
    { name: "Danzig / Gdańsk", lat: 54.352, lon: 18.647 },
    { name: "Donegal, Ireland", lat: 54.654, lon: -8.111 }
  ];
  var DAN_SEA_BRANCH = [[55.6761, 12.5683], [57.5, 4.0], [56.8, -4.5], [54.6542, -8.1105]];

  // ---------------------------------------------------------------- timeline math
  // Piecewise mapping t -> year so era markers line up with the scrub slider.
  // GS-293: the earlier eras keep their shape, compressed into t 0–0.76, and t 0.76–1 carries the
  // onward global settlement era (AD 1320–1910).
  var TMAP = [[0, -1400], [0.152, -930], [0.2052, -722], [0.38, -400], [0.5472, 500], [0.76, 1320], [1, 1910]];
  var ONWARD_T0 = 0.76;
  function yearAt(t) {
    for (var i = 1; i < TMAP.length; i++) {
      if (t <= TMAP[i][0]) {
        var a = TMAP[i - 1], b = TMAP[i];
        return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
      }
    }
    return TMAP[TMAP.length - 1][1];
  }
  function yearLabel(y) {
    y = Math.round(y);
    if (y < 0) return Math.abs(y) + " BC";
    return "AD " + y;
  }
  var STAGES = [
    { from: 0, to: 0.152, title: "c. 1400–930 BC · Tribal Allotment in Israel", text: "Each tribe holds its allotted land in Israel, shown in its own color (Joshua 13–19)." },
    { from: 0.152, to: 0.2432, title: "c. 740–722 BC · Assyrian Exile", text: "Assyria deports the northern tribes and the Transjordan tribes; the migration begins (2 Kings 15:29; 17:6; 1 Chronicles 5:26)." },
    { from: 0.2432, to: 0.532, title: "c. 700–300 BC · Overland & Maritime Migration", text: "The tribes move north through Assyria and the Caucasus, across the Black Sea steppe and Danube, and by Mediterranean sea lanes toward Europe." },
    { from: 0.532, to: 0.76, title: "c. 300 BC–AD 1320 · Destination Settlement & Heraldry", text: "The destination lands fill with the same color the tribe held in Israel, with traditional heraldry and later landmark battles." },
    { from: 0.76, to: 1.01, title: "AD 1320–1910 · Onward Global Settlement from Europe", text: "Dated onward routes leave the European tribal regions: the Scythian, steppe & Rus' corridor to Russia & Eastern Europe (from c. 700 BC), the Iberian route to Latin America (1492), Atlantic settlement of the United States (1607) and Canada (1608), the Cape route to South Africa (1652), and the Southern Ocean routes to Australia (1788) and New Zealand (1840)." },
  ];
  function stageAt(t) {
    for (var i = 0; i < STAGES.length; i++) if (t >= STAGES[i].from && t < STAGES[i].to) return STAGES[i];
    return STAGES[STAGES.length - 1];
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------------------------------------------------------------- state
  var S = {
    on: {}, viewer: null, t: 0, playing: false, speed: 1, tribe: "all", follow: true, battles: true,
    raf: 0, lastTs: 0, ents: [], byTribe: {}, battleEnts: [], danEnts: [], onwardEnts: [], handler: null,
    panel: null, card: null, built: false, userMoved: false
  };

  function tribesData() {
    var M = root.GsaBibleMigrations;
    return (M && M.tribes) ? M.tribes : [];
  }
  function onwardData() {
    var M = root.GsaBibleMigrations;
    return (M && M.globalPins) ? M.globalPins : [];
  }
  // Year -> timeline position, inverse of the piecewise TMAP.
  function tForYear(y) {
    if (y <= TMAP[0][1]) return 0;
    for (var i = 1; i < TMAP.length; i++) {
      if (y <= TMAP[i][1]) {
        var a = TMAP[i - 1], b = TMAP[i];
        return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
      }
    }
    return 1;
  }
  function onwardVisible(gp) {
    if (S.tribe === "all") return true;
    return gp.tribes.indexOf(S.tribe) >= 0;
  }
  function tribeById(id) {
    var list = tribesData();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function visible(id) { return S.tribe === "all" || S.tribe === id; }
  function css(id) { return META[id] ? META[id].color : "#ffffff"; }

  // ---------------------------------------------------------------- geometry helpers
  function densify(path, step) {
    var out = [path[0].slice()];
    for (var i = 1; i < path.length; i++) {
      var a = path[i - 1], b = path[i];
      var d = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2));
      var n = Math.max(1, Math.ceil(d / step));
      for (var k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
  }
  // Build ribbon quads along a [lat, lon] path with lateral offset (degrees) and half width.
  function ribbonQuads(path, halfW, offset) {
    var pts = densify(path, 0.6);
    var quads = [];
    var cum = [0];
    for (var i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)));
    }
    var total = cum[cum.length - 1] || 1;
    function normal(i) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var dx = (b[1] - a[1]) * Math.cos(pts[i][0] * Math.PI / 180), dy = b[0] - a[0];
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      return [-dy / len / Math.cos(pts[i][0] * Math.PI / 180), dx / len]; // [dlon, dlat]
    }
    function shifted(i, side) {
      var n = normal(i);
      var off = offset + side * halfW;
      return [pts[i][1] + n[0] * off, pts[i][0] + n[1] * off];
    }
    for (var j = 1; j < pts.length; j++) {
      var l0 = shifted(j - 1, 1), r0 = shifted(j - 1, -1), r1 = shifted(j, -1), l1 = shifted(j, 1);
      quads.push({ ring: [l0, r0, r1, l1], f0: cum[j - 1] / total, f1: cum[j] / total });
    }
    return { quads: quads, pts: pts, cum: cum, total: total };
  }
  function pointAlong(rib, f) {
    var target = f * rib.total;
    for (var i = 1; i < rib.cum.length; i++) {
      if (rib.cum[i] >= target) {
        var seg = rib.cum[i] - rib.cum[i - 1] || 1;
        var k = (target - rib.cum[i - 1]) / seg;
        var a = rib.pts[i - 1], b = rib.pts[i];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
    }
    return rib.pts[rib.pts.length - 1];
  }
  function centroid(rings) {
    var sx = 0, sy = 0, n = 0;
    rings.forEach(function (r) { r.forEach(function (c) { sx += c[0]; sy += c[1]; n++; }); });
    return n ? [sx / n, sy / n] : [0, 0]; // [lon, lat]
  }
  function flat(ring) {
    var f = [];
    ring.forEach(function (c) { f.push(c[0], c[1]); });
    return f;
  }

  // ---------------------------------------------------------------- crossed swords icon
  var swordCache = {};
  function swordIcon(color) {
    if (swordCache[color]) return swordCache[color];
    var c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    var g = c.getContext("2d");
    g.beginPath(); g.arc(32, 32, 29, 0, Math.PI * 2);
    g.fillStyle = "rgba(12,16,24,0.92)"; g.fill();
    g.lineWidth = 5; g.strokeStyle = color; g.stroke();
    g.lineCap = "round";
    function sword(x1, y1, x2, y2) {
      g.strokeStyle = "#f8fafc"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      // crossguard
      var mx = x1 + (x2 - x1) * 0.24, my = y1 + (y2 - y1) * 0.24;
      var dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy);
      var px = -dy / l * 8, py = dx / l * 8;
      g.strokeStyle = color; g.lineWidth = 4;
      g.beginPath(); g.moveTo(mx - px, my - py); g.lineTo(mx + px, my + py); g.stroke();
    }
    sword(15, 49, 49, 15);
    sword(49, 49, 15, 15);
    swordCache[color] = c.toDataURL("image/png");
    return swordCache[color];
  }

  // ---------------------------------------------------------------- entities
  function addEnt(opts, bucket) {
    var e = S.viewer.entities.add(opts);
    S.ents.push(e);
    if (bucket) bucket.push(e);
    return e;
  }
  function clearAll() {
    if (S.viewer && !S.viewer.isDestroyed()) {
      S.ents.forEach(function (e) { try { S.viewer.entities.remove(e); } catch (_) {} });
    }
    S.ents = []; S.byTribe = {}; S.battleEnts = []; S.danEnts = []; S.onwardEnts = [];
    S.built = false;
  }

  // One ground polygon per corridor whose outline grows as the timeline advances.
  function addCorridor(rec, rib, col, branch) {
    var Cesium = root.Cesium;
    var st = { f: 0, a: 0 };
    var ent = addEnt({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(function () {
          return new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(corridorRing(rib, st.f)));
        }, false),
        material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(function () { return col.withAlpha(st.a); }, false)),
        outline: false
      }
    }, rec.corridor);
    ent._bmtCorr = st; ent._bmtBranch = branch;
  }
  function corridorRing(rib, f) {
    var q = rib.quads;
    var left = [], right = [];
    for (var i = 0; i < q.length; i++) {
      if (q[i].f0 >= f) break;
      left.push(q[i].ring[0]); right.push(q[i].ring[1]);
      var k = q[i].f1 >= f ? (f - q[i].f0) / ((q[i].f1 - q[i].f0) || 1) : 1;
      if (k < 1) {
        var l0 = q[i].ring[0], l1 = q[i].ring[3], r0 = q[i].ring[1], r1 = q[i].ring[2];
        left.push([l0[0] + (l1[0] - l0[0]) * k, l0[1] + (l1[1] - l0[1]) * k]);
        right.push([r0[0] + (r1[0] - r0[0]) * k, r0[1] + (r1[1] - r0[1]) * k]);
        break;
      }
      if (i === q.length - 1) { left.push(q[i].ring[3]); right.push(q[i].ring[2]); }
    }
    if (left.length < 2) {
      var s0 = q[0].ring;
      return flat([s0[0], s0[1], s0[1]]);
    }
    return flat(left.concat(right.reverse()));
  }

  function build() {
    var Cesium = root.Cesium;
    if (!S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    clearAll();
    var tribes = tribesData();
    ORDER.forEach(function (id, idx) {
      var t = tribeById(id);
      if (!t) return;
      var col = Cesium.Color.fromCssColorString(css(id));
      var rec = { home: [], corridor: [], dest: [], labels: [], head: null, rib: null, branch: null };
      S.byTribe[id] = rec;

      // Homeland polygons
      var homes = HOMELANDS[id] || [];
      homes.forEach(function (ring) {
        var fillA = { v: 0.55 };
        var ent = addEnt({
          name: t.tribe + " · Tribal Allotment in Israel",
          polygon: {
            hierarchy: Cesium.Cartesian3.fromDegreesArray(flat(ring)),
            material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(function () { return col.withAlpha(fillA.v); }, false)),
            outline: false,
            classificationType: Cesium.ClassificationType.BOTH
          },
          polyline: { positions: Cesium.Cartesian3.fromDegreesArray(flat(ring.concat([ring[0]]))), width: 2, clampToGround: true, material: col }
        }, rec.home);
        ent._bmtFill = fillA;
        var c = centroid([ring]);
        var lab = addEnt({
          position: Cesium.Cartesian3.fromDegrees(c[0], c[1]),
          label: {
            text: t.tribe, font: "bold 13px sans-serif", fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            disableDepthTestDistance: Number.POSITIVE_INFINITY, scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.1, 4.0e6, 0.6)
          }
        }, rec.labels);
        lab._bmtHomeLabel = true;
      });
      if (id === "levi") {
        LEVI_CITIES.forEach(function (cty) {
          var fillA = { v: 0.7 };
          var ent = addEnt({
            name: "Levi · Levitical City: " + cty[0],
            position: Cesium.Cartesian3.fromDegrees(cty[2], cty[1]),
            ellipse: { semiMajorAxis: 9000, semiMinorAxis: 9000, material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(function () { return col.withAlpha(fillA.v); }, false)), outline: true, outlineColor: col, height: 0 }
          }, rec.home);
          ent._bmtFill = fillA;
        });
        var ll = addEnt({
          position: Cesium.Cartesian3.fromDegrees(35.23, 31.2),
          label: { text: "Levi (Levitical cities)", font: "bold 12px sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, disableDepthTestDistance: Number.POSITIVE_INFINITY }
        }, rec.labels);
        ll._bmtHomeLabel = true;
      }

      // Corridor ribbon
      var allMode = S.tribe === "all";
      var offset = allMode ? (idx - 6) * 0.42 : 0;
      var halfW = allMode ? 0.2 : 0.75;
      var rib = ribbonQuads(t.path, halfW, offset);
      rec.rib = rib;
      addCorridor(rec, rib, col, false);
      if (id === "dan") {
        var br = ribbonQuads(DAN_SEA_BRANCH, allMode ? 0.2 : 0.6, 0);
        rec.branch = br;
        addCorridor(rec, br, col, true);
      }

      // Leading pulse
      var headPos = { lat: t.path[0][0], lon: t.path[0][1] };
      var head = addEnt({
        position: new Cesium.CallbackPositionProperty(function () { return Cesium.Cartesian3.fromDegrees(headPos.lon, headPos.lat); }, false),
        point: { pixelSize: 16, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: t.tribe, font: "bold 13px sans-serif", fillColor: col, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -18), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
      head._bmtHeadPos = headPos;
      rec.head = head;

      // Destination polygons
      var rings = [];
      META[id].dest.forEach(function (code) { rings = rings.concat(destRings(code)); });
      rings.forEach(function (ring) {
        var st = { a: 0 };
        var ent = addEnt({
          name: META[id].label,
          polygon: {
            hierarchy: Cesium.Cartesian3.fromDegreesArray(flat(ring)),
            material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(function () { return col.withAlpha(st.a); }, false)),
            outline: false
          },
          polyline: { positions: Cesium.Cartesian3.fromDegreesArray(flat(ring.concat([ring[0]]))), width: 2.5, clampToGround: true, material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(function () { return col.withAlpha(st.a > 0 ? 1 : 0); }, false)) }
        }, rec.dest);
        ent._bmtState = st;
      });
      if (rings.length) {
        var dc = id === "manasseh" ? [-98.0, 39.5] : centroid(rings);
        if (id === "judah") dc = [-7.6, 53.3];
        if (id === "gad") dc = [40.0, 56.5];
        var dl = addEnt({
          position: Cesium.Cartesian3.fromDegrees(dc[0], dc[1]),
          label: {
            text: t.tribe + " → " + META[id].destName, font: "bold 14px sans-serif", fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK, outlineWidth: 4, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            showBackground: true, backgroundColor: col.withAlpha(0.55), disableDepthTestDistance: Number.POSITIVE_INFINITY
          }
        }, rec.labels);
        dl._bmtDestLabel = true;
      }
    });

    // Dan place-name trail labels
    DAN_TRAIL.forEach(function (d) {
      var e = addEnt({
        position: Cesium.Cartesian3.fromDegrees(d.lon, d.lat),
        point: { pixelSize: 7, color: Cesium.Color.fromCssColorString(css("dan")), outlineColor: Cesium.Color.WHITE, outlineWidth: 1.5, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: d.name, font: "12px sans-serif", fillColor: Cesium.Color.fromCssColorString("#bff6ff"), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, 14), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      }, S.danEnts);
    });

    // GS-293: onward global routes & dated destination pins, in chronological order
    onwardData().slice().sort(function (a, b) { return a.appearYear - b.appearYear; }).forEach(function (gp) {
      var col = Cesium.Color.fromCssColorString(gp.color);
      var tA = tForYear(gp.appearYear);
      gp.routes.forEach(function (rt) {
        var flat = [];
        rt.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
        var e = addEnt({
          name: gp.name,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(flat),
            width: rt.style === "sea" ? 3.5 : 4.5,
            clampToGround: true,
            material: rt.style === "sea"
              ? new Cesium.PolylineDashMaterialProperty({ color: col.withAlpha(0.9), dashLength: 14 })
              : new Cesium.PolylineArrowMaterialProperty(col.withAlpha(0.9))
          }
        }, S.onwardEnts);
        e._bmOnward = gp; e._bmOnwardT = tA;
      });
      var pin = addEnt({
        name: gp.name,
        position: Cesium.Cartesian3.fromDegrees(gp.lon, gp.lat),
        point: { pixelSize: 14, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 2.5, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: {
          text: gp.shortName + "\n" + gp.dateLabel, font: "bold 12px sans-serif", fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          showBackground: true, backgroundColor: col.withAlpha(0.55), pixelOffset: new Cesium.Cartesian2(0, -16),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      }, S.onwardEnts);
      pin._bmOnward = gp; pin._bmOnwardT = tA;
    });

    // Battle markers
    BATTLES.forEach(function (b) {
      var primary = b.tribes[0];
      var e = addEnt({
        name: b.name,
        position: Cesium.Cartesian3.fromDegrees(b.lon, b.lat),
        billboard: { image: swordIcon("#f3c969"), width: 34, height: 34, disableDepthTestDistance: Number.POSITIVE_INFINITY, verticalOrigin: Cesium.VerticalOrigin.CENTER },
        label: { text: b.name + "\n" + b.date, font: "bold 12px sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -30), disableDepthTestDistance: Number.POSITIVE_INFINITY, scaleByDistance: new Cesium.NearFarScalar(1.0e6, 1.0, 1.2e7, 0.7) }
      }, S.battleEnts);
      e._bmtBattle = b;
      e._bmtPrimary = primary;
    });
    S.built = true;
    update();
  }

  function battleApplies(b) {
    if (S.tribe === "all") return true;
    return b.tribes.indexOf(S.tribe) >= 0;
  }

  function update() {
    if (!S.built || !S.viewer) return;
    var t = S.t;
    var glow = t < 0.152 ? 0.55 + 0.2 * Math.abs(Math.sin(Date.now() / 400)) * (S.playing ? 1 : 0.5) : 0.5;
    var corridorF = clamp((t - 0.152) / 0.38, 0, 1);
    var destF = clamp((t - 0.532) / 0.228, 0, 1);
    ORDER.forEach(function (id) {
      var rec = S.byTribe[id];
      if (!rec) return;
      var vis = visible(id);
      rec.home.forEach(function (e) { e.show = vis; if (e._bmtFill) e._bmtFill.v = vis ? glow : 0; });
      rec.corridor.forEach(function (e) {
        var f = e._bmtBranch ? clamp((t - 0.4712) / 0.1368, 0, 1) : corridorF;
        var on = vis && f > 0.005;
        e.show = on;
        e._bmtCorr.f = f;
        e._bmtCorr.a = on ? 0.78 : 0;
      });
      rec.dest.forEach(function (e) {
        var on = vis && destF > 0;
        e.show = on;
        e._bmtState.a = on ? 0.62 * Math.min(1, destF * 1.4) : 0;
      });
      rec.labels.forEach(function (e) {
        if (e._bmtDestLabel) e.show = vis && destF > 0.15;
        else e.show = vis;
      });
      if (rec.head) {
        var moving = vis && corridorF > 0 && corridorF < 1;
        rec.head.show = moving;
        if (moving) {
          var p = pointAlong(rec.rib, corridorF);
          rec.head._bmtHeadPos.lat = p[0]; rec.head._bmtHeadPos.lon = p[1];
        }
      }
    });
    S.danEnts.forEach(function (e) { e.show = visible("dan") && t >= 0.2736; });
    S.onwardEnts.forEach(function (e) { e.show = onwardVisible(e._bmOnward) && t >= e._bmOnwardT - 0.0001; });
    S.battleEnts.forEach(function (e) {
      var b = e._bmtBattle;
      e.show = S.battles && battleApplies(b) && t >= b.p - 0.0001;
      var col = S.tribe === "all" ? "#f3c969" : css(S.tribe);
      if (e._bmtIconColor !== col) { e.billboard.image = swordIcon(col); e._bmtIconColor = col; }
      e.label.show = S.tribe !== "all";
    });
    if (S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    renderPanel();
  }

  // ---------------------------------------------------------------- camera
  function flyRect(w, s, e, n, dur) {
    var Cesium = root.Cesium;
    if (!S.viewer || S.viewer.isDestroyed()) return;
    S.viewer.camera.flyTo({ destination: Cesium.Rectangle.fromDegrees(w, s, e, n), duration: dur == null ? 1.6 : dur });
  }
  function frameIsrael() { flyRect(33.6, 29.9, 37.3, 34.0, 1.6); }
  function boundsOf(points) {
    var b = { w: 180, e: -180, s: 90, n: -90 };
    points.forEach(function (p) { b.w = Math.min(b.w, p[1]); b.e = Math.max(b.e, p[1]); b.s = Math.min(b.s, p[0]); b.n = Math.max(b.n, p[0]); });
    return b;
  }
  function frameForTime(dur) {
    if (!S.follow || S.userMoved) return;
    var t = S.t;
    if (t < 0.152) { frameIsrael(); return; }
    var pts = [];
    ORDER.forEach(function (id) {
      if (!visible(id)) return;
      var tr = tribeById(id);
      if (!tr) return;
      pts.push([31.5, 35.2]);
      tr.path.forEach(function (p) { pts.push(p); });
      if (id === "dan") DAN_SEA_BRANCH.forEach(function (p) { pts.push(p); });
      var rec = S.byTribe[id];
      if (rec && t >= 0.532) rec.dest.forEach(function (e) {});
    });
    if (S.tribe === "manasseh") pts.push([40, -100]);
    onwardData().forEach(function (gp) {
      if (!onwardVisible(gp) || t < tForYear(gp.appearYear)) return;
      gp.routes.forEach(function (rt) { rt.path.forEach(function (p) { pts.push(p); }); });
    });
    var b = boundsOf(pts);
    var padX = Math.max(2, (b.e - b.w) * 0.08), padY = Math.max(2, (b.n - b.s) * 0.12);
    flyRect(b.w - padX, b.s - padY, b.e + padX, b.n + padY, dur == null ? 1.8 : dur);
  }

  // ---------------------------------------------------------------- playback
  var BASE_SECONDS = 60;
  function tick(ts) {
    S.raf = 0;
    if (!S.playing) return;
    if (!S.lastTs) S.lastTs = ts;
    var dt = (ts - S.lastTs) / 1000;
    S.lastTs = ts;
    S.t = clamp(S.t + dt * S.speed / BASE_SECONDS, 0, 1);
    update();
    if (S.follow && !S.userMoved) followStep();
    if (S.t >= 1) { S.playing = false; renderPanel(true); return; }
    S.raf = root.requestAnimationFrame(tick);
  }
  var lastFollowStage = -1;
  function followStep() {
    var stage = S.t < 0.152 ? 0 : S.t < 0.532 ? 1 : S.t < 0.76 ? 2 : 3;
    if (stage !== lastFollowStage) { lastFollowStage = stage; frameForTime(2.2); }
  }
  function play() {
    if (S.t >= 1) S.t = 0;
    S.playing = true; S.lastTs = 0;
    lastFollowStage = -1;
    if (S.follow && !S.userMoved) followStep();
    if (!S.raf) S.raf = root.requestAnimationFrame(tick);
    renderPanel(true);
  }
  function pause() {
    S.playing = false;
    if (S.raf) root.cancelAnimationFrame(S.raf);
    S.raf = 0;
    renderPanel(true);
  }
  function reset() {
    pause();
    S.t = 0; S.userMoved = false; lastFollowStage = -1;
    update();
    frameIsrael();
  }
  function setTribe(id) {
    S.tribe = id || "all";
    S.userMoved = false;
    build(); // rebuild ribbons with single/all widths
    if (S.t < 0.152) frameIsrael(); else frameForTime();
    renderPanel(true);
  }

  // ---------------------------------------------------------------- panel UI
  var topZ = 2400;
  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    handle.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select, label")) return;
      if (panel.classList.contains("is-full")) return;
      dragging = true;
      panel.style.zIndex = String(++topZ);
      var rect = panel.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY; ox = rect.left; oy = rect.top;
      panel.style.right = "auto"; panel.style.bottom = "auto";
      panel.style.left = ox + "px"; panel.style.top = oy + "px";
      if (handle.setPointerCapture) { try { handle.setPointerCapture(ev.pointerId); } catch (_) {} }
      ev.preventDefault();
    });
    handle.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      panel.style.left = Math.max(4, Math.min(window.innerWidth - 80, ox + (ev.clientX - sx))) + "px";
      panel.style.top = Math.max(4, Math.min(window.innerHeight - 44, oy + (ev.clientY - sy))) + "px";
    });
    function end() { dragging = false; }
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function makePanel(cls, title) {
    var el = document.createElement("section");
    el.className = cls;
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<header class="bmt-head">' +
        '<div class="bmt-title">' + esc(title) + '</div>' +
        '<div class="bmt-ctrls">' +
          '<button type="button" class="bmt-icon-btn bmt-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="bmt-icon-btn bmt-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="bmt-icon-btn bmt-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="bmt-body"></div>';
    document.body.appendChild(el);
    makeDraggable(el, el.querySelector(".bmt-head"));
    el.querySelector(".bmt-min").addEventListener("click", function () { el.classList.remove("is-full"); el.classList.toggle("is-min"); });
    el.querySelector(".bmt-full").addEventListener("click", function () { el.classList.remove("is-min"); el.classList.toggle("is-full"); });
    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });
    return el;
  }

  function tribeOptions() {
    return '<option value="all">All Tribes (13)</option>' + ORDER.map(function (id) {
      return '<option value="' + id + '">' + esc(META[id].label) + '</option>';
    }).join("");
  }

  function openPanel() {
    if (S.panel) { S.panel.classList.remove("is-hidden", "is-min"); return; }
    var el = makePanel("bmt-panel", "Play Tribe Migrations Timeline");
    el.id = "bmt-panel";
    el.querySelector(".bmt-close").addEventListener("click", function () {
      // Closing the panel turns the timeline layer(s) off.
      KEYS.forEach(function (k) {
        var btn = document.querySelector('[data-xl-toggle="' + k + '"]');
        if (btn && btn.getAttribute("aria-pressed") === "true") btn.click();
      });
    });
    el.querySelector(".bmt-body").innerHTML =
      '<div class="bmt-row bmt-tribe-row">' +
        '<span class="bmt-dot" id="bmt-dot"></span>' +
        '<label for="bmt-tribe" class="bmt-lbl">Tribe</label>' +
        '<select id="bmt-tribe" class="bmt-select" aria-label="Choose tribe">' + tribeOptions() + '</select>' +
      '</div>' +
      '<div class="bmt-summary" id="bmt-summary"></div>' +
      '<div class="bmt-row bmt-controls">' +
        '<button type="button" class="bmt-btn bmt-play" id="bmt-play">&#9654; Play</button>' +
        '<button type="button" class="bmt-btn" id="bmt-reset">&#8634; Reset</button>' +
        '<label class="bmt-lbl" for="bmt-speed">Speed</label>' +
        '<select id="bmt-speed" class="bmt-select bmt-speed"><option value="0.5">0.5x</option><option value="1" selected>1x</option><option value="2">2x</option></select>' +
      '</div>' +
      '<div class="bmt-scrub-wrap">' +
        '<input type="range" id="bmt-scrub" class="bmt-scrub" min="0" max="1000" value="0" aria-label="Timeline position" />' +
        '<div class="bmt-marks"><span style="left:0%">1400 BC</span><span style="left:20.5%">722 BC</span><span style="left:38%">400 BC</span><span style="left:54.7%">AD 500+</span><span style="left:76%">AD 1320</span><span style="left:100%">AD 1910</span></div>' +
      '</div>' +
      '<div class="bmt-era" id="bmt-era"></div>' +
      '<div class="bmt-row bmt-toggles">' +
        '<label><input type="checkbox" id="bmt-follow" checked /> Follow Camera</label>' +
        '<label><input type="checkbox" id="bmt-battles" checked /> Battles</label>' +
      '</div>' +
      '<div class="bmt-battles" id="bmt-battle-list"></div>' +
      '<div class="bmt-battles" id="bmt-onward"></div>' +
      '<div class="bmt-legend" id="bmt-legend"></div>';
    S.panel = el;
    el.querySelector("#bmt-tribe").addEventListener("change", function (ev) { setTribe(ev.target.value); });
    el.querySelector("#bmt-play").addEventListener("click", function () { if (S.playing) pause(); else play(); });
    el.querySelector("#bmt-reset").addEventListener("click", reset);
    el.querySelector("#bmt-speed").addEventListener("change", function (ev) { S.speed = Number(ev.target.value) || 1; });
    el.querySelector("#bmt-scrub").addEventListener("input", function (ev) {
      S.t = clamp(Number(ev.target.value) / 1000, 0, 1);
      update();
      lastFollowStage = -1;
      if (S.follow && !S.userMoved) followStep();
    });
    el.querySelector("#bmt-follow").addEventListener("change", function (ev) { S.follow = ev.target.checked; S.userMoved = false; if (S.follow) frameForTime(); });
    el.querySelector("#bmt-battles").addEventListener("change", function (ev) { S.battles = ev.target.checked; update(); });
    el.querySelector("#bmt-battle-list").addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-bmt-battle]") : null;
      if (!b) return;
      var id = b.getAttribute("data-bmt-battle");
      var bt = BATTLES.filter(function (x) { return x.id === id; })[0];
      if (bt) openBattleCard(bt);
    });
    el.querySelector("#bmt-legend").addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-bmt-tribe]") : null;
      if (!b) return;
      var sel = el.querySelector("#bmt-tribe");
      sel.value = b.getAttribute("data-bmt-tribe");
      setTribe(sel.value);
    });
  }

  var lastPanelSig = "";
  function renderPanel(force) {
    var el = S.panel;
    if (!el) return;
    var stage = stageAt(S.t);
    var sig = [S.tribe, S.playing, Math.round(S.t * 500), S.battles].join("|");
    if (!force && sig === lastPanelSig) return;
    lastPanelSig = sig;
    var sel = el.querySelector("#bmt-tribe");
    if (sel && sel.value !== S.tribe) sel.value = S.tribe;
    var dot = el.querySelector("#bmt-dot");
    if (dot) dot.style.background = S.tribe === "all" ? "linear-gradient(135deg,#ff4d4d,#ffb000,#2ecc71,#3b6cff,#c04dff)" : css(S.tribe);
    var playBtn = el.querySelector("#bmt-play");
    if (playBtn) playBtn.innerHTML = S.playing ? "&#10074;&#10074; Pause" : (S.t >= 1 ? "&#9654; Replay" : "&#9654; Play");
    var scrub = el.querySelector("#bmt-scrub");
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round(S.t * 1000));
    else if (scrub) scrub.value = String(Math.round(S.t * 1000));

    var sum = el.querySelector("#bmt-summary");
    if (sum) {
      if (S.tribe === "all") {
        sum.innerHTML = '<div class="bmt-sum-text"><b>All 13 tribal houses</b><br/>Start: c. 1400–930 BC · Tribal Allotments in Israel<br/>End: c. 300 BC–AD 1000+ · Destination lands across Europe &amp; beyond</div>';
      } else {
        var t = tribeById(S.tribe) || {};
        sum.innerHTML =
          '<div class="bmt-heraldry">' +
            '<figure><img src="' + IMG_BASE + esc(t.tribalImg || "") + (t.tribalImg === "tribe-reuben.png" ? "?v=reuben-mandrake-20261227" : (t.tribalImg === "tribe-ephraim.png" || t.tribalImg === "tribe-manasseh.png") ? "?v=ephraim-manasseh-20261227" : "") + '" alt="' + esc(t.tribalCap || t.tribe) + '" /><figcaption>' + esc(t.tribalCap || t.tribe) + '</figcaption></figure>' +
            '<span class="bmt-arrow" style="color:' + css(S.tribe) + '">&#10142;</span>' +
            '<figure><img src="' + IMG_BASE + esc(t.countryImg || "") + '" alt="' + esc(t.countryCap || "") + '" /><figcaption>' + esc(t.countryCap || "") + '</figcaption></figure>' +
          '</div>' +
          '<div class="bmt-sum-text"><b style="color:' + css(S.tribe) + '">' + esc(META[S.tribe].label) + '</b><br/>' + (["reuben", "ephraim", "manasseh"].includes(S.tribe) ? esc(t.tribalSub || "") + '<br/>' : '') + 'Start: c. 1400–930 BC · ' + esc(t.tribe) + ' in Israel<br/>Route: ' + (t.corridor === "sea" ? "Mediterranean sea lanes" : "Overland via Assyria, the Caucasus &amp; the Danube") + '<br/>End: ' + esc(META[S.tribe].destName) + '</div>';
      }
    }
    var era = el.querySelector("#bmt-era");
    if (era) {
      var who = S.tribe === "all" ? "All Tribes" : META[S.tribe].label;
      era.innerHTML = '<div class="bmt-era-date">' + esc(yearLabel(yearAt(S.t))) + ' · ' + Math.round(S.t * 100) + '%</div>' +
        '<div class="bmt-era-title">' + esc(stage.title) + '</div>' +
        '<div class="bmt-era-text"><b>' + esc(who) + ':</b> ' + esc(stage.text) + '</div>' +
        (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("migration-stage|" + STAGES.indexOf(stage), true) : "");
    }
    var bl = el.querySelector("#bmt-battle-list");
    if (bl) {
      var list = BATTLES.filter(battleApplies);
      var active = null;
      list.forEach(function (b) { if (S.t >= b.p) active = b; });
      var opponents = [];
      list.forEach(function (b) { if (S.t >= b.p && opponents.indexOf(b.opponent) < 0) opponents.push(b.opponent); });
      bl.innerHTML = '<div class="bmt-sec-title">&#9876; Conflicts &amp; Battles Along Route</div>' +
        (S.battles ? '' : '<div class="bmt-muted">Battle markers are hidden (Battles unchecked).</div>') +
        '<div class="bmt-opponents"><b>Who they fought:</b> ' + (opponents.length ? esc(opponents.join(" · ")) : '<span class="bmt-muted">No battles yet at this point in the timeline.</span>') + '</div>' +
        '<ul class="bmt-blist">' + list.map(function (b) {
          var reached = S.t >= b.p;
          var cls = "bmt-bitem" + (reached ? " is-reached" : "") + (active === b ? " is-active" : "");
          return '<li class="' + cls + '" data-bmt-battle="' + b.id + '"><span class="bmt-bdate">' + esc(b.date) + '</span> ' + esc(b.name) + '<br/><span class="bmt-bopp">vs. ' + esc(b.opponent) + '</span></li>';
        }).join("") + '</ul>';
    }
    var ob = el.querySelector("#bmt-onward");
    if (ob) {
      var ol = onwardData().filter(onwardVisible).slice().sort(function (a, b) { return a.appearYear - b.appearYear; });
      ob.innerHTML = '<div class="bmt-sec-title">Onward Global Destinations from Europe (' + ol.length + ')</div>' +
        (ol.length ? '<ul class="bmt-blist">' + ol.map(function (gp) {
          var reached = S.t >= tForYear(gp.appearYear);
          return '<li class="bmt-bitem' + (reached ? " is-reached" : "") + '" data-bm-jump="' + esc(gp.id) + '" data-bm-layer="bm-tribes-heraldry"><span class="bmt-bdate">' + esc(gp.dateLabel) + '</span> ' + esc(gp.shortName) + '</li>';
        }).join("") + '</ul>' : '<div class="bmt-muted">No onward global routes for this tribe.</div>');
    }
    var lg = el.querySelector("#bmt-legend");
    if (lg) {
      if (S.tribe === "all") {
        lg.innerHTML = '<div class="bmt-sec-title">Tribe Colors</div><div class="bmt-legend-grid">' + ORDER.map(function (id) {
          return '<button type="button" class="bmt-leg" data-bmt-tribe="' + id + '"><span class="bmt-sw" style="background:' + css(id) + '"></span>' + esc(META[id].label) + '</button>';
        }).join("") + '</div>';
      } else {
        lg.innerHTML = '<div class="bmt-sec-title">Selected Tribe Color</div><div class="bmt-leg-single"><span class="bmt-sw" style="background:' + css(S.tribe) + '"></span>' + esc(META[S.tribe].label) + ' — same color from Israel to destination</div>';
      }
    }
  }

  // ---------------------------------------------------------------- battle card
  function openBattleCard(b) {
    if (!S.card) {
      S.card = makePanel("bmt-panel bmt-card", "Battle Along the Migration Route");
      S.card.id = "bmt-battle-card";
      S.card.querySelector(".bmt-close").addEventListener("click", function () { S.card.classList.add("is-hidden"); });
    }
    S.card.classList.remove("is-hidden", "is-min");
    S.card.style.zIndex = String(++topZ);
    var names = b.tribes.map(function (id) { var t = tribeById(id); return t ? t.tribe : id; });
    var cols = b.tribes.slice(0, 13).map(function (id) { return '<span class="bmt-sw" title="' + esc(id) + '" style="background:' + css(id) + '"></span>'; }).join("");
    S.card.querySelector(".bmt-body").innerHTML =
      '<div class="bmt-battle-card">' +
        '<div class="bmt-battle-head"><img class="bmt-battle-icon" src="' + swordIcon(S.tribe === "all" ? "#f3c969" : css(S.tribe)) + '" alt="Crossed swords" /><div><div class="bmt-battle-name">' + esc(b.name) + '</div><div class="bmt-battle-date">' + esc(b.date) + '</div></div></div>' +
        (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("bm-play-tribe-migrations|" + b.name, false) : "") +
        '<dl>' +
          '<dt>Date</dt><dd>' + esc(b.date) + '</dd>' +
          '<dt>Tribe(s) / Migrating People</dt><dd>' + cols + ' ' + esc(names.join(", ")) + '</dd>' +
          '<dt>Who They Fought</dt><dd>' + esc(b.opponent) + '</dd>' +
          '<dt>Location</dt><dd>' + esc(b.location) + '</dd>' +
          '<dt>What Happened / Outcome</dt><dd>' + esc(b.outcome) + '</dd>' +
        '</dl>' +
      '</div>';
  }

  function bindClicks() {
    var Cesium = root.Cesium;
    if (S.handler || !S.viewer || !Cesium) return;
    S.handler = new Cesium.ScreenSpaceEventHandler(S.viewer.scene.canvas);
    S.handler.setInputAction(function (mv) {
      var picked = S.viewer.scene.pick(mv.position);
      var ent = picked && picked.id;
      if (ent && ent._bmtBattle && ent.show) openBattleCard(ent._bmtBattle);
      else if (ent && ent._bmOnward && ent.show && root.GsaBibleMigrations && root.GsaBibleMigrations.openTribe) {
        root.GsaBibleMigrations.openTribe(ent._bmOnward.id);
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    var canvas = S.viewer.scene.canvas;
    S._userMove = function () { if (S.playing || S.t > 0) S.userMoved = true; };
    canvas.addEventListener("pointerdown", S._userMove, { passive: true });
    canvas.addEventListener("wheel", S._userMove, { passive: true });
  }
  function unbindClicks() {
    if (S.handler) { try { S.handler.destroy(); } catch (_) {} S.handler = null; }
    if (S.viewer && S.viewer.scene && S._userMove) {
      S.viewer.scene.canvas.removeEventListener("pointerdown", S._userMove);
      S.viewer.scene.canvas.removeEventListener("wheel", S._userMove);
    }
  }

  function resolveViewer(api) {
    if (api && typeof api.viewer === "function") { var v = api.viewer(); if (v) return v; }
    else if (api && api.viewer && typeof api.viewer.isDestroyed === "function") return api.viewer;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }

  function anyOn() { return KEYS.some(function (k) { return S.on[k]; }); }

  var loader = {
    add: function (Lr, s, api) {
      S.viewer = resolveViewer(api);
      S.on[Lr.key] = true;
      // If the other timeline entry is already on, share the same timeline.
      var others = KEYS.filter(function (k) { return k !== Lr.key && S.on[k]; });
      openPanel();
      if (!others.length) {
        S.t = 0; S.playing = false; S.tribe = "all"; S.userMoved = false;
        build();
        bindClicks();
        frameIsrael();
      }
      renderPanel(true);
      return { bmt: true, count: ORDER.length + BATTLES.length + onwardData().length };
    },
    remove: function (Lr) {
      S.on[Lr.key] = false;
      if (anyOn()) return;
      pause();
      clearAll();
      unbindClicks();
      if (S.panel && S.panel.parentNode) S.panel.parentNode.removeChild(S.panel);
      S.panel = null;
      if (S.card && S.card.parentNode) S.card.parentNode.removeChild(S.card);
      S.card = null;
      lastPanelSig = "";
      if (S.viewer && S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    }
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleMigrationTimeline = {
    state: S, battles: BATTLES, meta: META,
    setTime: function (t) { S.t = clamp(t, 0, 1); update(); },
    setTribe: setTribe, play: play, pause: pause, reset: reset,
    entityCount: function () { return S.ents.length; }
  };
})(window);
