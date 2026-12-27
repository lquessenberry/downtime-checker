/* globalbiblehistory.app only — Tribe Migrations & Heraldry layer.
 * Maps the Twelve Tribes (all 13 tribal houses including Ephraim & Manasseh) along historical
 * Assyrian exile overland corridors (c. 740-722 BC -> Caucasus -> Europe) and Mediterranean
 * sea trade routes, with side-by-side Tribal Heraldry and Country/Regional Coats of Arms.
 * All artwork is hosted locally under /bible-migrations/img/. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY;
  if (!REG || !REG.layers) return;

  var KIND = "bible-migrations";
  var IMG_BASE = "/bible-migrations/img/";

  // Shared corridor waypoints [lat, lon]
  var WP = {
    samaria:    [32.276, 35.195],
    tyre:       [33.270, 35.203],
    nineveh:    [36.360, 43.153],
    caucasus:   [42.740, 44.620],
    blackSeaN:  [46.800, 35.500],
    danube:     [45.800, 24.500],
    centralEu:  [50.200, 14.500],
    crete:      [35.200, 24.800],
    sicily:     [37.500, 14.000],
    gibraltar:  [36.140, -5.350],
    biscay:     [45.500, -5.200]
  };

  var TRIBES = [
    {
      id: "reuben",
      tribe: "Reuben",
      country: "France",
      name: "Reuben → France",
      lat: 48.8566, lon: 2.3522,
      originLat: 31.78, originLon: 35.78,
      region: "Ancient Gilead (East of Jordan) → France (Frankish & Capetian Heraldry)",
      dateLabel: "c. 740–722 BC (Assyrian Exile) → c. AD 700+ Frankish Heraldry",
      yearStart: -740, yearEnd: 800,
      corridor: "overland",
      color: "#e65c5c",
      symbols: ["Mandrake / Fleur-de-lis", "Water Waves", "Primal Man (Southern Camp)"],
      tribalImg: "tribe-reuben.png",
      tribalCap: "Tribe of Reuben",
      tribalSub: "Flowering mandrake on a red field",
      countryImg: "country-france.png",
      countryCap: "Kingdom of France (Ancient)",
      countrySub: "Azure field with golden fleurs-de-lis",
      blessing: "Reuben was Jacob's firstborn, 'the beginning of my strength,' yet told 'unstable as water, thou shalt not excel' after forfeiting the birthright to Joseph's house. In Genesis 30:14 Reuben brought mandrake blossoms from the wheat harvest, and his tribe headed Israel's southern camp banner.",
      scripture: "Genesis 30:14; Genesis 49:3–4; 1 Chronicles 5:1; Deuteronomy 33:6",
      migration: "Deported early in the Assyrian campaigns east of the Jordan (c. 740–732 BC; 1 Chronicles 5:26), the traditional migration corridor traces Reubenite exiles north through Assyria and the Caucasus into Western Europe and Gaul (modern France).",
      heraldryNote: "Traditional tribal charts pair Reuben with the mandrake flower and blue-and-white wavy waters. In European heraldry, the stylized three-petaled flower appears across early Frankish and French royal arms (the fleur-de-lis) from Charlemagne onward, while wavy bars and human supporters appear on historic regional arms.",
      path: [ [31.78, 35.78], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.danube, [48.2, 11.5], [48.8566, 2.3522] ],
      traits: [{"biblical":"Firstborn dignity & early strength (Gen 49:3)","match":"Early Frankish imperial prominence in Western Europe under Charlemagne (AD 800)"},{"biblical":"'Unstable as water, thou shalt not excel' (Gen 49:4)","match":"Sweeping imperial heights followed by abrupt political and dynastic turnovers (Revolutions & Napoleon)"},{"biblical":"Mandrake blossom & water wave imagery (Gen 30:14)","match":"Royal fleur-de-lis arms of France and classic wavy river emblems"}],
      placeNames: {"places":["Gaul / France","Rhône Valley","Auvergne-Rhône-Alpes"],"note":"Migration and heraldic traditions connect Reuben's western overland route with Frankish Gaul and historic French regions such as the Rhône corridor and Capetian royal heartlands."}
    },
    {
      id: "simeon",
      tribe: "Simeon",
      country: "Spain & Portugal",
      name: "Simeon → Spain & Portugal",
      lat: 40.4168, lon: -3.7038,
      originLat: 31.25, originLon: 34.79,
      region: "Southern Canaan (Negev / within Judah) → Iberia (Spain & Portugal)",
      dateLabel: "c. 740–722 BC (Dispersion) → Medieval Iberian Heraldry",
      yearStart: -740, yearEnd: 1200,
      corridor: "sea",
      color: "#43b581",
      symbols: ["Sword", "Walls & Towers of Shechem", "Castle / Gate"],
      tribalImg: "tribe-simeon.png",
      tribalCap: "Tribe of Simeon",
      tribalSub: "Red towered castle on a gold field",
      countryImg: "country-iberia-castile.svg",
      countryCap: "Castile & Iberian Heraldry",
      countrySub: "Golden three-towered castle on crimson",
      blessing: "Jacob's words to Simeon and Levi recalled their sword at Shechem and foretold that both tribes would be divided and scattered among Israel. Simeon received walled cities within Judah's southern allotment.",
      scripture: "Genesis 34:25–30; Genesis 49:5–7; Joshua 19:1–9",
      migration: "Dispersed both via Mediterranean maritime trade routes and alongside neighboring tribes after the 8th-century BC upheavals, Simeon is traditionally linked with Iberian settlements in Spain, Portugal, and Gibraltar, as well as pockets scattered across Western Europe.",
      heraldryNote: "Simeon's traditional emblems are the sword and the walled city gate or towers of Shechem. The triple-towered castle became the defining heraldic charge of Castile, Spain, Portugal, and Gibraltar, while swords appear combined with lions and eagles across scattered European shields.",
      path: [ [31.25, 34.79], WP.crete, WP.sicily, [39.5, 3.0], [40.4168, -3.7038] ],
      traits: [{"biblical":"'Divided in Jacob and scattered in Israel' (Gen 49:7)","match":"Dispersed pockets across Western Europe alongside major Iberian roots"},{"biblical":"Walled cities allotted within Judah (Josh 19:1–9)","match":"Golden three-towered castle emblem of Castile, Spain, Portugal & Gibraltar"},{"biblical":"Sword emblem from Shechem (Gen 49:5)","match":"Swords paired with towers, lions & eagles across Iberian and European heraldry"}],
      placeNames: {"places":["Iberia (Spain & Portugal)","Ebro River","Hibernia (Ireland)","Castile"],"note":"Traditional toponymic notes link Iberia, the Ebro River, and ancient Hibernia (Ireland) to the Hebrew patriarch Eber, alongside Simeon's walled-city castle motif in Castile and Gibraltar."}
    },
    {
      id: "levi",
      tribe: "Levi",
      country: "Western Europe & Ancient Britain",
      name: "Levi → Western Europe & Britain",
      lat: 52.1307, lon: -3.7837,
      originLat: 31.77, originLon: 35.23,
      region: "48 Levitical Cities across Israel → Western Europe & Ancient Britain",
      dateLabel: "c. 740–586 BC (Dispersion) → Ancient Celtic Era",
      yearStart: -740, yearEnd: 100,
      corridor: "overland",
      color: "#8c7ae6",
      symbols: ["Priestly Breastplate (Hoshen)", "12 Tribal Gemstones", "Urim & Thummim"],
      tribalImg: "tribe-levi.png",
      tribalCap: "Tribe of Levi",
      tribalSub: "High Priest's breastplate of 12 stones",
      countryImg: "country-celtic-britain.svg",
      countryCap: "Celtic & British Heritage",
      countrySub: "Priestly & ecclesiastical stone motif",
      blessing: "Set apart for the priesthood and teaching of the Law rather than a single territorial province, Levi was stationed in forty-eight cities distributed throughout all twelve tribes.",
      scripture: "Exodus 28:15–21; Numbers 35:1–8; Deuteronomy 33:8–11",
      migration: "Because Levites lived among every tribe, migration traditions place Levitical priestly families traveling alongside the northern and maritime migrations across Western Europe, with Britain serving as a later western refuge before the Christian era.",
      heraldryNote: "Levi's emblem is the High Priest's golden breastplate set with twelve gemstones representing the twelve tribes. Rather than a single royal state shield, Levitical symbolism appears in ecclesiastical, monastic, and Celtic heritage traditions across Britain and Western Europe.",
      path: [ [31.77, 35.23], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.danube, [49.0, 4.0], [52.1307, -3.7837] ],
      traits: [{"biblical":"Priests & teachers stationed across all tribes (Deut 33:8–10)","match":"Pan-European priestly and scholarly heritage with ancient Britain as a western refuge"},{"biblical":"No single territorial state allotment (Josh 13:14)","match":"Ecclesiastical, monastic & collegiate emblems rather than one royal state shield"},{"biblical":"Priestly breastplate of 12 tribal stones (Ex 28:15–21)","match":"Sacred stone, cross, and ecclesiastical motifs across Celtic Britain & Ireland"}],
      placeNames: {"places":["Celtic Britain","Wales & Western Europe","Monastic Centers"],"note":"Dispersed across Western Europe and Britain in priestly and scholarly communities rather than a single named territory."}
    },
    {
      id: "judah",
      tribe: "Judah",
      country: "Royal Houses of Europe (Britain & Ireland)",
      name: "Judah → Royal Houses (Britain & Ireland)",
      lat: 53.3498, lon: -6.2603,
      originLat: 31.53, originLon: 35.10,
      region: "Judea & Jerusalem → Ireland, Scotland, England & European Monarchies",
      dateLabel: "c. 700–586 BC (Sea & Exile Routes) → Medieval Royal Heraldry",
      yearStart: -700, yearEnd: 1300,
      corridor: "sea",
      color: "#3b82f6",
      symbols: ["Lion of Judah (Azure / Red)", "Royal Scepter", "David's Harp", "Scarlet Thread / Red Hand"],
      tribalImg: "tribe-judah.png",
      tribalCap: "Tribe of Judah",
      tribalSub: "Golden lion rampant on a blue field",
      countryImg: "country-uk-royal.png",
      countryCap: "Royal Arms (UK & Ireland)",
      countrySub: "Lions of England, Red Lion & Irish Harp",
      blessing: "Jacob blessed Judah as 'a lion's whelp' whose scepter and lawgiver would endure, heading the eastern camp of Israel. Judah's twin lines of Zerah (marked by the scarlet thread on his hand) and Perez (line of King David) gave rise to royal lion, red-hand, and harp emblems.",
      scripture: "Genesis 38:27–30; Genesis 49:8–10; 1 Samuel 16:23; Deuteronomy 33:7",
      migration: "Historical migration traditions trace early Zerah-Judah maritime voyages through the Mediterranean to Iberia and Ireland, alongside later post-586 BC royal traditions connecting Ireland, Scotland (Stone of Destiny), and England.",
      heraldryNote: "Traditional tribal color charts show Judah's Lion on azure blue, while royal European heraldry pairs the golden and red lions rampant with King David's golden harp (Ireland) and the Red Hand of Ulster—united together on the Royal Coat of Arms of the United Kingdom.",
      path: [ [31.53, 35.10], WP.crete, WP.sicily, WP.gibraltar, WP.biscay, [53.3498, -6.2603] ],
      traits: [{"biblical":"'The scepter shall not depart' & Lion's whelp (Gen 49:9–10)","match":"Royal lion heraldry & scepter regalia across England, Scotland, Ireland & Europe"},{"biblical":"David's harp (Perez) & scarlet-thread hand (Zerah)","match":"Golden Harp of Ireland, Red Lion of Scotland & Red Hand of Ulster united on UK Royal Arms"},{"biblical":"Covenant royal coronation tradition","match":"Historic coronation rites & Stone of Destiny (Ireland → Scotland → England)"}],
      placeNames: {"places":["Jutland (Jutes)","Tara (Ireland)","Scone (Scotland)"],"note":"Historical migration chronicles compare the name of Jutland and the ancient Jutes with Judah, alongside medieval royal traditions linking early Judean sea-routes to Tara in Ireland and Scone in Scotland."}
    },
    {
      id: "dan",
      tribe: "Dan",
      country: "Denmark",
      name: "Dan → Denmark",
      lat: 55.6761, lon: 12.5683,
      originLat: 33.25, originLon: 35.65,
      region: "Northern Israel (Laish/Dan) & Joppa → Danube Corridor & Denmark",
      dateLabel: "c. 740–722 BC (Assyrian Exile & Sea Routes) → Nordic Heraldry",
      yearStart: -740, yearEnd: 1190,
      corridor: "overland",
      color: "#22d3ee",
      symbols: ["Serpent / Viper", "Scales of Justice", "Eagle (Northern Camp)", "Lion's Whelp"],
      tribalImg: "tribe-dan.png",
      tribalCap: "Tribe of Dan",
      tribalSub: "Golden eagle displayed on a black field",
      countryImg: "country-denmark.png",
      countryCap: "Coat of Arms of Denmark",
      countrySub: "Royal arms of the Danes (Danmark)",
      blessing: "Dan ('to judge') was foretold to judge his people, to be 'a serpent by the way' biting the horse's heel, and by Moses to be 'a lion's whelp' leaping from Bashan. Dan also led Israel's northern camp under the eagle banner.",
      scripture: "Genesis 49:16–18; Judges 5:17; Judges 18:29; Deuteronomy 33:22",
      migration: "Known as seafarers ('why did Dan remain in ships?') and for naming settlements after their ancestor Dan, migration traditions trace Danite routes both along Black Sea rivers (Don, Dnieper, Danube) and by sea to Denmark ('Dan's March') and Scandinavia.",
      heraldryNote: "Dan's tribal emblems include the serpent, the scales of justice, the eagle, and the lion's whelp. The historic Coat of Arms of Denmark features three blue lions passant with hearts, while eagles and dragon-serpent motifs (such as the wyvern) spread widely across northern European heraldry.",
      path: [ [33.25, 35.65], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.danube, [52.0, 14.0], [55.6761, 12.5683] ],
      traits: [{"biblical":"'Dan shall judge his people' & 'remain in ships' (Judg 5:17)","match":"Seafaring Danish maritime heritage & historic Nordic legal assemblies (Things)"},{"biblical":"Naming settlements after patriarch Dan (Judg 18:29)","match":"River & regional place-names along the Black Sea–Danube route to Denmark ('Dan's March')"},{"biblical":"Serpent, scales, eagle & lion's whelp (Deut 33:22)","match":"Three lions passant on Denmark's arms plus northern European eagle & wyvern motifs"}],
      placeNames: {"places":["Don River","Dnieper River","Dniester River","Danube River","Danzig (Gdańsk)","Denmark (Danmark)","Donegal / Tuatha Dé Danann"],"note":"Judges 18:29 records Dan's distinctive habit of naming newly settled places 'after the name of Dan their father.' Traditional toponymic studies trace a continuous chain of Dan-root river and region names from the Black Sea steppe (Don, Dnieper, Dniester) along the Danube to the Baltic (Danzig), Denmark ('Dan's Mark'), and Ireland (Donegal & the legendary Tuatha Dé Danann)."}
    },
    {
      id: "naphtali",
      tribe: "Naphtali",
      country: "Northern & Western Europe",
      name: "Naphtali → Northern & Western Europe",
      lat: 48.7758, lon: 9.1829,
      originLat: 33.00, originLon: 35.50,
      region: "Upper Galilee → Northern & Western Europe (Stag Heraldry)",
      dateLabel: "c. 732–722 BC (Assyrian Exile) → Medieval European Heraldry",
      yearStart: -732, yearEnd: 1250,
      corridor: "overland",
      color: "#ec4899",
      symbols: ["Hind / Gazelle", "Leaping Stag", "Antlers"],
      tribalImg: "tribe-naphtali.png",
      tribalCap: "Tribe of Naphtali",
      tribalSub: "Golden stag on a purple field",
      countryImg: "country-europe-stag.svg",
      countryCap: "European Stag Heraldry",
      countrySub: "Classic three stag antlers (Württemberg / Europe)",
      blessing: "Jacob described Naphtali as 'a hind let loose: he giveth goodly words,' while Moses blessed Naphtali as 'satisfied with favour, and full with the blessing of the LORD.'",
      scripture: "Genesis 49:21; Deuteronomy 33:23; 2 Kings 15:29",
      migration: "Taken captive early during Tiglath-Pileser III's 732 BC Galilee campaign, Naphtali's migration path follows the overland Assyrian-to-Caucasus corridor into Central, Western, and Northern Europe.",
      heraldryNote: "The hind, gazelle, or leaping stag is Naphtali's signature emblem. Across Europe, stags and stag antlers became one of the most recognizable charges and shield supporters in regional heraldry—exemplified by historic Swabian/Württemberg arms and countless European family crests.",
      path: [ [33.00, 35.50], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.danube, [48.7758, 9.1829] ],
      traits: [{"biblical":"'A hind let loose: he giveth goodly words' (Gen 49:21)","match":"Mobile European settlement traditions and celebrated poetic & literary heritage"},{"biblical":"'Satisfied with favour' in fertile highlands (Deut 33:23)","match":"Prosperous upland regions across Central, Western & Northern Europe"},{"biblical":"Hind, gazelle & leaping stag emblem","match":"Iconic stag and antler charges across European regional arms (such as Württemberg) & family crests"}],
      placeNames: {"places":["Württemberg (Stag Antlers)","Hertford ('Hart Ford')","Northern & Western Europe"],"note":"European place-names and regional shields preserving stag/hart symbolism echo Naphtali's 'hind let loose' emblem."}
    },
    {
      id: "gad",
      tribe: "Gad",
      country: "Russia & Lithuania",
      name: "Gad → Russia & Lithuania",
      lat: 54.6872, lon: 25.2797,
      originLat: 32.15, originLon: 35.75,
      region: "Gilead (East of Jordan) → Lithuania & Russia (Eastern Europe)",
      dateLabel: "c. 740–732 BC (Assyrian Exile) → Medieval Eastern European Heraldry",
      yearStart: -740, yearEnd: 1350,
      corridor: "overland",
      color: "#ef4444",
      symbols: ["Armed Rider / Troop", "Encampment Tent", "Military Banner"],
      tribalImg: "tribe-gad.png",
      tribalCap: "Tribe of Gad",
      tribalSub: "Armed troop with spears and banners",
      countryImg: "country-lithuania.png",
      countryCap: "Coat of Arms of Lithuania",
      countrySub: "Vytis — armored mounted rider with sword",
      blessing: "Jacob declared, 'Gad, a troop shall overcome him: but he shall overcome at the last,' and Moses praised Gad for enlarging his borders and executing justice at the head of Israel's forces.",
      scripture: "Genesis 49:19; Deuteronomy 33:20–21; 1 Chronicles 5:26",
      migration: "Deported from Gilead east of the Jordan in the initial 740–732 BC Assyrian campaigns, Gad's overland trail leads north through the Caucasus passes onto the Eastern European steppe toward Lithuania and western Russia.",
      heraldryNote: "Gad's name means 'troop,' traditionally represented by an encampment tent or an armed horseman. The charging armored rider is the centerpiece of the national Coat of Arms of Lithuania (the Vytis) as well as the historic mounted rider emblem of Moscow and Russia.",
      path: [ [32.15, 35.75], WP.nineveh, WP.caucasus, WP.blackSeaN, [50.45, 30.52], [54.6872, 25.2797] ],
      traits: [{"biblical":"'A troop shall overcome him, but he shall overcome at last' (Gen 49:19)","match":"Eastern European frontier states enduring repeated invasions yet rebounding in strength"},{"biblical":"Enlarging borders at the head of Israel's forces (Deut 33:20–21)","match":"Vast territorial expansion across the Baltic and Eastern European plains"},{"biblical":"Armed mounted rider & encampment tent","match":"Charging armored knight on horseback (Lithuania's Vytis & Moscow/Russia's rider emblem)"}],
      placeNames: {"places":["Getae / Goths Corridor","Lithuania","Eastern European Steppe"],"note":"Historical migration traditions compare Gad's overland trail north of the Black Sea with the ancient Getae and Gothic corridors leading into Lithuania and western Russia."}
    },
    {
      id: "asher",
      tribe: "Asher",
      country: "Phoenician Ports, Iberia & Nordic Coast",
      name: "Asher → Maritime Ports & Nordic Coast",
      lat: 59.3293, lon: 18.0686,
      originLat: 33.10, originLon: 35.15,
      region: "Galilee Coast (near Tyre & Sidon) → Maritime Europe, Iberia & Sweden",
      dateLabel: "c. 1000–722 BC (Maritime Trade & Exile) → European Heraldry",
      yearStart: -1000, yearEnd: 1300,
      corridor: "sea",
      color: "#10b981",
      symbols: ["Olive Tree", "Royal Goblet / Cup", "Bread & Royal Dainties"],
      tribalImg: "tribe-asher.png",
      tribalCap: "Tribe of Asher",
      tribalSub: "Fruitful tree on a pale field",
      countryImg: "country-sweden.png",
      countryCap: "Nordic & Maritime Royal Arms",
      countrySub: "Great Coat of Arms of Sweden",
      blessing: "Jacob promised that 'out of Asher his bread shall be fat, and he shall yield royal dainties,' and Moses added, 'let him dip his foot in oil. Thy shoes shall be iron and brass.'",
      scripture: "Genesis 49:20; Deuteronomy 33:24–25; Joshua 19:24–31",
      migration: "Bordering the ancient Phoenician ports of Tyre and Sidon, Asherite sea-traders are linked in migration traditions with Mediterranean maritime voyages to Carthage, the mineral ports of Iberia, Britain/Ireland, and onward to northern European and Nordic coasts.",
      heraldryNote: "Asher's symbols are the abundant olive tree and the royal golden goblet or bread of kings. Royal crowns, goblets, and maritime abundance motifs recur across Iberian, British, and Nordic coats of arms.",
      path: [ [33.10, 35.15], WP.tyre, WP.crete, WP.sicily, WP.gibraltar, WP.biscay, [52.2, -7.1], [59.3293, 18.0686] ],
      traits: [{"biblical":"'His bread shall be fat; yield royal dainties' (Gen 49:20)","match":"Wealthy maritime trade ports supplying royal courts across Western & Northern Europe"},{"biblical":"'Dip his foot in oil; shoes of iron and brass' (Deut 33:24–25)","match":"Ancient Mediterranean mineral trade linking Tyre/Sidon with Iberian iron, British tin & Nordic coasts"},{"biblical":"Olive tree & golden royal goblet","match":"Maritime trade emblems, royal crowns & chalice motifs across Iberian, British & Nordic arms"}],
      placeNames: {"places":["Tyre & Sidon","Carthage","Iberian Ports","Waterford (Ireland)","Sweden / Dalarna"],"note":"Bordering the ancient Phoenician ports of Tyre and Sidon, Asherite trade routes are traditionally linked with western maritime ports across Iberia, Ireland (Waterford), Britain, and Scandinavia."}
    },
    {
      id: "issachar",
      tribe: "Issachar",
      country: "Germany & Central/Eastern Europe",
      name: "Issachar → Germany & Central Europe",
      lat: 52.5200, lon: 13.4050,
      originLat: 32.55, originLon: 35.35,
      region: "Jezreel Valley → Germany & Central / Eastern Europe",
      dateLabel: "c. 722 BC (Assyrian Exile) → Medieval Central European Heraldry",
      yearStart: -722, yearEnd: 1200,
      corridor: "overland",
      color: "#f59e0b",
      symbols: ["Burdened Donkey / Ass", "Sun & Crescent Moon", "Understanding of the Times"],
      tribalImg: "tribe-issachar.png",
      tribalCap: "Tribe of Issachar",
      tribalSub: "Black donkey with sun and crescent moon",
      countryImg: "country-germany.png",
      countryCap: "Coat of Arms of Germany",
      countrySub: "Central European imperial heraldry",
      blessing: "Jacob pictured Issachar as 'a strong ass couching down between two burdens' who saw that 'the land was pleasant,' while 1 Chronicles 12:32 notes Issachar's men 'had understanding of the times.'",
      scripture: "Genesis 49:14–15; Deuteronomy 33:18; 1 Chronicles 12:32",
      migration: "Carried into Assyrian exile with the fall of Samaria (722 BC), Issachar's overland migration path crosses the Caucasus and Black Sea steppe into the fertile heartland of Central Europe between Western Europe and the East.",
      heraldryNote: "Traditional charts assign Issachar the donkey (patient strength between two burdens) alongside the sun and moon (reckoning of the times). Donkey crests appear in historic German and Polish family heraldry, while the central European heartland sits squarely between western and eastern powers.",
      path: [ [32.55, 35.35], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.danube, [52.5200, 13.4050] ],
      traits: [{"biblical":"'Strong ass couching down between two burdens' (Gen 49:14)","match":"Central European heartland (Germany & Poland) positioned between Western Europe & the East"},{"biblical":"'Saw that rest was good, and the land pleasant' (Gen 49:15)","match":"Fertile agricultural and industrial heartland of Central Europe"},{"biblical":"'Understanding of the times' — sun & moon (1 Chr 12:32)","match":"Renowned Central European astronomical & scientific traditions alongside historic donkey crests"}],
      placeNames: {"places":["Central European Heartland","Germany","Poland"],"note":"Located between Western Europe and Eastern powers, matching Genesis 49:14 ('couching down between two burdens')."}
    },
    {
      id: "zebulun",
      tribe: "Zebulun",
      country: "Netherlands (Holland)",
      name: "Zebulun → Netherlands (Holland)",
      lat: 52.3676, lon: 4.9041,
      originLat: 32.72, originLon: 35.22,
      region: "Lower Galilee → Netherlands (Holland & North Sea Harbors)",
      dateLabel: "c. 722 BC (Assyrian Exile) → Dutch Maritime Republic",
      yearStart: -722, yearEnd: 1600,
      corridor: "overland",
      color: "#38bdf8",
      symbols: ["Sailing Ship", "Haven of the Sea", "Harbor Waves"],
      tribalImg: "tribe-zebulun.png",
      tribalCap: "Tribe of Zebulun",
      tribalSub: "Ancient sailing ship at harbor waves",
      countryImg: "country-holland.png",
      countryCap: "Coat of Arms of Holland",
      countrySub: "Historic Dutch & Frisian maritime heraldry",
      blessing: "Jacob foretold that 'Zebulun shall dwell at the haven of the sea; and he shall be for an haven of ships,' and Moses added that they would draw upon 'the abundance of the seas, and of treasures hid in the sand.'",
      scripture: "Genesis 49:13; Deuteronomy 33:18–19",
      migration: "Following the 722 BC Assyrian exile, migration traditions trace Zebulun's overland route through the Caucasus and northern European river basins to the low-lying North Sea coast of the Netherlands (Holland & Friesland).",
      heraldryNote: "Zebulun's hallmark emblem is the sailing ship and safe harbor. Holland's historic maritime cities, reclaimed coastal lands, and Rotterdam—one of the world's great harbors—pair directly with historic Dutch ship crests and the Coat of Arms of Holland.",
      path: [ [32.72, 35.22], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.centralEu, [52.3676, 4.9041] ],
      traits: [{"biblical":"'Dwell at the haven of the sea; haven of ships' (Gen 49:13)","match":"Maritime Dutch Republic and Rotterdam—one of the world's busiest shipping harbors"},{"biblical":"'Abundance of the seas & treasures hid in sand' (Deut 33:19)","match":"Over a third of Holland reclaimed from the North Sea via dikes & maritime commerce"},{"biblical":"Sailing ship & harbor waves","match":"Historic Dutch Republic ship crests and the maritime Coat of Arms of Holland"}],
      placeNames: {"places":["Holland","Zeeland ('Sea-Land')","Rotterdam","Friesland"],"note":"Reflecting Genesis 49:13 ('a haven of ships'), Zebulun's maritime place-name associations center on the low-lying North Sea provinces of Holland, Zeeland, Friesland, and the port of Rotterdam."}
    },
    {
      id: "ephraim",
      tribe: "Ephraim",
      country: "Great Britain",
      name: "Ephraim → Great Britain",
      lat: 51.5074, lon: -0.1278,
      originLat: 32.22, originLon: 35.26,
      region: "Central Hill Country (Samaria) → Great Britain",
      dateLabel: "c. 722 BC (Fall of Samaria) → British Royal Heraldry",
      yearStart: -722, yearEnd: 1707,
      corridor: "overland",
      color: "#a855f7",
      symbols: ["Unicorn (Wild Ox)", "Bullock", "Pushing Horns"],
      tribalImg: "tribe-ephraim.png",
      tribalCap: "Tribe of Ephraim",
      tribalSub: "White unicorn on a green field",
      countryImg: "country-scotland-unicorn.png",
      countryCap: "British Royal Arms (Unicorn)",
      countrySub: "Crowned Unicorn & Lion royal supporters",
      blessing: "Receiving Jacob's crossed-hand firstborn blessing over Joseph's house, Ephraim was promised to become 'a multitude of nations,' and Moses declared 'his glory is like the firstling of his bullock, and his horns are like the horns of unicorns.'",
      scripture: "Genesis 48:14–20; Deuteronomy 33:13–17",
      migration: "As the leading tribe of the northern Kingdom of Israel (Samaria, fell 722 BC), Ephraim's traditional migration path moves from Assyria over the Caucasus and across northern Europe to the British Isles.",
      heraldryNote: "Ephraim's shield shows a white unicorn on a green field, drawn from Deuteronomy 33:17. In Moses' blessing of Joseph, which names both Ephraim and Manasseh, the King James Version says: 'His glory is like the firstling of his bullock, and his horns are like the horns of unicorns.' The Hebrew word translated 'unicorns' there refers to the wild ox. In British heraldry, the crowned Unicorn is a royal supporter of the United Kingdom.",
      path: [ [32.22, 35.26], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.centralEu, [51.5074, -0.1278] ],
      traits: [{"biblical":"Promised 'a multitude (company) of nations' (Gen 48:19)","match":"The British Commonwealth and historic global family of nations"},{"biblical":"'Horns like the horns of unicorns' & bull banner (Deut 33:17)","match":"Crowned Unicorn royal supporter on British Coat of Arms & traditional John Bull emblem"},{"biblical":"Firstborn birthright portion over Joseph's house (1 Chr 5:1–2)","match":"Global maritime, industrial & diplomatic prominence following earlier continental empires"}],
      placeNames: {"places":["England (Angles)","East Anglia","British Isles"],"note":"Traditional heraldic studies note the Anglo-Saxon tribal name Angles (linked in those traditions to bull/horn symbolism) across England and the wider British Isles."}
    },
    {
      id: "manasseh",
      tribe: "Manasseh",
      country: "United States",
      name: "Manasseh → United States",
      lat: 38.9072, lon: -77.0369,
      originLat: 32.60, originLon: 35.80,
      region: "Bashan & Central Canaan → Britain → United States",
      dateLabel: "c. 740–722 BC (Assyrian Exile) → AD 1776–1782 Great Seal",
      yearStart: -740, yearEnd: 1782,
      corridor: "overland",
      color: "#60a5fa",
      symbols: ["Fruitful Bough", "Archers and Arrows", "Bow"],
      tribalImg: "tribe-manasseh.png",
      tribalCap: "Tribe of Manasseh",
      tribalSub: "Fruitful olive branch and sheaf of arrows on a green field",
      countryImg: "country-usa.png",
      countryCap: "Great Seal of the United States",
      countrySub: "Bald Eagle clutching 13 arrows & olive branch",
      blessing: "Jacob crossed his arms to bless Joseph's sons—promising Manasseh, 'he also shall become a people, and he also shall be great'—while Joseph's bow 'abode in strength.'",
      scripture: "Genesis 48:14–19; Genesis 49:22–26; Deuteronomy 33:17",
      migration: "Deported from Bashan and Samaria (740–722 BC), migration traditions trace Manasseh alongside Ephraim across Europe to the British Isles and onward across the Atlantic to North America.",
      heraldryNote: "Manasseh's shield draws on Jacob's blessing of Joseph, the father of Manasseh and Ephraim, in Genesis 49:22–24: 'Joseph is a fruitful bough, even a fruitful bough by a well; whose branches run over the wall.' The archers shot at him, but 'his bow abode in strength.' These verses do not name the kind of plant; the shield depicts the fruitful bough as an olive branch beside a sheaf of arrows. Adopted in 1782, the Great Seal of the United States features an eagle holding an olive branch and thirteen arrows.",
      path: [ [32.60, 35.80], WP.nineveh, WP.caucasus, WP.blackSeaN, WP.centralEu, [51.5, -0.1], [46.0, -35.0], [38.9072, -77.0369] ],
      traits: [{"biblical":"Promised to become 'a single great nation' (Gen 48:19)","match":"Rise of the United States as a single vast, prosperous nation following the British Empire"},{"biblical":"'His bow abode in strength' — bundle of arrows (Gen 49:24)","match":"Great Seal of the United States (1782) showing the eagle clutching 13 arrows & an olive branch"},{"biblical":"Jacob's crossed-arms blessing (Gen 48:14)","match":"Diagonal saltire cross heritage carried from early Anglo-Saxon & British flags to North America"}],
      placeNames: {"places":["Mercia (Saltire Heritage)","Thirteen Colonies","United States"],"note":"Traces the diagonal cross heritage from ancient Mercia and Britain across the Atlantic to the thirteen founding states and the United States."}
    },
    {
      id: "benjamin",
      tribe: "Benjamin",
      country: "Norway",
      name: "Benjamin → Norway",
      lat: 59.9139, lon: 10.7522,
      originLat: 31.86, originLon: 35.22,
      region: "Benjamin Plateau (north of Jerusalem) → Norway (Oslo)",
      dateLabel: "c. 722–586 BC (Dispersion) → Nordic Heraldry",
      yearStart: -722, yearEnd: 1280,
      corridor: "overland",
      color: "#fb923c",
      symbols: ["Wolf of Benjamin", "Light-Bearer / Torch"],
      tribalImg: "tribe-benjamin.png",
      tribalCap: "Tribe of Benjamin",
      tribalSub: "Black wolf on blue and gold stripes",
      countryImg: "country-norway.png",
      countryCap: "Coat of Arms of Norway",
      countrySub: "Norwegian royal heraldry (Oslo wolf motif)",
      blessing: "Jacob's final tribal blessing declared, 'Benjamin shall ravin as a wolf: in the morning he shall devour the prey, and at night he shall divide the spoil,' while Moses called Benjamin 'the beloved of the LORD.'",
      scripture: "Genesis 49:27; Deuteronomy 33:12; 1 Kings 11:36",
      migration: "Remaining with Judah as a 'light' in Jerusalem before later dispersions, migration traditions trace Benjaminite branches northward through Europe into Scandinavia and Norway.",
      heraldryNote: "The wolf is Benjamin's traditional heraldic charge. Alongside Norway's historic royal coat of arms, wolf motifs appear prominently in Norwegian regional and family heraldry and historic Nordic emblems.",
      path: [ [31.86, 35.22], WP.nineveh, WP.caucasus, WP.blackSeaN, [53.5, 19.0], [59.9139, 10.7522] ],
      traits: [{"biblical":"'Benjamin shall ravin as a wolf... divide the spoil' (Gen 49:27)","match":"Bold Nordic seafaring and frontier heritage along Norway's fjords and North Sea coast"},{"biblical":"'Beloved of the LORD shall dwell in safety' (Deut 33:12)","match":"Enduring northern kingdom with a distinct, resilient national identity"},{"biblical":"Fierce prowling wolf emblem","match":"Norwegian royal heraldry and traditional wolf motifs in Oslo & Nordic regional arms"}],
      placeNames: {"places":["Norway","Oslo (Wolf Motif)","North Sea Fjords"],"note":"Nordic regional traditions pair Benjamin's wolf emblem with Norway and historic wolf heraldry in Oslo and Scandinavia."}
    }
  ];

  var byId = {};
  TRIBES.forEach(function (t) { byId[t.id] = t; });

  var DOCS = [
    {
      id: "doc-spartans",
      kindTag: "doc",
      shortName: "Letter of the Spartans",
      name: "Letter of the Spartans (1 Maccabees 12:1\u201323)",
      lat: 37.0755, lon: 22.4303,
      region: "Sparta (Lacedaemon), Peloponnese, Greece",
      dateLabel: "c. 300\u2013145 BC (King Areus & Jonathan Maccabeus)",
      yearStart: -300, yearEnd: -145,
      color: "#fbbf24",
      img: "doc-spartans.svg",
      imgCap: "Diplomatic Correspondence between Sparta & Jerusalem (1 Maccabees 12)",
      summary: "Recorded in 1 Maccabees 12:1\u201323 (and renewed in 14:20\u201323), High Priest Jonathan Maccabeus sent envoys to Sparta citing an earlier letter from King Areus I of Sparta (reigned 309\u2013265 BC) to High Priest Onias in Jerusalem. Areus wrote that ancient Spartan records testified that the Spartans (Lacedaemonians) and the Judeans were brethren descended from Abraham.",
      significance: "One of the earliest surviving ancient diplomatic texts explicitly linking a Greek/European city-state to the Abrahamic family in eastern Mediterranean archives, also echoed by the first-century historian Josephus (Antiquities 12.4.10).",
      scripture: "1 Maccabees 12:1\u201323; 1 Maccabees 14:20\u201323; Josephus, Antiquities 12.225\u2013227",
      timeline: "c. 300 BC (King Areus I writes to Onias) \u2192 c. 145 BC (Jonathan Maccabeus renews alliance) \u2192 c. 142 BC (Spartans reply to Simon on bronze tablets)"
    },
    {
      id: "doc-arbroath",
      kindTag: "doc",
      shortName: "Declaration of Arbroath",
      name: "Declaration of Arbroath · Arbroath Abbey, Scotland (April 6, 1320)",
      lat: 56.5625, lon: -2.5825,
      region: "Arbroath Abbey, Angus, Scotland",
      dateLabel: "April 6, 1320 AD (Reign of King Robert the Bruce)",
      yearStart: 1320, yearEnd: 1320,
      color: "#fbbf24",
      img: "doc-arbroath.svg",
      imgCap: "Scottish Barons' Letter to Pope John XXII (April 6, 1320 AD)",
      summary: "Sealed by Scottish barons and nobles at Arbroath Abbey on April 6, 1320 AD and sent to Pope John XXII, the Declaration of Arbroath asserted Scotland's sovereignty and independence from English rule. Its opening historical preamble recounts the medieval Scottish chronicle that their ancestors journeyed from Greater Scythia (north of the Black Sea & Caucasus) across the Tyrrhenian Sea and Pillars of Hercules, dwelling long in Spain before settling in Scotland.",
      significance: "Preserves the famous medieval Scottish migration tradition tracing a route from Scythia through the Mediterranean and Iberia to the British Isles—paralleling the overland Scythian/Caucasus and Mediterranean corridors shown on this map.",
      scripture: "Medieval Scottish Chronicle (National Records of Scotland, SP13/7)",
      timeline: "1314 AD (Battle of Bannockburn) \u2192 April 6, 1320 AD (Sealed at Arbroath Abbey) \u2192 1328 AD (Treaty of Edinburgh\u2013Northampton recognizes Scottish independence)"
    },
    {
      id: "doc-scone",
      kindTag: "doc",
      shortName: "Stone of Scone",
      name: "Stone of Scone / Stone of Destiny (c. 843 AD \u2192 2024)",
      lat: 56.4228, lon: -3.4375,
      region: "Scone Abbey & Perth Museum, Perthshire, Scotland",
      dateLabel: "c. 843 AD \u2192 1296 \u2192 1996 \u2192 2024 AD",
      yearStart: 843, yearEnd: 2024,
      color: "#fbbf24",
      img: "doc-scone.svg",
      imgCap: "Coronation Stone of Scottish & British Monarchs (Scone \u2192 Westminster \u2192 Perth)",
      summary: "The oblong block of red sandstone used for centuries in the crowning of Scottish monarchs at Scone Abbey and later built into the Coronation Chair at Westminster Abbey for British monarchs. Medieval Irish and Scottish chronicles traditionally identified the stone (Lia F\u00e1il / Stone of Destiny) with Jacob's Pillar Stone at Bethel (Genesis 28:18\u201322), carried by sea to Ireland (Hill of Tara) and onward to Scotland.",
      significance: "Links royal coronation custom directly across Ireland, Scotland, and England—the same three crowns united on the modern British Royal Coat of Arms alongside the Lion and Harp.",
      scripture: "Genesis 28:18\u201322; 2 Kings 11:14 (Standing by the Pillar at Coronation)",
      timeline: "c. 843 AD (Kenneth MacAlpin at Scone) \u2192 1296 AD (Taken to Westminster Abbey by Edward I) \u2192 1996 AD (Returned to Edinburgh Castle) \u2192 2024 AD (Displayed at Perth Museum; used in 2023 Coronation)"
    }
  ];

  var DAN_TRAIL_PINS = [
    {
      id: "dan-don",
      kindTag: "dan-trail",
      shortName: "Don River",
      name: "Dan Trail: Don River (Tanais)",
      lat: 47.2220, lon: 39.7203,
      region: "Sea of Azov / North Caucasus Steppe",
      dateLabel: "c. 700\u2013500 BC (Post-Assyrian Steppe Corridor)",
      yearStart: -700, yearEnd: -500,
      color: "#22d3ee",
      summary: "First major river north of the Caucasus Mountains along the overland corridor from Assyria. Traditional Danite toponymy notes the Don (ancient Tanais) as the easternmost major European waterway carrying the Dan/Don river-name root.",
      scripture: "Judges 18:29 (Naming territories after Dan); Genesis 49:17 ('A serpent by the way')"
    },
    {
      id: "dan-dnieper",
      kindTag: "dan-trail",
      shortName: "Dnieper River",
      name: "Dan Trail: Dnieper River (Danapris)",
      lat: 47.8388, lon: 35.1396,
      region: "Northern Black Sea Steppe (Ukraine)",
      dateLabel: "c. 700\u2013500 BC (Black Sea River Corridor)",
      yearStart: -700, yearEnd: -500,
      color: "#22d3ee",
      summary: "Known in late antiquity as the Danapris, the Dnieper is the second great Black Sea river moving westward from the Caucasus—frequently cited in traditional Danite migration charts as part of the 'Dan' river-name chain across Scythia.",
      scripture: "Judges 18:29; Joshua 19:47"
    },
    {
      id: "dan-dniester",
      kindTag: "dan-trail",
      shortName: "Dniester River",
      name: "Dan Trail: Dniester River (Danastris)",
      lat: 46.4800, lon: 30.2500,
      region: "Northwestern Black Sea Basin",
      dateLabel: "c. 700\u2013500 BC (Black Sea River Corridor)",
      yearStart: -700, yearEnd: -500,
      color: "#22d3ee",
      summary: "Known historically as the Danastris, the Dniester sits directly between the Dnieper and the Danube, forming the third consecutive Dan-root river along the northern Black Sea migration corridor into Central Europe.",
      scripture: "Judges 18:29; Genesis 49:16\u201317"
    },
    {
      id: "dan-danube",
      kindTag: "dan-trail",
      shortName: "Danube River",
      name: "Dan Trail: Danube River (Danubius)",
      lat: 47.4979, lon: 19.0402,
      region: "Central Europe (Danube Basin)",
      dateLabel: "c. 600\u2013400 BC (Central European Corridor)",
      yearStart: -600, yearEnd: -400,
      color: "#22d3ee",
      summary: "Europe's great east-to-west highway from the Black Sea into the heart of Germany and Central Europe. Traditional migration studies highlight the Danube (Danubius / Donau) as the central artery linking the Black Sea steppe to Northern Europe.",
      scripture: "Judges 18:29; Deuteronomy 33:22"
    },
    {
      id: "dan-danzig",
      kindTag: "dan-trail",
      shortName: "Danzig (Gda\u0144sk)",
      name: "Dan Trail: Danzig / Gda\u0144sk (Baltic Coast)",
      lat: 54.3520, lon: 18.6466,
      region: "Baltic Sea Coast (Northern Corridor to Denmark)",
      dateLabel: "c. 500 BC\u2013Medieval Baltic Trade Era",
      yearStart: -500, yearEnd: 1200,
      color: "#22d3ee",
      summary: "Historic Baltic seaport at the mouth of the Vistula along the northern route from Central Europe toward Jutland and Denmark—often noted in Danite place-name lists alongside Denmark ('Dan's Mark').",
      scripture: "Judges 5:17 ('Why did Dan remain in ships?')"
    },
    {
      id: "dan-donegal",
      kindTag: "dan-trail",
      shortName: "Donegal (Ireland)",
      name: "Dan Trail: Donegal & Tuatha D\u00e9 Danann (Ireland)",
      lat: 54.6542, lon: -8.1105,
      region: "Northwestern Ireland (Donegal / Ulster)",
      dateLabel: "c. 600 BC\u2013Medieval Irish Chronicles",
      yearStart: -600, yearEnd: 1100,
      color: "#22d3ee",
      summary: "Irish medieval chronicles recount the arrival of the seafaring Tuatha D\u00e9 Danann, while northern Irish place-names such as Donegal, Dingle, and the River Bann/Dan are frequently cited in traditional Danite sea-route studies connecting Denmark and the Mediterranean to Ireland.",
      scripture: "Judges 5:17; Judges 18:29"
    }
  ];


  // GS-277: dated Historical & Scientific Evidence pins. Presents the older classical and
  // medieval texts alongside modern ancient-DNA, linguistic, and cuneiform findings.
  var EVIDENCE_PINS = [
    {
      id: "ev-ancient-dna",
      kindTag: "evidence",
      shortName: "Ancient DNA & Levantine Continuity",
      name: "Ancient DNA & Levantine Continuity (c. 1800 BC \u2013 Present)",
      mapLabel: "Ancient DNA & Levantine Continuity\n(c. 1800 BC \u2013 Present)",
      labelDx: -10, labelDy: 6, labelSide: "left",
      lat: 32.585, lon: 35.184,
      region: "Megiddo & the Levant (Sidon, Megiddo, Ashkelon & northern Israel)",
      dateLabel: "c. 1800 BC \u2013 Present (Bronze & Iron Age samples; studies published 2017\u20132020)",
      yearStart: -1800, yearEnd: 2026,
      color: "#c084fc",
      sections: [
        ["Ancient DNA Findings", "Peer-reviewed ancient-DNA studies have sequenced Bronze and Iron Age people buried in the Levant. Samples from Sidon on the Phoenician coast (published 2017), from Megiddo and other sites in northern Israel and the southern Levant (published 2020), and from the Philistine city of Ashkelon (published 2019) show that the Bronze Age Canaanite population of the region continued, with later admixture, into the Iron Age peoples of Israel, Judah, and their neighbors. At Ashkelon, an influx of southern-European-related ancestry appeared in the early Iron Age and was largely diluted within about two centuries."],
        ["Continuity in the Levant & Jewish Diaspora Communities", "Genome-wide comparisons find that present-day Lebanese and other Levantine populations derive much of their ancestry from the Bronze Age Canaanites. Jewish diaspora communities\u2014including Ashkenazi, Sephardi, and Mizrahi Jews\u2014share substantial ancestry tracing back to the ancient Levant, combined with varying degrees of admixture from the regions where each community later lived."],
        ["Y-Chromosome Lineages", "Y-chromosome lineages common in the Levant and among many Jewish communities include haplogroups J1 and J2. In Northern and Western Europe the most frequent Y-chromosome lineages are R1b and, farther east and north, R1a. Haplogroups are shared across many populations and do not by themselves identify any individual\u2019s ancestry, but their overall distribution is one line of evidence used alongside genome-wide data."],
        ["What This Means for the Migration Question", "Taken together, modern population genetics does not show a mass Iron Age migration from Israel that replaced or substantially reshaped the populations of Northern or Western Europe. The older texts and traditions on this layer are presented alongside these findings so readers can weigh both."]
      ],
      source: "Haber et al., American Journal of Human Genetics (2017), Sidon; Feldman et al., Science Advances (2019), Ashkelon; Agranat-Tamir et al., Cell (2020), Bronze & Iron Age southern Levant including Megiddo",
      timeline: "c. 1800\u20131200 BC (Bronze Age Canaanite burials) \u2192 c. 1200\u2013586 BC (Iron Age Israel, Judah & Philistia) \u2192 2017 (Sidon study) \u2192 2019 (Ashkelon study) \u2192 2020 (southern Levant study) \u2192 Present (modern Levantine & Jewish diaspora populations)"
    },
    {
      id: "ev-assyrian-archives",
      kindTag: "evidence",
      shortName: "Assyrian Archives: Nimrud & Assur",
      name: "Assyrian Cuneiform Archives \u2014 Nimrud & Assur (722\u2013612 BC)",
      mapLabel: "Assyrian Archives \u2014 Nimrud & Assur\n(722\u2013612 BC)",
      labelDx: -10, labelDy: -4, labelSide: "left",
      lat: 36.098, lon: 43.329,
      region: "Nimrud (Kalhu), Assyria, northern Iraq",
      dateLabel: "722\u2013612 BC (Fall of Samaria to the Fall of Assyria)",
      yearStart: -722, yearEnd: -612,
      color: "#c084fc",
      sections: [
        ["What the Tablets Record", "After the fall of Samaria (722 BC), Assyrian royal inscriptions and administrative tablets from Nimrud (Kalhu) and Assur record people deported from the northern kingdom of Israel. Assyrian texts call Israel Bit-Humri, the \u201cHouse of Omri.\u201d The tablets list Israelites among soldiers, charioteers, craftsmen, and workers in Assyrian service, and some carry names containing the divine element Yah (Yahweh)."],
        ["Living & Assimilating in Assyria, Media & Babylon", "These records show deported northern Israelites living, serving, and gradually assimilating inside Assyria and in the cities of the Medes (2 Kings 17:6), and later in Babylonia. They document resettled communities rather than a single body leaving the empire together."],
        ["How It Relates to the Older Migration View", "Older writers who traced Israel north and west often began from the same deportations. The cuneiform archives, read more fully in the 20th century, are the main reason many modern historians conclude that large numbers of the exiles remained and were absorbed in Mesopotamia and Media."]
      ],
      source: "2 Kings 17:5\u20136, 18:11; Sargon II inscriptions; Nimrud & Assur administrative tablets",
      timeline: "722 BC (Samaria falls; deportations begin) \u2192 8th\u20137th centuries BC (Israelites recorded in Nimrud & Assur tablets) \u2192 612 BC (Nineveh falls) \u2192 20th century (archives deciphered and published)"
    },
    {
      id: "ev-2-esdras",
      kindTag: "evidence",
      shortName: "2 Esdras: Arsareth",
      name: "2 Esdras (4 Ezra) 13:40\u201346 \u2014 Arsareth / Seret River (c. AD 90\u2013100)",
      mapLabel: "2 Esdras 13:40\u201346 \u2014 Arsareth / Seret\n(c. AD 90\u2013100)",
      labelDx: -10, labelDy: -4, labelSide: "left",
      lat: 46.5, lon: 26.9,
      region: "Seret (Siret) River & the Carpathians, Romania",
      dateLabel: "c. AD 90\u2013100 (late 1st century AD Jewish apocalypse)",
      yearStart: 90, yearEnd: 100,
      color: "#c084fc",
      sections: [
        ["What the Text Says", "2 Esdras (4 Ezra), a Jewish apocalypse written near the end of the 1st century AD, describes the Ten Tribes taken captive by Shalmaneser. It says they decided to leave the multitude of the nations and go to a more distant region where no human beings had ever lived, entered by the narrow passages of the Euphrates, and traveled a journey of a year and a half to a country called Arzareth (Arsareth)."],
        ["The Seret River Link", "Several older commentators connected the name Arsareth with the Seret (Siret) River, which flows from the Carpathian Mountains through Romania to the Danube near the Black Sea. This pin marks that proposed region. The identification is a later interpretation; the text itself does not name the Seret."],
        ["Place in the Migration Tradition", "This passage became one of the most frequently cited ancient texts for the view that the Ten Tribes traveled far to the north and west after the Assyrian exile."]
      ],
      source: "2 Esdras (4 Ezra) 13:40\u201346; 2 Kings 17:6",
      timeline: "722 BC (Assyrian exile of the northern kingdom) \u2192 c. AD 90\u2013100 (2 Esdras written) \u2192 later centuries (commentators link Arsareth with the Seret River)"
    },
    {
      id: "ev-josephus",
      kindTag: "evidence",
      shortName: "Josephus: Beyond the Euphrates",
      name: "Josephus, Antiquities 11.5.2 \u2014 Beyond the Euphrates (AD 93\u201394)",
      mapLabel: "Josephus 11.5.2 \u2014 Beyond the Euphrates (AD 93\u201394)",
      labelDx: 12, labelDy: 12, labelSide: "below",
      lat: 33.094, lon: 44.581,
      region: "Ctesiphon, Parthian Mesopotamia (east of the Euphrates)",
      dateLabel: "AD 93\u201394 (Josephus, Antiquities of the Jews)",
      yearStart: 93, yearEnd: 94,
      color: "#c084fc",
      sections: [
        ["What Josephus Wrote", "Recounting the return from the Babylonian exile under Ezra, the first-century Jewish historian Josephus wrote that only two tribes in Asia and Europe were subject to the Romans, \"while the ten tribes are beyond Euphrates till now, and are an immense multitude, and not to be estimated by numbers.\""],
        ["How It Has Been Read", "Josephus places the Ten Tribes east of the Euphrates in his own day, in the Parthian world of Mesopotamia and beyond. Later writers who traced Israel into Europe often cited this statement as evidence that the tribes still existed as a distinct multitude centuries after the Assyrian exile, while others read it as referring to Jewish communities remaining in Mesopotamia and Media."]
      ],
      source: "Josephus, Antiquities of the Jews 11.5.2 (11.133); Ezra 1\u20132",
      timeline: "538 BC (return from Babylon begins) \u2192 c. 458 BC (Ezra\u2019s return) \u2192 AD 93\u201394 (Josephus completes the Antiquities)"
    },
    {
      id: "ev-behistun",
      kindTag: "evidence",
      shortName: "Behistun: Saka & Gimirri",
      name: "Behistun Inscription \u2014 Saka & Gimirri (520 BC)",
      mapLabel: "Behistun \u2014 Saka & Gimirri (520 BC)",
      labelDx: 10, labelDy: 0, labelSide: "right",
      lat: 34.391, lon: 47.436,
      region: "Mount Behistun (Bisotun), western Iran",
      dateLabel: "c. 520 BC (Darius I) & Assyrian annals of the 700s\u2013600s BC",
      yearStart: -720, yearEnd: -520,
      color: "#c084fc",
      sections: [
        ["The Inscription", "Carved high on a cliff around 520 BC, the trilingual inscription of Darius I (Old Persian, Elamite, and Babylonian) lists the lands and peoples of his empire, including the Saka (Scythians). Assyrian annals of the 8th and 7th centuries BC name the Gimirri (Cimmerians), steppe peoples who moved through the Caucasus and Anatolia."],
        ["Why Older Writers Linked Them to Israel", "Around the same centuries that Assyria deported the House of Omri (Bit-Humri) into Media, these names appear in the same broad region. Many 18th- and 19th-century writers connected Bit-Humri with the Gimirri and the later Cimbri, and Saka with the Saxons, treating the similar sounds as traces of Israelite migration into Europe."],
        ["What Modern Linguistics Finds", "Modern comparative linguistics identifies Scythian and Cimmerian as Indo-European (Iranian) languages, not Semitic Hebrew. This is the main reason most historians today do not accept the name links between Bit-Humri, the Cimmerians, the Saka, and the Saxons."]
      ],
      source: "Behistun Inscription of Darius I (c. 520 BC); Assyrian royal annals naming the Gimirri; 2 Kings 17:6",
      timeline: "c. 714 BC (Assyrian records of the Gimirri) \u2192 722\u2013720 BC (deportation of Israel) \u2192 c. 520 BC (Behistun Inscription names the Saka) \u2192 1835\u20131847 (Behistun inscription deciphered) \u2192 1800s (name links proposed in European books)"
    },
    {
      id: "ev-smithsonian-1856",
      kindTag: "evidence",
      shortName: "Smithsonian 1856: Lost Tribes in America",
      name: "Smithsonian Vol. 8 (1856) \u2014 \"Lost Tribes in America\" Hypothesis",
      mapLabel: "Smithsonian Vol. 8 (1856)\n\"Lost Tribes in America\" Hypothesis",
      labelDx: 10, labelDy: 0, labelSide: "right",
      lat: 38.8888, lon: -77.0260,
      region: "Smithsonian Institution, Washington, D.C.",
      dateLabel: "1856 (Smithsonian Contributions to Knowledge, Vol. 8) \u00b7 theories surveyed from 1650\u20131856",
      yearStart: 1650, yearEnd: 1856,
      color: "#c084fc",
      sections: [
        ["What the 1856 Volume Surveyed", "In 1856 the Smithsonian Institution published Samuel Foster Haven's memoir Archaeology of the United States in Smithsonian Contributions to Knowledge, Volume 8. Haven surveyed the many 16th- to 19th-century theories about how the Americas were populated. He observed that, among theories drawn from sacred history, the idea that Native American peoples descended wholly or in part from the Ten Lost Tribes of Israel had \"the warmest and most numerous supporters.\" Writers he discussed included Thomas Thorowgood (Jews in America, 1650), the missionary John Eliot, and Antonio de Montezinos (Montesinos), whose account of meeting people in South America who recited the Shema was widely retold."],
        ["The Four Historical Arguments Haven Cataloged", "1) Assyrian deportation: Shalmaneser carried the Ten Tribes into northeastern Assyria and Media (2 Kings 17:6), and older writers theorized that from there they moved northeast across Asia toward a crossing into America. 2) 2 Esdras 13:40\u201346: the Ten Tribes traveled a year and a half to a distant, uninhabited \"further country\" called Arsareth (\"another land\"), which some writers placed beyond Asia. 3) Reported similarities in customs and traditions between Native American peoples and ancient Israel. 4) Claimed parallels in Hebrew words and idioms (and, in some versions, Welsh words) in Native American languages."],
        ["Haven's Own Conclusion in the Same Volume", "Haven was cataloging earlier writers' theories, not endorsing them. In the same 1856 volume he concluded that the peoples of the Americas came from different parts of Asia, entering by way of the northern Pacific and the Bering Strait region, rather than from a migration of the Ten Tribes."],
        ["What Modern Ancient DNA Finds", "Modern ancient-DNA studies agree with an Asian origin: the ancestry of Indigenous peoples across the Americas traces largely to Siberian and Northeast Asian populations who spread from Beringia, rather than to an Iron Age migration from Israel. The older 1650\u20131856 arguments are presented here alongside these findings so readers can weigh both."]
      ],
      source: "Samuel Foster Haven, Archaeology of the United States, Smithsonian Contributions to Knowledge, Vol. 8 (1856); Thomas Thorowgood, Jews in America (1650); 2 Kings 17:6; 2 Esdras 13:40\u201346",
      timeline: "722\u2013720 BC (Assyrian deportation of Israel) \u2192 late 1st century AD (2 Esdras names Arsareth) \u2192 1650 (Thorowgood, Jews in America) \u2192 1856 (Haven, Smithsonian Contributions to Knowledge, Vol. 8) \u2192 1990s\u20132020s (ancient-DNA studies of the peopling of the Americas)"
    }
  ];


  // GS-293: dated onward global destination pins — settlement routes from the European
  // tribal regions to Russia & Eastern Europe, the Americas, Southern Africa, and Australasia.
  // Traditional migration & heraldry associations, historical settlement, and legal heritage.
  // Strictly historical and non-racial. Local emblem artwork; zero outbound links.
  var GLOBAL_PINS = [
    {
      id: "gw-russia",
      kindTag: "global",
      shortName: "Russia & Eastern Europe",
      name: "Russia & Eastern Europe — Scythian, Steppe & Rus' Corridor (c. 700 BC – AD 862–1700s)",
      lat: 55.7558, lon: 37.6173,
      region: "Black Sea Steppe → Dnieper & Don Rivers → Kievan Rus' → Moscow & Russia",
      dateLabel: "c. 700 BC (Scythian steppe) → AD 862 (Rus') → AD 988 (Christianization) → 1700s",
      yearStart: -700, yearEnd: 1799,
      appearYear: -700,
      color: "#f87171",
      tribes: ["gad", "dan", "benjamin", "asher"],
      from: "Black Sea steppe, the Caucasus corridor & Scandinavia",
      tribalImg: "tribe-gad.png", tribalCap: "Tribe of Gad", tribalSub: "Traditional heraldry paired with Russia & Lithuania",
      countryImg: "onward-russia.svg", countryCap: "Russia & Eastern Europe Emblem", countrySub: "Steppe corridor, Kievan Rus' & Moscow",
      routeText: "Two northern corridors meet here: the ancient Scythian and Sarmatian steppe route north of the Black Sea along the Don, Dnieper and Dniester (rivers named in the Dan place-name tradition), and the later Varangian (Norse-Rus') river route from Scandinavia across the Baltic to Novgorod, down the Dnieper through Kyiv, and onward to Moscow.",
      scripture: "Genesis 49:19; Deuteronomy 33:20–21; Judges 18:29; 2 Kings 17:6",
      scriptureNote: "Jacob said of Gad, 'a troop shall overcome him: but he shall overcome at the last.' Traditional charts pair Gad with Russia and Lithuania, and the Dan river-name trail (Don, Dnieper, Dniester) runs through this same northern corridor.",
      history: "Greek writers from Herodotus (5th century BC) describe the Scythians of the Pontic steppe north of the Black Sea; Sarmatian and later Alan peoples followed them. In the 9th century AD Varangian (Norse) traders and rulers moved along the Baltic–Dnieper river route; the Primary Chronicle dates the calling of Rurik to AD 862. Kievan Rus' adopted Christianity under Vladimir the Great in AD 988. After the Mongol invasions the center of power shifted north-east, and Moscow rose to lead the Russian lands from the 14th–15th centuries, expanding across Siberia in the 16th–17th centuries.",
      heraldryNote: "The emblem shows a gold steppe tree above the northern rivers, recalling the river corridor and the forested north where Novgorod, Kyiv and Moscow grew.",
      routes: [
        { style: "land", path: [[42.740, 44.620], [47.222, 39.720], [48.70, 44.50], [55.7558, 37.6173]] },
        { style: "land", path: [[47.8388, 35.1396], [50.4501, 30.5234], [53.90, 27.56], [55.7558, 37.6173]] },
        { style: "sea", path: [[59.3293, 18.0686], [59.95, 30.30], [58.5215, 31.2755], [54.80, 31.90], [50.4501, 30.5234], [53.20, 34.40], [55.7558, 37.6173]] }
      ],
      legal: [
        ["Russkaya Pravda (11th century)", "The oldest East Slavic law code, begun under Yaroslav the Wise of Kievan Rus' (reigned 1019–1054) and expanded by his sons. It set penalties and compensation for homicide, bodily injury, theft, and damage to property, moving the Rus' lands from blood feud toward written justice."],
        ["Nomocanon & Kormchaya Kniga", "After the Christianization of Rus' in AD 988, Byzantine church-law collections (the Nomocanon) were translated into Slavonic as the Kormchaya Kniga ('Pilot's Book'). These collections carried the Ten Commandments and Mosaic statutes from Exodus and Deuteronomy into Rus' church courts dealing with marriage, family duties, oaths, and moral offenses."],
        ["Ten Commandments in Rus' law", "Church teaching and the Kormchaya upheld the Decalogue's bans on murder, theft, false testimony, adultery, and dishonoring parents, and treated oaths sworn before God as binding — a Biblical legal foundation alongside the customary Russkaya Pravda."]
      ],
      covenant: "Russia & Eastern Europe: Orthodox Christianity shaped Rus' and Russian public life for centuries; the 20th century brought state atheism under the Soviet Union (1922–1991), followed by a revival of Orthodox identification after 1991 alongside large non-religious and Muslim communities."
    },
    {
      id: "gw-latinamerica",
      kindTag: "global",
      shortName: "Latin America",
      name: "Latin America — Iberian Overseas Route (1492–1820s)",
      lat: 19.4326, lon: -99.1332,
      region: "Spain & Portugal (Iberia) → Caribbean → Mexico City, Lima & Brazil",
      dateLabel: "1492 (Columbus) → 1521 (Mexico City) → 1535 (Lima) → 1500–1822 (Brazil)",
      yearStart: 1492, yearEnd: 1825,
      appearYear: 1492,
      color: "#fbbf24",
      tribes: ["simeon", "asher"],
      from: "Spain & Portugal (Iberia)",
      tribalImg: "tribe-simeon.png", tribalCap: "Tribe of Simeon", tribalSub: "Traditional heraldry paired with Spain & Portugal",
      countryImg: "onward-latinamerica.svg", countryCap: "Latin America Emblem", countrySub: "Iberian overseas route — Castile & Portugal",
      routeText: "From Seville and Cádiz, Spanish fleets crossed the Atlantic by the Canary Islands and the Caribbean to New Spain (Mexico City) and, across the isthmus, down the Pacific to Lima. From Lisbon, Portuguese ships sailed the South Atlantic to Brazil (reached by Pedro Álvares Cabral in 1500).",
      scripture: "Genesis 49:5–7; Isaiah 49:12 ('and these from the land of Sinim'); Isaiah 66:19 ('the isles afar off')",
      scriptureNote: "Traditional charts pair Simeon with Iberia. The prophets' words about peoples coming from distant lands and 'the isles afar off' are often cited in migration studies of the overseas expansion from Europe.",
      history: "Christopher Columbus reached the Caribbean in 1492. Hernán Cortés took Tenochtitlan in 1521, and Mexico City was built as the capital of New Spain. Francisco Pizarro founded Lima in 1535 as the capital of the Viceroyalty of Peru. Portugal settled Brazil from the 1530s. Spanish and Portuguese missionaries, settlers, and colonial governments spread Iberian language, law, and Christianity across the Americas until the independence movements of the 1810s–1820s.",
      heraldryNote: "The emblem uses the red and gold of Castile with a gold castle, the charge of the Kingdom of Castile, representing the Iberian crowns that sent the overseas fleets.",
      routes: [
        { style: "sea", path: [[37.3891, -5.9845], [28.10, -15.40], [22.0, -40.0], [18.47, -66.11], [19.20, -96.13], [19.4326, -99.1332]] },
        { style: "sea", path: [[18.47, -66.11], [9.36, -79.90], [-2.20, -80.90], [-12.0464, -77.0428]] },
        { style: "sea", path: [[38.7223, -9.1393], [28.0, -20.0], [5.0, -30.0], [-12.9714, -38.5014], [-22.9068, -43.1729]] }
      ],
      legal: [
        ["Las Siete Partidas (Alfonso X of Castile, compiled c. 1256–1265)", "The great Castilian law code opens from the premise that laws should be in agreement with the law of God and serve justice. Its First Partida treats the Christian faith and church law, and later Partidas set rules on marriage, family, property, contracts, witnesses, and crimes, drawing on Roman law, canon law, and Scripture."],
        ["Laws of Burgos (1512) & the Laws of the Indies", "The Laws of Burgos, issued by Ferdinand II, were the first code governing Spanish settlers and the native peoples of the Americas, requiring Christian instruction and regulating labor. The later Recopilación de las Leyes de los Reynos de las Indias (1680) gathered colonial law under the Crown, framed in Christian natural-law terms."],
        ["Ten Commandments foundations", "Iberian colonial law upheld the Decalogue's protections: sanctity of life (against murder), property (against theft), marriage and family, and honest witness in court."]
      ],
      covenant: ""
    },
    {
      id: "gw-usa",
      kindTag: "global",
      shortName: "United States",
      name: "United States — Atlantic Settlement (1607–1776)",
      lat: 37.2090, lon: -76.7766,
      region: "Britain & Northern Europe → Jamestown (1607), Plymouth (1620) & the Thirteen Colonies",
      dateLabel: "1607 (Jamestown) → 1620 (Plymouth) → 1776 (Independence) → 1787–1789 (Constitution)",
      yearStart: 1607, yearEnd: 1789,
      appearYear: 1607,
      color: "#60a5fa",
      tribes: ["manasseh", "ephraim"],
      from: "Britain & Northern Europe",
      tribalImg: "tribe-manasseh.png", tribalCap: "Tribe of Manasseh", tribalSub: "Fruitful olive branch and sheaf of arrows on a green field",
      countryImg: "country-usa.png", countryCap: "Great Seal of the United States", countrySub: "Bald Eagle clutching 13 arrows & olive branch",
      routeText: "English ships crossed the North Atlantic to Virginia (Jamestown, 1607) and New England (Plymouth, 1620). Settlers from Britain, the Netherlands, Germany, Scandinavia, France and other northern European lands filled the Thirteen Colonies, which declared independence in 1776; the federal capital later rose at Washington, D.C.",
      scripture: "Genesis 48:19 — 'he also shall become a people, and he also shall be great'; Genesis 49:22–24",
      scriptureNote: "Jacob's blessing promised Manasseh that 'he also shall become a people, and he also shall be great.' Traditional migration charts pair Manasseh with the United States, whose Great Seal shows the eagle clutching thirteen arrows.",
      history: "Jamestown, founded by the Virginia Company on May 14, 1607, was the first permanent English settlement in America. The Pilgrims landed at Plymouth in December 1620 and signed the Mayflower Compact. Over the next century thirteen colonies grew along the Atlantic coast, declared independence on July 4, 1776, and adopted the Constitution in 1787.",
      heraldryNote: "Manasseh's shield draws on Genesis 49:22–24, where Joseph is called 'a fruitful bough,' the archers shot at him, and 'his bow abode in strength.' The passage does not specify an olive tree; the shield depicts the fruitful bough as an olive branch beside arrows. The Great Seal of the United States (1782) shows an eagle holding thirteen arrows and an olive branch.",
      routes: [
        { style: "sea", path: [[51.5074, -0.1278], [49.50, -8.00], [44.00, -30.00], [38.50, -55.00], [37.2090, -76.7766]] },
        { style: "sea", path: [[52.3676, 4.9041], [50.00, -12.00], [42.00, -45.00], [40.7128, -74.0060]] }
      ],
      legal: [
        ["Massachusetts Body of Liberties (1641)", "Drafted by Nathaniel Ward, this was the first legal code of Massachusetts Bay. Its capital laws quote Scripture directly, including Exodus 21:12 on murder, Exodus 21:16 on man-stealing, and Exodus 22:18, grounding colonial criminal law in the Mosaic law."],
        ["Fundamental Orders of Connecticut (1639)", "Often called the first written constitution, the Orders begin by declaring that 'the word of God requires' an orderly government, and the Connecticut Code of 1650 likewise drew its capital laws from Exodus 20–22."],
        ["King Alfred's Doom Book (c. AD 893) & English Common Law", "Alfred the Great's law code opened with a translation of the Ten Commandments and the Mosaic judgments of Exodus 21–23, joined to Christian teaching. English Common Law grew from this foundation, and William Blackstone's Commentaries on the Laws of England (1765–1769) — the most-read law book in early America — taught that human law is founded on the law of nature and the law of revelation found in Scripture."],
        ["Ten Commandments in American law", "Laws against murder, theft, and perjury, and protections for the Sabbath, family, and property, came to America through this Biblical and Common Law heritage. Moses holding the tablets of the Ten Commandments appears in the courtroom frieze of the U.S. Supreme Court building, among the great lawgivers of history."]
      ],
      covenant: "United States: Christian identification fell from about 90% in the mid-20th century to about 62–64% in recent Pew Research Center surveys, while the religiously unaffiliated ('nones') and non-Christian faiths grew."
    },
    {
      id: "gw-canada",
      kindTag: "global",
      shortName: "Canada",
      name: "Canada — British & French-Canadian Settlement (1608–1867)",
      lat: 46.8139, lon: -71.2080,
      region: "France (New France) & Britain → Quebec (1608), Nova Scotia & Confederation (1867)",
      dateLabel: "1608 (Quebec) → 1713–1763 (Nova Scotia & British rule) → July 1, 1867 (Confederation)",
      yearStart: 1608, yearEnd: 1867,
      appearYear: 1608,
      color: "#f472b6",
      tribes: ["ephraim", "reuben"],
      from: "France & Britain",
      tribalImg: "tribe-ephraim.png", tribalCap: "Tribe of Ephraim", tribalSub: "White unicorn on a green field",
      countryImg: "onward-canada.svg", countryCap: "Canada Emblem", countrySub: "Maple leaf & Confederation 1867",
      routeText: "French ships sailed the St. Lawrence to Quebec, founded by Samuel de Champlain in 1608, building New France. British and Scottish settlers came to Nova Scotia and, after 1763, to Quebec and the other colonies. The British North America Act united Ontario, Quebec, Nova Scotia and New Brunswick as the Dominion of Canada on July 1, 1867.",
      scripture: "Genesis 48:19 — Ephraim 'shall become a multitude of nations'; Genesis 49:3–4 (Reuben)",
      scriptureNote: "Traditional charts pair Ephraim with Great Britain and the Commonwealth 'company of nations,' and Reuben with France — the two founding settler peoples of Canada.",
      history: "Jacques Cartier explored the St. Lawrence in 1534–1535. Champlain founded Quebec in 1608. Port-Royal in Acadia (1605) and later Halifax (1749) anchored Nova Scotia. Britain gained New France in 1763, Loyalists arrived after the American Revolution, and Confederation followed in 1867.",
      heraldryNote: "Canada's maple-leaf emblem stands beside Ephraim's unicorn shield, drawn from the bullock and horns of unicorns in Deuteronomy 33:17, and the French fleur-de-lis heritage of Quebec.",
      routes: [
        { style: "sea", path: [[48.8566, 2.3522], [49.40, -1.00], [47.50, -30.00], [47.00, -52.00], [49.20, -66.50], [46.8139, -71.2080]] },
        { style: "sea", path: [[51.5074, -0.1278], [50.50, -12.00], [48.00, -40.00], [44.6488, -63.5752], [46.8139, -71.2080]] }
      ],
      legal: [
        ["English Common Law (Alfred's Doom Book & Magna Carta)", "English Canada inherited the Common Law, whose early roots include King Alfred's Doom Book (c. AD 893), which opened with the Ten Commandments, and Magna Carta (1215), which affirmed lawful judgment and the liberties of the church."],
        ["Quebec civil & Christian legal heritage", "French Canada kept the Coutume de Paris and, later, the Civil Code of Lower Canada (1866), within a strongly Catholic legal and social heritage that upheld marriage, family, and the moral law."],
        ["Canadian Charter preamble (1982)", "The Canadian Charter of Rights and Freedoms begins: 'Whereas Canada is founded upon principles that recognize the supremacy of God and the rule of law.'"],
        ["Ten Commandments foundations", "Canadian criminal law, rooted in Common Law, punishes homicide, theft, and false witness (perjury), and historically upheld marriage and property — protections that trace back to the Decalogue."]
      ],
      covenant: "Canada: the 2021 Census recorded about 53.3% of Canadians identifying as Christian, down from more than 90% in the mid-20th century, while the religiously unaffiliated and non-Christian faiths grew."
    },
    {
      id: "gw-southafrica",
      kindTag: "global",
      shortName: "South Africa",
      name: "South Africa — Cape Colony & Southern Route (1652–1910)",
      lat: -33.9249, lon: 18.4241,
      region: "Netherlands (Dutch Cape Colony) & Britain (1820 Settlers) → Cape Town & South Africa",
      dateLabel: "1652 (Van Riebeeck at the Cape) → 1820 (British Settlers) → 1910 (Union of South Africa)",
      yearStart: 1652, yearEnd: 1910,
      appearYear: 1652,
      color: "#34d399",
      tribes: ["zebulun", "ephraim"],
      from: "Netherlands & Britain",
      tribalImg: "tribe-zebulun.png", tribalCap: "Tribe of Zebulun", tribalSub: "Ancient sailing ship at harbor waves",
      countryImg: "onward-southafrica.svg", countryCap: "South Africa Emblem", countrySub: "Cape sea route & Union 1910",
      routeText: "The Dutch East India Company sent Jan van Riebeeck to establish a refreshment station at the Cape in 1652, on the sea road between Europe and Asia. British forces took the Cape in 1795 and 1806, and about 4,000 British settlers arrived in the Eastern Cape in 1820. The Union of South Africa was formed in 1910.",
      scripture: "Genesis 49:13 — 'Zebulun shall dwell at the haven of the sea'; Genesis 48:19",
      scriptureNote: "Traditional charts pair Zebulun, the maritime tribe, with the Netherlands and its seafaring republic, whose ships founded the Cape Colony; Ephraim is paired with Britain and the 1820 Settlers.",
      history: "Van Riebeeck landed at Table Bay on April 6, 1652. Dutch, German and French Huguenot settlers (from 1688) formed the Cape's European farming community. Britain took permanent control in 1806, the 1820 Settlers arrived, the Great Trek began in the 1830s, and the Union of South Africa was established on May 31, 1910.",
      heraldryNote: "Zebulun's sailing ship and harbor emblem matches the Dutch maritime station at the Cape, a haven for ships on the long route to the East Indies.",
      routes: [
        { style: "sea", path: [[52.3676, 4.9041], [49.00, -6.00], [36.14, -5.35], [28.29, -16.63], [14.92, -23.51], [0.00, -10.00], [-20.00, 5.00], [-33.9249, 18.4241]] },
        { style: "sea", path: [[51.5074, -0.1278], [48.00, -7.00], [28.29, -16.63], [5.00, -15.00], [-25.00, 8.00], [-33.96, 25.60]] }
      ],
      legal: [
        ["Roman-Dutch law", "The Cape Colony was governed under Roman-Dutch law, the system of the Netherlands described by Hugo Grotius in his Introduction to Dutch Jurisprudence (1631). Grotius and the Reformed jurists grounded law in Christian natural law and the moral law of Scripture. Roman-Dutch law remains the basis of South African common law."],
        ["English Common Law", "After 1806 English Common Law influenced Cape procedure, evidence, and criminal law, bringing the same Biblical and Common Law heritage that shaped Britain."],
        ["Cape ordinances & the Decalogue", "Early Cape ordinances of the Dutch Reformed community upheld the Ten Commandments in public life: punishment of homicide, theft, and perjury, and Sabbath, marriage, and family regulations."]
      ],
      covenant: ""
    },
    {
      id: "gw-australia",
      kindTag: "global",
      shortName: "Australia",
      name: "Australia — First Fleet & Commonwealth (1788–1901)",
      lat: -33.8688, lon: 151.2093,
      region: "Britain → Southern Ocean sea route (Cape of Good Hope) → Sydney Cove & the Commonwealth",
      dateLabel: "January 26, 1788 (First Fleet, Sydney Cove) → January 1, 1901 (Federation)",
      yearStart: 1788, yearEnd: 1901,
      appearYear: 1788,
      color: "#818cf8",
      tribes: ["ephraim"],
      from: "Britain",
      tribalImg: "tribe-ephraim.png", tribalCap: "Tribe of Ephraim", tribalSub: "White unicorn on a green field",
      countryImg: "onward-australia.svg", countryCap: "Australia Emblem", countrySub: "Southern Cross & Commonwealth 1901",
      routeText: "The First Fleet left Portsmouth in May 1787, called at Tenerife, Rio de Janeiro and Cape Town, then crossed the Southern Ocean to Botany Bay and Sydney Cove, where Captain Arthur Phillip raised the British flag on January 26, 1788. The six colonies federated as the Commonwealth of Australia on January 1, 1901.",
      scripture: "Genesis 48:19 — 'a multitude of nations'; Isaiah 49:12 — 'lo, these shall come from far'",
      scriptureNote: "Traditional charts pair Ephraim with Great Britain and the Commonwealth nations, including Australia, as part of the promised 'multitude (company) of nations.'",
      history: "James Cook charted the east coast in 1770. The First Fleet of 11 ships arrived in 1788. Free settlers, churches, and schools grew through the 19th century, and the Commonwealth of Australia Constitution Act received royal assent in 1900, taking effect on January 1, 1901.",
      heraldryNote: "The Australian flag's Southern Cross and Union Jack reflect the British heritage carried across the Southern Ocean. Ephraim's unicorn shield draws on Deuteronomy 33:17, which speaks of the firstling of Joseph's bullock and horns like the horns of unicorns.",
      routes: [
        { style: "sea", path: [[51.5074, -0.1278], [48.00, -7.00], [28.29, -16.63], [-22.9068, -43.1729], [-34.50, 18.00], [-40.00, 60.00], [-42.00, 110.00], [-38.00, 140.00], [-33.8688, 151.2093]] }
      ],
      legal: [
        ["English Common Law brought in 1788", "The First Fleet carried English Common Law to New South Wales. That tradition reaches back to King Alfred's Doom Book (c. AD 893), which opened with the Ten Commandments, and to Magna Carta (1215)."],
        ["Commonwealth of Australia Constitution Act (1900)", "The preamble declares that the people 'humbly relying on the blessing of Almighty God, have agreed to unite in one indissoluble Federal Commonwealth.'"],
        ["Ten Commandments foundations", "Australian criminal and civil law protects life (against murder), property (against theft and fraud), and truth in court (against perjury) — core principles of the Decalogue carried through Common Law."]
      ],
      covenant: "Australia: the 2021 Census recorded about 43.9% of Australians identifying as Christian, down from about 96% in 1911, while 'No religion' rose to about 38.9% and non-Christian faiths grew."
    },
    {
      id: "gw-newzealand",
      kindTag: "global",
      shortName: "New Zealand",
      name: "New Zealand — Treaty of Waitangi & Dominion (1840–1907)",
      lat: -41.2865, lon: 174.7762,
      region: "Britain & Scotland → Sydney → Auckland, Wellington & Dunedin",
      dateLabel: "February 6, 1840 (Treaty of Waitangi) → 1848 (Otago, Dunedin) → 1907 (Dominion)",
      yearStart: 1840, yearEnd: 1907,
      appearYear: 1840,
      color: "#2dd4bf",
      tribes: ["ephraim", "judah"],
      from: "Britain & Scotland",
      tribalImg: "tribe-ephraim.png", tribalCap: "Tribe of Ephraim", tribalSub: "White unicorn on a green field",
      countryImg: "onward-newzealand.svg", countryCap: "New Zealand Emblem", countrySub: "Southern Cross & Dominion 1907",
      routeText: "British and Scottish settlers sailed the long route past the Cape of Good Hope and Australia to New Zealand. The Treaty of Waitangi was signed on February 6, 1840; Auckland (1840) and Wellington (1840) were founded soon after, Scottish settlers founded Dunedin in Otago in 1848, and New Zealand became a Dominion in 1907.",
      scripture: "Genesis 48:19; Isaiah 49:12; Isaiah 66:19 ('the isles afar off')",
      scriptureNote: "Traditional charts pair Ephraim with Great Britain and the Commonwealth, and Judah with the royal houses of Britain and Scotland, whose settlers helped found New Zealand.",
      history: "Missionaries including Samuel Marsden (1814) brought Christianity to New Zealand. The Treaty of Waitangi (1840), translated into Māori by missionary Henry Williams, made New Zealand a British colony. Planned settlements followed at Wellington, Nelson, Dunedin (Free Church of Scotland, 1848) and Christchurch (Church of England, 1850). New Zealand became a Dominion on September 26, 1907.",
      heraldryNote: "New Zealand's flag carries the Southern Cross and the Union Jack, reflecting its British and Scottish settler heritage. Ephraim's unicorn shield draws on Deuteronomy 33:17, which speaks of the firstling of Joseph's bullock and horns like the horns of unicorns.",
      routes: [
        { style: "sea", path: [[-33.8688, 151.2093], [-36.50, 160.00], [-36.8485, 174.7633], [-41.2865, 174.7762], [-45.8788, 170.5028]] },
        { style: "sea", path: [[55.9533, -3.1883], [50.00, -6.00], [-34.00, 18.00], [-42.00, 80.00], [-45.00, 140.00], [-45.8788, 170.5028]] }
      ],
      legal: [
        ["English Common Law", "New Zealand inherited English Common Law, with its roots in King Alfred's Ten Commandments code and Magna Carta, protecting life, property, and honest testimony."],
        ["Treaty of Waitangi (1840) & missionary influence", "Christian missionaries helped draft, translate, and broker the Treaty of Waitangi, and Christian teaching shaped early colonial law and schooling."],
        ["Crimes Act & oaths", "New Zealand's Crimes Act punishes homicide, theft, and perjury, and parliamentary and judicial oaths are sworn 'by Almighty God,' reflecting a legal order rooted in the Ten Commandments' protection of life, property, truthful witness, and family."]
      ],
      covenant: "New Zealand: the 2023 Census recorded about 32.3% of New Zealanders identifying as Christian, while more than half reported no religion."
    }
  ];

  var globalById = {};
  GLOBAL_PINS.forEach(function (gp) { globalById[gp.id] = gp; });

  // GS-293: covenant warnings paired with factual, neutral religious-demographic census trends.
  var COVENANT_SCRIPTURES = [
    ["Deuteronomy 28:43–44", "“The stranger that is within thee shall get up above thee very high; and thou shalt come down very low. He shall lend to thee, and thou shalt not lend to him: he shall be the head, and thou shalt be the tail.” Listed among the covenant warnings given to Israel if it would not hearken to the voice of the LORD."],
    ["Leviticus 26:14–17", "“But if ye will not hearken unto me, and will not do all these commandments… I will set my face against you, and ye shall be slain before your enemies.”"],
    ["Isaiah 1:7", "“Your country is desolate, your cities are burned with fire: your land, strangers devour it in your presence.” The prophet's warning to Judah when the nation forsook God's law."],
    ["2 Chronicles 7:14", "“If my people, which are called by my name, shall humble themselves, and pray, and seek my face, and turn from their wicked ways; then will I hear from heaven, and will forgive their sin, and will heal their land.” The Biblical call to humility, repentance, and spiritual renewal."]
  ];
  var COVENANT_TRENDS = [
    ["United Kingdom & Western Europe", "Since the 1960s, church attendance has declined across the UK, France, Germany, the Netherlands and Sweden, alongside growing religiously unaffiliated and non-Christian communities, partly through global migration. The England & Wales 2021 Census recorded Christians falling below half for the first time, at about 46.2%, while the religiously unaffiliated rose to about 37.2% and non-Christian faiths, including Islam, Hinduism and Sikhism, grew."],
    ["Canada, Australia & New Zealand", "National censuses show sharp drops in Christian identification alongside rising secularism and non-Christian religious communities: about 53.3% Christian in Canada (2021), about 43.9% in Australia (2021), and about 32.3% in New Zealand (2023)."],
    ["United States", "The Christian share fell from about 90% in the mid-20th century to about 62–64% in recent Pew Research Center surveys, alongside growth in the religiously unaffiliated and non-Christian faiths."]
  ];
  var EUROPE_COVENANT_TRIBES = ["ephraim", "judah", "levi", "reuben", "issachar", "zebulun", "asher", "manasseh"];

  var evidenceById = {};
  EVIDENCE_PINS.forEach(function (ep) { evidenceById[ep.id] = ep; });

  var docById = {};
  DOCS.forEach(function (d) { docById[d.id] = d; });
  var danPinById = {};
  DAN_TRAIL_PINS.forEach(function (dp) { danPinById[dp.id] = dp; });


  // Register dedicated category AND also add layer in the proper time-period category (bible-era-4: 930-586 BC)
  var CAT_ID = "bible-migrations";
  if (!REG.newGroups.some(function (g) { return g.id === CAT_ID; })) {
    REG.newGroups.push({ id: CAT_ID, label: "Tribe Migrations & Heraldry" });
  }

  var LAYER_DEFS = [
    {
      key: "bm-tribes-heraldry",
      name: "12 Tribes Migrations & Heraldry",
      group: CAT_ID,
      sub: "Migrations & Heraldry",
      color: "#f3c969",
      desc: "Traces the historical Assyrian exile (c. 740–722 BC) overland and Mediterranean sea migration traditions for all 13 tribal houses, with clickable dated pins and side-by-side Tribal Heraldry and Country Coats of Arms.",
      credit: "Scripture blessings from Genesis 49 & Deuteronomy 33. Local heraldry artwork; zero outbound links."
    },
    {
      key: "bm-era4-tribe-migrations",
      name: "Tribe Migrations & Heraldry (740–722 BC Exile)",
      group: "bible-era-4",
      sub: "Divided Kingdom & Exile",
      color: "#f3c969",
      desc: "Assyrian Exile (740–722 BC) overland and Mediterranean migration corridors for all 13 tribal houses, with dated pins and side-by-side Tribal & Country Heraldry cards.",
      credit: "Scripture blessings from Genesis 49 & Deuteronomy 33. Local heraldry artwork; zero outbound links."
    }
  ];

  LAYER_DEFS.forEach(function (def) {
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({
      key: def.key,
      name: def.name,
      group: def.group,
      sub: def.sub,
      kind: KIND,
      color: def.color,
      count: TRIBES.length + DOCS.length + DAN_TRAIL_PINS.length + EVIDENCE_PINS.length + GLOBAL_PINS.length,
      desc: def.desc,
      credit: def.credit
    });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var routeHandles = {};
  var activeItemsByKey = {};
  var viewerRef = null;
  var clickHandlerBound = false;

  function drawMigrationRoutes(layerKey) {
    if (!viewerRef || viewerRef.isDestroyed() || !root.Cesium) return;
    removeMigrationRoutes(layerKey);
    var Cesium = root.Cesium;
    var entities = [];

    TRIBES.forEach(function (t) {
      var flat = [];
      t.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
      var col = Cesium.Color.fromCssColorString(t.color).withAlpha(0.86);
      var mat = t.corridor === "sea"
        ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 14 })
        : new Cesium.PolylineArrowMaterialProperty(col);
      var ent = viewerRef.entities.add({
        name: t.name,
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(flat),
          width: t.corridor === "sea" ? 3.5 : 4.5,
          clampToGround: true,
          material: mat
        }
      });
      ent._bmTribeId = t.id;
      ent._bmLayerKey = layerKey;
      entities.push(ent);
    });

    // Dedicated Dan Place-Name Trail sea branch: Denmark -> Donegal (Ireland)
    var danSeaEnt = viewerRef.entities.add({
      name: "Dan Place-Name Trail: Denmark \u2192 Donegal (Ireland)",
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([18.6466, 54.3520, 12.5683, 55.6761, 4.0, 57.5, -4.5, 56.8, -8.1105, 54.6542]),
        width: 3.5,
        clampToGround: true,
        material: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.fromCssColorString("#22d3ee").withAlpha(0.88),
          dashLength: 14
        })
      }
    });
    entities.push(danSeaEnt);

    // GS-277: dated labels for the Historical & Scientific Evidence pins
    EVIDENCE_PINS.forEach(function (ep) {
      var lab = viewerRef.entities.add({
        name: ep.name,
        position: Cesium.Cartesian3.fromDegrees(ep.lon, ep.lat, 0),
        label: {
          text: ep.mapLabel,
          font: "600 12px system-ui, sans-serif",
          fillColor: Cesium.Color.fromCssColorString("#f3e8ff"),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString("#2e1065").withAlpha(0.78),
          pixelOffset: new Cesium.Cartesian2(ep.labelDx || 0, ep.labelDy || -16),
          horizontalOrigin: ep.labelSide === "left" ? Cesium.HorizontalOrigin.RIGHT : (ep.labelSide === "right" ? Cesium.HorizontalOrigin.LEFT : (ep.labelSide === "below" ? Cesium.HorizontalOrigin.LEFT : Cesium.HorizontalOrigin.CENTER)),
          verticalOrigin: ep.labelSide === "below" ? Cesium.VerticalOrigin.TOP : (ep.labelSide ? Cesium.VerticalOrigin.CENTER : Cesium.VerticalOrigin.BOTTOM),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.2e7)
        }
      });
      lab._bmLayerKey = layerKey;
      entities.push(lab);
    });

    // GS-293: onward global routes from the European tribal regions
    GLOBAL_PINS.forEach(function (gp) {
      gp.routes.forEach(function (rt) {
        var flat = [];
        rt.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
        var col = Cesium.Color.fromCssColorString(gp.color).withAlpha(0.9);
        var ent = viewerRef.entities.add({
          name: gp.name,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(flat),
            width: rt.style === "sea" ? 3.5 : 4.5,
            clampToGround: true,
            material: rt.style === "sea"
              ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 14 })
              : new Cesium.PolylineArrowMaterialProperty(col)
          }
        });
        ent._bmTribeId = gp.id;
        ent._bmLayerKey = layerKey;
        entities.push(ent);
      });
      var lab = viewerRef.entities.add({
        name: gp.name,
        position: Cesium.Cartesian3.fromDegrees(gp.lon, gp.lat, 0),
        label: {
          text: gp.shortName + "\n" + gp.dateLabel.split(" \u2192 ")[0].replace(/ \(.*\)$/, ""),
          font: "600 12px system-ui, sans-serif",
          fillColor: Cesium.Color.fromCssColorString("#fff7e0"),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString(gp.color).withAlpha(0.55),
          pixelOffset: new Cesium.Cartesian2(0, -16),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      });
      lab._bmLayerKey = layerKey;
      entities.push(lab);
    });

    routeHandles[layerKey] = entities;
    if (viewerRef.scene && viewerRef.scene.requestRender) viewerRef.scene.requestRender();
  }

  function removeMigrationRoutes(layerKey) {
    var list = routeHandles[layerKey];
    if (!list) return;
    delete routeHandles[layerKey];
    if (!viewerRef || viewerRef.isDestroyed()) return;
    list.forEach(function (e) {
      try { viewerRef.entities.remove(e); } catch (err) {}
    });
    if (viewerRef.scene && viewerRef.scene.requestRender) viewerRef.scene.requestRender();
  }

  function flyToOverview(viewer) {
    if (!viewer || viewer.isDestroyed() || !root.Cesium) return;
    if (root.__gsaTimelineStepping) return;
    try {
      var Cesium = root.Cesium;
      viewer.camera.cancelFlight();
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(37.0, 41.0, 9400000),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-86), roll: 0 },
        duration: 1.25
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  function openTribeById(tribeId, layerKey) {
    var key = layerKey || "bm-tribes-heraldry";
    var items = activeItemsByKey[key] || activeItemsByKey["bm-tribes-heraldry"] || activeItemsByKey["bm-era4-tribe-migrations"] || [];
    var match = null;
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].bmId === tribeId) { match = items[i]; break; }
    }
    if (!match && globalById[tribeId]) {
      var g = globalById[tribeId];
      match = { lat: g.lat, lon: g.lon, name: g.name, bmId: g.id, bmKind: "global", bmLayer: key };
    }
    if (!match) return;
    var camViewer = (viewerRef && !viewerRef.isDestroyed()) ? viewerRef : ((root.GsaBibleMigrationTimeline && root.GsaBibleMigrationTimeline.state && root.GsaBibleMigrationTimeline.state.viewer) || null);
    if (camViewer && !camViewer.isDestroyed() && root.Cesium) {
      viewerRef = viewerRef || camViewer;
      var Cesium = root.Cesium;
      camViewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(match.lon, match.lat, 2400000),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-85), roll: 0 },
        duration: 0.9
      });
    }
    // Open the standard #selected pin popup (which has Minimize, Full Screen & Close controls)
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (card && body) {
      body.innerHTML = "<strong>" + esc(match.name) + "</strong>" + loader.popupHtml(match);
      card.hidden = false;
      card.classList.add("is-open");
    }
  }

  function bindGlobalClicks() {
    if (clickHandlerBound) return;
    clickHandlerBound = true;
    bindArbroath();
    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-bm-jump]") : null;
      if (!btn) return;
      ev.preventDefault();
      var tid = btn.getAttribute("data-bm-jump");
      var lk = btn.getAttribute("data-bm-layer") || "";
      openTribeById(tid, lk);
    });
  }

  function covenantHtml(brief, compact) {
    var h = ['<div class="bm-section bm-covenant-box"><span class="bm-section-title">Covenant Warnings &amp; Modern Religious-Demographic Shifts (20th–21st Century)</span>'];
    if (brief) h.push('<div class="bm-cov-brief">' + esc(brief) + '</div>');
    h.push('<span class="bm-cov-sub">Scripture on Turning from God &amp; Covenant Warnings</span>');
    COVENANT_SCRIPTURES.forEach(function (r) {
      h.push('<div class="bm-cov-row"><span class="bm-cov-ref">' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>');
    });
    if (!compact) {
      h.push('<span class="bm-cov-sub">Religious-Demographic &amp; Migration Trends in Historically Christian Nations</span>');
      COVENANT_TRENDS.forEach(function (r) {
        h.push('<div class="bm-cov-row"><span class="bm-cov-ref">' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>');
      });
    }
    h.push('<span class="bm-cov-note">Presented as Biblical covenant teaching and neutral, verifiable census and survey trends, focused on spiritual faithfulness and repentance — not on any people group.</span>');
    h.push('</div>');
    return h.join("");
  }


  // GS-303: Declaration of Arbroath (April 6, 1320) — full text with six gold-highlighted
  // passages and their KJV scripture notes. globalbiblehistory.app only. Zero outbound links.
  var ARB_BADGES = ["\u2460", "\u2461", "\u2462", "\u2463", "\u2464", "\u2465"];
  var ARB_HIGHLIGHTS = [
    {
      n: 1,
      title: "Greater Scythia \u2192 Pillars of Hercules \u2192 Spain",
      text: "They journeyed from Greater Scythia by way of the Tyrrhenian Sea and the Pillars of Hercules, and dwelt for a long course of time in Spain among the most savage tribes, but nowhere could they be subdued by any race, however barbarous.",
      note: "The Declaration opens its history of the Scots with the medieval Scottish chronicle tradition: a journey from Greater Scythia (the lands north of the Black Sea and the Caucasus), by way of the Tyrrhenian Sea and the Pillars of Hercules (the Strait of Gibraltar), with a long stay in Spain, before reaching Scotland. The Assyrian exile carried the northern kingdom of Israel into the region of the Medes, the gateway toward the Caucasus and the Scythian steppe, and the New Testament names the Scythian among the peoples of its world.",
      verses: [
        ["2 Kings 17:6", "In the ninth year of Hoshea the king of Assyria took Samaria, and carried Israel away into Assyria, and placed them in Halah and in Habor by the river of Gozan, and in the cities of the Medes."],
        ["Amos 9:9", "For, lo, I will command, and I will sift the house of Israel among all nations, like as corn is sifted in a sieve, yet shall not the least grain fall upon the earth."],
        ["Colossians 3:11", "Where there is neither Greek nor Jew, circumcision nor uncircumcision, Barbarian, Scythian, bond nor free: but Christ is all, and in all."]
      ]
    },
    {
      n: 2,
      title: "Dated from Israel Crossing the Red Sea \u2192 Home in the West",
      text: "Thence they came, twelve hundred years after the people of Israel crossed the Red Sea, to their home in the west where they still live today.",
      note: "The Scottish nobles dated their nation's arrival in its western home from Israel's crossing of the Red Sea, choosing that event as the anchor of their own national chronology. Scripture speaks of the isles of the sea, and of people coming from the north and from the west, and of Israel scattered among the nations.",
      verses: [
        ["Exodus 14:21\u201322", "And Moses stretched out his hand over the sea; and the LORD caused the sea to go back by a strong east wind all that night, and made the sea dry land, and the waters were divided. And the children of Israel went into the midst of the sea upon the dry ground: and the waters were a wall unto them on their right hand, and on their left."],
        ["Exodus 14:29", "But the children of Israel walked upon dry land in the midst of the sea; and the waters were a wall unto them on their right hand, and on their left."],
        ["Isaiah 24:15", "Wherefore glorify ye the LORD in the fires, even the name of the LORD God of Israel in the isles of the sea."],
        ["Isaiah 49:1", "Listen, O isles, unto me; and hearken, ye people, from far; The LORD hath called me from the womb; from the bowels of my mother hath he made mention of my name."],
        ["Isaiah 49:12", "Behold, these shall come from far: and, lo, these from the north and from the west; and these from the land of Sinim."],
        ["Jeremiah 31:10", "Hear the word of the LORD, O ye nations, and declare it in the isles afar off, and say, He that scattered Israel will gather him, and keep him, as a shepherd doth his flock."]
      ]
    },
    {
      n: 3,
      title: "113 Kings of Unbroken Royal Stock",
      text: "In their kingdom there have reigned one hundred and thirteen kings of their own royal stock, the line unbroken by a single foreigner.",
      note: "The Declaration stresses an unbroken line of 113 kings of the Scots' own royal stock. This is set beside the scripture promises of a continuing sceptre and throne: the sceptre not departing from Judah, and David's house and throne established.",
      verses: [
        ["Genesis 49:10", "The sceptre shall not depart from Judah, nor a lawgiver from between his feet, until Shiloh come; and unto him shall the gathering of the people be."],
        ["2 Samuel 7:16", "And thine house and thy kingdom shall be established for ever before thee: thy throne shall be established for ever."],
        ["Jeremiah 33:17", "For thus saith the LORD; David shall never want a man to sit upon the throne of the house of Israel;"]
      ]
    },
    {
      n: 4,
      title: "Called Almost First, in the Uttermost Parts of the Earth (Saint Andrew)",
      text: "our Lord Jesus Christ, after His Passion and Resurrection, called them, even though settled in the uttermost parts of the earth, almost the first to His most holy faith. Nor would He have them confirmed in that faith by merely anyone but by the first of His Apostles \u2014 by calling, though second or third in rank \u2014 the most gentle Saint Andrew, the Blessed Peter's brother, and desired him to keep them under his protection as their patron forever.",
      note: "The Declaration says Christ called the Scots, settled in the uttermost parts of the earth, almost the first to the faith, through Saint Andrew, the brother of Peter. The wording is set beside Christ's words about the lost sheep of the house of Israel, the commission to the uttermost part of the earth, and the letters addressed to the scattered tribes.",
      verses: [
        ["Matthew 10:6", "But go rather to the lost sheep of the house of Israel."],
        ["Matthew 15:24", "But he answered and said, I am not sent but unto the lost sheep of the house of Israel."],
        ["Acts 1:8", "But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth."],
        ["James 1:1", "James, a servant of God and of the Lord Jesus Christ, to the twelve tribes which are scattered abroad, greeting."],
        ["1 Peter 1:1", "Peter, an apostle of Jesus Christ, to the strangers scattered throughout Pontus, Galatia, Cappadocia, Asia, and Bithynia,"]
      ]
    },
    {
      n: 5,
      title: "\u201cHis People and His Heritage\u201d \u2014 Another Maccabaeus or Joshua",
      text: "He, that his people and his heritage might be delivered out of the hands of our enemies, met toil and fatigue, hunger and peril, like another Maccabaeus or Joshua and bore them cheerfully.",
      note: "Describing King Robert the Bruce, the Declaration uses the covenant phrase \u201chis people and his heritage\u201d and compares him to Maccabaeus and Joshua, leaders who delivered their people. Scripture uses \u201cmy people and my heritage\u201d of Israel, and Joshua led Israel into its inheritance.",
      verses: [
        ["Psalm 28:9", "Save thy people, and bless thine inheritance: feed them also, and lift them up for ever."],
        ["Deuteronomy 9:29", "Yet they are thy people and thine inheritance, which thou broughtest out by thy mighty power and by thy stretched out arm."],
        ["Joel 3:2", "I will also gather all nations, and will bring them down into the valley of Jehoshaphat, and will plead with them there for my people and for my heritage Israel, whom they have scattered among the nations, and parted my land."],
        ["Joshua 1:6", "Be strong and of a good courage: for unto this people shalt thou divide for an inheritance the land, which I sware unto their fathers to give them."],
        ["1 Maccabees 3\u20134", "Judas, called Maccabaeus, led the defence of the covenant people and the cleansing and rededication of the Temple (the books of the Maccabees are part of the Apocrypha printed with the 1611 King James Bible)."]
      ]
    },
    {
      n: 6,
      title: "No Distinction of Jew and Greek, Scotsman or Englishman",
      text: "there is neither weighing nor distinction of Jew and Greek, Scotsman or Englishman,",
      note: "Appealing to the Pope, the barons echo the apostolic wording that there is no distinction of Jew and Greek, and extend it to Scotsman or Englishman.",
      verses: [
        ["Galatians 3:28", "There is neither Jew nor Greek, there is neither bond nor free, there is neither male nor female: for ye are all one in Christ Jesus."],
        ["Romans 10:12", "For there is no difference between the Jew and the Greek: for the same Lord over all is rich unto all that call upon him."],
        ["Colossians 3:11", "Where there is neither Greek nor Jew, circumcision nor uncircumcision, Barbarian, Scythian, bond nor free: but Christ is all, and in all."]
      ]
    }
  ];

  var ARB_PARAS = [
    ["salute", "To the most Holy Father and Lord in Christ, the Lord John, by divine providence Supreme Pontiff of the Holy Roman and Universal Church, his humble and devout sons Duncan, Earl of Fife, Thomas Randolph, Earl of Moray, Lord of Man and of Annandale, Patrick Dunbar, Earl of March, Malise, Earl of Strathearn, Malcolm, Earl of Lennox, William, Earl of Ross, Magnus, Earl of Caithness and Orkney, and William, Earl of Sutherland; Walter, Steward of Scotland, William Soules, Butler of Scotland, James, Lord of Douglas, Roger Mowbray, David, Lord of Brechin, David Graham, Ingram Umfraville, John Menteith, guardian of the earldom of Menteith, Alexander Fraser, Gilbert Hay, Constable of Scotland, Robert Keith, Marischal of Scotland, Henry St Clair, John Graham, David Lindsay, William Oliphant, Patrick Graham, John Fenton, William Abernethy, David Wemyss, William Mushet, Fergus of Ardrossan, Eustace Maxwell, William Ramsay, William Mowat, Alan Murray, Donald Campbell, John Cameron, Reginald Cheyne, Alexander Seton, Andrew Leslie, and Alexander Straiton, and the other barons and freeholders and the whole community of the realm of Scotland send all manner of filial reverence, with devout kisses of his blessed feet."],
    ["p", "Most Holy Father and Lord, we know and from the chronicles and books of the ancients we find that among other famous nations our own, the Scots, has been graced with widespread renown. {{1}} {{2}} The Britons they first drove out, the Picts they utterly destroyed, and, even though very often assailed by the Norwegians, the Danes and the English, they took possession of that home with many victories and untold efforts; and, as the historians of old time bear witness, they have held it free of all bondage ever since. {{3}} The high qualities and deserts of these people, were they not otherwise manifest, gain glory enough from this: that the King of kings and Lord of lords, {{4}}"],
    ["p", "The Most Holy Fathers your predecessors gave careful heed to these things and bestowed many favours and numerous privileges on this same kingdom and people, as being the special charge of the Blessed Peter's brother. Thus our nation under their protection did indeed live in freedom and peace up to the time when that mighty prince the King of the English, Edward, the father of the one who reigns today, when our kingdom had no head and our people harboured no malice or treachery and were then unused to wars or invasions, came in the guise of a friend and ally to harass them as an enemy. The deeds of cruelty, massacre, violence, pillage, arson, imprisoning prelates, burning down monasteries, robbing and killing monks and nuns, and yet other outrages without number which he committed against our people, sparing neither age nor sex, religion nor rank, no one could describe nor fully imagine unless he had seen them with his own eyes."],
    ["p", "But from these countless evils we have been set free, by the help of Him Who though He afflicts yet heals and restores, by our most tireless Prince, King and Lord, the Lord Robert. {{5}} Him, too, divine providence, his right of succession according to our laws and customs which we shall maintain to the death, and the due consent and assent of us all have made our Prince and King. To him, as to the man by whom salvation has been wrought unto our people, we are bound both by law and by his merits that our freedom may be still maintained, and by him, come what may, we mean to stand. Yet if he should give up what he has begun, and agree to make us or our kingdom subject to the King of England or the English, we should exert ourselves at once to drive him out as our enemy and a subverter of his own rights and ours, and make some other man who was well able to defend us our King; for, as long as but a hundred of us remain alive, never will we on any conditions be brought under English rule. It is in truth not for glory, nor riches, nor honours that we are fighting, but for freedom \u2014 for that alone, which no honest man gives up but with life itself."],
    ["p", "Therefore it is, Reverend Father and Lord, that we beseech your Holiness with our most earnest prayers and suppliant hearts, inasmuch as you will in your sincerity and goodness consider all this, that, since with Him Whose vice-gerent on earth you are {{6}} you will look with the eyes of a father on the troubles and privation brought by the English upon us and upon the Church of God. May it please you to admonish and exhort the King of the English, who ought to be satisfied with what belongs to him since England used once to be enough for seven kings or more, to leave us Scots in peace, who live in this poor little Scotland, beyond which there is no dwelling-place at all, and covet nothing but our own. We are sincerely willing to do anything for him, having regard to our condition, that we can, to win peace for ourselves. This truly concerns you, Holy Father, since you see the savagery of the heathen raging against the Christians, as the sins of Christians have indeed deserved, and the frontiers of Christendom being pressed inward every day; and how much it will tarnish your Holiness's memory if (which God forbid) the Church suffers eclipse or scandal in any branch of it during your time, you must perceive. Then rouse the Christian princes who for false reasons pretend that they cannot go to help of the Holy Land because of wars they have on hand with their neighbours. The real reason that prevents them is that in making war on their smaller neighbours they find quicker profit and weaker resistance. But how cheerfully our Lord the King and we too would go there if the King of the English would leave us in peace, He from Whom nothing is hidden well knows; and we profess and declare it to you as the Vicar of Christ and to all Christendom. But if your Holiness puts too much faith in the tales the English tell and will not give sincere belief to all this, nor refrain from favouring them to our prejudice, then the slaughter of bodies, the perdition of souls, and all the other misfortunes that will follow, inflicted by them on us and by us on them, will, we believe, be surely laid by the Most High to your charge."],
    ["p", "To conclude, we are and shall ever be, as far as duty calls us, ready to do your will in all things, as obedient sons to you as His Vicar; and to Him as the Supreme King and Judge we commit the maintenance of our cause, casting our cares upon Him and firmly trusting that He will inspire us with courage and bring our enemies to nought. May the Most High preserve you to his Holy Church in holiness and health and grant you length of days."],
    ["sign", "Given at the monastery of Arbroath in Scotland on the sixth day of the month of April in the year of grace thirteen hundred and twenty and the fifteenth year of the reign of our King aforesaid."],
    ["sign", "Endorsed: Letter directed to our Lord the Supreme Pontiff by the community of Scotland."]
  ];

  function arbNoteHtml(h, inline) {
    var b = ARB_BADGES[h.n - 1];
    var out = ['<div class="bm-arb-note' + (inline ? " bm-arb-inline" : "") + '" data-arb-note="' + h.n + '">'];
    out.push('<span class="bm-arb-note-title"><span class="bm-arb-badge">' + b + '</span> ' + esc(h.title) + '</span>');
    out.push('<span class="bm-arb-quote">\u201c' + esc(h.text) + '\u201d</span>');
    out.push('<span class="bm-arb-sub">KJV Bible Scripture Proofs</span>');
    h.verses.forEach(function (v) {
      out.push('<span class="bm-arb-verse"><span class="bm-arb-ref">' + esc(v[0]) + '</span> <span class="bm-arb-vtext">\u201c' + esc(v[1]) + '\u201d</span></span>');
    });
    out.push('<span class="bm-arb-sub">Historical Note</span><span class="bm-arb-hist">' + esc(h.note) + '</span>');
    out.push('</div>');
    return out.join("");
  }

  function arbMarkHtml(n) {
    var h = ARB_HIGHLIGHTS[n - 1];
    return '<mark class="bm-arb-hl" data-arb-hl="' + n + '" id="bm-arb-hl-' + n + '" role="button" tabindex="0" title="Show KJV scripture proofs for passage ' + n + '">' +
      '<span class="bm-arb-badge">' + ARB_BADGES[n - 1] + '</span> ' + esc(h.text) + '</mark>';
  }

  function arbroathHtml(doc, navHtml, lk) {
    var out = [];
    out.push('<span class="bm-kicker">HISTORICAL DOCUMENT &amp; ARTIFACT \u00b7 TRIBE MIGRATIONS</span>');
    out.push('<span class="gsx-card-region">' + esc(doc.region) + '</span>');
    out.push('<span class="bm-date-badge">' + esc(doc.dateLabel) + '</span>');
    out.push('<div class="bm-doc-banner"><img src="' + IMG_BASE + esc(doc.img) + '" alt="' + esc(doc.imgCap) + '" loading="eager" /><span class="bm-doc-cap">' + esc(doc.imgCap) + '</span></div>');
    out.push('<div class="bm-section"><span class="bm-section-title">Historical Record</span>' + esc(doc.summary) + '</div>');

    // Key highlights summary / interactive filter
    var f = ['<div class="bm-arb" data-arb-root="1">'];
    f.push('<div class="bm-arb-filter"><span class="bm-section-title">Key Highlights Summary \u00b7 Interactive Filter</span>');
    f.push('<span class="bm-arb-help">Tap a gold badge \u2460\u2013\u2465, or tap any gold highlighted passage in the full text below, to spotlight that passage and see its KJV scripture proofs and historical note.</span>');
    f.push('<div class="bm-arb-badges">');
    ARB_HIGHLIGHTS.forEach(function (h) {
      f.push('<button type="button" class="bm-arb-chip" data-arb-go="' + h.n + '" aria-pressed="false"><span class="bm-arb-badge">' + ARB_BADGES[h.n - 1] + '</span> ' + esc(h.title) + '</button>');
    });
    f.push('</div>');
    f.push('<div class="bm-arb-tools"><button type="button" class="bm-arb-all" data-arb-all="1" aria-pressed="false">Show All Scripture Notes</button><button type="button" class="bm-arb-clear" data-arb-clear="1">Clear Spotlight</button></div>');
    f.push('<div class="bm-arb-callout" data-arb-callout="1"><span class="bm-arb-callout-empty">No passage selected yet. Choose a badge above to see its KJV scripture proofs here.</span></div>');
    f.push('</div>');

    f.push('<div class="bm-arb-doc"><div class="bm-arb-doc-head">The Declaration of Arbroath \u00b7 April 6, 1320</div>');
    ARB_PARAS.forEach(function (p) {
      var html = esc(p[1]).replace(/\{\{(\d)\}\}/g, function (m, d) { return arbMarkHtml(parseInt(d, 10)); });
      // inline note placed after the paragraph that contains the highlight(s)
      var ns = [];
      p[1].replace(/\{\{(\d)\}\}/g, function (m, d) { ns.push(parseInt(d, 10)); return m; });
      f.push('<p class="bm-arb-p bm-arb-' + p[0] + '">' + html + '</p>');
      ns.forEach(function (n) { f.push(arbNoteHtml(ARB_HIGHLIGHTS[n - 1], true)); });
    });
    f.push('</div>');
    f.push('<div class="bm-arb-allnotes" data-arb-allnotes="1"><span class="bm-section-title">All Six Highlighted Passages \u00b7 KJV Scripture Proofs</span>');
    ARB_HIGHLIGHTS.forEach(function (h) { f.push(arbNoteHtml(h, false)); });
    f.push('</div>');
    f.push('<div class="bm-arb-xref"><span class="bm-section-title">Nearby in Scotland</span>The Stone of Scone (Stone of Destiny), linked in medieval chronicle tradition with Jacob\u2019s pillar stone at Bethel, is shown at Scone, Perthshire. <button type="button" class="bm-nav-btn is-doc" data-bm-jump="doc-scone" data-bm-layer="' + esc(lk) + '">Open Stone of Scone</button></div>');
    f.push('</div>');
    out.push(f.join(""));

    out.push('<div class="bm-section"><span class="bm-section-title">Migration &amp; Heraldic Connection</span>' + esc(doc.significance) + '<span class="bm-scripture">Source: ' + esc(doc.scripture) + '</span></div>');
    out.push('<div class="bm-section"><span class="bm-section-title">Chronology</span>' + esc(doc.timeline) + '</div>');
    // GS-309: Batches 3-5 scene pictures.
    if (root.GsaBibleScenesHtml) out.push(root.GsaBibleScenesHtml("bm:" + doc.id));
    out.push(navHtml);
    out.push('<span class="gsx-card-credit">Full English text of the Declaration of Arbroath (April 6, 1320), with highlighted passages and KJV scripture notes. Local artwork; zero outbound links.</span>');
    return out.join("");
  }

  function arbRoots(el) {
    var rootEl = el.closest(".bm-arb");
    return rootEl ? [rootEl] : [];
  }

  function arbSelect(rootEl, n, jump) {
    rootEl.querySelectorAll("[data-arb-hl]").forEach(function (m) { m.classList.toggle("is-spot", m.getAttribute("data-arb-hl") === String(n)); });
    rootEl.querySelectorAll("[data-arb-go]").forEach(function (b) {
      var on = b.getAttribute("data-arb-go") === String(n);
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    rootEl.querySelectorAll(".bm-arb-inline").forEach(function (x) { x.classList.toggle("is-open", x.getAttribute("data-arb-note") === String(n)); });
    var call = rootEl.querySelector("[data-arb-callout]");
    if (call && n) call.innerHTML = arbNoteHtml(ARB_HIGHLIGHTS[n - 1], false);
    if (jump) {
      var mk = rootEl.querySelector('[data-arb-hl="' + n + '"]');
      if (mk && mk.scrollIntoView) mk.scrollIntoView({ block: "center", behavior: "smooth" });
    } else if (call && call.scrollIntoView) {
      call.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function arbClear(rootEl) {
    rootEl.querySelectorAll(".is-spot").forEach(function (m) { m.classList.remove("is-spot"); });
    rootEl.querySelectorAll("[data-arb-go]").forEach(function (b) { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
    rootEl.querySelectorAll(".bm-arb-inline").forEach(function (x) { x.classList.remove("is-open"); });
    var call = rootEl.querySelector("[data-arb-callout]");
    if (call) call.innerHTML = '<span class="bm-arb-callout-empty">No passage selected yet. Choose a badge above to see its KJV scripture proofs here.</span>';
  }

  var arbBound = false;
  function bindArbroath() {
    if (arbBound) return;
    arbBound = true;
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var go = t.closest("[data-arb-go]");
      var hl = t.closest("[data-arb-hl]");
      var all = t.closest("[data-arb-all]");
      var clr = t.closest("[data-arb-clear]");
      var hit = go || hl || all || clr;
      if (!hit) return;
      var roots = arbRoots(hit);
      if (!roots.length) return;
      ev.preventDefault();
      ev.stopPropagation();
      var r = roots[0];
      if (go) arbSelect(r, parseInt(go.getAttribute("data-arb-go"), 10), true);
      else if (hl) arbSelect(r, parseInt(hl.getAttribute("data-arb-hl"), 10), false);
      else if (clr) arbClear(r);
      else if (all) {
        var on = !r.classList.contains("bm-arb-showall");
        r.classList.toggle("bm-arb-showall", on);
        all.setAttribute("aria-pressed", on ? "true" : "false");
        all.textContent = on ? "Hide All Scripture Notes" : "Show All Scripture Notes";
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var hl = t.closest("[data-arb-hl]");
      if (!hl) return;
      var roots = arbRoots(hl);
      if (!roots.length) return;
      ev.preventDefault();
      arbSelect(roots[0], parseInt(hl.getAttribute("data-arb-hl"), 10), false);
    });
  }

  var loader = {
    add: function (Lr, s, api) {
      viewerRef = api.viewer();
      bindGlobalClicks();
      observeCard();
      var items = TRIBES.map(function (t) {
        return {
          lat: t.lat,
          lon: t.lon,
          name: t.name,
          region: t.region,
          dateLabel: t.dateLabel,
          yearStart: t.yearStart,
          yearEnd: t.yearEnd,
          bmId: t.id,
          bmLayer: Lr.key,
          xlKey: Lr.key,
          size: 13,
          color: t.color
        };
      });
      DOCS.forEach(function (d) {
        items.push({
          lat: d.lat, lon: d.lon, name: d.name, region: d.region,
          dateLabel: d.dateLabel, yearStart: d.yearStart, yearEnd: d.yearEnd,
          bmId: d.id, bmKind: "doc", bmLayer: Lr.key, xlKey: Lr.key,
          size: 14, color: d.color
        });
      });
      DAN_TRAIL_PINS.forEach(function (dp) {
        items.push({
          lat: dp.lat, lon: dp.lon, name: dp.name, region: dp.region,
          dateLabel: dp.dateLabel, yearStart: dp.yearStart, yearEnd: dp.yearEnd,
          bmId: dp.id, bmKind: "dan-trail", bmLayer: Lr.key, xlKey: Lr.key,
          size: 10, color: dp.color
        });
      });
      EVIDENCE_PINS.forEach(function (ep) {
        items.push({
          lat: ep.lat, lon: ep.lon, name: ep.name, region: ep.region,
          dateLabel: ep.dateLabel, yearStart: ep.yearStart, yearEnd: ep.yearEnd,
          bmId: ep.id, bmKind: "evidence", bmLayer: Lr.key, xlKey: Lr.key,
          size: 14, color: ep.color
        });
      });
      GLOBAL_PINS.forEach(function (gp) {
        items.push({
          lat: gp.lat, lon: gp.lon, name: gp.name, region: gp.region,
          dateLabel: gp.dateLabel, yearStart: gp.yearStart, yearEnd: gp.yearEnd,
          bmId: gp.id, bmKind: "global", bmLayer: Lr.key, xlKey: Lr.key,
          size: 15, color: gp.color
        });
      });
      activeItemsByKey[Lr.key] = items;
      var h = api.drawPins(Lr, s, items);
      drawMigrationRoutes(Lr.key);
      flyToOverview(viewerRef);
      return h;
    },
    remove: function (Lr, s, api) {
      removeMigrationRoutes(Lr.key);
      delete activeItemsByKey[Lr.key];
      api.removePins(Lr);
    },
    popupHtml: function (item) {
      var lk = item.bmLayer || item.xlKey || "bm-tribes-heraldry";
      function renderNavBar(currentId) {
        return '<div class="bm-nav-bar" aria-label="Jump to tribes, historical documents, or Dan trail">' +
          '<span class="bm-nav-group-label">13 Tribal Houses</span>' +
          TRIBES.map(function (tr) {
            var cls = tr.id === currentId ? "bm-nav-btn is-current" : "bm-nav-btn";
            return '<button type="button" class="' + cls + '" data-bm-jump="' + esc(tr.id) + '" data-bm-layer="' + esc(lk) + '">' + esc(tr.tribe) + '</button>';
          }).join("") +
          '<span class="bm-nav-group-label">Historical Documents &amp; Artifacts</span>' +
          DOCS.map(function (dc) {
            var cls = dc.id === currentId ? "bm-nav-btn is-doc is-current" : "bm-nav-btn is-doc";
            return '<button type="button" class="' + cls + '" data-bm-jump="' + esc(dc.id) + '" data-bm-layer="' + esc(lk) + '">' + esc(dc.shortName) + '</button>';
          }).join("") +
          '<span class="bm-nav-group-label">Dan Place-Name Trail</span>' +
          DAN_TRAIL_PINS.map(function (dp) {
            var cls = dp.id === currentId ? "bm-nav-btn is-dan is-current" : "bm-nav-btn is-dan";
            return '<button type="button" class="' + cls + '" data-bm-jump="' + esc(dp.id) + '" data-bm-layer="' + esc(lk) + '">' + esc(dp.shortName) + '</button>';
          }).join("") +
          '<span class="bm-nav-group-label">Historical &amp; Scientific Evidence</span>' +
          EVIDENCE_PINS.map(function (ep) {
            var cls = ep.id === currentId ? "bm-nav-btn is-evidence is-current" : "bm-nav-btn is-evidence";
            return '<button type="button" class="' + cls + '" data-bm-jump="' + esc(ep.id) + '" data-bm-layer="' + esc(lk) + '">' + esc(ep.shortName) + '</button>';
          }).join("") +
          '<span class="bm-nav-group-label">Onward Global Destinations (Europe → Worldwide)</span>' +
          GLOBAL_PINS.map(function (gp) {
            var cls = gp.id === currentId ? "bm-nav-btn is-global is-current" : "bm-nav-btn is-global";
            return '<button type="button" class="' + cls + '" data-bm-jump="' + esc(gp.id) + '" data-bm-layer="' + esc(lk) + '">' + esc(gp.shortName) + '</button>';
          }).join("") +
        '</div>';
      }

      var doc = docById[item.bmId];
      if (doc) {
        if (doc.id === "doc-arbroath") return arbroathHtml(doc, renderNavBar(doc.id), lk);
        var dout = [];
        dout.push('<span class="bm-kicker">HISTORICAL DOCUMENT &amp; ARTIFACT \u00b7 TRIBE MIGRATIONS</span>');
        dout.push('<span class="gsx-card-region">' + esc(doc.region) + '</span>');
        dout.push('<span class="bm-date-badge">' + esc(doc.dateLabel) + '</span>');
        dout.push(
          '<div class="bm-doc-banner">' +
            '<img src="' + IMG_BASE + esc(doc.img) + '" alt="' + esc(doc.imgCap) + '" loading="eager" />' +
            '<span class="bm-doc-cap">' + esc(doc.imgCap) + '</span>' +
          '</div>'
        );
        dout.push('<div class="bm-section"><span class="bm-section-title">Historical Record</span>' + esc(doc.summary) + '</div>');
        dout.push('<div class="bm-section"><span class="bm-section-title">Migration &amp; Heraldic Connection</span>' + esc(doc.significance) + '<span class="bm-scripture">Source / Scripture: ' + esc(doc.scripture) + '</span></div>');
        dout.push('<div class="bm-section"><span class="bm-section-title">Chronology</span>' + esc(doc.timeline) + '</div>');
        // GS-309: Batches 3-5 scene pictures.
        if (root.GsaBibleScenesHtml) dout.push(root.GsaBibleScenesHtml("bm:" + doc.id));
        dout.push(renderNavBar(doc.id));
        dout.push('<span class="gsx-card-credit">Dated historical landmark &amp; chronicle overview. Local artwork; zero outbound links.</span>');
        return dout.join("");
      }

      var ev = evidenceById[item.bmId];
      if (ev) {
        var eout = [];
        eout.push('<span class="bm-kicker">HISTORICAL &amp; SCIENTIFIC EVIDENCE · TRIBE MIGRATIONS</span>');
        eout.push('<span class="gsx-card-region">' + esc(ev.region) + '</span>');
        eout.push('<span class="bm-date-badge">' + esc(ev.dateLabel) + '</span>');
        ev.sections.forEach(function (sec) {
          eout.push('<div class="bm-section"><span class="bm-section-title">' + esc(sec[0]) + '</span>' + esc(sec[1]) + '</div>');
        });
        eout.push('<div class="bm-section"><span class="bm-section-title">Chronology</span>' + esc(ev.timeline) + '<span class="bm-scripture">Sources: ' + esc(ev.source) + '</span></div>');
        // GS-309: Batches 3-5 scene pictures.
        if (root.GsaBibleScenesHtml) eout.push(root.GsaBibleScenesHtml("bm:" + ev.id));
        eout.push(renderNavBar(ev.id));
        eout.push('<span class="gsx-card-credit">Dated historical &amp; scientific evidence overview, presenting older texts alongside modern findings. Zero outbound links.</span>');
        return eout.join("");
      }

      var danPin = danPinById[item.bmId];
      if (danPin) {
        var pout = [];
        pout.push('<span class="bm-kicker">DAN PLACE-NAME TRAIL \u00b7 TOPONYMY LANDMARK</span>');
        pout.push('<span class="gsx-card-region">' + esc(danPin.region) + '</span>');
        pout.push('<span class="bm-date-badge">' + esc(danPin.dateLabel) + '</span>');
        pout.push(
          '<div class="bm-heraldry-grid">' +
            '<div class="bm-heraldry-card">' +
              '<span class="bm-heraldry-role">Tribe of Dan</span>' +
              '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + 'tribe-dan.png" alt="Tribe of Dan" loading="eager" /></div>' +
              '<span class="bm-heraldry-cap">Tribe of Dan</span>' +
              '<span class="bm-heraldry-sub">Golden eagle displayed on a black field</span>' +
            '</div>' +
            '<div class="bm-heraldry-card">' +
              '<span class="bm-heraldry-role">Destination Arms</span>' +
              '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + 'country-denmark.png" alt="Coat of Arms of Denmark" loading="eager" /></div>' +
              '<span class="bm-heraldry-cap">Denmark (Danmark)</span>' +
              '<span class="bm-heraldry-sub">Don \u2192 Dnieper \u2192 Dniester \u2192 Danube \u2192 Denmark \u2192 Donegal</span>' +
            '</div>' +
          '</div>'
        );
        pout.push('<div class="bm-section"><span class="bm-section-title">Place-Name Trail Note</span>' + esc(danPin.summary) + '<span class="bm-scripture">Scripture: ' + esc(danPin.scripture) + '</span></div>');
        // GS-309: Batches 3-5 scene pictures.
        if (root.GsaBibleScenesHtml) pout.push(root.GsaBibleScenesHtml("bm:" + danPin.id));
        pout.push(renderNavBar(danPin.id));
        pout.push('<span class="gsx-card-credit">Traditional Danite toponymy landmark. Local artwork; zero outbound links.</span>');
        return pout.join("");
      }

      var gp = globalById[item.bmId];
      if (gp) {
        var gout = [];
        gout.push('<span class="bm-kicker">ONWARD GLOBAL MIGRATION · ' + esc(gp.shortName.toUpperCase()) + '</span>');
        gout.push('<span class="gsx-card-region">' + esc(gp.region) + '</span>');
        gout.push('<span class="bm-date-badge">' + esc(gp.dateLabel) + '</span>');
        gout.push(
          '<div class="bm-heraldry-grid">' +
            '<div class="bm-heraldry-card">' +
              '<span class="bm-heraldry-role">Tribal Heraldry</span>' +
              '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + esc(gp.tribalImg) + (gp.tribalImg === "tribe-reuben.png" ? "?v=reuben-mandrake-20261227" : (gp.tribalImg === "tribe-ephraim.png" || gp.tribalImg === "tribe-manasseh.png") ? "?v=ephraim-manasseh-20261227" : "") + '" alt="' + esc(gp.tribalCap) + '" loading="eager" /></div>' +
              '<span class="bm-heraldry-cap">' + esc(gp.tribalCap) + '</span>' +
              '<span class="bm-heraldry-sub">' + esc(gp.tribalSub) + '</span>' +
            '</div>' +
            '<div class="bm-heraldry-card">' +
              '<span class="bm-heraldry-role">Destination Emblem</span>' +
              '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + esc(gp.countryImg) + '" alt="' + esc(gp.countryCap) + '" loading="eager" /></div>' +
              '<span class="bm-heraldry-cap">' + esc(gp.countryCap) + '</span>' +
              '<span class="bm-heraldry-sub">' + esc(gp.countrySub) + '</span>' +
            '</div>' +
          '</div>'
        );
        gout.push('<div class="bm-section"><span class="bm-section-title">Onward Route from Europe</span><b>From:</b> ' + esc(gp.from) + '<br/>' + esc(gp.routeText) + '</div>');
        gout.push('<div class="bm-section"><span class="bm-section-title">What Happened (Historical Settlement)</span>' + esc(gp.history) + '</div>');
        gout.push('<div class="bm-section"><span class="bm-section-title">Biblical &amp; Traditional Migration Notes</span>' + esc(gp.scriptureNote) + '<span class="bm-scripture">Scripture: ' + esc(gp.scripture) + '</span></div>');
        gout.push('<div class="bm-section"><span class="bm-section-title">Heraldry &amp; Emblem</span>' + esc(gp.heraldryNote) + '</div>');
        gout.push(
          '<div class="bm-section bm-legal-box"><span class="bm-section-title">Biblical &amp; Ten Commandments Legal Foundations</span>' +
          gp.legal.map(function (row) {
            return '<div class="bm-legal-row"><span class="bm-legal-name">' + esc(row[0]) + '</span><span class="bm-legal-text">' + esc(row[1]) + '</span></div>';
          }).join("") +
          '</div>'
        );
        gout.push(covenantHtml(gp.covenant, !gp.covenant));
        gout.push(
          '<div class="bm-legend">' +
            '<span class="bm-legend-item"><i style="background:#f3c969"></i>Overland Exile Corridor (Assyria → Caucasus → Europe)</span>' +
            '<span class="bm-legend-item"><i style="background:#43b581;border-top:2px dashed #43b581;height:0"></i>Sea Corridors (Mediterranean &amp; onward global routes)</span>' +
          '</div>'
        );
        // GS-309: Batches 3-5 scene pictures.
        if (root.GsaBibleScenesHtml) gout.push(root.GsaBibleScenesHtml("bm:" + gp.id));
        gout.push(renderNavBar(gp.id));
        gout.push('<span class="gsx-card-credit">Dated onward settlement route, traditional migration &amp; heraldry overview, and historical legal heritage. Local artwork; zero outbound links.</span>');
        return gout.join("");
      }

      var t = byId[item.bmId] || TRIBES[0];
      var out = [];
      out.push('<span class="bm-kicker">TRIBE MIGRATIONS &amp; HERALDRY · ' + esc(t.tribe.toUpperCase()) + ' → ' + esc(t.country.toUpperCase()) + '</span>');
      out.push('<span class="gsx-card-region">' + esc(t.region) + '</span>');
      out.push('<span class="bm-date-badge">' + esc(t.dateLabel) + '</span>');

      // Side-by-side Tribal Heraldry + Country Coat of Arms
      out.push(
        '<div class="bm-heraldry-grid">' +
          '<div class="bm-heraldry-card">' +
            '<span class="bm-heraldry-role">Tribal Heraldry</span>' +
            '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + esc(t.tribalImg) + (t.tribalImg === "tribe-reuben.png" ? "?v=reuben-mandrake-20261227" : (t.tribalImg === "tribe-ephraim.png" || t.tribalImg === "tribe-manasseh.png") ? "?v=ephraim-manasseh-20261227" : "") + '" alt="' + esc(t.tribalCap) + '" loading="eager" /></div>' +
            '<span class="bm-heraldry-cap">' + esc(t.tribalCap) + '</span>' +
            '<span class="bm-heraldry-sub">' + esc(t.tribalSub) + '</span>' +
          '</div>' +
          '<div class="bm-heraldry-card">' +
            '<span class="bm-heraldry-role">Country / Regional</span>' +
            '<div class="bm-heraldry-img-wrap"><img src="' + IMG_BASE + esc(t.countryImg) + '" alt="' + esc(t.countryCap) + '" loading="eager" /></div>' +
            '<span class="bm-heraldry-cap">' + esc(t.countryCap) + '</span>' +
            '<span class="bm-heraldry-sub">' + esc(t.countrySub) + '</span>' +
          '</div>' +
        '</div>'
      );

      // Symbol pills
      out.push('<div class="bm-symbols-row">' + t.symbols.map(function (sym) {
        return '<span class="bm-sym-pill">' + esc(sym) + '</span>';
      }).join("") + '</div>');

      // Biblical Traits -> Country Match
      if (t.traits && t.traits.length) {
        out.push(
          '<div class="bm-traits-box">' +
            '<div class="bm-traits-head"><span>Biblical Traits (Gen 49 / Deut 33)</span><span>Country / Regional Match (' + esc(t.country) + ')</span></div>' +
            t.traits.map(function (pair) {
              return '<div class="bm-trait-row"><span class="bm-trait-bib">' + esc(pair.biblical) + '</span><span class="bm-trait-match">' + esc(pair.match) + '</span></div>';
            }).join("") +
          '</div>'
        );
      }

      // Place-Name Trail
      if (t.placeNames && t.placeNames.places && t.placeNames.places.length) {
        out.push(
          '<div class="bm-places-box">' +
            '<span class="bm-places-title">Place-Name Trail &amp; Regional Toponymy</span>' +
            '<div class="bm-places-list">' +
              t.placeNames.places.map(function (pl) { return '<span class="bm-place-chip">' + esc(pl) + '</span>'; }).join("") +
            '</div>' +
            '<span class="bm-places-note">' + esc(t.placeNames.note) + '</span>' +
          '</div>'
        );
      }

      // Migration corridor
      out.push(
        '<div class="bm-section">' +
          '<span class="bm-section-title">Migration Corridor</span>' +
          esc(t.migration) +
        '</div>'
      );

      // Heraldry comparison
      out.push(
        '<div class="bm-section">' +
          '<span class="bm-section-title">Heraldry Comparison</span>' +
          esc(t.heraldryNote) +
        '</div>'
      );

      // Biblical blessing & Scripture
      out.push(
        '<div class="bm-section">' +
          '<span class="bm-section-title">Biblical Blessing &amp; Allotment</span>' +
          esc(t.blessing) +
          '<span class="bm-scripture">Scripture: ' + esc(t.scripture) + '</span>' +
        '</div>'
      );

      if (EUROPE_COVENANT_TRIBES.indexOf(t.id) >= 0) {
        out.push(covenantHtml("European origin context (" + t.country + "): since the 1960s, church attendance has declined across the United Kingdom and Western Europe, alongside growing religiously unaffiliated and non-Christian communities. England & Wales 2021 Census: Christians about 46.2%, religiously unaffiliated about 37.2%.", true));
      }

      // Route legend
      out.push(
        '<div class="bm-legend">' +
          '<span class="bm-legend-item"><i style="background:#f3c969"></i>Overland Exile Corridor (Assyria → Caucasus → Europe)</span>' +
          '<span class="bm-legend-item"><i style="background:#43b581;border-top:2px dashed #43b581;height:0"></i>Mediterranean Sea Trade Corridor</span>' +
        '</div>'
      );

        // GS-309: Batches 3-5 scene pictures.
        if (root.GsaBibleScenesHtml) out.push(root.GsaBibleScenesHtml("bm:" + t.id));
      out.push(renderNavBar(t.id));

      out.push('<span class="gsx-card-credit">Traditional migration &amp; heraldry overview. Dates approximate; local artwork, zero outbound links.</span>');
      return out.join("");
    }
  };

  // GS-278: Minimize button on the Tribe Migrations pin popup (next to Full Screen and Close).
  function ensureMinButton() {
    var card = document.getElementById("selected");
    if (!card || card.querySelector(".bm-pin-min")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bm-pin-min";
    b.title = "Minimize";
    b.setAttribute("aria-label", "Minimize");
    b.innerHTML = "&minus;";
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var min = card.classList.toggle("bm-pin-minimized");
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
    var ours = !card.hidden && !!body.querySelector(".bm-kicker, .bm-nav-bar, .bm-section");
    var btn = card.querySelector(".bm-pin-min");
    if (ours) {
      ensureMinButton();
      card.classList.add("bm-pin-open");
    } else {
      if (btn) btn.remove();
      card.classList.remove("bm-pin-open", "bm-pin-minimized");
    }
  }

  var chromeObserved = false;
  function observeCard() {
    if (chromeObserved) return;
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || !root.MutationObserver) return;
    chromeObserved = true;
    var mo = new MutationObserver(function () { syncChrome(); });
    mo.observe(body, { childList: true, subtree: true });
    mo.observe(card, { attributes: true, attributeFilter: ["hidden"] });
  }
  observeCard();
  document.addEventListener("DOMContentLoaded", observeCard);

  function register() {
    bindGlobalClicks();
    if (root.GsaExtraLayers && root.GsaExtraLayers.register) root.GsaExtraLayers.register(KIND, loader);
  }
  register();
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleMigrations = {
    tribes: TRIBES,
    docs: DOCS,
    danTrailPins: DAN_TRAIL_PINS,
    evidencePins: EVIDENCE_PINS,
    globalPins: GLOBAL_PINS,
    byId: byId,
    docById: docById,
    danPinById: danPinById,
    openTribe: openTribeById,
    popupHtml: loader.popupHtml
  };
})(window);
