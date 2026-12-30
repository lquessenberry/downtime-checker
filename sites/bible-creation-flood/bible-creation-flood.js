/* globalbiblehistory.app only — Creation & Global Flood Evidence (c. 4004–2348 BC)
 * and Standalone Interactive "Adam to Jesus Chronology & Lifespans (4004 BC – Sept 11, 3 BC)" Timeline.
 * 100% original prose. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-creation-flood";
  var K_FLOOD = "bcf-creation-flood";
  var K_CHART = "bcf-adam-to-jesus";

  var CREDIT = "Biblical chronology and creation/flood study notes synthesized from Genesis 1–11, 1 Kings 6:1, Daniel 9, Luke 1–2, Revelation 12:1–5, Creation Seminar & Flood Theory studies, and historical geology observations. All dates follow the classic 4004 BC Masoretic creation chronology.";

  var LAYERS = {};
  LAYERS[K_FLOOD] = {
    key: K_FLOOD,
    name: "Creation & Global Flood Evidence (c. 4004–2348 BC)",
    group: "bible-era-0",
    sub: "Creation, Flood & Babel",
    color: "#38bdf8",
    desc: "12 dated global pins exploring Biblical Creation, the pre-Flood world, and worldwide geological and historical evidence for Noah's Global Flood (2348 BC / Year 1656 AM), pairing Genesis Scripture with Creation Seminar and Flood Theory observations.",
    fly: [15.0, 28.0, 19500000]
  };
  LAYERS[K_CHART] = {
    key: K_CHART,
    name: "Adam to Jesus Lifespans (4004 BC – 3 BC)",
    group: "bible-timeline",
    sub: "Chronological Lifespan Chart",
    color: "#f3c969",
    desc: "Interactive overlapping lifespan bar timeline on a dual Anno Mundi (AM) and BC scale from Adam (0 AM / 4004 BC) across the Global Flood (1656 AM / 2348 BC) and post-Flood lifespan drop through Joseph, Exodus, Solomon's Temple, Daniel's 70 Weeks, and the Birth of Jesus Christ on September 11, 3 BC (Tishri 1 / Revelation 12:1–5)."
  };

  Object.keys(LAYERS).forEach(function (k) {
    var def = LAYERS[k];
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({
      key: def.key, name: def.name, group: def.group, sub: def.sub,
      kind: KIND, color: def.color, count: 0, desc: def.desc, credit: CREDIT
    });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ------------------------------------------------------------------ Feature 1: 12 Dated Creation & Flood Pins
  function P(id, n, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses) {
    return {
      id: id, n: n, short: short, lat: lat, lon: lon, color: color,
      name: name, date: date, place: place,
      sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses
    };
  }

  var CYAN = "#38bdf8";
  var GOLD = "#f3c969";
  var EMERALD = "#34d399";

  var FLOOD_PINS = [
    P("eden-rivers", 1, "Eden & Four Rivers", 38.40, 41.20, GOLD,
      "Eden & the Four Rivers Region", "c. 4004 BC · Year 0 AM",
      "Upper Mesopotamia · Tigris & Euphrates headwaters (Eastern Anatolia / Armenian Highlands)",
      "Genesis 2:8–14",
      "“And a river went out of Eden to water the garden; and from thence it was parted, and became into four heads.” (Gen 2:10)",
      "Scripture locates humanity's original garden home beside a single river system dividing into four branches, two of which—Hiddekel (Tigris) and Euphrates—retained familiar names after the Flood.",
      "Creation Week established a fully mature, balanced biosphere watered from beneath by a mist rather than violent storms (Gen 2:5–6). Because the later Global Flood radically reshaped Earth's surface strata and drainage basins, modern Tigris–Euphrates valleys sit atop deep Flood-deposited sediment rather than the intact pre-Flood ground, though Noah's descendants preserved the ancient river names.",
      "Genesis 1–2; Creation Seminar 1 (Age of the Earth & Original Creation)"),

    P("preflood-canopy", 2, "Pre-Flood Canopy & Lifespans", 34.50, 43.50, GOLD,
      "Pre-Flood Canopy & 900-Year Lifespans", "4004–2348 BC · Years 0–1656 AM",
      "Ancient Fertile Crescent · Pre-Flood inhabited world",
      "Genesis 1:6–7; 5:1–32",
      "“And God made the firmament, and divided the waters which were under the firmament from the waters which were above the firmament.” (Gen 1:7)",
      "Across ten pre-Flood generations from Adam to Noah, Genesis 5 records an average lifespan above 912 years (excluding Enoch, who was translated at 365).",
      "In the Creation Seminar and Flood model, an upper-atmospheric water or crystalline ice canopy shielded early Earth from harsh cosmic and UV radiation while raising barometric pressure and oxygen absorption. That greenhouse-like pre-Flood environment explains both extraordinary human longevity and the fossil record's giant insects, ferns, and reptiles—before the canopy collapsed during the Flood.",
      "Genesis 1:6–7; 5:1–32; 2 Peter 3:5–6; Creation Seminar 1"),

    P("mount-ararat", 3, "Mount Ararat · Noah's Ark", 39.7024, 44.2991, CYAN,
      "Mount Ararat — Noah's Ark Landing", "2348 BC · Year 1656 AM",
      "Agri Dagh (Mountains of Ararat), Eastern Turkey · 16,854 ft",
      "Genesis 6:14–16; 8:4",
      "“And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat.” (Gen 8:4)",
      "God gave exact naval dimensions: 300 cubits long, 50 wide, and 30 high—a 6:1 length-to-width ratio still favored by modern shipbuilders for stability in open swells rather than speed.",
      "Built as a massive barge rather than a pointed boat, the Ark provided roughly 1.4 million cubic feet of interior deck space—comparable to over 500 standard railroad stock cars—easily housing juvenile representatives of each land-dwelling, air-breathing Genesis 'kind' plus a year's provisions. The waters prevailed 150 days before receding as the Ark grounded in the Ararat mountain range.",
      "Genesis 6–8; Josephus, Antiquities 1.3.5–6; Creation Seminar & Flood Model"),

    P("mid-atlantic-ridge", 4, "Fountains of the Great Deep", 25.00, -45.00, CYAN,
      "Fountains of the Great Deep — Mid-Atlantic Ridge", "2348 BC · Year 1656 AM",
      "Mid-Atlantic Ocean Floor · 40,000-mile global mid-ocean ridge system",
      "Genesis 7:11; Psalm 104:6–9",
      "“In the six hundredth year of Noah's life... the same day were all the fountains of the great deep broken up, and the windows of heaven were opened.” (Gen 7:11)",
      "Genesis names the bursting of subterranean waters first—before the forty days of rain—marking a planet-wide crustal rupture.",
      "The Flood Theory highlights the 40,000-mile seam stitching Earth's ocean floors like a baseball cover. When pressurized subterranean reservoirs ruptured along these fractures, scalding water and magma surged upward, triggering global tsunamis, rapid sediment transport, and swift continental shifting—leaving matching coastlines and ocean trenches as scars of a single catastrophic year.",
      "Genesis 7:11; 8:2; The Flood Theory"),

    P("grand-canyon", 5, "Grand Canyon Erosion", 36.1069, -112.1129, CYAN,
      "Grand Canyon — Rapid Post-Flood Water Erosion", "c. 2348–2200 BC",
      "Colorado Plateau, Northern Arizona, USA · 277 miles long, 1 mile deep",
      "Genesis 8:1–3",
      "“And the waters returned from off the earth continually: and after the end of the hundred and fifty days the waters were abated.” (Gen 8:3)",
      "Receding Flood waters and massive trapped inland basins scoured newly laid, water-saturated sediments across continental interiors.",
      "Uniformitarian geology claims the Colorado River slowly carved the Grand Canyon over millions of years—yet the river enters the Kaibab Uplift at ~2,800 ft elevation while the plateau rises above 7,000 ft, meaning water would have had to flow uphill without a breached dam. In the Flood model, a vast post-Flood inland lake trapped behind the Kaibab ridge burst its rim, carving the canyon rapidly through soft sediment.",
      "Genesis 8:1–5; Creation Seminar & Flood Theory"),

    P("mount-st-helens", 6, "Mount St. Helens Analog", 46.1914, -122.1956, EMERALD,
      "Mount St. Helens — Rapid Canyon & Polystrate Analog", "1980–1982 · Modern Flood Analog",
      "Skamania County, Washington, USA · North Fork Toutle River & Spirit Lake",
      "Genesis 7:11–24",
      "“And the waters prevailed exceedingly upon the earth; and all the high hills, that were under the whole heaven, were covered.” (Gen 7:19)",
      "Though occurring in 1980, Mount St. Helens gave geologists a real-time laboratory demonstrating how catastrophic water and mudflows accomplish in hours what uniformitarianism assigns to millions of years.",
      "On March 19, 1982, a single mudflow breached a debris dam and carved 'Little Grand Canyon'—140 feet deep, a 1/40th-scale replica of the Grand Canyon—in one day, leaving a tiny creek at the bottom. Earlier pyroclastic surges deposited 25 feet of finely laminated strata in mere hours, while thousands of uprooted logs sank vertically to the floor of Spirit Lake, mirroring ancient polystrate fossil forests.",
      "Mount St. Helens 1980–1982 field observations; Creation Seminar 1"),

    P("joggins-polystrate", 7, "Joggins Polystrate Trees", 45.6956, -64.4436, CYAN,
      "Joggins Polystrate Fossil Trees", "2348 BC · Flood Burial",
      "Bay of Fundy Cliffs, Nova Scotia, Canada",
      "Genesis 7:17–20",
      "“And the waters increased, and bare up the ark, and it was lift up above the earth.” (Gen 7:17)",
      "Rapidly rising, sediment-laden waters buried uprooted forests upright beneath stacked layers of sand, mud, and organic mats.",
      "Along Nova Scotia's Joggins cliffs (and in coal fields across Tennessee, Germany, and Australia), petrified tree trunks stand vertically—and sometimes upside down—cutting straight through multiple rock strata and coal seams. Because a dead tree would rot away long before millions of years of slow sediment could bury it, polystrate fossils directly testify that the enclosing strata were laid down swiftly during the Flood.",
      "Joggins Fossil Cliffs; Creation Seminar 1 (Polystrate Fossils)"),

    P("everest-marine", 8, "Everest Marine Fossils", 27.9881, 86.9250, CYAN,
      "Mount Everest & Himalayan Marine Fossils", "2348 BC · Year 1656 AM",
      "Mount Everest / Himalayan Range, Nepal & Tibet · 29,031 ft",
      "Genesis 7:19–20; Psalm 104:6–8",
      "“The waters stood above the mountains. At thy rebuke they fled... They go up by the mountains; they go down by the valleys unto the place which thou hast founded for them.” (Ps 104:6–8)",
      "Psalm 104 describes the closing stage of the Flood: mountains buckled upward and ocean basins sank downward so the global waters drained off the continents.",
      "Clams, ammonites, crinoids, and marine limestones sit near the summit of Mount Everest—and many fossil clams are found tightly closed, proving they were buried alive before their muscles could relax and open. In the Flood model, pre-Flood mountains were much lower; late-Flood crustal buckling pushed marine-fossil-bearing strata five miles into the sky.",
      "Genesis 7:19–20; Psalm 104:6–9; Creation Seminar 1"),

    P("siberian-mammoths", 9, "Siberian Frozen Mammoths", 67.50, 134.00, CYAN,
      "Siberian Frozen Mammoths & Sudden Ice Age", "c. 2348–2200 BC",
      "Yakutia / Permafrost Plains, Northern Siberia",
      "Genesis 8:22; Job 38:29–30",
      "“While the earth remaineth, seedtime and harvest, and cold and heat, and summer and winter, and day and night shall not cease.” (Gen 8:22)",
      "Only after the Flood does Scripture introduce sharp seasonal extremes of winter and cold, alongside Job's repeated references to ice and frost.",
      "In the Flood Theory, an ice comet or collapsed polar ice canopy coupled with warm post-Flood oceans triggered a rapid, single Ice Age. Thousands of woolly mammoths perished in Arctic Siberia—some frozen standing upright with undigested buttercups and temperate grasses still inside their stomachs—pointing to a sudden flash-freeze from a formerly mild climate rather than slow glacial creep.",
      "Genesis 8:22; Job 37–38; The Flood Theory"),

    P("flood-legends", 10, "Global Flood Legends", 31.32, 45.63, GOLD,
      "Global Flood Legends — Sumer, China, Americas & Pacific", "c. 2348–2100 BC",
      "Ancient Sumer (Uruk / Shuruppak) & 250+ cultures worldwide",
      "Genesis 9:18–19",
      "“And the sons of Noah, that went forth of the ark, were Shem, and Ham, and Japheth... and of them was the whole earth overspread.” (Gen 9:18–19)",
      "Every post-Flood people group descended from Noah's three sons, carrying shared family memories of the deluge across every continent.",
      "Over 250 independent flood traditions survive from Babylon (Gilgamesh), ancient China (where the classical character for 'vessel' combines 'boat' + 'eight' + 'mouths/people'), Hawaii, Mesoamerica, and Native North America. Nearly all preserve the same core details: divine judgment on human wickedness, a favored family spared in a wooden vessel, animals preserved aboard, and birds sent out to find dry land.",
      "Genesis 9:18–19; Ancient Near Eastern & global ethnographic flood accounts"),

    P("peleg-babel", 11, "Peleg & Babel Division", 32.5422, 44.4208, GOLD,
      "Peleg & Post-Flood Division at Babel", "c. 2247–2242 BC · Year ~1757 AM",
      "Plain of Shinar (Babel), Southern Mesopotamia",
      "Genesis 10:25; 11:1–9",
      "“The name of one was Peleg; for in his days was the earth divided... Therefore is the name of it called Babel; because the LORD did there confound the language of all the earth.” (Gen 10:25; 11:9)",
      "Born 101 years after the Flood, Peleg marks the great post-Flood turning point: the confusion of tongues at Babel and the sharp drop in human lifespans.",
      "Notice the exponential decay curve in Genesis 11: pre-Flood patriarchs averaged over 900 years; Shem dropped to 600; Arphaxad, Salah, and Eber fell into the 430–464 range; and beginning with Peleg (239 years), lifespans plunged to ~200, then ~147 (Jacob), and 110 (Joseph). Loss of the pre-Flood canopy, rising solar radiation, post-Flood climate stress, and genetic bottlenecking after Babel all converged.",
      "Genesis 10:25; 11:1–26; Adam-to-Jesus Lifespan Chronology"),

    P("fossil-graveyards", 12, "Fossil Graveyards", 40.4406, -109.3008, CYAN,
      "Morrison & Green River Fossil Graveyards", "2348 BC · Flood Burial",
      "Wyoming, Utah & Colorado Basins, USA (and Karoo Basin, South Africa)",
      "Genesis 7:21–23",
      "“And all flesh died that moved upon the earth... and every man: All in whose nostrils was the breath of life, of all that was in the dry land, died.” (Gen 7:21–22)",
      "Billions of dead creatures buried in rock layers laid down by water over the entire earth are exactly what a global hydraulic catastrophe predicts.",
      "Massive bonebeds across the American West—like the Morrison Formation and Green River shales—preserve jumbled assemblies of land vertebrates, dinosaurs, birds, palm leaves, and fish buried together in water-borne sediments. Rather than an evolutionary 'geologic column' built over eons, hydraulic sorting by density, habitat elevation, and mobility during the Flood explains why marine bottom-dwellers appear in lower beds while agile mammals and birds are buried higher.",
      "Genesis 7:21–23; Creation Seminar 1 (Fossils & Geologic Column)")
  ];

  var pinIndex = {};
  FLOOD_PINS.forEach(function (p) { pinIndex[K_FLOOD + "|" + p.id] = p; });

  // ------------------------------------------------------------------ Feature 2: Adam to Jesus Chronology & Lifespans Data
  // Exact Masoretic Genesis 5 & 11 numbers on dual Anno Mundi (AM) & BC scale (Creation = 0 AM = 4004 BC)
  var PATRIARCHS = [
    {
      id: "adam", n: 1, name: "Adam", era: "pre", birthAM: 0, begatAge: 130, deathAM: 930, lifespan: 930,
      son: "Seth", ref: "Genesis 5:3–5",
      math: "Created Year 0 AM (4004 BC). Begat Seth at age 130 (130 AM), lived 800 more years, died at 930 AM (3074 BC).",
      overlaps: "Lived long enough to know eight generations of descendants personally—including Methuselah (for 243 years) and Noah's father Lamech (for 56 years)!"
    },
    {
      id: "seth", n: 2, name: "Seth", era: "pre", birthAM: 130, begatAge: 105, deathAM: 1042, lifespan: 912,
      son: "Enosh", ref: "Genesis 5:6–8",
      math: "Born 130 AM (3874 BC). Begat Enosh at age 105 (235 AM), lived 807 more years, died at 1042 AM (2962 BC).",
      overlaps: "Died just 14 years before Noah was born; carried eyewitness accounts of Creation directly from Adam to Lamech."
    },
    {
      id: "enosh", n: 3, name: "Enosh", era: "pre", birthAM: 235, begatAge: 90, deathAM: 1140, lifespan: 905,
      son: "Kenan", ref: "Genesis 5:9–11; 4:26",
      math: "Born 235 AM (3769 BC). Begat Kenan at age 90 (325 AM), lived 815 more years, died at 1140 AM (2864 BC).",
      overlaps: "In his days people began to call upon the name of the LORD (Gen 4:26). Overlapped Noah by 84 years."
    },
    {
      id: "kenan", n: 4, name: "Kenan", era: "pre", birthAM: 325, begatAge: 70, deathAM: 1235, lifespan: 910,
      son: "Mahalalel", ref: "Genesis 5:12–14",
      math: "Born 325 AM (3679 BC). Begat Mahalalel at age 70 (395 AM), lived 840 more years, died at 1235 AM (2769 BC).",
      overlaps: "Knew Adam for 605 years and lived 179 years into Noah's lifetime."
    },
    {
      id: "mahalalel", n: 5, name: "Mahalalel", era: "pre", birthAM: 395, begatAge: 65, deathAM: 1290, lifespan: 895,
      son: "Jared", ref: "Genesis 5:15–17",
      math: "Born 395 AM (3609 BC). Begat Jared at age 65 (460 AM), lived 830 more years, died at 1290 AM (2714 BC).",
      overlaps: "Overlapped Adam for 535 years and Noah for 234 years."
    },
    {
      id: "jared", n: 6, name: "Jared", era: "pre", birthAM: 460, begatAge: 162, deathAM: 1422, lifespan: 962,
      son: "Enoch", ref: "Genesis 5:18–20",
      math: "Born 460 AM (3544 BC). Begat Enoch at age 162 (622 AM), lived 800 more years, died at 1422 AM (2582 BC).",
      overlaps: "Second-longest recorded human lifespan (962 years). Lived 366 years alongside Noah."
    },
    {
      id: "enoch", n: 7, name: "Enoch", era: "pre", birthAM: 622, begatAge: 65, deathAM: 987, lifespan: 365, translated: true,
      son: "Methuselah", ref: "Genesis 5:21–24; Hebrews 11:5; Jude 14",
      math: "Born 622 AM (3382 BC). Begat Methuselah at age 65 (687 AM), walked with God 300 more years, and was translated to heaven without dying in 987 AM (3017 BC).",
      overlaps: "Walked with God after naming his son Methuselah—whose name prophetically signaled that judgment would come when he died. Overlapped Adam for 308 years."
    },
    {
      id: "methuselah", n: 8, name: "Methuselah", era: "pre", birthAM: 687, begatAge: 187, deathAM: 1656, lifespan: 969,
      son: "Lamech", ref: "Genesis 5:25–27",
      math: "Born 687 AM (3317 BC). Begat Lamech at age 187 (874 AM), lived 782 more years, died at 1656 AM (2348 BC)—the EXACT year the Global Flood began!",
      overlaps: "Longest recorded human lifespan (969 years). Bridged Adam (243-year overlap) all the way to Shem (98-year overlap) and the very year of the Flood."
    },
    {
      id: "lamech", n: 9, name: "Lamech", era: "pre", birthAM: 874, begatAge: 182, deathAM: 1651, lifespan: 777,
      son: "Noah", ref: "Genesis 5:28–31",
      math: "Born 874 AM (3130 BC). Begat Noah at age 182 (1056 AM), lived 595 more years, died at 1651 AM (2353 BC)—five years before the Flood.",
      overlaps: "Still overlapped Adam by 56 years! One single lifetime (Lamech) connected Adam directly to Noah and Shem."
    },
    {
      id: "noah", n: 10, name: "Noah", era: "pre", birthAM: 1056, begatAge: 502, deathAM: 2006, lifespan: 950,
      son: "Shem (at 502)", ref: "Genesis 5:32; 7:6; 9:28–29; 11:10",
      math: "Born 1056 AM (2948 BC). Flood came in Noah's 600th year (1656 AM / 2348 BC). Lived 350 years after the Flood, dying at 2006 AM (1998 BC).",
      overlaps: "Six of Noah's ancestors (Enosh through Lamech) had known Adam personally. After the Flood, Noah lived until just 2 years before Abraham was born (or 58 years into Abraham's life on the Terah-70 reading)."
    },
    {
      id: "shem", n: 11, name: "Shem", era: "post", birthAM: 1558, begatAge: 100, deathAM: 2158, lifespan: 600,
      son: "Arphaxad", ref: "Genesis 11:10–11",
      math: "Born 1558 AM (2446 BC), 98 years before the Flood. Begat Arphaxad at age 100, two years after the Flood (1658 AM), lived 500 more years, died at 2158 AM (1846 BC).",
      overlaps: "Survived the Flood on the Ark and lived 150 years alongside Abraham and 50 years alongside Isaac! Only THREE overlapping lives (Adam → Methuselah → Shem) span 2,158 years of human history."
    },
    {
      id: "arphaxad", n: 12, name: "Arphaxad", era: "post", birthAM: 1658, begatAge: 35, deathAM: 2096, lifespan: 438,
      son: "Salah", ref: "Genesis 11:12–13",
      math: "Born 1658 AM (2346 BC), two years after the Flood. Begat Salah at age 35 (1693 AM), lived 403 more years, died at 2096 AM (1908 BC).",
      overlaps: "First patriarch born entirely in the post-Flood world—lifespan immediately drops from Shem's 600 years to 438 years."
    },
    {
      id: "salah", n: 13, name: "Salah", era: "post", birthAM: 1693, begatAge: 30, deathAM: 2126, lifespan: 433,
      son: "Eber", ref: "Genesis 11:14–15",
      math: "Born 1693 AM (2311 BC). Begat Eber at age 30 (1723 AM), lived 403 more years, died at 2126 AM (1878 BC).",
      overlaps: "Overlapped Noah for 313 years and lived 118 years alongside Abraham."
    },
    {
      id: "eber", n: 14, name: "Eber", era: "post", birthAM: 1723, begatAge: 34, deathAM: 2187, lifespan: 464,
      son: "Peleg", ref: "Genesis 11:16–17; 10:21",
      math: "Born 1723 AM (2281 BC). Begat Peleg at age 34 (1757 AM), lived 430 more years, died at 2187 AM (1817 BC).",
      overlaps: "Ancestor whose name is linked to the Hebrews (Gen 10:21). Outlived Abraham by 4 years and overlapped Jacob by 19 years!"
    },
    {
      id: "peleg", n: 15, name: "Peleg", era: "post", birthAM: 1757, begatAge: 30, deathAM: 1996, lifespan: 239,
      son: "Reu", ref: "Genesis 11:18–19; 10:25",
      math: "Born 1757 AM (2247 BC). Begat Reu at age 30 (1787 AM), lived 209 more years, died at 1996 AM (2008 BC).",
      overlaps: "Named 'Division' because 'in his days was the earth divided' (Tower of Babel dispersion). Human lifespans plunge by nearly half—from Eber's 464 to Peleg's 239 years."
    },
    {
      id: "reu", n: 16, name: "Reu", era: "post", birthAM: 1787, begatAge: 32, deathAM: 2026, lifespan: 239,
      son: "Serug", ref: "Genesis 11:20–21",
      math: "Born 1787 AM (2217 BC). Begat Serug at age 32 (1819 AM), lived 207 more years, died at 2026 AM (1978 BC).",
      overlaps: "Lived during the post-Babel scattering of nations; overlapped Noah by 219 years and Abraham's youth by 18 years."
    },
    {
      id: "serug", n: 17, name: "Serug", era: "post", birthAM: 1819, begatAge: 30, deathAM: 2049, lifespan: 230,
      son: "Nahor", ref: "Genesis 11:22–23",
      math: "Born 1819 AM (2185 BC). Begat Nahor at age 30 (1849 AM), lived 200 more years, died at 2049 AM (1955 BC).",
      overlaps: "Overlapped Abraham for 41 years while Shem, Salah, and Eber were all still alive."
    },
    {
      id: "nahor", n: 18, name: "Nahor", era: "post", birthAM: 1849, begatAge: 29, deathAM: 1997, lifespan: 148,
      son: "Terah", ref: "Genesis 11:24–25",
      math: "Born 1849 AM (2155 BC). Begat Terah at age 29 (1878 AM), lived 119 more years, died at 1997 AM (2007 BC).",
      overlaps: "Abraham's grandfather; died just 11 years before Abraham was born, while Noah was still alive."
    },
    {
      id: "terah", n: 19, name: "Terah", era: "post", birthAM: 1878, begatAge: 130, deathAM: 2083, lifespan: 205,
      son: "Abraham (at 130)", ref: "Genesis 11:26, 32; 12:4; Acts 7:4",
      math: "Born 1878 AM (2126 BC). Began having sons at age 70 (Gen 11:26) and died at 205 in Haran (2083 AM / 1921 BC). Since Abram left Haran at 75 right after Terah died (Acts 7:4; Gen 12:4), Abram was born when Terah was 130 (2008 AM).",
      overlaps: "Led his household out of Ur toward Canaan and settled at Haran. (Chronologers who place Abram at Terah's age 70 date Abram 60 years earlier at 1948 AM.)"
    },
    {
      id: "abraham", n: 20, name: "Abraham", era: "post", birthAM: 2008, begatAge: 100, deathAM: 2183, lifespan: 175,
      son: "Isaac", ref: "Genesis 21:5; 25:7",
      math: "Born 2008 AM (1996 BC). Begat Isaac at age 100 (2108 AM), lived 75 more years, died at 2183 AM (1821 BC).",
      overlaps: "Father of faith and recipient of the Covenant promise (Gen 12 & 15). Lived 150 years while Noah's son Shem was still alive!"
    },
    {
      id: "isaac", n: 21, name: "Isaac", era: "post", birthAM: 2108, begatAge: 60, deathAM: 2288, lifespan: 180,
      son: "Jacob", ref: "Genesis 25:26; 35:28",
      math: "Born 2108 AM (1896 BC). Begat Jacob and Esau at age 60 (2168 AM), lived 120 more years, died at 2288 AM (1716 BC).",
      overlaps: "Overlapped Shem by 50 years, Eber by 79 years, and his grandson Joseph by 29 years."
    },
    {
      id: "jacob", n: 22, name: "Jacob (Israel)", era: "post", birthAM: 2168, begatAge: 91, deathAM: 2315, lifespan: 147,
      son: "Joseph", ref: "Genesis 41:46–47; 45:6; 47:9, 28",
      math: "Born 2168 AM (1836 BC). Entered Egypt at age 130 when Joseph was 39 (making Jacob 91 at Joseph's birth), lived 17 years in Goshen, died at 2315 AM (1689 BC).",
      overlaps: "Father of the twelve tribes of Israel. Told Pharaoh his 130 years had not attained the lifespans of his fathers (Gen 47:9)."
    },
    {
      id: "joseph", n: 23, name: "Joseph", era: "post", birthAM: 2259, begatAge: 110, deathAM: 2369, lifespan: 110,
      son: "Ephraim & Manasseh", ref: "Genesis 50:22–26",
      math: "Born 2259 AM (1745 BC). Vizier of Egypt at age 30, lived to see Ephraim's third generation, died at 2369 AM (1635 BC) at age 110.",
      overlaps: "Marks the stabilization of post-Flood human lifespans near the 70–120 year horizon later noted in Psalm 90:10 and Genesis 6:3."
    }
  ];

  var BRIDGES = [
    {
      id: "moses-exodus",
      dateBC: "c. 1446 BC",
      dateAM: "~2558 AM",
      title: "Moses & the Exodus from Egypt",
      ref: "Exodus 12:40–41; 1 Kings 6:1",
      desc: "Israel departs Egypt after the 430-year sojourn, receiving the Law at Sinai. 1 Kings 6:1 anchors the Exodus exactly 480 years before Solomon began the Temple.",
      detailMath: "1 Kings 6:1 states Solomon began building the Temple in his 4th year (966 BC), in the 480th year after Israel came out of Egypt: 966 + 480 = 1446 BC.",
      detailNote: "Moses lived 120 years (Deut 34:7) and wrote in Psalm 90:10 that ordinary human life had settled to 70–80 years—completing the post-Flood lifespan curve."
    },
    {
      id: "david-solomon",
      dateBC: "c. 1010–966 BC",
      dateAM: "~2994–3038 AM",
      title: "King David & Solomon's Temple",
      ref: "2 Samuel 5:4; 1 Kings 6:1",
      desc: "David unites the kingdom at Jerusalem (~1010 BC), and Solomon lays the Temple foundation in 966 BC—the central chronological anchor of the Old Testament.",
      detailMath: "Synchronized with Assyrian eponym records (Battle of Qarqar 853 BC, Jehu 841 BC) and Tyrian king lists, placing Solomon's 4th regnal year at 966 BC.",
      detailNote: "God's Davidic covenant (2 Samuel 7:12–16) promised an eternal throne through David's royal line—fulfilled in Jesus Christ."
    },
    {
      id: "babylon-exile",
      dateBC: "586 BC",
      dateAM: "~3418 AM",
      title: "Babylonian Exile & 70-Year Captivity",
      ref: "2 Chronicles 36:17–21; Jeremiah 25:11–12",
      desc: "Nebuchadnezzar destroys Solomon's Temple in 586 BC, fulfilling Jeremiah's 70-year captivity until Cyrus's decree (539/538 BC) restores Judah.",
      detailMath: "From the first deportation in 605 BC to Cyrus's return (538 BC) and from Temple destruction (586 BC) to Second Temple dedication (516 BC)—both span 70 years.",
      detailNote: "Daniel studied Jeremiah's 70-year scroll (Daniel 9:2) right before Gabriel delivered the 70-Weeks Messianic prophecy."
    },
    {
      id: "daniel-70-weeks",
      dateBC: "457 BC",
      dateAM: "~3547 AM",
      title: "Daniel's 70 Weeks Decree (Artaxerxes)",
      ref: "Daniel 9:24–27; Ezra 7:7–26",
      desc: "Artaxerxes I issues the full decree to restore Jerusalem's civil and religious governance in 457 BC—starting the 69-week (483-year) countdown to Messiah.",
      detailMath: "457 BC + 483 years (with no Year Zero) lands directly on AD 27—the exact 15th year of Tiberius Caesar when Jesus was baptized by John (Luke 3:1, 21–22).",
      detailNote: "Three and a half years later (midst of the 70th week, Passover AD 31), Messiah was cut off and caused Old Covenant sacrifices to cease at the cross."
    }
  ];

  var JESUS_BIRTH = {
    id: "jesus-birth",
    dateBC: "September 11, 3 BC",
    dateAM: "~4001 AM · Tishri 1 (Feast of Trumpets)",
    title: "Birth of Jesus Christ — Sept 11, 3 BC",
    ref: "Revelation 12:1–5; Luke 1:5–26; 2:1–11; Genesis 49:10",
    math: "Four millennia from Creation (4004 BC → 3 BC, ~4,001 years): Herod the Great's death is dated to early 1 BC by full lunar eclipse records, placing Christ's birth in autumn 3 BC.",
    overlaps: "On September 11, 3 BC (Tishri 1, Yom Teruah / Feast of Trumpets), the sky over Judea displayed the exact celestial sign recorded in Revelation 12:1–5—the woman Virgo clothed mid-body with the sun, the new crescent moon directly beneath her feet, and the crown of twelve stars above her head—visible for roughly 80 minutes that evening!"
  };

  // ------------------------------------------------------------------ Shared Card Helpers
  function chartButtonHtml(extraClass) {
    return '<button type="button" class="bcf-chart-btn' + (extraClass ? " " + extraClass : "") + '" data-bcf-open-chart="1" title="Open interactive Adam to Jesus Chronology &amp; Lifespans (4004 BC – Sept 11, 3 BC)">&#128220; Adam to Jesus Lifespans (4004 BC &ndash; 3 BC)</button>';
  }

  function cardHtml(p) {
    var out = [];
    out.push('<div class="bcf-card" data-bcf-layer="' + esc(K_FLOOD) + '">');
    out.push('<div class="bcf-top"><span class="bcf-step">Pin ' + p.n + ' of ' + FLOOD_PINS.length + ' &middot; Creation &amp; Flood</span><span class="bcf-date">' + esc(p.date) + '</span></div>');
    out.push('<div class="bcf-place">' + esc(p.place) + '</div>');
    out.push('<div class="bcf-compare">');
    out.push('<div class="bcf-box bcf-scripture">');
    out.push('<div class="bcf-box-title">Scripture / Creation Context</div>');
    out.push('<div class="bcf-ref">' + esc(p.sRef) + '</div>');
    out.push('<div class="bcf-quote">' + esc(p.sQuote) + '</div>');
    out.push('<div class="bcf-note">' + esc(p.sNote) + '</div>');
    out.push('</div>');
    out.push('<div class="bcf-box bcf-evidence">');
    out.push('<div class="bcf-box-title">Evidence &amp; Flood Theory Notes</div>');
    out.push('<div class="bcf-etext">' + esc(p.hText) + '</div>');
    out.push('<div class="bcf-wit">Reference: ' + esc(p.witnesses) + '</div>');
    out.push('</div>');
    out.push('</div>');
    if (p.id === "mount-ararat" && root.GsaBibleScenePicHtml) {
      // GS-302: Will's original illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "noahs-ark-ararat.jpg", title: "Noah's Ark Rests on the Mountains of Ararat",
        ref: "Genesis 8:4; 9:13",
        caption: "\"And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat.\" (Gen 8:4) After the Flood, God set His bow in the cloud as the token of His covenant." }));
    }
    if (p.id === "peleg-babel" && root.GsaBibleScenePicHtml) {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "babel-tower-scattering.jpg", title: "The Tower of Babel & the Scattering of the Nations",
        ref: "Genesis 11:1\u20139",
        caption: "The whole earth was of one language, and the people built a city and a tower whose top reached unto heaven. The LORD confounded their language and scattered them abroad upon the face of all the earth." }));
    }
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bcf:" + (p.id)) : "");
    out.push('<div>' + chartButtonHtml("") + '</div>');
    out.push('<div class="bcf-nav">' + FLOOD_PINS.map(function (q) {
      return '<button type="button" class="bcf-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bcf-jump="' + esc(K_FLOOD + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
    }).join("") + '</div>');
    out.push('<span class="bcf-credit">' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return p.name + " · " + p.date; }

  // ------------------------------------------------------------------ Standalone Interactive Lifespans Timeline Panel
  var chartPanel = null;
  var chartFilter = "all";
  var chartSelectedId = "methuselah";
  var MAX_AM = 2500;
  var FLOOD_AM = 1656;

  function amToBC(am) {
    return (4004 - am) + " BC";
  }

  function pct(am) {
    return Math.max(0, Math.min(100, (am / MAX_AM) * 100)).toFixed(3) + "%";
  }

  function findItem(id) {
    if (id === "jesus-birth") return { kind: "jesus", item: JESUS_BIRTH };
    for (var i = 0; i < PATRIARCHS.length; i++) {
      if (PATRIARCHS[i].id === id) return { kind: "patriarch", item: PATRIARCHS[i] };
    }
    for (var j = 0; j < BRIDGES.length; j++) {
      if (BRIDGES[j].id === id) return { kind: "bridge", item: BRIDGES[j] };
    }
    return { kind: "patriarch", item: PATRIARCHS[0] };
  }

  function detailHtml(id) {
    var found = findItem(id);
    if (found.kind === "jesus") {
      var jb = found.item;
      return (
        '<div class="bcfl-detail is-jesus">' +
          '<div class="bcfl-detail-head">' +
            '<div class="bcfl-detail-name">&#10022; ' + esc(jb.title) + '</div>' +
            '<div class="bcfl-detail-badges">' +
              '<span class="bcfl-badge bcfl-badge-gold">' + esc(jb.dateBC) + '</span>' +
              '<span class="bcfl-badge bcfl-badge-cyan">' + esc(jb.dateAM) + '</span>' +
            '</div>' +
          '</div>' +
          (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("bcf-adam-to-jesus|jesus-birth", false) : "") +
          '<div class="bcfl-detail-grid">' +
            '<div class="bcfl-detail-col"><div class="bcfl-detail-label">How Scripture &amp; Chronology Confirm It (' + esc(jb.ref) + ')</div>' + esc(jb.math) + '</div>' +
            '<div class="bcfl-detail-col"><div class="bcfl-detail-label">Revelation 12:1–5 Astronomical Sign</div>' + esc(jb.overlaps) + '</div>' +
          '</div>' +
        '</div>'
      );
    }
    if (found.kind === "bridge") {
      var b = found.item;
      return (
        '<div class="bcfl-detail">' +
          '<div class="bcfl-detail-head">' +
            '<div class="bcfl-detail-name">' + esc(b.title) + '</div>' +
            '<div class="bcfl-detail-badges">' +
              '<span class="bcfl-badge bcfl-badge-gold">' + esc(b.dateBC) + '</span>' +
              '<span class="bcfl-badge bcfl-badge-cyan">' + esc(b.dateAM) + '</span>' +
              '<span class="bcfl-badge">' + esc(b.ref) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="bcfl-detail-grid">' +
            '<div class="bcfl-detail-col"><div class="bcfl-detail-label">How the Bible Confirms the Math</div>' + esc(b.detailMath) + '</div>' +
            '<div class="bcfl-detail-col"><div class="bcfl-detail-label">Covenant &amp; Chronological Bridge</div>' + esc(b.detailNote) + '</div>' +
          '</div>' +
        '</div>'
      );
    }
    var p = found.item;
    var sonBadge = p.id === "joseph" ? "Died at 110 yrs" : ("Begat " + p.son + " at age " + p.begatAge);
    return (
      '<div class="bcfl-detail">' +
        '<div class="bcfl-detail-head">' +
          '<div class="bcfl-detail-name">' + p.n + '. ' + esc(p.name) + (p.translated ? " (Translated — Did Not Die)" : "") + '</div>' +
          '<div class="bcfl-detail-badges">' +
            '<span class="bcfl-badge bcfl-badge-gold">Born: ' + p.birthAM + ' AM (' + esc(amToBC(p.birthAM)) + ')</span>' +
            '<span class="bcfl-badge bcfl-badge-cyan">' + esc(sonBadge) + '</span>' +
            '<span class="bcfl-badge">' + (p.translated ? "Translated: " : "Died: ") + p.deathAM + ' AM (' + esc(amToBC(p.deathAM)) + ')</span>' +
            '<span class="bcfl-badge bcfl-badge-gold">Lifespan: ' + p.lifespan + ' yrs</span>' +
          '</div>' +
        '</div>' +
        (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("bcf-adam-to-jesus|" + p.name, false) : "") +
        '<div class="bcfl-detail-grid">' +
          '<div class="bcfl-detail-col"><div class="bcfl-detail-label">How the Bible Confirms It (' + esc(p.ref) + ')</div>' + esc(p.math) + '</div>' +
          '<div class="bcfl-detail-col"><div class="bcfl-detail-label">Notable Overlaps &amp; Context</div>' + esc(p.overlaps) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderChartBody() {
    if (!chartPanel) return;
    var body = chartPanel.querySelector(".bcfl-body");
    if (!body) return;

    var showRows = PATRIARCHS.filter(function (p) {
      if (chartFilter === "pre") return p.era === "pre";
      if (chartFilter === "post") return p.era === "post";
      return true;
    });

    var out = [];
    out.push(detailHtml(chartSelectedId));

    // Overlapping Lifespan Bar Chart
    if (chartFilter !== "jesus" && chartFilter !== "bridge") {
      out.push('<div class="bcfl-chart-wrap"><div class="bcfl-chart-inner">');
      // Dual AM / BC Axis
      out.push('<div class="bcfl-axis"><div class="bcfl-axis-label">Patriarch<br/>AM (Creation) / BC</div><div class="bcfl-axis-ticks">');
      for (var y = 0; y <= MAX_AM; y += 200) {
        out.push('<div class="bcfl-tick" style="left:' + pct(y) + '"><span class="bcfl-tick-am">' + y + '</span><span class="bcfl-tick-bc">' + (4004 - y) + ' BC</span></div>');
      }
      out.push('</div></div>');

      // Rows + Gridlines + Bold Flood Line
      out.push('<div class="bcfl-rows">');
      out.push('<div class="bcfl-grid-overlay">');
      for (var g = 0; g <= MAX_AM; g += 100) {
        out.push('<div class="bcfl-grid-line" style="left:' + pct(g) + '"></div>');
      }
      out.push('<div class="bcfl-flood-line" style="left:' + pct(FLOOD_AM) + '"><span class="bcfl-flood-tag">THE FLOOD &middot; 1656 AM (2348 BC)</span></div>');
      out.push('</div>');

      showRows.forEach(function (p) {
        var leftPct = (p.birthAM / MAX_AM) * 100;
        var widthPct = (p.lifespan / MAX_AM) * 100;
        var prePct = p.id === "joseph" ? 100 : Math.max(4, Math.min(100, (p.begatAge / p.lifespan) * 100));
        var postPct = Math.max(0, 100 - prePct);
        var cls = "bcfl-row" + (p.era === "post" ? " is-postflood" : "") + (p.translated ? " is-enoch" : "") + (chartSelectedId === p.id ? " is-selected" : "");
        var endPct = Math.min(99, leftPct + widthPct);
        out.push(
          '<div class="' + cls + '" data-bcfl-select="' + esc(p.id) + '" title="Click for exact Scripture math &amp; overlaps for ' + esc(p.name) + '">' +
            '<div class="bcfl-rname"><span class="bcfl-rname-num">' + p.n + '.</span>' + esc(p.name) + '</div>' +
            '<div class="bcfl-rtrack">' +
              '<div class="bcfl-bar" style="left:' + leftPct.toFixed(3) + '%;width:' + widthPct.toFixed(3) + '%">' +
                '<div class="bcfl-bar-pre" style="width:' + prePct.toFixed(2) + '%">' + (p.begatAge >= 60 ? p.begatAge : "") + '</div>' +
                (postPct > 0 ? '<div class="bcfl-bar-post" style="width:' + postPct.toFixed(2) + '%">' + ((p.lifespan - p.begatAge) >= 110 ? (p.lifespan - p.begatAge) : "") + '</div>' : '') +
              '</div>' +
              '<div class="bcfl-bar-meta" style="left:' + endPct.toFixed(3) + '%">' + p.lifespan + ' yrs' + (p.id === "methuselah" ? " &bull; Flood Yr!" : (p.translated ? " &bull; Translated" : "")) + '</div>' +
            '</div>' +
          '</div>'
        );
      });
      out.push('</div></div></div>');
    }

    // Bridge Milestones to Christ
    if (chartFilter === "all" || chartFilter === "bridge" || chartFilter === "jesus") {
      out.push('<div><div class="bcfl-section-title">Key Bridge Milestones from Joseph to Christ (1635 BC &ndash; 3 BC)</div><div class="bcfl-bridge-grid">');
      BRIDGES.forEach(function (b) {
        out.push(
          '<div class="bcfl-mcard' + (chartSelectedId === b.id ? " is-selected" : "") + '" data-bcfl-select="' + esc(b.id) + '">' +
            '<div class="bcfl-mcard-date">' + esc(b.dateBC) + ' &middot; ' + esc(b.dateAM) + '</div>' +
            '<div class="bcfl-mcard-title">' + esc(b.title) + '</div>' +
            '<div class="bcfl-mcard-ref">' + esc(b.ref) + '</div>' +
            '<div class="bcfl-mcard-desc">' + esc(b.desc) + '</div>' +
          '</div>'
        );
      });
      out.push('</div></div>');
    }

    // Culmination Highlight Card: Birth of Jesus Christ — Sept 11, 3 BC (Revelation 12:1–5)
    out.push(
      '<div class="bcfl-jesus-card" data-bcfl-select="jesus-birth">' +
        '<div class="bcfl-jesus-top">' +
          '<div class="bcfl-jesus-title">&#10022; Culmination: Birth of Jesus Christ &mdash; September 11, 3 BC</div>' +
          '<div class="bcfl-jesus-pill">Tishri 1 &middot; Feast of Trumpets &middot; Revelation 12:1&ndash;5</div>' +
        '</div>' +
        '<div class="bcfl-jesus-body">' +
          'Roughly four millennia after Creation (<b>4004 BC &rarr; 3 BC</b>), the unbroken Messianic genealogy from Adam through Noah, Shem, Abraham, and David arrives in Bethlehem. ' +
          '<b>Revelation 12:1&ndash;5</b> describes a singular sign in heaven marking the birth of the male child destined to rule all nations: <em>&ldquo;a woman clothed with the sun, and the moon under her feet, and upon her head a crown of twelve stars.&rdquo;</em>' +
        '</div>' +
        '<div class="bcfl-jesus-points">' +
          '<div class="bcfl-jesus-pt"><b>1. Virgo &amp; the New Moon (Sept 11, 3 BC)</b>On Tishri 1 (Feast of Trumpets), between sunset and moonset in Judea (~80 minutes), the sun stood mid-body in Virgo while the thin crescent moon rested directly beneath her feet.</div>' +
          '<div class="bcfl-jesus-pt"><b>2. Jupiter &ndash; Regulus Conjunctions (3&ndash;2 BC)</b>Jupiter (&ldquo;the King planet&rdquo;) circled Regulus (&ldquo;the King star&rdquo;) in Leo—the Lion of Judah (Gen 49:9&ndash;10)—in a rare triple crowning seen by the Magi in the East.</div>' +
          '<div class="bcfl-jesus-pt"><b>3. Priestly Course of Abijah (Luke 1&ndash;2)</b>Zacharias served in the eighth priestly course (Abijah, 1 Chron 24:10) in June 4 BC; Elizabeth conceived John immediately, and Mary conceived Jesus six months later—placing Christ&rsquo;s birth right in September 3 BC.</div>' +
        '</div>' +
        (root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "") +
      '</div>'
    );

    // Original Key Observations
    if (chartFilter === "all" || chartFilter === "pre" || chartFilter === "post") {
      out.push(
        '<div><div class="bcfl-section-title">Key Chronological Observations (Original Study Notes)</div>' +
        '<div class="bcfl-insights">' +
          '<div class="bcfl-insight"><b>Three Overlapping Lives Span 2,158 Years</b>Adam (0&ndash;930 AM) overlapped Methuselah (687&ndash;1656 AM) for 243 years, and Methuselah overlapped Shem (1558&ndash;2158 AM) for 98 years. Firsthand accounts of Creation reached Abraham and Isaac through only two handoffs!</div>' +
          '<div class="bcfl-insight"><b>Methuselah &amp; the Flood Year (1656 AM)</b>Adding Genesis 5 ages straight down gives 1656 AM for both the onset of Noah&rsquo;s Flood and the exact death year of Methuselah—reflecting God&rsquo;s long patience before judgment fell (1 Pet 3:20).</div>' +
          '<div class="bcfl-insight"><b>The Exponential Post-Flood Lifespan Curve</b>Pre-Flood patriarchs averaged over 912 years; after the Flood, lifespans dropped steeply along a classic biological decay curve—600 (Shem) &rarr; ~440 (Arphaxad&ndash;Eber) &rarr; ~235 (Peleg&ndash;Serug) &rarr; 175 (Abraham) &rarr; 110 (Joseph).</div>' +
          '<div class="bcfl-insight"><b>Redemption Woven into the First Ten Names</b>Translating the Hebrew roots of Genesis 5 from Adam to Noah forms a gospel summary: <em>Man (Adam) appointed (Seth) mortal (Enosh) sorrow (Kenan); the blessed God (Mahalalel) shall come down (Jared) teaching (Enoch); His death shall bring (Methuselah) the despairing (Lamech) rest and comfort (Noah).</em></div>' +
        '</div></div>'
      );
    }

    body.innerHTML = out.join("");
  }

  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    handle.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button")) return;
      if (panel.classList.contains("is-full")) return;
      dragging = true;
      var rect = panel.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY;
      ox = rect.left; oy = rect.top;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = ox + "px";
      panel.style.top = oy + "px";
      try { handle.setPointerCapture(ev.pointerId); } catch (_) {}
    });
    handle.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      var nx = Math.max(8, Math.min(root.innerWidth - 120, ox + (ev.clientX - sx)));
      var ny = Math.max(8, Math.min(root.innerHeight - 56, oy + (ev.clientY - sy)));
      panel.style.left = nx + "px";
      panel.style.top = ny + "px";
    });
    function end() { dragging = false; }
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function setChartMin(min) {
    if (!chartPanel) return;
    chartPanel.classList.toggle("is-min", !!min);
    var b = chartPanel.querySelector(".bcfl-min");
    if (b) {
      b.innerHTML = min ? "+" : "&minus;";
      b.title = min ? "Restore" : "Minimize";
      b.setAttribute("aria-label", min ? "Restore" : "Minimize");
    }
  }

  function syncLaunchPill() {
    var btn = document.getElementById("bcf-chart-launch");
    var show = !!activeKeys[K_FLOOD] && (!chartPanel || chartPanel.classList.contains("is-hidden"));
    if (!show) {
      if (btn) btn.hidden = true;
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "bcf-chart-launch";
      btn.className = "bcf-chart-btn bcf-chart-launch";
      btn.setAttribute("data-bcf-open-chart", "1");
      btn.innerHTML = "&#128220; Adam to Jesus Lifespans (4004 BC &ndash; 3 BC)";
      btn.title = "Open Adam to Jesus Chronology & Lifespans (4004 BC – Sept 11, 3 BC)";
      document.body.appendChild(btn);
    }
    btn.hidden = false;
  }

  function openChart(initialFilter) {
    if (initialFilter) chartFilter = initialFilter;
    if (!chartPanel) {
      var el = document.createElement("section");
      el.className = "bcfl-panel";
      el.id = "bcf-longevity-panel";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", "Adam to Jesus Chronology and Lifespans (4004 BC to Sept 11, 3 BC)");
      el.innerHTML =
        '<header class="bcfl-head">' +
          '<div class="bcfl-title-wrap">' +
            '<div class="bcfl-title">&#128220; Adam to Jesus Chronology &amp; Lifespans (4004 BC &ndash; Sept 11, 3 BC)</div>' +
            '<div class="bcfl-sub">Interactive overlapping lifespan bars on Anno Mundi (AM) &amp; BC dual scale &bull; Click any bar or milestone for Scripture math</div>' +
          '</div>' +
          '<div class="bcfl-actions">' +
            '<button type="button" class="bcfl-ctrl bcfl-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
            '<button type="button" class="bcfl-ctrl bcfl-fs" title="Full screen" aria-label="Full screen">&#x26F6;</button>' +
            '<button type="button" class="bcfl-ctrl bcfl-close" title="Close" aria-label="Close">&times;</button>' +
          '</div>' +
        '</header>' +
        '<div class="bcfl-toolbar">' +
          '<div class="bcfl-filters">' +
            '<button type="button" class="bcfl-fbtn is-active" data-bcfl-filter="all">All (4004 BC &ndash; 3 BC)</button>' +
            '<button type="button" class="bcfl-fbtn" data-bcfl-filter="pre">Pre-Flood (Gen 5)</button>' +
            '<button type="button" class="bcfl-fbtn" data-bcfl-filter="post">Post-Flood Drop (Gen 11)</button>' +
            '<button type="button" class="bcfl-fbtn" data-bcfl-filter="bridge">Patriarchs to Kingdom</button>' +
            '<button type="button" class="bcfl-fbtn is-jesus" data-bcfl-filter="jesus">Birth of Jesus &middot; Sept 11, 3 BC</button>' +
          '</div>' +
          '<div class="bcfl-legend">' +
            '<span><i class="bcfl-leg-dot" style="background:#1d4ed8"></i>Age at son&rsquo;s birth</span>' +
            '<span><i class="bcfl-leg-dot" style="background:#38bdf8"></i>Remaining pre-Flood yrs</span>' +
            '<span><i class="bcfl-leg-dot" style="background:#f59e0b"></i>Post-Flood drop</span>' +
          '</div>' +
        '</div>' +
        '<div class="bcfl-body"></div>';

      document.body.appendChild(el);
      chartPanel = el;
      makeDraggable(el, el.querySelector(".bcfl-head"));

      el.querySelector(".bcfl-min").addEventListener("click", function () {
        setChartMin(!el.classList.contains("is-min"));
      });
      el.querySelector(".bcfl-fs").addEventListener("click", function () {
        setChartMin(false);
        el.classList.toggle("is-full");
      });
      el.querySelector(".bcfl-close").addEventListener("click", function () {
        closeChart(true);
      });
      el.addEventListener("click", function (ev) {
        var fbtn = ev.target && ev.target.closest ? ev.target.closest("[data-bcfl-filter]") : null;
        if (fbtn) {
          chartFilter = fbtn.getAttribute("data-bcfl-filter") || "all";
          el.querySelectorAll("[data-bcfl-filter]").forEach(function (b) {
            b.classList.toggle("is-active", b === fbtn);
          });
          if (chartFilter === "jesus") chartSelectedId = "jesus-birth";
          else if (chartFilter === "bridge") chartSelectedId = "moses-exodus";
          else if (chartFilter === "post") chartSelectedId = "shem";
          else if (chartFilter === "pre") chartSelectedId = "methuselah";
          renderChartBody();
          return;
        }
        var sel = ev.target && ev.target.closest ? ev.target.closest("[data-bcfl-select]") : null;
        if (sel) {
          chartSelectedId = sel.getAttribute("data-bcfl-select") || "methuselah";
          renderChartBody();
        }
      });
    }

    // Position cleanly beside docked Layers panel on wide screens if not fullscreen
    if (!chartPanel.classList.contains("is-full") && root.innerWidth > 900) {
      var w = document.getElementById("welcome");
      var docked = !!(w && !w.hidden && w.classList.contains("is-docked"));
      chartPanel.style.left = docked ? "332px" : "max(24px, calc(50vw - 520px))";
      chartPanel.style.width = docked ? "min(1040px, calc(100vw - 352px))" : "min(1040px, calc(100vw - 48px))";
    }

    chartPanel.classList.remove("is-hidden");
    setChartMin(false);
    chartPanel.querySelectorAll("[data-bcfl-filter]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-bcfl-filter") === chartFilter);
    });
    renderChartBody();
    syncLaunchPill();
  }

  function closeChart(syncToggle) {
    if (chartPanel) {
      chartPanel.classList.add("is-hidden");
      chartPanel.classList.remove("is-full");
      setChartMin(false);
    }
    if (syncToggle && activeKeys[K_CHART]) {
      var t = document.querySelector('[data-xl-toggle="' + K_CHART + '"]');
      if (t && t.getAttribute("aria-pressed") === "true") {
        try { t.click(); } catch (_) {}
      }
      delete activeKeys[K_CHART];
    }
    syncLaunchPill();
  }

  // ------------------------------------------------------------------ Popup Chrome & Dock Preservation
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bcf-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bcf-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bcf-pin-minimized");
      b.innerHTML = min ? "+" : "&minus;";
      b.title = min ? "Restore" : "Minimize";
      b.setAttribute("aria-label", min ? "Restore" : "Minimize");
    });
    var fs = card.querySelector(".gsa-fs-btn");
    var close = card.querySelector("#selected-close");
    if (fs) card.insertBefore(b, fs);
    else if (close) card.insertBefore(b, close);
    else card.appendChild(b);
  }

  var dockedBeforeClick = false;
  var dockScroll = 0;
  var dockWatchBound = false;
  function watchDock() {
    if (dockWatchBound) return;
    dockWatchBound = true;
    document.addEventListener("pointerdown", function () {
      var w = document.getElementById("welcome");
      dockedBeforeClick = !!(w && !w.hidden && w.classList.contains("is-docked"));
      var home = w && w.querySelector("[data-welcome-home]");
      dockScroll = home ? home.scrollTop : 0;
    }, true);
  }
  function keepDockedPanel() {
    var w = document.getElementById("welcome");
    if (!dockedBeforeClick || !w || !w.hidden) return;
    if (root.innerWidth <= 800) return;
    if (root.GsaWelcome && root.GsaWelcome.open) {
      try {
        root.GsaWelcome.open({ spin: false, noFocus: true, dock: true });
        var home = w.querySelector("[data-welcome-home]");
        if (home && dockScroll) home.scrollTop = dockScroll;
      } catch (_) {}
    }
  }

  function syncChrome() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var ours = !!body.querySelector(".bcf-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bcf-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bcf-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bcf-pin-open", "bcf-pin-minimized");
    }
  }

  var observed = false;
  function observeCard() {
    if (observed) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || !root.MutationObserver) return;
    observed = true;
    var mo = new MutationObserver(function () { syncChrome(); });
    mo.observe(body, { childList: true, subtree: true });
    mo.observe(card, { attributes: true, attributeFilter: ["hidden"] });
  }

  function closeOurCard() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    if (body.querySelector(".bcf-card")) {
      card.hidden = true;
      card.classList.remove("is-open", "bcf-pin-open", "bcf-pin-minimized");
      body.innerHTML = "";
      syncChrome();
    }
  }

  // ------------------------------------------------------------------ Map Rendering
  var viewerRef = null;
  var entsByKey = {};
  var activeKeys = {};

  function viewer() {
    if (viewerRef && !viewerRef.isDestroyed()) return viewerRef;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }

  function addEnt(key, opts) {
    var v = viewer();
    if (!v || !root.Cesium) return null;
    var e = v.entities.add(opts);
    (entsByKey[key] = entsByKey[key] || []).push(e);
    return e;
  }

  function drawPin(key, p) {
    var Cesium = root.Cesium;
    var item = {
      lat: p.lat, lon: p.lon, name: titleOf(p),
      bcfId: p.id, bcfLayer: key, xlKey: key, xl: true,
      layer: "xl:" + key, kind: LAYERS[key].name
    };
    var col = Cesium.Color.fromCssColorString(p.color);
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      point: {
        pixelSize: 13, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      label: {
        text: p.n + ". " + p.short + " (" + p.date + ")",
        font: "600 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8.0e6),
        pixelOffset: new Cesium.Cartesian2(0, -18),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 7.5e6, 0.72)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: {
        text: String(p.n),
        font: "bold 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -12),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(8.0e6, 4.5e7)
      }
    });
  }

  function clearKey(key) {
    var list = entsByKey[key] || [];
    var v = viewer();
    list.forEach(function (e) { if (v) { try { v.entities.remove(e); } catch (_) {} } });
    delete entsByKey[key];
  }

  function flyOverview(key) {
    var v = viewer();
    if (!v || !root.Cesium || root.__gsaTimelineStepping || !LAYERS[key] || !LAYERS[key].fly) return;
    var f = LAYERS[key].fly;
    try {
      v.camera.cancelFlight();
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(f[0], f[1], f[2]),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 1.4
      });
    } catch (_) {}
  }

  function openPin(ref, noFly) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bcf-pin-minimized");
      syncChrome();
    }
    if (!noFly) {
      var v = viewer();
      if (v && root.Cesium) {
        v.camera.flyTo({
          destination: root.Cesium.Cartesian3.fromDegrees(p.lon, p.lat - 0.3, 1800000),
          orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
          duration: 0.9
        });
      }
    }
  }

  var clicksBound = false;
  function bindClicks() {
    if (clicksBound) return;
    clicksBound = true;
    document.addEventListener("click", function (ev) {
      var openBtn = ev.target && ev.target.closest ? ev.target.closest("[data-bcf-open-chart]") : null;
      if (openBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openChart();
        return;
      }
      var jumpBtn = ev.target && ev.target.closest ? ev.target.closest("[data-bcf-jump]") : null;
      if (jumpBtn) {
        ev.preventDefault();
        openPin(jumpBtn.getAttribute("data-bcf-jump"));
      }
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      bindClicks();
      observeCard();
      watchDock();
      activeKeys[key] = true;

      if (key === K_CHART) {
        s.count = PATRIARCHS.length;
        openChart("all");
        return { bcf: true, count: PATRIARCHS.length };
      }

      if (key === K_FLOOD) {
        clearKey(key);
        FLOOD_PINS.forEach(function (p) { drawPin(key, p); });
        s.count = FLOOD_PINS.length;
        flyOverview(key);
        syncLaunchPill();
        // Open Pin 1 cleanly beside docked Layers panel
        openPin(K_FLOOD + "|" + FLOOD_PINS[0].id, true);
        var v = viewer();
        if (v && v.scene.requestRender) v.scene.requestRender();
        return { bcf: true, count: FLOOD_PINS.length };
      }
      return { bcf: false };
    },
    remove: function (Lr, s, api) {
      var key = Lr.key;
      delete activeKeys[key];
      if (key === K_CHART) {
        closeChart(false);
        return;
      }
      if (key === K_FLOOD) {
        clearKey(key);
        closeOurCard();
        syncLaunchPill();
        if (api && api.removePins) { try { api.removePins(Lr); } catch (_) {} }
        var v = viewer();
        if (v && v.scene.requestRender) v.scene.requestRender();
      }
    },
    popupHtml: function (item) {
      var key = item.bcfLayer || item.xlKey;
      var p = pinIndex[key + "|" + item.bcfId];
      return p ? cardHtml(p) : "";
    }
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  document.addEventListener("DOMContentLoaded", function () { register(); observeCard(); bindClicks(); });

  root.GsaBibleCreationFlood = {
    layers: LAYERS,
    pins: FLOOD_PINS,
    patriarchs: PATRIARCHS,
    bridges: BRIDGES,
    jesusBirth: JESUS_BIRTH,
    openPin: openPin,
    openChart: openChart,
    closeChart: closeChart,
    entities: function (k) { return (entsByKey[k] || []).length; },
    credit: CREDIT
  };
})(window);
