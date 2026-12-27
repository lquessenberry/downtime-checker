/* globalbiblehistory.app only — Bruce Gore "Historical Context of the Bible" Step 4 (GS-280):
 *   Alexander, Septuagint & Intertestamental Judea (336–63 BC) -> 586–5 BC · Return, Empires & Maccabees (bible-era-5)
 *   Herod the Great & Roman Judea (63 BC – AD 33)             -> 5 BC – AD 33 · Life of Jesus (biblical-footsteps)
 *   Rome, Paul & Nero's Persecution (AD 33–68)                -> AD 30 – AD 100 · Early Church & Revelation (bible-era-6)
 * Dated pins, dated territories and dated routes, each pairing
 * "What Scripture Said" with "What Happened (Historical Fulfillment / Context)", following Bruce Gore's Episodes 23–36.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-greece-rome-context";
  var KA = "bgr-alexander-intertestamental";
  var KH = "bgr-herod-roman-judea";
  var KR = "bgr-rome-paul-nero";

  var LAYERS = {};
  LAYERS[KA] = {
    key: KA, name: "Alexander, Septuagint & Intertestamental Judea (336–63 BC)", group: "bible-era-5", sub: "Return, Empires & Maccabees", color: "#3b82f6",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 23–27 (Alexander, the Greek kingdoms and the Maccabees)",
    desc: "Dated Hellenistic Judea and Hasmonean kingdom territories with Alexander's dated conquest route, the Ptolemaic–Seleucid corridor and the Maccabean campaign route, and 13 dated pins: Pella & the rise of Alexander (336 BC), Issus & the siege of Tyre (333–332 BC), Alexander in Jerusalem (332 BC), Alexandria & the Septuagint (c. 285–247 BC), the Diadochi division at Ipsus (301 BC), the Ptolemaic–Seleucid wars at Panium (274–198 BC), Antiochus IV & the Temple desecration (167 BC), Mattathias at Modi'in & Judas Maccabeus (167–164 BC), Hanukkah (164 BC), Hasmonean independence (142–63 BC), Qumran & the Dead Sea Scrolls (c. 150 BC–AD 68), Pompey takes Jerusalem (63 BC), and Antioch, Seleucid capital. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment / Context).",
    fly: [32.5, 33.2, 3600000]
  };
  LAYERS[KH] = {
    key: KH, name: "Herod the Great & Roman Judea (63 BC – AD 33)", group: "biblical-footsteps", sub: "Life of Jesus", color: "#e11d48",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 28–31 (Rome, Herod the Great and the world of Jesus)",
    desc: "Dated Herodian kingdom territory with the dated Via Maris, King's Highway and Roman provincial roads, and 13 dated pins: Rome, Augustus & the Pax Romana (44–27 BC), the census of Caesar Augustus (c. 6–4 BC), Herod's Temple (20 BC–AD 64), Caesarea Maritima (22–10 BC), Masada (37–31 BC), Herodium (23–15 BC), Sepphoris & Tiberias under Herod Antipas (4 BC–AD 39), Machaerus & John the Baptist (c. AD 29), the Pontius Pilate Stone (AD 26–36), the Caiaphas ossuary (AD 18–36), Capernaum's centurion (c. AD 27–30), the Antonia Fortress & Praetorium (AD 30–33), and the Roman road network & sea lanes. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment / Context).",
    fly: [30.0, 33.0, 4200000]
  };
  LAYERS[KR] = {
    key: KR, name: "Rome, Paul & Nero's Persecution (AD 33–68)", group: "bible-era-6", sub: "Early Church & Revelation", color: "#8b5cf6",
    episodes: "Bruce Gore, Historical Context of the Bible, Ep. 32–36 (the apostolic church, Paul and Nero)",
    desc: "Dated Roman Empire territory around the Mediterranean with Paul's dated appeal voyage to Rome, the Via Egnatia and the Via Appia, and 13 dated pins: Antioch, first called Christians (c. AD 42), Caligula's statue crisis (AD 40), Claudius expels the Jews from Rome (AD 49), the Gallio Inscription at Delphi (AD 51–52), the Erastus Inscription at Corinth (c. AD 50–57), Ephesus & the silversmith riot (AD 54–56), Paul before Felix, Festus & Agrippa II at Caesarea (AD 57–60), Malta shipwreck (AD 60), Paul's house arrest in Rome (AD 60–62), the Great Fire & Nero's persecution (AD 64), the Mamertine Prison & martyrdom of Paul and Peter (c. AD 64–67), Nero's death & the Year of the Four Emperors (AD 68–69), and Puteoli, where Paul landed in Italy. Every pin pairs What Scripture Said with What Happened (Historical Fulfillment / Context).",
    fly: [22.0, 37.5, 6500000]
  };
  var CREDIT = "Sources: Bruce Gore, Historical Context of the Bible (Episodes 23–36); Daniel, Ezekiel, the Gospels, Acts, the letters of Paul, John 10 and 2 Timothy; 1–2 Maccabees; Josephus, Antiquities and Jewish War; the Letter of Aristeas; 1 Peter; Tacitus, Annals; Suetonius; the Gallio Inscription; the Erastus Inscription; the Pontius Pilate Stone; the Caiaphas ossuary; the Dead Sea Scrolls. Dates are approximate and follow the standard chronology. Zero outbound links.";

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
    { id: "hellenistic-judea", type: "territory", color: "#3b82f6", alpha: 0.26, date: "332–167 BC",
      label: "Hellenistic Judea under the Ptolemies & Seleucids (332–167 BC)", center: [35.05, 31.75],
      ring: [[34.90, 31.32], [35.10, 31.30], [35.40, 31.40], [35.55, 31.62], [35.45, 31.85], [35.30, 32.00], [35.10, 32.02], [34.92, 31.85], [34.85, 31.55]],
      sRef: "Daniel 11:5–6",
      sQuote: "“And the king of the south shall be strong, and one of his princes; and he shall be strong above him, and have dominion; his dominion shall be a great dominion. And in the end of years they shall join themselves together…” (Dan 11:5–6)",
      sNote: "Daniel foresaw Judea lying between the king of the south (Egypt) and the king of the north (Syria).",
      hText: "After Alexander's death Judea was ruled from Egypt by the Ptolemies (from about 301 BC) and, after the Battle of Panium (200 BC), by the Seleucids of Syria. The high priest and the gerousia governed Jerusalem's internal affairs while Greek cities and language spread around the land.",
      witnesses: "Bruce Gore, Ep. 24–25; Josephus, Antiquities 12; 1 Maccabees 1" },
    { id: "hasmonean", type: "territory", color: "#f59e0b", alpha: 0.24, date: "142–63 BC",
      label: "Hasmonean kingdom at its height under Alexander Jannaeus (142–63 BC)", center: [35.75, 32.05],
      ring: [[34.45, 31.25], [34.90, 31.20], [35.40, 31.00], [35.75, 31.20], [35.95, 31.75], [35.85, 32.30], [35.75, 32.70], [35.65, 33.10], [35.55, 33.25], [35.20, 33.10], [35.05, 32.80], [34.85, 32.55], [34.75, 32.10], [34.60, 31.70]],
      sRef: "Daniel 11:32, 34",
      sQuote: "“But the people that do know their God shall be strong, and do exploits.” (Dan 11:32) · “Now when they shall fall, they shall be holpen with a little help.” (Dan 11:34)",
      sNote: "Many interpreters see in these words the faithful who resisted Antiochus IV, including the Maccabees.",
      hText: "Simon won Judean independence in 142 BC. His successors John Hyrcanus, Aristobulus I and Alexander Jannaeus (103–76 BC) expanded the Hasmonean state into Idumea, Samaria, Galilee and Transjordan, and forced conversions in Idumea. Pompey ended Hasmonean independence in 63 BC.",
      witnesses: "Bruce Gore, Ep. 26–27; 1 Maccabees 13–16; Josephus, Antiquities 13" }
  ];
  SHAPES[KH] = [
    { id: "herodian-kingdom", type: "territory", color: "#e11d48", alpha: 0.24, date: "37–4 BC",
      label: "Herod the Great's kingdom (37–4 BC), later Roman Judea", center: [35.75, 32.2],
      ring: [[34.30, 31.20], [34.90, 31.05], [35.45, 30.95], [35.80, 31.30], [35.95, 31.80], [35.80, 32.40], [35.75, 32.85], [35.90, 33.20], [35.65, 33.30], [35.30, 33.15], [35.05, 32.85], [34.85, 32.55], [34.75, 32.10], [34.55, 31.60]],
      sRef: "Matthew 2:1; Luke 1:5",
      sQuote: "“Now when Jesus was born in Bethlehem of Judaea in the days of Herod the king, behold, there came wise men from the east to Jerusalem.” (Matt 2:1) · “There was in the days of Herod, the king of Judaea, a certain priest named Zacharias…” (Luke 1:5)",
      sNote: "The Gospels set the birth of Jesus and of John the Baptist in the reign of Herod the king.",
      hText: "Herod, son of the Idumean Antipater, was named king of the Jews by the Roman Senate in 40 BC and took Jerusalem in 37 BC. With Roman backing he ruled Judea, Samaria, Galilee, Perea, Idumea and lands east and north of the Sea of Galilee until his death in 4 BC. His kingdom was then divided among Archelaus, Antipas and Philip; Judea came under Roman prefects in AD 6.",
      witnesses: "Bruce Gore, Ep. 28–30; Josephus, Antiquities 14–17" }
  ];
  SHAPES[KR] = [
    { id: "roman-empire", type: "territory", color: "#8b5cf6", alpha: 0.16, date: "AD 33–68",
      label: "Roman Empire around the Mediterranean (AD 33–68)", center: [17.0, 36.6],
      ring: [[-9.5, 37.0], [-9.0, 42.0], [-8.0, 43.7], [-1.5, 43.5], [3.0, 43.3], [8.0, 44.2], [12.5, 45.6], [13.8, 45.6], [16.0, 43.5], [19.3, 41.5], [19.5, 40.0], [21.0, 38.5], [23.0, 37.5], [24.0, 38.0], [26.0, 40.5], [29.0, 41.2], [33.0, 42.1], [36.0, 41.3], [36.2, 36.6], [35.8, 35.5], [35.0, 33.0], [34.3, 31.3], [32.5, 31.1], [29.9, 31.2], [25.0, 31.6], [20.0, 31.0], [15.0, 31.5], [11.0, 33.3], [10.2, 36.8], [8.0, 37.0], [3.0, 36.8], [-1.0, 35.7], [-5.5, 35.8], [-6.5, 36.8]],
      sRef: "Luke 2:1; Acts 17:6–7",
      sQuote: "“And it came to pass in those days, that there went out a decree from Caesar Augustus, that all the world should be taxed.” (Luke 2:1) · “These that have turned the world upside down are come hither also… saying that there is another king, one Jesus.” (Acts 17:6–7)",
      sNote: "The New Testament world was the Roman world: its census, governors, roads, sea lanes and emperor.",
      hText: "Under the Julio-Claudian emperors — Augustus, Tiberius, Caligula, Claudius and Nero — Rome ruled the whole Mediterranean shore, from Spain and Gaul through Italy, Greece and Asia Minor to Syria, Judea, Egypt and North Africa. Roman peace, roads and shipping let the apostles travel and the gospel spread; under Nero the same empire turned to persecuting Christians (AD 64).",
      witnesses: "Bruce Gore, Ep. 32–36; Tacitus, Annals; Suetonius" }
  ];

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[KA] = [
    { id: "alexander-conquest", kind: "campaign", date: "334–332 BC", label: "Alexander's conquest route: Pella → Granicus → Gordium → Issus → Tyre → Gaza → Egypt (334–332 BC)",
      path: [[40.76, 22.52], [40.3, 26.4], [40.25, 27.25], [39.65, 31.99], [37.6, 34.6], [36.84, 36.20], [33.27, 35.20], [31.50, 34.47], [31.13, 33.80], [31.20, 29.92]] },
    { id: "ptolemaic-seleucid", kind: "corridor", date: "274–198 BC", label: "Ptolemaic–Seleucid corridor (King of the South vs. King of the North): Alexandria → Gaza → Judea → Tyre → Antioch (274–198 BC)",
      path: [[31.20, 29.92], [31.04, 32.55], [31.50, 34.47], [31.78, 35.23], [32.50, 34.89], [33.27, 35.20], [34.0, 35.6], [35.5, 35.8], [36.20, 36.16]] },
    { id: "maccabean", kind: "revolt", date: "167–164 BC", dashed: true, label: "Maccabean revolt: Modi'in → Beth-horon → Emmaus → Beth-zur → Jerusalem rededicated (167–164 BC)",
      path: [[31.90, 35.01], [31.88, 35.12], [31.84, 34.99], [31.59, 35.10], [31.78, 35.23]] }
  ];
  ROUTES[KH] = [
    { id: "via-maris", kind: "road", date: "1st century BC – AD 1st century", label: "Via Maris: Egypt → Gaza → Caesarea → Megiddo → Hazor → Damascus (1st century BC – AD 1st century)",
      path: [[31.04, 32.55], [31.13, 33.80], [31.50, 34.47], [31.90, 34.70], [32.50, 34.89], [32.58, 35.18], [33.02, 35.57], [33.51, 36.29]] },
    { id: "kings-highway", kind: "road2", date: "1st century BC – AD 1st century", label: "King's Highway: Aqaba → Petra → Transjordan → Heshbon → Damascus (1st century BC – AD 1st century)",
      path: [[29.53, 35.00], [30.33, 35.44], [30.9, 35.7], [31.57, 35.62], [31.80, 35.81], [32.3, 35.9], [32.9, 36.1], [33.51, 36.29]] },
    { id: "provincial-roads", kind: "road3", date: "AD 6–33", dashed: true, label: "Roman provincial roads in Judea: Caesarea → Antipatris → Jerusalem → Jericho (AD 6–33)",
      path: [[32.50, 34.89], [32.10, 34.93], [31.95, 35.05], [31.78, 35.23], [31.86, 35.46]] }
  ];
  ROUTES[KR] = [
    { id: "paul-rome-voyage", kind: "voyage", date: "AD 59–60", label: "Paul's appeal voyage to Rome: Caesarea → Sidon → Myra → Crete → Malta → Syracuse → Puteoli → Rome (AD 59–60)",
      path: [[32.50, 34.89], [33.56, 35.37], [36.25, 29.98], [34.93, 24.75], [35.90, 14.51], [37.07, 15.29], [38.2, 15.6], [40.82, 14.12], [41.45, 13.3], [41.89, 12.48]] },
    { id: "via-egnatia", kind: "road", date: "AD 49–57", label: "Via Egnatia: Dyrrhachium → Philippi → Thessalonica → Byzantium (Paul's journeys, AD 49–57)",
      path: [[41.31, 19.45], [41.0, 20.8], [40.6, 22.0], [40.64, 22.94], [40.94, 24.41], [41.01, 26.3], [41.01, 28.98]] },
    { id: "via-appia", kind: "road2", date: "AD 60–61", dashed: true, label: "Via Appia: Brundisium → Capua → Appii Forum → Rome (Paul met the brethren at Appii Forum, AD 60–61)",
      path: [[40.63, 17.94], [41.1, 16.0], [41.08, 14.21], [41.47, 13.02], [41.89, 12.48]] }
  ];
  var ROUTE_COLORS = { campaign: "#ef4444", corridor: "#facc15", revolt: "#22c55e", road: "#f472b6", road2: "#38bdf8", road3: "#facc15", voyage: "#ef4444" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KA] = [["campaign", "Alexander's conquest route (334–332 BC)"], ["corridor", "Ptolemaic–Seleucid corridor (274–198 BC)"], ["revolt", "Maccabean revolt (167–164 BC, dashed)"]];
  ROUTE_LEGEND[KH] = [["road", "Via Maris (1st century BC – AD 1st century)"], ["road2", "King's Highway (1st century BC – AD 1st century)"], ["road3", "Roman provincial roads in Judea (AD 6–33, dashed)"]];
  ROUTE_LEGEND[KR] = [["voyage", "Paul's appeal voyage to Rome (AD 59–60)"], ["road", "Via Egnatia (AD 49–57)"], ["road2", "Via Appia (AD 60–61, dashed)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var PINS = {};
  PINS[KA] = [
    P("pella-alexander", "Pella · rise of Alexander", 40.761, 22.523, "#3b82f6", "Pella & the Rise of Alexander the Great", "336 BC", "Pella, capital of Macedon, northern Greece",
      "Daniel 8:5–8, 21", "“And as I was considering, behold, an he goat came from the west on the face of the whole earth, and touched not the ground: and the goat had a notable horn between his eyes.” (Dan 8:5) · “And the rough goat is the king of Grecia.” (Dan 8:21)",
      "Daniel's vision of the swift goat from the west striking the ram of Medo-Persia was later read as Alexander's conquest.",
      "Philip II of Macedon was assassinated in 336 BC, and his twenty-year-old son Alexander became king at Pella. He secured Greece, then crossed into Asia in 334 BC and broke Persian power at the Granicus (334 BC), Issus (333 BC) and Gaugamela (331 BC).",
      "Bruce Gore, Ep. 23; Arrian, Anabasis; Plutarch, Alexander"),
    P("issus-tyre", "Issus & siege of Tyre", 33.270, 35.196, "#3b82f6", "Battle of Issus & the Siege of Tyre", "333–332 BC", "Tyre, Phoenician coast, Lebanon; Issus on the Gulf of İskenderun, Turkey",
      "Ezekiel 26:3–4, 12", "“Behold, I am against thee, O Tyrus, and will cause many nations to come up against thee… and they shall lay thy stones and thy timber and thy dust in the midst of the water.” (Ezek 26:3–4)",
      "Ezekiel foretold that Tyre's stones, timber and dust would be cast into the sea.",
      "After defeating Darius III at Issus (333 BC), Alexander besieged island Tyre for seven months in 332 BC. His engineers built a causeway from the mainland to the island, using rubble from the old mainland city, and took Tyre. The causeway silted up and joined the island to the coast.",
      "Bruce Gore, Ep. 23; Arrian, Anabasis 2; Diodorus 17"),
    P("alexander-jerusalem", "Alexander enters Jerusalem", 31.778, 35.235, "#60a5fa", "Alexander the Great Enters Jerusalem", "332 BC", "Jerusalem, Judea",
      "Daniel 8:21", "“And the rough goat is the king of Grecia: and the great horn that is between his eyes is the first king.” (Dan 8:21)",
      "Scripture does not record Alexander in Jerusalem; the story comes from Jewish tradition.",
      "Josephus tells that after taking Gaza, Alexander marched to Jerusalem, where the high priest Jaddua met him in his robes. Alexander bowed to the divine name, spared the city, and was shown Daniel's prophecy that a Greek king would overthrow Persia. Historians debate the story, but it reflects how Jews remembered the coming of Greek rule.",
      "Bruce Gore, Ep. 23; Josephus, Antiquities 11.8.4–5", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("alexandria-septuagint", "Alexandria · Septuagint", 31.200, 29.919, "#3b82f6", "Alexandria & the Septuagint Translation", "c. 285–247 BC", "Alexandria, Egypt, founded by Alexander in 331 BC",
      "Acts 8:32–33; Luke 4:18", "Philip heard the Ethiopian reading Isaiah: “He was led as a sheep to the slaughter…” (Acts 8:32), wording that follows the Greek translation.",
      "The apostles and New Testament writers often quoted the Old Testament in its Greek form.",
      "Under Ptolemy II Philadelphus (285–246 BC), Jewish scholars in Alexandria translated the Torah into Greek, according to the Letter of Aristeas; the rest of the Hebrew Scriptures followed over the next two centuries. This Greek Bible, the Septuagint, became the Scriptures of Greek-speaking Jews and of the early church.",
      "Bruce Gore, Ep. 24; Letter of Aristeas; Philo"),
    P("diadochi-ipsus", "Fourfold division · Diadochi", 38.70, 31.05, "#3b82f6", "Fourfold Division of Alexander's Empire — the Diadochi", "301 BC", "Ipsus, Phrygia, central Anatolia, Turkey",
      "Daniel 8:22; 11:4", "“Now that being broken, whereas four stood up for it, four kingdoms shall stand up out of the nation, but not in his power.” (Dan 8:22) · “His kingdom shall be broken, and shall be divided toward the four winds of heaven; and not to his posterity.” (Dan 11:4)",
      "Daniel foretold that the great Greek king's empire would be split into four, not passed to his heirs.",
      "Alexander died in Babylon in 323 BC without an adult heir. His generals, the Diadochi, fought for forty years. At Ipsus in 301 BC Antigonus was defeated, and the empire settled into four kingdoms: Cassander in Macedon, Lysimachus in Thrace and western Asia Minor, Seleucus in Syria and the east, and Ptolemy in Egypt.",
      "Bruce Gore, Ep. 24; Diodorus 20–21; Plutarch, Demetrius"),
    P("panium-syrian-wars", "Ptolemaic vs. Seleucid wars · Panium", 33.248, 35.694, "#3b82f6", "Ptolemaic vs. Seleucid Wars — King of the South vs. King of the North", "274–198 BC", "Panium (Banias), at the foot of Mount Hermon, northern Israel",
      "Daniel 11:5–20", "“And the king of the south shall be moved with choler, and shall come forth and fight with him, even with the king of the north… but he shall not be strengthened by it.” (Dan 11:11)",
      "Daniel 11 describes a long struggle between the king of the south (Ptolemaic Egypt) and the king of the north (Seleucid Syria), with Judea between them.",
      "The Ptolemies and Seleucids fought six Syrian Wars between 274 and 168 BC. Judea was held by Egypt until Antiochus III defeated the Ptolemaic army at Panium in 200 BC, and by 198 BC Coele-Syria and Judea passed to Seleucid rule. Antiochus III then turned west and was defeated by Rome at Magnesia (190 BC).",
      "Bruce Gore, Ep. 25; Polybius 16; Josephus, Antiquities 12.3"),
    P("antiochus-desecration", "Antiochus IV · Temple desecrated", 31.778, 35.235, "#ef4444", "Antiochus IV Epiphanes & the Desecration of the Temple", "167 BC", "Jerusalem Temple, Judea",
      "Daniel 11:31; 8:11–12", "“And arms shall stand on his part, and they shall pollute the sanctuary of strength, and shall take away the daily sacrifice, and they shall place the abomination that maketh desolate.” (Dan 11:31)",
      "Daniel foretold the stopping of the daily sacrifice and the abomination of desolation; Jesus later referred to it (Matt 24:15).",
      "Antiochus IV Epiphanes, returning from Egypt under Roman pressure, plundered Jerusalem. In 167 BC his officers stopped the daily sacrifices, outlawed the Torah, circumcision and Sabbath, and set up a pagan altar on the altar of burnt offering on 25 Kislev — the “abomination of desolation” of 1 Maccabees 1:54.",
      "Bruce Gore, Ep. 26; 1 Maccabees 1; 2 Maccabees 5–6; Josephus, Antiquities 12.5", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("modiin-mattathias", "Modi'in · Mattathias & Judas", 31.898, 35.010, "#22c55e", "Mattathias at Modi'in & Judas Maccabeus", "167–164 BC", "Modi'in (Modein), Judean foothills, Israel",
      "Daniel 11:32", "“And such as do wickedly against the covenant shall he corrupt by flatteries: but the people that do know their God shall be strong, and do exploits.” (Dan 11:32)",
      "The faithful who resisted are often linked with the priestly family that began the revolt.",
      "At Modi'in the priest Mattathias refused to offer a pagan sacrifice, killed a Jew who stepped forward and the king's officer, and fled to the hills with his sons. After his death his son Judas, called Maccabeus (“the hammer”), led guerrilla victories at Beth-horon, Emmaus and Beth-zur (166–165 BC) and retook Jerusalem.",
      "Bruce Gore, Ep. 26; 1 Maccabees 2–4; Josephus, Antiquities 12.6"),
    P("hanukkah", "Rededication · Hanukkah", 31.778, 35.235, "#facc15", "Rededication of the Temple — Hanukkah", "164 BC", "Jerusalem Temple, Judea",
      "John 10:22; Daniel 8:14", "“And it was at Jerusalem the feast of the dedication, and it was winter.” (John 10:22) · “Unto two thousand and three hundred days; then shall the sanctuary be cleansed.” (Dan 8:14)",
      "Jesus taught in the Temple at the Feast of Dedication, which remembered the cleansing of the Temple.",
      "On 25 Kislev 164 BC, three years to the day after its desecration, Judas and his brothers cleansed the Temple, built a new altar and rededicated it with an eight-day feast. The yearly celebration became Hanukkah, the Feast of Dedication.",
      "Bruce Gore, Ep. 26; 1 Maccabees 4:36–59; 2 Maccabees 10:1–8", { labelOffset: [12, 22], labelH: "LEFT", labelV: "TOP" }),
    P("hasmonean-independence", "Hasmonean independence", 31.778, 35.235, "#f59e0b", "Hasmonean Independence & Expansion", "142–63 BC", "Jerusalem and the Hasmonean kingdom, Judea",
      "Daniel 11:34", "“Now when they shall fall, they shall be holpen with a little help: but many shall cleave to them with flatteries.” (Dan 11:34)",
      "The “little help” has been linked to the limited, and later compromised, success of the Hasmonean house.",
      "In 142 BC Simon took the Akra in Jerusalem and won freedom from Seleucid tribute; the people named him leader and high priest. His son John Hyrcanus and grandson Alexander Jannaeus expanded the kingdom, took the titles of high priest and king, and ruled until family strife invited Rome in.",
      "Bruce Gore, Ep. 27; 1 Maccabees 13–14; Josephus, Antiquities 13", { labelOffset: [-12, 22], labelH: "RIGHT", labelV: "TOP" }),
    P("qumran-scrolls", "Qumran · Dead Sea Scrolls", 31.741, 35.459, "#a78bfa", "Qumran & the Dead Sea Scrolls — the Great Isaiah Scroll", "c. 150 BC – AD 68", "Qumran, northwest shore of the Dead Sea",
      "Isaiah 40:3; John 1:23", "“The voice of him that crieth in the wilderness, Prepare ye the way of the LORD, make straight in the desert a highway for our God.” (Isa 40:3)",
      "The Qumran community applied Isaiah 40:3 to its own life in the wilderness, as John the Baptist did.",
      "From about the mid-second century BC a Jewish community, widely identified as Essenes, lived at Qumran and copied and stored scrolls in nearby caves. Bedouin found the first scrolls in 1947, including the Great Isaiah Scroll (1QIsa-a), a nearly complete copy of Isaiah about a thousand years older than the medieval Masoretic manuscripts, showing how carefully the text was handed down. The settlement was destroyed by the Romans in AD 68.",
      "Bruce Gore, Ep. 27; Dead Sea Scrolls; Pliny the Elder, Natural History 5.15"),
    P("pompey-jerusalem", "Pompey captures Jerusalem", 31.778, 35.235, "#e11d48", "Pompey Captures Jerusalem & Ends Hasmonean Independence", "63 BC", "Jerusalem, Judea",
      "Daniel 2:40; 11:36", "“And the fourth kingdom shall be strong as iron: forasmuch as iron breaketh in pieces and subdueth all things.” (Dan 2:40)",
      "Rome, often identified as Daniel's fourth kingdom, now took control of Judea.",
      "Hyrcanus II and Aristobulus II, sons of Alexander Jannaeus, fought over the throne and both appealed to Rome. Pompey, fresh from defeating Mithridates and ending the Seleucid kingdom, took Jerusalem in 63 BC after a three-month siege, entered the Holy of Holies, made Judea tributary to Rome and reduced its territory. Hasmonean independence was over.",
      "Bruce Gore, Ep. 27; Josephus, Antiquities 14.4; Jewish War 1.7", { labelOffset: [0, 40], labelV: "TOP" }),
    P("antioch-seleucid", "Antioch · Seleucid capital", 36.202, 36.161, "#3b82f6", "Antioch on the Orontes — Seleucid Capital & King of the North", "300–64 BC", "Antioch (Antakya), on the Orontes, southern Turkey",
      "Daniel 11:7, 21", "“But out of a branch of her roots shall one stand up in his estate… and shall deal against the king of the north.” (Dan 11:7) · “And in his estate shall stand up a vile person, to whom they shall not give the honour of the kingdom.” (Dan 11:21)",
      "The “king of the north” in Daniel 11 is the Seleucid ruler, whose capital was Antioch.",
      "Seleucus I founded Antioch about 300 BC and made it the western capital of the Seleucid Empire. From here Antiochus III and Antiochus IV ruled Syria and, after 198 BC, Judea. The Seleucid kingdom declined into civil wars until Pompey made Syria a Roman province in 64 BC.",
      "Bruce Gore, Ep. 25–27; Polybius; 1 Maccabees 1")
  ];
  PINS[KH] = [
    P("rome-augustus", "Rome · Augustus & Pax Romana", 41.893, 12.483, "#e11d48", "Rome — Julius Caesar, Augustus & the Pax Romana", "44–27 BC", "Rome, Italy",
      "Galatians 4:4; Luke 2:1", "“But when the fulness of the time was come, God sent forth his Son, made of a woman, made under the law.” (Gal 4:4)",
      "Paul saw the coming of Christ as God's appointed time; the Roman peace, common Greek language and roads prepared the way for the gospel.",
      "Julius Caesar was assassinated in 44 BC. His adopted son Octavian defeated Antony and Cleopatra at Actium (31 BC) and in 27 BC received the title Augustus. His reign began the Pax Romana, two centuries of relative peace across the Mediterranean under one empire.",
      "Bruce Gore, Ep. 28; Suetonius, Augustus; Cassius Dio"),
    P("census-augustus", "Census of Augustus · Bethlehem", 31.705, 35.202, "#e11d48", "Census of Caesar Augustus & Quirinius, Governor of Syria", "c. 6–4 BC", "Bethlehem, Judea",
      "Luke 2:1–3", "“And it came to pass in those days, that there went out a decree from Caesar Augustus, that all the world should be taxed… And all went to be taxed, every one into his own city.” (Luke 2:1, 3)",
      "Luke ties the birth of Jesus in Bethlehem to a census ordered by Augustus.",
      "Augustus held empire-wide registrations, and Josephus records a census of Judea under Quirinius, legate of Syria, in AD 6, after Archelaus was deposed. Luke 2:2 is much discussed: some read it as a census “before” Quirinius governed, others propose an earlier enrollment late in Herod's reign. Roman census documents from Egypt show periodic registrations and people returning to their homes.",
      "Bruce Gore, Ep. 29; Josephus, Antiquities 17–18; Egyptian census papyri"),
    P("herod-temple", "Herod's Temple", 31.778, 35.235, "#e11d48", "Herod's Reconstruction of the Second Temple", "20 BC – AD 64", "Temple Mount, Jerusalem",
      "John 2:20; Mark 13:1", "“Then said the Jews, Forty and six years was this temple in building, and wilt thou rear it up in three days?” (John 2:20)",
      "The Temple Jesus knew was Herod's vast rebuilding of the Second Temple.",
      "Herod began rebuilding the Temple about 20–19 BC, doubling the Temple Mount platform with massive retaining walls; the Western Wall is part of it. The sanctuary was finished in about a year and a half, but work on the courts continued until about AD 64, shortly before the Romans destroyed it in AD 70.",
      "Bruce Gore, Ep. 29; Josephus, Antiquities 15.11; Jewish War 5.5", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("caesarea-maritima", "Caesarea Maritima", 32.500, 34.892, "#e11d48", "Caesarea Maritima — Herod's Harbor & Roman Capital", "22–10 BC", "Caesarea Maritima, Mediterranean coast of Israel",
      "Acts 10:1; 23:23–24", "“There was a certain man in Caesarea called Cornelius, a centurion of the band called the Italian band.” (Acts 10:1)",
      "Caesarea was the seat of the Roman governors, where Peter preached to Cornelius and Paul was held and tried.",
      "Herod built Caesarea on the site of Strato's Tower between about 22 and 10 BC, with a deep-sea harbor (Sebastos) made of hydraulic concrete, a temple to Roma and Augustus, a theater and a palace. It became the capital of Roman Judea and the base of the prefects and procurators.",
      "Bruce Gore, Ep. 29; Josephus, Antiquities 15.9; Jewish War 1.21", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("masada", "Masada · Herod's fortress", 31.316, 35.354, "#e11d48", "Masada — Herod's Desert Fortress", "37–31 BC", "Masada, western shore of the Dead Sea",
      "Matthew 2:16", "“Then Herod, when he saw that he was mocked of the wise men, was exceeding wroth…” (Matt 2:16)",
      "Herod's fear for his throne, seen in Matthew 2, also drove his fortress building.",
      "Herod fortified the rock of Masada early in his reign, around 37–31 BC, as a refuge against Cleopatra and his Hasmonean rivals. He built casemate walls, storehouses, cisterns, a bathhouse and the three-tiered northern palace. In the First Jewish Revolt Masada became the last rebel stronghold, falling in AD 73 or 74.",
      "Bruce Gore, Ep. 29; Josephus, Jewish War 7.8"),
    P("herodium", "Herodium · palace & tomb", 31.666, 35.241, "#e11d48", "Herodium — Herod's Palace-Fortress & Tomb", "23–15 BC", "Herodium, southeast of Bethlehem",
      "Matthew 2:19", "“But when Herod was dead, behold, an angel of the Lord appeareth in a dream to Joseph in Egypt.” (Matt 2:19)",
      "Matthew records the death of Herod, after which Joseph brought the child back from Egypt.",
      "Herod built Herodium, a cone-shaped palace-fortress named after himself, about 23–15 BC. Josephus says Herod died in 4 BC and was buried there with great pomp. In 2007 archaeologist Ehud Netzer announced the discovery of Herod's tomb on the slope of Herodium.",
      "Bruce Gore, Ep. 29–30; Josephus, Antiquities 17.8; Jewish War 1.33", { labelOffset: [12, 0], labelH: "LEFT" }),
    P("sepphoris-tiberias", "Sepphoris & Tiberias · Antipas", 32.753, 35.279, "#e11d48", "Sepphoris & Tiberias — Galilee under Herod Antipas", "4 BC – AD 39", "Sepphoris, near Nazareth, and Tiberias on the Sea of Galilee",
      "Luke 3:1; Mark 6:14", "“Now in the fifteenth year of the reign of Tiberius Caesar… Herod being tetrarch of Galilee…” (Luke 3:1) · “And king Herod heard of him…” (Mark 6:14)",
      "Herod Antipas, tetrarch of Galilee, is the Herod of Jesus' ministry and of John the Baptist's death.",
      "After Herod the Great died in 4 BC, his son Antipas ruled Galilee and Perea until AD 39. He rebuilt Sepphoris, about 6 km from Nazareth, and founded Tiberias on the lake about AD 20, naming it for the emperor Tiberius. Jesus grew up near Sepphoris, and some have suggested he worked there as a craftsman.",
      "Bruce Gore, Ep. 30; Josephus, Antiquities 18.2"),
    P("machaerus-john", "Machaerus · John the Baptist", 31.567, 35.624, "#e11d48", "Machaerus — Imprisonment & Execution of John the Baptist", "c. AD 29", "Machaerus, east of the Dead Sea, Jordan",
      "Mark 6:17–27", "“For Herod himself had sent forth and laid hold upon John, and bound him in prison for Herodias' sake… And immediately the king sent an executioner, and commanded his head to be brought.” (Mark 6:17, 27)",
      "Mark describes John's imprisonment and beheading at Herod's banquet.",
      "Josephus says Herod Antipas imprisoned John at Machaerus, his fortress east of the Dead Sea, and put him to death there, fearing John's influence over the people. Josephus presents the execution as political, while the Gospels give Herodias and her daughter as the cause; the accounts complement each other.",
      "Bruce Gore, Ep. 30; Josephus, Antiquities 18.5.2"),
    P("pilate-stone", "Pontius Pilate Stone", 32.500, 34.892, "#f97316", "Pontius Pilate Stone at Caesarea", "AD 26–36", "Roman theater, Caesarea Maritima",
      "Luke 3:1; Matthew 27:2", "“Pontius Pilate being governor of Judaea…” (Luke 3:1) · “And when they had bound him, they led him away, and delivered him to Pontius Pilate the governor.” (Matt 27:2)",
      "The Gospels name Pontius Pilate as the Roman governor who sentenced Jesus.",
      "In 1961 Italian archaeologists excavating the theater at Caesarea found a limestone block inscribed “[Po]ntius Pilatus, [Praef]ectus Iuda[ea]e” — Pontius Pilate, Prefect of Judea — part of a dedication to Tiberius. It is the only archaeological inscription naming Pilate, confirming his name, title and office in AD 26–36.",
      "Bruce Gore, Ep. 30; Pilate Stone; Tacitus, Annals 15.44", { labelOffset: [12, 20], labelH: "LEFT", labelV: "TOP" }),
    P("caiaphas-ossuary", "Caiaphas family ossuary", 31.778, 35.235, "#f97316", "Caiaphas Family Ossuary in Jerusalem", "AD 18–36", "Peace Forest, south of Jerusalem, where the ossuary was found in 1990",
      "John 18:13–14; Matthew 26:57", "“Now Caiaphas was he, which gave counsel to the Jews, that it was expedient that one man should die for the people.” (John 18:14)",
      "Caiaphas was the high priest who presided over the hearing of Jesus.",
      "Joseph Caiaphas was high priest from AD 18 to 36. In 1990 workers found an ornate ossuary in a Jerusalem tomb inscribed “Yehosef bar Qafa” (Joseph son of Caiaphas), holding the bones of a man about sixty years old. Most scholars accept it as the ossuary of the high priest Caiaphas.",
      "Bruce Gore, Ep. 30; Josephus, Antiquities 18.2.2", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("capernaum-centurion", "Capernaum · Roman centurion", 32.881, 35.575, "#e11d48", "Capernaum — the Roman Centurion & the Synagogue", "c. AD 27–30", "Capernaum, northwest shore of the Sea of Galilee",
      "Luke 7:2–5", "“And a certain centurion's servant, who was dear unto him, was sick, and ready to die… for he loveth our nation, and he hath built us a synagogue.” (Luke 7:2, 5)",
      "A Roman centurion at Capernaum showed faith that Jesus praised above any in Israel.",
      "Capernaum was Jesus' base in Galilee. A centurion there, probably an officer in Herod Antipas's forces, had built the town's synagogue. The white limestone synagogue visible today dates to the 4th–5th century AD and stands on the basalt foundations of an earlier synagogue, likely the one of Jesus' day.",
      "Bruce Gore, Ep. 30; Capernaum excavations"),
    P("antonia-praetorium", "Antonia Fortress & Praetorium", 31.778, 35.235, "#e11d48", "Antonia Fortress & the Praetorium in Jerusalem", "AD 30–33", "Northwest corner of the Temple Mount, Jerusalem",
      "John 19:13; Acts 21:34", "“When Pilate therefore heard that saying, he brought Jesus forth, and sat down in the judgment seat in a place that is called the Pavement, but in the Hebrew, Gabbatha.” (John 19:13)",
      "Jesus was tried before Pilate at the Praetorium; Paul was later rescued by Roman soldiers from the fortress stairs (Acts 21:35).",
      "Herod rebuilt the Baris fortress north of the Temple and named it Antonia after Mark Antony. Roman troops were stationed there to watch the Temple courts. Where Pilate held his judgment seat is debated: many point to Herod's palace on the western hill, others to the Antonia. The large paving stones of the Lithostrotos beneath the Sisters of Zion Convent are often shown to pilgrims, though they likely date later.",
      "Bruce Gore, Ep. 30–31; Josephus, Jewish War 5.5.8", { labelOffset: [-12, 22], labelH: "RIGHT", labelV: "TOP" }),
    P("roman-roads-sealanes", "Roman roads & sea lanes", 32.585, 35.184, "#f472b6", "Roman Road Network & Sea Lanes Across the Mediterranean", "1st century BC – AD 1st century", "Megiddo on the Via Maris, Jezreel Valley, Israel",
      "Acts 27–28; Romans 15:19", "“So that from Jerusalem, and round about unto Illyricum, I have fully preached the gospel of Christ.” (Rom 15:19)",
      "The apostles traveled the empire's roads and sea routes to carry the gospel.",
      "Rome built a network of paved roads linking its provinces, with milestones naming the emperor, and kept the Mediterranean safe for shipping after clearing the pirates in 67 BC. In Palestine the Via Maris along the coast and the King's Highway east of the Jordan were the main arteries. These roads and sea lanes let the gospel spread quickly in the first century.",
      "Bruce Gore, Ep. 28, 31; Roman milestones; Strabo")
  ];
  PINS[KR] = [
    P("antioch-christians", "Antioch · first called Christians", 36.202, 36.161, "#8b5cf6", "Antioch of Syria — First Called “Christians”", "c. AD 42", "Antioch on the Orontes (Antakya), southern Turkey",
      "Acts 11:26", "“And the disciples were called Christians first in Antioch.” (Acts 11:26)",
      "At Antioch believers in Jesus were first given the name Christians.",
      "Antioch, the third-largest city of the empire, became the first great center of Gentile Christianity. Believers scattered after Stephen's death preached there to Greeks, Barnabas brought Saul from Tarsus, and from Antioch the church sent them on the first missionary journey (c. AD 46–48).",
      "Bruce Gore, Ep. 32; Acts 11, 13"),
    P("caligula-statue", "Caligula's statue crisis", 31.778, 35.235, "#8b5cf6", "Caligula's Statue Crisis in Judea", "AD 40", "Jerusalem Temple, Judea",
      "2 Thessalonians 2:4; Matthew 24:15", "“Who opposeth and exalteth himself above all that is called God, or that is worshipped; so that he as God sitteth in the temple of God, shewing himself that he is God.” (2 Thess 2:4)",
      "Paul's warning about a man of lawlessness seating himself in God's temple recalls earlier threats to the Temple.",
      "In AD 40 the emperor Caligula ordered his statue set up in the Jerusalem Temple. The legate of Syria, Petronius, delayed, and Jewish crowds pleaded with him at Ptolemais and Tiberias. King Agrippa I appealed to Caligula, and the emperor's assassination in January AD 41 ended the crisis.",
      "Bruce Gore, Ep. 32; Josephus, Antiquities 18.8; Philo, Embassy to Gaius", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("claudius-expulsion", "Claudius expels Jews · Rome", 41.893, 12.483, "#8b5cf6", "Claudius Expels the Jews from Rome — Aquila & Priscilla", "AD 49", "Rome, Italy",
      "Acts 18:2", "“And found a certain Jew named Aquila… with his wife Priscilla; (because that Claudius had commanded all Jews to depart from Rome:) and came unto them.” (Acts 18:2)",
      "Paul met Aquila and Priscilla in Corinth after they were expelled from Rome.",
      "Suetonius writes that Claudius expelled the Jews from Rome because they were constantly rioting “at the instigation of Chrestus,” widely understood as disputes over Christ. The expulsion is usually dated to AD 49. Orosius, citing Josephus, also places it in Claudius's ninth year.",
      "Bruce Gore, Ep. 33; Suetonius, Claudius 25.4; Cassius Dio 60.6", { labelOffset: [-12, -18], labelH: "RIGHT" }),
    P("gallio-delphi", "Gallio Inscription · Delphi", 38.482, 22.501, "#8b5cf6", "Gallio Inscription at Delphi — Anchoring Paul's Chronology", "AD 51–52", "Delphi, Greece; Gallio judged Paul at Corinth",
      "Acts 18:12", "“And when Gallio was the deputy of Achaia, the Jews made insurrection with one accord against Paul, and brought him to the judgment seat.” (Acts 18:12)",
      "Luke dates Paul's eighteen months in Corinth by the proconsul Gallio.",
      "Fragments of a letter from the emperor Claudius found at Delphi name “Lucius Junius Gallio, my friend, and proconsul of Achaia.” The letter is dated by Claudius's titles to AD 51–52, which places Paul's time in Corinth around AD 50–52 and anchors the chronology of his journeys.",
      "Bruce Gore, Ep. 33; Gallio Inscription; Seneca"),
    P("erastus-corinth", "Erastus Inscription · Corinth", 37.906, 22.879, "#8b5cf6", "Erastus Inscription at Corinth", "c. AD 50–57", "Theater district pavement, Corinth, Greece",
      "Romans 16:23", "“Erastus the chamberlain of the city saluteth you, and Quartus a brother.” (Rom 16:23)",
      "Paul sends greetings from Erastus, the city treasurer or manager, writing from Corinth.",
      "A Latin pavement inscription near the theater at Corinth reads that Erastus laid the pavement at his own expense in return for his aedileship. Many scholars identify this Erastus with the city official named in Romans 16:23, showing that some early believers held civic office; others urge caution because the name was not rare.",
      "Bruce Gore, Ep. 33; Erastus Inscription; 2 Timothy 4:20"),
    P("ephesus-artemis", "Ephesus · Artemis & riot", 37.941, 27.342, "#8b5cf6", "Ephesus — Temple of Artemis & the Silversmith Riot", "AD 54–56", "Ephesus, western Asia Minor, Turkey",
      "Acts 19:27–28", "“Great is Diana of the Ephesians.” (Acts 19:28) · “So that not only this our craft is in danger to be set at nought; but also that the temple of the great goddess Diana should be despised.” (Acts 19:27)",
      "The silversmith Demetrius stirred a riot in the theater because Paul's preaching hurt the trade in silver shrines of Artemis.",
      "Paul taught in Ephesus for about two to three years, and “all they which dwelt in Asia heard the word” (Acts 19:10). The Temple of Artemis, one of the Seven Wonders, drew pilgrims from across the Mediterranean. The great theater, seating about 24,000, is where the crowd shouted for two hours, until the town clerk calmed them.",
      "Bruce Gore, Ep. 34; Acts 19"),
    P("caesarea-paul-trial", "Caesarea · Paul before the governors", 32.500, 34.892, "#8b5cf6", "Caesarea — Paul Before Governors Felix, Festus & Agrippa II", "AD 57–60", "Herod's praetorium, Caesarea Maritima",
      "Acts 24:27; 25:11", "“But after two years Porcius Festus came into Felix' room: and Felix, willing to shew the Jews a pleasure, left Paul bound.” (Acts 24:27) · “I appeal unto Caesar.” (Acts 25:11)",
      "Paul was held two years at Caesarea, then appealed to Caesar as a Roman citizen.",
      "After his arrest in Jerusalem (c. AD 57), Paul was taken to Caesarea and heard by Felix, who hoped for a bribe. Festus succeeded Felix (about AD 59–60) and heard Paul with Herod Agrippa II and Bernice. Paul's appeal to Caesar sent him to Rome.",
      "Bruce Gore, Ep. 34; Acts 23–26; Josephus, Antiquities 20"),
    P("malta-shipwreck", "Malta · Paul's shipwreck", 35.948, 14.402, "#8b5cf6", "Malta — Paul's Shipwreck on the Way to Rome", "AD 60", "St Paul's Bay, Malta",
      "Acts 27:41; 28:1", "“And falling into a place where two seas met, they ran the ship aground… Howbeit we must be cast upon a certain island.” (Acts 27:41; 27:26) · “Then they knew that the island was called Melita.” (Acts 28:1)",
      "Luke's eyewitness account describes the storm, the shipwreck and the welcome on Malta.",
      "The grain ship carrying Paul from Caesarea was driven by a northeaster for fourteen days and ran aground on Malta. All 276 people reached land safely. Paul stayed three months, healed the father of Publius, “the chief man of the island,” and then sailed on to Italy. Tradition places the landing at St Paul's Bay.",
      "Bruce Gore, Ep. 35; Acts 27–28"),
    P("puteoli-landing", "Puteoli · Paul lands in Italy", 40.823, 14.122, "#8b5cf6", "Puteoli — Paul Lands in Italy & Meets the Brethren", "AD 60–61", "Puteoli (Pozzuoli), Bay of Naples, Italy",
      "Acts 28:13–14", "“And we came the next day to Puteoli: where we found brethren, and were desired to tarry with them seven days: and so we went toward Rome.” (Acts 28:13–14)",
      "Paul landed at Puteoli and found believers already there before he reached Rome.",
      "Puteoli was the main port for Rome's grain ships from Alexandria before Ostia was enlarged. Paul landed there in early AD 61 and walked north along the Via Appia, where brothers from Rome met him at the Forum of Appius and the Three Taverns.",
      "Bruce Gore, Ep. 35; Acts 28; Strabo 5.4"),
    P("rome-house-arrest", "Rome · Paul's house arrest", 41.893, 12.483, "#8b5cf6", "Rome — Paul Under House Arrest, Writing the Prison Epistles", "AD 60–62", "Rome, Italy",
      "Acts 28:30–31", "“And Paul dwelt two whole years in his own hired house, and received all that came in unto him, preaching the kingdom of God… with all confidence, no man forbidding him.” (Acts 28:30–31)",
      "Acts ends with Paul preaching freely in Rome under guard.",
      "Paul reached Rome about AD 60–61 and lived under house arrest for two years, chained to a soldier. During this imprisonment, or earlier at Caesarea or Ephesus according to some, he wrote Ephesians, Philippians, Colossians and Philemon. Many hold that he was released, traveled again, and was later imprisoned a second time.",
      "Bruce Gore, Ep. 35; Acts 28; Philippians 1:13", { labelOffset: [12, -18], labelH: "LEFT" }),
    P("rome-great-fire", "Great Fire & Nero's persecution", 41.893, 12.483, "#ef4444", "Great Fire of Rome & Nero's Persecution of Christians", "AD 64", "Rome, Italy",
      "1 Peter 4:12, 16", "“Beloved, think it not strange concerning the fiery trial which is to try you… Yet if any man suffer as a Christian, let him not be ashamed.” (1 Pet 4:12, 16)",
      "Peter wrote to believers facing fiery trials, and Revelation pictures Rome's hostility to the saints.",
      "In July AD 64 a fire burned for six days and destroyed much of Rome. To deflect rumors that he had started it, Nero blamed the Christians and inflicted cruel deaths: some were torn by dogs, crucified, or burned as torches at night in his gardens, while he watched dressed as a charioteer. This was the first imperial persecution of Christians.",
      "Bruce Gore, Ep. 36; Tacitus, Annals 15.44; Suetonius, Nero 16", { labelOffset: [-12, 22], labelH: "RIGHT", labelV: "TOP" }),
    P("mamertine-martyrdom", "Mamertine · Paul & Peter martyred", 41.893, 12.485, "#8b5cf6", "Mamertine Prison & the Martyrdom of Paul and Peter in Rome", "c. AD 64–67", "Mamertine Prison by the Forum, Rome",
      "2 Timothy 4:6–8", "“For I am now ready to be offered, and the time of my departure is at hand. I have fought a good fight, I have finished my course, I have kept the faith.” (2 Tim 4:6–7)",
      "Paul wrote 2 Timothy expecting his death; church tradition holds that he and Peter were martyred in Rome under Nero.",
      "Early Christian writers, including Clement of Rome (c. AD 96), place the deaths of Peter and Paul in Rome. Tradition says Paul, a Roman citizen, was beheaded on the Ostian Way, and Peter was crucified, at his own request upside down, on the Vatican hill. The Mamertine Prison by the Forum is traditionally linked with their final imprisonment. The dates fall between AD 64 and 67.",
      "Bruce Gore, Ep. 36; 1 Clement 5; Eusebius, Church History 2.25", { labelOffset: [12, 22], labelH: "LEFT", labelV: "TOP" }),
    P("nero-four-emperors", "Nero's death · Four Emperors", 41.893, 12.483, "#8b5cf6", "Death of Nero & the Year of the Four Emperors", "AD 68–69", "Rome, Italy",
      "Luke 21:20; Revelation 17:10", "“And when ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh.” (Luke 21:20)",
      "The turmoil after Nero's death delayed, but did not stop, the Roman siege that ended in the fall of Jerusalem in AD 70.",
      "Nero killed himself in June AD 68. In AD 69 Galba, Otho and Vitellius each held power briefly, while Vespasian, commanding the war in Judea, was proclaimed emperor by his legions. Vespasian left the siege to his son Titus, who took Jerusalem and destroyed the Temple in AD 70.",
      "Bruce Gore, Ep. 36; Suetonius; Tacitus, Histories; Josephus, Jewish War 4", { labelOffset: [0, 42], labelV: "TOP" })
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bgr-compare">');
    out.push('<div class="bgr-box bgr-scripture"><div class="bgr-box-title">&#128220; What Scripture Said</div><div class="bgr-ref">' + esc(p.sRef) + '</div><div class="bgr-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bgr-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="bgr-box bgr-history"><div class="bgr-box-title">&#127963; What Happened (Historical Fulfillment / Context)</div><div class="bgr-hdate">' + esc(p.date) + '</div><div class="bgr-htext">' + esc(p.hText) + '</div><div class="bgr-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bgr-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "bgr-swatch" : "bgr-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bgr-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bgr-card" data-bgr-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="bgr-top"><span class="bgr-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="bgr-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="bgr-top"><span class="bgr-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="bgr-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="bgr-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bgr:" + (p.id)) : "");
    if (p.id === "census-augustus" && root.GsaRev12BirthSkyHtml) out.push(root.GsaRev12BirthSkyHtml());
    if (!p.type) {
      out.push('<div class="bgr-nav">' + list.map(function (q) {
        return '<button type="button" class="bgr-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bgr-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="bgr-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bgr-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bgr-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bgr-pin-minimized");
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
    var ours = !!body.querySelector(".bgr-card") && !card.hidden;
    var btn = card.querySelector(".bgr-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bgr-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bgr-pin-open", "bgr-pin-minimized");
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
    var c = body.querySelector(".bgr-card");
    if (c && (!k || c.getAttribute("data-bgr-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bgr-pin-open", "bgr-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bgrId: p.id, bgrLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), bgrShape: s.id, bgrLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("bgr-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bgr-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bgr-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bgr: false };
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
      return { bgr: true, count: PINS[key].length };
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
      var key = item.bgrLayer || item.xlKey;
      var p = item.bgrShape ? pinIndex[key + "|shape:" + item.bgrShape] : pinIndex[key + "|" + item.bgrId];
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

  root.GsaBibleGreeceRomeContext = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
