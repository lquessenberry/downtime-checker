/* globalbiblehistory.app only (GS-252, Will Dec 24 2026): dated Biblical era categories and layers
 * covering the Old and New Testament map topics (Patriarchs, Exodus, Conquest, Tribes, Judges,
 * Ruth & Samuel, the United Kingdom, the Divided Kingdom & Exile, the Apostles, Paul, and the
 * Seven Churches). sites/build.py copies this into the globalbiblehistory build only and loads it
 * between extra-layers-registry.js and extra-layers.js, so globalstatus/ and every other site never
 * contain it. Every summary is written for this site. Everything is plain text: no links of any kind.
 *
 * Timeline-ready: every pin carries yearStart / yearEnd (integers; BC negative, AD positive, no
 * year 0) and a human-readable dateLabel, and each pin also lists its dated events the same way.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY;
  if (!REG || !REG.layers) return;

  var CATS = [
    { id: "bible-era-0", label: "c. 4000–2100 BC · Creation, Flood & Babel", sub: "Creation, Eden, early rivers, Noah's Flood, Babel and the Table of Nations" },
    { id: "bible-era-1", label: "2100–1500 BC · Patriarchs & Egypt", sub: "Abraham, Isaac, Jacob and Joseph, c. 2100–1500 BC" },
    { id: "bible-era-2", label: "1500–1050 BC · Exodus, Conquest & Judges", sub: "The Exodus, Joshua's conquest, the twelve tribes, the Judges, Ruth and Samuel" },
    { id: "bible-era-3", label: "1050–930 BC · United Kingdom", sub: "Kings Saul, David and Solomon" },
    { id: "bible-era-4", label: "930–586 BC · Divided Kingdom & Exile", sub: "Elijah and Elisha, the divided kingdom, Assyrian and Babylonian invasions" },
    { id: "bible-era-5", label: "586–5 BC · Return, Empires & Maccabees", sub: "Return from Exile (Ezra, Nehemiah & Esther), Biblical World Empires, Maccabees and Israel under Herod" },
    { id: "biblical-footsteps", label: "5 BC – AD 33 · Life of Jesus", sub: "Places from the life and ministry of Jesus, with historical dates and Scripture" },
    { id: "bible-era-6", label: "AD 30 – AD 100 · Early Church & Revelation", sub: "Peter and the apostles, Paul's missionary journeys, the seven churches of Revelation" }
  ];

  // ------------------------------------------------------------------ helpers
  function E(a, b, d, t, s) { return { yearStart: a, yearEnd: b, dateLabel: d, event: t, scripture: s }; }
  function P(name, lat, lon, region, ev) {
    var ys = Math.min.apply(null, ev.map(function (e) { return e.yearStart; }));
    var ye = Math.max.apply(null, ev.map(function (e) { return e.yearEnd; }));
    ev = ev.slice().sort(function (a, b) { return a.yearStart - b.yearStart || a.yearEnd - b.yearEnd; });
    var first = ev[0].dateLabel, last = ev[ev.length - 1].dateLabel;
    return { name: name, lat: lat, lon: lon, region: region, events: ev, yearStart: ys, yearEnd: ye,
      dateLabel: first === last ? first : first + " – " + last };
  }
  var LAYERS = [];
  function L(def) { LAYERS.push(def); return def; }

  // ================================================================== ERA 1
  L({
    key: "be-patriarchs", name: "Patriarchs (Abraham, Isaac, Jacob & Joseph)", group: "bible-era-1", color: "#e0a458",
    desc: "The journeys of Abraham, Isaac, Jacob and Joseph, from Ur and Haran to Canaan and Egypt. Route lines trace Abraham's journey, Jacob's travels and Joseph's road to Egypt. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of Genesis.",
    pins: [
      P("Ur of the Chaldeans", 30.9626, 46.1031, "Southern Mesopotamia (modern Iraq)", [
        E(-2091, -2091, "c. 2091 BC", "Abraham's family lives in Ur, a great city of the Chaldeans, before Terah leads them toward Canaan and they settle for a time in Haran.", "Genesis 11:28-31; Acts 7:2-4"),
        E(-2091, -2091, "c. 2091 BC", "Study note: Ur was a major city of ancient Sumer in southern Mesopotamia. God called Abram to leave his country and family and promised to make him a great nation, to bless him, and to bless all families of the earth through him. Abram went out by faith, ”not knowing whither he went“ (Hebrews 11:8).", "Genesis 12:1-4; Hebrews 11:8")]),
      P("Haran (Padan-Aram)", 36.8644, 39.0314, "Upper Mesopotamia (modern Turkey)", [
        E(-2091, -2091, "c. 2091 BC", "Terah's family settles in Haran on the way from Ur. After Terah dies, God calls Abram to leave for the land He will show him.", "Genesis 11:31-12:4"),
        E(-1929, -1909, "c. 1929–1909 BC", "Jacob flees here to his uncle Laban, works fourteen years for Leah and Rachel, and raises most of his twelve sons before returning to Canaan.", "Genesis 28:10; Genesis 29-31")]),
      P("Shechem", 32.2136, 35.2819, "Hill country of Canaan", [
        E(-2091, -2091, "c. 2091 BC", "Abram's first stop in Canaan. God promises the land to his offspring, and Abram builds an altar by the oak of Moreh.", "Genesis 12:6-7"),
        E(-1906, -1900, "c. 1906 BC", "Jacob buys a plot of land near Shechem and sets up an altar called El-Elohe-Israel.", "Genesis 33:18-20"),
        E(-1898, -1898, "c. 1898 BC", "Jacob sends Joseph from Hebron to find his brothers, who have moved their flocks to Shechem and then on to Dothan.", "Genesis 37:12-17")]),
      P("Bethel", 31.9300, 35.2400, "Hill country north of Jerusalem", [
        E(-2090, -2085, "c. 2090 BC", "Abram camps between Bethel and Ai and builds an altar, calling on the name of the LORD. He returns here after leaving Egypt.", "Genesis 12:8; Genesis 13:3-4"),
        E(-1929, -1929, "c. 1929 BC", "On his way to Haran, Jacob sleeps here and dreams of a stairway reaching heaven with angels going up and down. He names the place Bethel, \"house of God.\"", "Genesis 28:10-22"),
        E(-1905, -1905, "c. 1905 BC", "God tells Jacob to return to Bethel. Jacob builds an altar, and God renews the promise of the land and a great nation.", "Genesis 35:1-15")]),
      P("Hebron (Mamre)", 31.5242, 35.1107, "Hill country of Judah", [
        E(-2085, -2067, "c. 2085–2067 BC", "Abram settles by the oaks of Mamre at Hebron and builds an altar. Three visitors announce that Sarah will have a son.", "Genesis 13:18; Genesis 18:1-15"),
        E(-2029, -2029, "c. 2029 BC", "Abraham buys the cave of Machpelah near Mamre as a burial place for Sarah. Abraham, Isaac, Rebekah, Leah and Jacob are later buried there.", "Genesis 23; Genesis 49:29-31"),
        E(-1898, -1898, "c. 1898 BC", "Joseph sets out from the valley of Hebron to look for his brothers.", "Genesis 37:14"),
        E(-1876, -1876, "c. 1876 BC", "Jacob's family leaves Hebron for Egypt during the famine, and Jacob later asks to be buried with his fathers.", "Genesis 46:1-7; Genesis 47:29-30")]),
      P("Egypt (Nile Valley)", 30.0500, 31.2300, "Egypt", [
        E(-2088, -2088, "c. 2088 BC", "During a famine Abram and Sarai go down to Egypt, where Abram fears for his life because of Sarai's beauty.", "Genesis 12:10-20"),
        E(-1898, -1876, "c. 1898–1876 BC", "Joseph is sold into Egypt, rises from prison to become Pharaoh's governor, and brings his family there during the famine.", "Genesis 39-47")]),
      P("Dead Sea region (Sodom and Gomorrah)", 31.1500, 35.4500, "Southern end of the Dead Sea", [
        E(-2085, -2085, "c. 2085 BC", "Lot chooses the well-watered plain of the Jordan and settles near Sodom.", "Genesis 13:10-13"),
        E(-2067, -2067, "c. 2067 BC", "God destroys Sodom and Gomorrah for their wickedness. Lot and his daughters escape to Zoar, and Lot's wife looks back and becomes a pillar of salt.", "Genesis 19:1-29")]),
      P("Dan", 33.2486, 35.6525, "Northern Canaan, at the headwaters of the Jordan", [
        E(-2080, -2080, "c. 2080 BC", "When kings from the east carry Lot away, Abram pursues them as far as Dan, defeats them by night and rescues Lot and the captives.", "Genesis 14:13-16")]),
      P("Salem (Jerusalem)", 31.7780, 35.2354, "Jerusalem", [
        E(-2080, -2080, "c. 2080 BC", "After the rescue of Lot, Melchizedek, king of Salem and priest of God Most High, brings out bread and wine and blesses Abram.", "Genesis 14:17-20")]),
      P("Mount Moriah", 31.7780, 35.2354, "Jerusalem", [
        E(-2050, -2050, "c. 2050 BC", "God tests Abraham by asking him to offer Isaac on a mountain in the land of Moriah. An angel stops him, a ram is provided, and God renews His covenant.", "Genesis 22:1-18"),
        E(-2050, -2050, "c. 2050 BC", "Study note: Isaac was the son of promise, born to Abraham and Sarah in their old age. On Moriah God provided a ram in Isaac's place, and Abraham called the place ”Jehovah-jireh,“ the LORD will provide. God renewed His promise that through Abraham's offspring all nations would be blessed.", "Genesis 21:1-7; Genesis 22:1-18")]),
      P("Beersheba", 31.2449, 34.8408, "Negev", [
        E(-2060, -2000, "c. 2060–2000 BC", "Abraham makes a treaty with Abimelech at Beersheba and plants a tamarisk tree, calling on the name of the LORD.", "Genesis 21:22-33"),
        E(-2000, -1990, "c. 2000 BC", "Isaac settles at Beersheba, where the LORD appears to him and he builds an altar.", "Genesis 26:23-25"),
        E(-1930, -1930, "c. 1930 BC", "Jacob leaves Beersheba on his journey to Haran.", "Genesis 28:10"),
        E(-1876, -1876, "c. 1876 BC", "On the way to Egypt, God speaks to Jacob in visions at Beersheba and promises to go with him.", "Genesis 46:1-4")]),
      P("Gerar", 31.3800, 34.6100, "Western Negev", [
        E(-2000, -2000, "c. 2000 BC", "During a famine Isaac lives in Gerar among the Philistines. He prospers, reopens his father's wells, and makes peace with Abimelech.", "Genesis 26:1-31"),
        E(-2000, -2000, "c. 2000 BC", "Study note: Isaac, Abraham's son, inherited God's covenant promise. When the Philistines envied him and stopped up his wells, Isaac kept moving and digging new wells rather than fighting, and in the end Abimelech made peace with him, saying, ”we saw certainly that the LORD was with thee.“", "Genesis 26:1-31")]),
      P("Jabbok River (Peniel)", 32.1900, 35.6900, "East of the Jordan, Gilead", [
        E(-1906, -1906, "c. 1906 BC", "Returning from Haran, Jacob wrestles through the night with a man at the Jabbok crossing. He is renamed Israel and calls the place Peniel.", "Genesis 32:22-32"),
        E(-1906, -1906, "c. 1906 BC", "Study note: Jacob, Isaac's younger son, had deceived his father to receive the blessing and fled to Haran for twenty years. At the Jabbok, on his way home to meet Esau, he wrestled until daybreak and was given the new name Israel, ”for as a prince hast thou power with God and with men.“ His twelve sons became the twelve tribes of Israel.", "Genesis 32:24-30; Genesis 35:22-26")]),
      P("Dothan", 32.4122, 35.2408, "Northern hill country, near the Jezreel Valley", [
        E(-1898, -1898, "c. 1898 BC", "Joseph's brothers throw him into a cistern near Dothan and sell him to traders, who take him to Egypt.", "Genesis 37:17-28"),
        E(-1898, -1898, "c. 1898 BC", "Study note: Joseph, Jacob's beloved son, was hated by his brothers because of his dreams and his father's favor. Sold into Egypt, he served in Potiphar's house and in prison, then interpreted Pharaoh's dreams and became governor of Egypt. Years later he told his brothers, ”ye thought evil against me; but God meant it unto good.“", "Genesis 37; Genesis 39-41; Genesis 50:20")]),
      P("Goshen", 30.8000, 31.8300, "Eastern Nile Delta, Egypt", [
        E(-1876, -1876, "c. 1876 BC", "Joseph settles his father and brothers in Goshen, the best part of the land, where they prosper and multiply.", "Genesis 46:28-34; Genesis 47:1-6, 27"),
        E(-1876, -1876, "c. 1876 BC", "Study note: Goshen, in the eastern Nile Delta, was good pasture land where Jacob's family settled and grew into a great people. Generations later a new king who did not know Joseph made them slaves there, setting the stage for the Exodus.", "Genesis 47:27; Exodus 1:7-14")])
    ],
    routes: [
      { name: "Abraham's journey", color: "#ffb347", stops: ["Ur of the Chaldeans", "Haran (Padan-Aram)", "Shechem", "Bethel", "Hebron (Mamre)", "Egypt (Nile Valley)", "Bethel", "Hebron (Mamre)", "Dan", "Salem (Jerusalem)", "Hebron (Mamre)", "Dead Sea region (Sodom and Gomorrah)", "Gerar", "Beersheba", "Mount Moriah", "Hebron (Mamre)"] },
      { name: "Isaac's moves", color: "#ffe08a", stops: ["Beersheba", "Gerar", "Beersheba"] },
      { name: "Jacob's travels", color: "#7fd1ff", stops: ["Beersheba", "Bethel", "Haran (Padan-Aram)", "Jabbok River (Peniel)", "Shechem", "Bethel", "Hebron (Mamre)", "Beersheba", "Goshen"] },
      { name: "Joseph's route to Egypt", color: "#c79bff", stops: ["Hebron (Mamre)", "Shechem", "Dothan", "Egypt (Nile Valley)", "Goshen"] }
    ]
  });

  // ================================================================== ERA 2
  L({
    key: "be-exodus", name: "Exodus Route: Traditional Sites", group: "bible-era-2", color: "#d8b27a",
    desc: "Sites traditionally linked to the Exodus, from the store cities of Egypt and the sea crossing to Mount Sinai, Kadesh-barnea, Mount Nebo and the entry into Canaan. A route line follows the traditional order of the journey. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional early chronology of the Exodus. Site identifications follow long-standing tradition.",
    pins: [
      P("Pi-Ramesses (Raamses)", 30.8031, 31.8378, "Nile Delta, Egypt", [
        E(-1446, -1446, "c. 1446 BC", "The Israelites, forced to labor on Pharaoh's store cities Raamses and Pithom, set out from Rameses at the start of the Exodus.", "Exodus 1:11; Exodus 12:37"),
        E(-1446, -1446, "c. 1446 BC", "Study note: When Pharaoh refused to let Israel go, God sent ten plagues on Egypt, but He set apart the land of Goshen, where Israel lived, so that the plagues did not strike there. On the night of the tenth plague, the death of the firstborn, Israelite families put lamb's blood on their doorposts and ate the Passover meal in haste. The Passover became a lasting memorial of God's deliverance.", "Exodus 8:22-23; Exodus 9:26; Exodus 12:1-28")]),
      P("Pithom / Succoth", 30.5519, 32.0986, "Eastern Nile Delta, Egypt", [
        E(-1446, -1446, "c. 1446 BC", "Succoth is the first camp after leaving Rameses. Pithom is one of the store cities the Israelites built for Pharaoh.", "Exodus 1:11; Exodus 12:37")]),
      P("Red Sea Crossing", 28.7500, 33.0000, "Gulf of Suez region", [
        E(-1446, -1446, "c. 1446 BC", "With Pharaoh's army behind them, the Israelites cross the sea on dry ground. The waters return and sweep away the pursuing Egyptians, and Miriam leads the people in song.", "Exodus 14-15"),
        E(-1446, -1446, "c. 1446 BC", "Study note: Trapped between Pharaoh's chariots and the sea, the people were told by Moses, ”Fear ye not, stand still, and see the salvation of the LORD.“ The LORD drove the sea back with a strong east wind, Israel crossed on dry ground, and the waters returned over the pursuing army. This site follows the traditional route; other proposed crossing locations are shown in the Proposed Exodus Routes layer.", "Exodus 14:13-31")]),
      P("Marah (Springs of Moses)", 29.8769, 32.6583, "Western Sinai", [
        E(-1446, -1446, "c. 1446 BC", "After three days without water the people find bitter water at Marah. God shows Moses a piece of wood that makes the water sweet.", "Exodus 15:22-25")]),
      P("Elim", 29.2000, 32.9500, "Western Sinai", [
        E(-1446, -1446, "c. 1446 BC", "The Israelites camp at Elim, an oasis with twelve springs and seventy palm trees.", "Exodus 15:27")]),
      P("Wilderness of Sin", 28.9000, 33.4000, "Southwestern Sinai", [
        E(-1446, -1446, "c. 1446 BC", "The people grumble about food, and God sends quail in the evening and manna in the morning.", "Exodus 16")]),
      P("Rephidim", 28.7100, 33.6500, "Southwestern Sinai", [
        E(-1446, -1446, "c. 1446 BC", "Moses strikes the rock and water flows out. Joshua fights the Amalekites while Aaron and Hur hold up Moses's hands.", "Exodus 17")]),
      P("Mount Sinai (Jabal Musa)", 28.5394, 33.9754, "Southern Sinai", [
        E(-1446, -1445, "c. 1446–1445 BC", "God meets Israel at Mount Sinai, gives the Ten Commandments and makes His covenant with the people. The golden calf rebellion and the building of the tabernacle also happen here.", "Exodus 19-20; Exodus 24; Exodus 32; Exodus 40"),
        E(-1446, -1445, "c. 1446–1445 BC", "Study note: About three months after leaving Egypt, Israel camped at Mount Sinai, where God came down in thunder, lightning and smoke. There God gave the Ten Commandments and the covenant, calling Israel ”a kingdom of priests, and an holy nation,“ and gave Moses the pattern for the tabernacle, where He would dwell among His people. Israel stayed at Sinai about a year.", "Exodus 19:4-6; Exodus 20:1-17; Exodus 25:8-9; Numbers 10:11-12")]),
      P("Kadesh-barnea", 30.6425, 34.4136, "Northern Sinai / Negev border", [
        E(-1445, -1407, "c. 1445–1407 BC", "From Kadesh the twelve spies are sent into Canaan. After the people refuse to enter the land, Israel spends most of its forty wilderness years in this region.", "Numbers 13; Numbers 14:25-35; Deuteronomy 1:46")]),
      P("Mount Hor", 30.3169, 35.4069, "Near Petra, Jordan", [
        E(-1407, -1407, "c. 1407 BC", "Aaron dies on Mount Hor and his son Eleazar succeeds him as high priest.", "Numbers 20:22-29")]),
      P("Plains of Moab", 31.7700, 35.7300, "East of the Jordan, opposite Jericho", [
        E(-1406, -1406, "c. 1406 BC", "Israel camps on the plains of Moab across from Jericho while Moses gives his final speeches, later written as Deuteronomy.", "Numbers 22:1; Deuteronomy 1:1-5")]),
      P("Mount Nebo", 31.7667, 35.7250, "Jordan, east of the Dead Sea", [
        E(-1406, -1406, "c. 1406 BC", "God shows Moses the Promised Land from Mount Nebo. Moses dies there and is buried in Moab.", "Deuteronomy 34")]),
      P("Jordan River Crossing", 31.8372, 35.5503, "Jordan Valley near Jericho", [
        E(-1406, -1406, "c. 1406 BC", "Under Joshua the priests carrying the ark step into the Jordan, the river stops flowing, and Israel crosses into Canaan on dry ground.", "Joshua 3-4")])
    ],
    routes: [
      { name: "Traditional Exodus route", color: "#f0c987", stops: ["Pi-Ramesses (Raamses)", "Pithom / Succoth", "Red Sea Crossing", "Marah (Springs of Moses)", "Elim", "Wilderness of Sin", "Rephidim", "Mount Sinai (Jabal Musa)", "Kadesh-barnea", "Mount Hor", "Plains of Moab", "Mount Nebo", "Jordan River Crossing"] }
    ]
  });

  L({
    key: "be-joshua", name: "Joshua's Campaigns & 12 Spies", group: "bible-era-2", color: "#9fd48a",
    desc: "The twelve spies sent from Kadesh-barnea, the crossing of the Jordan, and Joshua's central, southern and northern campaigns in Canaan, each with its own route line. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional early chronology of the conquest.",
    pins: [
      P("Kadesh-barnea", 30.6425, 34.4136, "Northern Sinai / Negev border", [
        E(-1445, -1445, "c. 1445 BC", "Moses sends twelve spies, one from each tribe, to explore Canaan. They return after forty days with a large cluster of grapes, but ten of them spread a fearful report.", "Numbers 13")]),
      P("Hebron (Valley of Eshcol)", 31.5242, 35.1107, "Hill country of Judah", [
        E(-1445, -1445, "c. 1445 BC", "The spies reach Hebron, where the descendants of Anak live, and cut a branch with a single cluster of grapes in the valley of Eshcol.", "Numbers 13:22-24"),
        E(-1400, -1399, "c. 1400 BC", "Joshua takes Hebron in the southern campaign. Caleb later drives out the Anakites and receives Hebron as his inheritance.", "Joshua 10:36-37; Joshua 14:6-15")]),
      P("Rehob (toward Lebo-hamath)", 33.1800, 35.5800, "Northern Canaan", [
        E(-1445, -1445, "c. 1445 BC", "The spies explore the land from the wilderness of Zin in the south as far as Rehob, near Lebo-hamath, in the north.", "Numbers 13:21")]),
      P("Shittim", 31.8700, 35.6500, "Plains of Moab, east of the Jordan", [
        E(-1406, -1406, "c. 1406 BC", "Israel camps at Shittim. Joshua sends two spies to Jericho, where Rahab hides them on her roof.", "Joshua 2:1; Joshua 3:1")]),
      P("Gilgal (Jordan crossing)", 31.8500, 35.5100, "Jordan Valley, east of Jericho", [
        E(-1406, -1406, "c. 1406 BC", "After crossing the Jordan, Israel camps at Gilgal, sets up twelve memorial stones, keeps the Passover, and the manna stops.", "Joshua 4:19-5:12")]),
      P("Jericho", 31.8711, 35.4442, "Jordan Valley", [
        E(-1406, -1406, "c. 1406 BC", "Israel marches around Jericho for seven days. On the seventh day the walls fall and the city is taken. Rahab and her family are spared.", "Joshua 6")]),
      P("Ai", 31.9169, 35.2611, "Hill country north of Jerusalem", [
        E(-1406, -1405, "c. 1406 BC", "Israel is first defeated at Ai because of Achan's sin. After Achan is judged, Joshua takes the city by ambush.", "Joshua 7-8")]),
      P("Mount Ebal", 32.2336, 35.2731, "Near Shechem", [
        E(-1405, -1405, "c. 1405 BC", "Joshua builds an altar on Mount Ebal and reads the law to all Israel, with blessings and curses proclaimed from Mount Gerizim and Mount Ebal.", "Joshua 8:30-35")]),
      P("Gibeon", 31.8478, 35.1836, "Hill country north-west of Jerusalem", [
        E(-1405, -1405, "c. 1405 BC", "The Gibeonites trick Israel into a peace treaty. When five Amorite kings attack Gibeon, Joshua marches all night and defeats them, and the sun stands still.", "Joshua 9; Joshua 10:1-14")]),
      P("Beth-horon", 31.8769, 35.1175, "Ridge west of Gibeon", [
        E(-1405, -1405, "c. 1405 BC", "The LORD throws the Amorite armies into confusion, and hailstones strike them as they flee down the descent of Beth-horon.", "Joshua 10:10-11")]),
      P("Makkedah", 31.6200, 34.9200, "Shephelah (lowlands) of Judah", [
        E(-1405, -1405, "c. 1405 BC", "The five Amorite kings hide in a cave at Makkedah and are captured and executed. Joshua then takes the city.", "Joshua 10:16-28")]),
      P("Lachish", 31.5653, 34.8494, "Shephelah of Judah", [
        E(-1405, -1405, "c. 1405 BC", "Joshua captures Lachish on the second day of the southern campaign and defeats the king of Gezer who came to help it.", "Joshua 10:31-33")]),
      P("Debir", 31.4200, 34.9700, "Southern hill country", [
        E(-1400, -1400, "c. 1400 BC", "Debir is taken near the end of the southern campaign. Othniel captures it and receives Caleb's daughter Aksah as his wife.", "Joshua 10:38-39; Joshua 15:15-17")]),
      P("Waters of Merom", 33.0500, 35.5700, "Upper Galilee, near Hazor", [
        E(-1400, -1399, "c. 1400 BC", "Joshua surprises a northern coalition led by Jabin of Hazor at the waters of Merom and routs them.", "Joshua 11:1-9")]),
      P("Hazor", 33.0172, 35.5683, "Upper Galilee", [
        E(-1400, -1399, "c. 1400 BC", "Joshua captures Hazor, the head of the northern kingdoms, and burns it. This ends the main campaigns, and the land has rest from war.", "Joshua 11:10-23")])
    ],
    routes: [
      { name: "Twelve spies", color: "#ffd166", stops: ["Kadesh-barnea", "Hebron (Valley of Eshcol)", "Rehob (toward Lebo-hamath)", "Hebron (Valley of Eshcol)", "Kadesh-barnea"] },
      { name: "Central campaign", color: "#7fd1ff", stops: ["Shittim", "Gilgal (Jordan crossing)", "Jericho", "Ai", "Mount Ebal", "Gilgal (Jordan crossing)"] },
      { name: "Southern campaign", color: "#ff9f6b", stops: ["Gilgal (Jordan crossing)", "Gibeon", "Beth-horon", "Makkedah", "Lachish", "Hebron (Valley of Eshcol)", "Debir", "Gilgal (Jordan crossing)"] },
      { name: "Northern campaign", color: "#c79bff", stops: ["Gilgal (Jordan crossing)", "Waters of Merom", "Hazor", "Gilgal (Jordan crossing)"] }
    ]
  });

  L({
    key: "be-tribes", name: "Twelve Tribes & Cities of Refuge", group: "bible-era-2", color: "#f2a7c3",
    desc: "The territories allotted to the twelve tribes of Israel, shown at a central town of each tribe, together with the six Cities of Refuge where a person who killed someone by accident could be safe until a fair trial. Each pin card gives the approximate date, a short description, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of Joshua. Tribal pins mark a central place in each territory, not its borders.",
    pins: [
      P("Judah", 31.5242, 35.1107, "Southern hill country (shown at Hebron)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Judah receives the large southern territory, including Hebron, Bethlehem and the Negev. Jerusalem lay on its northern edge.", "Joshua 15")]),
      P("Simeon", 31.2449, 34.8408, "Negev, within Judah (shown at Beersheba)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Simeon's towns, including Beersheba, lie inside Judah's territory, as Jacob's blessing had foretold.", "Joshua 19:1-9; Genesis 49:7")]),
      P("Benjamin", 31.9300, 35.2400, "Between Judah and Ephraim (shown at Bethel)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Benjamin's small territory lies between Judah and Joseph, with Jericho, Bethel, Gibeon and Jerusalem among its towns.", "Joshua 18:11-28")]),
      P("Dan", 31.7700, 34.9800, "West of Benjamin (shown at Zorah)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Dan is first given land west of Benjamin near Zorah and Eshtaol. Later part of the tribe moves north and captures Leshem, renaming it Dan.", "Joshua 19:40-48; Judges 18")]),
      P("Ephraim", 32.0556, 35.2894, "Central hill country (shown at Shiloh)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Ephraim, one of Joseph's two tribes, receives the central hills. The tabernacle stands at Shiloh in Ephraim.", "Joshua 16; Joshua 18:1")]),
      P("Manasseh (west)", 32.2136, 35.2819, "North of Ephraim (shown at Shechem)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Half of Manasseh settles west of the Jordan between Ephraim and the Jezreel Valley.", "Joshua 17:1-13")]),
      P("Manasseh (east)", 32.7500, 35.8500, "Bashan, east of the Jordan", [
        E(-1406, -1390, "c. 1406–1390 BC", "The other half of Manasseh, with Reuben and Gad, receives land east of the Jordan in Gilead and Bashan.", "Numbers 32:33; Joshua 13:29-31")]),
      P("Issachar", 32.5556, 35.3306, "Jezreel Valley (shown at Jezreel)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Issachar receives land around the Jezreel Valley, including Jezreel, Shunem and Mount Tabor.", "Joshua 19:17-23")]),
      P("Zebulun", 32.7500, 35.3300, "Lower Galilee", [
        E(-1400, -1390, "c. 1400–1390 BC", "Zebulun's territory lies in the hills of lower Galilee between Issachar and Asher.", "Joshua 19:10-16")]),
      P("Asher", 32.9200, 35.0800, "Coastal plain and western Galilee", [
        E(-1400, -1390, "c. 1400–1390 BC", "Asher receives the coastal strip of western Galilee reaching north toward Sidon.", "Joshua 19:24-31")]),
      P("Naphtali", 33.0100, 35.5000, "Upper Galilee (shown at Hazor)", [
        E(-1400, -1390, "c. 1400–1390 BC", "Naphtali receives the hills of upper Galilee west of the Jordan's headwaters and the Sea of Galilee.", "Joshua 19:32-39")]),
      P("Reuben", 31.7700, 35.8000, "East of the Dead Sea (shown at Heshbon)", [
        E(-1406, -1406, "c. 1406 BC", "Reuben settles east of the Jordan on the plateau north of the Arnon River, with Heshbon among its cities.", "Numbers 32; Joshua 13:15-23")]),
      P("Gad", 32.1000, 35.7300, "Gilead, east of the Jordan", [
        E(-1406, -1406, "c. 1406 BC", "Gad receives the middle of Gilead east of the Jordan, including Ramoth-gilead and Mahanaim.", "Numbers 32; Joshua 13:24-28")]),
      P("Kedesh (City of Refuge)", 33.1117, 35.5306, "Naphtali, Galilee", [
        E(-1400, -1390, "c. 1400–1390 BC", "Kedesh in Galilee is one of the six Cities of Refuge and a Levitical city.", "Joshua 20:7; Joshua 21:32")]),
      P("Shechem (City of Refuge)", 32.2136, 35.2819, "Ephraim, central hill country", [
        E(-1400, -1390, "c. 1400–1390 BC", "Shechem in the hill country of Ephraim is one of the six Cities of Refuge.", "Joshua 20:7")]),
      P("Hebron (City of Refuge)", 31.5242, 35.1107, "Judah, southern hill country", [
        E(-1400, -1390, "c. 1400–1390 BC", "Hebron, also called Kiriath-arba, in the hill country of Judah is one of the six Cities of Refuge.", "Joshua 20:7")]),
      P("Bezer (City of Refuge)", 31.6000, 35.8900, "Reuben, east of the Jordan", [
        E(-1400, -1390, "c. 1400–1390 BC", "Bezer, on the plateau in the territory of Reuben, is the City of Refuge east of the Jordan for the south.", "Deuteronomy 4:43; Joshua 20:8")]),
      P("Ramoth-gilead (City of Refuge)", 32.5000, 36.0100, "Gad, Gilead", [
        E(-1400, -1390, "c. 1400–1390 BC", "Ramoth in Gilead, in the territory of Gad, is the City of Refuge east of the Jordan for the central region.", "Deuteronomy 4:43; Joshua 20:8")]),
      P("Golan (City of Refuge)", 32.9500, 35.9300, "Manasseh, Bashan", [
        E(-1400, -1390, "c. 1400–1390 BC", "Golan in Bashan, in the territory of Manasseh, is the City of Refuge east of the Jordan for the north.", "Deuteronomy 4:43; Joshua 20:8")])
    ],
    routes: []
  });

  L({
    key: "be-judges", name: "Judges (Gideon, Deborah, Ehud, Jephthah, Samson)", group: "bible-era-2", color: "#ff8c69",
    desc: "Key places from the time of the Judges: Ehud and the Moabites, Deborah and Barak at Mount Tabor, Gideon's defeat of the Midianites, Jephthah and the Ammonites, Samson and the Philistines, and the destruction of Gibeah. Route lines follow Gideon's pursuit and Samson's moves. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate. The period of the Judges is traditionally placed between about 1375 and 1050 BC.",
    pins: [
      P("Jericho (City of Palms)", 31.8711, 35.4442, "Jordan Valley", [
        E(-1350, -1332, "c. 1350–1332 BC", "Eglon, king of Moab, captures the City of Palms and oppresses Israel for eighteen years. Ehud kills Eglon in his palace and leads Israel to defeat the Moabites at the Jordan fords.", "Judges 3:12-30")]),
      P("Moab", 31.4800, 35.7800, "East of the Dead Sea", [
        E(-1350, -1332, "c. 1350–1332 BC", "The Moabites, with the Ammonites and Amalekites, rule over Israel for eighteen years until Ehud delivers the nation.", "Judges 3:12-30")]),
      P("Mount Tabor", 32.6869, 35.3906, "Lower Galilee", [
        E(-1230, -1190, "c. 1230–1190 BC", "The prophetess Deborah summons Barak, who gathers ten thousand men on Mount Tabor to face Sisera, commander of the Canaanite army.", "Judges 4:4-14")]),
      P("Kishon River", 32.6600, 35.1500, "Jezreel Valley", [
        E(-1230, -1190, "c. 1230–1190 BC", "The LORD throws Sisera's iron chariots into confusion by the Kishon River, which sweeps them away. Deborah and Barak sing a victory song.", "Judges 4:15; Judges 5:21")]),
      P("Harosheth-hagoyim", 32.6400, 35.1000, "Western Jezreel Valley", [
        E(-1230, -1190, "c. 1230–1190 BC", "Sisera's base. Barak chases the fleeing army back to Harosheth, and Sisera is killed by Jael.", "Judges 4:13-22")]),
      P("Ophrah", 32.5000, 35.3000, "Manasseh (location uncertain)", [
        E(-1169, -1169, "c. 1169 BC", "The angel of the LORD calls Gideon while he threshes wheat in a winepress to hide it from the Midianites. That night Gideon tears down his father's altar to Baal.", "Judges 6:11-32")]),
      P("Spring of Harod", 32.5500, 35.3550, "Foot of Mount Gilboa", [
        E(-1169, -1169, "c. 1169 BC", "Gideon camps by the spring of Harod. God reduces his army to three hundred men who lap water with their hands.", "Judges 7:1-8")]),
      P("Hill of Moreh (Midianite camp)", 32.6200, 35.3500, "Jezreel Valley", [
        E(-1169, -1169, "c. 1169 BC", "The Midianites camp in the valley by the hill of Moreh. Gideon's men surround the camp at night with trumpets, jars and torches, and the enemy flees in panic.", "Judges 7:1, 16-22")]),
      P("Beth-shittah", 32.5400, 35.5100, "Jordan Valley", [
        E(-1169, -1169, "c. 1169 BC", "The Midianite army flees toward Beth-shittah and the Jordan as Israel pursues them.", "Judges 7:22-25")]),
      P("Succoth (east of the Jordan)", 32.1200, 35.6200, "Jordan Valley, east bank", [
        E(-1169, -1169, "c. 1169 BC", "Exhausted from the pursuit, Gideon asks Succoth for bread for his men and is refused. He later punishes the town's leaders.", "Judges 8:4-8, 14-16")]),
      P("Karkor", 31.9000, 36.0000, "Eastern desert (location uncertain)", [
        E(-1169, -1169, "c. 1169 BC", "Gideon catches the remaining Midianite army off guard at Karkor and captures the two kings Zebah and Zalmunna.", "Judges 8:10-12")]),
      P("Mizpah of Gilead", 32.2000, 35.8800, "Gilead, east of the Jordan", [
        E(-1100, -1094, "c. 1100–1094 BC", "Jephthah, called back from exile to lead Gilead, makes his vow at Mizpah and defeats the Ammonites.", "Judges 11:11, 29-33")]),
      P("Aroer", 31.4700, 35.8200, "Arnon River, east of the Dead Sea", [
        E(-1094, -1094, "c. 1094 BC", "Jephthah strikes the Ammonites from Aroer as far as Minnith, capturing twenty towns.", "Judges 11:33")]),
      P("Rabbah (Ammon)", 31.9500, 35.9300, "Capital of Ammon (modern Amman)", [
        E(-1100, -1094, "c. 1100–1094 BC", "The Ammonites, who claimed Israel's land east of the Jordan, are defeated by Jephthah.", "Judges 11:4-33")]),
      P("Zorah", 31.7700, 34.9800, "Border of Judah and Dan", [
        E(-1100, -1080, "c. 1100 BC", "Samson is born at Zorah to Manoah and his wife, and the Spirit of the LORD begins to stir him between Zorah and Eshtaol.", "Judges 13:2-25"),
        E(-1075, -1075, "c. 1075 BC", "Samson is buried between Zorah and Eshtaol in the tomb of his father Manoah.", "Judges 16:31")]),
      P("Timnah", 31.7400, 34.9100, "Shephelah", [
        E(-1090, -1090, "c. 1090 BC", "On the way to Timnah a lion attacks Samson, who kills it. Later he marries a Philistine woman there and poses his riddle about the lion and the honey.", "Judges 14")]),
      P("Ashkelon", 31.6688, 34.5742, "Philistine coast", [
        E(-1090, -1090, "c. 1090 BC", "Samson goes down to Ashkelon, strikes down thirty men, and uses their clothes to pay his riddle debt.", "Judges 14:19")]),
      P("Lehi", 31.7000, 34.9500, "Shephelah (location uncertain)", [
        E(-1085, -1085, "c. 1085 BC", "Handed over to the Philistines, Samson breaks his ropes and defeats a thousand men with the jawbone of a donkey. God then gives him water from a hollow at Lehi.", "Judges 15:9-19")]),
      P("Gaza", 31.5017, 34.4668, "Philistine coast", [
        E(-1080, -1080, "c. 1080 BC", "Surrounded in Gaza, Samson tears out the city gates at midnight and carries them to the hill facing Hebron.", "Judges 16:1-3"),
        E(-1075, -1075, "c. 1075 BC", "Blinded and imprisoned in Gaza, Samson pushes down the pillars of the temple of Dagon during a Philistine festival, killing more Philistines than in his whole life.", "Judges 16:21-30")]),
      P("Sorek Valley", 31.7700, 34.9300, "Shephelah", [
        E(-1075, -1075, "c. 1075 BC", "Samson falls in love with Delilah in the Sorek Valley. She learns the secret of his strength, and the Philistines capture him.", "Judges 16:4-21")]),
      P("Gibeah", 31.8230, 35.2310, "Benjamin, north of Jerusalem", [
        E(-1380, -1370, "c. 1380–1370 BC", "A horrific crime at Gibeah leads the other tribes to war against Benjamin. Gibeah is destroyed, and Benjamin is nearly wiped out.", "Judges 19-20")])
    ],
    routes: [
      { name: "Gideon's pursuit of the Midianites", color: "#ffd166", stops: ["Spring of Harod", "Hill of Moreh (Midianite camp)", "Beth-shittah", "Succoth (east of the Jordan)", "Karkor"] },
      { name: "Samson's moves", color: "#c79bff", stops: ["Zorah", "Timnah", "Ashkelon", "Lehi", "Sorek Valley", "Gaza", "Zorah"] }
    ]
  });

  L({
    key: "be-ruth-samuel", name: "Ruth & Samuel", group: "bible-era-2", color: "#8fd3c7",
    desc: "Ruth's journey from Moab to Bethlehem, the life of Samuel, the Philistine threat, and the capture and return of the Ark of the Covenant. Route lines follow Ruth's journey and the Ark's travels. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of Ruth and 1 Samuel.",
    pins: [
      P("Moab", 31.4800, 35.7800, "East of the Dead Sea", [
        E(-1150, -1140, "c. 1150–1140 BC", "During a famine, Elimelech of Bethlehem moves to Moab with his wife Naomi and their two sons. The sons marry Moabite women, Ruth and Orpah, and all three men die. Ruth chooses to return with Naomi.", "Ruth 1:1-18")]),
      P("Bethlehem", 31.7050, 35.2024, "Judah", [
        E(-1140, -1130, "c. 1140–1130 BC", "Ruth and Naomi arrive in Bethlehem at the start of the barley harvest. Ruth gleans in the field of Boaz, who marries her. Their son Obed becomes the grandfather of King David.", "Ruth 1:19-22; Ruth 2-4; Matthew 1:5-6")]),
      P("Ramah (Ramathaim)", 31.9000, 35.2000, "Hill country of Ephraim", [
        E(-1105, -1050, "c. 1105–1050 BC", "Samuel is born to Hannah and Elkanah of Ramah. As judge he goes on a yearly circuit, and he lives and is buried at Ramah.", "1 Samuel 1:1, 19; 1 Samuel 7:16-17; 1 Samuel 25:1"),
        E(-1050, -1050, "c. 1050 BC", "The elders of Israel come to Samuel at Ramah and ask for a king.", "1 Samuel 8:4-5")]),
      P("Shiloh", 32.0556, 35.2894, "Hill country of Ephraim", [
        E(-1100, -1075, "c. 1100–1075 BC", "Hannah brings the young Samuel to serve the LORD at Shiloh under the priest Eli. God calls Samuel by night, and Samuel grows up as a prophet.", "1 Samuel 1:24-28; 1 Samuel 3")]),
      P("Ebenezer", 32.0600, 34.9500, "Near Aphek, coastal plain", [
        E(-1075, -1075, "c. 1075 BC", "The Philistines defeat Israel near Ebenezer and capture the Ark of the Covenant. Eli's sons Hophni and Phinehas die.", "1 Samuel 4:1-11"),
        E(-1055, -1055, "c. 1055 BC", "After twenty years, Samuel calls Israel to repent at Mizpah. The LORD thunders against the Philistines, and Samuel sets up a stone called Ebenezer.", "1 Samuel 7:5-12")]),
      P("Ashdod", 31.8000, 34.6500, "Philistine coast", [
        E(-1075, -1075, "c. 1075 BC", "The Philistines put the Ark in the temple of Dagon at Ashdod. The statue of Dagon falls before the Ark, and the city is struck with tumors.", "1 Samuel 5:1-7")]),
      P("Gath", 31.6997, 34.8469, "Philistine Shephelah", [
        E(-1075, -1074, "c. 1075 BC", "The Ark is moved to Gath, and panic and tumors spread through the city.", "1 Samuel 5:8-9")]),
      P("Ekron", 31.7780, 34.8510, "Philistine Shephelah", [
        E(-1074, -1074, "c. 1074 BC", "When the Ark reaches Ekron, the people beg for it to be sent back to Israel.", "1 Samuel 5:10-12")]),
      P("Beth-shemesh", 31.7514, 34.9750, "Sorek Valley", [
        E(-1074, -1074, "c. 1074 BC", "After seven months the Philistines return the Ark on a cart pulled by two cows, which go straight to Beth-shemesh.", "1 Samuel 6:1-16")]),
      P("Kiriath-jearim", 31.8089, 35.1000, "Hill country west of Jerusalem", [
        E(-1074, -1050, "c. 1074 BC", "The Ark is taken to Kiriath-jearim and stays in the house of Abinadab for about twenty years.", "1 Samuel 6:21-7:2")]),
      P("Mizpah", 31.8850, 35.2150, "Benjamin, north of Jerusalem", [
        E(-1055, -1055, "c. 1055 BC", "Samuel gathers Israel at Mizpah to repent and pray, and Israel defeats the Philistines.", "1 Samuel 7:5-11"),
        E(-1050, -1050, "c. 1050 BC", "Samuel gathers the tribes at Mizpah, and Saul is chosen by lot and presented as king.", "1 Samuel 10:17-24")]),
      P("Gilgal", 31.8500, 35.5100, "Jordan Valley", [
        E(-1050, -1045, "c. 1050 BC", "Samuel and the people go to Gilgal to confirm Saul as king and offer peace offerings.", "1 Samuel 11:14-15")])
    ],
    routes: [
      { name: "Ruth's journey from Moab to Bethlehem", color: "#ffd166", stops: ["Moab", "Bethlehem"] },
      { name: "Samuel's circuit", color: "#7fd1ff", stops: ["Bethel-circuit", "Gilgal", "Mizpah", "Ramah (Ramathaim)"], via: { "Bethel-circuit": [31.9300, 35.2400] } },
      { name: "Capture and return of the Ark", color: "#ff9f6b", stops: ["Shiloh", "Ebenezer", "Ashdod", "Gath", "Ekron", "Beth-shemesh", "Kiriath-jearim"] }
    ]
  });

  // ================================================================== ERA 3
  L({
    key: "be-kings", name: "Kings Saul, David & Solomon", group: "bible-era-3", color: "#f2c14e",
    desc: "Saul's campaigns and death at Mount Gilboa, David's years on the run and his reign from Hebron and Jerusalem, the moving of the Ark, and Solomon's fortified cities and kingdom. Route lines follow Saul's campaigns, David during Saul's reign, and the Ark's journey to Jerusalem. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of 1-2 Samuel and 1 Kings.",
    pins: [
      P("Gibeah of Saul", 31.8230, 35.2310, "Benjamin, north of Jerusalem", [
        E(-1050, -1010, "c. 1050–1010 BC", "Gibeah is Saul's hometown and the seat of his kingdom.", "1 Samuel 10:26; 1 Samuel 15:34")]),
      P("Jabesh-gilead", 32.3960, 35.6560, "East of the Jordan", [
        E(-1050, -1050, "c. 1050 BC", "Saul rescues Jabesh-gilead from Nahash the Ammonite, and the people confirm him as king at Gilgal.", "1 Samuel 11"),
        E(-1010, -1010, "c. 1010 BC", "Men of Jabesh-gilead recover the bodies of Saul and his sons from Beth-shan and bury them.", "1 Samuel 31:11-13")]),
      P("Michmash", 31.8728, 35.2772, "Benjamin", [
        E(-1045, -1040, "c. 1045–1040 BC", "Jonathan and his armor-bearer climb up to the Philistine garrison at Michmash. The LORD causes panic, and Israel wins a great victory.", "1 Samuel 13:5; 1 Samuel 14:1-23")]),
      P("Valley of Elah", 31.6900, 34.9500, "Shephelah", [
        E(-1025, -1025, "c. 1025 BC", "The young shepherd David kills the Philistine champion Goliath with a sling and a stone, and the Philistine army flees.", "1 Samuel 17")]),
      P("Nob", 31.7900, 35.2400, "Near Jerusalem", [
        E(-1020, -1020, "c. 1020 BC", "David flees to the priests at Nob and receives bread and Goliath's sword. Saul later has the priests of Nob killed.", "1 Samuel 21:1-9; 1 Samuel 22:9-19")]),
      P("Gath", 31.6997, 34.8469, "Philistine Shephelah", [
        E(-1020, -1020, "c. 1020 BC", "David flees to Achish, king of Gath, and pretends to be insane to escape danger.", "1 Samuel 21:10-15")]),
      P("Cave of Adullam", 31.6500, 35.0000, "Shephelah of Judah", [
        E(-1020, -1018, "c. 1020 BC", "David takes refuge in the cave of Adullam, where about four hundred men in distress gather around him.", "1 Samuel 22:1-2")]),
      P("Keilah", 31.6100, 35.0000, "Shephelah of Judah", [
        E(-1018, -1018, "c. 1018 BC", "David rescues Keilah from the Philistines, then leaves when God warns him that the town would hand him over to Saul.", "1 Samuel 23:1-13")]),
      P("En-gedi", 31.4500, 35.3880, "Western shore of the Dead Sea", [
        E(-1015, -1015, "c. 1015 BC", "Saul hunts David among the rocks of the wild goats at En-gedi. David secretly cuts off a corner of Saul's robe in a cave but refuses to harm him.", "1 Samuel 23:29-24:22")]),
      P("Ziklag", 31.3800, 34.6800, "Northern Negev", [
        E(-1012, -1010, "c. 1012–1010 BC", "Achish gives Ziklag to David. Amalekites raid and burn it, and David recovers the captives. Here he learns of Saul's death.", "1 Samuel 27:6; 1 Samuel 30; 2 Samuel 1")]),
      P("Mount Gilboa", 32.5000, 35.4100, "Southern edge of the Jezreel Valley", [
        E(-1010, -1010, "c. 1010 BC", "The Philistines defeat Israel on Mount Gilboa. Saul's sons are killed, and Saul dies by his own sword.", "1 Samuel 31:1-6")]),
      P("Hebron", 31.5242, 35.1107, "Judah", [
        E(-1010, -1003, "c. 1010–1003 BC", "David is anointed king over Judah at Hebron and reigns there for seven and a half years. Later all Israel anoints him king.", "2 Samuel 2:1-4; 2 Samuel 5:1-5")]),
      P("Jerusalem (City of David)", 31.7736, 35.2353, "Jerusalem", [
        E(-1003, -1003, "c. 1003 BC", "David captures the fortress of Zion from the Jebusites and makes Jerusalem his capital, the City of David.", "2 Samuel 5:6-10"),
        E(-1000, -1000, "c. 1000 BC", "David brings the Ark of the Covenant up to Jerusalem with rejoicing and dancing.", "2 Samuel 6:12-19"),
        E(-966, -959, "c. 966–959 BC", "Solomon builds the Temple on Mount Moriah in Jerusalem and dedicates it to the LORD.", "1 Kings 6; 1 Kings 8")]),
      P("Kiriath-jearim", 31.8089, 35.1000, "West of Jerusalem", [
        E(-1000, -1000, "c. 1000 BC", "David sets out from Kiriath-jearim to bring up the Ark. After Uzzah dies when he touches the Ark, it stays three months at the house of Obed-edom before reaching Jerusalem.", "2 Samuel 6:1-11; 1 Chronicles 13:5-14")]),
      P("Rabbah (Ammon)", 31.9500, 35.9300, "Capital of Ammon (modern Amman)", [
        E(-995, -990, "c. 995 BC", "Joab besieges Rabbah, and David takes the crown of the Ammonite king, part of the expansion of David's kingdom.", "2 Samuel 12:26-31")]),
      P("Damascus", 33.5130, 36.2920, "Aram (Syria)", [
        E(-995, -990, "c. 995–990 BC", "David defeats the Arameans of Damascus and places garrisons there, and Aram pays tribute.", "2 Samuel 8:5-6")]),
      P("Hazor", 33.0172, 35.5683, "Upper Galilee", [
        E(-960, -950, "c. 960 BC", "Solomon fortifies Hazor, along with Megiddo and Gezer.", "1 Kings 9:15")]),
      P("Megiddo", 32.5850, 35.1840, "Jezreel Valley", [
        E(-960, -950, "c. 960 BC", "Solomon rebuilds and fortifies Megiddo, guarding the pass through the Carmel ridge.", "1 Kings 9:15")]),
      P("Gezer", 31.8600, 34.9200, "Western edge of the hill country", [
        E(-960, -950, "c. 960 BC", "Pharaoh captures Gezer and gives it to his daughter, Solomon's wife. Solomon rebuilds it.", "1 Kings 9:15-17")]),
      P("Beth-shemesh (Solomon's district)", 31.7514, 34.9750, "Sorek Valley", [
        E(-960, -950, "c. 960 BC", "Beth-shemesh is a center of Solomon's second district, one of twelve districts that supplied the royal court one month each year.", "1 Kings 4:7-9")]),
      P("Taanach", 32.5220, 35.2190, "Jezreel Valley", [
        E(-960, -950, "c. 960 BC", "Taanach and Megiddo belong to Solomon's fifth district, administered by Baana son of Ahilud.", "1 Kings 4:12")]),
      P("Ezion-geber", 29.5450, 34.9800, "Head of the Gulf of Aqaba", [
        E(-950, -940, "c. 950 BC", "Solomon builds a fleet of ships at Ezion-geber, which sails with Hiram's sailors to Ophir for gold.", "1 Kings 9:26-28")])
    ],
    routes: [
      { name: "Saul's campaigns", color: "#ff9f6b", stops: ["Gibeah of Saul", "Jabesh-gilead", "Michmash", "Mount Gilboa"] },
      { name: "David during Saul's reign", color: "#7fd1ff", stops: ["Gibeah of Saul", "Valley of Elah", "Nob", "Gath", "Cave of Adullam", "Keilah", "En-gedi", "Ziklag", "Hebron"] },
      { name: "The Ark moved to Jerusalem", color: "#ffd166", stops: ["Kiriath-jearim", "Jerusalem (City of David)"] },
      { name: "Expansion of David's kingdom", color: "#c79bff", stops: ["Jerusalem (City of David)", "Rabbah (Ammon)", "Damascus"] }
    ]
  });

  // ================================================================== ERA 4
  L({
    key: "be-prophets", name: "Elijah, Elisha & Prophets", group: "bible-era-4", color: "#b5e07a",
    desc: "The ministries of Elijah and Elisha: the drought, Mount Carmel, Elijah's flight to Mount Horeb, and Elisha's miracles at Jericho, Shunem, Dothan and Damascus. Route lines follow Elijah's flight from Jezebel and Elisha's ministry. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of 1-2 Kings.",
    pins: [
      P("Tishbe in Gilead", 32.3300, 35.7200, "Gilead, east of the Jordan (location uncertain)", [
        E(-875, -875, "c. 875 BC", "Elijah the Tishbite, from Gilead, announces to King Ahab that there will be no rain except at his word.", "1 Kings 17:1")]),
      P("Brook Cherith", 31.8300, 35.4200, "Wadi east of the Jordan Valley (traditional)", [
        E(-875, -874, "c. 875 BC", "During the drought Elijah hides by the Brook Cherith, east of the Jordan, where ravens bring him bread and meat.", "1 Kings 17:2-6")]),
      P("Zarephath", 33.4500, 35.2960, "Phoenician coast, between Tyre and Sidon", [
        E(-874, -872, "c. 874–872 BC", "Elijah stays with a widow at Zarephath. Her flour and oil do not run out, and her son is raised from death.", "1 Kings 17:8-24")]),
      P("Mount Carmel", 32.7300, 35.0500, "Carmel ridge, northern Israel", [
        E(-860, -860, "c. 860 BC", "Elijah challenges the prophets of Baal on Mount Carmel. Fire from the LORD consumes his sacrifice, and soon afterward heavy rain ends the drought.", "1 Kings 18:19-46")]),
      P("Jezreel", 32.5556, 35.3306, "Jezreel Valley", [
        E(-860, -860, "c. 860 BC", "Elijah runs ahead of Ahab's chariot to Jezreel.", "1 Kings 18:45-46"),
        E(-852, -852, "c. 852 BC", "Queen Jezebel has Naboth of Jezreel killed to seize his vineyard, and Elijah announces judgment on Ahab's house.", "1 Kings 21")]),
      P("Beersheba", 31.2449, 34.8408, "Negev", [
        E(-860, -860, "c. 860 BC", "Fleeing Jezebel's threat, Elijah leaves his servant at Beersheba and goes a day's journey into the wilderness, where an angel feeds him.", "1 Kings 19:3-5")]),
      P("Mount Horeb (Sinai)", 28.5394, 33.9754, "Southern Sinai", [
        E(-860, -860, "c. 860 BC", "Strengthened by the angel's food, Elijah travels forty days to Mount Horeb. There the LORD passes by, not in the wind, earthquake or fire, but in a gentle whisper.", "1 Kings 19:8-18")]),
      P("Abel-meholah", 32.3900, 35.5300, "Jordan Valley", [
        E(-855, -855, "c. 855 BC", "Elijah finds Elisha plowing with twelve yoke of oxen and throws his cloak over him. Elisha follows and becomes his servant.", "1 Kings 19:16, 19-21")]),
      P("Jericho", 31.8711, 35.4442, "Jordan Valley", [
        E(-850, -850, "c. 850 BC", "Near Jericho, Elijah strikes the Jordan with his cloak and crosses on dry ground, then is taken up to heaven in a whirlwind. Elisha heals Jericho's bad water.", "2 Kings 2:4-22")]),
      P("Bethel", 31.9300, 35.2400, "Hill country north of Jerusalem", [
        E(-850, -850, "c. 850 BC", "Elijah and Elisha pass through Bethel on the way to the Jordan on Elijah's last day.", "2 Kings 2:2-3")]),
      P("Shunem", 32.6050, 35.3340, "Jezreel Valley", [
        E(-845, -840, "c. 845 BC", "A wealthy woman of Shunem provides a room for Elisha. When her son dies, Elisha prays and the boy is restored to life.", "2 Kings 4:8-37")]),
      P("Gilgal (Elisha)", 31.9500, 35.4500, "Hill country / Jordan Valley (location uncertain)", [
        E(-845, -840, "c. 845 BC", "During a famine Elisha makes a deadly stew safe for the company of prophets at Gilgal and feeds a hundred men with twenty loaves.", "2 Kings 4:38-44")]),
      P("Jordan River (Naaman)", 32.1000, 35.5400, "Jordan Valley", [
        E(-845, -840, "c. 845 BC", "Naaman, commander of the army of Aram, washes seven times in the Jordan as Elisha told him and is healed of leprosy.", "2 Kings 5:1-14")]),
      P("Dothan", 32.4122, 35.2408, "Northern hill country", [
        E(-845, -840, "c. 845 BC", "The king of Aram surrounds Dothan to capture Elisha. Elisha's servant sees the hills full of horses and chariots of fire, and the enemy army is struck with blindness.", "2 Kings 6:8-23")]),
      P("Samaria", 32.2760, 35.1950, "Capital of the northern kingdom", [
        E(-845, -840, "c. 845 BC", "Elisha leads the blinded Aramean soldiers into Samaria, where they are fed and sent home. Later he promises an end to the famine during the Aramean siege.", "2 Kings 6:19-23; 2 Kings 6:24-7:20")]),
      P("Damascus", 33.5130, 36.2920, "Capital of Aram (Syria)", [
        E(-843, -843, "c. 843 BC", "Elisha goes to Damascus, where the sick King Ben-hadad sends Hazael to ask if he will recover. Elisha foretells that Hazael will become king of Aram.", "2 Kings 8:7-15")])
    ],
    routes: [
      { name: "Elijah's early ministry", color: "#ffd166", stops: ["Tishbe in Gilead", "Brook Cherith", "Zarephath", "Mount Carmel", "Jezreel"] },
      { name: "Elijah's flight from Jezebel", color: "#ff9f6b", stops: ["Jezreel", "Beersheba", "Mount Horeb (Sinai)", "Abel-meholah"] },
      { name: "Elijah's last journey", color: "#c79bff", stops: ["Gilgal (Elisha)", "Bethel", "Jericho"] },
      { name: "Elisha's ministry", color: "#7fd1ff", stops: ["Jericho", "Gilgal (Elisha)", "Shunem", "Dothan", "Samaria", "Jordan River (Naaman)", "Damascus"] }
    ]
  });

  L({
    key: "be-exile", name: "Divided Kingdom & Exiles", group: "bible-era-4", color: "#e07a5f",
    desc: "The divided kingdom of Israel and Judah, the revolt of Jehu, the death of Josiah at Megiddo, the Assyrian campaigns of 734–722 BC, Sennacherib's siege of 701 BC, and Nebuchadnezzar's campaigns and the exile to Babylon, 604–586 BC. Route lines show the Assyrian and Babylonian campaigns and the road into exile. Each pin card gives the date, what happened there, and the Scripture references.",
    credit: "Dates follow the standard chronology of the kings of Israel and Judah.",
    pins: [
      P("Shechem (kingdom divided)", 32.2136, 35.2819, "Central hill country", [
        E(-930, -930, "c. 930 BC", "After Solomon's death, Rehoboam refuses to lighten the people's burden at Shechem. Ten northern tribes break away under Jeroboam, and the kingdom is divided.", "1 Kings 12:1-20")]),
      P("Samaria", 32.2760, 35.1950, "Capital of the northern kingdom of Israel", [
        E(-880, -880, "c. 880 BC", "King Omri buys the hill of Samaria and builds the capital of the northern kingdom.", "1 Kings 16:24"),
        E(-722, -722, "722 BC", "After a three-year siege, Samaria falls to Assyria. The Israelites are deported and other peoples are settled in their place.", "2 Kings 17:5-6, 24")]),
      P("Jerusalem", 31.7767, 35.2345, "Capital of the southern kingdom of Judah", [
        E(-930, -930, "c. 930 BC", "Jerusalem remains the capital of Judah, ruled by the house of David.", "1 Kings 12:21"),
        E(-701, -701, "701 BC", "Sennacherib of Assyria threatens Jerusalem. King Hezekiah prays, Isaiah promises deliverance, and the Assyrian army withdraws.", "2 Kings 18:13-19:37; Isaiah 36-37"),
        E(-597, -597, "597 BC", "Nebuchadnezzar besieges Jerusalem and takes King Jehoiachin, officials and skilled workers into exile in Babylon.", "2 Kings 24:10-16"),
        E(-586, -586, "586 BC", "After an eighteen-month siege, Jerusalem falls. The Temple, the palace and the city walls are burned, and most of the people are taken to Babylon.", "2 Kings 25:1-21; 2 Chronicles 36:17-20")]),
      P("Jezreel (revolt of Jehu)", 32.5556, 35.3306, "Jezreel Valley", [
        E(-841, -841, "c. 841 BC", "Jehu, anointed king at Ramoth-gilead, rides to Jezreel, kills King Joram of Israel and King Ahaziah of Judah, and brings about the death of Jezebel.", "2 Kings 9")]),
      P("Ramoth-gilead", 32.5000, 36.0100, "Gilead, east of the Jordan", [
        E(-841, -841, "c. 841 BC", "A young prophet sent by Elisha anoints Jehu king of Israel at Ramoth-gilead.", "2 Kings 9:1-13")]),
      P("Megiddo (death of Josiah)", 32.5850, 35.1840, "Jezreel Valley", [
        E(-609, -609, "609 BC", "King Josiah of Judah goes out to confront Pharaoh Necho and is killed at Megiddo. His death ends Judah's last great reform.", "2 Kings 23:29-30; 2 Chronicles 35:20-24")]),
      P("Damascus", 33.5130, 36.2920, "Capital of Aram (Syria)", [
        E(-732, -732, "732 BC", "Tiglath-Pileser III of Assyria captures Damascus and deports its people, ending Aram as an independent kingdom.", "2 Kings 16:9")]),
      P("Galilee and Naphtali", 33.0500, 35.5000, "Northern Israel", [
        E(-733, -732, "733–732 BC", "Tiglath-Pileser III takes Ijon, Abel-beth-maacah, Hazor, Gilead and Galilee, all the land of Naphtali, and deports the people to Assyria.", "2 Kings 15:29")]),
      P("Nineveh", 36.3590, 43.1530, "Capital of Assyria", [
        E(-722, -722, "722 BC", "The king of Assyria settles the exiled Israelites in Halah, on the Habor, and in the towns of the Medes.", "2 Kings 17:6; 2 Kings 18:11")]),
      P("Lachish", 31.5653, 34.8494, "Shephelah of Judah", [
        E(-701, -701, "701 BC", "Sennacherib captures Lachish, Judah's second city, and sends officials from there to demand Jerusalem's surrender.", "2 Kings 18:14-17; 2 Chronicles 32:9")]),
      P("Carchemish", 36.8290, 38.0150, "On the Euphrates (modern Turkey/Syria border)", [
        E(-605, -605, "605 BC", "Nebuchadnezzar of Babylon defeats Pharaoh Necho at Carchemish and becomes the dominant power in the region.", "Jeremiah 46:2")]),
      P("Babylon", 32.5420, 44.4210, "Babylonia (modern Iraq)", [
        E(-605, -605, "605 BC", "Nebuchadnezzar takes nobles and young men from Jerusalem to Babylon, including Daniel and his friends.", "Daniel 1:1-6"),
        E(-586, -586, "586 BC", "The people of Judah are carried into exile in Babylon, where they remain until the Persian king Cyrus allows them to return.", "2 Kings 25:11; Psalm 137:1")]),
      P("Riblah", 34.4500, 36.5500, "On the Orontes, Syria", [
        E(-586, -586, "586 BC", "King Zedekiah is brought to Nebuchadnezzar at Riblah, where his sons are killed and he is blinded and taken to Babylon.", "2 Kings 25:6-7")])
    ],
    routes: [
      { name: "Assyrian campaigns, 734–722 BC", color: "#ffd166", stops: ["Nineveh", "Damascus", "Galilee and Naphtali", "Samaria"] },
      { name: "Sennacherib against Judah, 701 BC", color: "#ff9f6b", stops: ["Nineveh", "Lachish", "Jerusalem"] },
      { name: "Nebuchadnezzar's campaigns, 605–586 BC", color: "#c79bff", stops: ["Babylon", "Carchemish", "Jerusalem", "Riblah"] },
      { name: "Exile to Babylon, 597–586 BC", color: "#7fd1ff", stops: ["Jerusalem", "Riblah", "Babylon"] }
    ]
  });

  // ================================================================== ERA 6
  L({
    key: "be-apostles", name: "Peter & Early Apostles", group: "bible-era-6", color: "#7fb3ff",
    desc: "Pentecost and the early church in Jerusalem, Stephen's death and the scattering of believers, Philip's travels, and Peter's ministry journeys to Lydda, Joppa and Caesarea, and on to Antioch. Route lines follow the scattered believers, Philip and Peter. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of Acts.",
    pins: [
      P("Jerusalem (Pentecost)", 31.7767, 35.2345, "Jerusalem", [
        E(30, 30, "c. AD 30", "At Pentecost the Holy Spirit fills the disciples, and Peter preaches to crowds from many nations. About three thousand people are baptized.", "Acts 2"),
        E(30, 30, "c. AD 30", "Study note: Pentecost was the Jewish Feast of Weeks, fifty days after Passover, when pilgrims from many lands filled Jerusalem. The promised Holy Spirit came on the disciples with the sound of a rushing wind and tongues of fire, and people from many nations heard God's wonders in their own languages. This day marks the public beginning of the church.", "Acts 2:1-41"),
        E(32, 34, "c. AD 32–34", "Stephen, one of the seven chosen to serve, is stoned outside the city. A great persecution scatters believers throughout Judea and Samaria.", "Acts 6:8-8:4"),
        E(32, 34, "c. AD 32–34", "Study note: Stephen, a man full of faith and the Holy Spirit, retold Israel's history before the council and saw Jesus standing at the right hand of God. As he was stoned he prayed, ”Lord, lay not this sin to their charge,“ and Saul stood by consenting. The persecution that followed scattered believers, and the gospel spread to Samaria and beyond.", "Acts 6:8-8:4")]),
      P("Damascus", 33.5130, 36.2920, "Syria", [
        E(34, 35, "c. AD 34", "Saul sets out for Damascus with letters to arrest followers of the Way, and believers are scattered as far as Phoenicia, Cyprus and Antioch.", "Acts 9:1-2; Acts 11:19")]),
      P("Samaria", 32.2760, 35.1950, "Central Palestine", [
        E(34, 35, "c. AD 34–35", "Philip preaches Christ in Samaria with signs and healings, and many believe. Peter and John come from Jerusalem and pray for the new believers to receive the Holy Spirit.", "Acts 8:5-17"),
        E(34, 35, "c. AD 34–35", "Study note: Jews and Samaritans had long kept apart, so Philip preaching Christ in Samaria was a big step beyond Jerusalem. Jesus had told the apostles they would be His witnesses ”in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth“ (Acts 1:8), and here that promise begins to unfold.", "Acts 1:8; Acts 8:5-17")]),
      P("Gaza Road", 31.6000, 34.7500, "Road south-west from Jerusalem", [
        E(35, 35, "c. AD 35", "On the desert road to Gaza, Philip meets an Ethiopian court official reading Isaiah, explains the good news about Jesus, and baptizes him.", "Acts 8:26-39"),
        E(35, 35, "c. AD 35", "Study note: The Ethiopian official, a treasurer of Candace queen of the Ethiopians, was reading Isaiah 53 on his way home from worship in Jerusalem. Philip explained that the passage speaks of Jesus, and the man asked to be baptized. The gospel thus traveled south toward Africa.", "Acts 8:26-39; Isaiah 53:7-8")]),
      P("Azotus (Ashdod)", 31.8000, 34.6500, "Coastal plain", [
        E(35, 35, "c. AD 35", "Philip is found at Azotus and preaches in all the towns on his way north to Caesarea.", "Acts 8:40")]),
      P("Lydda", 31.9510, 34.8950, "Coastal plain", [
        E(38, 40, "c. AD 38–40", "Peter visits the believers at Lydda and heals Aeneas, who had been bedridden for eight years. All who live in Lydda and Sharon turn to the Lord.", "Acts 9:32-35")]),
      P("Joppa", 32.0530, 34.7520, "Mediterranean coast", [
        E(38, 40, "c. AD 38–40", "Peter raises Tabitha (Dorcas) from the dead at Joppa. Staying with Simon the tanner, he sees a vision of a sheet let down from heaven, teaching that God accepts Gentiles.", "Acts 9:36-43; Acts 10:9-16")]),
      P("Caesarea", 32.5000, 34.8900, "Mediterranean coast", [
        E(40, 40, "c. AD 40", "Peter goes to the house of the Roman centurion Cornelius in Caesarea and preaches. The Holy Spirit falls on the Gentile listeners, and they are baptized.", "Acts 10:1-48"),
        E(40, 40, "c. AD 40", "Study note: Cornelius was a Roman centurion in Caesarea, the Roman capital of Judea, who prayed to God and gave generously to the poor. While Peter preached, the Holy Spirit fell on the Gentile listeners just as at Pentecost, showing that God welcomes people of every nation. Peter later told the Jerusalem church, ”God also to the Gentiles granted repentance unto life“ (Acts 11:18).", "Acts 10:1-48; Acts 11:1-18"),
        E(35, 58, "c. AD 35–58", "Philip the evangelist settles in Caesarea, where Paul later stays at his house.", "Acts 8:40; Acts 21:8")]),
      P("Antioch (Syria)", 36.2000, 36.1600, "Syria", [
        E(40, 44, "c. AD 40–44", "Believers scattered after Stephen's death reach Antioch and share the good news with Greeks. A great number believe, and the disciples are first called Christians there.", "Acts 11:19-26")])
    ],
    routes: [
      { name: "Believers scattered after Stephen", color: "#ffd166", stops: ["Jerusalem (Pentecost)", "Samaria", "Damascus", "Antioch (Syria)"] },
      { name: "Philip's travels", color: "#ff9f6b", stops: ["Jerusalem (Pentecost)", "Samaria", "Gaza Road", "Azotus (Ashdod)", "Caesarea"] },
      { name: "Peter's ministry journeys", color: "#c79bff", stops: ["Jerusalem (Pentecost)", "Samaria", "Lydda", "Joppa", "Caesarea", "Antioch (Syria)"] }
    ]
  });

  L({
    key: "be-paul", name: "Paul's Missionary Journeys", group: "bible-era-6", color: "#ff6b9d",
    desc: "Saul's persecution of believers, his conversion on the Damascus road, Paul's first, second and third missionary journeys, and his voyage to Rome, each journey drawn as its own colored route line. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "Dates are approximate and follow the traditional chronology of Acts.",
    pins: [
      P("Jerusalem", 31.7767, 35.2345, "Judea", [
        E(34, 34, "c. AD 34", "Saul approves of Stephen's death and begins ravaging the church, dragging men and women off to prison.", "Acts 8:1-3"),
        E(49, 49, "c. AD 49", "Paul and Barnabas attend the council in Jerusalem, which decides that Gentile believers need not follow the whole law of Moses.", "Acts 15:1-29"),
        E(49, 49, "c. AD 49", "Study note: Some believers taught that Gentile converts must be circumcised and keep the law of Moses to be saved. After much discussion, Peter, Paul, Barnabas and James agreed that Gentiles are saved by the grace of the Lord Jesus, and the council sent a letter asking them only to avoid food offered to idols, blood, and sexual immorality.", "Acts 15:1-29"),
        E(57, 57, "c. AD 57", "Paul arrives in Jerusalem with the collection for the poor. He is seized in the Temple and rescued by Roman soldiers.", "Acts 21:17-36"),
        E(57, 57, "c. AD 57", "Study note: Paul was falsely accused of bringing Greeks into the Temple, and Roman soldiers rescued him from the mob. He defended himself before the Jewish council, then before the governors Felix and Festus and King Agrippa in Caesarea. As a Roman citizen he appealed to Caesar, which set him on the road to Rome.", "Acts 21:27-23:35; Acts 24-26")]),
      P("Damascus", 33.5130, 36.2920, "Syria", [
        E(34, 35, "c. AD 34", "Near Damascus a light from heaven flashes around Saul and the risen Jesus speaks to him. Blinded, he is led into the city, healed and baptized by Ananias, and begins preaching that Jesus is the Son of God.", "Acts 9:1-22"),
        E(34, 35, "c. AD 34", "Study note: Saul of Tarsus was a Pharisee trained under Gamaliel who hunted down followers of Jesus. On the Damascus road the risen Jesus asked, ”Saul, Saul, why persecutest thou me?“ Blinded and led into the city, Saul was healed and baptized by Ananias, and the church's fiercest opponent became its missionary to the Gentiles.", "Acts 9:1-22; Acts 22:3-16")]),
      P("Arabia (Nabataea)", 30.3285, 35.4444, "Arabia (modern Jordan)", [
        E(35, 37, "c. AD 35–37", "After his conversion near Damascus, Paul withdraws into Arabia before returning to Damascus and later going up to Jerusalem to visit Cephas (Peter).", "Galatians 1:17-18; Acts 9:23-26")]),
      P("Tarsus", 36.9167, 34.8950, "Cilicia (modern Turkey)", [
        E(37, 44, "c. AD 37–44", "When Hellenists in Jerusalem try to kill Saul, the believers send him home to Tarsus. Barnabas later brings him from Tarsus to Antioch.", "Acts 9:28-30; Acts 11:25-26")]),
      P("Antioch (Syria)", 36.2000, 36.1600, "Syria", [
        E(46, 46, "c. AD 46", "The church at Antioch sends Barnabas and Saul off on the first missionary journey.", "Acts 13:1-3"),
        E(49, 49, "c. AD 49", "Paul starts the second journey from Antioch, traveling through Syria and Cilicia to strengthen the churches.", "Acts 15:36-41"),
        E(53, 53, "c. AD 53", "Paul begins the third journey from Antioch, going through Galatia and Phrygia.", "Acts 18:22-23")]),
      P("Seleucia", 36.1230, 35.9220, "Port of Antioch", [
        E(46, 46, "c. AD 46", "Barnabas and Saul sail from Seleucia to Cyprus.", "Acts 13:4")]),
      P("Salamis (Cyprus)", 35.1850, 33.9010, "Eastern Cyprus", [
        E(46, 46, "c. AD 46", "Barnabas and Saul proclaim the word of God in the synagogues of Salamis, with John Mark as their helper.", "Acts 13:5")]),
      P("Paphos (Cyprus)", 34.7580, 32.4060, "Western Cyprus", [
        E(46, 47, "c. AD 46–47", "At Paphos the proconsul Sergius Paulus believes after the sorcerer Elymas is struck blind. From here Saul is also called Paul.", "Acts 13:6-12")]),
      P("Perga", 36.9610, 30.8540, "Pamphylia (modern Turkey)", [
        E(47, 47, "c. AD 47", "Paul and his companions land at Perga, where John Mark leaves them and returns to Jerusalem.", "Acts 13:13"),
        E(48, 48, "c. AD 48", "On the way back, Paul and Barnabas preach in Perga before sailing home.", "Acts 14:25")]),
      P("Pisidian Antioch", 38.3060, 31.1890, "Pisidia (modern Turkey)", [
        E(47, 47, "c. AD 47", "In the synagogue at Pisidian Antioch, Paul preaches that Jesus is the promised Savior. Many Gentiles believe, but opposition drives them out.", "Acts 13:14-52")]),
      P("Iconium", 37.8710, 32.4850, "Lycaonia (modern Turkey)", [
        E(47, 47, "c. AD 47", "Paul and Barnabas speak boldly in Iconium and many believe, but a plot to stone them forces them to flee.", "Acts 14:1-6")]),
      P("Lystra", 37.6000, 32.3400, "Lycaonia (modern Turkey)", [
        E(47, 48, "c. AD 47–48", "After Paul heals a lame man, the crowd tries to worship him and Barnabas as gods. Later Jews stir up the crowd and Paul is stoned and left for dead.", "Acts 14:8-20"),
        E(49, 49, "c. AD 49", "On the second journey Paul meets Timothy at Lystra and takes him along.", "Acts 16:1-3")]),
      P("Derbe", 37.3500, 33.2800, "Lycaonia (modern Turkey)", [
        E(48, 48, "c. AD 48", "Paul and Barnabas preach in Derbe and win many disciples before retracing their steps.", "Acts 14:20-21")]),
      P("Attalia", 36.8850, 30.7050, "Pamphylia (modern Turkey)", [
        E(48, 48, "c. AD 48", "Paul and Barnabas sail from Attalia back to Antioch, ending the first journey.", "Acts 14:25-26")]),
      P("Troas", 39.7520, 26.1580, "Aegean coast (modern Turkey)", [
        E(49, 50, "c. AD 49–50", "At Troas Paul sees a vision of a man of Macedonia begging him to come and help. The missionaries sail for Europe.", "Acts 16:8-10"),
        E(56, 56, "c. AD 56", "On the third journey Paul spends a week at Troas. When he preaches late into the night, Eutychus falls from a window and is restored.", "Acts 20:6-12")]),
      P("Philippi", 41.0130, 24.2860, "Macedonia (modern Greece)", [
        E(50, 50, "c. AD 50", "In Philippi Lydia believes and is baptized. Paul and Silas are beaten and jailed, an earthquake opens the prison, and the jailer and his family believe.", "Acts 16:11-40")]),
      P("Thessalonica", 40.6400, 22.9440, "Macedonia (modern Greece)", [
        E(50, 50, "c. AD 50", "Paul reasons in the synagogue for three Sabbaths. Some Jews and many Greeks believe, but a riot forces the brothers to send Paul away by night.", "Acts 17:1-10")]),
      P("Berea", 40.5240, 22.2030, "Macedonia (modern Greece)", [
        E(50, 50, "c. AD 50", "The Bereans receive the message eagerly and examine the Scriptures every day to see if it is true.", "Acts 17:10-14")]),
      P("Athens", 37.9838, 23.7275, "Greece", [
        E(50, 51, "c. AD 50–51", "Troubled by the city's idols, Paul speaks in the synagogue and marketplace, then addresses the Areopagus about the unknown god.", "Acts 17:15-34")]),
      P("Corinth", 37.9060, 22.8790, "Greece", [
        E(51, 52, "c. AD 51–52", "Paul stays in Corinth a year and a half, working as a tentmaker with Aquila and Priscilla and teaching. He is brought before the proconsul Gallio.", "Acts 18:1-18"),
        E(56, 57, "c. AD 56–57", "Paul spends three months in Greece, probably at Corinth, before returning toward Jerusalem.", "Acts 20:2-3")]),
      P("Ephesus", 37.9410, 27.3410, "Asia (modern Turkey)", [
        E(52, 52, "c. AD 52", "On his way back from the second journey, Paul visits Ephesus briefly and leaves Aquila and Priscilla there.", "Acts 18:19-21"),
        E(53, 56, "c. AD 53–56", "Paul teaches in Ephesus for about two to three years. God does extraordinary miracles, and a riot of silversmiths devoted to Artemis fills the theater.", "Acts 19")]),
      P("Miletus", 37.5300, 27.2780, "Aegean coast (modern Turkey)", [
        E(57, 57, "c. AD 57", "Paul calls the elders of Ephesus to Miletus and gives a farewell speech, warning them to guard the flock.", "Acts 20:15-38")]),
      P("Tyre", 33.2700, 35.1960, "Phoenicia (modern Lebanon)", [
        E(57, 57, "c. AD 57", "Paul stays seven days with the disciples at Tyre, who urge him through the Spirit not to go on to Jerusalem. They all kneel on the beach to pray.", "Acts 21:3-6")]),
      P("Caesarea", 32.5000, 34.8900, "Judean coast", [
        E(57, 59, "c. AD 57–59", "The prophet Agabus warns Paul in Caesarea. After his arrest in Jerusalem, Paul is held here two years and appeals to Caesar before Festus.", "Acts 21:8-14; Acts 24:27; Acts 25:10-12"),
        E(57, 59, "c. AD 57–59", "Study note: Caesarea Maritima, built by Herod the Great, was the seat of the Roman governors of Judea. Paul spent two years in custody here, speaking before Felix, Festus and King Agrippa, and his appeal to Caesar led to the voyage to Rome.", "Acts 23:23-35; Acts 24:27; Acts 25:11-12")]),
      P("Sidon", 33.5600, 35.3700, "Phoenicia (modern Lebanon)", [
        E(59, 59, "c. AD 59", "On the voyage to Rome the ship lands at Sidon, and Julius kindly lets Paul visit his friends.", "Acts 27:3")]),
      P("Myra", 36.2590, 29.9850, "Lycia (modern Turkey)", [
        E(59, 59, "c. AD 59", "At Myra the centurion finds an Alexandrian ship sailing for Italy and puts the prisoners on board.", "Acts 27:5-6")]),
      P("Fair Havens (Crete)", 34.9300, 24.8000, "Southern coast of Crete", [
        E(59, 59, "c. AD 59", "The ship reaches Fair Havens on Crete. Paul warns that the voyage will be dangerous, but the pilot decides to sail on, and a violent storm strikes.", "Acts 27:8-15")]),
      P("Malta", 35.8990, 14.5150, "Central Mediterranean", [
        E(60, 60, "c. AD 60", "After fourteen days in the storm the ship runs aground on Malta. Paul is unharmed by a viper's bite and heals the father of Publius and others.", "Acts 27:39-28:10"),
        E(60, 60, "c. AD 60", "Study note: When the storm drove the ship for fourteen days and all hope was lost, an angel told Paul that God would spare everyone on board, and all 276 people reached land safely. The islanders of Malta showed unusual kindness, and Paul stayed three months, healing the sick, before sailing on to Rome.", "Acts 27:20-44; Acts 28:1-11")]),
      P("Syracuse", 37.0600, 15.2900, "Sicily", [
        E(60, 60, "c. AD 60", "From Malta the travelers sail to Syracuse and stay three days.", "Acts 28:11-12")]),
      P("Puteoli", 40.8230, 14.1220, "Bay of Naples, Italy", [
        E(60, 60, "c. AD 60", "Paul lands at Puteoli, finds believers there, and is invited to stay seven days.", "Acts 28:13-14")]),
      P("Rome", 41.8900, 12.4920, "Italy", [
        E(60, 62, "c. AD 60–62", "Believers come out to meet Paul on the road to Rome. He lives two years under guard in his own rented house, welcoming all who come and teaching about Jesus.", "Acts 28:14-31")])
    ],
    routes: [
      { name: "Conversion & early years (Damascus, Arabia, Tarsus)", color: "#a8dadc", stops: ["Jerusalem", "Damascus", "Arabia (Nabataea)", "Damascus", "Jerusalem", "Tarsus", "Antioch (Syria)"] },
      { name: "1st missionary journey (AD 46–48)", color: "#ffd166", stops: ["Antioch (Syria)", "Seleucia", "Salamis (Cyprus)", "Paphos (Cyprus)", "Perga", "Pisidian Antioch", "Iconium", "Lystra", "Derbe", "Lystra", "Iconium", "Pisidian Antioch", "Perga", "Attalia", "Antioch (Syria)"] },
      { name: "2nd missionary journey (AD 49–52)", color: "#7fd1ff", stops: ["Antioch (Syria)", "Tarsus", "Derbe", "Lystra", "Troas", "Philippi", "Thessalonica", "Berea", "Athens", "Corinth", "Ephesus", "Caesarea", "Jerusalem", "Antioch (Syria)"] },
      { name: "3rd missionary journey (AD 53–57)", color: "#b5e07a", stops: ["Antioch (Syria)", "Ephesus", "Troas", "Philippi", "Corinth", "Philippi", "Troas", "Miletus", "Tyre", "Caesarea", "Jerusalem"] },
      { name: "Voyage to Rome (AD 59–60)", color: "#ff6b9d", stops: ["Caesarea", "Sidon", "Myra", "Fair Havens (Crete)", "Malta", "Syracuse", "Puteoli", "Rome"] }
    ]
  });

  L({
    key: "be-churches", name: "7 Churches of Revelation", group: "bible-era-6", color: "#d7a8ff",
    desc: "The seven churches of Asia addressed in Revelation 2-3, joined by a circular route line in the order a messenger would have carried the letters, the old postal route from Ephesus to Laodicea. Each pin card gives the date, the message to that church, and the Scripture reference, followed by study notes on the city and its name, the letter itself (what Christ commends, what He reproves, and what He promises), and a lesson for today.",
    credit: "Revelation is traditionally dated to about AD 95, during the reign of the emperor Domitian.",
    pins: [
      P("Ephesus", 37.9410, 27.3410, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "The church in Ephesus is praised for hard work, endurance and testing false apostles, but is warned that it has left its first love. Those who overcome are promised the tree of life.", "Revelation 2:1-7"),
        E(95, 95, "c. AD 95", "City and name: Ephesus was a prosperous harbor city, and its name was understood to mean “desirable.” It was famous for the great temple of Artemis (Diana), and the silversmiths who made silver shrines of Diana stirred up a riot against Paul in the huge theater (Acts 19). The marble Curetes Street, lined with statues of leading citizens, is still visible among the ruins. Over the centuries the harbor silted up, and by about AD 800 Ephesus was no longer a port.", "Revelation 2:1-7"),
        E(95, 95, "c. AD 95", "The letter: Christ, who holds the seven stars and walks among the seven golden candlesticks, commends Ephesus for its works, labor and patience, for not bearing those who are evil, for testing false apostles and finding them liars, and for hating the deeds of the Nicolaitans, which He also hates. The reproof: “thou hast left thy first love.” The counsel: remember, repent, and do the first works, or the candlestick will be removed. The promise to the one who overcomes: to eat of the tree of life in the paradise of God.", "Revelation 2:1-7"),
        E(95, 95, "c. AD 95", "Study note: Each of the seven letters follows the same pattern: a description of Christ, a commendation, a reproof, counsel, and a promise to the overcomer. Ephesus shows a church that still worked hard and knew right from wrong, yet had cooled from its first warm love for Jesus. Read as a picture of church history, many Bible teachers see Ephesus as the apostolic church of the first century, up to about AD 100.", "Revelation 2:1-7")]),
      P("Smyrna", 38.4192, 27.1384, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "The church in Smyrna is told that it is rich despite its poverty and suffering, and is urged to be faithful unto death to receive the crown of life.", "Revelation 2:8-11"),
        E(95, 95, "c. AD 95", "City and name: Smyrna is linked with myrrh, the sweet-smelling spice used for burial, so its name suggests a fragrant offering. Today the city is called Izmir, and only a small part of ancient Smyrna remains. Polycarp, an early leader of the church in Smyrna, was martyred there about AD 155 because he would not deny Christ.", "Revelation 2:8-11"),
        E(95, 95, "c. AD 95", "The letter: Christ, the first and the last, who was dead and is alive, says, “I know thy works, and tribulation, and poverty, (but thou art rich).” He warns that some will be put in prison and have tribulation ten days, and urges, “be thou faithful unto death, and I will give thee a crown of life.” The overcomer “shall not be hurt of the second death.” Smyrna is one of only two churches that receive no reproof.", "Revelation 2:8-11"),
        E(95, 95, "c. AD 95", "Study note: Hard times can purify faith: those who stand firm in trouble need to know what they believe and why. Read as a picture of church history, many Bible teachers see Smyrna as the persecuted church from about AD 100 to 313, ending with the severe persecution under the emperor Diocletian (AD 303–313).", "Revelation 2:8-11")]),
      P("Pergamum", 39.1320, 27.1840, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "Pergamum, where Satan's throne is, is commended for holding to Christ's name even when Antipas was killed, but is rebuked for tolerating false teaching.", "Revelation 2:12-17"),
        E(95, 95, "c. AD 95", "City and name: Pergamum, whose name suggests “elevation,” was the old royal capital of the Attalid kingdom and an important city of the Roman province of Asia. It had a great altar to Zeus, temples of the emperor, and a famous healing shrine of Asclepius, whose sign was a serpent coiled around a pole. Christ calls it the place “where Satan’s seat is.”", "Revelation 2:12-17"),
        E(95, 95, "c. AD 95", "The letter: Christ, who has the sharp sword with two edges, commends them: “thou holdest fast my name, and hast not denied my faith,” even when Antipas, His faithful martyr, was killed. The reproof: some held the doctrine of Balaam, who taught Balak to put a stumbling block before Israel, and some held the doctrine of the Nicolaitans. The counsel: repent. The promise to the overcomer: hidden manna, a white stone, and a new name written on it.", "Revelation 2:12-17"),
        E(95, 95, "c. AD 95", "Study note: The warning is against compromise, mixing the worship of God with the ways of the world around us. Read as a picture of church history, many Bible teachers see Pergamum as the period after AD 313, when the church was favored by the Roman Empire and compromise became a danger.", "Revelation 2:12-17")]),
      P("Thyatira", 38.9210, 27.8360, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "Thyatira is praised for love, faith, service and growing deeds, but rebuked for tolerating the false prophetess Jezebel. Those who overcome are promised authority and the morning star.", "Revelation 2:18-29"),
        E(95, 95, "c. AD 95", "City and name: Thyatira was a working city known for its trade guilds and purple dye. Lydia, “a seller of purple, of the city of Thyatira,” heard Paul preach at Philippi and opened her heart to the Lord (Acts 16:14). The name has been understood to mean “sweet savor of labor.”", "Revelation 2:18-29"),
        E(95, 95, "c. AD 95", "The letter: Christ, the Son of God, whose eyes are like a flame of fire and whose feet are like fine brass, commends their works, charity, service, faith and patience, and says their last works were more than the first. The rebuke: they tolerated “that woman Jezebel,” who called herself a prophetess and taught God’s servants to commit fornication and eat things sacrificed to idols, though God gave her space to repent. To the rest He says, “hold fast till I come,” the first of the letters to point ahead to Christ’s coming. The overcomer is promised power over the nations and the morning star.", "Revelation 2:18-29"),
        E(95, 95, "c. AD 95", "Study note: Love and service are good, but they do not excuse putting up with teaching that leads people away from God. Read as a picture of church history, many Bible teachers see Thyatira as the long medieval period of the church.", "Revelation 2:18-29")]),
      P("Sardis", 38.4883, 28.0400, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "Sardis has a reputation for being alive but is dead. It is told to wake up and strengthen what remains. Those who overcome will walk with Christ in white.", "Revelation 3:1-6"),
        E(95, 95, "c. AD 95", "City and name: Sardis was built on a steep hill that seemed impossible to capture, yet it was taken more than once when its watchmen were careless. Its ruins include a great temple of Artemis and a large ancient synagogue. The name has been understood to mean “that which remains,” or renewal.", "Revelation 3:1-6"),
        E(95, 95, "c. AD 95", "The letter: Christ, who has the seven Spirits of God and the seven stars, says, “thou hast a name that thou livest, and art dead.” The counsel: be watchful and strengthen the things which remain, remember how thou hast received and heard, hold fast and repent, or He will come as a thief. Yet a few names in Sardis had not defiled their garments, and they shall walk with Him in white. The overcomer is clothed in white raiment, and Christ will not blot his name out of the book of life.", "Revelation 3:1-6"),
        E(95, 95, "c. AD 95", "Study note: A good reputation is not the same as a living faith, and a church must stay awake. Read as a picture of church history, many Bible teachers see Sardis as the Reformation era, a time of renewal that still needed to finish returning fully to God’s Word.", "Revelation 3:1-6")]),
      P("Philadelphia", 38.3500, 28.5170, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "Philadelphia, though it has little strength, has kept Christ's word. It is promised an open door and protection in the coming hour of trial.", "Revelation 3:7-13"),
        E(95, 95, "c. AD 95", "City and name: Philadelphia means “brotherly love.” It was founded by Attalus II of Pergamum, who was known for his love for his brother Eumenes, and it stood at a gateway through the mountains, like an open door between regions.", "Revelation 3:7-13"),
        E(95, 95, "c. AD 95", "The letter: Christ, who is holy and true and has the key of David, says, “I have set before thee an open door, and no man can shut it: for thou hast a little strength, and hast kept my word, and hast not denied my name.” There is no reproof. He promises to keep them from the hour of temptation and says, “Behold, I come quickly: hold that fast which thou hast, that no man take thy crown.” The overcomer will be made a pillar in the temple of God and will receive the name of God, the name of the New Jerusalem, and Christ’s new name.", "Revelation 3:7-13"),
        E(95, 95, "c. AD 95", "Study note: Little strength is no barrier when a church keeps Christ’s word. Read as a picture of church history, many Bible teachers see Philadelphia as a later period of brotherly love, Bible societies and worldwide missions, when the Scriptures went out through an open door.", "Revelation 3:7-13")]),
      P("Laodicea", 37.8360, 29.1070, "Asia (modern Turkey)", [
        E(95, 95, "c. AD 95", "Laodicea is rebuked as lukewarm and as claiming to be rich while being wretched and poor. Christ stands at the door and knocks, and promises the one who overcomes a seat on his throne.", "Revelation 3:14-22"),
        E(95, 95, "c. AD 95", "City and name: Laodicea was founded by the Seleucid king Antiochus II and named after his wife Laodice. It was a wealthy banking city, known for its medical school and an eye salve. It was badly damaged by an earthquake about AD 60 and rebuilt with its own money, which fits the boast “I am rich, and increased with goods, and have need of nothing.” Nearby Hierapolis had hot springs and Colossae had cold water, but the water piped to Laodicea arrived lukewarm. The name has been understood to mean “judgment of the people.”", "Revelation 3:14-22"),
        E(95, 95, "c. AD 95", "The letter: Christ, the Amen, the faithful and true witness, says they are neither cold nor hot but lukewarm, and He will spue them out of His mouth. Laodicea is the only one of the seven churches that receives no commendation. They say they are rich, but they are “wretched, and miserable, and poor, and blind, and naked.” His counsel: buy gold tried in the fire, white raiment, and eyesalve. “As many as I love, I rebuke and chasten: be zealous therefore, and repent.” “Behold, I stand at the door, and knock.” The overcomer will sit with Him on His throne.", "Revelation 3:14-22"),
        E(95, 95, "c. AD 95", "Study note: Having much, or knowing much, is not the same as having Jesus at the center of our lives. He never forces the door; He knocks and waits to be welcomed in. Read as a picture of church history, many Bible teachers see Laodicea as the last period of the church, from about AD 1844 to the present.", "Revelation 3:14-22")])
    ],
    routes: [
      { name: "Circuit of the seven churches", color: "#d7a8ff", loop: true, stops: ["Ephesus", "Smyrna", "Pergamum", "Thyatira", "Sardis", "Philadelphia", "Laodicea"] }
    ]
  });

  // ================================================================== GS-254 NEW LAYERS
  // Four added layers (Will, Dec 24 2026): Sodom & Gomorrah and Shur & Havilah (Patriarchs & Egypt),
  // Ancient Jerusalem 3D City Layout (Life of Jesus), and Peoples Present at Pentecost (Early Church).
  L({
    key: "be-sodom", name: "Sodom, Gomorrah & Cities of the Plain", group: "bible-era-1", color: "#ff7f50",
    desc: "The cities of the plain destroyed in the days of Abraham and Lot. Pins mark the main proposed northern Dead Sea site (Tall el-Hammam), the main proposed southern Dead Sea sites (Bab edh-Dhra and Numeira), Zoar where Lot took refuge, and Hebron where Abraham pleaded for the cities. A route line traces Lot's flight from Sodom to Zoar. Each pin card gives the approximate date, the historical and archaeological notes, and the Scripture references.",
    credit: "The location of Sodom is debated; both the northern and southern Dead Sea proposals are shown. Date follows the traditional chronology of Genesis.",
    pins: [
      P("Tall el-Hammam (northern proposal)", 31.8400, 35.6740, "Northeast of the Dead Sea, Jordan Valley (Jordan)", [
        E(-2067, -2067, "c. 2067 BC", "A large Bronze Age city on the plain northeast of the Dead Sea. Many researchers who place the cities of the plain north of the Dead Sea identify this site with Sodom, pointing to its size, its sudden fiery destruction, and the centuries it lay abandoned afterward.", "Genesis 13:10-12; Genesis 19:24-28"),
        E(-2067, -2067, "c. 2067 BC", "From the hills between Bethel and Ai, Lot looked out over the plain of the Jordan, well watered like the garden of the LORD, and chose it for himself.", "Genesis 13:10-11")]),
      P("Bab edh-Dhra (southern proposal)", 31.2530, 35.5210, "Southeast shore of the Dead Sea (Jordan)", [
        E(-2067, -2067, "c. 2067 BC", "A fortified Early Bronze Age town east of the southern Dead Sea. The older and more common view places Sodom in this southern region, noting the town's destruction by fire and the nearby bitumen and salt of the Dead Sea basin.", "Genesis 14:2-3, 10; Genesis 19:24-25")]),
      P("Numeira (southern proposal)", 31.1380, 35.5230, "Southeast of the Dead Sea (Jordan)", [
        E(-2067, -2067, "c. 2067 BC", "A smaller Early Bronze Age settlement south of Bab edh-Dhra that was also burned and abandoned. Supporters of the southern view often link it with Gomorrah, one of the cities destroyed with Sodom.", "Genesis 19:24-25, 28-29; Deuteronomy 29:23")]),
      P("Zoar", 31.0500, 35.4900, "South end of the Dead Sea (near modern Safi, Jordan)", [
        E(-2067, -2067, "c. 2067 BC", "The small city Lot asked to flee to, saying it was near. It was spared for his sake, and its name means small. Lot reached Zoar as the sun rose over the land.", "Genesis 19:18-23"),
        E(-2067, -2067, "c. 2067 BC", "Later, afraid to stay in Zoar, Lot went up into the hills and lived in a cave with his two daughters.", "Genesis 19:30")]),
      P("Hebron (Abraham intercedes)", 31.5242, 35.1107, "Hill country of Judah, by the oaks of Mamre", [
        E(-2067, -2067, "c. 2067 BC", "The LORD told Abraham that the outcry against Sodom and Gomorrah was great. Abraham stood before the LORD and pleaded for the city, asking whether the Judge of all the earth would sweep away the righteous with the wicked, down to ten righteous people.", "Genesis 18:16-33"),
        E(-2067, -2067, "c. 2067 BC", "Early the next morning Abraham returned to the place where he had stood and saw dense smoke rising from the land of the plain like smoke from a furnace.", "Genesis 19:27-28")]),
      P("Valley of Siddim (battle of the kings)", 31.1900, 35.4700, "Dead Sea region", [
        E(-2085, -2085, "c. 2085 BC", "Four eastern kings led by Chedorlaomer defeated the kings of Sodom, Gomorrah and three neighboring cities in the Valley of Siddim and carried off Lot and his goods. Abram pursued them and rescued Lot.", "Genesis 14:1-16")]),
      P("Lot's flight from Sodom", 31.2100, 35.5600, "Hills east of the Dead Sea", [
        E(-2067, -2067, "c. 2067 BC", "As dawn broke, the two angels urged Lot to hurry, took him, his wife and his two daughters by the hand, and led them out of the city. They told him to flee to the hills and not look back. Lot's wife looked back and became a pillar of salt.", "Genesis 19:15-17, 26")])
    ],
    routes: [
      { name: "Lot's flight: southern Sodom proposal to Zoar", color: "#ff7f50", stops: ["Bab edh-Dhra (southern proposal)", "Lot's flight from Sodom", "Zoar"] },
      { name: "Lot's flight: northern Sodom proposal to Zoar", color: "#ffd166", stops: ["Tall el-Hammam (northern proposal)", "Zoar"] },
      { name: "Abraham looks on from Hebron", color: "#9fd48a", stops: ["Hebron (Abraham intercedes)", "Bab edh-Dhra (southern proposal)"] }
    ]
  });

  L({
    key: "be-shur-havilah", name: "Shur & Havilah", group: "bible-era-1", color: "#c2b280",
    desc: "Two wilderness regions that mark the edges of the lands of the patriarchs and early Israel. The Wilderness of Shur lies on the border between Egypt and the Negev; Havilah lies farther east and south toward Arabia and marks the far end of Ishmaelite and Amalekite territory. Pins mark Beer-lahai-roi where the angel met Hagar, Abraham near Gerar and Shur, Israel entering the Wilderness of Shur after crossing the Red Sea, and the land from Havilah to Shur where Saul struck the Amalekites. Each pin card gives the approximate date, what happened there, and the Scripture references.",
    credit: "The exact extent of Shur and Havilah is uncertain; pins show the regions generally proposed. Dates follow the traditional chronology.",
    pins: [
      P("Beer-lahai-roi (Hagar and the angel)", 30.7200, 34.4500, "Between Kadesh and Bered, Negev wilderness", [
        E(-2080, -2080, "c. 2080 BC", "Hagar fled from Sarai into the wilderness, and the angel of the LORD found her by a spring on the way to Shur. He told her to return and promised that her son Ishmael would have descendants too many to count. She named the LORD the God who sees her, and the well was called Beer-lahai-roi.", "Genesis 16:6-14"),
        E(-2026, -2006, "c. 2026–2006 BC", "Isaac lived near Beer-lahai-roi, and it was here that Rebekah first saw him walking in the field as she arrived from Haran.", "Genesis 24:62; Genesis 25:11")]),
      P("Gerar", 31.3800, 34.6060, "Western Negev, near the edge of the Wilderness of Shur", [
        E(-2066, -2066, "c. 2066 BC", "After the destruction of Sodom, Abraham traveled toward the Negev and lived between Kadesh and Shur, staying for a time in Gerar, where Abimelech was king.", "Genesis 20:1-2"),
        E(-2026, -2006, "c. 2026–2006 BC", "During a famine Isaac settled in Gerar, and the LORD blessed him so that he became very wealthy, until the Philistines envied him.", "Genesis 26:1-14")]),
      P("Wilderness of Shur", 30.6500, 33.3500, "Northwest Sinai, on the road toward Egypt", [
        E(-2080, -2080, "c. 2080 BC", "The angel found Hagar by the spring on the way to Shur, the wilderness lying between Canaan and Egypt.", "Genesis 16:7"),
        E(-1446, -1446, "c. 1446 BC", "After crossing the Red Sea, the Israelites went into the Wilderness of Shur and traveled three days without finding water.", "Exodus 15:22")]),
      P("Marah", 30.2000, 33.0500, "Wilderness of Shur, Sinai", [
        E(-1446, -1446, "c. 1446 BC", "At Marah the people found water but could not drink it because it was bitter. When they grumbled, Moses cried out to the LORD, who showed him a piece of wood; he threw it into the water and it became sweet.", "Exodus 15:23-26")]),
      P("Havilah", 27.5000, 40.0000, "Northern Arabian Peninsula", [
        E(-2080, -1800, "c. 2080–1800 BC", "Havilah is named among the lands watered by the rivers flowing from Eden, a land known for fine gold, aromatic resin and onyx.", "Genesis 2:11-12"),
        E(-1900, -1800, "c. 1900–1800 BC", "Ishmael's descendants settled from Havilah to Shur, near the border of Egypt, on the way toward Assyria.", "Genesis 25:18")]),
      P("Amalekite territory (Saul's campaign)", 30.3000, 34.9000, "Negev and northern Sinai wilderness", [
        E(-1025, -1025, "c. 1025 BC", "Samuel sent Saul to carry out judgment on the Amalekites. Saul gathered the army at Telaim and attacked Amalek from Havilah all the way to Shur, east of Egypt.", "1 Samuel 15:1-7")]),
      P("Telaim", 31.2200, 35.0200, "Southern Judah / Negev", [
        E(-1025, -1025, "c. 1025 BC", "Saul summoned the fighting men and counted them at Telaim: two hundred thousand foot soldiers and ten thousand men of Judah.", "1 Samuel 15:4")])
    ],
    routes: [
      { name: "Hagar on the way to Shur", color: "#ffd166", stops: ["Hebron-area", "Beer-lahai-roi (Hagar and the angel)", "Wilderness of Shur"], via: { "Hebron-area": [31.5242, 35.1107] } },
      { name: "Israel after the Red Sea: Shur to Marah", color: "#7fd1ff", stops: ["Wilderness of Shur", "Marah"] },
      { name: "Ishmaelite land and Saul's campaign: Havilah to Shur", color: "#c2b280", stops: ["Havilah", "Amalekite territory (Saul's campaign)", "Wilderness of Shur"] }
    ]
  });

  L({
    key: "be-jerusalem-3d", name: "Ancient Jerusalem 3D City Layout", group: "biblical-footsteps", color: "#f6d365",
    flyMinRange: 6000,
    desc: "Historical landmarks of ancient Jerusalem laid over the 3D terrain, with a subtle outline of the Old City walls. Pins mark the Temple Mount and Herod's Temple, the City of David, the Antonia Fortress, the Pools of Siloam and Bethesda, the Garden of Gethsemane, Golgotha, the Upper Room on Mount Zion, the Kidron Valley and the Mount of Olives. Each pin card gives the landmark's historical dates, its key Old Testament and Gospel events, and the Scripture references. Tilt the globe to see the landmarks on the terrain.",
    credit: "Landmark positions follow the generally accepted locations in Jerusalem; some identifications, such as Golgotha and the Upper Room, are traditional.",
    pins: [
      P("Temple Mount (Herod's Temple)", 31.7780, 35.2354, "Jerusalem, eastern hill", [
        E(-960, -960, "c. 960 BC", "Solomon built the first Temple on Mount Moriah, where the LORD had appeared to David at the threshing floor of Araunah.", "2 Chronicles 3:1; 1 Kings 6:1, 37-38"),
        E(-586, -586, "586 BC", "Nebuchadnezzar's army burned the Temple and broke down the walls of Jerusalem.", "2 Kings 25:8-10"),
        E(-20, -20, "c. 20 BC", "Herod the Great began rebuilding and greatly enlarging the Temple and its platform, a work still going on in Jesus' day.", "John 2:20"),
        E(-5, -5, "c. 5 BC", "The angel Gabriel appeared to the priest Zechariah at the altar of incense and announced the birth of John.", "Luke 1:5-20"),
        E(30, 33, "c. AD 30–33", "Jesus taught in the Temple courts, drove out the money changers, and foretold that not one stone of the Temple would be left on another.", "Luke 19:47; John 2:14-16; Matthew 24:1-2")]),
      P("City of David", 31.7735, 35.2353, "Jerusalem, ridge south of the Temple Mount", [
        E(-1003, -1003, "c. 1003 BC", "David captured the fortress of Zion from the Jebusites and made it his city, calling it the City of David.", "2 Samuel 5:6-9"),
        E(-701, -701, "c. 701 BC", "Hezekiah built a pool and a tunnel to bring the water of the Gihon spring inside the city when Assyria threatened Jerusalem.", "2 Kings 20:20; 2 Chronicles 32:30"),
        E(-5, -5, "c. 5 BC", "The angel announced to the shepherds that a Savior, Christ the Lord, had been born in the city of David.", "Luke 2:8-11")]),
      P("Antonia Fortress", 31.7808, 35.2340, "Jerusalem, northwest corner of the Temple Mount", [
        E(-37, -4, "c. 37–4 BC", "Herod the Great built the fortress at the northwest corner of the Temple Mount and named it Antonia after Mark Antony. Roman troops were stationed there.", "Acts 21:31-35"),
        E(57, 57, "c. AD 57", "Roman soldiers carried Paul up the steps of the barracks to rescue him from the crowd, and from the steps he asked to speak to the people.", "Acts 21:34-40")]),
      P("Pool of Siloam", 31.7705, 35.2350, "Jerusalem, southern end of the City of David", [
        E(-701, -701, "c. 701 BC", "The pool received water from the Gihon spring through Hezekiah's tunnel.", "2 Kings 20:20; Isaiah 22:11"),
        E(30, 33, "c. AD 30–33", "Jesus put mud on the eyes of a man born blind and told him to wash in the Pool of Siloam. He went, washed, and came back seeing.", "John 9:1-11")]),
      P("Pool of Bethesda", 31.7814, 35.2362, "Jerusalem, north of the Temple Mount", [
        E(30, 33, "c. AD 30–33", "Beside the pool with five colonnades, where many sick people lay, Jesus told a man who had been disabled for thirty-eight years to get up, pick up his mat and walk, and the man was healed at once.", "John 5:1-9")]),
      P("Garden of Gethsemane", 31.7794, 35.2397, "Jerusalem, foot of the Mount of Olives", [
        E(33, 33, "c. AD 33", "After the Last Supper Jesus went with his disciples to Gethsemane, an olive grove across the Kidron Valley, and prayed in agony while his disciples slept. Judas arrived with a crowd and betrayed him with a kiss.", "Matthew 26:36-50; John 18:1-3")]),
      P("Golgotha (Calvary)", 31.7784, 35.2296, "Jerusalem, outside the city wall (traditional site)", [
        E(33, 33, "c. AD 33", "Jesus was led to the place called Golgotha, which means Place of the Skull, and crucified there between two criminals.", "Matthew 27:33-35; John 19:17-18"),
        E(33, 33, "c. AD 33", "Near the place of crucifixion was a garden with a new tomb, where Joseph of Arimathea and Nicodemus laid Jesus' body.", "John 19:41-42")]),
      P("Upper Room (Mount Zion)", 31.7717, 35.2290, "Jerusalem, southwestern hill (traditional site)", [
        E(33, 33, "c. AD 33", "Jesus sent Peter and John to prepare the Passover in a large upper room, and there he shared the Last Supper with the twelve and instituted the Lord's Supper.", "Luke 22:7-20"),
        E(33, 33, "c. AD 33", "After the ascension the apostles stayed in an upstairs room, devoting themselves to prayer, and on the day of Pentecost they were all together in one place.", "Acts 1:13-14; Acts 2:1-4")]),
      P("Kidron Valley", 31.7745, 35.2382, "Jerusalem, between the city and the Mount of Olives", [
        E(-970, -970, "c. 970 BC", "David crossed the Kidron Valley weeping as he fled from Absalom.", "2 Samuel 15:23"),
        E(-620, -620, "c. 620 BC", "King Josiah burned the Asherah pole from the Temple in the Kidron Valley during his reforms.", "2 Kings 23:6"),
        E(33, 33, "c. AD 33", "After the Last Supper Jesus crossed the Kidron Valley with his disciples to the garden on the other side.", "John 18:1")]),
      P("Mount of Olives", 31.7780, 35.2445, "Jerusalem, east of the Kidron Valley", [
        E(30, 33, "c. AD 30–33", "Jesus often went out to the Mount of Olives and taught his disciples there about the end of the age.", "Luke 21:37; Matthew 24:3"),
        E(33, 33, "c. AD 33", "Jesus rode into Jerusalem from the Mount of Olives as the crowds spread their cloaks on the road, and later he wept over the city.", "Luke 19:29-41"),
        E(33, 33, "c. AD 33", "After his resurrection Jesus led his disciples out to the vicinity of Bethany on the Mount of Olives and was taken up into heaven.", "Luke 24:50-51; Acts 1:9-12")])
    ],
    routes: [
      { name: "Old City walls of Jerusalem (outline)", color: "#f6d365", loop: true,
        stops: ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w10", "w11", "w12"],
        via: { w1: [31.78340, 35.22980], w2: [31.78330, 35.23380], w3: [31.78130, 35.23720], w4: [31.77940, 35.23820],
          w5: [31.77690, 35.23740], w6: [31.77470, 35.23680], w7: [31.77270, 35.23430], w8: [31.77160, 35.23190],
          w9: [31.77220, 35.22930], w10: [31.77430, 35.22730], w11: [31.77680, 35.22750], w12: [31.78050, 35.22860] } }
    ]
  });

  L({
    key: "be-pentecost", name: "Peoples Present at Pentecost (Acts 2)", group: "bible-era-6", color: "#ff9f43",
    desc: "The nations and regions named in Acts 2:9-11, whose Jewish pilgrims and converts were in Jerusalem for Pentecost and heard the apostles speaking in their own languages. Pins mark all fifteen: Parthia, Media, Elam, Mesopotamia, Judea, Cappadocia, Pontus, Asia, Phrygia, Pamphylia, Egypt, Libya near Cyrene, Rome, Crete and Arabia, plus Jerusalem where they had gathered. Route lines run from each homeland to Jerusalem. Each pin card gives the date, who came from there, and the Scripture reference.",
    credit: "Pentecost is dated to AD 30 or AD 33 depending on the year of the crucifixion. Pins mark a representative place within each ancient region.",
    pins: [
      P("Parthia", 36.4000, 59.0000, "Parthian Empire, northeast Iran", [
        E(30, 33, "AD 30 / 33", "Parthians, from the empire east of Mesopotamia, were among the devout Jews in Jerusalem who heard the apostles declaring the wonders of God in their own language.", "Acts 2:5, 9-11")]),
      P("Media", 34.8000, 48.5100, "Media, western Iran (Ecbatana)", [
        E(30, 33, "AD 30 / 33", "Medes, from the highlands of western Iran, were in the crowd at Pentecost and heard the Galilean disciples speaking in their own tongue.", "Acts 2:7-9")]),
      P("Elam", 32.1900, 48.2600, "Elam, southwest Iran (Susa)", [
        E(30, 33, "AD 30 / 33", "Elamites, from the land around Susa east of the Tigris, were among those amazed to hear their own language spoken by the apostles.", "Acts 2:7-9")]),
      P("Mesopotamia", 32.5400, 44.4200, "Between the Tigris and Euphrates (Babylon)", [
        E(30, 33, "AD 30 / 33", "Residents of Mesopotamia, where many Jewish families had lived since the Babylonian exile, were in Jerusalem for the feast and heard the message in their own language.", "Acts 2:5, 9")]),
      P("Judea", 31.7050, 35.2030, "Judea (shown near Bethlehem)", [
        E(30, 33, "AD 30 / 33", "Residents of Judea were listed among the peoples who heard the wonders of God in their own language.", "Acts 2:9-11")]),
      P("Cappadocia", 38.7200, 35.4900, "Central Asia Minor (Caesarea Mazaca)", [
        E(30, 33, "AD 30 / 33", "People from Cappadocia, the highland region of central Asia Minor, were in Jerusalem and heard the apostles speak in their own language.", "Acts 2:9")]),
      P("Pontus", 41.2900, 36.3300, "Southern Black Sea coast (Amisus)", [
        E(30, 33, "AD 30 / 33", "People from Pontus, along the southern shore of the Black Sea, were among the devout Jews gathered in Jerusalem at Pentecost.", "Acts 2:5, 9")]),
      P("Asia", 37.9410, 27.3410, "Roman province of Asia, western Asia Minor (Ephesus)", [
        E(30, 33, "AD 30 / 33", "People from Asia, the Roman province in western Asia Minor with Ephesus as its leading city, were present and heard the message in their own tongue.", "Acts 2:9")]),
      P("Phrygia", 38.7500, 30.5500, "Central-western Asia Minor", [
        E(30, 33, "AD 30 / 33", "People from Phrygia, inland in western Asia Minor, were among the crowd that heard the apostles in their own language.", "Acts 2:9-10")]),
      P("Pamphylia", 36.9600, 30.8500, "Southern coast of Asia Minor (Perga)", [
        E(30, 33, "AD 30 / 33", "People from Pamphylia, on the southern coast of Asia Minor, were in Jerusalem for Pentecost and heard the wonders of God.", "Acts 2:10-11")]),
      P("Egypt", 31.2000, 29.9200, "Nile Delta and Alexandria", [
        E(30, 33, "AD 30 / 33", "People from Egypt, where a large Jewish community lived in Alexandria, were among those who heard the apostles in their own language.", "Acts 2:10")]),
      P("Libya near Cyrene", 32.8200, 21.8600, "Cyrenaica, North Africa (Cyrene)", [
        E(30, 33, "AD 30 / 33", "People from the parts of Libya near Cyrene, in North Africa west of Egypt, were in Jerusalem and heard the message in their own tongue.", "Acts 2:10")]),
      P("Rome", 41.8900, 12.4900, "Italy", [
        E(30, 33, "AD 30 / 33", "Visitors from Rome, both Jews and converts to Judaism, were in Jerusalem and heard the apostles declaring the wonders of God.", "Acts 2:10-11")]),
      P("Crete", 35.3000, 25.1600, "Island of Crete", [
        E(30, 33, "AD 30 / 33", "Cretans, from the island of Crete in the Mediterranean, were named among those who heard the apostles in their own language.", "Acts 2:11")]),
      P("Arabia", 30.3300, 35.4400, "Nabataean Arabia (Petra)", [
        E(30, 33, "AD 30 / 33", "Arabs, from the Nabataean kingdom southeast of Judea, were among those who heard the apostles declaring the wonders of God in their own language.", "Acts 2:11")]),
      P("Jerusalem (Pentecost gathering)", 31.7767, 35.2345, "Judea", [
        E(30, 33, "AD 30 / 33", "Devout Jews from every nation under heaven were staying in Jerusalem for Pentecost. When the Holy Spirit came, the apostles began to speak in other tongues, and the crowd was amazed that each one heard them in his own native language. Peter preached, and about three thousand people were baptized that day.", "Acts 2:1-12, 14, 41")])
    ],
    routes: [
      { name: "Parthia to Jerusalem", color: "#ff9f43", stops: ["Parthia", "Jerusalem (Pentecost gathering)"] },
      { name: "Media to Jerusalem", color: "#ff9f43", stops: ["Media", "Jerusalem (Pentecost gathering)"] },
      { name: "Elam to Jerusalem", color: "#ff9f43", stops: ["Elam", "Jerusalem (Pentecost gathering)"] },
      { name: "Mesopotamia to Jerusalem", color: "#ff9f43", stops: ["Mesopotamia", "Jerusalem (Pentecost gathering)"] },
      { name: "Judea to Jerusalem", color: "#ffb86b", stops: ["Judea", "Jerusalem (Pentecost gathering)"] },
      { name: "Cappadocia to Jerusalem", color: "#ff9f43", stops: ["Cappadocia", "Jerusalem (Pentecost gathering)"] },
      { name: "Pontus to Jerusalem", color: "#ff9f43", stops: ["Pontus", "Jerusalem (Pentecost gathering)"] },
      { name: "Asia to Jerusalem", color: "#ff9f43", stops: ["Asia", "Jerusalem (Pentecost gathering)"] },
      { name: "Phrygia to Jerusalem", color: "#ff9f43", stops: ["Phrygia", "Jerusalem (Pentecost gathering)"] },
      { name: "Pamphylia to Jerusalem", color: "#ff9f43", stops: ["Pamphylia", "Jerusalem (Pentecost gathering)"] },
      { name: "Egypt to Jerusalem", color: "#ff9f43", stops: ["Egypt", "Jerusalem (Pentecost gathering)"] },
      { name: "Libya near Cyrene to Jerusalem", color: "#ff9f43", stops: ["Libya near Cyrene", "Jerusalem (Pentecost gathering)"] },
      { name: "Rome to Jerusalem", color: "#ff9f43", stops: ["Rome", "Jerusalem (Pentecost gathering)"] },
      { name: "Crete to Jerusalem", color: "#ff9f43", stops: ["Crete", "Jerusalem (Pentecost gathering)"] },
      { name: "Arabia to Jerusalem", color: "#ffb86b", stops: ["Arabia", "Jerusalem (Pentecost gathering)"] }
    ]
  });

  // ================================================================== GS-255 EXPANDED ERAS & STANDALONE LAYERS
  // Earliest era (c. 4000–2100 BC), bridge era (586–5 BC), and five standalone layers.
  // All summaries are original and plain text only (zero outbound links). Every pin has numeric dates.

  L({
    key: "be-creation-eden", name: "Creation, Eden & Early Rivers", group: "bible-era-0", color: "#4ecdc4",
    desc: "Early Genesis geography showing the traditional Mesopotamian region of the Garden of Eden, the Tigris and Euphrates rivers, the traditional basins associated with the Pishon and Gihon, and the Land of Nod east of Eden. Each pin carries an approximate traditional date and Scripture references.",
    credit: "Locations of Eden, Pishon, Gihon, and Nod are traditional proposals based on Genesis 2–4; dates follow traditional biblical chronology.",
    pins: [
      P("Garden of Eden (traditional region)", 31.0000, 47.4400, "Lower Mesopotamia (near Tigris–Euphrates confluence)", [
        E(-4000, -4000, "c. 4000 BC", "God plants a garden in Eden in the east and places Adam and Eve there to tend and keep it. After they eat from the forbidden tree, they are sent out of the garden.", "Genesis 2:8-15; Genesis 3:1-24")]),
      P("Tigris River (Hiddekel)", 33.3150, 44.3660, "Mesopotamia (modern Iraq)", [
        E(-4000, -4000, "c. 4000 BC", "Named in Genesis as the third river flowing from Eden, running east of Assyria. Later Daniel receives a vision beside the banks of the great river Tigris.", "Genesis 2:14; Daniel 10:4")]),
      P("Euphrates River", 32.5360, 44.4210, "Mesopotamia (modern Iraq & Syria)", [
        E(-4000, -4000, "c. 4000 BC", "Named in Genesis as the fourth river associated with Eden, and later set as the northeastern boundary of the land promised to Abraham's descendants.", "Genesis 2:14; Genesis 15:18; Deuteronomy 1:7")]),
      P("Havilah & Pishon Region (traditional)", 29.5000, 45.5000, "Northern Arabia / dry river basin", [
        E(-4000, -4000, "c. 4000 BC", "Genesis describes the Pishon river winding through the whole land of Havilah, a region noted for gold, aromatic resin, and onyx stone.", "Genesis 2:11-12")]),
      P("Cush & Gihon Region (traditional)", 31.3200, 48.6700, "Eastern Mesopotamian / Khuzestan basin", [
        E(-4000, -4000, "c. 4000 BC", "Genesis names the Gihon as the second river flowing from Eden, winding through the land of Cush.", "Genesis 2:13")]),
      P("Land of Nod (East of Eden)", 32.0000, 49.0000, "East of Eden (traditional)", [
        E(-3870, -3800, "c. 3870 BC", "After killing his brother Abel, Cain leaves the LORD's presence and settles in the Land of Nod, meaning wandering, east of Eden.", "Genesis 4:1-16")]),
      P("City of Enoch & Early Generations", 31.8000, 49.5000, "Land of Nod (traditional)", [
        E(-3800, -3000, "c. 3800–3000 BC", "Cain builds the first city named in Scripture and calls it Enoch after his son. Through Seth's line, people begin calling on the name of the LORD, and Enoch walks faithfully with God.", "Genesis 4:17-26; Genesis 5:1-32")])
    ],
    routes: [
      { name: "Tigris river corridor", color: "#4ecdc4", stops: ["Tigris River (Hiddekel)", "Garden of Eden (traditional region)"] },
      { name: "Euphrates river corridor", color: "#80ed99", stops: ["Euphrates River", "Garden of Eden (traditional region)"] },
      { name: "Cain's exile east of Eden", color: "#f4a261", stops: ["Garden of Eden (traditional region)", "Land of Nod (East of Eden)", "City of Enoch & Early Generations"] }
    ]
  });

  L({
    key: "be-flood-babel", name: "Noah's Flood, Babel & Table of Nations", group: "bible-era-0", color: "#5fa8d3",
    desc: "From the Mountains of Ararat where Noah's ark came to rest, to the Plain of Shinar and the Tower of Babel, and the post-Flood Table of Nations tracing the dispersion of the descendants of Shem, Ham, and Japheth across the ancient world. Route lines radiate from Ararat and Babel.",
    credit: "Dates are approximate and follow the traditional chronology of Genesis 8–11.",
    pins: [
      P("Mountains of Ararat", 39.7024, 44.2991, "Eastern Anatolia (modern Turkey)", [
        E(-2348, -2348, "c. 2348 BC", "As the waters of the great Flood recede, Noah's ark comes to rest on the mountains of Ararat. Noah builds an altar, and God sets the rainbow in the clouds as the sign of His covenant.", "Genesis 8:1-22; Genesis 9:1-17")]),
      P("Plain of Shinar & Tower of Babel", 32.5363, 44.4208, "Southern Mesopotamia (modern Iraq)", [
        E(-2242, -2200, "c. 2242–2200 BC", "Humanity settles on a plain in Shinar and builds a city and a tower reaching to the heavens. The LORD confuses their language and scatters them across the whole earth.", "Genesis 10:10; Genesis 11:1-9")]),
      P("Asshur (Assyria — Shem)", 35.4567, 43.2606, "Northern Mesopotamia (modern Iraq)", [
        E(-2200, -2150, "c. 2200–2150 BC", "Settled by descendants of Shem along the upper Tigris, where early cities including Nineveh and Asshur are founded.", "Genesis 10:11, 22")]),
      P("Elam (Shem)", 32.1890, 48.2430, "Southwestern Iran", [
        E(-2200, -2150, "c. 2200–2150 BC", "Elam, firstborn son of Shem listed in the Table of Nations, settles the plains and highlands east of the lower Tigris.", "Genesis 10:22; Genesis 14:1")]),
      P("Aram (Syria — Shem)", 33.5130, 36.2920, "Syria", [
        E(-2200, -2150, "c. 2200–2150 BC", "Descendants of Shem's son Aram settle the region of Syria and upper Mesopotamia, giving rise to the Aramean peoples.", "Genesis 10:22-23")]),
      P("Canaan (Ham)", 31.7767, 35.2345, "Levant", [
        E(-2200, -2150, "c. 2200–2150 BC", "Descendants of Ham's son Canaan settle the coastal plain and hill country stretching from Sidon down toward Gaza and the Dead Sea.", "Genesis 10:6, 15-19")]),
      P("Mizraim (Egypt — Ham)", 30.0444, 31.2357, "Nile Valley (Egypt)", [
        E(-2200, -2150, "c. 2200–2150 BC", "Mizraim, son of Ham, is the Hebrew name for Egypt, settled along the fertile Nile delta and valley.", "Genesis 10:6, 13-14")]),
      P("Cush (Upper Nile — Ham)", 16.9380, 33.7490, "Nubia / Upper Nile (modern Sudan)", [
        E(-2200, -2150, "c. 2200–2150 BC", "Cush, eldest son of Ham, is associated with the lands south of Egypt along the upper Nile.", "Genesis 10:6-8")]),
      P("Gomer & Tubal (Anatolia — Japheth)", 39.9334, 32.8597, "Central Anatolia (modern Turkey)", [
        E(-2200, -2150, "c. 2200–2150 BC", "Descendants of Japheth's sons Gomer and Tubal settle north and west of Ararat across Anatolia and the Black Sea coastlands.", "Genesis 10:2-3; Ezekiel 38:2-6")]),
      P("Madai (Media — Japheth)", 34.7990, 48.5150, "Northwestern Iran", [
        E(-2200, -2150, "c. 2200–2150 BC", "Madai, son of Japheth, settles the Iranian plateau east of the Zagros Mountains, becoming the forefather of the Medes.", "Genesis 10:2")]),
      P("Javan (Greece — Japheth)", 37.9838, 23.7275, "Aegean & Greece", [
        E(-2200, -2150, "c. 2200–2150 BC", "Javan, son of Japheth, settles the Ionian coastlands and Aegean islands, the biblical name for Greece.", "Genesis 10:2, 4-5")]),
      P("Tarshish (Western Mediterranean — Japheth)", 36.5271, -6.2886, "Far western Mediterranean (traditional Spain)", [
        E(-2200, -2150, "c. 2200–2150 BC", "Listed among the coastland peoples descended from Javan, Tarshish represents the far western edge of the known maritime world.", "Genesis 10:4; Jonah 1:3")])
    ],
    routes: [
      { name: "Ararat to Shinar (Babel)", color: "#ffffff", stops: ["Mountains of Ararat", "Asshur (Assyria — Shem)", "Plain of Shinar & Tower of Babel"] },
      { name: "Shem's descendants (Elam, Asshur, Aram)", color: "#ffd166", stops: ["Elam (Shem)", "Plain of Shinar & Tower of Babel", "Asshur (Assyria — Shem)", "Aram (Syria — Shem)"] },
      { name: "Ham's descendants (Canaan, Egypt, Cush)", color: "#ff7f50", stops: ["Plain of Shinar & Tower of Babel", "Canaan (Ham)", "Mizraim (Egypt — Ham)", "Cush (Upper Nile — Ham)"] },
      { name: "Japheth's descendants (Anatolia, Greece, Tarshish)", color: "#5fa8d3", stops: ["Madai (Media — Japheth)", "Mountains of Ararat", "Gomer & Tubal (Anatolia — Japheth)", "Javan (Greece — Japheth)", "Tarshish (Western Mediterranean — Japheth)"] }
    ]
  });

  L({
    key: "be-return-exile", name: "Return from Exile (Ezra, Nehemiah & Esther)", group: "bible-era-5", color: "#f4a261",
    desc: "The Persian-era return of Jewish exiles to Judea after Cyrus's decree in 538 BC, the preservation of the Jewish people in Susa under Queen Esther, Ezra's teaching mission, and Nehemiah's rebuilding of Jerusalem's walls. Route lines trace the return journeys from Babylon and Susa.",
    credit: "Dates follow the reigns of Persian kings Cyrus, Darius I, Xerxes (Ahasuerus), and Artaxerxes I.",
    pins: [
      P("Babylon (Cyrus's Decree)", 32.5363, 44.4208, "Babylonia (modern Iraq)", [
        E(-538, -538, "538 BC", "In his first year as ruler over Babylon, King Cyrus issues a decree allowing Jewish exiles to return to Jerusalem and rebuild the Temple of the LORD.", "Ezra 1:1-11; 2 Chronicles 36:22-23"),
        E(-458, -458, "458 BC", "Ezra the scribe receives a letter from King Artaxerxes and gathers a second wave of exiles to return to Jerusalem and teach the Law.", "Ezra 7:1-10")]),
      P("Ahava Canal", 33.6400, 42.8200, "Euphrates valley, Babylonia", [
        E(-458, -458, "458 BC", "Ezra assembles the returning exiles by the canal flowing toward Ahava, proclaims a fast, and prays for God's protection on the long journey to Jerusalem.", "Ezra 8:15-31")]),
      P("Ecbatana (Achmetha)", 34.7990, 48.5150, "Media (modern Iran)", [
        E(-520, -520, "c. 520 BC", "When local officials challenge the rebuilding of the Temple, King Darius searches the royal archives and finds Cyrus's original scroll in the fortress of Ecbatana, confirming the decree.", "Ezra 6:1-12")]),
      P("Susa (Shushan — Esther & Nehemiah)", 32.1890, 48.2430, "Persia (modern Iran)", [
        E(-483, -473, "c. 483–473 BC", "In the winter citadel of Susa, Esther becomes queen to King Xerxes. At Mordecai's urging she risks her life to foil Haman's plot, delivering the Jewish people across the empire and establishing Purim.", "Esther 1:1-2; Esther 4:14; Esther 8-9"),
        E(-445, -444, "445–444 BC", "Serving as cupbearer to King Artaxerxes in Susa, Nehemiah hears that Jerusalem's walls lie in ruins, prays, and receives royal permission and letters to go rebuild the city.", "Nehemiah 1:1-2:8")]),
      P("Carchemish (Euphrates Crossing)", 36.8300, 38.0150, "Upper Euphrates", [
        E(-537, -444, "c. 537–444 BC", "Returning caravans under Zerubbabel, Ezra, and Nehemiah follow the Fertile Crescent north along the Euphrates before turning southwest toward Syria and Judea.", "Ezra 1:11; Ezra 8:31; Nehemiah 2:7-9")]),
      P("Damascus (Province Beyond the River)", 33.5130, 36.2920, "Syria", [
        E(-444, -444, "444 BC", "Nehemiah travels with a royal cavalry escort and delivers King Artaxerxes's letters to the governors of the province Beyond the River.", "Nehemiah 2:7-9")]),
      P("Samaria (Opposition to Rebuilding)", 32.2760, 35.1950, "Samaria", [
        E(-536, -444, "c. 536–444 BC", "Adversaries in Samaria and neighboring districts, later led by Sanballat and Tobiah, oppose the rebuilding of both the Temple and Jerusalem's walls.", "Ezra 4:1-24; Nehemiah 4:1-8")]),
      P("Jerusalem (Rebuilt Temple & Walls)", 31.7767, 35.2345, "Yehud / Judea", [
        E(-537, -516, "537–516 BC", "Zerubbabel and Jeshua rebuild the altar and lay the Temple foundation. Encouraged by the prophets Haggai and Zechariah, the Second Temple is completed and dedicated in 516 BC.", "Ezra 3:1-13; Ezra 6:14-18; Haggai 1-2; Zechariah 1-8"),
        E(-520, -516, "520–516 BC", "Study note: Haggai preached in 520 BC, in the second year of King Darius, urging the returned exiles to stop caring only for their own houses and to rebuild the LORD's house. He promised, ”The glory of this latter house shall be greater than of the former.“ Zechariah, his contemporary, encouraged the builders with night visions and promised that Zerubbabel would finish the Temple, and he foretold a humble king coming to Zion ”riding upon an ass.“", "Haggai 1:1-8; Haggai 2:9; Zechariah 4:9; Zechariah 9:9"),
        E(-458, -458, "458 BC", "Ezra arrives in Jerusalem, leads the people in confession, and restores public instruction in the Law of Moses.", "Ezra 7:8-10; Ezra 9-10"),
        E(-444, -444, "444 BC", "Nehemiah inspects the broken walls by night and organizes the families to rebuild Jerusalem's walls in fifty-two days, followed by Ezra's public reading of the Law.", "Nehemiah 2:11-6:16; Nehemiah 8:1-12")])
    ],
    routes: [
      { name: "Zerubbabel & Ezra return from Babylon", color: "#f4a261", stops: ["Babylon (Cyrus's Decree)", "Ahava Canal", "Carchemish (Euphrates Crossing)", "Damascus (Province Beyond the River)", "Jerusalem (Rebuilt Temple & Walls)"] },
      { name: "Nehemiah's journey from Susa", color: "#e9c46a", stops: ["Susa (Shushan — Esther & Nehemiah)", "Babylon (Cyrus's Decree)", "Carchemish (Euphrates Crossing)", "Damascus (Province Beyond the River)", "Jerusalem (Rebuilt Temple & Walls)"] }
    ]
  });

  L({
    key: "be-world-empires", name: "Biblical World Empires", group: "bible-era-5", color: "#e76f51",
    desc: "Key capitals and strategic centers of the five great empires that shaped Old and New Testament history: Neo-Assyrian, Neo-Babylonian, Medo-Persian, Greek (Alexander the Great), and Roman. Route lines trace Alexander's eastward campaign and Roman expansion into Judea.",
    credit: "Dates reflect the major biblical periods of each empire from the eighth century BC to the early first century AD.",
    pins: [
      P("Assur (Assyrian Heartland)", 35.4567, 43.2606, "Assyria (modern Iraq)", [
        E(-745, -612, "c. 745–612 BC", "Ancient religious capital of the Neo-Assyrian Empire, whose kings Tiglath-Pileser III, Shalmaneser V, and Sargon II conquered the northern kingdom of Israel.", "2 Kings 15:19-29; Isaiah 10:5-12")]),
      P("Nineveh (Neo-Assyrian Capital)", 36.3590, 43.1530, "Assyria (modern Iraq)", [
        E(-722, -612, "722–612 BC", "Great royal capital of Sennacherib and the Neo-Assyrian Empire, to which Jonah earlier preached and whose fall in 612 BC was foretold by Nahum and Zephaniah.", "2 Kings 17:6; 2 Kings 19:36; Nahum 1-3")]),
      P("Babylon (Neo-Babylonian Capital)", 32.5363, 44.4208, "Babylonia (modern Iraq)", [
        E(-605, -539, "605–539 BC", "Capital of Nebuchadnezzar's Neo-Babylonian Empire, represented by the head of gold in Daniel's vision. Babylon destroyed Jerusalem in 586 BC and fell to Persia in 539 BC.", "Daniel 2:37-38; Daniel 4:30; Daniel 5:30-31")]),
      P("Susa (Persian Winter Capital)", 32.1890, 48.2430, "Persia (modern Iran)", [
        E(-539, -330, "539–330 BC", "Administrative winter capital of the Medo-Persian Empire, the setting for the Book of Esther, Nehemiah's service, and Daniel's vision of the ram and goat.", "Daniel 8:2, 20; Esther 1:2; Nehemiah 1:1")]),
      P("Persepolis (Persian Ceremonial Capital)", 29.9352, 52.8916, "Persia (modern Iran)", [
        E(-518, -330, "518–330 BC", "Grand ceremonial capital built by Darius I and Xerxes at the heart of the Persian Empire, which ruled from India to Cush until conquered by Alexander the Great.", "Daniel 2:39; Esther 1:1; Ezra 1:1-4")]),
      P("Pella (Macedonia — Alexander's Capital)", 40.7600, 22.5260, "Macedonia (modern Greece)", [
        E(-336, -323, "336–323 BC", "Royal seat of Macedonia from which Alexander the Great launched the Greek conquest of the Persian Empire, fulfilling Daniel's prophecy of the swift goat from the west.", "Daniel 8:5-8, 21; Daniel 11:3-4")]),
      P("Issus (Alexander Defeats Persia)", 36.8380, 36.1650, "Cilicia (modern Turkey)", [
        E(-333, -333, "333 BC", "Alexander defeats King Darius III of Persia at the Battle of Issus, opening Syria, Phoenicia, Judea, and Egypt to Greek rule.", "Daniel 8:5-7")]),
      P("Tyre (Alexander's Siege)", 33.2705, 35.1966, "Phoenicia (modern Lebanon)", [
        E(-332, -332, "332 BC", "Alexander builds a stone causeway from the mainland ruins of Old Tyre to capture the island fortress after a seven-month siege.", "Ezekiel 26:3-14; Zechariah 9:3-4")]),
      P("Alexandria (Ptolemaic Center & Septuagint)", 31.2001, 29.9187, "Egypt", [
        E(-331, -250, "c. 331–250 BC", "Founded by Alexander the Great in 331 BC, Alexandria becomes the capital of Ptolemaic Egypt and home to a large Jewish community where the Hebrew Scriptures are translated into Greek (the Septuagint).", "Daniel 11:4-5; Acts 18:24")]),
      P("Gaugamela (Fall of Persia)", 36.3600, 43.2500, "Northern Mesopotamia (modern Iraq)", [
        E(-331, -331, "331 BC", "Alexander's decisive victory over Darius III near ancient Nineveh brings the Persian Empire to an end and spreads Greek language and culture across the Near East.", "Daniel 8:5-8, 20-21")]),
      P("Antioch on the Orontes (Seleucid & Roman East)", 36.2000, 36.1600, "Syria", [
        E(-300, -64, "c. 300–64 BC", "Founded by Seleucus I, Antioch serves as the western capital of the Seleucid Empire and later as the third-largest city of the Roman Empire and a launchpad for the early church.", "Daniel 11:6-31; Acts 11:19-26")]),
      P("Rome (Roman Empire Capital)", 41.9028, 12.4964, "Italy", [
        E(-63, 14, "63 BC – AD 14", "Capital of the Roman Republic and Empire. Pompey brings Judea under Roman control in 63 BC, and Caesar Augustus issues the census decree at the time of Jesus's birth.", "Daniel 2:40; Daniel 7:7; Luke 2:1; Acts 28:16")]),
      P("Caesarea Maritima (Roman Seat in Judea)", 32.5000, 34.8900, "Judean coast", [
        E(-22, 14, "c. 22 BC – AD 14", "Deep-water harbor city built by Herod the Great in honor of Augustus, serving as the administrative headquarters of the Roman governors of Judea.", "Luke 3:1; Acts 23:23-33; Acts 25:1-12")])
    ],
    routes: [
      { name: "Alexander the Great's campaign (334–330 BC)", color: "#ffd166", stops: ["Pella (Macedonia — Alexander's Capital)", "Issus (Alexander Defeats Persia)", "Tyre (Alexander's Siege)", "Alexandria (Ptolemaic Center & Septuagint)", "Gaugamela (Fall of Persia)", "Babylon (Neo-Babylonian Capital)", "Susa (Persian Winter Capital)", "Persepolis (Persian Ceremonial Capital)"] },
      { name: "Roman expansion into the eastern Mediterranean", color: "#e76f51", stops: ["Rome (Roman Empire Capital)", "Antioch on the Orontes (Seleucid & Roman East)", "Caesarea Maritima (Roman Seat in Judea)"] }
    ]
  });

  L({
    key: "be-maccabees-herod", name: "Maccabees & Israel under Herod the Great", group: "bible-era-5", color: "#9b5de5",
    desc: "The intertestamental bridge between the Old and New Testaments: the Maccabean revolt against Seleucid oppression, the rededication of the Jerusalem Temple (Hanukkah), the Qumran community, and the fortresses, cities, and tetrarchies of Herod the Great.",
    credit: "Dates reflect the Maccabean uprising (167–164 BC) and the reign of Herod the Great (37–4 BC).",
    pins: [
      P("Modi'in (Maccabean Revolt Begins)", 31.9077, 34.9960, "Judean foothills", [
        E(-167, -167, "167 BC", "When Seleucid king Antiochus IV Epiphanes outlaws Jewish worship and defiles the Temple, the priest Mattathias and his sons ignite the Maccabean revolt at Modi'in.", "Daniel 11:31-35")]),
      P("Beth-horon (Judas Maccabeus Victory)", 31.8760, 35.1150, "Ascent northwest of Jerusalem", [
        E(-166, -166, "166 BC", "Judas Maccabeus ambushes and defeats a larger Seleucid army on the steep mountain pass of Beth-horon.", "Daniel 11:32-34")]),
      P("Emmaus (Maccabean Victory)", 31.8390, 34.9890, "Shephelah", [
        E(-165, -165, "165 BC", "Judas Maccabeus outmaneuvers the Seleucid commanders near Emmaus, clearing the road to liberate Jerusalem.", "Daniel 11:32-34")]),
      P("Jerusalem Temple (Rededication & Herod's Expansion)", 31.7781, 35.2354, "Jerusalem", [
        E(-164, -164, "164 BC", "Judas Maccabeus cleanses and rededicates the Temple on 25 Kislev, instituting the Feast of Dedication (Hanukkah), which Jesus later attends in winter.", "John 10:22; Daniel 8:14; Daniel 11:31"),
        E(-20, -4, "20–4 BC", "Herod the Great launches a massive renovation of the Temple Mount and sanctuary, creating the grand complex standing during the ministry of Jesus.", "John 2:20; Mark 13:1")]),
      P("Qumran (Dead Sea Scrolls Community)", 31.7414, 35.4590, "Northwest shore of the Dead Sea", [
        E(-150, -4, "c. 150–4 BC", "A desert scribal community settles near the Dead Sea and copies Hebrew biblical scrolls, preserving ancient manuscripts of Isaiah and other Old Testament books.", "Isaiah 40:3; Luke 1:80")]),
      P("Masada (Herod's Desert Fortress)", 31.3156, 35.3536, "Judean wilderness overlooking the Dead Sea", [
        E(-37, -31, "c. 37–31 BC", "Herod fortifies this sheer desert plateau with palaces, storerooms, and cisterns as a refuge against rivals.", "Matthew 2:1-3")]),
      P("Sebaste (Herod's Rebuilt Samaria)", 32.2760, 35.1950, "Samaria", [
        E(-27, -25, "c. 27–25 BC", "Herod rebuilds ancient Samaria as a Greco-Roman city named Sebaste in honor of Emperor Augustus.", "Acts 8:5")]),
      P("Herodium (Herod's Fortress & Tomb)", 31.6658, 35.2417, "Hill south of Bethlehem", [
        E(-23, -4, "23–4 BC", "Herod constructs a fortified palace atop an artificially heightened hill overlooking Bethlehem, where he is buried after his death in 4 BC.", "Matthew 2:1-19")]),
      P("Caesarea Maritima (Herod's Harbor City)", 32.5000, 34.8900, "Mediterranean coast", [
        E(-22, -10, "22–10 BC", "Herod builds a monumental artificial port and Roman-style city on the coast, linking Judea to Mediterranean trade and imperial administration.", "Acts 10:1; Acts 12:19-23")]),
      P("Jericho (Herod's Winter Palace)", 31.8530, 35.4420, "Jordan Valley", [
        E(-30, -4, "c. 30–4 BC", "Herod maintains opulent winter palaces in the warm oasis of Jericho and dies here shortly after the birth of Jesus.", "Matthew 2:19; Luke 19:1")]),
      P("Caesarea Philippi (Tetrarchy of Philip)", 33.2480, 35.6940, "Foot of Mount Hermon", [
        E(-4, -4, "4 BC", "After Herod's death his kingdom is divided among his sons: Archelaus in Judea, Herod Antipas in Galilee and Perea, and Philip in the northeast around Caesarea Philippi.", "Matthew 2:22; Luke 3:1; Matthew 16:13")])
    ],
    routes: [
      { name: "Maccabean advance to Jerusalem (167–164 BC)", color: "#c77dff", stops: ["Modi'in (Maccabean Revolt Begins)", "Beth-horon (Judas Maccabeus Victory)", "Emmaus (Maccabean Victory)", "Jerusalem Temple (Rededication & Herod's Expansion)"] }
    ]
  });

  L({
    key: "be-bible-books", name: "Where Books of the Bible Were Written", group: "bible-era-6", color: "#00bbf9",
    desc: "Key locations across the ancient world where Old and New Testament books were written—from Sinai and Jerusalem to Babylon, Susa, Corinth, Ephesus, Rome, and the island of Patmos. Each pin gives approximate composition dates and Scripture references.",
    credit: "Composition places and dates follow traditional biblical scholarship and internal evidence from Scripture.",
    pins: [
      P("Mount Sinai & Plains of Moab (Pentateuch)", 28.5392, 33.9750, "Sinai Peninsula & Moab", [
        E(-1446, -1406, "c. 1446–1406 BC", "Moses writes the five books of the Law—Genesis, Exodus, Leviticus, Numbers, and Deuteronomy—during the wilderness journey from Mount Sinai to the plains of Moab.", "Exodus 24:4; Deuteronomy 31:9, 24")]),
      P("Jerusalem (Psalms, Proverbs, Isaiah & James)", 31.7767, 35.2345, "Judea", [
        E(-1000, -700, "c. 1000–700 BC", "David, Solomon, and prophets such as Isaiah compose many Psalms, Proverbs, Ecclesiastes, Song of Songs, and prophetic scrolls in Jerusalem.", "Psalm 72:20; Proverbs 1:1; Isaiah 1:1"),
        E(45, 49, "c. AD 45–49", "James, the brother of Jesus and leader of the Jerusalem church, writes the Epistle of James to Jewish believers scattered among the nations.", "James 1:1; Acts 15:13"),
         E(45, 48, "c. AD 45–48", "Study note: James, the brother of Jesus and a leader of the Jerusalem church, wrote from Jerusalem around AD 45–48 to the twelve tribes scattered abroad. Many consider it the earliest New Testament letter. It is a practical letter about faith in action, teaching that faith without works is dead, warning against favoritism toward the rich, and urging believers to be doers of the word and not hearers only, to bridle the tongue, and to pray in times of trouble.", "James 1:1; James 1:22; James 2:1-5; James 2:14-17; James 5:13-16")]),
      P("Anathoth & Egypt (Jeremiah & Lamentations)", 31.8140, 35.2630, "Benjamin near Jerusalem", [
        E(-627, -585, "c. 627–585 BC", "Jeremiah dictates his prophecies to his scribe Baruch in Judah and composes Lamentations after Jerusalem falls, before continuing his ministry in Egypt.", "Jeremiah 1:1; Jeremiah 36:1-4; Lamentations 1:1")]),
      P("Babylon & Kebar Canal (Ezekiel & Daniel)", 32.5363, 44.4208, "Babylonia (modern Iraq)", [
        E(-593, -536, "c. 593–536 BC", "During the Babylonian exile, Ezekiel records his visions beside the Kebar River and Daniel writes his prophecies at the royal courts of Babylon.", "Ezekiel 1:1-3; Daniel 7:1; Daniel 10:1")]),
      P("Susa (Book of Esther)", 32.1890, 48.2430, "Persia (modern Iran)", [
        E(-470, -460, "c. 470–460 BC", "The account of Esther, Mordecai, and the deliverance of the Jewish people in Persia is recorded with detailed knowledge of the royal palace at Susa.", "Esther 1:1-2; Esther 9:20-32")]),
      P("Antioch of Syria (Galatians & Gospel of Matthew)", 36.2000, 36.1600, "Syria", [
        E(48, 60, "c. AD 48–60", "Paul likely writes Galatians from Antioch before the Jerusalem Council, and early tradition associates Antioch with the circulation of the Gospel of Matthew.", "Galatians 1:1-2; Acts 11:26; Matthew 1:1"),
        E(48, 60, "c. AD 48–60", "Study note: Paul wrote Galatians to churches he had founded in Galatia because teachers were insisting that Gentile believers must be circumcised and keep the law of Moses. He defended the gospel he had received from Christ and taught that people are justified by faith in Christ, not by works of the law.", "Galatians 1:6-12; Galatians 2:16; Galatians 3:1-5")]),
      P("Corinth (1 & 2 Thessalonians, Romans)", 37.9060, 22.8800, "Achaia (Greece)", [
        E(51, 57, "c. AD 51–57", "During his eighteen-month stay in Corinth Paul writes 1 and 2 Thessalonians, and on his later visit he dictates the Epistle to the Romans with Phoebe of Cenchreae carrying the letter.", "1 Thessalonians 1:1; Romans 16:1, 23"),
        E(51, 57, "c. AD 51–57", "Study note: Paul wrote 1 and 2 Thessalonians from Corinth during his second journey, soon after leaving Thessalonica, to encourage new believers facing persecution and to teach them about the Lord's return; in the second letter he corrected the claim that the day of the Lord had already come. He wrote Romans from Corinth near the end of his third journey, explaining the gospel of salvation by faith for Jew and Gentile and asking the Roman church to support his planned journey to Spain.", "1 Thessalonians 3:1-6; 2 Thessalonians 2:1-3; Romans 1:15-17; Romans 15:23-28")]),
      P("Ephesus (1 Corinthians, Gospel & Letters of John)", 37.9410, 27.3410, "Asia (modern Turkey)", [
        E(55, 55, "c. AD 55", "While ministering in Ephesus for nearly three years, Paul writes 1 Corinthians to address divisions and questions in the church at Corinth.", "1 Corinthians 16:8; Acts 19:8-10"),
        E(55, 55, "c. AD 55", "Study note: Paul wrote 1 Corinthians from Ephesus after hearing of quarrels in the church at Corinth, and he answered questions the Corinthians had sent him about marriage, food offered to idols, worship and the resurrection. The letter includes the well-known chapter on love (1 Corinthians 13) and Paul's summary of the gospel: Christ died for our sins, was buried, and rose again the third day.", "1 Corinthians 1:11; 1 Corinthians 7:1; 1 Corinthians 13; 1 Corinthians 15:3-4"),
        E(85, 95, "c. AD 85–95", "Early church writers report that the apostle John settled in Ephesus in his later years, where his Gospel and three letters (1, 2, and 3 John) were written.", "John 20:31; 1 John 1:1-4"),
         E(85, 90, "c. AD 85–90", "Study note: The aging apostle John wrote 1 John from Ephesus around AD 85–90 to believers he loved as little children. He wrote so that they might know they have eternal life, and to guard them against early teachers who denied that Jesus Christ had come in the flesh. He reminds them of what was from the beginning, which the apostles heard, saw and handled, and teaches that God is light and God is love, so those who know Him walk in the light and love one another.", "1 John 1:1-3; 1 John 2:22-23; 1 John 4:1-3; 1 John 4:7-8; 1 John 5:13")]),
      P("Philippi / Macedonia (2 Corinthians & 1 Timothy)", 41.0130, 24.2860, "Macedonia (Greece)", [
        E(55, 64, "c. AD 55–64", "Traveling through Macedonia after leaving Ephesus, Paul writes 2 Corinthians after meeting Titus, and later sends 1 Timothy to guide the church in Ephesus.", "2 Corinthians 2:13; 2 Corinthians 7:5; 1 Timothy 1:3"),
        E(55, 64, "c. AD 55–64", "Study note: Paul wrote 2 Corinthians from Macedonia after Titus brought news that the church had responded well to his earlier, painful letter. He wrote to express his relief and joy, to defend his ministry as an apostle, and to encourage the collection for the poor believers in Jerusalem.", "2 Corinthians 2:12-13; 2 Corinthians 7:5-7; 2 Corinthians 8:1-4")]),
      P("Caesarea Maritima (Luke's Research)", 32.5000, 34.8900, "Judean coast", [
        E(58, 60, "c. AD 58–60", "While Paul is held in custody at Caesarea for two years, Luke has opportunity to interview eyewitnesses in Judea and Galilee for his Gospel and the Book of Acts.", "Luke 1:1-4; Acts 24:27")]),
      P("Rome (Prison Epistles, Mark, Acts & 1–2 Peter)", 41.9028, 12.4964, "Italy", [
        E(60, 67, "c. AD 60–67", "During his Roman imprisonments Paul writes Ephesians, Philippians, Colossians, Philemon, and 2 Timothy. Luke completes Acts, Mark records Peter's preaching, and Peter writes from Rome (called Babylon).", "Ephesians 3:1; Philippians 1:13; 2 Timothy 1:17; 1 Peter 5:13; Acts 28:30-31"),
        E(60, 67, "c. AD 60–67", "Study note: Paul wrote Ephesians and Philippians while a prisoner, chained for the gospel. Ephesians teaches that Jews and Gentiles are united in Christ and calls believers to live worthy of their calling and to put on the whole armor of God. Philippians is a joyful thank-you letter to the church at Philippi for the gift it sent by Epaphroditus, urging them to rejoice in the Lord always.", "Ephesians 3:1; Ephesians 6:10-11; Philippians 1:3-7; Philippians 4:4, 18"),
         E(62, 64, "c. AD 62–64", "Study note: Peter wrote 1 Peter from Rome, which he calls Babylon, around AD 62–64, as pressure on believers in the empire was rising. He wrote to Christians scattered across Pontus, Galatia, Cappadocia, Asia and Bithynia to encourage them as strangers and pilgrims, to stand firm in the true grace of God through fiery trials, and to live holy lives so that their good conduct would answer those who spoke against them.", "1 Peter 1:1; 1 Peter 1:6-7; 1 Peter 2:11-12; 1 Peter 4:12-16; 1 Peter 5:12-13"),
         E(65, 67, "c. AD 65–67", "Study note: Peter wrote 2 Peter from Rome around AD 65–67, near the end of his life, knowing that he would soon put off his earthly tent. It is his final letter, warning believers against false teachers who would secretly bring in destructive teachings, and pointing to the certainty of Scripture, which came not by the will of man but as holy men of God spoke as they were moved by the Holy Ghost. He also assures readers that the Lord is not slack concerning His promise and calls them to grow in grace.", "2 Peter 1:13-14; 2 Peter 1:16-21; 2 Peter 2:1-3; 2 Peter 3:9; 2 Peter 3:18")]),
      P("Island of Patmos (Book of Revelation)", 37.3167, 26.5500, "Aegean Sea (Greece)", [
        E(95, 95, "c. AD 95", "Exiled to the rocky island of Patmos because of the word of God and the testimony of Jesus, the apostle John receives and writes the visions of the Book of Revelation.", "Revelation 1:9-11")])
    ]
  });

  L({
    key: "be-burial-sites", name: "Biblical Burial Sites & Tombs", group: "bible-era-3", color: "#adb5bd",
    desc: "Notable burial places and tombs recorded across the Old and New Testaments, from the Cave of Machpelah in Hebron and Rachel's Tomb near Bethlehem to the tombs of Moses, Joseph, Samuel, King David, and the empty tomb of Jesus in Jerusalem.",
    credit: "Dates reflect the earliest recorded biblical burial at each site according to traditional chronology.",
    pins: [
      P("Cave of Machpelah (Hebron)", 31.5247, 35.1107, "Hebron, Judea", [
        E(-2029, -1859, "c. 2029–1859 BC", "Abraham purchases the cave and field of Machpelah from Ephron the Hittite as a family burial place. Sarah, Abraham, Isaac, Rebekah, Leah, and Jacob are buried here.", "Genesis 23:17-20; Genesis 25:9; Genesis 49:29-32; Genesis 50:13")]),
      P("Rachel's Tomb (near Bethlehem)", 31.7190, 35.2020, "Road to Ephrath / Bethlehem", [
        E(-1900, -1900, "c. 1900 BC", "Rachel dies giving birth to Benjamin on the road to Ephrath (Bethlehem), and Jacob sets up a pillar over her tomb.", "Genesis 35:19-20; Genesis 48:7; 1 Samuel 10:2")]),
      P("Mount Hor (Aaron's Burial)", 30.3175, 35.4070, "Border of Edom (Jordan)", [
        E(-1407, -1407, "c. 1407 BC", "In the fortieth year after the Exodus, Aaron ascends Mount Hor with Moses and Eleazar, passes on the high priestly garments, and dies there.", "Numbers 20:22-29; Numbers 33:38-39")]),
      P("Mount Nebo (Moses's Burial)", 31.7683, 35.7253, "Moab (Jordan)", [
        E(-1406, -1406, "c. 1406 BC", "After viewing the Promised Land from Mount Nebo, Moses dies in Moab and the LORD buries him in a valley opposite Beth-peor; no one knows his grave to this day.", "Deuteronomy 34:1-6")]),
      P("Joseph's Tomb (Shechem)", 32.2136, 35.2848, "Shechem, hill country of Ephraim", [
        E(-1390, -1390, "c. 1390 BC", "Fulfilling the oath Joseph made his brothers swear in Egypt, Israel carries Joseph's bones through the wilderness and buries them at Shechem on the plot Jacob bought.", "Genesis 50:24-25; Exodus 13:19; Joshua 24:32")]),
      P("Timnath-serah (Joshua's Tomb)", 32.1160, 35.1580, "Hill country of Ephraim", [
        E(-1380, -1380, "c. 1380 BC", "Joshua dies at age 110 and is buried in the land of his inheritance at Timnath-serah, north of Mount Gaash.", "Joshua 24:29-30; Judges 2:8-9")]),
      P("Ramah (Samuel's Burial)", 31.8390, 35.2220, "Benjamin", [
        E(-1015, -1015, "c. 1015 BC", "All Israel assembles to mourn the prophet Samuel, and they bury him at his home in Ramah.", "1 Samuel 25:1; 1 Samuel 28:3")]),
      P("Jabesh-gilead & Zela (Saul & Jonathan)", 32.4000, 35.6300, "Gilead & Benjamin", [
        E(-1010, -1010, "c. 1010 BC", "Valiant men of Jabesh-gilead recover the bodies of Saul and his sons from Beth-shan and bury their bones under the tamarisk tree; David later transfers them to the tomb of Kish at Zela.", "1 Samuel 31:11-13; 2 Samuel 21:12-14")]),
      P("City of David (Tomb of David & Kings of Judah)", 31.7730, 35.2360, "Jerusalem", [
        E(-970, -586, "c. 970–586 BC", "King David, Solomon, and most of the kings of Judah are buried in the royal tombs of the City of David. On Pentecost Peter notes that David's tomb remained known in Jerusalem.", "1 Kings 2:10; 1 Kings 11:43; Acts 2:29")]),
      P("Samaria (Tombs of the Kings of Israel)", 32.2760, 35.1950, "Northern Kingdom of Israel", [
        E(-874, -722, "c. 874–722 BC", "After King Omri establishes Samaria as the northern capital, Omri, Ahab, Jehu, and subsequent kings of Israel are buried there.", "1 Kings 16:28; 1 Kings 22:37; 2 Kings 13:13")]),
      P("Bethany (Tomb of Lazarus)", 31.7717, 35.2614, "Eastern slope of Mount of Olives", [
        E(30, 33, "AD 30 / 33", "Lazarus is laid in a rock-cut cave tomb sealed with a stone for four days until Jesus calls him forth alive.", "John 11:17-44")]),
      P("Jerusalem (Joseph of Arimathea's Tomb)", 31.7785, 35.2296, "Outside ancient Jerusalem near Golgotha", [
        E(30, 33, "AD 30 / 33", "Joseph of Arimathea places the body of Jesus in his own new rock-cut tomb in a garden near Golgotha. On the third day the stone is rolled away and the tomb is found empty.", "Matthew 27:57-60; Matthew 28:1-6; John 19:41-42")])
    ]
  });

  L({
    key: "be-highways-geo", name: "The King's Highway & Biblical Mountains / Rivers", group: "bible-era-2", color: "#52b788",
    desc: "The two great international trade roads of the biblical world—the King's Highway east of the Jordan and the coastal Via Maris—together with major biblical mountains and rivers. Each geographic feature is dated to its earliest major biblical event.",
    credit: "Dates reflect the earliest notable biblical event connected to each landmark or route.",
    pins: [
      P("Mount Ararat", 39.7024, 44.2991, "Eastern Anatolia (modern Turkey)", [
        E(-2348, -2348, "c. 2348 BC", "Volcanic massif in eastern Anatolia where the ark of Noah came to rest as the Flood subsided.", "Genesis 8:4")]),
      P("Euphrates River", 35.9500, 39.0100, "Mesopotamia & Syria", [
        E(-2091, -2091, "c. 2091 BC", "The great river of Mesopotamia crossed by Abraham on his journey from Ur and Haran, and frequently named as the northeastern border of the promised land.", "Genesis 2:14; Genesis 15:18; Joshua 1:4")]),
      P("Tigris River", 36.3500, 43.1500, "Mesopotamia (modern Iraq)", [
        E(-2091, -2091, "c. 2091 BC", "Major river flowing past Nineveh and Asshur, named in Genesis and later the setting of Daniel's final vision.", "Genesis 2:14; Daniel 10:4")]),
      P("Nile River", 30.0444, 31.2357, "Egypt", [
        E(-1885, -1446, "c. 1885–1446 BC", "Lifeblood of Egypt where Pharaoh dreams of the seven years of plenty and famine, baby Moses is placed in a basket among the reeds, and the first plague turns the waters to blood.", "Genesis 41:1; Exodus 2:3-5; Exodus 7:17-21")]),
      P("Mount Sinai (Horeb)", 28.5392, 33.9750, "Sinai Peninsula", [
        E(-1446, -1446, "c. 1446 BC", "The mountain of God where Moses sees the burning bush, Israel receives the Ten Commandments and covenant, and centuries later Elijah hears God's gentle whisper.", "Exodus 3:1; Exodus 19:16-20; 1 Kings 19:8-13")]),
      P("Ezion-geber / Gulf of Aqaba (King's Highway South)", 29.5577, 34.9519, "Red Sea / Edom", [
        E(-1407, -1407, "c. 1407 BC", "Southern terminus of the King's Highway on the Gulf of Aqaba, passed by Israel during the wilderness wanderings and later used as King Solomon's Red Sea port.", "Numbers 33:35; Deuteronomy 2:8; 1 Kings 9:26")]),
      P("Bozrah & Edom (King's Highway)", 30.7360, 35.6060, "Edom (modern Jordan)", [
        E(-1407, -1407, "c. 1407 BC", "Highland corridor of Edom along the King's Highway. Moses requests peaceful passage along the highway, but the king of Edom refuses.", "Numbers 20:14-21; Isaiah 63:1")]),
      P("Dibon & Moab (King's Highway)", 31.5010, 35.7810, "Moab (modern Jordan)", [
        E(-1406, -1406, "c. 1406 BC", "Plateau of Moab crossed by the King's Highway. Israel again asks King Sihon of the Amorites for passage along the highway before entering the plains of Moab.", "Numbers 21:21-24, 30")]),
      P("Rabbah of Ammon (King's Highway)", 31.9539, 35.9349, "Ammon (modern Amman, Jordan)", [
        E(-1406, -1000, "c. 1406–1000 BC", "Major highland city on the King's Highway, capital of the Ammonites and later besieged by Joab and King David.", "Deuteronomy 3:11; 2 Samuel 12:26-31")]),
      P("Damascus (King's Highway & Via Maris Junction)", 33.5130, 36.2920, "Syria", [
        E(-1406, -850, "c. 1406–850 BC", "Northern hub where the King's Highway and the Via Maris converge, linking Egypt and Canaan to Mesopotamia and Arabia.", "Genesis 14:15; 2 Kings 5:12")]),
      P("Gaza (Via Maris Coastal Road)", 31.5017, 34.4668, "Mediterranean coast", [
        E(-1446, -1000, "c. 1446–1000 BC", "Gateway of the Via Maris (Way of the Sea) entering Canaan from Egypt—the direct coastal route God led Israel around during the Exodus.", "Exodus 13:17; Judges 16:1")]),
      P("Megiddo (Via Maris Pass)", 32.5850, 35.1840, "Jezreel Valley", [
        E(-1400, -609, "c. 1400–609 BC", "Fortified chariot city guarding the strategic Aruna pass on the Via Maris between the coastal plain and the Jezreel Valley.", "Joshua 12:21; 1 Kings 9:15; 2 Kings 23:29")]),
      P("Hazor (Via Maris North)", 33.0169, 35.5681, "Upper Galilee", [
        E(-1400, -1400, "c. 1400 BC", "Northern stronghold guarding the Via Maris route toward Damascus, captured by Joshua and later fortified by Solomon.", "Joshua 11:10-13; 1 Kings 9:15")]),
      P("Mount Nebo", 31.7683, 35.7253, "Moab (Jordan)", [
        E(-1406, -1406, "c. 1406 BC", "Ridge of Pisgah overlooking the Jordan Valley and Jericho, from which the LORD shows Moses the entire Promised Land.", "Deuteronomy 34:1-5")]),
      P("Jordan River", 32.1500, 35.5500, "Jordan Rift Valley", [
        E(-1406, -1406, "c. 1406 BC", "Israel's signature river flowing from Mount Hermon through the Sea of Galilee to the Dead Sea—parted for Joshua and Elijah, site of Naaman's healing and Jesus's baptism.", "Joshua 3:14-17; 2 Kings 5:14; Matthew 3:13-17")]),
      P("Mount Hermon", 33.4162, 35.8570, "Anti-Lebanon range", [
        E(-1406, -1406, "c. 1406 BC", "Snow-capped northern landmark marking the northern limit of Israel's territory and praised in the Psalms for its refreshing dew.", "Deuteronomy 3:8-9; Psalm 133:3")]),
      P("Mount Tabor", 32.6870, 35.3900, "Lower Galilee", [
        E(-1200, -1200, "c. 1200 BC", "Prominent dome-shaped mountain in the Jezreel Valley where Deborah and Barak muster ten thousand troops before defeating Sisera.", "Judges 4:6, 14; Psalm 89:12")]),
      P("Mount of Olives", 31.7780, 35.2450, "East of Jerusalem", [
        E(-980, -980, "c. 980 BC", "Ridge overlooking Jerusalem across the Kidron Valley, ascended weeping by King David during Absalom's rebellion and later the site of Jesus's Olivet Discourse, Gethsemane, and Ascension.", "2 Samuel 15:30; Zechariah 14:4; Luke 22:39; Acts 1:9-12")]),
      P("Mount Carmel", 32.7350, 35.0430, "Coastal ridge of Israel", [
        E(-855, -850, "c. 855–850 BC", "Forested headland overlooking the Mediterranean where Elijah challenges the prophets of Baal and fire falls from heaven.", "1 Kings 18:19-40; Song of Solomon 7:5")])
    ],
    routes: [
      { name: "The King's Highway", color: "#ffd166", stops: ["Nile River", "Mount Sinai (Horeb)", "Ezion-geber / Gulf of Aqaba (King's Highway South)", "Bozrah & Edom (King's Highway)", "Dibon & Moab (King's Highway)", "Rabbah of Ammon (King's Highway)", "Damascus (King's Highway & Via Maris Junction)"] },
      { name: "Via Maris (Way of the Sea)", color: "#52b788", stops: ["Nile River", "Gaza (Via Maris Coastal Road)", "Megiddo (Via Maris Pass)", "Hazor (Via Maris North)", "Damascus (King's Highway & Via Maris Junction)"] }
    ]
  });

  L({
    key: "be-battles-philistines", name: "Biblical Battles & Philistine Wars", group: "bible-era-3", color: "#ef476f",
    desc: "Major Old Testament battlefields from the first recorded battle in Genesis 14 through the conquest, the Judges, the Philistine Pentapolis wars of Saul and Jonathan, and King David's victories over Goliath, the Philistines, and the Arameans.",
    credit: "Dates are approximate and follow traditional Old Testament chronology.",
    pins: [
      P("Vale of Siddim (Battle of the Nine Kings)", 31.1500, 35.4200, "Dead Sea valley", [
        E(-2070, -2070, "c. 2070 BC", "The first battle recorded in the Bible: four eastern kings defeat five cities of the plain and capture Lot, prompting Abram to pursue them north to Dan and rescue Lot.", "Genesis 14:1-16")]),
      P("Jericho & Ai (Conquest Battles)", 31.8710, 35.4440, "Jordan Valley & central highlands", [
        E(-1406, -1405, "c. 1406–1405 BC", "Jericho's walls fall after Israel marches around the city for seven days, and Joshua then takes Ai by ambush to open the central hill country.", "Joshua 6:1-21; Joshua 8:1-29")]),
      P("Gibeon & Valley of Aijalon", 31.8490, 35.1850, "Benjamin", [
        E(-1405, -1405, "c. 1405 BC", "Joshua marches all night from Gilgal to defend Gibeon against five Amorite kings, and the sun stands still over Gibeon and the moon over the Valley of Aijalon.", "Joshua 10:1-14")]),
      P("Megiddo & Kishon River", 32.5850, 35.1840, "Jezreel Valley", [
        E(-1200, -1200, "c. 1200 BC", "Deborah and Barak rout Sisera's nine hundred iron chariots as a sudden cloudburst floods the Kishon River near Megiddo.", "Judges 4:12-16; Judges 5:19-21")]),
      P("Aphek & Ebenezer (Capture of the Ark)", 32.1060, 34.9300, "Sharon plain border", [
        E(-1080, -1080, "c. 1080 BC", "Philistines encamp at Aphek and defeat Israel at Ebenezer, capturing the Ark of the Covenant; later Samuel leads Israel to victory nearby and sets up the stone Ebenezer.", "1 Samuel 4:1-11; 1 Samuel 7:7-12")]),
      P("Michmash (Jonathan's Raid)", 31.8760, 35.2750, "Hill country of Benjamin", [
        E(-1040, -1040, "c. 1040 BC", "Jonathan and his armor-bearer climb the rocky crags of Bozez and Seneh to attack a Philistine garrison, triggering panic and a sweeping victory for Saul's army.", "1 Samuel 13:16-14:23")]),
      P("Valley of Elah (David & Goliath)", 31.6900, 34.9500, "Shephelah between Socoh and Azekah", [
        E(-1024, -1024, "c. 1024 BC", "Young David steps into the valley with a sling and five smooth stones, defeats the Philistine champion Goliath of Gath, and sends the Philistine army fleeing.", "1 Samuel 17:1-54")]),
      P("Mount Gilboa (Death of Saul & Jonathan)", 32.5000, 35.4170, "Overlooking Jezreel Valley", [
        E(-1010, -1010, "c. 1010 BC", "Philistine forces break Israel's line on Mount Gilboa. Jonathan and his brothers fall in battle, and wounded King Saul dies on the mountain.", "1 Samuel 31:1-10; 2 Samuel 1:17-27")]),
      P("Valley of Rephaim (David Defeats Philistines)", 31.7550, 35.2050, "Southwest of Jerusalem", [
        E(-1003, -1000, "c. 1003–1000 BC", "After David is anointed king over all Israel, the Philistines march twice into the Valley of Rephaim and are decisively defeated by David.", "2 Samuel 5:17-25")]),
      P("Ekron (Philistine City)", 31.7780, 34.8510, "Philistine Pentapolis", [
        E(-1080, -1000, "c. 1080–1000 BC", "Northernmost of the five Philistine royal cities, struck with plague while holding the captured Ark and pursued to its gates after Goliath's fall.", "1 Samuel 5:10; 1 Samuel 17:52")]),
      P("Gath (Philistine Royal City)", 31.7000, 34.8470, "Philistine Pentapolis", [
        E(-1024, -990, "c. 1024–990 BC", "Hometown of Goliath and stronghold of King Achish, where David once sought refuge before later subduing Gath and its surrounding towns.", "1 Samuel 17:4; 1 Samuel 27:2-6; 1 Chronicles 18:1")]),
      P("Ashdod (Philistine City)", 31.7570, 34.6570, "Philistine Pentapolis", [
        E(-1080, -1000, "c. 1080–1000 BC", "Major Philistine center where the captured Ark was placed in the temple of Dagon, causing the idol to fall broken before the Ark.", "1 Samuel 5:1-7; 2 Chronicles 26:6")]),
      P("Ashkelon (Philistine Coastal City)", 31.6650, 34.5470, "Philistine Pentapolis", [
        E(-1100, -1000, "c. 1100–1000 BC", "Fortified Philistine seaport mentioned in Samson's exploits and in David's lament over Saul and Jonathan.", "Judges 14:19; 2 Samuel 1:20")]),
      P("Gaza (Philistine Stronghold)", 31.5017, 34.4668, "Philistine Pentapolis", [
        E(-1075, -1000, "c. 1075–1000 BC", "Southernmost of the five Philistine cities, where Samson carried off the city gates and later brought down the temple of Dagon.", "Judges 16:1-3, 21-30; 1 Samuel 6:17")]),
      P("Zobah & Damascus (David's Aramean Victories)", 33.5130, 36.2920, "Aram / Syria", [
        E(-995, -970, "c. 995–970 BC", "King David defeats King Hadadezer of Zobah and the Arameans of Damascus, stationing garrisons in Aram and securing Israel's northern frontier.", "2 Samuel 8:3-6; 2 Samuel 10:15-19")])
    ],
    routes: [
      { name: "Philistine Pentapolis (five royal cities)", color: "#ef476f", stops: ["Ekron (Philistine City)", "Gath (Philistine Royal City)", "Ashdod (Philistine City)", "Ashkelon (Philistine Coastal City)", "Gaza (Philistine Stronghold)"] }
    ]
  });

  L({
    key: "be-miracles-jesus", name: "Miracles of Jesus", group: "biblical-footsteps", color: "#ffd166",
    desc: "Dated locations of major miracles performed by Jesus across Galilee, Phoenicia, the Decapolis, and Judea—from turning water into wine at Cana and feeding the five thousand to raising Lazarus at Bethany and the Resurrection in Jerusalem.",
    credit: "Dates are approximate and follow the traditional chronology of the four Gospels.",
    pins: [
      P("Cana of Galilee (Water into Wine & Official's Son)", 32.7470, 35.3390, "Galilee", [
        E(27, 27, "c. AD 27", "At a wedding in Cana, Jesus performs his first sign by turning six stone jars of water into fine wine.", "John 2:1-11"),
        E(27, 28, "c. AD 27–28", "Returning to Cana, Jesus heals the dying son of a royal official in Capernaum with a spoken word from afar.", "John 4:46-54")]),
      P("Capernaum (Paralytic & Centurion's Servant)", 32.8803, 35.5750, "Northwest shore of Sea of Galilee", [
        E(28, 28, "c. AD 28", "Jesus heals Peter's mother-in-law, forgives and heals a paralyzed man lowered through a roof, and heals a Roman centurion's servant at a distance.", "Mark 1:29-34; Mark 2:1-12; Matthew 8:5-13")]),
      P("Nain (Raising the Widow's Son)", 32.6310, 35.3490, "Lower Galilee", [
        E(28, 28, "c. AD 28", "Meeting a funeral procession at the town gate of Nain, Jesus has compassion on a grieving widow and raises her only son back to life.", "Luke 7:11-17")]),
      P("Sea of Galilee (Calming the Storm & Walking on Water)", 32.8230, 35.5830, "Galilee", [
        E(28, 29, "c. AD 28–29", "Jesus rebukes a violent squall on the lake until it becomes completely calm, and later walks across the stormy water to his disciples' boat.", "Mark 4:35-41; Matthew 14:22-33")]),
      P("Gadara / Gerasa (Casting Out Legion)", 32.8290, 35.6500, "Eastern shore of Sea of Galilee", [
        E(28, 28, "c. AD 28", "On the eastern shore of the lake, Jesus frees a tormented man possessed by a legion of unclean spirits and sends him home to tell what God has done.", "Mark 5:1-20; Luke 8:26-39")]),
      P("Bethsaida (Feeding the 5,000 & Healing a Blind Man)", 32.9090, 35.6300, "Northeast shore of Sea of Galilee", [
        E(29, 29, "c. AD 29", "Near Bethsaida Jesus multiplies five barley loaves and two fish to feed five thousand men plus women and children, and later restores sight to a blind man.", "Luke 9:10-17; John 6:1-14; Mark 8:22-26")]),
      P("Region of Tyre & Sidon (Canaanite Woman's Daughter)", 33.2705, 35.1966, "Phoenicia", [
        E(29, 29, "c. AD 29", "Praising the persistent faith of a Syrophoenician mother, Jesus heals her demon-oppressed daughter from a distance.", "Matthew 15:21-28; Mark 7:24-30")]),
      P("Mount of Transfiguration (Hermon / Tabor)", 33.4162, 35.8570, "Northern Galilee / Hermon region", [
        E(29, 29, "c. AD 29", "On a high mountain before Peter, James, and John, Jesus is transfigured in radiant glory alongside Moses and Elijah, and the Father's voice speaks from the cloud.", "Matthew 17:1-9; Mark 9:2-10; Luke 9:28-36")]),
      P("Pool of Siloam, Jerusalem (Man Born Blind)", 31.7706, 35.2350, "Jerusalem", [
        E(29, 30, "c. AD 29–30", "Jesus anoints the eyes of a man blind from birth and sends him to wash in the Pool of Siloam, and he returns seeing clearly.", "John 9:1-41")]),
      P("Jericho (Healing Blind Bartimaeus)", 31.8560, 35.4600, "Jordan Valley", [
        E(30, 33, "AD 30 / 33", "On his final journey toward Jerusalem, Jesus stops at the cry of blind Bartimaeus outside Jericho and restores his sight.", "Mark 10:46-52; Luke 18:35-43")]),
      P("Bethany (Raising of Lazarus)", 31.7717, 35.2614, "East of Jerusalem", [
        E(30, 33, "AD 30 / 33", "Declaring himself the resurrection and the life, Jesus calls Lazarus out of his tomb four days after his death.", "John 11:1-44")]),
      P("Empty Tomb, Jerusalem (The Resurrection)", 31.7785, 35.2296, "Jerusalem", [
        E(30, 33, "AD 30 / 33", "On the third day after his crucifixion, Jesus rises bodily from the dead and appears to Mary Magdalene, the women, and his disciples.", "Matthew 28:1-10; Luke 24:1-12; John 20:1-18")])
    ]
  });

  // ================================================================== engine
  var KIND = "bible-eras";
  var ALL_LAYERS = LAYERS.slice();
  var byLayer = {};
  LAYERS.forEach(function (l) { byLayer[l.key] = l; });

  // The existing Exodus layer (a custom pack in HISTORY & ARCHAEOLOGY) moves into the
  // 1500–1050 BC category on this site, and gets dated, link-free cards with a route line.
  var EXODUS_OLD = "cp-exodus-route-traditional-sites";
  var exodusDef = byLayer["be-exodus"];
  var oldEx = null;
  for (var i = 0; i < REG.layers.length; i += 1) if (REG.layers[i].key === EXODUS_OLD) oldEx = REG.layers[i];
  if (oldEx) {
    oldEx.group = "bible-era-2";
    oldEx.sub = "Exodus, Conquest & Judges";
    oldEx.kind = KIND;
    oldEx.name = exodusDef.name;
    oldEx.desc = exodusDef.desc;
    oldEx.credit = exodusDef.credit;
    oldEx.color = exodusDef.color;
    oldEx.count = exodusDef.pins.length;
    LAYERS.splice(LAYERS.indexOf(exodusDef), 1);
    exodusDef.key = EXODUS_OLD;
    byLayer[EXODUS_OLD] = exodusDef;
    delete byLayer["be-exodus"];
  }

  CATS.forEach(function (c) {
    var g = null;
    REG.newGroups.forEach(function (x) { if (x.id === c.id) g = x; });
    if (g) g.label = c.label;
    else REG.newGroups.push({ id: c.id, label: c.label });
  });
  // Chronological order of the era categories inside the registry.
  var eraIds = CATS.map(function (c) { return c.id; });
  var eras = eraIds.map(function (id) { return REG.newGroups.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean);
  var rest = REG.newGroups.filter(function (g) { return eraIds.indexOf(g.id) < 0; });
  REG.newGroups.length = 0;
  eras.concat(rest).forEach(function (g) { REG.newGroups.push(g); });

  LAYERS.forEach(function (l) {
    if (REG.layers.some(function (x) { return x.key === l.key; })) return;
    var cat = CATS.filter(function (c) { return c.id === l.group; })[0];
    REG.layers.push({ key: l.key, name: l.name, group: l.group, sub: cat ? cat.label.split(" · ")[1] : "", kind: KIND,
      color: l.color, count: l.pins.length, desc: l.desc, credit: l.credit });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function catLabel(id) { var c = CATS.filter(function (x) { return x.id === id; })[0]; return c ? c.label : ""; }

  var routeHandles = {}; // key -> primitive collection or entity list

  function routePositions(def, r) {
    var Cesium = root.Cesium;
    var pts = [];
    r.stops.forEach(function (n) {
      var p = null;
      for (var k = 0; k < def.pins.length; k += 1) if (def.pins[k].name === n) p = def.pins[k];
      if (p) pts.push([p.lon, p.lat]);
      else if (r.via && r.via[n]) pts.push([r.via[n][1], r.via[n][0]]);
      else if (root.console) console.warn("bible-eras: unknown route stop", def.key, n);
    });
    if (r.loop && pts.length) pts.push(pts[0]);
    var flat = [];
    pts.forEach(function (p) { flat.push(p[0], p[1]); });
    return flat.length >= 4 ? Cesium.Cartesian3.fromDegreesArray(flat) : null;
  }

  function drawRoutes(def) {
    var viewer = getViewer();
    if (!viewer || !def.routes || !def.routes.length) return;
    removeRoutes(def.key);
    var Cesium = root.Cesium;
    if (Cesium.GroundPolylinePrimitive && Cesium.GroundPolylinePrimitive.isSupported && Cesium.GroundPolylinePrimitive.isSupported(viewer.scene)) {
      var prim = new Cesium.GroundPolylinePrimitive({
        geometryInstances: def.routes.map(function (r) {
          var pos = routePositions(def, r);
          if (!pos) return null;
          return new Cesium.GeometryInstance({
            geometry: new Cesium.GroundPolylineGeometry({ positions: pos, width: 4 }),
            attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.fromCssColorString(r.color).withAlpha(0.95)) },
            id: { beRoute: def.key, name: r.name }
          });
        }).filter(Boolean),
        appearance: new Cesium.PolylineColorAppearance(),
        classificationType: Cesium.ClassificationType.BOTH
      });
      viewer.scene.groundPrimitives.add(prim);
      routeHandles[def.key] = { ground: prim };
    } else {
      var list = [];
      def.routes.forEach(function (r) {
        var pos = routePositions(def, r);
        if (!pos) return;
        list.push(viewer.entities.add({ polyline: { positions: pos, width: 4, clampToGround: true,
          material: Cesium.Color.fromCssColorString(r.color).withAlpha(0.95) } }));
      });
      routeHandles[def.key] = { entities: list };
    }
    viewer.scene.requestRender();
  }

  function removeRoutes(key) {
    var h = routeHandles[key];
    if (!h) return;
    var viewer = getViewer();
    delete routeHandles[key];
    if (!viewer || viewer.isDestroyed()) return;
    if (h.ground) viewer.scene.groundPrimitives.remove(h.ground);
    if (h.entities) h.entities.forEach(function (e) { viewer.entities.remove(e); });
    viewer.scene.requestRender();
  }

  var viewerRef = null;
  function getViewer() {
    if (viewerRef && !viewerRef.isDestroyed()) return viewerRef;
    var X = root.GsaExtraLayers;
    if (X && X.init && X.__beViewer) return X.__beViewer;
    return viewerRef;
  }

  function flyToPins(viewer, items) {
    if (!viewer || viewer.isDestroyed() || !root.Cesium || !items || !items.length) return;
    if (root.__gsaTimelineStepping) return;
    try {
      var Cesium = root.Cesium;
      var pts = [];
      for (var i = 0; i < items.length; i += 1) {
        if (Number.isFinite(items[i].lat) && Number.isFinite(items[i].lon)) {
          pts.push(Cesium.Cartesian3.fromDegrees(items[i].lon, items[i].lat, 0));
        }
      }
      if (!pts.length) return;
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var minRange = 950000;
      for (var q = 0; q < items.length; q += 1) {
        var fd = byLayer[items[q].beLayer];
        if (fd && fd.flyMinRange) minRange = fd.flyMinRange;
      }
      var range = Math.max(sphere.radius * 2.8, minRange);
      viewer.camera.cancelFlight();
      viewer.camera.flyToBoundingSphere(sphere, {
        duration: 1.1,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  // GS-306: Will's original Batch 2 illustrations (copyright-free), via the shared Bible Scene Pictures helper.
  var SCENE_PICS = {
    "be-flood-babel|Plain of Shinar & Tower of Babel": { src: "babel-tower-scattering.jpg", title: "The Tower of Babel & the Scattering of the Nations",
      ref: "Genesis 11:1\u20139",
      caption: "The whole earth was of one language, and the people built a city and a tower whose top reached unto heaven. The LORD confounded their language and scattered them abroad upon the face of all the earth." },
    "cp-exodus-route-traditional-sites|Red Sea Crossing": { src: "red-sea-crossing.jpg", title: "Israel Crosses the Red Sea on Dry Ground",
      ref: "Exodus 14:21\u201329",
      caption: "Moses stretched out his hand over the sea, and the LORD caused the sea to go back and made the sea dry land. The children of Israel went through the midst of the sea on dry ground, with the waters a wall unto them on their right hand and on their left." },
    "cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": { src: "mount-sinai-ten-commandments.jpg", title: "Mount Sinai \u00b7 The LORD Descends in Fire & Gives the Law",
      ref: "Exodus 19:16\u201320; 20:1\u201317",
      caption: "Mount Sinai was altogether on a smoke, because the LORD descended upon it in fire, and the LORD spoke the Ten Commandments to Israel and made His covenant with them." },
    "be-joshua|Jericho": { src: "jericho-walls-falling.jpg", title: "The Walls of Jericho Fall Flat",
      ref: "Joshua 6:1\u201320",
      caption: "On the seventh day the priests blew the trumpets, the people shouted with a great shout, and the wall of Jericho fell down flat, so that the people went up into the city." },
    "be-exile|Babylon": { src: "daniel-lions-den-babylon.jpg", title: "Daniel in the Lions' Den in Babylon",
      ref: "Daniel 6:16\u201323",
      caption: "Daniel, carried to Babylon in the exile, was cast into the den of lions for praying to his God. \"My God hath sent his angel, and hath shut the lions' mouths, that they have not hurt me.\" (Dan 6:22)" },
    "be-bible-books|Babylon & Kebar Canal (Ezekiel & Daniel)": { src: "daniel-lions-den-babylon.jpg", title: "Daniel in the Lions' Den in Babylon",
      ref: "Daniel 6:16\u201323",
      caption: "During the Babylonian exile Daniel served in the royal courts of Babylon and was kept safe by God's angel in the den of lions." },
    "be-apostles|Jerusalem (Pentecost)": { src: "pentecost-upper-room.jpg", title: "The Day of Pentecost \u00b7 The Holy Spirit in the Upper Room",
      ref: "Acts 2:1\u20134",
      caption: "When the day of Pentecost was fully come, there came a sound from heaven as of a rushing mighty wind, and cloven tongues like as of fire sat upon each of them, and they were all filled with the Holy Ghost." },
    "be-paul|Athens": { src: "paul-mars-hill-athens.jpg", title: "Paul on Mars Hill (the Areopagus), Athens",
      ref: "Acts 17:16\u201334",
      caption: "Paul stood in the midst of Mars' hill and declared to the Athenians the God \"whom therefore ye ignorantly worship\", the Lord of heaven and earth who \"giveth to all life, and breath, and all things.\"" }
  };
  function scenePicHtml(item) {
    var one = root.GsaBibleScenePicHtml;
    if (!one) return "";
    var key = (item.beLayer || item.xlKey || "") + "|" + (item.name || "");
    var pic = SCENE_PICS[key];
    var html = pic ? one(pic) : "";
    // GS-309: Batches 3-5 scene pictures.
    if (root.GsaBibleScenesHtml) html += root.GsaBibleScenesHtml("era:" + key);
    return html;
  }

  var loader = {
    add: function (Lr, s, api) {
      var def = byLayer[Lr.key];
      viewerRef = api.viewer();
      var items = def.pins.map(function (p) {
        return { lat: p.lat, lon: p.lon, name: p.name, region: p.region, events: p.events, yearStart: p.yearStart,
          yearEnd: p.yearEnd, dateLabel: p.dateLabel, beLayer: def.key, size: 11 };
      });
      var h = api.drawPins(Lr, s, items);
      drawRoutes(def);
      s.beRoutes = def.routes || [];
      flyToPins(viewerRef, items);
      return h;
    },
    remove: function (Lr, s, api) { removeRoutes(Lr.key); api.removePins(Lr); },
    popupHtml: function (item) {
      var def = byLayer[item.beLayer || item.xlKey] || {};
      var Lr = (root.GsaExtraLayers && root.GsaExtraLayers.registry.layers.filter(function (x) { return x.key === (item.beLayer || item.xlKey); })[0]) || {};
      var out = [];
      out.push('<span class="bf-kicker be-kicker">' + esc((catLabel(Lr.group || def.group) + " · " + (Lr.name || def.name || "")).toUpperCase()) + "</span>");
      if (item.region) out.push('<span class="gsx-card-region">' + esc(item.region) + "</span>");
      if (item.dateLabel) out.push('<span class="bf-date-main be-date" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
      (item.events || []).forEach(function (e) {
        out.push('<span class="bf-event be-event" data-year-start="' + esc(e.yearStart) + '" data-year-end="' + esc(e.yearEnd) + '"><span class="bf-date">' + esc(e.dateLabel) + "</span>" +
          '<span class="bf-text">' + esc(e.event) + "</span>" +
          '<span class="bf-ref">Scripture: ' + esc(e.scripture) + "</span></span>");
      });
      if (def.routes && def.routes.length) {
        out.push('<span class="be-legend">' + def.routes.map(function (r) {
          return '<span class="be-legend-item"><i style="background:' + esc(r.color) + '"></i>' + esc(r.name) + "</span>";
        }).join("") + "</span>");
      }
      var pic = scenePicHtml(item);
      if (pic) out.push(pic);
      if (def.credit) out.push('<span class="gsx-card-credit">' + esc(def.credit) + "</span>");
      return out.map(function (x) { return "<br>" + x; }).join("");
    }
  };

  function register() {
    if (root.GsaExtraLayers && root.GsaExtraLayers.register) root.GsaExtraLayers.register(KIND, loader);
  }
  register();
  document.addEventListener("DOMContentLoaded", register);

  function holderFor(menu, id) {
    var all = menu.querySelectorAll("[data-welcome-cat-all]");
    for (var k = 0; k < all.length; k += 1) {
      if (all[k].getAttribute("data-welcome-cat-all") === "group-" + id) return all[k].closest(".welcome-cat");
    }
    var t = menu.querySelector('[data-welcome-toggle="' + id + '"]');
    return t ? t.closest(".welcome-cat") : null;
  }
  var ordering = false;
  function orderMenuDom() {
    var menu = document.getElementById("welcome");
    if (!menu || ordering) return;
    var nodes = [];
    eraIds.forEach(function (id) { var h = holderFor(menu, id); if (h) nodes.push(h); });
    if (nodes.length < 2) return;
    var parent = nodes[0].parentNode;
    if (!nodes.every(function (n) { return n.parentNode === parent; })) return;
    var ok = true;
    for (var j = 1; j < nodes.length && ok; j += 1) ok = nodes[j - 1].nextElementSibling === nodes[j];
    if (ok) return;
    ordering = true;
    try {
      for (var m = 1; m < nodes.length; m += 1) parent.insertBefore(nodes[m], nodes[m - 1].nextSibling);
    } finally { ordering = false; }
  }
  var obs = null, scheduled = false;
  function watchMenu() {
    orderMenuDom();
    var menu = document.getElementById("welcome");
    if (!menu || obs) return;
    obs = new MutationObserver(function () {
      if (scheduled || ordering) return;
      scheduled = true;
      setTimeout(function () { scheduled = false; orderMenuDom(); }, 60);
    });
    obs.observe(menu, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchMenu);
  else watchMenu();
  root.addEventListener("load", watchMenu);

  root.GsaBibleEras = { layers: LAYERS, allLayers: ALL_LAYERS, byLayer: byLayer, cats: CATS, routes: routeHandles, order: orderMenuDom, popupHtml: loader.popupHtml };
})(window);
