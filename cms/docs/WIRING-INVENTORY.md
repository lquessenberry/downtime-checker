# Wiring inventory: everything the app runs on, and where it is managed

Lee's bar (t129u, Nov 29, 2026): *"I want every thing that can be managed by the user for the app to be managed in Drupal."*
This file lists every user-manageable setting, text, list, source and job, and gives each one a status.
Written Sun Nov 29, 2026 (America/Chicago) in the overnight run (t128u). Base: `stage/cms` and `stage/globalstatus`.

**Status key**
- **LIVE**: editable in Drupal, and the app or poller reads it from the CMS export on staging.
- **EDIT**: editable in Drupal and seeded from the app, but the app still reads its bundled copy. Wiring it to the export is the next step.
- **MODEL**: the entity type exists but is empty or only partly seeded.
- **TODO**: not modeled yet.
- **POLICY**: intentionally not in Drupal (secrets, private code, legal limits). The reason is given.

Regenerate the seeds with `python3 cms/scripts/build_seed.py` (gs_core) and `python3 cms/scripts/build_wiring_seed.py` (gs_wiring).
Both read the app without writing to it.

## 1. Catalog content (gs_core)

| Item | Where it lives in the app | Drupal entity | Rows | Status | Notes |
|---|---|---|---|---|---|
| Layer groups (picker, sidebar) | `index.html` `<details data-layer-group>`, `welcome.js` presets, `extra-layers-registry.js` `newGroups` | taxonomy `gs_layer_group` | 21 | LIVE (registry, groups); sidebar headings LIVE on stage (#273/#274, next visit) | Picker ids, view boxes and subtitles come from #254 |
| Layers (toggles) | `index.html`, `extra-layers-registry.js`, `community-layers.js`, `live-cams.js`, `sdr-popup.js`, sims | node `gs_layer` | 617 | LIVE for the extra-layers registry; hand-written `index.html` toggle names (54) LIVE on stage (#273/#274, next visit, plain text). On/off (#276) and order (#277) LIVE too; colours stay in `index.html` (EDIT) | The 48 hidden per-simulator layers stay (Lee, t129u). Update 11008 decoded the one `&amp;` title |
| Data sources / feeds (wired + candidates) | `poll-lib.php`, browser fetches, static builds, `scripts/geo-feeds/catalog.json` | node `gs_data_source` | 313 | EDIT (credits LIVE through `credits.json`) | 149 now linked to License terms (link-licenses.php). About 60 free-text notes still need a person |
| Providers and designators | Free-text `source`/`credit` strings | node `gs_provider` | 230 | EDIT | |
| Simulators (catalog rows) | `sims/catalog.json`, `sims/nuke-weapons.json` | node `gs_simulator` | 81 | LIVE (`simulators.json`) | Content files and Will's calculator stay in the app (POLICY: private code) |
| Curated pins and history | `layers-data/pack-1..9.json`, `sims/nuclear.json` | node `gs_pin` | 2,804 | LIVE (`pins/pack-N`, byte-compatible) | |
| Regions (countries, states) | `api/internet-centroids.json` | taxonomy `gs_region` | 302 | EDIT | Counties (3,222) and places (51,848) stay as static reference files (TODO: import counties only if needed for crime layers at county level) |
| Languages | news spec | taxonomy `gs_language` | 14 | EDIT | |
| Plan tiers | none (new) | taxonomy `gs_plan_tier` | 4 | LIVE (`app-config.json` gating) | Gating enforcement flag is off |
| Licenses | free text everywhere | taxonomy `gs_license` | 20 | EDIT | Seeded with a commercial-use flag. EOX = CC BY-NC-SA (non-commercial). HealthMap = "Terms not yet checked" |
| Topics | none | taxonomy `gs_topic` | 54 | EDIT | |
| Icons, favicons, preview videos | `icons/`, favicon cache (PR #198) | media `gs_icon`, `gs_video`, `gs_image` | 0 | MODEL | Upload after PR #198 lands. Icons exported through `icons.json` |
| First-party analytics | none | `gs_analytics_event` (read-only) | 0 | MODEL | Hashed session, country only, 400-day purge |

## 2. Wiring (gs_wiring, new tonight)

| Item | Where it lives in the app | Drupal entity | Rows | Status | Notes |
|---|---|---|---|---|---|
| API endpoints | `router.php` routes (39) + CMS export/JSON:API (3) | node `gs_endpoint` | 42 | EDIT + EXPORT (public GET routes in `runtime.json`) | Kind, method, cache seconds, filling job, public flag |
| Poller jobs and cadences | `gsa_source_base_ttl()` in `poll-cache.php` (22 jobs) | node `gs_job` | 22 | EDIT + EXPORT (`runtime.json`); stage poller reads it (GS_CMS_RUNTIME, 6 h refresh, floors re-applied) | Entity constraint: ≥300 s, ≥900 s for `poll-mil` and `poll-jamming`, requests per day ≤ budget (adsb.lol 500) |
| Cron tick / runner | `poll-runner.php` (*/5) | node `gs_job` | 1 | EDIT | |
| GitHub Actions schedules | `.github/workflows/*.yml` (4 crons) | node `gs_job` (read-only record) | 4 | EDIT (record only) | POLICY: schedules change in the workflow file. The bot token has no workflow scope |
| CMS tasks | cron purge, gs:export, gs-backup | node `gs_job` | 3 | EDIT | |
| Scanner systems (OpenMHz) | `api/streams.json` | node `gs_stream` | 491 | LIVE for on/off (#270) and renames (#271/#272) on stage: status Paused, Broken or Retired drops the system from the globe's list (`runtime.json` `hidden.streams`); a changed title replaces the live name (`labels.streams`, only titles that differ from the seed). Location and other fields are EDIT; the live OpenMHz list stays the source | |
| WebSDR receivers | `api/websdr.json` | node `gs_stream` | 120 | EDIT | |
| AM/FM station playlists | `api/amfm.json` (2,586 places, 24,840 stations) | node `gs_playlist` | 2,586 | LIVE on stage: on/off (#270, `hidden.amfm`), place renames (`labels.amfm`) and station lists (`stations.amfm`, #278/#279; only places that differ from the seed) | One node per place; stations as "Name \| band" lines |
| Uniden HPDB radio | `api/radio.json` (empty: HPDB not found) | none | 0 | TODO | Needs the HPDB file. RadioReference stays link-only (POLICY) |
| Live-cam networks | `live-cams.php` (21 networks) | node `gs_data_source` | 21 | LIVE for on/off on stage (#280 + CMS `hidden.cams`): status Paused, Broken or Retired on `livecams-<key>` drops the network from its camera layer and its image route. Other fields EDIT | Per-camera rows are fetched live (not stored, by design) |
| Basemaps and imagery | `cesium.js` `BASEMAPS` (8) + terrain | node `gs_basemap` | 9 | LIVE on stage (#265): credit, https tile URL and zoom cap per existing key, next visit | License-linked. Sentinel-2/EOX is flagged non-commercial |
| Satellite imagery overlays | `satellite-imagery-loader.js` (GIBS, nowCOAST, EUMETSAT) | `gs_layer` (kind wmts/wms/arcgis) | in layers | EDIT | |
| Feature flags | `GSA_PROBE_MODE`, `gs_sdr_dev`, plus new switches (gating, ads, trial, news, top-10, analytics, payments) | node `gs_feature_flag` | 12 | EXPORT + app API (`GsCms.flag()`, #265); no app feature reads a flag yet, because the gated features (ads, trial, news, top-10, analytics) are not built | `payments-live` and `ads` default off |
| UI text | `welcome.js` tiles (all 21 incl. SIMULATORS and EXPLORE MANUALLY), simulator rows (3), GRID TESTER row, credits, page title | node `gs_ui_string` | 59 | LIVE on stage (#265): welcome picker text and page title, next visit, HTML-escaped. Credit strings are EDIT (basemap credits are LIVE through `gs_basemap`) | `i18n.en` `strings.ui`. Layer and group labels: LIVE through the registry |
| Grid scanner targets | `*.txt` lists (14 files) → `deploy/frankenphp/targets.json` (1,344 rows) | node `gs_grid_target` | 1,215 | LIVE for on/off and renames on stage (#271/#272): the router drops a domain when every CMS row for it is off (`hidden.grid`) and uses a changed title as its name (`labels.grid`), read from the local CMS mirror. Adding new targets is EDIT (needs coordinates) | All 1,206 CMS domains are in targets.json. `institutions.txt` is prose and not parsed yet (TODO). Domains only, no sample IPs |
| Lee's textweb library | `lquessenberry/textweb` `data/catalog-250.json`, `sites.json` | node `gs_resource` | 119 | EDIT | Mirror tier 1–4 |
| News / RSS feeds | textweb RSS entries; Will's LIVE WORLD NEWS spec (`feat/news-osint`) | node `gs_feed` | 7 | MODEL | Seeded as candidates (unverified). Spec target: 120–200 verified official feeds. URLs are never invented; each must be verified first |

## 3. Wiki, support, CRM, selling, marketing (later items tonight)

| Item | Source | Drupal | Status |
|---|---|---|---|
| Wiki pages (PyrateRadio `wiki/`, QuietEarth, app docs) | `lquessenberry/PyrateRadio` branch `docs/initial-wiki` (5 pages), repo `wiki/`, `docs/` | gs_support (`gs_wiki_page`, 17 seeded; public at /wiki, staff pages hidden) | DONE (CMS v8) |
| Support tickets and KB | none | gs_support (`gs_kb_article` 8 seeded at /help; `gs_ticket` via /support/new, private) | DONE |
| CRM: contacts, organizations, leads/opportunities, campaigns, touchpoints, ABM lists, inbound forms | none | gs_crm: 7 private bundles, `/go/{slug}` inbound forms with UTM capture, lead and ABM scoring on cron, first/last/linear attribution at /admin/reports/gs-attribution, signed unsubscribe links, retention purge | DONE |
| Plans, products, subscriptions, payments | none | gs_billing (not Drupal Commerce: commerce_recurring is beta-only and Commerce needs ext-bcmath): plans, subscriptions, invoices, payments, coupons; /pricing, /subscribe/{plan}, signed cancel links, renewals and grace-period expiry on cron, plan tier follows the subscription, revenue report; test and manual payment methods only | DONE |
| Landing pages, content calendar, SEO meta, analytics dashboards | none | gs_marketing: landing pages at /l/{slug} (search and link-preview tags, canonical, noindex option), private content calendar, /sitemap.xml (help, public wiki, pricing, landing pages), funnel and channel dashboard from CRM touchpoints at /admin/reports/gs-marketing | DONE |

## 4. Policy: stays out of Drupal

| Item | Why |
|---|---|
| API keys and tokens (`/home/box/.geo-keys/`, Fly secrets) | Secrets. Drupal stores only the env var or key-file name (`field_secret_ref`) |
| Mapbox token in `geocoder.js`, Cesium Ion token in client JS | Flagged in STACK-EVALUATION.md. Move behind a server proxy; never into the CMS |
| Will's nuke calculator and simulator source | Private code. Only catalog metadata is in Drupal |
| Sex-offender records, RadioReference data, SPLC/ADL exports | NSOPW link only; RadioReference link only; SPLC/ADL manual exports only |
| Live feed points (aircraft, ships, quakes) | Hot path stays in the poller snapshots. Drupal holds config, not live data |
| Private addresses, people | Never stored (no doxxing). Crime layers stay opt-in at county level |

## 5. Status sweep (Mon Nov 30, 2026, updated about 3:30 AM CT)

**Delivery path on stage after PR #267:** Drupal → `gs:export` (static, hashed) → the stage poller mirrors it hourly onto the app volume (hash-checked) → the globe reads `/cms/v1/` same-origin from the next visit. The bundled catalogs stay as the fallback at every step.

| Status | Items |
|---|---|
| **LIVE** (edit in Drupal → app on stage) | Scanner systems and AM/FM places on/off (#269/#270); scanner renames and grid-scanner targets on/off + renames (#271/#272); hand-written sidebar toggle names and group headings (#273/#274); hand-written sidebar and rail toggles on/off (`hidden.layers`, #275/#276: status Paused, Broken or Retired drops the toggle and keeps the layer off); hand-written sidebar order (#277); AM/FM place renames and station lists (#278/#279); live-cam networks on/off (#280 + `hidden.cams`); layer registry and groups; pins (9 packs + nuclear history); simulators catalog; credits; plan tiers (gating off); poller job cadences; welcome picker text (21 tiles, 3 simulator rows, grid row); page title; basemap credit, tile URL and zoom cap |
| **EXPORT + app API, no consumer yet** | Feature flags (`GsCms.flag()`): the features they gate (ads, trial, news, top-10, analytics) are not built |
| **EDIT** (managed in Drupal, app still reads its bundled copy) | Hand-written `index.html` layer colours (names, on/off and order LIVE since #274/#276/#277); data sources and providers (credits LIVE); regions; languages; licenses; topics; endpoints (allow-list still in `router.php`); WebSDR (120, the globe doesn't list them); scanner fields other than on/off and name; live-cam fields other than on/off; new grid targets (need coordinates); textweb resources (119); credit UI strings other than basemaps |
| **MODEL** | Icons, favicons, preview videos (after PR #198); first-party analytics events; news feeds (7 unverified candidates; spec wants 120–200 verified) |
| **TODO** | Uniden HPDB radio (needs the HPDB file); county regions (only if crime layers need them); `institutions.txt` prose parsing |
| **POLICY** | Section 4 |

**Next app-side wiring, in order of value:**
1. Stream moves (on/off, scanner renames, AM/FM renames and station lists, live-cam on/off are LIVE). The live OpenMHz data stays the source of truth.
2. Endpoint allow-list generated from `gs_endpoint`.
3. New grid targets from `gs_grid_target` (needs coordinates; on/off and renames are LIVE).
4. Icons through `icons.json`, once PR #198 lands.
