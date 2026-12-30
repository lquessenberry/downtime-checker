# Feature catalog: GlobalStatus.app vs QuietEarth.us

> **PROPOSED, awaiting Lee's sign-off.** Nothing in this document changes any layer, package, gating rule or landing page. It is a proposal for where each feature is marketed and which ad network it runs under.

Companion data: [feature-catalog.csv](feature-catalog.csv) (one row per catalog entry, with the reasoning for each split). Related design: [multisite-architecture.md](multisite-architecture.md). Source Page: https://cursor.com/canvas/store-39f2793d-56f3-480d-b967-0e5261d16424/3c973bb9-5aa6-42c7-81af-afdc05aa3278

## Ownership

- All layers, add-ons and data for both GlobalStatus.app and QuietEarth.us come from **Will Casey**.
- Marketing and the CMS come from **Lee**.
- The CMS only packages, markets and gates Will's work. It does not alter Will's layers, his landing pages, or what any package contains.

## Catalog model

- Every feature in the app is an add-on or part of a bundle: globe layers, data plots, simulators, historic and novelty maps, and flat-earther fun.
- Features may be segmented and marketed differently per advertiser.
- The clean break is that **QuietEarth carries what AdSense won't touch**, so revenue is diversified across two ad networks and two tones.

## Sources

- App code: branch `origin/feat/globalstatus-prod`, `globalstatus/` (sidebar in `index.html`, `extra-layers-registry.js`, `community-layers.js`, `live-cams.js`, `sdr-popup.js`, simulators, tools).
- Current packages: `cms/web/modules/custom/gs_auth/src/Packages.php` on `stage/cms` (commit 910750e).
- Only features that exist in Will's code are listed. Nothing was invented.

## Split counts

| Proposed home | Rows |
| --- | ---: |
| GlobalStatus | 279 |
| QuietEarth | 22 |
| Both | 53 |
| Lee to decide | 26 |
| **Total** | **380** |

The 380 rows cover 638 individual toggles and options. Repeated near-identical toggles are grouped: the 222 NASA GIBS satellite layers are 13 family rows, the 32 EUMETSAT Meteosat products are one row, and the 8 USGS earthquake windows are one row.

Counts by category:

| Category | GlobalStatus | QuietEarth | Both | Lee to decide | Rows |
| --- | ---: | ---: | ---: | ---: | ---: |
| Simulator | 0 | 2 | 8 | 1 | 11 |
| Historic map | 51 | 3 | 29 | 1 | 84 |
| Layer | 114 | 15 | 5 | 3 | 137 |
| Data plot | 90 | 2 | 7 | 12 | 111 |
| Novelty map | 2 | 0 | 4 | 4 | 10 |
| Tool | 22 | 0 | 0 | 4 | 26 |
| Flat-earth / fun | 0 | 0 | 0 | 1 | 1 |

How to read the homes:

- **GlobalStatus**: AdSense-safe, general audience.
- **QuietEarth**: carries what AdSense won't touch (shocking or violent content, dangerous or derogatory content, sensitive surveillance or crime content).
- **Both**: safe on GlobalStatus and also a natural second home on QuietEarth, so it can be offered on both for the second ad network.
- **Lee to decide**: could not be called from the code alone.

## Reasoning per category

The reasoning below is **our reading of Google's AdSense publisher content policy, not an official review**. AdSense may judge any page differently. The recurring policy concerns are shocking or violent content, dangerous or derogatory content, sensitive surveillance or crime content, and unauthorized monitoring.

- **Simulator** (11 rows): The Nuke Simulator and the Chemical & Biological Weapons Simulator go to QuietEarth: mass-casualty or weapon-agent framing. The eight natural-hazard simulators are Both: illustrative public-safety education, with the full casualty readout better suited to QuietEarth. The Disease Simulator is Lee to decide.
- **Historic map** (84 rows): Ruins, expeditions, shipwrecks and history pins are GlobalStatus. War history, nuclear accident history, and aviation and rail crash history are Both. Nuclear test sites, the nuclear-armed states pins and the Hibakusha pack go to QuietEarth. MH17 is Lee to decide.
- **Layer** (137 rows): Most layers are factual agency, transport, infrastructure or space data and go to GlobalStatus. The surveillance group (ALPR, CCTV and the EFF Atlas agency layers) and SCANNERS go to QuietEarth as sensitive surveillance and crime content. Speed and red-light cameras are fixed public points and mainstream driving content, so Both. Border crossing cameras are Both because of their sensitive immigration and security context. Local radio GPS units and utility meters are Lee to decide.
- **Data plot** (111 rows): Science, climate, civic, population and infrastructure plots are GlobalStatus. Weapons-system and drone-strike plots with casualties go to QuietEarth or Both. Firearms, militias, border and extremism-titled plots are Lee to decide.
- **Novelty map** (10 rows): Curiosity content (UFO, Bigfoot, Cities of the Dead, Raining Frogs) is Both, and the Duga and Utopia packs are GlobalStatus. HAARP, Irrational Environmental Engineering and STONEGHOST are Lee to decide.
- **Tool** (26 rows): Map utilities and most SDR workbench tabs are GlobalStatus. The Pagers, Devices, Bluetooth and Voice & Ham tabs are Lee to decide because they decode traffic that can tie to people or homes.
- **Flat-earth / fun** (1 row): No flat-earth feature exists in Will's code on this branch. The only related item is the 2D and 2.5D map view switch, an ordinary projection choice. Lee to decide.

Per-row reasoning is the `reason` column of the CSV and the table at the end of this document.

## The 26 Lee-to-decide items

| # | Feature | Category | App menu | Current package | Why it is undecided |
| ---: | --- | --- | --- | --- | --- |
| 1 | Disease Simulator | Simulator | SIMULATORS | none | CDC/WHO education, but 100+ pathogens with spread and casualty framing can trip harmful-claims or shocking flags. |
| 2 | USA GUN OWNERSHIP | Data plot | FIREARMS | none | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| 3 | GLOBAL GUN OWNERSHIP | Data plot | FIREARMS | none | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| 4 | USA CONCEALED CARRY RECIPROCITY | Data plot | FIREARMS | none | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| 5 | MILITIAS: NATIONAL GROUPS | Data plot | MILITIAS | none | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| 6 | MILITIAS: STATEWIDE GROUPS | Data plot | MILITIAS | none | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| 7 | MILITIAS: LOCAL GROUPS | Data plot | MILITIAS | none | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| 8 | MILITIAS: INACTIVE GROUPS | Data plot | MILITIAS | none | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| 9 | LOCAL RADIO GPS UNITS | Layer | SDR & MESH | Radio | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 10 | LOCAL UTILITY METERS | Layer | SDR & MESH | Radio | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 11 | SDR Workbench: Pagers (POCSAG decode) | Tool | SDR & MESH | none | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 12 | SDR Workbench: Devices (433 MHz ISM: tire sensors, key fobs, weather sensors, meters) | Tool | SDR & MESH | none | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 13 | SDR Workbench: Bluetooth | Tool | SDR & MESH | none | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 14 | SDR Workbench: Voice & Ham | Tool | SDR & MESH | none | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| 15 | 2D flat map and 2.5D Columbus view (view mode buttons) | Flat-earth / fun | VIEW PANEL | none | No flat-earth feature exists in the code; this is a normal 2D/2.5D projection switch. |
| 16 | Jails & Prisons | Layer | EMERGENCY SERVICES | Response | Crime-adjacent facility pins from public data; no individuals. |
| 17 | Global Irrational Environmental Engineering | Novelty map | EARTH & OCEANS | none | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| 18 | US-Mexico Border Tunnels | Data plot | GOVERNMENT & INFRASTRUCTURE | none | Politically charged immigration or border-crime topic; keep city-level and never targeted by race. |
| 19 | U.S. Border Immigration Crisis: Unaccompanied Minors (2014) | Data plot | GOVERNMENT & INFRASTRUCTURE | none | Politically charged immigration or border-crime topic; keep city-level and never targeted by race. |
| 20 | U.S. Violence in the Cause for a Purer Community | Data plot | GOVERNMENT & INFRASTRUCTURE | none | Title refers to violence for an extremist ideal; dangerous-or-derogatory risk depending on card copy. |
| 21 | Global HAARP and Ionospheric Heaters | Novelty map | POWER & COMMUNICATIONS | none | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| 22 | High-Frequency Active Auroral Research Program (HAARP) | Novelty map | POWER & COMMUNICATIONS | none | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| 23 | Global Five Eyes STONEGHOST Surveillance Network | Novelty map | CONFLICT & MILITARY | none | National-security or aerial surveillance mapping: sensitive surveillance topic. |
| 24 | UAV Drones over the USA | Data plot | CONFLICT & MILITARY | none | National-security or aerial surveillance mapping: sensitive surveillance topic. |
| 25 | Malaysia Airlines MH17 Shot Down by SA-11 Buk (2014) | Historic map | TRANSPORTATION | none | Shoot-down of a civilian airliner with victims: sensitive events and politically charged. |
| 26 | US State Firearm Policy: Permitless Carry Status | Data plot | FIREARMS | none | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |

Proposed default: these stay unlisted on both brands until Lee picks. Crime, surveillance and ALPR features stay county-level, never identify individuals and are never targeted by race.

## Decisions on new features (after the catalog)

### Crime category, including gang territories (Lee, Dec 14, 2026, 11:43 AM CT)

> **Decision (Dec 14):** gang territories and similarly edgy crime, gang or surveillance tools are QuietEarth add-ons; classroom-safe aggregate crime statistics can stay on GlobalStatus.

Will's planned Crime category (about 11 to 12 layers, not built yet, so not among the 380 rows): US crime index, violent, property, motor vehicle theft, global homicide, organized crime index, maritime piracy, city incidents, mass shootings, correctional facility and registry density, and gang territories. Lee: "We can move gang territories and other tools like that to quietearth."

| Feature | Proposed home | Constraints |
| --- | --- | --- |
| Gang territories | **QuietEarth add-on** | County-level only; no street or neighborhood shapes |
| Similarly edgy crime, gang or surveillance tools | **QuietEarth add-on** | County-level only |
| Classroom-safe aggregate crime statistics (for example US crime index, property, motor vehicle theft) | GlobalStatus (Lee: can stay) | County-level aggregates only |

Constraints that apply to all of them: county-level only, never identify individuals or addresses, never target or segment by race, registry data is **density only** (counts per county, never names or addresses), and **no AdSense** on those pages. Reasoning: QuietEarth carries what AdSense won't touch, which keeps the AdSense side clean. QuietEarth has no domain yet, so the QuietEarth-only items stay unlisted on GlobalStatus until the QuietEarth surface exists. Whether each in-between Crime layer counts as "classroom-safe" or "edgy" is Lee's call when Will ships them.

## Findings from the code

- **307 of 380 rows are in no CMS package**, including the Nuke Simulator and the Chemical & Biological Weapons Simulator (both proposed for QuietEarth), all live cams and all natural-hazard simulators. They are open today with no sign-in.
- **Dead Sky id**: the Sky package lists `ntsb-aviation-accidents`, which matches no layer in the `globalstatus/` code.
- **Gating gaps**: the data-URL gating list covers 10 of the 11 Atlas of Surveillance files; `video-analytics.json` is not listed. The speed-camera data file is not listed either, although speed cameras sit in the Response and Roads packages. Layers loaded straight from third parties are locked in the UI only.
- **Unwired endpoints**: `api/designations`, `api/violence`, `api/zones` and `api/claims` exist as JSON, but no layer or panel reads them, so they are not catalogued as features.
- **Placeholder add-ons**: the QuietEarth stub at `/quietearth` lists three subscriber-only placeholders (QuietEarth briefings, Night frame, Dossiers; `gs_auth` `Addons.php`). They are to be replaced by Will's real features.

## Ad rules

- AdSense never loads on QuietEarth.
- Ads are off by default.
- Manual fixed slots only, with no Auto Ads, vignettes or anchors, and only on `/tools`, `/demo` and `/wiki`.
- No ads on the globe, nuclear or memorial pages, `/l/*`, `/pricing`, or for paying members.

## Private features

Members learn about private features only after subscribing. Anything that cannot run alongside AdSense, or that is too edgy for a general audience, is offered only as an add-on to current subscribers and marketed by email drip, or goes to the darker twin app QuietEarth.

## Content rules

- NUKEMAP is credited as inspiration only, never in titles, headings, meta, FAQs or structured data, and no formulas are published. The Nuke Simulator is original code.
- Hiroshima and Nagasaki keep a memorial tone, never a selling point, on either brand.
- PyrateRadio mentions, wiki pages and sitemap entries stay as they are.
- Crime, surveillance and ALPR layers stay county-level, never identify individuals, never target by race.

## Full catalog with per-row reasoning

| Feature | Category | App menu | Data source | Current package | Proposed home | Reasoning |
| --- | --- | --- | --- | --- | --- | --- |
| Nuke Simulator | Simulator | SIMULATORS | Public civil-defense reports and historical records (own calculator, schematic rings) | none | QuietEarth | Mass-casualty depiction (shocking/sensitive events). App already runs no ads on nuclear pages. Memorial tone for Hiroshima and Nagasaki, never a selling point. (Picks a weapon preset or custom yield, blast rings (schematic), sound on/off, 33 weapon presets + 20 accident entries) |
| Disease Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Lee to decide | CDC/WHO education, but 100+ pathogens with spread and casualty framing can trip harmful-claims or shocking flags. (103 diseases; generic response zones and historical outbreaks (CDC, WHO)) |
| Chemical & Biological Weapons Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | QuietEarth | Chemical and biological weapon agents with casualty framing: dangerous and shocking flags. (51 chemical and 32 biological agents; generic protective-action zones (CDC, WHO, OPCW)) |
| Tornado Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (EF strength, path and speed, animated) |
| Asteroid Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (10 m to 1 km impactors, 5 presets, impact-point rings) |
| Volcano Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (VEI 2-7, 5 presets, wind-driven ash) |
| Wildfire Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (Start point, wind, fuel and slope; 1-72 h) |
| Hurricane Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (Click a coast and watch the storm surge) |
| Flood & Sea-Level Rise | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (Coastal window with a chosen water level) |
| Dam Break | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (Click above a valley and watch the water follow the slope) |
| Earthquake Simulator | Simulator | SIMULATORS | Public-education sources (CDC/WHO/OPCW, USGS, NOAA and others named on each panel) | none | Both | Illustrative public-safety sim; casualty readouts can read as shocking, so GlobalStatus keeps the framing and QuietEarth can carry the full readout. (18 presets, historical or future events, seismic waves) |
| Nuclear history sites and nuclear-armed states (pins) | Historic map | SIMULATORS | sims/nuclear.json: public-education pins; countries at country level only, no weapon locations | none | QuietEarth | Nuclear tests and survivor stories are sensitive events: QuietEarth, memorial tone, never a selling point. (4 site categories, 9 states; Hiroshima and Nagasaki keep a memorial tone) |
| LIVE AIR TRAFFIC | Layer | TRANSPORTATION | adsb.lol, ODbL 1.0 | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| AIRCRAFT EMERGENCIES | Layer | TRANSPORTATION | adsb.lol, ODbL 1.0 | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| GLOBAL MARITIME TRAFFIC | Layer | TRANSPORTATION | Open Waters AIS. Norwegian, Finnish, and AISHub positions are named on the map credit when those ships are in view. | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| GLOBAL AIRPORTS | Layer | TRANSPORTATION | OurAirports, public domain | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| FAA TFR | Layer | TRANSPORTATION | FAA Temporary Flight Restrictions | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| FLIGHT DELAYS | Layer | TRANSPORTATION | FAA National Airspace System Status | none | GlobalStatus | Public transport status from open feeds; no flagged category. |
| GLOBAL AIRPORT WEATHER | Layer | TRANSPORTATION | NOAA Aviation Weather Center | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| ISS POSITION | Layer | SPACE | wheretheiss.at | none | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| SATELLITES | Layer | SPACE | Orbits: CelesTrak. Positions: satellite.js | none | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| GLOBAL UPCOMING LAUNCHES | Layer | SPACE | The Space Devs Launch Library | Sky | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| AURORA / SPACE WEATHER | Layer | SPACE | NOAA SWPC (OVATION) | none | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| DAY / NIGHT | Layer | SPACE | Calculated on this page. | none | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| SUN MOON AND STARS | Layer | SPACE | Tycho Catalog Skymap (NASA/GSFC Scientific Visualization Studio), Cesium, Astronomy Engine (Don Cross, MIT), HYG Database (Astronomy Nexus, CC BY-SA 4.0), Western constellation lines (Stellarium sky cultures, CC BY-SA). | none | GlobalStatus | Astronomy and spaceflight data; family-safe. |
| GLOBAL WEATHER RADAR | Layer | WEATHER | RainViewer | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| US WEATHER ALERTS | Layer | WEATHER | NOAA National Weather Service | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| HURRICANES | Layer | WEATHER | NOAA National Hurricane Center | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GLOBAL EARTHQUAKES | Layer | NATURAL DISASTERS | USGS | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| VOLCANO ALERTS | Layer | NATURAL DISASTERS | USGS Volcano Hazards Program | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| TSUNAMI ALERTS | Layer | NATURAL DISASTERS | NOAA/NWS Tsunami Warning Centers (NTWC and PTWC) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GLOBAL WILDFIRES | Layer | NATURAL DISASTERS | NASA FIRMS (VIIRS), part of NASA EOSDIS | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GLOBAL DISASTERS | Layer | NATURAL DISASTERS | GDACS (EC JRC / UN OCHA) and NASA EONET | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| RIVER GAUGES IN FLOOD (US) | Layer | FLOODS & WATER | NOAA/NWS National Water Prediction Service | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| COASTAL WATER LEVELS (US) | Layer | FLOODS & WATER | NOAA CO-OPS Tides and Currents | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GLOBAL MAJOR DAMS | Layer | FLOODS & WATER | OpenStreetMap contributors | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| POWER OUTAGES | Layer | POWER & COMMUNICATIONS | U.S. Department of Energy and Oak Ridge National Laboratory, Outage Data Initiative Nationwide. County locations are U.S. Census centroids. | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| UNITED KINGDOM POWER OUTAGES | Layer | POWER & COMMUNICATIONS | UK Power Networks, Northern Powergrid, National Grid Electricity Distribution, Electricity North West, and SSEN | Sky | GlobalStatus | Public facility or infrastructure points; no individuals. |
| CANADA POWER OUTAGES | Layer | POWER & COMMUNICATIONS | Hydro-Québec and BC Hydro | Sky | GlobalStatus | Public facility or infrastructure points; no individuals. |
| AUSTRALIA POWER OUTAGES | Layer | POWER & COMMUNICATIONS | Essential Energy | Sky | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA INTERNET OUTAGES | Layer | POWER & COMMUNICATIONS | IODA, Georgia Tech (Internet Outage Detection and Analysis), and RIPE Atlas (RIPE NCC) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| GLOBAL INTERNET OUTAGES | Layer | POWER & COMMUNICATIONS | IODA, Georgia Tech (Internet Outage Detection and Analysis), and RIPE Atlas (RIPE NCC) | Sky | GlobalStatus | Public facility or infrastructure points; no individuals. |
| SCANNERS | Layer | POWER & COMMUNICATIONS | OpenMHz | Radio | QuietEarth | Live police and fire dispatch audio is crime and emergency content, a usual flag. |
| GLOBAL AM FM TOWERS | Layer | POWER & COMMUNICATIONS | A saved station list on this site. The file does not name a publisher. | Radio | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA CELL TOWERS | Layer | POWER & COMMUNICATIONS | FCC Antenna Structure Registration and FCC cellular license sites (public records) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA POWER LINES | Layer | POWER & COMMUNICATIONS | HIFLD U.S. Electric Power Transmission Lines (archive, Sep 30, 2024), public U.S. government data | Response, Roads | GlobalStatus | Public facility or infrastructure points; no individuals. |
| GLOBAL POWER PLANTS | Layer | POWER & COMMUNICATIONS | World Resources Institute, Global Power Plant Database v1.3 (CC BY 4.0). U.S. Energy Information Administration (EIA-860M, October 2026). | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| GLOBAL MESH NODES | Layer | POWER & COMMUNICATIONS | meshmap.net | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| GLOBAL JAMMED GPS SIGNALS | Layer | POWER & COMMUNICATIONS | GPSInterference | Radio, Sky | Both | Factual agency weather and hazard data; no flagged category. |
| USA POLICE DEPARTMENTS | Layer | EMERGENCY SERVICES | USGS National Structures Dataset (The National Map), via Esri U.S. Federal Datasets (CC BY 4.0). Counties: U.S. Census Bureau | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA SHERIFF DEPARTMENTS | Layer | EMERGENCY SERVICES | USGS National Structures Dataset (The National Map), via Esri U.S. Federal Datasets (CC BY 4.0). Counties: U.S. Census Bureau | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA FIRE DEPARTMENTS | Layer | EMERGENCY SERVICES | USGS The National Map, Structures (public domain). Counties: U.S. Census Bureau | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| USA HOSPITALS & TRAUMA CENTERS | Layer | EMERGENCY SERVICES | HIFLD Next Hospitals v1.1.0 (public domain), CMS Care Compare Oct 2026 | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| GLOBAL CONFLICT TRACKER | Layer | CONFLICT & MILITARY | Council on Foreign Relations Global Conflict Tracker | none | Both | News-style conflict summaries from a think-tank tracker; no graphic content. |
| GLOBAL MILITARY BASES | Layer | CONFLICT & MILITARY | © OpenStreetMap contributors (ODbL) | Sky | Both | Military facility locations from OSM; no weapons promotion; some ad categories sensitive. |
| GLOBAL DISEASE OUTBREAK | Layer | HEALTH & HUMANITARIAN | HealthMap, Boston Children's Hospital Computational Epidemiology Group | none | GlobalStatus | Public-health or humanitarian statistics from named agencies; no graphic content. |
| GLOBAL ANIMAL DISEASE OUTBREAK | Layer | HEALTH & HUMANITARIAN | GIDEON public outbreak events | none | GlobalStatus | Public-health or humanitarian statistics from named agencies; no graphic content. |
| GLOBAL HUNGER | Data plot | HEALTH & HUMANITARIAN | Food and Agriculture Organization of the United Nations, FAO Hunger Map | none | GlobalStatus | Public-health or humanitarian statistics from named agencies; no graphic content. |
| USA AIR QUALITY | Layer | HEALTH & HUMANITARIAN | EPA AirNow and NOAA HMS Smoke | none | GlobalStatus | Public-health or humanitarian statistics from named agencies; no graphic content. |
| USA GUN OWNERSHIP | Data plot | FIREARMS | World Population Review, from Pew / CBS News | none | Lee to decide | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| GLOBAL GUN OWNERSHIP | Data plot | FIREARMS | World Population Review, from the Small Arms Survey 2017 | none | Lee to decide | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| USA CONCEALED CARRY RECIPROCITY | Data plot | FIREARMS | State Attorney General and State Police reciprocity lists (public records) | none | Lee to decide | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
| MILITIAS: NATIONAL GROUPS | Data plot | MILITIAS | Wikipedia, List of militia organizations in the United States | none | Lee to decide | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| MILITIAS: STATEWIDE GROUPS | Data plot | MILITIAS | Wikipedia, List of militia organizations in the United States | none | Lee to decide | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| MILITIAS: LOCAL GROUPS | Data plot | MILITIAS | Wikipedia, List of militia organizations in the United States | none | Lee to decide | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| MILITIAS: INACTIVE GROUPS | Data plot | MILITIAS | Wikipedia, List of militia organizations in the United States | none | Lee to decide | Organization-level pins of armed groups; risk of reading as listing violent or hate groups. Never individuals. |
| POPULATION: UNITED STATES | Data plot | POPULATION | Esri USA States Generalized Boundaries | none | GlobalStatus | Statistical population data; no flagged category. |
| POPULATION: GLOBAL | Data plot | POPULATION | CIESIN GPWv4, NASA SEDAC | Classroom | GlobalStatus | Statistical population data; no flagged category. |
| UFO SIGHTINGS | Novelty map | PARANORMAL | NUFORC, via The UAP Atlas | none | Both | Curiosity and entertainment content; reads as fun on either site. |
| BIGFOOT SIGHTINGS | Novelty map | PARANORMAL | The public BigfootMap.com sightings layer | none | Both | Curiosity and entertainment content; reads as fun on either site. |
| LOCAL ADS-B AIRCRAFT | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (1090 MHz) |
| LOCAL AIS VESSELS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| LOCAL APRS STATIONS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (plus FT8/JS8 grid spots) |
| LOCAL WEATHER BALLOONS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (radiosondes with predicted landing) |
| RECEIVER RANGE / LIVE SIGNAL | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Plain map utility with no content of its own. |
| LOCAL MESH NODES | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (Meshtastic, MeshCore, LoRa) |
| LOCAL UAT AIRCRAFT | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (978 MHz plus FIS-B towers) |
| LOCAL ACARS / VDL2 | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (positions, ground stations and messages) |
| LOCAL RADIO GPS UNITS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. (GPS reports from P25, DMR, NXDN, TETRA radios (responder and fleet units)) |
| LOCAL UTILITY METERS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. (ERT smart meters, pins placed approximately near the receiver) |
| LOCAL HD RADIO TOWERS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| AMATEUR SATELLITES (DOPPLER) | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| LTE ALERT AREAS | Layer | SDR & MESH | Your own USB radio; receive only (sdr-popup.js) | Radio | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. (wireless emergency alert areas) |
| SDR Workbench: Tuner & Waterfall | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Plain map utility with no content of its own. |
| SDR Workbench: Mesh Radio (connect a Meshtastic or MeshCore radio; text chat only after you tap SEND) | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| SDR Workbench: Spectrum & Search | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Plain map utility with no content of its own. |
| SDR Workbench: Pagers (POCSAG decode) | Tool | SDR & MESH | Own radio; stays on the user's device | none | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| SDR Workbench: Devices (433 MHz ISM: tire sensors, key fobs, weather sensors, meters) | Tool | SDR & MESH | Own radio; stays on the user's device | none | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| SDR Workbench: Bluetooth | Tool | SDR & MESH | Own radio; stays on the user's device | none | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| SDR Workbench: Voice & Ham | Tool | SDR & MESH | Own radio; stays on the user's device | none | Lee to decide | Decodes traffic that can tie to people or homes (responder GPS, meters, pagers, key fobs, Bluetooth): unauthorized-monitoring risk. |
| SDR Workbench: Trains / Cell / TV (EOT, LTE carriers, wireless alerts) | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Hobby reception of public broadcasts or alerts; no flagged category. |
| SDR Workbench: Capture | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Plain map utility with no content of its own. |
| SDR Workbench: Log | Tool | SDR & MESH | Own radio; stays on the user's device | none | GlobalStatus | Plain map utility with no content of its own. |
| COMMUNITY ADS-B AIRCRAFT | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY UAT AIRCRAFT | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY AIS VESSELS | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY MESH NODES | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY APRS STATIONS | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY WEATHER BALLOONS | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY ACARS / VDL2 | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| COMMUNITY HD RADIO TOWERS | Layer | COMMUNITY FEED | Opt-in Share Live Feed from users' own devices (/api/community/feed) | Radio | GlobalStatus | Aggregate positions shared from users' own devices; no message text. |
| US HIGHWAYS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. (Not in any current package; open to everyone) |
| US CITY CAMERAS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| CANADA ROADS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| CANADA 511 CAMERAS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| EUROPE CAMERA LISTS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| UK ROADS (LONDON) | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| EUROPE ROADS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| ASIA & PACIFIC ROADS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| ASIA & PACIFIC CAMERA LISTS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| BORDER CROSSINGS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | Both | Public agency border cameras in a sensitive immigration/security context. |
| STATE DOT CAMERAS | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| VOLCANO & NATURE | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| ALL USA CAMS (master switch) | Layer | LIVE CAMS | Agency-run public cameras (state DOTs, 511 lists, city, USGS, NOAA) | none | GlobalStatus | Public agency road and city cameras; no individuals identified. |
| Address search (geocoder) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Mapbox geocoding; lat, lon input) |
| Quick views and first-launch picker (8 regions) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Welcome picker with Global, Americas, Europe, MENA, Asia, Africa, Oceania, Latin America) |
| Layer scope: entire map or radius around me (10 to 250 mi) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Radius panel) |
| What's nearby (50-mile radius after a search) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Turns on only layers with pins inside the circle) |
| Measuring tape | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Distance along the ground) |
| Street view | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Mapillary photo at the clicked point; © Mapillary) |
| News ticker | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (BBC, NPR, Guardian, Al Jazeera, DW, France 24, ABC and others via an RSS proxy) |
| Source cards ("Source" under each layer) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Shows, provider, freshness, limits) |
| Shareable map link | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Camera and layers in the address bar) |
| Layer picker and category rail with counts | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (22 categories: 17 built in plus 5 added by the extra-layer registry) |
| Rotate Earth | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Slow spin) |
| Orientation, tilt and zoom panels | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Heading, tilt, pan, zoom) |
| Reset map | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Returns to the start view) |
| Grid tester (network status of 1,344 listed sites) | Tool | TOOLS | Built into the app (cesium.js and helpers) | none | GlobalStatus | Plain map utility with no content of its own. (Banks, government, military, tech, utilities, education, medical, exchanges, transport, stores, communications, shipping, food, weather; availability checks only) |
| Base map picker (8): Natural Earth II, Plain globe, OpenStreetMap, Street map, Aerial photo, Sentinel-2, Blue Marble, Earth at night | Tool | VIEW PANEL | Cesium, Mapbox, OSM, Sentinel-2, NASA | none | GlobalStatus | Base imagery or display option; no content of its own. |
| Terrain picker (Simple, Elevation, Cesium World Terrain) and ALL GRAPHICS | Tool | VIEW PANEL | Cesium World Terrain | none | GlobalStatus | Base imagery or display option; no content of its own. |
| 2D flat map and 2.5D Columbus view (view mode buttons) | Flat-earth / fun | VIEW PANEL | Cesium scene modes | none | Lee to decide | No flat-earth feature exists in the code; this is a normal 2D/2.5D projection switch. (Closest thing to flat-earth fun in the code: it is a normal map-projection switch, not a flat-earth feature) |
| USGS earthquake feeds: 8 windows (all or M1.0/2.5/4.5+, last hour to 30 days) | Layer | NATURAL DISASTERS | USGS Earthquake Hazards Program (public domain) | none | GlobalStatus | Public hazard feeds; factual. |
| EUMETSAT Meteosat products: Airmass, Cloud Mask, Cloud Top Height, Convection, Day Microphysics, Dust, HRV, Fog, IR 3.9/10.8, Natural Color, Snow, Visible, Volcanic Ash, Water Vapor, precipitation rate (0 degree and Indian Ocean) | Layer | WEATHER | Contains modified EUMETSAT Meteosat data 2026 (CC BY 4.0) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global Tectonic Plate Boundaries (USGS) | Data plot | NATURAL DISASTERS | USGS (public domain) | Classroom | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Volcanoes: Holocene Period | Data plot | NATURAL DISASTERS | Smithsonian Global Volcanism Program, Volcanoes of the World (snapshot 2026-11-27) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Volcanoes: Pleistocene Period | Data plot | NATURAL DISASTERS | Smithsonian Global Volcanism Program, Volcanoes of the World (snapshot 2026-11-27) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| US Wildland Fire Incidents (NIFC WFIGS, InciWeb Equivalent) | Layer | NATURAL DISASTERS | National Interagency Fire Center WFIGS (public domain) | Response | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Tropical Cyclone Current Wind Extent | Layer | WEATHER | NOAA nowCOAST / National Hurricane Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Tropical Cyclone Observed Track Line | Layer | WEATHER | NOAA nowCOAST / National Hurricane Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Tropical Cyclone Track Line Forecasts | Layer | WEATHER | NOAA nowCOAST / National Hurricane Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Lightning Strike Density (NOAA nowCOAST) | Layer | WEATHER | NOAA nowCOAST (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Drought Monitor (Current Week) | Layer | FLOODS & WATER | U.S. Drought Monitor: NDMC, USDA, NOAA | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Rainfall: 6 Hour Forecast (WPC QPF) | Layer | WEATHER | NOAA Weather Prediction Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Rainfall: 24 Hour Forecast (WPC QPF) | Layer | WEATHER | NOAA Weather Prediction Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Rainfall: 5 Day Forecast (WPC QPF) | Layer | WEATHER | NOAA Weather Prediction Center (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Rainfall: MRMS Radar Estimate (NOAA) | Layer | WEATHER | NOAA NSSL / NWS MRMS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. River Gauges: Observed Stages (NOAA NWPS) | Layer | FLOODS & WATER | NOAA National Water Prediction Service (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Significant River Flood Outlook (NOAA) | Layer | FLOODS & WATER | NOAA NWS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Snow Depth (NOAA NOHRSC) | Layer | WEATHER | NOAA NOHRSC (public domain) | Home, Roads | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. Snow Water Equivalent (NOAA NOHRSC) | Layer | WEATHER | NOAA NOHRSC (public domain) | Home, Roads | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global NOAA NDBC Ocean Buoys & Stations | Layer | FLOODS & WATER | NOAA National Data Buoy Center active station list (snapshot 2026-11-27) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| U.S. Ozone Forecast: 8-Hour Max (NOAA NAQFC) | Layer | HEALTH & HUMANITARIAN | NOAA National Air Quality Forecast Capability (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| U.S. PM2.5 Forecast: 24-Hour Average (NOAA NAQFC) | Layer | HEALTH & HUMANITARIAN | NOAA National Air Quality Forecast Capability (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| NEXRAD Doppler Radar Stations (WSR-88D) | Layer | POWER & COMMUNICATIONS | NOAA National Weather Service API (public domain) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Terminal Doppler Weather Radar (TDWR) Stations | Layer | POWER & COMMUNICATIONS | NOAA National Weather Service API (public domain) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global AERONET Aerosol Robotic Network Sites (NASA) | Layer | POWER & COMMUNICATIONS | NASA AERONET site list (snapshot 2026-11-27) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| EPA Superfund National Priorities List Sites | Layer | ENVIRONMENT & ENERGY | U.S. EPA (public domain) | none | GlobalStatus | Public EPA toxic-site records; factual and civic. |
| EPA Toxics Release Inventory Facilities (Reporting Since 2023) | Layer | ENVIRONMENT & ENERGY | U.S. EPA Facility Registry Service (public domain) | Response | GlobalStatus | Public EPA toxic-site records; factual and civic. |
| Native American Lands of the United States (Census TIGER) | Data plot | GOVERNMENT & INFRASTRUCTURE | U.S. Census Bureau TIGERweb (public domain) | none | GlobalStatus | Civic and political-issue reference; must stay neutral. (Census boundary polygons only) |
| UAV Drone No-Fly Zones: FAA Prohibited & National Security Areas | Layer | GOVERNMENT & INFRASTRUCTURE | Federal Aviation Administration (public domain) | Sky | GlobalStatus | Public transport status from open feeds; no flagged category. |
| Flight Routes in the USA (FAA ATS Routes) | Layer | TRANSPORTATION | Federal Aviation Administration (public domain) | Sky | GlobalStatus | Public transport status from open feeds; no flagged category. |
| US Flight Navigation Aids: VOR, NDB & DME (FAA) | Layer | TRANSPORTATION | Federal Aviation Administration (public domain) | Sky | GlobalStatus | Public transport status from open feeds; no flagged category. |
| U.S. Principal Ports (USACE / BTS) | Layer | TRANSPORTATION | U.S. Army Corps of Engineers / Bureau of Transportation Statistics (public domain) | Roads | GlobalStatus | Public transport status from open feeds; no flagged category. |
| Global Satellite Longwave Infrared Mosaic | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global Satellite Shortwave Infrared Mosaic | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global Satellite Visible Imagery Mosaic | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GOES East & West Longwave Infrared | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GOES East & West Shortwave Infrared | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GOES East & West Visible Imagery | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| GOES East & West Water Vapor Imagery | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global Satellite Water Vapor Mosaic (NRL Equivalent) | Layer | WEATHER | NOAA nowCOAST / NESDIS (public domain) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Global Euro-Med Earthquakes (EMSC-CSEM) | Layer | NATURAL DISASTERS | Credit: EMSC-CSEM SeismicPortal (CC BY 4.0) | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| ALPR Cameras (Community-Mapped) | Layer | SURVEILLANCE | OpenStreetMap contributors (ODbL). Tag logic as DeFlock (MIT). A saved copy, refreshed by Global Status; the browser never calls other sites. | Home, Response, Roads, Sky | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Fixed public camera positions from OpenStreetMap) |
| ALPR Agencies (EFF Atlas of Surveillance) | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Home, Response, Sky | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Cell-Site Simulator Agencies (EFF Atlas of Surveillance) | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Face Recognition Agencies (EFF Atlas of Surveillance) | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Body-worn Cameras | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Police Drones | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Investigative Platforms | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Camera Registries | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Real-Time Crime Centers | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Gunshot Detection | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Predictive Policing | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Video Analytics | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| Fusion Centers | Layer | SURVEILLANCE | Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). A saved copy, refreshed by Global Status. | Response | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Agency or fixed public point at city/county centre; never a device or a person) |
| CCTV Cameras | Layer | SURVEILLANCE | OpenStreetMap contributors (ODbL). A saved copy, refreshed by Global Status; the browser never calls other sites. | Home, Response, Roads | QuietEarth | Sensitive surveillance and crime tech. County-level or fixed public points only; never individuals, never targeted by race. (Fixed public camera positions from OpenStreetMap) |
| Speed & Red-Light Cameras | Layer | SURVEILLANCE | OpenStreetMap contributors (ODbL). A saved copy, refreshed by Global Status; the browser never calls other sites. | Response, Roads | Both | Fixed public speed and red-light camera points; mainstream driving content. |
| Tornado & Emergency Sirens | Layer | EMERGENCY SERVICES | OpenStreetMap contributors (ODbL). A saved copy; the browser never calls other sites. | Home, Response | GlobalStatus | Public facility or infrastructure points; no individuals. |
| EMS / Ambulance Stations | Layer | EMERGENCY SERVICES | OpenStreetMap contributors (ODbL). A saved copy; the browser never calls other sites. | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Jails & Prisons | Layer | EMERGENCY SERVICES | OpenStreetMap contributors (ODbL). A saved copy; the browser never calls other sites. | Response | Lee to decide | Crime-adjacent facility pins from public data; no individuals. |
| GOES East & West Cloud Loop | Layer | WEATHER | NOAA / NASA GOES | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| Eastern Front | Historic map | HISTORY & ARCHAEOLOGY | Wikidata, CC0. A saved copy; the browser never calls other sites. | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Western Front 1914-1918 | Historic map | HISTORY & ARCHAEOLOGY | Wikidata, CC0. A saved copy; the browser never calls other sites. | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Korean War | Historic map | HISTORY & ARCHAEOLOGY | Wikidata, CC0. A saved copy; the browser never calls other sites. | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Vietnam War | Historic map | HISTORY & ARCHAEOLOGY | Wikidata, CC0. A saved copy; the browser never calls other sites. | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Napoleonic Wars | Historic map | HISTORY & ARCHAEOLOGY | Wikidata, CC0. A saved copy; the browser never calls other sites. | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Storm Reports | Layer | WEATHER | NOAA Storm Prediction Center. A saved copy; the browser never calls other sites. | none | GlobalStatus | Factual agency weather and hazard data; no flagged category. |
| NASA Satellite: Ocean & Sea Ice (22 layers) | Data plot | FLOODS & WATER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Brightness Temperature for Sea Ice 89H Ghz) |
| NASA Satellite: Soil Moisture (25 layers) | Data plot | FLOODS & WATER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Soil Moisture (Normalized Polarization Difference, Day)) |
| NASA Satellite: Aerosols (16 layers) | Data plot | HEALTH & HUMANITARIAN | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global MODIS Aqua · Aerosol Optical Depth) |
| NASA Satellite: Atmospheric Gases (27 layers) | Data plot | HEALTH & HUMANITARIAN | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global Carbon Monoxide (L2, 500 hPa, Day, AIRS, Aqua)) |
| NASA Satellite: True Color & Night Imagery (15 layers) | Data plot | SPACE | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global MODIS Aqua · Corrected Reflectance (Bands 7-2-1)) |
| NASA Satellite: Brightness Temperature (33 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global GPM GMI · Brightness Temperature (Ascending)) |
| NASA Satellite: Clouds (43 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Columnar Cloud Liquid Water (Day)) |
| NASA Satellite: Ocean Wind Speed (2 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Wind Speed (Day)) |
| NASA Satellite: Precipitation (7 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Surface Precipitation Rate (Day)) |
| NASA Satellite: Relative Humidity (6 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AIRS Aqua · Relative Humidity (500 hPa, Day)) |
| NASA Satellite: Snow (4 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Snow Water Equivalent) |
| NASA Satellite: Temperature (14 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AIRS Aqua · Temperature (500 hPa, Day)) |
| NASA Satellite: Water Vapor (8 layers) | Data plot | WEATHER | NASA EOSDIS GIBS (public domain) | none | GlobalStatus | Science and climate reference data; public-domain sources. (Satellite raster layers, e.g. Global AMSR2 GCOM-W1 · Columnar Water Vapor (Day)) |
| Global Ancient Lost Cities | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Global Ancient Pyramids | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ancient Ruins of Africa | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Global Ancient Submerged Cities | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ancient Ruins of Asia | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ancient Ruins of Europe | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ancient Ruins of South and Central America | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Classic European Castles | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ghost Towns of the United States | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | Classroom | GlobalStatus | Historical record pins; reads as history education. |
| Ghost Towns of Asia | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Megalithic & Stone Monuments | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Historical Ruins of the United States | Historic map | HISTORY & ARCHAEOLOGY | Wikidata (CC0) / UNESCO / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Historic Ships in Maritime Museums | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / Wikipedia public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Ship Graveyards | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / Public Maritime Records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Shipwrecks Visible by Satellite | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / Wikipedia public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Sunken Ships of the Great Lakes | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / NOAA Great Lakes records | none | GlobalStatus | Historical record pins; reads as history education. |
| Sunken Ships of the Atlantic Ocean | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / NOAA / public maritime records | none | GlobalStatus | Historical record pins; reads as history education. |
| Sunken Ships of the Indian Ocean and Red Sea | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public maritime records | none | GlobalStatus | Historical record pins; reads as history education. |
| Sunken Ships of the Mediterranean, North, Baltic, and Black Seas | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public maritime records | none | GlobalStatus | Historical record pins; reads as history education. |
| Sunken Ships of the Pacific Ocean | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / NOAA / public maritime records | none | GlobalStatus | Historical record pins; reads as history education. |
| American Revolution Battle Sites | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / National Park Service public history | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| American Civil War Part 1 (1861-1863) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / National Park Service public history | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| American Civil War Part 2 (1863-1865) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / National Park Service public history | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Campaigns of Alexander the Great | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / Pleiades / public historical records | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| WWII Battles: The Western Front (1939-1945) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public military history records | none | Both | War history is educational but can read as violent: fine on GlobalStatus, suits QuietEarth too. |
| Global Voyage of the Beagle: Charles Darwin (1831-1836) | Historic map | HISTORY & ARCHAEOLOGY | Wikipedia public facts / Darwin's published journal (public domain) | none | GlobalStatus | Historical record pins; reads as history education. |
| Isabella Bird's Yangtze River Exploration (1896) | Historic map | HISTORY & ARCHAEOLOGY | Public historical records (The Yangtze Valley and Beyond, 1899, public domain) | none | GlobalStatus | Historical record pins; reads as history education. |
| Lewis and Clark's Expedition (1804-1806) | Historic map | HISTORY & ARCHAEOLOGY | National Park Service / Wikidata public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Mikael Strandberg's Yemen Expedition (2011-2012) | Historic map | HISTORY & ARCHAEOLOGY | Expedition public reports / Wikidata place coordinates | none | GlobalStatus | Historical record pins; reads as history education. |
| Shackleton's Trans-Antarctic Expedition (1914-1917) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Travels of Marco Polo (1271-1295) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Fossil Sites of Africa | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| Fossil Sites of Antarctica, Australia, and Oceania | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| Fossil Sites of Asia | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| Fossil Sites of Europe | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| Fossil Sites of North and South America | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / NPS / UNESCO / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| Amistad Slave Route and Revolt (1839-1842) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical records | none | GlobalStatus | Historical record pins; reads as history education. (Historical atrocity context: keep the card copy factual and respectful) |
| Exodus Route: Traditional Sites | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical and religious tradition | none | GlobalStatus | Historical record pins; reads as history education. |
| Native American Settlement in Alaska and Beringia | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public archaeological records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Stages of Human Evolution | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| The Oregon, California and Mormon Trails | Historic map | HISTORY & ARCHAEOLOGY | National Park Service / Wikidata public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Rise and Fall of Civilizations Linked to Climate Change | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public scientific records | none | GlobalStatus | Historical record pins; reads as history education. |
| The Santa Fe Trail and El Camino Real | Historic map | HISTORY & ARCHAEOLOGY | National Park Service / Wikidata public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Hillary's Mount Everest Climb (1953) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| First Successful Ascent of K2 (1954) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public historical records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Fairs and Expositions (1851-2012) | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / Bureau International des Expositions public facts | none | GlobalStatus | Historical record pins; reads as history education. |
| Sochi 2014 Winter Olympics Venues | Historic map | HISTORY & ARCHAEOLOGY | Wikidata / public records | none | GlobalStatus | Historical record pins; reads as history education. |
| Global Cities of the Dead: Necropolises and Cemeteries | Novelty map | HISTORY & ARCHAEOLOGY | Wikidata / UNESCO / public records | none | Both | Curiosity and entertainment content; reads as fun on either site. |
| Global Most Radioactive Locations | Historic map | ENVIRONMENT & ENERGY | Wikidata / IAEA / public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 1979 Three Mile Island Meltdown | Historic map | ENVIRONMENT & ENERGY | NRC public records / Wikidata | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 1986 Chernobyl Reactor Meltdown | Historic map | ENVIRONMENT & ENERGY | IAEA / Wikidata public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 1986 Chernobyl Radioactive Fallout | Historic map | ENVIRONMENT & ENERGY | IAEA / UNSCEAR / Wikidata public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 2011 Fukushima Daiichi Reactor Meltdown | Historic map | ENVIRONMENT & ENERGY | IAEA / Wikidata public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 2011 Fukushima Daiichi Radioactive Fallout | Historic map | ENVIRONMENT & ENERGY | IAEA / Wikidata public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 2014 Honeywell UF6 Processing Facility Radiation Release | Historic map | ENVIRONMENT & ENERGY | NRC public records / Wikidata | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 2017 North Korean Nuclear Test Mountain Collapse | Historic map | ENVIRONMENT & ENERGY | USGS / Wikidata public records | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| 2018 Westinghouse Columbia Uranium Leak | Historic map | ENVIRONMENT & ENERGY | NRC / SC DHEC public records / Wikidata | none | Both | Documented nuclear accident or radiation history; veers toward sensitive events. Fine on GlobalStatus, suits QuietEarth too. |
| Global Nuclear Detonations and Test Sites | Historic map | ENVIRONMENT & ENERGY | Wikidata / CTBTO / public records | none | QuietEarth | Nuclear tests and survivor stories are sensitive events: QuietEarth, memorial tone, never a selling point. (Memorial tone, never a selling point) |
| Global Nuclear Nightmares (Hibakusha) | Historic map | ENVIRONMENT & ENERGY | Wikidata / IAEA / public records | none | QuietEarth | Nuclear tests and survivor stories are sensitive events: QuietEarth, memorial tone, never a selling point. (Memorial tone, never a selling point) |
| Bayou Corne, Louisiana Sinkhole | Data plot | ENVIRONMENT & ENERGY | Louisiana DNR / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Worst Oil Spill Disasters | Data plot | ENVIRONMENT & ENERGY | Wikidata / NOAA / public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Coal Ash Ponds and Spills | Data plot | ENVIRONMENT & ENERGY | EPA / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Fracking Alaska's North Slope | Data plot | ENVIRONMENT & ENERGY | USGS / BLM / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Fracking America: Landmark Sites | Data plot | ENVIRONMENT & ENERGY | USGS / EPA / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Fracking Cavern Field, Etzel, Germany | Data plot | ENVIRONMENT & ENERGY | Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Fracking Drinking Water Impacts | Data plot | ENVIRONMENT & ENERGY | EPA / state agency public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Shale Gas and Oil Basins | Data plot | ENVIRONMENT & ENERGY | USGS / EIA / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Environmental Disasters | Data plot | ENVIRONMENT & ENERGY | Wikidata / EPA / UNEP public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Methane Release and Fugitive Emissions | Data plot | ENVIRONMENT & ENERGY | NASA / ESA / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Plastic Pollution Hotspots | Data plot | ENVIRONMENT & ENERGY | NOAA / UNEP / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Restored Landfills and Toxic Dump Sites | Data plot | ENVIRONMENT & ENERGY | EPA / Wikidata public records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| New Jersey's Toxic Legacy | Data plot | ENVIRONMENT & ENERGY | EPA Superfund public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Weather Modification Projects (1947-1999) | Data plot | ENVIRONMENT & ENERGY | WMO / NOAA / public historical records / Wikidata | none | Both | Documented cloud-seeding and weather-modification programs; conspiracy-adjacent audience suits QuietEarth as a second home. |
| Carson-Walker Basin, Nevada Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Desert Research Institute public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Central Colorado Rocky Mountain Program Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Colorado Water Conservation Board public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Charles Hatfield and the San Diego Floods (1915-1916) | Data plot | ENVIRONMENT & ENERGY | Public historical records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Chinese Cloud Seeding on the Tibetan Plateau | Data plot | ENVIRONMENT & ENERGY | Public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Colorado Cloud Seeding Programs (2019) | Data plot | ENVIRONMENT & ENERGY | Colorado Water Conservation Board public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Geoengineering SRM Field Experiments | Data plot | ENVIRONMENT & ENERGY | Public scientific records / Wikidata | none | Both | Documented cloud-seeding and weather-modification programs; conspiracy-adjacent audience suits QuietEarth as a second home. |
| Grand Mesa, Colorado Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Colorado Water Conservation Board public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Humboldt River Basin, Nevada Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Desert Research Institute public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Idaho Power Company Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Idaho Power public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Project HARP High Altitude Research Program (1960s) | Data plot | ENVIRONMENT & ENERGY | Public historical records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Sacramento, California Cloud Seeding Near Oroville Dam | Data plot | ENVIRONMENT & ENERGY | California DWR public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Santa Barbara, California Cloud Seeding | Data plot | ENVIRONMENT & ENERGY | Santa Barbara County public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global UCAR Earth Observing Lab Field Projects | Data plot | ENVIRONMENT & ENERGY | NCAR/UCAR public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Weather Modification Inc. Projects | Data plot | ENVIRONMENT & ENERGY | Public records / Wikidata | none | Both | Documented cloud-seeding and weather-modification programs; conspiracy-adjacent audience suits QuietEarth as a second home. |
| Wyoming Weather Modification Pilot Program (2005-2014) | Data plot | ENVIRONMENT & ENERGY | Wyoming Water Development Office public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Ocean Depths: Deepest Points | Data plot | EARTH & OCEANS | NOAA / GEBCO / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Origins of Darwin's The Origin of Species | Data plot | EARTH & OCEANS | Wikidata / public historical records | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Koppen Climate Classification: Example Locations | Data plot | EARTH & OCEANS | Koppen-Geiger classification (public scientific data) / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Koppen Climate Overlay: Climate Extremes | Data plot | EARTH & OCEANS | WMO public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Irrational Environmental Engineering | Novelty map | EARTH & OCEANS | Wikidata / UNEP public records | none | Lee to decide | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| Global Raining Frogs, Fish, and More | Novelty map | EARTH & OCEANS | Public news and historical records / Wikidata | none | Both | Curiosity and entertainment content; reads as fun on either site. |
| Global Mass Whale Stranding Sites | Data plot | EARTH & OCEANS | Public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Oceanic Trenches and Undersea Phenomena | Data plot | EARTH & OCEANS | NOAA / GEBCO / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Terrestrial Biomes and Ecoregions | Data plot | EARTH & OCEANS | WWF ecoregion concepts (public) / UNESCO / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Atmosphere of Earth: Observatories | Data plot | EARTH & OCEANS | NOAA / WMO GAW / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Glossary of Geology: Landmark Features | Data plot | EARTH & OCEANS | USGS / UNESCO / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global History of Climate Change (2000-2012) | Data plot | EARTH & OCEANS | NOAA / IPCC / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Hydrothermal Vents and Cold Seeps | Data plot | EARTH & OCEANS | InterRidge (public) / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Giant Wave Zones | Data plot | EARTH & OCEANS | Public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Plate Tectonics | Data plot | EARTH & OCEANS | USGS / Wikidata public facts | Classroom | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Vanishing Lakes and Rivers | Data plot | EARTH & OCEANS | NASA Earth Observatory / USGS / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Thermohaline Circulation | Data plot | EARTH & OCEANS | NOAA / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global El Nino Zone | Data plot | EARTH & OCEANS | NOAA / Wikidata public facts | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Antarctic Research Bases | Data plot | EARTH & OCEANS | COMNAP (public) / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Wasteful Government-Funded Construction Projects | Data plot | GOVERNMENT & INFRASTRUCTURE | Public audit and news records / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Places Affected by the 2013 U.S. Government Shutdown | Data plot | GOVERNMENT & INFRASTRUCTURE | Public records / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Effects of the U.S. Government Shutdown (2018-2019) | Data plot | GOVERNMENT & INFRASTRUCTURE | Public records / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| US-Mexico Border Tunnels | Data plot | GOVERNMENT & INFRASTRUCTURE | US CBP / DOJ public records / Wikidata (city-level) | none | Lee to decide | Politically charged immigration or border-crime topic; keep city-level and never targeted by race. (City-level only; never targeted by race) |
| Fortune 500 Companies Receiving Subsidies While Avoiding Federal Tax | Data plot | GOVERNMENT & INFRASTRUCTURE | ITEP 2019 public report / Wikidata (HQ city-level) | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| History of Company Towns in the United States | Data plot | GOVERNMENT & INFRASTRUCTURE | Public historical records / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Global Forms of Government | Data plot | GOVERNMENT & INFRASTRUCTURE | Wikidata (CC0) SPARQL | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Global In Search of Utopia: Intentional Communities | Novelty map | GOVERNMENT & INFRASTRUCTURE | Public historical records / Wikidata | none | GlobalStatus | Curiosity and entertainment content; reads as fun on either site. |
| Independent and Unaffiliated Voter Registration by State | Data plot | GOVERNMENT & INFRASTRUCTURE | State election office public data / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Poverty in a Corporate Welfare State (Louisiana) | Data plot | GOVERNMENT & INFRASTRUCTURE | US Census / EPA public data / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| Global Notable Prisons | Data plot | GOVERNMENT & INFRASTRUCTURE | Wikidata / public records | none | Both | Crime-adjacent facility pins from public data; no individuals. |
| Effects of a No-Deal Brexit | Data plot | GOVERNMENT & INFRASTRUCTURE | UK government public planning documents / Wikidata | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| The Italian Renaissance | Data plot | GOVERNMENT & INFRASTRUCTURE | UNESCO / Wikidata public facts | none | GlobalStatus | Civic and political-issue reference; must stay neutral. |
| U.S. Border Immigration Crisis: Unaccompanied Minors (2014) | Data plot | GOVERNMENT & INFRASTRUCTURE | HHS / DHS public records / Wikidata | none | Lee to decide | Politically charged immigration or border-crime topic; keep city-level and never targeted by race. (City-level only; never targeted by race) |
| U.S. Violence in the Cause for a Purer Community | Data plot | GOVERNMENT & INFRASTRUCTURE | Public historical records / Wikidata | none | Lee to decide | Title refers to violence for an extremist ideal; dangerous-or-derogatory risk depending on card copy. (City-level only; never individuals) |
| Global Candida auris Outbreaks | Historic map | HEALTH & HUMANITARIAN | CDC / WHO public data / Wikidata (city-level) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Infectious Disease Quarantines | Historic map | HEALTH & HUMANITARIAN | Public historical records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Mad Cow Disease (BSE) Outbreaks | Historic map | HEALTH & HUMANITARIAN | WOAH / CDC public data / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Middle East Respiratory Syndrome (MERS) Outbreaks | Historic map | HEALTH & HUMANITARIAN | WHO / CDC public data / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Spread of Ebola Outbreaks (1976-2015) | Historic map | HEALTH & HUMANITARIAN | WHO / CDC public data / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global SARS Outbreak (2002-2003) | Historic map | HEALTH & HUMANITARIAN | WHO public data / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| U.S. Measles Outbreaks (2012-2019) | Historic map | HEALTH & HUMANITARIAN | CDC public data / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| U.S. Fungal Meningitis Outbreak (2012-2013) | Historic map | HEALTH & HUMANITARIAN | CDC public data / Wikidata (city-level) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Ionosonde (DIGISONDE) Network | Data plot | POWER & COMMUNICATIONS | GIRO / NOAA public data / Wikidata | Radio | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global ELF, VLF, and ULF Transmission Sites | Data plot | POWER & COMMUNICATIONS | Public records / Wikidata | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global HAARP and Ionospheric Heaters | Novelty map | POWER & COMMUNICATIONS | Public records / Wikidata | none | Lee to decide | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| High-Frequency Active Auroral Research Program (HAARP) | Novelty map | POWER & COMMUNICATIONS | UAF / public records / Wikidata | none | Lee to decide | Documented projects that draw conspiracy framing; unreliable-claims rules bite only if card copy asserts falsehoods. Copy needs review. |
| Global Middle Atmosphere, MST, MF, and Meteor Radars | Data plot | POWER & COMMUNICATIONS | Public scientific records / Wikidata | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Super Dual Auroral Radar Network (SuperDARN) | Data plot | POWER & COMMUNICATIONS | SuperDARN public records / Wikidata (town-level) | Radio | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Canadian Weather Radar Stations | Data plot | POWER & COMMUNICATIONS | ECCC public records / Wikidata (town-level) | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Coal Power Plants (Future and New) | Data plot | POWER & COMMUNICATIONS | Public records / Wikidata | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Concentrated Solar and Photovoltaic Parks | Data plot | POWER & COMMUNICATIONS | Public records / Wikidata | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Municipal Waste-to-Energy Plants | Data plot | POWER & COMMUNICATIONS | Public records / Wikidata | none | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Submarine Telecommunication Cable Landings | Data plot | POWER & COMMUNICATIONS | Public records / Wikidata | Sky | GlobalStatus | Public facility or infrastructure points; no individuals. |
| Global Space Centers and Launch Sites | Data plot | SPACE | Wikidata (CC0) | Sky | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Radio Telescopes and Space Communications | Data plot | SPACE | Wikidata (CC0) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Giant Metrewave Radio Telescope (GMRT) | Data plot | SPACE | NCRA public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| The Expanded Very Large Array (EVLA) | Data plot | SPACE | NRAO public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| The Low-Frequency Array (LOFAR) | Data plot | SPACE | ASTRON public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Very Long Baseline Array (VLBA) | Data plot | SPACE | NRAO public records / Wikidata (town-level) | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| DORIS Orbit Determination System | Data plot | SPACE | CNES / IDS public records / Wikidata | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Global Lasers and Directed-Energy Weapons | Data plot | CONFLICT & MILITARY | Public records / Wikidata | none | Both | Weapons-system and air-defence site maps from public records; violent-adjacent, no sales promotion. |
| Global Missile Defense Radars | Data plot | CONFLICT & MILITARY | Public records / Wikidata | none | Both | Weapons-system and air-defence site maps from public records; violent-adjacent, no sales promotion. |
| The Russian Woodpeckers (Duga Radars) | Novelty map | CONFLICT & MILITARY | Public records / Wikidata | none | GlobalStatus | Curiosity and entertainment content; reads as fun on either site. |
| Global Five Eyes STONEGHOST Surveillance Network | Novelty map | CONFLICT & MILITARY | Public records / Wikidata | none | Lee to decide | National-security or aerial surveillance mapping: sensitive surveillance topic. |
| Fortress Russia: Air Defence and SAM Sites | Data plot | CONFLICT & MILITARY | Public records / Wikidata | none | Both | Weapons-system and air-defence site maps from public records; violent-adjacent, no sales promotion. |
| Global Surface-to-Air Missile Sites and Shootdowns | Data plot | CONFLICT & MILITARY | Public records / Wikidata | none | QuietEarth | Weapons-system and air-defence site maps from public records; violent-adjacent, no sales promotion. |
| UAV Drone Strikes in Pakistan | Data plot | CONFLICT & MILITARY | Public records / Wikidata (town-level) | none | QuietEarth | Drone strike locations with casualties: violent content flag. |
| UAV Drones over the USA | Data plot | CONFLICT & MILITARY | Public records / Wikidata | none | Lee to decide | National-security or aerial surveillance mapping: sensitive surveillance topic. |
| Commercial Propeller-Driven Airplane Crashes (1920-1960) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (1961-1970) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (1971-1980) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (1981-1990) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (1991-2000) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (2001-2010) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Commercial Aviation Crashes (2011-2013) | Historic map | TRANSPORTATION | Wikidata (CC0) aviation/railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Great Train Wrecks (1830-1930) | Historic map | TRANSPORTATION | Wikidata (CC0) railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Global Great Train Wrecks (1930-1949) | Historic map | TRANSPORTATION | Wikidata (CC0) railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| Great Train Wrecks (2010-2014) | Historic map | TRANSPORTATION | Wikidata (CC0) railway accident items with coordinates, date (P585) and death toll (P1120); Wikipedia public facts | none | Both | Crash history with death tolls: sensitive events and shocking risk, but standard aviation and rail history. |
| International Ship Routes: Global Chokepoints and Major Ports | Data plot | TRANSPORTATION | Wikipedia public facts; Wikidata (CC0) coordinates | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| Malaysia Airlines MH17 Shot Down by SA-11 Buk (2014) | Historic map | TRANSPORTATION | Dutch Safety Board and Joint Investigation Team public findings as summarized on Wikipedia; Wikidata (CC0) coordinates | none | Lee to decide | Shoot-down of a civilian airliner with victims: sensitive events and politically charged. |
| Global Plane Wrecks and Boneyards Seen by Satellite | Historic map | TRANSPORTATION | Wikipedia public facts; Wikidata (CC0) coordinates | none | GlobalStatus | Science and climate reference data; public-domain sources. |
| US State Firearm Policy: Permitless Carry Status | Data plot | FIREARMS | State statutes as summarized in Wikipedia's public Constitutional carry article (verified live November 27, 2026); Wikidata (CC0) capital coordinates | none | Lee to decide | Weapons-adjacent topic: statistics are allowed but ad serving on firearms pages is limited. |
