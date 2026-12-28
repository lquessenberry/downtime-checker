# Drupal-Owned 2D `/app/` Website Views (`gs_web_app`)

This module brings all 9 Global Status brand domains' 2D `/app/` Website Views into Lee's Drupal 11 multisite CMS on `feat/multidomain-themes`, eliminating standalone static HTML pages while keeping `/app/globe/` for the 3D Cesium globe.

## Architecture

- **Route ownership:** `gs_web_app.app` owns `GET /app` (and `/app/`), and `gs_web_app.config` serves `GET /app/config.json`.
- **Theme inheritance:** `DomainThemeNegotiator` (`gs_brand_theme`, priority 50) automatically applies each domain's `gs_brand_*` child theme to `/app`. `gs_brand_base.theme` treats `gs_web_app.app` as a flush route so the 2D app fills the viewport inside Drupal's `.nav` header and `.brand-foot` footer.
- **Zero straggler static HTML:** Each domain renders `templates/gs-web-app.html.twig` with its semantic mount partial (`templates/mounts/mount-<site_key>.html.twig`). Interactive JS, CSS, Leaflet 1.9.4 (single shared copy, zero Cesium), and Presentation Mode attach through `gs_web_app.libraries.yml`.
- **Brand token bridge:** `css/gs-brand-bridge.css` aligns 2D app surfaces, Georgia serif display headings, `system-ui` body text, frosted glass cards, and per-domain CTA/accent/card tokens to `gs_brand_base` / `gs_brand_*` CSS custom properties.
- **`gs_app_data` sync:**
  - Canonical 9-domain catalog seed lives in `gs_app_data/seed/site_catalogs.json`.
  - `AppDataExport::alter()` exports `/api/v1/site-catalogs.json` (merging optional `gs_app_data.site_catalogs` Drupal config overrides over the seed).
  - `WebAppController::app()` injects `drupalSettings.gsWebApp` (domain, siteKey, brandTheme, assetBase, imageBase, endpoints, and catalog).
  - `js/gs-app-data-bridge.js` syncs live `/api/v1/site-catalogs.json`, `/api/v1/layer-status.json`, and `/api/v1/ticker.json` with graceful fallback to the Drupal-injected seed, rewrites legacy static asset paths to the module's `assetBase`, and appends `?sidebar=collapsed` when launching `/app/globe/` from a layer card.
- **Caddy routing (`cms/docker/Caddyfile`):**
  - `/app` and `/app/` route through Drupal (`php_server`).
  - `/app/globe` and `/app/globe/` route through `globe-shell.php` alongside `/globe`.
  - Heavy historical photography (`/globalhistory-web/img/*`, `/globalwarhistory-web/img/*`, `/bible-pictures/*`, ~397 MB) proxies to `GS_APP_UPSTREAM` so the CMS Docker image stays lean (~27 MB of 2D code/data/small card assets total).

## Enabling

```sh
drush en gs_web_app -y
drush gs:export
drush cr
```

Or run `drush scr scripts/enable-brand-themes.php`, which now idempotently enables `gs_web_app` whenever `gs_app_data` is installed.
