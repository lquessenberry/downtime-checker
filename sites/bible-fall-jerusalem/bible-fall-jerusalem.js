/* globalbiblehistory.app only — Fall of Jerusalem & First Jewish–Roman War (AD 64–70) (GS-275).
 * Dedicated dated map layer. Every pin card pairs "What Scripture Said" with
 * "What Happened (Historical Fulfillment)" drawn from Bruce Gore's lectures
 * "37. The Fall of Jerusalem and the Apocalypse" and "1. Historical Setting of the Book of Revelation",
 * with the historical witnesses named (Josephus, Tacitus, Eusebius, Suetonius, Arch of Titus).
 * Crimson arrows = Roman military advances; emerald arrows = Christian evacuation;
 * amber arrows = Jewish refugees flooding into Jerusalem. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;
  if (!REG.newGroups) REG.newGroups = [];

  var KIND = "bible-fall-jerusalem";
  var MAP_KEYS = ["fj-fall-jerusalem", "fj-prophecy-fall-jerusalem", "fj-era6-fall-jerusalem"];

  var LAYER_DEFS = [
    {
      key: "fj-prophecy-fall-jerusalem",
      name: "Fall of Jerusalem & First Jewish–Roman War (AD 64–70)",
      group: "bible-prophecy",
      sub: "Matthew 24, Luke 21 & Revelation · AD 64–81",
      color: "#ef4444"
    },
    {
      key: "fj-era6-fall-jerusalem",
      name: "Fall of Jerusalem & First Jewish–Roman War (AD 64–70)",
      group: "bible-era-6",
      sub: "Early Church & Revelation",
      color: "#ef4444"
    }
  ];
  var DESC = "Dated pins from Nero's persecution (July AD 64) to the Arch of Titus (AD 71–81). Every pin pairs What Scripture Said with What Happened (Historical Fulfillment) from Bruce Gore's lectures, naming Josephus, Tacitus, Eusebius and the Arch of Titus. Crimson Roman advances, emerald Christian escape routes, amber refugee inflow.";
  var CREDIT = "Sources: Bruce Gore lectures; Josephus, Wars of the Jews; Tacitus, Histories; Eusebius, Church History 3.5.3. Zero outbound links.";

  LAYER_DEFS.forEach(function (def) {
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 15, desc: DESC, credit: CREDIT });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ------------------------------------------------------------------ pins (chronological)
  var PINS = [
    {
      id: "rome-fire", n: 1, short: "Rome — Great Fire & Nero's Persecution", lat: 41.8902, lon: 12.4922, labelOffset: [-16, -30], labelH: "RIGHT", labelV: "BOTTOM", color: "#ef4444",
      name: "Rome — Great Fire & Nero's Persecution", date: "July AD 64",
      place: "Rome, Italy · Circus of Nero & the Palatine",
      sRef: "Revelation 6:9–11; 17:9–10; 2:10",
      sQuote: "“I saw under the altar the souls of them that were slain for the word of God… and it was said unto them, that they should rest yet for a little season.” (Rev 6:9–11) · “Five are fallen, and one is, and the other is not yet come.” (Rev 17:10)",
      sNote: "The fifth seal shows martyrs under the altar; Revelation 17 counts the Caesars, with Nero the sixth (“one is”).",
      hText: "In July AD 64 the Great Fire destroyed about a third of Rome. Nero blamed the Christians, and in the summer of AD 64 an imperial persecution began that continued for about seven years. Nero (AD 54–68) was the sixth Caesar. Peter and Paul were executed in Rome in AD 66–67, and Christian leaders across the empire were imprisoned or exiled.",
      witnesses: "Tacitus, Annals 15.44; Suetonius, Nero 16 & 38; Bruce Gore, “Historical Setting of the Book of Revelation”"
    },
    {
      id: "patmos", n: 2, short: "Patmos — John's Exile & Apocalypse", lat: 37.3095, lon: 26.5475, color: "#a78bfa",
      name: "Island of Patmos — John's Exile & the Apocalypse", date: "c. AD 65",
      place: "Patmos, Aegean Sea · Roman prison island",
      sRef: "Revelation 1:1, 9",
      sQuote: "“The Revelation of Jesus Christ, which God gave unto him, to shew unto his servants things which must shortly come to pass.” (Rev 1:1) · “I John… was in the isle that is called Patmos, for the word of God, and for the testimony of Jesus Christ.” (Rev 1:9)",
      sNote: "John writes from exile “for the word of God,” about things that “must shortly come to pass.”",
      hText: "Patmos was a Roman prison island, “something like Alcatraz.” John was exiled there around the same time Peter and Paul were executed (AD 66–67), under the persecution Nero launched. Gore dates Revelation to about AD 65, written under Nero's persecution and describing the convulsion of both Jerusalem and Rome.",
      witnesses: "Bruce Gore, “Historical Setting of the Book of Revelation”",
      dating: [
        ["Early date · c. AD 65–66 (Reign of Nero)", "Gore's working view, held by a robust body of scholars on internal and external evidence: Revelation was written under Nero's persecution, just before the Jewish War of AD 66–70. Bruce Gore (Apocalypse in Space and Time), Kenneth Gentry, R. C. Sproul and Milton Terry hold this early date. It points to the Jerusalem Temple still standing (Rev 11:1–2); Nero as the sixth king of Rome, “five are fallen, and one is” — Julius Caesar, Augustus, Tiberius, Caligula, Claudius, then Nero (Rev 17:10); the Greek/Hebrew gematria of “Nero Caesar” (NRON QSR = 666; Latin NRO QSR = 616, matching the ancient Papyrus 115 variant); “things which must shortly take place” (Rev 1:1; 22:6); and the Syriac Peshitta superscription naming Nero."],
        ["Late date · c. AD 95–96 (Reign of Domitian)", "Based largely on a somewhat ambiguous statement by Irenaeus (2nd century, Against Heresies), placing Revelation under a brief, severe persecution by Domitian. This is the traditional view of the early church writers Irenaeus (Against Heresies 5.30.3), Eusebius and Victorinus. It points to Irenaeus's statement that the vision was seen “almost in our day, towards the end of Domitian's reign”; widespread imperial-cult pressure in Asia Minor under Domitian, who was addressed as “Dominus et Deus” (Lord and God); the spiritual maturity and decline of the Seven Churches (Laodicea rebuilt and wealthy after the AD 60 earthquake; Ephesus losing its first love); and the Nero Redivivus traditions."]
      ]
    },
    {
      id: "caesarea", n: 3, short: "Caesarea — Spark of Revolt", lat: 32.5000, lon: 34.8910, color: "#f97316",
      name: "Caesarea Maritima — Spark of Revolt & Corrupt Procurators", date: "AD 64–66",
      place: "Caesarea Maritima · Roman provincial capital of Judea",
      sRef: "Matthew 24:6–7; Mark 13:7–8",
      sQuote: "“And ye shall hear of wars and rumours of wars: see that ye be not troubled: for all these things must come to pass, but the end is not yet. For nation shall rise against nation, and kingdom against kingdom.” (Matt 24:6–7)",
      sNote: "Jesus warned of rising wars and upheaval before the end of the Temple age.",
      hText: "A string of corrupt Roman procurators (governors) pushed the Jewish people toward hostility with Rome, and Judea was deeply polarized between moderates and the militant Zealots. Gessius Florus, procurator AD 64–66, drove Israel to the boiling point. In the fall of AD 66 a few incidents in Caesarea spread to Jerusalem, and open revolt broke out.",
      witnesses: "Josephus, Wars 2.14; Tacitus, Histories 5.9–10; Bruce Gore, “The Fall of Jerusalem and the Apocalypse”"
    },
    {
      id: "florus", n: 4, short: "Temple Treasury — Florus's Raid", lat: 31.7775, lon: 35.2345, labelOffset: [-120, -70], labelH: "RIGHT", labelV: "BOTTOM", color: "#ef4444",
      name: "Jerusalem Temple Treasury — Florus's Raid & 3,600 Slain", date: "May AD 66",
      place: "Temple Mount, Jerusalem",
      sRef: "Matthew 23:37–38; Luke 21:22; Matthew 24:15",
      sQuote: "“Behold, your house is left unto you desolate.” (Matt 23:38) · “For these be the days of vengeance, that all things which are written may be fulfilled.” (Luke 21:22)",
      sNote: "The Temple itself became the scene of sacrilege and bloodshed as the “days of vengeance” drew near.",
      hText: "Florus plundered the Temple treasury, taking money from it, and in AD 66 gratuitously killed about 3,600 peaceful Jewish citizens, a reign of terror. His actions gave the Zealots growing support. The Jewish people drove the Roman garrison out of Jerusalem, and Herod Agrippa II, the seventh and last of the Herods, and Bernice were forced to flee to Rome, where they lived out their days.",
      witnesses: "Tacitus (the Temple plunder, noted by Gore as coming from the Roman historian); Josephus, Wars 2.14–15; Bruce Gore"
    },
    {
      id: "cestius", n: 5, short: "★ Jerusalem Surrounded — Cestius Gallus", lat: 31.7700, lon: 35.2230, labelOffset: [-130, -10], labelH: "RIGHT", labelV: "CENTER", color: "#dc2626", highlight: "Jerusalem Surrounded",
      name: "Jerusalem Surrounded — Cestius Gallus's 6-Day Siege & Mysterious Withdrawal", date: "Oct–Nov AD 66",
      place: "Jerusalem · Roman siege lines around the city",
      sRef: "Luke 21:20–21; Matthew 24:15–16",
      sQuote: "“And when ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh. Then let them which are in Judaea flee to the mountains; and let them which are in the midst of it depart out.” (Luke 21:20–21)",
      sNote: "Jesus gave the sign: Jerusalem surrounded by armies. Matthew 24:15–16 adds, “When ye therefore shall see the abomination of desolation… flee into the mountains.”",
      hText: "Cestius Gallus, the Roman governor of Syria, marched south and put Jerusalem under siege. He had the city locked up tight and looked ready to starve it out. Then, after 6 days, for reasons that remain a historical mystery, he withdrew and his forces left with him. The Zealots took the withdrawal as divine intervention.",
      witnesses: "Josephus, Wars 2.19; Eusebius, Church History 3.5.3; Bruce Gore"
    },
    {
      id: "beth-horon", n: 6, short: "Beth-Horon — Defeat of Cestius", lat: 31.8760, lon: 35.1170, color: "#b91c1c",
      name: "Beth-Horon — Zealot Ambush & Defeat of Cestius Gallus", date: "November AD 66",
      place: "Pass of Beth-Horon, northwest of Jerusalem",
      sRef: "Matthew 24:6, 15–16; Luke 21:20–22",
      sQuote: "“Ye shall hear of wars and rumours of wars… but the end is not yet.” (Matt 24:6) · “Then let them which be in Judaea flee into the mountains.” (Matt 24:16)",
      sNote: "The Zealot victory convinced Jerusalem that God would fight for Israel; the Christians read the same events as the warning to flee.",
      hText: "The Zealots mustered forces, chased the retreating Romans, and won a conspicuous victory at the Battle of Beth-Horon, leaving several thousand Roman bodies in the pass. The moderates in Jerusalem were fully discredited and the militant Zealots took control, locking the city into revolt. This pause, while the Zealots pursued Gallus, opened the window for the Christians to escape.",
      witnesses: "Josephus, Wars 2.19.8–9; Bruce Gore"
    },
    {
      id: "escape", n: 7, short: "★ Christians Leaving Before Rome Returned", lat: 31.7860, lon: 35.2470, labelOffset: [130, 30], labelH: "LEFT", labelV: "CENTER", color: "#22c55e", highlight: "Christians Leaving Before Rome Returned",
      name: "Christians Leaving Before Rome Returned — Flight from Jerusalem", date: "Nov AD 66 – AD 67",
      place: "Jerusalem → Pella (Transjordan), Judean Wilderness & Idumea, Antioch (Syria), Egypt",
      sRef: "Luke 21:20–21; Matthew 24:16–20; Revelation 18:4; Luke 23:28–30",
      sQuote: "“When ye shall see Jerusalem compassed with armies… then let them which are in Judaea flee to the mountains.” (Luke 21:20–21) · “Pray ye that your flight be not in the winter, neither on the sabbath day.” (Matt 24:20) · “Come out of her, my people, that ye be not partakers of her sins.” (Rev 18:4)",
      sNote: "Jesus told His followers to flee the moment they saw Jerusalem surrounded. The command seemed impossible until the besieging army unexpectedly left.",
      hText: "The Christians in Jerusalem remembered Jesus' words from the Olivet Discourse. They saw Jerusalem surrounded by armies, and then, for no apparent reason, the armies left. Every last one of them left town before Rome returned under Vespasian and Titus. Many went north toward Syria and Antioch, most went south into the Judean Wilderness and Idumea, some went into Egypt, and the church settled at Pella across the Jordan. At the same time, thousands of Jewish refugees fled into Jerusalem, believing it would be safe. The Christians escaped the horrific savagery unleashed on Jerusalem over the next several years.",
      witnesses: "Eusebius, Church History 3.5.3; Bruce Gore (both lectures)"
    },
    {
      id: "signs", n: 8, short: "★ Sign of the Son of Man in the Sky", lat: 31.7805, lon: 35.2420, labelOffset: [130, -20], labelH: "LEFT", labelV: "CENTER", color: "#facc15", highlight: "Sign of the Son of Man in the Sky",
      name: "Heavenly Signs & the Sign of the Son of Man in the Sky", date: "AD 66 – spring AD 70",
      place: "Sky over Jerusalem & Herod's Temple",
      sRef: "Matthew 24:29–30; Luke 21:11, 25–27",
      sQuote: "“And there shall be… fearful sights and great signs shall there be from heaven.” (Luke 21:11) · “And there shall be signs in the sun, and in the moon, and in the stars… And then shall appear the sign of the Son of man in heaven: and then shall all the tribes of the earth mourn, and they shall see the Son of man coming in the clouds of heaven with power and great glory.” (Luke 21:25–27; cf. Matt 24:29–30)",
      sNote: "Jesus foretold fearful sights and great signs from heaven, and the sign of the Son of man appearing in heaven.",
      hText: "Josephus and Tacitus both record wonders seen over Jerusalem before its fall: a star resembling a sword stood over the city and a comet continued for a year; at Passover a great light shone around the altar and the Temple at night so that it seemed bright day; the massive brass eastern gate of the inner Temple, which took twenty men to shut, opened of its own accord; before sunset, chariots and armed troops were seen running through the clouds around the cities; and at Pentecost the priests heard a voice in the Temple saying, “Let us remove hence.” Tacitus likewise records armies seen battling in the sky.",
      witnesses: "Josephus, Wars of the Jews 6.5.3; Tacitus, Histories 5.13"
    },
    {
      id: "galilee", n: 9, short: "Galilee — Vespasian's 60,000 Troops", lat: 32.8200, lon: 35.5900, color: "#ef4444",
      name: "Galilee & Sea of Galilee — Vespasian's 60,000-Troop Campaign", date: "AD 67–68",
      place: "Galilee, Sea of Galilee & the Jordan River",
      sRef: "Revelation 8:8–9; 6:4; Luke 21:23–24",
      sQuote: "“And the second angel sounded, and as it were a great mountain burning with fire was cast into the sea: and the third part of the sea became blood; And the third part of the creatures which were in the sea… died.” (Rev 8:8–9) · “There shall be… great distress in the land, and wrath upon this people.” (Luke 21:23)",
      sNote: "Revelation's images of blood in the waters match the eyewitness descriptions of the Galilee slaughter.",
      hText: "Nero summoned Vespasian, the most competent general in the Roman world, who mustered about 60,000 elite, disciplined troops. Starting in Galilee in AD 67, he worked systematically south toward Jerusalem, crushing each town in a scorched-earth bloodbath. Josephus describes bloated bodies floating on the Sea of Galilee and blood flowing down the Jordan River. Thousands of Jewish people fled ahead of him into Jerusalem, which became bloated and overpopulated.",
      witnesses: "Josephus, Wars 3.10.9 (Sea of Galilee); Bruce Gore"
    },
    {
      id: "wars-rumors", n: 10, short: "★ Rome — Wars & Rumors of Wars", lat: 41.9020, lon: 12.4790, labelOffset: [0, -58], labelH: "CENTER", labelV: "BOTTOM", color: "#f97316", highlight: "Wars & Rumors of Wars",
      name: "Rome — Wars & Rumors of Wars: Year of Four Emperors", date: "June AD 68 – Dec AD 69",
      place: "Rome, Italy · imperial capital",
      sRef: "Matthew 24:6–7; Mark 13:7–8; Luke 21:9–10; Revelation 6:3–4; 17:10",
      sQuote: "“And ye shall hear of wars and rumours of wars… For nation shall rise against nation, and kingdom against kingdom.” (Matt 24:6–7) · “The other is not yet come; and when he cometh, he must continue a short space.” (Rev 17:10)",
      sNote: "Jesus said wars and rumors of wars would come, but “the end is not yet.”",
      hText: "Nero was forced to commit suicide in AD 68, interrupting Vespasian's campaign. Then came the Year of Four Emperors: Galba (less than two months, assassinated), Otho (Jan 15 – Apr 16, AD 69), Vitellius (April – December AD 69), and Vespasian, who became emperor on December 22, AD 69. Rome was convulsing just as Jerusalem was. Tacitus acknowledged that he did not think Rome would survive. As Jesus said, there were wars and rumors of wars, a tumultuous time of upheaval.",
      witnesses: "Tacitus, Histories 1.2; Suetonius; Bruce Gore"
    },
    {
      id: "siege", n: 11, short: "Jerusalem — Titus's 5-Month Siege", lat: 31.7720, lon: 35.2290, labelOffset: [-130, 40], labelH: "RIGHT", labelV: "CENTER", color: "#dc2626",
      name: "Jerusalem Walls — Titus's 5-Month Siege Begins", date: "April AD 70",
      place: "Jerusalem · Titus's siege ring & embankments",
      sRef: "Luke 19:43–44; Revelation 9:5, 10",
      sQuote: "“For the days shall come upon thee, that thine enemies shall cast a trench about thee, and compass thee round, and keep thee in on every side.” (Luke 19:43) · “Their torment was as the torment of a scorpion… and their power was to hurt men five months.” (Rev 9:5, 10)",
      sNote: "Jesus foretold Jerusalem compassed on every side with siege works; Revelation highlights a five-month period.",
      hText: "Vespasian left his son Titus to finish the war, but took the best troops with him to Rome, so Titus hired mercenaries. Titus laid siege to Jerusalem in April AD 70, the second time the city was completely besieged. Jerusalem fell only five months later, a period Revelation makes prominent mention of.",
      witnesses: "Josephus, Wars 5.1–2; Bruce Gore"
    },
    {
      id: "famine", n: 12, short: "★ Famine & Worst Tribulation", lat: 31.7660, lon: 35.2380, labelOffset: [0, 80], labelH: "CENTER", labelV: "TOP", color: "#991b1b", highlight: "Worst Tribulation Ever & Famine",
      name: "Famine, the Worst Tribulation Ever & Siege Cannibalism", date: "April – August AD 70",
      place: "Inside the besieged walls of Jerusalem",
      sRef: "Matthew 24:7, 21; Deuteronomy 28:53–57; Luke 23:28–30; Revelation 6:5–8",
      sQuote: "“There shall be famines, and pestilences, and earthquakes, in divers places.” (Matt 24:7) · “For then shall be great tribulation, such as was not since the beginning of the world to this time, no, nor ever shall be.” (Matt 24:21) · “Thou shalt eat the fruit of thine own body, the flesh of thy sons and of thy daughters… in the siege.” (Deut 28:53) · “Daughters of Jerusalem, weep not for me, but weep for yourselves, and for your children.” (Luke 23:28)",
      sNote: "Jesus foretold famine and a tribulation greater than any before or after; Moses foretold parents eating their own children in the siege.",
      hText: "Jerusalem was heavily provisioned and could have survived a siege for several years. But during the internal civil war the Zealot factions burned the stored food to force a violent response, turning years of provisions into a crisis overnight. The famine became unspeakable, with well-documented cannibalism, including parents eating their children. Josephus, an eyewitness, gives an extensive account, including Mary of Bethezuba, and calls Jerusalem's suffering unmatched. Josephus counts about 1.1 million dead and 97,000 taken captive.",
      witnesses: "Josephus, Wars 5.1.4 (food burned), 5.10 & 6.3.4 (Mary of Bethezuba), 6.9.3 (death toll); Bruce Gore"
    },
    {
      id: "temple", n: 13, short: "Herod's Temple Burned", lat: 31.7786, lon: 35.2362, labelOffset: [120, -70], labelH: "LEFT", labelV: "BOTTOM", color: "#f59e0b",
      name: "Herod's Temple — Walls Breached & Temple Burned", date: "August AD 70",
      place: "Temple Mount, Jerusalem",
      sRef: "Matthew 24:1–2; Luke 19:44; Luke 21:6; Daniel 9:26; Matthew 23:38",
      sQuote: "“See ye not all these things? verily I say unto you, There shall not be left here one stone upon another, that shall not be thrown down.” (Matt 24:2) · “And shall lay thee even with the ground, and thy children within thee.” (Luke 19:44) · “The people of the prince that shall come shall destroy the city and the sanctuary.” (Dan 9:26)",
      sNote: "Jesus foretold that not one stone of the Temple would be left upon another.",
      hText: "In August AD 70 the walls were breached. The mercenaries with Titus went wild looting, burning and pillaging, and Herod's Temple was set on fire and fully destroyed, fulfilling Jesus' words that not one stone would be left upon another and “your house is left unto you desolate.” Titus was very upset; he had wanted to preserve the Temple as one of the most magnificent structures of the ancient world. It was the paradigm-changing moment when the Old Covenant era and temple-centric worship came to a definitive end, and the Temple has never been rebuilt.",
      witnesses: "Josephus, Wars 6.4; Bruce Gore"
    },
    {
      id: "captives", n: 14, short: "Led Away Captive", lat: 31.7050, lon: 35.2030, color: "#fbbf24",
      name: "Led Away Captive — Survivors Enslaved & Scattered", date: "September AD 70",
      place: "Judea → slave markets, Egypt, arenas & Rome",
      sRef: "Luke 21:24; Deuteronomy 28:64, 68",
      sQuote: "“And they shall fall by the edge of the sword, and shall be led away captive into all nations: and Jerusalem shall be trodden down of the Gentiles.” (Luke 21:24)",
      sNote: "Jesus foretold the survivors being led away captive into all nations.",
      hText: "After the city fell in late August AD 70, the survivors were sorted: those fit for labor were enslaved, many sent to the mines of Egypt or to die in arenas, and the finest youths were reserved for Titus's triumph in Rome. Josephus counts 97,000 captives. Jerusalem was left trodden down and occupied by the Romans.",
      witnesses: "Josephus, Wars 6.9.2–3; Luke 21:24"
    },
    {
      id: "arch", n: 15, short: "Rome — Arch of Titus", lat: 41.8905, lon: 12.4885, labelOffset: [0, 30], labelH: "CENTER", labelV: "TOP", color: "#f3c969",
      name: "Rome — Arch of Titus & Spoils of the Temple", date: "AD 71 triumph · Arch dedicated c. AD 81",
      place: "Via Sacra, Roman Forum, Rome",
      sRef: "Luke 21:24; Revelation 18:9–19; Daniel 9:26",
      sQuote: "“Jerusalem shall be trodden down of the Gentiles, until the times of the Gentiles be fulfilled.” (Luke 21:24) · “The kings of the earth… shall bewail her, and lament for her, when they shall see the smoke of her burning.” (Rev 18:9)",
      sNote: "The Temple's treasures were carried off to Rome, where they are still carved in stone.",
      hText: "Titus celebrated his triumph in AD 71. The Arch of Titus, built for his triumph, still shows the artifacts taken from the Temple: the seven-branched lampstand (menorah) and the table of showbread. Other artifacts were taken to Rome and many were melted down. Tacitus tells us Titus did not view this as a great victory; he felt the catastrophe was so horrific that it must have been the judgment of the Jewish God.",
      witnesses: "Arch of Titus (Rome); Tacitus; Josephus, Wars 7.5; Bruce Gore"
    }
  ];
  var pinById = {};
  PINS.forEach(function (p) { pinById[p.id] = p; });

  // ------------------------------------------------------------------ routes
  // kind: roman (crimson), christian (emerald), refugee (amber)
  var ROUTES = [
    { id: "cestius-advance", kind: "roman", stage: "cestius", date: "Oct AD 66", label: "Cestius Gallus: Antioch → Jerusalem (Oct AD 66)",
      path: [[36.20, 36.16], [35.30, 35.95], [34.60, 35.60], [33.90, 35.50], [32.92, 35.08], [32.50, 34.89], [32.05, 34.95], [31.90, 35.05], [31.80, 35.18]] },
    { id: "cestius-retreat", kind: "roman", stage: "beth-horon", date: "Nov AD 66", label: "Roman retreat: Jerusalem → Beth-Horon (Nov AD 66)",
      path: [[31.79, 35.21], [31.83, 35.17], [31.876, 35.117], [31.95, 35.05]] },
    { id: "vespasian", kind: "roman", stage: "galilee", date: "AD 67–68", label: "Vespasian: 60,000 troops sweep south from Galilee (AD 67–68)",
      path: [[33.27, 35.20], [32.95, 35.30], [32.88, 35.50], [32.80, 35.59], [32.70, 35.57], [32.45, 35.45], [32.28, 35.20], [32.10, 35.25]] },
    { id: "titus", kind: "roman", stage: "siege", date: "April AD 70", label: "Titus: advance & siege of Jerusalem (April AD 70)",
      path: [[32.50, 34.89], [32.20, 34.95], [31.95, 35.05], [31.83, 35.15], [31.79, 35.20]] },
    { id: "spoils", kind: "roman", stage: "arch", date: "AD 70–71", label: "Temple spoils: Jerusalem → Caesarea → Rome (AD 70–71)", sea: true,
      path: [[31.778, 35.235], [32.05, 34.95], [32.50, 34.89], [33.50, 32.50], [35.00, 27.00], [36.50, 22.00], [37.50, 15.50], [41.89, 12.49]] },
    { id: "esc-pella", kind: "christian", stage: "escape", date: "Nov AD 66", label: "Christians → Pella, Transjordan (Nov AD 66)",
      path: [[31.778, 35.235], [31.95, 35.45], [32.20, 35.55], [32.45, 35.615]] },
    { id: "esc-idumea", kind: "christian", stage: "escape", date: "Nov AD 66", label: "Christians → Judean Wilderness & Idumea (Nov AD 66)",
      path: [[31.778, 35.235], [31.70, 35.30], [31.60, 35.25], [31.52, 35.11]] },
    { id: "esc-antioch", kind: "christian", stage: "escape", date: "Nov AD 66 – AD 67", label: "Christians → Antioch, Syria (Nov AD 66 – AD 67)",
      path: [[31.778, 35.235], [32.28, 35.19], [32.80, 35.00], [33.27, 35.20], [34.60, 35.60], [35.30, 35.95], [36.20, 36.16]] },
    { id: "esc-egypt", kind: "christian", stage: "escape", date: "Nov AD 66 – AD 67", label: "Christians → Egypt (Nov AD 66 – AD 67)",
      path: [[31.778, 35.235], [31.53, 34.85], [31.28, 34.25], [31.05, 33.40], [31.04, 32.30], [31.20, 29.92]] },
    { id: "ref-galilee", kind: "refugee", stage: "galilee", date: "AD 67", label: "Jewish refugees: Galilee → Jerusalem (AD 67)",
      path: [[32.90, 35.40], [32.60, 35.35], [32.28, 35.25], [32.00, 35.27], [31.80, 35.24]] },
    { id: "ref-judea", kind: "refugee", stage: "galilee", date: "AD 67–68", label: "Jewish refugees: Judean towns → Jerusalem (AD 67–68)",
      path: [[31.53, 35.10], [31.62, 35.15], [31.70, 35.20], [31.76, 35.23]] },
    { id: "ref-coast", kind: "refugee", stage: "galilee", date: "AD 67–68", label: "Jewish refugees: coastal plain → Jerusalem (AD 67–68)",
      path: [[31.95, 34.80], [31.87, 35.00], [31.80, 35.15], [31.775, 35.22]] }
  ];
  var ROUTE_COLORS = { roman: "#ef4444", christian: "#22c55e", refugee: "#f59e0b" };

  var SIEGE_RINGS = [
    { id: "ring-cestius", stage: "cestius", lat: 31.7767, lon: 35.2345, r: 1500, date: "Oct–Nov AD 66", label: "Jerusalem compassed with armies · Cestius Gallus (Oct–Nov AD 66)" },
    { id: "ring-titus", stage: "siege", lat: 31.7767, lon: 35.2345, r: 1900, date: "April–Aug AD 70", label: "Titus's siege ring & embankments (April–Aug AD 70)" }
  ];

  // ------------------------------------------------------------------ GS-289: Olivet Discourse fulfillment comparison
  // Matthew 24 · Mark 13 · Luke 21 — Scripture vs. AD 30–70 History. Zero outbound links.
  var OLIVET_BTN_LABEL = "Matt 24 · Mark 13 · Luke 21: Scripture vs. History";
  var OLIVET_ROWS = [
    {
      topic: "Temple Completely Leveled (“Not One Stone”)",
      refs: "Matt 24:1–2; Mark 13:1–2; Luke 21:5–6",
      quote: "“There shall not be left here one stone upon another, that shall not be thrown down.” (Matt 24:2)",
      hist: "On 9 Av (August) AD 70, Titus's Roman legions burned Herod's Temple and pried apart every stone to scrape out melted gold, leaving the platform leveled.",
      josephus: "Josephus watched the fire and wrote that the Temple “was now on fire every where,” and that Titus afterward ordered the whole city and the Temple “to be dug up to the foundations,” leaving only three towers and part of the western wall standing.",
      wit: "Josephus, Wars 6.4.5–7; 7.1.1"
    },
    {
      topic: "False Christs & False Prophets",
      refs: "Matt 24:5, 11, 24; Mark 13:6, 22; Luke 21:8",
      quote: "“Many shall come in my name, saying, I am Christ; and shall deceive many.” (Matt 24:5) · “Many false prophets shall rise, and shall deceive many.” (Matt 24:11)",
      hist: "Theudas, the Egyptian rebel (Acts 21:38), Simon Magus (Acts 8:9–10), and false prophets inside the besieged Temple promising miraculous deliverance.",
      josephus: "Josephus records a false prophet who told the people in the burning Temple to go up to the Temple court, where “they should receive miraculous signs of their deliverance”; about six thousand perished there in the flames.",
      wit: "Josephus, Antiquities 20.5.1, 8.6; Wars 6.5.2; Acts 8:9–10; 21:38"
    },
    {
      topic: "Wars, Rumors of Wars & Civil Upheaval",
      refs: "Matt 24:6–7; Mark 13:7–8; Luke 21:9–10",
      quote: "“Ye shall hear of wars and rumours of wars: see that ye be not troubled… but the end is not yet.” (Matt 24:6)",
      hist: "The First Jewish–Roman War (AD 66–70), brutal civil war among Zealot factions inside Jerusalem, and Rome's violent Year of the Four Emperors (AD 68–69: Galba, Otho, Vitellius, Vespasian).",
      josephus: "Josephus describes Jerusalem torn apart by rival factions who fought each other even while Rome was at the gates, and who burned the city's stored grain, bringing on the famine.",
      wit: "Josephus, Wars 4–5; Tacitus, Histories 1.2"
    },
    {
      topic: "Famines, Pestilences & Earthquakes",
      refs: "Matt 24:7; Mark 13:8; Luke 21:11",
      quote: "“There shall be famines, and pestilences, and earthquakes, in divers places.” (Matt 24:7)",
      hist: "Empire-wide famine under Claudius (Acts 11:28), devastating siege famine and plague in Jerusalem, and major earthquakes in Crete, Rome, Phrygia/Laodicea, Pompeii (AD 62), and Judea.",
      josephus: "Josephus, an eyewitness, describes the famine in such detail that people searched the sewers for food, and tells of Mary of Bethezuba, who killed and ate her own infant son (cf. Deut 28:53–57).",
      wit: "Josephus, Wars 5.10.2–3; 6.3.4; Tacitus, Annals 12.43, 14.27; Acts 11:28"
    },
    {
      topic: "“Sign of the Son of Man” & Heavenly Armies — Fearful Sights & Great Signs from Heaven",
      refs: "Matt 24:30; Luke 21:11, 25–27",
      quote: "“And fearful sights and great signs shall there be from heaven.” (Luke 21:11) · “And then shall appear the sign of the Son of man in heaven: and then shall all the tribes of the earth mourn, and they shall see the Son of man coming in the clouds of heaven with power and great glory.” (Matt 24:30; cf. Luke 21:25–27)",
      hist: "Before the Temple fell, a sword-shaped star stood over Jerusalem and a comet continued for a year. Before sunset, chariots and armored troops were seen fighting among the clouds and surrounding the cities over Judea. At midnight a great light shone around the altar and the Temple. The massive bronze Eastern Gate of the inner Temple opened by itself, and at Pentecost the priests heard a great voice saying, “Let us remove hence” — departing the Temple.",
      josephus: "The Jewish War 6.5.3 records these wonders in detail: a star resembling a sword stood over the city and a comet lasted a year; at the feast a light shone so brightly around the altar and the Temple that it seemed bright day; the eastern gate of the inner court, made of brass and so heavy that twenty men could barely shut it, opened of its own accord about the sixth hour of the night; before sunset chariots and troops in armor were seen running about among the clouds and surrounding the cities; and at Pentecost the priests heard a great voice saying, “Let us remove hence.” Tacitus independently corroborates this in Histories 5.13: armies were seen clashing in the sky, the Temple doors suddenly flew open, and a voice greater than human was heard saying the gods were departing.",
      wit: "Josephus, The Jewish War 6.5.3; Tacitus, Histories 5.13"
    },
    {
      topic: "Persecution Before Synagogues, Kings & Governors",
      refs: "Matt 24:9; Mark 13:9–13; Luke 21:12–17",
      quote: "“They shall lay their hands on you, and persecute you, delivering you up to the synagogues, and into prisons, being brought before kings and rulers for my name's sake.” (Luke 21:12)",
      hist: "Apostles flogged in synagogues, James executed by Herod Agrippa (Acts 12:2), Paul tried before Gallio, Felix, Festus, Agrippa, and Nero, and Nero's AD 64 persecution in Rome.",
      josephus: "Josephus records that the high priest Ananus had James, “the brother of Jesus, who was called Christ,” and others stoned in Jerusalem (c. AD 62).",
      wit: "Acts 5:40; 12:2; 18–26; Tacitus, Annals 15.44; Josephus, Antiquities 20.9.1"
    },
    {
      topic: "Gospel Preached in All the Roman World (Oikoumene)",
      refs: "Matt 24:14; Mark 13:10",
      quote: "“And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come.” (Matt 24:14)",
      hist: "Before AD 70, Paul explicitly testified that the Gospel had already been proclaimed to “every creature which is under heaven” and “in all the world.”",
      note: "The “end” that followed was the end of the Temple age in AD 70, not the end of the physical world.",
      wit: "Colossians 1:6, 23; Romans 1:8; 10:18; 16:26"
    },
    {
      topic: "Jerusalem Surrounded by Armies — Flight to the Mountains",
      refs: "Matt 24:15–20; Mark 13:14–18; Luke 21:20–22",
      quote: "“When ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh. Then let them which are in Judaea flee to the mountains.” (Luke 21:20–21)",
      hist: "In November AD 66, Roman general Cestius Gallus surrounded Jerusalem and then inexplicably withdrew; remembering Jesus's warning, Jerusalem's Christians fled across the Jordan to Pella and survived.",
      josephus: "Josephus writes that Cestius, “without any just occasion in the world,” suddenly withdrew from the siege, and that afterward “many of the most eminent of the Jewish people swam away from the city, as from a ship when it was going to sink.”",
      wit: "Eusebius, Church History 3.5.3; Josephus, Wars 2.19.4–7"
    },
    {
      topic: "Great Tribulation, Days of Vengeance & Captivity",
      refs: "Matt 24:21; Mark 13:19; Luke 21:22–24",
      quote: "“For then shall be great tribulation, such as was not since the beginning of the world to this time, no, nor ever shall be.” (Matt 24:21) · “They shall fall by the edge of the sword, and shall be led away captive into all nations.” (Luke 21:24)",
      hist: "During Titus's siege, 1,100,000 perished by sword, famine, and fire, 97,000 were marched into slavery across the empire, and Jerusalem was trampled by Gentiles.",
      josephus: "Josephus calls the city's suffering unmatched: “no other city ever suffered such miseries, nor did any age ever breed a generation more fruitful in wickedness.” He gives the totals of 1,100,000 dead and 97,000 captives.",
      wit: "Josephus, Wars 5.10.5; 6.9.3"
    },
    {
      topic: "“This Generation Shall Not Pass”",
      refs: "Matt 24:34; Mark 13:30; Luke 21:32",
      quote: "“Verily I say unto you, This generation shall not pass, till all these things be fulfilled.” (Matt 24:34)",
      hist: "Jesus spoke the Olivet Discourse in AD 30; the Temple fell in AD 70 — exactly 40 years, matching the biblical span of one generation.",
      note: "The disciples asked about the Temple buildings in front of them (Matt 24:1–3), and Jesus answered about those very buildings within their own generation.",
      wit: "Numbers 32:13; Hebrews 3:9–10; Josephus, Wars 6.4"
    }
  ];

  function olivetButtonHtml(extraClass) {
    return '<button type="button" class="fj-olivet-btn' + (extraClass ? " " + extraClass : "") + '" data-fj-olivet-open="1" title="Olivet Discourse: Destruction of the Temple (AD 70), Not a Future Tribulation">&#128220; ' + esc(OLIVET_BTN_LABEL) + '</button>';
  }

  function olivetHtml() {
    var out = [];
    out.push('<div class="fjo-content">');
    out.push('<div class="fjo-banner">');
    out.push('<div class="fjo-banner-title">Olivet Discourse: Destruction of the Temple (AD 70), Not a Future Tribulation</div>');
    out.push('<p>Jesus spoke Matthew 24, Mark 13, and Luke 21 directly in answer to the disciples admiring Herod&rsquo;s Temple (<b>Matt 24:1&ndash;3; Mark 13:1&ndash;4; Luke 21:5&ndash;7</b>). He explicitly sealed the timeframe: <q>This generation shall not pass, till all these things be fulfilled</q> (<b>Matt 24:34; Mark 13:30; Luke 21:32</b>). Spoken in <b>AD 30</b> and fulfilled in <b>AD 70</b> &mdash; <b>40 years</b>, one biblical generation.</p>');
    out.push('<p class="fjo-parallel"><b>Key Gospel parallel:</b> <b>Luke 21:20</b> explicitly defines <b>Matthew 24:15 / Mark 13:14&rsquo;s</b> &ldquo;abomination of desolation&rdquo; as <q>when ye shall see Jerusalem compassed with armies</q> &mdash; the Roman legions surrounding Jerusalem in AD 66&ndash;70.</p>');
    out.push('<p class="fjo-gore"><b>Bruce Gore &mdash; Apocalypse in Space and Time:</b> Gore reads the Olivet Discourse and Revelation together in their first-century setting. The disciples&rsquo; question was about the Temple they were looking at, and Jesus answered that it would fall within that generation &mdash; fulfilled when Rome destroyed Jerusalem and the Temple in AD 70, not in a distant future tribulation.</p>');
    out.push('</div>');
    out.push('<div class="fjo-table-wrap"><table class="fjo-table"><thead><tr><th>Prophecy Topic</th><th>&#128220; Scripture (Matt 24 · Mark 13 · Luke 21)</th><th>&#127963; What Actually Happened (AD 30&ndash;70 + Eyewitnesses)</th></tr></thead><tbody>');
    OLIVET_ROWS.forEach(function (r, i) {
      out.push('<tr>' +
        '<td class="fjo-topic" data-label="Prophecy Topic"><span class="fjo-num">' + (i + 1) + '</span>' + esc(r.topic) + '</td>' +
        '<td class="fjo-scripture" data-label="Scripture (Matt 24 · Mark 13 · Luke 21)"><div class="fjo-refs">' + esc(r.refs) + '</div><div class="fjo-quote">' + esc(r.quote) + '</div></td>' +
        '<td class="fjo-history" data-label="What Actually Happened (AD 30–70 + Eyewitnesses)"><div>' + esc(r.hist) + '</div>' +
          (r.josephus ? '<div class="fjo-josephus"><b>Eyewitness account:</b> ' + esc(r.josephus) + '</div>' : "") +
          (r.note ? '<div class="fjo-josephus fjo-context"><b>Context:</b> ' + esc(r.note) + '</div>' : "") +
          '<div class="fjo-wit"><b>Witnesses:</b> ' + esc(r.wit) + '</div></td>' +
        '</tr>');
    });
    out.push('</tbody></table></div>');
    out.push('<div class="fjo-foot">Josephus, a Jewish commander who surrendered to Rome and witnessed the siege, recorded these events in <i>The Jewish War</i> and <i>The Antiquities of the Jews</i>. Framing follows Bruce Gore&rsquo;s <i>Apocalypse in Space and Time</i> and his lectures on the Fall of Jerusalem.</div>');
    out.push('</div>');
    return out.join("");
  }

  var olivetPanel = null;
  var olivetZ = 2700;
  var olivetSources = {};

  function makeOlivetDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    handle.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select, label, a")) return;
      if (panel.classList.contains("is-full")) return;
      dragging = true;
      panel.classList.add("is-dragged");
      panel.style.zIndex = String(++olivetZ);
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

  function setMinState(panel, min) {
    panel.classList.toggle("is-min", min);
    var b = panel.querySelector(".fjo-min");
    if (b) {
      b.innerHTML = min ? "+" : "&minus;";
      b.title = min ? "Restore" : "Minimize";
      b.setAttribute("aria-label", min ? "Restore" : "Minimize");
    }
  }

  function openOlivet() {
    if (!olivetPanel) {
      var el = document.createElement("section");
      el.className = "fjo-panel";
      el.id = "fjo-panel";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", "Olivet Discourse Fulfillment Comparison");
      el.innerHTML =
        '<header class="fjo-head">' +
          '<div class="fjo-title">Olivet Discourse Fulfillment Comparison (Matthew 24 · Mark 13 · Luke 21 &mdash; Scripture vs. AD 30&ndash;70 History)</div>' +
          '<div class="fjo-ctrls">' +
            '<button type="button" class="fjo-icon-btn fjo-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
            '<button type="button" class="fjo-icon-btn fjo-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
            '<button type="button" class="fjo-icon-btn fjo-close" title="Close" aria-label="Close">&times;</button>' +
          '</div>' +
        '</header>' +
        '<div class="fjo-body">' + olivetHtml() + '</div>';
      document.body.appendChild(el);
      makeOlivetDraggable(el, el.querySelector(".fjo-head"));
      el.addEventListener("mousedown", function () { el.style.zIndex = String(++olivetZ); });
      el.querySelector(".fjo-min").addEventListener("click", function () {
        el.classList.remove("is-full");
        setMinState(el, !el.classList.contains("is-min"));
      });
      el.querySelector(".fjo-full").addEventListener("click", function () {
        setMinState(el, false);
        el.classList.toggle("is-full");
      });
      el.querySelector(".fjo-close").addEventListener("click", function () { closeOlivet(); });
      olivetPanel = el;
    }
    olivetPanel.classList.remove("is-hidden");
    setMinState(olivetPanel, false);
    olivetPanel.style.zIndex = String(++olivetZ);
    var body = olivetPanel.querySelector(".fjo-body");
    if (body) body.scrollTop = 0;
    syncLaunch();
  }

  function closeOlivet() {
    if (!olivetPanel) return;
    olivetPanel.classList.add("is-hidden");
    olivetPanel.classList.remove("is-full");
    setMinState(olivetPanel, false);
    syncLaunch();
  }

  function anyOlivetSource() { return Object.keys(olivetSources).some(function (k) { return olivetSources[k]; }); }

  function syncLaunch() {
    var btn = document.getElementById("fj-olivet-launch");
    var show = anyOlivetSource() && (!olivetPanel || olivetPanel.classList.contains("is-hidden"));
    if (!show) { if (btn) btn.hidden = true; return; }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "fj-olivet-launch";
      btn.className = "fj-olivet-btn fj-olivet-launch";
      btn.setAttribute("data-fj-olivet-open", "1");
      btn.innerHTML = "&#128220; " + esc(OLIVET_BTN_LABEL);
      btn.title = "Olivet Discourse: Destruction of the Temple (AD 70), Not a Future Tribulation";
      document.body.appendChild(btn);
    }
    btn.hidden = false;
  }

  function setOlivetSource(key, on) {
    olivetSources[key] = !!on;
    if (!anyOlivetSource()) closeOlivet();
    syncLaunch();
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-fj-olivet-open]") : null;
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    openOlivet();
  });

  // ------------------------------------------------------------------ card HTML
  function cardHtml(p, opts) {
    opts = opts || {};
    var out = [];
    out.push('<div class="fj-card' + (p.highlight ? " is-highlight" : "") + '">');
    out.push('<div class="fj-top"><span class="fj-step">Stage ' + p.n + ' of ' + PINS.length + '</span><span class="fj-date">' + esc(p.date) + '</span></div>');
    if (p.highlight && opts.badge !== false) out.push('<div class="fj-highlight-badge">&#9733; Highlight: ' + esc(p.highlight) + '</div>');
    out.push('<div class="fj-place">' + esc(p.place) + '</div>');
    out.push('<div class="fj-olivet-row">' + olivetButtonHtml() + '</div>');
    if (p.dating) {
      out.push('<div class="fj-dating"><div class="fj-dating-title">Dating of Revelation — two views: Nero (c. AD 65–66) vs. Domitian (c. AD 95–96)</div><div class="fj-dating-grid">' +
        p.dating.map(function (d) { return '<div class="fj-dating-box"><b>' + esc(d[0]) + '</b><span>' + esc(d[1]) + '</span></div>'; }).join("") + '</div></div>');
    }
    out.push('<div class="fj-compare">');
    out.push('<div class="fj-box fj-scripture"><div class="fj-box-title">&#128220; What Scripture Said</div><div class="fj-ref">' + esc(p.sRef) + '</div><div class="fj-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="fj-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="fj-box fj-history"><div class="fj-box-title">&#127963; What Happened (Historical Fulfillment)</div><div class="fj-hdate">' + esc(p.date) + '</div><div class="fj-htext">' + esc(p.hText) + '</div><div class="fj-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    if (opts.nav !== false) {
      out.push('<div class="fj-nav">' + PINS.map(function (q) {
        return '<button type="button" class="fj-nav-btn' + (q.id === p.id ? " is-current" : "") + (q.highlight ? " is-hl" : "") + '" data-fj-jump="' + q.id + '" title="' + esc(q.name + " · " + q.date) + '">' + q.n + '</button>';
      }).join("") + '</div>');
    }
    out.push('<div class="fj-legend"><span><i style="background:#ef4444"></i>Roman advances</span><span><i style="background:#22c55e"></i>Christian escape routes</span><span><i style="background:#f59e0b"></i>Refugees into Jerusalem</span></div>');
    out.push('<span class="fj-credit">' + esc(CREDIT) + '</span>');
    out.push('</div>');
    return out.join("");
  }


  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".fj-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "fj-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("fj-pin-minimized");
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


  // ------------------------------------------------------------------ GS-292: stop the scroll squash
  // The shared full-screen-button script (fullscreen-popups.js) adds inline padding-right to any
  // element inside #selected that passes under its button. Tall wrappers such as .fj-card always
  // reach into that top strip, and each nested block that scrolls up into the strip gets its own
  // extra padding, so the text narrowed step by step while scrolling. On globalbiblehistory.app the
  // pin card body starts below the button row, so that clearance is not needed: ignore those
  // inline padding-right writes inside #selected and keep the stylesheet padding.
  (function guardSelectedPadding() {
    var proto = root.CSSStyleDeclaration && root.CSSStyleDeclaration.prototype;
    if (!proto || proto.__gbhPadGuard) return;
    var origSet = proto.setProperty;
    var origRemove = proto.removeProperty;
    function inSelected(decl) {
      var card = document.getElementById("selected");
      if (!card) return false;
      if (decl === card.style) return true;
      var all = card.getElementsByTagName("*");
      for (var i = 0; i < all.length; i++) if (all[i].style === decl) return true;
      return false;
    }
    proto.setProperty = function (prop, value, priority) {
      try {
        if (String(prop).toLowerCase() === "padding-right" && inSelected(this)) {
          origRemove.call(this, "padding-right");
          return;
        }
      } catch (_) {}
      return origSet.apply(this, arguments);
    };
    proto.__gbhPadGuard = true;
  })();

  function clearSelectedPadding() {
    var card = document.getElementById("selected");
    if (!card) return;
    if (card.style.getPropertyPriority("padding-right") === "important") card.style.removeProperty("padding-right");
    var all = card.querySelectorAll("[style*='padding-right']");
    for (var i = 0; i < all.length; i++) {
      if (all[i].style.getPropertyPriority("padding-right") === "important") all[i].style.removeProperty("padding-right");
    }
  }

  // ------------------------------------------------------------------ map layer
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
    var item = { lat: p.lat, lon: p.lon, name: p.name + " · " + p.date, fjId: p.id, xlKey: key, xl: true, layer: "xl:" + key, kind: "Fall of Jerusalem & First Jewish–Roman War (AD 64–70)" };
    var col = Cesium.Color.fromCssColorString(p.color);
    var e = addEnt(key, {
      name: item.name,
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      point: { pixelSize: p.highlight ? 16 : 12, color: col, outlineColor: p.highlight ? Cesium.Color.fromCssColorString("#fde68a") : Cesium.Color.WHITE, outlineWidth: p.highlight ? 3 : 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: {
        text: p.n + ". " + (p.short || p.name) + " (" + p.date + ")",
        font: (p.highlight ? "bold 12px" : "600 11px") + " system-ui, sans-serif",
        fillColor: p.highlight ? Cesium.Color.fromCssColorString("#fde68a") : Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.3e6),
        pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2.0e5, 1.0, 6.0e6, 0.7)
      }
    });
    if (e) e._xl = item;
    var numE = addEnt(key, {
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 12px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -12), verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(1.3e6, 4.0e7) }
    });

    if (e && e.label) e._xlLabel = true;
    return item;
  }

  function drawRoute(key, r, upTo) {
    var Cesium = root.Cesium;
    var pts = r.path;
    if (upTo != null && upTo < 1) pts = slicePath(r.path, upTo);
    if (pts.length < 2) return;
    var flat = [];
    pts.forEach(function (pt) { flat.push(pt[1], pt[0]); });
    var col = Cesium.Color.fromCssColorString(ROUTE_COLORS[r.kind]).withAlpha(0.92);
    addEnt(key, {
      name: r.label,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(flat),
        width: r.kind === "roman" ? 7 : 6,
        clampToGround: true,
        material: r.sea ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 16 }) : new Cesium.PolylineArrowMaterialProperty(col)
      }
    });
  }

  function slicePath(path, f) {
    // return path up to fraction f of its total length
    var seg = [], total = 0, i;
    for (i = 1; i < path.length; i++) { var d = dist(path[i - 1], path[i]); seg.push(d); total += d; }
    var target = total * Math.max(0, Math.min(1, f));
    var out = [path[0]], acc = 0;
    for (i = 1; i < path.length; i++) {
      if (acc + seg[i - 1] <= target) { out.push(path[i]); acc += seg[i - 1]; }
      else {
        var k = seg[i - 1] ? (target - acc) / seg[i - 1] : 0;
        out.push([path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k]);
        break;
      }
    }
    return out;
  }
  function dist(a, b) { var dy = a[0] - b[0], dx = (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy); }

  function drawRing(key, ring) {
    var Cesium = root.Cesium;
    addEnt(key, {
      name: ring.label,
      position: Cesium.Cartesian3.fromDegrees(ring.lon, ring.lat),
      ellipse: {
        semiMajorAxis: ring.r, semiMinorAxis: ring.r,
        material: Cesium.Color.fromCssColorString("#ef4444").withAlpha(0.12),
        outline: true, outlineColor: Cesium.Color.fromCssColorString("#ef4444"), outlineWidth: 3, height: 0
      }
    });
  }

  function clearKey(key) {
    var list = entsByKey[key] || [];
    var v = viewer();
    list.forEach(function (e) { if (v) { try { v.entities.remove(e); } catch (_) {} } });
    delete entsByKey[key];
  }

  function flyOverview() {
    var v = viewer();
    if (!v || !root.Cesium || root.__gsaTimelineStepping) return;
    try {
      v.camera.cancelFlight();
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(25.0, 33.6, 3600000),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 1.4
      });
    } catch (_) {}
  }

  function openPin(id) {
    var p = pinById[id];
    if (!p) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      ensureMinButton();
      card.classList.remove("fj-pin-minimized");
      body.innerHTML = "<strong>" + esc(p.name) + " · " + esc(p.date) + "</strong>" + cardHtml(p);
      card.hidden = false;
      card.classList.add("is-open");
    }
    var v = viewer();
    if (v && root.Cesium) {
      var jerusalem = p.lon > 34 && p.lon < 36 && p.lat > 31 && p.lat < 32.2;
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(p.lon + (jerusalem ? 0.004 : 0), p.lat - (jerusalem ? 0.004 : 0.3), jerusalem ? 9000 : 500000),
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
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-fj-jump]") : null;
      if (!b) return;
      ev.preventDefault();
      openPin(b.getAttribute("data-fj-jump"));
    });
  }


  // GS-292: open Stage 1 of 15 (Rome - Great Fire & Nero's Persecution, July AD 64) when the layer turns on.
  var firstPinTimer = null;
  function openFirstPinSoon(key) {
    if (firstPinTimer) clearTimeout(firstPinTimer);
    firstPinTimer = setTimeout(function () {
      firstPinTimer = null;
      if (!activeKeys[key] || root.__gsaTimelineStepping) return;
      var first = null;
      for (var i = 0; i < PINS.length; i++) if (PINS[i].n === 1) { first = PINS[i]; break; }
      if (!first) first = PINS[0];
      if (!first) return;
      openPin(first.id);
      var body = document.getElementById("selected-body");
      if (body) body.scrollTop = 0;
      clearSelectedPadding();
    }, 60);
  }

  function closeFjPopup() {
    if (firstPinTimer) { clearTimeout(firstPinTimer); firstPinTimer = null; }
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || card.hidden) return;
    if (!body.querySelector(".fj-card")) return;
    var close = card.querySelector("#selected-close");
    if (close) close.click();
    if (!card.hidden) {
      card.hidden = true;
      card.classList.remove("is-open", "fj-pin-minimized", "gsa-popup-fs");
      body.innerHTML = "";
    }
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api && typeof api.viewer === "function" ? api.viewer() : root.viewer;
      bindClicks();
      activeKeys[Lr.key] = true;
      clearKey(Lr.key);
      PINS.forEach(function (p) { drawPin(Lr.key, p); });
      ROUTES.forEach(function (r) { drawRoute(Lr.key, r); });
      SIEGE_RINGS.forEach(function (r) { drawRing(Lr.key, r); });
      s.count = PINS.length;
      setOlivetSource(Lr.key, true);
      flyOverview();
      // GS-292: turning the layer on starts on Stage 1 of 15 with its popup text open.
      if (!root.__gsaTimelineStepping) openFirstPinSoon(Lr.key);
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
      return { fj: true, count: PINS.length };
    },
    remove: function (Lr, s, api) {
      delete activeKeys[Lr.key];
      setOlivetSource(Lr.key, false);
      clearKey(Lr.key);
      // GS-292: turning the layer off closes the Fall of Jerusalem popup it opened.
      if (!Object.keys(activeKeys).length) closeFjPopup();
      if (api && api.removePins) { try { api.removePins(Lr); } catch (_) {} }
      var v = viewer();
      if (v && v.scene.requestRender) v.scene.requestRender();
    },
    popupHtml: function (item) {
      var p = pinById[item.fjId];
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
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleFallJerusalem = {
    pins: PINS, routes: ROUTES, rings: SIEGE_RINGS, pinById: pinById,
    cardHtml: cardHtml, slicePath: slicePath, routeColors: ROUTE_COLORS, mapKeys: MAP_KEYS,
    credit: CREDIT, esc: esc, openPin: openPin,
    openOlivet: openOlivet, closeOlivet: closeOlivet, setOlivetSource: setOlivetSource, olivetButtonHtml: olivetButtonHtml, olivetRows: OLIVET_ROWS
  };
})(window);
