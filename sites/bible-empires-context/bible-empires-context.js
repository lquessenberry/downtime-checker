/* globalbiblehistory.app only — Bruce Gore "Historical Context of the Bible" Step 3 (GS-279):
 *   Assyrian Empire & Fall of Samaria (c. 911–612 BC)        -> 930–586 BC · Divided Kingdom & Exile (bible-era-4)
 *   Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)    -> 930–586 BC · Divided Kingdom & Exile (bible-era-4)
 *   Persian Empire, Cyrus & Return from Exile (c. 539–330 BC) -> 586–5 BC · Return, Empires & Maccabees (bible-era-5)
 * Dated pins, dated empire territories and dated campaign / deportation / return routes, each pairing
 * "What Scripture Said" with "What Happened (Historical Fulfillment)", following Bruce Gore's Episodes 11–22.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-empires-context";
  var KA = "bec-assyria-samaria";
  var KB = "bec-babylon-exile";
  var KP = "bec-persia-return";

  var LAYERS = {};
  LAYERS[KA] = {
    key: KA, name: "Assyrian Empire & Fall of Samaria (c. 911–612 BC)", group: "bible-era-4", sub: "Divided Kingdom & Exile", color: "#f97316",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 11–14 (the Assyrian Empire, Israel and Judah)",
    desc: "Dated Neo-Assyrian Empire territory with dated Assyrian campaign and deportation routes, and 14 dated pins: Qarqar & the Black Obelisk (853 / 841 BC), Tiglath-Pileser III & the Galilee exile (732 BC), the fall of Samaria (722 BC), Sennacherib & the Lachish reliefs (701 BC), Hezekiah's Siloam Tunnel & the Taylor Prism (701 BC), Jonah's Nineveh & Ashurbanipal's library, Nahum & the fall of Nineveh (612 BC), the Assyrian capitals Assur, Calah and Dur-Sharrukin, and Samaria, Megiddo, Hazor, Lachish and Jerusalem. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment).",
    fly: [39.5, 33.6, 2900000]
  };
  LAYERS[KB] = {
    key: KB, name: "Babylonian Exile & Fall of Jerusalem (c. 612–539 BC)", group: "bible-era-4", sub: "Divided Kingdom & Exile", color: "#a855f7",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 15–18 (the Babylonian Empire and the Exile)",
    desc: "Dated Neo-Babylonian Empire territory with dated campaign, deportation and flight routes, and 13 dated pins: Haran & Carchemish (609 / 605 BC), Daniel's first deportation (605 BC), Jehoiachin's ration tablets (597 BC), the Lachish Letters (588–586 BC), the destruction of Jerusalem & Solomon's Temple (586 BC), Gedaliah at Mizpah & the flight to Tahpanhes, Nebuchadnezzar's Babylon, Ezekiel by the Chebar, Nabonidus at Tema & the Belshazzar Cylinder, the fall of Babylon (539 BC), Jehoiachin released (561 BC), Tyre and Riblah. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment).",
    fly: [40.0, 32.6, 3100000]
  };
  LAYERS[KP] = {
    key: KP, name: "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)", group: "bible-era-5", sub: "Return, Empires & Maccabees", color: "#14b8a6",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 19–22 (the Persian Empire and the Return)",
    desc: "Dated Achaemenid Persian Empire territory with the dated Persian Royal Road and the Exile return routes, and 13 dated pins: Pasargadae & Cyrus (559–530 BC), the Cyrus Cylinder & decree of return (538 BC), Zerubbabel & the Second Temple (536–516 BC), Darius I & the Behistun Inscription (520 BC), Persepolis, Susa & Queen Esther (486–465 BC), Artaxerxes I's decree (457 BC), Ezra's return (457 BC), Nehemiah & the walls in 52 days (444 BC), the Elephantine Jewish garrison, the Royal Road, Gaugamela (331 BC) and Ecbatana. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment).",
    fly: [44.0, 33.0, 5200000]
  };
  var CREDIT = "Sources: Bruce Gore, Historical Context of the Bible (Episodes 11–22); 2 Kings, 2 Chronicles, Isaiah, Jeremiah, Ezekiel, Daniel, Jonah, Nahum, Ezra, Nehemiah, Esther; the Kurkh Monolith; the Black Obelisk of Shalmaneser III; the Taylor Prism; the Lachish reliefs and Lachish Letters; the Babylonian Chronicles; the Jehoiachin ration tablets; the Cyrus Cylinder; the Behistun Inscription; the Elephantine papyri. Dates of ancient reigns are approximate and follow the standard chronology. Zero outbound links.";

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
  SHAPES[KA] = [
    { id: "neo-assyrian", type: "territory", color: "#f97316", date: "c. 911–612 BC",
      label: "Neo-Assyrian Empire at its height (c. 911–612 BC; greatest extent c. 671 BC)", center: [41.0, 36.3],
      ring: [[31.2, 31.3], [32.5, 30.0], [34.3, 31.2], [35.0, 33.5], [35.8, 36.3], [36.0, 36.8], [34.5, 36.6], [33.0, 36.3], [32.5, 35.5], [34.0, 36.8], [36.0, 37.3], [38.5, 37.6], [41.0, 38.3], [43.5, 37.6], [45.5, 36.5], [47.5, 35.0], [48.5, 33.0], [48.0, 31.0], [47.0, 30.2], [44.5, 31.0], [42.0, 32.5], [39.0, 33.0], [36.5, 31.5], [34.8, 30.0], [33.5, 31.0]],
      sRef: "Isaiah 10:5–6; 2 Kings 17:5–6",
      sQuote: "“O Assyrian, the rod of mine anger, and the staff in their hand is mine indignation. I will send him against an hypocritical nation…” (Isa 10:5–6) · “Then the king of Assyria came up throughout all the land, and went up to Samaria, and besieged it three years… and carried Israel away into Assyria.” (2 Kgs 17:5–6)",
      sNote: "Scripture presents Assyria as God's instrument of judgment on Israel and a threat to Judah.",
      hText: "From the reign of Adad-nirari II (911 BC) Assyria rebuilt its power. Under Tiglath-Pileser III (745–727 BC) it became a true empire with provinces and mass deportations; under Sargon II, Sennacherib, Esarhaddon and Ashurbanipal it stretched from the Persian Gulf and western Iran through Mesopotamia and Syria to the Levant, and briefly into Egypt (671–663 BC). It collapsed between 614 and 609 BC.",
      witnesses: "Bruce Gore, Ep. 11–14; Assyrian royal annals" }
  ];
  SHAPES[KB] = [
    { id: "neo-babylonian", type: "territory", color: "#a855f7", date: "c. 612–539 BC",
      label: "Neo-Babylonian Empire (c. 612–539 BC)", center: [41.5, 33.6],
      ring: [[33.8, 31.2], [34.5, 29.6], [35.0, 31.5], [35.8, 33.5], [36.0, 36.5], [37.5, 37.0], [38.5, 36.6], [40.5, 35.8], [42.5, 35.0], [44.5, 34.0], [45.8, 32.5], [47.5, 31.0], [48.3, 30.0], [47.0, 29.6], [44.0, 30.6], [41.0, 31.5], [38.5, 30.5], [36.5, 29.5], [35.0, 29.3]],
      sRef: "Jeremiah 27:6–7; Daniel 2:37–38",
      sQuote: "“And now have I given all these lands into the hand of Nebuchadnezzar the king of Babylon, my servant… And all nations shall serve him, and his son, and his son's son, until the very time of his land come.” (Jer 27:6–7) · “Thou, O king, art a king of kings… Thou art this head of gold.” (Dan 2:37–38)",
      sNote: "Jeremiah foretold Babylon's rule over the nations and its end after three generations; Daniel called Babylon the head of gold.",
      hText: "After the fall of Nineveh (612 BC) and the defeat of Assyria's Egyptian allies at Carchemish (605 BC), Nebuchadnezzar II (605–562 BC) ruled Mesopotamia, Syria, Phoenicia and Judah from Babylon. His successors were weak, and Nabonidus spent years at Tema in Arabia while his son Belshazzar governed Babylon. Cyrus the Persian took Babylon in 539 BC.",
      witnesses: "Bruce Gore, Ep. 15–18; Babylonian Chronicles" }
  ];
  SHAPES[KP] = [
    { id: "achaemenid", type: "territory", color: "#14b8a6", alpha: 0.22, date: "c. 539–330 BC",
      label: "Achaemenid Persian Empire (c. 539–330 BC)", center: [55.0, 30.0],
      ring: [[26.0, 40.5], [27.0, 37.0], [30.0, 31.0], [33.0, 31.2], [34.5, 29.5], [35.0, 28.0], [39.0, 21.0], [43.5, 13.0], [48.0, 12.5], [52.0, 15.0], [57.0, 22.0], [60.0, 25.0], [66.0, 24.5], [70.0, 22.0], [72.5, 24.0], [71.0, 30.0], [69.0, 35.0], [66.0, 38.0], [62.0, 41.0], [58.0, 42.5], [53.0, 40.0], [50.0, 38.5], [48.0, 39.5], [44.0, 41.0], [40.0, 41.0], [36.0, 36.5], [32.0, 36.5], [28.0, 37.0], [26.5, 39.0]],
      sRef: "Daniel 8:3–4, 20; Ezra 1:1–2",
      sQuote: "“I saw the ram pushing westward, and northward, and southward… he did according to his will, and became great.” (Dan 8:4) · “The ram which thou sawest having two horns are the kings of Media and Persia.” (Dan 8:20) · “Thus saith Cyrus king of Persia, The LORD God of heaven hath given me all the kingdoms of the earth.” (Ezra 1:2)",
      sNote: "Daniel's vision pictured Medo-Persia as a two-horned ram pushing west, north and south; Isaiah named Cyrus as the one who would let the exiles return.",
      hText: "Cyrus the Great united the Persians and Medes, took Babylon in 539 BC, and founded an empire that under Cambyses, Darius I and Xerxes I reached from the Indus and Central Asia to Egypt, Anatolia and Thrace, ruled through satrapies linked by royal roads. It fell to Alexander the Great after Issus (333 BC) and Gaugamela (331 BC).",
      witnesses: "Bruce Gore, Ep. 19–22; Cyrus Cylinder; Behistun Inscription" }
  ];

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[KA] = [
    { id: "assyria-west", kind: "campaign", date: "853–701 BC", label: "Assyrian campaigns west: Nineveh → Carchemish → Hamath → Galilee → Samaria → Lachish (853–701 BC)",
      path: [[36.36, 43.15], [36.83, 38.01], [35.14, 36.75], [33.02, 35.57], [32.28, 35.19], [31.78, 35.23], [31.57, 34.85]] },
    { id: "israel-exile", kind: "deport", date: "732–722 BC", label: "Israel's deportation to Assyria & Media: Samaria → Halah, Habor, Gozan & cities of the Medes (732–722 BC)",
      path: [[32.28, 35.19], [33.5, 36.3], [35.1, 36.8], [36.5, 39.0], [36.8, 40.6], [36.36, 43.15], [35.5, 45.5], [34.8, 48.5]] },
    { id: "sennacherib", kind: "campaign", date: "701 BC", dashed: true, label: "Sennacherib's invasion of Judah: Phoenician coast → Lachish → Jerusalem threatened (701 BC)",
      path: [[33.27, 35.20], [32.8, 34.95], [31.9, 34.75], [31.57, 34.85], [31.70, 35.10], [31.78, 35.23]] }
  ];
  ROUTES[KB] = [
    { id: "nebu-west", kind: "campaign", date: "605–586 BC", label: "Nebuchadnezzar's campaigns: Carchemish → Riblah → Jerusalem (605–586 BC)",
      path: [[32.54, 44.42], [34.45, 40.90], [36.83, 38.01], [35.5, 37.0], [34.46, 36.56], [33.51, 36.29], [32.5, 35.4], [31.78, 35.23]] },
    { id: "judean-exile", kind: "deport", date: "605–586 BC", label: "Judean deportations to Babylon: Jerusalem → Riblah → along the Euphrates → Babylon & Nippur (605, 597, 586 BC)",
      path: [[31.78, 35.23], [33.51, 36.29], [34.46, 36.56], [35.9, 38.6], [34.45, 40.90], [33.3, 43.3], [32.54, 44.42], [32.13, 45.23]] },
    { id: "flight-egypt", kind: "flight", date: "586 BC", dashed: true, label: "Flight to Egypt: Mizpah → Tahpanhes (586 BC)",
      path: [[31.78, 35.23], [31.88, 35.21], [31.5, 34.6], [30.9, 33.5], [30.86, 32.17]] }
  ];
  ROUTES[KP] = [
    { id: "royal-road", kind: "road", date: "c. 500 BC", label: "Persian Royal Road: Susa → Nineveh area → Gordium → Sardis (c. 500 BC)",
      path: [[32.19, 48.26], [33.3, 46.5], [34.5, 45.0], [36.2, 43.3], [36.8, 40.5], [37.0, 37.5], [37.6, 34.6], [39.0, 33.0], [39.65, 31.99], [38.9, 30.5], [38.49, 28.04]] },
    { id: "return-zerubbabel", kind: "ret", date: "538–536 BC", label: "First return under Zerubbabel: Babylon → along the Euphrates → Jerusalem (538–536 BC)",
      path: [[32.54, 44.42], [33.3, 43.3], [34.45, 40.90], [35.9, 38.6], [36.2, 37.16], [34.5, 36.4], [33.51, 36.29], [32.6, 35.6], [31.78, 35.23]] },
    { id: "return-ezra", kind: "ret2", date: "457 BC", dashed: true, label: "Ezra's return: Babylon → Ahava → Jerusalem (457 BC)",
      path: [[32.6, 44.5], [33.6, 43.0], [34.8, 40.6], [36.0, 38.4], [35.0, 36.6], [33.51, 36.29], [31.78, 35.23]] }
  ];
  var ROUTE_COLORS = { campaign: "#ef4444", deport: "#facc15", flight: "#38bdf8", road: "#f472b6", ret: "#22c55e", ret2: "#a3e635" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KA] = [["campaign", "Assyrian campaigns west (853–701 BC)"], ["deport", "Israel's deportation (732–722 BC)"], ["campaign", "Sennacherib in Judah (701 BC, dashed)"]];
  ROUTE_LEGEND[KB] = [["campaign", "Nebuchadnezzar's campaigns (605–586 BC)"], ["deport", "Judean deportations (605–586 BC)"], ["flight", "Flight to Egypt (586 BC)"]];
  ROUTE_LEGEND[KP] = [["road", "Persian Royal Road (c. 500 BC)"], ["ret", "First return under Zerubbabel (538–536 BC)"], ["ret2", "Ezra's return (457 BC)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var PINS = {};
  PINS[KA] = [
    P("qarqar", "Qarqar & Black Obelisk · Ahab & Jehu", 35.74, 36.33, "#f97316", "Battle of Qarqar & the Black Obelisk of Shalmaneser III — Ahab & Jehu", "853 BC (Qarqar); 841 BC (Black Obelisk)", "Qarqar on the Orontes, near Hama, Syria; Black Obelisk found at Calah (Nimrud), now in the British Museum",
      "1 Kings 16:29; 2 Kings 9–10", "“Now in the thirty and eighth year of Asa king of Judah began Ahab the son of Omri to reign over Israel.” (1 Kgs 16:29) · Jehu is anointed king and destroys the house of Ahab (2 Kgs 9–10).",
      "Scripture names Ahab and Jehu as kings of Israel but does not mention Qarqar.",
      "Shalmaneser III's Kurkh Monolith lists “A-ha-ab-bu Sir-ila-a-a” (Ahab the Israelite) bringing 2,000 chariots and 10,000 soldiers to the coalition that fought Assyria at Qarqar in 853 BC. The Black Obelisk (c. 841 BC) shows “Iaua son of Omri” — Jehu of Israel — bowing before Shalmaneser III and bringing tribute, the only known ancient image of an Israelite king.",
      "Bruce Gore, Ep. 11; Kurkh Monolith; Black Obelisk"),
    P("tiglath", "Galilee exile · Tiglath-Pileser III (Pul)", 33.25, 35.65, "#f97316", "Tiglath-Pileser III (Pul) & the Exile of Galilee and Gilead", "734–732 BC", "Dan & northern Galilee, northern Israel",
      "2 Kings 15:29; 15:19; 1 Chronicles 5:26", "“In the days of Pekah king of Israel came Tiglath-pileser king of Assyria, and took Ijon, and Abel-beth-maachah, and Janoah, and Kedesh, and Hazor, and Gilead, and Galilee, all the land of Naphtali, and carried them captive to Assyria.” (2 Kgs 15:29) · “And Pul the king of Assyria came against the land.” (2 Kgs 15:19)",
      "Scripture calls the same king both Pul and Tiglath-pileser.",
      "Tiglath-Pileser III (745–727 BC), called Pulu in Babylonian records, reorganized Assyria into provinces and began systematic deportations. In 734–732 BC he annexed Galilee, Gilead and the coast, and his annals record that he overthrew Pekah and placed Hoshea on Israel's throne, matching 2 Kings 15:29–30.",
      "Bruce Gore, Ep. 11–12; Annals of Tiglath-Pileser III"),
    P("samaria-fall", "Samaria falls · 10-tribe exile", 32.276, 35.195, "#ef4444", "Shalmaneser V & Sargon II — Fall of Samaria & the Exile of the Ten Tribes", "722 BC (siege 725–722 BC)", "Samaria, capital of the northern kingdom of Israel",
      "2 Kings 17:5–6, 23–24; 18:9–11", "“In the ninth year of Hoshea the king of Assyria took Samaria, and carried Israel away into Assyria, and placed them in Halah and in Habor by the river of Gozan, and in the cities of the Medes.” (2 Kgs 17:6)",
      "Scripture credits the king of Assyria; it names Shalmaneser as the one who began the siege (2 Kgs 18:9).",
      "Shalmaneser V besieged Samaria for three years. Sargon II (722–705 BC) claims in his annals that in his accession year he conquered Samaria and deported 27,290 inhabitants, resettling people from other lands there — matching 2 Kings 17:24. The northern kingdom ended in 722 BC.",
      "Bruce Gore, Ep. 12; Annals of Sargon II", { labelOffset: [0, 16], labelV: "TOP" }),
    P("lachish-siege", "Lachish · Sennacherib's reliefs", 31.565, 34.849, "#f97316", "Sennacherib's Invasion & the Siege of Lachish Reliefs", "701 BC", "Lachish (Tell ed-Duweir), Judah; reliefs from Nineveh, now in the British Museum",
      "2 Kings 18:13–14; Isaiah 36:1–2", "“Now in the fourteenth year of king Hezekiah did Sennacherib king of Assyria come up against all the fenced cities of Judah, and took them. And the king of Assyria sent… to king Hezekiah to Jerusalem with a great host.” (2 Kgs 18:13, 17)",
      "Scripture says Sennacherib took the fortified cities of Judah; Lachish was the greatest of them after Jerusalem.",
      "Sennacherib's prism says he shut Hezekiah up in Jerusalem “like a bird in a cage” and lists 46 fortified cities taken. At Lachish, archaeologists found the Assyrian siege ramp and arrowheads, and in Nineveh Sennacherib decorated his palace with reliefs showing the siege, the surrender and the deportation of Lachish's people (701 BC).",
      "Bruce Gore, Ep. 13; Lachish reliefs; Taylor Prism", { labelOffset: [-10, 0], labelH: "RIGHT" }),
    P("jerusalem-siloam", "Jerusalem · Siloam Tunnel & Taylor Prism", 31.776, 35.234, "#fbbf24", "Hezekiah's Siloam Tunnel & the Taylor Prism (“like a bird in a cage”)", "701 BC", "Jerusalem, City of David; Siloam Inscription found 1880",
      "2 Kings 20:20; 2 Chronicles 32:2–4, 30; Isaiah 22:9–11", "“This same Hezekiah also stopped the upper watercourse of Gihon, and brought it straight down to the west side of the city of David.” (2 Chr 32:30) · “He made a pool, and a conduit, and brought water into the city.” (2 Kgs 20:20)",
      "Hezekiah prepared Jerusalem for siege by securing its water supply.",
      "The Siloam Tunnel, about 533 m long, carries the Gihon spring's water under the City of David to the Pool of Siloam. The Siloam Inscription, written in paleo-Hebrew, describes two teams cutting from opposite ends and meeting. The Taylor Prism (Sennacherib's annals, 691 BC) records the 701 BC campaign and says Hezekiah later sent tribute, but never claims Jerusalem was captured — consistent with 2 Kings 19:35–36.",
      "Bruce Gore, Ep. 13; Siloam Inscription; Taylor Prism", { labelOffset: [10, 0], labelH: "LEFT" }),
    P("nineveh-jonah", "Nineveh · Jonah & Ashurbanipal's library", 36.359, 43.153, "#f97316", "Jonah's Nineveh & the Royal Library of Ashurbanipal", "c. 760 BC (Jonah); 668–627 BC (Ashurbanipal)", "Nineveh (Kuyunjik), Assyria, northern Iraq",
      "Jonah 1:2; 3:3–5", "“Arise, go to Nineveh, that great city, and cry against it.” (Jonah 1:2) · “Now Nineveh was an exceeding great city of three days' journey.” (Jonah 3:3)",
      "Jonah preached to Nineveh in the reign of Jeroboam II (2 Kgs 14:25), and the city repented.",
      "Nineveh's walls enclosed a great city on the Tigris, and Sennacherib made it Assyria's capital about 700 BC. Ashurbanipal (668–627 BC) gathered a royal library of more than 30,000 clay tablets, rediscovered in the 1840s–1850s; it preserved the Mesopotamian flood and creation texts and Assyrian royal annals that confirm many biblical events.",
      "Bruce Gore, Ep. 11, 14; Library of Ashurbanipal"),
    P("nineveh-fall", "Nineveh falls · Nahum", 36.375, 43.10, "#ef4444", "Nahum's Prophecy & the Fall of Nineveh", "612 BC", "Nineveh, Assyria",
      "Nahum 1:1; 2:6; 3:7", "“The burden of Nineveh.” (Nah 1:1) · “The gates of the rivers shall be opened, and the palace shall be dissolved.” (Nah 2:6) · “Nineveh is laid waste: who will bemoan her?” (Nah 3:7)",
      "Nahum foretold Nineveh's total ruin; Zephaniah 2:13 said the same.",
      "The Babylonian Chronicle records that in 612 BC the Babylonians under Nabopolassar and the Medes besieged Nineveh for three months and took it; the Assyrian king Sin-shar-ishkun perished. Nineveh was never rebuilt as a capital and lay buried until the 19th century.",
      "Bruce Gore, Ep. 14–15; Babylonian Chronicle", { labelOffset: [-12, 14], labelH: "RIGHT", labelV: "TOP" }),
    P("assur", "Assur · first capital", 35.456, 43.262, "#fb923c", "Assur — the First Capital of Assyria", "c. 2000–612 BC (fell 614 BC)", "Assur (Qal'at Sherqat) on the Tigris, Iraq",
      "Genesis 2:14; 10:11", "“And the name of the third river is Hiddekel: that is it which goeth toward the east of Assyria.” (Gen 2:14) · “Out of that land went forth Asshur, and builded Nineveh…” (Gen 10:11)",
      "Asshur is named among the sons of Shem, and Assyria is named in Genesis.",
      "Assur, named for the god Ashur, was Assyria's religious and first political capital and gave the empire its name. The Medes captured and sacked it in 614 BC, two years before Nineveh fell.",
      "Bruce Gore, Ep. 11"),
    P("calah", "Calah (Nimrud) · Black Obelisk", 36.099, 43.328, "#fb923c", "Calah (Nimrud) — Ashurnasirpal II's Capital", "879 BC (palace); 841 BC (Black Obelisk)", "Calah (Nimrud), south of Nineveh, Iraq",
      "Genesis 10:11–12", "“Out of that land went forth Asshur, and builded Nineveh, and the city Rehoboth, and Calah, and Resen between Nineveh and Calah: the same is a great city.” (Gen 10:11–12)",
      "Genesis names Calah among Assyria's great cities.",
      "Ashurnasirpal II (883–859 BC) rebuilt Calah as his capital in 879 BC. Layard excavated its palaces in the 1840s and found the Black Obelisk of Shalmaneser III showing Jehu of Israel paying tribute, and the Nimrud ivories.",
      "Bruce Gore, Ep. 11", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("dur-sharrukin", "Dur-Sharrukin · Sargon II", 36.509, 43.229, "#fb923c", "Dur-Sharrukin (Khorsabad) — Sargon II's New Capital", "717–706 BC", "Dur-Sharrukin (Khorsabad), north of Nineveh, Iraq",
      "Isaiah 20:1", "“In the year that Tartan came unto Ashdod, (when Sargon the king of Assyria sent him,) and fought against Ashdod, and took it.” (Isa 20:1)",
      "Isaiah 20:1 is the only mention of Sargon in the Bible; for centuries critics doubted he existed.",
      "Sargon II built Dur-Sharrukin (“Fortress of Sargon”) as a new capital from 717 BC and moved there in 706 BC, a year before his death. Paul-Émile Botta excavated it in 1843 — the first Assyrian palace discovered — and its inscriptions named Sargon, confirming Isaiah 20:1.",
      "Bruce Gore, Ep. 12", { labelOffset: [0, -6], labelV: "TOP" }),
    P("samaria-capital", "Samaria · capital of Israel", 32.29, 35.18, "#facc15", "Samaria — Capital of the Northern Kingdom & the Samaria Ostraca", "c. 880–722 BC", "Samaria (Sebastia), hill country of Ephraim",
      "1 Kings 16:24; Amos 6:1", "“And he bought the hill Samaria of Shemer for two talents of silver, and built on the hill, and called the name of the city which he built, after the name of Shemer, owner of the hill, Samaria.” (1 Kgs 16:24)",
      "Omri founded Samaria as Israel's capital.",
      "Omri and Ahab built a royal acropolis at Samaria. The Samaria ostraca (c. 8th century BC) record shipments of wine and oil, and thousands of carved ivory fragments recall the “ivory house” of Ahab (1 Kgs 22:39) and Amos's “beds of ivory” (Amos 6:4).",
      "Bruce Gore, Ep. 12; Samaria ostraca", { labelOffset: [-12, -4], labelH: "RIGHT", labelV: "TOP" }),
    P("megiddo", "Megiddo · Solomon & Josiah", 32.585, 35.184, "#facc15", "Megiddo — Solomon's Fortress & the Assyrian Province", "c. 950 BC; 732 BC; 609 BC", "Megiddo (Tel Megiddo), Jezreel Valley",
      "1 Kings 9:15; 2 Kings 23:29", "“And this is the reason of the levy which king Solomon raised; for to build the house of the LORD, and his own house, and Millo, and the wall of Jerusalem, and Hazor, and Megiddo, and Gezer.” (1 Kgs 9:15)",
      "Megiddo was one of Solomon's fortified cities.",
      "Megiddo guarded the pass on the international highway. After 732 BC it became the capital of the Assyrian province of Magidu. In 609 BC King Josiah was killed there trying to stop Pharaoh Necho (2 Kgs 23:29).",
      "Bruce Gore, Ep. 12, 15", { labelOffset: [-12, 0], labelH: "RIGHT" }),
    P("hazor", "Hazor · taken by Assyria", 33.017, 35.568, "#facc15", "Hazor — Destroyed by Tiglath-Pileser III", "732 BC", "Hazor (Tel Hazor), Upper Galilee",
      "2 Kings 15:29; Joshua 11:10", "“…and Kedesh, and Hazor, and Gilead, and Galilee, all the land of Naphtali, and carried them captive to Assyria.” (2 Kgs 15:29)",
      "Hazor is named among the cities Tiglath-pileser took.",
      "Hazor was the largest city of Bronze Age Canaan. Excavations show a destruction layer from the Assyrian conquest of 732 BC, with collapsed buildings and Assyrian-style remains, after which the city declined.",
      "Bruce Gore, Ep. 12", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("lachish-fortress", "Lachish · Judah's fortress city", 31.55, 34.835, "#facc15", "Lachish — Judah's Second City & Fortress", "c. 900–701 BC", "Lachish (Tell ed-Duweir), Shephelah of Judah",
      "2 Chronicles 11:5, 9; Micah 1:13", "“And Rehoboam dwelt in Jerusalem, and built cities for defence in Judah… And Lachish, and Azekah…” (2 Chr 11:5, 9)",
      "Rehoboam fortified Lachish to defend Judah.",
      "Lachish was Judah's most important city after Jerusalem, with massive walls and a palace-fort. It was destroyed by Sennacherib in 701 BC and again by Nebuchadnezzar in 586 BC, when the Lachish Letters were written.",
      "Bruce Gore, Ep. 13", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" })
  ];
  PINS[KB] = [
    P("carchemish", "Carchemish & Haran · 609 / 605 BC", 36.83, 38.01, "#a855f7", "Fall of Haran & the Battle of Carchemish", "609 BC (Haran); 605 BC (Carchemish)", "Carchemish on the Euphrates, Turkish–Syrian border; Haran nearby",
      "Jeremiah 46:2; 2 Kings 23:29", "“Against Egypt, against the army of Pharaoh-necho king of Egypt, which was by the river Euphrates in Carchemish, which Nebuchadrezzar king of Babylon smote in the fourth year of Jehoiakim.” (Jer 46:2)",
      "Jeremiah names Nebuchadnezzar's victory over Egypt at Carchemish.",
      "After Nineveh fell in 612 BC, the Assyrian remnant held out at Haran until 609 BC. In 605 BC Nebuchadnezzar crushed Pharaoh Necho's army at Carchemish, as the Babylonian Chronicle records, making Babylon master of the west.",
      "Bruce Gore, Ep. 15; Babylonian Chronicle"),
    P("first-deportation", "Jerusalem · Daniel deported", 31.776, 35.234, "#c084fc", "First Deportation — Daniel & the Judean Nobles Taken to Babylon", "605 BC", "Jerusalem, Judah",
      "Daniel 1:1–6; 2 Kings 24:1", "“In the third year of the reign of Jehoiakim king of Judah came Nebuchadnezzar king of Babylon unto Jerusalem, and besieged it… and the king spake unto Ashpenaz… that he should bring certain of the children of Israel, and of the king's seed, and of the princes… Daniel, Hananiah, Mishael, and Azariah.” (Dan 1:1, 3, 6)",
      "Daniel and his friends were taken to Babylon in the first deportation.",
      "After Carchemish (605 BC), Nebuchadnezzar marched through Syria and Judah; Jehoiakim became his vassal. Daniel's “third year of Jehoiakim” reflects Babylonian reckoning, matching 605 BC. Jehoiakim later rebelled.",
      "Bruce Gore, Ep. 15–16", { labelOffset: [12, -14], labelH: "LEFT", labelV: "BOTTOM" }),
    P("jehoiachin", "Babylon · Jehoiachin's ration tablets", 32.545, 44.43, "#a855f7", "Second Deportation — Jehoiachin's Ration Tablets in Babylon", "597 BC (deportation); tablets c. 595–570 BC", "Babylon, near the Ishtar Gate, Iraq",
      "2 Kings 24:12–15", "“And Jehoiachin the king of Judah went out to the king of Babylon, he, and his mother, and his servants, and his princes, and his officers: and the king of Babylon took him in the eighth year of his reign.” (2 Kgs 24:12)",
      "Jehoiachin surrendered and was carried to Babylon with 10,000 captives, including Ezekiel.",
      "The Babylonian Chronicle dates Nebuchadnezzar's capture of Jerusalem to 2 Adar (16 March) 597 BC. Cuneiform ration tablets found near the Ishtar Gate list oil rations for “Ya'ukinu (Jehoiachin), king of the land of Yahudu” and his sons, confirming the captive king lived in Babylon.",
      "Bruce Gore, Ep. 16; Babylonian Chronicle; Jehoiachin ration tablets", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("lachish-letters", "Lachish · the Lachish Letters", 31.565, 34.849, "#a855f7", "Lachish Ostraca / Letters — “watching for the fire signals of Lachish”", "588–586 BC", "Lachish (Tell ed-Duweir), Judah",
      "Jeremiah 34:7", "“When the king of Babylon's army fought against Jerusalem, and against all the cities of Judah that were left, against Lachish, and against Azekah: for these defenced cities remained of the cities of Judah.” (Jer 34:7)",
      "Jeremiah names Lachish and Azekah as the last fortified cities holding out.",
      "Eighteen inscribed pottery sherds found in the gate guardroom at Lachish (1935) are letters from the last days before 586 BC. One reads that the writer is “watching for the signals of Lachish… for we cannot see Azekah,” suggesting Azekah had already fallen, just as Jeremiah describes.",
      "Bruce Gore, Ep. 16; Lachish Letters", { labelOffset: [-12, 0], labelH: "RIGHT" }),
    P("jerusalem-fall", "Jerusalem falls · Temple burned", 31.778, 35.236, "#ef4444", "Siege & Destruction of Jerusalem & Solomon's Temple", "586 BC (some date it 587 BC)", "Jerusalem",
      "2 Kings 25:8–10; Jeremiah 52:12–13", "“And in the fifth month, on the seventh day of the month… came Nebuzar-adan, captain of the guard… And he burnt the house of the LORD, and the king's house, and all the houses of Jerusalem.” (2 Kgs 25:8–9)",
      "Nebuchadnezzar's army burned the Temple and broke down Jerusalem's walls.",
      "After an 18-month siege, Babylon broke into Jerusalem in the summer of 586 BC (587 BC by some reckonings). Excavations found burnt houses, ash and arrowheads in the City of David; the First Temple was destroyed and most of the remaining people deported.",
      "Bruce Gore, Ep. 16", { labelOffset: [-12, 14], labelH: "RIGHT", labelV: "TOP" }),
    P("gedaliah", "Mizpah · Gedaliah", 31.885, 35.215, "#c084fc", "Gedaliah at Mizpah", "586 BC", "Mizpah (Tell en-Nasbeh), north of Jerusalem",
      "2 Kings 25:22–23; Jeremiah 40:6", "“And as for the people that remained in the land of Judah… over them he made Gedaliah the son of Ahikam… governor.” (2 Kgs 25:22) · “Then went Jeremiah unto Gedaliah the son of Ahikam to Mizpah.” (Jer 40:6)",
      "Babylon appointed Gedaliah governor over the poor left in the land.",
      "After 586 BC Mizpah became the administrative center of the Babylonian province. A seal impression reading “Belonging to Jaazaniah, servant of the king” was found at Tell en-Nasbeh, possibly the Jaazaniah named among the captains who came to Gedaliah (2 Kgs 25:23).",
      "Bruce Gore, Ep. 16", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("tahpanhes", "Tahpanhes · flight to Egypt", 30.86, 32.17, "#38bdf8", "Flight to Tahpanhes, Egypt", "586 BC", "Tahpanhes (Tell Defenneh), eastern Nile Delta, Egypt",
      "Jeremiah 43:7", "“So they came into the land of Egypt: for they obeyed not the voice of the LORD: thus came they even to Tahpanhes.” (Jer 43:7)",
      "After Gedaliah was murdered, the remnant fled to Egypt, taking Jeremiah.",
      "Tell Defenneh in the eastern Delta is identified with Tahpanhes, a frontier fortress where Greek mercenaries were stationed in the Saite period. Jewish communities later lived in Egypt, as at Elephantine.",
      "Bruce Gore, Ep. 16"),
    P("babylon-city", "Babylon · Ishtar Gate & ziggurat", 32.535, 44.415, "#a855f7", "Nebuchadnezzar's Babylon — Ishtar Gate, Processional Way & Etemenanki", "c. 605–562 BC", "Babylon on the Euphrates, Iraq",
      "Daniel 4:30; Jeremiah 51:44", "“The king spake, and said, Is not this great Babylon, that I have built for the house of the kingdom by the might of my power, and for the honour of my majesty?” (Dan 4:30)",
      "Nebuchadnezzar boasted of building great Babylon.",
      "Nebuchadnezzar II rebuilt Babylon with double walls, the blue-glazed Ishtar Gate with lions, bulls and dragons, the Processional Way, and the great ziggurat Etemenanki (“temple of the foundation of heaven and earth”). Stamped bricks bearing his name were found across the city. Robert Koldewey excavated Babylon from 1899 to 1917.",
      "Bruce Gore, Ep. 17", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("ezekiel-chebar", "Nippur · Ezekiel by the Chebar", 32.126, 45.233, "#c084fc", "Ezekiel by the Chebar Canal near Nippur", "593–571 BC", "Nippur and the Chebar (Kabaru) canal, Babylonia",
      "Ezekiel 1:1–3; 3:15", "“Now it came to pass in the thirtieth year… as I was among the captives by the river of Chebar, that the heavens were opened, and I saw visions of God.” (Ezek 1:1)",
      "Ezekiel, deported in 597 BC, prophesied among the exiles in Babylonia.",
      "A cuneiform text from Nippur mentions the “Kabaru canal,” a navigable canal near Nippur matching Ezekiel's “river Chebar.” The Murashu archive from Nippur (5th century BC) later names many people with Jewish names, showing exiles settled in the region.",
      "Bruce Gore, Ep. 16–17"),
    P("tema", "Tema · Nabonidus & Belshazzar", 27.63, 38.55, "#a855f7", "Nabonidus at Tema & the Belshazzar Cylinder", "553–539 BC", "Tayma oasis, northwestern Arabia",
      "Daniel 5:1, 30", "“Belshazzar the king made a great feast to a thousand of his lords… In that night was Belshazzar the king of the Chaldeans slain.” (Dan 5:1, 30)",
      "Daniel presents Belshazzar as king of Babylon on the night it fell; critics once said no such king existed.",
      "Nabonidus (556–539 BC), the last king of Babylon, lived at Tema in Arabia for about ten years and left his son Belshazzar in charge of Babylon. The Nabonidus Cylinder calls Belshazzar “my eldest son,” explaining why Daniel 5 offers the prophet the position of “third ruler” — after Nabonidus and Belshazzar.",
      "Bruce Gore, Ep. 18; Nabonidus Cylinder; Verse Account of Nabonidus"),
    P("babylon-fall", "Babylon falls · Cyrus", 32.55, 44.40, "#ef4444", "Cyrus Diverts the Euphrates & the Fall of Babylon", "539 BC", "Babylon, Iraq",
      "Isaiah 44:27–45:1; Daniel 5:30–31; Jeremiah 51:36", "“That saith to the deep, Be dry, and I will dry up thy rivers: That saith of Cyrus, He is my shepherd.” (Isa 44:27–28) · “In that night was Belshazzar the king of the Chaldeans slain. And Darius the Median took the kingdom.” (Dan 5:30–31)",
      "Isaiah named Cyrus and spoke of drying up rivers; Daniel records Babylon's fall in a single night.",
      "The Nabonidus Chronicle records that in October 539 BC Cyrus's army defeated the Babylonians at Opis, took Sippar, and that Ugbaru's troops entered Babylon without battle on 16 Tishri; Cyrus entered on 3 Marchesvan. Greek historians Herodotus and Xenophon say the Persians diverted the Euphrates to enter the city.",
      "Bruce Gore, Ep. 18; Nabonidus Chronicle; Cyrus Cylinder", { labelOffset: [0, -18], labelV: "BOTTOM" }),
    P("jehoiachin-freed", "Babylon · Jehoiachin released", 32.53, 44.435, "#c084fc", "Jehoiachin Released from Prison by Evil-Merodach", "561 BC", "Babylon, Iraq",
      "2 Kings 25:27–30; Jeremiah 52:31–34", "“And it came to pass in the seven and thirtieth year of the captivity of Jehoiachin king of Judah… that Evil-merodach king of Babylon… did lift up the head of Jehoiachin king of Judah out of prison.” (2 Kgs 25:27)",
      "The books of Kings and Jeremiah end with the captive king of Judah being shown kindness.",
      "Evil-Merodach (Amel-Marduk, 562–560 BC) succeeded Nebuchadnezzar. The ration tablets naming Jehoiachin show he was kept at the Babylonian court, fitting the account of his release in 561 BC.",
      "Bruce Gore, Ep. 17", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("riblah", "Riblah · Zedekiah judged", 34.46, 36.56, "#c084fc", "Riblah — Nebuchadnezzar's Headquarters & the Judgment of Zedekiah", "609 BC; 586 BC", "Riblah on the Orontes, Syria",
      "2 Kings 23:33; 25:6–7", "“So they took the king, and brought him up to the king of Babylon to Riblah; and they gave judgment upon him. And they slew the sons of Zedekiah before his eyes, and put out the eyes of Zedekiah.” (2 Kgs 25:6–7)",
      "Zedekiah was judged at Riblah after fleeing Jerusalem.",
      "Riblah, on the road between Egypt and Mesopotamia, served as a headquarters for Pharaoh Necho (609 BC) and then for Nebuchadnezzar during his western campaigns.",
      "Bruce Gore, Ep. 15–16")
  ];
  PINS[KP] = [
    P("pasargadae", "Pasargadae · Cyrus the Great", 30.20, 53.18, "#14b8a6", "Pasargadae & Cyrus the Great", "559–530 BC", "Pasargadae, Fars, Iran",
      "Isaiah 44:28; 45:1", "“That saith of Cyrus, He is my shepherd, and shall perform all my pleasure: even saying to Jerusalem, Thou shalt be built; and to the temple, Thy foundation shall be laid.” (Isa 44:28)",
      "Isaiah named Cyrus about 150 years before his reign.",
      "Cyrus II became king of Anshan about 559 BC, defeated the Medes about 550 BC and Lydia in 546 BC, and took Babylon in 539 BC. He built Pasargadae as his capital; his tomb still stands there.",
      "Bruce Gore, Ep. 19"),
    P("cyrus-cylinder", "Babylon · Cyrus Cylinder & decree", 32.54, 44.42, "#14b8a6", "Cyrus Cylinder & the Decree of Return", "538 BC", "Babylon, Iraq; the Cyrus Cylinder is in the British Museum",
      "Ezra 1:1–3; 2 Chronicles 36:22–23; Isaiah 45:13", "“Who is there among you of all his people? his God be with him, and let him go up to Jerusalem, which is in Judah, and build the house of the LORD God of Israel.” (Ezra 1:3)",
      "Cyrus decreed that the exiles could return and rebuild the Temple.",
      "The Cyrus Cylinder (c. 539–538 BC) records Cyrus's policy of restoring gods and peoples to their sanctuaries and letting displaced peoples return home — the same policy reflected in Ezra 1. It was found at Babylon in 1879.",
      "Bruce Gore, Ep. 19; Cyrus Cylinder", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("second-temple", "Jerusalem · Second Temple founded", 31.778, 35.235, "#2dd4bf", "First Return under Zerubbabel & the Foundation of the Second Temple", "536–516 BC", "Jerusalem",
      "Ezra 2:64–65; 3:8–13; 6:15", "“The whole congregation together was forty and two thousand three hundred and threescore.” (Ezra 2:64) · “And this house was finished on the third day of the month Adar, which was in the sixth year of the reign of Darius the king.” (Ezra 6:15)",
      "Zerubbabel and Joshua led the return and rebuilt the Temple.",
      "About 42,360 returned under Sheshbazzar and Zerubbabel. The altar was rebuilt in 536 BC, work stalled under opposition, and after the preaching of Haggai and Zechariah the Second Temple was completed in 516 BC.",
      "Bruce Gore, Ep. 19–20"),
    P("behistun", "Behistun · Darius I", 34.39, 47.44, "#14b8a6", "Darius I, the Behistun Inscription & the Decree Confirming the Temple", "520 BC", "Mount Behistun, Kermanshah, Iran",
      "Ezra 5:1–2; 6:1–12; Haggai 1:1", "“Then Darius the king made a decree, and search was made in the house of the rolls… and there was found at Achmetha… a roll…” (Ezra 6:1–2)",
      "Darius confirmed Cyrus's decree, and the Temple work resumed in his second year.",
      "Darius I (522–486 BC) recorded his rise to power on the Behistun rock in Old Persian, Elamite and Babylonian; Henry Rawlinson copied it in the 1830s–1840s, and it became the key to deciphering cuneiform. In 520 BC the Temple work resumed, and Darius ordered it supported.",
      "Bruce Gore, Ep. 20; Behistun Inscription"),
    P("persepolis", "Persepolis · ceremonial capital", 29.935, 52.891, "#14b8a6", "Persepolis — Ceremonial Capital of Persia", "c. 515–330 BC", "Persepolis (Takht-e Jamshid), Fars, Iran",
      "Esther 1:2–3; Daniel 8:4", "“That in those days, when the king Ahasuerus sat on the throne of his kingdom, which was in Shushan the palace…” (Esth 1:2)",
      "Scripture describes the splendor of the Persian court.",
      "Darius I began Persepolis about 515 BC, and Xerxes I and Artaxerxes I continued it. Its Apadana reliefs show delegations from across the empire bringing tribute. Alexander burned it in 330 BC.",
      "Bruce Gore, Ep. 20–21"),
    P("susa", "Susa · Esther & Xerxes", 32.19, 48.26, "#14b8a6", "Susa — Winter Palace of Xerxes I (Ahasuerus) & Queen Esther", "486–465 BC", "Susa (Shushan), Khuzestan, Iran",
      "Esther 1:2; Nehemiah 1:1; Daniel 8:2", "“And it came to pass in the month Chisleu, in the twentieth year, as I was in Shushan the palace…” (Neh 1:1) · “I was at Shushan in the palace, which is in the province of Elam.” (Dan 8:2)",
      "Esther became queen in Susa; Nehemiah served there as cupbearer; Daniel saw a vision there.",
      "Susa was the administrative and winter capital of the Achaemenids. Darius I built a great palace there, described in his foundation charter, and Xerxes I (Ahasuerus) added to it. Excavations uncovered the palace and audience hall.",
      "Bruce Gore, Ep. 21"),
    P("artaxerxes", "Susa · Artaxerxes I's decree (457 BC)", 32.185, 48.25, "#fbbf24", "Artaxerxes I's Decree — Start of Daniel's 70 Weeks", "457 BC", "Susa, Persia",
      "Ezra 7:11–13; Daniel 9:25", "“Now this is the copy of the letter that the king Artaxerxes gave unto Ezra the priest… I make a decree, that all they of the people of Israel… which are minded of their own freewill to go up to Jerusalem, go with thee.” (Ezra 7:11–13) · “Know therefore and understand, that from the going forth of the commandment to restore and to build Jerusalem unto the Messiah the Prince shall be seven weeks, and threescore and two weeks.” (Dan 9:25)",
      "Daniel's 70 weeks begin with the command to restore and build Jerusalem.",
      "Artaxerxes I (465–424 BC) authorized Ezra in his seventh year, 457 BC. Counting 483 years (69 weeks) from 457 BC, allowing for the year from 1 BC to AD 1, reaches AD 27, the baptism of Jesus — the timeline used on this site.",
      "Bruce Gore, Ep. 21", { labelOffset: [-12, 16], labelH: "RIGHT", labelV: "TOP" }),
    P("ezra-return", "Jerusalem · Ezra's return", 31.776, 35.232, "#2dd4bf", "Ezra's Return & the Renewal of the Scripture", "457 BC", "Jerusalem",
      "Ezra 7:6, 10; Nehemiah 8:1–8", "“For Ezra had prepared his heart to seek the law of the LORD, and to do it, and to teach in Israel statutes and judgments.” (Ezra 7:10)",
      "Ezra came to teach the Law, and later read it publicly to the people.",
      "Ezra left Babylon in the spring of 457 BC and reached Jerusalem about four months later with about 1,500 men, carrying Artaxerxes' letter and gifts for the Temple. His reforms restored the reading and teaching of the Law.",
      "Bruce Gore, Ep. 21", { labelOffset: [-12, 0], labelH: "RIGHT" }),
    P("nehemiah", "Jerusalem · walls rebuilt in 52 days", 31.775, 35.237, "#2dd4bf", "Nehemiah's Return & the Rebuilding of Jerusalem's Walls in 52 Days", "444 BC", "Jerusalem",
      "Nehemiah 2:1–8; 6:15", "“So the wall was finished in the twenty and fifth day of the month Elul, in fifty and two days.” (Neh 6:15)",
      "Nehemiah, cupbearer to Artaxerxes, received permission to rebuild Jerusalem.",
      "In the twentieth year of Artaxerxes I (444 BC) Nehemiah came as governor and organized the families to rebuild the walls despite opposition from Sanballat, Tobiah and Geshem. The Elephantine papyri mention Sanballat's sons and a governor of Judah named Bagohi.",
      "Bruce Gore, Ep. 21–22", { labelOffset: [12, 16], labelH: "LEFT", labelV: "TOP" }),
    P("elephantine", "Elephantine · Jewish garrison", 24.09, 32.89, "#14b8a6", "Elephantine Jewish Garrison & Papyri in Egypt", "c. 495–399 BC", "Elephantine Island, Aswan, Egypt",
      "Jeremiah 44:1; Isaiah 49:12", "“The word that came to Jeremiah concerning all the Jews which dwell in the land of Egypt, which dwell at Migdol, and at Tahpanhes, and at Noph, and in the country of Pathros.” (Jer 44:1)",
      "Jeremiah addressed Jews living in Egypt, including Pathros in the south.",
      "Aramaic papyri from Elephantine document a Jewish military colony serving the Persian kings, with its own temple to Yahu (the LORD), destroyed in 410 BC. Letters mention Passover, Sanballat governor of Samaria and Johanan the high priest, confirming names in Ezra and Nehemiah.",
      "Bruce Gore, Ep. 22; Elephantine papyri"),
    P("royal-road", "Royal Road · Sardis end", 38.49, 28.04, "#f472b6", "Persian Royal Road — Susa to Sardis", "c. 500 BC", "Sardis, Lydia (western end); Susa (eastern end)",
      "Esther 3:13; 8:10", "“And the letters were sent by posts into all the king's provinces…” (Esth 3:13) · “And he wrote in the king Ahasuerus' name… and sent letters by posts on horseback, and riders on mules, camels, and young dromedaries.” (Esth 8:10)",
      "Persian royal couriers carried decrees across the empire.",
      "The Royal Road ran about 2,500 km from Susa to Sardis, with relay stations where couriers changed horses. Herodotus praised the Persian post: “neither snow nor rain nor heat nor gloom of night stays these couriers.”",
      "Bruce Gore, Ep. 20–21; Herodotus"),
    P("gaugamela", "Gaugamela · end of Persia", 36.56, 43.45, "#ef4444", "Battle of Gaugamela & the End of Persian Rule", "331 BC", "Gaugamela, near Mosul, northern Iraq",
      "Daniel 8:5–7, 21", "“And as I was considering, behold, an he goat came from the west… and the goat had a notable horn between his eyes. And he came to the ram… and smote the ram, and brake his two horns.” (Dan 8:5–7) · “And the rough goat is the king of Grecia.” (Dan 8:21)",
      "Daniel foresaw Greece overthrowing Medo-Persia.",
      "Alexander the Great defeated Darius III at Issus (333 BC) and decisively at Gaugamela on 1 October 331 BC. Babylon and Susa surrendered, Persepolis fell in 330 BC, and the Persian Empire ended.",
      "Bruce Gore, Ep. 22"),
    P("ecbatana", "Ecbatana (Achmetha) · Cyrus decree found", 34.80, 48.52, "#14b8a6", "Ecbatana (Achmetha) — Where Cyrus's Decree Was Found", "c. 550–330 BC; decree found 520 BC", "Ecbatana (Hamadan), Media, Iran",
      "Ezra 6:2; Daniel 9:1", "“And there was found at Achmetha, in the palace that is in the province of the Medes, a roll, and therein was a record thus written…” (Ezra 6:2)",
      "The record of Cyrus's decree was found at Achmetha, the Median capital.",
      "Ecbatana, capital of Media, became the Achaemenid summer capital. Ezra's use of the older name Achmetha and the Aramaic term for the scroll fit Persian administrative practice.",
      "Bruce Gore, Ep. 20")
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bec-compare">');
    out.push('<div class="bec-box bec-scripture"><div class="bec-box-title">&#128220; What Scripture Said</div><div class="bec-ref">' + esc(p.sRef) + '</div><div class="bec-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bec-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bec-box bec-history"><div class="bec-box-title">&#127963; What Happened (Historical Fulfillment)</div><div class="bec-hdate">' + esc(p.date) + '</div><div class="bec-htext">' + esc(p.hText) + '</div><div class="bec-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bec-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bec-swatch" : "bec-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bec-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bec-card" data-bec-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bec-top"><span class="bec-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bec-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bec-top"><span class="bec-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bec-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bec-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bec:" + (p.id)) : "");
    if (p.id === "babylon-city" && root.GsaBibleScenePicHtml) {
      // GS-306: Will's original Batch 2 illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "daniel-lions-den-babylon.jpg", title: "Daniel in the Lions' Den in Babylon",
        ref: "Daniel 6:16\u201323",
        caption: "In Babylon, Daniel was cast into the den of lions for praying to his God, and God sent His angel to shut the lions' mouths so that they did not hurt him." }));
    }
    if (!p.type) {
      out.push('<div class="bec-nav">' + list.map(function (q) {
        return '<button type="button" class="bec-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bec-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bec-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bec-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bec-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bec-pin-minimized");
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
    var ours = !!body.querySelector(".bec-card") && !card.hidden;
    var btn = card.querySelector(".bec-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bec-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bec-pin-open", "bec-pin-minimized");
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
    var c = body.querySelector(".bec-card");
    if (c && (!k || c.getAttribute("data-bec-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bec-pin-open", "bec-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), becId: p.id, becLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), becShape: s.id, becLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bec-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bec-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bec-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bec: false };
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
      return { bec: true, count: PINS[key].length };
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
      var key = item.becLayer || item.xlKey;
      var p = item.becShape ? pinIndex[key + "|shape:" + item.becShape] : pinIndex[key + "|" + item.becId];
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

  root.GsaBibleEmpiresContext = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
