/* Global Status · Historical dam failures for the Dam Break Simulator.
 * Figures from the U.S. Bureau of Reclamation, USGS, the National Park Service, the French and Italian
 * inquiry reports, the Henan provincial record and published studies (Fanelli & Fanelli, Si Yinglu,
 * Sandesara & Wooten 2011, Rogers 1995 and others). Death tolls are given as ranges where sources differ.
 * site is the dam [lat, lon]. bearing is the downstream direction (degrees from north), tuned on the simulator's
 * 1.5 km elevation grid; the breach point sits aimKm along it so the water starts in the valley below the dam. mark is the town the
 * flood hit. sim is the Dam Break Simulator setting (height of water 5-200 m, reservoir 1-800 million m³,
 * overtop or seepage opening). preset names the matching button in the simulator, when there is one. */
(function (root) {
  "use strict";
  root.GsaDamBreakHistory = [
 {
  "id": "banqiao",
  "preset": "banqiao",
  "photos": [
   {
    "src": "/assets/history/dambreak/banqiao-1.webp",
    "caption": "Map of the area flooded when the Banqiao and other Henan dams failed (no free photos of the disaster are known)",
    "credit": "Stevenliuyi, Wikimedia Commons (CC BY-SA 4.0)"
   },
   {
    "src": "/assets/history/dambreak/banqiao-2.webp",
    "caption": "Diagram of how the water ran as dam after dam gave way",
    "credit": "Skyfiler, Wikimedia Commons (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/dambreak/banqiao-3.webp",
    "caption": "The Hong and Ru river basin in Henan and Anhui, where the floodwater spread",
    "credit": "Zhangmoon618, Wikimedia Commons (CC BY-SA 4.0)"
   }
  ],
  "name": "Banqiao Dam Failure (and cascade)",
  "sub": "Henan, China · Aug 8, 1975 · Typhoon Nina",
  "date": "August 8, 1975, about 1:00 a.m. local time",
  "location": "Banqiao Reservoir on the Ru River, Biyang County, near Zhumadian, Henan Province, China (dam about 32.98° N, 113.62° E)",
  "dam": "Clay-core earthen dam, 24.5 m high, finished in 1952 and raised in 1956",
  "reservoir": "About 492 million m³ at failure (designed for a 1-in-1,000-year flood)",
  "cause": "Typhoon Nina stalled over Henan and dropped about 1,060 mm of rain in 24 hours and about 1,631 mm in three days at Linzhuang. The spillway and sluices could not pass the inflow, the reservoir overtopped the crest and the dam washed out; the Shimantan Dam upstream on the Hong River failed the same night.",
  "toll": "About 26,000 drowned in the first flood (official count); 85,000 to about 240,000 including the famine and disease that followed (estimates vary widely)",
  "effects": "62 dams failed in a cascade. A wall of water about 3–7 m high and up to 10 km wide swept the plains; about 12,000 km² flooded, roughly 11 million people were affected and millions of homes were destroyed. Rail lines and roads were cut for weeks and survivors were stranded on dikes and rooftops.",
  "summary": "The Banqiao disaster is the deadliest dam failure on record. Built in the early 1950s to tame the Huai River basin, the dam had been warned about: hydrologist Chen Xing had argued for more sluice gates, and some outlets were reportedly blocked. In August 1975 the remains of Typhoon Nina met a cold front and stalled over southern Henan, setting rainfall records. Shortly after 1 a.m. on August 8 the water topped Banqiao and the dam collapsed, releasing about 700 million m³ downstream as smaller dams below failed one after another. Towns such as Daowencheng were wiped away in minutes. The scale of the disaster stayed largely secret for two decades; the dam was rebuilt between 1986 and 1993.",
  "site": [
   32.983,
   113.617
  ],
  "bearing": 60,
  "aimKm": 3,
  "mark": {
   "ll": [
    32.98,
    114.02
   ],
   "label": "Zhumadian"
  },
  "sim": {
   "heightM": 24.5,
   "volumeM3": 492000000,
   "mode": "overtop"
  }
 },
 {
  "id": "machchhu",
  "preset": "",
  "photos": [
   {
    "src": "/assets/history/dambreak/machchhu-1.webp",
    "caption": "Map of the Machchhu River basin above Morbi, Gujarat",
    "credit": "Mheberger, Wikimedia Commons (CC BY-SA 4.0)"
   },
   {
    "src": "/assets/history/dambreak/machchhu-2.webp",
    "caption": "The Machchhu River at Morbi, the town the flood wave struck",
    "credit": "Camaal Mustafa Sikander (CC BY 3.0)"
   },
   {
    "src": "/assets/history/dambreak/machchhu-3.webp",
    "caption": "Morbi's old hanging footbridge over the Machchhu River, 2008",
    "credit": "Camaal Mustafa Sikander (CC BY 3.0)"
   }
  ],
  "name": "Machchhu II Dam Failure",
  "sub": "Morbi, Gujarat, India · Aug 11, 1979",
  "date": "August 11, 1979, about 3:15 p.m. local time",
  "location": "Machchhu River about 6 km upstream (south) of Morbi, Rajkot (now Morbi) district, Gujarat, India (dam about 22.75° N, 70.86° E)",
  "dam": "Earth-fill embankments about 22 m high on each side of a central masonry spillway with 18 gates, finished in 1972",
  "reservoir": "About 100 million m³ (estimate)",
  "cause": "Days of extreme monsoon rain sent a flood far larger than the spillway was designed to pass. Some gates reportedly could not be opened, the water rose over the earthen embankments and both sides washed out within minutes.",
  "toll": "About 1,800–2,000 deaths in official counts; other estimates run as high as 25,000",
  "effects": "A wave several metres high reached Morbi within about 20 minutes and flooded the town to depths of 3–9 m. Thousands of homes collapsed, nearby villages were erased and cattle losses were enormous. Bodies and carcasses had to be cleared for weeks.",
  "summary": "The Machchhu II failure is India's worst dam disaster. The dam stored water for irrigation and for Morbi, a busy town known for its clock and tile industries. After heavy rain on August 10–11, 1979, the reservoir rose faster than the spillway could release it. In mid-afternoon on August 11 the earthen wings overtopped and failed, and a torrent ran down the narrow river valley straight into Morbi with almost no warning, as phones and roads were already out. Low-lying neighborhoods were swept away; survivors described water reaching rooftops within minutes. A 2011 book, No One Had a Tongue to Speak, retold the story from survivor accounts. The dam was rebuilt by 1989 with a much larger spillway.",
  "site": [
   22.75,
   70.857
  ],
  "bearing": 315,
  "aimKm": 1,
  "mark": {
   "ll": [
    22.817,
    70.837
   ],
   "label": "Morbi"
  },
  "sim": {
   "heightM": 22,
   "volumeM3": 100000000,
   "mode": "overtop"
  }
 },
 {
  "id": "southfork",
  "preset": "johnstown",
  "photos": [
   {
    "src": "/assets/history/dambreak/southfork-1.webp",
    "caption": "The broken South Fork Dam and the fishing club's clubhouse, 1889",
    "credit": "Library of Congress / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/southfork-2.webp",
    "caption": "The breached South Fork Dam after the Johnstown Flood, 1889",
    "credit": "Library of Congress / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/southfork-3.webp",
    "caption": "The remains of the South Fork Dam abutments today",
    "credit": "National Park Service / Public Domain"
   }
  ],
  "name": "South Fork Dam Failure (Johnstown Flood)",
  "sub": "South Fork, Pennsylvania, USA · May 31, 1889",
  "date": "May 31, 1889, about 3:10 p.m. local time",
  "location": "South Fork of the Little Conemaugh River near South Fork, Pennsylvania, about 23 km upstream of Johnstown (dam about 40.35° N, 78.77° W)",
  "dam": "Earthen dam about 22 m (72 ft) high and 284 m (931 ft) long, built 1838–1853 as a canal reservoir",
  "reservoir": "Lake Conemaugh, about 14.5 million m³ (about 20 million tons of water)",
  "cause": "After the South Fork Fishing and Hunting Club bought the dam in 1879 it lowered the crest for a carriage road, removed the discharge pipes and screened the spillway to keep fish in. About 150–250 mm of rain fell on May 30–31, the lake rose over the sagging crest and the dam washed out.",
  "toll": "2,209 confirmed deaths, including 99 entire families and 396 children",
  "effects": "The wave, up to about 18 m high in places and carrying trees, railroad cars and houses, reached Johnstown in under an hour. About 1,600 homes were destroyed and debris piled against the Stone Bridge caught fire. Damage was about $17 million (1889 dollars). Clara Barton's American Red Cross led its first major disaster relief.",
  "summary": "The Johnstown Flood is the deadliest dam failure in United States history. The old canal dam had been sold to a private resort club whose members included Andrew Carnegie and Henry Clay Frick; its repairs used loose rubble and hay, and the outlet pipes were never replaced. On May 31, 1889, after record rain, engineer John Parke and workers tried in vain to cut a second spillway before the lake broke through. Lake Conemaugh emptied in about 40 minutes, and the torrent scoured the valley through Mineral Point, East Conemaugh and Woodvale before hitting Johnstown. No one at the club was ever held legally responsible, and the disaster pushed courts toward holding owners strictly liable for dams.",
  "site": [
   40.348,
   -78.773
  ],
  "bearing": 245,
  "aimKm": 1,
  "mark": {
   "ll": [
    40.327,
    -78.922
   ],
   "label": "Johnstown"
  },
  "sim": {
   "heightM": 21.336000000000002,
   "volumeM3": 14550000,
   "mode": "overtop"
  }
 },
 {
  "id": "vajont",
  "preset": "",
  "photos": [
   {
    "src": "/assets/history/dambreak/vajont-1.webp",
    "caption": "Longarone wiped out by the Vajont wave, October 10, 1963",
    "credit": "U.S. Army, 1963 / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/vajont-2.webp",
    "caption": "Longarone before (1960) and after (1963) the disaster",
    "credit": "Unknown photographer (1960) and U.S. Army (1963) / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/vajont-3.webp",
    "caption": "The Vajont Dam today, with the landslide scar of Mount Toc above",
    "credit": "Ziegler175, Wikimedia Commons (CC BY-SA 3.0)"
   }
  ],
  "name": "Vajont Dam Disaster",
  "sub": "Longarone, Veneto, Italy · Oct 9, 1963 · landslide megatsunami",
  "date": "October 9, 1963, 10:39 p.m. local time",
  "location": "Vajont gorge between Erto e Casso and Longarone, on the border of Veneto and Friuli, northern Italy (dam about 46.27° N, 12.33° E)",
  "dam": "Double-curvature concrete arch, 261.6 m high, finished in 1959; it survived almost intact",
  "reservoir": "Designed for about 169 million m³; a wave of about 50 million m³ went over the dam",
  "cause": "About 260 million m³ of Mount Toc's north slope, weakened by clay layers and by repeatedly filling and lowering the reservoir, slid into the lake at up to about 100 km/h. The water surged about 250 m above the crest and poured down the gorge.",
  "toll": "About 1,910–2,000 deaths (commonly cited as 1,917)",
  "effects": "Longarone and the villages of Pirago, Rivalta, Villanova and Faè in the Piave valley were destroyed within minutes; parts of Erto and Casso above the lake were also hit. The reservoir was never filled again and the dam still stands unused.",
  "summary": "Vajont is the classic example of a dam that held while its reservoir failed. Engineers and geologists working for the power company SADE knew that the slope of Mount Toc was creeping: a smaller slide hit the lake in 1960, and the mountain was moving several centimetres a day in the weeks before the disaster. Lowering the water to slow it came too late. At 10:39 p.m. on October 9, 1963, the whole slope collapsed into the reservoir in under a minute. The displaced water climbed the far side, overtopped the arch by about 250 m and dropped into the narrow gorge, then fanned across the Piave valley. Journalist Tina Merlin had warned of the danger years before; later trials convicted engineers of manslaughter.",
  "site": [
   46.2675,
   12.3289
  ],
  "bearing": 300,
  "aimKm": 0.5,
  "mark": {
   "ll": [
    46.2667,
    12.3
   ],
   "label": "Longarone"
  },
  "sim": {
   "heightM": 200,
   "volumeM3": 50000000,
   "mode": "overtop"
  }
 },
 {
  "id": "stfrancis",
  "preset": "stfrancis",
  "photos": [
   {
    "src": "/assets/history/dambreak/stfrancis-1.webp",
    "caption": "The St. Francis Dam full, about a year before it failed (February 1927)",
    "credit": "H. T. Stearns, USGS / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/stfrancis-2.webp",
    "caption": "The standing center section after the collapse, March 1928",
    "credit": "H. T. Stearns, USGS / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/stfrancis-3.webp",
    "caption": "The lone standing section, later called the Tombstone, 1928",
    "credit": "Unknown photographer, 1928 / Public Domain"
   }
  ],
  "name": "St. Francis Dam Disaster",
  "sub": "San Francisquito Canyon, California, USA · Mar 12–13, 1928",
  "date": "March 12, 1928, about 11:57 p.m. local time",
  "location": "San Francisquito Canyon, about 16 km north of Santa Clarita, Los Angeles County, California (dam about 34.55° N, 118.51° W)",
  "dam": "Curved concrete gravity dam about 59 m (195 ft) high, built 1924–1926 by the Los Angeles Bureau of Water Works and Supply",
  "reservoir": "About 47 million m³ (38,168 acre-feet), nearly full",
  "cause": "The dam's foundations failed. Its eastern side stood on an ancient landslide in Pelona schist and its western side on red conglomerate that softens when wet; leaks were seen hours before. The dam was also raised twice during construction without widening its base.",
  "toll": "At least 431 deaths (estimates range from about 425 to over 600)",
  "effects": "A wave as high as about 40 m ran 87 km down the canyon and the Santa Clara River valley to the Pacific near Ventura in about five and a half hours, destroying Power House No. 2, a construction camp at Kemp and parts of Fillmore, Bardsdale and Santa Paula.",
  "summary": "The St. Francis Dam was the work of William Mulholland, the self-taught engineer who built the Los Angeles Aqueduct. On the morning of March 12, 1928, the damkeeper reported new leaks; Mulholland inspected them and judged them normal. Just before midnight the dam broke apart, leaving only its center section standing. Among the dead were the damkeeper and his family and about 80 men at a camp downstream. Mulholland accepted blame at the inquest, saying he envied the dead, and retired in 1929. The disaster led California to create its state dam-safety program and to require licensed engineers for public works.",
  "site": [
   34.5469,
   -118.5114
  ],
  "bearing": 175,
  "aimKm": 3,
  "mark": {
   "ll": [
    34.44,
    -118.61
   ],
   "label": "Castaic Junction"
  },
  "sim": {
   "heightM": 55.473600000000005,
   "volumeM3": 47079534.77551374,
   "mode": "seepage"
  }
 },
 {
  "id": "malpasset",
  "preset": "malpasset",
  "photos": [
   {
    "src": "/assets/history/dambreak/malpasset-1.webp",
    "caption": "Ruins of the Malpasset arch dam, 1988",
    "credit": "ProfessorX, Wikimedia Commons (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/dambreak/malpasset-2.webp",
    "caption": "The broken dam across the Reyran valley, 2007",
    "credit": "Bonho1962, Wikimedia Commons / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/malpasset-3.webp",
    "caption": "Huge blocks of the dam left near the left abutment",
    "credit": "ProfessorX, Wikimedia Commons (CC BY-SA 3.0)"
   }
  ],
  "name": "Malpasset Dam Failure",
  "sub": "Fréjus, Var, France · Dec 2, 1959",
  "date": "December 2, 1959, 9:13 p.m. local time",
  "location": "Reyran River about 12 km north of Fréjus, Var, southern France (dam about 43.51° N, 6.76° E)",
  "dam": "Very thin double-curvature concrete arch, 66.5 m high and only about 6.8 m thick at the base, finished in 1954",
  "reservoir": "About 50 million m³, full for the first time after days of heavy rain",
  "cause": "Water pressure built up in the gneiss under the left abutment and pushed out a wedge of rock bounded by a fault, so the arch lost its support and burst. Construction of a nearby motorway and earlier warnings about the rock were later debated.",
  "toll": "423 deaths (official count)",
  "effects": "A wave about 40 m high tore down the Reyran valley and reached Fréjus, about 3 m deep, in roughly 20 minutes, destroying farms, part of the town and the railway, and sweeping into the sea. About 1,000 buildings were damaged or destroyed.",
  "summary": "Malpasset was designed by André Coyne, a leading arch-dam engineer, to store water for farms on the dry coast of the Var. The reservoir filled slowly until autumn 1959, when torrential rain raised it quickly to the brim; operators held back from opening the outlet. That evening the arch gave way almost all at once. The flood scoured the valley, carried off the Fréjus naval air base and much of the lower town, and rescue went on for days. Investigators traced the failure to the rock foundation rather than the concrete, and the disaster changed how engineers study uplift pressure and faults under arch dams around the globe. The ruins are left in place as a memorial.",
  "site": [
   43.5117,
   6.7567
  ],
  "bearing": 175,
  "aimKm": 1,
  "mark": {
   "ll": [
    43.433,
    6.737
   ],
   "label": "Fréjus"
  },
  "sim": {
   "heightM": 66.5,
   "volumeM3": 50000000,
   "mode": "seepage"
  }
 },
 {
  "id": "teton",
  "preset": "teton",
  "photos": [
   {
    "src": "/assets/history/dambreak/teton-1.webp",
    "caption": "Water pouring through the breach in the Teton Dam, June 5, 1976",
    "credit": "U.S. Bureau of Reclamation / Public Domain"
   },
   {
    "src": "/assets/history/dambreak/teton-2.webp",
    "caption": "The Teton flood reaching Newdale, Idaho, June 5, 1976",
    "credit": "WaterArchives.org (CC BY-SA 2.0)"
   },
   {
    "src": "/assets/history/dambreak/teton-3.webp",
    "caption": "What is left of the Teton Dam today",
    "credit": "WolvenOne, Wikimedia Commons / Public Domain"
   }
  ],
  "name": "Teton Dam Failure",
  "sub": "Fremont and Madison Counties, Idaho, USA · June 5, 1976",
  "date": "June 5, 1976, 11:57 a.m. local time",
  "location": "Teton River canyon about 5 km northeast of Newdale, Idaho, between Fremont and Madison Counties (dam about 43.91° N, 111.54° W)",
  "dam": "Zoned earth-fill dam about 93 m (305 ft) high, built by the U.S. Bureau of Reclamation and finished in 1975",
  "reservoir": "About 310 million m³ (251,700 acre-feet) when it failed, during its first filling",
  "cause": "Internal erosion (piping). Water found its way through cracks in the fractured volcanic rock and into the windblown silt of the dam's core in a key trench near the right abutment. Leaks appeared on June 3; on June 5 a wet spot grew into a hole and the embankment collapsed in about two hours.",
  "toll": "11 deaths (some counts include later deaths for 14); about 13,000 cattle killed",
  "effects": "A peak flow of about 2.3 million cubic feet per second (about 65,000 m³/s, USGS) flooded Wilford, Sugar City, Rexburg and farmland down to the Snake River. Thousands of homes were damaged and damage reached about $2 billion in present terms. Morning warnings by radio kept the toll low.",
  "summary": "The Teton Dam was meant to store water for irrigation and flood control on the upper Snake River plain. Geologists had raised concerns about the porous rhyolite of the canyon walls, but construction went ahead with grouting to seal the rock. The reservoir filled faster than planned in the spring of 1976. On the morning of June 5 workers saw muddy water flowing from the face of the dam; bulldozers sent to plug the growing hole were swallowed as the embankment gave way just before noon. Because of warnings broadcast that morning, most people downstream escaped. The dam was never rebuilt, and its failure led to new federal dam-safety guidelines in 1979.",
  "site": [
   43.9097,
   -111.5389
  ],
  "bearing": 280,
  "aimKm": 1,
  "mark": {
   "ll": [
    43.826,
    -111.789
   ],
   "label": "Rexburg"
  },
  "sim": {
   "heightM": 82.296,
   "volumeM3": 310467378.5107108,
   "mode": "seepage"
  }
 }
];
})(typeof window !== "undefined" ? window : globalThis);
