# Domain News Digests (`/news`) & App-Reference Wiki (`/wiki`)

> **Status (Dec 26, 2026):** daily `/news` digests per domain work on **CMS staging**. On the **live** domains, `/news` currently returns the map app. `/wiki` is served by Drupal on the live domains. The main landing buttons open `/app/` (default Aerial photo map and "Choose your first view"); opening splash screens were removed from all nine sites, and deep links keep `splash=0&welcome=0`. The wiki map link fix is on staging; its live rollout is paused after pins were reported disappearing, and four updated live sites were reverted by an unknown actor (live `/go/wiki/chicago?kind=ref` returns 400 on globalstatus.app and 404 on noglobe.app and globalbiblehistory.app; CMS staging redirects correctly). Wiki map links now pass through the Drupal soft-gate wrapper on staging; see [../cms/docs/WIKI-SOFT-GATE.md](../cms/docs/WIKI-SOFT-GATE.md). Overview: [CURRENT-STATUS.md](CURRENT-STATUS.md).
>
> Note: the "Verified deep-link precision" section below predates `pin=`, `sim=` and `sdr=` support in `map-link.js` (see the Dec 26 wiki map links section at the end). Also, the live globe is reached at `/app/` from the landing pages.

Implemented in custom Drupal module `cms/web/modules/custom/gs_digest` and extraction pipeline `scripts/feature-drop/{lib/digest.mjs,backfill-digests.mjs}`.

## Why this architecture

- **Single canonical entity graph on the control plane (`/data/db/gs.sqlite`)**: `gs_cms_data` is a 1 GB Fly volume (~545 MB free). Storing all authored `gs_news_digest`, `gs_digest_entry`, and `gs_wiki_page` nodes (plus existing 624 `gs_layer`, 2,804 `gs_pin`, and `gs_content_item` nodes) on the control plane avoids duplicating 200+ MB across 8 brand multisite DBs.
- **Zero-bloat multisite serving**: `gs_digest` is enabled on all 9 multisite DBs. On the control plane it uses native Drupal Entity API; on the 8 brand multisites `ControlPlaneReader` opens `/data/db/gs.sqlite` read-only (`SQLITE_OPEN_READONLY`) and serves only entries belonging to that host's domain.
- **No new contrib dependency**: Uses a dedicated fielded node bundle `gs_digest_entry` referenced by `gs_news_digest.field_digest_entries` (matching the existing `gs_simulator` → `gs_sim_stage`/`gs_sim_step` pattern in `gs_app_data`) instead of adding `drupal/paragraphs` to the Docker image.

## Data model (fielded Drupal entities)

- **Vocabularies**: `gs_app_domain` (9 domains with host, brand label, map mode, base URL, brand group); `gs_wiki_entry_type` (10 types: person, organization, object, concept, action, event, place, layer, feature, reference).
- **Content type `gs_digest_entry`**: `field_app_domains`, `field_digest_date`, `field_pr_number`, `field_commit_sha`, `field_committed_at`, `field_signal_id`, `field_update_kind`, `field_summary`, `field_framing_note`, `field_wiki_entries`, `field_layers`, `field_pins`, `field_globe_links`, `field_source_url`, `field_editorial_locked`, `field_auto_generated`.
- **Content type `gs_news_digest`**: one per `(domain, YYYY-MM-DD America/Chicago)`, only on days with updates. Fields: `field_machine_name`, `field_app_domain`, `field_digest_date`, `field_headline`, `field_deck`, `field_digest_entries`, `field_wiki_entries`, `field_layers`, `field_pins`, `field_globe_links`, `field_editorial_notes`, `field_content_item`, `field_publication_state`, `field_editorial_locked`, `field_auto_generated`, `field_update_count`, `field_last_signal_sha`.
- **Extended existing `gs_wiki_page`**: added `app_reference` space (preserving `pyrateradio`, `globalstatus`, `operations`), plus `field_app_domains`, `field_wiki_entry_type`, `field_layers`, `field_pins`, `field_globe_links`, `field_news_digests`, `field_source_commits`, `field_geo_lat`, `field_geo_lon`, `field_framing_note`, `field_editorial_locked`, `field_auto_generated`, `field_link_precision`. Existing `pyrateradio-*` and `ops-*` pages are never overwritten or stripped.
- **Extended existing `gs_content_item`**: optional `field_news_digest` back-link. Draft status and copy are untouched.

## Verified deep-link precision (`map-link.js`)

Inspected both `globalstatus/map-link.js` and `noglobe/map-link.js` (byte-for-byte identical):
- Supported: `lat`, `lon`, `z`, optional `hd`, `pt`, and `on` (bare key = built-in layer, `x:` = extra layer, `c:` = live cams, `f:` = community feed).
- `noglobe.app` also supports `flat=1|0` (`flat-earth-boot.js`).
- **Limitations**: no `pin=<id>` query param exists to auto-open a popup; SDR toggles stay out of URLs by design so opening a link never starts a radio; simulator `data-sim-toggle` keys are not in `map-link.js`. Precision is stored explicitly in `field_link_precision` (`camera_and_layer`, `layer_only`, `camera_only`, `app_root_fallback`).

## Guardrails & editorial locks

- Contested interpretations (e.g. PR #777 Daniel 9:27, PR #778 Patmos date comparison, Bethlehem 3 BC, ancient DNA / tribe heraldry) are framed as what the app displays rather than doctrinal assertions.
- Pure chores and CSS/layout fixes (e.g. PR #776 pin card placement) are skipped; meaningful content updates labeled `ui_ux` (e.g. PR #777, PR #769) are captured.
- No `OSINT`, no `NUKEMAP`, no ads, no street addresses, no race targeting, no mesh off-grid/encryption overclaims; QuietEarth topics segmented to `quietearth.app`; PyrateRadio preserved.
- `field_editorial_locked = TRUE` preserves manual edits on reruns. Backfill and ingest are idempotent.

## Pipeline & routine integration

- `scripts/feature-drop/watch.mjs` calls `POST /api/digest/ingest` (using the existing `FEATURE_DROP_INGEST_SECRET` HMAC secret) after `POST /api/feature-drops/ingest`, non-fatally.
- Routine `emit-marketing-feature-drop-signals-on-will-s-co` can either fast-forward `feat/feature-drop-pipeline` to include this branch or switch its pull target to `feat/news-wiki-digest`.
- No emails, X posts, or external messages are ever sent. `gs_news_digest` staging backlog entries use `field_publication_state = 'staging_backlog'` and `X-Robots-Tag: noindex`.

## Refinements (Dec 26, 2026)

- **Raw PDO collation fix (`ControlPlaneReader.php`, `1a176888`)**: Registered Drupal's `NOCASE_UTF8` collation (`Unicode::strcasecmp`) on the read-only SQLite PDO handle used for multisite and API reads (matching Drupal's SQLite driver on PHP 8.3/8.4), and replaced silent empty catch blocks with logger warnings.
- **Live `/globe` deep links (`DomainRegistry.php`, `digest.mjs`)**: Verified all 9 live brand apps serve the marketing home page at `/` (no `map-link.js`) and the Cesium globe app at `/globe` (with `map-link.js` and `GsaExtraLayers`). Updated all generated links to `https://<domain>/globe?...` and normalized legacy root links on ingest.
- **Cohesive headlines & decks (`DigestStore.php`, `digest.mjs`)**: Stopped splitting titles inside hyphenated tokens (`GS-249`, `ADS-B`, `1914-1918`, `two-way`), stripped ticket/build-tag/duplicate-brand prefixes, replaced mid-word truncation with word-boundary clipping and balanced parentheses, and added themed daily decks.
- **Shared-commit splitting & thin-domain coverage (`digest.mjs`)**: Added `extractDigestItems(repo, sha)` so PR #197 (`e3609a3b`, 471 ClimateViewer layers) and PR #651 (`eb06d9f6`, domain sites batch 2) split per target domain using `sites/site-layers.json` and `pack-1..9.json`. Broadened simulator, history, war-history, and `layers-data/` routing so `globalsims.app`, `globalhistory.app`, `globalwarhistory.app`, and `sdr-mesh.app` carry their full historical record.
- **Richer wiki entries & pin filtering (`digest.mjs`, `DigestStore.php`)**: Enriched layer wiki entries with item counts, sample sites/dates/descriptions from `pack-1..9.json`, and CMS `gs_layer.field_description`. Enriched entity entries with coordinates, app context, and descriptive framing notes. Filtered short all-caps radio callsigns (e.g. `BAY`, `LEE`) from pin extraction and reclassified parable pins (`The Sower & the Four Soils`) as `event`.

## Trigger, Cron, Retry Queue & Fallback Reconciliation (Dec 26, 2026)

- **Event trigger**: `scripts/feature-drop/watch.mjs` calls `POST /api/digest/ingest` (via `extractDigestItems`, with one retry/backoff) after `POST /api/feature-drops/ingest`. In parallel, `FeatureDropController::ingest()` enqueues a reconciliation item onto Drupal queue `gs_digest_ingest_retry` whenever a feature-drop signal is stored or updated, so even if the direct digest call fails or times out, CMS cron picks it up automatically.
- **CMS cron & queue (`gs_digest.module`, `DigestCronService`, `DigestRetryWorker`)**:
  - Drains failed deliveries and queued reconciliations from `gs_digest_ingest_retry` (max 5 attempts, dead-lettered into state `gs_digest.dead_letter` to avoid infinite loops).
  - Reconciles stored `gs_feature_drop` rows lacking a `gs_digest_entry` — keeping meaningful content updates even when classified `ui_ux` (e.g., PRs #777, #779, #780, #781) while skipping pure chores/CI/layout fixes.
  - Finalizes past-day digests per domain (`America/Chicago`, `field_digest_date < today_CT`, `field_publication_state: staging_backlog -> finalized`), preserving `field_editorial_locked = TRUE`, avoiding duplicates, and never sending email.
  - Records run status in Drupal State `gs_digest.last_cron`, exposed via `GET /api/digest/status`.
- **Auto-stop friendly HTTP cron trigger**: `POST /api/digest/cron` (HMAC-signed with `FEATURE_DROP_INGEST_SECRET`) wakes the auto-stopped `globalstatus-cms-stage` machine (`auto_stop_machines = 'stop'`, `min_machines_running = 0`), runs retries + reconciliation + finalization, returns a JSON report, and lets Fly stop the machine again when idle.
- **Fallback reconciliation CLI**: `scripts/feature-drop/reconcile-digests.mjs --repo /workspace/dc-franken-live --fetch --since-days 3 --cms-url https://globalstatus-cms-stage.fly.dev --cms-secret-file /workspace/feature-drop-signals/.ingest-secret` (idempotently catches up any missed commits, then triggers `POST /api/digest/cron`). Never touches `.github/workflows`.
- **Copy & entity polish**: Single-item digest headlines keep their full clean title; multi-item headlines clip only on clause/word boundaries with stopword stripping. `DigestController` emits real UTF-8 glyphs (`·`, `↗`, `→`, `←`) instead of HTML entity names and avoids a duplicate `<h1>` so multidomain themes own the page title cleanly.

## Wiki map links open the described feature (Dec 26, 2026)

- **Generator rules (`wiki-ref-rules.mjs`, `digest.mjs`, merged from `fix/wiki-map-links`, `98348a8e`)**: Wiki "open on the map" links now target the feature each page describes: `sim=` for passive simulators, `sdr=` for passive RF layers (hfspots, repeaters, rfcov), known extra-layer deep links (live cameras, Bible History layers), and `pin=` for named pins. Retail keys removed in PR #518 are stripped, feature deep links keep `splash=0&welcome=0`, and link titles that named the wrong site are corrected.
- **Stored links (`WikiReferenceStore.php`, `DomainRegistry.php`)**: Stored globe URLs are normalized and title domains fixed on upsert; a corrupted regex (literal backspace) in `DomainRegistry::fixLinkTitleDomain` is fixed. Existing CMS staging wiki links were corrected in the database.
- **App side (stage)**: `map-link.js` on `stage/globalstatus` (merged from `fix/stage-map-link-deep-links`) handles `sim=`, passive `sdr=`, `pin=` (pin card rendered as HTML), and late-registered `x:` extra layers.
