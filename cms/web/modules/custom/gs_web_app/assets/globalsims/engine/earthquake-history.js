/* Global Status · Historical and potential future earthquakes for the Earthquake Simulator.
 * Figures from the USGS, NOAA NCEI, the Earthquake Research Committee and Cabinet Office of Japan,
 * FEMA, CSSC and published studies. Pre-instrument magnitudes and old death tolls are estimates.
 * site is the epicenter [lat, lon]. sim is the closest simulator setting (Mw 4.5-9.5, depth 5-300 km,
 * fault megathrust | strike | normal | intraplate, strike = fault azimuth in degrees,
 * ruptureFrac = share of the rupture behind the epicenter). group is historical or future. */
(function (root) {
  "use strict";
  root.GsaEarthquakeHistory = [
 {
  "id": "shaanxi",
  "group": "historical",
  "name": "Shaanxi Earthquake",
  "sub": "Shaanxi Province, China · Jan 23, 1556 · about M8.0",
  "date": "January 23, 1556 (Jiajing reign, Ming dynasty), early morning",
  "location": "Wei River valley near Huaxian, Shaanxi Province, China (about 34.5° N, 109.7° E)",
  "site": [
   34.5,
   109.7
  ],
  "magnitude": "About M8.0 (estimated from damage; no instruments existed)",
  "toll": "About 820,000–830,000 deaths, the deadliest earthquake on record",
  "depth": "Shallow crustal earthquake (estimated about 10–20 km)",
  "fault": "Normal faulting along the Weihe graben (Huashan piedmont fault)",
  "geology": "The Wei River valley is a sinking rift basin filled with thick, soft loess. Loess amplifies shaking and fails easily, and millions of people lived in yaodong, artificial caves dug into loess cliffs.",
  "damage": "Damage spread across a region about 520 miles (840 km) wide and 97 or more counties in Shaanxi, Shanxi, Henan, Gansu and other provinces. In the worst-hit counties more than half the people died. Many died when loess caves collapsed at night; landslides, ground fissures and sand boils followed.",
  "aftermath": "Aftershocks went on for months, and famine and disease added to the toll. The scholar Qin Keda survived and wrote one of the first pieces of earthquake safety advice: at the first tremor, do not run outside, crouch and wait. The Portuguese friar Gaspar da Cruz described the disaster in 1569, the first European account.",
  "summary": "Before dawn on January 23, 1556, the ground under the Wei River valley tore open. The Ming annals say the earth split, water gushed out, and whole towns vanished. The shaking itself was not the largest ever, but it struck one of the most crowded parts of China, where families lived in caves carved into soft loess hills. When the cliffs crumbled, entire villages were buried in seconds. Official records put the dead at about 830,000. Xi'an's Small Wild Goose Pagoda lost its top stories. The disaster shaped Chinese building and safety thinking for centuries and remains the deadliest earthquake known.",
  "sim": {
   "mw": 8,
   "depthKm": 15,
   "fault": "normal",
   "strike": 75,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": null,
  "photos": [
   {
    "src": "/assets/history/earthquake/shaanxi-1.webp",
    "caption": "Map of the provinces hit by the 1556 Shaanxi earthquake",
    "credit": "Wikimedia Commons / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/shaanxi-2.webp",
    "caption": "Gaspar da Cruz's 1569 Tractado, the first European account of the quake",
    "credit": "Gaspar da Cruz, 1569 / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/shaanxi-3.webp",
    "caption": "Xi'an's Small Wild Goose Pagoda, which lost its top stories in 1556",
    "credit": "H2v5o68z, Wikimedia Commons (CC0)"
   }
  ]
 },
 {
  "id": "tangshan",
  "group": "historical",
  "name": "Tangshan Earthquake",
  "sub": "Tangshan, Hebei, China · Jul 28, 1976 · M7.5–7.8",
  "date": "July 28, 1976, 3:42 a.m. local time",
  "location": "Directly beneath the industrial city of Tangshan, Hebei, China (about 39.6° N, 118.2° E)",
  "site": [
   39.63,
   118.18
  ],
  "magnitude": "M7.5 (USGS) to M7.8 (Chinese surface-wave estimate), with an M7.1 aftershock that evening",
  "toll": "242,769 official deaths; some estimates run as high as 650,000–700,000",
  "depth": "About 12–16 km",
  "fault": "Right-lateral strike-slip on the Tangshan fault, trending north-northeast",
  "geology": "Tangshan sits on the North China Plain, inside the old North China craton, where buried faults under thick sediment had shown little warning.",
  "damage": "The quake struck while the city slept. About 85% of buildings in Tangshan collapsed or were badly damaged, most of them unreinforced brick. Roads, bridges, railways and the coal mines were wrecked, and shaking was felt in Beijing 150 km away.",
  "aftermath": "More than 10,000 miners were trapped underground, and most were brought out. The Chinese government declined foreign aid. Tangshan was rebuilt on the same site, and the disaster pushed China to adopt modern seismic building codes.",
  "summary": "At 3:42 in the morning, a fault running right under Tangshan ruptured for about 70 km. In roughly 15 seconds a city of a million people was flattened. There were no foreshocks clear enough to warn anyone, and nearly everyone was asleep in brittle brick housing. Survivors dug neighbors out by hand while a strong aftershock that evening brought down more buildings. The official toll of 242,769 made it the deadliest earthquake of the 20th century, and many researchers think the real number was far higher.",
  "sim": {
   "mw": 7.6,
   "depthKm": 14,
   "fault": "strike",
   "strike": 30,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 70,
  "photos": [
   {
    "src": "/assets/history/earthquake/tangshan-1.webp",
    "caption": "Collapsed buildings in Tangshan after the 1976 earthquake",
    "credit": "NOAA / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/tangshan-2.webp",
    "caption": "USGS ShakeMap of the 1976 Tangshan earthquake",
    "credit": "U.S. Geological Survey (CC0)"
   },
   {
    "src": "/assets/history/earthquake/tangshan-3.webp",
    "caption": "Preserved ruins at the Tangshan Earthquake Ruins Memorial Park",
    "credit": "董辰兴, Wikimedia Commons (CC BY-SA 4.0)"
   }
  ]
 },
 {
  "id": "haiyuan",
  "group": "historical",
  "name": "Haiyuan Earthquake",
  "sub": "Ningxia–Gansu, China · Dec 16, 1920 · M7.8–8.3",
  "date": "December 16, 1920, about 8:06 p.m. local time",
  "location": "Haiyuan County, Ningxia (then part of Gansu), China (about 36.6° N, 105.3° E)",
  "site": [
   36.6,
   105.3
  ],
  "magnitude": "M7.8–8.3 (modern estimates near M7.9)",
  "toll": "About 200,000–273,000 deaths",
  "depth": "About 15–20 km",
  "fault": "Left-lateral strike-slip on the Haiyuan fault, trending west-northwest",
  "geology": "The Haiyuan fault is a major boundary at the northeast edge of the Tibetan Plateau, which is being squeezed by India's collision with Asia.",
  "damage": "The surface ruptured for about 230 km, with up to 10 m of sideways offset. Hundreds of massive landslides in loess buried whole villages; one region was nicknamed the Valley of the Dead. Ground fractures, dammed rivers and collapsed cave homes spread destruction over many counties.",
  "aftermath": "Bitter winter cold killed many survivors who had lost their homes. Relief was slow in a remote, war-torn country. The quake was felt as far as Shanghai and Beijing and later became a key case study for large strike-slip faults.",
  "summary": "On a winter evening in 1920, the Haiyuan fault ripped open for more than 200 km. Shaking lasted for minutes across the loess hills of Ningxia and Gansu, where much of the ground simply flowed away. Landslides moved kilometers, burying villages and damming streams into new lakes. With homes gone and temperatures far below freezing, many survivors died of exposure in the days that followed. Estimates of the dead run from 200,000 to 273,000.",
  "sim": {
   "mw": 7.9,
   "depthKm": 17,
   "fault": "strike",
   "strike": 290,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 237,
  "photos": [
   {
    "src": "/assets/history/earthquake/haiyuan-1.webp",
    "caption": "Location of the 1920 Haiyuan earthquake",
    "credit": "Wikimedia Commons / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/haiyuan-2.webp",
    "caption": "USGS ShakeMap intensity estimate for the 1920 Haiyuan earthquake",
    "credit": "USGS ShakeMap / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/haiyuan-3.webp",
    "caption": "Faults of the Tibetan Plateau, including the Haiyuan fault",
    "credit": "Mikenorton, Wikimedia Commons / Public Domain"
   }
  ]
 },
 {
  "id": "antioch",
  "group": "historical",
  "name": "Antioch Earthquake",
  "sub": "Antioch (Antakya), Türkiye · May 526 AD · about M7.0",
  "date": "Late May 526 AD (around May 20–29), during the reign of Byzantine Emperor Justin I",
  "location": "Antioch on the Orontes, today Antakya, Hatay, Türkiye (about 36.2° N, 36.16° E)",
  "site": [
   36.2,
   36.16
  ],
  "magnitude": "About M7.0 (estimated from historical accounts)",
  "toll": "About 250,000 deaths",
  "depth": "Shallow crustal earthquake (estimated about 10 km)",
  "fault": "Strike-slip faulting near the junction of the Dead Sea Transform and East Anatolian faults",
  "geology": "Antioch lies where three plates meet: the Arabian, African and Anatolian. The same fault system produced the 2023 Kahramanmaraş earthquakes that again devastated Antakya.",
  "damage": "The quake struck during the feast of the Ascension, when the city was crowded with visitors. Most buildings fell, and fires that broke out afterward burned much of what was left, including the Great Church built by Constantine.",
  "aftermath": "The chronicler John Malalas described fire falling like rain. Patriarch Euphrasius died in the ruins. Emperor Justin I paid for rebuilding, but another quake in 528 struck again, and the city was renamed Theoupolis, City of God.",
  "summary": "Antioch was one of the great cities of the Roman East. In late May 526, with crowds gathered for a church feast, an earthquake brought down homes, churches and public buildings. Fires started by lamps and hearths spread through the rubble for days. Ancient writers put the dead at about 250,000, a toll inflated by the holiday visitors. The city never fully regained its old size, and a second quake two years later added to the ruin.",
  "sim": {
   "mw": 7,
   "depthKm": 10,
   "fault": "strike",
   "strike": 20,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": null,
  "photos": [
   {
    "src": "/assets/history/earthquake/antioch-1.webp",
    "caption": "A gate of Antioch, engraved after Louis-François Cassas in the 1780s",
    "credit": "Louis-François Cassas / Claude Niquet / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/antioch-2.webp",
    "caption": "The Ktisis floor mosaic from Antioch, 5th century",
    "credit": "Sarah E. Bond (CC BY-SA 2.0)"
   },
   {
    "src": "/assets/history/earthquake/antioch-3.webp",
    "caption": "Plan of ancient Antioch on the Orontes",
    "credit": "Wikimedia Commons / Public Domain"
   }
  ]
 },
 {
  "id": "sumatra2004",
  "group": "historical",
  "name": "Indian Ocean Earthquake & Tsunami",
  "sub": "Off Sumatra, Indonesia · Dec 26, 2004 · M9.1–9.3",
  "date": "December 26, 2004, 7:58 a.m. local time",
  "location": "Off the west coast of northern Sumatra, Indonesia (about 3.3° N, 95.9° E)",
  "site": [
   3.32,
   95.85
  ],
  "magnitude": "M9.1–9.3, the third largest ever recorded",
  "toll": "About 227,000–230,000 deaths in 14 countries",
  "depth": "About 30 km",
  "fault": "Megathrust on the Sunda subduction zone, where the India plate slides under the Burma microplate",
  "geology": "The rupture ran about 1,300 km north from Sumatra to the Andaman Islands over about 8–10 minutes, lifting the sea floor by several meters.",
  "damage": "Tsunami waves up to 30 m high struck Aceh within 20 minutes, and hours later reached Thailand, Sri Lanka, India, the Maldives and East Africa. Banda Aceh lost a large part of its people. About 1.7 million people were displaced.",
  "aftermath": "A huge international relief effort followed. There was no tsunami warning system in the Indian Ocean in 2004; one was built by 2006. The quake also shifted Earth's rotation slightly and set off a long aftershock sequence, including an M8.6 in 2005.",
  "summary": "On the morning after Christmas in 2004, a 1,300 km stretch of the plate boundary off Sumatra slipped in the longest-lasting earthquake ever recorded. The sea floor jumped upward and pushed the whole ocean above it. Within minutes, walls of water hit the coast of Aceh; over the next hours the waves crossed the Indian Ocean to Thailand, Sri Lanka, India and Somalia. With no warning system, many people walked onto the exposed sea floor as the water drew back. About 230,000 people died, the deadliest tsunami in history.",
  "sim": {
   "mw": 9.1,
   "depthKm": 30,
   "fault": "megathrust",
   "strike": 329,
   "tsunami": true,
   "ruptureFrac": 0.05
  },
  "realRuptureKm": 1300,
  "photos": [
   {
    "src": "/assets/history/earthquake/sumatra2004-1.webp",
    "caption": "A village on the Sumatra coast destroyed by the tsunami",
    "credit": "U.S. Navy / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sumatra2004-2.webp",
    "caption": "A mosque left standing amid the wreckage in Banda Aceh",
    "credit": "USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sumatra2004-3.webp",
    "caption": "Banda Aceh from the air three weeks after the tsunami",
    "credit": "U.S. Navy / Public Domain"
   }
  ]
 },
 {
  "id": "sf1906",
  "group": "historical",
  "name": "1906 San Francisco Earthquake",
  "sub": "San Francisco, CA, USA · Apr 18, 1906 · about M7.9",
  "date": "April 18, 1906, 5:12 a.m. local time",
  "location": "Offshore near the Golden Gate, San Francisco, California (about 37.75° N, 122.55° W)",
  "site": [
   37.75,
   -122.55
  ],
  "magnitude": "About M7.9",
  "toll": "3,000 or more deaths (early official counts of a few hundred were far too low)",
  "depth": "About 8 km",
  "fault": "Right-lateral strike-slip on the San Andreas Fault",
  "geology": "The San Andreas Fault marks the boundary where the Pacific plate slides northwest past the North American plate. In 1906 it ruptured for about 477 km, with up to 6 m of offset.",
  "damage": "Shaking lasted about a minute. Broken gas lines sparked fires, and broken water mains left firefighters with little water. The fires burned for three days and destroyed about 28,000 buildings across roughly 500 city blocks. More than half the city's 400,000 people were left homeless.",
  "aftermath": "Refugee camps and earthquake shacks housed tens of thousands. The study of the quake by Harry Fielding Reid gave rise to elastic rebound theory, still the basis of how scientists understand earthquakes. The city rebuilt in time for the 1915 Panama-Pacific Exposition.",
  "summary": "Just after 5 a.m., the San Andreas Fault broke from the coast south of San Francisco to Cape Mendocino. Brick buildings collapsed and wooden homes twisted off their foundations. Within hours, dozens of fires joined into a firestorm, and with the water mains broken there was little to fight it. Soldiers used dynamite to make firebreaks. By the time the fires died, most of the city was gone. The 1906 quake reshaped San Francisco and the science of earthquakes.",
  "sim": {
   "mw": 7.9,
   "depthKm": 8,
   "fault": "strike",
   "strike": 325,
   "tsunami": false,
   "ruptureFrac": 0.4
  },
  "realRuptureKm": 477,
  "photos": [
   {
    "src": "/assets/history/earthquake/sf1906-1.webp",
    "caption": "Fire coming down Sacramento Street, April 18, 1906",
    "credit": "Arnold Genthe / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sf1906-2.webp",
    "caption": "Ruins near Post Street and Grant Avenue",
    "credit": "H. D. Chadwick / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sf1906-3.webp",
    "caption": "San Francisco in ruins, photographed from a kite",
    "credit": "George R. Lawrence, 1906 / Public Domain"
   }
  ]
 },
 {
  "id": "alaska1964",
  "group": "historical",
  "name": "1964 Great Alaska Earthquake",
  "sub": "Prince William Sound, AK, USA · Mar 27, 1964 · M9.2",
  "date": "March 27, 1964 (Good Friday), 5:36 p.m. local time",
  "location": "Prince William Sound, Alaska (about 61.0° N, 147.7° W)",
  "site": [
   61.02,
   -147.65
  ],
  "magnitude": "M9.2, the largest earthquake in U.S. history and second largest ever recorded",
  "toll": "About 130 deaths (about 115 in Alaska, most from tsunamis, and 16 in Oregon and California)",
  "depth": "About 25 km",
  "fault": "Megathrust on the Alaska–Aleutian subduction zone, where the Pacific plate dives under North America",
  "geology": "About 800 km of the plate boundary ruptured, from Prince William Sound to past Kodiak. Parts of the coast rose up to 11 m and other parts dropped more than 2 m.",
  "damage": "Shaking lasted 4 minutes or more. Landslides tore through Anchorage's Turnagain Heights and Fourth Avenue. Underwater landslides and tsunamis wiped out Valdez and Chenega, hit Seward, Whittier and Kodiak, and reached Crescent City, California.",
  "aftermath": "The quake proved that great earthquakes happen on subduction zones and helped confirm plate tectonics. It led to the West Coast and Alaska Tsunami Warning Center and stronger U.S. earthquake research.",
  "summary": "On Good Friday evening, the ground across south-central Alaska shook for more than four minutes. In Anchorage, whole neighborhoods slid toward the sea as clay layers gave way. In the fjords, underwater landslides sent waves into harbors within minutes, and the main tsunami then crossed the Pacific. Most of the roughly 130 deaths were from water, not shaking. Geologists who mapped the raised and sunken shorelines afterward showed for the first time how a megathrust works.",
  "sim": {
   "mw": 9.2,
   "depthKm": 25,
   "fault": "megathrust",
   "strike": 230,
   "tsunami": true,
   "ruptureFrac": 0.15
  },
  "realRuptureKm": 800,
  "photos": [
   {
    "src": "/assets/history/earthquake/alaska1964-1.webp",
    "caption": "Fourth Avenue in Anchorage dropped by the 1964 quake",
    "credit": "U.S. Army Corps of Engineers / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/alaska1964-2.webp",
    "caption": "Homes wrecked by the Turnagain Heights landslide",
    "credit": "USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/alaska1964-3.webp",
    "caption": "The damaged J.C. Penney building in Anchorage",
    "credit": "USGS / Public Domain"
   }
  ]
 },
 {
  "id": "newmadrid1811",
  "group": "historical",
  "name": "1811–1812 New Madrid Earthquakes",
  "sub": "New Madrid Seismic Zone, MO, USA · Dec 1811–Feb 1812 · M7.5–8.0",
  "date": "December 16, 1811; January 23, 1812; February 7, 1812 (three main shocks)",
  "location": "New Madrid Seismic Zone, Missouri Bootheel, northeast Arkansas and west Tennessee (about 36.3° N, 89.6° W)",
  "site": [
   36.3,
   -89.6
  ],
  "magnitude": "Three main shocks of about M7.0–8.0 (modern estimates M7.2–7.5 each; older estimates near M8)",
  "toll": "Unknown, likely tens to hundreds; the region was thinly settled",
  "depth": "Shallow crustal (about 5–15 km)",
  "fault": "Intraplate faults of the buried Reelfoot Rift, including the Reelfoot thrust",
  "geology": "Far from any plate boundary, the New Madrid Seismic Zone sits on an ancient failed rift under the Mississippi River valley. Soft, wet river sediments shake strongly and liquefy.",
  "damage": "Sand blows, fissures and landslides covered thousands of square kilometers. The February shock raised the Reelfoot fault, briefly making the Mississippi run backward and forming waterfalls; Reelfoot Lake in Tennessee formed. New Madrid town was destroyed. Shaking rang church bells in Boston.",
  "aftermath": "Settlers fled; Congress passed the first U.S. disaster relief act in 1815. Thousands of smaller quakes followed for years, and the zone is still active.",
  "summary": "Over the winter of 1811–1812, three great earthquakes and thousands of aftershocks struck the frontier along the Mississippi. The river boiled with sand, banks collapsed, and boatmen watched the current run upstream as the ground lifted across the channel. Forests were tilted and drowned, and new lakes formed. Because few people lived nearby, the death toll was small, but the shaking was felt over about 2.5 million square kilometers, far wider than western quakes of similar size.",
  "sim": {
   "mw": 7.7,
   "depthKm": 10,
   "fault": "intraplate",
   "strike": 40,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 140,
  "photos": [
   {
    "src": "/assets/history/earthquake/newmadrid1811-1.webp",
    "caption": "A woodcut of the New Madrid earthquake, published 1851",
    "credit": "Henry Howe, 1851 / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/newmadrid1811-2.webp",
    "caption": "An earthquake crack still visible in the New Madrid region",
    "credit": "M. L. Fuller, USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/newmadrid1811-3.webp",
    "caption": "Trees tilted by the New Madrid earthquakes",
    "credit": "M. L. Fuller, USGS / Public Domain"
   }
  ]
 },
 {
  "id": "cascadia1700",
  "group": "historical",
  "name": "1700 Cascadia Earthquake",
  "sub": "Cascadia Subduction Zone, Pacific Northwest · Jan 26, 1700 · M8.7–9.2",
  "date": "January 26, 1700, about 9 p.m. local time",
  "location": "Cascadia Subduction Zone, off Vancouver Island to northern California (about 45.5° N, 125.0° W)",
  "site": [
   45.5,
   -125
  ],
  "magnitude": "M8.7–9.2",
  "toll": "Unknown; oral histories of coastal First Nations and Native American peoples tell of villages lost",
  "depth": "About 25 km (shallow megathrust)",
  "fault": "Megathrust where the Juan de Fuca plate dives under North America",
  "geology": "The whole margin, about 1,000 km, ruptured at once. The coast dropped 1–2 m, drowning forests and marshes.",
  "damage": "The coast sank, and a tsunami swept ashore, burying fishing camps in sand. Salt water killed coastal forests, leaving ghost forests of dead cedars that still stand in Washington.",
  "aftermath": "The date was found by matching tree rings of the ghost forests with an orphan tsunami recorded in Japan on January 27–28, 1700, with no felt earthquake there. Oral histories of the Huu-ay-aht, Makah and others recall the shaking and flooding.",
  "summary": "No written record exists in North America, but the land remembers. Buried marsh soils, sand sheets and dead trees along the Pacific Northwest coast show that the ground dropped suddenly and a tsunami rolled in. In Japan, villagers recorded a tsunami that arrived with no earthquake, flooding rice fields and houses. Scientists in the 1990s linked the two and pinned the quake to about 9 p.m. on January 26, 1700. It is the reason the Pacific Northwest now prepares for a full-margin magnitude 9.",
  "sim": {
   "mw": 9,
   "depthKm": 25,
   "fault": "megathrust",
   "strike": 0,
   "tsunami": true,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 1000,
  "photos": [
   {
    "src": "/assets/history/earthquake/cascadia1700-1.webp",
    "caption": "Sand laid down by the 1700 tsunami in an Oregon marsh",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/cascadia1700-2.webp",
    "caption": "The Cascadia subduction zone",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/cascadia1700-3.webp",
    "caption": "Ghost forest stumps at Copalis, killed when the coast dropped",
    "credit": "Kathy Calm (CC BY 2.0)"
   }
  ]
 },
 {
  "id": "lomaprieta",
  "group": "historical",
  "name": "1989 Loma Prieta Earthquake",
  "sub": "SF Bay Area, CA, USA · Oct 17, 1989 · M6.9",
  "date": "October 17, 1989, 5:04 p.m. local time",
  "location": "Loma Prieta peak, Santa Cruz Mountains, California (about 37.04° N, 121.88° W)",
  "site": [
   37.04,
   -121.88
  ],
  "magnitude": "M6.9",
  "toll": "63 deaths and about 3,757 injuries",
  "depth": "About 18 km",
  "fault": "Oblique (strike-slip with some reverse motion) near the San Andreas Fault",
  "geology": "The rupture, about 40 km long, did not break the surface. Soft bay mud and artificial fill shook much harder than rock nearby.",
  "damage": "The upper deck of the Cypress Street Viaduct in Oakland fell onto the lower deck, killing 42 people. A 15 m section of the Bay Bridge collapsed. The Marina District, built on fill, burned and sank as the ground liquefied. Santa Cruz and Watsonville were badly hit.",
  "aftermath": "Game 3 of the World Series between the Giants and Athletics was about to start at Candlestick Park, so millions saw it live on television. Damage cost about $6 billion. Freeways were retrofitted across California, and the Embarcadero Freeway was torn down.",
  "summary": "Minutes before Game 3 of the 1989 World Series, the Santa Cruz Mountains shook for about 15 seconds. Sixty miles away, the shaking was strongest where buildings stood on mud and fill. In Oakland, a double-deck freeway pancaked onto rush-hour traffic. A piece of the Bay Bridge fell. In San Francisco's Marina District, houses tilted and burned. The quake killed 63 people and became a turning point for California's seismic retrofits.",
  "sim": {
   "mw": 6.9,
   "depthKm": 18,
   "fault": "strike",
   "strike": 310,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 40,
  "photos": [
   {
    "src": "/assets/history/earthquake/lomaprieta-1.webp",
    "caption": "The collapsed Cypress Street Viaduct in Oakland",
    "credit": "H. G. Wilshire, USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/lomaprieta-2.webp",
    "caption": "The fallen upper deck section of the Bay Bridge",
    "credit": "C. E. Meyer, USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/lomaprieta-3.webp",
    "caption": "Liquefaction damage in San Francisco's Marina District",
    "credit": "NIST / Public Domain"
   }
  ]
 },
 {
  "id": "northridge",
  "group": "historical",
  "name": "1994 Northridge Earthquake",
  "sub": "Los Angeles, CA, USA · Jan 17, 1994 · M6.7",
  "date": "January 17, 1994, 4:30 a.m. local time",
  "location": "Under the San Fernando Valley near Reseda, Los Angeles (about 34.21° N, 118.54° W)",
  "site": [
   34.21,
   -118.54
  ],
  "magnitude": "M6.7",
  "toll": "57 or more deaths (up to 72 counting indirect deaths) and over 8,700 injuries",
  "depth": "About 18 km",
  "fault": "Blind thrust (reverse dip-slip) fault that does not reach the surface",
  "geology": "The fault was unknown before the quake. Ground accelerations reached about 1.8 g, among the strongest ever recorded in a city.",
  "damage": "Freeways collapsed, including the Santa Monica Freeway and the I-5/SR-14 interchange. The Northridge Meadows apartments collapsed, killing 16. Steel-frame buildings cracked at their welds. Damage reached about $20–40 billion.",
  "aftermath": "One of the costliest disasters in U.S. history. It led to new rules for steel welds, wood-frame soft-story retrofits and a California earthquake insurance authority.",
  "summary": "Before dawn on a holiday morning, a hidden fault beneath the San Fernando Valley thrust upward. The shaking was short but violent, among the strongest ever measured. Freeway bridges fell, apartment buildings with parking on the ground floor crushed the cars below, and gas lines broke and burned. The early hour kept the toll lower, but the cost made Northridge one of the most expensive disasters in U.S. history and changed building codes nationwide.",
  "sim": {
   "mw": 6.7,
   "depthKm": 18,
   "fault": "normal",
   "strike": 122,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 18,
  "photos": [
   {
    "src": "/assets/history/earthquake/northridge-1.webp",
    "caption": "A collapsed freeway interchange after the Northridge quake",
    "credit": "FEMA News Photo / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/northridge-2.webp",
    "caption": "Collapsed sections of the Santa Monica Freeway (I-10)",
    "credit": "Robert A. Eplett, FEMA / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/northridge-3.webp",
    "caption": "A fallen interstate bridge in Los Angeles",
    "credit": "Robert A. Eplett, FEMA / Public Domain"
   }
  ]
 },
 {
  "id": "ratislands",
  "group": "historical",
  "name": "1965 Rat Islands Earthquake",
  "sub": "Aleutian Islands, AK, USA · Feb 4, 1965 · M8.7",
  "date": "February 4, 1965, 7:01 p.m. local time",
  "location": "Rat Islands, western Aleutian Islands, Alaska (about 51.2° N, 178.5° E)",
  "site": [
   51.21,
   178.5
  ],
  "magnitude": "M8.7",
  "toll": "No deaths; little damage in the sparsely settled islands",
  "depth": "About 30 km",
  "fault": "Megathrust on the Aleutian subduction zone",
  "geology": "About 600 km of the Aleutian arc ruptured. The Pacific plate dives under the arc here at about 7 cm per year.",
  "damage": "A tsunami of about 10 m struck Shemya Island, and smaller waves flooded Amchitka. Cracks opened in runways and roads on Shemya and Amchitka.",
  "aftermath": "The quake was followed by thousands of aftershocks over months. Amchitka later hosted underground nuclear tests, and the region stayed a key place to study subduction zones.",
  "summary": "On a February evening in 1965, a long stretch of the western Aleutian arc slipped. The islands are nearly empty, so although this was one of the largest earthquakes of the century, it caused little harm. A tsunami rose about 10 m on Shemya and crossed the Pacific, reaching Hawaii and Japan at small heights. It filled in one of the gaps in the great Aleutian ruptures of 1938, 1946, 1957 and 1964.",
  "sim": {
   "mw": 8.7,
   "depthKm": 30,
   "fault": "megathrust",
   "strike": 275,
   "tsunami": true,
   "ruptureFrac": 0.4
  },
  "realRuptureKm": 600,
  "photos": [
   {
    "src": "/assets/history/earthquake/ratislands-1.webp",
    "caption": "USGS ShakeMap of the 1965 Rat Islands earthquake",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/ratislands-2.webp",
    "caption": "Rat Island in the western Aleutians",
    "credit": "Art Sowls, U.S. Fish and Wildlife Service / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/ratislands-3.webp",
    "caption": "The coast of Amchitka in the Rat Islands",
    "credit": "U.S. Fish and Wildlife Service / Public Domain"
   }
  ]
 },
 {
  "id": "andreanof",
  "group": "historical",
  "name": "1957 Andreanof Islands Earthquake",
  "sub": "Aleutian Islands, AK, USA · Mar 9, 1957 · M8.6",
  "date": "March 9, 1957, 4:22 a.m. local time",
  "location": "South of the Andreanof Islands, central Aleutians, Alaska (about 51.6° N, 175.4° W)",
  "site": [
   51.56,
   -175.39
  ],
  "magnitude": "M8.6",
  "toll": "No deaths reported; damage in Hawaii and the Aleutians",
  "depth": "About 30 km",
  "fault": "Megathrust on the Aleutian subduction zone",
  "geology": "The aftershock zone stretched about 1,200 km along the arc, one of the longest ruptures recorded until 2004.",
  "damage": "Mount Vsevidof on Umnak Island erupted after 200 years of quiet. Roads and bridges on Adak were damaged. The Pacific-wide tsunami reached 16 m on Unimak Island and caused about $5 million in damage in Hawaii, mostly on Kauai and Oahu.",
  "aftermath": "Hawaii's evacuations helped limit losses. The event added to the case for the Pacific Tsunami Warning System that grew in the following years.",
  "summary": "Before dawn on March 9, 1957, the Aleutian arc broke along more than 1,000 km south of the Andreanof Islands. Few people lived close by, but the tsunami spread across the Pacific. It washed over parts of Unimak Island and struck Hawaii hours later, flooding homes and roads. Thanks to warnings and the remote location, no lives were lost, but it remains one of the largest earthquakes ever recorded in the United States.",
  "sim": {
   "mw": 8.6,
   "depthKm": 30,
   "fault": "megathrust",
   "strike": 262,
   "tsunami": true,
   "ruptureFrac": 0.35
  },
  "realRuptureKm": 1200,
  "photos": [
   {
    "src": "/assets/history/earthquake/andreanof-1.webp",
    "caption": "USGS ShakeMap of the 1957 Andreanof Islands earthquake",
    "credit": "U.S. Geological Survey (CC0)"
   },
   {
    "src": "/assets/history/earthquake/andreanof-2.webp",
    "caption": "Map of the Andreanof Islands",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/andreanof-3.webp",
    "caption": "Bluffs on Kasatochi Island in the Andreanof group",
    "credit": "Steve Hillebrand, U.S. Fish and Wildlife Service / Public Domain"
   }
  ]
 },
 {
  "id": "nankai",
  "group": "future",
  "name": "Nankai Trough Megaquake",
  "sub": "Off Pacific coast of Japan · up to about M9.0 · scenario",
  "date": "Future scenario (not a prediction)",
  "location": "Nankai Trough, from Suruga Bay off Shizuoka to Hyuganada off Kyushu (scenario point about 33.0° N, 135.5° E)",
  "site": [
   33,
   135.5
  ],
  "magnitude": "Up to about M9.0 (worst-case government scenario)",
  "toll": "About 70–80% chance of an M8–9 in the next 30 years (Japan's Earthquake Research Committee); worst case about 298,000 deaths (2025 Cabinet Office estimate)",
  "depth": "About 10–30 km (megathrust)",
  "fault": "Megathrust where the Philippine Sea plate dives under southwest Japan",
  "geology": "The trough has broken in great earthquakes every 100–150 years, including 1707 Hōei, 1854 Ansei and 1944/1946 Tōnankai and Nankai.",
  "damage": "Scenario: tsunami of 10–30 m or more on parts of the Pacific coast, arriving in minutes; strong shaking across Shizuoka, Aichi, Osaka, Kōchi and Kyushu; millions of buildings damaged.",
  "aftermath": "Japan issued its first Nankai Trough megaquake advisory in August 2024 after an M7.1 off Miyazaki. Seawalls, tsunami towers and evacuation drills are being built up along the coast.",
  "summary": "The Nankai Trough is Japan's most feared fault. Records going back more than 1,300 years show it breaks again and again, sometimes in one huge event, sometimes in pairs a few years apart. A full rupture could bring shaking to the industrial heart of Japan and tsunami waves of 10 to 30 m within minutes along the Pacific coast. Government planners estimate a worst case near 300,000 deaths, and say fast evacuation could cut that by most of it.",
  "sim": {
   "mw": 9,
   "depthKm": 20,
   "fault": "megathrust",
   "strike": 245,
   "tsunami": true,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 700,
  "photos": [
   {
    "src": "/assets/history/earthquake/nankai-1.webp",
    "caption": "Location of the Nankai Trough off southwest Japan",
    "credit": "J. Daugherty (CC BY-SA 3.0)"
   },
   {
    "src": "/assets/history/earthquake/nankai-2.webp",
    "caption": "Fault model of the last great Nankai earthquake, 1946",
    "credit": "Headquarters for Earthquake Research Promotion (CC BY 4.0)"
   },
   {
    "src": "/assets/history/earthquake/nankai-3.webp",
    "caption": "Mugi, Tokushima, wrecked by the 1946 Nankai tsunami",
    "credit": "Tokushima Local Meteorological Office (CC BY-SA 4.0)"
   }
  ]
 },
 {
  "id": "cascadia",
  "group": "future",
  "name": "Cascadia Subduction Zone",
  "sub": "Offshore NorCal to British Columbia · M8.0–9.2 · scenario",
  "date": "Future scenario (not a prediction)",
  "location": "Cascadia Subduction Zone, Cape Mendocino to Vancouver Island (scenario point about 44.5° N, 124.9° W)",
  "site": [
   44.5,
   -124.9
  ],
  "magnitude": "M8.0–9.2; a full-margin rupture is about M9",
  "toll": "About 10–15% chance of a full M9 in the next 50 years, and higher for a partial M8+ in the south; FEMA planning scenarios estimate thousands to more than 10,000 deaths",
  "depth": "About 15–30 km (megathrust)",
  "fault": "Megathrust where the Juan de Fuca plate dives under North America",
  "geology": "Turbidite layers in offshore cores show about 40 great quakes in the last 10,000 years. The last was January 26, 1700.",
  "damage": "Scenario: 3–5 minutes of shaking across Oregon, Washington, northern California and British Columbia; a tsunami reaching the coast in 15–30 minutes; long outages of roads, bridges, power and water.",
  "aftermath": "Oregon and Washington are retrofitting schools, building vertical evacuation towers and expanding ShakeAlert earthquake early warning.",
  "summary": "Cascadia is quiet today, but its past is anything but. A full rupture would shake the Pacific Northwest for several minutes and drop the coast as it did in 1700. Coastal towns would have only 15 to 30 minutes before the first tsunami waves arrive. Inland cities like Portland, Seattle and Vancouver would face long shaking on soft soils, with old brick buildings and bridges most at risk. Walking to high ground right after the shaking stops is the key survival step.",
  "sim": {
   "mw": 9,
   "depthKm": 25,
   "fault": "megathrust",
   "strike": 0,
   "tsunami": true,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 1000,
  "photos": [
   {
    "src": "/assets/history/earthquake/cascadia-1.webp",
    "caption": "Earthquake sources in the Cascadia region",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/cascadia-2.webp",
    "caption": "A tsunami hazard zone sign on the Oregon coast",
    "credit": "Rick Obst (CC BY 2.0)"
   }
  ]
 },
 {
  "id": "tokyo",
  "group": "future",
  "name": "Tokyo Metropolitan Area Earthquake",
  "sub": "Greater Tokyo, Japan · about M7.0–7.5 · scenario",
  "date": "Future scenario (not a prediction)",
  "location": "Northern Tokyo Bay, under the Tokyo metropolitan area (scenario point about 35.65° N, 139.8° E)",
  "site": [
   35.65,
   139.8
  ],
  "magnitude": "About M7.0–7.5 (government planning scenario M7.3)",
  "toll": "About 70% chance of an M7-class quake under the capital region in 30 years; worst-case estimates run from about 10,000 to more than 20,000 deaths, mostly from fire",
  "depth": "About 20–50 km (inside or between the stacked plates under Tokyo)",
  "fault": "Intraplate or plate-interface faulting under Tokyo, where the Philippine Sea and Pacific plates dive below the city",
  "geology": "Three plates meet under Tokyo. The 1923 Great Kantō earthquake (M7.9) killed about 105,000 people, most in firestorms.",
  "damage": "Scenario: strong shaking across Tokyo, Kanagawa, Saitama and Chiba; hundreds of thousands of buildings lost, largely to fire in dense wooden neighborhoods; millions of people stranded.",
  "aftermath": "Tokyo has spent decades widening roads into firebreaks, retrofitting buildings and holding drills on September 1, the 1923 anniversary.",
  "summary": "Greater Tokyo is home to about 37 million people, sitting above a three-plate junction. Japan's planners expect an M7-class quake under the capital in the coming decades. The danger is less from the shaking than from what follows: fires racing through tightly packed wooden houses, as they did in 1923. Modern buildings are far stronger, but worst-case estimates still run into the tens of thousands of deaths and trillions of yen in losses.",
  "sim": {
   "mw": 7.3,
   "depthKm": 25,
   "fault": "intraplate",
   "strike": 300,
   "region": "active",
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": null,
  "photos": [
   {
    "src": "/assets/history/earthquake/tokyo-1.webp",
    "caption": "Tokyo destroyed by the 1923 Great Kantō earthquake",
    "credit": "Unknown photographer, 1923 / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/tokyo-2.webp",
    "caption": "The Sumida River after the 1923 fires",
    "credit": "Unknown photographer, 1923 / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/tokyo-3.webp",
    "caption": "Map of the areas of Tokyo burned in 1923",
    "credit": "Tokyo City, 1923 / Public Domain"
   }
  ]
 },
 {
  "id": "sanandreas",
  "group": "future",
  "name": "Southern San Andreas Fault",
  "sub": "Salton Sea to Los Angeles, CA · about M7.8–8.0 · scenario",
  "date": "Future scenario (not a prediction)",
  "location": "Southern San Andreas Fault, from Bombay Beach on the Salton Sea northwest past Los Angeles (scenario start about 33.35° N, 115.73° W)",
  "site": [
   33.35,
   -115.73
  ],
  "magnitude": "About M7.8–8.0 (USGS ShakeOut scenario M7.8)",
  "toll": "The southern San Andreas last broke in 1857 (Fort Tejon, M7.9) and its southernmost part in about 1690; the ShakeOut scenario estimates about 1,800 deaths, and worst cases run to several thousand",
  "depth": "About 8–15 km",
  "fault": "Right-lateral strike-slip on the San Andreas Fault",
  "geology": "The fault carries about 35 mm per year of motion between the Pacific and North American plates. Strain has built up for more than 160 years.",
  "damage": "Scenario: the fault breaks about 300 km northwest toward Los Angeles. Strong shaking in the Coachella Valley, Inland Empire and Los Angeles basin; aqueducts, pipelines, freeways and power lines that cross the fault are cut; about $200 billion in losses in the ShakeOut model.",
  "aftermath": "The 2008 ShakeOut scenario started the yearly Great ShakeOut drill, now held around the globe. ShakeAlert early warning covers California.",
  "summary": "The southern San Andreas is the fault Californians call the Big One. Its southern section has not broken in more than 300 years. A rupture starting near the Salton Sea and racing northwest would send strong shaking into the Los Angeles basin, where soft sediments trap and amplify it. The USGS ShakeOut scenario estimated about 1,800 deaths and $200 billion in losses, mostly from older buildings and fires.",
  "sim": {
   "mw": 7.8,
   "depthKm": 10,
   "fault": "strike",
   "strike": 300,
   "tsunami": false,
   "ruptureFrac": 0
  },
  "realRuptureKm": 300,
  "photos": [
   {
    "src": "/assets/history/earthquake/sanandreas-1.webp",
    "caption": "Wallace Creek, bent sideways by the San Andreas Fault",
    "credit": "Robert E. Wallace, USGS / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sanandreas-2.webp",
    "caption": "Shaking map of the 1857 Fort Tejon earthquake",
    "credit": "U.S. Geological Survey / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/sanandreas-3.webp",
    "caption": "The San Andreas Fault across the Carrizo Plain from orbit",
    "credit": "NASA/METI/AIST/Japan Space Systems / Public Domain"
   }
  ]
 },
 {
  "id": "newmadrid",
  "group": "future",
  "name": "New Madrid Seismic Zone",
  "sub": "MO/AR/TN/KY Mississippi Valley · M7.0–8.0 · scenario",
  "date": "Future scenario (not a prediction)",
  "location": "New Madrid Seismic Zone, where Missouri, Arkansas, Tennessee and Kentucky meet (scenario point about 36.3° N, 89.6° W)",
  "site": [
   36.3,
   -89.6
  ],
  "magnitude": "M7.0–8.0",
  "toll": "About 7–10% chance of an M7+ in 50 years and 25–40% for an M6+ (USGS); a 2009 FEMA study estimated about 3,500 deaths and 7 million people affected across eight states",
  "depth": "About 5–15 km",
  "fault": "Intraplate faults of the buried Reelfoot Rift",
  "geology": "Old, cold crust in the central U.S. carries seismic waves much farther than in California, so damage would spread over many states.",
  "damage": "Scenario: liquefaction and sand blows along the Mississippi, damage to Memphis and many river towns, bridges and pipelines across the river cut, and widespread damage to unreinforced brick buildings.",
  "aftermath": "Memphis and nearby cities have added seismic codes, and the Central U.S. Earthquake Consortium runs planning and drills.",
  "summary": "The quakes of 1811–1812 could happen again, but today the region holds millions of people, interstate bridges and major pipelines. A repeat would shake Memphis, St. Louis and many river towns, liquefy wet river ground and test buildings that were never designed for earthquakes. Because the shaking travels so efficiently through the central U.S., even distant cities could see damage.",
  "sim": {
   "mw": 7.7,
   "depthKm": 10,
   "fault": "intraplate",
   "strike": 40,
   "tsunami": false,
   "ruptureFrac": 0.5
  },
  "realRuptureKm": 140,
  "photos": [
   {
    "src": "/assets/history/earthquake/newmadrid-1.webp",
    "caption": "The New Madrid and Wabash Valley seismic zones",
    "credit": "USGS, Joan Gomberg and Eugene Schweig / Public Domain"
   },
   {
    "src": "/assets/history/earthquake/newmadrid-2.webp",
    "caption": "A New Madrid fault sign in Missouri",
    "credit": "Brian Stansberry (CC BY 4.0)"
   },
   {
    "src": "/assets/history/earthquake/newmadrid-3.webp",
    "caption": "Cypress in Reelfoot Lake, which formed in 1811–1812",
    "credit": "Popular Science Monthly, 1906 / Public Domain"
   }
  ]
 }
];
})(typeof window !== "undefined" ? window : globalThis);
