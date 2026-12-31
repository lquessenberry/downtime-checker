# Sigmap: downtime-checker / Global Status signature map

Snapshot of `lquessenberry/downtime-checker` on Monday, Dec 28, 2026 (CT). Default branch `feat/globalstatus-prod` at `149a37b4d` (Dec 28, 2:40 PM CT, "Merge pull request #888"). CMS details come from `feat/cms-dev-env` and `stage/cms`, because `cms/` is not on the default branch.

## 1. Repository facts

| Item | Value |
| --- | --- |
| Repo | `lquessenberry/downtime-checker` (fork of `willlccasey/downtime-checker`) |
| Default branch | `feat/globalstatus-prod` |
| Branches | about 730 |
| Wiki | Enabled in settings, but no wiki pages exist yet (`.wiki.git` returns "Repository not found"; `/wiki` redirects to the repo) |
| GitHub environments | `copilot`, `production` |
| Rulesets | `dev` → `feat/globalstatus-dev`; `prod` → `feat/globalstatus-prod`; `test` → `feat/globalstatus-test`. Each: no deletion, no force-push, PR required, Copilot code review |
| CODEOWNERS | `* @lquessenberry`: Lee is the human merge gate |
| Open PRs (sample) | #890 CMS dev sandbox, #889/#891 CMS 2D Website Views, #832 unified staging (draft), #821–#833 Drupal/wiki stack (drafts), #750 Fly segmented apps, plus older feature and plan PRs |

## 2. Branch inventory

| Branch | Tip (CT) | Role | Bot action |
| --- | --- | --- | --- |
| `feat/globalstatus-prod` | `149a37b4d` Dec 28 2:40 PM | **Live source / default.** Push triggers Deploy Fly to nine `gsapp-*` apps | PR only; Lee merges |
| `feat/globalstatus-dev` | `9c4f30bc5` Dec 25 6:21 PM | **Dev** branch, 213 commits behind live | PR only |
| `feat/globalstatus-test` | `9c4f30bc5` Dec 25 6:21 PM | Reserved test branch (ruleset `test`) | Leave unless Lee says |
| `stage/globalstatus` | `44c67adf0` Dec 26 8:21 PM | **Stage** for the globe (FrankenPHP, `fly.frankenphp.toml`, app `globalstatus-stage`) | Single-feature PRs only; Lee's sync routine merges |
| `stage/cms` | `f22fb34ec` Dec 25 7:32 PM | **Stage** for the Drupal CMS (app `globalstatus-cms-stage`) | Same |
| `feat/cms-dev-env` | `4127b83d1` Dec 28 6:43 PM | CMS dev sandbox (`cms/dev`, `deploy-cms-dev.yml`, app `globalstatus-cms-dev`), PR #890 | Review only unless assigned |
| `deploy/globalstatus-live` | `34cbf61dc` Nov 24 5:08 AM | Old GoDaddy FTP mirror of globalstatus.app | Don't merge prod into it |
| `main` | `bbf019f4e` Nov 17 2:16 PM | Original Downtime Checker CLI by Will (27 files) | Don't commit |
| `rust/later` | `5b9458baa` Nov 29 7:23 PM | **Shelved** Rust/WASM work (includes `rust/`, `measure-wasm.sh`, `wasm-sizes.tsv`) | **Do not touch** |
| `rust/native-core` | `2a935533d` Nov 21 11:44 PM | Earlier Rust native core; base of the old map-assets/WASM PR stack #97–#106 | **Do not touch** |
| `cursor/rust-wasm-scaffold-a477` | `b7ae4f745` Nov 18 | Rust/WASM checker scaffold, PR #1 into `feat/node-visualizer` | **Do not touch** |
| `feat/sigmap-between-phases` | PR #100 (open) | Earlier "between-phase SigMap" using `npx sigmap` for Rust/WASM/Cesium (`scripts/gsa-cycle/sigmap.sh`) | Historical |
| `docs/will-handoff` | | `docs/will-handoff/RULES.md`: rules checklist for Will's bots | Read |
| `docs/status-and-support-wiki-20261226` | | Status and support wiki docs | Read |

Branch prefixes in use: `feat/` (~525), `fix/` (~79), none (~77), `docs/` (13), `cursor/` (11), `chore/` (5), `data/` (3), `ci/` (3), `stage/` (2), `rust/` (2), and single `bot/`, `deploy/`, `sync/`, `perf/`, `wip/`, `ui/`, `review/`, `pr/`, `piece2/`.

## 3. Top-level layout (`feat/globalstatus-prod`)

| Path | What it is |
| --- | --- |
| `downtime.py` | Original Python CLI checker (1,402 lines) |
| `*.txt` catalogs | `places.txt`, `world-governments.txt`, `institutions.txt`, `world-exchanges.txt`, `transportation.txt`, `stores.txt`, `service-sites.txt`, `communications.txt`, `military.txt`, `shipping.txt`, `food.txt`, `weather.txt`, `banks-national.txt`, `utilities-national.txt`, `government-extra.txt` |
| `locations.json` | IP → location cache written by the checker (ipwho.is lookups) |
| `added-places.txt` | Places added from the "Add a place" menu (created on use) |
| `install.sh`, `INSTALL.txt`, `.launcher-run.sh`, `.launcher-ui.sh`, `.launcher-cesium.sh` | Desktop install and launchers (CLI, visualizer on :4173, Cesium) |
| `visualizer/` | Node globe visualizer (`server.mjs`, `lib/*.mjs`, `public/`, `data/`) |
| `globalstatus/` | Production Cesium globe app: `index.html`, ~121 top-level JS files, PHP `/api` router, `api/*.json` overlays, `data/` caches, `layers-data/`, `vendor/cesium/` |
| `noglobe/` | noglobe.app variant |
| `site-base/`, `sites/` | Base template and generated sister sites; `sites/build.py`, `sites/sites.json`, `sites/site-layers.json` |
| `scripts/` | Data builders, tests, deploy helpers (`ftp_prod.py`, `fly_sync_globe.sh`, `deploy-staging-fly.sh`, `refresh_static_data.mjs`), `gsa-cycle/` |
| `deploy/frankenphp/` | FrankenPHP staging fetchers for ALPR/CCTV/speed and emergency (EMS, prison, siren) layers, with tests |
| `tools/mesh-bridge/` | Mesh bridge (bridge, browser, config, tests) |
| `verify_all_layers.py` | Layer verification: names, no URLs, no green, pack totals, endpoint health, git status |
| `Dockerfile` | Node 20 visualizer image (`CMD node server.mjs`, port 8080) |
| `Dockerfile.gsa` | PHP 8.3-FPM + nginx globe image (`scripts/gsa-start.sh`) |
| `Dockerfile.cycle` | Python 3.12 agile-cycle server (`scripts/gsa-cycle/server.py`) |
| `fly.toml` | Fly app `downtime-globe` (older Node staging) |
| `fly.gsa.toml` | Fly app `globalstatus-stage` |
| `fly.cycle.toml` | Fly app `gsa-agile-cycle` |
| `nginx.gsa.conf` | nginx config for the PHP globe image |
| `.github/` | workflows, `CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, `copilot-instructions.md` |
| `docs/` | `AUTOMATION.md`, `CONTRIBUTING-WILL.md`, `CYCLE-STATUS.md`, `DATA-SOURCES.md`, `GSA-CYCLE.md`, `LOAD-AND-FRESHNESS.md`, `NO-PAID-LICENSES.md`, `OVERNIGHT.md`, `RUST-ARSENAL.md`, flat-earth and mesh notes |
| `wiki/` | In-repo docs: `Home.md`, `ADS-B-IM-Feeder.md` (not the GitHub Wiki) |
| `DEPLOY.md`, `CONTRIBUTING.md`, `README.md`, `LANDING-CHEAT-SHEET.md` | Deployment and contribution notes (some predate the Fly production deploy) |
| `data/designations/` | Designation geo data |
| `cms/` (CMS branches only) | Drupal multisite: `Dockerfile`, `fly.toml` (`globalstatus-cms-stage`), `fly.dev.toml` (`globalstatus-cms-dev`), `dev/`, `docker/`, `web/modules/custom/gs_*`, `tests/`, `docs/` |

Sister sites from `sites/sites.json`: quietearth.app, globalhistory.app, globalbiblehistory.app, globalwarhistory.app, globalbigfootsightings.app, globalsims.app, sdr-mesh.app. `sites/build.py [site]` copies `globalstatus/`, stamps the site name, removes the Global Status splash, keeps only the layers in `sites/site-layers.json`, and writes a fresh `?v=` cache string.

## 4. Python checker (`downtime.py`)

Run: `python3 downtime.py` (interactive numbered menu; `0` quits, `0`/`b` goes back on submenus). Entry: `main() -> int`.

Menu (`main`): 1 Search everything, 2 World governments, 3 United States (submenu), 4 Banks and stock exchanges, 5 Tech only, 6 Utilities only, 7 Education, 8 Medical, 9 Stock exchanges, 10 Transportation, 11 Stores, 12 Communications, 13 Military, 14 Shipping, 15 Food, 16 Weather, 17 Choose a country, 18 Add a place.

Check logic: `check(entry) -> str` pings the host name (`answers_ping`); if ping is silent it tries TCP 443 then 80 (`port_open`). UP if ping or either port answers. Locations come from `locate_host(host, cache)` / `lookup_ip(ip)` (ipwho.is), cached in `locations.json`.

Function signatures:

```
load_sections(path: Path) -> list[tuple[str, list[dict]]]      parse_saved_line(parts: list[str]) -> dict
load_saved() -> list[dict]                                     saved_line(entry: dict) -> str
write_saved(entries: list[dict]) -> None                       all_entries(sections) -> list[dict]
active_list() -> Path | None                                   collect_sections() -> tuple[list[tuple[str, list[dict]]], str | None]
color(text: str, code: str) -> str                             ask(prompt: str) -> str | None
normalize_address(raw: str) -> str | None                      valid_address(host: str) -> bool
find_entry(entries: list[dict], address: str) -> dict | None   is_ipv6(host: str) -> bool
is_public(ip) -> bool                                          ping_command(host: str) -> list[str]
answers_ping(host: str) -> bool                                ipv4_addresses(host: str) -> list[str]
public_ip(host: str) -> str | None                             port_targets(host: str) -> list[str]
port_open(ip: str, port: int) -> bool                          check(entry: dict) -> str
load_cache() -> dict                                           write_cache(cache: dict) -> None
format_location(data: dict) -> str                             lookup_ip(ip: str) -> dict | None
locate_host(host: str, cache: dict | None = None) -> dict | None
attach_locations(entries: list[dict]) -> None                  checked_address(entry: dict) -> str
remember_added_locations(entries: list[dict]) -> None
run_check(sections, heading: str = "Downtime check") -> int
place_line(entry: dict, name_width: int, address_width: int) -> str
country_from_location(location: str) -> str                    region_from_location(location: str) -> str
country_of(entry: dict) -> str                                 display_country(entry: dict) -> str
display_state(entry: dict) -> str                              term_columns() -> int
ascii_fold(text: str) -> str                                   print_big(text: str) -> None
location_sort_key(name: str) -> tuple                          print_places_by_location(entries, name_width, address_width) -> None
unique_names(names: list[str]) -> list[str]                    print_name_list(title: str, names: list[str]) -> None
print_search_places(entries: list[dict]) -> None               pretty_country(title: str) -> str
world_path() -> Path | None                                    hosts_in_text(text: str) -> list[str]
government_entries(line: str, country: str) -> list[dict]      load_world() -> list[tuple[str, list[dict]]]
institutions_path() -> Path | None                             country_in_text(text: str) -> str
institution_entries(line: str, kind: str) -> list[dict]        load_institutions() -> list[tuple[str, list[dict]]]
catalog_host(text: str) -> str                                 load_catalog(path: Path, kind: str, source: str, title: str) -> list[...]
transportation_path() -> Path | None                           load_transportation() -> list[tuple[str, list[dict]]]
load_groups(home, world) -> dict                               merged(groups: dict, *keys: str) -> list[...]
of_kinds(sections, *kinds: str) -> list[...]                   tag_list(sections) -> None
keep_new(entries: list[dict], seen: set[str]) -> list[dict]    merge_sections(*groups) -> list[...]
filter_sections(sections, predicate) -> list[...]              has_kind(entry: dict, kind: str) -> bool
choose_number(highest: int) -> int | None                      is_united_states(entry: dict) -> bool
show_menu(title: str, choices: list[tuple[str, object]], back_label: str) -> None
everything(groups) / banks_and_exchanges(groups) / tech_sites(groups) / utility_sites(groups) / government_sites(groups) -> list[...]
united_states_only(sections) -> list[...]                      united_states_menu(groups: dict) -> None
country_menu(groups: dict) -> None                             add_place(entries: list[dict]) -> None
main() -> int
```

Constants: `SAVED_PATH = ROOT / "added-places.txt"`, `CACHE_PATH = ROOT / "locations.json"`, `SKIP_HOSTS`. Some lists are also looked for on `~/Desktop` or `~/Downloads`, falling back to the bundled files.

`verify_all_layers.py [--no-network] [--json out.json]`: layer-name rules, no URLs in packs, no green in new CSS/JS, JSON packs parse and totals match, live endpoint health, git status hygiene.

## 5. Node visualizer (`visualizer/`)

`package.json` scripts: `start` → `node server.mjs`; `data` → `node lib/datapack.mjs snapshot`; `data:overlays`; `data:status`; `vendor:cesium`.

`server.mjs` (468 lines) is a plain `node:http` server. Config: `PORT` (default 4173), `HOST` (127.0.0.1, or 0.0.0.0 on Fly), `PUBLIC_HOME` (`cesium` on Fly), `SCAN_COOLDOWN_MS`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/` | `public/index.html`, or `/cesium.html` when `PUBLIC_HOME=cesium` |
| GET | `/healthz` | Liveness |
| GET | `/api/ready` | Data pack readiness (`readyStatus()`) |
| GET | `/tiles/eox/{z}/{y}/{x}.jpg` | EOX s2cloudless tile proxy with in-memory cache |
| GET | `/api/catalog` | Search catalog (`catalog()`) |
| GET | `/api/feeds` | Live feeds snapshot (`snapshotFeeds()`) |
| GET | `/api/websdr` | WebSDR catalog |
| GET | `/api/radio`, `/api/radio/state/{id}`, `/api/radio/county/{id}` | Uniden HPDB radio tree |
| GET | `/api/streams` | Stream overlay |
| GET | `/api/gpsjam` | GPS jamming zones |
| GET | `/api/conflicts` | Conflicts overlay |
| GET | `/api/state` | Current scan state |
| GET | `/api/events` | Server-sent events stream of scan progress |
| POST | `/api/scan` | Body `{id, country}`. 202 started, 400 missing id, 409 already running, 429 cooldown |
| POST | `/api/stop` | Stop the running scan |
| GET | `/favicon.ico` | Favicon |

Library exports:

```
lib/catalogs.mjs   CAPITALS, SEARCHES, catalog(), placesFor(id, country)
lib/checker.mjs    resolveIPv4(host), pingHost(host), portOpen(ip, port), checkHost(host),
                   locateFromCache(entry, ips), enrichLocation(entry, ips), mapPool(items, limit, fn), LOOKUP_WORKERS
lib/conflicts.mjs  conflictsFromHtml(html), conflictCatalog()
lib/datapack.mjs   DATASETS, offline(), packDir(), cacheDir(), cesiumVendorDir(), cesiumIsLocal(),
                   readDataset(name), writeDataset(name, payload, {pack}), loadDataset(name, {maxAgeMs, fetchFresh}),
                   tileCachePath(kind, z, y, x, ext), readyStatus(), snapshot(names)
lib/feeds.mjs      snapshotFeeds(), startFeeds()
lib/gpsjam.mjs     zonesFromCsv(csv, date), gpsjamCatalog()
lib/hpdb.mjs       hpdbCacheDir(), findHpdbPath(), ensureHpdb(), regionKindFor(state), regionLabel(name, kind),
                   loadHpdbIndex(), loadRadioTree(), loadRadioState(stateId), loadRadioCounty(countyId), loadRadioOverlay()
lib/hpdb-ftp.mjs   fetchLatestHpdb(dir)
lib/streams.mjs    loadStreamOverlay()
lib/websdr.mjs     normalizeWebsdr(raw), websdrCatalog()
```

Data pack load order: `visualizer/data/` (or `DATA_DIR`) → `~/.cache/downtime` (`/tmp/downtime-cache` on Fly) → live fetch (skipped when `OFFLINE=1`). Files: `catalog.json`, `conflicts.json`, `gpsjam.json`, `pack.json`, `radio.json`, `streams.json`, `websdr.json`.

## 6. Global Status globe (`globalstatus/`)

Static Cesium page (`index.html` + layer JS modules) plus PHP for `/api`. `.htaccess` sends `/api/*` to `router.php`, forces HTTPS, and forbids `data/`, `poll-*.php`, `community-feed.php`, `live-cams.php`, `gdelt-news.php`, `street.php`. Locally, `dev-router.php` is the `php -S` front door.

PHP files: `router.php` (2,478 lines), `poll-lib.php` (4,276 lines, shared fetch/cache library), `poll-runner.php` (cron jobs), `community-feed.php`, `live-cams.php`, `gdelt-news.php`, `street.php`, `airport-wx.php`, `launches.php`, `city-crime.php`, `api/mesh-mqtt.php`, `api/rf-feeds.php`, `dev-router.php`. About 228 PHP functions in total.

### `/api` routes (`router.php` → `gsa_http_routes()`)

| Method | Route | Handler / notes |
| --- | --- | --- |
| GET | `/api/events` | Scan events (SSE) |
| POST | `/api/scan` | Start scan |
| GET | `/api/scan-state` | Scan state |
| GET | `/api/poll-status` | Poll runner status |
| POST | `/api/stop` | Stop scan |
| POST | `/api/community/ingest` | Community feed ingest |
| GET | `/api/community/feed` | Community feed |
| GET | `/api/mesh-mqtt`, `/api/mesh-mqtt.php` | `gsa_mesh_mqtt_route()` |
| GET | `/api/rf-feeds`, `/api/rf-feeds.php` | `gsa_rf_feeds_handle()` (HF spots, repeaters, elevation profile) |
| GET | `/api/gdelt-news` | `gsa_gn_route()` |
| GET | `/api/live-cams/...` | `gsa_lc_routes($path, $method)` (camera lists, images, counts) |
| GET | `/api/street`, `/api/street/...` | `gsa_street_routes($path)` (street imagery, tiles) |
| GET | `/api/aircraft`, `/api/aircraft/{hex}` | Aircraft snapshot and detail/path |
| GET | `/api/outages`, `/api/outages-uk`, `/api/outages-ca`, `/api/outages-au` | Power outages |
| GET | `/api/mil` | Military aircraft snapshot |
| GET | `/api/mesh` | Mesh snapshot |
| GET | `/api/disease`, `/api/animal` | Outbreak layers |
| GET | `/api/internet-outages`, `/api/internet-probes` | IODA / RIPE Atlas |
| GET | `/api/air-quality` | Air quality |
| GET | `/api/flight-delays` | FAA NAS status |
| GET | `/api/airport-weather` | `gsa_awx_query()` METAR/TAF |
| GET | `/api/city-crime` | `gsa_city_crime()` |
| GET | `/api/launches` | `gsa_launches_snapshot()` |
| GET | `/api/faa-tfr` | TFRs |
| GET | `/api/space/{nws\|hurricanes\|wildfires\|tsunami\|rivers\|coastal}` | Space & weather feeds |
| GET | `/api/feeds` | `feeds_with_live_layers()` |
| GET | `/api/catalog`, `/api/websdr`, `/api/gpsjam`, `/api/conflicts`, `/api/hunger`, `/api/guns-usa`, `/api/guns-world`, `/api/ccw-reciprocity`, `/api/militias`, `/api/radio`, `/api/streams`, `/api/amfm` | Static JSON from `globalstatus/api/<name>.json` |
| any | other `/api/*` | 404 `{"error":"Not found"}` |

Static overlay files in `globalstatus/api/`: `amfm.json`, `catalog.json`, `ccw-reciprocity.json`, `claims.json`, `conflicts.json`, `county-centroids.json`, `designations.json`, `feeds.json`, `gpsjam.json`, `guns-usa.json`, `guns-world.json`, `hunger.json`, `icao_aircraft_types.json`, `internet-centroids.json`, `marine-zone-centroids.json`, `militias.json`, `place-centroids.json`, `radio.json`, `streams.json`, `violence.json`, `websdr.json`, `zones.json`.

### Cron (`poll-runner.php`, CLI only)

```
php poll-runner.php grid [--slice=40]
php poll-runner.php aircraft
php poll-runner.php status
php poll-runner.php jamming [--force-jam]
php poll-runner.php space [--force-space] [--only=nws,hurricanes,wildfires,tsunami,rivers,coastal]
php poll-runner.php ioda [--force-ioda]
php poll-runner.php ripe [--force-ripe]
php poll-runner.php tfr [--force-tfr]
php poll-runner.php delays [--force-delays]
php poll-runner.php airquality [--force-aq]
```

Functions: `runner_print($data)`, `runner_jamming($forceJam)`, `runner_space($force, $only)`, `runner_ioda($force)`, `runner_ripe($force)`, `runner_tfr($force)`, `runner_delays($force)`, `runner_aq($force)`. On the PHP globe image, `gsa-start.sh` runs `poll-runner.php loop` next to php-fpm and nginx.

### Key PHP library groups (`poll-lib.php`, `router.php`)

- Scan: `begin_scan()`, `run_scan($state, $targets, $lock, $halt = true, $deadline = 0)`, `run_scheduled_scan($id, $country, $slice)`, `select_targets($id, $country)`, `ping_batch($slice)`, `https_batch($slice)`, `probe_mode()`
- Caches: `gsa_atomic_write($file, $body)`, `gsa_cache_put($file, $payload)`, `gsa_scan_cache_read()`
- Aircraft: `gsa_aircraft_refresh($opts)`, `gsa_aircraft_snapshot()`, `gsa_aircraft_path($hex, $fetcher)`, `aircraft_detail($hex, $query)`
- Jamming: `gsa_jamming_refresh($opts)`, `gsa_jamming_snapshot()`
- Space/weather: `gsa_space_refresh($name, $opts)`, `gsa_space_snapshot($name)`
- Internet: `gsa_ioda_refresh($opts)`, `gsa_ripe_refresh($opts)`
- Aviation: `gsa_tfr_refresh($opts)`, `gsa_fd_refresh($opts)`
- Air quality: `gsa_aq_refresh($opts)`, `gsa_aq_snapshot()`
- Outages: `outages_snapshot()`, `outages_region_snapshot($key)`
- Outbreaks: `disease_snapshot()`, `animal_snapshot()`

## 7. Drupal CMS (`cms/`, on CMS branches)

Custom modules on `feat/cms-dev-env`: `gs_admin_ux`, `gs_ads`, `gs_app_data`, `gs_auth`, `gs_billing`, `gs_brand_theme`, `gs_core`, `gs_crm`, `gs_demo`, `gs_digest`, `gs_feature_drops`, `gs_funnel`, `gs_marketing`, `gs_persona`, `gs_preview`, `gs_privacy`, `gs_quietearth`, `gs_rag`, `gs_support`, `gs_tools`, `gs_tours`, `gs_wiring`.

Selected routes:

| Module | Routes |
| --- | --- |
| `gs_core` | `/api/v1/{file}`, `/api/v1/{dir}/{file}`, `/admin/gs/ref/{type}/{id}`, `/legal/licences`, `/attributions` |
| `gs_auth` | `/gs-auth/session`, `/gs-auth/jwks.json`, `/account` |
| `gs_billing` | `/pricing`, `/subscribe/{slug}`, `/billing/stripe/webhook`, `/billing/portal/{nid}/{token}` (Stripe test mode only) |
| `gs_digest` | `/news`, `/wiki`, `/wiki/{slug}`, `/api/digest/news`, `/api/digest/wiki`, `/api/digest/cron` |
| `gs_support` | `/help`, `/help/{slug}`, `/support/new` |
| `gs_tools` | `/tools`, `/tools/{slug}`, `/robots.txt`, `/llms.txt` |
| `gs_marketing` | `/l/{slug}`, `/sitemap.xml` |
| `gs_feature_drops` | `/feature-drops`, `/api/feature-drops`, `/api/feature-drops/ingest` |
| `gs_brand_theme` | `/start`, `/_theme-preview` |
| `gs_preview` | `/admin/gs/preview`, `/gs/preview/v1/snapshot` |
| `gs_ads` | `/ads.txt`, `/privacy`, `/terms`, admin ads config |

CMS tests live in `cms/tests/` (admin-theme, ads, alpr, app-api, app-data, aviation, billing, census, crm, demo, feature-drops, funnel, licence, mail, marketing, persona, preview, quietearth, rag, support, tools, tours, wiring). Billing tests are for local/throwaway sites only.

CMS gitflow from `cms/docs/DEV-ENV.md`: feature branch → PR → `feat/globalstatus-dev` (auto-deploy to dev) → release candidate (Lee or a process he authorized) → `stage/cms` (frozen batch, manual) → PR → production (manual).

## 8. Environment variables and secrets (names only)

| Name | Where | Purpose |
| --- | --- | --- |
| `PORT`, `HOST`, `PUBLIC_HOME`, `SCAN_COOLDOWN_MS` | visualizer | Server bind and behavior |
| `FLY_APP_NAME` | Fly runtime | Set by Fly; switches host/home defaults |
| `OFFLINE`, `DATA_OFFLINE`, `DATA_DIR`, `DATA_CACHE`, `DATA_FORCE`, `DATASETS` | visualizer data pack | Offline mode and cache locations |
| `BT885_HPDB`, `BT885_HPDB_DIR`, `HPDB_CACHE`, `BT885_FTP`, `BT885_FTP_HOST`, `BT885_FTP_DIR`, `BT885_FTP_USER`, `BT885_FTP_PASS`, `BT885_FTP_MAX_AGE_MS` | radio HPDB | Uniden database source |
| `ADSB_LOL_API_KEY`, `ADS_B_FEEDER_URL`, `AISSTREAM_API_KEY` | feeds | Optional feed credentials |
| `GSA_PROBE_MODE` | PHP scan | Probe mode |
| `GLOBALSTATUS_FTP_*` or `~/.config/globalstatus/netrc` | `scripts/ftp_prod.py` | Legacy GoDaddy FTP (production environment secrets) |
| `FLY_API_TOKEN` (repo secret) | Deploy Fly | Fly deploy token |
| `FLY_DEV_API_TOKEN` (repo secret), `GS_DEV_ALLOW_SHARED_FLY_TOKEN` (variable) | Deploy CMS dev | Dev-scoped token |
| `DRUPAL_HASH_SALT`, `GS_DEV_UPSTREAM` | CMS dev | Dev sandbox config |
| `GS_DEV_AUTH_PASSWORD`, `GS_DEV_AUTH_USER` | CMS dev | Leftover from the basic-auth gate removed in c352d33ba. Dev now uses Drupal CMS logins; bots use `drush uli` (see [Drupal Multisite and SDC Standards](Drupal-Multisite-and-SDC-Standards)) |
| `GS_RESEND_DRY_RUN`, `GS_ADS_ENABLED` | CMS | Mail stays dry-run; ads stay off unless Lee approves |

Never print or commit values.

## 9. CI/CD and deployment targets

| Workflow | Trigger | Target / effect |
| --- | --- | --- |
| `pr-ci.yml` (**PR CI**) | `pull_request`; push to `rust/**`; dispatch | Web/PHP/Python, Rust, WASM checks |
| `copilot-review.yml` | PR events, reviews, dispatch | Requests Copilot review and gates on it |
| `deploy-fly.yml` (**Deploy Fly (globe files only)**) | **push to `feat/globalstatus-prod`**; dispatch (`site`, `dry_run`) | Syncs globe files via `scripts/fly_sync_globe.sh` to `gsapp-globalstatus`, `gsapp-noglobe`, `gsapp-quietearth`, `gsapp-history`, `gsapp-bible`, `gsapp-war`, `gsapp-bigfoot`, `gsapp-sims`, `gsapp-sdrmesh`. Never runs `fly deploy`, never touches landing pages, never deletes |
| `deploy-production-ftp.yml` | dispatch only (`dry_run` default true, `with_data`) | Legacy GoDaddy FTP for globalstatus.app |
| `deploy-sites-ftp.yml`, `deploy-noglobe-ftp.yml` | dispatch only | Legacy FTP for sister sites / noglobe |
| `deploy-cms-dev.yml` (on `feat/cms-dev-env`) | push to `feat/globalstatus-dev`; PRs into `feat/globalstatus-dev` or `feat/multidomain-themes` | `globalstatus-cms-dev` only |
| `gsa-morning-cycle.yml` | cron weekdays, PR paths, dispatch | Agile cycle; no deploy, no merge |
| `refresh-static-data.yml` | cron, dispatch | Overlay refresh; currently fails on GH013 push rejection |
| `refresh-surveillance-data.yml` | weekly cron, dispatch | Surveillance data refresh |
| `asset-drop.yml`, `release.yml`, `rust.yml` | only on older Rust/map-asset branches | Historical |

Deploy scripts: `scripts/fly_sync_globe.sh <app> <local-dir> [globalstatus|site|noglobe]` (`DRY_RUN=1` lists only), `scripts/deploy-staging-fly.sh` (older Node staging `downtime-globe`), `scripts/ftp_prod.py pull|push [--dry-run]` (legacy; never by hand for production).

## 10. Architecture and data flow

```mermaid
flowchart LR
  subgraph Local["Local machine"]
    CLI["downtime.py<br/>numbered menu CLI"]
    VIS["visualizer/server.mjs<br/>Node :4173"]
    PHPD["php -S dev-router.php<br/>globe + /api"]
  end

  CAT["Catalog *.txt<br/>places, governments, institutions..."] --> CLI
  CAT --> VIS
  CLI --> LOC["locations.json cache<br/>ipwho.is"]
  VIS --> PACK["visualizer/data pack<br/>+ ~/.cache/downtime"]
  VIS --> FEEDS["Public feeds<br/>EOX tiles, HPDB, WebSDR, GPSJam"]

  GS["globalstatus/<br/>Cesium globe + layer JS"] --> RTR["router.php<br/>/api/*"]
  PHPD --> RTR
  RTR --> LIB["poll-lib.php caches<br/>globalstatus/data/"]
  CRON["poll-runner.php<br/>cron / loop"] --> LIB
  EXT["Public data sources<br/>adsb.lol, GDELT, NWS, FAA, IODA, RIPE..."] --> CRON
  EXT --> LIB
  REFRESH["refresh_static_data.mjs<br/>scheduled refresh"] --> APIJSON["globalstatus/api/*.json"]
  APIJSON --> RTR

  GS --> BUILD["sites/build.py"]
  BUILD --> SITES["sites/&lt;folder&gt;<br/>7 sister domains"]

  subgraph Git["lquessenberry/downtime-checker"]
    FB["feat/&lt;area&gt;-&lt;slug&gt;<br/>one feature"]
    DEV["feat/globalstatus-dev<br/>DEV"]
    RC["release candidate<br/>frozen batch"]
    STG["stage/globalstatus / stage/cms<br/>STAGE"]
    PROD["feat/globalstatus-prod<br/>LIVE source"]
  end

  FB -- "PR, CI green" --> DEV
  DEV -. "Deploy CMS dev" .-> CMSDEV["Fly globalstatus-cms-dev"]
  DEV -- "Lee or authorized process adds to RC" --> RC["release candidate<br/>frozen batch"]
  RC -- "full tests once, staging deploy once" --> STG
  STG -- "Lee deploy procedure" --> STAGEAPP["Fly globalstatus-stage<br/>globalstatus-cms-stage"]
  RC -- "frozen batch PR, Lee merges" --> PROD
  PROD -- "Deploy Fly on push" --> LIVE["Fly gsapp-* (9 domains)"]
  NIGHT["Nightly / scheduled checks"] -. "status only, never promotes" .-> DEV
```

## 11. Tests

- Python: 47 `test_*.py` files under `scripts/` (PR CI runs `scripts/*/tests/test_*.py` and `scripts/*/test_*.py`).
- JavaScript: about 42 test files (`scripts/**/test*.js`, flat-earth, sims, mesh).
- PHP: about 7 test files under `scripts/`, plus `deploy/frankenphp/**/tests/`.
- CMS: `cms/tests/*` suites on CMS branches.
- `verify_all_layers.py` for layer packs and endpoint health.
