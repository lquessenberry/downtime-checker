# Wiki Map Screenshots & App References

## Why
Every reference in the Global Status wiki (app_reference + PyrateRadio pages; operations pages stay internal) needs a real map screenshot of that location/layer/view and a clickable link to the corresponding app's `/globe`.

## Architecture
- **Fielded Drupal entity**: `gs_wiki_reference` content type (created idempotently by `gs_digest_update_11002` on the control plane). Fields link back to `gs_wiki_page` (`field_wiki_page`, `field_wiki_slug`), store the canonical `/globe` link (`field_globe_url`), app domain, capture mode/toggle key, deduplication key (`field_capture_key`), managed screenshot image (`field_screenshot` under `public://wiki-refs/`), SHA-256 hash, capture status/error, capture timestamp, and `field_editorial_locked`.
- **Deduplication**: Screenshots are keyed by SHA-256 of normalized `capture_url | capture_mode | toggle_key`. All 566 references (416 app-reference + 5 PyrateRadio pages) map to 320 unique views (~20–40 MB total WebP on `/data/files/wiki-refs/`).
- **Serving across all 9 brand sites**: `ControlPlaneReader::fetchWikiReferences()` joins `gs_wiki_reference` and `file_managed` read-only from the control plane DB and emits `/sites/default/files/wiki-refs/<key>.webp`, served on every brand site through Caddy's `/sites/*/files/*` handler.
- **UI**: Both `gs_brand_base` and `gs_digest` render clickable `<figure class="gs-wiki-ref-card">` screenshot cards linking straight to the corresponding app's `/globe`. Styles live in `gs_brand_base/css/digest.css` (inherited by all 9 brand themes) and the `gs_digest` fallback CSS.
- **Separate service class**: `WikiReferenceStore` isolates reference/file writes cleanly from `DigestStore`.
- **HMAC-signed control-plane endpoints**:
  - `POST /api/digest/references/list`
  - `POST /api/digest/references/sync` (syncs entities + applies URL fixes, respects `field_editorial_locked`)
  - `POST /api/digest/references/upload` (stores one deduplicated WebP under `public://wiki-refs/` and attaches it to every referencing `gs_wiki_reference`)

## Shared URL Rules (`scripts/feature-drop/lib/wiki-ref-rules.mjs`)
- Fixes Bigfoot Sightings wrongly referencing `x:cp-exodus-route-traditional-sites` -> `on=bigfoot` (also enforced in `digest.mjs` via `sanitizeLayerKeysForEntry()` so reconciliation never reverts it).
- Maps bare `/globe` links to verified built-in keys (`quakes`, `ships`, `inetglobal`, `aircraft`, `sats`, `volcanoes`, `wildfires`, `hurricanes`, `tsunami`, `mesh`, `delays`, `nwsalerts`, `outages`, `stream`, `bigfoot`, `board`, and Bigfoot creature `cr*` layers on `globalbigfootsightings.app`).
- Keeps SDR layers out of shareable URLs on purpose; capture clicks `[data-sdr-toggle]`.
- Keeps simulator URLs clean; capture clicks `[data-sim-toggle]`.
- Maps Flat-Earth Azimuthal View to `noglobe.app/globe?flat=1`.
- Preserves all PyrateRadio pages (QuietEarth -> `quietearth.app/globe`; radio pages -> `sdr-mesh.app/globe`).

## Capture & Automation
- `scripts/feature-drop/export-wiki-manifest.mjs` builds the deduplicated capture manifest from either a local SQLite snapshot (`--sqlite`) or the live CMS API (`--cms-url`).
- `scripts/feature-drop/capture-wiki-screenshots.mjs` uses Playwright + SwiftShader headless Chrome with `embed=1` splash skip, fallback drawer dismissal, global-zoom framing when no `lat/lon` is set, off/on retry for `"No loader for this layer type"`, camera restore via `GsaMapLink.applyCamera(GsaLiveCams.viewer())`, WebP conversion, and sequential low-rate upload.
- `scripts/feature-drop/reconcile-digests.mjs` invokes manifest export + capture automatically (gracefully skipped when Playwright is unavailable or `--skip-screenshots` is set).

## Entity Reference & Cross-App Fixes (Dec 26, 2026)
- **`field_app_domain` entity reference fix**: `gs_digest` shares `field_app_domain` as an `entity_reference` to taxonomy vocabulary `gs_app_domain` (`node__field_app_domain.field_app_domain_target_id`, host stored in `taxonomy_term__field_domain_host.field_domain_host_value`).
  - `ControlPlaneReader::fetchWikiReferences()` previously selected nonexistent `ad.field_app_domain_value` and silently swallowed the SQL error, returning `[]`. It now joins `taxonomy_term__field_domain_host`, falls back to the `globe_url` host if the term ref is empty, and logs exceptions to watchdog (`gs_digest`).
  - `WikiReferenceStore::upsertWikiReference()` previously wrote a raw domain string into `field_app_domain`, causing `target_id = 0` on every node and breaking deduplication queries. It now resolves the lowercase host to its `gs_app_domain` term ID (`['target_id' => $tid]`) and deduplicates published nodes by `field_wiki_slug` + `field_capture_key` (fallback: `field_wiki_slug` + `field_globe_url.uri`).
  - `gs_digest_update_11003()` backfills `field_app_domain` target IDs from each node's `field_globe_url` host and unpublishes (never deletes) unlocked duplicate `gs_wiki_reference` nodes while keeping one canonical node per slug/capture key (preferring locked, then captured with screenshot, then most recently captured, then lowest nid).
  - `gs_digest.install` field definition in `gs_digest_ensure_wiki_reference_schema()` updated to match the actual `entity_reference` storage.
- **Misrouted cross-app URL fixes** (`scripts/feature-drop/lib/wiki-ref-rules.mjs`):
  - Cryptid regional pages (`cr*`) on `globalstatus.app` (which rendered empty regional maps with `on=bigfoot`) redirect to `globalbigfootsightings.app` with the specific `on=cr*` layer so creature pins render.
  - `flat-earth-azimuthal-view` on `globalstatus.app?flat=1` (which rendered a round globe) redirects to `noglobe.app/globe?flat=1`.
  - `bigfoot-sightings` on `globalbiblehistory.app` redirects to `globalbigfootsightings.app/globe?on=bigfoot`.
  - `exodus-route-traditional-sites` / `exodus-routes` on `globalbigfootsightings.app` (which showed North American Bigfoot pin clutter) redirect to `globalbiblehistory.app`.
  - `splash` and `welcome` params are stripped from canonical `capture_key` calculation so links with `splash=0&welcome=0` dedupe cleanly with existing captures (`DomainRegistry::withDirectMapParams()` re-adds them at render time).
- **Manifest dedup**: `export-wiki-manifest.mjs` deduplicates `references[]` per `(capture_key, wiki_slug)` so redirected duplicate links on the same page emit one card.
