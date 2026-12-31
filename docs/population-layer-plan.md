# Plan: Global population density layer

**Status:** plan only. Nothing is built. No `globalstatus/**` code is in this pull request. Will asked to save the plan on GitHub and to estimate how long it would take to get the layer on the site. Researched Monday, 30 November 2026 (America/Chicago).

This document lives under repo-root `docs/` so it does not sit in the live `globalstatus/` tree. Merging it does not deploy the site. Do not merge until Will or Lee say so. When Will says go, implement in a **separate** feature branch and pull request off `origin/feat/globalstatus-prod`.

Layer name: **Global population density** (say “Global”, not “World”).

## Short answer

Yes. We can put a population-by-area (density) layer on the Cesium globe without paying for an API and without a key.

- **Phase 1 (recommended first ship):** a layer toggle that paints **WorldPop population density** live from WorldPop’s public ArcGIS ImageServers (1 km when zoomed out, 100 m when zoomed in, year **2020** by default, optional year picker 2000–2020). About **12 to 16 hours** of work, then about **15 minutes** for the Deploy production FTP run after the implementation PR is merged.
- **Phase 2 (optional later):** self-hosted **GHSL GHS-POP R2023A, epoch 2025**, pre-rendered XYZ tiles at zooms 0–7, as a fallback or upgrade (newer year, no live ArcGIS dependency). About **10 to 14 hours**, plus another **15-minute** deploy.

Do not iframe other people’s maps (Earth Engine, The Pudding, Macrosphere, Luminocity WorldCity or WorldPopDen, the Africa Knowledge Platform tool, WorldPopulation.io, Engaging Data, or the ArcGIS Map Viewer). Use the public services or official rasters, hosted or called from our own UI.

## 1. What Will asked for, and what we will not copy

Will sent several public maps as examples of “population by area,” then a WorldPop ArcGIS web map. The examples were researched on 30 November 2026. Verdicts:

| Example | What it actually is | Use it? |
| --- | --- | --- |
| [Earth Engine Population Explorer](https://google.earthengine.app/view/population-explorer) | Older GHSL (P2016, year 2015) rendered by Google Earth Engine | No. Terms need an Earth Engine account; not a key-free tile service. Use official GHSL later (Phase 2), not this app. |
| [The Pudding Human Terrain](https://pudding.cool/2018/10/city_3d/) | 2018 Mapbox story on older GHSL | No. Do not copy their tiles or Mapbox stack. |
| [Macrosphere /population](https://macrosphere.io/population) | Country bars from Natural Earth totals; a separate city-hex CSV on their API | No. Wrong geometry for density-by-area. Do not scrape their API. |
| [Luminocity WorldCity](https://luminocity3d.org/WorldCity/) | UN World Urbanization Prospects 2025 city circles, not a surface | No as the density layer. Official UN WUP could be a later “Global cities” overlay. |
| [Africa Knowledge Platform tool 32](https://africa-knowledge-platform.ec.europa.eu/tool/32) | Iframes [Luminocity WorldPopDen](https://luminocity3d.org/WorldPopDen/) (GHSL R2023A, 2020 density) | No iframe, and do not hotlink WorldPopDen’s ~9.4 GB PMTiles. Phase 2 uses official GHSL rasters. |
| [WorldPopulation.io](https://worldpopulation.io/) | Country statistics, not a density grid | No. |
| [Engaging Data lat/lon](https://engaging-data.com/population-latitude-longitude/) | SEDAC GPWv4 at 1° (~110 km) | Too coarse. Official GPWv4 at 1 km is a fallback, not the first choice. |
| [WorldPop ArcGIS web map](https://www.arcgis.com/apps/mapviewer/index.html?webmap=f9cb5e481ecc48bfbdd6486c42e19a24) | WorldPop_Project “WorldPop Population Density,” public ImageServers | **Yes for Phase 1.** Use the ImageServer endpoints, not an iframe of the Map Viewer. |

## 2. Phase 1 source: WorldPop ImageServers (confirmed this session)

Public, no API key:

- 1 km: `https://worldpop.arcgis.com/arcgis/rest/services/WorldPop_Population_Density_1km/ImageServer`
- 100 m: `https://worldpop.arcgis.com/arcgis/rest/services/WorldPop_Population_Density_100m/ImageServer`

Checked Monday, 30 November 2026, with `Origin: https://globalstatus.app`:

- Metadata and `getSamples` return HTTP 200 and `access-control-allow-origin: https://globalstatus.app` (plus `access-control-allow-credentials: true`).
- Cells are **people per km²** (variable name “Population Density”, unit “People per km2”). Float32. `getSamples` at 90.4°E, 23.8°N, year 2020, 1 km service, returned **33,574 people/km²** (plausible for Dhaka).
- Multidimensional years: 21 annual slices, **1 January 2000 through 1 January 2020** (`StdTime` epoch milliseconds 946684800000 … 1577836800000). Pass `time=` on `exportImage` and `getSamples`.
- `copyrightText` / `accessInformation`: “WorldPop.org, Esri”.
- Item licence (`…/info/iteminfo`): **WorldPop data is CC BY 4.0** — share and adapt, including commercially, with attribution and a link to the licence. 1 km density DOI: [10.5258/SOTON/WP00674](https://doi.org/10.5258/SOTON/WP00674). 100 m is calculated from the 100 m total-population series, DOI [10.5258/SOTON/WP00645](https://doi.org/10.5258/SOTON/WP00645).
- Will confirmed a whole-globe `exportImage` PNG at 512×256 took about 10 seconds. Tile-sized 256×256 requests should be faster; still throttle.

### Cesium hookup (this is the important part)

`singleFusedMapCache` is **true** and `tileInfo` exists, but this is **not** a usable Cesium PNG/XYZ tile pyramid:

- `tileInfo.format` is **LERC2D** (scientific raster cache), not PNG or JPEG.
- There is only **one** LOD (level 0) at native resolution (~0.00833° for 1 km, ~0.000833° for 100 m).
- `exportTilesAllowed` is false.
- Spatial reference is **EPSG:4326**.

So **do not** use `Cesium.ArcGisMapServerImageryProvider`. That class is for ArcGIS **MapServer** tiled maps. It will not correctly consume this ImageServer, and it cannot paint LERC tiles as a density overlay.

**Do** use `exportImage`, the same pattern the site already has in `globalstatus/satellite-imagery-loader.js` under the `arcgis-image` loader (NOAA MRMS and air-quality grids today):

```text
{url}/exportImage?bbox={westProjected},{southProjected},{eastProjected},{northProjected}
  &bboxSR=3857&imageSR=3857&size={width},{height}
  &format=png&transparent=true&f=image
  &time={yearEpochMs}
  &renderingRule={...}
```

via `Cesium.UrlTemplateImageryProvider` (256×256, Web Mercator). The current loader already builds that URL and limits concurrent requests per host to 6. Phase 1 should **extend** that loader (or add a thin population-specific wrapper around it), not invent a third imagery path.

Implementation notes for the extension:

- The current `timeAware` path clamps “now” into `timeInfo.timeExtent`, which for this service would always land on **2020**. That is a fine default, but a year picker must send an explicit `time=` for the chosen 1 January.
- The service is 4326; the existing loader asks for 3857 bbox/image. ImageServers usually reproject. Confirm on the globe; if the grid looks shifted, switch those parameters to 4326 and a geographic tiling scheme.
- `hasColormap` is false and the only listed raster function is “None”, but `allowRasterFunction` is true. We **must** send a `renderingRule` (stretch + colormap, or a colormap with a non-linear break list) so the layer reads on the dark slate globe. A raw scientific PNG will look washed out or solid. Mask the no-data value (`3.4e38` on 1 km; `-3.4e38` on 100 m) as transparent.
- Switch service by zoom or camera height: **1 km** when zoomed out, **100 m** when zoomed in (same year). Keep one toggle, not two layers in the picker.
- Reuse the existing per-host throttle and “source server is returning errors” info line. A full-globe export is slow; tile-sized exports are the right request shape.
- Credits are already plain-text Cesium credits with links stripped. Keep it that way.

Click / tap: `getSamples` (confirmed working, CORS-open) or `identify`, with the same year and the service that is on screen. Show people/km², the year, and the nearest place name from a local **Natural Earth** populated-places index (public domain). No outbound links.

### Licence and Esri terms (plain language)

Two layers of terms:

1. **The data is WorldPop, CC BY 4.0.** Official WorldPop FAQ and this ImageServer’s `licenseInfo` both say we may use, copy, distribute, and adapt the work, including commercially, if we give clear attribution. That is the licence that covers the numbers and the density surface.
2. **The service is hosted on ArcGIS** (`worldpop.arcgis.com`) by the WorldPop project, published for **everyone (public)**. Esri’s documentation for public items: anonymous users may access a service shared with “Everyone” **without** an ArcGIS login or access token, including from a custom application. Esri’s Online Services terms allow anonymous users to reach content that the owner has published for shared access through Sharing Tools. We are not embedding a private named-user credential, and we are not wrapping a non-public item.

Practical rules for Phase 1:

- No Esri API key is required (and we should not add one).
- Credit **WorldPop** (CC BY 4.0) and, because `copyrightText` includes it, **Esri** as host.
- Do not scrape or republish the whole raster as a new public dataset from this service; paint it live and attribute it. (Phase 2 uses official JRC GHSL downloads instead, under GHSL’s own CC BY 4.0.)
- This is a live dependency. WorldPop (the item owner) can change or take down the service; public items can also incur usage on *their* ArcGIS subscription. Throttle requests. If the service becomes slow, blocked, or withdrawn, fall back to Phase 2 tiles.
- Global Status itself is a free public site, which matches anonymous access to a publicly shared item. If that ever changes, re-read the Esri terms before going further.

**Short credit on the globe and on the card** (plain text, no links):

> Population density: WorldPop (University of Southampton and partners), 2020, CC BY 4.0. Hosted by Esri. WorldPop.org, Esri.

Swap the year in that line when the picker is not on 2020. A longer citation can live in a layer-info / about line, still without links:

> WorldPop (School of Geography and Environmental Science, University of Southampton; Department of Geography and Geosciences, University of Louisville; Département de Géographie, Université de Namur) and CIESIN, Columbia University (2018). Global High Resolution Population Denominators Project, funded by the Bill and Melinda Gates Foundation. DOI 10.5258/SOTON/WP00674 (1 km). CC BY 4.0. Service hosted by Esri.

## 3. Phase 1 — build plan (not built in this PR)

One implementation PR, later, off `origin/feat/globalstatus-prod`.

### What ships

- One picker toggle: **Global population density**.
- Green `#12b76a` when ON. Dark slate UI. Current fonts.
- Live WorldPop ImageServer: 1 km zoomed out, 100 m zoomed in; default year **2020**; optional year control for 2000–2020.
- Dark-friendly colour ramp via `renderingRule` (transparent empty cells). Opacity slider like the other imagery layers.
- Tap / click card: density (people/km²), year, nearest place and country from Natural Earth, short credit. **No outbound links.** On mobile, the card is full screen, with the icons docked next to the ×, matching current pin-card rules.
- Search, zoom, and spin stay hidden while a card is open on mobile, same as other cards.
- RESET MAP (desktop) and the menu button (mobile) turn this layer off with the other overlays / simulators.
- Plain-text credit on the globe while the layer is on.
- Cache bust: bump `?v=` in `index.html` **and** the `CACHE` name in `sw.js` (next version after whatever is live at build time; as of 30 November 2026 the live stamp was in the `20261130m#` series).
- Do not commit `globalstatus/data/`, screenshots, `.env`, or secrets.
- No manual FTP. Merge of the *implementation* PR (not this plan PR) is what deploys.

### Category placement

Confirm with Will at build time. This is a single globe overlay, closer to the existing satellite / imagery toggles than to a pin pack. Do not invent a “World” category name.

### Tests (mobile and desktop) before asking to merge

- Toggle on/off; button is green only when on.
- Density reads clearly on the dark globe at global, country, and city scales; 1 km / 100 m swap feels clean, not a flash of the wrong grid.
- Year picker changes the surface and the card year; default is 2020.
- Tap a dense city and an empty/ocean area: card shows a sensible density or a clear “no estimate” state; place name when we have one; no links.
- Credit visible; no Map Viewer or WorldPop URL in the card.
- RESET MAP / mobile menu clears the layer.
- https://globalstatus.app after deploy shows the new `?v=` / service-worker cache.
- A short note if the ImageServer errors (existing flaky-tile message is fine).

### Phase 1 timeline (working hours, not calendar time)

| Step | Hours |
| --- | ---: |
| Extend `arcgis-image` (or wrapper): `exportImage`, `renderingRule`, year `time=`, 1 km / 100 m switch, throttle | 4–6 |
| Picker toggle, credit, opacity, RESET MAP / mobile menu wiring | 1–2 |
| Click card: `getSamples` / identify + local Natural Earth place names; mobile full-screen card | 3–4 |
| Cache bump, desktop + mobile QA, error states | 2–3 |
| Implementation PR description and review fixes | 1 |
| **Build total** | **about 12–16 hours** |
| Deploy production FTP after merge | **about 15 minutes** |

That is roughly two working days to build and test, then a quarter hour to go live once Will says “make it live” and the implementation PR is merged. There is no staging. A merge that touches `globalstatus/**` is live.

## 4. Phase 2 — optional GHSL 2025 self-hosted tiles (later)

Use official **EC JRC GHS-POP R2023A**, epoch **2025**, WGS84 **30 arc-seconds** (~1 km). Licence **CC BY 4.0** (cite the product paper and the 2024 methodology paper, and say the data were modified). No key. Source zip is about **461 MB** (HEAD only; do not ship the raw raster). Convert people/cell to people/km² with a per-row cell area (WGS84 cells shrink toward the poles). Colour offline, build XYZ PNG or WebP tiles for zooms **0–7**, host them with the site, and load with `UrlTemplateImageryProvider`.

Why later, not first:

- Phase 1 is faster and already gives 100 m detail and a year slider, with a service we have already exercised from this origin.
- WorldPop’s public service only goes through **2020**. GHSL R2023A has a **2025** short-term projection, which is closer to today.
- Self-hosted tiles remove the live ArcGIS dependency and let us control the ramp completely.
- Tile package size is estimated at about **50–120 MB** for zooms 0–7 if empty tiles are omitted. That should be deployed with the site (FTP), not committed to git if it is large. The 100 m GHSL global zip is about 4.9 GB; leave a 100 m close-up as a later option, not Phase 2.

A JRC WMS (`africa_platform:ghsl_pop_2025_30ss` on `https://geospatial.jrc.ec.europa.eu/geoserver/wms`) was CORS-open in research, but it is a prototype fallback only (their style, their uptime, values are counts not pre-styled density). Prefer our own tiles for Phase 2.

### Phase 2 timeline

| Step | Hours |
| --- | ---: |
| Download 30″ 2025 grid, density conversion, colour ramp, XYZ zooms 0–7 | 5–8 |
| Wire as upgrade or live-service fallback; same card and credit pattern (GHSL citation) | 2–3 |
| Desktop + mobile QA, cache bump | 2 |
| Implementation PR | 1 |
| **Build total** | **about 10–14 hours** |
| Deploy production FTP after merge | **about 15 minutes** |

## 5. UI rules (both phases)

- Label: **Global population density**. Never “World population.”
- Toggle green `#12b76a` when ON.
- Dark slate palette; keep current fonts.
- Pin / area cards: no outbound links; × close; mobile full-screen with icons docked next to the ×.
- Credit in plain text only.
- RESET MAP and the mobile menu turn the layer off.
- Opening this layer must not auto-pop unrelated legends (same rule as the nuke simulator).

## 6. Git rules for the later implementation PR (not this one)

- Branch off `origin/feat/globalstatus-prod`. One feature per branch, one PR per feature.
- Commit author: Will Casey `<212274135+willlccasey@users.noreply.github.com>`.
- Open the PR against `feat/globalstatus-prod` with `gh pr create -R lquessenberry/downtime-checker --base feat/globalstatus-prod`.
- Never push straight to `feat/globalstatus-prod`. Never force-push a shared branch.
- Do not merge unless Will clearly says “make it live” for that exact change.
- Never commit `globalstatus/data/`, screenshots, `.env`, passwords, or keys.
- Never use manual FTP.
- Do not touch the plan-only PRs (#245, #246, #247, #248, #251, and this one).
- After merge, watch **Deploy production FTP** until it is green, confirm https://globalstatus.app has the new `?v=`, and leave Lee one short PR comment with what changed and the Central Time it went live.

## 7. Open questions for Will (can wait until build time)

1. Category / picker placement for this single overlay.
2. Is a year picker required on day one, or is a 2020-only ship fine with the picker in a follow-up?
3. At what zoom should 100 m replace 1 km?
4. After Phase 1 is live, do we still want Phase 2 (GHSL 2025 tiles) as an upgrade, or only if the WorldPop service misbehaves?
5. A later “Global cities” circle overlay from official UN World Urbanization Prospects 2025 (not from Luminocity) is optional and is not part of either phase above.

This file is the plan only. Wait for Will to say go before writing any `globalstatus/**` code.
