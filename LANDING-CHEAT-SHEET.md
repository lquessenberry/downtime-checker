# Landing Cheat Sheet — All 9 .app Sites

> Updated Dec 26, 2026: opening splash screens removed from all nine sites; main landing buttons open `/app/`; pin cards are HTML. Current project status: [docs/CURRENT-STATUS.md](docs/CURRENT-STATUS.md).

A reference for updating the landing pages of the nine `.app` sites. Every count and feature below was checked against the live sites and the source code on the `feat/globalstatus-prod` branch (checked Sat Dec 26, 2026).

- **Landing page:** `https://<domain>/`
- **Live app (the map):** `https://<domain>/app/`

---

## 1. Nine-Site Overview

| # | Domain | Live App URL | Core Purpose | Standout Features |
|---|--------|--------------|--------------|-------------------|
| 1 | globalstatus.app | https://globalstatus.app/app/ | Flagship live-status globe and staging area that keeps every layer | 660 layers in 25 categories, live air/sea traffic, outages, disasters, news, live cams, 11 simulators, SDR & mesh, Grid Tester |
| 2 | globalbiblehistory.app | https://globalbiblehistory.app/app/ | Interactive 3D atlas of Bible history, from Creation to the present-day church | 131 layer entries in 16 categories, 13 Play Timelines with Previous/Next navigation, 1,335-place gazetteer, built-in KJV reader, 118 custom illustrations |
| 3 | noglobe.app | https://noglobe.app/app/ | Flat Earth disc shown beside the real globe, with tests you can run | Opens on the flat disc, 19 flat-earth layers/tests, globe vs. flat vs. observed cards, message board |
| 4 | quietearth.app | https://quietearth.app/app/ | Deep catalog of Earth observation, environment, infrastructure and society layers | 460 layers in 17 categories, NASA/NOAA/EUMETSAT satellite imagery, live hazard feeds, crime and surveillance catalog |
| 5 | globalhistory.app | https://globalhistory.app/app/ | World history and archaeology map | 90 layers: ruins, fossils, expeditions, shipwrecks, battles, historic disasters and outbreaks |
| 6 | globalwarhistory.app | https://globalwarhistory.app/app/ | Military and war history map | 28 layers: battles from Alexander to Vietnam, air defense and radar, military bases, nuclear history, militia groups |
| 7 | globalbigfootsightings.app | https://globalbigfootsightings.app/app/ | Reported Bigfoot sightings and wild-human traditions worldwide | 8,389 sighting reports, 25 creature layers with 161 story pins, message board |
| 8 | globalsims.app | https://globalsims.app/app/ | Hazard, impact and scenario simulators on one globe | 11 simulators (nuclear, disease, chemical/biological, tornado, asteroid, volcano, wildfire, hurricane, flood, dam break, earthquake) |
| 9 | sdr-mesh.app | https://sdr-mesh.app/app/ | Software-defined radio, mesh radios and RF signals on one map | 44 layers, SDR Workbench with waterfall, trunked radio, digital TV, satellites, mesh radio connection, frequency search |

---

## 2. Shared Platform Capabilities

All nine sites run on the same interactive 3D globe engine (CesiumJS). These were confirmed on the live apps:

- **3D globe with view modes:** 3D, 2D and 2.5D (tilted flat map), chosen from the **View** panel.
- **Base maps:** Natural Earth II, plain globe, OpenStreetMap street map, aerial photo, Sentinel-2, Blue Marble and Earth at night. Terrain options: Simple (fastest), Elevation, Cesium World Terrain.
- **Desktop and mobile:** the same app works on wide desktop screens and phones, with a mobile navigation bar (Layers, Quick Views, List where the site has it).
- **Layers list:** layers are grouped in categories, sorted alphabetically inside each category. **Every layer's icon turns green when that layer is on**, so active layers look the same everywhere.
- **Popups:** every popup/card can be dragged by its title bar and has **Minimize, Full Screen and Close** buttons on desktop and mobile. Full screen fills the window; pressing it again or Escape restores the popup.
- **Address search / fly-to:** "Search address, place, or lat, lon" finds addresses, streets, towns, landmarks and businesses, or accepts typed coordinates. Picking a result drops a pin and offers **"Open with Layer Radius?"**, which draws a 50-mile circle and switches on the layers that have pins inside it (What's Nearby).
- **Layer scope:** "Entire map" (default) or "Radius around me" (10 to 250 miles around your location).
- **Location:** "Use my exact location (GPS)" or "Show my approximate area, city-level".
- **Measuring tape:** tap points on the map to measure ground distance.
- **Street view:** opens the nearest Mapillary street photo; shows photo coverage lines, capture date, previous/next in the sequence, and other photos nearby.
- **Camera controls:** Rotate Earth (slow spin), orientation and zoom panel (heading, tilt, zoom), zoom slider, Reset map.
- **Copy map link:** copies a shareable link that keeps the camera position and the layers that are on.
- **Quick Views:** opens the first-launch picker to jump to a region or category.
- **Pin cards:** tapping a pin opens an info card rendered as HTML.

Site-specific differences:
- **Grid Tester** (website up/down checks) is only on **globalstatus.app**.
- **Right-side live-feed drawer** (Power Outages / Scanners / Tracker / Hunger / Emergencies / Aircraft) and its **List** button are on globalstatus.app, quietearth.app, globalhistory.app, globalwarhistory.app and globalsims.app. They are removed on globalbiblehistory.app, globalbigfootsightings.app and sdr-mesh.app.
- **No opening splash screens.** Lee and Will agreed on Dec 26, 2026 to remove the opening splash screens from all nine sites, because the landing pages are now the front door. None of the nine live `/app/` pages has splash markup. The old splash videos can be reused for marketing.
- **Main landing buttons** open `/app/`, which starts on the default **Aerial photo** map and **"Choose your first view"**. Deep links add `splash=0&welcome=0`.
- **Landing pages** use full-width hero screenshots and a demo modal, opened by the visitor, with videos and slideshows.

---

## 3. globalstatus.app — Global Status

**Domain & App URL:** https://globalstatus.app/ · https://globalstatus.app/app/

**What It Is / Positioning:** The flagship live globe. Aircraft, ships, satellites, disasters, weather, power and internet outages, radio and hundreds of reference layers on one 3D Earth. It is also the staging area that keeps every layer, and the other domain sites are built from it.

**Key Numbers & Highlights**
- **660 layers in 25 categories** (counted on the live app).
- 11 simulators.
- 24,100 military base pins; 139,645 US cell towers; 40,032 power plants; 5,282 airports.
- 31 Grid Tester searches (16 global, 15 United States).

**Complete Layer & Data Breakdown**

| Category | Layers | What it includes |
|----------|-------:|------------------|
| Simulators | 11 | Nuke, Disease, Chemical & Biological Weapons, Tornado, Asteroid (10 m–1 km), Volcano (VEI 2–7), Wildfire (1–72 h), Hurricane (Cat 1–5), Flood & Sea-Level Rise (0.25–10 m), Dam Break (5–200 m), Earthquake (Mw 4.5–9.5) |
| SDR & Mesh | 17 | Local ADS-B / UAT aircraft, AIS vessels, APRS, ACARS/VDL2, weather balloons, HD radio towers, utility meters, radio GPS units, local mesh nodes, Site Mesh Radios, LTE alert areas, receiver range / live signal, amateur satellites (Doppler), HF digital spots, ham repeaters, RF coverage / line of sight |
| Community Feed | 8 | Community ADS-B, UAT, AIS, APRS, ACARS/VDL2, weather balloons, HD radio towers, mesh nodes shared by contributors |
| Flat Earth | 14 | Seasons, Eratosthenes Shadows, Bedford Level, Polaris Altitude, Southern Flight Times, Chicago Skyline from Michigan, 24-Hour Antarctic Sun, Foucault Pendulum, Star Trails, Sun and Moon Spotlights, Gleason's 1892 Map, 1943 Air Map of the World, Antarctic Rim, Distance Ruler |
| Transportation | 26 | Live air traffic, aircraft emergencies, maritime traffic, airports, FAA TFR, flight delays, airport weather, airline routes, FAA routes and navigation aids, ports and shipping chokepoints, traffic signs/signals, historic aviation and train disasters |
| News | 1 | Live Global News (GDELT), last 24 h, refreshed every 15 minutes |
| Live Cams | 12 | State DOT, US highways, US city, Canada 511, Canada roads, Europe roads and lists, Asia & Pacific roads and lists, UK roads (London), border crossings, volcano & nature cameras |
| Space | 28 | ISS, satellites, upcoming launches, aurora / space weather, day/night, Sun Moon and Stars, NASA true-color and night imagery, space centers, radio telescopes |
| Weather | 172 | Weather radar, US weather alerts, hurricanes, GOES loops and mosaics, EUMETSAT Meteosat, NASA precipitation, humidity, temperature, clouds, water vapor, snow, wind, lightning, storm reports, tropical cyclones, rainfall and snow forecasts |
| Natural Disasters | 18 | Earthquakes (live plus USGS and EMSC feeds), volcano alerts, tsunami alerts, wildfires, global disasters, plate boundaries, Holocene and Pleistocene volcanoes |
| Floods & Water | 54 | River gauges, coastal water levels, major dams, ocean buoys, drought monitor, flood outlook, NASA ocean, sea-ice and soil-moisture imagery |
| Power & Communications | 27 | Power outages (US, UK, Canada, Australia), internet outages (US, global), scanners, AM/FM towers, cell towers, power lines, power plants, mesh nodes, jammed GPS, radar and ionosphere sites, submarine cable landings |
| Emergency Services | 7 | Police, sheriff, fire, hospitals & trauma centers, EMS/ambulance stations, jails & prisons, tornado & emergency sirens |
| Surveillance | 16 | ALPR agencies and cameras, CCTV, speed/red-light cameras, street cameras, body-worn cameras, face recognition, cell-site simulators, fusion centers, police drones, real-time crime centers and more |
| Conflict & Military | 10 | Global conflict tracker, military bases, missile defense radars, SAM sites, Duga radars, directed-energy weapons, drones, Five Eyes network |
| Health & Humanitarian | 57 | Disease and animal disease outbreaks, hunger, air quality, historic outbreaks, NASA atmospheric gas and aerosol imagery, air-quality forecasts |
| Firearms | 4 | US and global gun ownership, concealed carry reciprocity, permitless carry status |
| Crime | 13 | US crime index, violent/property crime, vehicle theft, homicide rates, organized crime index, mass shootings, active shooters, firearm deaths, prisons, piracy, sex offender registry counts, city crime incidents |
| History & Archaeology | 53 | Ruins, pyramids, castles, ghost towns, fossils, expeditions, shipwrecks, battles |
| Environment & Energy | 42 | Nuclear disasters, pollution, oil spills, fracking, weather modification, EPA toxic sites |
| Earth & Oceans | 19 | Climate, biomes, geology, oceans, polar research |
| Government & Infrastructure | 18 | Forms of government, borders, prisons, shutdowns, street infrastructure, drone no-fly zones |
| Militias | 4 | National, statewide, local and inactive groups |
| Population | 2 | United States, Global |
| Paranormal | 27 | UFO sightings, Bigfoot, famous encounters and 24 regional cryptid layers |

**Interactive Tools, Simulators & Functions**
- **Live feeds:** live air traffic with ALL TRAFFIC / MILITARY ONLY / AIRLINERS / HELICOPTERS / GROUND filters; maritime traffic with underway/stopped/fast and cargo/tanker/passenger/fishing filters; aircraft emergencies (squawks 7500/7600/7700).
- **Grid Tester:** checks whether public websites answer, grouped as Global (Search everything, World governments, Banks and stock exchanges, Tech, Utilities, Education, Medical, Transportation, Stores, Communications, Military, Shipping, Food, Weather, and more) and United States equivalents. Results show as checked / online / offline / uptime.
- **Live-feed drawer and List:** quick lists of power outages, scanners, conflict tracker, hunger, emergencies and aircraft.
- **Bottom news ticker:** scrolling Live Global News headlines; tapping one flies to its pin.
- **Eleven simulators** with timeline playback (see globalsims.app for details).
- **SDR Workbench and mesh tools** (see sdr-mesh.app for details).
- **Flat Earth view and 14 flat-earth tests** (see noglobe.app).
- **Sun Moon and Stars:** sub-solar and sub-lunar points, planets, about 5,000 naked-eye stars and constellation lines.

**Suggested Landing Page Angles / Feature Callouts**
- "Aircraft, ships, and the grid. Live on one globe." — live air, sea and power layers together.
- 660 layers in 25 categories, from live disasters to history and archaeology.
- Grid Tester: check which public websites are up or down, worldwide or in the US.
- Eleven simulators for learning how hazards and impacts spread.
- Live Global News and public live cameras next to the places they show.

---

## 4. globalbiblehistory.app — Global Bible History

**Domain & App URL:** https://globalbiblehistory.app/ · https://globalbiblehistory.app/app/

**What It Is / Positioning:** An interactive 3D atlas of Bible history. Walk the geography behind the text: dated places, routes, territories and world kingdoms, era by era from Creation to the present-day church, with Play Timelines, study tools and custom illustrations. Welcome text: "Explore 4,000 years of Biblical history on an interactive 3D globe — dated sites, ancient kingdoms, 3D landmarks, archaeology, timelines, and built-in study tools."

**Key Numbers & Highlights**
- **131 layer entries in 16 categories** (130 unique names; "Fall of Jerusalem & First Jewish–Roman War (AD 64–74)" appears in two categories). The current landing page still says "106 layers" — update it to 131.
- **13 Play Timelines** linked by a Previous / Next timeline navigation bar, plus the Adam to Jesus Lifespans chart.
- **1,335 Bible places** in the gazetteer, with confidence ratings.
- **118 custom illustrations live:** 115 scene pictures plus 3 sky panels (two AD 66 sky-sign illustrations in the Fall of Jerusalem layer, and the Revelation 12 "Birth of the King" 3 BC sky chart). Scene pictures appear as framed cards with title, Scripture/historical reference and caption, and an **Enlarge** button that opens a full-screen viewer.
- 37 local heraldry images (tribal emblems, country coats of arms, onward-migration emblems and documents) for Tribe Migrations.
- Built-in KJV Bible reader: all 66 books, 31,102 verses, works offline.
- No opening splash screen (removed Dec 26, 2026).
- Biblical Regions picker: Biblical World, Holy Land / Israel, Jerusalem & Judea, Galilee, Egypt & Sinai, Mesopotamia & Babylon, Asia Minor, Greece & Rome.
- No Grid Tester and no right-side live-feed drawer on this site.

**Complete Layer & Data Breakdown**

**Prophecy (4):** Nebuchadnezzar's Kingdoms (Babylon → Papal Rome) · Daniel's 70 Weeks (457 BC–AD 34 & AD 70) · Fall of Jerusalem & First Jewish–Roman War (AD 64–74) · Revelation: 7 Churches by Prophetic Era.

**Bible Timeline (14):** Play Full Bible Timeline · Play Timeline: Creation, Flood & Babel · Patriarchs & Egypt · Exodus, Conquest & Judges · United Kingdom · Divided Kingdom & Exile · Tribe Migrations & Heraldry · Return, Empires & Maccabees · Life of Jesus · Life of Jesus (3 BC – AD 31) · Early Church & Revelation · Fall of Jerusalem (AD 64–74) · Church History (AD 100 – Present) · Adam to Jesus Lifespans (4004 BC – 3 BC).

**c. 4000–2100 BC · Creation, Flood & Babel (5):** Creation, Eden & Early Rivers · Noah's Flood, Babel & Table of Nations · World Kingdoms: c. 4000–2100 BC · Ancient Near East & Genesis Context (c. 4000–1750 BC) · Creation & Global Flood Evidence (c. 4004–2348 BC).

**2100–1500 BC · Patriarchs & Egypt (8):** Patriarchs (Abraham, Isaac, Jacob & Joseph) · Sodom, Gomorrah & Cities of the Plain · Shur & Havilah · Territories: Canaanite Nations & Patriarchal Lands · World Kingdoms: 2100–1500 BC · Joseph & the Hyksos Pharaohs (c. 1720–1570 BC) · Book of Job & Land of Uz (c. 2100–1900 BC; 10 dated pins with Prev/Next study buttons) · Jacob's Flight & Return (c. 1929–1909 BC; 12 stops).

**1500–1050 BC · Exodus, Conquest & Judges (14):** Exodus Route: Traditional Sites · Proposed Exodus Routes & Mount Sinai Locations (5 routes, 7 Sinai candidates, 4 Red Sea candidates) · Joshua's Campaigns & 12 Spies · Twelve Tribes & Cities of Refuge · 48 Levitical Cities & 6 Cities of Refuge · Judges · Samson & the Philistines · Ruth & Samuel · The King's Highway & Biblical Mountains / Rivers · 42 Wilderness Stations (Numbers 33) · Territories: 12 Tribes of Israel & Neighbors · World Kingdoms: 1500–1050 BC · Israel's Slavery & the 18th Dynasty Exodus · Egypt, Hittites & the Judges World.

**1050–930 BC · United Kingdom (8):** Kings Saul, David & Solomon · The Life of David & United Kingdom (18 dated pins) · David Fleeing Saul (16 stops) · Biblical Battles & Philistine Wars · Biblical Burial Sites & Tombs · Solomon's 12 Districts & Fortified Cities · Territories: United Kingdom & Neighbors · World Kingdoms: 1050–930 BC.

**930–586 BC · Divided Kingdom & Exile (10):** Elijah, Elisha & Prophets · Divided Kingdom Writing Prophets (14 dated pins with Prev/Next) · Divided Kingdom & Exiles · Tribe Migrations & Heraldry (740–722 BC Exile) · Assyrian Empire & Fall of Samaria · Babylonian Exile & Fall of Jerusalem · Assyrian vs. Babylonian Deportations · Daniel's Kingdoms: Babylon & Medo-Persia · Territories: Divided Kingdom & Empires · World Kingdoms: 930–586 BC.

**586–5 BC · Return, Empires & Maccabees (9):** Return from Exile (Ezra, Nehemiah & Esther) · Persian Empire, Cyrus & Return from Exile · Biblical World Empires · Maccabees & Israel under Herod the Great · Alexander, Septuagint & Intertestamental Judea · 400 Silent Years / Intertestamental Period (16 dated pins) · Daniel's Kingdoms: Greece & 4 Diadochi · Territories: Persian, Greek & Hasmonean Lands · World Kingdoms: 586–5 BC.

**5 BC – AD 33 · Life of Jesus (9):** Jesus · Miracles of Jesus · Miracles & Parables of Jesus (AD 27–31) · Passion Week — Day by Day in Jerusalem (AD 31) · Gospel Harmony: 12 Phases of Jesus' Life · Ancient Jerusalem 3D City Layout · Herod the Great & Roman Judea · Territories: Israel in the Time of Jesus · World Kingdoms: 5 BC – AD 33.

**AD 30 – AD 100 · Early Church & Revelation (13):** Peter & Early Apostles · Peter's Ministry Journeys · Paul's Missionary Journeys · 7 Churches of Revelation · Peoples Present at Pentecost (Acts 2) · Where Books of the Bible Were Written · Fall of Jerusalem & First Jewish–Roman War (AD 64–74) · Revelation & First-Century Context (AD 65–96) · Rome, Paul & Nero's Persecution · Roman Legions & Imperial Garrisons · Daniel's Kingdoms: Rome, 10 Divisions & Papal Rome · Territories: Roman Provinces in Acts & Revelation · World Kingdoms: AD 30 – AD 100.

**AD 100 – Present · Church History (7):** Early Church, Fathers & Councils (AD 100–600) · Medieval Church, Monasteries & Pre-Reformers (AD 600–1500) · Reformation, Awakenings & Global Missions (AD 1500–1900) · American & Frontier Missions (1607–1900; 16 dated pins) · Modern Church, Bible Translation & Israel (AD 1900–Present) · Women of God Who Shaped History (AD 326–1940; 12 pins) · Law & Legal Theory in America (c. 1446 BC–Present; 17 dated pins).

**Bible Atlas · Gazetteer, Roads, Waters & Borders (5):** All Bible Places (1,335 · Confidence) · Book & Chapter Map Explorer · Ancient OT/NT & Roman Roads (12 roads) · Biblical Rivers, Seas & Waters (60) · Promised Land Covenant Boundaries (4).

**Biblical Events by Type (6):** Parables of Jesus (23) · Biblical Covenants (13) · Major Prophecies (25) · Visions & Dreams (25) · Divine Judgments (26) · OT Miracles & Expanded Biblical Battles (30).

**Bible Study Tools & Timelines (11):** Kings & Prophets Synchronism · Parallel Bible & World History Timeline · Genealogy & Lifespan Overlap Bars · Distance & Travel-Time Calculator · 3D Elevation Cross-Section Profile · Smart Search · Guided Study & Kids Story Mode · KJV Bible Reader (Built-in, Offline) · Custom Study / Sermon Map Builder & Text Mapper · Weights, Measures, Coins & Hebrew Feasts · Biblical Battles & Military Campaigns (Animated · 31).

**Archaeology, Languages & Church History (6):** Archaeological Discoveries & Inscriptions (30) · Table of Nations (Genesis 10) · Biblical Languages (Hebrew, Aramaic, Greek) · Earthquakes, Eclipses, Plagues & Famines (28 dated events) · Early Church, Councils & Fathers (AD 100–500) · Bible Manuscript Discoveries (14 finds).

**Tribe Migrations & Heraldry (2):** 12 Tribes Migrations & Heraldry (13 tribal houses) · Play Tribe Migrations Timeline.

**Interactive Tools, Simulators & Functions**
- **Play Timelines:** chronological players with Play/Pause, Prev/Next, speed and a readout for each step. The main player has three modes: Pins, Territories, or Both (pins while each era's territory overlay shifts). Turning on a map layer never starts playback by itself.
- **Timeline Navigation bar:** Previous / Next buttons on every Play Timeline popup step to the previous or next timeline in chronological order, keeping full-screen mode if it was on.
- **Church History Play Timeline:** 64 dated pins across four eras (AD 100–600, 600–1500, 1500–1900, 1900–Present), with scene pictures in the readout.
- **Life of Jesus Play Timeline (3 BC – AD 31):** 34 dated stops from the birth (Sept 11, 3 BC) to the Ascension.
- **Fall of Jerusalem Play Timeline:** animated Roman advances, Christian escape routes, refugee inflow and siege rings, with a "What Scripture Said" vs. "What Happened" readout.
- **Play Tribe Migrations Timeline:** colored tribal allotments, advancing migration corridors, destination lands and battle markers; tribe selector, play/pause, speed, scrub slider and follow camera.
- **Adam to Jesus Lifespans:** overlapping lifespan bars from Adam to Jesus on Anno Mundi and BC scales.
- **Kings & Prophets Synchronism:** Israel and Judah kings side by side (1050–586 BC) with aligned prophets.
- **Parallel Bible & World History Timeline:** four synchronized tracks, 4004 BC to present.
- **Genealogy & Lifespan Overlap Bars:** family trees (Matthew vs. Luke, 12 Tribes, House of David, Herodians) and a connection finder across 2,500+ Biblical people.
- **Distance & Travel-Time Calculator:** distances between places with on-foot, donkey/caravan, mounted and ship travel times.
- **3D Elevation Cross-Section Profile:** terrain profiles such as Jericho → Jerusalem or Mediterranean → Dead Sea.
- **Smart Search:** 1,335 places, modern site names, 8,742 verse mentions and topics, plus nearby Biblical places within 30 km.
- **Guided Study & Kids Story Mode:** four tours — Kids "Start at the Beginning", Life of Jesus in 12 sessions, Footsteps of Paul, Where God Dwells.
- **KJV Bible Reader:** read and search all 66 books offline; Scripture references on pins open the reader.
- **Custom Study / Sermon Map Builder & Text Mapper:** paste a passage or notes to map places, build multi-stop maps, save locally and export a PNG.
- **Weights, Measures, Coins & Hebrew Feasts:** convert Biblical units and coins; the 12 Hebrew months and feasts.
- **Biblical Battles & Military Campaigns:** 31 dated battles and 5 animated campaigns.
- **Book & Chapter Map Explorer:** pick a book and chapter to map its places.
- **Study cards:** dated cards pair Scripture with historical context; many include Prev / Next study buttons for full-screen study.
- **Illustrations:** framed scene pictures with an Enlarge full-screen viewer; sky panels for AD 66 and the Revelation 12 birth sky.

**Suggested Landing Page Angles / Feature Callouts**
- "Walk the geography behind the text." Press play and watch Bible history unfold in date order across 13 Play Timelines.
- 131 layers across 16 categories, from Creation to Church History (AD 100 – Present).
- 118 custom illustrations bring Bible scenes, prophets, battles and church history to life.
- A complete study desk: built-in offline KJV reader, Smart Search over 1,335 places, genealogy, distance calculator and sermon map builder.
- Prophecy on the map: Daniel's kingdoms, Daniel's 70 Weeks, and the 7 Churches of Revelation by prophetic era.

---

## 5. noglobe.app — No Globe

**Domain & App URL:** https://noglobe.app/ · https://noglobe.app/app/

**What It Is / Positioning:** The Flat Earth beside the real globe. The site opens straight into the Flat Earth disc (north-polar azimuthal equidistant projection). Airline routes, southern flight times, daylight and classic tests draw on the disc, and each test card compares the globe model, the flat model and what was observed.

**Key Numbers & Highlights**
- **19 Flat Earth layers/tests** plus the **Message Board** (20 entries).
- 4 hands-on tests unique to noglobe.app: Line of Sight Over Water, Lunar Eclipse, Gyroscope, Balloons & GPS.
- No opening splash screen (removed Dec 26, 2026).
- 3D / 2D / 2.5D views stay available in the View panel.

**Complete Layer & Data Breakdown**

*Flat Earth (19):*
- **GLOBAL AIRLINE ROUTES** — scheduled nonstop routes drawn on the disc; tap a route for details.
- **SEASONS** — a year timeline with daylight and darkness rings on the disc.
- **ERATOSTHENES SHADOWS** — Sun angles at Syene and a second city at noon on the June solstice.
- **BEDFORD LEVEL** — Rowbotham 1838 and Wallace 1870 on the 6-mile Old Bedford River.
- **POLARIS ALTITUDE** — Polaris altitude at a tapped latitude, and where it drops below the horizon.
- **SOUTHERN FLIGHT TIMES** — scheduled southern routes and distances on the globe and the disc.
- **CHICAGO SKYLINE FROM MICHIGAN** — 2015 photos, with observer height and refraction sliders.
- **24-HOUR ANTARCTIC SUN** — December Antarctic sun, tied to the Seasons clock.
- **FOUCAULT PENDULUM** — rotation rate at a picked latitude.
- **STAR TRAILS** — which way the stars circle in the north and in the south.
- **SUN AND MOON SPOTLIGHTS** — where the Sun and Moon are overhead on the disc.
- **GLEASON'S 1892 MAP** — Gleason's flat map laid over the disc.
- **1943 AIR MAP OF THE WORLD** — laid over the disc; tap a red airline line for distances.
- **ANTARCTIC RIM** — the Antarctic coast and ice edge as the outer ring.
- **DISTANCE RULER** — tap two cities for globe and flat-disc distances.
- **LINE OF SIGHT OVER WATER** — a light or laser and target across water, a ship sailing away hull first, heights and refraction.
- **LUNAR ECLIPSE** — NASA's 2021–2030 eclipses, animated shadow on the Moon, and where each was visible.
- **GYROSCOPE** — a running gyroscope with a time-speed control and drift at a picked latitude.
- **BALLOONS & GPS** — balloon altitude slider: horizon distance, dip, horizon bend in a camera, and GPS satellite coverage.

*Message Board (1):* MESSAGE BOARD.

**Interactive Tools, Simulators & Functions**
- **Test cards:** each test puts pins at the real sites, draws lines, sets the clock where the date matters, and opens a card with GLOBE MODEL / FLAT MODEL / OBSERVED in neutral wording. One test runs at a time.
- **Message board:** a MESSAGE BOARD button opens a full-screen board of topics and comments. No sign-up: a display name remembered on the device. With the board layer on, tapping empty map offers "start a topic here". A pin opens the topic with JOIN DISCUSSION. A bottom ticker scrolls topic titles.
- **Resources & About:** header button with what the site is, research sites, Rowbotham's *Zetetic Astronomy*, *Behind the Curve*, and data sources.
- **Latitude/longitude grid** toggle.
- Shared tools: address search, measure, street view, layer scope, copy map link, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "The Flat Earth. Compared with the real globe."
- 19 flat-earth tests, from Eratosthenes' shadows to lunar eclipses and balloons & GPS.
- Every test card sets globe model, flat model and observed side by side.
- Hands-on sliders: observer height, refraction, balloon altitude, time speed.
- Community message board pinned on the map.

---

## 6. quietearth.app — Quiet Earth

**Domain & App URL:** https://quietearth.app/ · https://quietearth.app/app/

**What It Is / Positioning:** The deep catalog site: Earth observation from NASA, NOAA and EUMETSAT, oceans, hazards, infrastructure, and society layers such as crime and surveillance. Welcome text: "Monitor natural Earth activity on an interactive 3D globe — earthquakes, volcanoes, weather, and geophysical layers."

**Key Numbers & Highlights**
- **460 layers in 17 categories.**
- 172 weather layers, including 32 EUMETSAT Meteosat products and NASA satellite products.
- Live feeds: USGS/EMSC earthquakes, wildfires, river gauges, drought, EPA toxic sites.
- Bottom news ticker is kept on this site.

**Complete Layer & Data Breakdown**

| Category | Layers | Breakdown |
|----------|-------:|-----------|
| Weather | 172 | NASA precipitation (7), relative humidity (6), temperature (14), clouds (43), water vapor (8), snow (4), ocean wind speed (2), brightness temperature (33); GOES & global satellite mosaics (9); EUMETSAT Meteosat (32); tropical cyclones (3); rainfall forecasts & snow (6); lightning density; storm reports; global weather radar; US weather alerts; hurricanes |
| Floods & Water | 54 | NASA ocean & sea ice (22), NASA soil moisture (25), coastal water levels, major dams, river gauges in flood, NDBC ocean buoys (1,357), drought monitor, river gauge stages, flood outlook |
| Health | 50 | NASA atmospheric gases (27), NASA aerosols (16), US ozone and PM2.5 forecasts (2), USA air quality, global disease outbreak, animal disease outbreak, global hunger, infectious disease quarantines |
| Environment & Energy | 30 | Oil, gas, coal & fracking (8), geoengineering & weather modification (16), EPA Superfund and Toxics Release Inventory (2), most radioactive locations, plastic pollution, restored landfills, New Jersey toxic legacy |
| Space | 22 | ISS, satellites, upcoming launches, aurora, day/night, Sun Moon and Stars, NASA true-color & night imagery (15), space centers and launch sites |
| Earth & Oceans | 19 | Climate, biomes & geology (11), oceans (7: El Niño zone, giant waves, hydrothermal vents, whale strandings, deepest points, trenches, thermohaline circulation), Antarctic research bases |
| Surveillance | 16 | ALPR agencies (3,850) and community-mapped ALPR cameras (147,829), CCTV (43,581), speed & red-light cameras, street cameras, and agencies using body-worn cameras, face recognition, cell-site simulators, drones, gunshot detection, fusion centers, predictive policing, real-time crime centers, video analytics, camera registries, investigative platforms |
| Power & Communications | 15 | Power outages (US, UK, Canada, Australia), internet outages (US, global), power plants (40,032), power lines, weather radar stations, AERONET (1,676), coal, solar and waste-to-energy plants |
| Transportation | 13 | Live air traffic, aircraft emergencies, maritime traffic, airports, FAA TFR, flight delays, airport weather, airline routes, FAA routes, shipping chokepoints, US principal ports, traffic signs, traffic signals & crossings |
| Crime | 13 | US crime index, violent crime, property crime, motor vehicle theft, city crime incidents, homicide rates, organized crime index, mass shootings, active shooters, firearm deaths, prisons, piracy, registered sex offender counts |
| Live Cams | 12 | Public road, city, border and volcano/nature cameras |
| Government & Infrastructure | 12 | Government, borders & society (9), Native American lands, FAA drone no-fly zones, street infrastructure |
| Natural Disasters | 18 | Earthquakes, USGS feeds (live), EMSC earthquakes, volcano alerts, Holocene (1,209) and Pleistocene (1,457) volcanoes, plate boundaries, wildfires, US wildland fire incidents, tsunami alerts, global disasters |
| Emergency Services | 7 | Police (14,252), sheriff (3,965), fire (52,010), hospitals (7,966), EMS/ambulance (2,327), jails & prisons (3,345), sirens (6,230) |
| Firearms | 4 | US and global gun ownership, concealed carry reciprocity, permitless carry status |
| Population | 2 | Global, United States |
| News | 1 | Live Global News |

**Interactive Tools, Simulators & Functions**
- Satellite imagery layers drawn over the globe (NASA GIBS, NOAA nowCOAST, EUMETSAT), including the animated GOES East & West cloud loop.
- Live hazard and weather feeds with pin cards.
- Live camera cards with live video or refreshing snapshots.
- Crime layers shown as state/country shading or single-dot pins.
- Shared tools: address search and What's Nearby, layer scope radius, measure, street view, live-feed drawer and List, bottom news ticker.

**Suggested Landing Page Angles / Feature Callouts**
- 460 layers, from satellite weather to the deep catalog.
- Earth from orbit: NASA, NOAA GOES and EUMETSAT Meteosat imagery on one globe.
- Live hazards: earthquakes, volcanoes, wildfires, floods, drought and storms.
- Infrastructure and emergency services: outages, power plants, police, fire, hospitals, sirens.
- Society layers: crime, surveillance technology, firearms policy and government.

---

## 7. globalhistory.app — Global History

**Domain & App URL:** https://globalhistory.app/ · https://globalhistory.app/app/

**What It Is / Positioning:** World history and archaeology on an interactive 3D globe: ancient ruins, fossils, expeditions, shipwrecks, battles, and recorded disasters. Welcome text: "Explore world history on an interactive 3D globe — ancient empires, historical sites, and timelines."

**Key Numbers & Highlights**
- **90 layers in 6 categories.**
- About 2,180 pins across the 90 layers (sum of the per-layer counts).
- Wikidata battle layers: Napoleonic Wars 342, Western Front 1914–1918 123, Eastern Front 82, Korean War 67, Vietnam War 61.

**Complete Layer & Data Breakdown**

**History & Archaeology (53)**
- *Battles, Wars & Conquerors (5):* American Civil War Part 1 (1861–1863, 24) · American Civil War Part 2 (1863–1865, 24) · American Revolution Battle Sites (25) · Campaigns of Alexander the Great (22) · WWII Battles: The Western Front (1939–1945, 28).
- *Battles (5):* Eastern Front (82) · Korean War (67) · Napoleonic Wars (342) · Vietnam War (61) · Western Front 1914–1918 (123).
- *Migration & Human History (7):* Amistad Slave Route and Revolt (10) · Exodus Route: Traditional Sites (11) · Global Rise and Fall of Civilizations Linked to Climate Change (18) · Global Stages of Human Evolution (20) · Native American Settlement in Alaska and Beringia (10) · The Oregon, California and Mormon Trails (21) · The Santa Fe Trail and El Camino Real (18).
- *Ancient Ruins, Castles & Ghost Towns (12):* Ancient Ruins of Africa, Asia, Europe, South and Central America (20 each) · Classic European Castles (20) · Ghost Towns of Asia (20) · Ghost Towns of the United States (20) · Global Ancient Lost Cities (20) · Global Ancient Pyramids (20) · Global Ancient Submerged Cities (20) · Global Megalithic & Stone Monuments (20) · Historical Ruins of the United States (20).
- *Explorers & Expeditions (8):* First Successful Ascent of K2 (7) · Voyage of the Beagle (27) · Hillary's Mount Everest Climb (10) · Isabella Bird's Yangtze Exploration (10) · Lewis and Clark (16) · Mikael Strandberg's Yemen Expedition (5) · Shackleton's Trans-Antarctic Expedition (11) · Travels of Marco Polo (20).
- *Fossil Sites (5):* Africa (18) · Antarctica, Australia and Oceania (18) · Asia (17) · Europe (18) · North and South America (22).
- *Cities of the Dead (1):* Global Cities of the Dead: Necropolises and Cemeteries (26).
- *Fairs & Olympics (2):* Global Fairs and Expositions 1851–2012 (23) · Sochi 2014 Winter Olympics Venues (14).
- *Shipwrecks & Maritime History (8):* Historic Ships in Maritime Museums (32) · Ship Graveyards (15) · Shipwrecks Visible by Satellite (15) · Sunken Ships of the Atlantic (24), Great Lakes (21), Indian Ocean and Red Sea (21), Mediterranean, North, Baltic and Black Seas (26), Pacific (27).

**Transportation (12)** — *Historic Air & Rail Disasters:* Commercial Propeller-Driven Airplane Crashes 1920–1960 and Global Commercial Aviation Crashes by decade 1961–2013 (25 each) · Great Train Wrecks 1830–1930, 1930–1949 and 2010–2014 (25 each) · Plane Wrecks and Boneyards Seen by Satellite (11) · Malaysia Airlines MH17 (11).

**Environment & Energy (10):** Three Mile Island 1979 (9) · Chernobyl meltdown (11) and fallout (13) · Fukushima meltdown (12) and fallout (14) · Honeywell UF6 release 2014 (4) · North Korean nuclear test mountain collapse 2017 (5) · Westinghouse Columbia uranium leak 2018 (4) · Global Environmental Disasters (25) · Global Worst Oil Spill Disasters (24).

**Health (7)** — *Historic Disease Outbreaks:* Candida auris (10) · SARS 2002–2003 (11) · Mad Cow / BSE (8) · MERS (9) · Ebola 1976–2015 (22) · US fungal meningitis 2012–2013 (8) · US measles 2012–2019 (9).

**Government & Infrastructure (6):** Effects of a No-Deal Brexit (14) · US Government Shutdown 2018–2019 (10) · Company Towns in the United States (18) · Places Affected by the 2013 US Government Shutdown (14) · The Italian Renaissance (17) · U.S. Violence in the Cause for a Purer Community (18).

**Earth & Oceans (2):** Global History of Climate Change 2000–2012 (17) · Global Origins of Darwin's *The Origin of Species* (13).

**Interactive Tools, Simulators & Functions**
- Pin cards with place, date/year where recorded, and description.
- Battle layers from Wikidata saved on the site (cards show name and year where a start date is recorded).
- Shared tools: address search and What's Nearby, layer scope, measure, street view, live-feed drawer and List, copy map link, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "From ancient ruins to historic journeys." 90 layers of world history and archaeology.
- Ancient wonders: pyramids, lost and submerged cities, megaliths, castles and ghost towns.
- Follow the explorers: Marco Polo, Lewis and Clark, the Beagle, Shackleton, Everest and K2.
- Shipwrecks of every ocean, plus museum ships and satellite-visible wrecks.
- Battles from Alexander the Great to Vietnam, and the recorded disasters of the modern age.

---

## 8. globalwarhistory.app — Global War History

**Domain & App URL:** https://globalwarhistory.app/ · https://globalwarhistory.app/app/

**What It Is / Positioning:** Military and war history on an interactive 3D globe: battles and campaigns on the ground they were fought, air defense and radar sites, military bases, nuclear history and US militia groups. Welcome text: "Explore military and war history on an interactive 3D globe — historic battles, conflicts, and timelines."

**Key Numbers & Highlights**
- **28 layers in 5 categories.**
- 24,100 military base pins.
- 142 US militia groups across 4 layers (9 national, 37 statewide, 86 local, 10 inactive).

**Complete Layer & Data Breakdown**

**History & Archaeology (10)**
- *Battles, Wars & Conquerors (5):* Campaigns of Alexander the Great (22) · American Revolution Battle Sites (25) · American Civil War Part 1 (24) · American Civil War Part 2 (24) · WWII Battles: The Western Front (1939–1945, 28).
- *Battles (5):* Napoleonic Wars (342) · Western Front 1914–1918 (123) · Eastern Front (82) · Korean War (67) · Vietnam War (61).

**Conflict & Military (10):** GLOBAL CONFLICT TRACKER · GLOBAL MILITARY BASES (24,100) · Global Missile Defense Radars (19) · Global Five Eyes STONEGHOST Surveillance Network (16) · UAV Drones over the USA (14) · Fortress Russia: Air Defence and SAM Sites (12) · Global Lasers and Directed-Energy Weapons (10) · Global Surface-to-Air Missile Sites and Shootdowns (10) · UAV Drone Strikes in Pakistan (9) · The Russian Woodpeckers (Duga Radars, 5).

**Transportation (1):** Malaysia Airlines MH17 Shot Down by SA-11 Buk (2014, 11).

**Environment & Energy (3)** — *Nuclear Disasters & Tests:* Global Nuclear Detonations and Test Sites (28) · Global Nuclear Nightmares (Hibakusha, 21) · 2017 North Korean Nuclear Test Mountain Collapse (5).

**Militias (4):** NATIONAL GROUPS (9) · STATEWIDE GROUPS (37) · LOCAL GROUPS (86) · INACTIVE GROUPS (10).

**Interactive Tools, Simulators & Functions**
- Live Global Conflict Tracker.
- Pin cards with battle names and years where recorded.
- Shared tools: address search and What's Nearby, layer scope, measure, street view, live-feed drawer and List, copy map link, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "Campaign maps. Terrain and battle dates."
- Battles from Alexander the Great and the American Revolution to the World Wars, Korea and Vietnam.
- 24,100 military bases, plus missile defense radars, SAM sites and air defense networks.
- Nuclear history as a record: detonations, test sites and the people affected.
- Live global conflict tracker alongside the historical record.

---

## 9. globalbigfootsightings.app — Global Bigfoot Sightings

**Domain & App URL:** https://globalbigfootsightings.app/ · https://globalbigfootsightings.app/app/

**What It Is / Positioning:** Reported Bigfoot sightings and Bigfoot-like creatures from around the world on one 3D globe, with a community message board. Welcome text: "Explore reported Bigfoot sightings and the community message board on an interactive 3D globe."

**Key Numbers & Highlights**
- **27 layers:** BIGFOOT, FAMOUS BIGFOOT ENCOUNTERS, 24 regional creature layers, and the MESSAGE BOARD.
- **8,389 Bigfoot sighting reports** (public BigfootMap.com sightings layer), spread over 1,810 places; **6,754** have a short written story on the site. Reports are classed A (clear sighting), B (heard or seen unclearly) or C (second-hand).
- **161 story pins** across the 25 creature layers (for example Yeti 36, Yowie 24, Skunk Ape 10).
- BIGFOOT is switched on when the site opens; sightings are drawn as the Bigfoot figure.
- Flat layer list (no category headers).
- No opening splash screen (removed Dec 26, 2026).

**Complete Layer & Data Breakdown**
- **BIGFOOT** — reported sightings across North America.
- **FAMOUS BIGFOOT ENCOUNTERS** — best-known cases (5 pins).
- **North America:** Skunk Ape (Florida, 10) · Fouke Monster (Arkansas, 8) · Grassman (Ohio, 4) · Momo (Missouri, 3) · Woodbooger (Virginia, 3) · Urayuli (Alaska, 3).
- **Asia:** Yeti (Himalayas, 36) · Yeren (China, 4) · Orang Pendek (Sumatra, 3) · Hibagon (Japan, 1) · Almas (Mongolia & Central Asia, 8) · Almasty (Caucasus, 7) · Chuchunya (Siberia, 2) · Nguoi Rung (Vietnam, 2) · Barmanu (Pakistan, 3) · Mande Burung (India, 10) · Nittaewo (Sri Lanka, 3).
- **Australia & Oceania:** Yowie (Australia, 24) · Maero (New Zealand, 4).
- **South & Central America:** Mapinguari (Amazon, 9) · Sisimite (Central America, 2).
- **Europe & Africa:** Big Grey Man (Scotland, 4) · Agogwe (East Africa, 2) · Nandi Bear (East Africa, 1).
- **MESSAGE BOARD** — community topics pinned on the map.

**Interactive Tools, Simulators & Functions**
- **Sighting cards:** place, date, class and the site's short write-up of the report. Cards say a pin is a report, not a confirmed animal.
- **Creature pins:** each creature has its own colored Bigfoot figure; figures grow as you zoom in.
- **Message board:** MESSAGE BOARD button at the top opens a full-screen board (topics and comments, no sign-up, display name only). Board pins on the map; tap empty map to start a topic there; bottom ticker scrolls topic titles and flies to the pin.
- No right-side live-feed drawer or List button.
- Shared tools: address search and What's Nearby, layer scope, measure, street view, copy map link, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "Every reported track, howl, and county hotspot."
- 8,389 reported sightings on one map, thousands with their own short story.
- Wild-human traditions worldwide: Yeti, Yowie, Skunk Ape, Fouke Monster, Orang Pendek and more.
- Famous Bigfoot encounters.
- Community message board pinned on the map.

---

## 10. globalsims.app — Global Sims

**Domain & App URL:** https://globalsims.app/ · https://globalsims.app/app/

**What It Is / Positioning:** Eleven hazard, impact and scenario simulators on one 3D globe. Illustrative models for learning, not predictions. Welcome text: "Start with a region or pick a simulator below to run nuclear, disease, chemical, weather, or disaster simulations on the 3D globe."

**Key Numbers & Highlights**
- **11 simulators.**
- Disease simulator: 103 diseases. Chemical & Biological simulator: 51 chemical + 32 biological agents (186 catalog items in total).
- Historical presets, e.g. asteroid (Chelyabinsk 2013, Tunguska 1908, Meteor Crater), volcano (St. Helens 1980, Pinatubo 1991, Tambora 1815, Eyjafjallajökull 2010, Vesuvius 79 CE), and 18 earthquake presets.
- No opening splash screen (removed Dec 26, 2026).

**Complete Layer & Data Breakdown**

| Simulator | What it models |
|-----------|----------------|
| NUKE SIMULATOR | Tap ground zero, pick one of 33 named weapons or type a yield (tons, kilotons, megatons), choose airburst or surface burst; draws blast rings, fireball and crater; blast area table |
| DISEASE SIMULATOR | Pick a disease, place an illustrative case; generic response zones, historical outbreaks, staged timeline; historical pandemic presets with info cards |
| CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR | Pick an agent, place an illustrative incident; protective-action zones, historical incidents, animated billowing cloud |
| TORNADO SIMULATOR | Set touchdown, drag handles for path and heading, pick EF0–EF5 and speed; animated tornado, damage path and counts |
| ASTEROID SIMULATOR | Size 10 m–1 km; impact point; entry, airburst height, crater and blast rings |
| VOLCANO SIMULATOR | VEI 2–7; pick a volcano and wind; ash spread and thickness |
| WILDFIRE SIMULATOR | 1–72 h; fire start, wind, fuel and slope; spreading fire outline |
| HURRICANE SIMULATOR | Category 1–5 storm surge on a clicked coast |
| FLOOD & SEA-LEVEL RISE | 0.25–10 m water level on low coastal land |
| DAM BREAK | 5–200 m stored water released above a valley; historical cases |
| EARTHQUAKE SIMULATOR | Mw 4.5–9.5; historical or future presets or a clicked epicenter; seismic waves, intensity and tsunami rings |

**Interactive Tools, Simulators & Functions**
- Shared simulator panels with pickers, timeline playback (Play/Pause, Reset, step arrows, speed, slider) and readouts.
- Population-based counts in the path for simulators such as tornado.
- Nuke simulator history pins: historic nuclear sites, the 1945 atomic bombings, nuclear-armed states and NATO nuclear-sharing hosts (country level).
- Every simulator is labeled as an illustrative estimate for public-safety education, not a prediction.
- Shared tools: address search, layer scope, measure, street view, live-feed drawer and List, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "Every shockwave, modeled before it hits."
- Eleven simulators: storms, earth and water, impacts, and high-consequence scenarios.
- Replay history: Tunguska, Tambora, Mount St. Helens and famous earthquakes as presets.
- Nuclear blast rings from 20 tons to 100 megatons.
- Illustrative models for learning — not official forecasts.

---

## 11. sdr-mesh.app — SDR Mesh

**Domain & App URL:** https://sdr-mesh.app/ · https://sdr-mesh.app/app/

**What It Is / Positioning:** Your SDR, your mesh, one map. Connect an RTL-SDR, HackRF or PortaPack and watch the waterfall; pair a Meshtastic or MeshCore node and see the nodes it hears. Welcome text: "Explore live SDR radio receivers, LoRa mesh nodes, and RF signals on an interactive 3D globe."

**Key Numbers & Highlights**
- **44 layers in 5 categories.**
- SDR Workbench with 16 tabs.
- 19 tuner presets (FM, Airband, APRS, AIS, sondes, ADS-B, UAT, ACARS, mesh, pagers, satellites, CB, GMRS/FRS, MURS, ATSC TV, BLE and more) and 5 modes (WFM, NFM, AM, USB, LSB).
- 139,645 US cell tower pins.
- Frequency search data by US ZIP / Canadian postal code ships with this site.
- No opening splash screen (removed Dec 26, 2026).
- No right-side live-feed drawer or List button.

**Complete Layer & Data Breakdown**

**SDR & Mesh (17):** LOCAL ADS-B AIRCRAFT · LOCAL UAT AIRCRAFT · LOCAL AIS VESSELS · LOCAL APRS STATIONS · LOCAL ACARS / VDL2 · LOCAL WEATHER BALLOONS · LOCAL HD RADIO TOWERS · LOCAL UTILITY METERS · LOCAL RADIO GPS UNITS · LOCAL MESH NODES · SITE MESH RADIOS · LTE ALERT AREAS · RECEIVER RANGE / LIVE SIGNAL · AMATEUR SATELLITES (DOPPLER) · HF DIGITAL SPOTS (FT8/WSPR/CW) · HAM REPEATERS (VHF/UHF) · RF COVERAGE / LINE OF SIGHT.

**Community Feed (8):** COMMUNITY ADS-B AIRCRAFT · COMMUNITY UAT AIRCRAFT · COMMUNITY AIS VESSELS · COMMUNITY APRS STATIONS · COMMUNITY ACARS / VDL2 · COMMUNITY WEATHER BALLOONS · COMMUNITY HD RADIO TOWERS · COMMUNITY MESH NODES.

**Power & Communications (12):** GLOBAL AM FM TOWERS · USA CELL TOWERS · GLOBAL JAMMED GPS SIGNALS · GLOBAL MESH NODES · SCANNERS · Global ELF, VLF, and ULF Transmission Sites (15) · Global HAARP and Ionospheric Heaters (7) · High-Frequency Active Auroral Research Program (HAARP, 5) · Global Ionosonde (DIGISONDE) Network (14) · Global Middle Atmosphere, MST, MF, and Meteor Radars (11) · Global Super Dual Auroral Radar Network (SuperDARN, 21) · Global Submarine Telecommunication Cable Landings (18).

**Space (6):** Global Radio Telescopes and Space Communications (25) · The Expanded Very Large Array (EVLA) · Very Long Baseline Array (VLBA) · The Low-Frequency Array (LOFAR) · Giant Metrewave Radio Telescope (GMRT) · DORIS Orbit Determination System.

**Transportation (1):** US Flight Navigation Aids: VOR, NDB & DME (FAA).

**Interactive Tools, Simulators & Functions**
- **Connect SDR (WebUSB):** HackRF One / Pro, PortaPack running Mayhem, RTL-SDR. Remote SDR over rtl_tcp / WebSocket bridge. Nothing starts until you click Connect SDR.
- **SDR Workbench tabs:** TUNER & WATERFALL · SEARCH (frequency search by country, state, US ZIP, Canadian postal code or GPS) · TRUNKED · TV & SATS · SHARE FEEDS · TRANSMIT · MESH RADIO · GLOBAL CHAT · SPECTRUM & SEARCH · PAGERS · DEVICES · BLUETOOTH · VOICE & HAM · TRAINS · CELL · CAPTURE · LOG.
- **Tuner & Waterfall:** spectrum and waterfall, presets, modes, gain, squelch, scan.
- **Scan Bank:** save channels from frequency search results and step through them with a chosen dwell.
- **Trunked radio decoding:** P25, DMR, NXDN, TETRA, Smartnet/Type II, EDACS, LTR, MPT-1327.
- **TV & Satellites:** Digital TV (ATSC) channel scanner, guide and viewer with pop-out window; NOAA APT, Meteor-M LRPT and ISS SSTV images.
- **Scanner extras:** NOAA Weather Radio with SAME alert decoder, TV tower aiming helper, call recorder, CTCSS/DCS tone squelch, FM RDS display, analog video/FPV viewer, foxhunt signal meter.
- **Transmit tab:** HackRF test transmissions for licensed amateur / ISM use or a dummy load (CW beacon, tone/FM test, SSTV test card, bench OOK), with audio preview.
- **Connect Mesh:** read a Meshtastic or MeshCore radio over USB or Bluetooth; local mesh nodes, hop/signal lines, node telemetry, Ping / Range Test, delivery ACK badges. Text messages (channel or direct) are sent only when the user taps SEND.
- **GLOBAL CHAT:** optional web chat relay; share/receive start off.
- **RF Coverage / Line of Sight:** terrain-aware coverage using elevation data.
- Shared tools: address search, layer scope, measure, street view, copy map link, full-screen popups.

**Suggested Landing Page Angles / Feature Callouts**
- "Your SDR. Your mesh. One map."
- Plug in an RTL-SDR, HackRF or PortaPack and watch the live waterfall.
- Decode aircraft, ships, APRS, weather balloons, trunked radio, digital TV and weather satellites — and see them on the map.
- Pair a Meshtastic or MeshCore node over USB or Bluetooth and map the mesh it hears.
- 44 layers of receivers, community feeds, radio sites and radio telescopes.

---

## 12. Notes for Landing Page Updates

- **Layer counts to use:** globalstatus.app 660 · quietearth.app 460 · globalbiblehistory.app 131 entries (130 unique names) · globalhistory.app 90 · sdr-mesh.app 44 · globalwarhistory.app 28 · globalbigfootsightings.app 27 · noglobe.app 19 flat-earth layers + message board · globalsims.app 11 simulators.
- **globalbiblehistory.app** landing page currently says "106 layers" and "Eleven timeline players"; the live app has 131 layer entries and 13 Play Timelines (plus the Adam to Jesus Lifespans chart). It also now has 118 custom illustrations.
- Counts for pins come from the site's saved layer counts and data files; live feeds change over time.
