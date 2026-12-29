/* globalbiblehistory.app only (GS-256, Will Dec 24 2026):
 * Seven color-coded 3D globe territory polygon layers draped on the ellipsoid
 * (Concealed Carry Reciprocity style), one per matching Biblical era category.
 * Every territory carries structured integer dates (yearStart, yearEnd) and
 * clickable plain-text cards with Scripture references and zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY;
  if (!REG || !REG.layers) return;

  var KIND = "bible-territory";

  function T(id, name, shortName, people, yearStart, yearEnd, dateLabel, color, tier, center, ring, summary, scripture, alpha) {
    return {
      id: id,
      name: name,
      shortName: shortName || name,
      people: people,
      yearStart: yearStart,
      yearEnd: yearEnd,
      dateLabel: dateLabel,
      color: color,
      tier: tier || 2,
      alpha: alpha || null,
      center: center, // [lat, lon]
      ring: ring,     // [[lon, lat], ...]
      summary: summary,
      scripture: scripture
    };
  }

  var LAYERS = [
    // =========================================================================
    // 1. 2100-1500 BC · Patriarchs & Egypt
    // =========================================================================
    {
      key: "bt-terr-patriarchs",
      group: "bible-era-1",
      sub: "Patriarchs & Egypt",
      catLabel: "2100–1500 BC · Patriarchs & Egypt",
      name: "Territories: Canaanite Nations & Patriarchal Lands",
      color: "#e8a838",
      dateLabel: "c. 2100–1500 BC",
      yearStart: -2100,
      yearEnd: -1500,
      flyMinRange: 3400000,
      labelMaxDist: 7500000,
      desc: "Color-coded territories of the patriarchal world (c. 2100–1500 BC): Egypt & Goshen, Land of Canaan, Amorite Kingdoms, Hittite Anatolia, Aram-Naharaim (Haran), and Mesopotamia (Ur & Babylon). Tap any territory for dates and Scripture.",
      credit: "Historical boundaries are approximate and follow traditional Biblical chronology.",
      territories: [
        T("pat-egypt", "Old / Middle Kingdom Egypt & Goshen", "Egypt & Goshen", "Pharaohs & Land of Goshen", -2100, -1500, "c. 2100–1500 BC", "#e8a838", 2, [28.4, 31.1],
          [[29.4,31.3],[32.6,31.3],[32.9,29.9],[33.1,27.0],[32.9,24.0],[31.0,24.0],[29.5,26.8],[29.0,29.8]],
          "The Nile Valley and fertile eastern Delta (Goshen), where Abraham sojourned during famine, Joseph rose to govern under Pharaoh, and Jacob's seventy family members settled and multiplied.",
          "Genesis 12:10-20; 41:37-57; 45:10; 47:1-12"),
        T("pat-canaan", "Land of Canaan (Canaanite City-States)", "Canaan", "Canaanite City-States", -2100, -1500, "c. 2100–1500 BC", "#3cc47c", 3, [32.0, 35.15],
          [[34.25,31.25],[34.75,32.05],[34.97,32.83],[35.37,33.56],[35.85,33.55],[35.75,32.50],[35.65,31.40],[35.25,30.75],[34.55,30.85]],
          "The promised land of fortified city-states (Shechem, Bethel, Salem, Hebron, Gerar, Beersheba) where Abraham, Isaac, and Jacob dwelt in tents and built altars to the Lord.",
          "Genesis 12:5-8; 13:14-18; 15:18-21; 23:1-20"),
        T("pat-amorites", "Amorite Kingdoms", "Amorites", "Amorite City-States & Mari", -2050, -1500, "c. 2050–1500 BC", "#c96b4b", 2, [34.2, 37.8],
          [[35.85,33.55],[36.20,35.60],[38.20,35.80],[40.50,34.80],[40.20,33.20],[37.20,32.20],[35.75,32.50]],
          "Semitic kingdoms stretching across the Syrian steppe, the middle Euphrates (Mari), and parts of Transjordan; the Lord told Abraham the iniquity of the Amorites was not yet complete.",
          "Genesis 14:7, 13; 15:16; 48:22"),
        T("pat-hittites", "Hittite Anatolia", "Hittites", "Old Hittite Kingdom", -1900, -1500, "c. 1900–1500 BC", "#8e6ce8", 2, [39.3, 33.8],
          [[29.5,37.0],[30.5,41.2],[36.8,41.3],[38.5,39.2],[36.6,36.8],[33.0,36.6]],
          "Anatolian heartland of the Hittite kingdom centered on Hattusa; sons of Heth also lived in Canaan at Hebron, where Abraham purchased the cave of Machpelah from Ephron the Hittite.",
          "Genesis 15:20; 23:3-18; 26:34"),
        T("pat-aram", "Aram-Naharaim (Haran / Paddan-aram)", "Aram-Naharaim", "Nahor, Laban & Aramean Clans", -2091, -1750, "c. 2091–1750 BC", "#38a3e8", 2, [37.0, 39.4],
          [[37.4,36.2],[38.0,37.9],[41.5,37.8],[41.8,36.2],[40.0,35.5],[38.2,35.8]],
          "Upper Mesopotamia between the Euphrates and Khabur rivers (Haran and Paddan-aram), where Terah settled, Abraham's servant found Rebekah, and Jacob served Laban twenty years.",
          "Genesis 11:31-32; 24:10; 28:2-10; 29:1-30"),
        T("pat-mesopotamia", "Mesopotamia (Ur & Babylon)", "Mesopotamia", "Sumer, Ur & Old Babylon", -2100, -1595, "c. 2100–1595 BC", "#d95b8a", 2, [32.3, 44.8],
          [[41.6,34.5],[43.8,35.8],[46.8,33.5],[48.2,30.2],[46.2,29.8],[43.5,31.2],[41.5,33.0]],
          "The fertile Tigris-Euphrates plain of Shinar and Chaldea, home to Ur of the Chaldeans (Abraham's birthplace) and the ancient kingdom of Babylon.",
          "Genesis 11:28-31; 14:1; Joshua 24:2; Acts 7:2-4")
      ]
    },

    // =========================================================================
    // 2. 1500-1050 BC · Exodus, Conquest & Judges (12 TRIBES + NEIGHBORS)
    // =========================================================================
    {
      key: "bt-terr-tribes",
      group: "bible-era-2",
      sub: "Exodus, Conquest & Judges",
      catLabel: "1500–1050 BC · Exodus, Conquest & Judges",
      name: "Territories: 12 Tribes of Israel & Neighbors",
      color: "#2ec27e",
      dateLabel: "c. 1400–1050 BC",
      yearStart: -1400,
      yearEnd: -1050,
      flyMinRange: 620000,
      labelMaxDist: 2200000,
      desc: "All twelve tribal allotments of Israel under Joshua and the Judges (Judah, Simeon, Benjamin, Dan, Ephraim, West & East Manasseh, Issachar, Zebulun, Asher, Naphtali, Gad, Reuben) plus Philistia, Phoenicia, Aram, Ammon, Moab, Edom, and Amalek/Midian.",
      credit: "Tribal boundaries are approximate and follow Joshua 13–19 and Judges.",
      territories: [
        // --- 12 TRIBES OF ISRAEL ---
        T("tr-asher", "Tribe of Asher", "Asher", "Descendants of Asher (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#47c4b8", 3, [33.02, 35.18],
          [[34.97,32.83],[35.07,32.93],[35.10,33.09],[35.20,33.27],[35.38,33.25],[35.30,32.95],[35.14,32.76]],
          "Fertile northwestern coastal plain stretching from Mount Carmel past Acco toward Tyre and Sidon, blessed with olive oil and coastal trade.",
          "Joshua 19:24-31; Judges 1:31-32; Deuteronomy 33:24-25"),
        T("tr-naphtali", "Tribe of Naphtali", "Naphtali", "Descendants of Naphtali (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#3b8eea", 3, [33.00, 35.48],
          [[35.30,32.95],[35.38,33.25],[35.56,33.30],[35.60,33.15],[35.60,32.89],[35.55,32.72],[35.40,32.72],[35.36,32.88]],
          "Upper Galilee highlands and the western shore of the Sea of Galilee, including Kedesh (city of refuge) and Hazor; Barak rallied Naphtali and Zebulun against Sisera.",
          "Joshua 19:32-39; Judges 4:6-10; Deuteronomy 33:23"),
        T("tr-dan-north", "Tribe of Dan (Northern / Laish)", "Dan (North)", "Northern Migration of Dan", -1350, -1050, "c. 1350–1050 BC", "#e87838", 3, [33.24, 35.69],
          [[35.56,33.30],[35.78,33.34],[35.80,33.14],[35.60,33.15]],
          "Northern settlement at the headwaters of the Jordan near Mount Hermon after six hundred Danites captured Laish and renamed it Dan, marking Israel's northern boundary ('from Dan to Beersheba').",
          "Joshua 19:47; Judges 18:1-29"),
        T("tr-zebulun", "Tribe of Zebulun", "Zebulun", "Descendants of Zebulun (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#9b6ee8", 3, [32.77, 35.25],
          [[35.14,32.76],[35.30,32.95],[35.36,32.88],[35.40,32.72],[35.28,32.64],[35.12,32.66]],
          "Lower Galilee hills nestled between Asher, Naphtali, and Issachar, overlooking the Jezreel Valley and major international trade routes.",
          "Joshua 19:10-16; Judges 4:6, 10; 5:18"),
        T("tr-issachar", "Tribe of Issachar", "Issachar", "Descendants of Issachar (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#d9c238", 3, [32.58, 35.38],
          [[35.12,32.66],[35.28,32.64],[35.40,32.72],[35.55,32.72],[35.56,32.50],[35.34,32.48],[35.18,32.54]],
          "Rich agricultural heartland of the eastern Jezreel Valley, Mount Tabor, Shunem, and Jezreel extending east to the Jordan River.",
          "Joshua 19:17-23; Judges 5:15; 10:1"),
        T("tr-east-manasseh", "East Manasseh (Bashan & Gilead)", "E. Manasseh", "Half-Tribe of Manasseh (Transjordan)", -1400, -1050, "c. 1400–1050 BC", "#59b864", 3, [32.72, 35.98],
          [[35.60,33.15],[35.80,33.14],[36.35,33.05],[36.45,32.55],[36.15,32.22],[35.55,32.22],[35.56,32.50],[35.57,32.71],[35.60,32.89]],
          "Broad Transjordan plateau of Bashan, the Golan, and northern Gilead east of the Sea of Galilee, formerly the realm of King Og of Bashan, including Golan (city of refuge).",
          "Joshua 13:29-31; 17:1; Numbers 32:33-42"),
        T("tr-west-manasseh", "West Manasseh", "W. Manasseh", "Half-Tribe of Manasseh (Cisjordan)", -1400, -1050, "c. 1400–1050 BC", "#74c953", 3, [32.42, 35.22],
          [[34.80,32.22],[34.89,32.50],[34.97,32.83],[35.14,32.76],[35.12,32.66],[35.18,32.54],[35.34,32.48],[35.56,32.50],[35.55,32.16],[35.28,32.15],[34.98,32.18]],
          "Central hill country and Plain of Sharon from Mount Carmel, Dor, and Megiddo across Shechem and Tirzah to the Jordan Valley; home of Gideon at Ophrah.",
          "Joshua 17:1-18; Judges 6:11-15"),
        T("tr-ephraim", "Tribe of Ephraim", "Ephraim", "Descendants of Ephraim (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#33b5e5", 3, [32.05, 35.22],
          [[34.80,32.22],[34.98,32.18],[35.28,32.15],[35.55,32.16],[35.55,31.95],[35.25,31.92],[34.98,31.94],[34.95,32.10]],
          "Central hill country of Israel housing the Tabernacle at Shiloh, Bethel, and Joshua's inheritance at Timnath-serah; leading tribe of the northern hill country.",
          "Joshua 16:5-10; 18:1; 24:30; Judges 12:1-6"),
        T("tr-dan-south", "Tribe of Dan (Original Coastal Allotment)", "Dan", "Original Allotment of Dan", -1400, -1100, "c. 1400–1100 BC", "#f08c42", 3, [31.97, 34.84],
          [[34.67,31.86],[34.75,32.05],[34.80,32.22],[34.95,32.10],[34.98,31.94],[34.98,31.78],[34.82,31.78]],
          "Original coastal allotment bordering Philistia, including Zorah, Eshtaol, Aijalon, and the region opposite Joppa; homeland of Samson before most of Dan migrated north.",
          "Joshua 19:40-46; Judges 1:34; 13:2, 25"),
        T("tr-benjamin", "Tribe of Benjamin", "Benjamin", "Descendants of Benjamin (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#e85d9e", 3, [31.85, 35.26],
          [[34.98,31.94],[35.25,31.92],[35.55,31.95],[35.55,31.77],[35.23,31.77],[34.98,31.78]],
          "Strategic buffer territory between Ephraim and Judah containing Jericho, Gilgal, Gibeon, Mizpah, Gibeah, and the northern border of Jerusalem; tribe of Ehud and King Saul.",
          "Joshua 18:11-28; Judges 3:15; 1 Samuel 9:1-2"),
        T("tr-gad", "Tribe of Gad", "Gad", "Descendants of Gad (Transjordan)", -1400, -1050, "c. 1400–1050 BC", "#2aa89b", 3, [32.02, 35.80],
          [[35.55,32.22],[36.15,32.22],[36.02,32.02],[35.82,31.82],[35.55,31.80],[35.55,31.95],[35.55,32.16]],
          "Transjordan pastures of Gilead east of the Jordan River, including Mahanaim, Succoth, Penuel, and Ramoth-gilead (city of refuge); homeland of Jephthah.",
          "Joshua 13:24-28; Numbers 32:34-36; Judges 11:1-11"),
        T("tr-reuben", "Tribe of Reuben", "Reuben", "Descendants of Reuben (Transjordan)", -1400, -1050, "c. 1400–1050 BC", "#a383e0", 3, [31.62, 35.75],
          [[35.55,31.80],[35.82,31.82],[36.02,31.68],[35.95,31.45],[35.54,31.45],[35.50,31.76]],
          "Tableland east of the northern Dead Sea from Heshbon and Mount Nebo south to the Arnon River gorge, including Bezer (city of refuge).",
          "Joshua 13:15-23; Numbers 32:37-38; Deuteronomy 4:43"),
        T("tr-judah", "Tribe of Judah", "Judah", "Descendants of Judah (12 Tribes)", -1400, -1050, "c. 1400–1050 BC", "#f2b830", 3, [31.46, 35.12],
          [[34.82,31.78],[34.98,31.78],[35.23,31.77],[35.50,31.76],[35.42,31.45],[35.40,31.08],[35.22,30.82],[34.78,30.80],[34.48,31.05],[34.68,31.40],[34.78,31.62]],
          "Largest southern tribal inheritance, spanning the Judean hill country (Bethlehem, Hebron), the Shephelah (Lachish, Azekah), the Wilderness of Judah, and the western Dead Sea shore.",
          "Joshua 15:1-63; Judges 1:1-20; Genesis 49:8-10"),
        T("tr-simeon", "Tribe of Simeon", "Simeon", "Descendants of Simeon (Negev)", -1400, -1050, "c. 1400–1050 BC", "#f26b3a", 4, [31.18, 34.77],
          [[34.56,31.34],[34.88,31.36],[35.02,31.18],[34.86,30.96],[34.58,31.06]],
          "Southern Negev towns granted inside the broader territory of Judah, centered on Beersheba, Ziklag, Hormah, and Moladah.",
          "Joshua 19:1-9; Judges 1:3, 17"),

        // --- SURROUNDING BIBLICAL NATIONS ---
        T("tr-philistia", "Philistia (Five Philistine Cities)", "Philistia", "Philistine Pentapolis", -1400, -1050, "c. 1400–1050 BC", "#e5484d", 3, [31.56, 34.58],
          [[34.25,31.25],[34.45,31.50],[34.55,31.67],[34.64,31.80],[34.67,31.86],[34.82,31.78],[34.78,31.62],[34.68,31.40],[34.48,31.20]],
          "Powerful coastal confederation of five fortified city-states — Gaza, Ashkelon, Ashdod, Ekron, and Gath — frequent adversaries of Israel from Samson through Saul and David.",
          "Joshua 13:2-3; Judges 13–16; 1 Samuel 4–7; 17:1-51"),
        T("tr-phoenicia", "Phoenicia (Tyre & Sidon)", "Phoenicia", "Phoenician Maritime City-States", -1400, -1050, "c. 1400–1050 BC", "#8e5ea2", 2, [33.68, 35.58],
          [[35.20,33.27],[35.37,33.56],[35.50,33.89],[35.65,34.12],[35.92,34.10],[35.75,33.58],[35.56,33.30],[35.38,33.25]],
          "Seafaring Canaanite city-states of Tyre, Sidon, and Byblos along the cedar-rich Lebanese coast north of Asher.",
          "Joshua 13:4-6; Judges 1:31; 18:7"),
        T("tr-aram", "Aram (Damascus)", "Aram", "Aramean Kingdoms", -1400, -1050, "c. 1400–1050 BC", "#5d8aa8", 2, [33.48, 36.42],
          [[35.78,33.34],[36.05,33.90],[36.95,33.85],[37.00,33.15],[36.35,33.05],[35.80,33.14]],
          "Aramean realm northeast of Israel centered on Damascus and the fertile oasis plains east of Mount Hermon.",
          "Judges 3:8-10; 10:6; 2 Samuel 8:5-6"),
        T("tr-ammon", "Kingdom of Ammon", "Ammon", "Ammonites (Descendants of Lot)", -1400, -1050, "c. 1400–1050 BC", "#c28540", 2, [31.95, 36.22],
          [[36.15,32.22],[36.55,32.18],[36.48,31.72],[36.02,31.68],[35.82,31.82],[36.02,32.02]],
          "Transjordan kingdom east of Gad centered on Rabbah (modern Amman); Jephthah and later King Saul defeated Ammonite raids against Gilead.",
          "Deuteronomy 2:19; Judges 11:4-33; 1 Samuel 11:1-11"),
        T("tr-moab", "Kingdom of Moab", "Moab", "Moabites (Descendants of Lot)", -1400, -1050, "c. 1400–1050 BC", "#b85c6e", 2, [31.22, 35.78],
          [[35.54,31.45],[35.95,31.45],[36.12,31.02],[35.50,30.98],[35.42,31.08],[35.42,31.45]],
          "High plateau east of the Dead Sea between the Arnon and Zered valleys; setting of Balaam's oracles, Judge Ehud's deliverance, and the origin of Ruth.",
          "Numbers 22–24; Judges 3:12-30; Ruth 1:1-22"),
        T("tr-edom", "Kingdom of Edom", "Edom", "Edomites (Descendants of Esau)", -1400, -1050, "c. 1400–1050 BC", "#b84a39", 2, [30.35, 35.55],
          [[35.40,31.08],[35.50,30.98],[36.12,31.02],[36.05,30.25],[35.35,29.60],[34.95,29.53],[35.22,30.82]],
          "Rugged sandstone mountains of Seir and the Arabah south of Moab down to the Gulf of Aqaba, settled by Esau's descendants.",
          "Genesis 36:8-9; Numbers 20:14-21; Deuteronomy 2:4-8"),
        T("tr-amalek", "Amalek & Midian (Negev / Sinai Border)", "Amalek & Midian", "Amalekite & Midianite Nomads", -1446, -1050, "c. 1446–1050 BC", "#c49a6c", 2, [30.15, 34.48],
          [[33.75,31.05],[34.48,31.05],[34.78,30.80],[35.22,30.82],[34.95,29.53],[35.35,29.60],[35.30,28.75],[34.45,29.10],[33.55,29.85]],
          "Desert raiders of the northern Sinai, Wilderness of Paran, and eastern Gulf of Aqaba who attacked Israel at Rephidim and raided Israel during Gideon's and Saul's days.",
          "Exodus 17:8-16; Judges 6–7; 1 Samuel 15:1-9")
      ]
    },

    // =========================================================================
    // 3. 1050-930 BC · United Kingdom
    // =========================================================================
    {
      key: "bt-terr-united",
      group: "bible-era-3",
      sub: "United Kingdom",
      catLabel: "1050–930 BC · United Kingdom",
      name: "Territories: United Kingdom & Neighbors",
      color: "#f2c14e",
      dateLabel: "c. 1050–930 BC",
      yearStart: -1050,
      yearEnd: -930,
      flyMinRange: 1350000,
      labelMaxDist: 3800000,
      desc: "The United Monarchy under Kings Saul, David, and Solomon (c. 1050–930 BC), Solomon's broader sphere of influence to the Euphrates and Ezion-geber, plus Philistia, Phoenicia, Aram-Damascus, Ammon, Moab, and Edom.",
      credit: "Kingdom borders are approximate and follow 1–2 Samuel and 1 Kings 1–11.",
      territories: [
        T("uk-solomon-sphere", "Solomon's Sphere of Influence / Tributary Zone", "Solomon's Tributary Zone", "Tributary Kingdoms to the Euphrates", -970, -930, "c. 970–930 BC", "#f2c14e", 1, [34.10, 36.85],
          [[34.25,31.25],[34.95,29.53],[35.80,29.80],[36.90,32.20],[38.20,35.90],[36.60,36.00],[35.75,34.40],[35.20,33.27],[34.75,32.05]],
          "Peak diplomatic and tributary reach of David and Solomon from Tiphsah on the Euphrates to Gaza and the Red Sea port of Ezion-geber.",
          "1 Kings 4:21, 24; 9:26; 2 Chronicles 9:26", 0.18),
        T("uk-israel", "United Kingdom of Israel (Saul, David & Solomon)", "United Kingdom of Israel", "Kings Saul, David & Solomon", -1050, -930, "c. 1050–930 BC", "#3399ff", 3, [32.15, 35.35],
          [[34.65,31.86],[34.89,32.50],[34.97,32.83],[35.20,33.27],[35.78,33.34],[36.35,33.05],[36.20,32.20],[35.95,31.45],[35.42,31.08],[35.15,30.78],[34.50,31.02],[34.78,31.65]],
          "Unified twelve-tribe kingdom from Dan to Beersheba with Jerusalem as royal capital and site of Solomon's Temple, uniting Cisjordan and Transjordan under the Davidic dynasty.",
          "2 Samuel 5:1-12; 8:1-15; 1 Kings 4:1-25; 6:1-38"),
        T("uk-philistia", "Philistia", "Philistia", "Philistine City-States", -1050, -930, "c. 1050–930 BC", "#e5484d", 3, [31.55, 34.56],
          [[34.25,31.25],[34.45,31.50],[34.55,31.67],[34.65,31.86],[34.78,31.65],[34.50,31.05]],
          "Coastal Philistine cities subdued by King David after victories in the Valley of Rephaim and at Gath, keeping a reduced coastal strip.",
          "2 Samuel 5:17-25; 8:1; 1 Kings 2:39"),
        T("uk-phoenicia", "Phoenicia (King Hiram of Tyre)", "Phoenicia", "King Hiram of Tyre", -1050, -930, "c. 1050–930 BC", "#8e5ea2", 2, [33.75, 35.62],
          [[35.20,33.27],[35.37,33.56],[35.50,33.89],[35.72,34.30],[36.05,34.25],[35.78,33.34]],
          "Maritime ally of David and Solomon; King Hiram supplied cedar timber from Lebanon, skilled craftsmen, and ships for Solomon's Temple and Red Sea fleet.",
          "2 Samuel 5:11; 1 Kings 5:1-12; 9:10-14, 27"),
        T("uk-aram", "Aram-Damascus", "Aram-Damascus", "Aramean Kingdoms (Zobah & Damascus)", -1050, -930, "c. 1050–930 BC", "#5d8aa8", 2, [33.58, 36.55],
          [[35.78,33.34],[36.05,34.25],[37.15,34.15],[37.10,33.10],[36.35,33.05]],
          "Aramean coalition defeated by David, who placed garrisons in Damascus; later Rezon seized Damascus and became an adversary to Solomon.",
          "2 Samuel 8:5-6; 10:6-19; 1 Kings 11:23-25"),
        T("uk-ammon", "Ammon", "Ammon", "Ammonite Kingdom (Rabbah)", -1050, -930, "c. 1050–930 BC", "#c28540", 2, [31.95, 36.30],
          [[36.05,32.20],[36.65,32.15],[36.58,31.65],[35.98,31.65],[35.92,31.95]],
          "Transjordan kingdom east of Gilead conquered by David and Joab after the siege of Rabbah.",
          "2 Samuel 10:1-14; 12:26-31"),
        T("uk-moab", "Moab", "Moab", "Moabite Kingdom", -1050, -930, "c. 1050–930 BC", "#b85c6e", 2, [31.25, 35.85],
          [[35.50,31.45],[35.98,31.45],[36.20,31.00],[35.48,30.98]],
          "Plateau east of the Dead Sea made tributary to King David.",
          "2 Samuel 8:2; 1 Chronicles 18:2"),
        T("uk-edom", "Edom", "Edom", "Edomite Kingdom", -1050, -930, "c. 1050–930 BC", "#b84a39", 2, [30.35, 35.55],
          [[35.42,31.08],[36.20,31.00],[36.08,30.15],[35.30,29.58],[34.95,29.53],[35.15,30.78]],
          "Kingdom south of the Dead Sea garrisoned by David, giving Solomon secure overland access to the port of Ezion-geber on the Red Sea.",
          "2 Samuel 8:13-14; 1 Kings 9:26; 11:14-22")
      ]
    },

    // =========================================================================
    // 4. 930-586 BC · Divided Kingdom & Exile
    // =========================================================================
    {
      key: "bt-terr-divided",
      group: "bible-era-4",
      sub: "Divided Kingdom & Exile",
      catLabel: "930–586 BC · Divided Kingdom & Exile",
      name: "Territories: Divided Kingdom & Empires",
      color: "#e67e22",
      dateLabel: "930–586 BC",
      yearStart: -930,
      yearEnd: -586,
      flyMinRange: 2800000,
      labelMaxDist: 6500000,
      desc: "Northern Kingdom of Israel (Samaria, 930–722 BC), Southern Kingdom of Judah (Jerusalem, 930–586 BC), neighboring Levant kingdoms, and the overlapping Neo-Assyrian and Neo-Babylonian Empires.",
      credit: "Borders are approximate and follow 1–2 Kings, 2 Chronicles, and the Prophets.",
      territories: [
        // Background empires (tier 1, low alpha so Israel/Judah stay crisp & clickable on top)
        T("div-assyria", "Neo-Assyrian Empire", "Neo-Assyrian Empire", "Tiglath-pileser III, Shalmaneser V, Sennacherib", -745, -612, "c. 745–612 BC", "#c0392b", 1, [35.8, 41.5],
          [[31.0,31.2],[34.5,31.5],[35.5,36.8],[38.0,39.0],[44.5,38.8],[47.5,34.0],[48.5,30.0],[44.0,30.8],[38.5,32.5],[34.0,29.5],[30.5,27.0],[29.5,30.5]],
          "Mesopotamian superpower centered on Nineveh and Assur that conquered Aram-Damascus (732 BC) and the Northern Kingdom of Israel (722 BC) and besieged Hezekiah's Jerusalem (701 BC).",
          "2 Kings 15:29; 17:1-23; 18:13–19:37; Nahum 1–3", 0.19),
        T("div-babylon", "Neo-Babylonian Empire", "Neo-Babylonian Empire", "Nabopolassar & Nebuchadnezzar II", -605, -539, "605–539 BC", "#9b59b6", 1, [33.0, 42.8],
          [[34.2,31.2],[35.3,36.5],[38.2,37.8],[43.8,36.5],[47.8,33.5],[48.5,29.8],[44.5,29.5],[38.5,31.0],[35.0,29.6]],
          "Chaldean empire centered on Babylon under Nebuchadnezzar II that defeated Assyria and Egypt at Carchemish (605 BC), destroyed Jerusalem and Solomon's Temple (586 BC), and exiled Judah.",
          "2 Kings 24–25; Jeremiah 39; Daniel 1–4", 0.19),
        // Surrounding Levant kingdoms (tier 2)
        T("div-philistia", "Philistia", "Philistia", "Philistine City-States", -930, -604, "930–604 BC", "#e5484d", 2, [31.55, 34.56],
          [[34.25,31.25],[34.45,31.50],[34.55,31.67],[34.65,31.86],[34.78,31.65],[34.50,31.05]],
          "Coastal Philistine cities repeatedly judged by the prophets and finally conquered by Nebuchadnezzar II around 604 BC.",
          "Amos 1:6-8; Isaiah 14:29-31; Jeremiah 47"),
        T("div-phoenicia", "Phoenicia", "Phoenicia", "Tyre & Sidon", -930, -586, "930–586 BC", "#8e5ea2", 2, [33.75, 35.62],
          [[35.20,33.27],[35.37,33.56],[35.50,33.89],[35.72,34.30],[36.05,34.25],[35.78,33.34]],
          "Wealthy maritime cities of Tyre and Sidon; Jezebel of Sidon married King Ahab, and Ezekiel prophesied Tyre's long siege under Nebuchadnezzar.",
          "1 Kings 16:31; Isaiah 23; Ezekiel 26–28"),
        T("div-aram", "Aram-Damascus", "Aram-Damascus", "Ben-hadad, Hazael & Rezin", -930, -732, "930–732 BC", "#5d8aa8", 2, [33.58, 36.55],
          [[35.78,33.34],[36.05,34.25],[37.15,34.15],[37.10,33.10],[36.35,33.05]],
          "Powerful northern rival of Israel during the ministries of Elijah and Elisha until Tiglath-pileser III of Assyria captured Damascus in 732 BC.",
          "1 Kings 20; 2 Kings 5–8; 16:9; Isaiah 7:1-9"),
        T("div-ammon", "Ammon", "Ammon", "Ammonite Kingdom", -930, -586, "930–586 BC", "#c28540", 2, [31.95, 36.30],
          [[36.05,32.20],[36.65,32.15],[36.58,31.65],[35.98,31.65],[35.92,31.95]],
          "Transjordan kingdom east of the Jordan River that raided Judah alongside Babylonian forces and was addressed by Amos, Jeremiah, and Ezekiel.",
          "2 Kings 24:2; Amos 1:13-15; Jeremiah 49:1-6"),
        T("div-moab", "Moab", "Moab", "King Mesha & Moabite Kingdom", -930, -586, "930–586 BC", "#b85c6e", 2, [31.25, 35.85],
          [[35.50,31.45],[35.98,31.45],[36.20,31.00],[35.48,30.98]],
          "Plateau east of the Dead Sea that rebelled against Israel under King Mesha after Ahab's death (recorded in 2 Kings 3 and the Mesha Stele).",
          "2 Kings 3:4-27; Isaiah 15–16; Jeremiah 48"),
        T("div-edom", "Edom", "Edom", "Edomite Kingdom", -930, -586, "930–586 BC", "#b84a39", 2, [30.35, 35.55],
          [[35.42,31.08],[36.20,31.00],[36.08,30.15],[35.30,29.58],[34.95,29.53],[35.15,30.78]],
          "Kingdom south of Judah rebuked by the prophet Obadiah for gloating over Jerusalem's fall in 586 BC.",
          "2 Kings 8:20-22; Obadiah 1:1-15; Psalm 137:7"),
        // Crisp local kingdoms on top (tier 3)
        T("div-israel", "Northern Kingdom of Israel (Samaria)", "Kingdom of Israel", "Ten Northern Tribes (Jeroboam I – Hoshea)", -930, -722, "930–722 BC", "#22c7b8", 3, [32.55, 35.45],
          [[34.78,31.92],[34.89,32.50],[34.97,32.83],[35.20,33.27],[35.78,33.34],[36.30,33.00],[36.10,32.20],[35.90,31.82],[35.55,31.88],[35.15,31.88]],
          "The ten northern tribes that broke away under Jeroboam I after Solomon's death, with capitals at Shechem, Tirzah, and Samaria, until falling to Assyria in 722 BC.",
          "1 Kings 12:16-33; 16:24; 2 Kings 17:1-23; Hosea; Amos", 0.46),
        T("div-judah", "Southern Kingdom of Judah (Jerusalem)", "Kingdom of Judah", "House of David (Rehoboam – Zedekiah)", -930, -586, "930–586 BC", "#f2c14e", 3, [31.42, 35.10],
          [[34.78,31.92],[35.15,31.88],[35.55,31.88],[35.50,31.76],[35.42,31.08],[35.15,30.78],[34.50,31.05],[34.78,31.65]],
          "The southern kingdom of Judah and Benjamin ruled by David's dynasty in Jerusalem (including Hezekiah and Josiah) until Babylon destroyed the Temple in 586 BC.",
          "1 Kings 12:21; 2 Kings 18–25; Isaiah; Jeremiah", 0.48)
      ]
    },

    // =========================================================================
    // 5. 586-5 BC · Return, Empires & Maccabees
    // =========================================================================
    {
      key: "bt-terr-empires",
      group: "bible-era-5",
      sub: "Return, Empires & Maccabees",
      catLabel: "586–5 BC · Return, Empires & Maccabees",
      name: "Territories: Persian, Greek & Hasmonean Lands",
      color: "#a864e8",
      dateLabel: "539–4 BC",
      yearStart: -539,
      yearEnd: -4,
      flyMinRange: 3800000,
      labelMaxDist: 8500000,
      desc: "Imperial powers and Jewish rule between the Exile and the Birth of Jesus: Achaemenid Persian Empire, Yehud Medinata, Alexander's Macedonian Empire, Ptolemaic and Seleucid realms, the Hasmonean Kingdom, and Herod the Great.",
      credit: "Historical boundaries are approximate and follow Ezra, Nehemiah, Esther, Daniel, and intertestamental history.",
      territories: [
        T("emp-persia", "Achaemenid Persian Empire", "Persian Empire", "Cyrus the Great, Darius I & Artaxerxes", -539, -330, "539–330 BC", "#38a3e8", 1, [33.5, 48.0],
          [[26.5,39.5],[30.0,41.5],[40.0,41.2],[50.0,39.0],[57.0,35.5],[57.5,27.0],[50.0,27.5],[44.0,30.0],[35.0,29.5],[33.0,24.5],[29.5,24.5],[29.0,31.2],[34.5,31.5],[35.5,36.8],[27.0,36.5]],
          "Vast empire from Susa and Persepolis to Egypt and Asia Minor; Cyrus the Great decreed the return of Jewish exiles to rebuild the Temple in Jerusalem (538 BC), and Esther saved the Jews under Xerxes.",
          "Ezra 1:1-4; 6:1-15; Nehemiah 2:1-8; Esther 1:1", 0.16),
        T("emp-greece", "Macedonian / Greek Empire (Alexander)", "Alexander's Empire", "Alexander the Great", -334, -323, "334–323 BC", "#e87838", 1, [37.5, 33.5],
          [[20.5,40.5],[26.0,41.8],[37.5,41.0],[46.5,37.0],[53.0,32.0],[51.0,28.5],[45.0,30.2],[35.0,29.5],[32.5,25.0],[29.0,25.0],[28.8,31.3],[34.5,31.5],[35.5,36.5],[24.0,36.5],[21.0,37.5]],
          "Swift Hellenistic empire foretold in Daniel's visions of the bronze kingdom and swift goat, spreading Greek language and culture across the eastern Mediterranean.",
          "Daniel 2:39; 7:6; 8:5-8, 21; 11:3-4", 0.16),
        T("emp-seleucid", "Seleucid Empire (Syria & Mesopotamia)", "Seleucid Empire", "Seleucid Dynasty (Antioch & Babylon)", -312, -63, "312–63 BC", "#b565d9", 1, [35.2, 40.5],
          [[35.3,36.8],[38.5,39.2],[46.5,37.5],[51.0,32.5],[48.5,29.8],[43.0,30.8],[36.8,32.2],[35.2,33.3]],
          "Northern Hellenistic successor kingdom ('King of the North' in Daniel 11) whose king Antiochus IV Epiphanes profaned the Jerusalem Temple in 167 BC, sparking the Maccabean Revolt.",
          "Daniel 11:6-35", 0.20),
        T("emp-ptolemaic", "Ptolemaic Kingdom (Egypt & Judea)", "Ptolemaic Kingdom", "Ptolemaic Dynasty (Alexandria)", -301, -198, "301–198 BC", "#2ec27e", 2, [28.8, 31.4],
          [[28.8,31.4],[32.5,31.3],[34.6,31.8],[35.5,33.2],[35.8,31.5],[34.8,29.5],[33.2,24.5],[29.5,24.5]],
          "Southern Hellenistic successor kingdom ('King of the South' in Daniel 11) based in Alexandria, under whom the Hebrew Scriptures were translated into Greek (the Septuagint).",
          "Daniel 11:5-16", 0.24),
        T("emp-hasmonean", "Hasmonean (Maccabean) Kingdom", "Hasmonean Kingdom", "Judas Maccabeus & Hasmonean Priest-Kings", -140, -63, "140–63 BC", "#f2b830", 3, [31.95, 35.30],
          [[34.35,31.35],[34.80,32.20],[34.97,32.83],[35.30,33.15],[35.85,33.05],[35.90,32.00],[35.75,31.30],[35.40,30.95],[34.65,31.00]],
          "Independent Jewish state won through the Maccabean Revolt (commemorated at Hanukkah, the Feast of Dedication in John 10:22) until Pompey brought Judea under Roman control in 63 BC.",
          "Daniel 11:32-35; John 10:22", 0.36),
        T("emp-herod", "Kingdom of Herod the Great", "Herod's Kingdom", "King Herod the Great (Roman Client King)", -37, -4, "37–4 BC", "#e5484d", 3, [32.05, 35.35],
          [[34.30,31.30],[34.89,32.50],[35.10,33.05],[35.75,33.30],[36.45,33.10],[36.15,32.30],[35.85,31.50],[35.42,30.92],[34.60,30.95]],
          "Roman client kingdom ruled by Herod the Great at the birth of Jesus; Herod expanded the Second Temple in Jerusalem, built Caesarea Maritima, and ordered the slaughter of Bethlehem's infants.",
          "Matthew 2:1-19; Luke 1:5", 0.34),
        T("emp-yehud", "Yehud Medinata (Persian Province of Judah)", "Yehud (Judah)", "Zerubbabel, Ezra & Nehemiah", -539, -332, "539–332 BC", "#ffdf6b", 4, [31.72, 35.18],
          [[34.92,31.92],[35.48,31.90],[35.45,31.48],[34.98,31.48]],
          "Small post-exilic Persian province centered on Jerusalem and Bethlehem where returning exiles under Zerubbabel, Ezra, and Nehemiah rebuilt the Second Temple and the walls of Jerusalem.",
          "Ezra 2:1; 5:8; Nehemiah 2:17; 11:1-36", 0.55)
      ]
    },

    // =========================================================================
    // 6. 5 BC - AD 33 · Life of Jesus
    // =========================================================================
    {
      key: "bt-terr-jesus",
      group: "biblical-footsteps",
      sub: "Biblical Footsteps",
      catLabel: "5 BC – AD 33 · Life of Jesus",
      name: "Territories: Israel in the Time of Jesus",
      color: "#4da3ff",
      dateLabel: "4 BC – AD 33",
      yearStart: -4,
      yearEnd: 33,
      flyMinRange: 580000,
      labelMaxDist: 2200000,
      desc: "Political divisions of the Holy Land during the earthly ministry of Jesus (4 BC – AD 33): Roman Province of Judea (Judea, Samaria & Idumea), Galilee & Perea (Herod Antipas), Philip's Tetrarchy, the Decapolis, Phoenicia, and Nabataea.",
      credit: "First-century borders are approximate and follow the four Gospels (Luke 3:1).",
      territories: [
        T("jes-judea", "Roman Province of Judea (Judea, Samaria & Idumea)", "Judea & Samaria", "Roman Prefect Pontius Pilate", 6, 33, "AD 6–33", "#e8a838", 3, [31.82, 35.12],
          [[34.25,31.25],[34.75,32.05],[34.92,32.55],[35.55,32.45],[35.55,31.76],[35.40,31.08],[34.80,30.92],[34.45,31.10]],
          "Roman imperial province encompassing Judea, Samaria, and Idumea, governed from Caesarea by prefects including Pontius Pilate; site of Jesus' birth in Bethlehem, ministry in Jerusalem, crucifixion, and resurrection.",
          "Luke 3:1; Matthew 27:2; John 4:3-4; 18:28–20:29"),
        T("jes-galilee", "Galilee (Herod Antipas)", "Galilee", "Tetrarch Herod Antipas", -4, 39, "4 BC – AD 39", "#33b5e5", 3, [32.82, 35.38],
          [[35.02,32.72],[35.10,33.09],[35.58,33.12],[35.60,32.72],[35.42,32.52],[35.12,32.58]],
          "Northern tetrarchy ruled by Herod Antipas, containing Nazareth, Cana, Capernaum, Bethsaida's western shore, and the Sea of Galilee — primary theater of Jesus' teaching and miracles.",
          "Matthew 4:12-25; Luke 3:1; 23:6-12"),
        T("jes-perea", "Perea (Herod Antipas)", "Perea", "Tetrarch Herod Antipas", -4, 39, "4 BC – AD 39", "#3ec496", 3, [31.95, 35.68],
          [[35.55,32.30],[35.84,32.28],[35.85,31.48],[35.50,31.48],[35.55,31.80]],
          "Transjordan strip east of the Jordan River also ruled by Herod Antipas, where John the Baptist was imprisoned at Machaerus and Jesus ministered on his final journey to Jerusalem.",
          "Mark 10:1; Luke 3:1, 19-20; John 10:40"),
        T("jes-philip", "Iturea, Trachonitis & Gaulanitis (Philip)", "Philip's Tetrarchy", "Tetrarch Philip", -4, 34, "4 BC – AD 34", "#9b6ee8", 3, [33.05, 36.02],
          [[35.58,33.12],[35.78,33.36],[36.55,33.35],[36.60,32.75],[35.85,32.75],[35.60,32.80]],
          "Northeastern tetrarchy governed by Philip, including Caesarea Philippi (where Peter confessed Jesus as the Christ) and Bethsaida Julias.",
          "Luke 3:1; Matthew 16:13-20; Mark 8:22-30"),
        T("jes-decapolis", "The Decapolis", "Decapolis", "Ten Greco-Roman Cities", -4, 33, "4 BC – AD 33", "#e86c8c", 3, [32.45, 35.95],
          [[35.56,32.72],[35.85,32.75],[36.45,32.75],[36.40,32.15],[35.84,32.28],[35.55,32.30]],
          "League of ten Hellenistic cities southeast of the Sea of Galilee (including Gadara, Gerasa, Hippos, and Scythopolis), where Jesus healed the Gerasene demoniac and fed the four thousand.",
          "Matthew 4:25; Mark 5:20; 7:31"),
        T("jes-phoenicia", "Phoenicia (Tyre & Sidon)", "Phoenicia", "Roman Syria Coastal Cities", -4, 33, "4 BC – AD 33", "#8e5ea2", 2, [33.48, 35.48],
          [[35.10,33.09],[35.37,33.56],[35.55,33.95],[35.85,33.90],[35.70,33.35],[35.58,33.12]],
          "Coastal region northwest of Galilee visited by Jesus when he commended the faith of the Syrophoenician woman.",
          "Matthew 15:21-28; Mark 7:24-31"),
        T("jes-nabataea", "Nabataean Kingdom", "Nabataea", "King Aretas IV (Petra)", -4, 33, "4 BC – AD 33", "#c4844b", 1, [30.75, 35.95],
          [[35.40,31.08],[35.85,31.48],[36.50,31.90],[37.10,31.20],[36.60,29.60],[35.00,29.53]],
          "Arab trading kingdom centered on Petra ruled by King Aretas IV, bordering Perea and Judea; Paul later spent time in Arabia under Aretas's region.",
          "2 Corinthians 11:32; Galatians 1:17")
      ]
    },

    // =========================================================================
    // 7. AD 30 - AD 100 · Early Church & Revelation
    // =========================================================================
    {
      key: "bt-terr-roman",
      group: "bible-era-6",
      sub: "Early Church & Revelation",
      catLabel: "AD 30 – AD 100 · Early Church & Revelation",
      name: "Territories: Roman Provinces in Acts & Revelation",
      color: "#e05263",
      dateLabel: "AD 30 – AD 100",
      yearStart: 30,
      yearEnd: 100,
      flyMinRange: 3800000,
      labelMaxDist: 9000000,
      desc: "Key Roman provinces of the New Testament world (AD 30–100) across which the Gospel spread in Acts, Paul's Epistles, and Revelation: Judea, Syria, Cilicia, Cyprus, Galatia, Asia, Macedonia, Achaia, Crete, Italia, and Egypt.",
      credit: "First-century Roman provincial boundaries are approximate and follow Acts, Paul's Epistles, and Revelation.",
      territories: [
        T("rom-judea", "Roman Province of Judea", "Judea", "Roman Empire (Jerusalem & Caesarea)", 30, 100, "AD 30–100", "#f2c14e", 3, [31.9, 35.15],
          [[34.25,31.25],[34.89,32.50],[35.10,33.10],[35.80,33.10],[35.75,31.50],[35.30,30.85],[34.50,31.00]],
          "Birthplace of the Christian Church at Pentecost in Jerusalem, home of the Jerusalem Council (Acts 15), and site of Paul's imprisonment in Caesarea.",
          "Acts 1:8; 2:1-41; 15:1-29; 23:23–26:32"),
        T("rom-syria", "Roman Province of Syria", "Syria", "Imperial Province (Antioch & Damascus)", 30, 100, "AD 30–100", "#38a3e8", 2, [35.0, 36.8],
          [[35.10,33.10],[35.85,35.90],[36.20,36.80],[38.20,36.80],[38.40,34.40],[37.10,32.90],[35.80,33.10]],
          "Strategic Roman province with Antioch on the Orontes — where disciples were first called Christians and from which Paul and Barnabas launched all three missionary journeys.",
          "Acts 9:1-25; 11:19-26; 13:1-3; Galatians 1:21"),
        T("rom-cilicia", "Cilicia (Tarsus)", "Cilicia", "Roman Province (Tarsus)", 30, 100, "AD 30–100", "#47c4b8", 2, [37.0, 34.8],
          [[32.6,36.2],[33.2,37.4],[36.4,37.6],[36.2,36.6],[35.4,36.6],[34.0,36.2]],
          "Coastal Anatolian province containing Tarsus, the birthplace and hometown of the Apostle Paul, strengthened on his second missionary journey.",
          "Acts 9:30; 15:41; 21:39; Galatians 1:21"),
        T("rom-cyprus", "Cyprus", "Cyprus", "Senatorial Province (Paphos & Salamis)", 30, 100, "AD 30–100", "#e87838", 3, [35.05, 33.25],
          [[32.3,35.1],[33.0,35.3],[34.5,35.6],[34.1,35.0],[33.0,34.6],[32.4,34.8]],
          "Island homeland of Barnabas and first stop of Paul's First Missionary Journey, where Proconsul Sergius Paulus believed at Paphos.",
          "Acts 4:36; 13:4-12; 15:39"),
        T("rom-galatia", "Roman Province of Galatia", "Galatia", "Imperial Province (Pisidian Antioch, Iconium, Lystra, Derbe)", 30, 100, "AD 30–100", "#9b6ee8", 2, [38.9, 32.8],
          [[30.5,37.4],[30.8,40.4],[34.8,40.6],[35.4,38.0],[33.2,37.4]],
          "Central Anatolian province where Paul and Barnabas planted churches at Pisidian Antioch, Iconium, Lystra, and Derbe, recipients of the Epistle to the Galatians.",
          "Acts 13:14–14:23; 16:6; Galatians 1:2; 1 Peter 1:1"),
        T("rom-asia", "Roman Province of Asia (Seven Churches)", "Asia", "Senatorial Province (Ephesus & 7 Churches)", 30, 100, "AD 30–100", "#e05263", 3, [38.6, 28.4],
          [[26.2,39.8],[29.5,40.1],[30.6,39.2],[30.5,37.0],[27.6,36.8],[26.8,38.3]],
          "Western Asia Minor province centered on Ephesus, where Paul taught for three years and where the seven churches of Revelation (Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, Laodicea) stood.",
          "Acts 19:1-20; 1 Corinthians 16:19; Revelation 1:4, 11; 2–3"),
        T("rom-macedonia", "Roman Province of Macedonia", "Macedonia", "Senatorial Province (Philippi & Thessalonica)", 30, 100, "AD 30–100", "#33b5e5", 2, [40.8, 22.3],
          [[19.6,41.6],[24.8,41.6],[24.6,40.5],[22.6,39.9],[20.2,39.9]],
          "Northern Greek province where the Gospel first entered Europe after Paul's Macedonian vision, establishing churches in Philippi, Thessalonica, and Berea.",
          "Acts 16:9–17:15; Philippians 1:1; 1 Thessalonians 1:7-8"),
        T("rom-achaia", "Roman Province of Achaia (Greece)", "Achaia", "Senatorial Province (Athens & Corinth)", 30, 100, "AD 30–100", "#2ec27e", 2, [38.1, 22.6],
          [[20.5,39.8],[23.8,39.8],[24.2,37.6],[22.4,36.4],[21.2,37.8]],
          "Southern Greek province housing Athens (where Paul preached on the Areopagus) and Corinth (capital of Achaia, where Paul ministered eighteen months before Proconsul Gallio).",
          "Acts 17:16–18:18; 1 Corinthians 1:2; 2 Corinthians 1:1"),
        T("rom-crete", "Crete", "Crete", "Roman Province (Fair Havens & Titus)", 30, 100, "AD 30–100", "#d9c238", 3, [35.2, 24.9],
          [[23.5,35.6],[26.3,35.3],[26.1,34.9],[23.6,35.2]],
          "Mediterranean island visited on Paul's voyage to Rome (Fair Havens) and where Paul left Titus to appoint elders in every town.",
          "Acts 2:11; 27:7-13; Titus 1:5"),
        T("rom-italia", "Italia (Rome)", "Italia (Rome)", "Heart of the Roman Empire", 30, 100, "AD 30–100", "#e85d9e", 2, [42.0, 13.3],
          [[8.5,45.2],[12.8,45.5],[16.2,41.6],[18.4,40.0],[15.7,37.9],[13.5,40.8],[10.3,43.8]],
          "Imperial heartland where Paul landed at Puteoli, preached the kingdom of God unhindered in Rome for two years, and wrote his Prison Epistles.",
          "Acts 28:13-31; Romans 1:7, 15; Hebrews 13:24"),
        T("rom-egypt", "Roman Province of Egypt (Alexandria)", "Egypt (Alexandria)", "Imperial Province (Alexandria)", 30, 100, "AD 30–100", "#e8a838", 2, [29.2, 31.1],
          [[29.0,31.4],[32.6,31.3],[33.0,27.0],[32.6,24.5],[29.5,24.5],[28.8,29.5]],
          "Grain-rich Roman province whose capital Alexandria produced the eloquent teacher Apollos and early Jewish-Christian believers present at Pentecost.",
          "Acts 2:10; 18:24; 27:6")
      ]
    }
  ];

  var byLayer = {};
  var byCat = {};
  var allKeys = [];
  LAYERS.forEach(function (l) {
    byLayer[l.key] = l;
    byCat[l.group] = l.key;
    allKeys.push(l.key);
  });

  // Register all 7 territory layers in GSX_REGISTRY before extra-layers.js builds sidebar.
  LAYERS.forEach(function (l) {
    if (REG.layers.some(function (x) { return x.key === l.key; })) return;
    REG.layers.push({
      key: l.key,
      name: l.name,
      group: l.group,
      sub: l.sub,
      kind: KIND,
      color: l.color,
      count: l.territories.length,
      desc: l.desc,
      credit: l.credit
    });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var sources = {};     // layerKey -> CustomDataSource
  var entityMap = {};   // layerKey -> { terrId: { entity, terr, baseAlpha, baseColor } }
  var highlighted = null; // { layerKey, terrId }
  var viewerRef = null;

  function getViewer() {
    if (viewerRef && !viewerRef.isDestroyed()) return viewerRef;
    return null;
  }

  function alphaFor(t) {
    if (t.alpha != null) return t.alpha;
    if (t.tier === 1) return 0.20;
    if (t.tier === 2) return 0.34;
    if (t.tier === 3) return 0.44;
    return 0.52;
  }

  function flyToLayer(viewer, def) {
    if (!viewer || viewer.isDestroyed() || !root.Cesium || !def) return;
    if (root.__gsaTimelineStepping) return;
    try {
      var Cesium = root.Cesium;
      var pts = [];
      def.territories.forEach(function (t) {
        if (t.center && t.center.length === 2) {
          pts.push(Cesium.Cartesian3.fromDegrees(t.center[1], t.center[0], 0));
        }
        (t.ring || []).forEach(function (pt) {
          pts.push(Cesium.Cartesian3.fromDegrees(pt[0], pt[1], 0));
        });
      });
      if (!pts.length) return;
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var range = Math.max(sphere.radius * 2.55, def.flyMinRange || 900000);
      viewer.camera.cancelFlight();
      viewer.camera.flyToBoundingSphere(sphere, {
        duration: 1.05,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  function flyToTerritory(layerKey, terrId) {
    var v = getViewer();
    var def = byLayer[layerKey];
    if (!v || v.isDestroyed() || !root.Cesium || !def) return;
    var terr = null;
    for (var i = 0; i < def.territories.length; i += 1) {
      if (def.territories[i].id === terrId) { terr = def.territories[i]; break; }
    }
    if (!terr) return;
    try {
      var Cesium = root.Cesium;
      var pts = (terr.ring || []).map(function (pt) {
        return Cesium.Cartesian3.fromDegrees(pt[0], pt[1], 0);
      });
      if (!pts.length) return;
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var range = Math.max(sphere.radius * 3.1, 340000);
      v.camera.cancelFlight();
      v.camera.flyToBoundingSphere(sphere, {
        duration: 0.9,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (e) {}
  }

  function clearHighlight() {
    if (!highlighted || !root.Cesium) return;
    var rec = entityMap[highlighted.layerKey] && entityMap[highlighted.layerKey][highlighted.terrId];
    if (rec && rec.entity) {
      var Cesium = root.Cesium;
      rec.entity.polygon.material = Cesium.Color.fromCssColorString(rec.baseColor).withAlpha(rec.baseAlpha);
      rec.entity.polyline.material = Cesium.Color.fromCssColorString(rec.baseColor).brighten(0.35, new Cesium.Color()).withAlpha(0.92);
      rec.entity.polyline.width = rec.terr.tier === 1 ? 1.6 : 2.1;
    }
    highlighted = null;
  }

  function highlight(layerKey, terrId) {
    clearHighlight();
    if (!root.Cesium) return;
    var rec = entityMap[layerKey] && entityMap[layerKey][terrId];
    if (!rec || !rec.entity) return;
    var Cesium = root.Cesium;
    rec.entity.polygon.material = Cesium.Color.fromCssColorString(rec.baseColor).withAlpha(Math.min(0.68, rec.baseAlpha + 0.18));
    rec.entity.polyline.material = Cesium.Color.WHITE;
    rec.entity.polyline.width = 3.4;
    highlighted = { layerKey: layerKey, terrId: terrId };
    var v = getViewer();
    if (v && !v.isDestroyed() && v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function makeItem(def, t) {
    return {
      xl: true,
      xlKey: def.key,
      btTerr: true,
      terrId: t.id,
      layer: "xl:" + def.key,
      kind: def.name,
      name: t.name,
      shortName: t.shortName,
      people: t.people,
      region: def.catLabel,
      lat: t.center[0],
      lon: t.center[1],
      yearStart: t.yearStart,
      yearEnd: t.yearEnd,
      dateLabel: t.dateLabel,
      color: t.color,
      summary: t.summary,
      scripture: t.scripture
    };
  }

  function addLayer(Lr, s, api) {
    var def = byLayer[Lr.key];
    var v = api.viewer();
    viewerRef = v;
    if (!def || !v || v.isDestroyed() || !root.Cesium) return null;
    removeLayer(Lr);

    var Cesium = root.Cesium;
    var ds = new Cesium.CustomDataSource("bible-terr-" + def.key);
    entityMap[def.key] = {};

    def.territories.forEach(function (t) {
      var flat = [];
      (t.ring || []).forEach(function (pt) { flat.push(pt[0], pt[1]); });
      if (flat.length < 6) return;
      var positions = Cesium.Cartesian3.fromDegreesArray(flat);
      var closed = positions.concat([positions[0]]);
      var baseAlpha = alphaFor(t);
      var fillColor = Cesium.Color.fromCssColorString(t.color).withAlpha(baseAlpha);
      var lineColor = Cesium.Color.fromCssColorString(t.color).brighten(0.35, new Cesium.Color()).withAlpha(0.92);
      var zBase = (t.tier || 2) * 10;
      var centerPos = Cesium.Cartesian3.fromDegrees(t.center[1], t.center[0], 0);
      var item = makeItem(def, t);

      var entity = ds.entities.add({
        name: t.name,
        position: centerPos,
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(positions),
          material: fillColor,
          zIndex: zBase
        },
        polyline: {
          positions: closed,
          width: t.tier === 1 ? 1.6 : 2.1,
          material: lineColor,
          clampToGround: true,
          zIndex: zBase + 1
        },
        label: {
          text: t.shortName,
          font: "700 12px 'Inter', system-ui, -apple-system, sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.fromCssColorString("#081018"),
          outlineWidth: 3.5,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, def.labelMaxDist || 3500000),
          scaleByDistance: new Cesium.NearFarScalar(180000, 1.05, 2200000, 0.72)
        }
      });
      entity._xl = item;
      entityMap[def.key][t.id] = { entity: entity, terr: t, baseAlpha: baseAlpha, baseColor: t.color };
    });

    v.dataSources.add(ds);
    sources[def.key] = ds;
    s.count = def.territories.length;
    flyToLayer(v, def);
    if (v.scene && v.scene.requestRender) v.scene.requestRender();
    return { ds: ds };
  }

  function removeLayer(Lr) {
    var key = Lr && Lr.key ? Lr.key : Lr;
    if (highlighted && highlighted.layerKey === key) highlighted = null;
    var ds = sources[key];
    delete sources[key];
    delete entityMap[key];
    if (!ds) return;
    var v = getViewer();
    if (v && !v.isDestroyed()) {
      try { v.dataSources.remove(ds, true); } catch (e) {}
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    }
  }

  function popupHtml(item) {
    var def = byLayer[item.xlKey] || {};
    if (item.xlKey && item.terrId) {
      highlight(item.xlKey, item.terrId);
    }
    var out = [];
    out.push('<span class="bf-kicker bterr-kicker">' + esc(((def.catLabel || item.region || "") + " · " + (def.name || item.kind || "")).toUpperCase()) + "</span>");
    out.push('<span class="bterr-swatch-row"><i class="bterr-swatch" style="background:' + esc(item.color || def.color || "#3cc47c") + '"></i><span class="bterr-people">' + esc(item.people || "") + "</span></span>");
    if (item.dateLabel) {
      out.push('<span class="bf-date-main be-date" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
    }
    out.push('<span class="bf-event be-event" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' +
      '<span class="bf-text">' + esc(item.summary || "") + "</span>" +
      '<span class="bf-ref">Scripture: ' + esc(item.scripture || "") + "</span></span>");
    if ((item.xlKey === "bt-terr-patriarchs" || item.xlKey === "bt-terr-tribes" || item.xlKey === "bt-terr-empires" || item.xlKey === "bt-terr-jesus" || item.xlKey === "bt-terr-roman" || item.xlKey === "bt-terr-united" || item.xlKey === "bt-terr-divided") && root.GsaBibleScenesHtml) {
      var terrPic = root.GsaBibleScenesHtml(item.xlKey + "|" + item.name);
      if (terrPic) out.splice(1, 0, terrPic);
    }
    if (def.territories && def.territories.length) {
      out.push('<span class="bterr-legend">' + def.territories.map(function (t) {
        var cls = t.id === item.terrId ? "bterr-legend-item is-active" : "bterr-legend-item";
        return '<span class="' + cls + '"><i style="background:' + esc(t.color) + '"></i>' + esc(t.shortName) + "</span>";
      }).join("") + "</span>");
    }
    if (def.credit) out.push('<span class="gsx-card-credit">' + esc(def.credit) + "</span>");
    return out.map(function (x) { return "<br>" + x; }).join("");
  }

  // Chronological list of all territories for Bible Timeline "Territories" mode.
  function getEntries() {
    var catOrderMap = {
      "bible-era-0": 0,
      "bible-era-1": 1,
      "bible-era-2": 2,
      "bible-era-3": 3,
      "bible-era-4": 4,
      "bible-era-5": 5,
      "biblical-footsteps": 6,
      "bible-era-6": 7
    };
    var entries = [];
    LAYERS.forEach(function (def, lIdx) {
      var cOrd = catOrderMap[def.group] != null ? catOrderMap[def.group] : 99;
      def.territories.forEach(function (t, tIdx) {
        var item = makeItem(def, t);
        entries.push({
          entryKind: "territory",
          layerKey: def.key,
          layerName: def.name,
          layerColor: t.color || def.color,
          catId: def.group,
          catLabel: def.catLabel,
          catOrder: cOrd,
          layerOrder: lIdx,
          pinOrder: tIdx,
          terrId: t.id,
          name: t.name,
          shortName: t.shortName,
          lat: t.center[0],
          lon: t.center[1],
          region: def.catLabel,
          yearStart: t.yearStart,
          yearEnd: t.yearEnd,
          dateLabel: t.dateLabel,
          item: item
        });
      });
    });
    entries.sort(function (a, b) {
      return (a.catOrder - b.catOrder) ||
        (a.yearStart - b.yearStart) ||
        (a.yearEnd - b.yearEnd) ||
        (a.layerOrder - b.layerOrder) ||
        (a.pinOrder - b.pinOrder);
    });
    entries.forEach(function (e, i) { e.index = i; });
    return entries;
  }

  var loader = {
    add: addLayer,
    remove: removeLayer,
    popupHtml: popupHtml
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
    allKeys.forEach(function (k) {
      var s = root.GsaExtraLayers.state && root.GsaExtraLayers.state[k];
      if (s && s.on && s.error) {
        root.GsaExtraLayers.setActive(k, false);
        root.GsaExtraLayers.setActive(k, true);
      }
    });
  }
  register();
  var tries = 0;
  var poll = setInterval(function () {
    register();
    if (registered || ++tries > 400) clearInterval(poll);
  }, 25);
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleTerritories = {
    kind: KIND,
    layers: LAYERS,
    byLayer: byLayer,
    byCat: byCat,
    allKeys: allKeys,
    getEntries: getEntries,
    highlight: highlight,
    clearHighlight: clearHighlight,
    flyToTerritory: flyToTerritory,
    popupHtml: popupHtml
  };
})(window);
