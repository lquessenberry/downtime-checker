# Digital asset management, visual system, and media delivery

Drupal holds a DAM that indexes reusable media across the nine domains. Originals stay where they already live. Import is idempotent by SHA-256.

This change does not deploy, create Fly apps, or enable Tigris.

## What Fly.io actually provides

Fly.io is not a general-purpose CDN like Cloudflare.

- Fly Proxy terminates TLS and routes requests to a Machine. It does not offer Cloudflare-style HTTP caching of arbitrary responses.
- `[[statics]]` in `fly.toml` can serve files from the Machine or from a Tigris bucket, but Fly’s own docs say this is not a CDN: the Machine must be running, and statics cannot set `Cache-Control`.
- Tigris is Fly’s S3-compatible object storage. Public buckets replicate objects close to readers and can replace a CDN for those objects. Creating a bucket is a new paid resource and needs Lee’s approval.
- Default delivery here uses the existing CMS Machine: hashed URLs, long-lived cache headers, ETags, and Range requests. Browsers cache immutable public files. Restricted media is `private, no-store`.

## DAM library

Admin: `/admin/content/gs-dam` (permission `view gs dam library`).

Each asset stores domain, section, feature/layer, tags, alt text, credit, source, license, focal point, visibility, checksum, and usage.

Visibility:

- `public` — may be cached and indexed
- `staff` — admin walkthroughs and private screenshots
- `subscriber` / `restricted` — never publicly cached or anonymously served

PyrateRadio screenshots stay in the catalog. Hiroshima and Nagasaki assets are tagged memorial. Crime/surveillance material stays county-level or staff-only. Calculator formulas and NUKEMAP copy are not published.

## Catalog format

`cms/data/dam-catalog/manifest.json` plus `batch-NNN.json`.

```json
{
  "format": "gs-dam-catalog-v1",
  "batch": { "index": 1, "size": 80, "total_batches": 13 },
  "assets": [
    {
      "sha256": "…",
      "path": "cms/web/modules/custom/gs_marketing/assets/landing/global-status-globe-wide.webp",
      "kind": "image",
      "domains": ["globalstatus.app"],
      "section": "landing",
      "tags": ["hero", "beauty-shot"],
      "alt": "…",
      "credit": "…",
      "source": "cms-landing-bake",
      "license": "Project asset",
      "visibility": "public",
      "usage": [{ "where": "/l/global-status", "role": "hero-or-beat" }]
    }
  ]
}
```

A separate audit can drop another catalog in the same format. Import merges by checksum and records extra source paths as aliases.

## Import and rescan

```bash
# Rebuild the repo catalog (images, video, audio, icons, fonts, other reusable files)
python3 cms/scripts/dam_catalog.py

# Import every batch. Safe to re-run.
cd cms && drush gs:dam-import data/dam-catalog

# Import one batch from a later screenshot capture
drush gs:dam-import data/dam-catalog/batch-001.json

# Rescan disk, pick up new files, skip existing checksums
drush gs:dam-rescan
```

Newly captured wiki screenshots: add them to a `gs-dam-catalog-v1` batch (or rerun `dam_catalog.py` if they land in the repo) and import. Existing hashes update metadata only.

Demo videos stay at `https://globalstatus.app/data/landing-media/<domain>/demo.mp4`. The catalog references those URLs and does not copy the files onto the CMS volume.

## Search

When `gs_search` is enabled, public media metadata is written to the existing Meilisearch `gs_content` index as `type=gs_media`. Staff and restricted assets are omitted from public documents. This module does not change search filters.

## Visual system

Astro wiki pages on the staging host use full-width heroes, baked landing beauty shots, and a different CSS pattern per section (wiki index, place, person, layer, simulation, news). Titles sit on the hero over a gradient. Demo videos open in a modal after a click and do not autoplay. Cesium is not loaded on wiki pages.

Subject shots live in `cms/web/modules/custom/gs_dam/shots.json`. To add a newly captured beauty shot, drop `{stem}-wide.webp` and `{stem}-wide.avif` into `cms/web/modules/custom/gs_marketing/assets/landing/`, point the matching section at that stem, then run `drush gs:dam-rescan`.

Drupal brand themes carry the same patterns, but they stay off until enabled:

- `GS_DAM_VISUAL=1` on the CMS app, or
- `?gs_visual=1` on `globalstatus-cms-stage.fly.dev` / localhost

Live domains keep their current appearance until that flag is set.

## Delivery URLs

Public files: `/media/dam/{sha256-16}/orig` or `/media/dam/{sha256-16}/w1280.webp`

- Public: `Cache-Control: public, max-age=31536000, immutable` plus ETag
- Staff/restricted: `Cache-Control: private, no-store`
- Video: `Accept-Ranges: bytes`
- Media edits invalidate generated derivatives

Tigris backend: set `GS_DAM_TIGRIS=1` only after Lee approves a bucket. Until then the local backend is used.

## Deploy (Lee runs these; this branch does not)

Keep `/data/multisite` and its restore script. CMS deploys stay `--local-only`. Do not raise CMS RAM. Do not copy the 132 MB catalog originals onto the volume.

```bash
cd cms
sh scripts/predeploy-check.sh
flyctl deploy -c fly.toml --ha=false --local-only
flyctl ssh console -a globalstatus-cms-stage -u app -C "drush en gs_dam -y && drush gs:dam-import /app/data/dam-catalog"
```

`scripts/predeploy-check.sh` and the CMS boot script both fail if `PrivateCacheSubscriber` imports `RequestPolicy\KillSwitch`. The class Drupal ships is `Drupal\Core\PageCache\ResponsePolicy\KillSwitch`.

Enable the Drupal visual system only after staging review:

```bash
flyctl secrets set -a globalstatus-cms-stage GS_DAM_VISUAL=1
```

Tigris, extra volumes, or a dedicated media app all need Lee’s yes.

## Tests

```bash
python3 cms/scripts/dam_catalog.py
php cms/tests/dam/dam-unit.php
php cms/tests/wiki-front/fragment-html-test.php
php cms/tests/cache-headers/killswitch-import-test.php
sh cms/scripts/predeploy-check.sh
cd cms/wiki-front && npm test && npm run build
```
