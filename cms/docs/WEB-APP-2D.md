# Drupal-Owned 2D `/app/` Website Views (`gs_web_app`)

All 9 Global Status domains serve their interactive 2D Website View (`/app/`) directly through Drupal 11 via the `gs_web_app` module — with **zero standalone static HTML pages** and **zero Cesium** on 2D `/app/`.

## Architecture

- **Drupal routing & brand themes:** `WebAppController::app()` serves `GET /app` and `GET /app/config.json`, resolving the active domain via `gs_brand_theme.catalog` (supporting `?brand_preview=<domain>` on staging) and inheriting each domain's `gs_brand_*` child theme header, footer, auth context, and CSS brand tokens.
- **Zero straggler static HTML:** Each domain renders `templates/gs-web-app.html.twig` with its semantic mount partial (`templates/mounts/mount-<site_key>.html.twig`). Interactive JS, CSS, Leaflet 1.9.4 (single shared copy), Presentation Mode, Bible catalog datasets, SDR Mesh engine scripts/panels, and Global Sims engine scripts/panels attach through `gs_web_app.libraries.yml`.
- **Brand token bridge:** `css/gs-brand-bridge.css` aligns 2D app surfaces, Georgia serif display headings, `system-ui` body text, frosted glass cards, and per-domain CTA/accent/card tokens to `gs_brand_base` / `gs_brand_*` CSS custom properties.

## `gs_app_data` Sync & Hashed Export Resolution

1. `gs_app_data` keeps exporting `layer-status`, `ticker`, `sims`, `nuke`, `alerts`, and `historical-borders` unchanged, as content-hashed files (`<key>.<16-hex>.json`) indexed by `/api/v1/app-config.json`. `gs_web_app` adds nothing to that export, because every export file needs a schema in `gs_core`.
2. Per-site settings live in `gs_web_app`: `config/schema/gs_web_app.site_catalogs.schema.yml` defines the `gs_web_app.site_catalogs` config schema. `SiteCatalogs::build()` and `WebAppController::loadSiteCatalog()` merge optional `gs_web_app.site_catalogs` overrides over `gs_web_app/seed/site_catalogs.json`, and `/app/site-catalogs.json` serves the result. If the shared export ever lists `site-catalogs`, the bridge uses that instead.
3. `js/gs-app-data-bridge.js` fetches `/api/v1/app-config.json` **first**, resolves the exact hashed paths from `appConfig.files[key].path`, and fetches those immutable exports.
4. **Consistent fallback behavior across all 9 domains:** If `app-config.json` or any hashed export fails (404, 500, network error, or invalid JSON), the bridge logs a non-fatal warning, records `state.errors`, sets `state.source` (`'gs_app_data'`, `'partial_fallback'`, or `'drupal_seed'`), and falls back deterministically to the Drupal-injected `drupalSettings.gsWebApp.catalog` seed without interrupting startup.

## CMS-Driven Fields Per Brand

Every brand under `gs_web_app.site_catalogs.sites.<site_key>` drives the following rendered 2D `/app/` fields:

| Brand (`site_key`) | Primary CMS Fields Rendered |
| --- | --- |
| `globalstatus` | Drupal content and config (see below); `gs_web_app.site_catalogs` overrides such as `hidden_layers` and `layer_overrides` still apply |
| `noglobe` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides`, `globe_sidebar_collapsed_on_card_launch` |
| `quietearth` | `label`, `focus`, `announcement`, `ticker_enabled` + live `ticker`, live `layer-status` badges, `hidden_layers`, `layer_overrides`, `presentation_mode`, `basemaps` |
| `sdr_mesh` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides`, live `layer-status` badges |
| `globalsims` | `label`, `focus`, `announcement`, `sims` & `nuke` exports, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalhistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalbiblehistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalwarhistory` | `label`, `focus`, `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |
| `globalbigfootsightings` | `label`, `focus` (`#intro-text`), `announcement`, `presentation_mode`, `basemaps`, `hidden_layers`, `layer_overrides` |

## Globe Link & Historical Photography

- `/app` and `/app/` route through Drupal (`php_server`).
- `/app/globe` and `/app/globe/` are a `gs_web_app` route that redirects to the front door's `/globe`, keeping the query string. Launching `/app/globe/` from any pre-selected layer card appends `?sidebar=collapsed`.
- Heavy historical photography (`/globalhistory-web/img/*`, `/globalwarhistory-web/img/*`, `/bible-pictures/*`, ~397 MB) is passed through by `UpstreamController` from the owning brand's app host in `BrandCatalog`, then `GS_APP_UPSTREAM`. It is off when `GS_APP_UPSTREAM` is unset. `cms/docker/Caddyfile` is unchanged.
- `FlushPageHooks` marks `/app` as a flush page after the theme's preprocess, without editing `gs_brand_base`.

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

## globalstatus: content managed in Drupal

The globalstatus.app Website View is Drupal content. `drush updatedb` (or installing `gs_web_app`) creates the content model and imports `seed/globalstatus/` once. Later runs never overwrite or restore edited or deleted items.

- **Categories**: taxonomy `gs_wv_category` (`/admin/structure/taxonomy/manage/gs_wv_category/overview`). Drag to reorder, unpublish to hide.
- **Layer cards**: node type `gs_wv_layer` (`/admin/content?type=gs_wv_layer`). Title, text, category, picture, badge, color, order, featured flag and map data settings.
- **Pictures**: `gs_image` media, chosen with the media library.
- **Settings and interface text**: config `gs_web_app.globalstatus` at `/admin/config/content/website-view`.
- **Globe layers**: cards are linked to the `gs_layer` node with the same key and hide when that layer is unpublished or not active. `gs_layer` itself is unchanged.

`/app/catalog.json` serves the result immediately after an edit, and the `globalstatus` entry of `/app/site-catalogs.json` is derived from it. Module JS only draws the map and UI from that data; its built-in values are fallbacks.

Sites with `gs_apps_control_plane` off are only filled when `gs_app_domain` is globalstatus.app.

Test against a disposable site: `drush php:script web/modules/custom/gs_web_app/tests/verify-cms-content.php`.
