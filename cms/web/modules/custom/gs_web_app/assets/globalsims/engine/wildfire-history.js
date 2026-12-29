/* Global Status · Historical wildfires for the Wildfire Simulator (GS-146, PR 4 of 5).
 * Figures from CAL FIRE, NWS, NIFC/USFS histories, the 2009 Victorian Bushfires Royal Commission,
 * NSW RFS, Alberta government reviews, Chinese government reports and standard summaries; old tolls are estimates.
 * start is the starting point [lat, lon]. fuel, moisture, slope, windDeg (toward), windMph (slider 0-40) and hours (1-72)
 * are the closest Wildfire Simulator settings; wind and hours are tuned so the outline reaches about as far as the real run. foot is an approximate footprint: an ellipse
 * sized to the real area burned (km2) around c [lat, lon], long axis on bearing brg, length-to-breadth lb.
 * It is not a surveyed perimeter. */
(function (root) {
  "use strict";
  root.GsaWildfireHistory = [
 {
  "id": "peshtigo-1871",
  "photos": [{"src": "/assets/history/wildfire/peshtigo-1871-1.webp", "caption": "People taking refuge in the Peshtigo River from the fire", "credit": "G. J. Tisdale, Peshtigo Fire Museum / Public Domain"}, {"src": "/assets/history/wildfire/peshtigo-1871-2.webp", "caption": "The ruins of Peshtigo and the burned landscape after the fire", "credit": "Unknown artist, 1871 / Public Domain"}, {"src": "/assets/history/wildfire/peshtigo-1871-3.webp", "caption": "The forest fire at Peshtigo, contemporary wood engraving", "credit": "Unknown artist, 1871 / Public Domain"}],
  "name": "1871 Peshtigo Fire",
  "sub": "Oct 8, 1871 · Wisconsin & Michigan · deadliest wildfire on record",
  "date": "Sunday evening, October 8, 1871, into the morning of October 9",
  "location": "Peshtigo, Marinette County, northeastern Wisconsin, on the west shore of Green Bay, spreading north into Michigan's Upper Peninsula; a separate fire burned the Door Peninsula the same night",
  "cause": "Land-clearing, logging-slash and railroad-building fires that had smoldered through a severe summer and fall drought, whipped into a firestorm by strong winds ahead of a cold front",
  "area": "About 1.2–1.5 million acres (about 4,900–6,100 km²)",
  "wind": "Gale-force southwesterly winds ahead of a cold front, with fire whirls survivors described as tornadoes of fire; months of drought",
  "structures": "The town of Peshtigo (about 1,750 residents) and 16 other communities destroyed",
  "deaths": "About 1,200–2,500 (estimates; the 1873 report to the Wisconsin Legislature listed 1,182 named dead or missing); more than 350 unidentified victims in a mass grave",
  "damage": "More than $5 million in 1871 dollars (estimated)",
  "summary": "The summer and fall of 1871 were among the driest on record around Lake Michigan, and small fires from land clearing, logging slash and railroad work burned for weeks in the woods around the booming sawmill town of Peshtigo. On the evening of October 8, the same night as the Great Chicago Fire, a strong low-pressure system and cold front swept the region and its gale-force winds drove the scattered fires together into a firestorm. Survivors described a roaring wall of flame and whirling tornadoes of fire; many people sheltered in the Peshtigo River while the town burned around them in about an hour. Peshtigo and 16 other communities were destroyed, local records burned with them, and the death toll has never been settled, with estimates of about 1,200 to 2,500. It remains the deadliest wildfire in recorded history.",
  "start": [
   45.02,
   -87.82
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "flat",
  "windMph": 40,
  "windDeg": 40,
  "hours": 24,
  "foot": {
   "c": [
    45.22,
    -87.7
   ],
   "brg": 20,
   "lb": 2,
   "km2": 4900
  }
 },
 {
  "id": "camp-2018",
  "photos": [{"src": "/assets/history/wildfire/camp-2018-1.webp", "caption": "Ruins of the Seventh-day Adventist church in Paradise, California", "credit": "Activist, Wikimedia Commons (CC BY-SA 4.0)"}, {"src": "/assets/history/wildfire/camp-2018-2.webp", "caption": "Burned trees and empty lots in Paradise eight months after the fire", "credit": "Frank Schulenburg, Wikimedia Commons (CC BY-SA 4.0)"}, {"src": "/assets/history/wildfire/camp-2018-3.webp", "caption": "The Camp Fire burning on November 8, 2018, seen by Landsat", "credit": "NASA Earth Observatory / Public Domain"}],
  "name": "2018 Camp Fire",
  "sub": "Nov 8, 2018 · Paradise, California · deadliest & most destructive CA fire",
  "date": "Thursday, November 8, 2018, about 6:30 a.m.; fully contained November 25, 2018",
  "location": "Camp Creek Road near Pulga, Butte County, California; burned through Concow, Paradise and Magalia",
  "cause": "A worn hook on PG&E's Caribou–Palermo transmission line failed and the line arced against the tower (determined by CAL FIRE)",
  "area": "153,336 acres (about 620 km²)",
  "wind": "Dry northeast downslope winds gusting to about 52 mph at Jarbo Gap; humidity near 10%; fuels at record dryness for November",
  "structures": "18,804 destroyed, the most of any fire in California history",
  "deaths": "85",
  "damage": "About $16.5 billion (National Weather Service service assessment)",
  "summary": "Just after dawn on November 8, 2018, a failed hook on an aging PG&E transmission tower dropped a live line near Pulga in the Feather River Canyon. Strong, dry northeast winds pouring down the Sierra Nevada pushed the fire through fuels as dry as they normally are at the end of summer, and embers flew far ahead of the front. The fire reached the edge of Paradise before 8 a.m. and burned through Concow, Paradise and Magalia within about 12 hours, trapping residents on jammed evacuation roads. It killed 85 people, destroyed 18,804 structures and burned 153,336 acres before it was contained on November 25, making it the deadliest and most destructive wildfire in California history.",
  "start": [
   39.81,
   -121.43
  ],
  "fuel": "chaparral",
  "moisture": "dry",
  "slope": "moderate",
  "windMph": 22,
  "windDeg": 250,
  "hours": 3,
  "foot": {
   "c": [
    39.77,
    -121.56
   ],
   "brg": 250,
   "lb": 2,
   "km2": 620
  }
 },
 {
  "id": "lahaina-2023",
  "photos": [{"src": "/assets/history/wildfire/lahaina-2023-1.webp", "caption": "Lahaina from the air after the fire", "credit": "U.S. Coast Guard / Public Domain"}, {"src": "/assets/history/wildfire/lahaina-2023-2.webp", "caption": "Burned homes and buildings in Lahaina", "credit": "State Farm (CC BY 2.0)"}, {"src": "/assets/history/wildfire/lahaina-2023-3.webp", "caption": "Wildfire damage along a Lahaina street", "credit": "Dominick Del Vecchio, FEMA / Public Domain"}],
  "name": "2023 Maui / Lahaina Fire",
  "sub": "Aug 8, 2023 · Lahaina, Hawaii · deadliest U.S. fire in over a century",
  "date": "Tuesday, August 8, 2023; a morning fire about 6:30 a.m. was declared out, then rekindled at 2:52 p.m.",
  "location": "Lahaina, West Maui, Hawaii, starting in a gully near Lahainaluna Road above the town",
  "cause": "Broken Hawaiian Electric power lines, downed by the wind, started the morning fire; it rekindled in the same gully in the afternoon (County of Maui and ATF origin-and-cause report, October 2024)",
  "area": "About 2,170 acres (about 8.8 km²)",
  "wind": "Strong, dry downslope winds gusting about 60–90 mph, driven by high pressure to the north and Hurricane Dora passing far to the south; drought and dry nonnative grasses",
  "structures": "More than 2,200 structures destroyed, most of them homes, including historic Front Street",
  "deaths": "102, the deadliest U.S. wildfire since the 1918 Cloquet–Moose Lake fire",
  "damage": "About $5.5–6 billion",
  "summary": "On August 8, 2023, an unusually strong pressure gradient between high pressure north of Hawaii and Hurricane Dora far to the south sent violent, dry winds down the West Maui Mountains. Before dawn the wind snapped power lines above Lahaina and started a brush fire that firefighters contained and declared extinguished. At 2:52 p.m. it rekindled in the same gully, and gusts of hurricane strength drove it through dry nonnative grass straight into town. Within hours the fire burned across Lahaina to the ocean, destroying more than 2,200 structures, including much of historic Front Street. Many people were trapped in cars or forced into the sea. The fire killed 102 people, the deadliest U.S. wildfire in more than a century.",
  "start": [
   20.886,
   -156.668
  ],
  "fuel": "tall",
  "moisture": "dry",
  "slope": "moderate",
  "windMph": 3,
  "windDeg": 255,
  "hours": 2,
  "foot": {
   "c": [
    20.881,
    -156.678
   ],
   "brg": 255,
   "lb": 1.4,
   "km2": 8.8
  }
 },
 {
  "id": "kilmore-2009",
  "photos": [{"src": "/assets/history/wildfire/kilmore-2009-1.webp", "caption": "A property destroyed by the fire at Kinglake", "credit": "Nick Pitsas, CSIRO (CC BY 3.0)"}, {"src": "/assets/history/wildfire/kilmore-2009-2.webp", "caption": "Kinglake National Park after the Black Saturday fires", "credit": "Nick Pitsas, CSIRO (CC BY 3.0)"}, {"src": "/assets/history/wildfire/kilmore-2009-3.webp", "caption": "A house damaged by the Kinglake fire complex at Steels Creek", "credit": "English Wikipedia contributor, Wikimedia Commons / Public Domain"}],
  "name": "2009 Black Saturday · Kilmore East Fire",
  "sub": "Feb 7, 2009 · Victoria, Australia · deadliest Australian bushfire",
  "date": "Saturday, February 7, 2009, about 11:47 a.m. (Black Saturday)",
  "location": "Near Saunders Road, Kilmore East, north of Melbourne, Victoria, Australia; burned Wandong, Kinglake, Kinglake West, Strathewen, St Andrews and Steels Creek",
  "cause": "A failed SP AusNet power line conductor on an aging line (2009 Victorian Bushfires Royal Commission)",
  "area": "125,383 hectares (about 309,800 acres; 1,254 km²)",
  "wind": "Melbourne reached 46.4 °C, its hottest day on record; humidity under 10%; northwest gusts near 90–100 km/h (about 55–60 mph); a southwest wind change after 5:30 p.m. turned the long east flank into a new fire front",
  "structures": "1,242 homes destroyed",
  "deaths": "119 (of 173 people killed by all of the Black Saturday fires)",
  "damage": "A$494 million class-action settlement for this fire; the Royal Commission estimated about A$4.4 billion for all of Black Saturday",
  "summary": "Victoria came into February 2009 after a long drought and a record heatwave. On February 7, with Melbourne at 46.4 °C and hot northwest winds gusting near 100 km/h, a failed power line sparked a fire in farmland near Kilmore East just before noon. It raced southeast through grass and a pine plantation, crossed the Hume Freeway and ran into the forested ranges toward Mount Disappointment, throwing embers kilometers ahead. In the late afternoon a southwest wind change swung the fire's long eastern flank into a wide head fire that swept through Kinglake, Kinglake West, Strathewen and St Andrews. The Kilmore East fire killed 119 people and destroyed 1,242 homes, the deadliest single bushfire in Australian history.",
  "start": [
   -37.31,
   145.04
  ],
  "fuel": "tall",
  "moisture": "dry",
  "slope": "moderate",
  "windMph": 25,
  "windDeg": 130,
  "hours": 3,
  "foot": {
   "c": [
    -37.46,
    145.29
   ],
   "brg": 115,
   "lb": 1.8,
   "km2": 1254
  }
 },
 {
  "id": "bigburn-1910",
  "photos": [{"src": "/assets/history/wildfire/bigburn-1910-1.webp", "caption": "Wallace, Idaho after the 1910 fires", "credit": "National Photo Company, Library of Congress / Public Domain"}, {"src": "/assets/history/wildfire/bigburn-1910-2.webp", "caption": "White pine forest flattened by the fire in the St. Joe country, Idaho", "credit": "National Photo Company, Library of Congress / Public Domain"}, {"src": "/assets/history/wildfire/bigburn-1910-3.webp", "caption": "Burned slopes in the St. Joe National Forest, 1910", "credit": "J. B. Halm, U.S. Forest Service / Public Domain"}],
  "name": "1910 Big Burn (Great Fire of 1910)",
  "sub": "Aug 20–21, 1910 · Idaho & Montana · 3 million acres in 2 days",
  "date": "August 20–21, 1910 (the Big Blowup)",
  "location": "Northern Idaho and western Montana, including the Coeur d'Alene, St. Joe, Lolo, Bitterroot, Cabinet and Kaniksu national forests, with spillover into eastern Washington and British Columbia; Wallace, Idaho",
  "cause": "Hundreds of smaller fires started by dry lightning, locomotives, homesteaders and loggers after a record-dry summer, joined into one firestorm",
  "area": "About 3 million acres (about 12,100 km²) in two days",
  "wind": "Hurricane-force southwesterly winds behind a dry cold front on August 20, after the driest summer in memory",
  "structures": "Several towns destroyed, including Taft and DeBorgia, Montana; about a third of Wallace, Idaho burned",
  "deaths": "87, at least 78 of them firefighters",
  "damage": "About $1 billion of timber lost (estimate)",
  "summary": "The summer of 1910 was the driest anyone in the Northern Rockies could remember, and by August thousands of fires lit by lightning, locomotives and settlers were burning across Idaho and Montana. On August 20 a dry cold front brought hurricane-force southwest winds that fanned the fires into one enormous firestorm. In about two days some 3 million acres burned, whole towns were destroyed and a third of Wallace, Idaho went up in flames. Ranger Ed Pulaski led about 45 men into a mine tunnel and held them there at gunpoint until the fire passed; all but a handful survived. Of the 87 people killed, at least 78 were firefighters. The Big Burn shaped U.S. Forest Service policy for decades.",
  "start": [
   47.2,
   -115.75
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "steep",
  "windMph": 40,
  "windDeg": 50,
  "hours": 21,
  "foot": {
   "c": [
    47.25,
    -115.3
   ],
   "brg": 130,
   "lb": 3,
   "km2": 12100
  }
 },
 {
  "id": "cloquet-1918",
  "photos": [{"src": "/assets/history/wildfire/cloquet-1918-1.webp", "caption": "A residential area of Cloquet, Minnesota after the 1918 fire", "credit": "Minnesota Historical Society / Public Domain"}, {"src": "/assets/history/wildfire/cloquet-1918-2.webp", "caption": "Historic marker for the Fires of Autumn 1918", "credit": "Minnesota Historical Society (CC BY-SA 2.0)"}, {"src": "/assets/history/wildfire/cloquet-1918-3.webp", "caption": "Moose Lake depot, now the Fires of 1918 Museum", "credit": "Myotus, Wikimedia Commons (CC BY-SA 4.0)"}],
  "name": "1918 Cloquet–Moose Lake Fire",
  "sub": "Oct 12, 1918 · northeast Minnesota · 453 deaths",
  "date": "Saturday, October 12, 1918 (burned in less than 15 hours)",
  "location": "Carlton and St. Louis Counties, northeast Minnesota: Cloquet, Moose Lake, Kettle River, Brookston and the outskirts of Duluth",
  "cause": "Sparks from passing trains, including a fire by the tracks near Brookston, plus slash and peat-bog fires that had smoldered for days after a dry season",
  "area": "About 1,500 sq mi across the fire complex (about 3,900 km², about 960,000 acres); the Cloquet fire alone about 250,000 acres",
  "wind": "Winds rose from about 30 mph in the morning to about 60 mph in the afternoon with stronger gusts; drought and dry peat bogs",
  "structures": "38 communities destroyed or badly burned, including most of Cloquet",
  "deaths": "453 (official); about 52,000 people injured or displaced",
  "damage": "About $30–72 million in 1918 dollars (estimates vary)",
  "summary": "The fall of 1918 was dry across northeast Minnesota, and fires sparked by trains smoldered for days along the tracks and in the peat bogs. On October 12 the wind rose from about 30 mph in the morning to about 60 mph in the afternoon, and more than 50 small fires grew together and swept toward Cloquet, Moose Lake and the edge of Duluth. Trains evacuated thousands of people out of Cloquet ahead of the flames, but many farm families and travelers on the roads near Moose Lake had no warning. In less than 15 hours about 1,500 square miles burned and 38 communities were wiped out or badly damaged. The fire killed 453 people, the worst natural disaster in Minnesota history.",
  "start": [
   46.87,
   -92.6
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "flat",
  "windMph": 40,
  "windDeg": 150,
  "hours": 23,
  "foot": {
   "c": [
    46.62,
    -92.55
   ],
   "brg": 150,
   "lb": 1.8,
   "km2": 3900
  }
 },
 {
  "id": "gospers-2019",
  "photos": [{"src": "/assets/history/wildfire/gospers-2019-1.webp", "caption": "Burned bush in the Blue Mountains along Bells Line of Road, January 2020", "credit": "Classy Melissa, Wikimedia Commons (CC0)"}, {"src": "/assets/history/wildfire/gospers-2019-2.webp", "caption": "Road damage left by the Blue Mountains fires", "credit": "Classy Melissa, Wikimedia Commons / Public Domain"}, {"src": "/assets/history/wildfire/gospers-2019-3.webp", "caption": "Smoke from the New South Wales fires seen from space, November 2019", "credit": "NASA MODIS / Public Domain"}],
  "name": "2019–20 Black Summer · Gospers Mountain Megafire",
  "sub": "Oct 26, 2019–Jan 12, 2020 · NSW, Australia · largest forest fire",
  "date": "Lightning start October 26, 2019; brought under control January 12, 2020 (79 days)",
  "location": "Gospers Mountain, Wollemi National Park, about 100 km northwest of Sydney, New South Wales; spread across the Lithgow, Hawkesbury, Hunter Valley, Cudgegong, Blue Mountains and Central Coast areas",
  "cause": "Lightning strike in remote bushland",
  "area": "More than 512,000 hectares (about 1.27 million acres; about 5,120 km²), Australia's largest single forest fire on record",
  "wind": "Australia's hottest and driest year on record (2019); extreme fire days in December with temperatures above 40 °C and strong northwest winds",
  "structures": "Roughly 100 or more homes, mainly in December 2019 at Bilpin, Mount Wilson, Mount Tomah, Bell, Dargan and Clarence; Black Summer destroyed more than 3,000 homes nationally",
  "deaths": "No deaths are attributed directly to this fire in standard summaries; Black Summer killed 33 people directly",
  "damage": "Part of a Black Summer season that burned more than 24 million hectares and killed or displaced an estimated 3 billion animals",
  "summary": "Lightning struck remote bushland near Gospers Mountain in Wollemi National Park on October 26, 2019, during Australia's hottest and driest year on record. Rugged terrain and drought-dried eucalyptus forest made the fire impossible to stop, and it kept growing through November and December, merging with other fires. On the extreme days just before Christmas, with temperatures above 40 °C and strong northwest winds, it ran into Blue Mountains and Lithgow-area villages including Bilpin, Mount Wilson, Bell, Dargan and Clarence, where scores of homes were lost. After 79 days it was finally brought under control on January 12, 2020, having burned more than 512,000 hectares, Australia's largest single forest fire on record and the emblem of the Black Summer.",
  "start": [
   -33.03,
   150.68
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "steep",
  "windMph": 25,
  "windDeg": 140,
  "hours": 30,
  "foot": {
   "c": [
    -33.2,
    150.55
   ],
   "brg": 170,
   "lb": 1.5,
   "km2": 5120
  }
 },
 {
  "id": "blackdragon-1987",
  "photos": [{"src": "/assets/history/wildfire/blackdragon-1987-1.webp", "caption": "Memorial hall for the 1987 Daxing'anling fire in Mohe (no free photos of the fire are known)", "credit": "Yan Han, Wikimedia Commons (CC BY-SA 4.0)"}, {"src": "/assets/history/wildfire/blackdragon-1987-2.webp", "caption": "The May 6 Fire Memorial Museum, Mohe City", "credit": "Baycrest, Wikimedia Commons (CC BY-SA 2.5)"}],
  "name": "1987 Black Dragon Fire",
  "sub": "May 6–Jun 2, 1987 · Greater Khingan, China & USSR · 211 deaths",
  "date": "May 6 – June 2, 1987",
  "location": "Greater Khingan Range (Daxing'anling), Mohe and Tahe counties, Heilongjiang, China, and across the Amur River in the Soviet Far East",
  "cause": "Several fires on May 6; the first began at Gulian forest farm when a brush-cutter operator spilled gasoline that caught fire as he started the machine, others from discarded cigarettes",
  "area": "About 1.01–1.3 million hectares in China (about 2.5–3.2 million acres; 10,100–13,000 km²); with the Soviet side, up to about 7.3 million hectares by some estimates",
  "wind": "Severe spring drought; on May 7 gale-force winds drove the fire about 100 km in about five hours",
  "structures": "The county seat Xilinji and the towns of Tuqiang and Amur plus 9 forest farms burned; more than 50,000 people left homeless",
  "deaths": "211 (266 people burned or injured)",
  "damage": "More than ¥500 million direct loss (1987 yuan); about one-fifth of the region's forest lost",
  "summary": "After an abnormally dry winter and spring in the Greater Khingan Range, at least five fires broke out on May 6, 1987, in Mohe and Tahe counties. The first started at Gulian forest farm when a worker refueling a brush cutter spilled gasoline that caught fire as he started the engine. On May 7 gale-force winds whipped the fires together, and the front advanced about 100 km in roughly five hours, burning the county seat of Xilinji and the towns of Tuqiang and Amur. Tens of thousands of soldiers and firefighters fought the fire for nearly four weeks until rain helped end it on June 2. It killed 211 people, left more than 50,000 homeless and was China's worst forest fire, while fires on the Soviet side of the Amur burned far more land.",
  "start": [
   52.98,
   122.2
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "moderate",
  "windMph": 40,
  "windDeg": 95,
  "hours": 48,
  "foot": {
   "c": [
    52.8,
    123.05
   ],
   "brg": 100,
   "lb": 3,
   "km2": 10100
  }
 },
 {
  "id": "fortmcmurray-2016",
  "photos": [{"src": "/assets/history/wildfire/fortmcmurray-2016-1.webp", "caption": "Flames and smoke beside Highway 63 in south Fort McMurray", "credit": "DarrenRD, Wikimedia Commons (CC BY-SA 4.0)"}, {"src": "/assets/history/wildfire/fortmcmurray-2016-2.webp", "caption": "Burned Super 8 motel in Fort McMurray, May 4, 2016", "credit": "Jason Woodhead (CC BY 2.0)"}, {"src": "/assets/history/wildfire/fortmcmurray-2016-3.webp", "caption": "The fire spreading into Fort McMurray, seen by Landsat", "credit": "NASA Earth Observatory / Public Domain"}],
  "name": "2016 Fort McMurray Fire (Horse River)",
  "sub": "May 1, 2016 · Alberta, Canada · costliest Canadian disaster",
  "date": "Started May 1, 2016, about 4:00 p.m.; burned into Fort McMurray May 3; declared out August 2, 2017",
  "location": "Horse River area about 7 km southwest of downtown Fort McMurray, Regional Municipality of Wood Buffalo, Alberta; later crossed into Saskatchewan",
  "cause": "Most likely human-caused; the exact cause was never determined",
  "area": "589,552 hectares (about 1.46 million acres; 5,896 km²)",
  "wind": "Record heat near 32 °C, humidity near 12–15%, westerly to southwesterly gusts of about 40–70 km/h (25–45 mph); dry boreal forest after a low-snow winter",
  "structures": "About 2,400 homes and buildings destroyed (some tallies reach about 3,200 structures)",
  "deaths": "No direct fire deaths; 2 people died in a vehicle crash during the evacuation",
  "damage": "About C$3.6–4 billion insured, Canada's costliest insured disaster; about C$9.9 billion in total",
  "summary": "The Horse River fire started on the afternoon of May 1, 2016, in boreal forest about 7 km southwest of Fort McMurray, after a low-snow winter and an unusually hot, dry spring. On May 3 record heat, very low humidity and strong westerly winds drove it across the Athabasca River valley and into the city's neighborhoods. All of Fort McMurray, about 88,000 people, evacuated along Highway 63, the largest wildfire evacuation in Alberta's history. About 2,400 homes and buildings burned, while firefighters saved most of the city, its hospital and airport. The fire went on to burn 589,552 hectares into Saskatchewan and was the costliest disaster in Canadian history for insurers.",
  "start": [
   56.68,
   -111.46
  ],
  "fuel": "understory",
  "moisture": "dry",
  "slope": "flat",
  "windMph": 30,
  "windDeg": 65,
  "hours": 52,
  "foot": {
   "c": [
    56.8,
    -110.7
   ],
   "brg": 75,
   "lb": 2.2,
   "km2": 5896
  }
 },
 {
  "id": "palisades-2025",
  "photos": [{"src": "/assets/history/wildfire/palisades-2025-1.webp", "caption": "Homes destroyed in the Palisades Fire", "credit": "Sgt. 1st Class Jon Soucy, National Guard / Public Domain"}, {"src": "/assets/history/wildfire/palisades-2025-2.webp", "caption": "The Palisades Fire burning at night, January 2025", "credit": "CAL FIRE / Public Domain"}, {"src": "/assets/history/wildfire/palisades-2025-3.webp", "caption": "Burned homes in Malibu awaiting debris removal", "credit": "Christopher Rosario, U.S. Army Corps of Engineers / Public Domain"}],
  "name": "2025 Palisades Fire",
  "sub": "Jan 7, 2025 · Pacific Palisades & Malibu, Los Angeles · 6,837 structures",
  "date": "Tuesday, January 7, 2025, about 10:30 a.m.; 100% contained January 31, 2025",
  "location": "Hills above Pacific Palisades near Skull Rock and the Temescal Ridge Trail, Santa Monica Mountains, Los Angeles; burned Pacific Palisades, Topanga and Malibu",
  "cause": "Rekindling of the January 1, 2025 Lachman Fire, which smoldered underground; in November 2026 a federal jury convicted a man of setting the Lachman Fire",
  "area": "23,448 acres (about 94.9 km²)",
  "wind": "Extreme Santa Ana wind event: gusts about 50–80 mph near the fire and up to 100 mph on nearby peaks; very low humidity after a record-dry start to the rainy season",
  "structures": "6,837 destroyed and about 1,000 damaged",
  "deaths": "12",
  "damage": "Insured losses about $20–25 billion for the Palisades Fire alone (Verisk estimate; $28–35 billion with the Eaton Fire)",
  "summary": "Southern California entered January 2025 after one of its driest starts to a rainy season on record, with heavy brush left by two wet winters. On January 1 a small fire near the Temescal Ridge Trail, the Lachman Fire, was put out at about eight acres, but embers kept smoldering underground. On the morning of January 7, as an extreme Santa Ana wind event arrived, it rekindled near Skull Rock. Gusts of 50 to 80 mph and more drove embers into Pacific Palisades and west toward Malibu while aircraft were grounded and hydrants ran short of pressure. The fire destroyed 6,837 homes and other structures, killed 12 people and burned 23,448 acres before it was contained on January 31, one of the most destructive fires in Los Angeles history.",
  "start": [
   34.083,
   -118.545
  ],
  "fuel": "chaparral",
  "moisture": "dry",
  "slope": "steep",
  "windMph": 9,
  "windDeg": 235,
  "hours": 3,
  "foot": {
   "c": [
    34.062,
    -118.592
   ],
   "brg": 255,
   "lb": 2,
   "km2": 94.9
  }
 }
];
})(typeof window !== "undefined" ? window : globalThis);
