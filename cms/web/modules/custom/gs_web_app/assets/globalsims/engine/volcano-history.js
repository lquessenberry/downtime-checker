/* Global Status · Historical volcanic eruptions for the Volcano Simulator.
 * Figures from the Smithsonian Global Volcanism Program, USGS, the Royal Society Krakatoa report (1888),
 * Lacroix (1904), Oppenheimer (2003), Self and others (2004), Thordarson and Self (2003), Voight (1990)
 * and other published studies. Death tolls and volumes are estimates and vary between sources.
 * site is the vent [lat, lon]. sim is the closest Volcano Simulator setting (VEI 2-7, wind toward,
 * wind speed m/s, duration hours 1-72; volumeKm3 0 means the VEI class midpoint). mark is a labeled
 * place hit by the eruption. Photos are local files with plain-text captions and credits. */
(function (root) {
  "use strict";
  root.GsaVolcanoHistory = [
 {
  "id": "tambora",
  "name": "Mount Tambora, 1815",
  "sub": "Sumbawa, Indonesia · April 1815 · VEI 7",
  "photos": [
   {
    "src": "/assets/history/volcano/tambora-1.webp",
    "caption": "The 6 km wide caldera the 1815 eruption left behind",
    "credit": "Jialiang Gao, Wikimedia Commons (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/volcano/tambora-2.webp",
    "caption": "Tambora's caldera on the Sanggar Peninsula seen from the Space Shuttle, 1992",
    "credit": "NASA / Public Domain"
   },
   {
    "src": "/assets/history/volcano/tambora-3.webp",
    "caption": "Layers of 1815 ash and pumice near the summit",
    "credit": "Tisquesusa, Wikimedia Commons (CC BY 4.0)"
   }
  ],
  "date": "5–15 April 1815; the climax came on the evening of 10–11 April",
  "location": "Sanggar Peninsula, Sumbawa Island, Lesser Sunda Islands, Indonesia (summit about 8.25° S, 118.00° E)",
  "site": [
   -8.25,
   118
  ],
  "elevation": "About 4,300 m before 1815; about 2,850 m today (the summit lost roughly 1,400–1,500 m)",
  "vei": "7, the largest eruption in recorded history",
  "style": "Plinian columns about 43 km high, then collapsing columns that sent pyroclastic flows to the sea on every side; about 150 km³ of ash and pumice (about 30–33 km³ of dense rock)",
  "deaths": "About 10,000–12,000 killed outright by flows and ash; about 71,000 in all with the famine and disease that followed on Sumbawa and Lombok (older estimates run to 92,000 or more)",
  "causes": "Gas-rich magma that had built up for centuries under a volcano quiet for about 5,000 years. Rumbling began in 1812; the 5 April blasts were heard 1,400 km away and the 10 April explosions as far as Sumatra, about 2,600 km off.",
  "effects": "Whirlwinds and pyroclastic flows wiped out the kingdoms of Tambora and Sanggar; ash up to 1 m deep fell on Sumbawa and Lombok, killing crops and livestock; a tsunami up to about 4 m hit nearby coasts; the mountain collapsed into a caldera about 6 km wide and 1.1 km deep.",
  "aftermath": "About 60 million tonnes of sulfur gas spread a veil of sulfate haze high in the stratosphere. 1816 became the Year Without a Summer: snow fell in New England in June, harvests failed across Europe and North America, grain prices soared and famine and typhus followed. The cold, gloomy summer at Lake Geneva also inspired Mary Shelley's Frankenstein.",
  "summary": "Mount Tambora had been quiet so long that the people living on its slopes did not know it was a volcano. In April 1815 it tore itself apart in the largest eruption of the last several thousand years. Thunderous blasts on 5 April were mistaken for cannon fire by British officers hundreds of kilometers away. On the evening of 10 April three columns of fire rose and merged, pumice up to 20 cm across rained down, and glowing avalanches swept down to the sea. For two days darkness covered the land up to 600 km away. Lieutenant Governor Stamford Raffles collected eyewitness accounts. In 2004 archaeologists found houses, pottery and remains of the lost village of Tambora under 3 m of 1815 deposits, earning it the name 'the Pompeii of the East'.",
  "sim": {
   "vei": 7,
   "volumeKm3": 0,
   "windDeg": 280,
   "windMs": 12,
   "hours": 24
  },
  "mark": {
   "ll": [
    -8.47,
    118.72
   ],
   "label": "Bima, about 75 km east"
  }
 },
 {
  "id": "krakatoa",
  "name": "Krakatoa, 1883",
  "sub": "Sunda Strait, Indonesia · 26–27 August 1883 · VEI 6",
  "photos": [
   {
    "src": "/assets/history/volcano/krakatoa-1.webp",
    "caption": "The eruption of Krakatoa, a lithograph published by the Royal Society in 1888",
    "credit": "Parker & Coward, 1888 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/krakatoa-2.webp",
    "caption": "Map of the Krakatoa islands before and after the August 1883 eruption",
    "credit": "Popular Science Monthly, 1884 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/krakatoa-3.webp",
    "caption": "Sketches of the vivid twilight and afterglow that followed the eruption",
    "credit": "Royal Society Krakatoa Committee, 1888 / Public Domain"
   }
  ],
  "date": "Activity from 20 May 1883; the paroxysm on 26–27 August, with the largest explosion at about 10:02 a.m. local time on 27 August",
  "location": "Krakatau island group in the Sunda Strait between Java and Sumatra, Indonesia (about 6.10° S, 105.42° E)",
  "site": [
   -6.102,
   105.423
  ],
  "elevation": "Rakata peak about 813 m before 1883; the island's northern two thirds disappeared",
  "vei": "6",
  "style": "Plinian eruption with four huge explosions on the morning of 27 August; about 20 km³ of ash and pumice; pyroclastic flows rode across the sea up to 40 km",
  "deaths": "36,417 officially counted, most of them drowned by the tsunamis (some estimates are higher)",
  "causes": "A buildup of gas-rich magma under Krakatau, which had been quiet since 1680. As the magma chamber emptied, the island's center collapsed into a caldera, and seawater and collapse drove the great explosions and waves.",
  "effects": "Tsunamis up to 30–40 m high destroyed about 165 coastal towns and villages on Java and Sumatra; the 27 August blast was heard about 4,800 km away on Rodrigues Island, the loudest sound in recorded history; its pressure wave circled the globe about seven times on barographs; floating rafts of pumice drifted across the Indian Ocean.",
  "aftermath": "Sulfate haze lowered average northern temperatures by up to about 1 °C the next year and caused blazing red sunsets for months, so bright that fire crews were called out in New York. The Royal Society's 1888 report became a founding work of volcanology. A new island, Anak Krakatau ('child of Krakatoa'), rose from the caldera in 1927; its 2018 flank collapse caused a tsunami that killed 437 people.",
  "summary": "Krakatoa had been grumbling since May 1883, and pleasure steamers even carried sightseers out to watch. On the afternoon of 26 August the eruption grew violent, and on the morning of 27 August four enormous explosions destroyed most of the island. The collapse of the volcano into the sea pushed out tsunamis that swept the coasts of the Sunda Strait, carried the Dutch gunboat Berouw nearly 3 km inland and erased the towns of Anyer and Merak. Ash fell on ships thousands of kilometers away and darkness lasted for more than two days nearby. Because the telegraph carried the news around the globe within hours, Krakatoa became the first natural disaster followed by newspapers everywhere.",
  "sim": {
   "vei": 6,
   "volumeKm3": 0,
   "windDeg": 280,
   "windMs": 12,
   "hours": 24
  },
  "mark": {
   "ll": [
    -6.06,
    105.88
   ],
   "label": "Anyer, Java coast"
  }
 },
 {
  "id": "pelee",
  "name": "Mount Pelée, 1902",
  "sub": "Martinique, Caribbean · 8 May 1902 · VEI 4",
  "photos": [
   {
    "src": "/assets/history/volcano/pelee-1.webp",
    "caption": "A great ash cloud rising from Mount Pelée during the 1902 eruption",
    "credit": "Alfred Lacroix, 1902 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/pelee-2.webp",
    "caption": "The ruins of Saint-Pierre after the 8 May 1902 pyroclastic flow",
    "credit": "Tempest Anderson, 1902 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/pelee-3.webp",
    "caption": "The ruined cathedral of Saint-Pierre after the disaster",
    "credit": "Unknown photographer, 1902 / Public Domain"
   }
  ],
  "date": "8 May 1902, about 7:50 a.m. (Ascension Day); a second deadly flow on 30 August 1902",
  "location": "Northern Martinique, French West Indies; the town of Saint-Pierre lay about 7 km south of the summit (summit about 14.81° N, 61.17° W)",
  "site": [
   14.809,
   -61.165
  ],
  "elevation": "About 1,397 m",
  "vei": "4",
  "style": "Pelean eruption: a glowing cloud of hot gas, ash and rock (nuée ardente, a pyroclastic density current) rushed down the mountain at well over 100 km per hour",
  "deaths": "About 28,000–30,000; nearly everyone in Saint-Pierre died within minutes, and about 1,000–2,000 more were killed at Morne-Rouge on 30 August",
  "causes": "A growing lava dome at the summit collapsed and blasted sideways, sending the cloud straight toward Saint-Pierre. Weeks of ash falls and a 5 May mudflow that buried the Guérin sugar works had been warnings, but officials, with an election due on 10 May, told people it was safe to stay.",
  "effects": "Saint-Pierre, the 'Paris of the Caribbean' and the island's commercial center, was burned flat in about two minutes at temperatures near 1,000 °C; about 18 ships in the harbor burned or capsized; famous survivors included Ludger Sylbaris (Cyparis), protected inside a thick-walled jail cell, and the shoemaker Léon Compère-Léandre.",
  "aftermath": "The capital moved for good to Fort-de-France, and Saint-Pierre was rebuilt only as a small town. French geologist Alfred Lacroix named the 'nuée ardente' and documented the great 'Tower of Pelée' lava spine that rose about 300 m. The disaster made pyroclastic flows widely understood for the first time and remains the deadliest eruption of the 20th century.",
  "summary": "In April 1902 Mount Pelée began to puff ash and sulfur fumes over northern Martinique, and frightened country people crowded into Saint-Pierre, raising its population to about 28,000. On 5 May a torrent of hot mud killed about 150 workers at the Guérin sugar factory, yet the town was not evacuated. At about 7:50 on the morning of 8 May the summit exploded and a black, glowing cloud raced down the slope and engulfed the city. Clocks stopped at 7:52. Rum casks exploded, the harbor boiled and only a handful of people in the town survived. Governor Louis Mouttet, who had stayed to reassure the public, died with the rest.",
  "sim": {
   "vei": 4,
   "volumeKm3": 0,
   "windDeg": 260,
   "windMs": 8,
   "hours": 2
  },
  "mark": {
   "ll": [
    14.743,
    -61.176
   ],
   "label": "Saint-Pierre"
  }
 },
 {
  "id": "ruiz",
  "name": "Nevado del Ruiz, 1985",
  "sub": "Andes, Colombia · 13 November 1985 · VEI 3",
  "photos": [
   {
    "src": "/assets/history/volcano/ruiz-1.webp",
    "caption": "Nevado del Ruiz venting ash in 1985",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/volcano/ruiz-2.webp",
    "caption": "Armero buried by mudflows, photographed weeks after the disaster",
    "credit": "Jeffrey Marso, U.S. Geological Survey, 1985 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/ruiz-3.webp",
    "caption": "Lahar deposits covering Armero and the Lagunilla River valley",
    "credit": "Norman Banks, U.S. Geological Survey, 1985 / Public Domain"
   }
  ],
  "date": "13 November 1985; the eruption began at about 9:08 p.m. and the mudflows reached Armero at about 11:30 p.m.",
  "location": "Cordillera Central of the Andes, Caldas and Tolima departments, Colombia (summit about 4.89° N, 75.32° W); the town of Armero lay about 74 km east",
  "site": [
   4.892,
   -75.324
  ],
  "elevation": "About 5,300 m, capped by glaciers",
  "vei": "3, a fairly small eruption",
  "style": "Explosive eruption whose pyroclastic flows scoured and melted part of the summit ice cap, turning meltwater into lahars (volcanic mudflows)",
  "deaths": "About 23,000–25,000, more than 20,000 of them in Armero; about 1,800 more died at Chinchiná on the west side",
  "causes": "Hot pyroclastic flows melted roughly a tenth of the summit snow and ice. The water mixed with ash and loose rock and poured down the Lagunilla, Gualí and other river canyons at up to 60 km per hour, growing as it went.",
  "effects": "Lahars several meters thick buried Armero under mud and debris, killing about three quarters of its 29,000 people while most slept; more than 5,000 homes were destroyed. The long death of 13-year-old Omayra Sánchez, trapped in the mud for about three days, was seen around the globe.",
  "aftermath": "A hazard map published about a month earlier had shown Armero in the path of lahars, but warnings were confused and the town was not evacuated. The disaster led directly to the founding of the USGS–USAID Volcano Disaster Assistance Program in 1986 and is still taught as a lesson in communicating volcanic risk. Armero was never rebuilt and is now a memorial site.",
  "summary": "Nevado del Ruiz had been restless for a year, with steam explosions and earthquakes, and scientists had mapped the danger from mudflows. On the afternoon of 13 November 1985 ash began to fall on Armero, but people were told to stay calm and stay home. That night a modest eruption sent hot rock across the glacier at the summit. Within minutes torrents of meltwater and debris were roaring down the river canyons. A little after 11 p.m., more than two hours after the eruption began, the first lahar reached Armero, 74 km away, followed by larger pulses. By morning most of the town lay under mud. It was the second-deadliest eruption of the 20th century and the deadliest lahar ever recorded.",
  "sim": {
   "vei": 3,
   "volumeKm3": 0,
   "windDeg": 60,
   "windMs": 10,
   "hours": 2
  },
  "mark": {
   "ll": [
    4.963,
    -74.906
   ],
   "label": "Armero"
  }
 },
 {
  "id": "unzen",
  "name": "Mount Unzen, 1792",
  "sub": "Kyushu, Japan · 21 May 1792 · VEI 2",
  "photos": [
   {
    "src": "/assets/history/volcano/unzen-1.webp",
    "caption": "A period picture map of the 1792 Shimabara disaster",
    "credit": "Shimabara Public Library, 18th century / Public Domain"
   },
   {
    "src": "/assets/history/volcano/unzen-2.webp",
    "caption": "Mount Mayuyama above Shimabara, scarred by the 1792 collapse",
    "credit": "Burt Lum, Wikimedia Commons (CC BY 2.0)"
   },
   {
    "src": "/assets/history/volcano/unzen-3.webp",
    "caption": "A tsunami boundary stone on the Kumamoto shore of the Ariake Sea",
    "credit": "Mizushimasea, Wikimedia Commons (CC BY-SA 4.0)"
   }
  ],
  "date": "Eruption from November 1791; the deadly collapse and tsunami on the night of 21 May 1792",
  "location": "Shimabara Peninsula, Nagasaki Prefecture, Kyushu, Japan (Unzen summit about 32.76° N, 130.30° E; Mayuyama dome about 32.79° N, 130.34° E)",
  "site": [
   32.761,
   130.299
  ],
  "elevation": "About 1,483 m today (Heisei-shinzan dome); Mayuyama about 819 m",
  "vei": "2 (the eruption itself was small)",
  "style": "Small eruption and a lava flow from Fugen-dake, followed by a large earthquake-triggered flank collapse of the Mayuyama dome",
  "deaths": "About 15,000: roughly 10,000 in Shimabara and about 5,000 across the Ariake Sea in Higo (Kumamoto)",
  "causes": "Earthquakes during the eruption, ending in a strong shock on 21 May 1792, made the east face of Mayuyama collapse. About 340 million m³ of rock avalanched through Shimabara and into the Ariake Sea.",
  "effects": "The avalanche buried part of Shimabara and pushed out a tsunami up to about 10 m high (much higher in places) that struck Shimabara and raced across the bay to the Higo coast, then rebounded. Debris formed dozens of small islands in Shimabara Bay, the Tsukumo-jima.",
  "aftermath": "Remembered as 'Shimabara taihen, Higo meiwaku' (Shimabara catastrophe, Higo trouble), it is still Japan's deadliest volcanic disaster. Memorial and tsunami boundary stones mark the reach of the waves. Unzen erupted again in 1990–1995, building the Heisei-shinzan dome; a pyroclastic flow on 3 June 1991 killed 43 people, including volcanologists Katia and Maurice Krafft and Harry Glicken.",
  "summary": "In late 1791 a swarm of earthquakes shook the Shimabara Peninsula, and in early 1792 Unzen's Fugen-dake peak began erupting, sending a lava flow down its flank. The eruption seemed to be calming when, on the evening of 21 May 1792, two strong earthquakes struck. The eastern face of Mayuyama, the dome that towers over Shimabara town, broke away. The avalanche crashed through the castle town and into the sea, and the tsunami it raised swept the shores of the Ariake Sea on both sides. In minutes about 15,000 people died, most of them by drowning, far more than the eruption itself ever threatened.",
  "sim": {
   "vei": 2,
   "volumeKm3": 0,
   "windDeg": 90,
   "windMs": 8,
   "hours": 2
  },
  "mark": {
   "ll": [
    32.788,
    130.37
   ],
   "label": "Shimabara"
  }
 },
 {
  "id": "laki",
  "name": "Laki (Lakagígar), 1783–1784",
  "sub": "Iceland · June 1783 to February 1784 · fissure eruption",
  "photos": [
   {
    "src": "/assets/history/volcano/laki-1.webp",
    "caption": "Cinder cones along the Laki fissure",
    "credit": "Chmee2/Valtameri, Wikimedia Commons (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/volcano/laki-2.webp",
    "caption": "The row of craters on the Laki fissure",
    "credit": "Anne Schöpa, Wikimedia Commons (CC BY 3.0)"
   },
   {
    "src": "/assets/history/volcano/laki-3.webp",
    "caption": "A Laki crater, part of the 27 km line of vents",
    "credit": "Areuland, Wikimedia Commons (CC BY 4.0)"
   }
  ],
  "date": "8 June 1783 to 7 February 1784 (about eight months)",
  "location": "Lakagígar crater row, southern Iceland, part of the Grímsvötn volcanic system (center about 64.06° N, 18.23° W)",
  "site": [
   64.064,
   -18.226
  ],
  "elevation": "Laki mountain about 818 m; the vents lie at about 500–800 m",
  "vei": "4 for its explosive phases (the bulk of the eruption was lava, so VEI understates it)",
  "style": "Fissure eruption from about 140 vents along a 27 km crack, with fire fountains and about 14.7 km³ of lava covering about 600 km²",
  "deaths": "About 9,000–10,000 in Iceland, roughly a fifth to a quarter of the population, mostly from the famine that followed; excess deaths in Britain and Europe from the haze are estimated in the tens of thousands",
  "causes": "A dike of basalt magma from the Grímsvötn system opened a long fissure, releasing about 120 million tonnes of sulfur dioxide and about 8 million tonnes of fluorine compounds.",
  "effects": "Fluorine poisoned grass and water; about half the cattle and horses and about four fifths of the sheep in Iceland died. A sulfurous 'dry fog' drifted over Europe in the summer of 1783, causing breathing illness and crop damage; Benjamin Franklin wrote about the haze in Paris.",
  "aftermath": "The famine is remembered in Iceland as Móðuharðindin, the 'Mist Hardships', and Denmark even considered moving the survivors off the island. The winter of 1783–84 was one of the harshest on record in Europe and North America. Pastor Jón Steingrímsson's 'Fire Sermon' at Kirkjubæjarklaustur on 20 July 1783, after which the lava stopped short of his church, became part of Icelandic history.",
  "summary": "On 8 June 1783 the ground split open in the highlands of southern Iceland. Over the next eight months fire fountains up to 1,400 m high marched along a 27 km fissure, and rivers of lava flowed down the Skaftá and Hverfisfljót valleys, burying farms and churches. The bigger killer was invisible. Huge amounts of sulfur and fluorine gas spread a blue haze across the island and far beyond. Livestock grazing on poisoned grass sickened and died, and the people who depended on them starved. Across Europe the summer of 1783 brought a strange, stinking fog, a blood-red sun and a wave of deaths, followed by a bitterly cold winter. Laki is one of the most important eruptions in recorded history for its effect on people and climate.",
  "sim": {
   "vei": 4,
   "volumeKm3": 0,
   "windDeg": 120,
   "windMs": 14,
   "hours": 72
  },
  "mark": {
   "ll": [
    63.789,
    -18.053
   ],
   "label": "Kirkjubæjarklaustur"
  }
 },
 {
  "id": "vesuvius",
  "name": "Mount Vesuvius, 79 AD",
  "sub": "Bay of Naples, Italy · 79 AD · VEI 5",
  "photos": [
   {
    "src": "/assets/history/volcano/vesuvius-1.webp",
    "caption": "The Last Day of Pompeii, painted by Karl Bryullov, 1830–1833",
    "credit": "Karl Bryullov / Public Domain"
   },
   {
    "src": "/assets/history/volcano/vesuvius-2.webp",
    "caption": "Plaster casts of victims at Pompeii, photographed about 1875",
    "credit": "Giorgio Sommer / Public Domain (CC0)"
   },
   {
    "src": "/assets/history/volcano/vesuvius-3.webp",
    "caption": "Vesuvius rising beyond the excavated streets of Pompeii, 1913",
    "credit": "Edmund F. Arras, 1913 / Public Domain"
   }
  ],
  "date": "79 AD; long dated to 24–25 August from Pliny the Younger's letters, but newer evidence such as a charcoal inscription found in 2018 points to late October",
  "location": "Vesuvius, east of Naples, Campania, Italy (summit about 40.82° N, 14.43° E); Pompeii lies about 10 km southeast and Herculaneum about 7 km west",
  "site": [
   40.821,
   14.426
  ],
  "elevation": "About 1,281 m today",
  "vei": "5",
  "style": "Plinian eruption: an ash and pumice column up to about 30 km high for about 18 hours, followed by collapsing columns and pyroclastic surges",
  "deaths": "At least 2,000 counted from the remains found so far (about 1,150 at Pompeii and more than 300 at Herculaneum); estimates for the whole region run up to about 16,000",
  "causes": "Gas-rich magma that rose beneath Vesuvius after centuries of quiet; a strong earthquake in 62 AD may have been an early warning. Nobody then understood that the green mountain was a volcano.",
  "effects": "Pumice and ash 3–6 m deep buried Pompeii and Stabiae, collapsing roofs; the next morning pyroclastic surges swept the towns. Herculaneum was buried under about 20 m of hot volcanic deposits; hundreds of people sheltering in its boat houses died instantly.",
  "aftermath": "Pliny the Younger's letters to the historian Tacitus are the first eyewitness account of an eruption and give the 'Plinian' type its name; his uncle Pliny the Elder died at Stabiae trying to rescue people by ship. The buried towns were rediscovered in the 1700s, and in 1863 Giuseppe Fiorelli began pouring plaster into the hollows left by bodies, making the famous casts. Vesuvius last erupted in 1944 and about 600,000 people live in its red danger zone today.",
  "summary": "For centuries the Romans farmed the fertile slopes of Vesuvius without knowing what it was. Around midday on the day of the eruption a tall cloud, shaped, Pliny the Younger wrote, like an umbrella pine, rose above the mountain. Through the afternoon and night pumice rained on Pompeii, piling up in the streets and crushing roofs, and many people fled. Those who stayed or sheltered were killed the next morning when glowing surges of hot gas and ash poured over the towns. Pompeii, Herculaneum, Stabiae and Oplontis lay hidden for about 1,700 years, preserving everyday Roman life, from bread in the ovens to graffiti on the walls, in astonishing detail.",
  "sim": {
   "vei": 5,
   "volumeKm3": 0,
   "windDeg": 140,
   "windMs": 8,
   "hours": 19
  },
  "mark": {
   "ll": [
    40.749,
    14.485
   ],
   "label": "Pompeii"
  }
 },
 {
  "id": "kelud",
  "name": "Kelud (Kelut), 1586 and 1919",
  "sub": "East Java, Indonesia · 1586 and 20 May 1919 · VEI 4–5",
  "photos": [
   {
    "src": "/assets/history/volcano/kelud-1.webp",
    "caption": "Kelud's crater lake after the 1901 eruption, the lake that later fed the 1919 lahars",
    "credit": "Ohannes Kurkdjian, 1901 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/kelud-2.webp",
    "caption": "Looking into Kelud's crater after the 1919 eruption",
    "credit": "Tropenmuseum collection, 1919 (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/volcano/kelud-3.webp",
    "caption": "Damage left by the lahar that came with the 1919 eruption",
    "credit": "Tropenmuseum collection, 1919 (CC BY-SA 3.0)"
   }
  ],
  "date": "1586 (about 10,000 deaths) and the night of 19–20 May 1919 (about 5,100 deaths)",
  "location": "Between Kediri, Blitar and Malang, East Java, Indonesia (summit about 7.93° S, 112.31° E)",
  "site": [
   -7.93,
   112.308
  ],
  "elevation": "About 1,731 m",
  "vei": "5 in 1586 (estimated); 4 in 1919",
  "style": "Short, violent explosive eruptions through a crater lake, which threw out the lake water as hot lahars (volcanic mudflows)",
  "deaths": "About 10,000 in 1586; about 5,100–5,200 in 1919",
  "causes": "Kelud held a crater lake of about 40 million m³ of water. When it erupted, the explosion emptied the lake in minutes, and the water mixed with ash and rock to make fast, hot mudflows.",
  "effects": "In 1919 lahars raced up to about 38 km in under an hour, burying 104 villages and large areas of farmland and plantations around Blitar.",
  "aftermath": "Dutch engineers dug a series of drainage tunnels through the crater wall from 1919 to 1926, cutting the lake to about 3 million m³; it is one of the earliest engineering works built to reduce a volcanic hazard. After the 1966 eruption (about 210 deaths) a new tunnel was added. Kelud's 1990 and 2014 eruptions, the latter spreading ash as far as Yogyakarta and Solo, caused far fewer deaths thanks to the tunnels and evacuations.",
  "summary": "Kelud is small for a Javanese volcano but one of the deadliest, because of the lake in its crater. In 1586 an eruption killed about 10,000 people, one of the deadliest eruptions known before modern times. On the night of 19–20 May 1919 Kelud erupted again with little warning. The blast hurled most of the lake out of the crater, and walls of hot mud and boulders roared down the river valleys toward Blitar and the surrounding plantations. Within about an hour more than 5,000 people were dead and over a hundred villages buried. The disaster led the colonial government to drain the lake through tunnels, an approach that has saved many lives since.",
  "sim": {
   "vei": 4,
   "volumeKm3": 0,
   "windDeg": 270,
   "windMs": 10,
   "hours": 2
  },
  "mark": {
   "ll": [
    -8.098,
    112.168
   ],
   "label": "Blitar"
  }
 },
 {
  "id": "santamaria",
  "name": "Santa María, 1902",
  "sub": "Quetzaltenango, Guatemala · 24–25 October 1902 · VEI 6",
  "photos": [
   {
    "src": "/assets/history/volcano/santamaria-1.webp",
    "caption": "Santa María erupting in 1902",
    "credit": "Julio Yaquier, 1902 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/santamaria-2.webp",
    "caption": "The 1902 crater torn in the side of Santa María, photographed in 1906",
    "credit": "Tempest Anderson, 1906 / Public Domain"
   },
   {
    "src": "/assets/history/volcano/santamaria-3.webp",
    "caption": "Quetzaltenango after the 1902 eruption",
    "credit": "Julio Yaquier, 1902 / Public Domain"
   }
  ],
  "date": "24–25 October 1902, beginning about 5 p.m. on 24 October and lasting about 19 hours",
  "location": "Western highlands of Guatemala, about 10 km south of Quetzaltenango (summit about 14.76° N, 91.55° W)",
  "site": [
   14.757,
   -91.552
  ],
  "elevation": "About 3,770 m",
  "vei": "6, one of the three largest eruptions of the 20th century",
  "style": "Plinian eruption that blew open a crater about 1 km wide on the southwest flank; about 8.5 km³ of ash and pumice (about 5.5 km³ of dense rock)",
  "deaths": "At least 5,000 killed by the eruption, with thousands more from a malaria outbreak that followed; estimates run from about 5,000 to more than 8,000",
  "causes": "Santa María had no known eruptions in recorded history and was thought extinct. A great earthquake of about magnitude 7.5 struck the region on 18 April 1902, months before magma broke through the volcano's flank.",
  "effects": "Ash and pumice buried coffee plantations and villages on the Pacific slope, collapsed roofs in Quetzaltenango and fell over more than 1 million km² of Central America; ash was reported as far as Mexico.",
  "aftermath": "President Manuel Estrada Cabrera's government played down the disaster and went ahead with a festival in the capital. In 1922 a new lava dome, Santiaguito, began growing in the 1902 crater; it is still erupting today, sending out ash, pyroclastic flows and hot lahars that threaten the valleys below.",
  "summary": "For centuries Santa María was a quiet, forested cone looking over the city of Quetzaltenango. In 1902 a powerful earthquake in April and swarms of tremors over the summer were the only warnings. On the afternoon of 24 October the volcano blew out its southwest flank. For about 19 hours a towering column fed ash and pumice that turned day into night across western Guatemala. Pumice and ash buried the rich coffee country below the volcano, and thousands of people died in the eruption and the disease that followed. Measured by the volume it erupted, Santa María ranks with Alaska's Novarupta in 1912 and Pinatubo in 1991 among the largest eruptions of the century.",
  "sim": {
   "vei": 6,
   "volumeKm3": 0,
   "windDeg": 250,
   "windMs": 12,
   "hours": 19
  },
  "mark": {
   "ll": [
    14.845,
    -91.518
   ],
   "label": "Quetzaltenango"
  }
 }
];
})(typeof window !== "undefined" ? window : globalThis);
