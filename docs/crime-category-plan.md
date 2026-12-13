# Plan: Crime layer category

**Status:** plan only. Nothing is built. Will asked to save this plan and add the layers later, possibly together with several other categories he is still collecting. Researched on Sunday, Dec 13, 2026 (America/Chicago).

This document is the build plan for a new **Crime** category on [globalstatus.app](https://globalstatus.app). It lists five proposed core layers and five optional candidate layers, and gives Will a place to drop in the data sources he finds before we batch-build. It lives under repo-root `docs/` so it does not sit in the live `globalstatus/` tree. Merging it does not deploy the site.

## Goal

- Add a **Crime** group to the LAYERS picker (label style matches existing groups, e.g. `CRIME`; id `crime`).
- Each layer is its **own** toggle.
- Layers turn green `#12b76a` when ON.
- Dark slate palette, IBM Plex Mono type, same as other layers.
- Use **Global**, not "World", except the existing slogan.
- Use free, public, redistributable data only. No paid or commercially licensed crime data.

## Starting point: adt.com/crime (excluded)

Will asked whether [adt.com/crime](https://www.adt.com/crime) could be added if we ever built a Crime category. **Do not use ADT's crime map as a data source.**

- ADT's neighborhood crime index runs on **commercially licensed third-party data** (vendor crime scores), not public data.
- There is **no public API** or download we could use.
- The site is **behind Akamai bot protection**, so automated fetches are blocked.
- Copying its tiles, scores, or compiled data would be a license and terms-of-use problem.

**Policy:** do not scrape, copy, or redistribute ADT's map tiles, crime index scores, or compiled data. Build the same kind of layers from free public sources instead (FBI, city open-data portals, UN bodies, World Bank).

## Proposed core layers

| # | Layer | What it shows | Proposed source | Kind |
| --- | --- | --- | --- | --- |
| 1 | **U.S. Crime Index** | Combined local crime rate compared with the national average (closest match to ADT's overview) | FBI Crime Data Explorer (CDE) / UCR / NIBRS | county (or agency) choropleth, click card |
| 2 | **U.S. Violent Crime** | Homicide, aggravated assault, and robbery rates by county, city, or agency | FBI CDE | choropleth, click card |
| 3 | **U.S. Property Crime** | Burglary, larceny-theft, and motor vehicle theft rates by county, city, or agency | FBI CDE | choropleth, click card |
| 4 | **City Crime Incidents** | Recent street-level incident pins from major U.S. city open-data portals | NYC, Chicago, LA, Dallas, Austin, DC, and any others Will finds | clustered points, click card |
| 5 | **Global Homicide Rates** | Country-level intentional homicide rates worldwide | UNODC / World Bank | country choropleth, click card |

**Notes**

- Layers 1–3 share one FBI pipeline, so they are quickest to build together. Agencies moved from summary UCR to NIBRS; coverage is uneven in some years, so show "no data" rather than zero where an agency did not report, and show the data year on the card.
- Layer 1 needs a clear definition of the index (for example, local total crime rate as a percent of the national rate). Decide at build time and state it on the card.
- Layer 4: each city portal (Socrata / ArcGIS / CKAN) has its own schema, offense codes, and update schedule. Normalize offense types into a small shared set, keep only a recent window (for example the last 30 or 90 days), and refresh on a schedule into static files on our server. Many portals blur or offset locations to a block or intersection; keep that blur.
- Layer 5: use the latest year available per country and show the year on the card.

## Optional / candidate layers

For Will to collect data on and decide whether to include when batch-building. Not in the first build unless he says so.

| Layer | What it shows | Candidate source | Note |
| --- | --- | --- | --- |
| **Motor Vehicle Theft** | Dedicated auto-theft hotspots | FBI CDE (already part of Property Crime) | Would split one offense out of layer 3. Build only if Will wants the finer filter. |
| **Mass Shootings / Gun Violence** | Rolling U.S. incident dataset | Will to find a free, redistributable source | Check the license carefully; many trackers are copyrighted compilations. |
| **Global Organized Crime Index** | Country-level criminality and resilience scores | Global Initiative Against Transnational Organized Crime (GI-TOC) | Confirm GI-TOC's reuse terms before building. |
| **Maritime Piracy** | Reported piracy and armed robbery incidents at sea | NGA anti-shipping activity messages / ICC IMB Piracy Reporting Centre | See overlap check below: no piracy layer exists today. Confirm each source's reuse terms. |
| **Correctional Facilities / Registry Density** | State/federal prisons, or public registry density | OpenStreetMap, Census / BJS facility data | **Overlaps existing layers** (see below). Prefer reusing or linking the existing layers rather than duplicating them. Sex offender registry data is sensitive; do not build a registry-density layer without Will's explicit decision. |

## What Global Status already has (overlap check)

Checked `origin/feat/globalstatus-prod` at commit `7ecf04f` (registry version 2026-11-27), in `globalstatus/extra-layers-registry.js`, `layers-data/pack-*.json`, `globalstatus/index.html`, and `globalstatus/cesium.js`. The app files were only read, not modified.

- There is **no Crime category** and **no crime-rate, crime-incident, homicide, mass-shooting, organized-crime, or maritime-piracy layer**. The only "pirate" mentions are historical notes inside shipwreck and ancient-site packs.
- Related existing layers that the new category should not duplicate:

| Existing layer | Key | Group / sub | Relevance |
| --- | --- | --- | --- |
| Jails & Prisons | `jails-prisons` | EMERGENCY SERVICES / Jails | OSM jails and prisons, U.S. only. Overlaps the optional Correctional Facilities idea. |
| Global Notable Prisons | `cp-global-notable-prisons` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 35 famous prisons and penal colonies. Overlaps the optional Correctional Facilities idea. |
| Real-Time Crime Centers | `atlas-real-time-crime-centers` | SURVEILLANCE / Agencies Using Surveillance Technology | Agencies with a real-time crime center. Not crime data. |
| Gunshot Detection | `atlas-gunshot-detection` | SURVEILLANCE / Agencies Using Surveillance Technology | Agencies using acoustic gunshot sensors. Not incidents. |
| U.S. Violence in the Cause for a Purer Community | `cp-us-violence-for-purer-community` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 18 historical massacres and hate-motivated attacks. |
| US-Mexico Border Tunnels | `cp-us-mexico-border-tunnels` | GOVERNMENT & INFRASTRUCTURE / Government, Borders & Society | 9 smuggling tunnel locations. |
| US State Firearm Policy: Permitless Carry Status | `cp-us-permitless-carry-status` | FIREARMS / State Firearm Policy | State policy, not crime. |

Leave all of these where they are. Do not move them into Crime unless Will asks.

## Data sources to gather / open questions

Will is looking for data. Drop links and notes here (or in the PR comments) before the batch build.

| Layer | Source link(s) Will found | License / reuse OK? | Notes |
| --- | --- | --- | --- |
| U.S. Crime Index | | | |
| U.S. Violent Crime | | | |
| U.S. Property Crime | | | |
| City Crime Incidents | | | Which cities? |
| Global Homicide Rates | | | |
| Motor Vehicle Theft (optional) | | | |
| Mass Shootings / Gun Violence (optional) | | | |
| Global Organized Crime Index (optional) | | | |
| Maritime Piracy (optional) | | | |
| Correctional Facilities / Registry Density (optional) | | | |

Open questions for Will:

1. Should the U.S. rate layers be drawn by **county** or by **law enforcement agency**? County is cleaner for a choropleth; agency data is more complete in some places but needs agency-to-place matching.
2. For **City Crime Incidents**, which cities, and how far back (30 days, 90 days)?
3. Which **optional** layers, if any, go into the batch?
4. Should **Correctional Facilities** be skipped because Jails & Prisons and Global Notable Prisons already exist?
5. Are there other categories or layers Will wants built in the same batch?

## Data pipeline

- Build static files (compact JSON / simplified GeoJSON) onto our server with a script. **The browser never calls other sites.**
- Scheduled refresh for changing data (City Crime Incidents: daily or weekly; FBI / UNODC rates: yearly when new data is published). Use the repo's existing refresh workflow pattern (`.github/workflows/refresh-static-data.yml`) if it fits.
- No API keys in the browser. If a source needs a free key for the build script, keep it server-side.
- Record an "as of" date and the data year for every layer.
- Add a Crime row to `docs/DATA-SOURCES.md` when the layers ship (source, cadence, credit, license).

## UI and cards

- Choropleths for rate layers, with a small legend (for example below average / near average / above average).
- Clustered dots for incident pins so dense cities do not slow the map. Clusters break apart on zoom.
- Click/pin cards: scrollable, **× close button**, **no outbound links**.
- Card shows the place, the rate or incident type, the comparison to the national average where relevant, the data year, the layer count, an **"as of" date**, and a plain-text credit line.
- Same dark slate treatment and IBM Plex Mono type as other layers.

## Time estimate (rough)

About **2.5 to 3.5 hours** total for the five core layers, including CI and the roughly 15–20 minute FTP deploy:

- U.S. Crime Index, U.S. Violent Crime, U.S. Property Crime, and Global Homicide Rates: about 1 to 1.5 hours together.
- City Crime Incidents: about 1 to 2 hours on top, because each city feed has its own schema and needs a scheduled refresh.

If split, the first four can ship in one push and City Crime Incidents right after.

## Test and ship (when building later)

1. One implementation branch/PR off `origin/feat/globalstatus-prod` for the category plus the chosen layers (Will may batch several categories together).
2. Confirm data sources, licenses, counts, and data years before coding.
3. CI must pass (`pr-ci` and any catalog/static checks that apply).
4. If front-end assets change, bump the service worker cache name in `globalstatus/sw.js` the same way the repo already does.
5. Merge deploys to production through the **Deploy production FTP** workflow. There is no staging. Do not use manual FTP.
6. Verify live on https://globalstatus.app, desktop and mobile: category present, layers toggle, green when ON, choropleths/clusters, cards with × and no outbound links, count, as-of date, and credit.
7. Leave Lee (`lquessenberry`) **one** concise PR comment with the live time.

## This PR

Docs only. No code, no layers, no data files. Do not build until Will says go.
