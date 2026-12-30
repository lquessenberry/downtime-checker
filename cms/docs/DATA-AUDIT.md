# Global Status data structure audit

Audited: Sun Nov 29, 2026 (America/Chicago). Base: `feat/globalstatus-prod` @ `b616a8e` (Will's PR #253),
plus `feat/frankenphp-live-poller` @ `c3919b0` (poll-cache.php, manifest, Caddy), `feat/app-asset-sets`
(favicon cache, PR #198) and `feat/news-osint` (spec only, no code on prod yet).

The machine-readable version of this inventory is `cms/web/modules/custom/gs_core/seed/*.json`, generated
by `python3 cms/scripts/build_seed.py` straight from the repo. The counts below come from that run.

## 1. Headline numbers

| What | Count | Where it lives today |
| --- | --- | --- |
| Layer groups (categories in the LAYERS picker) | 20 (+1 proposed: Live World News) | `index.html` `<details data-layer-group>`, 4 more in `extra-layers-registry.js` `newGroups`, again in `welcome.js` tiles |
| Layers (toggles) | 600 today (+14 proposed news layers) | 51 hand-written in `index.html`, 471 in `extra-layers-registry.js`, 8 in `community-layers.js`, 8 in `live-cams.js`, 13 in `sdr-popup.js`, 48 simulators in `sims/catalog.json`, plus nuclear history |
| Wired upstream sources | **122** | 43 server-polled (22 poller jobs + 21 live-cam networks), 35 fetched straight from the browser, 42 static/offline builds, 2 manual exports (SPLC, ADL) |
| Link-only sources | 9 | `scripts/geo-feeds/catalog.json` (RadioReference, NSOPW, etc.) |
| Candidate feeds catalogued, not wired | 170 | `scripts/geo-feeds/catalog.json` (191 rows, 12 overlap wired feeds) |
| Providers / designators | 230 distinct provider strings, 10 designators | spread across PHP, JS, Python, JSON `source`/`credit` fields |
| Simulators | 48 disease/chem-bio + 33 nuclear weapons | `sims/catalog.json`, `sims/items/*.json`, `sims/nuke-weapons.json` |
| Curated pins | 2,786 pack pins + 4 nuclear history sites | `layers-data/pack-1..9.json` (positional arrays), `sims/nuclear.json` |
| Reference geometry | 302 regions (countries + US states), 3,222 counties, 51,848 places | `api/internet-centroids.json`, `api/county-centroids.json`, `api/place-centroids.json`, `geo/*.json` |

## 2. Source inventory

Legend for **Mode**: `poll` = PHP poller writes a snapshot under `globalstatus/data/` (cron `*/5` via
`poll-runner.php`, FrankenPHP worker on staging); `client` = the browser calls the upstream itself;
`static` = built offline into a committed file; `manual` = manual export only; `link` = never fetched.

### 2a. Server-polled (hot path, `poll-lib.php`, `router.php`, `poll-cache.php`)

| Source (cache name) | Upstream | License / terms | Cadence (s) | Storage | Key fields | Consumer layer(s) | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| aircraft | adsb.lol `/v2` hubs, LADD, PIA, 7700 | ODbL 1.0 | 300 | `data/aircraft-cache.json` | `hex, lat, lon, alt, gs, track, t, r, squawk` | TRANSPORTATION > LIVE AIR TRAFFIC | ~500 req/day cap. Merged with community ADS-B in PHP (`gsa_cf_merge_aircraft`), so `/api/aircraft` lost ETag/304 after #205. |
| mil | adsb.lol `/v2/mil` | ODbL 1.0 | 900 | `data/mil-cache.json` | same as aircraft + `mil, interesting` | aircraft layer | Cache committed to git (`globalstatus/data/mil-cache.json`). |
| jamming | gpsinterference.com `/v1/interference/latest` | check terms | 900 | `data/jamming-cache.json` | `lat, lon, level` | POWER & COMMS > GLOBAL JAMMED GPS | Static fallback from `api/feeds.json`. |
| outages / -uk / -ca / -au | DOE/ORNL ODIN; UKPN, NPG, NGED, ENWL, SSEN; Hydro-Québec, BC Hydro; Essential Energy | US Gov PD; UK DNO open data (varies); CA/AU check terms | 600 | `data/outages*-cache.json` | `id, name, state, country, lat, lon, customers, utilities, source` | POWER OUTAGES (4 layers) | US pins are county centroids. Provider list is hard-coded in `router.php`. |
| ioda | Georgia Tech IODA v2 | research, attribution | 600 | `data/ioda-cache.json` | place, signal, severity, until | USA / GLOBAL INTERNET OUTAGES | Shares two layers with RIPE below. |
| ripe | RIPE Atlas probes + `ftp.ripe.net` AS names | RIPE terms | 600 | `data/ripe-atlas-cache.json` | probe, ASN, city, spell | same two internet layers | |
| tfr | FAA `tfr.faa.gov` XML | US Gov PD | 600 | `data/tfr-cache.json` | NOTAM id, shape, alt, times | TRANSPORTATION > FAA TFR | |
| delays | FAA NAS Status API | US Gov PD | 300 | `data/flight-delays-cache.json` | airport, type, minutes | TRANSPORTATION > FLIGHT DELAYS | Airport coordinates from `geo/us-airports.json`. |
| airquality | EPA AirNow + NOAA HMS smoke | US Gov PD | 900 | `data/airquality-cache.json` | AQSID, AQI, state FIPS, smoke polys | HEALTH > AIR QUALITY | |
| mesh | meshmap.net `nodes.json` | check terms | 300 | `data/mesh-cache.json` (committed) | `id, name, short, hw, role, lat, lon` | POWER & COMMS > GLOBAL MESH NODES | Community merge in PHP, same ETag loss as aircraft. |
| disease | HealthMap `getAlerts.php` | check terms (likely non-commercial) | 300 | `data/disease-cache.json` | alert, place, date | HEALTH > DISEASE OUTBREAK | Terms need checking before paid tiers. |
| animal | GIDEON public events | check terms | 600 | `data/animal-cache.json` | `is_animal` rows | HEALTH > ANIMAL DISEASE | |
| space-nws | NWS `api.weather.gov/alerts` | US Gov PD | 300 | `data/space-nws.json` | event, severity, zone polys | WEATHER > US WEATHER ALERTS | Uses `api/county-centroids.json`, `api/marine-zone-centroids.json`. |
| space-hurricanes | NHC `CurrentStorms.json` | US Gov PD | 900 | `data/space-hurricanes.json` | storm, cone | WEATHER > HURRICANES | |
| space-wildfires | NASA FIRMS (MODIS/VIIRS CSV) | NASA open | 10800 | `data/space-wildfires.json` | gridded 0.25° cells | NATURAL DISASTERS > GLOBAL WILDFIRES | Capped at 3,000 cells. |
| space-tsunami | tsunami.gov CAP | US Gov PD | 300 | `data/space-tsunami.json` | CAP entries | TSUNAMI ALERTS | |
| space-rivers | NOAA NWPS map service | US Gov PD | 900 | `data/space-rivers.json` | gauge, stage, flood cat | FLOODS > RIVER GAUGES | |
| space-coastal | NOAA CO-OPS SOS + mdapi | US Gov PD | 900 | `data/space-coastal.json` | station, level (ft) | FLOODS > COASTAL WATER LEVELS | |
| grid | repo `*.txt` host lists → `data/targets.json` + ipwho.is geolocation | own data / ipwho.is free tier | 600 | `data/scan-cache.json`, `data/state.json`, `data/events.jsonl` | `name, address, country, kinds, source, status, ms, ip, lat, lon` | grid scanner (CHECK GRID) | 1,344 targets with **no stable id** (name + address). `state.json` and `events.jsonl` are committed. |
| live cams (21 networks) | Caltrans, Iowa, DelDOT, Illinois, MoDOT, NYC, Austin, Baton Rouge, DriveBC, Calgary, Toronto, TfL, DGT, Digitraffic, Vegagerdin, HK, data.gov.sg, NZTA, border, USGS VHP, NDBC | per network, in `gsa_lc_sources()` credit strings | 60–43200 | `data/livecams-<net>.json` | `id, name, road, lat, lon, img, vid` | LIVE CAMS (8 layers) | Catalog hard-coded in PHP; the 8 layers in JS map to networks by hand. 15,953 cams. |
| community feed | visitors' SDRs (opt-in POST) | own / contributor data | live, 8 s min gap | `data/community-feed.json` | kind, id, lat, lon; contributor = salted /24 hash | COMMUNITY FEED (8 layers) | Good privacy model already: no raw IPs stored. |
| favicons (PR #198) | each grid host's own `favicon.ico` / `<link rel=icon>` | site's own mark, cached as marker | on scan | `data/favicons/<hash>.png`, `data/favicon-index.json` | host → content hash | grid scanner markers | SSRF-guarded. Not on prod yet. |
| manifest (poller branch) | derived | n/a | on write | `data/manifest.json` | source → xxh128, ttl, bytes | all hot snapshots | Hash + adaptive TTL per source in `poll-cache.php`. |

### 2b. Browser-direct (bypass the poller and its cache)

| Source | Upstream | License | Consumer |
| --- | --- | --- | --- |
| USGS quakes | `earthquake.usgs.gov/.../2.5_day.geojson` | US Gov PD | NATURAL DISASTERS > GLOBAL EARTHQUAKES (`quakes.js`) |
| CelesTrak | `celestrak.org/NORAD/elements/gp.php` | free, attribution | SPACE > SATELLITES (`sats.js`, `sdr-sats.js`) |
| ISS | `api.wheretheiss.at/v1` | check terms | SPACE > ISS |
| NOAA SWPC | `services.swpc.noaa.gov/json` | US Gov PD | SPACE > AURORA |
| NASA EONET, GDACS | `eonet.gsfc.nasa.gov/api`, `gdacs.org/gdacsapi` | NASA open; GDACS attribution | NATURAL DISASTERS > GLOBAL DISASTERS |
| USGS volcanoes | `volcanoes.usgs.gov/vsc` | US Gov PD | VOLCANO ALERTS |
| RainViewer | `api.rainviewer.com/public` | free tier, attribution | WEATHER > GLOBAL WEATHER RADAR |
| openwaters AIS tiles | `ais.openwaters.io/v1/vessels/tiles` | check terms | TRANSPORTATION > SHIPS |
| UAP Atlas, Bigfoot (ArcGIS) | `theuapatlas.com/api/export`, `services6.arcgis.com/...` | check terms | PARANORMAL |
| Extra-layer registry (17 hosts, 300+ layers) | NASA GIBS WMTS, NOAA mapservices / nowCOAST, USGS, EPA/ArcGIS, Census TIGERweb, EUMETSAT WMS, EMSC | mostly PD / CC BY 4.0 | WEATHER, FLOODS, HEALTH, SPACE, … (phase 2–4 of `extra-layers-registry.js`) |
| Basemaps | Esri World Imagery/Street/Terrain, OSM tiles, EOX Sentinel-2 cloudless 2021, GIBS Blue Marble / City Lights | Esri terms; ODbL + tile policy; **EOX 2021 is CC BY-NC-SA 4.0**; NASA open | globe |
| Cesium Ion | OSM Buildings via Will's Ion token (`cesium-ion-config.js`) | Cesium Ion terms | nuke damage buildings (#231) |
| Geocoder | Mapbox Search/Geocoding v6 (public token hard-coded in `geocoder.js`), ipwho.is, geojs.io | Mapbox proprietary; free tiers | search box, locate me |

### 2c. Static / offline builds (committed files)

| Dataset | Builder | Upstream | License | Storage | Consumer | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| catalog, websdr, gpsjam, conflicts, streams, radio | `scripts/refresh_static_data.mjs` (+ GH Actions cron) | in-repo `*.txt`, websdr.org, gpsjam.org, CFR, OpenMHz/Broadcastify, Uniden HPDB | mixed | `globalstatus/api/*.json` **and** `visualizer/data/*.json` | grid search, SDR, jamming, conflicts, scanners | Two copies of the same data. `api/radio.json` is committed in an error state (`count: 0`, "HPDB not found"). |
| hunger, guns-usa, guns-world, ccw-reciprocity, militias, amfm | manual snapshots | FAO, World Population Review (Pew / Small Arms Survey), state AGs, Wikipedia, station list | attribution / check terms | `globalstatus/api/*.json` | HEALTH, FIREARMS, MILITIAS, POWER & COMMS | Each file invents its own header (`source`, `sourceUrl`, `credit`, `originalSource`, `note`, `year`, `updated`). |
| designations, violence, zones, claims | `scripts/designations/designations.py` | State FTO, UN, EU, UK, SPLC*, ADL*, InfluenceWatch, UCDP, ACLED, CFR (*manual export only) | per designator `terms` | `globalstatus/api/{designations,violence,zones,claims}.json` | designation layers (opt-in) | Best-normalized data in the repo: `designator_id`, `designator_kind`, `legal_status`, `precision`. 601 + 5,000 + 27 rows. |
| infra (police, sheriff, fire, hospitals, cell towers, power plants, airports, bases, power lines) | `scripts/build_*.py` | OSM via QLever (ODbL), FCC, HIFLD, OurAirports | ODbL / PD | `globalstatus/infra/<kind>/<lat>_<lon>.json` tiles (~2,100 files) + `airports-major.json`, `military-bases.json` | EMERGENCY SERVICES, POWER & COMMS, TRANSPORTATION | Columnar `fields` + `rows` arrays, tiled by 1° cell. Good for speed, opaque to editors. |
| curated packs | `scripts/build_extra_layers.py` | Wikidata / UNESCO / public records | CC0 / mixed | `globalstatus/layers-data/pack-1..9.json` | 170 pack layers (history, environment, oceans, government, health, transport) | Pins are positional arrays `[lat, lon, name, place, date, desc, extra]` with **no ids**. |
| snapshots | builder | Smithsonian GVP, NOAA NDBC, NASA AERONET | check / PD | `layers-data/snapshots/*.json` | volcano and buoy layers | Same positional-array shape. |
| reference geometry | `build_us_states.py`, `build_world_cities.py`, bundled | Census, GeoNames, Natural Earth-style countries | PD / CC BY 4.0 | `globalstatus/geo/*`, `api/*-centroids.json`, `api/icao_aircraft_types.json` | lookups everywhere | Four different country keyings: ISO3 (`countries.geojson`), ISO2 (`internet-centroids`, `guns-world`), full names (`catalog.json`), and `"US"`/`"United States"` mixed in `targets.json`. |
| simulators | Will's research converter (`scripts/sims/research_convert.py`) | public health / CDC / OPCW / FAS etc. per item `sources` | per item | `globalstatus/sims/catalog.json`, `sims/items/*.json`, `sims/nuclear.json`, `sims/nuke-weapons.json` | SIMULATORS group, Nuke Simulator | Already versioned (`schema_version`, `version`, `last_reviewed`). Item files are rich (30 keys). |

### 2d. Link-only and manual-only (policy)

RadioReference (link), NSOPW sex offender registry (link), SPLC and ADL (manual export, no scraping or
generated records), GADM (kept out of paid tiers and the default F-Droid build). These rules live in
chat history, `docs/DATA-SOURCES.md` and code comments; nothing machine-readable enforces them.

## 3. Normalization problems (ranked)

1. **No single registry of layers.** A layer's name, group, color, icon, description, credit and data URL
   are spread over `index.html` (51 toggles), `extra-layers-registry.js` (471, generated), `cesium.js`
   (`*_KEYS` arrays, `COLORS`, `LAYER_LABEL`, `LIVE_STYLE`), `cesium.css` swatch classes, `welcome.js`
   (category tiles again), and module-local `LAYERS` arrays in `community-layers.js`, `live-cams.js`,
   `sdr-popup.js`, `sats.js`. Renaming one layer means editing 3–5 files.
2. **Layer keys collide across modules.** `adsb`, `ais`, `mesh`, `uat`, `aprs`, `acars`, `hd` exist both
   as COMMUNITY layers and LOCAL SDR layers; `mesh` is also the built-in GLOBAL MESH NODES layer. The
   seed prefixes them (`community-mesh`, `sdr-mesh`) to make them unique.
3. **Cadence is defined three times.** `GSA_*_SEC` constants in `poll-lib.php`, the `gsa_source_base_ttl()`
   map in `poll-cache.php`, and inline numbers in `poll-runner.php` (`'mesh' => array(300, …)`). Live-cam
   TTLs are a fourth place (`gsa_lc_sources()`), client refresh a fifth (`refresh` in the registry).
4. **Five geometry encodings.** `{lat, lon}` objects (api/*), positional arrays (packs, snapshots),
   columnar `fields`/`rows` (infra), `[lat, lon, name]` tuples (`internet-centroids`), GeoJSON
   (`countries.geojson`, quakes). Lat/lon order flips between them.
5. **Three timestamp conventions.** `fetchedAt` in milliseconds (`conflicts.json`), `fetchedAt` in seconds
   (`mesh-cache.json`), ISO `updated` / `generated_at` strings, and `date`/`year` strings for history.
6. **Missing stable IDs.** Pack pins, snapshot rows, grid targets and live-cam rows carry no durable id,
   so nothing can link to them (search, "top 10 near you", contextual links, analytics).
7. **Attribution is free text with no shape.** `source`, `sourceUrl`, `credit`, `originalSource`,
   `licence` vs `license`, `terms`, `attribution`, `commercial_use` appear in different combinations per
   file. 230 distinct provider strings, many of them the same provider spelled differently (e.g. "NOAA NWS", "NWS", "weather.gov").
8. **Categories don't line up.** 20 UI groups vs 38 `category` slugs in `geo-feeds/catalog.json` vs
   designations `class` vs simulator `mode`/`group`. No shared taxonomy, so cross-linking is impossible.
9. **Hard-coded catalogs in code.** Live-cam networks (PHP array), outage utilities (`router.php`),
   designators (`designations.py` dict), satellite groups (`sats.js`), nearby radii and candidates
   (`nearby.js`), conflict colors, hunger colors, weapon yield presets in `effects-radius.js` alongside the
   33-weapon `nuke-weapons.json`.
10. **PHP/JS split for the same job.** Some live feeds go through the PHP poller with caching and a
    manifest; others (quakes, satellites, aurora, EONET/GDACS, volcanoes, radar, AIS, paranormal and all
    300+ registry imagery layers) are fetched by each visitor's browser, bypassing cache, rate limits and
    health tracking. Community data is merged in PHP for aircraft/mesh only.
11. **Runtime caches committed to git.** `globalstatus/data/{state.json, events.jsonl, mesh-cache.json,
    mil-cache.json, outages-cache.json}` and the 1.7 MB `api/feeds.json` are in the repo, so every deploy
    ships stale live data. `visualizer/data/*` duplicates `globalstatus/api/*`.
12. **Licensing/terms not enforced.** EOX Sentinel-2 cloudless 2021 is CC BY-NC-SA (non-commercial),
    HealthMap and several `check terms` sources may not allow paid/ads use, Mapbox is proprietary with a
    hard-coded public token, and the Cesium Ion token now ships in prod JS. Freemium/ads makes each of
    these a real question; today nothing records which layers are safe to monetize.
13. **Gating rules live in prose.** Opt-in for crime/designation layers, "designator named on every
    mark", county-level only, link-only sources, no race-targeting: all policy, no fields.
14. **News is spec-only.** `feat/news-osint` has a 316-line spec for a "NEWS & OSINT" category with region
    layers; Lee wants it named LIVE WORLD NEWS with per-language layers. Will's `news-osint.php` (2,567 LOC
    per his code map) is not in our fork yet.

## 4. What is already in good shape (keep it)

- The poller branch's per-source locks, xxh128 manifest, adaptive TTL and atomic writes.
- Designations: one claims schema with designator ids, legal status and precision.
- Simulators: versioned JSON with `schema_version`, `last_reviewed`, per-item sources.
- Community feed privacy (salted /24 hash, receiver blur, per-contributor limits).
- `geo-feeds/catalog.json`: already a near-complete "data source" record (provider, endpoint, docs, auth,
  cadence, licence, commercial_use, attribution, in_app, link_only). It is the model for `gs_data_source`.
