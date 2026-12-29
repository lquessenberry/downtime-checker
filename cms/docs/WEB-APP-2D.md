# Drupal-Owned 2D `/app/` Website Views (`gs_web_app`)

All 9 Global Status domains serve their interactive 2D Website View (`/app/`) directly through Drupal 11 via the `gs_web_app` module — with **zero standalone static HTML pages** and **zero Cesium** on 2D `/app/`.

## Architecture

- **Drupal routing & brand themes:** `WebAppController::app()` serves `GET /app` and `GET /app/config.json`, resolving the active domain via `gs_brand_theme.catalog` (supporting `?brand_preview=<domain>` on staging) and inheriting each domain's `gs_brand_*` child theme header, footer, auth context, and CSS brand tokens.
- **Zero straggler static HTML:** Each domain renders `templates/gs-web-app.html.twig` with its semantic mount partial (`templates/mounts/mount-<site_key>.html.twig`). Interactive JS, CSS, Leaflet 1.9.4 (single shared copy), Presentation Mode, Bible catalog datasets, SDR Mesh engine scripts/panels, and Global Sims engine scripts/panels attach through `gs_web_app.libraries.yml`.
- **Brand token bridge:** `css/gs-brand-bridge.css` aligns 2D app surfaces, Georgia serif display headings, `system-ui` body text, frosted glass cards, and per-domain CTA/accent/card tokens to `gs_brand_base` / `gs_brand_*` CSS custom properties.

## `gs_app_data` Sync & Hashed Export Resolution

1. `AppDataExport::alter()` exports `site-catalogs` alongside `layer-status`, `ticker`, `sims`, `nuke`, `alerts`, and `historical-borders`, writing content-hashed filenames (`<key>.<16-hex>.json`) indexed by `/api/v1/app-config.json`.
2. `gs_app_data.schema.yml` defines the full `gs_app_data.site_catalogs` Drupal 11 config schema. Both `AppDataExport::siteCatalogs()` and `WebAppController::loadSiteCatalog()` merge optional `gs_app_data.site_catalogs` config overrides over `gs_app_data/seed/site_catalogs.json`.
3. `js/gs-app-data-bridge.js` fetches `/api/v1/app-config.json` **first**, resolves the exact hashed paths from `appConfig.files[key].path`, and fetches those immutable exports.
4. **Consistent fallback behavior across all 9 domains:** If `app-config.json` or any hashed export fails (404, 500, network error, or invalid JSON), the bridge logs a non-fatal warning, records `state.errors`, sets `state.source` (`'gs_app_data'`, `'partial_fallback'`, or `'drupal_seed'`), and falls back deterministically to the Drupal-injected `drupalSettings.gsWebApp.catalog` seed without interrupting startup.

## CMS-Driven Fields Per Brand

Every brand under `gs_app_data.site_catalogs.sites.<site_key>` drives the following rendered 2D `/app/` fields:

| Brand (`site_key`) | Primary CMS Fields Rendered |
| --- | --- |
| `globalstatus` | `label`, `focus` (hero subtitle), `announcement`, `ticker_enabled` + live `ticker` strip, `categories` (which groups show, in order), `featured_cards` (quick launches and first cards), `datasets` (`globalstatus-catalog`, default `assets/globalstatus/catalog.json`), `hidden_layers`, `layer_overrides`, live `layer-status` badges, `presentation_mode`, `basemaps`, `grid_default_on`, `globe_sidebar_collapsed_on_card_launch` |
| `noglobe` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides`, `globe_sidebar_collapsed_on_card_launch` |
| `quietearth` | `label`, `focus`, `announcement`, `ticker_enabled` + live `ticker`, live `layer-status` badges, `hidden_layers`, `layer_overrides`, `presentation_mode`, `basemaps` |
| `sdr_mesh` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides`, live `layer-status` badges |
| `globalsims` | `label`, `focus`, `announcement`, `sims` & `nuke` exports, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalhistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalbiblehistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalwarhistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalbigfootsightings` | `label`, `focus` (`#intro-text`), `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |

## Caddy Routing & Historical Photography Proxy

- `/app` and `/app/` route through Drupal (`php_server`).
- `/app/globe` and `/app/globe/` route through `globe-shell.php` alongside `/globe`. Launching `/app/globe/` from any pre-selected layer card appends `?sidebar=collapsed`.
- Heavy historical photography (`/globalhistory-web/img/*`, `/globalwarhistory-web/img/*`, `/bible-pictures/*`, ~397 MB) stays proxied to `GS_APP_UPSTREAM` in `cms/docker/Caddyfile` so the CMS Docker image and 1 GB Fly volume stay lean.

## Enabling & Regression Tests

```sh
drush en gs_web_app -y
drush gs:export
drush cr
```

Run the automated 9-domain regression suite (startup, hashed `app-config.json` sync, failed-export fallback, CMS field overrides, image proxy routes, search, simulator controls, SDR Mesh panels, Bible catalog, and collapsed-sidebar globe launches):

```sh
node cms/web/modules/custom/gs_web_app/tests/verify-all-domains.mjs
```
