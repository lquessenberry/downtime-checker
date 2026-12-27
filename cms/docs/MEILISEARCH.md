# Global Status Meilisearch (`gs_search`)

## Overview
- **Search server:** private Fly.io app `gs-search` in org `global-status`, region `iad` (`dfw` is no longer offered by Fly for new volumes).
  - Image: `getmeili/meilisearch:v1.60.2`
  - Volume: `gs_search_data` (3 GB encrypted, mounted at `/meili_data`)
  - Network: private Fly 6PN only (`http://gs-search.internal:7700`), **zero public IPs**.
  - Secret: `MEILI_MASTER_KEY` stored as a Fly secret on `gs-search` (and never committed or printed).
- **Drupal module:** `cms/web/modules/custom/gs_search`
  - Persisted on `globalstatus-cms-stage` via `/data/multisite/modules/gs_search` (no CMS image rebuild required).
  - Pure PHP client (`MeiliClient`) with zero extra Composer dependencies.

## Fielded Drupal Entities
- **Reused existing bundles:** `gs_pin`, `gs_layer`, `gs_simulator`, `gs_sim_place`, `gs_sim_ring`, `gs_sim_stage`, `gs_sim_step`, `gs_blast_zone`, `gs_nuke_preset`, `gs_data_source`, `gs_provider`, `gs_wiki_page` (including PyrateRadio), `gs_wiki_reference`, `gs_news_digest`, `gs_digest_entry`, `gs_landing_page`, `gs_kb_article`, `gs_tool_page`, `gs_demo`, `gs_alert_category`, `gs_stream`, `gs_resource`, `gs_basemap`, `gs_content_item`, `gs_persona`, `gs_plan`, `gs_ticker_item`, `gs_grid_target`, `gs_playlist`.
- **New fielded bundles added by `gs_search`:**
  - `gs_bible_scene` — Bible scene picture cards (title, caption, Scripture/historical reference, image path, domain, layer, pin keys, source, direct map link, access tier, sensitivity).
  - `gs_site_page` — Landing pages (`brand-home.html`), methodology pages (`methodology/index.html`), and `/start` copy across all 9 domains.

## Meilisearch Indexes
- `gs_content` — primary cross-domain index covering all indexable Drupal entities.
- `gs_site_pages` — focused index of landing, methodology, and `/start` pages across all 9 domains.

Every document includes `id`, `drupal_nid`, `type`, `domains`, `primary_domain`, `layer`, `source`, `map_link`, `drupal_url`, optional `lat`/`lon`/`_geo`, `access_tier`, `is_public`, `published`, and `sensitivity`.

## Privacy & Content Enforcement
- **Query-time enforcement** (`SearchAccessFilter`): anonymous queries always enforce `published = true AND is_public = true AND access_tier IN ["public"]`. Private, subscriber-only, held, and unpublished items are never returned through public search.
- **Excluded entity types:** CRM, billing, contacts, invoices, payments, subscriptions, organizations, touchpoints, jobs, endpoints, feature flags, ideas, users, credentials, and personal messages are never indexed.
- **PyrateRadio preserved:** PyrateRadio wiki pages remain indexed.
- **Nuclear / memorial policy:** calculator formulas and raw blast parameters are never indexed; `NUKEMAP` is stripped from titles/summaries/SEO/meta; Hiroshima/Nagasaki/nuclear items carry `sensitivity: "memorial"`.
- **Crime / surveillance / ALPR:** flagged `sensitivity: "county_only"`; raw individual records and addresses are never imported.

## Automatic Sync & Commands
- Drupal hooks (`hook_entity_insert`, `hook_entity_update`, `hook_entity_delete`) queue node changes in `gs_search_queue`.
- `hook_cron` drains up to 200 queued operations per run into Meilisearch.
- Drush commands:
  - `drush gs-search:setup`
  - `drush gs-search:load-layer-domains --file=/path/to/layer_domains.json`
  - `drush gs-search:import --kind=bible_scene|site_page|pin --file=/path/to/file.json --batch=100`
  - `drush gs-search:reindex --bundle=all --batch=200`
  - `drush gs-search:sync-queue --limit=200`
  - `drush gs-search:verify`

## How to Search
- **JSON API:** `GET /api/gs-search?q=<query>&domain=<domain>&type=<bundle>&layer=<layer>&lat=<lat>&lon=<lon>&radius_km=<km>&sort=distance&limit=20`
- **Shared contract (`gs-search-v1`):** Astro wiki search and the Cesium globe both call this Drupal endpoint. Responses include `go_url` so a hit opens the same `/go/wiki` or `/go/map` state as a wiki map link. Domain filtering is marketing segmentation, not a brand block. Anonymous queries never return unpublished, non-public, or non-public-tier documents.
- **Viewport search (`_geoBoundingBox`):** pass either `&bbox=west,south,east,north` or `&north=<lat>&south=<lat>&east=<lon>&west=<lon>`. Antimeridian (date line) crossings (`west > east`) automatically split into a grouped `OR` across `[west, 180]` and `[-180, east]` while keeping access/published filters ANDed across both halves. Existing `_geo`, `lat`/`lon`, and `_geoRadius` queries remain intact, and no Meilisearch keys are exposed to the browser.
- **Site pages index:** add `&index=site_pages&page_kind=landing|methodology|start`
- **Admin status dashboard:** `/admin/config/search/gs-search` (requires `view gs_search status` permission)
- **Stats API:** `GET /api/gs-search/stats` (requires `view gs_search status` permission)
