# Issue #83 live-feed audit (WOR-32 B8)

Issue #83 lists the live feeds on Odd Orbit (inspiration only: no code or data reused) with their
original public sources. This audit checks each one against Global Status as of 30 Nov 2026
(stage/cms after #320, app `franken-e332c7f`). "CMS" means a Data source row in Drupal
(`gs_core/seed/sources.json`) and its access mode: `server_poll` (our poller, cadence set in Wiring),
`client_direct` (browser calls the source), `static_build` (saved file), `candidate` (catalogued, not
used yet).

Status: **Live** = on the globe and managed in the CMS. **Partial** = on the globe but the CMS row is
missing, only a candidate, or the licence still says check-terms. **Gap** = not built.

## Air and sea

| Feed | Status | Global Status today | Notes / next step |
|---|---|---|---|
| Planes | Live | `aircraft` layer; `poll-aircraft` server_poll, adsb.lol, 180 s, ODbL; at most 480 requests per UTC day (guard in poll-lib, Lee 30 Nov) | Browser never calls adsb.lol, the issue's main point. adsb.fi fallback is only a candidate row: it is **non-commercial only**, so keep it off while paid plans exist. |
| Odd planes (military, squawk) | Live | `poll-mil` server_poll, adsb.lol `/v2/mil`, 900 s | Squawk 7500/7600/7700 lists are not polled; they could ride the mil timer without extra requests per visitor. |
| Jet activity (counts) | Gap | none | Would need `/v2/type/*` calls on top of the 480/day budget. Park unless the budget grows (feeder key). |
| Ships | Partial | `ships` layer, Open Waters AIS tiles client_direct | Licence row says check-terms. AISStream needs an always-on relay: no new Fly machines under the current guardrails. Digitraffic AIS (CC BY 4.0, Finland) is a catalogued candidate. |
| Airspace (TFRs) | Live | `tfr` layer, `poll-tfr` server_poll 600 s, FAA, public domain | |
| Aviation charts (VFR) | Gap | none | FAA sectionals are public domain, but a tile pipeline is needed. Low priority. |

## Earth and hazards

| Feed | Status | Global Status today | Notes / next step |
|---|---|---|---|
| Quakes | Live | `quakes` layer, `client-usgs-quakes` client_direct, public domain | Issue #81 is covered. |
| Volcanoes | Live | `volcanoes` layer, USGS VSC API client_direct; Smithsonian GVP snapshot (static) | GVP row still says check-terms. Confirm and record in the licence registry. |
| Fires | Live | `wildfires` layer, `poll-space-wildfires` server_poll 3 h, NASA | FIRMS VIIRS/MODIS 24 h feeds are candidates if a fresher layer is wanted. |
| Power outages | Live | `outages` (US), `ukout`, `caout`, `auout`, server_poll 600 s | UK/CA/AU rows say check-terms; confirm before any paid-plan launch. |
| Water now (river gauges) | Live | `rivers` layer, `poll-space-rivers` server_poll 900 s, NOAA | USGS instantaneous-value feeds are catalogued per state as candidates. |
| Radiation | Gap | candidates only: Safecast (CC0), EPA RadNet | Good next layer: both open, hourly. Needs a poll job (CMS Wiring) and a layer. |
| Hazmat (USCG NRC) | Gap | none | Public data, but reports carry street addresses; publish county level only, like the crime layers. |

## Weather

| Feed | Status | Global Status today | Notes / next step |
|---|---|---|---|
| Storms (NWS, NHC, GDACS) | Live | `nwsalerts` (300 s), `hurricanes` (900 s) server_poll; GDACS client_direct | Alert categories (B9) now let visitors follow these. |
| Severe (SPC, Iowa Mesonet) | Partial | IEM storm-based warnings and storm reports are candidates | IEM asks for attribution; SPC outlooks are public domain. Candidate for the Severe weather alert category's layers. |
| Weird weather | Gap (by filter) | NWS alerts already polled | No new feed needed: an alert category filtered to dust storm, snow squall and waterspout event types. Needs an event-type filter field on Alert category (future). |
| US radar | Partial | `radar` layer via RainViewer (free tier, attribution) client_direct | NOAA nowCOAST (public domain) is in the registry and would drop the RainViewer free-tier dependency. |
| Lightning | Gap | none | nowCOAST lightning density WMS, public domain, direct tiles. Small job: a tile layer, no polling. |
| Clouds / IR clouds | Partial | GIBS used as a basemap option | A GOES/Himawari cloud overlay from GIBS would be direct tiles, no server load. |
| Wind / point forecast | Gap | MET Norway locationforecast is a candidate | Needs an identifying User-Agent, so server-side only; per-visitor points would need caching on a rounded grid. |
| Model layers (GFS) | Gap | none | Needs a render pipeline. Park. |

## Space

| Feed | Status | Global Status today | Notes / next step |
|---|---|---|---|
| ISS | Partial | `iss` layer via wheretheiss.at client_direct | Row says check-terms. CelesTrak elements plus satellite.js (MIT), as #83 suggests, would remove that dependency. |
| Satellites / Starlink | Live | `sats` layer, CelesTrak client_direct, attribution | |
| Aurora | Partial | `aurora` layer, NOAA SWPC OVATION client_direct | Works; the CMS row for OVATION is still a candidate. Promote it to client_direct so the credit is right. |
| Solar storm / Kp | Live | SWPC Kp client_direct (`client-swpc`) | |
| Launches | Gap | none | The Space Devs free tier is heavily rate limited; would need a server cache every few hours. |
| Fireballs | Gap | CNEOS fireball API rows are candidates | Public domain, changes rarely: a daily static build is enough. |
| Night side | Live | `daynight` layer, computed in the browser | No source needed. |

## How the polling rules in #83 compare

| Rule from #83 | Global Status |
|---|---|
| Browser never calls adsb.lol; server caches | Done: poller plus shared cache (FrankenPHP poll-runner). |
| Stay under 500/day per IP | Done: 3-minute aircraft timer, 480/day guard with pacing (App PR #305, CMS #308). |
| Back off on failure, keep last data, show paused | Done in the poller (backoff, stale marks). Paced skips are not errors. |
| Only poll layers that are on; pause on hidden tab | App side (Will's front end); not managed in the CMS. |
| Credit each source in the layer | Done: Data sources and the licence registry feed `/attributions` and `sources.json`. |
| Own ADS-B receiver for a feeder key (7,200/day) | Not done; would lift the budget. Needs hardware, so it is Lee's decision. |

## Licence follow-ups (CMS rows that still say check-terms)

Open Waters AIS, wheretheiss.at, Smithsonian GVP, UK/CA/AU outage feeds. Each should get a licence term in the
registry (or be marked free tier only, like GADM and historical borders) before paid plans go live.

## Suggested order for new work

1. Radiation (Safecast CC0 + EPA RadNet): new poll job and layer, all open data.
2. Lightning and GOES clouds: direct public-domain tiles, no server load.
3. Swap radar to nowCOAST (public domain) and ISS to CelesTrak elements.
4. Fireballs: daily static build.
5. Weird weather: event-type filter on Alert category.
6. Ships via AISStream: only if an always-on relay is approved (it needs a machine).
