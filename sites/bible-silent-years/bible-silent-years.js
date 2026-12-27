/* globalbiblehistory.app only — 400 Silent Years / Intertestamental Period (GS-300):
 *   400 Silent Years / Intertestamental Period (c. 430–5 BC) -> 586–5 BC · Return, Empires & Maccabees (bible-era-5)
 * 16 dated pins from Malachi (c. 430 BC) to the Pax Romana just before the Birth of Jesus (Sept 11, 3 BC),
 * with campaign / influence routes: Alexander's conquest, the Diadochi, Seleucid advance, Maccabean revolt,
 * Pompey's march and the Roman roads of the Pax Romana.
 * Each card: date badge, Daniel / New Testament Scripture connections, historical summary.
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-silent-years";
  var KV = "bsy-silent-years";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "400 Silent Years / Intertestamental Period (c. 430–5 BC)", group: "bible-era-5", sub: "Return, Empires & Maccabees", color: "#c084fc",
    episodes: "The 400 years between the Old and New Testaments, from Malachi (c. 430 BC) to the Birth of Jesus (Sept 11, 3 BC)",
    desc: "16 dated pins bridging Malachi (c. 430 BC) and Matthew: the Samaritan temple on Mount Gerizim, Alexander the Great and the spread of Greek, the four kingdoms of Daniel 8 & 11, the Septuagint in Alexandria, the rise of the synagogue, Panium, Antiochus IV and the Abomination of Desolation, the Maccabean revolt and the first Hanukkah, the Hasmoneans and the Pharisees, Sadducees and Essenes, Qumran and the Dead Sea Scrolls, Pompey and Rome, Herod the Great, and the Pax Romana and the “fullness of time” (Gal 4:4). Route lines trace the major campaigns and influences.",
    fly: [27.0, 35.5, 7200000]
  };
  var CREDIT = "Sources: Scripture (KJV); 1 & 2 Maccabees; Josephus, Antiquities and Wars of the Jews; the Letter of Aristeas; Polybius; Dead Sea Scrolls (Qumran). Dates are approximate and follow the standard chronology.";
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

  // id, short, lat, lon, color, name, date, place, scripture refs, scripture quote, NT connection note, history, legacy
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, ntNote, hText, legacy, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, ntNote: ntNote, hText: hText, legacy: legacy };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var GOLD = "#f2c14e";
  var BLUE = "#60a5fa";
  var PURPLE = "#c084fc";
  var ORANGE = "#fb923c";
  var RED = "#f87171";
  var TEAL = "#2dd4bf";
  var PINS = {};
  PINS[KV] = [
    P("malachi", "Jerusalem — Malachi & Close of the Old Testament", 31.7900, 35.2200, GOLD,
      "Jerusalem — Malachi and the Close of the Old Testament Canon", "c. 430 BC",
      "Jerusalem, Persian province of Yehud · the Second Temple, rebuilt in 516 BC",
      "Mal 4:5–6; Mal 3:1; Neh 13:6–31",
      "“Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the LORD: And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers.” (Mal 4:5–6)",
      "Jesus identified John the Baptist as the promised Elijah: “this is Elias, which was for to come” (Matt 11:14; see Matt 17:10–13; Luke 1:17). Mark opens his Gospel with Malachi 3:1 (Mark 1:2).",
      "Malachi, the last of the writing prophets, rebuked the priests and people of Persian-ruled Judah for corrupt offerings, divorce and withholding tithes, and promised that the Lord would suddenly come to His temple. After Malachi, Scripture records no new prophetic voice for about four centuries, the period later Jewish writers called the time when prophecy ceased. Judah remained a small province, Yehud, under the Persian Empire. Core message: God still loved His people (“I have loved you, saith the LORD,” Mal 1:2) and called them back to faithful worship, honest marriages and generous giving, promising that “unto you that fear my name shall the Sun of righteousness arise with healing in his wings” (Mal 4:2).",
      "The Old Testament closes with a promise pointing forward to a forerunner and to the coming of the Lord, which the New Testament opens by announcing as fulfilled in John the Baptist and Jesus."),
    P("gerizim", "Mount Gerizim — Samaritan Temple", 32.1994, 35.2728, GOLD,
      "Shechem / Mount Gerizim — The Samaritan Temple and the Jewish–Samaritan Rift", "c. 400–330 BC",
      "Mount Gerizim, beside Shechem (near modern Nablus) · sacred mountain of the Samaritans",
      "Deut 11:29; Deut 27:12; 2 Kgs 17:24–41; Ezra 4:1–5",
      "“Our fathers worshipped in this mountain; and ye say, that in Jerusalem is the place where men ought to worship.” (John 4:20)",
      "The Samaritan woman's question to Jesus at Jacob's well (John 4:19–24); also John 4:9, “the Jews have no dealings with the Samaritans,” and the parable of the Good Samaritan (Luke 10:30–37).",
      "After the Assyrian conquest of Israel (722 BC) and the return from exile, the people of Samaria and the Jews of Jerusalem grew apart. The Samaritans built their own temple on Mount Gerizim, the mountain of blessing, sometime in the Persian or early Greek period. Josephus places its building in the time of Alexander, though archaeology suggests an earlier start around the 5th century BC. The temple was destroyed by the Hasmonean ruler John Hyrcanus about 111 BC, but Gerizim remained the Samaritan holy place.",
      "By New Testament times the rift was deep: Jews and Samaritans disputed where God should be worshipped, and Jesus' ministry deliberately crossed that barrier (John 4; Luke 17:16)."),
    P("alexander", "Tyre — Alexander the Great Conquers Persia", 33.2705, 35.1960, BLUE,
      "Issus, Tyre, Gaza & Jerusalem — Alexander the Great Conquers the Persian Empire", "333–332 BC",
      "Tyre, Phoenician coast · Alexander's seven-month siege of 332 BC, between Issus (333 BC) and Gaza and Jerusalem",
      "Dan 8:5–8; Dan 8:21; Dan 11:3",
      "“And the rough goat is the king of Grecia: and the great horn that is between his eyes is the first king.” (Dan 8:21)",
      "Daniel's vision of the ram (Medo-Persia) struck down by the goat from the west (Greece) was fulfilled when Alexander defeated Darius III. Greek became the common language in which the New Testament was written.",
      "Alexander of Macedon crossed into Asia in 334 BC and crushed Darius III at Issus in 333 BC. In 332 BC he besieged the island city of Tyre for seven months, building a causeway to reach it, then took Gaza after a two-month siege and entered Egypt, founding Alexandria. Josephus records that Alexander then came to Jerusalem, was shown Daniel's prophecy, and spared the city. His conquests spread Koine Greek and Greek culture (Hellenization) from Greece to India.",
      "The Greek language and the network of Greek cities Alexander's conquest created later allowed the Gospel to be preached and the New Testament to be read across the whole Mediterranean world."),
    P("diadochi", "Babylon — Alexander's Empire Divided into Four", 32.5355, 44.4209, BLUE,
      "Babylon & Ipsus — Alexander's Empire Divided among Four Generals", "323–301 BC",
      "Babylon, where Alexander died in 323 BC · the wars of his successors (Diadochi) ended at Ipsus in 301 BC",
      "Dan 8:8; Dan 8:22; Dan 11:4",
      "“Now that being broken, whereas four stood up for it, four kingdoms shall stand up out of the nation, but not in his power.” (Dan 8:22)",
      "Daniel foretold that the great horn would be broken and four kingdoms rise in its place, “not to his posterity” (Dan 11:4). Alexander's son and half-brother were killed, and four generals took the empire.",
      "Alexander died in Babylon in June 323 BC without an adult heir. His generals, the Diadochi, fought for more than forty years. After the decisive battle of Ipsus in 301 BC the empire settled into four kingdoms: Cassander in Macedonia and Greece, Lysimachus in Thrace and Asia Minor, Ptolemy in Egypt, and Seleucus in Syria and the east. Judea first fell to Ptolemy, and for over a century it lay between Ptolemaic Egypt (“the king of the south”) and Seleucid Syria (“the king of the north”) of Daniel 11.",
      "The struggles between the Ptolemies and Seleucids described in Daniel 11:5–20 form the political backdrop of Judea through the 3rd century BC."),
    P("septuagint", "Alexandria — The Septuagint (LXX)", 31.2001, 29.9187, TEAL,
      "Alexandria, Egypt — The Septuagint (LXX), the Hebrew Scriptures in Greek", "c. 285–250 BC",
      "Alexandria, Egypt · capital of Ptolemaic Egypt and home of a large Jewish community and the great Library",
      "Isa 7:14; Ps 22:1; Deut 6:4–5",
      "“Therefore the Lord himself shall give you a sign; Behold, a virgin shall conceive, and bear a son, and shall call his name Immanuel.” (Isa 7:14)",
      "Matthew quotes the Greek “virgin” (parthenos) of the Septuagint in Matt 1:23. Many Old Testament quotations in the New Testament follow the Greek Septuagint rather than the Hebrew text.",
      "Under Ptolemy II Philadelphus (reigned 285–246 BC), Jewish scholars in Alexandria translated the Torah, and later the rest of the Hebrew Scriptures, into Greek. The Letter of Aristeas tells of seventy-two translators, which gave the translation its name, the Septuagint (“seventy,” abbreviated LXX). It became the Bible of Greek-speaking Jews across the Diaspora.",
      "The Septuagint carried the Old Testament to the Greek-speaking world and became the Scriptures most often quoted by Jesus' apostles and the early church."),
    P("synagogue", "Galilee — Rise of the Synagogue", 32.8800, 35.5750, TEAL,
      "Galilee & the Diaspora — The Rise of the Synagogue and the Scribal Tradition", "c. 300–150 BC",
      "Capernaum, Sea of Galilee · later the synagogue where Jesus taught; synagogues spread through Judea and the Diaspora",
      "Neh 8:1–8; Luke 4:16–17; Acts 15:21",
      "“And he came to Nazareth, where he had been brought up: and, as his custom was, he went into the synagogue on the sabbath day, and stood up for to read.” (Luke 4:16)",
      "Jesus taught in synagogues throughout Galilee (Matt 4:23; Mark 1:21), and Paul began his preaching in the synagogues of the Diaspora (Acts 13:14–15; 17:1–2).",
      "After the exile, and especially as Jews spread through Egypt, Syria and beyond, local gatherings for prayer and the reading of the Law became the center of Jewish community life. Scribes copied, preserved and explained the Scriptures, and the weekly Sabbath reading of the Law and the Prophets took shape. The earliest inscriptions naming a “house of prayer” come from Ptolemaic Egypt in the 3rd century BC.",
      "By the time of Jesus every town had its synagogue, and the synagogue became the starting point for both Jesus' ministry and the early church's mission."),
    P("panium", "Banias — Battle of Panium", 33.2486, 35.6944, ORANGE,
      "Banias (Caesarea Philippi) — Battle of Panium: The Seleucids Take Judea", "200–198 BC",
      "Panium, at the springs of the Jordan below Mount Hermon · later Caesarea Philippi",
      "Dan 11:13–16",
      "“So the king of the north shall come, and cast up a mount, and take the most fenced cities: and the arms of the south shall not withstand… but he shall stand in the glorious land.” (Dan 11:15–16)",
      "Daniel 11 foretold the king of the north defeating the king of the south and standing in “the glorious land,” Judea. At Caesarea Philippi Peter later confessed Jesus as the Christ (Matt 16:13–16).",
      "At Panium, near the source of the Jordan, the Seleucid king Antiochus III “the Great” defeated the Ptolemaic general Scopas around 200 BC. By 198 BC Judea had passed from a century of Ptolemaic Egyptian rule to Seleucid Syrian rule. Antiochus III at first confirmed the Jews' rights to live by their ancestral laws, but his defeat by Rome and the tribute that followed set the stage for his son's oppression.",
      "Seleucid rule brought heavier Hellenistic pressure on Judea, leading directly to the crisis under Antiochus IV."),
    P("antiochus", "Jerusalem — Antiochus IV & the Abomination of Desolation", 31.7780, 35.2353, ORANGE,
      "Jerusalem — Antiochus IV Epiphanes and the Abomination of Desolation", "167 BC",
      "Jerusalem · the Second Temple, desecrated on 15 Kislev (December) 167 BC",
      "Dan 11:31; Dan 8:11–13; Dan 9:27; Dan 12:11",
      "“And arms shall stand on his part, and they shall pollute the sanctuary of strength, and shall take away the daily sacrifice, and they shall place the abomination that maketh desolate.” (Dan 11:31)",
      "Jesus pointed forward to “the abomination of desolation, spoken of by Daniel the prophet, stand in the holy place” (Matt 24:15; Mark 13:14), a pattern first seen under Antiochus.",
      "Antiochus IV, who called himself Epiphanes (“God manifest”), plundered Jerusalem and in 167 BC outlawed the Torah, the Sabbath, circumcision and the Jewish festivals on pain of death. On 15 Kislev 167 BC a pagan altar was set up on the altar of burnt offering, and swine were sacrificed. Copies of the Law were burned, and faithful Jews who refused to abandon the covenant were martyred (1 Maccabees 1; 2 Maccabees 6–7).",
      "This desecration became the classic example of the “abomination of desolation,” and its reversal is remembered every year at Hanukkah."),
    P("modiin", "Modi'in — Mattathias & the Maccabean Revolt", 31.9330, 35.0430, ORANGE,
      "Modi'in — Mattathias and the Spark of the Maccabean Revolt", "167 BC",
      "Modi'in, in the hills northwest of Jerusalem · home of the priest Mattathias and his five sons",
      "1 Macc 2:15–28; Dan 11:32–34",
      "“And such as do wickedly against the covenant shall he corrupt by flatteries: but the people that do know their God shall be strong, and do exploits.” (Dan 11:32)",
      "The faithful resistance foretold in Daniel 11:32–34 began at Modi'in. Hebrews 11:34 remembers those who “out of weakness were made strong, waxed valiant in fight.”",
      "When the king's officers came to Modi'in to enforce pagan sacrifice, the aged priest Mattathias refused: “Though all the nations… obey him, yet will I and my sons and my brethren walk in the covenant of our fathers.” He struck down a Jew who came forward to sacrifice and the king's officer, tore down the altar, and fled to the hills with his sons, calling out, “Whoever is zealous for the law, let him follow me” (1 Maccabees 2). His sons John, Simon, Judas, Eleazar and Jonathan led the revolt.",
      "The revolt that began here restored Jewish worship and led to nearly a century of Jewish independence."),
    P("beth-horon", "Beth-Horon & Emmaus — Victories of Judas Maccabeus", 31.8830, 35.1180, ORANGE,
      "Beth-Horon & Emmaus — Judas Maccabeus Defeats the Seleucid Armies", "166–165 BC",
      "Beth-Horon pass, on the road from the coast up to Jerusalem · Emmaus lies to the southwest",
      "1 Macc 3:1–4:25; Dan 11:32",
      "“With the God of heaven it is all one, to deliver with a great multitude, or a small company.” (1 Macc 3:18; compare 2 Chr 20:15)",
      "The Maccabean victories preserved the people and the line through which the Messiah would come.",
      "After Mattathias died, his son Judas, called Maccabeus (“the Hammer”), led the Jewish fighters. At the Beth-Horon pass in 166 BC he ambushed and defeated the army of Apollonius, and then defeated Seron. In 165 BC, when the Seleucid generals Nicanor and Gorgias camped at Emmaus with a large army, Judas divided his small force, attacked the camp at dawn and routed it, and then defeated Lysias at Beth-Zur.",
      "These guerrilla victories opened the road to Jerusalem and made the cleansing of the Temple possible."),
    P("hanukkah", "Jerusalem — Rededication of the Temple, First Hanukkah", 31.7700, 35.2440, GOLD,
      "Jerusalem — Rededication of the Temple, the First Hanukkah", "December 164 BC",
      "Jerusalem · the Second Temple, cleansed and rededicated on 25 Kislev 164 BC",
      "1 Macc 4:36–59; 2 Macc 10:1–8; John 10:22",
      "“And it was at Jerusalem the feast of the dedication, and it was winter. And Jesus walked in the temple in Solomon's porch.” (John 10:22–23)",
      "The Feast of Dedication (Hanukkah) that Jesus attended in John 10 commemorates this rededication.",
      "Three years after the desecration, Judas and his brothers took back Jerusalem, cleansed the sanctuary, tore down the defiled altar and built a new one, and made new holy vessels. On 25 Kislev 164 BC, the same day the altar had been profaned, they offered the first sacrifices and celebrated for eight days. They decreed that the dedication should be kept every year with gladness, and it became known as Hanukkah, the Festival of Lights.",
      "The Temple worship restored at Hanukkah continued until the Romans destroyed the Temple in AD 70."),
    P("hasmonean", "Jerusalem — Hasmonean Kingdom & the Jewish Parties", 31.7620, 35.2300, PURPLE,
      "Jerusalem & Judea — The Hasmonean Kingdom and the Rise of the Pharisees, Sadducees and Essenes", "142–63 BC",
      "Jerusalem · capital of the independent Hasmonean Jewish state",
      "1 Macc 13:41–42; 1 Macc 14:41; Dan 11:34",
      "“In the hundred and seventieth year the yoke of the heathen was taken away from Israel.” (1 Macc 13:41)",
      "The Pharisees, Sadducees and scribes whom Jesus debates throughout the Gospels (Matt 3:7; 16:1–12; 22:23; 23) took shape in this period.",
      "In 142 BC Simon, the last surviving son of Mattathias, won full independence from the Seleucids, and the Jews dated their freedom from that year. His descendants, the Hasmoneans, ruled as high priests and then as kings, expanding Judea to include Idumea, Samaria and Galilee. During these years the main Jewish parties emerged: the Pharisees, who stressed the Law and the traditions of the elders and believed in the resurrection; the Sadducees, the priestly aristocracy tied to the Temple, who denied the resurrection; and the Essenes, who withdrew to live in strict purity.",
      "The Hasmonean kingdom ended with Rome's arrival in 63 BC, but the religious parties it produced fill the pages of the Gospels and Acts (Acts 23:6–8)."),
    P("qumran", "Qumran — Dead Sea Scrolls Community", 31.7414, 35.4593, PURPLE,
      "Qumran — The Dead Sea Scrolls Community", "c. 150 BC – AD 68",
      "Qumran, northwest shore of the Dead Sea · caves holding the oldest known biblical manuscripts",
      "Isa 40:3; John 1:23; Matt 3:3",
      "“The voice of him that crieth in the wilderness, Prepare ye the way of the LORD, make straight in the desert a highway for our God.” (Isa 40:3)",
      "John the Baptist applied Isaiah 40:3 to himself (John 1:23), the same verse the Qumran community used to explain its withdrawal to the wilderness.",
      "Around 150 BC a strict Jewish community, widely identified with the Essenes, settled at Qumran by the Dead Sea. Its members copied and studied the Scriptures and wrote community rules, commentaries and hymns, expecting God's coming judgment. Before the Romans destroyed the settlement in AD 68, they hid their scrolls in nearby caves, where Bedouin shepherds found them beginning in 1947.",
      "The Dead Sea Scrolls include copies of every Old Testament book except Esther, among them the Great Isaiah Scroll, about a thousand years older than the manuscripts known before, confirming how carefully the Hebrew text was preserved."),
    P("pompey", "Jerusalem — Pompey & Rome Enter Judea", 31.7860, 35.2270, RED,
      "Jerusalem — Pompey Captures Jerusalem and Rome Enters Judea", "63 BC",
      "Jerusalem · besieged and taken by the Roman general Pompey",
      "Dan 2:40; Dan 7:7; Dan 11:30",
      "“And the fourth kingdom shall be strong as iron: forasmuch as iron breaketh in pieces and subdueth all things.” (Dan 2:40)",
      "Rome, Daniel's fourth kingdom, now ruled Judea. Jesus was born under Caesar Augustus (Luke 2:1) and crucified under the Roman governor Pontius Pilate (Matt 27:2).",
      "After the death of Queen Salome Alexandra, her sons Hyrcanus II and Aristobulus II fought for the Hasmonean throne, and both appealed to the Roman general Pompey, who was in the east. In 63 BC Pompey besieged Jerusalem for three months, took the Temple mount, and entered the Holy of Holies. Judea lost its independence and became a client state under Rome, with Hyrcanus as high priest.",
      "From 63 BC Roman power shaped every event of the New Testament, from the census of Luke 2 to the crucifixion and the destruction of Jerusalem in AD 70."),
    P("herod", "Jerusalem — Herod the Great Made King", 31.7710, 35.2180, RED,
      "Rome & Jerusalem — Herod the Great Appointed King of Judea", "40–37 BC",
      "Jerusalem · Herod's royal city, where he expanded the Second Temple",
      "John 2:20; Matt 2:1–18; Luke 1:5",
      "“Then said the Jews, Forty and six years was this temple in building, and wilt thou rear it up in three days?” (John 2:20)",
      "“Now when Jesus was born in Bethlehem of Judaea in the days of Herod the king” (Matt 2:1). Herod sought to kill the Christ-child and ordered the massacre of the children of Bethlehem (Matt 2:16).",
      "Herod, son of the Idumean Antipater, was named king of Judea by the Roman Senate in 40 BC and took Jerusalem with Roman help in 37 BC. A loyal client of Rome, he was also a great builder: he rebuilt Samaria as Sebaste, founded Caesarea Maritima with its great harbor, fortified Masada and the Herodium, and beginning about 20–19 BC greatly expanded the Second Temple, with its massive retaining walls. He was also ruthless, killing his wife Mariamne and several of his sons.",
      "Herod's Temple is the Temple of Jesus' ministry, and Herod's death is the anchor for dating the Birth of Jesus."),
    P("pax-romana", "Rome — Pax Romana & the Fullness of Time", 41.8925, 12.4853, RED,
      "Rome & the Mediterranean — The Pax Romana, Roman Roads and the “Fullness of Time”", "27–5 BC",
      "Rome · capital of the empire of Augustus, whose peace, roads and common languages spanned the Mediterranean",
      "Gal 4:4; Luke 2:1; Dan 2:44",
      "“But when the fulness of the time was come, God sent forth his Son, made of a woman, made under the law.” (Gal 4:4)",
      "“And it came to pass in those days, that there went out a decree from Caesar Augustus, that all the world should be taxed.” (Luke 2:1)",
      "After decades of civil war, Octavian defeated Antony and Cleopatra at Actium in 31 BC and in 27 BC became Augustus, the first Roman emperor. His reign brought the Pax Romana, the Roman peace, across the Mediterranean. Rome built a network of roads and secured the sea lanes, while Greek served as the common language of the east and Latin of the west. Augustus ordered the census that brought Joseph and Mary to Bethlehem.",
      "In this prepared world Jesus was born in Bethlehem on September 11, 3 BC, and within a generation the Gospel traveled the Roman roads and sea routes from Jerusalem to Rome.")
  ];

  var SHAPES = {};
  var ROUTES = {};
  ROUTES[KV] = [
    { kind: "alexander", label: "Alexander's Conquest (333–332 BC): Issus → Tyre → Gaza → Jerusalem → Alexandria", path: [
      [36.8400, 36.2000], [35.9000, 35.9500], [34.9000, 35.8500], [33.9000, 35.6000], [33.2705, 35.1960],
      [32.5000, 34.8900], [31.5000, 34.4700], [31.7780, 35.2353]
    ] },
    { kind: "alexander-egypt", label: "Alexander to Egypt (332 BC)", dashed: true, path: [
      [31.5000, 34.4700], [31.2800, 34.2500], [31.0400, 32.5500], [31.2001, 29.9187]
    ] },
    { kind: "diadochi", label: "Wars of the Diadochi (323–301 BC): Babylon → Ipsus", dashed: true, path: [
      [32.5355, 44.4209], [34.5000, 41.0000], [36.2000, 37.1500], [36.9000, 34.9000], [38.3000, 32.5000], [38.5900, 31.0300]
    ] },
    { kind: "seleucid", label: "Seleucid Advance: Antioch → Panium → Jerusalem (200–198 BC)", path: [
      [36.2000, 36.1600], [35.5000, 36.0000], [34.7300, 36.7100], [33.5100, 36.3000], [33.2486, 35.6944],
      [32.7000, 35.5700], [31.7780, 35.2353]
    ] },
    { kind: "maccabee", label: "Maccabean Revolt (167–164 BC): Modi'in → Beth-Horon → Emmaus → Jerusalem", path: [
      [31.9330, 35.0430], [31.8830, 35.1180], [31.8390, 34.9890], [31.8000, 35.1000], [31.7780, 35.2353]
    ] },
    { kind: "pompey", label: "Pompey's March on Jerusalem (63 BC)", path: [
      [33.5100, 36.3000], [32.9000, 35.9000], [32.3000, 35.5500], [31.9500, 35.4000], [31.7780, 35.2353]
    ] },
    { kind: "rome", label: "Roman Roads & Sea Routes of the Pax Romana (27–5 BC)", dashed: true, path: [
      [41.8925, 12.4853], [39.5000, 18.5000], [37.5000, 23.5000], [36.0000, 28.0000], [36.2000, 36.1600],
      [33.2705, 35.1960], [31.7780, 35.2353]
    ] },
    { kind: "rome-egypt", label: "Rome → Alexandria sea route", dashed: true, path: [
      [37.5000, 23.5000], [35.0000, 25.5000], [33.0000, 27.5000], [31.2001, 29.9187]
    ] }
  ];
  var ROUTE_COLORS = { alexander: "#60a5fa", "alexander-egypt": "#60a5fa", diadochi: "#c084fc", seleucid: "#fb923c", maccabee: "#f2c14e", pompey: "#f87171", rome: "#f87171", "rome-egypt": "#f87171" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [
    ["alexander", "Alexander's Conquest (333–332 BC): Issus → Tyre → Gaza → Jerusalem → Egypt"],
    ["diadochi", "Wars of the Diadochi (323–301 BC): Babylon → Ipsus"],
    ["seleucid", "Seleucid Advance (200–198 BC): Antioch → Panium → Jerusalem"],
    ["maccabee", "Maccabean Revolt (167–164 BC): Modi'in → Beth-Horon → Emmaus → Jerusalem"],
    ["pompey", "Pompey's March on Jerusalem (63 BC)"],
    ["rome", "Roman Roads & Sea Routes of the Pax Romana (27–5 BC)"]
  ];

  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="bsy-compare">');
    out.push('<div class="bsy-box bsy-scripture"><div class="bsy-box-title">&#128220; Scripture &amp; Prophecy</div><div class="bsy-ref gsx-card-ref">' + esc(p.sRef) + '</div><div class="bsy-quote">' + esc(p.sQuote) + '</div></div>');
    out.push('<div class="bsy-box bsy-history"><div class="bsy-box-title">&#127963; Historical Summary</div><div class="bsy-hdate">' + esc(p.date) + '</div><div class="bsy-htext">' + esc(p.hText) + '</div></div>');
    if (p.ntNote) out.push('<div class="bsy-box bsy-nt"><div class="bsy-box-title">&#10013;&#65039; Daniel &amp; New Testament Connection</div><div class="bsy-ntext gsx-card-ref">' + esc(p.ntNote) + '</div></div>');
    if (p.legacy) out.push('<div class="bsy-box bsy-legacy"><div class="bsy-box-title">&#128214; Why It Matters for the New Testament</div><div class="bsy-ltext">' + esc(p.legacy) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="bsy-legend">'];
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="bsy-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="bsy-card" data-bsy-layer="' + esc(k) + '">'];
    out.push('<div class="bsy-top"><span class="bsy-step">Pin ' + p.n + ' of ' + list.length + ' · 400 Silent Years</span><span class="bsy-date">' + esc(p.date) + '</span></div>');
    if (p.place) out.push('<div class="bsy-place">' + esc(p.place) + '</div>');
    out.push(compareHtml(p));
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("bsy:" + (p.id)) : "");
    if (p.id === "hanukkah" && root.GsaBibleScenePicHtml) {
      // GS-302: Will's original illustration (copyright-free).
      out.push(root.GsaBibleScenePicHtml({ src: "maccabees-temple-hanukkah.jpg", title: "Rededication of the Temple \u00b7 The First Hanukkah, December 164 BC",
        ref: "1 Maccabees 4:52\u201359; John 10:22",
        caption: "Judas Maccabeus and the priests cleansed the sanctuary and lit the golden menorah again. The Feast of Dedication (Hanukkah) that Jesus attended in John 10:22 commemorates this rededication." }));
    }
    out.push('<div class="bsy-nav">' + list.map(function (q) {
      return '<button type="button" class="bsy-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-bsy-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
    }).join("") + '</div>');
    out.push(legendHtml(k));
    out.push('<span class="bsy-credit">' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return p.name + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bsy-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bsy-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bsy-pin-minimized");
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
    var ours = !!body.querySelector(".bsy-card") && !card.hidden;
    if (ours) keepDockedPanel();
    var btn = card.querySelector(".bsy-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bsy-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bsy-pin-open", "bsy-pin-minimized");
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
    var c = body.querySelector(".bsy-card");
    if (c && (!k || c.getAttribute("data-bsy-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "bsy-pin-open", "bsy-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), bsyId: p.id, bsyLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2.6e5),
        pixelOffset: new Cesium.Cartesian2(0, -18),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) { e._xl = item; e._xlLabel = true; }
    addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 11px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -12), horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(2.6e5, 4.0e7) }
    });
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
        width: r.dashed ? 4 : 6,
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

  function openPin(ref, noFly) {
    var p = pinIndex[ref];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(titleOf(p)) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
      card.classList.remove("bsy-pin-minimized");
      syncChrome();
    }
    var v = viewer();
    if (!noFly && v && root.Cesium) {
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-bsy-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-bsy-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { bsy: false };
      bindClicks();
      observeCard();
      watchDock();
      activeKeys[key] = true;
      clearKey(key);
      (ROUTES[key] || []).forEach(function (r) { drawRoute(key, r); });
      PINS[key].forEach(function (p) { drawPin(key, p); });
      s.count = PINS[key].length;
      flyOverview(key);
      openPin(key + "|" + PINS[key][0].id, true);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { bsy: true, count: PINS[key].length };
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
      var key = item.bsyLayer || item.xlKey;
      var p = pinIndex[key + "|" + item.bsyId];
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

  root.GsaBibleSilentYears = {
    layers: LAYERS, pins: PINS, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
