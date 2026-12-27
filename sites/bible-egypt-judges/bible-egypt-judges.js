/* globalbiblehistory.app only — Bruce Gore "Historical Context of the Bible" Step 1 (GS-276):
 *   1. Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)                 -> 2100–1500 BC · Patriarchs & Egypt
 *   2. Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)   -> 1500–1050 BC · Exodus, Conquest & Judges
 *   3. Egypt, Hittites & the Judges World (c. 1400–1200 BC)           -> 1500–1050 BC · Exodus, Conquest & Judges
 * Every pin, territory, area and route is dated. Every pin card pairs "What Scripture Said" with
 * "What Happened (Historical Context / Fulfillment)" drawn from Bruce Gore's Episodes 6–10.
 * Gore presents the Egyptian correlations as a hypothesis laid over the biblical chronology; the cards say so.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-egypt-judges";

  var LAYERS = {
    "bej-joseph-hyksos": {
      key: "bej-joseph-hyksos",
      name: "Joseph & the Hyksos Pharaohs (c. 1720–1570 BC)",
      group: "bible-era-1",
      sub: "Patriarchs & Egypt",
      color: "#f59e0b",
      episodes: "Bruce Gore, Historical Context of the Bible, Ep. 6–7 (Abraham in Egypt; Joseph and the Hyksos Pharaohs)",
      desc: "Dated Hyksos northern territory (15th Dynasty, capital Avaris) and 17th Dynasty southern Thebes, Goshen settlement and the Delta horseshoe-shaped houses, with dated pins from Abraham in Egypt (c. 1875 BC) to the Hyksos expulsion (1570 BC). Every pin pairs What Scripture Said with What Happened (Historical Context) from Bruce Gore's lectures.",
      fly: [31.2, 29.7, 800000]
    },
    "bej-slavery-exodus": {
      key: "bej-slavery-exodus",
      name: "Israel's Slavery & the 18th Dynasty Exodus (c. 1570–1446 BC)",
      group: "bible-era-2",
      sub: "Exodus, Conquest & Judges",
      color: "#38bdf8",
      episodes: "Bruce Gore, Historical Context of the Bible, Ep. 8–9 (Exodus and the 18th Dynasty; Egypt and the Era of the Israelite Judges)",
      desc: "The rise of the 18th Dynasty (the \"king who knew not Joseph\"), Israel's enslavement at Pithom, Rameses and Goshen, Hatshepsut, Thutmose III and Amenhotep II, the 1446/1447 BC Exodus, the Nuweiba crossing and Midian Sinai, and Thutmose IV's Dream Stele. Every pin pairs What Scripture Said with What Happened (Historical Context) from Bruce Gore's lectures.",
      fly: [33.4, 28.3, 1700000]
    },
    "bej-judges-world": {
      key: "bej-judges-world",
      name: "Egypt, Hittites & the Judges World (c. 1400–1200 BC)",
      group: "bible-era-2",
      sub: "Exodus, Conquest & Judges",
      color: "#a78bfa",
      episodes: "Bruce Gore, Historical Context of the Bible, Ep. 9–10 (Egypt and the Era of the Israelite Judges; The Hittites and the Era of the Israelite Judges)",
      desc: "Dated colored world-power territories (Egypt, Mitanni, Hittites, Kassite Babylon), Akhetaten and the Amarna Letters (the \"Apiru\" and the Phoenician cities Tyre, Sidon, Byblos and Beirut), Hattusa and Hittite expansion, the Battle of Kadesh (1276 BC), Merneptah's Israel Stele (1203 BC), and the Sea Peoples route with the Ashdod and Gaza Mycenaean finds. Every pin pairs What Scripture Said with What Happened (Historical Context) from Bruce Gore's lectures.",
      fly: [36.5, 32.5, 3600000]
    }
  };
  var CREDIT = "Sources: Bruce Gore, Historical Context of the Bible (Episodes 6–10); Genesis, Exodus, 1 Kings 6:1, Galatians 4:25; Merneptah's Israel Stele; the Amarna Letters. Gore presents the Egyptian correlations as a historical hypothesis laid over the biblical chronology. Zero outbound links.";

  Object.keys(LAYERS).forEach(function (k) {
    var def = LAYERS[k];
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 0, desc: def.desc, credit: CREDIT });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ------------------------------------------------------------------ territories, areas, routes ([lon, lat])
  var SHAPES = {
    "bej-joseph-hyksos": [
      { id: "hyksos-north", type: "territory", color: "#f59e0b", date: "c. 1720–1570 BC",
        label: "Hyksos · 15th Dynasty · North (c. 1720–1570 BC)", center: [30.95, 30.42],
        ring: [[30.05, 31.25], [31.0, 31.55], [32.35, 31.35], [32.65, 30.85], [32.3, 30.35], [31.4, 30.05], [30.75, 30.1], [30.2, 30.55]],
        sRef: "Genesis 46:31–34; 47:1–6",
        sQuote: "“Every shepherd is an abomination unto the Egyptians.” (Gen 46:34) · Pharaoh told Joseph to settle his family “in the best of the land… in the land of Goshen.” (Gen 47:6)",
        sNote: "Joseph told his brothers to tell Pharaoh they were keepers of cattle, so they would be settled apart in Goshen.",
        hText: "During the Second Intermediate Period Egypt's central authority broke down. Semitic newcomers, the Hyksos (\"Shepherd Kings\"), moved quietly into northern Egypt from about 1720 BC and ruled the north as the 15th Dynasty from their capital Avaris, while the 13th–14th and later 17th Dynasties ruled in the south. The powerful office of vizier (prime minister) rose in this period, the office Joseph came to hold. Later Egyptians hated the memory of foreign rule and largely erased it from their records.",
        witnesses: "Bruce Gore, Ep. 7; Manetho (via Josephus)" },
      { id: "thebes-south", type: "territory", color: "#60a5fa", date: "c. 1663–1570 BC",
        label: "17th Dynasty · Native Egyptian rulers · Thebes, South (c. 1663–1570 BC)", center: [32.3, 25.9],
        ring: [[31.3, 27.6], [32.4, 27.7], [33.1, 26.6], [33.3, 25.2], [32.9, 24.0], [32.0, 24.0], [31.5, 25.3], [31.1, 26.6]],
        sRef: "Genesis 15:13–14; Exodus 1:8",
        sQuote: "“Know of a surety that thy seed shall be a stranger in a land that is not theirs, and shall serve them; and they shall afflict them four hundred years.” (Gen 15:13)",
        sNote: "God told Abraham his descendants would be strangers in a foreign land before being brought out.",
        hText: "In 1663 BC, at the tail end of the seven years of plenty, the native 17th Dynasty began to gain strength at Thebes in the south, perhaps helped by the plenty of those years. It planned to reunite Egypt under one ruler, and in time it launched the war that drove the Hyksos out in 1570 BC. The 18th Dynasty that followed became the \"king who knew not Joseph.\"",
        witnesses: "Bruce Gore, Ep. 7–8" },
      { id: "goshen", type: "area", color: "#22c55e", date: "1660 BC onward",
        label: "Goshen · Jacob's family settles (1660 BC)", center: [32.2, 30.5],
        ring: [[31.55, 30.85], [32.05, 30.95], [32.4, 30.75], [32.35, 30.45], [31.95, 30.35], [31.55, 30.5]],
        sRef: "Genesis 47:1–6, 27",
        sQuote: "“And Israel dwelt in the land of Egypt, in the country of Goshen; and they had possessions therein, and grew, and multiplied exceedingly.” (Gen 47:27)",
        sNote: "Jacob's whole household settled in Goshen, the best part of the land.",
        hText: "In 1660 BC Jacob's family, perhaps several thousand people, moved to Egypt and settled in Goshen, part of the Nile Delta in the north, the richest and most comfortable region of Egypt. The Hyksos who controlled that region permitted them to live there.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "horseshoe", type: "area", color: "#f472b6", date: "Hyksos era, c. 1660–1570 BC",
        label: "Delta horseshoe-shaped houses (Hyksos era)", center: [31.2, 31.2],
        ring: [[30.95, 31.05], [31.35, 31.12], [31.6, 30.98], [31.5, 30.78], [31.1, 30.78]],
        sRef: "Genesis 47:27; Exodus 1:7",
        sQuote: "“And the children of Israel were fruitful, and increased abundantly, and multiplied, and waxed exceeding mighty; and the land was filled with them.” (Ex 1:7)",
        sNote: "Israel grew into a great people while living in Egypt.",
        hText: "Archaeology in the Delta region of Goshen has found a distinctive horseshoe-shaped house: a large dwelling curving around a front courtyard. Egyptians did not build houses this way, but the plan is common in later Israel, and it dates back to this time frame, suggesting a Hebrew or at least Semitic population living there. Gore notes such digs have been difficult but encouraging.",
        witnesses: "Bruce Gore, Ep. 7 (Delta archaeology)" }
    ],
    "bej-slavery-exodus": [
      { id: "new-kingdom", type: "territory", color: "#38bdf8", date: "1570–1446 BC",
        label: "18th Dynasty · New Kingdom Egypt (from 1570 BC)", center: [31.3, 27.3],
        ring: [[32.65, 29.85], [32.32, 29.54], [33.74, 24.5], [32.61, 22.82], [31.06, 22.68], [30.62, 25.2], [30.94, 25.96], [29.36, 30.81], [31.0, 31.47], [33.56, 30.97]],
        sRef: "Exodus 1:8–11",
        sQuote: "“Now there arose up a new king over Egypt, which knew not Joseph.” (Ex 1:8)",
        sNote: "A new dynasty brought a new and hostile policy toward the Hebrews.",
        hText: "Ahmose (1570–1546 BC), first king of the 18th Dynasty, finished driving out the Hyksos and began the New Kingdom, which lasted about 500 years. He created Egypt's first paid standing army and was the first to use chariots, the weapon prominent in the Exodus account. Gore sees Ahmose as the most likely \"king who knew not Joseph\": the Hebrews were associated with the hated Hyksos, which explains the sudden hostility and the fear that they might join Egypt's enemies (Ex 1:9–10).",
        witnesses: "Bruce Gore, Ep. 8" },
      { id: "goshen-bondage", type: "area", color: "#22c55e", date: "c. 1570–1446 BC",
        label: "Goshen · Israel enslaved (c. 1570–1446 BC)", center: [31.95, 30.62],
        ring: [[31.55, 30.85], [32.05, 30.95], [32.4, 30.75], [32.35, 30.45], [31.95, 30.35], [31.55, 30.5]],
        sRef: "Exodus 1:11–14; 8:22; 9:26",
        sQuote: "“Therefore they did set over them taskmasters to afflict them with their burdens.” (Ex 1:11)",
        sNote: "Israel's home in Goshen became the place of its hard bondage, yet Goshen was spared the plagues.",
        hText: "After the Hyksos expulsion the Hebrews stayed in Goshen, but under the 18th Dynasty they were put to forced labor. Gore notes the new rulers feared the Hebrews, linked with the Hyksos, might become a fifth column if the Hyksos ever returned, the very concern Exodus 1 gives for enslaving them.",
        witnesses: "Bruce Gore, Ep. 7–8" }
    ],
    "bej-judges-world": [
      { id: "egypt", type: "territory", color: "#facc15", date: "c. 1400 BC",
        label: "Egypt · New Kingdom (c. 1400 BC)", center: [31.2, 26.8],
        ring: [[32.65, 29.85], [32.32, 29.54], [33.74, 24.5], [32.61, 22.82], [31.06, 22.68], [30.62, 25.2], [30.94, 25.96], [29.36, 30.81], [31.0, 31.47], [33.56, 30.97]],
        sRef: "Joshua 24:17; Judges 2:16",
        sQuote: "“The LORD our God, he it is that brought us up and our fathers out of the land of Egypt.” (Josh 24:17)",
        sNote: "Israel remembered Egypt as the land of its bondage and God's deliverance.",
        hText: "About 1400 BC, as Israel was entering Canaan, Egypt was one of the great powers. Concerned about the rising Hittites, Egypt formed an alliance with Mitanni. Amenhotep III (1386–1349 BC) kept that alliance, and Israel sat in the middle of this international power play.",
        witnesses: "Bruce Gore, Ep. 9" },
      { id: "egypt-levant", type: "territory", color: "#facc15", date: "c. 1400 BC", alpha: 0.18,
        label: "Egyptian control in Canaan & Syria (c. 1400 BC)", center: [36.3, 33.6],
        ring: [[34.3, 31.3], [34.9, 33.3], [35.6, 34.9], [36.3, 36.2], [37.6, 36.3], [37.2, 34.6], [36.2, 32.6], [35.3, 30.6], [34.6, 30.4]],
        sRef: "Joshua 13:3",
        sQuote: "“From Sihor, which is before Egypt, even unto the borders of Ekron northward, which is counted to the Canaanite.” (Josh 13:3)",
        sNote: "The land still to be possessed reached to the border of Egypt.",
        hText: "Thutmose III had pushed Egyptian control north through Canaan until it touched the Hittite sphere, and the border city between them was Kadesh. About 1400 BC the Phoenician coastal cities were Egyptian allies, which is why their kings later wrote to Akhenaten for help.",
        witnesses: "Bruce Gore, Ep. 8–9" },
      { id: "mitanni", type: "territory", color: "#34d399", date: "c. 1400 BC",
        label: "Mitanni (c. 1400 BC)", center: [40.3, 36.9],
        ring: [[36.6, 36.6], [38.0, 37.6], [40.5, 37.8], [42.8, 37.2], [43.6, 36.2], [42.0, 35.4], [39.8, 35.3], [37.8, 35.6]],
        sRef: "Judges 3:8",
        sQuote: "“The LORD sold them into the hand of Chushanrishathaim king of Mesopotamia.” (Judg 3:8)",
        sNote: "Israel's first oppressor in Judges was a king of Aram-naharaim (Mesopotamia), the region of Mitanni.",
        hText: "Mitanni, a Hurrian kingdom of northern Mesopotamia, was one of the world powers about 1400 BC and Egypt's ally against the Hittites. By about 1350 BC the Hittite king Suppiluliuma I (1360–1320 BC) had driven Mitanni eastward out of the way.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "hittites", type: "territory", color: "#f87171", date: "c. 1400 BC",
        label: "Hittites · Anatolia (c. 1400 BC)", center: [34.3, 39.3],
        ring: [[30.6, 37.6], [32.0, 40.05], [35.96, 41.69], [37.25, 41.03], [40.46, 40.99], [41.18, 39.9], [39.6, 38.2], [37.5, 37.6], [34.5, 37.3], [31.5, 37.0]],
        sRef: "Joshua 1:4; Genesis 23:10",
        sQuote: "“From the wilderness and this Lebanon even unto the great river, the river Euphrates, all the land of the Hittites… shall be your coast.” (Josh 1:4)",
        sNote: "The Hittites had a reputation as a brutal, warlike people, intimidating to Joshua's generation.",
        hText: "The Hittites of Anatolia (modern Turkey) were long thought to be a minor tribal group until Hugo Winckler excavated their capital Hattusa in about 1906. The Hittite Empire (c. 1450–1100 BC) began with Tudhaliya, who freed Aleppo from Egypt about 1450 BC and pushed the Egyptians back.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "hittite-south", type: "territory", color: "#f87171", date: "c. 1350 BC", alpha: 0.2,
        label: "Hittite push south toward Kadesh (c. 1350 BC)", center: [37.2, 36.0],
        ring: [[35.9, 36.75], [36.3, 34.9], [35.4, 34.0], [36.4, 34.4], [37.3, 34.9], [38.5, 36.2], [38.8, 36.8], [37.0, 37.1]],
        sRef: "Judges 1:26",
        sQuote: "“And the man went into the land of the Hittites, and built a city, and called the name thereof Luz.” (Judg 1:26)",
        sNote: "Scripture remembers Hittite lands north of Israel.",
        hText: "About 1350 BC the Hittites under Suppiluliuma I pushed south down the Mediterranean coast for trade, pressing toward Kadesh, while Egypt reached up toward the same region. The Phoenician cities were caught in the squeeze.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "kassite", type: "territory", color: "#c084fc", date: "c. 1400–1200 BC",
        label: "Kassite Babylon (c. 1595–1155 BC)", center: [46.3, 32.9],
        ring: [[44.0, 33.37], [46.11, 34.69], [49.45, 32.52], [48.09, 31.0], [44.39, 31.74]],
        sRef: "Genesis 10:10",
        sQuote: "“And the beginning of his kingdom was Babel, and Erech, and Accad, and Calneh, in the land of Shinar.” (Gen 10:10)",
        sNote: "Babylon, in the land of Shinar, was an ancient center of power.",
        hText: "After the Hittite king Mursili I raided down the Euphrates and wiped out Babylon in 1595 BC, Kassite rulers took over and held Babylon for about 400 years. About 1400 BC Kassite Babylon was one of the world powers, though fairly quiet.",
        witnesses: "Bruce Gore, Ep. 9–10" }
    ]
  };

  var ROUTES = {
    "bej-joseph-hyksos": [
      { id: "jacob-goshen", kind: "family", date: "1660 BC", label: "Jacob's family: Canaan → Goshen (1660 BC)",
        path: [[31.25, 35.21], [31.2, 34.8], [31.05, 34.25], [31.0, 33.4], [30.85, 32.6], [30.7, 32.05]] }
    ],
    "bej-slavery-exodus": [
      { id: "moses-midian", kind: "moses", date: "c. 1486 BC", label: "Moses flees to Midian across northern Sinai (c. 1486 BC)",
        path: [[30.8, 31.83], [30.95, 32.6], [31.05, 33.6], [30.9, 34.4], [30.3, 34.8], [29.3, 35.1], [28.6, 35.3]] },
      { id: "exodus", kind: "exodus", date: "1446 BC", label: "Exodus route to the Nuweiba beach (1446 BC)",
        path: [[30.8, 31.83], [30.6, 32.3], [30.55, 33.0], [30.3, 33.8], [29.9, 34.5], [29.5, 34.85], [29.2, 34.75], [28.98, 34.66]] },
      { id: "crossing", kind: "exodus", date: "1446 BC", sea: false, label: "Red Sea crossing: Nuweiba → Midian shore (1446 BC)",
        path: [[28.98, 34.66], [28.9, 34.75], [28.8, 34.84]] },
      { id: "to-sinai", kind: "exodus", date: "1446 BC", label: "To Mount Sinai in Midian (1446 BC)",
        path: [[28.8, 34.84], [28.65, 35.1], [28.55, 35.4]] }
    ],
    "bej-judges-world": [
      { id: "hittite-push", kind: "hittite", date: "c. 1350 BC", label: "Hittites push south toward Kadesh (c. 1350 BC)",
        path: [[40.02, 34.62], [38.6, 36.2], [37.2, 36.6], [36.3, 36.3], [35.3, 36.4], [34.56, 36.52]] },
      { id: "apiru-push", kind: "apiru", date: "c. 1350 BC", label: "\"Apiru\" pressing north (c. 1350 BC)",
        path: [[31.9, 35.2], [32.6, 35.3], [33.2, 35.35], [33.6, 35.4]] },
      { id: "sea-land", kind: "sea", date: "c. 1200–1175 BC", label: "Sea Peoples by land through Anatolia & down the coast (c. 1200 BC)",
        path: [[38.0, 27.4], [38.5, 30.0], [37.8, 33.0], [37.0, 35.5], [36.2, 36.1], [35.3, 35.9], [34.4, 35.8], [33.56, 35.38], [32.8, 35.0], [32.05, 34.75], [31.5, 34.47]] },
      { id: "sea-sea", kind: "sea", date: "c. 1200 BC", dashed: true, label: "Sea Peoples by sea toward Egypt (c. 1200 BC)",
        path: [[37.5, 26.5], [35.5, 27.5], [33.8, 29.5], [32.5, 31.0], [31.6, 31.8]] },
      { id: "sea-philistia", kind: "sea", date: "c. 1175 BC", label: "Sea Peoples pushed back into southern Canaan → Philistines (c. 1175 BC)",
        path: [[31.2, 32.3], [31.35, 33.4], [31.5, 34.2], [31.8, 34.65]] }
    ]
  };
  var ROUTE_COLORS = { family: "#22c55e", moses: "#f59e0b", exodus: "#38bdf8", hittite: "#f87171", apiru: "#a3e635", sea: "#e879f9" };
  var ROUTE_LEGEND = {
    "bej-joseph-hyksos": [["family", "Jacob's family to Goshen"]],
    "bej-slavery-exodus": [["moses", "Moses flees to Midian"], ["exodus", "Exodus route & crossing"]],
    "bej-judges-world": [["hittite", "Hittite push south"], ["apiru", "\"Apiru\" pressing north"], ["sea", "Sea Peoples"]]
  };

  // ------------------------------------------------------------------ pins
  var PINS = {
    "bej-joseph-hyksos": [
      { id: "abraham-egypt", short: "Abraham in Egypt", lat: 29.85, lon: 31.22, color: "#fbbf24",
        name: "Abraham in Egypt during the Famine", date: "c. 1875 BC", place: "Lower Egypt · 12th Dynasty, reign of Senusret III (1878–1841 BC)",
        sRef: "Genesis 12:10", sQuote: "“And there was a famine in the land: and Abram went down into Egypt to sojourn there; for the famine was grievous in the land.” (Gen 12:10)",
        sNote: "Famine drove Abraham and Sarah into Egypt, where Pharaoh took Sarah into his house until the LORD plagued his house.",
        hText: "The 12th Dynasty began about 1991 BC, and Abraham was born about 1951 BC. Senusret III ruled 1878–1841 BC, and during his reign Abraham came to Canaan and, in a famine, went down to Egypt about 1875 BC, when he was about 75. Gore notes Abraham likely arrived with several thousand people and was treated as a sheikh deserving courtesy. Isaac's birth and the destruction of Sodom followed about 1851 BC.",
        witnesses: "Bruce Gore, Ep. 6–7" },
      { id: "hyksos-arrive", short: "Hyksos \"Shepherd Kings\" arrive", lat: 30.95, lon: 31.3, color: "#f59e0b", farOffset: [0, -30], farH: "CENTER", farV: "BOTTOM",  labelOffset: [-12, -6], labelH: "RIGHT",
        name: "Hyksos \"Shepherd Kings\" Rise in Northern Egypt", date: "c. 1720 BC", place: "Nile Delta · Second Intermediate Period",
        sRef: "Genesis 46:34", sQuote: "“Thy servants' trade hath been about cattle… for every shepherd is an abomination unto the Egyptians.” (Gen 46:34)",
        sNote: "Shepherds were looked down on by the Egyptians, yet a shepherd people came to rule the north.",
        hText: "About 1720 BC the Semitic Hyksos, called the \"Shepherd Kings,\" began to appear in force in northern Egypt. Gore thinks they were most likely Amorites who moved in quietly rather than invading, though Manetho described a violent invasion. Central authority had collapsed, and the 15th Dynasty Hyksos in the north ruled alongside the 13th–14th Dynasties in the south. The same year, about 1720 BC, Jacob fled from Esau to Haran.",
        witnesses: "Bruce Gore, Ep. 7; Manetho" },
      { id: "haran", short: "Jacob flees to Haran · Joseph born", lat: 36.86, lon: 39.03, color: "#fde68a",
        name: "Haran — Jacob Flees from Esau & Joseph Is Born", date: "c. 1720–1700 BC", place: "Haran, Upper Mesopotamia",
        sRef: "Genesis 27:43; 30:25", sQuote: "“Arise, flee thou to Laban my brother to Haran.” (Gen 27:43) · “And it came to pass, when Rachel had born Joseph, that Jacob said unto Laban, Send me away.” (Gen 30:25)",
        sNote: "Jacob fled to his mother's family in Haran, served Laban, and Joseph was born there.",
        hText: "Jacob, born in 1791 BC, fled from Esau to Haran about 1720 BC, about the time the Hyksos period began in Egypt. He stayed about 20 years, and Joseph was born to Rachel about 1700 BC, just before Jacob left Haran to return to Canaan.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "joseph-sold", short: "Joseph sold into Egypt", lat: 30.55, lon: 31.6, color: "#fb923c", farOffset: [-12, 20], farH: "RIGHT", farV: "TOP",  labelOffset: [-12, 6], labelH: "RIGHT",
        name: "Joseph Sold into Egypt (Age 17)", date: "1683 BC", place: "Egypt · Hyksos era, Semitic rulers in the north",
        sRef: "Genesis 37:28; 39:1–2", sQuote: "“Then there passed by Midianites merchantmen; and they drew and lifted up Joseph out of the pit, and sold Joseph to the Ishmeelites for twenty pieces of silver: and they brought Joseph into Egypt.” (Gen 37:28)",
        sNote: "Joseph was sold by his brothers and bought by Potiphar, an officer of Pharaoh.",
        hText: "If Joseph was born in 1700 BC, he was 17 when his brothers sold him in 1683 BC, right in the middle of the Hyksos era. He arrived when authority was decentralized and Semitic rulers controlled northern Egypt, which Gore sees as part of how God in his providence prepared the way. Joseph entered the house of Potiphar, captain of the guard.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "vizier", short: "Joseph made vizier of Egypt", lat: 30.79, lon: 31.82, color: "#f59e0b", farOffset: [12, 0], farH: "LEFT", farV: "CENTER",  labelOffset: [14, -34], labelH: "LEFT",
        name: "Avaris — Joseph Made Vizier of Egypt (Age 30)", date: "c. 1670 BC", place: "Avaris (Tell el-Dab'a) · Hyksos capital in the Delta",
        sRef: "Genesis 41:40–41", sQuote: "“Thou shalt be over my house, and according unto thy word shall all my people be ruled… See, I have set thee over all the land of Egypt.” (Gen 41:40–41)",
        sNote: "Pharaoh set Joseph over Egypt after he interpreted the dreams of seven years of plenty and seven of famine.",
        hText: "About 1670 BC Joseph, 30 years old, became vizier of Egypt, the prime minister with sweeping authority. Gore notes the powerful vizier office developed in this period, first in the south and then in the north. Joseph may have been trusted quickly partly because the Hyksos rulers were themselves Semitic. Seven years of plenty followed, and Joseph stored grain for the famine to come.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "thebes-17", short: "17th Dynasty rises at Thebes", lat: 25.7, lon: 32.64, color: "#60a5fa",
        name: "Thebes — The Native 17th Dynasty Begins to Rise", date: "1663 BC", place: "Thebes (Luxor), Upper Egypt",
        sRef: "Genesis 41:53–54", sQuote: "“And the seven years of plenteousness, that was in the land of Egypt, were ended. And the seven years of dearth began to come.” (Gen 41:53–54)",
        sNote: "The years of plenty ended and the famine Joseph foretold began.",
        hText: "In 1663 BC, at the tail end of the years of plenty, the 17th Dynasty began to gain strength in the south at Thebes. It may have been the plenty of those years that helped it build power, and it would eventually drive out the Hyksos and reunite Egypt.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "famine", short: "Seven-year famine begins", lat: 30.3, lon: 31.25, color: "#d97706", farOffset: [-12, 4], farH: "RIGHT", farV: "CENTER",  labelOffset: [-12, 8], labelH: "RIGHT",
        name: "The Seven-Year Famine Begins", date: "1662 BC", place: "Egypt & Canaan",
        sRef: "Genesis 41:56–57", sQuote: "“And the famine was over all the face of the earth: and Joseph opened all the storehouses… and sold unto the Egyptians.” (Gen 41:56)",
        sNote: "The famine spread over all lands, and all countries came to Egypt to buy grain.",
        hText: "In 1662 BC the seven years of famine recorded in Genesis 41 began. Joseph, as vizier, opened the storehouses, and the famine eventually brought his brothers down to Egypt to buy grain.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "goshen-settle", short: "Jacob's family settles in Goshen", lat: 30.7, lon: 32.05, color: "#22c55e", farOffset: [12, 14], farH: "LEFT", farV: "TOP",  labelOffset: [12, -4], labelH: "LEFT",
        name: "Goshen — Jacob's Family Settles in Egypt", date: "1660 BC", place: "Goshen, eastern Nile Delta",
        sRef: "Genesis 46:28–29; 47:5–6", sQuote: "“The land of Egypt is before thee; in the best of the land make thy father and brethren to dwell; in the land of Goshen let them dwell.” (Gen 47:6)",
        sNote: "Joseph was reunited with his father, and Pharaoh gave the family Goshen.",
        hText: "In 1660 BC Jacob's whole family, perhaps several thousand people, moved to Egypt and settled in Goshen in the Delta, the richest and most comfortable region of Egypt. The Hyksos who controlled that region permitted them to live there.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "horseshoe-pin", short: "Delta horseshoe-shaped houses", lat: 30.93, lon: 31.25, color: "#f472b6", farOffset: [-12, -10], farH: "RIGHT", farV: "BOTTOM",  labelOffset: [-12, -8], labelH: "RIGHT",
        name: "Nile Delta — Horseshoe-Shaped Houses", date: "Hyksos era, c. 1660–1570 BC", place: "Delta region of Goshen",
        sRef: "Exodus 1:7", sQuote: "“And the children of Israel were fruitful, and increased abundantly, and multiplied, and waxed exceeding mighty; and the land was filled with them.” (Ex 1:7)",
        sNote: "Israel grew into a multitude in the land of Egypt.",
        hText: "In the Delta region of Goshen archaeologists have found a peculiar horseshoe-shaped house with a front courtyard, unknown in Egyptian building but common in later Israel, dating back to this time frame. It suggests a Hebrew or at least Semitic population lived there. Gore calls the finds intriguing and encouraging, though such investigations in Egypt have been difficult.",
        witnesses: "Bruce Gore, Ep. 7 (Delta archaeology)" },
      { id: "jacob-dies", short: "Jacob dies", lat: 30.62, lon: 31.75, color: "#a3e635", farOffset: [12, 30], farH: "LEFT", farV: "TOP",  labelOffset: [0, 20], labelV: "TOP",
        name: "Goshen — Jacob Dies at 130", date: "1646 BC", place: "Goshen, Egypt · buried in Canaan at Machpelah",
        sRef: "Genesis 47:28; 49:33", sQuote: "“And Jacob lived in the land of Egypt seventeen years: so the whole age of Jacob was an hundred forty and seven years.” (Gen 47:28)",
        sNote: "Jacob blessed his sons and asked to be buried with his fathers in Canaan.",
        hText: "In 1646 BC Jacob died, after living 17 years in Egypt (Genesis 47:28 gives his age as 147). Joseph carried him to Canaan to be buried in the cave of Machpelah.",
        witnesses: "Bruce Gore, Ep. 7" },
      { id: "joseph-dies", short: "Joseph dies (age 110)", lat: 30.72, lon: 31.6, color: "#fdba74", farOffset: [-12, 2], farH: "RIGHT", farV: "CENTER",  labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP",
        name: "Egypt — Joseph Dies at 110", date: "1590 BC", place: "Egypt · embalmed and put in a coffin",
        sRef: "Genesis 50:24–26", sQuote: "“God will surely visit you, and bring you out of this land… And Joseph died, being an hundred and ten years old: and they embalmed him, and he was put in a coffin in Egypt.” (Gen 50:24–26)",
        sNote: "Joseph died trusting God would bring Israel out, and asked that his bones be carried up.",
        hText: "Joseph died in 1590 BC at 110 years old, about 20 years before the Hyksos were expelled. His memory was tied to the Hebrew population associated with the Hyksos, which helps explain the later hostility of the 18th Dynasty.",
        witnesses: "Bruce Gore, Ep. 7–8" },
      { id: "hyksos-expelled", short: "Hyksos expelled · 18th Dynasty", lat: 30.86, lon: 31.95, color: "#ef4444", farOffset: [12, -26], farH: "LEFT", farV: "BOTTOM",  labelOffset: [12, -20], labelH: "LEFT",
        name: "Avaris — Hyksos Expelled & the 18th Dynasty Begins", date: "1570 BC", place: "Avaris, Nile Delta",
        sRef: "Exodus 1:8", sQuote: "“Now there arose up a new king over Egypt, which knew not Joseph.” (Ex 1:8)",
        sNote: "After the Hyksos fell, a new dynasty arose that turned against Israel.",
        hText: "In 1570 BC the Hyksos were driven out, a firm date that marks the rise of the 18th Dynasty and the New Kingdom. The last 17th Dynasty king, Kamose, died fighting the Hyksos, and Ahmose finished the expulsion. The new rulers despised the Hyksos and the Hebrews associated with them.",
        witnesses: "Bruce Gore, Ep. 7–8" }
    ],
    "bej-slavery-exodus": [
      { id: "ahmose", short: "Ahmose · \"king who knew not Joseph\"", lat: 25.72, lon: 32.61, color: "#38bdf8",
        name: "Thebes — Ahmose & the Rise of the 18th Dynasty", date: "1570–1546 BC", place: "Thebes, Upper Egypt · start of the New Kingdom",
        sRef: "Exodus 1:8–10", sQuote: "“Now there arose up a new king over Egypt, which knew not Joseph. And he said unto his people, Behold, the people of the children of Israel are more and mightier than we… lest they join also unto our enemies, and fight against us.” (Ex 1:8–10)",
        sNote: "The new king feared Israel would side with Egypt's enemies.",
        hText: "Ahmose (1570–1546 BC) finished driving out the Hyksos, founded the 18th Dynasty and created Egypt's first standing army and chariot corps. Gore thinks he is very likely the \"Pharaoh who did not know Joseph\": not that he had never heard of Joseph, but that Joseph stood for the Hebrews associated with the despised Hyksos, so the new ruler feared they might become a fifth column, exactly the fear Exodus 1 records.",
        witnesses: "Bruce Gore, Ep. 8" },
      { id: "pithom", short: "Pithom store city", lat: 30.56, lon: 32.1, color: "#f97316", farOffset: [10, -6], farH: "LEFT", 
        name: "Pithom — Store City Built by Israelite Slave Labor", date: "c. 1570–1446 BC", place: "Eastern Nile Delta",
        sRef: "Exodus 1:11", sQuote: "“Therefore they did set over them taskmasters to afflict them with their burdens. And they built for Pharaoh treasure cities, Pithom and Raamses.” (Ex 1:11)",
        sNote: "Israel was forced to build store cities for Pharaoh.",
        hText: "Under the 18th Dynasty the Hebrews who remained in Goshen after the Hyksos expulsion were put to hard labor. Gore notes the new dynasty's hostility came from linking the Hebrews with the hated Hyksos, and the fear that they might join Egypt's enemies.",
        witnesses: "Bruce Gore, Ep. 8; Exodus 1" },
      { id: "rameses", short: "Rameses store city", lat: 30.8, lon: 31.83, color: "#f97316", farOffset: [-10, -24], farH: "RIGHT",  labelOffset: [12, -30], labelH: "LEFT",
        name: "Raamses — Store City & Starting Point of the Exodus", date: "c. 1570–1446 BC", place: "Pi-Ramesses / Avaris area, Nile Delta",
        sRef: "Exodus 1:11; 12:37", sQuote: "“And the children of Israel journeyed from Rameses to Succoth, about six hundred thousand on foot that were men, beside children.” (Ex 12:37)",
        sNote: "Israel built Raamses as slaves and later set out from there.",
        hText: "Raamses lay in the Delta near the old Hyksos capital Avaris, in the region of Goshen where Israel lived. Gore notes the 18th Dynasty was the first to use chariots, so the chariots of the Exodus account fit this period.",
        witnesses: "Bruce Gore, Ep. 8; Exodus 1, 12" },
      { id: "goshen-slaves", short: "Goshen · Israel in bondage", lat: 30.66, lon: 31.98, color: "#22c55e", farOffset: [10, 16], farH: "LEFT", farV: "TOP", 
        name: "Goshen — Israel Multiplies and Is Enslaved", date: "c. 1570–1446 BC", place: "Goshen, eastern Nile Delta",
        sRef: "Exodus 1:7, 12–14", sQuote: "“But the more they afflicted them, the more they multiplied and grew… and they made their lives bitter with hard bondage.” (Ex 1:12, 14)",
        sNote: "Oppression did not stop Israel's growth.",
        hText: "Goshen, where Jacob's family settled in 1660 BC, became the place of Israel's bondage under the 18th Dynasty. Amenhotep I (about 25 years) carried on the policies of his father Ahmose, including the harsh treatment of the Hebrews.",
        witnesses: "Bruce Gore, Ep. 7–8" },
      { id: "hatshepsut", short: "Hatshepsut · Moses drawn from the Nile", lat: 25.74, lon: 32.61, color: "#fbbf24", labelOffset: [14, 10], labelH: "LEFT", labelV: "TOP",
        name: "Hatshepsut — Pharaoh's Daughter & Moses' Upbringing", date: "c. 1526–1480s BC", place: "Thebes · Deir el-Bahri mortuary temple",
        sRef: "Exodus 2:5–10; Acts 7:22", sQuote: "“And the daughter of Pharaoh came down to wash herself at the river… And she had compassion on him… And the child grew, and she brought him unto Pharaoh's daughter, and he became her son.” (Ex 2:5, 6, 10)",
        sNote: "Moses was raised as the son of Pharaoh's daughter and was learned in all the wisdom of the Egyptians.",
        hText: "Counting 480 years back from Solomon's Temple puts the Exodus about 1447–1445 BC; Moses was 80 then, so he was born about 1526 BC, near the start of Thutmose I's reign (1524–1518 BC). Gore sees Hatshepsut, Thutmose I's daughter, as the most obvious candidate for the daughter of Pharaoh who drew Moses from the river. When she became sole ruler (from about 1498 BC) Moses was about 30, and some have suggested she was grooming her adopted son as successor. Thutmose III later tried to erase her memory.",
        witnesses: "Bruce Gore, Ep. 8; Josephus" },
      { id: "moses-flees", short: "Moses flees to Midian", lat: 28.55, lon: 35.35, color: "#f59e0b",
        name: "Midian — Moses Flees from Egypt", date: "c. 1486 BC", place: "Midian, northwest Arabian Peninsula",
        sRef: "Exodus 2:11–15; Acts 7:23–29", sQuote: "“Now when Pharaoh heard this thing, he sought to slay Moses. But Moses fled from the face of Pharaoh, and dwelt in the land of Midian.” (Ex 2:15)",
        sNote: "Moses killed an Egyptian taskmaster and fled; he stayed in Midian 40 years.",
        hText: "Hatshepsut died unexpectedly in the mid-1480s BC, and Moses, closely tied to her, was viewed as an enemy by Thutmose III. Near 40, Moses went out to his people, killed a taskmaster, and fled across the northern Sinai trade route to Midian in present-day Saudi Arabia, where he married Zipporah. Meanwhile Thutmose III became one of Egypt's greatest military rulers and pushed Egyptian control through Canaan up to the Hittite border at Kadesh.",
        witnesses: "Bruce Gore, Ep. 8" },
      { id: "amenhotep2", short: "Amenhotep II · Exodus Pharaoh", lat: 25.69, lon: 32.66, color: "#ef4444", labelOffset: [-14, 26], labelH: "RIGHT", labelV: "TOP",
        name: "Amenhotep II — The Pharaoh of the Exodus", date: "c. 1450–1425 BC (Exodus 1446/1447 BC)", place: "Thebes, Upper Egypt",
        sRef: "Exodus 5:2; 1 Kings 6:1", sQuote: "“And Pharaoh said, Who is the LORD, that I should obey his voice to let Israel go?” (Ex 5:2) · “In the four hundred and eightieth year after the children of Israel were come out of the land of Egypt… Solomon began to build the house of the LORD.” (1 Kings 6:1)",
        sNote: "The proud Pharaoh refused Moses, and the ten plagues followed.",
        hText: "Amenhotep II, son of Thutmose III, came to the throne about 1450 BC. By 1 Kings 6:1 the Exodus fell 480 years before the Temple, about 1447–1445 BC. He was young, athletic and arrogant, shown on a granite stele shooting arrows from a racing chariot. About 1447 BC the 80-year-old Moses came saying \"Let my people go.\" The ten plagues, a calculated attack on Pharaoh and Egypt's gods, took about a year. Gore notes his later reign is strangely quiet, as if a catastrophe had deflated him, and that ancient kings did not record their defeats.",
        witnesses: "Bruce Gore, Ep. 8–9" },
      { id: "nuweiba", short: "Nuweiba · Red Sea crossing", lat: 28.97, lon: 34.65, color: "#38bdf8",
        name: "Nuweiba Beach — The Red Sea Crossing", date: "1446 BC", place: "Nuweiba, western shore of the Gulf of Aqaba",
        sRef: "Exodus 14:2, 13–14, 21–22", sQuote: "“Speak unto the children of Israel, that they turn and encamp before Pihahiroth, between Migdol and the sea.” (Ex 14:2) · “Fear ye not, stand still, and see the salvation of the LORD.” (Ex 14:13)",
        sNote: "Trapped between Pharaoh's chariots and the sea, Israel saw the LORD divide the waters.",
        hText: "Gore's hypothesis (a minority view, as he notes there is no majority view) is that Israel crossed the Sinai and reached the top of the Gulf of Aqaba, then was told to \"turn back\" south along the gulf to the broad Nuweiba beach, reached by a narrow wadi. Hemmed in by mountains and water, they were trapped as Pharaoh's chariots came down the wadi. A shallow underwater land bridge crosses the gulf there, while the rest is precipitously deep. Gore takes no position on claimed underwater finds.",
        witnesses: "Bruce Gore, Ep. 8–9" },
      { id: "midian-sinai", short: "Mount Sinai in Midian", lat: 28.5, lon: 35.45, color: "#a78bfa", labelOffset: [12, 20], labelH: "LEFT", labelV: "TOP",
        name: "Mount Sinai in Midian (Arabia)", date: "1446–1445 BC", place: "Midian, northwest Arabia (present-day Saudi Arabia)",
        sRef: "Exodus 3:12; Galatians 4:25", sQuote: "“When thou hast brought forth the people out of Egypt, ye shall serve God upon this mountain.” (Ex 3:12) · “For this Agar is mount Sinai in Arabia.” (Gal 4:25)",
        sNote: "God told Moses at the burning bush in Midian that Israel would serve him on that mountain.",
        hText: "Gore holds that Mount Sinai is most likely in Midian, present-day Saudi Arabia: the standard Jewish view, the view of Josephus and the Septuagint, and Paul's statement that Sinai is in Arabia. The traditional Jebel Musa site traces back to Christian monks of later centuries and lay near Egyptian mining and military posts. Israel spent one year at Sinai receiving the law and building the tabernacle, then wandered about 40 years within roughly 100–200 miles.",
        witnesses: "Bruce Gore, Ep. 8–9; Josephus; Septuagint" },
      { id: "dream-stele", short: "Dream Stele · Thutmose IV", lat: 29.975, lon: 31.134, color: "#f472b6",
        name: "Giza Sphinx — Thutmose IV's Dream Stele", date: "1419–1386 BC", place: "Giza, between the paws of the Sphinx",
        sRef: "Exodus 12:29", sQuote: "“And it came to pass, that at midnight the LORD smote all the firstborn in the land of Egypt, from the firstborn of Pharaoh that sat on his throne unto the firstborn of the captive.” (Ex 12:29)",
        sNote: "The death of the firstborn struck Pharaoh's own house.",
        hText: "Thutmose IV (1419–1386 BC) faced a disputed succession. Gore notes this fits the Exodus account, since Amenhotep II's firstborn would have died on Passover night. The Dream Stele tells how Thutmose slept at the feet of the Sphinx and was promised the throne if he cleared the sand from its paws, propaganda to support his claim. His reign was otherwise peaceful.",
        witnesses: "Bruce Gore, Ep. 9" }
    ],
    "bej-judges-world": [
      { id: "egypt-1400", short: "Egypt · world power", lat: 25.7, lon: 32.64, color: "#facc15", farOffset: [-10, -4], farH: "RIGHT", 
        name: "Egypt — A World Power about 1400 BC", date: "c. 1400 BC", place: "Thebes, Upper Egypt",
        sRef: "Joshua 24:6–7", sQuote: "“I brought your fathers out of Egypt: and ye came unto the sea; and the Egyptians pursued after your fathers with chariots and horsemen.” (Josh 24:6)",
        sNote: "Joshua recalled God's deliverance from Egypt as Israel settled the land.",
        hText: "About 1400 BC the world powers were Egypt, Mitanni, the Hittites and Kassite Babylon. Egypt, worried about the Hittites, allied with Mitanni, and Israel was sandwiched in the middle. Israel's main conquest of Canaan took about seven years, roughly 1407–1400 BC.",
        witnesses: "Bruce Gore, Ep. 9" },
      { id: "mitanni-pin", short: "Mitanni · world power", lat: 36.83, lon: 40.07, color: "#34d399",
        name: "Mitanni — Egypt's Ally against the Hittites", date: "c. 1400 BC", place: "Northern Mesopotamia (Washukanni region)",
        sRef: "Judges 3:8", sQuote: "“Therefore the anger of the LORD was hot against Israel, and he sold them into the hand of Chushanrishathaim king of Mesopotamia.” (Judg 3:8)",
        sNote: "The first judge, Othniel, delivered Israel from a Mesopotamian king.",
        hText: "Mitanni was one of the great powers about 1400 BC, allied with Egypt against the rising Hittites. By about 1350 BC Suppiluliuma I had pushed Mitanni off to the east.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "kassite-pin", short: "Kassite Babylon · world power", lat: 32.54, lon: 44.42, color: "#c084fc",
        name: "Babylon — The Kassite Dynasty", date: "c. 1400 BC (Kassites c. 1595–1155 BC)", place: "Babylon, southern Mesopotamia",
        sRef: "Genesis 11:9", sQuote: "“Therefore is the name of it called Babel; because the LORD did there confound the language of all the earth.” (Gen 11:9)",
        sNote: "Babylon began at Babel in the land of Shinar.",
        hText: "Kassite rulers took Babylon after the Hittite raid of 1595 BC and ruled about 400 years. About 1400 BC and through the Judges period Babylon was fairly quiet and subdued under the Kassites.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "hattusa", short: "Hattusa · Hittite capital", lat: 40.02, lon: 34.62, color: "#f87171",
        name: "Hattusa — Capital of the Hittite Empire", date: "c. 1450–1180 BC", place: "Boğazkale, central Anatolia (Turkey)",
        sRef: "Joshua 1:4", sQuote: "“All the land of the Hittites, and unto the great sea toward the going down of the sun, shall be your coast.” (Josh 1:4)",
        sNote: "The Hittites were a feared power in Joshua's world.",
        hText: "Hugo Winckler excavated Hattusa about 1906, proving the Hittites were a great empire. Its Lion Gate and a great library were found there, including the Egyptian-Hittite peace treaty of 1272 BC, written in Egyptian and Hittite, which served as a \"Hittite Rosetta Stone.\" The treaty followed the Battle of Kadesh and joined the two empires against rising Assyria.",
        witnesses: "Bruce Gore, Ep. 10" },
      { id: "joshua-dies", short: "Joshua dies", lat: 32.07, lon: 35.18, color: "#a3e635", farOffset: [10, 14], farH: "LEFT", farV: "TOP", 
        name: "Timnath-serah — Death of Joshua", date: "c. 1375 BC", place: "Hill country of Ephraim",
        sRef: "Joshua 23:14; 24:29", sQuote: "“Not one thing hath failed of all the good things which the LORD your God spake concerning you; all are come to pass.” (Josh 23:14)",
        sNote: "Joshua's farewell reminded Israel that God had kept every promise.",
        hText: "Joshua died about 1375 BC, during the reign of Amenhotep III (1386–1349 BC), shortly before the period of the Judges (about 1350–1050 BC). Amenhotep III kept Egypt's alliance with Mitanni against the Hittites.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "akhetaten", short: "Akhetaten · Amarna Letters", lat: 27.65, lon: 30.9, color: "#fbbf24",
        name: "Akhetaten (Amarna) — Akhenaten & the Amarna Letters", date: "c. 1350 BC", place: "Tell el-Amarna, Middle Egypt",
        sRef: "Judges 2:16, 18", sQuote: "“Nevertheless the LORD raised up judges, which delivered them out of the hand of those that spoiled them.” (Judg 2:16)",
        sNote: "In the Judges period Israel pressed its borders in Canaan.",
        hText: "Akhenaten (Amenhotep IV) moved Egypt's capital to Akhetaten and promoted worship of one god, the Aten. The Amarna Letters found there include pleas from Phoenician kings for help against the Hittites pressing from the north and the \"Apiru\" from the south. Akhenaten, a pacifist absorbed in religion, ignored them. He died in 1334 BC.",
        witnesses: "Bruce Gore, Ep. 9–10; Amarna Letters" },
      { id: "byblos", short: "Byblos · Amarna Letters", lat: 34.12, lon: 35.65, color: "#fcd34d", farOffset: [10, -8], farH: "LEFT", 
        name: "Byblos — Phoenician Pleas in the Amarna Letters", date: "c. 1350 BC", place: "Byblos (Gebal), Phoenician coast",
        sRef: "Joshua 13:5", sQuote: "“And the land of the Giblites, and all Lebanon, toward the sunrising.” (Josh 13:5)",
        sNote: "Gebal (Byblos) was on the northern edge of the land.",
        hText: "Phoenicia was a handful of semi-independent trading cities, Tyre, Sidon, Byblos and Beirut (ancient Beruta), closely tied to Egypt. About 1350 BC their kings wrote to Akhenaten pleading for help, squeezed between the Hittites from the north and the \"Apiru\" from the south.",
        witnesses: "Bruce Gore, Ep. 9; Amarna Letters" },
      { id: "beirut", short: "Beirut · Amarna Letters", lat: 33.9, lon: 35.5, color: "#fcd34d", farOffset: [-10, -6], farH: "RIGHT",  labelOffset: [-10, -16], labelH: "RIGHT",
        name: "Beirut (Beruta) — Phoenician City of the Amarna Letters", date: "c. 1350 BC", place: "Beirut, Phoenician coast",
        sRef: "Judges 3:3", sQuote: "“Namely, five lords of the Philistines, and all the Canaanites, and the Sidonians, and the Hivites that dwelt in mount Lebanon.” (Judg 3:3)",
        sNote: "The coastal peoples remained as a test for Israel.",
        hText: "Beirut, ancient Beruta, was one of the Phoenician cities whose kings appealed to Akhenaten in the Amarna Letters about 1350 BC.",
        witnesses: "Bruce Gore, Ep. 9" },
      { id: "sidon", short: "Sidon · Amarna Letters", lat: 33.56, lon: 35.37, color: "#fcd34d", farOffset: [-10, 2], farH: "RIGHT",  labelOffset: [-10, -16], labelH: "RIGHT",
        name: "Sidon — Phoenician City of the Amarna Letters", date: "c. 1350 BC", place: "Sidon, Phoenician coast",
        sRef: "Judges 10:12", sQuote: "“The Zidonians also, and the Amalekites, and the Maonites, did oppress you; and ye cried to me, and I delivered you.” (Judg 10:12)",
        sNote: "The Sidonians are named among Israel's oppressors in the Judges period.",
        hText: "Sidon was one of the Phoenician cities that wrote to Akhenaten about 1350 BC, caught between the Hittites and the \"Apiru.\"",
        witnesses: "Bruce Gore, Ep. 9" },
      { id: "tyre", short: "Tyre · Amarna Letters", lat: 33.27, lon: 35.2, color: "#fcd34d", farOffset: [-10, 10], farH: "RIGHT", farV: "TOP",  labelOffset: [-10, 18], labelH: "RIGHT", labelV: "TOP",
        name: "Tyre — Phoenician City of the Amarna Letters", date: "c. 1350 BC", place: "Tyre, Phoenician coast",
        sRef: "Joshua 19:29", sQuote: "“And then the coast turneth to Ramah, and to the strong city Tyre.” (Josh 19:29)",
        sNote: "Tyre marked the northern coast allotted to Asher.",
        hText: "Tyre was one of the Phoenician cities whose kings appealed to Akhenaten about 1350 BC for help against pressure from both north and south.",
        witnesses: "Bruce Gore, Ep. 9" },
      { id: "apiru", short: "\"Apiru\" pressing north", lat: 32.6, lon: 35.3, color: "#a3e635", farOffset: [10, 6], farH: "LEFT", 
        name: "Canaan — The \"Apiru\" of the Amarna Letters", date: "c. 1350 BC", place: "Canaan, south of Phoenicia",
        sRef: "Judges 2:21–23", sQuote: "“I also will not henceforth drive out any from before them of the nations which Joshua left when he died.” (Judg 2:21)",
        sNote: "Israel continued to struggle with the nations of Canaan through the Judges period.",
        hText: "The Amarna Letters complain of the \"Apiru\" (Habiru) pushing up from the south. Respectable historians have suggested the word may be the root of \"Hebrew.\" If so, it fits the Judges period, about 1350 BC and later, when Israel was pressing its borders northward.",
        witnesses: "Bruce Gore, Ep. 9–10; Amarna Letters" },
      { id: "kadesh", short: "Battle of Kadesh", lat: 34.56, lon: 36.52, color: "#ef4444", farOffset: [10, -6], farH: "LEFT", 
        name: "Kadesh — Ramesses II vs. the Hittites", date: "1276 BC", place: "Kadesh on the Orontes, Syria",
        sRef: "Judges 4:3–4", sQuote: "“And the children of Israel cried unto the LORD: for he had nine hundred chariots of iron.” (Judg 4:3)",
        sNote: "The Judges period was an age of chariot warfare; Deborah judged Israel about 1259–1219 BC.",
        hText: "Kadesh sat on the seam between the Hittites to the north and Egypt to the south. In 1276 BC, in the middle of the Judges period, Ramesses II and the Hittite king Muwatalli fought there in the biggest battle up to that time. It ended in a draw, though Ramesses claimed victory in propaganda. In 1272 BC Egypt and the Hittites made a peace treaty, the first recorded international treaty, against rising Assyria.",
        witnesses: "Bruce Gore, Ep. 8–10" },
      { id: "israel-stele", short: "Merneptah's Israel Stele", lat: 25.72, lon: 32.6, color: "#f472b6", farOffset: [10, 12], farH: "LEFT", farV: "TOP", 
        name: "Thebes — Merneptah's Israel Stele & the Sea Peoples", date: "1203 BC", place: "Thebes, Upper Egypt (stele now in the Egyptian Museum, Cairo)",
        sRef: "Judges 6:1–4", sQuote: "“And the children of Israel did evil in the sight of the LORD: and the LORD delivered them into the hand of Midian seven years.” (Judg 6:1)",
        sNote: "Israel was oppressed in the later Judges period, yet remained a people in its land; Gideon judged about 1212–1172 BC.",
        hText: "Merneptah, 13th son of Ramesses II, defeated the invading Sea Peoples in 1203 BC and recorded it on a stele known as the Israel Stele. One line says \"Israel is laid waste and has no seed,\" the earliest known mention of Israel by another nation. It is propaganda, but it shows Israel was already an established, recognized nation around 1200 BC.",
        witnesses: "Bruce Gore, Ep. 9; Merneptah Stele" },
      { id: "ashdod", short: "Ashdod · Mycenaean pottery", lat: 31.76, lon: 34.66, color: "#e879f9", farOffset: [-10, -6], farH: "RIGHT", 
        name: "Ashdod — Mycenaean Pottery & the Philistines", date: "c. 1175 BC", place: "Ashdod, Philistine coast",
        sRef: "Amos 9:7; Judges 13:1", sQuote: "“Have not I brought up Israel out of the land of Egypt? and the Philistines from Caphtor?” (Amos 9:7)",
        sNote: "Scripture links the Philistines with Caphtor, an Aegean homeland.",
        hText: "The Sea Peoples came from the far north by land and sea around 1200 BC, sweeping up Mycenaeans and dismantling the Hittites (whose empire ended about 1180 BC). Pushed back by Merneptah and later Ramesses III, they settled between Egypt and Israel. Mycenaean pottery found at Philistine cities such as Ashdod supports the view that the Sea Peoples were the forerunners of the Philistines.",
        witnesses: "Bruce Gore, Ep. 9–10" },
      { id: "gaza", short: "Gaza · Mycenaean pottery", lat: 31.5, lon: 34.47, color: "#e879f9", farOffset: [-10, 12], farH: "RIGHT", farV: "TOP", 
        name: "Gaza — Mycenaean Pottery & the Philistines", date: "c. 1175 BC", place: "Gaza, southern Philistine coast",
        sRef: "Judges 16:21; Deuteronomy 2:23", sQuote: "“But the Philistines took him, and put out his eyes, and brought him down to Gaza.” (Judg 16:21)",
        sNote: "Samson, near the end of the Judges period, fought the Philistines; the Avim dwelt in villages as far as Gaza.",
        hText: "Gaza was one of the Philistine cities where Mycenaean pottery has been found, reflecting the Aegean culture carried by the Sea Peoples who settled south of Israel and north of Egypt after being repelled by Egypt.",
        witnesses: "Bruce Gore, Ep. 9" }
    ]
  };

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bej-compare">');
    out.push('<div class="bej-box bej-scripture"><div class="bej-box-title">&#128220; What Scripture Said</div><div class="bej-ref">' + esc(p.sRef) + '</div><div class="bej-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bej-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bej-box bej-history"><div class="bej-box-title">&#127963; What Happened (Historical Context / Fulfillment)</div><div class="bej-hdate">' + esc(p.date) + '</div><div class="bej-htext">' + esc(p.hText) + '</div><div class="bej-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bej-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bej-swatch" : "bej-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bej-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bej-card" data-bej-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bej-top"><span class="bej-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bej-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bej-top"><span class="bej-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bej-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bej-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bej:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bej-nav">' + list.map(function (q) {
        return '<button type="button" class="bej-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bej-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bej-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bej-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bej-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bej-pin-minimized");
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

  function syncChrome() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var ours = !!body.querySelector(".bej-card") && !card.hidden;
    var btn = card.querySelector(".bej-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bej-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bej-pin-open", "bej-pin-minimized");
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

  function closeOurCard(k) {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    var c = body.querySelector(".bej-card");
    if (c && (!k || c.getAttribute("data-bej-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bej-pin-open", "bej-pin-minimized");
      body.innerHTML = "";
      syncChrome();
    }
  }

  // ------------------------------------------------------------------ map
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

  function itemFor(key, p, kindLabel) {
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bejId: p.id, bejLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
  }

  function drawPin(key, p) {
    var Cesium = root.Cesium;
    var item = itemFor(key, p, LAYERS[key].name);
    var col = Cesium.Color.fromCssColorString(p.color);
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      point: { pixelSize: 12, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: {
        text: p.n + ". " + (p.short || p.name) + " (" + p.date + ")",
        font: "600 11px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 7.0e5),
        pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(p.farOffset ? p.farOffset[0] : 0, p.farOffset ? p.farOffset[1] : -12), horizontalOrigin: Cesium.HorizontalOrigin[p.farH || "CENTER"], verticalOrigin: Cesium.VerticalOrigin[p.farV || "BOTTOM"], disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(7.0e5, 4.0e7) }
    });
  }

  function drawShape(key, s) {
    var Cesium = root.Cesium;
    var flat = [];
    s.ring.forEach(function (pt) { flat.push(pt[0], pt[1]); });
    var positions = Cesium.Cartesian3.fromDegreesArray(flat);
    var base = Cesium.Color.fromCssColorString(s.color);
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bejShape: s.id, bejLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(s.center[0], s.center[1]),
      polygon: { hierarchy: new Cesium.PolygonHierarchy(positions), material: base.withAlpha(s.alpha != null ? s.alpha : (s.type === "area" ? 0.38 : 0.3)) },
      polyline: { positions: positions.concat([positions[0]]), width: s.type === "area" ? 2 : 2.5, clampToGround: true, material: s.type === "area" ? new Cesium.PolylineDashMaterialProperty({ color: base.withAlpha(0.95), dashLength: 12 }) : base.brighten(0.3, new Cesium.Color()).withAlpha(0.95) },
      label: {
        text: s.label,
        font: "700 12px system-ui, sans-serif",
        fillColor: base.brighten(0.45, new Cesium.Color()),
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3.5, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 9.0e6),
        scaleByDistance: new Cesium.NearFarScalar(1.0e6, 1.0, 9.0e6, 0.7)
      }
    });
    if (e) e._xl = item;
  }

  function drawRoute(key, r) {
    var Cesium = root.Cesium;
    var flat = [];
    r.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
    var col = Cesium.Color.fromCssColorString(ROUTE_COLORS[r.kind]).withAlpha(0.92);
    var e = addEnt(key, {
      name: r.label,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(flat),
        width: 6,
        clampToGround: true,
        material: r.dashed ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 16 }) : new Cesium.PolylineArrowMaterialProperty(col)
      }
    });
    var mid = r.path[Math.floor(r.path.length / 2)];
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(mid[1], mid[0]),
      label: { text: r.label, font: "600 10.5px system-ui, sans-serif", fillColor: col.withAlpha(1), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, 14), disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 9.0e5) }
    });
    return e;
  }

  function clearKey(key) {
    var list = entsByKey[key] || [];
    var v = viewer();
    list.forEach(function (e) { if (v) { try { v.entities.remove(e); } catch (_) {} } });
    delete entsByKey[key];
  }

  function flyOverview(key) {
    var v = viewer();
    if (!v || !root.Cesium || root.__gsaTimelineStepping) return;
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

  function openPin(ref) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bej-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (v && root.Cesium && !p.type) {
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(p.lon, p.lat - 0.25, 450000),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 0.9
      });
    }
  }

  var clicksBound = false;
  function bindClicks() {
    if (clicksBound) return;
    clicksBound = true;
    document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bej-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bej-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bej: false };
      bindClicks();
      observeCard();
      activeKeys[key] = true;
      clearKey(key);
      (SHAPES[key] || []).forEach(function (sh) { drawShape(key, sh); });
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bej: true, count: PINS[key].length };
    },
    remove: function (Lr, s, api) {
      delete activeKeys[Lr.key];
      clearKey(Lr.key);
      closeOurCard(Lr.key);
      if (api && api.removePins) { try { api.removePins(Lr); } catch (_) {} }
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
    },
    popupHtml: function (item) {
      var key = item.bejLayer || item.xlKey;
      var p = item.bejShape ? pinIndex[key + "|shape:" + item.bejShape] : pinIndex[key + "|" + item.bejId];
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
  document.addEventListener("DOMContentLoaded", function () { register(); observeCard(); });

  root.GsaBibleEgyptJudges = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
