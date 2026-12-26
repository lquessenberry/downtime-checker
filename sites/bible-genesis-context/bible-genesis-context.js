/* globalbiblehistory.app only — Bruce Gore "Historical Context of the Bible" Step 2 (GS-278):
 *   Ancient Near East & Genesis Context (c. 4000–1750 BC)  -> c. 4000–2100 BC · Creation, Flood & Babel
 * Dated pins, dated territories (Sumer, Akkad, Mari / Upper Mesopotamia, Old Babylon, Canaan) and dated routes
 * pairing "What Scripture Said" with "What Happened (Historical Context)" drawn from Bruce Gore's Episodes 2–5:
 *   Ep. 2 Genesis 1 and Enuma Elish · Ep. 3 Noah's Flood and the Epic of Gilgamesh ·
 *   Ep. 4 Abraham in Historical Context · Ep. 5 Moses and the Code of Hammurabi.
 * Gore presents the Mesopotamian parallels as historical context laid beside the biblical text, noting both the
 * similarities and the differences; the cards say so. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-genesis-context";
  var KEY = "bgc-genesis-context";

  var LAYERS = {};
  LAYERS[KEY] = {
    key: KEY,
    name: "Ancient Near East & Genesis Context (c. 4000–1750 BC)",
    group: "bible-era-0",
    sub: "Creation, Flood & Babel",
    color: "#fbbf24",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 2–5 (Genesis 1 and Enuma Elish; Noah's Flood and the Epic of Gilgamesh; Abraham in Historical Context; Moses and the Code of Hammurabi)",
    desc: "Dated territories for Sumer, Akkad, Mari & Upper Mesopotamia, the Old Babylonian Empire of Hammurabi and Canaan, with dated pins for Genesis 1 and Enuma Elish (Nineveh library), Noah's Flood and the Epic of Gilgamesh & Atrahasis (Shuruppak, Nippur, Mount Nisir, Ararat), Abraham's Mesopotamian world (Ur, the Ziggurat of Ur, Haran, Mari & Nuzi customs, Shechem, Hebron, Beersheba) and Moses & Hammurabi's Code (Babylon, Susa). Every pin pairs What Scripture Said with What Happened (Historical Context) from Bruce Gore's lectures.",
    fly: [40.5, 33.6, 3300000]
  };
  var CREDIT = "Sources: Bruce Gore, Historical Context of the Bible (Episodes 2–5); Genesis 1–22; Exodus 20–23; Enuma Elish; the Epic of Gilgamesh; the Atrahasis Epic; the Sumerian King List; the Mari and Nuzi tablets; the Code of Hammurabi. Gore presents the Mesopotamian parallels as historical context laid beside the biblical text. Zero outbound links.";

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

  // ------------------------------------------------------------------ territories ([lon, lat])
  var SHAPES = {};
  SHAPES[KEY] = [
    { id: "sumer", type: "territory", color: "#fbbf24", date: "c. 3000–2000 BC",
      label: "Sumer · Shinar (c. 3000–2000 BC)", center: [45.9, 30.62],
      ring: [[44.6, 32.6], [45.6, 32.5], [46.5, 31.9], [47.3, 31.2], [47.0, 30.6], [46.0, 30.5], [45.2, 30.9], [44.5, 31.8]],
      sRef: "Genesis 10:10; 11:2",
      sQuote: "“And the beginning of his kingdom was Babel, and Erech, and Accad, and Calneh, in the land of Shinar.” (Gen 10:10) · “And it came to pass, as they journeyed from the east, that they found a plain in the land of Shinar; and they dwelt there.” (Gen 11:2)",
      sNote: "Shinar, the plain where Babel was built, is widely identified with Sumer in southern Mesopotamia.",
      hText: "Gore describes Sumer as the earliest organized civilization yet discovered, the \"cradle of civilization,\" running in round numbers from about 3000 BC (maybe earlier) to about 2300 BC. Its city-states—Uruk (biblical Erech), Ur, Nippur, Eridu, Shuruppak and others—developed irrigation along the Tigris and Euphrates, cuneiform writing, and the ziggurat temple. From this world come the great Mesopotamian accounts of creation and the flood.",
      witnesses: "Bruce Gore, Ep. 2–4" },
    { id: "akkad", type: "territory", color: "#fb923c", date: "c. 2334–2154 BC",
      label: "Akkad · Sargon of Akkad (c. 2334–2154 BC)", center: [43.3, 34.6],
      ring: [[42.3, 35.6], [43.6, 36.0], [44.6, 35.2], [45.0, 34.2], [44.6, 33.2], [43.6, 33.0], [42.6, 33.6], [42.0, 34.6]],
      sRef: "Genesis 10:8–10",
      sQuote: "“And Cush begat Nimrod: he began to be a mighty one in the earth… And the beginning of his kingdom was Babel, and Erech, and Accad, and Calneh, in the land of Shinar.” (Gen 10:8–10)",
      sNote: "Accad is named among the first cities of Nimrod's kingdom.",
      hText: "The second Mesopotamian dynasty was the Akkadian, named for its chief city Akkad, whose main ruler was Sargon the Great (Sargon I). Gore notes that Sargon controlled a very expansive early empire across the Fertile Crescent, from the Persian Gulf toward Elam and into parts of Anatolia; later Assyrian kings such as Sargon II took his name. Akkadian became the language of diplomacy and of Hammurabi's laws.",
      witnesses: "Bruce Gore, Ep. 2–4" },
    { id: "mari-upper", type: "territory", color: "#34d399", date: "c. 1900–1760 BC",
      label: "Mari & Upper Mesopotamia (c. 1900–1760 BC)", center: [40.6, 35.9],
      ring: [[38.9, 36.2], [40.2, 36.9], [41.8, 36.8], [42.6, 36.0], [42.0, 35.2], [40.8, 34.9], [39.6, 35.2]],
      sRef: "Genesis 24:10; 28:2",
      sQuote: "“And the servant took ten camels… and he arose, and went to Mesopotamia, unto the city of Nahor.” (Gen 24:10)",
      sNote: "Abraham's family stayed in the Haran region of Upper Mesopotamia, and Isaac and Jacob later married wives from there.",
      hText: "Upper Mesopotamia, along the upper Euphrates, Khabur and Balikh rivers, held the Amorite kingdom of Mari and the trading city of Haran. The Mari palace archives (c. 1800 BC) record Amorite tribal life, travel and treaty-making in the patriarchal age, and Hammurabi conquered Mari late in his reign. The later Nuzi tablets (c. 1500–1350 BC), east of the Tigris, record family customs such as adoption, inheritance by a household servant and a childless wife giving her maidservant to her husband—customs that illuminate the patriarchal stories of Genesis 15–16.",
      witnesses: "Bruce Gore, Ep. 4–5; Mari & Nuzi tablets" },
    { id: "old-babylon", type: "territory", color: "#a78bfa", date: "c. 1792–1750 BC", alpha: 0.2,
      label: "Old Babylonian Empire · Hammurabi (c. 1792–1750 BC)", center: [47.0, 31.75],
      ring: [[43.6, 30.2], [45.2, 29.9], [47.6, 30.2], [48.3, 30.9], [47.4, 31.8], [46.6, 32.6], [45.6, 33.2], [44.6, 33.6], [43.8, 33.0], [43.2, 31.8], [43.2, 30.8]],
      sRef: "Genesis 25:26; 14:1",
      sQuote: "“And after that came his brother out, and his hand took hold on Esau's heel; and his name was called Jacob.” (Gen 25:26)",
      sNote: "Hammurabi's reign fell in the patriarchal period; Gore places the birth of Jacob and Esau about 1791 BC.",
      hText: "Babylon was founded by Amorite newcomers about 1894 BC. Hammurabi came to the throne in 1792 BC and published his famous code about five years into his reign. About 20 years in he began conquering weaker neighbors until his empire reached from the Persian Gulf past Mari nearly to Haran—only Sargon's Akkadian Empire had been larger. He died in 1750 BC; Babylon later fell to a Hittite raid in 1595 BC.",
      witnesses: "Bruce Gore, Ep. 4–5" },
    { id: "canaan", type: "territory", color: "#60a5fa", date: "c. 1875–1750 BC",
      label: "Canaan · Land of Promise (c. 1875–1750 BC)", center: [35.95, 31.6],
      ring: [[34.45, 31.3], [34.75, 32.3], [34.95, 33.1], [35.6, 33.3], [35.9, 32.7], [35.6, 32.0], [35.55, 31.4], [35.2, 30.9], [34.7, 30.9]],
      sRef: "Genesis 12:5–7",
      sQuote: "“And they went forth to go into the land of Canaan; and into the land of Canaan they came… And the LORD appeared unto Abram, and said, Unto thy seed will I give this land.” (Gen 12:5, 7)",
      sNote: "Abraham traveled through Canaan, building altars at Shechem, between Bethel and Ai, and at Hebron.",
      hText: "Gore describes Canaan as the southern end of the Fertile Crescent, a land of fortified Bronze Age towns such as Shechem, whose walls date back to the Bronze Age near Abraham's time. Abraham arrived as the leader of a sizable household—he could muster 318 trained men—and was treated as a person of standing even by Pharaoh.",
      witnesses: "Bruce Gore, Ep. 4" }
  ];

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[KEY] = [
    { id: "terah-haran", kind: "abraham", date: "c. 1917 BC", label: "Terah & Abram: Ur → Haran (c. 1917 BC)",
      path: [[30.96, 46.10], [31.8, 45.3], [32.6, 44.4], [33.4, 43.3], [34.45, 40.9], [35.6, 39.6], [36.86, 39.03]] },
    { id: "abram-canaan", kind: "abraham", date: "c. 1875 BC", label: "Abram: Haran → Shechem → Bethel → Hebron (c. 1875 BC)",
      path: [[36.86, 39.03], [36.2, 37.16], [35.2, 36.7], [34.5, 36.4], [33.51, 36.29], [32.6, 35.6], [32.21, 35.28], [31.93, 35.24], [31.53, 35.10]] },
    { id: "stele-susa", kind: "stele", date: "c. 1158 BC", dashed: true, label: "Hammurabi's stele carried off to Susa by the Elamites (c. 1158 BC)",
      path: [[32.54, 44.42], [32.3, 45.8], [32.19, 48.26]] }
  ];
  var ROUTE_COLORS = { abraham: "#22c55e", stele: "#f472b6" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KEY] = [["abraham", "Abraham's journey (c. 1917–1875 BC)"], ["stele", "Hammurabi's stele to Susa (c. 1158 BC)"]];

  // ------------------------------------------------------------------ pins
  var PINS = {};
  PINS[KEY] = [
    { id: "nineveh-library", short: "Nineveh · Ashurbanipal's library", lat: 36.36, lon: 43.15, color: "#fbbf24",
      name: "Nineveh — Ashurbanipal's Library: Enuma Elish & Gilgamesh Discovered", date: "c. 650 BC (library); AD 1849–1853 (discovery)", place: "Nineveh (Kuyunjik), Assyria, northern Iraq",
      sRef: "Jonah 1:2; Nahum 1:1",
      sQuote: "“Arise, go to Nineveh, that great city, and cry against it; for their wickedness is come up before me.” (Jonah 1:2)",
      sNote: "Nineveh, capital of Assyria, was long known from Scripture before its ruins were identified.",
      hText: "Austen Henry Layard, convinced by the Bible that Nineveh must exist, located and excavated the site. There he found the library of Ashurbanipal (about 650 BC), an Assyrian king and scholar who gathered the writings of the ancient world. Among the cuneiform tablets, taken to the British Museum, were Enuma Elish and the Epic of Gilgamesh. It took about 30 years to decipher cuneiform, and in 1872 George Smith announced his translation of the Gilgamesh flood tablet.",
      witnesses: "Bruce Gore, Ep. 2–3" },
    { id: "babylon-enuma", short: "Babylon · Enuma Elish", lat: 32.54, lon: 44.42, color: "#fbbf24", labelOffset: [0, 16], labelV: "TOP",
      name: "Babylon — Enuma Elish, the Babylonian Creation Epic", date: "c. 1100 BC (composition)", place: "Babylon on the Euphrates, central Iraq",
      sRef: "Genesis 1:1–3",
      sQuote: "“In the beginning God created the heaven and the earth. And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.” (Gen 1:1–2)",
      sNote: "Genesis opens with one sovereign God speaking the ordered world into being.",
      hText: "Enuma Elish (\"When on high\") is written on seven tablets, which correspond only roughly to the seven days of Genesis. It begins with primeval chaos—Apsu and Tiamat, the salt deep (Tiamat is related to the Hebrew tehom, \"the deep\"). Marduk, the Babylonian god, defeats Tiamat, splits her body to form the sky-dome and the earth, sets the sun, moon and stars to regulate seasons and days, and creates humankind to serve the gods. Gore lists the parallels—creation by speech, light before the sun, the dome dividing the waters, the heavenly lights as a calendar, and the creation of humanity—and the differences: in the myth the gods use incantations and fight a contest whose outcome is uncertain, while in Genesis there is no contest and God simply speaks; and where the myth makes people slaves of the gods, Genesis makes humanity in God's image, given dominion.",
      witnesses: "Bruce Gore, Ep. 2" },
    { id: "nippur", short: "Nippur · Sumerian flood tablet", lat: 32.13, lon: 45.23, color: "#38bdf8",
      name: "Nippur — Sumerian Religious Center & the Sumerian Flood Story", date: "c. 2100 BC (Sumerian flood tablet, c. 1600 BC copy)", place: "Nippur, Sumer, southern Iraq",
      sRef: "Genesis 6:13",
      sQuote: "“And God said unto Noah, The end of all flesh is come before me; for the earth is filled with violence through them; and, behold, I will destroy them with the earth.” (Gen 6:13)",
      sNote: "In Genesis the flood is God's righteous judgment on a world filled with violence.",
      hText: "Nippur was the chief religious center of Sumer and the seat of Enlil. A Sumerian flood tablet found there tells of Ziusudra, warned by the gods, who survives a great flood in a boat. Gore notes that flood memories appear among the Sumerians, Babylonians, Assyrians, Persians and even the Hittites, and that whether they share a common source or are independent memories of a catastrophe remains debated.",
      witnesses: "Bruce Gore, Ep. 3; Sumerian flood tablet from Nippur" },
    { id: "shuruppak", short: "Shuruppak · city of the flood hero", lat: 31.78, lon: 45.51, color: "#38bdf8",
      name: "Shuruppak — City of Utnapishtim & Atrahasis", date: "c. 2500 BC", place: "Shuruppak (Tell Fara), on the Euphrates, Sumer",
      sRef: "Genesis 6:8, 14",
      sQuote: "“But Noah found grace in the eyes of the LORD… Make thee an ark of gopher wood.” (Gen 6:8, 14)",
      sNote: "Noah was warned by God and told to build an ark to save his family.",
      hText: "In the Gilgamesh flood story that Gore read, Utnapishtim says: \"You know the city Shuruppak… it stands on the banks of the Euphrates.\" The god Ea warned him in a dream to tear down his reed house and build a boat, and to take in \"the seed of all living creatures.\" The Atrahasis Epic, another Babylonian flood account, tells the same story of Atrahasis (\"exceedingly wise\") of Shuruppak, who builds a boat because the gods, disturbed by the noise of multiplying humanity, decide to send a flood. Gore notes the shared \"machinery\"—building the boat, the animals, the flood, releasing birds, the sacrifice—and the contrast: quarreling, frightened gods versus the holy God who remembered Noah and promised never again to destroy the earth by flood.",
      witnesses: "Bruce Gore, Ep. 3; Epic of Gilgamesh Tablet XI; Atrahasis Epic" },
    { id: "uruk", short: "Uruk · Gilgamesh", lat: 31.32, lon: 45.64, color: "#38bdf8",
      name: "Uruk (Erech) — Gilgamesh, King of Uruk", date: "c. 2700 BC", place: "Uruk (Warka), biblical Erech, Sumer",
      sRef: "Genesis 10:10",
      sQuote: "“And the beginning of his kingdom was Babel, and Erech, and Accad, and Calneh, in the land of Shinar.” (Gen 10:10)",
      sNote: "Erech, one of the first cities of Nimrod's kingdom, is the Sumerian city of Uruk.",
      hText: "Gilgamesh appears to have been a real king of Uruk (biblical Erech), ruling about 2700 BC and remembered as a great hunter and lion killer. Gore notes attempts to link him with Nimrod, which he considers questionable. The epic, written down by about 2000 BC, follows Gilgamesh's search for immortality after the death of his friend Enkidu, which leads him to Utnapishtim, the flood survivor who had been granted immortality.",
      witnesses: "Bruce Gore, Ep. 3" },
    { id: "eridu", short: "Eridu · Sumerian King List", lat: 30.82, lon: 45.99, color: "#38bdf8",
      name: "Eridu — Sumerian King List & the Kings before the Flood", date: "c. 2100–2000 BC", place: "Eridu (Tell Abu Shahrain), southern Sumer",
      sRef: "Genesis 5:5–27",
      sQuote: "“And all the days that Adam lived were nine hundred and thirty years: and he died.” (Gen 5:5)",
      sNote: "Genesis 5 lists the long-lived patriarchs from Adam to Noah before the flood.",
      hText: "The Sumerian King List, preserved in copies from about 2100–2000 BC, opens: \"After the kingship descended from heaven, the kingship was in Eridu.\" It lists kings before the flood with reigns of tens of thousands of years, then says \"the flood swept over,\" followed by dynasties after the flood. Like Genesis, it remembers a line of early rulers divided by a great flood, though its numbers are far larger.",
      witnesses: "Sumerian King List; Bruce Gore, Ep. 3 (flood traditions of Sumer)" },
    { id: "ziggurat-ur", short: "Ziggurat of Ur", lat: 30.9635, lon: 46.1045, color: "#f59e0b", labelOffset: [-8, 14], labelH: "RIGHT", labelV: "TOP",
      name: "Ziggurat of Ur — Temple Tower & the Tower of Babel", date: "c. 2100 BC", place: "Ur, southern Iraq",
      sRef: "Genesis 11:4",
      sQuote: "“And they said, Go to, let us build us a city and a tower, whose top may reach unto heaven.” (Gen 11:4)",
      sNote: "The builders of Babel sought to make a name for themselves with a tower reaching to heaven.",
      hText: "The ziggurat of Ur, built about 2100 BC under Ur-Nammu, is one of the best preserved. Gore explains that ziggurats were religious structures: priests climbed the staircase to a small shrine at the top, where the god was thought to come down to meet them—an idea behind the name Babylon, \"gate of the gods.\" He says this is almost certainly the background of the Tower of Babel: an ambition to build the biggest, most colossal ziggurat yet.",
      witnesses: "Bruce Gore, Ep. 2–3" },
    { id: "ur-abraham", short: "Ur of the Chaldees · Abraham", lat: 30.955, lon: 46.112, color: "#22c55e", labelOffset: [10, 4], labelH: "LEFT", labelV: "CENTER",
      name: "Ur of the Chaldees — Abraham's Birthplace", date: "c. 1951 BC", place: "Ur, southern Iraq",
      sRef: "Genesis 11:31",
      sQuote: "“And Terah took Abram his son… and they went forth with them from Ur of the Chaldees, to go into the land of Canaan.” (Gen 11:31)",
      sNote: "Terah led his family out of Ur toward Canaan, stopping at Haran.",
      hText: "Gore says there is virtually no question that Ur in southern Mesopotamia is the city of Abraham, and calls its discovery wonderfully confirming of the biblical account. Ur was the capital of the Third Dynasty of Ur (about 2100–2000 BC). Abraham was born about 1951 BC, in the shadow of Ur's former glory, during an unsettled \"intermediate period\" when many people were migrating out of Mesopotamia. About 1917 BC Terah took the family to Haran.",
      witnesses: "Bruce Gore, Ep. 2 & 4" },
    { id: "nisir", short: "Mount Nisir · Gilgamesh landing", lat: 35.85, lon: 45.05, color: "#38bdf8",
      name: "Mount Nisir — Where Utnapishtim's Boat Grounded", date: "Epic of Gilgamesh (c. 2000–1200 BC)", place: "Mount Nimush (Nisir), Zagros Mountains, northern Iraq",
      sRef: "Genesis 8:4",
      sQuote: "“And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat.” (Gen 8:4)",
      sNote: "Genesis says the ark came to rest on the mountains of Ararat, in the highlands north of Mesopotamia.",
      hText: "In the flood story Gore read from Gilgamesh, Utnapishtim looks for land and sees a mountain 14 leagues away: \"there the boat grounded on the mountain of Nisir; the boat held fast.\" He then released a dove, a swallow and a raven, and offered a sacrifice whose sweet savor the gods smelled, gathering \"like flies.\" Mount Nisir is usually identified with Pir Omar Gudrun in the Zagros range.",
      witnesses: "Bruce Gore, Ep. 3; Epic of Gilgamesh Tablet XI" },
    { id: "ararat", short: "Mountains of Ararat", lat: 39.70, lon: 44.30, color: "#38bdf8",
      name: "Mountains of Ararat — The Ark Rests", date: "Noah's Flood (Genesis 8:4)", place: "Mount Ararat region, eastern Anatolia (Urartu)",
      sRef: "Genesis 8:4, 20–22",
      sQuote: "“And Noah builded an altar unto the LORD… And the LORD said in his heart, I will not again curse the ground any more for man's sake… While the earth remaineth, seedtime and harvest, and cold and heat, and summer and winter, and day and night shall not cease.” (Gen 8:20–22)",
      sNote: "After the ark rested, Noah sacrificed and God made His covenant promise, marked by the rainbow (Gen 9:13).",
      hText: "\"Ararat\" is the Hebrew name for Urartu, the mountain kingdom north of Assyria. Gore contrasts the endings of the two flood stories: instead of God's solemn pledge to Noah, the Gilgamesh epic ends with Ishtar fingering her necklace and saying she will not forget these days—a promise from, as the commentator he quoted put it, the most notoriously faithless of the gods—leaving people anxious that such a catastrophe could return.",
      witnesses: "Bruce Gore, Ep. 3" },
    { id: "haran", short: "Haran · Terah & Abram", lat: 36.86, lon: 39.03, color: "#22c55e",
      name: "Haran — Terah's Family & the Call of Abram", date: "c. 1917–1875 BC", place: "Haran, Upper Mesopotamia (southeastern Turkey)",
      sRef: "Genesis 11:31–32; 12:1, 4",
      sQuote: "“Now the LORD had said unto Abram, Get thee out of thy country, and from thy kindred, and from thy father's house, unto a land that I will shew thee.” (Gen 12:1)",
      sNote: "Abram left Haran at 75 years old and went to Canaan.",
      hText: "Haran was a major trading point where routes from north and south met, and its chief cult was the moon god Nanna (Sin). Gore dates Terah's move from Ur to Haran about 1917 BC; Terah died there some years later, and Abram's call most probably came while he was in Haran. Gore contrasts the ancient hierarchy of gods, approached only through lesser deities, with the biblical invitation to come boldly into God's presence.",
      witnesses: "Bruce Gore, Ep. 4" },
    { id: "mari", short: "Mari · Amorite archives", lat: 34.55, lon: 40.89, color: "#34d399",
      name: "Mari — Amorite Kingdom & Palace Archives", date: "c. 1800 BC (conquered by Hammurabi c. 1761 BC)", place: "Mari (Tell Hariri) on the Euphrates, eastern Syria",
      sRef: "Genesis 14:13; 15:16",
      sQuote: "“And there came one that had escaped, and told Abram the Hebrew; for he dwelt in the plain of Mamre the Amorite.” (Gen 14:13)",
      sNote: "The Amorites appear throughout the patriarchal stories as neighbors of Abraham.",
      hText: "Mari was a leading Amorite kingdom on the middle Euphrates. Its palace archives of about 20,000 cuneiform tablets (c. 1800 BC) record Amorite tribes, journeys, treaties and covenant ceremonies of the patriarchal age, and name places such as Nahor and Haran known from Genesis. Hammurabi conquered and destroyed Mari late in his reign; Gore notes his empire reached \"past Mari all the way to, or nearly to, Haran.\"",
      witnesses: "Bruce Gore, Ep. 4–5; Mari archives" },
    { id: "nuzi", short: "Nuzi · family customs", lat: 35.37, lon: 44.25, color: "#34d399",
      name: "Nuzi — Family Customs Paralleling the Patriarchs", date: "c. 1500–1350 BC", place: "Nuzi (Yorgan Tepe), near Kirkuk, northern Iraq",
      sRef: "Genesis 15:2–3; 16:2",
      sQuote: "“And Abram said, Lord GOD, what wilt thou give me, seeing I go childless, and the steward of my house is this Eliezer of Damascus?” (Gen 15:2)",
      sNote: "Abraham expected a household servant to be his heir, and later took Hagar, Sarah's maid, as a wife.",
      hText: "Gore notes that Abraham's expectation that his servant Eliezer would inherit was \"the typical custom in that day,\" and that taking a wife's maidservant to have a child was \"a customary practice that is not uncommon around here.\" The clay tablets from Nuzi (c. 1500–1350 BC) record such Hurrian family customs: adoption of a servant as heir, inheritance, and a childless wife giving her maidservant to her husband—parallels long compared with Genesis 15–16.",
      witnesses: "Bruce Gore, Ep. 4; Nuzi tablets" },
    { id: "shechem", short: "Shechem · first altar", lat: 32.21, lon: 35.28, color: "#60a5fa",
      name: "Shechem — Abram's First Altar in Canaan", date: "c. 1875 BC", place: "Shechem (Tell Balata), between Mount Gerizim and Mount Ebal",
      sRef: "Genesis 12:6–7",
      sQuote: "“And Abram passed through the land unto the place of Sichem, unto the plain of Moreh… And the LORD appeared unto Abram, and said, Unto thy seed will I give this land: and there builded he an altar unto the LORD.” (Gen 12:6–7)",
      sNote: "Shechem was the first place in Canaan where God appeared to Abram.",
      hText: "Gore describes Shechem lying between Mount Gerizim and Mount Ebal, where Israel later heard the blessings and curses of the covenant and answered \"Amen\" (Deuteronomy 27; Joshua 8), and near the well where Jesus spoke with the Samaritan woman (John 4). A wall at Shechem dates back to the Bronze Age, not far from Abraham's time.",
      witnesses: "Bruce Gore, Ep. 4" },
    { id: "hebron", short: "Hebron · Mamre", lat: 31.53, lon: 35.10, color: "#60a5fa",
      name: "Hebron (Mamre) — Abraham's Home & the Covenant", date: "c. 1867–1850 BC", place: "Hebron and the oaks of Mamre, Judean hills",
      sRef: "Genesis 13:18; 15:6",
      sQuote: "“Then Abram removed his tent, and came and dwelt in the plain of Mamre, which is in Hebron, and built there an altar unto the LORD.” (Gen 13:18)",
      sNote: "At Hebron Abraham rescued Lot, met Melchizedek, and God made His covenant with him.",
      hText: "Gore dates the attack on Sodom and Gomorrah by the Mesopotamian kings about 1867 BC; Abraham pursued them with 318 men, then met Melchizedek, king of Salem. The next year, in Genesis 15, God made the covenant with Abraham, who \"believed in the LORD; and he counted it to him for righteousness.\" Gore explains the covenant-cutting ceremony, in which God alone—as a smoking furnace and burning torch—passed between the pieces, a unilateral covenant.",
      witnesses: "Bruce Gore, Ep. 4" },
    { id: "beersheba", short: "Beersheba · well of the oath", lat: 31.24, lon: 34.84, color: "#60a5fa",
      name: "Beersheba — Abraham's Well of the Oath", date: "c. 1850–1800 BC", place: "Beersheba, northern Negev",
      sRef: "Genesis 21:31–33",
      sQuote: "“Wherefore he called that place Beersheba; because there they sware both of them. Thus they made a covenant at Beersheba… and called there on the name of the LORD, the everlasting God.” (Gen 21:31–33)",
      sNote: "Abraham made a treaty with Abimelech at Beersheba and lived there.",
      hText: "Beersheba marked the southern edge of the settled land (\"from Dan to Beersheba\"). In the patriarchal age Abraham and later Isaac dug wells and made sworn treaties with local rulers there. Gore places Abraham's later years, including the birth of Isaac (about 1850 BC) and the offering of Isaac on Mount Moriah, in this period of the patriarchs in Canaan.",
      witnesses: "Bruce Gore, Ep. 4" },
    { id: "babylon-hammurabi", short: "Babylon · Hammurabi's Code", lat: 32.50, lon: 44.40, color: "#a78bfa", labelOffset: [0, -18],
      name: "Babylon — Hammurabi's Code Published", date: "c. 1792–1750 BC (code c. 1754 BC)", place: "Babylon on the Euphrates, central Iraq",
      sRef: "Exodus 21:24; 20:1–17",
      sQuote: "“Eye for eye, tooth for tooth, hand for hand, foot for foot.” (Exod 21:24) · “And God spake all these words, saying, I am the LORD thy God, which have brought thee out of the land of Egypt…” (Exod 20:1–2)",
      sNote: "Moses received the covenant law from God on Mount Sinai and gave it to Israel.",
      hText: "Hammurabi published his code about five years into his reign, inscribed on a stele about 8 feet tall set up publicly in Babylon: 282 laws in Akkadian. Gore notes the similarities—law received from a god and given to the people, and \"an eye for an eye\"—and the differences: Hammurabi's laws are all case law (\"if… then\"), while Moses begins with apodictic commands (\"Thou shalt not\"); Moses grounds duties to people in duties to God; Moses has no trial by ordeal; punishments in Hammurabi are generally more severe; and class distinctions are greatly diminished in Moses, where even the king is under the law. Gore concludes the greatest difference is the holy dignity of God in Moses compared with the flawed gods of Mesopotamia.",
      witnesses: "Bruce Gore, Ep. 5" },
    { id: "susa", short: "Susa · stele discovered 1901", lat: 32.19, lon: 48.26, color: "#a78bfa",
      name: "Susa — Hammurabi's Stele Discovered (1901)", date: "c. 1158 BC (carried to Susa); AD 1901 (discovered)", place: "Susa, Elam (southwestern Iran); stele now in the Louvre, Paris",
      sRef: "Deuteronomy 4:8",
      sQuote: "“And what nation is there so great, that hath statutes and judgments so righteous as all this law, which I set before you this day?” (Deut 4:8)",
      sNote: "Moses presented Israel's law as uniquely righteous among the nations.",
      hText: "After Hammurabi's reign, Elamites from the east plundered Babylon and carried the stele to Susa, where it was buried until French archaeologists found it in 1901. Gore notes it caused a sensation because of the apparent correlation with the later law of Moses, which critical scholars took as proof that Moses borrowed from Hammurabi. Hammurabi lived at least 200 years before Moses. At the top of the stele, Hammurabi stands before the seated sun god Shamash, receiving the law.",
      witnesses: "Bruce Gore, Ep. 4–5" }
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bgc-compare">');
    out.push('<div class="bgc-box bgc-scripture"><div class="bgc-box-title">&#128220; What Scripture Said</div><div class="bgc-ref">' + esc(p.sRef) + '</div><div class="bgc-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bgc-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bgc-box bgc-history"><div class="bgc-box-title">&#127963; What Happened (Historical Context)</div><div class="bgc-hdate">' + esc(p.date) + '</div><div class="bgc-htext">' + esc(p.hText) + '</div><div class="bgc-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bgc-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bgc-swatch" : "bgc-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bgc-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bgc-card" data-bgc-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bgc-top"><span class="bgc-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bgc-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bgc-top"><span class="bgc-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bgc-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bgc-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bgc:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="bgc-nav">' + list.map(function (q) {
        return '<button type="button" class="bgc-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bgc-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bgc-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bgc-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bgc-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bgc-pin-minimized");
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
    var ours = !!body.querySelector(".bgc-card") && !card.hidden;
    var btn = card.querySelector(".bgc-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bgc-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bgc-pin-open", "bgc-pin-minimized");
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
    var c = body.querySelector(".bgc-card");
    if (c && (!k || c.getAttribute("data-bgc-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bgc-pin-open", "bgc-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bgcId: p.id, bgcLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bgcShape: s.id, bgcLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bgc-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bgc-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bgc-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bgc: false };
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
      return { bgc: true, count: PINS[key].length };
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
      var key = item.bgcLayer || item.xlKey;
      var p = item.bgcShape ? pinIndex[key + "|shape:" + item.bgcShape] : pinIndex[key + "|" + item.bgcId];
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

  root.GsaBibleGenesisContext = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
