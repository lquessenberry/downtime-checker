# Plan: Natural Resources layer category (14 layers)

**Status:** plan only. Nothing is built. Will asked to save this plan and add the layers later. Researched on Sunday, Nov 29, 2026 (America/New_York).

Will chose the category name **Natural Resources**. This plan covers the 14 maps listed on [databayou.com](https://databayou.com/) under "Energy Resources, Minerals, and Metals", with a build-time estimate for adding each one to Global Status ([globalstatus.app](https://globalstatus.app)) as its own layer, one PR at a time, later.

This document lives under repo-root `docs/` so it does not sit in the live `globalstatus/` tree. Merging it does not deploy the site.

## Short answer

Yes, we can make all 14 layers. We should treat databayou.com only as a checklist, not as a data source. Databayou has no reuse license, and we will not copy its maps, tiles, compiled datasets, images, or D3 code.

Every layer can be built from free, keyless, redistributable originals, mostly U.S. government public-domain data (USGS and EIA) plus Natural Earth (public domain). No API keys are required if we use the bulk file downloads checked below, not live APIs.

Total working time for all 14 layers, one PR each, including a new **NATURAL RESOURCES** category (id `natural-resources`) and shared clustering / polygon support: **about 40 hours**.

None of the 14 is blocked by a required key or by a restrictive license on the original government sources. Two energy items have download-friction risks (ScienceBase Cloudflare HTTP 403; HIFLD U.S. oil-and-gas field files), but both have public-domain fallbacks so the layers can still ship.

## 1. Databayou: what it is, and what we will not copy

- Site: <https://databayou.com/> (also <https://www.databayou.com/>)
- Author: Luz K. Molina. Visualizations made with R, CSS, HTML, and D3.js (from the About page). Contact: maps@databayou.com.

Legal pages found: Disclaimer, Privacy Policy, Affiliate Disclosure, About, Resources, Contact. There is no Terms of Use, no Creative Commons license, and no permission to reuse the site's maps or compiled data.

The Disclaimer says Databayou is not responsible for accuracy or completeness and makes no warranty about the content. It does not grant a reuse right. The visualizations are presented as the author's work.

**Policy for this work:**

- Do not scrape, copy, or redistribute Databayou maps, tiles, compiled GeoJSON/shapefiles, illustrations, text, or code.
- Use the 14 map titles only as a checklist of layers to build.
- Pull facts and geometries from the original public sources Databayou itself cites at the bottom of each map page, or from the current equivalent USGS/EIA datasets (cited below).
- Do not use the Kentucky Geological Survey coal-process illustrations that the North America coal page credits to Stephen Greb.

### The 14 Databayou map pages and the sources they cite

1. **Interactive Map of Renewable Energy Sources Worldwide** — <https://databayou.com/energy/world.html>  
   Actual map: country choropleth of renewable vs fossil energy use, with hover values in billion kWh. Sources cited: Natural Earth country shapefiles; EIA international electricity generation, year 2023 (eia.gov international electricity data).

2. **Palladium Deposits Worldwide** — <https://databayou.com/palladium/world.html>  
   Source cited: USGS MRDS and MAS/MILS, Data Series 52, via <https://mrdata.usgs.gov/mrds/>. Countries: Natural Earth.

3. **Diamond Deposits Worldwide** — <https://databayou.com/diamonds/world.html>  
   Same USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

4. **Nickel Deposits Worldwide** — <https://databayou.com/nickel/world.html>  
   Same USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

5. **Aluminum Deposits Worldwide** — <https://databayou.com/aluminum/world.html>  
   Same USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

6. **Copper Deposits Worldwide** — <https://databayou.com/copper/world.html>  
   Source cited: USGS porphyry copper database, <https://mrdata.usgs.gov/porcu/> (not the full MRDS copper dump). Countries: Natural Earth.

7. **Copper Mineral Sources** — <https://databayou.com/copper/geology.html>  
   Source cited: Dicken, Dunlap, Parks, Hammarstrom, and Zientek, 2016, USGS SIR 2010-5090-Z, spatial database for a global assessment of undiscovered copper resources, <https://doi.org/10.3133/sir20105090Z>, downloaded from <https://mrdata.usgs.gov/sir20105090z/>. This is permissive tracts (areas where deposits may occur) plus known deposits/prospects, not the same as layer 6.

8. **Iron Deposits Worldwide** — <https://databayou.com/iron/world.html>  
   USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

9. **Silver Worldwide** — <https://databayou.com/silver/world.html>  
   USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

10. **Gold Worldwide** — <https://databayou.com/gold/world.html>  
    USGS MRDS / MAS/MILS Data Series 52 via mrdata; Natural Earth.

11. **Gold in the U.S.** — <https://databayou.com/gold/usa.html>  
    Source cited: USGS National Mineral Resource Assessment 1998, Circular 1178, from <https://mrdata.usgs.gov/nmra/>. This is permissive tracts by gold-deposit type and age (polygons), not a mine-point map. It is a different product from layer 10.

12. **World Map of Oil and Gas** — <https://databayou.com/oil/andgas.html>  
    Sources cited:
    - Natural Earth countries.
    - USGS Circum-Arctic Resource Appraisal assessment units, 2008, <https://doi.org/10.5066/P9K1A53L>, ScienceBase item `60a6ba73d34ea221ce4ba856`.
    - U.S. oil and natural gas fields from Homeland Infrastructure Foundation-Level Data (HIFLD).
    - Assessment units for the rest of the world from USGS (the old `certmapper.cr.usgs.gov/data/apps/we-data/` URL now 404s; current equivalent is the USGS 2000 / 2009-2011 World Petroleum Assessment unit shapefiles on ScienceBase, e.g. doi:10.5066/P9AEM0WV and doi:10.5066/P94Z7QC2).  
    Databayou also notes that not every oil- and gas-bearing province is included, and that U.S. data is fields and plays, while most of the world is assessment units.

13. **Map of Coal Areas in North America** — <https://databayou.com/coal/usa.html>  
    Source cited: USGS Open-File Report 2008-1257, <https://pubs.usgs.gov/of/2008/1257/> (Americas coal-bearing areas). Countries: Natural Earth. (Ignore the Kentucky Geological Survey process diagram.)

14. **Map of Coal Reserves Worldwide** — <https://databayou.com/coal/world.html>  
    Sources cited: Natural Earth countries; EIA international coal reserves; USGS Open-File Report 2001-104 coal areas of the former USSR, <https://pubs.usgs.gov/of/2001/ofr-01-104/fsucoal/html/data1.htm>.

Related Databayou energy maps that are **not** in this list of 14, and are not in this plan: U.S. home heating fuel by county (<https://databayou.com/energy/usa.html>) and U.S. electricity prices by county (<https://databayou.com/energy/electricity.html>).

## 2. Original sources we will use (checked this session)

### General licenses (no keys)

- **USGS:** U.S. government work, public domain. Credit the dataset, for example "U.S. Geological Survey (public domain)" or the official dataset citation. No API key for the file downloads below. See: <https://www.usgs.gov/information-policies-and-instructions/acknowledging-or-crediting-usgs>
- **EIA:** U.S. government publications are public domain. Credit with a date, for example "Source: U.S. Energy Information Administration (Nov 2026)." The EIA API requires a free key; we will not use the API. International CSV bulk files and the bulk download facility do not need a key (confirmed on eia.gov/opendata/register.php and by a successful unauthenticated download). Copyrights: <https://www.eia.gov/about/copyrights_reuse.php>. International CSVs: <https://www.eia.gov/international/data/>
- **Natural Earth:** public domain. Credit: "Made with Natural Earth." No key. <https://www.naturalearthdata.com/>. Use the 110m or 50m admin-0 countries file, simplified, for choropleths. Small.
- **HIFLD** (if used for U.S. oil and gas fields): listed on data.gov as Access Level public, license <https://www.usa.gov/government-works> (U.S. government work). Last dataset update on data.gov: Oct 24, 2022. No API key in principle. See the risk note under layer 12.

### USGS Mineral Resources Data System (MRDS) — used for most metal point layers

Current download (not the 2000 Data Series 52 CD-ROM itself; Databayou cited DS 52, but mrdata now serves the combined, successor MRDS that subsumes original MRDS and MAS/MILS): <https://mrdata.usgs.gov/mrds/>

- Shapefile `mrds-trim.zip`: HTTP 200, 10.7 MB.
- Flattened CSV `mrds-csv.zip`: HTTP 200, 24.6 MB (`mrds.csv` inside, 137 MB, dated 2022-08-23 in the zip).
- No key. WMS/WFS exist but we will not query them per visitor.

Counts from a full scan of `mrds.csv` this session: 304,632 records, almost all with coordinates. USGS ceased systematic MRDS updates in 2011; the file is still the best worldwide USGS compilation, with known quality issues (prospects mixed with mines, uneven records).

Quality grades in this file: A 808, B 24,359, C 42,503, D 212,115, E 24,847.

Development status: Past Producer 128,823, Occurrence 67,526, Producer 42,879, Prospect 35,587, Unknown 26,809, Plant 3,008.

Commodity matches (`commod1/2/3`, with coordinates):

| Commodity | Sites with coordinates | Producer or past producer |
| --- | ---: | ---: |
| Gold | 84,406 | 42,659 |
| Silver | 50,660 | 28,668 |
| Copper | 44,936 | 22,281 |
| Iron | 22,343 | 10,810 |
| Aluminum / bauxite / aluminium | 3,392 | 1,120 |
| Palladium / platinum / PGE | 3,075 | 1,811 |
| Palladium named strictly | 651 | 349 |
| Nickel | 2,799 | 985 |
| Diamond | 493 | 423 |

**Build rule for MRDS point layers:** keep Producer and Past Producer records with coordinates. Drop bare occurrences and prospects so the layer reads as deposits, not every mineral show. For gold, silver, copper, and iron, if the producer set is still too heavy, also require a recorded production size or quality grade A–C. Deduplicate near-identical sites. Write one compact static JSON per layer onto our server (name, coordinates, country, development status, commodities, and a short type/size field when present). Cluster on the map. Show a count and an "as of" date (MRDS last systematic update 2011; file packaged 2022). Do not hit USGS per visitor.

**Optional tighter catalog** (fallback or "major only" variant): USGS Major mineral deposits of the world, OFR 2005-1294, <https://mrdata.usgs.gov/major-deposits/>. `ofr20051294-csv.zip` HTTP 200, 304 KB. 3,168 deposits, 3,161 with coordinates. Inclusive commodity counts: gold 660, copper 661, silver 369, iron 305, palladium/PGE/platinum 158, nickel 102, aluminum 77, diamond 58. Public domain, no key. Useful if a full MRDS layer is too noisy.

### USGS porphyry copper and sediment-hosted copper (layer 6)

- Porphyry copper of the world: <https://mrdata.usgs.gov/porcu/>. `porcu-csv.zip` HTTP 200, 261 KB. 690 deposits with coordinates, grade and tonnage fields. Public domain, no key. This is the source Databayou cited for "Copper Deposits Worldwide."
- Sediment-hosted copper of the world: <https://mrdata.usgs.gov/sedcu/>. `sedcu-csv.zip` HTTP 200, 118 KB. 785 deposits. Public domain, no key. Databayou did not use this; adding it fills the African Copperbelt and similar districts that porphyry-only would miss. Combined about 1,475 points. Recommended.

### USGS global assessment of undiscovered copper (layer 7)

- <https://mrdata.usgs.gov/sir20105090z/>
- `sir20105090z-csv.zip` HTTP 200, 63.7 MB (page claims 86 MB; current file is 63.7 MB). Public domain, no key. Permissive-tract polygons plus deposits/prospects. Must be simplified before serving; do not ship the raw 64 MB zip to the browser.

### USGS National Mineral Resource Assessment 1998 (layer 11)

- <https://mrdata.usgs.gov/nmra/>
- `nmra.zip` HTTP 200, 7.1 MB shapefile of all tracts. Public domain, no key. Filter to gold-related deposit types for this layer.

### EIA international energy statistics (layers 1 and 14)

- Electricity annual CSV: <https://www.eia.gov/international/data/csv/electricity_annual.csv>  
  HTTP 200, no key, about 104 MB. 757,345 rows, 229 geographies, annual 1980–2025. "renewables | generation" and "electricity | generation" both exist in billion kilowatthours (plus other units). Use the billion-kWh rows only, for the latest complete year, to compute each country's renewable share and to fill the pin/country card with generation by source (hydro, wind, solar, biomass, fossil, nuclear). Extract to a tiny JSON of about 200 countries.
- Coal and coke, trade and reserves annual CSV: <https://www.eia.gov/international/data/csv/coal-trade_annual.csv>  
  HTTP 200, no key, about 90 MB. "coal | reserves" is 3,917 rows. Latest year: 2025 for 216 geographies (4 older). 88 geographies have a non-zero reserve figure. Unit: million short tons. Extract to a tiny JSON.

### USGS coal areas

- North America (layer 13): OFR 2008-1257, `Americas_coal.zip` — <https://pubs.usgs.gov/of/2008/1257/Americas_coal.zip>  
  HTTP 200, 14.5 MB, no key. Use the shapefile, not the ArcGIS `.mxd` project file.
- Former USSR coal areas (supplement to layer 14): OFR 2001-104. Point and polygon files are posted as shapefiles and CSV under <https://pubs.usgs.gov/of/2001/ofr-01-104/fsucoal/>. Sample CSVs fetched (`coal_dep.csv` 12.7 KB, `basins.csv` 47 KB). No key. The CSV export has no useful headers; use the shapefiles.

### USGS oil and gas assessment units (layer 12)

- World Assessment Unit Summary, 2000 World Petroleum Assessment, doi:10.5066/P9AEM0WV, ScienceBase item `60bfec21d34e86b938917fa7`. Shapefile is about 1.8 MB. Public domain, no key.
- Province / TPS / AU boundaries, 2009–2011 World Petroleum Resources Project, doi:10.5066/P94Z7QC2, ScienceBase item `60de201ad34e3a6dca2979f1`. About 1.4 MB geodatabase.
- Circum-Arctic Resource Appraisal AUs, doi:10.5066/P9K1A53L, ScienceBase item `60a6ba73d34ea221ce4ba856`.

**ScienceBase risk:** ScienceBase web pages and the JSON API returned HTTP 403 / Cloudflare "Just a moment" from this research box. The datasets are still public and keyless. At build time, download them from a normal browser or another USGS mirror. The old certmapper "we-data" app URL now 404s after a redirect to usgs.gov.

### HIFLD U.S. oil and natural gas fields (optional part of layer 12)

- data.gov record exists, public domain / government-works, but the listed distribution list is empty (checked Nov 29, 2026).
- The Databayou / ArcGIS Hub URL <https://hifld-geoplatform.opendata.arcgis.com/datasets/b7bfd5a75537493d894140bd9527337e_0> returns a 200 shell page (ArcGIS Hub, 5 KB) and may or may not still serve the shapefile once the app loads. Do not use a live ArcGIS FeatureServer as the production feed.
- If a static shapefile cannot be obtained keylessly at build time, ship layer 12 with USGS assessment units (world + Arctic) only, and add U.S. field polygons later from a recovered HIFLD file or from EIA Energy Atlas (<https://atlas.eia.gov/> loaded this session). This is a coverage gap, not a license block.

### What we will not use

- Databayou compiled maps, tiles, text, or code.
- Kentucky Geological Survey / Stephen Greb illustrations.
- EIA Open Data API (needs a free key; bulk CSVs do not).
- Live USGS WFS/WMS or HIFLD/ArcGIS services as the visitor-facing source (no key, but we want small static files on our server).
- Global Energy Monitor, unless a later layer needs plant-level data and the license is confirmed. (Optional later idea only: WRI Global Power Plant Database v1.3, CC BY 4.0, no key, last updated 2022 and no longer maintained. That would be a plant-dot layer, which is a different map from Databayou's country renewable-share choropleth. It is not one of the 14.)

## 3. What Global Status already has (no duplicates)

Checked `origin/feat/globalstatus-prod` (commit `09f29c3`), registry version 2026-11-27, 471 layers, in `globalstatus/extra-layers-registry.js` and `layers-data/pack-1.json` through `pack-9.json`. The repo was only read, not modified, during research.

There is no existing "Natural Resources" or "Energy Resources, Minerals, and Metals" category. Closest existing group is **ENVIRONMENT & ENERGY** (id `environment-energy`), whose oil/coal layers are disaster and fracking event pins, not resource maps:

Oil, Gas, Coal & Fracking (9 layers), including:

- Global Shale Gas and Oil Basins (`cp-global-shale-gas-basins`) — 19 curated pins, credit USGS / EIA / Wikidata. This is a small highlight set, not assessment-unit polygons or field outlines.
- Global Worst Oil Spill Disasters, Coal Ash Ponds and Spills, several fracking site layers, methane release sites, Bayou Corne.

Also in ENVIRONMENT & ENERGY: nuclear disasters, pollution / EPA Superfund, geoengineering. Leave this category as it is.

In **POWER & COMMS**, sub-group Energy & Telecom Infrastructure, three small curated plant packs (not inventories and not reserve maps):

- Global Coal Power Plants (Future and New) — 10 pins (`cp-global-coal-power-future`)
- Global Concentrated Solar and Photovoltaic Parks — 17 pins (`cp-global-solar-parks`)
- Global Municipal Waste-to-Energy Plants — 7 pins (`cp-global-waste-to-energy-plants`)

No existing layers for gold, silver, copper, iron, nickel, diamond, palladium, aluminum, coal-bearing areas, coal reserves, oil-and-gas assessment units, or country renewable-energy share.

### How the new category would be added (not renamed)

- Add a new picker group in `scripts/build_extra_layers.py` (`NEW_GROUPS`) and the generated `extra-layers-registry.js`:
  - id: `natural-resources`
  - label: `NATURAL RESOURCES`  
  Same pattern as HISTORY & ARCHAEOLOGY and ENVIRONMENT & ENERGY.
- Do not rename ENVIRONMENT & ENERGY. The new layers do not belong under "Oil, Gas, Coal & Fracking" (those are incident pins).
- Sub-groups under NATURAL RESOURCES:
  - Energy
  - Metals & Minerals
- `extra-layers.js` already calls `ensureGroup()` for each `newGroups` entry, so a new id/label is the standard hook.
- Existing kinds: `pack` (curated pins), `points`, `shapes`, `lines`, `wms`, `wmts`, `arcgis`. `"shapes"` exists (Drought Monitor, FAA no-fly) but the current loader only pulls ArcGIS FeatureServers. At build time, extend `"shapes"` to also load a static GeoJSON file from our server (the `"points"` loader already accepts GeoJSON). That is required for tracts, coal areas, assessment units, and country choropleths.
- Custom packs today are small pin lists (for example the 19 shale basins) and do not cluster. Live cams already cluster when zoomed out. Large MRDS layers need the same kind of clustering or the map will stutter. Plan to reuse the live-cams grid-cluster approach for these resource point layers.

### UI rules for every new layer

- Pin / area cards: scrollable body, × close button, no outbound links.
- Credit lines in plain text (no links).
- "Global" not "World", except the existing slogan.
- Dark slate palette.
- Layer switches turn green `#12b76a` when ON.
- Show a feature count and an "as of" date.
- One compact static file per layer on our server; no third-party query per visitor. Do not commit `globalstatus/data/` caches.

## 4. The 14 layers

Each item is one PR off `origin/feat/globalstatus-prod` when Will says go. Hours are working time, not calendar time, and assume the shared category / clustering / static-polygon work lands in the first PRs as noted. Key needed: **no**, for all 14.

### 1. Global Renewable Energy Share

| | |
| --- | --- |
| Proposed key | `cp-global-renewable-energy` |
| Category / sub | Natural Resources · Energy |
| Matches | Interactive Map of Renewable Energy Sources Worldwide |
| Kind | country polygons (choropleth) plus a click card |
| Data | EIA International Energy Statistics, electricity annual CSV, latest year, billion-kWh rows only (renewables generation / total electricity generation). Natural Earth countries for shapes. |
| License / credit | "Source: U.S. Energy Information Administration (as-of date). Made with Natural Earth." Public domain, no key. |
| Format / size | Source CSV ~104 MB; served JSON is a few hundred country records plus simplified polygons, well under 1 MB if 110m countries are used. |
| Hours (this PR) | **6.5**, including the new NATURAL RESOURCES category and the static GeoJSON "shapes" loader. |
| Risks | Mixed EIA units in the same file (billion kWh, terajoules, quad Btu). Use only billion-kWh rows. This is a country-share map, not a plant map, so it will not look like a pin layer until you click a country. Existing solar-park and waste-to-energy packs stay as they are (different data). |
| Overlap | None with a country-level renewable share layer. |

### 2. Global Palladium Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-palladium-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Palladium Deposits Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity palladium (651 sites; 349 producer or past producer). Optional: include other platinum-group records (3,075 / 1,811) if we want a broader "palladium and PGE" layer; default is palladium-named records to match the checklist title. |
| License / credit | "U.S. Geological Survey, Mineral Resources Data System (public domain)." |
| Format / size | Source 24.6 MB zip; served JSON of a few hundred points, small. |
| Hours (this PR) | **2.5**, including the shared MRDS filter-and-export script used by the other metal point layers. |
| Risks | Palladium often occurs with platinum-group metals; a strict palladium filter may look sparse. MRDS last systematic update 2011. Disclose both on the card. |

### 3. Global Diamond Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-diamond-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Diamond Deposits Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity diamond (493 sites; 423 producer or past producer). |
| License / credit | USGS MRDS, public domain. |
| Format / size | A few hundred points, small. |
| Hours (this PR) | **1.5** (reuses the MRDS script). |
| Risks | MRDS vintage (2011). Coverage is uneven outside well-documented districts. |

### 4. Global Nickel Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-nickel-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Nickel Deposits Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity nickel (2,799 sites; 985 producer or past producer). Default: producer and past producer only. |
| License / credit | USGS MRDS, public domain. |
| Format / size | About 1,000 points, small. |
| Hours (this PR) | **1.5** |
| Risks | MRDS vintage. Many nickel sites are also copper or PGE; cards should list accompanying metals. |

### 5. Global Aluminum Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-aluminum-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Aluminum Deposits Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, aluminum / aluminium / bauxite (3,392 sites; 1,120 producer or past producer). Default: producer and past producer only. |
| License / credit | USGS MRDS, public domain. |
| Format / size | About 1,100 points, small. |
| Hours (this PR) | **1.5** |
| Risks | MRDS vintage. Bauxite vs. other aluminum hosts should be named on the card when the record says. |

### 6. Global Copper Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-copper-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Copper Deposits Worldwide |
| Kind | clustered points |
| Data | USGS porphyry copper (690 deposits, `porcu-csv.zip`) plus USGS sediment-hosted copper (785 deposits, `sedcu-csv.zip`). Do not use the raw 44,936-record MRDS copper dump for this layer; that is mostly occurrences and would not match the curated Databayou source. |
| License / credit | "U.S. Geological Survey, porphyry copper deposits of the world and sediment-hosted copper deposits of the world (public domain)." |
| Format / size | Source files under 400 KB combined; about 1,475 points, small. |
| Hours (this PR) | **2.0** |
| Risks | Combining two deposit types is a deliberate improvement on Databayou's porphyry-only map; say so on the credit line. Some famous mines may still sit only in MRDS; we can add a later "major copper" pass from OFR 2005-1294 if gaps show up in review. |

### 7. Global Undiscovered Copper Resources

| | |
| --- | --- |
| Proposed key | `cp-global-copper-mineral-sources` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Copper Mineral Sources |
| Kind | simplified tract polygons, plus optional known deposit/prospect points; click card |
| Data | USGS SIR 2010-5090-Z, mrdata `sir20105090z-csv.zip` (63.7 MB, HTTP 200, no key). |
| License / credit | "U.S. Geological Survey Scientific Investigations Report 2010-5090-Z (public domain)." |
| Format / size | Raw zip is large. Simplify permissive tracts and serve a compact GeoJSON (target well under a few MB). Do not ship the raw file to the browser. |
| Hours (this PR) | **3.5** (polygon simplify, styling, cards). |
| Risks | These are permissive tracts (where copper deposits may occur), not proven mines. The card must say that, so this layer is not confused with layer 6. Geometry simplification must keep tracts usable at country scale. |

### 8. Global Iron Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-iron-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Iron Deposits Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity iron (22,343 sites; 10,810 producer or past producer). Default: producer and past producer, and tighten further with grade or production size if the JSON is still heavy. |
| License / credit | USGS MRDS, public domain. |
| Format / size | Up to ~11,000 points; compact JSON, clustered. |
| Hours (this PR) | **1.5** |
| Risks | Large point count. Clustering is required. MRDS vintage. |

### 9. Global Silver Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-silver-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Silver Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity silver (50,660 sites; 28,668 producer or past producer). Filter hard (producer / past producer, plus grade or size) so the served file stays lean. |
| License / credit | USGS MRDS, public domain. |
| Format / size | Likely several thousand points after filters; compact JSON, clustered. |
| Hours (this PR) | **2.0** |
| Risks | Silver is often a byproduct; many records also list gold, lead, or zinc. Large raw count. Clustering and a strict filter are required. |

### 10. Global Gold Deposits

| | |
| --- | --- |
| Proposed key | `cp-global-gold-deposits` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Gold Worldwide |
| Kind | clustered points |
| Data | USGS MRDS, commodity gold (84,406 sites; 42,659 producer or past producer). Filter to producer / past producer plus grade A–C or a recorded production size. If that is still too large, fall back to USGS Major mineral deposits of the world (about 660 gold-bearing major deposits) for the first ship and keep full MRDS as a later denser option. |
| License / credit | USGS MRDS (and OFR 2005-1294 if used), public domain. |
| Format / size | Raw gold subset is the heaviest of the 14. Served JSON must stay compact; clustering is required. |
| Hours (this PR) | **2.5** |
| Risks | File size and map performance. MRDS vintage and mixed site quality. This is not the same layer as item 11 (U.S. permissive tracts). |

### 11. Gold Deposits of the United States

| | |
| --- | --- |
| Proposed key | `cp-gold-deposits-united-states` |
| Category / sub | Natural Resources · Metals & Minerals |
| Matches | Gold in the U.S. |
| Kind | tract polygons, styled by deposit type (and age if the attributes support it), click card |
| Data | USGS National Mineral Resource Assessment 1998, `nmra.zip` (7.1 MB, HTTP 200, no key). Filter to gold-related permissive tracts. |
| License / credit | "U.S. Geological Survey, National Mineral Resource Assessment 1998 (public domain)." |
| Format / size | Source 7.1 MB; serve simplified GeoJSON of the gold tracts only. |
| Hours (this PR) | **3.0** |
| Risks | These tracts are areas where gold deposits may occur, not individual mines. Assessment is 1998. The card must say both, and must not be confused with Global Gold Deposits. |

### 12. Global Oil and Gas

| | |
| --- | --- |
| Proposed key | `cp-global-oil-and-gas` |
| Category / sub | Natural Resources · Energy |
| Matches | World Map of Oil and Gas |
| Kind | simplified polygons (assessment units; U.S. fields if a static file is in hand), styled by type (oil, gas, oil and gas, shale play when present), click card |
| Data | USGS World Petroleum Assessment unit shapefiles (2000 and/or 2009–2011) and USGS Circum-Arctic Resource Appraisal AUs, all public domain, no key. Optional U.S. field polygons from HIFLD or EIA Energy Atlas if a keyless static file can be saved at build time. |
| License / credit | "U.S. Geological Survey World Petroleum Assessment and Circum-Arctic Resource Appraisal (public domain)." Add HIFLD or EIA if those polygons are included, with an as-of date. |
| Format / size | Source shapefiles are a few MB each. Serve simplified GeoJSON. Do not call ScienceBase or ArcGIS live from the app. |
| Hours (this PR) | **5.0** |
| Risks | ScienceBase was Cloudflare-blocked (HTTP 403) from this research box; download at build time from a browser or a USGS mirror. No key, but not a one-line curl today. The old certmapper we-data URL is dead (404). HIFLD U.S. field file path is uncertain (empty data.gov distribution; Hub shell only). If U.S. fields cannot be fetched keylessly, ship world + Arctic assessment units first. This layer is not a duplicate of `cp-global-shale-gas-basins` (19 pins); leave that layer in place. |

### 13. Coal Areas of North America

| | |
| --- | --- |
| Proposed key | `cp-coal-areas-north-america` |
| Category / sub | Natural Resources · Energy |
| Matches | Map of Coal Areas in North America |
| Kind | simplified coal-bearing-area polygons, click card |
| Data | USGS OFR 2008-1257, `Americas_coal.zip`, 14.5 MB, HTTP 200, no key, public domain. |
| License / credit | "U.S. Geological Survey Open-File Report 2008-1257 (public domain). Made with Natural Earth." |
| Format / size | Source 14.5 MB; serve simplified GeoJSON. |
| Hours (this PR) | **3.0** |
| Risks | Polygon simplification. Do not use the ArcGIS `.mxd`/`.pmf` project files, and do not copy the Kentucky Geological Survey illustrations. Existing "Coal Ash Ponds and Spills" and "Global Coal Power Plants (Future and New)" stay as they are (different subjects). |

### 14. Global Coal Reserves

| | |
| --- | --- |
| Proposed key | `cp-global-coal-reserves` |
| Category / sub | Natural Resources · Energy |
| Matches | Map of Coal Reserves Worldwide |
| Kind | country choropleth of EIA coal reserves, click card; optional overlay of USGS OFR 2001-104 former USSR coal-area polygons |
| Data | EIA coal-trade annual CSV, "coal \| reserves," latest year (2025 for most countries), million short tons, 88 countries with a non-zero value. Natural Earth countries. Optional USGS OFR 2001-104 shapefiles for former USSR coal areas. |
| License / credit | "Source: U.S. Energy Information Administration (as-of date). Made with Natural Earth." Add USGS OFR 2001-104 if that overlay is included. Public domain, no key. |
| Format / size | Source CSV ~90 MB; served JSON is ~200 country values plus simplified polygons, small. |
| Hours (this PR) | **2.5** |
| Risks | EIA reserve figures are estimates and are zero or missing for many countries; show "no data" rather than zero where the file is empty. The former USSR overlay is regional and older (2001); keep it secondary to the country reserve figures. |

## 5. Timeline (one PR each) and total

### Phase 1 — Category + metal deposit pins (~16 hours)

Items 2, 3, 4, 5, 6, 8, 9, 10 (Palladium, Diamond, Nickel, Aluminum, Copper Deposits, Iron, Silver, Gold).

Shared work: NATURAL RESOURCES group, MRDS export script, point clustering.

About **16 hours**. Eight PRs.

### Phase 2 — Mineral tract / polygon layers (~6.5 to 8 hours)

Items 7 and 11 (Undiscovered Copper Resources, Gold Deposits of the United States).

Shared work: static GeoJSON "shapes" loader, if it was not already added with item 1.

About **6.5 to 8 hours**. Two PRs.

### Phase 3 — Energy (~14 to 16 hours)

Items 1, 12, 13, 14 (Renewable Energy Share, Oil and Gas, Coal Areas of North America, Coal Reserves).

About **14 to 16 hours** if the category and shapes loader already exist; item 1 is 6.5 hours if it is the first PR and carries that setup (see the per-layer table). Four PRs.

The 6.5 hours on item 1 already include category + shapes-loader setup so that a renewables-first start also works. If Phase 1 runs first, item 1 drops to about 3.5 hours and the 3-hour setup stays in Phase 1. Either way, the all-in total is **about 40 hours**.

Cumulative (if Phase 1 goes first, item 1 later at 3.5 hours):

- After Phase 1: about 16 hours, 8 layers live
- After Phase 2: about 24 hours, 10 layers live
- After Phase 3: about 40 hours, all 14 live

### Per-layer hours

| # | Layer | Hours |
| --- | --- | ---: |
| 1 | Global Renewable Energy Share | 6.5 (3.5 if setup is done) |
| 2 | Global Palladium Deposits | 2.5 |
| 3 | Global Diamond Deposits | 1.5 |
| 4 | Global Nickel Deposits | 1.5 |
| 5 | Global Aluminum Deposits | 1.5 |
| 6 | Global Copper Deposits | 2.0 |
| 7 | Global Undiscovered Copper Resources | 3.5 |
| 8 | Global Iron Deposits | 1.5 |
| 9 | Global Silver Deposits | 2.0 |
| 10 | Global Gold Deposits | 2.5 |
| 11 | Gold Deposits of the United States | 3.0 |
| 12 | Global Oil and Gas | 5.0 |
| 13 | Coal Areas of North America | 3.0 |
| 14 | Global Coal Reserves | 2.5 |
| | **Total** | **about 40 hours** |

## First-batch recommendation

Start with Phase 1: the category plus the eight metal and mineral deposit point layers (items 2–6 and 8–10). They share one USGS pipeline, they are the most straightforward, and they fill the new Natural Resources category with visible pins right away. About **16 hours**.

If Will wants several layers in one PR, that first batch can also be shipped as a single implementation PR (same as the Retail & Grocery plan). The hours stay about the same; only the PR count changes.

Then do the two tract layers (7 and 11), then the four energy layers (1, 12, 13, 14). Energy can be pulled forward if that is the priority; item 1 is a good first energy layer because the EIA CSV is already confirmed keyless.

## Ship steps when building later (not now)

- One feature branch per PR, off `origin/feat/globalstatus-prod`.
- Confirm record counts, filters, and as-of dates before coding the layer into the picker.
- CI must pass. If front-end assets change, bump the service worker cache name in `globalstatus/sw.js` the same way the repo already does.
- Merge deploys through the **Deploy production FTP** workflow. Do not use manual FTP. There is no staging.
- Verify live on https://globalstatus.app: category present, layer toggles, green when ON, clusters or polygons, cards with × and no outbound links, count, as-of date, and credit.
- Leave Lee (`lquessenberry`) one concise PR comment with the live time in America/New_York.
- Add a Natural Resources row to `docs/DATA-SOURCES.md` when the first layer ships (source, cadence, credit, public-domain note).

This file is the plan only. Wait for Will to say go before building.
