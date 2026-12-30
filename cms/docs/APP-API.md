# App API (`/api/v1`): the static catalog export

The globe and the poller read a **static, content-hashed export** written by Drupal. Drupal is never
on the request path: Caddy (FrankenPHP image) serves the files straight from disk. How the app uses
each field: `APP-DISPLAY-CONTRACT.md`. Parity with the app today: `PARITY-REPORT.md`.

## Files

Everything lives in `public://gs-export/api/v1/` (`sites/default/files/gs-export/api/v1/`).

| Path | Cache | What |
|---|---|---|
| `app-config.json` | 60 s + SWR 300 s | **Entry point.** `revision`, `hashAlgo`, `gating` (`enforced:false`, plan tiers), cache policy, fallback note, `files{name:{path,hash,bytes,gz_bytes,count}}` |
| `manifest.json` | 60 s + SWR 300 s | Same `files` map in the poller manifest shape (`updated`, `hashAlgo`, `revision`, `files`) |
| `groups.<h>.json` | immutable, 1 year | 21 groups in sidebar order: key, label, weight, subtitle, picker_id, icon_key, view, view_phone, min_tier, locked |
| `layers.<h>.json` | immutable | 617 layers sorted by group weight, weight, name: key, legacy_key, name, group, sub, kind, module, in_picker, weight, color, swatch, legend, icon_key, desc, credit, credit_url, caveat, opt_in, sensitivity, min_tier, locked, preview_video, api_path, refresh, overview, nearby, language, regions, topics, related, sources, render |
| `sources.<h>.json` | immutable | active/paused/broken sources (no candidates or retired): key, label, provider, access_mode, status, format, auth, endpoint, docs_url, license, license_note, cadence_seconds, storage_path, last_ok, layers |
| `credits.<h>.json` | immutable | providers, licenses, per-layer `{text, url, providers}` |
| `simulators.<h>.json` | immutable | disclaimer, modes (title, rail, lede, groups), 81 items (48 disease/chem-bio, 33 weapons) |
| `icons.<h>.json` | immutable | group → icon key, layer → color/swatch/marker, media list |
| `i18n.en.<h>.json` | immutable | labels keyed by group/layer key, languages; `strings.ui` = UI text from gs_wiring |
| `runtime.<h>.json` | immutable | gs_wiring: job cadences, public GET endpoints, active basemaps, feature flags (no notes, budgets, storage paths or CMS-only flags). Added by `hook_gs_export_files_alter()` |
| `registry.<h>.json` | immutable | `window.GSX_REGISTRY` drop-in (deep-equal to `extra-layers-registry.js`) |
| `pins.<h>.geojson` | immutable | all 2,804 pins, GeoJSON `[lon, lat]` |
| `pins/pack-N.<h>.json` | immutable | the nine pin packs, byte-compatible with `layers-data/pack-N.json` |
| `pins/<layer>.<h>.geojson` | immutable | pins of non-pack layers (today `sim-nuclear-history`) |
| `schema/*.schema.json` | 60 s | JSON Schema (draft-07) for every file above |

`<h>` = first 16 hex of the xxh128 of the file's bytes, so a URL never changes content. Every file
also has a precompressed `.gz`. JSON is deterministic (sorted inputs, fixed flags), so an unchanged
catalog gives the same hashes and the same `revision`, and `generated` stays put.

**Client recipe:** fetch `app-config.json` (short TTL) → fetch the hashed files you need (browser
cache keeps them forever) → on any failure keep the bundled catalogs. The proposed adapter in
`cms/app-adapter/` does exactly this and never delays first paint.

## Headers

- Hashed files: `Cache-Control: public, max-age=31536000, immutable`, `ETag: "<16 hex>"`.
- Entry files and schemas: `Cache-Control: public, max-age=60, stale-while-revalidate=300`.
- `.geojson`: `application/geo+json`. `Vary: Accept-Encoding, Origin`. 304 on `If-None-Match`.
- CORS: `Access-Control-Allow-Origin` echoes the origin only if it is in
  `gs_core.settings:cors.allowed_origins` (globalstatus.app, www, globalstatus-stage.fly.dev,
  localhost:8080, 127.0.0.1:8080). Same rule on `/jsonapi/*` (preflight answered by gs_core).

Where these come from: `docker/Caddyfile` (`handle_path /api/v1/*`, `file_server { precompressed gzip }`)
in the image; `AppExportController` (`/api/v1/{file}`, `/api/v1/{pins|schema}/{file}`) when PHP serves
(local `php -S`, DDEV); a generated `.htaccess` for Apache hosts.

## Regeneration

- **On save:** inserting, updating or deleting any GS node, term or media marks the export dirty
  (`gs_core.export_dirty_at`, written at most once a second) and queues one item.
- **Debounce:** the export runs once nothing has been saved for `export.debounce_seconds` (30 s):
  on `kernel.terminate` of a later request, or by cron (`gs_core_app_export` queue worker, which
  re-queues itself with `DelayedRequeueException` while inside the window). A lock prevents two
  concurrent exports; a save during an export keeps the flag for the next pass.
- **By hand:** `drush gs:export` (`--dry-run` builds and hashes without writing, `--json` for stats).
- Old generations are pruned, keeping the last `export.keep_generations` (3), so a tab holding an
  older `app-config.json` can still load what it names.

Cost (local SQLite, PHP 8.4, 617 layers / 2,804 pins): ~0.11 s to read Drupal and assemble
(one SQL query per field, no entity loads), ~0.2 s including xxh128, gzip -9 and atomic writes;
2.6 MB raw / 0.46 MB gzip in total, of which the app needs ~42 KB gzip at boot. Numbers:
`PARITY-REPORT.md`.

## What is stripped

Unpublished nodes and terms; sources with status candidate or retired; `secret_ref`, `notes`,
`request_budget`, `health_last_error`, revision/user ids and every `drupal_internal__*` id. Text is
plain (tags stripped; the app renders text only). Links leave only if `http(s)://`. The JSON
Schemas use `additionalProperties: false`, so a new field cannot leak without failing the tests.
On `/jsonapi`, the same operator fields are disabled for anonymous reads on `data-source` and
`provider` (JSON:API Extras `resourceFields`).

## Plan gating (data only)

`min_tier`, `locked` and `preview_video` are on every layer, group and simulator, plus
`gating.plan_tiers` in `app-config.json`. While `gating.enforced` is `false`, `locked` is always
`false`; nothing is enforced server-side and the app ignores these until it chooses to.

## JSON:API recipes (editors' tools, scripts, partners; not the app's hot path)

```text
# One layer with its group and sources, only the fields you need
/jsonapi/layer?filter[field_machine_name]=quakes
  &include=field_layer_group,field_sources
  &fields[layer]=title,field_machine_name,field_weight,field_swatch,field_layer_group,field_sources
  &fields[layer-group]=name,field_machine_name
  &fields[data-source]=title,field_endpoint

# A group's layers in picker order
/jsonapi/layer?filter[g][condition][path]=field_layer_group.field_machine_name
  &filter[g][condition][value]=weather&sort=field_weight,title
  &fields[layer]=title,field_machine_name,field_weight

# Pins of one layer, paged (50 per page; follow links.next)
/jsonapi/pin?filter[field_layers.field_machine_name]=sim-nuclear-history
  &sort=field_weight&fields[pin]=title,field_geo,field_summary,field_weight&page[limit]=50
```

`fields[TYPE]` uses the resource type name (`layer`, `layer-group`, `data-source`, `pin`, …);
`include` takes the field names. All three recipes are run by `tests/app-api/export-test.php`.

## Tests

`scripts/app-api-test.sh` (fresh SQLite install, local only):

1. `tests/app-api/export-test.php`: every file validates against its schema; names, hashes, bytes
   and `.gz` match; determinism; stripping (with planted secret values); unpublish/republish;
   pruning; debounce; HTTP caching, 304, gzip, CORS, preflight, path traversal; JSON:API recipes.
2. `tests/app-api/parity.py`: export vs the app's hardcoded catalogs → `docs/PARITY-REPORT.md`.
3. `tests/app-api/adapter.test.mjs`: the proposed adapter against the real export.

## Rolling out (needs Lee's yes)

1. Merge this branch; redeploy the CMS (staging first).
2. `drush updb` (runs `gs_core_update_11002`), `drush migrate:import --group=gs_seed --update`,
   `drush gs:export`.
3. App side: apply `cms/app-adapter/globalstatus-cms-loader.patch` in a separate PR (it touches
   `globalstatus/**`, which auto-deploys) and set `<meta name="gs-cms-base">` to the CMS URL.
