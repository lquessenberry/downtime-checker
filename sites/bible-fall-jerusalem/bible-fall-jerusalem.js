/* globalbiblehistory.app only — Fall of Jerusalem & First Jewish–Roman War (AD 64–74) (GS-275, expanded GS-297).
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
      name: "Fall of Jerusalem & First Jewish–Roman War (AD 64–74)",
      group: "bible-prophecy",
      sub: "Matthew 24, Luke 21 & Revelation · AD 64–81",
      color: "#ef4444"
    },
    {
      key: "fj-era6-fall-jerusalem",
      name: "Fall of Jerusalem & First Jewish–Roman War (AD 64–74)",
      group: "bible-era-6",
      sub: "Early Church & Revelation",
      color: "#ef4444"
    }
  ];
  var DESC = "Dated pins from Nero's persecution (July AD 64) through the Roman–Jewish War battles (Jotapata, Tarichaeae, Mount Tabor, Gamla), the Jerusalem civil war and false messiahs, the Arch of Titus, Machaerus (AD 72) and Masada (AD 73–74). Every pin pairs What Scripture Said with What Happened (Historical Fulfillment) from Bruce Gore's lectures, naming Josephus, Tacitus, Eusebius and the Arch of Titus. Crimson Roman advances, emerald Christian escape routes, amber refugee inflow.";
  var CREDIT = "Sources: Bruce Gore lectures; Josephus, Wars of the Jews; Tacitus, Histories; Eusebius, Church History 3.5.3. Zero outbound links.";

  LAYER_DEFS.forEach(function (def) {
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: def.color, count: 23, desc: DESC, credit: CREDIT });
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
      id: "false-messiahs", n: 3, short: "★ False Messiahs — Claiming to Be Christ", lat: 31.79, lon: 35.256, labelOffset: [140, -60], labelH: "LEFT", labelV: "BOTTOM", color: "#facc15", highlight: "False Christs & False Prophets",
      name: "False Messiahs & People Claiming to Be Christ", date: "AD 30–70",
      place: "Judea, Samaria, the wilderness & Jerusalem",
      sRef: "Matthew 24:4–5, 11, 23–26; Mark 13:5–6, 21–22; Luke 21:8",
      sQuote: "“Take heed that no man deceive you. For many shall come in my name, saying, I am Christ; and shall deceive many.” (Matt 24:4–5) · “And many false prophets shall rise, and shall deceive many.” (Matt 24:11) · “Then if any man shall say unto you, Lo, here is Christ, or there; believe it not. For there shall arise false Christs, and false prophets, and shall shew great signs and wonders.” (Matt 24:23–24)",
      sNote: "The first warning of the Olivet Discourse: false messiahs and false prophets would arise before the end of the Temple.",
      hText: "Between Jesus's words in AD 30 and the fall of the Temple in AD 70, a series of men drew followers by claiming to be a deliverer or a prophet sent by God. They are listed below, beside the prophecy.",
      people: [
        ["Theudas (c. AD 44–46)", "Claimed to be a prophet and promised to part the Jordan; the Roman procurator Fadus sent cavalry and killed him and many of his followers. Acts 5:36: “Theudas, boasting himself to be somebody… and all… were scattered.” Josephus, Antiquities 20.5.1."],
        ["Simon Magus", "In Samaria he “gave out that himself was some great one,” and the people said, “This man is the great power of God” (Acts 8:9–10)."],
        ["The Egyptian false prophet (c. AD 54)", "Led thousands into the wilderness and toward the Mount of Olives, promising that the walls of Jerusalem would fall at his command. Acts 21:38: “Art not thou that Egyptian, which… leddest out into the wilderness four thousand men that were murderers?” Josephus, Wars 2.13.5."],
        ["Menahem ben Judah (AD 66)", "Son of Judas the Galilean, seized Masada, armed his followers, and came to Jerusalem “like a king,” dressed in royal robes, before rival rebels killed him. Josephus, Wars 2.17.8–9."],
        ["False prophets inside the burning Temple (August AD 70)", "A false prophet announced that God commanded the people to go up to the Temple, where they would receive miraculous signs of deliverance; about six thousand, mostly women and children, perished in the flames of the Temple cloister. Josephus, Wars 6.5.2."],
      ],
      witnesses: "Acts 5:36; 8:9–10; 21:38; Josephus, Antiquities 20.5.1; Wars 2.13.5; 2.17.8–9; 6.5.2"
    },
    {
      id: "caesarea", n: 4, short: "Caesarea — Spark of Revolt", lat: 32.5000, lon: 34.8910, color: "#f97316",
      name: "Caesarea Maritima — Spark of Revolt & Corrupt Procurators", date: "AD 64–66",
      place: "Caesarea Maritima · Roman provincial capital of Judea",
      sRef: "Matthew 24:6–7; Mark 13:7–8",
      sQuote: "“And ye shall hear of wars and rumours of wars: see that ye be not troubled: for all these things must come to pass, but the end is not yet. For nation shall rise against nation, and kingdom against kingdom.” (Matt 24:6–7)",
      sNote: "Jesus warned of rising wars and upheaval before the end of the Temple age.",
      hText: "A string of corrupt Roman procurators (governors) pushed the Jewish people toward hostility with Rome, and Judea was deeply polarized between moderates and the militant Zealots. Gessius Florus, procurator AD 64–66, drove Israel to the boiling point. In the fall of AD 66 a few incidents in Caesarea spread to Jerusalem, and open revolt broke out.",
      witnesses: "Josephus, Wars 2.14; Tacitus, Histories 5.9–10; Bruce Gore, “The Fall of Jerusalem and the Apocalypse”"
    },
    {
      id: "florus", n: 5, short: "Temple Treasury — Florus's Raid", lat: 31.7775, lon: 35.2345, labelOffset: [-120, -70], labelH: "RIGHT", labelV: "BOTTOM", color: "#ef4444",
      name: "Jerusalem Temple Treasury — Florus's Raid & 3,600 Slain", date: "May AD 66",
      place: "Temple Mount, Jerusalem",
      sRef: "Matthew 23:37–38; Luke 21:22; Matthew 24:15",
      sQuote: "“Behold, your house is left unto you desolate.” (Matt 23:38) · “For these be the days of vengeance, that all things which are written may be fulfilled.” (Luke 21:22)",
      sNote: "The Temple itself became the scene of sacrilege and bloodshed as the “days of vengeance” drew near.",
      hText: "Florus plundered the Temple treasury, taking money from it, and in AD 66 gratuitously killed about 3,600 peaceful Jewish citizens, a reign of terror. His actions gave the Zealots growing support. The Jewish people drove the Roman garrison out of Jerusalem, and Herod Agrippa II, the seventh and last of the Herods, and Bernice were forced to flee to Rome, where they lived out their days.",
      witnesses: "Tacitus (the Temple plunder, noted by Gore as coming from the Roman historian); Josephus, Wars 2.14–15; Bruce Gore"
    },
    {
      id: "cestius", n: 6, short: "★ Jerusalem Surrounded — Cestius Gallus", lat: 31.7700, lon: 35.2230, labelOffset: [-130, -10], labelH: "RIGHT", labelV: "CENTER", color: "#dc2626", highlight: "Jerusalem Surrounded",
      name: "Jerusalem Surrounded — Cestius Gallus's 6-Day Siege & Mysterious Withdrawal", date: "Oct–Nov AD 66",
      place: "Jerusalem · Roman siege lines around the city",
      sRef: "Luke 21:20–21; Matthew 24:15–16",
      sQuote: "“And when ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh. Then let them which are in Judaea flee to the mountains; and let them which are in the midst of it depart out.” (Luke 21:20–21)",
      sNote: "Jesus gave the sign: Jerusalem surrounded by armies. Matthew 24:15–16 adds, “When ye therefore shall see the abomination of desolation… flee into the mountains.”",
      hText: "Cestius Gallus, the Roman governor of Syria, marched south and put Jerusalem under siege. He had the city locked up tight and looked ready to starve it out. Then, after 6 days, for reasons that remain a historical mystery, he withdrew and his forces left with him. The Zealots took the withdrawal as divine intervention.",
      signBox: "Cestius Gallus's sudden, unexplained withdrawal from Jerusalem in November AD 66 was the exact sign Jesus foretold — “when ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh. Then let them which are in Judaea flee to the mountains” (Luke 21:20–21; Matt 24:15–16). When the surrounding army left, Jerusalem's Christians had their open window to flee across the Jordan to Pella — right as the Jewish rebels chased and ambushed Gallus's retreating legion (XII Fulminata) at Beth-Horon, and before Vespasian (AD 67) and Titus (AD 70) returned.",
      witnesses: "Josephus, Wars 2.19; Eusebius, Church History 3.5.3; Bruce Gore"
    },
    {
      id: "beth-horon", n: 7, short: "Beth-Horon — Defeat of Cestius", lat: 31.8760, lon: 35.1170, color: "#b91c1c",
      name: "Beth-Horon — Zealot Ambush & Defeat of Cestius Gallus", date: "November AD 66",
      place: "Pass of Beth-Horon, northwest of Jerusalem",
      sRef: "Matthew 24:6, 15–16; Luke 21:20–22",
      sQuote: "“Ye shall hear of wars and rumours of wars… but the end is not yet.” (Matt 24:6) · “Then let them which be in Judaea flee into the mountains.” (Matt 24:16)",
      sNote: "The Zealot victory convinced Jerusalem that God would fight for Israel; the Christians read the same events as the warning to flee.",
      hText: "The Zealots mustered forces, chased the retreating Romans, and won a conspicuous victory at the Battle of Beth-Horon, leaving several thousand Roman bodies in the pass. Rome\'s Twelfth Legion, Legio XII Fulminata (armed with lightning), bore the brunt of the retreat: Josephus counts about 5,300 Roman infantry and 380 cavalry killed, nearly 6,000 Roman troops, and records that the Jews captured the legion\'s eagle standard, a humiliation Rome rarely suffered. The moderates in Jerusalem were fully discredited and the militant Zealots took control, locking the city into revolt. This pause, while the Zealots pursued Gallus, opened the window for the Christians to escape.",
      witnesses: "Josephus, Wars 2.19.8–9 (XII Fulminata, the eagle, about 5,300 foot and 380 horse lost); Bruce Gore"
    },
    {
      id: "escape", n: 8, short: "★ Christians Leaving Before Rome Returned", lat: 31.7860, lon: 35.2470, labelOffset: [130, 30], labelH: "LEFT", labelV: "CENTER", color: "#22c55e", highlight: "Christians Leaving Before Rome Returned",
      name: "Christians Leaving Before Rome Returned — Flight from Jerusalem", date: "Nov AD 66 – AD 67",
      place: "Jerusalem → Pella (Transjordan), Judean Wilderness & Idumea, Antioch (Syria), Egypt",
      sRef: "Luke 21:20–21; Matthew 24:16–20; Revelation 18:4; Luke 23:28–30",
      sQuote: "“When ye shall see Jerusalem compassed with armies… then let them which are in Judaea flee to the mountains.” (Luke 21:20–21) · “Pray ye that your flight be not in the winter, neither on the sabbath day.” (Matt 24:20) · “Come out of her, my people, that ye be not partakers of her sins.” (Rev 18:4)",
      sNote: "Jesus told His followers to flee the moment they saw Jerusalem surrounded. The command seemed impossible until the besieging army unexpectedly left.",
      hText: "The Christians in Jerusalem remembered Jesus' words from the Olivet Discourse. They saw Jerusalem surrounded by armies, and then, for no apparent reason, the armies left. Every last one of them left town before Rome returned under Vespasian and Titus. Many went north toward Syria and Antioch, most went south into the Judean Wilderness and Idumea, some went into Egypt, and the church settled at Pella across the Jordan. At the same time, thousands of Jewish refugees fled into Jerusalem, believing it would be safe. The Christians escaped the horrific savagery unleashed on Jerusalem over the next several years.",
      witnesses: "Eusebius, Church History 3.5.3; Josephus, Wars 2.19.6–7; Bruce Gore (both lectures)",
      signBox: "The sign was Cestius Gallus. His sudden, unexplained withdrawal from Jerusalem in November AD 66 was exactly what Jesus foretold in Luke 21:20–21 and Matthew 24:15–16 — Jerusalem compassed with armies, then the chance to flee. While the Jewish rebels chased Gallus's retreating legion and ambushed it at Beth-Horon, the Christians left Jerusalem and crossed the Jordan to Pella, before Vespasian returned in AD 67 and Titus came back in AD 70.",
    },
    {
      id: "signs", n: 9, short: "★ Sign of the Son of Man in the Sky", lat: 31.7805, lon: 35.2420, labelOffset: [130, -20], labelH: "LEFT", labelV: "CENTER", color: "#facc15", highlight: "Sign of the Son of Man in the Sky",
      name: "Heavenly Signs & the Sign of the Son of Man in the Sky", date: "AD 66 – spring AD 70",
      place: "Sky over Jerusalem & Herod's Temple",
      sRef: "Matthew 24:29–30; Mark 13:24–26; Luke 21:11, 25–27",
      sQuote: "“And there shall be… fearful sights and great signs shall there be from heaven.” (Luke 21:11) · “And there shall be signs in the sun, and in the moon, and in the stars… And then shall appear the sign of the Son of man in heaven: and then shall all the tribes of the earth mourn, and they shall see the Son of man coming in the clouds of heaven with power and great glory.” (Luke 21:25–27; cf. Matt 24:29–30)",
      sNote: "Jesus foretold fearful sights and great signs from heaven, and the sign of the Son of man appearing in heaven.",
      hText: "Josephus and Tacitus both record wonders seen over Jerusalem before its fall: a star resembling a sword stood over the city and a comet continued for a year; at Passover a great light shone around the altar and the Temple at night so that it seemed bright day; the massive brass eastern gate of the inner Temple, which took twenty men to shut, opened of its own accord; before sunset, chariots and armed troops were seen running through the clouds around the cities; and at Pentecost the priests heard a voice in the Temple saying, “Let us remove hence.” Tacitus likewise records armies seen battling in the sky.",
      witnesses: "Josephus, Wars of the Jews 6.5.3; Tacitus, Histories 5.13",
      skyBox: true
    },
    {
      id: "galilee", n: 10, short: "Galilee — Vespasian's 60,000 Troops", lat: 32.8200, lon: 35.5900, color: "#ef4444",
      name: "Galilee & Sea of Galilee — Vespasian's 60,000-Troop Campaign", date: "AD 67–68",
      place: "Galilee, Sea of Galilee & the Jordan River",
      sRef: "Revelation 8:8–9; 6:4; Luke 21:23–24",
      sQuote: "“And the second angel sounded, and as it were a great mountain burning with fire was cast into the sea: and the third part of the sea became blood; And the third part of the creatures which were in the sea… died.” (Rev 8:8–9) · “There shall be… great distress in the land, and wrath upon this people.” (Luke 21:23)",
      sNote: "Revelation's images of blood in the waters match the eyewitness descriptions of the Galilee slaughter.",
      hText: "Nero summoned Vespasian, the most competent general in the Roman world, who mustered about 60,000 elite, disciplined troops. Starting in Galilee in AD 67, he worked systematically south toward Jerusalem, crushing each town in a scorched-earth bloodbath. Josephus describes bloated bodies floating on the Sea of Galilee and blood flowing down the Jordan River. Thousands of Jewish people fled ahead of him into Jerusalem, which became bloated and overpopulated.",
      witnesses: "Josephus, Wars 3.10.9 (Sea of Galilee); Bruce Gore"
    },
    {
      id: "jotapata", n: 11, short: "Jotapata (Yodfat) — Josephus Surrenders", lat: 32.837, lon: 35.273, color: "#ef4444",
      name: "Jotapata (Yodfat) — Vespasian's 47-Day Siege & Josephus's Surrender", date: "May–July AD 67",
      place: "Jotapata (Yodfat), Lower Galilee",
      sRef: "Luke 21:23–24; Matthew 24:6–7",
      sQuote: "“There shall be great distress in the land, and wrath upon this people. And they shall fall by the edge of the sword, and shall be led away captive into all nations.” (Luke 21:23–24)",
      sNote: "Jesus foretold great distress in the land and the sword falling on this people.",
      hText: "Vespasian opened his Galilee campaign by besieging the fortified hill town of Jotapata, defended by the Jewish commander Josephus, son of Matthias. After 47 days the Romans broke in at dawn in July AD 67. Josephus hid in a cistern with forty men; when the others chose death rather than surrender, he survived and gave himself up to Vespasian. He told Vespasian that Vespasian would become emperor, and later, as Flavius Josephus, he wrote the eyewitness history of the war.",
      witnesses: "Josephus, Wars 3.7–8"
    },
    {
      id: "tarichaeae", n: 12, short: "Tarichaeae — Sea of Galilee Naval Battle", lat: 32.826, lon: 35.516, labelOffset: [0, 26], labelV: "TOP", color: "#ef4444",
      name: "Tarichaeae — Naval Battle on the Sea of Galilee", date: "September AD 67",
      place: "Tarichaeae, western shore of the Sea of Galilee",
      sRef: "Revelation 8:8–9; Luke 21:23",
      sQuote: "“The third part of the sea became blood; and the third part of the creatures which were in the sea… died.” (Rev 8:8–9)",
      sNote: "The slaughter on the Sea of Galilee left the water filled with bodies.",
      hText: "After taking Tarichaeae, the Romans drove the defenders onto the lake. Roman soldiers built rafts and pursued the Jewish boats across the Sea of Galilee, shooting down those who fought from the water. Josephus describes the lake stained with blood and covered with bodies, and the shore lined with the dead.",
      witnesses: "Josephus, Wars 3.10.1–10"
    },
    {
      id: "tabor", n: 13, short: "Mount Tabor — Placidus's Ambush", lat: 32.6869, lon: 35.39, labelOffset: [0, 26], labelV: "TOP", color: "#ef4444",
      name: "Mount Tabor — Placidus's Ambush of the Galilean Defenders", date: "September–October AD 67",
      place: "Mount Tabor, Lower Galilee",
      sRef: "Matthew 24:6; Luke 21:24",
      sQuote: "“And ye shall hear of wars and rumours of wars… but the end is not yet.” (Matt 24:6)",
      sNote: "Town after town in Galilee fell as the war moved toward Jerusalem.",
      hText: "Mount Tabor's broad summit had been walled by Josephus. The Roman cavalry commander Placidus lured the defenders down from the summit by pretending to retreat, then turned and cut them down on the slope. Many survivors fled to Jerusalem, and those left on the mountain surrendered for lack of water.",
      witnesses: "Josephus, Wars 4.1.8"
    },
    {
      id: "gamla", n: 14, short: "Gamla — “Masada of the North”", lat: 32.903, lon: 35.741, color: "#ef4444",
      name: "Gamla — “Masada of the North,” Vespasian's Golan Ridge Siege", date: "October–November AD 67",
      place: "Gamla, steep ridge in the Golan",
      sRef: "Luke 21:23–24; Matthew 24:2",
      sQuote: "“They shall fall by the edge of the sword, and shall be led away captive into all nations.” (Luke 21:24)",
      sNote: "The fall of Gamla ended organized resistance in the north.",
      hText: "Gamla sat on a steep, camel-humped ridge in the Golan and had held out against King Agrippa II's siege for seven months. Vespasian then brought three legions. Roman troops broke in, but the houses built on the slope collapsed under their weight and many soldiers were crushed. The Romans returned and took the town; Josephus says thousands died, many throwing themselves down the ravine, and that only two women survived.",
      witnesses: "Josephus, Wars 4.1.1–10"
    },
    {
      id: "wars-rumors", n: 15, short: "★ Rome — Wars & Rumors of Wars", lat: 41.9020, lon: 12.4790, labelOffset: [0, -58], labelH: "CENTER", labelV: "BOTTOM", color: "#f97316", highlight: "Wars & Rumors of Wars",
      name: "Rome — Wars & Rumors of Wars: Year of Four Emperors", date: "June AD 68 – Dec AD 69",
      place: "Rome, Italy · imperial capital",
      sRef: "Matthew 24:6–7; Mark 13:7–8; Luke 21:9–10; Revelation 6:3–4; 17:10",
      sQuote: "“And ye shall hear of wars and rumours of wars… For nation shall rise against nation, and kingdom against kingdom.” (Matt 24:6–7) · “The other is not yet come; and when he cometh, he must continue a short space.” (Rev 17:10)",
      sNote: "Jesus said wars and rumors of wars would come, but “the end is not yet.”",
      hText: "Nero was forced to commit suicide in AD 68, interrupting Vespasian's campaign. Then came the Year of Four Emperors: Galba (less than two months, assassinated), Otho (Jan 15 – Apr 16, AD 69), Vitellius (April – December AD 69), and Vespasian, who became emperor on December 22, AD 69. Rome was convulsing just as Jerusalem was. Tacitus acknowledged that he did not think Rome would survive. As Jesus said, there were wars and rumors of wars, a tumultuous time of upheaval.",
      witnesses: "Tacitus, Histories 1.2; 2.41–44 (First Bedriacum); 3.21–25 (Second Bedriacum / Cremona); Suetonius; Josephus, Wars 4.9.2; 4.11",
      emperors: [
        ["Galba", "June AD 68 – Jan AD 69", "Governor of Hispania Tarraconensis who marched on Rome after Nero's suicide. He ruled about seven months and was murdered by the Praetorian Guard in the Roman Forum on January 15, AD 69."],
        ["Otho", "Jan – Apr AD 69", "Seized power the day Galba was killed. Defeated by Vitellius's legions at the First Battle of Bedriacum (near Cremona) in April AD 69 and took his own life on April 16, AD 69."],
        ["Vitellius", "Apr – Dec AD 69", "Commander on the Rhine, proclaimed emperor by his troops. Beaten by Vespasian's supporters at the Second Battle of Bedriacum (Cremona) in October AD 69, then killed in Rome on December 20, AD 69."],
        ["Vespasian", "Proclaimed July AD 69 · emperor Dec AD 69", "The general fighting in Judea, proclaimed emperor by the eastern legions on July 1, AD 69. After Vitellius fell he became sole emperor, and his son Titus returned to finish Jerusalem in AD 70."]
      ],
      emperorNote: "Roman civil-war battles: the First Battle of Bedriacum (April AD 69), where Vitellius's army defeated Otho, and the Second Battle of Bedriacum / Cremona (October AD 69), where Vespasian's Danube legions under Antonius Primus defeated the Vitellians. While Rome fought itself, Vespasian halted the Judean campaign after Nero's death (June AD 68), pausing the war against Jerusalem until Titus returned in AD 70.",
    },
    {
      id: "civil-war", n: 16, short: "★ Jerusalem Civil War — Israel Fighting Israel", lat: 31.762, lon: 35.23, labelOffset: [-140, 70], labelH: "RIGHT", labelV: "TOP", color: "#f97316", highlight: "Wars & Rumors of Wars — Israel Fighting Israel",
      name: "Jerusalem Civil War — Israel Fighting Israel Before the Destruction", date: "AD 68–70",
      place: "Inside the walls of Jerusalem · Temple Mount & the Upper City",
      sRef: "Matthew 24:6–7; Mark 13:7–8; Luke 21:9–10",
      sQuote: "“And ye shall hear of wars and rumours of wars: see that ye be not troubled: for all these things must come to pass, but the end is not yet. For nation shall rise against nation, and kingdom against kingdom.” (Matt 24:6–7) · “Nation shall rise against nation, and kingdom against kingdom.” (Luke 21:10)",
      sNote: "Before the destruction, Jerusalem was torn by wars within its own people — Israel fighting Israel.",
      hText: "While Rome paused during its own civil war, Jerusalem destroyed itself from within. Rival factions fought a brutal civil war inside the city: John of Gischala held the Temple Mount, Eleazar ben Simon held the inner Temple, and Simon bar Giora held the Upper City and much of the rest of Jerusalem. They slaughtered one another in and around the Temple courts, and in the fighting the factions burned Jerusalem's own grain stores — food that could have sustained the city through a long siege — right before Titus arrived in AD 70. The famine that followed was the direct result.",
      witnesses: "Josephus, Wars 4.9; 5.1.1–4"
    },
    {
      id: "siege", n: 17, short: "Jerusalem — Titus's 5-Month Siege", lat: 31.7720, lon: 35.2290, labelOffset: [-130, 40], labelH: "RIGHT", labelV: "CENTER", color: "#dc2626",
      name: "Jerusalem Walls — Titus's 5-Month Siege Begins", date: "April AD 70",
      place: "Jerusalem · Titus's siege ring & embankments",
      sRef: "Luke 19:43–44; Revelation 9:5, 10",
      sQuote: "“For the days shall come upon thee, that thine enemies shall cast a trench about thee, and compass thee round, and keep thee in on every side.” (Luke 19:43) · “Their torment was as the torment of a scorpion… and their power was to hurt men five months.” (Rev 9:5, 10)",
      sNote: "Jesus foretold Jerusalem compassed on every side with siege works; Revelation highlights a five-month period.",
      hText: "Vespasian left his son Titus to finish the war, but took the best troops with him to Rome, so Titus hired mercenaries. Titus laid siege to Jerusalem in April AD 70, the second time the city was completely besieged. Jerusalem fell only five months later, a period Revelation makes prominent mention of.",
      witnesses: "Josephus, Wars 5.1–2; Bruce Gore"
    },
    {
      id: "famine", n: 18, short: "★ Famine & Worst Tribulation", lat: 31.7660, lon: 35.2380, labelOffset: [0, 80], labelH: "CENTER", labelV: "TOP", color: "#991b1b", highlight: "Worst Tribulation Ever & Famine",
      name: "Famine, the Worst Tribulation Ever & Siege Cannibalism", date: "April – August AD 70",
      place: "Inside the besieged walls of Jerusalem",
      sRef: "Matthew 24:7, 21; Deuteronomy 28:53–57; Luke 23:28–30; Revelation 6:5–8",
      sQuote: "“There shall be famines, and pestilences, and earthquakes, in divers places.” (Matt 24:7) · “For then shall be great tribulation, such as was not since the beginning of the world to this time, no, nor ever shall be.” (Matt 24:21) · “Thou shalt eat the fruit of thine own body, the flesh of thy sons and of thy daughters… in the siege.” (Deut 28:53) · “Daughters of Jerusalem, weep not for me, but weep for yourselves, and for your children.” (Luke 23:28)",
      sNote: "Jesus foretold famine and a tribulation greater than any before or after; Moses foretold parents eating their own children in the siege.",
      hText: "Jerusalem was heavily provisioned and could have survived a siege for several years. But during the internal civil war the Zealot factions burned the stored food to force a violent response, turning years of provisions into a crisis overnight. The famine became unspeakable, with well-documented cannibalism, including parents eating their children. Josephus, an eyewitness, gives an extensive account, including Mary of Bethezuba, and calls Jerusalem's suffering unmatched. Josephus counts about 1.1 million dead and 97,000 taken captive.",
      witnesses: "Josephus, Wars 5.1.4 (food burned), 5.10 & 6.3.4 (Mary of Bethezuba), 6.9.3 (death toll); Bruce Gore"
    },
    {
      id: "temple", n: 19, short: "Herod's Temple Burned", lat: 31.7786, lon: 35.2362, labelOffset: [120, -70], labelH: "LEFT", labelV: "BOTTOM", color: "#f59e0b",
      name: "Herod's Temple — Walls Breached & Temple Burned", date: "August AD 70",
      place: "Temple Mount, Jerusalem",
      sRef: "Matthew 24:1–2; Luke 19:44; Luke 21:6; Daniel 9:26; Matthew 23:38",
      sQuote: "“See ye not all these things? verily I say unto you, There shall not be left here one stone upon another, that shall not be thrown down.” (Matt 24:2) · “And shall lay thee even with the ground, and thy children within thee.” (Luke 19:44) · “The people of the prince that shall come shall destroy the city and the sanctuary.” (Dan 9:26)",
      sNote: "Jesus foretold that not one stone of the Temple would be left upon another.",
      hText: "In August AD 70 the walls were breached. The mercenaries with Titus went wild looting, burning and pillaging, and Herod's Temple was set on fire and fully destroyed, fulfilling Jesus' words that not one stone would be left upon another and “your house is left unto you desolate.” Titus was very upset; he had wanted to preserve the Temple as one of the most magnificent structures of the ancient world. It was the paradigm-changing moment when the Old Covenant era and temple-centric worship came to a definitive end, and the Temple has never been rebuilt.",
      witnesses: "Josephus, Wars 6.4; 6.9.1; 7.1.1; Bruce Gore",
      signBox: "Nearly four years before this destruction, Cestius Gallus surrounded Jerusalem and then suddenly, without explanation, withdrew. That withdrawal was the sign Jesus gave: “when ye shall see Jerusalem compassed with armies, then know that the desolation thereof is nigh. Then let them which are in Judaea flee to the mountains” (Luke 21:20–21; Matt 24:15–16). As the Jewish rebels chased and ambushed Gallus's retreating legion at Beth-Horon, Jerusalem's Christians fled across the Jordan to Pella — before Vespasian (AD 67) and Titus (AD 70) returned. Eusebius records that the Christians of Jerusalem left for Pella before the war.",
      antoniaBox: true
    },
    {
      id: "captives", n: 20, short: "Led Away Captive", lat: 31.7050, lon: 35.2030, color: "#fbbf24",
      name: "Led Away Captive — Survivors Enslaved & Scattered", date: "September AD 70",
      place: "Judea → slave markets, Egypt, arenas & Rome",
      sRef: "Luke 21:24; Deuteronomy 28:64, 68",
      sQuote: "“And they shall fall by the edge of the sword, and shall be led away captive into all nations: and Jerusalem shall be trodden down of the Gentiles.” (Luke 21:24)",
      sNote: "Jesus foretold the survivors being led away captive into all nations.",
      hText: "After the city fell in late August AD 70, the survivors were sorted: those fit for labor were enslaved, many sent to the mines of Egypt or to die in arenas, and the finest youths were reserved for Titus's triumph in Rome. Josephus counts 97,000 captives. Jerusalem was left trodden down and occupied by the Romans.",
      witnesses: "Josephus, Wars 6.9.2–3; Luke 21:24"
    },
    {
      id: "arch", n: 21, short: "Rome — Arch of Titus", lat: 41.8905, lon: 12.4885, labelOffset: [0, 30], labelH: "CENTER", labelV: "TOP", color: "#f3c969",
      name: "Rome — Arch of Titus & Spoils of the Temple", date: "AD 71 triumph · Arch dedicated c. AD 81",
      place: "Via Sacra, Roman Forum, Rome",
      sRef: "Luke 21:24; Revelation 18:9–19; Daniel 9:26",
      sQuote: "“Jerusalem shall be trodden down of the Gentiles, until the times of the Gentiles be fulfilled.” (Luke 21:24) · “The kings of the earth… shall bewail her, and lament for her, when they shall see the smoke of her burning.” (Rev 18:9)",
      sNote: "The Temple's treasures were carried off to Rome, where they are still carved in stone.",
      hText: "Titus celebrated his triumph in AD 71. The Arch of Titus, built for his triumph, still shows the artifacts taken from the Temple: the seven-branched lampstand (menorah) and the table of showbread. Other artifacts were taken to Rome and many were melted down. Tacitus tells us Titus did not view this as a great victory; he felt the catastrophe was so horrific that it must have been the judgment of the Jewish God.",
      witnesses: "Arch of Titus (Rome); Tacitus; Josephus, Wars 7.5; Bruce Gore"
    },
    {
      id: "machaerus", n: 22, short: "Machaerus — Bassus's Siege", lat: 31.5667, lon: 35.6236, color: "#b91c1c",
      name: "Machaerus — Lucilius Bassus's Siege East of the Dead Sea", date: "AD 72",
      place: "Machaerus, fortress east of the Dead Sea (Perea)",
      sRef: "Luke 21:24",
      sQuote: "“Jerusalem shall be trodden down of the Gentiles, until the times of the Gentiles be fulfilled.” (Luke 21:24)",
      sNote: "Rome continued to reduce the remaining Jewish fortresses after Jerusalem fell.",
      hText: "After Jerusalem fell, the governor Lucilius Bassus moved against the fortress of Machaerus, east of the Dead Sea, where John the Baptist had earlier been imprisoned and killed by Herod Antipas. Bassus built a siege ramp. When the garrison saw their captured defender Eleazar about to be crucified, they surrendered on terms of safe passage; the Romans then killed the Jewish men of the nearby town and enslaved the women and children.",
      witnesses: "Josephus, Wars 7.6.1–4"
    },
    {
      id: "masada", n: 23, short: "Masada — Final Fortress Falls", lat: 31.3156, lon: 35.3536, color: "#b91c1c",
      name: "Masada — Flavius Silva's Ramp & the Fall of the Final Fortress", date: "AD 73–74",
      place: "Masada, rock fortress above the western shore of the Dead Sea",
      sRef: "Luke 21:24; Matthew 24:2",
      sQuote: "“And they shall fall by the edge of the sword, and shall be led away captive into all nations: and Jerusalem shall be trodden down of the Gentiles.” (Luke 21:24)",
      sNote: "Masada was the last stronghold of the revolt.",
      hText: "Masada, Herod's rock fortress above the Dead Sea, was held by Sicarii under Eleazar ben Yair. The Roman governor Flavius Silva surrounded it with a wall and camps and built a great siege ramp up the western side. When the Romans broke through, they found the defenders had died by their own hands rather than be taken; Josephus counts 960 dead, with two women and five children surviving in hiding. The First Jewish–Roman War was over.",
      witnesses: "Josephus, Wars 7.8–9"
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
      wit: "Josephus, Wars 6.4.5–7; 7.1.1",
      antonia: true
    },
    {
      topic: "False Christs & False Prophets — People Claiming to Be Christ",
      refs: "Matt 24:4–5, 11, 23–26; Mark 13:5–6, 21–22; Luke 21:8",
      quote: "“Many shall come in my name, saying, I am Christ; and shall deceive many.” (Matt 24:5) · “Many false prophets shall rise, and shall deceive many.” (Matt 24:11)",
      hist: "Theudas (Acts 5:36; Josephus, Antiquities 20.5.1), Simon Magus, who “gave out that himself was some great one” (Acts 8:9–10), the Egyptian false prophet (Acts 21:38; Wars 2.13.5), Menahem ben Judah, who came into Jerusalem “like a king” in AD 66 (Wars 2.17.8–9), and the false prophets inside the burning Temple promising miraculous deliverance (Wars 6.5.2). See the dated pin “False Messiahs & People Claiming to Be Christ (AD 30–70).”",
      josephus: "Josephus records a false prophet who told the people in the burning Temple to go up to the Temple court, where “they should receive miraculous signs of their deliverance”; about six thousand perished there in the flames.",
      wit: "Josephus, Antiquities 20.5.1, 8.6; Wars 6.5.2; Acts 8:9–10; 21:38"
    },
    {
      topic: "Wars, Rumors of Wars & Civil Upheaval — Israel Fighting Israel",
      refs: "Matt 24:6–7; Mark 13:7–8; Luke 21:9–10",
      quote: "“Ye shall hear of wars and rumours of wars: see that ye be not troubled… but the end is not yet.” (Matt 24:6)",
      hist: "Before the destruction, Israel fought Israel: the brutal civil war inside Jerusalem (AD 68–70) between John of Gischala, Simon bar Giora and Eleazar ben Simon, who slaughtered one another and burned Jerusalem's own grain stores right before Titus arrived. Alongside it ran the First Jewish–Roman War (AD 66–70) and Rome's violent Year of the Four Emperors (June AD 68 – Dec AD 69: Galba, Otho, Vitellius, Vespasian, with the First and Second Battles of Bedriacum / Cremona). See the dated pins “Jerusalem Civil War — Israel Fighting Israel (AD 68–70)” and “Rome — Wars & Rumors of Wars: Year of Four Emperors.”",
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
      refs: "Matt 24:29–30; Mark 13:24–26; Luke 21:11, 25–27",
      sky: true,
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
      sign: "★ Cestius Gallus's sudden, unexplained withdrawal from Jerusalem in November AD 66 WAS THE SIGN Jesus foretold (Luke 21:20–21; Matt 24:15–16). It gave Jerusalem's Christians the open window to flee across the Jordan to Pella — right as the Jewish rebels chased and ambushed Gallus's retreating legion (XII Fulminata) at Beth-Horon, and before Vespasian (AD 67) and Titus (AD 70) returned.",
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
      out.push('<tr' + (r.sky ? ' class="fjo-sky-row"' : "") + '>' +
        '<td class="fjo-topic" data-label="Prophecy Topic"><span class="fjo-num">' + (i + 1) + '</span>' + esc(r.topic) + '</td>' +
        '<td class="fjo-scripture" data-label="Scripture (Matt 24 · Mark 13 · Luke 21)"><div class="fjo-refs">' + esc(r.refs) + '</div><div class="fjo-quote">' + esc(r.quote) + '</div>' + (r.sky ? skyImagesHtml("stack") : "") + '</td>' +
        '<td class="fjo-history" data-label="What Actually Happened (AD 30–70 + Eyewitnesses)">' +
          (r.sign ? '<div class="fjo-sign">' + esc(r.sign) + '</div>' : "") +
          '<div>' + esc(r.hist) + '</div>' +
          (r.josephus ? '<div class="fjo-josephus"><b>Eyewitness account:</b> ' + esc(r.josephus) + '</div>' : "") +
          (r.sky ? skyBoxHtml({ images: false }) : "") +
          (r.antonia ? antoniaBoxHtml() : "") +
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
  // GS-297: Sign of the Son of Man side by side with Josephus, The Jewish War 6.5.3 (and Tacitus, Histories 5.13).
  var SKY_SIGNS = [
    ["A star shaped like a sword", "A star resembling a sword stood over the city, and a comet continued for a whole year."],
    ["Midnight light around the altar & Temple", "A light shone so brightly around the altar and the Temple at night that it seemed to be bright day, for half an hour."],
    ["The great eastern gate opened by itself", "The brass eastern gate of the inner Temple, so heavy that twenty men could barely shut it, opened of its own accord at night."],
    ["Chariots & armed troops rushing through the clouds", "Before sunset, chariots and troops in armor were seen running about among the clouds and surrounding the cities, across the sky over the whole country."],
    ["The Pentecost voice: “Let us remove hence”", "At Pentecost the priests, going into the inner Temple by night, felt a quaking and heard a great voice saying, “Let us remove hence.”"]
  ];
  // GS-301: Will's two original sky-sign illustrations (no copyright). Served locally; zero outbound links.
  // Interactive viewer/switcher: (1) Sword-Shaped Star, (2) Chariots in the Clouds.
  var SKY_IMAGES = [
    { src: "/sky-sign-sword-star-ad66.jpg", tab: "&#9312; Sword-Shaped Star", short: "Sword-Shaped Star",
      title: "A Star Resembling a Sword Standing Over Jerusalem & Herod\u2019s Temple",
      alt: "Illustration: a glowing star shaped like a sword standing in the night sky over Jerusalem and Herod\u2019s Temple, AD 66",
      verse: "Luke 21:11, 25",
      quote: "Josephus, <i>The Jewish War</i> 6.5.3: \u201ca star resembling a sword, which stood over the city, and a comet, that continued a whole year.\u201d" },
    { src: "/sky-sign-chariots-ad66.jpg", tab: "&#9313; Chariots in the Clouds", short: "Chariots in the Clouds",
      title: "Chariots & Armed Troops in the Clouds over Jerusalem & Herod\u2019s Temple",
      alt: "Illustration: chariots and armed troops rushing through storm clouds over Jerusalem and Herod\u2019s Temple, AD 66",
      verse: "Matt 24:30; Mark 13:26; Luke 21:25\u201327",
      quote: "Josephus, <i>The Jewish War</i> 6.5.3; Tacitus, <i>Histories</i> 5.13: \u201cbefore sunset, chariots and troops of soldiers in their armor were seen running about among the clouds, and surrounding of cities.\u201d Tacitus: armies were seen clashing in the sky." }
  ];
  function skyCapHtml(i) {
    var im = SKY_IMAGES[i];
    return '<b class="fj-skyview-title">' + esc(im.title) + '</b>' +
      '<span class="fj-skyview-verse">&#128220; Verse: <b>' + im.verse + '</b></span>' +
      '<span class="fj-skyview-quote">' + im.quote + '</span>';
  }
  function skyImagesHtml(layout) {
    var im = SKY_IMAGES[0];
    return '<div class="fj-skyview fj-skyview-' + layout + '" data-fj-skyview="1" data-fj-sky-active="0">' +
      '<div class="fj-skyview-head">&#127912; What the Eyewitnesses Saw &mdash; Illustrated <span>Pick a picture, or tap the matching Josephus entry</span></div>' +
      '<div class="fj-skyview-tabs" role="tablist" aria-label="Sky sign pictures">' +
        SKY_IMAGES.map(function (m, i) {
          return '<button type="button" class="fj-skyview-tab' + (i === 0 ? " is-active" : "") + '" role="tab" aria-selected="' + (i === 0 ? "true" : "false") + '" data-fj-sky-pick="' + i + '" title="Show: ' + esc(m.title) + '">' +
            '<img src="' + m.src + '" alt="" loading="lazy" decoding="async" /><span>' + m.tab + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="fj-skyview-stage">' +
        '<img class="fj-skyview-img" src="' + im.src + '" alt="' + esc(im.alt) + '" decoding="async" width="1280" height="720" data-fj-sky-zoom="1" title="Click to enlarge" />' +
        '<button type="button" class="fj-skyview-enlarge" data-fj-sky-zoom="1" title="Enlarge the picture" aria-label="Enlarge the sky sign picture">&#128269; Enlarge</button>' +
      '</div>' +
      '<div class="fj-skyview-cap" aria-live="polite">' + skyCapHtml(0) + '</div>' +
    '</div>';
  }
  function skyScope(el) {
    return (el.closest && (el.closest(".fjo-sky-row") || el.closest(".fj-sky") || el.closest(".fj-card"))) || document;
  }
  function setSkyActive(scope, i) {
    if (!SKY_IMAGES[i]) return;
    var im = SKY_IMAGES[i];
    var views = scope.querySelectorAll("[data-fj-skyview]");
    for (var v = 0; v < views.length; v++) {
      var vw = views[v];
      vw.setAttribute("data-fj-sky-active", String(i));
      var img = vw.querySelector(".fj-skyview-img");
      if (img) { img.setAttribute("src", im.src); img.setAttribute("alt", im.alt); }
      var cap = vw.querySelector(".fj-skyview-cap");
      if (cap) cap.innerHTML = skyCapHtml(i);
      var tabs = vw.querySelectorAll("[data-fj-sky-pick]");
      for (var t = 0; t < tabs.length; t++) {
        var on = Number(tabs[t].getAttribute("data-fj-sky-pick")) === i;
        tabs[t].classList.toggle("is-active", on);
        tabs[t].setAttribute("aria-selected", on ? "true" : "false");
      }
    }
    var items = scope.querySelectorAll("[data-fj-sky-item]");
    for (var k = 0; k < items.length; k++) {
      items[k].classList.toggle("is-sky-active", Number(items[k].getAttribute("data-fj-sky-item")) === i);
    }
  }
  function closeSkyZoom() {
    var z = document.getElementById("fj-sky-zoom");
    if (z && z.parentNode) z.parentNode.removeChild(z);
  }
  function openSkyZoom(i) {
    var im = SKY_IMAGES[i];
    if (!im) return;
    closeSkyZoom();
    var z = document.createElement("div");
    z.id = "fj-sky-zoom";
    z.setAttribute("role", "dialog");
    z.setAttribute("aria-label", im.title + ", enlarged");
    z.setAttribute("data-fj-sky-cur", String(i));
    z.innerHTML = '<div class="fj-sky-zoom-bar"><span>' + im.tab + ' &middot; ' + esc(im.title) + '</span>' +
      '<div class="fj-sky-zoom-ctrls">' +
        SKY_IMAGES.map(function (m, k) { return '<button type="button" class="fj-sky-zoom-nav' + (k === i ? " is-active" : "") + '" data-fj-sky-zpick="' + k + '" title="Show: ' + esc(m.title) + '">' + m.tab + '</button>'; }).join("") +
        '<button type="button" class="fj-sky-zoom-close" aria-label="Close enlarged image" title="Close">&#10005;</button></div></div>' +
      '<div class="fj-sky-zoom-body"><img class="fj-sky-zoom-img" src="' + im.src + '" alt="' + esc(im.alt) + '" /><div class="fj-sky-zoom-cap">' + skyCapHtml(i) + '</div></div>';
    document.body.appendChild(z);
    z.addEventListener("click", function (ev) {
      var t = ev.target;
      ev.stopPropagation();
      if (t === z || (t.closest && t.closest(".fj-sky-zoom-close"))) { closeSkyZoom(); return; }
      var pk = t.closest && t.closest("[data-fj-sky-zpick]");
      if (pk) openSkyZoom(Number(pk.getAttribute("data-fj-sky-zpick")) || 0);
    });
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var pick = t.closest("[data-fj-sky-pick], [data-fj-sky-item]");
    if (pick && !pick.closest("#fj-sky-zoom")) {
      ev.preventDefault();
      ev.stopPropagation();
      var i = Number(pick.getAttribute(pick.hasAttribute("data-fj-sky-pick") ? "data-fj-sky-pick" : "data-fj-sky-item")) || 0;
      var scope = skyScope(pick);
      setSkyActive(scope, i);
      if (pick.hasAttribute("data-fj-sky-item")) {
        var vw = scope.querySelector("[data-fj-skyview]");
        if (vw && vw.scrollIntoView) { try { vw.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (_) { vw.scrollIntoView(); } }
      }
      return;
    }
    var zb = t.closest("[data-fj-sky-zoom]");
    if (!zb || zb.closest("#fj-sky-zoom")) return;
    ev.preventDefault();
    ev.stopPropagation();
    var view = zb.closest("[data-fj-skyview]");
    openSkyZoom(view ? (Number(view.getAttribute("data-fj-sky-active")) || 0) : 0);
  }, true);
  document.addEventListener("keydown", function (ev) {
    // Close only the enlarged picture; keep the pin popup / Olivet modal open underneath.
    if (ev.key === "Escape" && document.getElementById("fj-sky-zoom")) { ev.stopImmediatePropagation(); closeSkyZoom(); }
    if ((ev.key === "Enter" || ev.key === " ") && ev.target && ev.target.hasAttribute && ev.target.hasAttribute("data-fj-sky-item")) {
      ev.preventDefault();
      ev.target.click();
    }
  });

  function skyBoxHtml(opts) {
    return '<div class="fj-x fj-sky"><div class="fj-x-title">&#9733; The Sign of the Son of Man in the Sky &mdash; Prophecy Beside the Eyewitness Record</div>' +
      '<div class="fj-sky-grid">' +
        '<div class="fj-sky-col fj-sky-scripture"><b>&#128220; What Scripture Said</b><div class="fj-ref">Matthew 24:30; Mark 13:26; Luke 21:27</div>' +
          '<div class="fj-quote">“And then shall appear the sign of the Son of man in heaven: and then shall all the tribes of the earth mourn, and they shall see the Son of man coming in the clouds of heaven with power and great glory.” (Matt 24:30) · “And then shall they see the Son of man coming in the clouds with great power and glory.” (Mark 13:26; Luke 21:27)</div>' +
          '<div class="fj-note">“And there shall be… fearful sights and great signs… from heaven.” (Luke 21:11)</div></div>' +
        '<div class="fj-sky-col fj-sky-history"><b>&#127963; Josephus, The Jewish War 6.5.3</b>' +
          SKY_SIGNS.map(function (d, si) { var img = si === 0 ? 0 : (si === 3 ? 1 : -1); return img < 0 ? '<div class="fj-sky-item"><b>' + esc(d[0]) + '</b><span>' + esc(d[1]) + '</span></div>' : '<div class="fj-sky-item fj-sky-item-pick' + (img === 0 ? " is-sky-active" : "") + '" data-fj-sky-item="' + img + '" role="button" tabindex="0" title="Show the ' + esc(SKY_IMAGES[img].short) + ' picture"><b>' + esc(d[0]) + ' <span class="fj-sky-item-badge">&#128444; ' + SKY_IMAGES[img].tab + '</span></b><span>' + esc(d[1]) + '</span></div>'; }).join("") +
          '<div class="fj-sky-tacitus" data-fj-sky-item="1" role="button" tabindex="0" title="Show the Chariots in the Clouds picture"><b>Corroborated by Tacitus, Histories 5.13:</b> armies were seen clashing in the sky, the Temple doors suddenly flew open, a voice greater than human was heard saying the gods were departing, and a mighty movement as of their going out followed.</div></div>' +
      '</div>' + (opts && opts.images === false ? "" : skyImagesHtml("grid")) + '</div>';
  }

  // GS-297: Josephus on the complete destruction of the Temple, and the wall standing today.
  function antoniaBoxHtml() {
    return '<div class="fj-x fj-antonia"><div class="fj-x-title">&#127963; Josephus: The Temple Completely Destroyed &mdash; and the Wall Standing Today</div>' +
      '<div class="fj-ant-quote"><b>Josephus, The Jewish War 7.1.1 (cf. 6.9.1):</b> After the Temple burned, Caesar gave orders that they should “demolish the entire city and temple,” leaving only the three towers Hippicus, Phasael and Mariamne, and so much of the wall as enclosed the city on the west side, kept so the Roman garrison left there would have a camp. Josephus says the rest was so thoroughly laid even with the ground that those who came there would not believe it had ever been inhabited. This fulfills Jesus’s exact words: “There shall not be left here one stone upon another, that shall not be thrown down” (Matt 24:2; Mark 13:2; Luke 21:6).</div>' +
      '<div class="fj-ant-quote"><b>Josephus, The Jewish War 5.5.8 &mdash; the Antonia Fortress:</b> Josephus describes the Antonia as the fortress joined to the northwest corner of the Temple courts, standing on a rock and rising above the Temple, with a tower at each corner, where the Roman garrison kept watch over the Temple. The Temple’s outer courts stood on a platform held up by massive retaining walls.</div>' +
      '<div class="fj-ant-note"><b>The wall standing today is not the Temple:</b> The Temple building itself &mdash; the sanctuary whose stones the disciples were admiring &mdash; was burned and completely dismantled stone by stone, and it has never been rebuilt. The massive stonework wall standing in Jerusalem today (the Western Wall) is not the Temple building. It is part of the outer retaining wall of the Temple Mount platform. Historians and biblical researchers who cite Josephus point out that this surviving outer wall belongs to the platform’s retaining structure and the fortress works at its northwest corner, the Antonia &mdash; not to the Temple itself, which was thrown down just as Jesus said. Josephus himself records that what was left standing was part of the wall enclosing the city, kept for the Roman camp (Wars 7.1.1).</div>' +
      '<div class="fj-wit"><b>Witnesses:</b> Josephus, The Jewish War 7.1.1; 6.9.1; 5.5.8; Matthew 24:1–2; Mark 13:1–2; Luke 21:5–6</div>' +
      '</div>';
  }

  // GS-302: Will's original Batch 1 illustrations (copyright-free), via the shared Bible Scene Pictures helper.
  function scenePicsHtml(p) {
    var one = root.GsaBibleScenePicHtml, many = root.GsaBibleSceneGalleryHtml;
    if (!one || !many) return "";
    if (p.id === "temple") {
      return many([
        { src: "temple-burning-ad70.jpg", title: "Herod's Temple Burning \u00b7 August AD 70",
          ref: "Matthew 24:2; Luke 19:44; Josephus, Wars 6.4\u20137.1",
          caption: "In August AD 70 the walls were breached and Herod's Temple was set on fire and fully destroyed, fulfilling Jesus's words that not one stone would be left upon another." },
        { src: "antonia-retaining-wall.jpg", title: "Herod's Temple, the Outer Retaining Wall & the Antonia Fortress",
          ref: "Josephus, Wars 5.5.8; 7.1.1",
          caption: "The white-and-gold Temple sanctuary stood in the center of the platform, the four-towered Antonia Fortress joined its northwest corner, and massive retaining walls held up the platform. The Temple itself was thrown down; the wall standing in Jerusalem today is part of that outer retaining wall, not the Temple." }
      ], { title: "Stage 19 \u00b7 Herod's Temple Destroyed \u2014 Illustrated" });
    }
    if (p.id === "cestius" || p.id === "escape") {
      return one({ src: "cestius-gallus-retreat-pella.jpg", title: "Cestius Gallus Withdraws \u00b7 Jerusalem's Christians Flee to Pella",
        ref: "Luke 21:20\u201321; Eusebius, Church History 3.5.3",
        caption: "When the Roman army surrounding Jerusalem suddenly withdrew in November AD 66, Jerusalem's Christians took the open window Jesus foretold and fled across the Jordan to Pella, before Vespasian (AD 67) and Titus (AD 70) returned." });
    }
    if (p.id === "masada") {
      return one({ src: "masada-roman-ramp.jpg", title: "Masada \u00b7 The Roman Siege Ramp & Camps, AD 73\u201374",
        ref: "Josephus, Wars 7.8\u20139",
        caption: "Flavius Silva surrounded Masada with a wall and camps and built a great earthen siege ramp up the western cliff. When the Romans broke through, the revolt's last fortress had fallen." });
    }
    return "";
  }

  // Captioned local historical visuals for each stage.
  var FJ_HISTORICAL_VISUALS = {
    "rome-fire": [
      {
        "src": "/bible-release5/img/rome-fire.jpg",
        "caption": "The Fire of Rome — Hubert Robert",
        "kind": "art",
        "width": 720,
        "height": 579
      },
      {
        "src": "/bible-release5/img/nero.webp",
        "caption": "Bust of Nero",
        "kind": "bust",
        "width": 558,
        "height": 760
      }
    ],
    "patmos": [
      {
        "src": "/bible-pictures/img/john-writing-revelation-patmos.jpg",
        "caption": "John writing the Revelation on Patmos",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "false-messiahs": [
      {
        "src": "/bible-release5/img/josephus-title.jpg",
        "caption": "Title page of the English edition of Josephus — London, 1602",
        "kind": "art",
        "width": 534,
        "height": 800
      }
    ],
    "caesarea": [
      {
        "src": "/bible-pictures/img/empire-caesarea-maritima-ruins.jpg",
        "caption": "Ruins of Caesarea Maritima",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "florus": [
      {
        "src": "/bible-pictures/img/ancient-biblical-coins-weights-shekel.jpg",
        "caption": "Ancient coins, weights, and Temple shekels",
        "kind": "art",
        "width": 1280,
        "height": 720
      },
      {
        "src": "/bible-pictures/img/herod-rebuilding-second-temple.jpg",
        "caption": "Herod’s Temple under construction",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "cestius": [
      {
        "src": "/bible-release5/img/eagle.webp",
        "caption": "Roman golden eagle standard ornament, AD 100–200",
        "kind": "art",
        "width": 571,
        "height": 760
      }
    ],
    "beth-horon": [
      {
        "src": "/bible-pictures/img/ancient-roman-road-via-maris.jpg",
        "caption": "Ancient Roman road through the land",
        "kind": "art",
        "width": 1280,
        "height": 720
      },
      {
        "src": "/bible-release5/img/eagle.webp",
        "caption": "Roman golden eagle standard ornament, AD 100–200",
        "kind": "art",
        "width": 571,
        "height": 760
      }
    ],
    "escape": [
      {
        "src": "/bible-pictures/img/ancient-roman-road-via-maris.jpg",
        "caption": "Ancient road through the land — the routes taken by Christians fleeing Judea",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "signs": [
      {
        "src": "/bible-pictures/img/ancient-jerusalem-second-temple-model.jpg",
        "caption": "Jerusalem and the Second Temple, where Josephus recorded heavenly signs",
        "kind": "art",
        "width": 1280,
        "height": 720
      },
      {
        "src": "/bible-release5/img/josephus-title.jpg",
        "caption": "Title page of the English edition of Josephus — London, 1602",
        "kind": "art",
        "width": 534,
        "height": 800
      }
    ],
    "galilee": [
      {
        "src": "/bible-release5/img/vespasian.webp",
        "caption": "Bust of Vespasian",
        "kind": "bust",
        "width": 380,
        "height": 760
      },
      {
        "src": "/bible-pictures/img/ancient-roman-road-via-maris.jpg",
        "caption": "Ancient Roman road through the land",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "jotapata": [
      {
        "src": "/bible-release5/img/vespasian.webp",
        "caption": "Bust of Vespasian",
        "kind": "bust",
        "width": 380,
        "height": 760
      },
      {
        "src": "/bible-release5/img/josephus-title.jpg",
        "caption": "Title page of the English edition of Josephus — London, 1602",
        "kind": "art",
        "width": 534,
        "height": 800
      }
    ],
    "tarichaeae": [
      {
        "src": "/bible-pictures/img/jordan-river-sea-of-galilee-waters.jpg",
        "caption": "The Jordan River and the Sea of Galilee",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "tabor": [
      {
        "src": "/bible-release5/img/eagle.webp",
        "caption": "Roman golden eagle standard ornament, AD 100–200",
        "kind": "art",
        "width": 571,
        "height": 760
      },
      {
        "src": "/bible-pictures/img/ancient-roman-road-via-maris.jpg",
        "caption": "Ancient Roman road through Galilee and Judea",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "gamla": [
      {
        "src": "/bible-release5/img/vespasian.webp",
        "caption": "Bust of Vespasian",
        "kind": "bust",
        "width": 380,
        "height": 760
      },
      {
        "src": "/bible-release5/img/titus.webp",
        "caption": "Bust of Titus",
        "kind": "bust",
        "width": 507,
        "height": 760
      }
    ],
    "civil-war": [
      {
        "src": "/bible-pictures/img/ancient-jerusalem-second-temple-model.jpg",
        "caption": "Jerusalem and the Second Temple",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "wars-rumors": [
      {
        "src": "/bible-release5/img/galba-coin.jpg",
        "caption": "Gold aureus of Emperor Galba, AD 68–69",
        "kind": "coin",
        "width": 720,
        "height": 729
      },
      {
        "src": "/bible-release5/img/vespasian.webp",
        "caption": "Bust of Vespasian",
        "kind": "bust",
        "width": 380,
        "height": 760
      }
    ],
    "siege": [
      {
        "src": "/bible-release5/img/titus.webp",
        "caption": "Bust of Titus",
        "kind": "bust",
        "width": 507,
        "height": 760
      },
      {
        "src": "/bible-pictures/img/antonia-retaining-wall.jpg",
        "caption": "Temple platform retaining wall and the Antonia Fortress",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "famine": [
      {
        "src": "/bible-pictures/img/fall-of-jerusalem-ad70-temple.jpg",
        "caption": "The fall of Jerusalem in AD 70",
        "kind": "art",
        "width": 1280,
        "height": 720
      }
    ],
    "temple": [
      {
        "src": "/bible-release5/img/jerusalem.webp",
        "caption": "The Destruction of the Temple of Jerusalem — Francesco Hayez",
        "kind": "art",
        "width": 720,
        "height": 518
      }
    ],
    "captives": [
      {
        "src": "/bible-release5/img/judea-capta.jpg",
        "caption": "Judea Capta coin of Vespasian — Münzkabinett, Berlin",
        "kind": "coin",
        "width": 720,
        "height": 344
      },
      {
        "src": "/bible-release5/img/menorah.webp",
        "caption": "Temple menorah carried in triumph — Arch of Titus",
        "kind": "art",
        "width": 455,
        "height": 694
      }
    ],
    "arch": [
      {
        "src": "/bible-release5/img/arch-titus.jpg",
        "caption": "The Arch of Titus in Rome — historical photograph, Library of Congress",
        "kind": "art",
        "width": 720,
        "height": 452
      },
      {
        "src": "/bible-release5/img/menorah.webp",
        "caption": "Temple menorah carried in triumph — Arch of Titus",
        "kind": "art",
        "width": 455,
        "height": 694
      },
      {
        "src": "/bible-release5/img/titus.webp",
        "caption": "Bust of Titus",
        "kind": "bust",
        "width": 507,
        "height": 760
      }
    ],
    "machaerus": [
      {
        "src": "/bible-release5/img/machaerus.jpg",
        "caption": "Machaerus fortress above the Dead Sea",
        "kind": "art",
        "width": 720,
        "height": 480
      }
    ],
    "masada": [
      {
        "src": "/bible-release5/img/judea-capta.jpg",
        "caption": "Judea Capta coin of Vespasian — Münzkabinett, Berlin",
        "kind": "coin",
        "width": 720,
        "height": 344
      },
      {
        "src": "/bible-release5/img/eagle.webp",
        "caption": "Roman golden eagle standard ornament, AD 100–200",
        "kind": "art",
        "width": 571,
        "height": 760
      }
    ]
  };

  function historicalVisualsHtml(p) {
    var items = FJ_HISTORICAL_VISUALS[p.id] || [];
    if (!items.length) return "";
    return '<div class="fj-history-gallery">' + items.map(function (im) {
      return '<figure class="fj-history-figure fj-history-' + esc(im.kind) + '"><img src="' + esc(im.src) +
        '" alt="' + esc(im.caption) + '" width="' + esc(im.width) + '" height="' + esc(im.height) +
        '" loading="lazy" decoding="async"><figcaption>' + esc(im.caption) + '</figcaption></figure>';
    }).join("") + '</div>';
  }

  function cardHtml(p, opts) {
    opts = opts || {};
    var out = [];
    out.push('<div class="fj-card' + (p.highlight ? " is-highlight" : "") + '">');
    out.push('<div class="fj-top"><span class="fj-step">Stage ' + p.n + ' of ' + PINS.length + '</span><span class="fj-date">' + esc(p.date) + '</span></div>');
    if (p.highlight && opts.badge !== false) out.push('<div class="fj-highlight-badge">&#9733; Highlight: ' + esc(p.highlight) + '</div>');
    out.push('<div class="fj-place">' + esc(p.place) + '</div>');
    out.push(historicalVisualsHtml(p));
    out.push('<div class="fj-olivet-row">' + olivetButtonHtml() + '</div>');
    if (p.dating) {
      out.push('<div class="fj-dating"><div class="fj-dating-title">Dating of Revelation — two views: Nero (c. AD 65–66) vs. Domitian (c. AD 95–96)</div><div class="fj-dating-grid">' +
        p.dating.map(function (d) { return '<div class="fj-dating-box"><b>' + esc(d[0]) + '</b><span>' + esc(d[1]) + '</span></div>'; }).join("") + '</div></div>');
    }
    out.push('<div class="fj-compare">');
    out.push('<div class="fj-box fj-scripture"><div class="fj-box-title">&#128220; What Scripture Said</div><div class="fj-ref">' + esc(p.sRef) + '</div><div class="fj-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="fj-note">' + esc(p.sNote) + '</div>' : "") + '</div>');
    out.push('<div class="fj-box fj-history"><div class="fj-box-title">&#127963; What Happened (Historical Fulfillment)</div><div class="fj-hdate">' + esc(p.date) + '</div><div class="fj-htext">' + esc(p.hText) + '</div><div class="fj-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div></div>');
    out.push('</div>');
    // GS-297: dedicated callout boxes.
    if (p.signBox) out.push('<div class="fj-x fj-sign"><div class="fj-x-title">&#9733; Cestius Gallus Was the Sign When the Christians Left</div><div>' + esc(p.signBox) + '</div></div>');
    if (p.people) out.push('<div class="fj-x fj-people"><div class="fj-x-title">&#9733; Beside the Prophecy &mdash; ' + esc(p.sRef) + '</div><div class="fj-x-grid">' + p.people.map(function (d) { return '<div class="fj-x-item"><b>' + esc(d[0]) + '</b><span>' + esc(d[1]) + '</span></div>'; }).join("") + '</div></div>');
    if (p.emperors) out.push('<div class="fj-x fj-emperors"><div class="fj-x-title">Year of the Four Emperors &mdash; All Four Emperors &amp; the Roman Civil War</div><div class="fj-x-grid fj-x-grid4">' + p.emperors.map(function (d, i) { return '<div class="fj-x-item"><b>' + (i + 1) + '. ' + esc(d[0]) + ' &middot; ' + esc(d[1]) + '</b><span>' + esc(d[2]) + '</span></div>'; }).join("") + '</div>' + (p.emperorNote ? '<div class="fj-x-note">' + esc(p.emperorNote) + '</div>' : "") + '</div>');
    if (p.id === "civil-war") out.push('<div class="fj-x fj-civil"><div class="fj-x-title">&#9733; Prophecy Beside History &mdash; Matthew 24:6&ndash;7; Mark 13:7&ndash;8; Luke 21:9&ndash;10</div><div>Jesus said, &ldquo;ye shall hear of wars and rumours of wars&rdquo; and &ldquo;nation shall rise against nation, and kingdom against kingdom.&rdquo; Before the Temple fell, those wars were fought inside Jerusalem itself: Israel fighting Israel, as John of Gischala, Eleazar ben Simon and Simon bar Giora destroyed one another and burned the city&rsquo;s own grain.</div></div>');
    if (p.skyBox) out.push(skyBoxHtml());
    if (p.antoniaBox) out.push(antoniaBoxHtml());
    out.push(scenePicsHtml(p));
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
    var item = { lat: p.lat, lon: p.lon, name: p.name + " · " + p.date, fjId: p.id, xlKey: key, xl: true, layer: "xl:" + key, kind: "Fall of Jerusalem & First Jewish–Roman War (AD 64–74)" };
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
