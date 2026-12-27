# Global Status CMS (Drupal 11)

> **Current state (Dec 26, 2026):** the CMS is live on Fly as `globalstatus-cms-stage` (https://globalstatus-cms-stage.fly.dev). It is one Drupal 11 **multisite**: `sites/default` serves globalstatus.app and the staging host, and each of the other eight brand domains has its own site directory and SQLite database, with its own brand theme (9 themes). The live `gsapp-*` apps proxy CMS paths (`/help`, `/wiki`, `/support`, `/user`, `/pricing`, `/go/`, `/sitemap.xml`, ...) to this CMS, so CMS content is visible on the live domains. Daily `/news` digests and the app-reference wiki run here ([../docs/NEWS-WIKI-DIGEST.md](../docs/NEWS-WIKI-DIGEST.md)); Meilisearch search is in [docs/MEILISEARCH.md](docs/MEILISEARCH.md); visitor help is in [../docs/support-wiki/](../docs/support-wiki/README.md). Project-wide status: [../docs/CURRENT-STATUS.md](../docs/CURRENT-STATUS.md). Statements below that call Fly or multisite "proposed" date from the original design.

The back office for globalstatus.app: one place to edit **data sources, layers, layer groups,
simulators, pins and providers** individually, and tie them together for search, "top 10 near you",
freemium gating and, later, data partners.

The app and the poller keep serving live data from snapshots. Drupal holds config and metadata and is
**never on the hot path** (see `docs/DATA-MODEL.md` §5).

- `docs/DATA-AUDIT.md`: what the app stores, fetches and plots today, and the normalization problems.
- `docs/DATA-MODEL.md`: the proposed entities, fields, ERD, modules and phased migration.
- `docs/feature-catalog.md` + `docs/feature-catalog.csv`: proposed split of every app feature between GlobalStatus (AdSense) and QuietEarth, with per-row reasoning. PROPOSED, awaiting Lee's sign-off.
- `docs/multisite-architecture.md`: (original) proposed design for serving GlobalStatus.app and QuietEarth.us from one Drupal site with the Domain modules. PROPOSED, awaiting Lee's decisions.
- `docs/ads-module.md`: gs_ads ads for every domain: per-domain brand, vertical and network (AdSense on GlobalStatus domains, Adsterra banner/native on QuietEarth domains), per-domain /ads.txt, the earnings report at /admin/reports/gs-ads, and why it is custom. Built, every switch off.
- `web/modules/custom/gs_core/`: the model as installable config, the analytics entity and seed migrations.
- `scripts/build_seed.py`: reads the app's existing catalogs (read-only) and writes `gs_core/seed/*.json`.
- `scripts/build_config.py`, `scripts/build_migrations.py`: generate the gs_core YAML from one spec.
- `docs/GUIDED-TOURS.md`: in-admin Tour walk-throughs (`gs_tours` + contrib `drupal/tour`); start from the top-bar help button or Alt+T.
- `docs/EDITOR-GUIDE.md`: what every field on every edit screen means and how to fill it in. Generated with the
  field descriptions from `gs_core/help/editor-help.yml` by `scripts/build_help.py`.
- `scripts/install-test.sh`: throwaway SQLite install, seed import and JSON:API smoke test.
- `web/themes/custom/gs_admin/` + `web/modules/custom/gs_admin_ux/`: the custom admin theme (no Gin) and its
  touch-gesture companion; `docs/ADMIN-THEME.md`, `scripts/admin-theme-test.sh` (unit + Playwright).
- `docs/APP-DISPLAY-CONTRACT.md`: how the globe displays everything today (file:line) and the gap analysis.
- `docs/RAG-DESIGN.md`: design (t148u) plus the phase-1 build (`gs_rag`, search-only; see its last section): indexing the data into a RAG from Drupal, options, embeddings and cost, geo filtering,
  tier and licence rules, answer path, hosting, phased plan. `scripts/rag_corpus_estimate.py` counts the corpus from the seed files.
- `docs/APP-API.md`: the static app export at `/api/v1` (files, headers, regeneration, JSON:API recipes);
  `drush gs:export`; `scripts/app-api-test.sh` (schemas, behaviour, parity → `docs/PARITY-REPORT.md`).
- `app-adapter/`: proposed app-side loader and patch for `globalstatus/` (not applied here).

This directory sits outside `globalstatus/**` on purpose, so merging it never triggered the old GoDaddy FTP deploy (historical; production is now on Fly).

## Fly

Created Nov 29, 2026: `globalstatus-cms-stage` (FrankenPHP/Caddy, SQLite on a volume, auto-stop), now a multisite for all nine brand domains. See `docs/FLY-DEPLOY.md`. The original text called this "proposed, not created".

## Quick start (DDEV)

```bash
cd cms
ddev start
ddev composer install
ddev gs-seed          # fresh install + gs_core + seed migrations, prints a one-time login link
```

## Quick start (plain PHP 8.3+, SQLite)

Needs the `pdo_sqlite`, `gd`, `xml`, `mbstring`, `curl` and `zip` extensions, plus Composer.

```bash
cd cms
composer install
scripts/install-test.sh
```

## Regenerating

```bash
python3 cms/scripts/build_seed.py        # after the app's catalogs change
python3 cms/scripts/build_config.py      # after editing the field spec (also runs build_help.py)
python3 cms/scripts/build_help.py        # after editing gs_core/help/editor-help.yml
python3 cms/scripts/build_migrations.py  # after editing the migration spec
```

Generated YAML and seed JSON are committed so reviewers can read them. Don't hand-edit them.

Field help lives in one catalog, `web/modules/custom/gs_core/help/editor-help.yml`. `build_help.py`
writes it into the field config descriptions and `docs/EDITOR-GUIDE.md`, and fails if any field lacks
help. On an existing site, `drush updb` (gs_core_update_11001) applies it, and `gs_core_apply_editor_config()`
can be run again at any time; it only changes descriptions, widgets and handlers, never content.

## JSON:API

Read-only. Only Global Status bundles are exposed (JSON:API Extras `default_disabled: true`):

| Path | Bundle |
| --- | --- |
| `/jsonapi/layer` | gs_layer |
| `/jsonapi/data-source` | gs_data_source |
| `/jsonapi/provider` | gs_provider |
| `/jsonapi/simulator` | gs_simulator |
| `/jsonapi/pin` | gs_pin |
| `/jsonapi/terms/layer-group`, `/terms/language`, `/terms/region`, `/terms/license`, `/terms/plan-tier`, `/terms/topic` | taxonomies |
| `/jsonapi/media/icon`, `/media/video`, `/media/image` | media |

Example: `/jsonapi/layer?filter[field_machine_name]=quakes&include=field_sources,field_layer_group`.

The app does not call JSON:API. It reads the static export at `/api/v1/app-config.json`
(`docs/APP-API.md`), which also has include and sparse-fieldset recipes for scripts.

## Rules

- No secrets in this directory. `field_secret_ref` stores the *name* of an env var or key file, never a value.
- `web/sites/`, `vendor/`, contrib and core are ignored; `composer.lock` is committed.
- Will's simulator content stays in `globalstatus/sims/`; the CMS stores only the catalog row and a
  pointer (`field_data_file`).
- FOSS only: Drupal core and every contrib module here are GPL-2.0-or-later.
