# Support wiki (visitor help articles)

Source for the visitor support wiki, published as `gs_kb_article` nodes and shown at `/help` and `/help/{slug}` by the `gs_support` module. Started Dec 26, 2026.

## Files

- `articles.json`: the articles. Each item has `id` (the `/help/{slug}` slug), `label` (title), `body` (Markdown), `category`, `weight`, and optional `audience` (default `public`).
- `import-support-wiki.php`: idempotent Drush import. It matches on `field_machine_name`, creates missing articles, updates changed ones, leaves unchanged ones alone, and never deletes anything. It never touches the existing **Plans and billing** article or any article not listed in `articles.json`.

## Sections

The help index groups articles by the existing `field_kb_category` values (Getting started, Layers and data, Simulators, Account and billing, Privacy, Troubleshooting). The **Support wiki: start here** article (`/help/support-wiki-start-here`) lists every article under the support wiki topics: getting started, map navigation and layers, the nine sites, news and wiki, search, accounts and packages, troubleshooting, and contacting support.

## Import

Back up the database first, then from the Drupal root:

```bash
GS_SUPPORT_WIKI_DRY_RUN=1 drush php:script docs/support-wiki/import-support-wiki.php
drush php:script docs/support-wiki/import-support-wiki.php
drush gs-search:sync-queue   # if gs_search is enabled; node saves queue index updates
```

Run it once per site database. Re-running is safe.

## Status (Dec 26, 2026)

Imported into the default site database on CMS staging (`globalstatus-cms-stage`). Note that the live domains proxy `/help` to this CMS, so articles in the default database also appear on `globalstatus.app/help`. The other eight brand sites use separate databases; their `/help` pages were empty or 404 before this import and were not changed.
