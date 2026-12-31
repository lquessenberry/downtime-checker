# Plan: Crime layer category

**Status:** plan only. Nothing is built. Will asked to save this plan and add the layers later, possibly together with several other categories he is still collecting. Researched on Sunday, Dec 13, 2026 (America/Chicago). Vetting of all sources finished Sunday, Dec 13, 2026, and was saved here at Will's request ("Save all of this on git as Crime Category. We will work on it later").

This document is the complete, ready-to-build reference for a new **Crime** category on [globalstatus.app](https://globalstatus.app). It covers 10 layers: **7 are locked in** with approved, vetted sources; **3 still need a decision from Will before building** (City Crime Incidents, Mass Shootings / Gun Violence, Correctional Facilities / Registry Density); and **Gang Territories** is an optional extra with no cleanly licensed source. Every source that was evaluated and excluded is logged at the end so it never has to be re-vetted. It lives under repo-root `docs/` so it does not sit in the live `globalstatus/` tree. Merging it does not deploy the site.

## Goal

- Add a **Crime** group to the LAYERS picker (label style matches existing groups, e.g. `CRIME`; id `crime`).
- Each layer is its **own** toggle.
- Layers turn green `#12b76a` when ON.
- Dark slate palette, IBM Plex Mono type, same as other layers.
- Use **Global**, not "World", except the existing slogan.
- Use free, public, redistributable data only. No paid or commercially licensed crime data.
- No committed `globalstatus/data/` files in this plan PR; data files are produced only at build time.

## Layer status summary

| # | Layer | Status | Approved / vetted source |
| --- | --- | --- | --- |
| 1 | **U.S. Crime Index** | Locked in | FBI NIBRS / Crime Data Explorer |
| 2 | **U.S. Violent Crime** | Locked in | FBI NIBRS / Crime Data Explorer |
| 3 | **U.S. Property Crime** | Locked in | FBI NIBRS / Crime Data Explorer |
| 4 | **Motor Vehicle Theft** | Locked in | FBI NIBRS / Crime Data Explorer |
| 5 | **Global Homicide Rates** | Locked in | UNODC Homicide Statistics |
| 6 | **Global Organized Crime Index** | Locked in | GI-TOC Global Organized Crime Index |
| 7 | **Maritime Piracy** | Locked in | NGA ASAM Historical Archive + U.S. ONI Worldwide Threat to Shipping + US MARAD / UKMTO advisories |
| 8 | **City Crime Incidents** | Vetted source, open decision | Official municipal police ArcGIS Online Feature Services & Socrata open-data portals |
| 9 | **Mass Shootings / Gun Violence** | Vetted source, open decision | FBI Active Shooter Incidents (U.S. pins) + Rockefeller Institute Global Mass Shooting Database (global comparison) + optional CDC firearm mortality by state |
| 10 | **Correctional Facilities / Registry Density** | Vetted source, open decision | OpenStreetMap `amenity=prison` (global prisons) + NCMEC May 2017 state/territory aggregate counts (registry density) |
| (opt.) | **Gang Territories** | Optional, recommend skip | No cleanly licensed standalone map; optionally GI-TOC criminal-actor scores |

## Approved & vetted data sources (7 of 10 layers locked in)

### Layers 1–4: U.S. Crime Index, U.S. Violent Crime, U.S. Property Crime, Motor Vehicle Theft

- **Source:** FBI NIBRS / Crime Data Explorer.
  - NIBRS: https://nibrs.fbi.gov/2025/
  - Crime Data Explorer: https://cde.ucr.cjis.gov
  - Access: free `api.data.gov` key, or state CSV bulk downloads.
- **License:** U.S. federal government work, public domain.
- **What each layer shows:**
  - U.S. Crime Index: combined local crime rate compared with the national average (closest match to ADT's overview). Needs a clear definition of the index at build time (for example, local total crime rate as a percent of the national rate); state it on the card.
  - U.S. Violent Crime: homicide, aggravated assault, and robbery rates.
  - U.S. Property Crime: burglary, larceny-theft, and motor vehicle theft rates.
  - Motor Vehicle Theft: dedicated auto-theft view, split out of Property Crime from the same data.
- **Kind:** county (or agency) choropleth, click card.
- **Notes:** Layers 1–4 share one FBI pipeline. Agencies moved from summary UCR to NIBRS; coverage is uneven in some years, so show "no data" rather than zero where an agency did not report, and show the data year on the card.

### Layer 5: Global Homicide Rates

- **Source:** UNODC Homicide Statistics, https://dataunodc.un.org/. 219 countries/territories, 2000–2025.
- **Note:** UNODC is the primary upstream source behind the Igarapé Homicide Monitor (https://homicide.igarape.org.br/dashboard.html); use UNODC directly.
- **What it shows:** country-level intentional homicide rates worldwide, as a country choropleth with click card.
- **Notes:** use the latest year available per country and show the year on the card.

### Layer 6: Global Organized Crime Index

- **Source:** GI-TOC Global Organized Crime Index, https://ocindex.net/.
- **Verified direct download:** https://ocindex.net/assets/downloads/global_oc_index.xlsx (299 KB, updated Mar 2026).
- **Coverage:** 2021, 2023, and 2025 scores for 193 countries, covering Criminality, 15 Criminal Markets, Criminal Actors, and Resilience.
- **What it shows:** country-level criminality and resilience scores, as a country choropleth with click card.

### Layer 7: Maritime Piracy

Public-domain stack:

- **NGA ASAM Historical Archive** (ArcGIS Online item `fdcbea85edc5446da0bbc6c913fcd46e`): historical baseline through June 30, 2024, when NGA ASAM funding ended.
- **U.S. ONI Worldwide Threat to Shipping** (`oni.navy.mil`): weekly public-domain reports.
- **US MARAD / UKMTO** public advisories: for 2025–2026 incidents.

- **What it shows:** reported piracy and armed robbery incidents at sea, as clustered points with click card.
- **Notes:** overlap check below found no existing piracy layer.

## Layers with vetted sources + open decisions before building (3 remaining + 1 optional)

### Layer 8: City Crime Incidents

- **Vetted sources:** official municipal police ArcGIS Online Feature Services & Socrata open-data portals published by the cities themselves. Candidates include NYC, Chicago, LA, DC, Dallas, Austin, Baltimore PD, Minneapolis, Saint Paul, and Toronto Police.
- **What it shows:** recent street-level incident pins, as clustered points with click card.
- **Notes:** each city portal has its own schema, offense codes, and update schedule. Normalize offense types into a small shared set, keep only a recent window (for example the last 30 or 90 days), and refresh on a schedule into static files on our server. Many portals blur or offset locations to a block or intersection; keep that blur.
- **Open decision:** Will picks which cities to include in v1 (for example, the top 10–15 major U.S./North American cities with open feeds).

### Layer 9: Mass Shootings / Gun Violence

- **Global country-level comparison:** Rockefeller Institute of Government / Dr. Jason R. Silva Global Mass Shooting Database (GMSDB), https://www.rockinst.org/gun-violence/global-mass-shooting-factsheet/. 2000–2025, updated June 2026. Covers 74 "very high" HDI countries, with 121 U.S. + 99 international incidents. Country-level table, no lat/lon pins.
- **U.S. public-domain pins:** FBI Active Shooter Incidents (2000–present).
- **Optional additions:** FBI NIBRS Firearm Offenses and/or CDC WONDER Firearm Mortality, by state.
- **Open decision:** confirm that FBI Active Shooter + Rockefeller (plus optional CDC state mortality) is sufficient, since all U.S. "all-shootings" pin maps vetted so far wrap copyrighted Gun Violence Archive data.

### Layer 10: Correctional Facilities / Registry Density

- **Global prisons:** OpenStreetMap `amenity=prison` (fresh, ODbL, commercial-friendly).
  - ClimateViewer https://climateviewer.org/layers/geojson/2018/Prisons-Worldwide-CliamteViewer-3D.geojson (5,659 points, 143 countries, 2010 data) is **CC BY-NC-SA 4.0** (NonCommercial + ShareAlike) and stale. Avoid unless Will specifically accepts CC BY-NC-SA.
- **Registry density (state/territory aggregate only, no individual PII):** NCMEC May 2017 PDF, https://api.missingkids.org/en_US/documents/Sex_Offenders_Map.pdf. 861,837 total across 50 states + DC + 5 territories. Newer than the Dec 2014 ICMEC PDF (819,218). NCMEC references a 2024 survey of 972,000+ but does not publish a public state table at that URL.
- **Overlap:** Jails & Prisons (`jails-prisons`, OSM, U.S. only) and Global Notable Prisons (`cp-global-notable-prisons`, 35 famous prisons) already exist. Prefer reusing or linking them rather than duplicating.
- **Open decision:** confirm OSM prisons, and decide whether NCMEC 2017 aggregate state rates are acceptable or whether we should seek a newer 2023–2026 aggregate table. Sex offender registry data is sensitive; do not build a registry-density layer without Will's explicit decision.

### Optional: Gang Territories

- No cleanly licensed standalone map source exists. All candidates found were user-drawn, decade-old static images, or law-enforcement-only (see exclusions).
- **Recommendation:** skip a standalone gang territory map, or surface cartel / criminal-group actor scores from the GI-TOC Global Organized Crime Index (`ocindex.net`) already vetted for layer 6.

## Evaluated & excluded sources (do not re-vet)

| # | Source | Reason excluded |
| --- | --- | --- |
| 1 | `adt.com/crime` (ADT Crime Rate Maps) | Commercially licensed third-party data, Akamai-protected, no public API. |
| 2 | `worldpopulationreview.com/country-rankings/crime-rate-by-country` & Numbeo | Secondary aggregator (use upstream GI-TOC + UNODC directly); skip Numbeo (commercial/perception survey). |
| 3 | `cityprotect.com` (Motorola Solutions) | Proprietary portal; open Socrata APIs ended in 2019. |
| 4 | `crimemapping.com` (CentralSquare / Omega) | Personal use only; explicitly forbids redistribution, no public API. |
| 5 | `spotcrime.com` / `spotcrime.io` | Paid subscription API only; forbids replicating a crime map service. |
| 6 | LexisNexis Community Crime Map | Proprietary commercial portal, no open API. |
| 7 | `areavibes.com` | Copyrighted, personal use only; bars caching or republishing. |
| 8 | `nsopw.gov` + 50 state sex offender registries | CAPTCHAs, anti-scraping terms, stale-PII and legal risk for individual pins. |
| 9 | `projects.thetrace.org/gun-violence-map/` (The Trace / Gun Violence Archive) | GVA data explicitly copyrighted/proprietary; requires written partnership/license. |
| 10 | `k12ssdb.org/interactive-map` (K-12 School Shooting Database) | All Rights Reserved; requires written permission from `k12ssdb@gmail.com`. |
| 11 | WBAL-TV churches article / `theviolenceproject.org` (The Violence Prevention Project House of Worship Homicides) | Explicitly forbids posting/redistributing online or commercial use without written permission; also cites GVA. |
| 12 | `fliptheboard.org/map.html` | Advocacy site backed by a private AWS API Gateway proxy (`pokqybu892.execute-api.us-east-1.amazonaws.com`), no public API or open license. |
| 13 | `us-gun-violence.web.app` | 2019 Fireship.io demo using a frozen Jan 2013–Mar 2018 Gun Violence Archive snapshot (stale + copyrighted GVA data). |
| 14 | `icc-ccs.org/map/` (ICC IMB Piracy Map) | 403 bot-protected, copyrighted by ICC CCS, no open API. |
| 15 | `palaemonmaritime.com/piracy-heat-map/` | Commercial company proprietary compilation. |
| 16 | ArcGIS StoryMap `f66d8856bb3e4ae685e45f3d333a6eab` ("Global Patterns: Maritime Piracy") | "For education use only". |
| 17 | Scribble Maps `Gang-Territories-Map-Worldwide/OCW` | Anonymous user-drawn map, no source or license. |
| 18 | ArcGIS Online item `b8830d9761544ecaa40815d0bdb6de5a` (Learn4Life charter-school Southern CA KML, Feb 2017) | Partial region, no source or license. |
| 19 | `gangmap.com` | Directory of unverified Reddit `r/hoodmap` user maps, no open license. |
| 20 | `gangenforcement.com/gang-maps.html` | Live map is law-enforcement-only; public page has 2004–2011 static PDFs/images. |
| 21 | `justice.gov/archive/ndic/pubs27/27612/appende.htm` | Static 2007–2008 `.gif` images, no GIS/tabular data. |

Also avoid unless Will accepts it: ClimateViewer prisons GeoJSON (CC BY-NC-SA 4.0, 2010 data; see layer 10).

**ADT policy (starting point):** Will first asked whether adt.com/crime could be used. Do not scrape, copy, or redistribute ADT's map tiles, crime index scores, or compiled data. Build the same kind of layers from free public sources instead (FBI NIBRS / CDE, city open-data portals, UNODC, GI-TOC). The same applies to the consumer crime-map sites above (CrimeMapping, SpotCrime, LexisNexis Community Crime Map, AreaVibes); the primary public data from FBI NIBRS / CDE and direct city police open-data APIs replaces them cleanly.

## What Global Status already has (overlap check)

Checked `origin/feat/globalstatus-prod` at commit `7ecf04f` (registry version 2026-11-27), in `globalstatus/extra-layers-registry.js`, `layers-data/pack-*.json`, `globalstatus/index.html`, and `globalstatus/cesium.js`. The app files were only read, not modified.

- There is **no Crime category** and **no crime-rate, crime-incident, homicide, mass-shooting, organized-crime, or maritime-piracy layer**. The only "pirate" mentions are historical notes inside shipwreck and ancient-site packs.
- Related existing layers that the new category should not duplicate:

| Existing layer | Key | Group / sub | Relevance |
| --- | --- | --- | --- |
| Jails & Prisons | `jails-prisons` | EMERGENCY SERVICES / Jails | OSM jails and prisons, U.S. only. Overlaps Correctional Facilities. |
| Global Notable Prisons | `cp-global-notable-prisons` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 35 famous prisons and penal colonies. Overlaps Correctional Facilities. |
| Real-Time Crime Centers | `atlas-real-time-crime-centers` | SURVEILLANCE / Agencies Using Surveillance Technology | Agencies with a real-time crime center. Not crime data. |
| Gunshot Detection | `atlas-gunshot-detection` | SURVEILLANCE / Agencies Using Surveillance Technology | Agencies using acoustic gunshot sensors. Not incidents. |
| U.S. Violence in the Cause for a Purer Community | `cp-us-violence-for-purer-community` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 18 historical massacres and hate-motivated attacks. |
| US-Mexico Border Tunnels | `cp-us-mexico-border-tunnels` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 9 smuggling tunnel locations. |
| US State Firearm Policy: Permitless Carry Status | `cp-us-permitless-carry-status` | FIREARMS / State Firearm Policy | State policy, not crime. |

Leave all of these where they are. Do not move them into Crime unless Will asks.

## Open decisions for Will

1. **City Crime Incidents:** which cities go into v1 (e.g. top 10–15 major U.S./North American cities with open feeds), and how far back (30 days, 90 days)?
2. **Mass Shootings / Gun Violence:** is FBI Active Shooter Incidents (U.S. pins) + Rockefeller GMSDB (global comparison), plus optional CDC firearm mortality by state, enough?
3. **Correctional Facilities / Registry Density:** confirm OSM `amenity=prison` for global prisons (and whether to skip it because Jails & Prisons and Global Notable Prisons already exist). Are NCMEC May 2017 aggregate state rates acceptable, or should we look for a newer 2023–2026 aggregate table?
4. **Gang Territories (optional):** skip the standalone map, or show GI-TOC cartel / criminal-group actor scores?
5. Should the U.S. rate layers be drawn by **county** or by **law enforcement agency**? County is cleaner for a choropleth; agency data is more complete in some places but needs agency-to-place matching.
6. Are there other categories or layers Will wants built in the same batch?

## Data pipeline

- Build static files (compact JSON / simplified GeoJSON) onto our server with a script. **The browser never calls other sites.**
- Scheduled refresh for changing data (City Crime Incidents: daily or weekly; ONI / MARAD / UKMTO piracy: weekly; FBI / UNODC / GI-TOC rates: yearly when new data is published). Use the repo's existing refresh workflow pattern (`.github/workflows/refresh-static-data.yml`) if it fits.
- No API keys in the browser. If a source needs a free key for the build script (e.g. `api.data.gov`), keep it server-side.
- Record an "as of" date and the data year for every layer.
- Respect OSM attribution (ODbL) for prisons.
- Add a Crime row to `docs/DATA-SOURCES.md` when the layers ship (source, cadence, credit, license).
- Do not commit large source downloads to `globalstatus/data/`; generate compact build outputs only.

## UI and cards

- Choropleths for rate layers, with a small legend (for example below average / near average / above average).
- Clustered dots for incident pins so dense cities do not slow the map. Clusters break apart on zoom.
- Click/pin cards: scrollable, **× close button**, **no outbound links**.
- Card shows the place, the rate or incident type, the comparison to the national average where relevant, the data year, the layer count, an **"as of" date**, and a plain-text credit line.
- Same dark slate treatment and IBM Plex Mono type as other layers.

## Time estimate (rough)

About **3.5 to 5 hours** total for the 7 locked-in layers, including CI and the roughly 15–20 minute FTP deploy:

- U.S. Crime Index, U.S. Violent Crime, U.S. Property Crime, Motor Vehicle Theft, Global Homicide Rates, and Global Organized Crime Index: about 2 to 2.5 hours together (shared FBI, UNODC, and GI-TOC pipelines).
- Maritime Piracy: about 1 hour (three sources to combine).
- City Crime Incidents: about 1 to 2 hours on top, depending on how many cities Will picks, because each city feed has its own schema and needs a scheduled refresh.
- Mass Shootings and Correctional Facilities / Registry Density: estimate once Will decides.

## Test and ship (when building later)

1. One implementation branch/PR off `origin/feat/globalstatus-prod` for the category plus the chosen layers (Will may batch several categories together).
2. Confirm data sources, licenses, counts, and data years, and resolve the open decisions, before coding.
3. CI must pass (`pr-ci` and any catalog/static checks that apply).
4. If front-end assets change, bump the service worker cache name in `globalstatus/sw.js` the same way the repo already does.
5. Merge deploys to production through the **Deploy production FTP** workflow. There is no staging. Do not use manual FTP.
6. Verify live on https://globalstatus.app, desktop and mobile: category present, layers toggle, green when ON, choropleths/clusters, cards with × and no outbound links, count, as-of date, and credit.
7. Leave Lee (`lquessenberry`) **one** concise PR comment with the live time.

## This PR

Docs only. No code, no layers, no data files. Do not build until Will says go.
