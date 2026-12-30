/* Global Status · Historical asteroid and bolide impacts for the Asteroid Simulator (GS-146, PR 5 of 5).
 * Figures from the Earth Impact Database (PASSC), USGS, LPI, NASA, the Russian Academy of Sciences
 * and published studies (Collins et al. 2020, Allen et al. 2022, Popova et al. 2013 and others).
 * Deep-time ages are radiometric dates; impactor sizes, speeds and energies are estimates.
 * site is the impact point [lat, lon]. sim is the closest Asteroid Simulator setting
 * (diameter 10-1000 m, density 1500/3000/7800, speed 11-30 km/s, angle 15-90°, heading = side
 * the body came from, drawing only). realM is the real impactor size in meters. ref is a real
 * crater or footprint diameter (km) drawn as a reference circle; mark is an extra labeled point. */
(function (root) {
  "use strict";
  root.GsaAsteroidHistory = [
 {
  "id": "chicxulub",
  "photos": [{"src": "/assets/history/asteroid/chicxulub-1.webp", "caption": "Shaded relief of the Yucatán showing the buried crater's rim", "credit": "NASA/JPL-Caltech / Public Domain"}, {"src": "/assets/history/asteroid/chicxulub-2.webp", "caption": "Gravity map of the buried Chicxulub crater", "credit": "J. Klokočník et al., 2010 (CC BY 3.0)"}, {"src": "/assets/history/asteroid/chicxulub-3.webp", "caption": "The thin K-Pg boundary layer left by the impact", "credit": "Mike Beauregard (CC BY 2.0)"}],
  "name": "Chicxulub Impact",
  "sub": "Yucatán, Mexico · about 66 million years ago",
  "date": "About 66 million years ago (radiometric age 66.04 million years), end of the Cretaceous",
  "location": "Chicxulub, Yucatán Peninsula, Mexico (crater center about 21.40° N, 89.50° W, now buried near the coast)",
  "site": [
   21.4,
   -89.5
  ],
  "impactor": "About 10 km across (estimates run 10–15 km)",
  "composition": "Carbonaceous chondrite asteroid (a dark, carbon-rich stony body)",
  "speedAngle": "About 20 km/s, 45–60° from the horizon, arriving from the northeast (2020 modeling)",
  "kind": "Ground impact into a shallow sea about 100–1,200 m deep",
  "energy": "Roughly 10²³–10²⁴ joules, tens of millions to billions of megatons of TNT",
  "crater": "About 180–200 km across, with an 80 km peak ring, now buried under about 1 km of younger rock",
  "effects": "Mass extinction at the Cretaceous–Paleogene boundary (about three quarters of plant and animal species, including the non-avian dinosaurs); Global iridium-rich clay layer; giant tsunamis; ejecta and soot spread across the planet; sulfur aerosols cooled the climate for years.",
  "summary": "Chicxulub is the impact most people know: a rock roughly the size of a city struck a warm, shallow sea on the edge of the Yucatán Peninsula. The blast dug a transient hole tens of kilometers deep that collapsed into a crater about 180 km wide. Molten droplets, dust and vaporized sulfur-rich rock rained down across the planet, giant tsunamis swept the Gulf of Mexico and darkness and cold followed. The thin iridium-rich clay layer at the end of the Cretaceous, found by the Alvarez team in 1980, pointed to an impact; the buried crater, first noticed by oil geophysicists Glen Penfield and Antonio Camargo in the late 1970s, was confirmed as the source in 1991.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 20,
   "angleDeg": 60,
   "heading": 45
  },
  "realM": 10000,
  "ref": {
   "km": 180,
   "label": "Chicxulub crater, about 180 km"
  }
 },
 {
  "id": "vredefort",
  "photos": [{"src": "/assets/history/asteroid/vredefort-1.webp", "caption": "The Vredefort Dome seen from the Space Shuttle, 1985", "credit": "NASA / Public Domain"}, {"src": "/assets/history/asteroid/vredefort-2.webp", "caption": "The Vredefort impact structure seen by Landsat 8", "credit": "NASA Earth Observatory / Public Domain"}, {"src": "/assets/history/asteroid/vredefort-3.webp", "caption": "View from Aasvoëlkop in the heart of the Vredefort Dome", "credit": "Tadpolefarm, Wikimedia Commons (CC BY-SA 4.0)"}],
  "name": "Vredefort Impact",
  "sub": "Free State, South Africa · about 2.02 billion years ago",
  "date": "About 2.02 billion years ago (radiometric age 2,023 ± 4 million years)",
  "location": "Vredefort Dome, Free State, South Africa (center about 27.00° S, 27.50° E)",
  "site": [
   -27,
   27.5
  ],
  "impactor": "About 20–25 km across (2022 estimate)",
  "composition": "Stony asteroid (type unknown)",
  "speedAngle": "About 15–20 km/s (2022 estimate); angle not known",
  "kind": "Ground impact",
  "energy": "On the order of 10²⁴ joules or more (estimate; not well constrained)",
  "crater": "Original crater about 170–300 km across (recent work favors 250–280 km); eroded down to a 40 km granite dome and partial rings of uplifted rock",
  "effects": "Largest verified impact structure on Earth. Erosion has removed roughly 8–10 km of rock; shock-melted pseudotachylite veins, shatter cones and shocked zircons remain. The impact helped bury and preserve part of the Witwatersrand gold-bearing rocks.",
  "summary": "Vredefort is the largest impact structure confirmed on Earth. An asteroid perhaps twice the size of the Chicxulub impactor struck what is now the Free State province, blasting out a crater that may have been 250–300 km wide. Two billion years of erosion have worn the crater itself away, leaving the Vredefort Dome: the rebounded center, where the Vaal River winds through rings of tilted ancient rock. The dome was named a UNESCO heritage site in 2005 and remains one of the best places to study the deep roots of a giant crater.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 17,
   "angleDeg": 45,
   "heading": 270
  },
  "realM": 22500,
  "ref": {
   "km": 250,
   "label": "Original Vredefort crater, about 250 km (estimate)"
  }
 },
 {
  "id": "sudbury",
  "photos": [{"src": "/assets/history/asteroid/sudbury-1.webp", "caption": "The Sudbury Basin and Lake Wanapitei from satellite imagery", "credit": "NASA Landsat / Public Domain"}, {"src": "/assets/history/asteroid/sudbury-2.webp", "caption": "A shatter cone in rock from the Sudbury impact", "credit": "James St. John (CC BY 2.0)"}, {"src": "/assets/history/asteroid/sudbury-3.webp", "caption": "Impact melt rock from the Sudbury crater", "credit": "Mike Beauregard (CC BY 2.0)"}],
  "name": "Sudbury Basin Impact",
  "sub": "Ontario, Canada · about 1.85 billion years ago",
  "date": "About 1.85 billion years ago (radiometric age 1,849 million years)",
  "location": "Sudbury, Ontario, Canada (basin center about 46.60° N, 81.18° W)",
  "site": [
   46.6,
   -81.183
  ],
  "impactor": "About 10–15 km across",
  "composition": "Chondritic asteroid, or possibly a comet with a chondritic component (debated)",
  "speedAngle": "Not known; typical asteroid speeds are near 20 km/s",
  "kind": "Ground impact",
  "energy": "Proposed values of 8.6 × 10²³ to 2.3 × 10²⁴ joules",
  "crater": "Original crater about 130 km across (some estimates up to 200–250 km); today a squeezed oval basin about 62 × 30 km",
  "effects": "The impact melt sheet (the Sudbury Igneous Complex) concentrated nickel, copper, platinum-group metals, gold and silver into one of the richest mining districts on Earth. Ejecta has been found about 800 km away in Minnesota.",
  "summary": "The Sudbury Basin is one of the oldest and largest impact structures known. A body about 10–15 km across melted a vast pool of crustal rock; as that melt sheet cooled, heavy metal sulfides settled to its base and formed the nickel-copper ore bodies that have been mined for more than a century. Later mountain building squeezed the round crater into today's oval basin, and the city of Greater Sudbury sits on its southern rim. Apollo astronauts trained here in 1971 because its shocked rocks resemble lunar terrain.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 20,
   "angleDeg": 45,
   "heading": 270
  },
  "realM": 12500,
  "ref": {
   "km": 130,
   "label": "Original Sudbury crater, about 130 km (estimate)"
  }
 },
 {
  "id": "popigai",
  "photos": [{"src": "/assets/history/asteroid/popigai-1.webp", "caption": "The Popigai crater from a declassified 1967 spy satellite", "credit": "USGS EarthExplorer / Public Domain"}, {"src": "/assets/history/asteroid/popigai-2.webp", "caption": "The Popigai crater in Siberia seen by Landsat", "credit": "NASA / Public Domain"}, {"src": "/assets/history/asteroid/popigai-3.webp", "caption": "Impact diamonds found at Popigai under the microscope", "credit": "Hiroaki Ohfuji et al., 2015 (CC BY 4.0)"}],
  "name": "Popigai Impact",
  "sub": "Siberia, Russia · about 35.7 million years ago",
  "date": "About 35.7 million years ago (radiometric age 35.7 ± 0.2 million years), late Eocene",
  "location": "Popigai, northern Krasnoyarsk Krai, Siberia, Russia (center about 71.65° N, 111.18° E)",
  "site": [
   71.65,
   111.183
  ],
  "impactor": "Several kilometers across (often estimated at 5–8 km)",
  "composition": "Ordinary chondrite (stony) asteroid",
  "speedAngle": "Not known; typical asteroid speeds are near 20 km/s",
  "kind": "Ground impact",
  "energy": "Roughly 10²²–10²³ joules (estimate for a 5–8 km stony body)",
  "crater": "About 90–100 km across; tied for fourth largest verified on Earth",
  "effects": "Shock pressure turned graphite in the target rock into impact diamonds within about 13.6 km of the center, including the rare hexagonal form lonsdaleite. Soviet surveys reported enormous reserves of these small, industrial-grade diamonds, which remain unmined.",
  "summary": "Popigai lies in remote tundra in northern Siberia and is famous for its impact diamonds. In a fraction of a second the shock wave converted graphite in the bedrock into tiny diamonds, most about 1 mm across, scattered through the melt rocks and breccias. The area was closed for decades because of the diamonds and was studied in detail only after 1997. Popigai struck within a few hundred thousand years of the Chesapeake Bay impact, and both left layers of debris in late Eocene rocks.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 20,
   "angleDeg": 45,
   "heading": 270
  },
  "realM": 6500,
  "ref": {
   "km": 100,
   "label": "Popigai crater, about 100 km"
  }
 },
 {
  "id": "chesapeake",
  "photos": [{"src": "/assets/history/asteroid/chesapeake-1.webp", "caption": "Cross section of the buried Chesapeake Bay crater and its core holes", "credit": "USGS / Public Domain"}, {"src": "/assets/history/asteroid/chesapeake-2.webp", "caption": "Shocked quartz grain from the USGS-NASA Langley core", "credit": "Glen A. Izett, USGS / Public Domain"}, {"src": "/assets/history/asteroid/chesapeake-3.webp", "caption": "Outline of the buried crater under the bay", "credit": "Danfolkes, Wikimedia Commons (CC0)"}],
  "name": "Chesapeake Bay Impact",
  "sub": "Virginia, United States · about 35.5 million years ago",
  "date": "About 35.5 million years ago (35.5 ± 0.3 million years), late Eocene",
  "location": "Mouth of the Chesapeake Bay near Cape Charles, Virginia, United States (center about 37.28° N, 76.02° W)",
  "site": [
   37.283,
   -76.017
  ],
  "impactor": "About 3 km across",
  "composition": "Stony asteroid (chondrite)",
  "speedAngle": "About 17.8 km/s; angle not known",
  "kind": "Ground impact into a shallow continental shelf sea",
  "energy": "Roughly 10²¹–10²² joules (estimate for a 3 km body at about 18 km/s)",
  "crater": "About 85 km across and 1.3 km deep, now buried under hundreds of meters of younger sediment",
  "effects": "Source of the North American tektite strewn field (bediasites and georgiaites). The impact disrupted the region's aquifers, leaving a deep salty brine below the fresh groundwater, and the crater fill still affects land subsidence and the shape of the lower bay.",
  "summary": "The Chesapeake Bay crater is one of the best-preserved marine impact craters known, and it is completely hidden. A rock about 3 km across struck the continental shelf off what is now Virginia, vaporized and punched into the granite basement, and a wall of water and debris swept the coast. Sediment soon buried the crater. A 1983 drill core with an ejecta layer led geologists to it, and it was recognized as an impact crater in the early 1990s. Its buried rim helped guide where rivers later cut the bay.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 18,
   "angleDeg": 45,
   "heading": 270
  },
  "realM": 3000,
  "ref": {
   "km": 85,
   "label": "Chesapeake Bay crater, about 85 km (buried)"
  }
 },
 {
  "id": "ries",
  "photos": [{"src": "/assets/history/asteroid/ries-1.webp", "caption": "The Nördlinger Ries crater floor seen from its rim", "credit": "Bernd Haynold, Wikimedia Commons (CC BY 2.5)"}, {"src": "/assets/history/asteroid/ries-2.webp", "caption": "Nördlingen, the walled town built inside the crater", "credit": "Kucharek, Wikimedia Commons (CC BY-SA 3.0)"}, {"src": "/assets/history/asteroid/ries-3.webp", "caption": "The Ries and Steinheim craters from satellite imagery", "credit": "NASA Landsat / Public Domain"}],
  "name": "Nördlinger Ries Impact",
  "sub": "Bavaria, Germany · about 14.8 million years ago",
  "date": "About 14.8 million years ago (radiometric age 14.81 million years), Miocene",
  "location": "Nördlingen, Bavaria, Germany (center about 48.88° N, 10.57° E)",
  "site": [
   48.883,
   10.567
  ],
  "impactor": "About 1–1.5 km across",
  "composition": "Stony asteroid (exact type debated)",
  "speedAngle": "About 20 km/s, about 30° from the horizon, arriving from the west-southwest",
  "kind": "Ground impact",
  "energy": "Roughly 10²¹ joules, on the order of a few hundred thousand megatons (estimate)",
  "crater": "About 24 km across",
  "effects": "Melt thrown 200–450 km east-northeast formed the green moldavite tektites of the Czech Republic. The suevite impact rock was used to build Nördlingen, including St. George's Church, and is laced with tiny impact diamonds. A lake filled the crater for about two million years.",
  "summary": "The Ries is one of the best-studied impact craters on Earth. A stony asteroid about 1.5 km across came in low from the west-southwest and excavated a basin 24 km wide in a few minutes. The medieval walled town of Nördlingen now sits inside the crater, built largely from suevite, the shocked impact rock. The smaller Steinheim crater, 42 km away, was long thought to be a twin impact, though recent dating has questioned that. Apollo 14 and 17 astronauts trained in the Ries in 1970.",
  "sim": {
   "diameterM": 1000,
   "density": 3000,
   "speedKms": 20,
   "angleDeg": 30,
   "heading": 248
  },
  "realM": 1500,
  "ref": {
   "km": 24,
   "label": "Ries crater, about 24 km"
  }
 },
 {
  "id": "barringer",
  "photos": [{"src": "/assets/history/asteroid/barringer-1.webp", "caption": "Meteor Crater, Arizona from the air", "credit": "D. Roddy, USGS / Public Domain"}, {"src": "/assets/history/asteroid/barringer-2.webp", "caption": "Meteor Crater from above", "credit": "USGS National Map, NASA Earth Observatory / Public Domain"}, {"src": "/assets/history/asteroid/barringer-3.webp", "caption": "The largest iron fragment found at Meteor Crater", "credit": "Mario Roberto Durán Ortiz, Wikimedia Commons (CC BY-SA 3.0)"}],
  "name": "Barringer / Meteor Crater",
  "sub": "Winslow, Arizona, United States · about 50,000 years ago",
  "date": "About 50,000 years ago (Pleistocene)",
  "location": "Near Winslow, Coconino County, Arizona, United States (35.03° N, 111.02° W)",
  "site": [
   35.028,
   -111.023
  ],
  "impactor": "About 50 m across, several hundred thousand tonnes",
  "composition": "Iron-nickel meteorite (the Canyon Diablo iron)",
  "speedAngle": "About 12.8 km/s at the ground (slowed and partly broken up by the air); angle not well known",
  "kind": "Ground impact",
  "energy": "About 10 megatons of TNT (estimates range from a few to 10 megatons)",
  "crater": "About 1.19 km across and 170 m deep, with a rim 45 m above the plain",
  "effects": "Blast and hot winds would have flattened the local landscape for several kilometers. Tonnes of Canyon Diablo iron fragments were scattered around the crater.",
  "summary": "Meteor Crater is the best-preserved young impact crater on Earth and the first proven to be caused by an impact. Mining engineer Daniel Barringer argued from 1903 that an iron meteorite made it, and in 1960 Eugene Shoemaker found the shock minerals coesite and stishovite there, settling the question. The iron-nickel body was only about 50 m across, yet it dug a bowl more than a kilometer wide in seconds. The dry Arizona climate has kept the crater sharp for about 50,000 years.",
  "sim": {
   "diameterM": 50,
   "density": 7800,
   "speedKms": 13,
   "angleDeg": 45,
   "heading": 270
  },
  "realM": 50,
  "ref": {
   "km": 1.19,
   "label": "Meteor Crater, about 1.2 km"
  }
 },
 {
  "id": "tunguska",
  "photos": [{"src": "/assets/history/asteroid/tunguska-1.webp", "caption": "Trees flattened by the blast, photographed by the Kulik expedition", "credit": "Leonid Kulik expedition, 1929 / Public Domain"}, {"src": "/assets/history/asteroid/tunguska-2.webp", "caption": "Knocked-down forest near the Tunguska swamps, 1930", "credit": "Vokrug Sveta, 1931 / Public Domain"}, {"src": "/assets/history/asteroid/tunguska-3.webp", "caption": "Leonid Kulik, who led the first expeditions to the site", "credit": "Yevgeny Krinov / Public Domain"}],
  "name": "1908 Tunguska Event",
  "sub": "Siberia, Russia · June 30, 1908 · airburst",
  "date": "June 30, 1908, about 7:14 a.m. local time",
  "location": "Podkamennaya Tunguska River, Krasnoyarsk Krai, Siberia, Russia (epicenter about 60.90° N, 101.91° E)",
  "site": [
   60.903,
   101.91
  ],
  "impactor": "About 50–60 m across (estimates vary)",
  "composition": "Most likely a stony asteroid",
  "speedAngle": "High speed from the east-southeast on a shallow path (speed and angle estimates vary)",
  "kind": "Airburst about 5–10 km above the ground; no crater",
  "energy": "About 10–15 megatons of TNT (some estimates as low as 3–5 megatons)",
  "crater": "No crater. About 2,150 km² of forest flattened in a butterfly-shaped pattern, roughly 80 million trees",
  "effects": "Trees were knocked flat outward from ground zero, while trees directly below were left standing but stripped. Windows broke and people were knocked down at a trading post about 65 km away; reindeer herds were killed. Bright night skies were seen across Europe and Asia for days.",
  "summary": "Tunguska is the largest impact event in recorded history. A stony asteroid crossing Siberia from the southeast exploded several kilometers above the taiga near the Podkamennaya Tunguska River. The blast flattened forest over an area larger than a big city and was recorded on barometers as far away as Britain. Because the region was so remote, the first scientific expedition, led by Leonid Kulik, arrived only in 1927 and found no crater, just a vast field of fallen trees radiating outward. Evenki accounts suggest at most a few deaths.",
  "sim": {
   "diameterM": 60,
   "density": 3000,
   "speedKms": 15,
   "angleDeg": 35,
   "heading": 115
  },
  "realM": 55,
  "ref": {
   "km": 52,
   "label": "Flattened forest, about 2,150 km²"
  }
 },
 {
  "id": "sikhotealin",
  "photos": [{"src": "/assets/history/asteroid/sikhotealin-1.webp", "caption": "1957 Soviet stamp of P. I. Medvedev's painting of the fireball", "credit": "USSR Post, 1957 / Public Domain"}, {"src": "/assets/history/asteroid/sikhotealin-2.webp", "caption": "An oriented Sikhote-Alin iron meteorite", "credit": "Jon Taylor (CC BY-SA 2.0)"}, {"src": "/assets/history/asteroid/sikhotealin-3.webp", "caption": "Shrapnel piece of the Sikhote-Alin iron", "credit": "James St. John (CC BY 2.0)"}],
  "name": "1947 Sikhote-Alin Meteorite Fall",
  "sub": "Primorsky Krai, Russia · Feb 12, 1947 · iron fall",
  "date": "February 12, 1947, about 10:30 a.m. local time",
  "location": "Sikhote-Alin Mountains, Primorsky Krai, Russia (strewn field about 46.16° N, 134.65° E)",
  "site": [
   46.16,
   134.653
  ],
  "impactor": "About 90–100 tonnes before entry, roughly 3 m across",
  "composition": "Iron meteorite (group IIAB coarse octahedrite)",
  "speedAngle": "About 14 km/s, about 41° from the horizon, arriving from the north",
  "kind": "Broke apart in the air about 5.6 km up; the pieces fell together as an iron shower that cratered the ground",
  "energy": "About 2 kilotons of TNT of motion energy (estimate from about 90 tonnes at 14 km/s)",
  "crater": "Strewn field about 1.3 km², with more than 100 craters and pits; the largest about 26 m across and 6 m deep",
  "effects": "A fireball brighter than the Sun and a smoke trail seen for hundreds of kilometers. More than 23 tonnes of iron fragments were recovered, some buried 6 m deep in the forest. No one was hurt.",
  "summary": "Sikhote-Alin is the largest iron meteorite fall ever observed. On a winter morning a fireball came out of the north, broke apart a few kilometers above the mountains and showered a small patch of forest with iron, snapping trees and blasting out craters. Soviet scientists reached the site within days and mapped the strewn field in detail. Its pieces, either thumb-printed individuals or torn shrapnel, are among the most familiar meteorites in museums. The Soviet Union marked the fall with a postage stamp in 1957.",
  "sim": {
   "diameterM": 10,
   "density": 7800,
   "speedKms": 14,
   "angleDeg": 41,
   "heading": 5
  },
  "realM": 3,
  "ref": {
   "km": 1.29,
   "label": "Strewn field, about 1.3 km²"
  }
 },
 {
  "id": "chelyabinsk",
  "photos": [{"src": "/assets/history/asteroid/chelyabinsk-1.webp", "caption": "The bolide's trail over Chelyabinsk, February 15, 2013", "credit": "Nikita Plekhanov, Wikimedia Commons (CC BY-SA 3.0)"}, {"src": "/assets/history/asteroid/chelyabinsk-2.webp", "caption": "Zinc factory roof collapsed by the shock wave", "credit": "Pospel A, Wikimedia Commons (CC BY-SA 3.0)"}, {"src": "/assets/history/asteroid/chelyabinsk-3.webp", "caption": "A meteorite piece found on the ice of Lake Chebarkul", "credit": "Denis Panteleev (CC BY-SA 3.0)"}],
  "name": "2013 Chelyabinsk Bolide",
  "sub": "Chelyabinsk Oblast, Russia · Feb 15, 2013 · airburst",
  "date": "February 15, 2013, 9:20 a.m. local time",
  "location": "Over Chelyabinsk Oblast, Russia, about 40 km south of the city (peak brightness near 54.8° N, 61.1° E)",
  "site": [
   54.8,
   61.1
  ],
  "impactor": "About 18–20 m across, roughly 10,000–13,000 tonnes",
  "composition": "Stony asteroid (LL ordinary chondrite)",
  "speedAngle": "About 19.2 km/s, about 18° from the horizon, arriving from the east-southeast",
  "kind": "Airburst; brightest at about 30 km altitude",
  "energy": "About 400–500 kilotons of TNT",
  "crater": "No blast crater. The main surviving piece, about 650 kg, punched a 7 m hole in the ice of Lake Chebarkul",
  "effects": "The shock wave arrived about 1.5–2.5 minutes after the flash. About 1,491 people were hurt, mostly by flying glass, and about 7,200 buildings in six cities were damaged. No deaths.",
  "summary": "Chelyabinsk is the best-recorded asteroid impact in history. A house-sized stony asteroid entered at a shallow angle on a clear winter morning and flared brighter than the Sun, filmed by hundreds of dashboard and security cameras. It broke apart about 30 km up, releasing roughly 30 times the energy of the Hiroshima bomb. Many people walked to windows to look at the flash and were cut when the delayed shock wave arrived. The main fragment was raised from Lake Chebarkul in October 2013.",
  "sim": {
   "diameterM": 19,
   "density": 3000,
   "speedKms": 19,
   "angleDeg": 18,
   "heading": 104
  },
  "realM": 19,
  "mark": {
   "ll": [
    54.958,
    60.322
   ],
   "label": "Main fragment, Lake Chebarkul"
  },
  "ref": null
 }
];
})(typeof window !== "undefined" ? window : globalThis);
