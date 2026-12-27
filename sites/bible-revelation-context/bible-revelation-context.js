/* globalbiblehistory.app only — Bruce Gore "Apocalypse in Space and Time" / Revelation additions (GS-284):
 *   Revelation & First-Century Context (AD 65–96) -> AD 30 – AD 100 · Early Church & Revelation (bible-era-6)
 * 15 dated pins, 2 dated shaded territories and 3 dated routes, each pairing
 * "Scripture / Theological Context" with "What Happened (Historical Context)", following Bruce Gore's
 * Apocalypse in Space and Time and first-century history. The Patmos pin carries a balanced, dated
 * comparison of the two major evangelical/Reformed datings of Revelation (Nero c. AD 65–66 vs. Domitian c. AD 95–96).
 * Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-revelation-context";
  var KV = "brc-revelation-context";

  var LAYERS = {};
  LAYERS[KV] = {
    key: KV, name: "Revelation & First-Century Context (AD 65–96)", group: "bible-era-6", sub: "Early Church & Revelation", color: "#f97316",
    episodes: "Bruce Gore, Apocalypse in Space and Time (Revelation in its first-century setting)",
    desc: "Dated Roman Province of Asia & Seven Churches mail circuit (c. AD 65–96) and First-Century Roman Mediterranean / Imperial Cult Sphere (AD 64–96), with the dated Patmos → Seven Churches Imperial Post Road loop, the Rome → Judea / Asia Minor imperial decree corridor and the Christian flight to Pella, and 15 dated pins: Patmos — John's exile & the vision of the Apocalypse, with the Nero (c. AD 65–66) vs. Domitian (c. AD 95–96) date comparison; Ephesus; Smyrna; Pergamum; Thyatira; Sardis; Philadelphia; Laodicea; Rome — Great Fire, Nero's persecution & 666/616; Jerusalem — Second Temple standing vs. AD 70; Pella — Christian flight; Masada; Rome — Arch of Titus & Colosseum; Ephesus — Temple of the Sebastoi; and Megiddo (Armageddon). Every pin pairs Scripture / Theological Context with What Happened (Historical Context).",
    fly: [26.5, 37.4, 4200000]
  };
  var CREDIT = "Sources: Bruce Gore, Apocalypse in Space and Time; Revelation, the Gospels, Acts, Judges 5 and 2 Kings 23; Kenneth Gentry; R. C. Sproul; Milton Terry; Irenaeus, Against Heresies 5.30.3; Eusebius, Church History; Victorinus of Pettau; Tacitus, Annals and Histories; Suetonius; Pliny the Younger; Josephus, Jewish War; the Syriac Peshitta superscription; Papyrus 115. Dates are approximate and follow the standard chronology. Zero outbound links.";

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

  // Balanced, dated comparison of the two major evangelical/Reformed datings of Revelation.
  var DATE_COMPARISON = {
    title: "Dating of Revelation — Nero (c. AD 65–66) vs. Domitian (c. AD 95–96)",
    intro: "Faithful evangelical and Reformed interpreters hold both views. Both agree that John wrote from exile on Patmos (Rev 1:9); they differ on when the vision was given.",
    early: {
      head: "Early Date · c. AD 65–66 (Reign of Nero)",
      who: "Bruce Gore's view in Apocalypse in Space and Time; also Kenneth Gentry, R. C. Sproul and Milton Terry.",
      points: [
        ["Temple still standing (Rev 11:1–2)", "John is told to “measure the temple of God, and the altar, and them that worship therein,” while the outer court is “given unto the Gentiles.” Early-date readers take this as the Second Temple in Jerusalem, which the Romans destroyed in AD 70."],
        ["Nero as the sixth king (Rev 17:10)", "“Five are fallen, and one is”: counting Julius Caesar, Augustus, Tiberius, Caligula and Claudius as the five fallen, the one who “is” reigning is Nero (AD 54–68)."],
        ["666 and 616 gematria (Rev 13:18)", "In Hebrew letters “Neron Caesar” (NRON QSR) adds up to 666. The Latin spelling “Nero Caesar” (NRO QSR) adds up to 616, the reading found in some ancient manuscripts, including the early Papyrus 115."],
        ["“Things which must shortly take place” (Rev 1:1; 22:6)", "The book opens and closes by saying its events “must shortly come to pass,” which early-date readers connect with the crisis of AD 66–70."],
        ["Syriac Peshitta superscription", "A heading in the Syriac Peshitta tradition says John was banished to Patmos by Nero Caesar."]
      ]
    },
    late: {
      head: "Late Date · c. AD 95–96 (Reign of Domitian)",
      who: "The traditional view, resting on early church writers: Irenaeus (Against Heresies 5.30.3), Eusebius and Victorinus.",
      points: [
        ["Irenaeus (c. AD 180)", "Irenaeus wrote that the apocalyptic vision “was seen… almost in our day, towards the end of Domitian's reign.” Domitian ruled AD 81–96."],
        ["Imperial-cult pressure in Asia Minor", "Domitian was addressed as “Dominus et Deus” (Lord and God), and the imperial cult was strong in the cities of Asia, fitting Revelation's conflict over worship of the beast and its image (Rev 13)."],
        ["Maturity and decline of the Seven Churches", "The churches show decades of growth since Paul's ministry: Laodicea, rebuilt and wealthy after the AD 60 earthquake, says “I am rich” (Rev 3:17), and Ephesus has “left thy first love” (Rev 2:4)."],
        ["Nero Redivivus traditions", "Late-date readers see the beast whose deadly wound was healed (Rev 13:3) against the later legend that Nero would return, current in the decades after his death in AD 68."]
      ]
    }
  };

  // ------------------------------------------------------------------ territories ([lon, lat])
  var SHAPES = {};
  SHAPES[KV] = [
    { id: "asia-seven-churches", type: "territory", color: "#f97316", alpha: 0.24, date: "c. AD 65–96",
      label: "Roman Province of Asia & Seven Churches Mail Circuit (c. AD 65–96)", center: [28.9, 38.95],
      ring: [[26.20, 39.55], [27.00, 39.95], [28.20, 39.85], [29.30, 39.55], [30.10, 39.10], [30.30, 38.30], [29.90, 37.50], [29.20, 36.85], [28.30, 36.60], [27.40, 36.70], [26.90, 37.00], [26.30, 37.60], [26.10, 38.50]],
      sRef: "Revelation 1:4, 11",
      sQuote: "“John to the seven churches which are in Asia: Grace be unto you, and peace…” (Rev 1:4) · “What thou seest, write in a book, and send it unto the seven churches which are in Asia; unto Ephesus, and unto Smyrna, and unto Pergamos, and unto Thyatira, and unto Sardis, and unto Philadelphia, and unto Laodicea.” (Rev 1:11)",
      sNote: "“Asia” in Revelation is the Roman province in western Asia Minor, and the seven churches are named in the order a courier would visit them.",
      hText: "The Roman province of Asia, formed in 133–129 BC from the old kingdom of Pergamum, covered western Asia Minor. Its cities were linked by Roman roads, and the seven churches lie on a circuit that runs north from Ephesus to Pergamum, then southeast through Thyatira, Sardis and Philadelphia to Laodicea. Between Nero's persecution (AD 64–68) and Domitian's reign (AD 81–96), these churches lived among wealthy cities devoted to the emperor cult.",
      witnesses: "Bruce Gore, Apocalypse in Space and Time; Revelation 1–3; Acts 19" },
    { id: "imperial-cult-sphere", type: "territory", color: "#6366f1", alpha: 0.13, date: "AD 64–96",
      label: "First-Century Roman Mediterranean / Imperial Cult Sphere (AD 64–96)", center: [17.5, 34.6],
      ring: [[-5.6, 36.0], [-2.0, 36.8], [0.5, 38.8], [3.2, 42.4], [5.5, 43.3], [9.0, 44.0], [12.5, 45.4], [13.8, 45.6], [16.0, 43.3], [19.4, 41.6], [19.6, 39.8], [21.5, 38.2], [23.5, 37.8], [24.5, 38.6], [26.0, 40.4], [27.5, 40.6], [27.0, 39.0], [27.3, 37.5], [28.3, 36.6], [30.5, 36.2], [33.0, 36.0], [36.0, 36.6], [35.8, 34.5], [35.0, 33.0], [34.4, 31.3], [32.5, 31.1], [29.9, 31.2], [25.0, 31.6], [20.0, 31.0], [15.0, 31.5], [11.0, 33.3], [10.2, 36.8], [5.0, 36.9], [0.0, 35.8]],
      sRef: "Revelation 13:4, 15–17; 17:9, 18",
      sQuote: "“And they worshipped the dragon which gave power unto the beast: and they worshipped the beast, saying, Who is like unto the beast? who is able to make war with him?” (Rev 13:4) · “The seven heads are seven mountains, on which the woman sitteth… And the woman which thou sawest is that great city, which reigneth over the kings of the earth.” (Rev 17:9, 18)",
      sNote: "Revelation pictures Rome as the city on seven hills ruling the nations, and warns the churches against worshiping the beast.",
      hText: "From Nero's persecution after the Great Fire of AD 64 to the end of Domitian's reign in AD 96, Rome ruled the whole Mediterranean. The imperial cult, begun under Augustus, spread through temples to Roma and the emperors in Asia and beyond. Under Nero (AD 54–68) Christians in Rome were persecuted; under the Flavians (Vespasian AD 69–79, Titus AD 79–81, Domitian AD 81–96) Jerusalem fell (AD 70) and the imperial cult grew stronger in the East.",
      witnesses: "Bruce Gore, Apocalypse in Space and Time; Tacitus, Annals 15.44; Suetonius, Domitian 13" }
  ];

  // ------------------------------------------------------------------ routes ([lat, lon])
  var ROUTES = {};
  ROUTES[KV] = [
    { id: "seven-churches-loop", kind: "loop", date: "c. AD 65–96", label: "Patmos → Seven Churches Imperial Post Road loop: Ephesus → Smyrna → Pergamum → Thyatira → Sardis → Philadelphia → Laodicea (c. AD 65–96)",
      path: [[37.3095, 26.5475], [37.60, 27.05], [37.9497, 27.3639], [38.4192, 27.1384], [38.85, 27.05], [39.1320, 27.1840], [38.9206, 27.8369], [38.4883, 28.0403], [38.3500, 28.5170], [37.8360, 29.1075], [37.65, 28.60], [37.80, 28.00], [37.9497, 27.3639]] },
    { id: "imperial-decree-corridor", kind: "decree", date: "AD 64–96", label: "Rome → Judea / Asia Minor imperial decree corridor (AD 64–96)",
      path: [[41.8902, 12.4922], [40.63, 17.94], [41.31, 19.45], [40.64, 22.94], [40.94, 24.41], [41.01, 26.30], [40.98, 27.50], [40.15, 27.60], [39.60, 26.95], [39.1320, 27.1840], [38.4192, 27.1384], [37.9497, 27.3639], [37.30, 27.60], [36.70, 28.30], [36.20, 29.60], [36.20, 30.60], [36.55, 32.00], [36.80, 34.60], [36.20, 35.90], [35.50, 35.78], [34.00, 35.65], [33.27, 35.20], [32.50, 34.89], [31.95, 34.80], [31.7780, 35.2350]] },
    { id: "flight-pella", kind: "flight", date: "AD 66–70", dashed: true, label: "Christian flight: Jerusalem → Jericho → across the Jordan → Pella (AD 66–70)",
      path: [[31.7780, 35.2350], [31.8600, 35.4600], [31.9200, 35.5500], [32.1000, 35.6000], [32.3000, 35.5900], [32.4500, 35.6167]] }
  ];
  var ROUTE_COLORS = { loop: "#facc15", decree: "#ef4444", flight: "#22c55e" };
  var ROUTE_LEGEND = {};
  ROUTE_LEGEND[KV] = [["loop", "Patmos → Seven Churches Imperial Post Road loop (c. AD 65–96)"], ["decree", "Rome → Judea / Asia Minor imperial decree corridor (AD 64–96)"], ["flight", "Christian flight to Pella (AD 66–70, dashed)"]];

  // ------------------------------------------------------------------ pins
  function P(id, short, lat, lon, color, name, date, place, sRef, sQuote, sNote, hText, witnesses, extra) {
    var o = { id: id, short: short, lat: lat, lon: lon, color: color, name: name, date: date, place: place, sRef: sRef, sQuote: sQuote, sNote: sNote, hText: hText, witnesses: witnesses };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var PINS = {};
  PINS[KV] = [
    P("patmos", "Patmos — John's Exile & Vision", 37.3095, 26.5475, "#a78bfa", "Patmos — John's Exile & Vision of the Apocalypse", "c. AD 65–66 / AD 95–96", "Patmos, Aegean Sea · Roman island of exile, about 60 km southwest of Ephesus",
      "Revelation 1:1, 9", "“The Revelation of Jesus Christ, which God gave unto him, to shew unto his servants things which must shortly come to pass.” (Rev 1:1) · “I John, who also am your brother, and companion in tribulation… was in the isle that is called Patmos, for the word of God, and for the testimony of Jesus Christ.” (Rev 1:9)",
      "John writes from exile “for the word of God,” about things that “must shortly come to pass,” and sends the vision to the seven churches of Asia.",
      "Patmos was a small, rocky Aegean island used by Rome for exile. John, the last surviving apostle, was sent there for his witness to Christ and received the visions of Revelation, which he was told to write and send to the seven churches. Bruce Gore dates the vision to about AD 65–66, under Nero's persecution; the traditional view dates it to about AD 95–96, under Domitian. The comparison below sets out both views.",
      "Bruce Gore, Apocalypse in Space and Time; Irenaeus, Against Heresies 5.30.3; Eusebius, Church History 3.18", { dating: true , study: { title: "Roman Penal Exile: Relegatio ad Insulam", date: "1st century AD", text: "Roman courts used relegatio ad insulam, banishment to an island, as a penalty for people judged troublesome; it could be for a set time or for life, and could carry loss of property. Small, rocky Aegean islands such as Patmos, Gyaros and Seriphos were used for this purpose. John says he was on Patmos “for the word of God, and for the testimony of Jesus Christ” (Rev 1:9), which fits exile for his preaching. Readers who date Revelation to c. AD 95–96 place this exile under Domitian; readers who date it to c. AD 65–66 place it under Nero. Either way, Patmos was a Roman place of banishment." } }),
    P("ephesus", "Ephesus — Artemis & First Love", 37.9497, 27.3639, "#f97316", "Ephesus — Temple of Artemis, Imperial Cult & First Love", "AD 65–96", "Ephesus, Roman Province of Asia · near Selçuk, Turkey",
      "Revelation 2:1–7", "“Nevertheless I have somewhat against thee, because thou hast left thy first love. Remember therefore from whence thou art fallen, and repent, and do the first works.” (Rev 2:4–5)",
      "Christ commends Ephesus for testing false apostles and hating the deeds of the Nicolaitans, but warns that it has left its first love.",
      "Ephesus was the leading city of Roman Asia and home of the Temple of Artemis, one of the Seven Wonders of the ancient world. Paul ministered there for about two years (Acts 19), and the silversmiths rioted against his preaching (AD 54–56). The city also honored the emperors, and a temple to Roma and Julius Caesar stood there from 29 BC. By the time of Revelation the church was a generation old, which fits the warning about a love grown cold.",
      "Bruce Gore, Apocalypse in Space and Time; Acts 19–20; Strabo, Geography 14", { labelOffset: [14, 26], labelH: "LEFT", labelV: "TOP" , study: { title: "Roman Imperial Cult & Emperor Worship in Asia Minor", date: "AD 81–96", text: "Ephesus honored Rome and the emperors: a temple to Roma and Julius Caesar stood there from 29 BC, and under Domitian (AD 81–96) the city built a provincial temple of the Sebastoi. Cities of Asia held festivals, sacrifices and oaths of loyalty to the emperor, and taking part was tied to public life and trade. A Christian who refused to burn incense and declare “Caesar is Lord” could be shut out of markets and guilds, accused before the authorities, or face death, because confessing “Jesus is Lord” (Rom 10:9) ruled out calling Caesar Lord." } }),
    P("smyrna", "Smyrna — Loyalty Oath & Crown of Life", 38.4192, 27.1384, "#f97316", "Smyrna — Imperial Loyalty Oath, Crown of Life & Polycarp's City", "AD 65–96", "Smyrna (İzmir), Roman Province of Asia",
      "Revelation 2:8–11", "“Fear none of those things which thou shalt suffer: behold, the devil shall cast some of you into prison, that ye may be tried… be thou faithful unto death, and I will give thee a crown of life.” (Rev 2:10)",
      "Christ promises the crown of life to the faithful in Smyrna, who were poor yet rich, and warns of prison and testing.",
      "Smyrna was a proud, loyal ally of Rome and built the first temple in Asia dedicated to the goddess Roma, in 195 BC; a temple to Tiberius followed in AD 26. Citizens were expected to show loyalty to Rome and the emperor, and Christians who refused to offer incense to the emperor faced slander, prison and death. In AD 155 Polycarp, bishop of Smyrna, was burned there after refusing to say “Caesar is Lord.”",
      "Bruce Gore, Apocalypse in Space and Time; Tacitus, Annals 4.55–56; Martyrdom of Polycarp", { labelOffset: [-14, -18], labelH: "RIGHT" , study: { title: "Roman Imperial Cult & Emperor Worship in Asia Minor", date: "AD 81–96", text: "Smyrna was famed for its loyalty to Rome and held temples to Roma (195 BC) and Tiberius (AD 26). Under Domitian (AD 81–96) loyalty to the emperor was shown by offering incense and acclaiming Caesar as lord. Christians who refused faced slander from hostile neighbors, loss of trade, prison and death; Christ tells the church, “the devil shall cast some of you into prison, that ye may be tried” (Rev 2:10). In AD 155 Polycarp of Smyrna was burned after refusing to say “Caesar is Lord.”" } }),
    P("pergamum", "Pergamum — Where Satan's Throne Is", 39.1320, 27.1840, "#f97316", "Pergamum — “Where Satan's Throne Is” & Great Altar of Zeus / Augustus Temple", "AD 65–96", "Pergamum (Bergama), Roman Province of Asia · first center of the imperial cult in Asia",
      "Revelation 2:12–17", "“I know thy works, and where thou dwellest, even where Satan's seat is: and thou holdest fast my name, and hast not denied my faith, even in those days wherein Antipas was my faithful martyr, who was slain among you.” (Rev 2:13)",
      "Christ names Pergamum as the place “where Satan's throne is,” where the faithful martyr Antipas was killed.",
      "Pergamum was the old royal capital and the first city in Asia to receive a provincial temple of the imperial cult, dedicated to Roma and Augustus in 29 BC. Its acropolis held the Great Altar of Zeus and temples of Athena and Asclepius, the healing god whose symbol was the serpent. Christians who refused to honor the emperor lived under pressure, and the church is warned against the teaching of Balaam and the Nicolaitans.",
      "Bruce Gore, Apocalypse in Space and Time; Tacitus, Annals 4.37", { labelOffset: [0, -20] , study: { title: "Roman Imperial Cult & Emperor Worship in Asia Minor", date: "AD 81–96", text: "Pergamum was the first center of emperor worship in the province of Asia, with a provincial temple to Roma and Augustus from 29 BC. Under Domitian (AD 81–96) emperor worship remained a public duty tied to civic festivals and trade. Refusing to burn incense and say “Caesar is Lord” could bring economic exclusion, legal prosecution or death. The church had already seen Antipas, Christ's “faithful martyr,” killed there (Rev 2:13)." } }),
    P("thyatira", "Thyatira — Trade Guilds & Jezebel", 38.9206, 27.8369, "#f97316", "Thyatira — Trade Guilds, Lydia's Purple & Jezebel Compromise", "AD 65–96", "Thyatira (Akhisar), Roman Province of Asia · inland trade city",
      "Revelation 2:18–29", "“Notwithstanding I have a few things against thee, because thou sufferest that woman Jezebel, which calleth herself a prophetess, to teach and to seduce my servants to commit fornication, and to eat things sacrificed unto idols.” (Rev 2:20)",
      "Christ praises Thyatira's love, service and faith, but rebukes the church for tolerating “Jezebel,” who led believers into idolatry.",
      "Thyatira was a manufacturing and trade city known for its many trade guilds, including dyers of purple cloth. Lydia, “a seller of purple,” came from Thyatira (Acts 16:14). Guild membership involved feasts held in honor of patron gods, so Christians who refused to join lost work, while those who joined were drawn into idolatry. The letter promises the faithful “the morning star.”",
      "Bruce Gore, Apocalypse in Space and Time; Acts 16:14", { labelOffset: [12, -18], labelH: "LEFT" , study: { title: "Thyatira's Trade Guilds", date: "1st century AD", text: "Thyatira had more trade guilds than most cities of Asia, including wool workers, dyers, linen workers, leather workers, bronze smiths and potters. Each guild honored a patron god, and guild membership meant attending banquets held in temples or guild halls, where meat sacrificed to idols was eaten and immoral conduct was common. A Christian artisan who refused to join lost customers, contracts and livelihood; one who joined was drawn into idolatry. This is the setting of the warning about “that woman Jezebel,” who taught believers “to eat things sacrificed unto idols” (Rev 2:20)." } }),
    P("sardis", "Sardis — “Wake Up”", 38.4883, 28.0403, "#f97316", "Sardis — Acropolis That Fell Twice by Unwatched Walls (“Wake Up”)", "AD 65–96", "Sardis, Roman Province of Asia · former capital of Lydia on the Pactolus",
      "Revelation 3:1–6", "“Be watchful, and strengthen the things which remain, that are ready to die… Remember therefore how thou hast received and heard, and hold fast, and repent. If therefore thou shalt not watch, I will come on thee as a thief.” (Rev 3:2–3)",
      "Christ tells Sardis, which had “a name that thou livest, and art dead,” to wake up and watch.",
      "Sardis was the wealthy capital of the Lydian king Croesus. Its acropolis seemed impossible to take, yet Cyrus the Persian captured it in 546 BC, and Antiochus III took it in 214 BC, both times, according to the ancient accounts, because the walls were left unguarded. The city was badly damaged by the earthquake of AD 17 and rebuilt with help from Tiberius. The call to “wake up” echoes a city twice surprised by enemies.",
      "Bruce Gore, Apocalypse in Space and Time; Herodotus 1.84; Polybius 7.15–18; Tacitus, Annals 2.47", { labelOffset: [-14, 22], labelH: "RIGHT", labelV: "TOP" }),
    P("philadelphia", "Philadelphia — Open Door & Pillar", 38.3500, 28.5170, "#f97316", "Philadelphia — Earthquake Fault Line, “Pillar in the Temple” & Open Door", "AD 65–96", "Philadelphia (Alaşehir), Roman Province of Asia · on the Cogamis valley road to the east",
      "Revelation 3:7–13", "“Behold, I have set before thee an open door, and no man can shut it: for thou hast a little strength, and hast kept my word, and hast not denied my name.” (Rev 3:8) · “Him that overcometh will I make a pillar in the temple of my God, and he shall go no more out.” (Rev 3:12)",
      "Christ sets an open door before Philadelphia and promises to make the overcomer a pillar in God's temple.",
      "Philadelphia was founded by Attalus II of Pergamum (159–138 BC) as a “gateway” to spread Greek culture eastward. The earthquake of AD 17 destroyed the city, and aftershocks went on for years, so many people lived outside the walls in fear of collapsing buildings. After the quake the city took the name Neocaesarea in honor of Tiberius, who helped rebuild it. The promise of a pillar that “shall go no more out” spoke to people who had fled their homes.",
      "Bruce Gore, Apocalypse in Space and Time; Strabo, Geography 12.8.18; Tacitus, Annals 2.47", { labelOffset: [14, -18], labelH: "LEFT" }),
    P("laodicea", "Laodicea — Lukewarm Water & Wealth", 37.8360, 29.1075, "#f97316", "Laodicea — Lukewarm Aqueduct Water, Banking Wealth & Eye Salve", "AD 65–96", "Laodicea on the Lycus (near Denizli), Roman Province of Asia",
      "Revelation 3:14–22", "“I know thy works, that thou art neither cold nor hot… So then because thou art lukewarm, and neither cold nor hot, I will spue thee out of my mouth. Because thou sayest, I am rich, and increased with goods, and have need of nothing.” (Rev 3:15–17)",
      "Christ rebukes lukewarm Laodicea and counsels it to buy gold refined in fire, white clothing and eye salve.",
      "Laodicea was a rich banking and textile city, famous for its black wool and for a medical school known for an eye ointment. Its water came by aqueduct and arrived lukewarm, while nearby Hierapolis had hot springs and Colossae cold water. When an earthquake destroyed Laodicea in AD 60, the city rebuilt itself from its own wealth without asking Rome for aid, as Tacitus records. The church's claim “I am rich… and have need of nothing” mirrors the city's self-reliance.",
      "Bruce Gore, Apocalypse in Space and Time; Tacitus, Annals 14.27; Colossians 4:13–16", { labelOffset: [12, 22], labelH: "LEFT", labelV: "TOP" , study: { title: "Laodicea's Banking, Black Wool, Lukewarm Water & Eye Salve", date: "AD 60–96", text: "Laodicea was a wealthy banking center; Cicero records that large sums of money were exchanged there. It was famous for glossy black wool used in cloaks and carpets, and for a medical school associated with a Phrygian eye powder used as an eye salve. Its water came by aqueduct from hot springs and arrived lukewarm and mineral-laden, while nearby Hierapolis had hot springs and Colossae cold, pure water. So when Christ said the church was “lukewarm,” claimed “I am rich, and increased with goods,” and counseled it to buy “gold tried in the fire,” “white raiment” and “eyesalve” (Rev 3:15–18), every hearer in Laodicea knew exactly what he meant." } }),
    P("rome-nero", "Rome — Great Fire & 666/616", 41.8902, 12.4922, "#ef4444", "Rome — Great Fire, Nero's Persecution & 666/616 Gematria", "AD 64–68", "Rome, Italy · Circus of Nero, the Palatine & the Forum",
      "Revelation 13:1, 18; 17:9–10", "“Let him that hath understanding count the number of the beast: for it is the number of a man; and his number is Six hundred threescore and six.” (Rev 13:18) · “Five are fallen, and one is, and the other is not yet come.” (Rev 17:10)",
      "Revelation pictures a beast rising from the sea and gives its number, 666, “the number of a man,” and counts the kings of Rome.",
      "In July AD 64 the Great Fire burned much of Rome. Nero blamed the Christians, and Tacitus records that they were torn by dogs, crucified and burned as torches. Early-date readers identify the beast with Nero: in Hebrew letters “Neron Caesar” (NRON QSR) equals 666, and the Latin “Nero Caesar” (NRO QSR) equals 616, the reading of Papyrus 115. Counting from Julius Caesar, Nero is the sixth king, “one is” (Rev 17:10). Nero died in June AD 68.",
      "Bruce Gore, Apocalypse in Space and Time; Tacitus, Annals 15.44; Suetonius, Nero 16", { labelOffset: [-14, -22], labelH: "RIGHT" }),
    P("jerusalem", "Jerusalem — Temple Standing vs. AD 70", 31.7780, 35.2350, "#f59e0b", "Jerusalem — Second Temple Standing vs. AD 70 Destruction", "AD 65–70", "Jerusalem, Judea · the Temple Mount",
      "Revelation 11:1–2; Luke 21:20–24", "“Rise, and measure the temple of God, and the altar, and them that worship therein. But the court which is without the temple leave out, and measure it not; for it is given unto the Gentiles.” (Rev 11:1–2) · “And Jerusalem shall be trodden down of the Gentiles, until the times of the Gentiles be fulfilled.” (Luke 21:24)",
      "John is told to measure the temple, and Jesus foretold that Jerusalem would be surrounded by armies and trodden down.",
      "Herod's Temple, begun in 20 BC, was finished only in AD 64. Early-date readers take Revelation 11:1–2 as showing the Temple still standing when John wrote. The Jewish revolt began in AD 66; Cestius Gallus withdrew from Jerusalem in AD 66, and Titus besieged the city in AD 70 and burned the Temple in August AD 70. Jesus had said not one stone would be left on another (Matt 24:2).",
      "Bruce Gore, Apocalypse in Space and Time; Josephus, Jewish War 5–6", { labelOffset: [-14, 24], labelH: "RIGHT", labelV: "TOP" }),
    P("pella", "Pella — Christian Flight", 32.4500, 35.6167, "#22c55e", "Pella (Decapolis) — Christian Flight Before the Roman Siege", "AD 66–70", "Pella of the Decapolis (Tabaqat Fahil), Transjordan",
      "Matthew 24:16; Revelation 12:6, 14", "“Then let them which be in Judaea flee into the mountains.” (Matt 24:16) · “And the woman fled into the wilderness, where she hath a place prepared of God.” (Rev 12:6)",
      "Jesus told those in Judea to flee when they saw Jerusalem surrounded by armies, and Revelation pictures the woman fleeing into the wilderness.",
      "Eusebius records that the Christians of Jerusalem, warned by an oracle before the war, left the city and settled in Pella, a city of the Decapolis across the Jordan. Many connect this with the withdrawal of Cestius Gallus in AD 66, which gave the Christians a chance to escape before Titus returned in AD 70.",
      "Eusebius, Church History 3.5.3; Bruce Gore, Apocalypse in Space and Time; Josephus, Jewish War 2.19", { labelOffset: [14, -18], labelH: "LEFT" }),
    P("masada", "Masada — Final Zealot Holdout", 31.3156, 35.3536, "#b91c1c", "Masada — Final Zealot Holdout & End of the First Jewish War", "AD 73–74", "Masada, cliff fortress above the western shore of the Dead Sea",
      "Revelation 6:15–16; Luke 23:30", "“And the kings of the earth, and the great men… hid themselves in the dens and in the rocks of the mountains; And said to the mountains and rocks, Fall on us, and hide us from the face of him that sitteth on the throne.” (Rev 6:15–16)",
      "The sixth seal pictures people hiding in caves and rocks from the wrath of the Lamb.",
      "Masada, Herod's desert fortress, was seized by Sicarii rebels in AD 66. After Jerusalem fell in AD 70 it remained the last rebel stronghold. The Roman governor Flavius Silva besieged it with the Tenth Legion, building a ramp against the western cliff. Josephus says that when the Romans broke in (AD 73, or AD 74 by some reckonings) they found the defenders dead by their own hands, ending the First Jewish War.",
      "Josephus, Jewish War 7.8–9; Bruce Gore, Apocalypse in Space and Time", { labelOffset: [14, 20], labelH: "LEFT", labelV: "TOP" }),
    P("rome-flavian", "Rome — Arch of Titus & Colosseum", 41.8905, 12.4885, "#f3c969", "Rome (Arch of Titus & Colosseum) — Spoils of Jerusalem & Flavian Triumph", "AD 71–81", "Rome, Italy · Via Sacra and the Flavian Amphitheatre",
      "Luke 21:24; Revelation 18:20", "“And they shall fall by the edge of the sword, and shall be led away captive into all nations.” (Luke 21:24) · “Rejoice over her, thou heaven, and ye holy apostles and prophets; for God hath avenged you on her.” (Rev 18:20)",
      "Jesus foretold that the people would be led captive into all nations, and Revelation calls heaven to rejoice when God judges the great city.",
      "In AD 71 Vespasian and Titus celebrated a triumph in Rome, parading the Temple spoils, including the menorah, the table of showbread and the trumpets, as shown on the Arch of Titus, dedicated after Titus's death in AD 81. Jewish captives and the tribute later called the fiscus Judaicus helped pay for the Flavian Amphitheatre, the Colosseum, begun about AD 72 and opened by Titus in AD 80. Titus reigned AD 79–81, between Vespasian and Domitian.",
      "Josephus, Jewish War 7.5; Suetonius, Vespasian and Titus; Arch of Titus inscription", { labelOffset: [14, 30], labelH: "LEFT", labelV: "TOP" }),
    P("ephesus-sebastoi", "Ephesus — Temple of the Sebastoi", 37.9360, 27.3430, "#818cf8", "Ephesus (Temple of the Sebastoi / Domitian) — Flavian Imperial Cult & Late-Date Context", "AD 81–96", "Ephesus, Roman Province of Asia · the State Agora and the temple terrace of Domitian",
      "Revelation 13:4, 15", "“And he had power to give life unto the image of the beast, that the image of the beast should both speak, and cause that as many as would not worship the image of the beast should be killed.” (Rev 13:15)",
      "Revelation warns of an image of the beast that all are forced to worship, on pain of death.",
      "Under Domitian (AD 81–96) Ephesus built a provincial temple for the Sebastoi, the revered emperors, and became “temple warden” (neokoros) of the imperial cult. A colossal statue, usually identified as Domitian, stood in the temple, and Domitian was addressed as “Dominus et Deus.” Late-date readers see this pressure to honor the emperor as the setting of Revelation, written about AD 95–96.",
      "Irenaeus, Against Heresies 5.30.3; Suetonius, Domitian 13; Bruce Gore, Apocalypse in Space and Time", { labelOffset: [-14, 44], labelH: "RIGHT", labelV: "TOP" , study: { title: "Refusing “Caesar is Lord”: Boycott, Prosecution or Martyrdom", date: "AD 81–96", text: "In the cities of Asia, including Ephesus, Pergamum and Smyrna, honoring the emperor was woven into festivals, guilds and trade under Domitian (AD 81–96). Christians confessed “Jesus is Lord” and would not burn incense to Caesar. Refusal could mean being shut out of buying and selling, being brought before magistrates, or martyrdom." } }),
    P("megiddo", "Megiddo — Armageddon", 32.5853, 35.1847, "#c084fc", "Megiddo (Har-Megiddo / Armageddon) — Jezreel Valley Symbolic Battlefield of Kings", "c. AD 65–96", "Tel Megiddo, overlooking the Jezreel Valley, northern Israel",
      "Revelation 16:16; Judges 5:19; 2 Kings 23:29", "“And he gathered them together into a place called in the Hebrew tongue Armageddon.” (Rev 16:16) · “The kings came and fought, then fought the kings of Canaan in Taanach by the waters of Megiddo.” (Judg 5:19)",
      "Revelation names Armageddon, “Mount of Megiddo,” as the gathering place of the kings for battle; Megiddo was the scene of famous Old Testament battles.",
      "Megiddo guarded the pass on the international road through the Jezreel Valley. Deborah and Barak defeated Sisera near Megiddo (Judges 5:19), and King Josiah was killed there by Pharaoh Necho in 609 BC (2 Kings 23:29). Revelation uses Har-Megiddo as a symbol of God's decisive victory over the gathered kings, drawing on this history of battles.",
      "Bruce Gore, Apocalypse in Space and Time; Judges 4–5; 2 Kings 23:29–30", { labelOffset: [-14, -18], labelH: "RIGHT" })
  ];

  // ------------------------------------------------------------------ cards
  var pinIndex = {};
  Object.keys(PINS).forEach(function (k) {
    PINS[k].forEach(function (p, i) { p.layerKey = k; p.n = i + 1; pinIndex[k + "|" + p.id] = p; });
    (SHAPES[k] || []).forEach(function (s) { s.layerKey = k; pinIndex[k + "|shape:" + s.id] = s; });
  });

  function compareHtml(p) {
    var out = [];
    out.push('<div class="brc-compare">');
    out.push('<div class="brc-box brc-scripture"><div class="brc-box-title">&#128220; Scripture / Theological Context</div><div class="brc-ref">' + esc(p.sRef) + '</div><div class="brc-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="brc-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="brc-box brc-history"><div class="brc-box-title">&#127963; What Happened (Historical Context)</div><div class="brc-hdate">' + esc(p.date) + '</div><div class="brc-htext">' + esc(p.hText) + '</div><div class="brc-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    return out.join("");
  }

  function legendHtml(k) {
    var out = ['<div class="brc-legend">'];
    (SHAPES[k] || []).forEach(function (s) {
      out.push('<span><i class="' + (s.type === "area" ? "brc-swatch" : "brc-swatch") + '" style="background:' + s.color + '"></i>' + esc(s.label) + '</span>');
    });
    (ROUTE_LEGEND[k] || []).forEach(function (r) {
      out.push('<span><i class="brc-line" style="background:' + ROUTE_COLORS[r[0]] + '"></i>' + esc(r[1]) + '</span>');
    });
    out.push('</div>');
    return out.join("");
  }

  function datingHtml() {
    var d = DATE_COMPARISON;
    function side(s, cls) {
      return '<div class="brc-dating-box ' + cls + '"><div class="brc-dating-head">' + esc(s.head) + '</div><div class="brc-dating-who">' + esc(s.who) + '</div><ul class="brc-dating-list">' +
        s.points.map(function (pt) { return '<li><b>' + esc(pt[0]) + ':</b> ' + esc(pt[1]) + '</li>'; }).join("") + '</ul></div>';
    }
    return '<div class="brc-dating"><div class="brc-dating-title">&#9878; ' + esc(d.title) + '</div><div class="brc-dating-intro">' + esc(d.intro) + '</div><div class="brc-dating-grid">' +
      side(d.early, "brc-dating-early") + side(d.late, "brc-dating-late") + '</div></div>';
  }

  function cardHtml(p) {
    var k = p.layerKey;
    var list = PINS[k];
    var out = ['<div class="brc-card" data-brc-layer="' + esc(k) + '">'];
    if (p.type) {
      out.push('<div class="brc-top"><span class="brc-step">' + (p.type === "area" ? "Dated area" : "Dated territory") + '</span><span class="brc-date">' + esc(p.date) + '</span></div>');
    } else {
      out.push('<div class="brc-top"><span class="brc-step">Pin ' + p.n + ' of ' + list.length + '</span><span class="brc-date">' + esc(p.date) + '</span></div>');
    }
    if (p.place) out.push('<div class="brc-place">' + esc(p.place) + '</div>');
    if (p.dating) out.push(datingHtml());
    out.push(compareHtml(p));
    if (p.study) out.push('<div class="brc-box brc-study"><div class="brc-box-title">&#128214; First-Century Study Note · ' + esc(p.study.title) + '</div><div class="brc-hdate">' + esc(p.study.date) + '</div><div class="brc-study-text">' + esc(p.study.text) + '</div></div>');
    // GS-309: Batches 3-5 scene pictures (lookup in bible-pictures.js).
    if (p && p.id) out.push(root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml("brc:" + (p.id)) : "");
    if (!p.type) {
      out.push('<div class="brc-nav">' + list.map(function (q) {
        return '<button type="button" class="brc-nav-btn' + (q.id === p.id ? " is-current" : "") + '" data-brc-jump="' + esc(k + "|" + q.id) + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push(legendHtml(k));
    out.push('<span class="brc-credit">' + esc(LAYERS[k].episodes) + '. ' + esc(CREDIT.replace(/^Sources: /, 'Other sources: ')) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function titleOf(p) { return (p.type ? p.label : p.name) + " · " + p.date; }

  // ------------------------------------------------------------------ popup chrome: minimize button
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".brc-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "brc-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("brc-pin-minimized");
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
    var ours = !!body.querySelector(".brc-card") && !card.hidden;
    var btn = card.querySelector(".brc-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("brc-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("brc-pin-open", "brc-pin-minimized");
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
    var c = body.querySelector(".brc-card");
    if (c && (!k || c.getAttribute("data-brc-layer") === k)) {
      card.hidden = true;
      card.classList.remove("is-open", "brc-pin-open", "brc-pin-minimized");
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
    return { lat: p.lat, lon: p.lon, name: titleOf(p), brcId: p.id, brcLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: kindLabel };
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
    var item = { lat: s.center[1], lon: s.center[0], name: titleOf(s), brcShape: s.id, brcLayer: key, xlKey: key, xl: true, layer: "xl:" + key, kind: LAYERS[key].name };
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
      card.classList.remove("brc-pin-minimized");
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-brc-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-brc-jump"));
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      var key = Lr.key;
      if (!LAYERS[key]) return { brc: false };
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
      return { brc: true, count: PINS[key].length };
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
      var key = item.brcLayer || item.xlKey;
      var p = item.brcShape ? pinIndex[key + "|shape:" + item.brcShape] : pinIndex[key + "|" + item.brcId];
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

  root.GsaBibleRevelationContext = {
    layers: LAYERS, pins: PINS, shapes: SHAPES, routes: ROUTES, cardHtml: cardHtml, openPin: openPin,
    entities: function (k) { return (entsByKey[k] || []).length; }, credit: CREDIT
  };
})(window);
