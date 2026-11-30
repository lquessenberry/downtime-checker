# How the globe displays information today, and what the CMS serves for it

Read-only study of `globalstatus/` at `origin/feat/globalstatus-prod` (b616a8e; identical to the
tree in this branch). Citations are `file:line` in `globalstatus/`. Nothing here changes the app;
the proposed app-side switch is `cms/app-adapter/` (a patch, not applied).

**Short version.** The app has no catalog API. Everything it shows is hardcoded in about a dozen
places: `<details>`/`<button>` markup in `index.html`, `*_KEYS` arrays, colour tables and timers in
`cesium.js`, a `LAYERS` array in each module, a 204 KB `extra-layers-registry.js`, nine
`layers-data/pack-N.json` pin files and `sims/*.json`. Live *data* comes from the app's own PHP
endpoints (`router.php:31-105`) and third-party feeds, and stays that way: the CMS serves the
*catalog* (what exists, what it is called, where it sits, how it looks and how often it refreshes),
never live data.

## 1. Sidebar (layer picker)

| What | Where | Shape |
|---|---|---|
| Groups, in order | `index.html:1112-1263` `<details class="layer-group" data-layer-group="ID">` | id + `<summary><span>LABEL` |
| Built-in toggles | same blocks, `<button data-layer-toggle="KEY">` (`data-sim-toggle` for disease/chembio, `index.html:1116-1117`) | key, label text, `title=` tooltip, `<span class="swatch CLASS">` |
| Phone rail copy | `index.html:1585-1602` | same keys |
| Extra layers (471) | `extra-layers-registry.js` `window.GSX_REGISTRY = {version, newGroups[4], layers[471]}` | `{key,name,group,sub,kind,color?,desc,credit,url?,refresh?,…kind fields}` |
| Extra-layer sidebar | `extra-layers.js:62-99` | sub-groups sorted by name (`:74`), layers by name inside (`:76`); button dot = `color` or imagery class (`:52-60`) |
| Module rows | `community-layers.js:21` (8), `live-cams.js:13` (8), `sdr-popup.js` LAYERS (13) | `{key,name,…}`, rendered into the empty `sdr`, `community`, `livecams` groups |

Group order on screen: simulators, sdr, community, transportation, livecams, space, weather,
natural-disasters, floods-water, power-comms, emergency, conflict-military, health, firearms,
**the four `gsx-new` groups** (`index.html:1236-1245`: history-archaeology, environment-energy,
earth-oceans, government-infrastructure), militias, paranormal.

Keys and collisions: the app's toggle key is the global id passed to `setLayer(key)`
(`cesium.js:2155`). `adsb`, `ais`, `mesh`, `aprs`, `acars`, `uat`, `hd`, `sonde` exist in **both**
`community-layers.js` and `sdr-popup.js` (and ships/aircraft are the built-in equivalents), each
module keeping its own namespace. The CMS needs globally unique machine names, so these are
`community-adsb`, `sdr-adsb`, … with the module's key in **`legacy_key`**. Simulator mode toggles
are `simulator-disease` / `simulator-chembio` (legacy `disease` / `chembio`).

## 2. Dispatch, state and refresh

- `state.layers` (`cesium.js:66`) holds on/off per key. `setLayer` (`cesium.js:2155-2311`) routes by
  the `*_KEYS` arrays (`cesium.js:154-165`: SPACE, INFRA, FIREARMS, CCW, MILITIAS, INTERNET, TFR,
  DELAYS, AIRQUALITY, POWERLINES, PARANORMAL) to `window.Gsa*` modules; everything else is drawn in
  `cesium.js`. CMS field: **`module`** (`field_app_module`).
- Boot: `boot()` `cesium.js:253` fetches `/api/catalog` (the scan catalog, not layers) then starts
  timers: aircraft 45 s (`:278`), jamming 60 s (`:281`), outages + UK/CA/AU 600 s (`:285`).
  `startGlobe` timers `cesium.js:520-536`: ships 45 s, mesh 60 s, disease 180 s, animal 600 s,
  quakes 60 s. Module timers: `spaceweather.js:23-80` (`poll:` per key: iss 5 s, volcanoes 10 min,
  disasters 60 min, radar 10 min, nwsalerts 2 min, aurora/hurricanes/rivers/coastal 5 min, tsunami
  2 min, wildfires 15 min), `community-layers.js:20` 20 s, `live-cams.js:25` 45 s, REFRESH_MS in
  internet/tfr/delays (5 min) and airquality (10 min), `quakes.js` POLL_MS 60 s, `sats.js` tick
  1.5 s (`cesium.js:4755`). Timers skip when `document.hidden`. CMS field: **`refresh`** seconds.
- Fallbacks today: a failed poll shows `statusLive(error)` and keeps the last points; a failed
  pack fetch is dropped from the cache so the next toggle retries (`custom-packs-loader.js:12-21`);
  boot failure prints "THE GLOBE DID NOT OPEN" (`cesium.js:299`). The service worker (`sw.js`) only
  caches the splash.

## 3. Camera, overview and "near you"

- `layerOverview` (`cesium.js:2128`) flies to `VIEW_US` for `US_LAYERS` (`cesium.js:2109`), UK/CA/AU
  views for regional outages, `VIEW_NUKE`/`VIEW_NUKE_PHONE` for effects, else `VIEW_WORLD`
  (`cesium.js:2102-2108`, `[w,s,e,n]` degrees). CMS: **`overview`** `[w,s,e,n]`.
- Welcome picker `welcome.js:63` `PRESETS` `{id, group, title, sub, view, phoneView, icon: I.*}`;
  the picker id differs from the group id for 8 groups (disasters, floods, power, conflict, history,
  environment, earth, government). CMS: group **`picker_id`**, **`subtitle`**, **`view`**,
  **`view_phone`**, **`icon_key`** (names an inline SVG in `welcome.js:32` `I`).
- Phone layout below 800 px (`cesium.js:306`), mobile picker order `syncMobilePick` (`cesium.js:2354`).
- `nearby.js:22` `CANDIDATES` lists the layers "near you" may search. CMS: **`nearby`**.

## 4. Look: icons, colours, z-order

- Sidebar dot: `.swatch.<class>` background in `cesium.css` (`:878-898`, `:1775-1785`, `:1823-1838`,
  `:2214-2230`), several are gradients. CMS: **`swatch`** = that exact CSS background; **`color`** =
  the marker colour (`LIVE_STYLE` `cesium.js:3362`, `COLORS` `:167`), which can differ.
- Legends: hunger (`HUNGER_COLORS` `cesium.js:2741`), conflicts (`CONFLICT_COLOR` `:2907`), plants,
  airports and hospitals (`infra.js:120-196`), registry `palette` (shapes), nuclear categories
  (`sims/nuclear.json`). CMS: **`legend`** `[{value,label,color}]`.
- Markers: billboards `PIN_SIZE` 48 / `MARKER_SIZE` 18 (`cesium.js:2598-2600`); extra-layer pins are
  `PointPrimitive` pixelSize 8, outline `#0b1218` (`extra-layers.js:198-225`), live cams pixelSize 9
  (`live-cams.js:231-251`). Z-order is not a number anywhere: markers set
  `disableDepthTestDistance: Infinity` so they draw over terrain (`cesium.js:1695, 2609, 4206, 4226,
  4835`; `extra-layers.js:217`; `community-layers.js:175,185`) and are hidden behind the horizon by
  hand (`extra-layers.js:235`); imagery stacks in toggle order with opacity 0.75
  (`extra-layers.js:102-139`); the Cesium credit is masked behind the globe
  (`placeCreditBehindGlobe` `cesium.js:2403`). The CMS therefore carries **weight** (order) and
  colours, not a z-index.

## 5. Popups (cards)

All cards go through the shared `#selected` card (`fillSelected` `cesium.js:1849`) and are text:
every value passes `esc()`, no links. Extra layers: region, era, summary, details, facts, credit
(`extra-layers.js:285-298`). Packs feed rows `[lat, lon, name, region, era, summary, details]`
(`custom-packs-loader.js`). Scan results: status, name, address, ip, location, ms, method
(`cesium.js:1858`). Source line: `sourceFor(layer)` (`cesium.js:1915`). Credits in the HUD:
`index.html:1481-1485` (jam, air, ship, sw, infra), `:1542-1563`, legend/footer `:1603-1607`;
space-weather credits are HTML strings in `spaceweather.js:23-80`. CMS: plain-text **`credit`** +
**`credit_url`**; pins keep **`summary`** and **`details`** apart (they were merged before).

## 6. Simulators

`hazard-sim.js:24` loads `sims/catalog.json` (`modes.{disease,chembio}` = title, rail, lede, groups;
`disclaimer`; 48 items → `sims/items/*.json`). `nuke-picker.js:8` loads `sims/nuke-weapons.json`
(33 weapons). `sims/nuclear.json`: categories with colours, 4 sites with sections, 9 states, 5 NATO
hosts (pins shown with the effects layer). No plan locks exist in the app today.

## 7. Gap analysis

### Consumed by the app, missing from the CMS before this branch (all added)

| App needs | Added as | Filled from |
|---|---|---|
| Sidebar order of layers | `field_weight` (layer, simulator, pin) | index.html order, registry order, LAYERS order, catalog order |
| Group order incl. gsx-new groups | term weight (fixed: the 4 gsx groups sat after paranormal) | index.html `<details>` order |
| Loader module | `field_app_module` | `cesium.js:154-165` |
| Module's own key (collisions) | `field_legacy_key` | community / sdr / livecams LAYERS, sim toggles |
| Sidebar dot | `field_swatch` | `cesium.css` |
| Legend | `field_legend` (JSON list, validated) | tables in §4 |
| Fly-to view | `field_overview_bbox` (validated `w,s,e,n`) | `cesium.js:2102-2114` |
| Near-you eligibility | `field_nearby` | `nearby.js:22` |
| Credit link | `field_credit_url` | spaceweather / index.html credit HTML |
| Group picker subtitle, views, picker id | term `description`, `field_view_bbox`, `field_view_bbox_phone`, `field_picker_id` | `welcome.js:63` |
| Pin details, category, sections, order | `field_details`, `field_category`, `field_sections`, `field_weight` | packs, `nuclear.json` |
| WMTS/WMS/points/arcgis config | `field_render_config` was empty → now filled | registry (all 471 now round-trip exactly) |
| Live endpoint per layer | `field_api_path` was not mapped → now mapped | `router.php`, module URLs |
| NUKE SIMULATOR toggle, disease/chembio toggles | 3 layers (`effects`, `simulator-disease`, `simulator-chembio`) | index.html (seed regex skipped the SVG label) |
| Nuclear states and NATO pins | 14 pins | `nuclear.json` |
| Simulator mode text, disclaimer | `gs_core.settings` `simulator_modes`, `simulator_disclaimer` | `sims/catalog.json` |
| Simulator colour, review date, weapon facts | `field_color`, `field_last_reviewed`, `field_parameters` (existing fields, now filled) | item files, `nuke-weapons.json` |

Every new field has an `editor-help.yml` entry, sits in a form section of the gs_admin theme and is
in the seed migrations. `gs_core_update_11002` adds them to an existing site.

### In the CMS, not used by the app today

Data-source operations (`endpoint`, `auth`, `cadence_seconds`, health, budgets, `secret_ref`),
provider legal status and terms, licenses, regions, topics, related layers, opt-in and sensitivity,
plan tiers / `min_tier` / trial runs / preview video, analytics. The export carries the public ones
as data (`locked` is always `false` while `gating.enforced` is `false`); operator fields are
stripped (see `APP-API.md`). 48 `sim-<id>` layers mirror simulator items but are not picker toggles
(`in_picker: false`); retiring them is a content decision for Lee.

### Mismatches and how the export resolves them

| Mismatch | App | CMS | Export |
|---|---|---|---|
| Key collisions (adsb, ais, mesh, …) | per-module keys | unique machine names | `key` = `community-adsb`, `legacy_key` = `adsb`; the adapter looks up by `(group, legacy_key)` |
| Location | `[lat, lon]` rows (packs), `lat`/`lon` props | geofield WKT `POINT(lon lat)` | packs keep `[lat, lon, …]` exactly; GeoJSON uses RFC 7946 `[lon, lat]` |
| Timestamps | ms epoch in JS, ISO in poller manifest | Drupal ints / `Y-m-d\TH:i:s` | ISO-8601 UTC (`Z`) strings; durations in seconds (`refresh`, `cadence_seconds`) |
| Colours | CSS classes, hex, gradients | strings | `swatch` = CSS background, `color` = hex |
| Credits | HTML strings | plain text + link | plain text (app escapes everything) + `credit_url` |
| Registry `palette` with keys "0".."4" | object | JSON text | stays an object (fixed a PHP list-coercion bug) |
| Registry `version` | hand-set date | date of the newest registry layer change | not read by the app (`extra-layers.js` never uses it) |
| Nuclear states/NATO | `status`, `first_test`, `as_of` fields | folded into `details` text | same display text; structured fields would need 3 more pin fields if wanted |
