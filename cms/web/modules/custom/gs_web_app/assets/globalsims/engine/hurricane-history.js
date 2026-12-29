/* Global Status · Historical hurricanes and cyclones for the Hurricane Simulator (GS-146, PR 2 of 5).
 * Tracks: NOAA/NHC HURDAT2 (Atlantic, Eastern Pacific) and NOAA IBTrACS (Bay of Bengal, Western Pacific)
 * best tracks, 12-hourly points plus the landfall; route points are [lat, lon, wind in knots or null].
 * The 1780 hurricane predates best-track data (1851), so its route is an approximate reconstruction.
 * Facts: NHC tropical cyclone reports and standard summaries; tolls and costs are estimates. */
(function (root) {
  "use strict";
  root.GsaHurricaneHistory = [
 {
  "id": "great-1780",
  "photos": [{"src": "/assets/history/hurricane/great-1780-1.webp", "caption": "Engraving of the loss of HMS Stirling Castle in the hurricane", "credit": "William Elliott and Valentine Green, 1780s / Public Domain"}, {"src": "/assets/history/hurricane/great-1780-2.webp", "caption": "Engraving of HMS Hector and HMS Bristol battered by the storm", "credit": "William Elliott and Valentine Green, 1780s / Public Domain"}],
  "name": "Great Hurricane of 1780",
  "sub": "Oct 1780 · Lesser Antilles · deadliest Atlantic",
  "date": "October 9–20, 1780",
  "basin": "Atlantic",
  "areas": "Barbados, St. Lucia, Martinique, St. Eustatius, Puerto Rico, eastern Hispaniola, then out to sea past Bermuda",
  "peak": "Estimated Category 5 · gusts possibly near 200 mph (320 km/h); not measured",
  "peakCat": 5,
  "peakMph": null,
  "minMb": null,
  "pressure": "Not measured (no instruments in the storm)",
  "deaths": "About 22,000–27,500 (highest Atlantic toll on record)",
  "damage": "Not fully known; whole towns, plantations and British and French warships lost",
  "surge": "Not measured; harbours and coastal towns were swept by the sea",
  "summary": "The deadliest Atlantic hurricane on record struck Barbados on October 10, 1780, flattening nearly every building on the island, then tore across St. Lucia, Martinique and St. Eustatius. It passed near Puerto Rico and over eastern Hispaniola before turning northeast into the open Atlantic. Fleets fighting in the American Revolutionary War were wrecked at sea and in port. There was no best track then, so the route here is an approximate reconstruction from ship logs and island accounts.",
  "landfall": {
   "lat": 13.1,
   "lon": -59.55,
   "place": "Barbados",
   "date": "October 10, 1780",
   "cat": 5,
   "mph": null,
   "mb": null,
   "fwdMph": 10,
   "heading": 279,
   "surgeM": null
  },
  "lfIndex": 2,
  "route": [
   [
    11.6,
    -50.5,
    null
   ],
   [
    12.4,
    -55.0,
    null
   ],
   [
    13.1,
    -59.55,
    null
   ],
   [
    13.9,
    -61.0,
    null
   ],
   [
    14.7,
    -61.6,
    null
   ],
   [
    16.2,
    -62.6,
    null
   ],
   [
    17.5,
    -63.4,
    null
   ],
   [
    17.7,
    -65.2,
    null
   ],
   [
    17.9,
    -66.8,
    null
   ],
   [
    18.4,
    -68.6,
    null
   ],
   [
    20.5,
    -69.5,
    null
   ],
   [
    24.0,
    -68.5,
    null
   ],
   [
    28.0,
    -66.0,
    null
   ],
   [
    31.5,
    -63.5,
    null
   ],
   [
    35.5,
    -60.0,
    null
   ],
   [
    40.0,
    -55.0,
    null
   ]
  ],
  "track": "approximate reconstruction"
 },
 {
  "id": "galveston-1900",
  "photos": [{"src": "/assets/history/hurricane/galveston-1900-1.webp", "caption": "Galveston homes reduced to timber", "credit": "NOAA Photo Library / Public Domain"}, {"src": "/assets/history/hurricane/galveston-1900-2.webp", "caption": "Searching the wreckage for valuables", "credit": "Unknown photographer, 1900 / Public Domain"}, {"src": "/assets/history/hurricane/galveston-1900-3.webp", "caption": "A house tipped over on Avenue N", "credit": "Griffith and Griffith, Library of Congress / Public Domain"}],
  "name": "Great Galveston Hurricane",
  "sub": "Sep 8, 1900 · Galveston, Texas · Cat 4",
  "date": "August 27 – September 15, 1900 (landfall September 8)",
  "basin": "Atlantic",
  "areas": "Leeward Islands, south of Puerto Rico and Hispaniola, Cuba, Gulf of Mexico, Galveston and Texas, then the Plains, Great Lakes and Canada",
  "peak": "Category 4 · about 145 mph (230 km/h)",
  "peakCat": 4,
  "peakMph": 145,
  "minMb": 936,
  "pressure": "936 mb at landfall",
  "deaths": "About 8,000–12,000 (deadliest U.S. natural disaster)",
  "damage": "About $20–35 million (1900 USD); about 3,600 homes destroyed",
  "surge": "8–15+ ft (2.4–4.6 m) over the whole island",
  "summary": "First seen east of the Windward Islands in late August, the storm crossed the Caribbean and Cuba as a tropical storm, then exploded over the warm Gulf of Mexico. It struck Galveston late on September 8 with winds near 140 mph and a surge that covered the island, whose highest ground was about 9 ft above sea level. The low wooden city was largely destroyed. The storm then curved north across Texas and the Plains and raced northeast over the Great Lakes into Canada. Galveston answered with its seawall and by raising the whole city.",
  "landfall": {
   "lat": 29.1,
   "lon": -95.1,
   "place": "Galveston Island, Texas",
   "date": "September 8–9, 1900",
   "cat": 4,
   "mph": 140,
   "mb": 936,
   "fwdMph": 12,
   "heading": 299,
   "surgeM": 4.6
  },
  "lfIndex": 27,
  "route": [
   [
    15.0,
    -42.1,
    35
   ],
   [
    15.3,
    -44.7,
    35
   ],
   [
    15.6,
    -46.6,
    35
   ],
   [
    16.0,
    -49.1,
    35
   ],
   [
    16.3,
    -51.4,
    35
   ],
   [
    16.5,
    -53.7,
    40
   ],
   [
    16.8,
    -56.6,
    40
   ],
   [
    17.0,
    -59.3,
    45
   ],
   [
    17.1,
    -61.9,
    45
   ],
   [
    17.3,
    -64.7,
    45
   ],
   [
    17.5,
    -66.4,
    45
   ],
   [
    17.7,
    -68.3,
    45
   ],
   [
    18.3,
    -70.3,
    40
   ],
   [
    19.0,
    -72.3,
    35
   ],
   [
    19.5,
    -74.1,
    35
   ],
   [
    20.0,
    -76.0,
    35
   ],
   [
    20.6,
    -77.2,
    35
   ],
   [
    21.3,
    -78.3,
    35
   ],
   [
    22.0,
    -79.5,
    35
   ],
   [
    23.0,
    -80.7,
    45
   ],
   [
    24.1,
    -82.3,
    60
   ],
   [
    25.5,
    -84.1,
    75
   ],
   [
    26.5,
    -86.2,
    95
   ],
   [
    27.0,
    -88.7,
    115
   ],
   [
    27.4,
    -90.6,
    125
   ],
   [
    27.8,
    -92.4,
    120
   ],
   [
    28.9,
    -94.7,
    120
   ],
   [
    29.1,
    -95.1,
    120
   ],
   [
    31.0,
    -96.9,
    65
   ],
   [
    33.4,
    -97.8,
    45
   ],
   [
    36.0,
    -97.6,
    35
   ],
   [
    38.8,
    -96.5,
    30
   ],
   [
    41.5,
    -92.4,
    40
   ],
   [
    43.4,
    -84.2,
    55
   ],
   [
    45.2,
    -74.5,
    65
   ],
   [
    47.5,
    -64.0,
    65
   ],
   [
    49.7,
    -53.9,
    65
   ],
   [
    51.4,
    -46.2,
    55
   ],
   [
    53.0,
    -40.0,
    45
   ],
   [
    55.3,
    -34.6,
    45
   ],
   [
    58.2,
    -30.0,
    40
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "mitch-1998",
  "photos": [{"src": "/assets/history/hurricane/mitch-1998-1.webp", "caption": "Damage in Tegucigalpa, Honduras", "credit": "USGS / Public Domain"}, {"src": "/assets/history/hurricane/mitch-1998-2.webp", "caption": "Casita volcano mudslide, Nicaragua", "credit": "USGS / Public Domain"}, {"src": "/assets/history/hurricane/mitch-1998-3.webp", "caption": "A bridge wrecked by floodwater in Honduras", "credit": "USGS / Public Domain"}],
  "name": "Hurricane Mitch",
  "sub": "Oct–Nov 1998 · Honduras & Nicaragua · Cat 5",
  "date": "October 22 – November 5, 1998",
  "basin": "Atlantic",
  "areas": "Western Caribbean, Swan Islands, Honduras, Nicaragua, Guatemala, El Salvador, the Yucatán and South Florida",
  "peak": "Category 5 · 180 mph (285 km/h)",
  "peakCat": 5,
  "peakMph": 180,
  "minMb": 905,
  "pressure": "905 mb (October 26)",
  "deaths": "About 11,000–19,000 (with thousands missing)",
  "damage": "About $6+ billion (1998 USD)",
  "surge": "Moderate on the coast; the killer was rain, up to 75+ in (1,900 mm)",
  "summary": "Mitch formed in the southwestern Caribbean and rapidly became a Category 5 with 180 mph winds. It then slowed to a crawl off Honduras, drifted ashore on October 29 as a weaker hurricane and stalled over Central America for days. Rainfall of up to 75 inches set off floods and mudslides that buried whole villages in Honduras and Nicaragua. The remnants crossed the Bay of Campeche and the Yucatán and reached South Florida as a tropical storm on November 5. It is the deadliest Atlantic hurricane since 1780.",
  "landfall": {
   "lat": 15.9,
   "lon": -85.7,
   "place": "North coast of Honduras",
   "date": "October 29, 1998",
   "cat": 1,
   "mph": 80,
   "mb": 987,
   "fwdMph": 5,
   "heading": 209,
   "surgeM": null
  },
  "lfIndex": 15,
  "route": [
   [
    11.6,
    -76.1,
    30
   ],
   [
    12.0,
    -77.9,
    30
   ],
   [
    11.8,
    -77.6,
    40
   ],
   [
    12.5,
    -77.8,
    45
   ],
   [
    13.4,
    -77.9,
    55
   ],
   [
    14.5,
    -77.9,
    75
   ],
   [
    15.5,
    -78.4,
    100
   ],
   [
    16.2,
    -79.6,
    115
   ],
   [
    16.4,
    -81.0,
    130
   ],
   [
    16.6,
    -82.6,
    145
   ],
   [
    17.2,
    -83.8,
    155
   ],
   [
    17.1,
    -85.0,
    150
   ],
   [
    16.6,
    -85.6,
    140
   ],
   [
    16.3,
    -85.6,
    115
   ],
   [
    16.2,
    -85.8,
    85
   ],
   [
    15.9,
    -85.7,
    70
   ],
   [
    15.6,
    -85.7,
    55
   ],
   [
    15.2,
    -86.1,
    45
   ],
   [
    14.7,
    -87.0,
    45
   ],
   [
    14.5,
    -88.5,
    35
   ],
   [
    14.6,
    -90.0,
    30
   ],
   [
    14.9,
    -91.5,
    25
   ],
   [
    16.3,
    -92.7,
    20
   ],
   [
    17.9,
    -93.4,
    20
   ],
   [
    19.2,
    -93.4,
    20
   ],
   [
    19.4,
    -92.1,
    25
   ],
   [
    20.0,
    -90.6,
    35
   ],
   [
    20.1,
    -90.5,
    35
   ],
   [
    21.8,
    -88.2,
    40
   ],
   [
    24.8,
    -84.8,
    45
   ],
   [
    26.2,
    -81.9,
    55
   ],
   [
    26.6,
    -81.3,
    55
   ],
   [
    30.0,
    -75.0,
    50
   ],
   [
    35.0,
    -68.0,
    50
   ],
   [
    39.0,
    -58.0,
    50
   ],
   [
    42.5,
    -47.5,
    50
   ],
   [
    46.5,
    -36.5,
    60
   ],
   [
    50.0,
    -25.0,
    60
   ],
   [
    55.5,
    -14.5,
    60
   ],
   [
    61.0,
    -10.0,
    60
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "katrina-2005",
  "photos": [{"src": "/assets/history/hurricane/katrina-2005-1.webp", "caption": "Flooded New Orleans neighborhoods", "credit": "Cmdr. Mark Moran, NOAA / Public Domain"}, {"src": "/assets/history/hurricane/katrina-2005-2.webp", "caption": "Destroyed businesses in Long Beach, Mississippi", "credit": "Mark Wolfe, FEMA / Public Domain"}, {"src": "/assets/history/hurricane/katrina-2005-3.webp", "caption": "Fallen water tower in Buras, Louisiana", "credit": "U.S. EPA / Public Domain"}],
  "name": "Hurricane Katrina",
  "sub": "Aug 29, 2005 · Louisiana & Mississippi · Cat 5 peak",
  "date": "August 23–30, 2005",
  "basin": "Atlantic",
  "areas": "Bahamas, South Florida, Gulf of Mexico, southeast Louisiana and New Orleans, Mississippi and Alabama coast",
  "peak": "Category 5 · 175 mph (280 km/h) over the Gulf",
  "peakCat": 5,
  "peakMph": 175,
  "minMb": 902,
  "pressure": "902 mb (August 28)",
  "deaths": "About 1,200–1,800 (direct and indirect)",
  "damage": "About $125 billion (2005 USD)",
  "surge": "Up to about 28 ft (8.5 m) on the Mississippi coast",
  "summary": "Katrina formed near the Bahamas, crossed South Florida as a Category 1, then grew into a huge Category 5 over the warm Gulf of Mexico. It came ashore on August 29 as a Category 3, first near Buras, Louisiana, then at the Louisiana–Mississippi border. Its giant surge wiped out much of the Mississippi coast, and levee and floodwall failures left about 80% of New Orleans underwater. It is the costliest U.S. hurricane on record.",
  "landfall": {
   "lat": 30.2,
   "lon": -89.6,
   "place": "Louisiana–Mississippi border (Pearl River)",
   "date": "August 29, 2005",
   "cat": 3,
   "mph": 120,
   "mb": 928,
   "fwdMph": 15,
   "heading": 353,
   "surgeM": 8.5
  },
  "lfIndex": 14,
  "route": [
   [
    23.4,
    -75.7,
    30
   ],
   [
    24.5,
    -76.5,
    35
   ],
   [
    26.0,
    -77.7,
    45
   ],
   [
    26.2,
    -79.0,
    55
   ],
   [
    26.0,
    -80.1,
    70
   ],
   [
    25.9,
    -80.3,
    70
   ],
   [
    25.1,
    -82.0,
    75
   ],
   [
    24.6,
    -83.3,
    90
   ],
   [
    24.4,
    -84.7,
    100
   ],
   [
    24.8,
    -85.9,
    100
   ],
   [
    25.7,
    -87.7,
    145
   ],
   [
    27.2,
    -89.2,
    140
   ],
   [
    29.3,
    -89.6,
    110
   ],
   [
    29.5,
    -89.6,
    110
   ],
   [
    30.2,
    -89.6,
    105
   ],
   [
    32.6,
    -89.1,
    50
   ],
   [
    35.6,
    -88.0,
    30
   ],
   [
    38.6,
    -85.3,
    30
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "laborday-1935",
  "photos": [{"src": "/assets/history/hurricane/laborday-1935-1.webp", "caption": "Relief train derailed near Islamorada", "credit": "Unknown photographer, 1935 / Public Domain"}, {"src": "/assets/history/hurricane/laborday-1935-2.webp", "caption": "Wreckage in the Florida Keys", "credit": "Unknown photographer, 1935 / Public Domain"}, {"src": "/assets/history/hurricane/laborday-1935-3.webp", "caption": "The wrecked church at Islamorada", "credit": "Florida Keys Public Libraries (CC BY 2.0)"}],
  "name": "1935 Labor Day Hurricane",
  "sub": "Sep 2, 1935 · Florida Keys · Cat 5",
  "date": "August 29 – September 10, 1935 (landfall September 2)",
  "basin": "Atlantic",
  "areas": "Bahamas, the Upper Florida Keys (Islamorada, Long Key), Gulf coast of Florida, Georgia, the Carolinas and Virginia",
  "peak": "Category 5 · about 185 mph (295 km/h)",
  "peakCat": 5,
  "peakMph": 185,
  "minMb": 892,
  "pressure": "892 mb (lowest U.S. landfall on record)",
  "deaths": "About 400–600, many of them veterans in work camps",
  "damage": "About $6 million (1935 USD); the Overseas Railroad was destroyed",
  "surge": "About 18–20 ft (5.5–6 m) in the Upper Keys",
  "summary": "A small storm that formed near the Bahamas grew explosively in about a day and struck the Upper Florida Keys on Labor Day night at 892 mb, still the most intense U.S. landfall on record. Its surge swept a rescue train off the tracks and destroyed the work camps of military veterans building the Overseas Highway. It then curved up the Gulf side of Florida, came ashore again near Cedar Key and crossed Georgia and the Carolinas into the Atlantic.",
  "landfall": {
   "lat": 24.8,
   "lon": -80.8,
   "place": "Upper Florida Keys (Long Key – Islamorada)",
   "date": "September 2, 1935 (evening)",
   "cat": 5,
   "mph": 185,
   "mb": 892,
   "fwdMph": 10,
   "heading": 310,
   "surgeM": 5.5
  },
  "lfIndex": 10,
  "route": [
   [
    23.5,
    -69.3,
    25
   ],
   [
    24.1,
    -70.4,
    30
   ],
   [
    24.2,
    -71.4,
    30
   ],
   [
    24.1,
    -72.9,
    35
   ],
   [
    23.9,
    -74.5,
    40
   ],
   [
    23.7,
    -75.9,
    50
   ],
   [
    23.7,
    -77.3,
    65
   ],
   [
    23.7,
    -78.5,
    90
   ],
   [
    23.8,
    -79.5,
    120
   ],
   [
    24.6,
    -80.5,
    160
   ],
   [
    24.8,
    -80.8,
    160
   ],
   [
    25.7,
    -81.6,
    145
   ],
   [
    27.1,
    -82.8,
    115
   ],
   [
    28.4,
    -83.4,
    95
   ],
   [
    29.6,
    -83.4,
    85
   ],
   [
    29.9,
    -83.4,
    75
   ],
   [
    32.0,
    -82.5,
    55
   ],
   [
    34.6,
    -80.0,
    45
   ],
   [
    37.5,
    -75.1,
    65
   ],
   [
    39.8,
    -65.4,
    80
   ],
   [
    42.0,
    -55.0,
    80
   ],
   [
    44.2,
    -45.0,
    75
   ],
   [
    46.9,
    -35.2,
    75
   ],
   [
    50.2,
    -31.5,
    70
   ],
   [
    54.0,
    -31.2,
    70
   ],
   [
    56.5,
    -34.0,
    60
   ],
   [
    57.0,
    -39.0,
    50
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "camille-1969",
  "photos": [{"src": "/assets/history/hurricane/camille-1969-1.webp", "caption": "The Richelieu Apartments site after Camille", "credit": "NOAA / Public Domain"}, {"src": "/assets/history/hurricane/camille-1969-2.webp", "caption": "Large ships thrown ashore at Gulfport", "credit": "NOAA / Public Domain"}, {"src": "/assets/history/hurricane/camille-1969-3.webp", "caption": "Ruins of a gas station on the Mississippi coast", "credit": "NOAA / Public Domain"}],
  "name": "Hurricane Camille",
  "sub": "Aug 17, 1969 · Mississippi coast · Cat 5",
  "date": "August 14–22, 1969 (landfall late August 17)",
  "basin": "Atlantic",
  "areas": "Western Cuba, Gulf of Mexico, Mississippi coast (Bay St. Louis, Pass Christian), Louisiana, then Kentucky, West Virginia and Virginia",
  "peak": "Category 5 · about 175 mph (280 km/h)",
  "peakCat": 5,
  "peakMph": 175,
  "minMb": 900,
  "pressure": "900 mb at landfall",
  "deaths": "About 259 (including about 150 in the Virginia floods)",
  "damage": "About $1.4 billion (1969 USD)",
  "surge": "About 24 ft (7.5 m) at Pass Christian",
  "summary": "Camille formed near the Cayman Islands, crossed the western tip of Cuba and intensified fast in the Gulf of Mexico. It slammed into the Mississippi coast near midnight on August 17 as one of only a few Category 5 U.S. landfalls, with a 24 ft surge that leveled Pass Christian. Moving inland it weakened, then turned east and dumped up to 27 inches of rain on Nelson County, Virginia, causing deadly flash floods and landslides.",
  "landfall": {
   "lat": 30.3,
   "lon": -89.4,
   "place": "Bay St. Louis – Waveland, Mississippi",
   "date": "August 17–18, 1969",
   "cat": 5,
   "mph": 175,
   "mb": 900,
   "fwdMph": 15,
   "heading": 344,
   "surgeM": 7.5
  },
  "lfIndex": 10,
  "route": [
   [
    18.3,
    -79.7,
    30
   ],
   [
    18.8,
    -81.3,
    45
   ],
   [
    19.5,
    -82.7,
    55
   ],
   [
    20.6,
    -83.8,
    90
   ],
   [
    21.9,
    -84.3,
    95
   ],
   [
    22.3,
    -84.4,
    90
   ],
   [
    23.8,
    -86.0,
    130
   ],
   [
    25.2,
    -87.2,
    150
   ],
   [
    27.0,
    -88.3,
    140
   ],
   [
    29.4,
    -89.0,
    140
   ],
   [
    30.3,
    -89.4,
    150
   ],
   [
    32.0,
    -89.9,
    75
   ],
   [
    34.7,
    -90.0,
    35
   ],
   [
    37.0,
    -88.0,
    30
   ],
   [
    37.6,
    -84.0,
    25
   ],
   [
    37.2,
    -77.3,
    30
   ],
   [
    36.7,
    -73.6,
    50
   ],
   [
    37.1,
    -68.1,
    60
   ],
   [
    39.2,
    -61.8,
    55
   ],
   [
    43.0,
    -54.0,
    35
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "wilma-2005",
  "photos": [{"src": "/assets/history/hurricane/wilma-2005-1.webp", "caption": "Damaged homes in the Bahamas", "credit": "Iain Mill, Wikimedia Commons (CC BY-SA 2.0)"}, {"src": "/assets/history/hurricane/wilma-2005-2.webp", "caption": "Flooding in Key Haven, Florida", "credit": "Marc Averette, Wikimedia Commons (CC BY 3.0)"}, {"src": "/assets/history/hurricane/wilma-2005-3.webp", "caption": "Shattered glass facade in Fort Lauderdale", "credit": "Scott von Berg, Wikimedia Commons (CC BY-SA 2.0)"}],
  "name": "Hurricane Wilma",
  "sub": "Oct 2005 · Yucatán & South Florida · 882 mb",
  "date": "October 15–26, 2005",
  "basin": "Atlantic",
  "areas": "Jamaica, Cayman Islands, Cozumel and the Yucatán (Cancún), western Cuba, the Florida Keys and South Florida, Bahamas",
  "peak": "Category 5 · 185 mph (295 km/h)",
  "peakCat": 5,
  "peakMph": 185,
  "minMb": 882,
  "pressure": "882 mb (lowest Atlantic pressure on record)",
  "deaths": "About 52–87 (counts vary)",
  "damage": "About $22–27 billion (2005 USD)",
  "surge": "Up to about 8 ft (2.4 m) in southwest Florida",
  "summary": "Wilma deepened by a record 97 mb in 24 hours over the western Caribbean, bottoming out at 882 mb on October 19, the lowest pressure ever measured in the Atlantic. It hit Cozumel and the Yucatán as a Category 4 and stalled for about two days over Cancún. Then it raced northeast across the Gulf, struck southwest Florida as a Category 3 on October 24 and crossed the state to the Atlantic in about 4.5 hours, cutting power to about 6 million people.",
  "landfall": {
   "lat": 25.9,
   "lon": -81.7,
   "place": "Cape Romano, southwest Florida",
   "date": "October 24, 2005",
   "cat": 3,
   "mph": 120,
   "mb": 950,
   "fwdMph": 20,
   "heading": 51,
   "surgeM": 2.4
  },
  "lfIndex": 19,
  "route": [
   [
    17.6,
    -78.8,
    25
   ],
   [
    17.5,
    -79.2,
    30
   ],
   [
    17.4,
    -79.6,
    30
   ],
   [
    16.3,
    -79.7,
    40
   ],
   [
    15.8,
    -79.9,
    55
   ],
   [
    16.2,
    -80.3,
    65
   ],
   [
    16.6,
    -81.8,
    130
   ],
   [
    17.3,
    -82.8,
    160
   ],
   [
    17.9,
    -84.0,
    135
   ],
   [
    18.3,
    -85.2,
    130
   ],
   [
    19.1,
    -85.8,
    130
   ],
   [
    20.1,
    -86.4,
    125
   ],
   [
    20.6,
    -86.8,
    130
   ],
   [
    20.6,
    -86.8,
    120
   ],
   [
    20.8,
    -86.9,
    115
   ],
   [
    21.0,
    -87.1,
    100
   ],
   [
    21.6,
    -87.0,
    85
   ],
   [
    22.4,
    -86.1,
    85
   ],
   [
    24.0,
    -84.3,
    95
   ],
   [
    25.9,
    -81.7,
    105
   ],
   [
    26.2,
    -81.0,
    95
   ],
   [
    30.1,
    -76.0,
    110
   ],
   [
    36.8,
    -67.9,
    90
   ],
   [
    42.5,
    -60.0,
    60
   ],
   [
    45.0,
    -55.0,
    50
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "allen-1980",
  "photos": [{"src": "/assets/history/hurricane/allen-1980-1.webp", "caption": "Ruins on Corpus Christi Beach, Texas", "credit": "Jay Phagan, Wikimedia Commons (CC BY 2.0)"}, {"src": "/assets/history/hurricane/allen-1980-2.webp", "caption": "A building smashed off its foundation", "credit": "Jay Phagan, Wikimedia Commons (CC BY 2.0)"}, {"src": "/assets/history/hurricane/allen-1980-3.webp", "caption": "Del Mar Motel after the storm", "credit": "Jay Phagan, Wikimedia Commons (CC BY 2.0)"}],
  "name": "Hurricane Allen",
  "sub": "Aug 1980 · Caribbean to South Texas · 190 mph",
  "date": "July 31 – August 11, 1980",
  "basin": "Atlantic",
  "areas": "Windward Islands (St. Lucia), Haiti, Jamaica, the Cayman Islands, the Yucatán Channel and South Texas",
  "peak": "Category 5 · 190 mph (305 km/h)",
  "peakCat": 5,
  "peakMph": 190,
  "minMb": 899,
  "pressure": "899 mb (August 7)",
  "deaths": "About 269–281",
  "damage": "About $1.57 billion (1980 USD)",
  "surge": "About 12 ft (3.7 m) near Port Mansfield",
  "summary": "Allen crossed the entire Caribbean, reaching Category 5 three separate times and peaking at 190 mph, tied for the highest sustained winds in the Atlantic. It battered St. Lucia, the southwest tip of Haiti and Jamaica, threaded the Yucatán Channel and reached the Gulf of Mexico. It weakened before coming ashore on the sparsely populated South Texas coast as a Category 3, where its surge cut new channels through Padre Island.",
  "landfall": {
   "lat": 26.3,
   "lon": -97.4,
   "place": "Padre Island near Port Mansfield, Texas",
   "date": "August 9–10, 1980",
   "cat": 3,
   "mph": 115,
   "mb": 945,
   "fwdMph": 12,
   "heading": 302,
   "surgeM": 3.7
  },
  "lfIndex": 20,
  "route": [
   [
    11.0,
    -30.0,
    25
   ],
   [
    10.8,
    -34.3,
    30
   ],
   [
    10.7,
    -38.6,
    30
   ],
   [
    11.0,
    -42.8,
    35
   ],
   [
    11.9,
    -46.9,
    55
   ],
   [
    12.4,
    -51.4,
    65
   ],
   [
    12.8,
    -55.6,
    80
   ],
   [
    13.3,
    -59.1,
    110
   ],
   [
    14.0,
    -63.0,
    125
   ],
   [
    14.8,
    -66.7,
    140
   ],
   [
    15.9,
    -70.5,
    155
   ],
   [
    17.8,
    -73.8,
    140
   ],
   [
    19.2,
    -78.0,
    115
   ],
   [
    20.1,
    -81.9,
    135
   ],
   [
    21.0,
    -84.8,
    155
   ],
   [
    22.2,
    -87.9,
    155
   ],
   [
    23.4,
    -90.5,
    115
   ],
   [
    24.5,
    -93.0,
    145
   ],
   [
    25.2,
    -95.4,
    140
   ],
   [
    25.8,
    -96.8,
    110
   ],
   [
    26.3,
    -97.4,
    100
   ],
   [
    26.7,
    -98.1,
    85
   ],
   [
    27.7,
    -99.8,
    60
   ],
   [
    28.5,
    -101.9,
    30
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "okeechobee-1928",
  "photos": [{"src": "/assets/history/hurricane/okeechobee-1928-1.webp", "caption": "Aftermath in South Florida", "credit": "NOAA / Public Domain"}, {"src": "/assets/history/hurricane/okeechobee-1928-2.webp", "caption": "Scenes of destruction from the 1928 hurricane", "credit": "Unknown photographers, 1928 / Public Domain"}, {"src": "/assets/history/hurricane/okeechobee-1928-3.webp", "caption": "A board driven through a palm tree in Puerto Rico", "credit": "NOAA Photo Library / Public Domain"}],
  "name": "1928 Okeechobee Hurricane",
  "sub": "Sep 1928 · Puerto Rico & Florida · Cat 5",
  "date": "September 6–21, 1928 (Florida landfall September 16)",
  "basin": "Atlantic",
  "areas": "Guadeloupe, the Virgin Islands, Puerto Rico, the Bahamas, Palm Beach and Lake Okeechobee, then Georgia, the Carolinas and Virginia",
  "peak": "Category 5 · 160 mph (260 km/h) at Puerto Rico",
  "peakCat": 5,
  "peakMph": 160,
  "minMb": 929,
  "pressure": "929 mb at the Florida landfall",
  "deaths": "About 2,500–4,000 (about 2,500 in Florida)",
  "damage": "About $100 million (1928 USD)",
  "surge": "About 10 ft (3 m) on the coast; 6–9 ft surge out of Lake Okeechobee",
  "summary": "This Cape Verde hurricane devastated Guadeloupe, then crossed Puerto Rico as a Category 5, where it is called San Felipe Segundo. It went on through the Bahamas and struck Palm Beach as a Category 4. Inland, its winds piled the water of Lake Okeechobee over a low mud dike and drowned thousands of people, many of them migrant farm workers, around Belle Glade. It remains the deadliest disaster in Florida history and led to the Herbert Hoover Dike.",
  "landfall": {
   "lat": 26.7,
   "lon": -80.0,
   "place": "Palm Beach, Florida",
   "date": "September 16, 1928",
   "cat": 4,
   "mph": 145,
   "mb": 929,
   "fwdMph": 15,
   "heading": 304,
   "surgeM": 3.0
  },
  "lfIndex": 22,
  "route": [
   [
    14.2,
    -17.0,
    30
   ],
   [
    14.0,
    -20.0,
    35
   ],
   [
    13.7,
    -23.2,
    45
   ],
   [
    13.5,
    -26.5,
    55
   ],
   [
    13.5,
    -30.0,
    60
   ],
   [
    13.7,
    -33.5,
    60
   ],
   [
    13.9,
    -37.0,
    60
   ],
   [
    14.2,
    -40.5,
    60
   ],
   [
    14.4,
    -44.0,
    60
   ],
   [
    14.7,
    -47.5,
    60
   ],
   [
    15.2,
    -50.9,
    70
   ],
   [
    15.8,
    -54.2,
    80
   ],
   [
    15.9,
    -57.3,
    95
   ],
   [
    16.0,
    -60.3,
    110
   ],
   [
    16.5,
    -62.6,
    130
   ],
   [
    17.5,
    -64.8,
    140
   ],
   [
    18.4,
    -66.9,
    120
   ],
   [
    19.4,
    -69.0,
    130
   ],
   [
    20.7,
    -70.8,
    135
   ],
   [
    22.2,
    -72.7,
    135
   ],
   [
    23.7,
    -75.0,
    135
   ],
   [
    25.3,
    -77.6,
    135
   ],
   [
    26.7,
    -80.0,
    125
   ],
   [
    27.8,
    -82.0,
    85
   ],
   [
    29.4,
    -82.0,
    70
   ],
   [
    31.1,
    -81.1,
    75
   ],
   [
    32.5,
    -80.3,
    75
   ],
   [
    33.8,
    -79.2,
    60
   ],
   [
    35.8,
    -77.5,
    70
   ],
   [
    38.0,
    -77.5,
    50
   ],
   [
    41.5,
    -79.0,
    35
   ],
   [
    45.5,
    -79.0,
    25
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "maria-2017",
  "photos": [{"src": "/assets/history/hurricane/maria-2017-1.webp", "caption": "Homes in ruin in Puerto Rico", "credit": "U.S. Customs and Border Protection / Public Domain"}, {"src": "/assets/history/hurricane/maria-2017-2.webp", "caption": "Roof damage across Roseau, Dominica", "credit": "UK DFID, Wikimedia Commons (CC BY 2.0)"}, {"src": "/assets/history/hurricane/maria-2017-3.webp", "caption": "The morning after Maria in Dominica", "credit": "Office of Roosevelt Skerrit / Public Domain"}],
  "name": "Hurricane Maria",
  "sub": "Sep 20, 2017 · Dominica & Puerto Rico · Cat 5",
  "date": "September 16 – October 2, 2017",
  "basin": "Atlantic",
  "areas": "Dominica, Guadeloupe, the Virgin Islands (St. Croix), Puerto Rico, the Dominican Republic, Turks and Caicos",
  "peak": "Category 5 · 175 mph (280 km/h)",
  "peakCat": 5,
  "peakMph": 175,
  "minMb": 908,
  "pressure": "908 mb (September 20)",
  "deaths": "About 2,900–3,000+ (official revised figure for Puerto Rico)",
  "damage": "About $90 billion (2017 USD)",
  "surge": "About 6–9 ft (1.8–2.7 m) in southeast Puerto Rico",
  "summary": "Maria grew from a tropical storm to a Category 5 in about 36 hours and struck Dominica with 165 mph winds on September 18. It then crossed near St. Croix and made landfall at Yabucoa, Puerto Rico, as a strong Category 4 on September 20, the strongest there since 1928. The entire island lost power, some areas for close to a year, and most of the deaths came in the months after the storm. Maria then passed the Dominican Republic and Turks and Caicos and curved out to sea.",
  "landfall": {
   "lat": 18.0,
   "lon": -65.9,
   "place": "Yabucoa, Puerto Rico",
   "date": "September 20, 2017",
   "cat": 4,
   "mph": 155,
   "mb": 920,
   "fwdMph": 10,
   "heading": 303,
   "surgeM": 2.7
  },
  "lfIndex": 9,
  "route": [
   [
    12.2,
    -49.7,
    30
   ],
   [
    12.4,
    -53.1,
    45
   ],
   [
    13.3,
    -55.7,
    60
   ],
   [
    14.0,
    -58.0,
    75
   ],
   [
    14.5,
    -59.7,
    100
   ],
   [
    15.3,
    -61.1,
    145
   ],
   [
    15.4,
    -61.3,
    145
   ],
   [
    16.1,
    -62.7,
    140
   ],
   [
    17.0,
    -64.3,
    150
   ],
   [
    18.0,
    -65.9,
    135
   ],
   [
    18.2,
    -66.2,
    115
   ],
   [
    19.0,
    -67.6,
    95
   ],
   [
    19.9,
    -68.8,
    100
   ],
   [
    20.8,
    -70.0,
    110
   ],
   [
    21.9,
    -70.9,
    110
   ],
   [
    23.7,
    -71.6,
    105
   ],
   [
    25.1,
    -72.1,
    100
   ],
   [
    26.6,
    -72.4,
    100
   ],
   [
    28.4,
    -72.8,
    95
   ],
   [
    29.7,
    -72.9,
    85
   ],
   [
    30.8,
    -73.0,
    70
   ],
   [
    32.0,
    -73.1,
    70
   ],
   [
    33.3,
    -73.1,
    65
   ],
   [
    34.4,
    -73.0,
    65
   ],
   [
    35.4,
    -72.8,
    65
   ],
   [
    36.6,
    -72.2,
    65
   ],
   [
    36.8,
    -70.0,
    60
   ],
   [
    36.9,
    -66.8,
    55
   ],
   [
    37.0,
    -62.0,
    50
   ],
   [
    38.1,
    -55.6,
    50
   ],
   [
    40.0,
    -48.8,
    50
   ],
   [
    42.2,
    -42.6,
    45
   ],
   [
    44.9,
    -35.5,
    45
   ],
   [
    47.5,
    -26.5,
    40
   ],
   [
    48.0,
    -17.0,
    30
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "andrew-1992",
  "photos": [{"src": "/assets/history/hurricane/andrew-1992-1.webp", "caption": "Destruction in Dade County, Florida", "credit": "NOAA / Public Domain"}, {"src": "/assets/history/hurricane/andrew-1992-2.webp", "caption": "Aerial view of flattened neighborhoods", "credit": "Bob Epstein, FEMA / Public Domain"}, {"src": "/assets/history/hurricane/andrew-1992-3.webp", "caption": "Dadeland Mobile Home Park after Andrew", "credit": "NOAA Photo Library / Public Domain"}],
  "name": "Hurricane Andrew",
  "sub": "Aug 24, 1992 · South Florida · Cat 5",
  "date": "August 16–28, 1992",
  "basin": "Atlantic",
  "areas": "Northern Bahamas (Eleuthera), Homestead and South Miami-Dade, the Everglades, then south-central Louisiana",
  "peak": "Category 5 · 165 mph (270 km/h)",
  "peakCat": 5,
  "peakMph": 165,
  "minMb": 922,
  "pressure": "922 mb at the Florida landfall",
  "deaths": "About 65 (26 direct)",
  "damage": "About $27 billion (1992 USD), a record at the time",
  "surge": "About 17 ft (5.2 m) in Biscayne Bay",
  "summary": "Andrew struggled for days as a weak tropical storm, then rapidly intensified near the Bahamas. It struck Eleuthera and then Homestead, Florida, before dawn on August 24 as a compact Category 5. Its winds destroyed or damaged more than 125,000 homes and flattened Homestead Air Force Base. Andrew crossed the Everglades into the Gulf and made a second landfall in Louisiana as a Category 3. It led to much stronger Florida building codes.",
  "landfall": {
   "lat": 25.5,
   "lon": -80.3,
   "place": "Homestead, South Miami-Dade, Florida",
   "date": "August 24, 1992",
   "cat": 5,
   "mph": 165,
   "mb": 922,
   "fwdMph": 18,
   "heading": 273,
   "surgeM": 5.2
  },
  "lfIndex": 18,
  "route": [
   [
    11.2,
    -37.4,
    30
   ],
   [
    12.3,
    -42.0,
    35
   ],
   [
    13.6,
    -46.2,
    40
   ],
   [
    14.6,
    -49.9,
    45
   ],
   [
    16.3,
    -53.5,
    45
   ],
   [
    18.0,
    -56.9,
    45
   ],
   [
    19.8,
    -59.3,
    40
   ],
   [
    21.7,
    -60.7,
    40
   ],
   [
    23.2,
    -62.4,
    45
   ],
   [
    24.4,
    -64.2,
    50
   ],
   [
    25.3,
    -65.9,
    55
   ],
   [
    25.8,
    -68.3,
    80
   ],
   [
    25.6,
    -71.1,
    110
   ],
   [
    25.4,
    -74.2,
    145
   ],
   [
    25.4,
    -76.6,
    140
   ],
   [
    25.4,
    -77.5,
    125
   ],
   [
    25.4,
    -77.8,
    130
   ],
   [
    25.5,
    -80.2,
    145
   ],
   [
    25.5,
    -80.3,
    145
   ],
   [
    25.6,
    -81.2,
    115
   ],
   [
    26.2,
    -85.0,
    115
   ],
   [
    27.2,
    -88.2,
    120
   ],
   [
    28.5,
    -90.5,
    125
   ],
   [
    29.6,
    -91.5,
    100
   ],
   [
    30.1,
    -91.7,
    80
   ],
   [
    31.5,
    -91.1,
    35
   ],
   [
    32.8,
    -89.6,
    30
   ],
   [
    34.4,
    -86.7,
    20
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "patricia-2015",
  "photos": [{"src": "/assets/history/hurricane/patricia-2015-1.webp", "caption": "Coastal damage in Colima, Mexico", "credit": "Presidencia de la Republica Mexicana (CC BY 2.0)"}, {"src": "/assets/history/hurricane/patricia-2015-2.webp", "caption": "Bulk carrier Los Llanitos grounded in Jalisco", "credit": "SEMARNAT / Public Domain"}, {"src": "/assets/history/hurricane/patricia-2015-3.webp", "caption": "Patricia near peak strength, seen from space", "credit": "NASA Terra MODIS / Public Domain"}],
  "name": "Hurricane Patricia",
  "sub": "Oct 23, 2015 · Jalisco, Mexico · 215 mph",
  "date": "October 20–24, 2015",
  "basin": "Eastern Pacific",
  "areas": "Eastern Pacific south of Mexico, then the Jalisco coast near Cuixmala and inland across Mexico",
  "peak": "Category 5 · 215 mph (345 km/h), the highest sustained winds measured on the planet",
  "peakCat": 5,
  "peakMph": 215,
  "minMb": 872,
  "pressure": "872 mb (lowest in the Western Hemisphere)",
  "deaths": "About 13",
  "damage": "About $460–480 million (2015 USD)",
  "surge": "Not well measured; the landfall coast was thinly populated",
  "summary": "Patricia intensified at a record rate, from a tropical storm to 215 mph in about 24 hours, the strongest sustained winds ever measured by aircraft anywhere. It weakened quickly before hitting a sparsely populated stretch of the Jalisco coast as a Category 4 on the evening of October 23. The small core missed the cities of Manzanillo and Puerto Vallarta, and early evacuations kept the toll low. Its moisture later fed heavy flooding in Texas.",
  "landfall": {
   "lat": 19.4,
   "lon": -105.0,
   "place": "Cuixmala, Jalisco, Mexico",
   "date": "October 23, 2015",
   "cat": 4,
   "mph": 150,
   "mb": 932,
   "fwdMph": 14,
   "heading": 15,
   "surgeM": null
  },
  "lfIndex": 7,
  "route": [
   [
    13.3,
    -94.2,
    30
   ],
   [
    13.1,
    -95.1,
    35
   ],
   [
    12.9,
    -97.4,
    40
   ],
   [
    13.4,
    -100.1,
    60
   ],
   [
    14.6,
    -103.1,
    90
   ],
   [
    15.8,
    -104.9,
    150
   ],
   [
    17.3,
    -105.6,
    185
   ],
   [
    19.4,
    -105.0,
    130
   ],
   [
    19.6,
    -104.9,
    110
   ],
   [
    23.2,
    -102.3,
    25
   ]
  ],
  "track": "NOAA HURDAT2 best track"
 },
 {
  "id": "bhola-1970",
  "photos": [{"src": "/assets/history/hurricane/bhola-1970-1.webp", "caption": "The Bhola cyclone over the Bay of Bengal, seen from space", "credit": "NOAA / Public Domain"}],
  "name": "1970 Bhola Cyclone",
  "sub": "Nov 12, 1970 · Bay of Bengal · deadliest cyclone",
  "date": "November 8–13, 1970",
  "basin": "North Indian Ocean (Bay of Bengal)",
  "areas": "Bay of Bengal, the Ganges Delta coast and offshore islands of East Pakistan (now Bangladesh), Bhola and Hatiya, and West Bengal",
  "peak": "Category 4 equivalent · about 150 mph (240 km/h) 1-minute winds (115 mph 3-minute)",
  "peakCat": 4,
  "peakMph": 150,
  "minMb": 960,
  "pressure": "About 960 mb",
  "deaths": "About 300,000–500,000 (deadliest tropical cyclone on record)",
  "damage": "About $86 million (1970 USD)",
  "surge": "Up to about 35 ft (10.6 m) over the delta islands",
  "summary": "The cyclone formed over the central Bay of Bengal and moved north, then turned northeast and struck the Ganges Delta at night on November 12, at high tide. A wall of water swept over the low, crowded offshore islands such as Bhola and Hatiya, killing at least 300,000 people, possibly half a million. The weak relief response fed the anger that led to the war in which Bangladesh won independence in 1971, and to its cyclone shelters and warning system.",
  "landfall": {
   "lat": 21.9,
   "lon": 89.9,
   "place": "Ganges Delta coast, East Pakistan (Bangladesh)",
   "date": "November 12, 1970 (night)",
   "cat": 4,
   "mph": 150,
   "mb": 960,
   "fwdMph": 15,
   "heading": 35,
   "surgeM": 10.0
  },
  "lfIndex": 10,
  "route": [
   [
    12.3,
    86.3,
    null
   ],
   [
    12.8,
    86.4,
    null
   ],
   [
    13.4,
    86.4,
    null
   ],
   [
    13.9,
    86.5,
    null
   ],
   [
    14.4,
    86.7,
    null
   ],
   [
    15.2,
    87.2,
    null
   ],
   [
    16.3,
    87.4,
    null
   ],
   [
    17.8,
    87.5,
    null
   ],
   [
    19.1,
    87.8,
    null
   ],
   [
    21.2,
    89.1,
    null
   ],
   [
    21.9,
    89.9,
    130
   ],
   [
    22.8,
    91.4,
    null
   ]
  ],
  "track": "IBTrACS best track"
 },
 {
  "id": "nargis-2008",
  "photos": [{"src": "/assets/history/hurricane/nargis-2008-1.webp", "caption": "A home destroyed in Yangon (Rangoon), Myanmar", "credit": "U.S. Department of State / Public Domain"}, {"src": "/assets/history/hurricane/nargis-2008-2.webp", "caption": "Wind and rain damage in Myanmar, May 3, 2008", "credit": "Mohd Nor Azmil Abdul Rahman (CC BY 2.0)"}, {"src": "/assets/history/hurricane/nargis-2008-3.webp", "caption": "Destruction along a road near Yangon", "credit": "U.S. Department of State / Public Domain"}],
  "name": "Cyclone Nargis",
  "sub": "May 2, 2008 · Irrawaddy Delta, Myanmar · Cat 4",
  "date": "April 27 – May 3, 2008",
  "basin": "North Indian Ocean (Bay of Bengal)",
  "areas": "Bay of Bengal, the Irrawaddy (Ayeyarwady) Delta, Labutta and Bogale, Yangon, then toward the Thai border",
  "peak": "Category 4 equivalent · about 135 mph (215 km/h) 1-minute winds",
  "peakCat": 4,
  "peakMph": 135,
  "minMb": 937,
  "pressure": "937 mb (962 mb by the Indian agency)",
  "deaths": "About 138,000 (138,373 dead and missing)",
  "damage": "About $13–15 billion (2008 USD)",
  "surge": "About 12–16 ft (3.5–5 m), pushing up to 25 mi (40 km) inland",
  "summary": "Nargis drifted in the central Bay of Bengal for days, then turned east and rapidly intensified just before striking the low Irrawaddy Delta on May 2. It moved along the delta rather than across it, so its surge flooded village after village; Labutta Township alone lost about 80,000 people. The storm then passed over Yangon. It is the worst natural disaster in Myanmar's recorded history.",
  "landfall": {
   "lat": 16.0,
   "lon": 94.45,
   "place": "Irrawaddy Delta, Myanmar",
   "date": "May 2, 2008",
   "cat": 4,
   "mph": 135,
   "mb": 937,
   "fwdMph": 12,
   "heading": 87,
   "surgeM": 4.0
  },
  "lfIndex": 14,
  "route": [
   [
    10.5,
    90.3,
    20
   ],
   [
    10.7,
    88.7,
    20
   ],
   [
    11.5,
    87.9,
    20
   ],
   [
    11.6,
    86.7,
    25
   ],
   [
    12.1,
    86.2,
    35
   ],
   [
    12.9,
    85.6,
    55
   ],
   [
    13.0,
    85.4,
    70
   ],
   [
    13.2,
    85.6,
    75
   ],
   [
    13.8,
    85.9,
    70
   ],
   [
    14.2,
    86.4,
    70
   ],
   [
    14.8,
    87.3,
    65
   ],
   [
    15.6,
    88.5,
    65
   ],
   [
    16.0,
    90.6,
    100
   ],
   [
    15.9,
    92.6,
    110
   ],
   [
    16.0,
    94.45,
    117
   ],
   [
    16.0,
    94.5,
    115
   ],
   [
    16.7,
    96.0,
    70
   ],
   [
    18.3,
    97.6,
    40
   ],
   [
    20.8,
    98.5,
    25
   ]
  ],
  "track": "IBTrACS best track"
 },
 {
  "id": "tip-1979",
  "photos": [{"src": "/assets/history/hurricane/tip-1979-1.webp", "caption": "Tip at record peak strength, October 12, 1979", "credit": "NOAA / Public Domain"}, {"src": "/assets/history/hurricane/tip-1979-2.webp", "caption": "Flooding in Tottori, Japan", "credit": "Japan MLIT (CC BY 4.0)"}, {"src": "/assets/history/hurricane/tip-1979-3.webp", "caption": "Riverbank erosion on the Sendai River, Tottori", "credit": "Japan MLIT (CC BY 4.0)"}],
  "name": "Super Typhoon Tip",
  "sub": "Oct 1979 · Western Pacific · 870 mb record",
  "date": "October 4–24, 1979 (Japan landfall October 19)",
  "basin": "Western Pacific",
  "areas": "Micronesia, near Guam, the Philippine Sea, Okinawa, then Wakayama and Honshu, Japan",
  "peak": "Category 5 · about 190 mph (305 km/h) 1-minute winds",
  "peakCat": 5,
  "peakMph": 190,
  "minMb": 870,
  "pressure": "870 mb (lowest sea-level pressure on record anywhere)",
  "deaths": "About 99",
  "damage": "About $480 million (1979 USD)",
  "surge": "Minor in Japan; the danger was rain and landslides",
  "summary": "Tip formed near Pohnpei, passed south of Guam and exploded into the most intense tropical cyclone ever measured, reaching 870 mb on October 12. Its winds covered a circle about 1,380 miles (2,220 km) across, the largest storm on record, nearly half the size of the contiguous U.S. It weakened over cooler water, raced northeast and came ashore in southern Japan as a typhoon on October 19, where floods and landslides killed dozens and a fire at a Marine camp killed 13 more.",
  "landfall": {
   "lat": 33.85,
   "lon": 135.15,
   "place": "Wakayama, southern Honshu, Japan",
   "date": "October 19, 1979",
   "cat": 1,
   "mph": 80,
   "mb": 965,
   "fwdMph": 35,
   "heading": 37,
   "surgeM": null
  },
  "lfIndex": 31,
  "route": [
   [
    6.3,
    154.1,
    20
   ],
   [
    5.7,
    153.3,
    25
   ],
   [
    5.5,
    154.5,
    25
   ],
   [
    6.4,
    154.4,
    30
   ],
   [
    7.3,
    153.3,
    35
   ],
   [
    7.7,
    152.9,
    35
   ],
   [
    7.7,
    152.3,
    40
   ],
   [
    6.4,
    151.8,
    40
   ],
   [
    7.7,
    152.1,
    40
   ],
   [
    9.8,
    150.6,
    45
   ],
   [
    12.1,
    147.8,
    50
   ],
   [
    12.8,
    144.3,
    60
   ],
   [
    13.1,
    142.5,
    80
   ],
   [
    13.7,
    141.0,
    90
   ],
   [
    14.2,
    139.5,
    130
   ],
   [
    15.1,
    139.3,
    140
   ],
   [
    16.4,
    138.3,
    160
   ],
   [
    16.9,
    137.2,
    165
   ],
   [
    16.7,
    136.2,
    145
   ],
   [
    16.7,
    135.3,
    125
   ],
   [
    17.0,
    134.0,
    125
   ],
   [
    17.3,
    132.5,
    125
   ],
   [
    18.1,
    130.9,
    125
   ],
   [
    18.6,
    129.8,
    125
   ],
   [
    19.4,
    129.2,
    120
   ],
   [
    20.5,
    128.6,
    110
   ],
   [
    21.5,
    128.1,
    100
   ],
   [
    23.0,
    127.8,
    95
   ],
   [
    25.0,
    127.9,
    90
   ],
   [
    28.4,
    130.1,
    75
   ],
   [
    33.3,
    134.6,
    70
   ],
   [
    33.85,
    135.15,
    70
   ],
   [
    41.0,
    143.6,
    50
   ]
  ],
  "track": "IBTrACS best track"
 }
];
})(typeof window !== "undefined" ? window : globalThis);
