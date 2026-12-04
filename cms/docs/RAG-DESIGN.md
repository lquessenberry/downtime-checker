# RAG for Global Status: design and recommendation

Status: **design only** (t148u, Fri Dec 4, 2026, America/Chicago). Nothing here is built, installed, deployed or paid for.
No Fly change, no key signup, no install on `globalstatus-cms-stage`. Versions, prices and licences were checked on
**Dec 4, 2026** from drupal.org, vendor pricing pages and project repos; links are in Appendix B.
Corpus counts come from the seed files in this branch (`stage/cms` @ 7e80503) via
[`cms/scripts/rag_corpus_estimate.py`](../scripts/rag_corpus_estimate.py), which anyone can re-run.

## 0. Summary

**Goal.** Let visitors ask the globe questions in plain English ("what's near Jonesboro if the grid goes down?") and get
answers that are grounded in our own curated data, cite the source layer and its credit, respect licences and tiers,
and never present stale live data as current.

**Recommendation (details in §9).**

1. **Drupal stays the editorial owner of the index, but not the thing visitors query.** A new custom module `gs_rag`
   chunks the content, applies the access and licence policy, embeds only changed chunks, and publishes a static,
   hashed `rag` file next to the existing `/api/v1` export. The always-on app tier (`globalstatus-stage`) serves search
   from that file. This is the same pattern as the layer catalog (Drupal off the hot path, a CMS outage cannot break
   the app) and needs **no new Fly resource**.
2. **The corpus is small:** about 7,500 entities, 7,600 chunks, 0.53 M tokens including per-chunk context headers
   (0.32 M if AM/FM is left out). Exact vector search over that is a few million multiply-adds per query (tens of milliseconds at most), so **we do not
   need a vector database** (no Qdrant, Milvus, Typesense, Postgres). Geo filtering and access filtering happen
   *before* similarity, which makes results exact instead of approximate.
3. **Use the Drupal AI module only as the embedding-provider layer** (`drupal/ai` 1.5.x, stable, Drupal 11). Do not
   build on `ai_search` yet: it is alpha-only, and its SQLite/Postgres vector providers need a loadable extension or a
   new database.
4. **Embeddings are a swappable interface.** Prototype with a local FOSS model (`bge-small-en-v1.5`, MIT, 384
   dimensions, $0). A hosted model costs about **$0.01 per full re-index** (§2), so a wrong choice costs pennies
   to reverse.
5. **Live data is never embedded.** Aircraft, quakes, outages, NWS alerts and the ~2,100 infrastructure tiles
   (hospitals, fire, towers, lines) are tool calls against the poller's snapshots. "47 hospitals within 50 miles of
   Jonesboro" is a spatial query, not RAG; RAG explains what a layer is, where it comes from, and what to do.
6. **Start retrieval-only** (ranked, cited cards, $0 per query). Add LLM-written answers behind a budget cap once Lee
   picks a model and says yes to a key.

**Cost headline.** Embedding the whole corpus: **$0.00 to $0.08** per full index with any hosted model (§2.2).
Hosted embeddings for a month including 4 rebuilds and 100k queries: **under $1**. Answer generation is the only
real cost: **about $0.0007 per answer** on a small model, so **$20/month at 1,000 answers/day** (§2.3).

## 1. Drupal options (checked Dec 4, 2026)

The CMS today: Drupal core **11.4.14**, PHP 8.4 (FrankenPHP, Alpine), **SQLite** on a 1 GB Fly volume, one
`shared-cpu-1x` 512 MB machine in dfw that auto-stops when idle (`fly.toml`, `docker/settings.php`; `flyctl status`
confirms `DB_DRIVER=sqlite`). `search_api` 1.43.0 is in `composer.lock` but not enabled. `docker/settings.php` already
supports `DB_DRIVER=pgsql`.

| Option | Version and Drupal 11 | Maturity | Fit for us |
|---|---|---|---|
| **`drupal/ai`** (core framework, providers, Key) | 1.5.3 (Nov 19, 2026, `^10.5 \|\| ^11.2`) stable; 1.4.12 stable; 1.6.0-beta1 (Nov 24, needs `^11.4 \|\| ^12`); 2.0.x-dev, and `ai_search`'s page says 2.x is "stalled pending Symfony AI" | 24k sites. Core is actively released | **Use for the provider layer only.** Its composer.json also pulls `ai_content_suggestions`, `ai_logging`, `ai_translate`, `ai_validations`, `field_widget_actions`, `key`, `yethee/tiktoken` and `openai-php/client`, so the image grows even if we enable one module. Measure that in the spike |
| **`ai_search`** (Search API backend, chunking, embeddings) | 1.3.0-alpha6 and 2.0.0-alpha3 (both Oct 28, 2026, `^10.4 \|\| ^11`) | **Alpha only.** Was a core submodule, now standalone; the module page tells production sites to use the 1.x line | Not for the public path yet. Revisit for a *staff-only* Drupal-side Q&A over editor docs (§9, phase 6) when a stable release exists |
| **SQLite VDB provider** (`sqlite-vec`) | `ai_vdb_provider_sqlite` 1.5.0 (Nov 25, 2026, `^10.2 \|\| ^11`); `sqlite-vec` itself is Apache-2.0/MIT, **pre-v1** ("expect breaking changes"), brute-force KNN, metadata columns (`=`, `!=`, `<`, `<=`, `>`, `>=`, `IN`) since 0.1.6 | Small project (one maintainer). The provider builds filter SQL by string concatenation (read `SQLiteProvider::processConditionGroup`), so it needs a security review before it sees user input | Matches our DB, no new service, and bbox filtering would work with numeric lat/lon columns. **Blocked by an unknown:** the extension must load into PHP (`sqlite3.extension_dir`, `SQLite3::loadExtension`, or `Pdo\Sqlite::loadExtension` in 8.4) inside the FrankenPHP Alpine image. Unverified, spike item S2 |
| **Postgres VDB provider** (pgvector) | `ai_vdb_provider_postgres` 1.0.0-alpha4 (Sep 10, 2026, security fix included) | Alpha | Best technical fit for "vector + radius" (pgvector + PostGIS in one SQL), but **needs Postgres**: Fly Managed Postgres is a new billed resource (from $4/month) and a CMS database move. Lee's yes, and a bigger decision than RAG |
| **Qdrant VDB provider** | 1.3.3 (Jul 25, 2026, `^10.2 \|\| ^11`); Qdrant is Apache-2.0 with native `geo_radius` / `geo_bounding_box` payload filters | Providers are young; the earlier 1.2.0 was "first and last release compatible with ai <= 1.2.x" | Best *native* geo + vector, but a new Fly app and volume. Only if the corpus grows past about 100k vectors (§9 triggers) |
| **Milvus VDB provider** | 1.1.0-beta5 (Nov 25, 2026, adds Milvus 3.x); Apache-2.0 | Beta | Heavy to self-host (Milvus Lite aside). No |
| **Typesense** (`search_api_typesense`) | 1.2.0-beta3 (Jul 23, 2026, `>10.3 \|\| ^11`), 1.1.2 stable; Typesense server is GPL-3.0 and does hybrid vector + geo-radius search natively | Module beta. Whether the module exposes the vector and geo parameters is **unverified** | A new Fly app and a GPL-3 server to run. Decent fallback if Qdrant is rejected |
| **MariaDB VDB provider** | 1.0.3 (Nov 27, 2026, `^10.2 \|\| ^11 \|\| ^12`) | Recent, active | Needs MariaDB instead of SQLite. No |
| **OpenSearch VDB provider** | 1.1.0-alpha2 | Alpha, needs a cluster | No |
| **`search_api_location`** | 8.x-1.0-alpha4 (Sep 2024) | Stale, Solr-oriented, no vectors | No. We do geo ourselves (§3.3) |
| **Custom `gs_rag` + static export (recommended)** | Our code, GPL-2.0-or-later like the rest of the CMS | We own it. Roughly 600 to 900 lines of PHP plus tests | Fits "Drupal never on the hot path", needs no extension and no new resource, and makes geo and tier filters exact |

Providers (embedding and chat), all installable as Drupal AI providers: `ai_provider_openai` 1.2.6 stable (1.3.0-rc1
for `^11 \|\| ^12`), `ai_provider_openai_compatible` 1.3.0 (Nov 28, 2026, points at any OpenAI-style endpoint: Ollama,
text-embeddings-inference, LiteLLM), `ai_provider_ollama` 1.2.0-rc3, `ai_provider_litellm` 1.3.2, `ai_provider_huggingface`
1.0.0-rc1. `key` 1.23 stores the API key (we would still keep it in a Fly secret, never in config).

Drive-by finding: `composer.lock` has `drupal/geofield` 1.67.0 while drupal.org lists 10.3.5 (`^10.3 \|\| ^11 \|\| ^12`)
as "most stable and documented". Not a RAG blocker, but worth a separate upgrade ticket before Drupal 12.

## 2. Embeddings

### 2.1 Local FOSS model versus hosted API

| Model | Licence | Dims | Context | Where it runs | Notes |
|---|---|---|---|---|---|
| `BAAI/bge-small-en-v1.5` | MIT | 384 | 512 | CPU, 33M params, about 35 MB int8 | **Prototype default.** English only, which matches our content (the 14 news-language layers are catalog entries, not translated content) |
| `nomic-embed-text-v1.5` | Apache-2.0 | 768 (can be shortened) | 8,192 | CPU, about 270 MB | Better on long wiki pages; a bigger index |
| `Qwen3-Embedding-0.6B` | Apache-2.0 | up to 1,024 | 32k | CPU is slow, GPU preferred | Quality leader in this list (MTEB multilingual 64.33), too heavy for our machines |
| `multilingual-e5-small` or `bge-m3` | MIT | 384 / 1,024 | 512 / 8,192 | CPU | Only if we translate content (phase 6) |
| `EmbeddingGemma-300M` | **Gemma terms, not OSI** | 768 | 2,048 | CPU | Skip: breaks "FOSS first" |
| Hosted: OpenAI `text-embedding-3-small` | proprietary | 1,536 (can request 512) | 8,191 | API | Cheapest mainstream. Voyage `voyage-4-lite` is the same price, with the first 200 M tokens free per account |

Where would a local model run? Not on `globalstatus-cms-stage` (512 MB shared, auto-stops, and Drupal's PHP workers
already take `memory_limit = 256M`). Three workable places, none new on Fly:

- **Build time, off Fly:** this box or Lee's Mac embeds the *pending* chunks (a `drush gs:rag:pending` file in,
  vectors file out, `drush gs:rag:import`). Zero cost, no keys. Needs a person or a routine to run it.
- **A hosted endpoint behind the same interface** (`ai_provider_openai_compatible` or `ai_provider_openai`): fully
  automatic, pennies, needs a key (Lee's yes).
- **In the visitor's browser** (query side only): `transformers.js` running the same ONNX model, about 34 MB downloaded
  once, lazily, on first "Ask". Queries never leave the device and cost nothing. Not available for CarPlay or Android
  Auto surfaces, and the ONNX mirror repos have moved around (check the official `BAAI` or `Xenova` repos at build time).

Query and document vectors must come from the **same model**. Because a full re-embed is about a cent (§2.2), the model
is a config value plus an index `revision`, never a one-way door.

### 2.2 Corpus size and embedding cost (counted from the repo)

Rules in §4 decide what is in. Counts are from `rag_corpus_estimate.py` (chunk target 350 tokens, 12% overlap on long
entities, tokens estimated as characters / 4, which is typically within ±20% of a real tokenizer for English):

| Collection | Entities | ~Tokens | Chunks | Notes |
|---|---:|---:|---:|---|
| Layers (name, group, description, credit) | 615 | 22,442 | 615 | 4 designation layers (militia groups) left out; 504 of 619 have a description |
| Sources (provenance chunk) | 146 | 3,992 | 146 | 170 `candidate` sources left out |
| Providers and licences | 231 | 1,231 | 231 | Attribution targets for citations |
| Pins (curated places, historical events) | 2,804 | 101,076 | 2,804 | Geo-coded. 170 pack layers plus nuclear history |
| Simulators (catalog) | 81 | 1,125 | 81 | |
| Simulator items (stage and ring text, **no parameters**) | 48 | 24,176 | 101 | Disease and chem/bio public-health text |
| Nuke weapons and blast-zone text | 40 | 301 | 40 | Public OTA and Glasstone data; no calculator or formulas |
| Wiki, public pages (PyrateRadio) | 5 | 1,627 | 8 | The 13 `ops-*` pages are staff and are excluded |
| Support knowledge base (public) | 8 | 463 | 8 | |
| Landings (`gs_marketing`) | 3 | 491 | 3 | |
| Alert categories | 10 | 143 | 10 | Config only; live alerts are tool calls |
| AM/FM city clusters | 2,586 | 133,779 | 2,642 | Geo-coded; **gated on licence confirmation** (§4.3) |
| Scanner and WebSDR link records | 611 | 13,938 | 611 | Link-only |
| Regions (gazetteer) | 302 | 1,486 | 302 | |
| **Total** | **7,490** | **306,270** | **7,602** | Excluded: 13 staff wiki pages, 6 ideas, 170 candidate sources, 4 designation layers |

Each chunk also carries a short context header ("Layer › Group › Place › Date", about 30 tokens) so a bare pin
summary is retrievable. That adds about 228k tokens: **about 0.53 M tokens per full index, or 0.32 M without AM/FM
(4,960 chunks).** Pre-filtering means growth to 10x would still fit; §9 lists the triggers.

Cost per **full** re-index of 0.534 M tokens (prices per 1 M input tokens, Dec 4, 2026):

| Model | Price | Full index |
|---|---:|---:|
| Local `bge-small` / `nomic` (box or Mac) | $0 | $0 (minutes of CPU; measure in S1) |
| Voyage `voyage-4-lite` | $0.02 (first 200 M tokens free) | $0.00 |
| OpenAI `text-embedding-3-small` | $0.02 | $0.011 |
| Voyage `voyage-4` | $0.06 | $0.032 |
| Mistral Embed | $0.10 | $0.053 |
| OpenAI `text-embedding-3-large` | $0.13 | $0.069 |
| Google `gemini-embedding-001` (paid tier) | $0.15 | $0.080 |

A month with 4 full rebuilds (2.1 M tokens) plus 100,000 queries at about 30 tokens (3 M tokens) is 5.1 M tokens:
**$0.10 on `text-embedding-3-small`, $0.77 on Gemini.** The free tier of the Gemini API says inputs "used to improve our
products", so use the paid tier or a different vendor for visitor queries.

### 2.3 Answer generation cost (the part that actually costs money)

Retrieval-only mode has no model call: **$0 per query**. If a chat model writes the answer, assume 3,000 input tokens
(retrieved chunks, tool results, rules) and 350 output tokens.

| Illustrative price (per 1 M in / out) | Per answer | 1,000 a day | 10,000 a day |
|---|---:|---:|---:|
| $0.15 / $0.60 (Mistral Small 4 list price) | $0.00066 | $20/month | $200/month |
| $3 / $15 (a large frontier-class model, illustrative) | $0.0143 | $430/month | $4,300/month |

Hence caps in §6: per-session limits, a daily dollar ceiling stored in Drupal, and retrieval-only as the fallback.

### 2.4 Re-index cadence driven by our export pipeline

The pipeline today: an editor saves, `ExportScheduler` debounces 30 s, `drush gs:export` writes `/api/v1` with xxh128
hashes, and the app mirror adopts it hourly (default).

- **Chunk identity** = xxh128 of `(chunk text + context header + metadata that affects retrieval + chunker version +
  embedding model id)`. Unchanged chunks reuse their stored vector, so a typical edit embeds a handful of chunks.
- **On save:** `hook_entity_update` marks the entity's chunks stale and puts the entity id on a queue. A debounced
  worker (5 minutes after the last save) re-chunks, embeds only new hashes and rewrites the `rag` file.
- **Nightly (03:00 America/Chicago, `hook_cron`):** reconcile. Re-run the policy over everything, drop chunks of
  deleted, unpublished or newly restricted entities, and rebuild the file. This is the safety net for deletions and
  for licence or visibility edits.
- **Full rebuild:** only when the embedding model, dimensions or chunker version change. About a cent.
- **Seed re-imports** (`build_seed.py` then migrations) go through the same hash check, so a reseed with no real
  change embeds nothing.
- **Freshness on the app side:** the `rag` file is listed in `app-config.json` with its hash; the app keeps the last
  good file if a fetch fails (same recipe as the catalog), and `feature_flags.rag_enabled` is the kill switch.

## 3. What to index, chunking, metadata, geo

### 3.1 Chunking

- **One chunk per short entity** (layer, source, provider, pin, alert category, simulator catalog entry): title +
  description + credit, usually under 150 tokens. Splitting these would hurt more than it helps.
- **Long text** (wiki pages, simulator items, nuclear-site `sections`, landings): split on Markdown headings first,
  then to about 350 tokens with 12% overlap. Every chunk repeats the entity title and heading path in its header.
- **Provenance chunks** for sources and providers exist so an answer can be audited: "Which source feeds this layer,
  under what licence, how often?" comes from `gs_data_source` (cadence, licence, access mode).
- **Never chunk across entities.** A chunk has exactly one `entity_ref`, so a citation always resolves to one layer,
  pin or page.

### 3.2 Chunk record (stored in the `rag` export and in a Drupal table for the admin screens)

```json
{
  "id": "pin:cp-global-notable-prisons:alcatraz#0",
  "entity_ref": {"kind": "pin", "key": "cp-global-notable-prisons-alcatraz", "layer": "cp-global-notable-prisons"},
  "text": "Alcatraz Island, San Francisco, US. 1934-1963 ...",
  "header": "Notable prisons › Alcatraz Island, San Francisco, US (1934-1963)",
  "lat": 37.8267, "lon": -122.4230, "geohash": "9q8zn",
  "scope": "point",
  "country": "US", "admin1": "US-CA",
  "layer_group": "government-infrastructure", "layer_key": "cp-global-notable-prisons",
  "visibility": "public",
  "min_tier": "free",
  "sensitivity": "none",
  "licence_id": "cc0", "link_only": false,
  "credit_text": "Wikidata", "credit_url": "https://www.wikidata.org/",
  "year_start": 1934, "year_end": 1963,
  "source_updated": "2026-11-28T12:00:00Z",
  "hash": "e3b0c44298fc1c14",
  "vec": 1234
}
```

`scope` is `point` (pins, stations, scanner and WebSDR links, AM/FM cities), `region` (regions, with the existing
centroid) or `global` (wiki, layer and source descriptions, simulators). Credits are **not copied**: `credit_*` is
resolved from `credits.<h>.json` at answer time, so editors change attribution in one place.

### 3.3 Geo-filtering: "near me" with vector search

Because the data set is small, the plan is **filter first, then rank**, which is exact:

1. The client sends `lat`, `lon`, `radius_km` (default 80, about 50 miles). Coordinates are never put into the
   embedding text and never sent to an embedding vendor, only the query words are.
2. The server computes the circle's bounding box and the covering **geohash-5 cells** (about 4.9 km), plus the
   `region`/`global` scopes that are always eligible.
3. Candidates = point chunks in those cells passing an exact haversine test, plus eligible `region` and `global`
   chunks. With 2,804 pins, 2,586 AM/FM cities and 611 stream links spread over the planet this is usually tens to a
   few hundred chunks, not 7,600.
4. Rank candidates by cosine similarity of the query vector. Add **reciprocal-rank fusion** with a small keyword
   (BM25) score over the same chunks, because place and station names ("Jonesboro", "KUAR") are exact-match problems
   that embeddings handle badly.
5. Blend distance for "nearby" intents: `score = 0.75 * semantic + 0.25 * exp(-d / radius)`. `global` chunks get no
   distance term, so a "how does a Faraday cage work" answer is not punished for having no location.
6. Result cards show `distance_km` and a bearing.

Place names in the *question* ("near Jonesboro") are resolved with the app's existing GeoNames-derived world-cities
file (CC BY 4.0), asking the user to disambiguate when there are several (Jonesboro AR, GA, LA). A browser location or
a dropped pin overrides the text.

If a vector index ever has to do this natively: Qdrant (`geo_radius`) or pgvector with PostGIS do it in one query.
That is the upgrade path, not the starting point.

### 3.4 Live feeds are tool calls, not embeddings

Embedded text is frozen at index time; a "recent earthquake" chunk is wrong within the hour. So the model never
"remembers" live state. The answer path calls **read-only tools** that read the snapshots the poller already holds:

| Tool | Reads | Cache ttl | Notes |
|---|---|---|---|
| `nearby_live(lat, lon, radius_km, layers[])` | the planned `/api/nearby` merge of snapshots (aircraft, outages, quakes, NWS alerts, cams) | the snapshot's own ttl | Returns `as_of` per item. Never calls an upstream |
| `layer_status(key)` | `manifest.json` (age, ok/broken) | 60 s | "Is the aircraft layer fresh right now?" |
| `infra_near(kind, lat, lon, radius_km)` | the 1° tiles `globalstatus/infra/<kind>/` (hospitals, fire, police, towers, lines; ODbL) | static | Count and nearest N. This is the "47 hospitals within 50 miles" hook |
| `alerts_near(lat, lon)` | NWS alerts snapshot | snapshot ttl | The alert *categories* are in the index; the alerts are not |

Rules that keep the polling promises intact: tools **only read local snapshots**, so user traffic cannot multiply
upstream calls; aircraft stay at the 3-minute cadence and under the 480-requests-a-day ceiling; military aircraft and
jamming stay at 15 minutes; everything else stays at 5 minutes or slower, with a cache. Every live item is labelled with
its `as_of`, and the answer template says so ("as of 1:15 PM CT").

How the landing hooks map:

| Hook (t147u) | RAG | Tool | Notes |
|---|---|---|---|
| Within 50 miles of me | explains layers and sources | `infra_near`, `nearby_live` | The count is a spatial query |
| Grid down | AM/FM, scanner and WebSDR links, PyrateRadio wiki, geo-filtered | `nearby_live` (outages) | Strongest RAG fit |
| Outbreak spread | simulator item text, source citations | none (the simulator runs in the app) | Deep link into the simulator |
| The map changed (borders slider) | **excluded** (GPL-3, free tier only) | none | Stays a feature, not an index source |
| What's flying over me | layer and source chunks only | `nearby_live` (aircraft) | Never embed positions |
| Cold War on your street | nuclear history pins and weapons text | none | Links to the Nuke Me hero |
| Newsrooms and classrooms | citations and credits | none | The cited-sources view is the product |
| Storm season | alert categories | `alerts_near` | |

### 3.5 What is not indexed at all

Live snapshots and their history; the infra tiles and the 15,953 live-cam catalog (structured, tool-queried);
`gs_analytics_event` (privacy); CRM, support tickets, billing, users (private bundles); `ideas` (backlog);
`grid_targets` (1,215 monitored domains; status is live, and names alone add little; revisit in phase 6); the
Next.js admin UI strings; configuration and wiring YAML.

## 4. Access, tier and licence rules (enforced when the index is built)

**Principle: partition at build time, never "filter at query time" as the only control.** A chunk that must not be
public is not in the public file, so a bug in the query path cannot leak it.

### 4.1 Three physical indexes

| Index | Who can query | Where it lives | Contents |
|---|---|---|---|
| `public` | anyone, including anonymous (free tier) | exported with `/api/v1`, served by the app tier | Published entities visible to the anonymous role |
| `member` | signed-in members and trials | **not exported**. Served by an authenticated endpoint (needs app sign-in, so phase 5) | `public` plus member-only entities, minus anything marked free-tier-only |
| `staff` | editors in the CMS only | Drupal private files, never exported | Staff wiki pages, editor guides, ops docs. A separate corpus for an editor "Ask" console, never merged with the others |

Today every layer has `min_tier = free` and gating is `enforced:false`, so `member` equals `public` until tiers
are real. The partition exists from day one so turning gating on later is a config change, not a migration.

### 4.2 Eligibility is decided by asking Drupal, as the audience account

`gs_rag` does not re-implement access. For each entity and each index it asks Drupal's own access system:

```php
$allowed = $entity->access('view', $audience_account);   // anonymous for `public`, a member-role user for `member`
```

`gs_privacy` already turns "staff" into a node-access denial (`field_audience = "staff"`, realm `gs_staff`) and
private bundles (support, CRM, billing) into denial for everyone without the area permission. So a staff wiki page, a
ticket or an invoice can never reach `public` or `member`, and a **new** bundle with privacy rules is covered with no
code change. The module is **default-deny**: only bundles on an allow-list (`gs_layer`, `gs_pin`, `gs_simulator`,
`gs_data_source`, `gs_provider`, `gs_playlist`, `gs_stream`, `gs_wiki_page` and `gs_kb_article` with audience public,
`gs_landing_page`, `gs_alert_category`, `gs_blast_zone`, `gs_nuke_preset`, and the `gs_region` taxonomy) are even
considered. `gs_idea` (the ideas backlog), `gs_content_item`, `gs_feature_flag`, `gs_endpoint`, `gs_job`, and every
CRM, billing and support bundle are not on it. Adding a bundle to RAG is a code review, not a checkbox.

### 4.3 Policy pipeline (first match wins, each decision is logged with a reason)

1. Not published, or revision not default: **exclude** (reason `unpublished`).
2. Bundle not on the allow-list: **exclude** (`bundle`).
3. `field_audience = staff`, or the audience account lacks view access: **exclude** (`access`).
4. Bundle `gs_idea` (the ideas backlog) or any entity tagged `backlog`: **exclude** (`backlog`). The 6 seeded ideas are out.
5. `field_free_tier_only = TRUE` on the entity or on any source it reads (GPL-3 historical borders, GADM): **exclude from
   `member`, and from `public` too in phase 1** (`free_tier_only`). Phase 1 keeps these out of every vector index; the
   answer template can still mention "historical borders are in the app, free tier, credit A. Ourednik" as a
   hand-written, link-only line.
6. `field_sensitivity` in `crime`, `designation`, `violence`: **no record chunks**; at most one hand-written *layer*
   chunk with its caveat and opt-in note (`sensitivity`). Today that is the 4 militia layers. The records live outside
   the CMS and stay out. Crime and designation answers are **county level only**, never a street address.
   `firearms` and `health` layers (policy tables, outbreak pins) are in, tagged, with caveats forced into answers.
7. Source `access_mode` in `link_only`, `manual_export`: **link-only chunk** (title, URL, credit; `link_only: true`).
   The composer may point at it but may not quote or summarize third-party content from it. This is how RadioReference
   (link), NSOPW (link) and any future SPLC or ADL manual export are treated: no scraped or generated records, no
   content, just a pointer. SPLC and ADL data is never imported into RAG.
8. `access_mode = candidate` (170 sources): **exclude**. Not live yet.
9. Licence unknown or unverified (`license` empty, `check-terms`, "Confirm the provider's terms", non-commercial notes,
   including EOX 2021, HealthMap, community ADS-B): the **catalog metadata** may be indexed, but nothing derived from
   that feed. Not an issue for the CMS seed (it stores catalog metadata, not feed content), but the rule fails closed
   when someone later adds feed-derived text.
10. `gs_license.field_commercial_use = FALSE`: **exclude from the `partner` (data-as-a-service) export** and flag in the
    answer ("non-commercial source").
11. Will's private calculator and nuke formulas: simulator **parameters** (`field_parameters`, `parameters`, `render_config`
    JSON, anything under `rings[].r` and `share`) are never read by the chunker. Only descriptive text is. The nuke
    material in the index is the public OTA (1979) and Glasstone and Dolan (1977) data already in the CMS (weapon
    names, yields, years, ring *labels*). Casualties stay **percent by distance**, never totals. Nothing beyond what
    PR #112 made public is added.
12. **AM/FM stations:** the 2,586 clusters come from a "saved station list" with no recorded licence
    (`static-amfm`, `license: ""`). Hold them back until an editor records the provenance (US stations are FCC public
    data; elsewhere unclear). This is the one corpus with a pending licence question, which is why §2.2 shows totals
    both ways.
13. Everything else eligible: **include**, with `credit_*` and `licence_id` resolved from the entity's layer and source.

### 4.4 How restrictions are enforced and proven

- The policy is one class (`RagPolicy`) with a table-driven PHPUnit-style test per rule, run by `drush php:script
  tests/rag/policy-test.php` like the other suites in `cms/tests/`.
- A **leak test** builds the real indexes from the seed and asserts: no chunk in `public` or `member` came from a
  `staff` page, a private bundle, an idea, a candidate source, a `free_tier_only` source or a blocked-sensitivity layer;
  every `link_only` chunk has no body text beyond title, URL and credit; no chunk text contains a parameter key.
- The **Content › RAG coverage** admin screen (a Next.js pane, per `ADMIN-UI-NEXTJS.md`) lists every entity as
  included or excluded **with the rule that decided it**, so an editor can see why a page is missing and nobody can add
  restricted material by accident.
- `RagPolicy::VERSION` is part of the chunk hash, so changing a rule re-evaluates everything at the next nightly run and
  removes newly forbidden chunks.

## 5. Retrieval and answer path

### 5.1 Endpoint (not JSON:API)

JSON:API stays read-only config for the app (resource model, include and sparse-fieldset recipes in `APP-API.md`). Search
is a different shape, so it gets a small custom endpoint.

`POST /api/rag/search` on the **app tier** (a route in `router.php`, separate branch and PR, since it touches
`globalstatus/**`), reading the exported file. The CMS gets the same contract at `/gs/rag/search` for the editor console
and for members, once sign-in exists.

```jsonc
// request
{ "q": "what's near me if the grid goes down", "lat": 35.84, "lon": -90.70, "radius_km": 80,
  "mode": "search",                 // "search" (cited cards) or "answer" (LLM, capped)
  "types": ["pin", "playlist", "stream", "wiki"], "k": 8 }

// response
{ "revision": "9f3c1a…", "index": "public", "as_of": "2026-12-04T19:15:00Z",
  "results": [
    { "id": "playlist:amfm-jonesboro-ar#0", "score": 0.81, "type": "playlist",
      "title": "Jonesboro, AR: AM/FM stations", "snippet": "…", "distance_km": 3.2,
      "link_only": false,
      "source": { "layer": "amfm", "label": "AM/FM stations", "licence": "…",
                  "credit_text": "…", "credit_url": "…", "deep_link": "/?layer=amfm&lat=…" } } ],
  "live": [ { "tool": "nearby_live", "layer": "outages", "as_of": "2026-12-04T19:10:00Z", "count": 2, "items": [] } ],
  "answer": { "text": "…", "citations": ["playlist:amfm-jonesboro-ar#0", "live:outages"] },
  "notices": ["Live items are from snapshots, not real-time."] }
```

### 5.2 Steps

1. **Validate and classify.** Length cap (300 characters), language check, reject empty; classify the intent
   (`nearby`, `explain`, `how-to`, `history`) with a few rules, no model needed.
2. **Policy gate on the query.** Refusal and redirect rules (§5.4) run before any retrieval.
3. **Retrieve.** §3.3: geo and tier filter, cosine plus keyword fusion, top 8 cards, de-duplicated per entity.
4. **Tools.** Only for the `nearby` intent and only the read-only tools in §3.4.
5. **Compose.** `search` mode returns cards and stops. `answer` mode sends a closed prompt (rules, retrieved chunks with
   ids, tool results with `as_of`) to the chat model and requires every sentence to cite an id. A post-check drops any
   sentence whose citation is missing or not in the retrieved set, and any URL not in the credit allow-list.
6. **Respond** with `credits` resolved from `credits.<h>.json`, plus the licence notice for any non-public-domain source.

### 5.3 Citations and attribution

Every result carries `source` resolved through the entity's layer, so the app can show the same credit line the layer
already shows and link to the layer's `credit_url`. The `deep_link` opens the layer or pin on the globe. The existing
`/attributions` page and the single licence acknowledgement stay the system of record; RAG does not invent credits.

### 5.4 Guardrails

- **Grounded only.** No retrieved support means "I don't have that in Global Status data" plus the nearest layers.
- **Not a warning system.** Every answer that mentions hazards ends with the standing line (call local emergency
  services; check weather.gov and local authorities).
- **No uplift, no targeting.** Refuse requests for how to make, acquire or deploy chemical, biological or nuclear
  weapons, and "where should an attack hit" framing. Simulator answers stay educational and keep their disclaimer;
  casualties stay percentages by distance.
- **People and addresses.** Refuse locating private individuals. Sex-offender questions get the NSOPW link and nothing
  else. Designation and crime answers are county level only, carry their caveat, and need the layer's opt-in.
- **Untrusted text.** Wiki bodies, provider names and any community-fed text are *data*: wrapped in delimiters,
  stripped of instructions, and unable to call tools or change rules. Tools are an allow-list of read-only functions
  with validated arguments (lat, lon, radius and layer keys from the catalog).
- **No secrets, no PII in prompts.** Only the query words and the coordinates' *derived* geohash-5 go to a vendor
  (and the coordinates are not needed by it). No IP is stored (`gs_analytics_event` has none); session identity is
  the existing daily-salted hash.
- **Evaluation.** A golden set of about 100 queries, each with expected citations, plus red-team prompts. Gate: recall@8
  ≥ 0.85 on retrieval, 100% on leak and refusal tests, and every answer sentence cited.

### 5.5 Rate limits and cost control

| Limit | Free (anonymous) | Member |
|---|---:|---:|
| `search` (retrieval only) | 30 per hour per session hash | 120 per hour |
| `answer` (LLM) | 5 per day | 50 per day |
| Query length | 300 characters | 300 characters |

Implemented with an APCu token bucket in the route (APCu is already enabled in `docker/php.ini`; FrankenPHP's Caddy has
no rate-limit module compiled in). Also: a **global daily dollar ceiling** stored in Drupal
(`gs_core.settings:rag.daily_budget_usd`, exported in `runtime.<h>.json`); when it is hit, `answer` falls back to
`search` automatically. Result cache keyed by `hash(normalized query, geohash5, index, revision)` for 10 minutes;
live-tool results use the snapshot ttl. `feature_flags.rag_enabled` and `rag_answers_enabled` are the kill switches.

## 6. Hosting on what exists, and what needs Lee's yes

| Piece | Where | New Fly resource? |
|---|---|---|
| Chunking, policy, queue, admin screens, export | `globalstatus-cms-stage` (existing machine, SQLite, `/data`) | No |
| Vectors and chunk file (~7 to 9 MB raw, about 2 to 3 MB gzip, int8 384-d: 2.9 MB) | `public://gs-export/api/v1/` then mirrored to the app volume | No. The export is currently 2.7 MB raw, so this roughly triples it; the 1 GB CMS volume and `gsa_data` have room |
| Search endpoint, rate limit, tools | `globalstatus-stage` (always on, FrankenPHP) | No |
| Embedding (local) | this box or Lee's Mac, vectors imported with `drush` | No |
| Embedding (hosted) | Vendor API from the CMS machine (outbound HTTPS) | No, but **needs a key** |
| Browser-side query embedding (optional) | Visitor's device | No |

Retrieval cost on the app machine, estimated and to be measured in S3: brute-force over every chunk is 7,602 × 384 =
2.9 M multiply-adds, tens of milliseconds in PHP and well under 10 ms in browser JavaScript; with the geo pre-filter it
is a few hundred vectors. Vectors are kept in APCu per revision so the file is parsed once, not per request.

Size of the vector data by choice of model: 384-d int8 **2.9 MB**, float32 11.7 MB; 768-d int8 5.8 MB, float32 23.4 MB;
1,536-d int8 11.7 MB, float32 46.7 MB. Pick 384 to 512 dimensions and int8.

Why not run search inside Drupal on the CMS machine? It auto-stops (a cold start of a few seconds), has 25 concurrent
requests soft limit, and breaks the rule that visitors never wait on Drupal. The CMS endpoint is for editors and, later,
authenticated members.

### What needs Lee's explicit yes

1. **Any embedding or chat API key** (OpenAI, Voyage, Mistral, Google, other) and which vendor. Including the Gemini or
   Voyage *free* tiers (both need a signup).
2. **The answer-generation model, and the daily dollar ceiling** (§5.5).
3. **More memory** for either machine, if the spike shows PHP workers need it: 512 MB to 1 GB is **about +$3.01/month
   per always-on machine** at Fly's published iad prices (512 MB $3.69, 1 GB $6.70; dfw may differ), less on the
   auto-stopping CMS machine.
4. **Any new Fly app, machine, volume, IP or Postgres** (Qdrant, Typesense, Managed Postgres from $4/month, an extra
   volume at $0.15/GB/month). Not needed in the recommended design.
5. **Moving the CMS database to Postgres** (a separate decision that would also unlock pgvector).
6. **Installing `drupal/ai` and a provider** on staging and redeploying `globalstatus-cms-stage` (redeploys of existing
   apps are already authorized; new modules and composer additions are what to confirm because the image grows).
7. **Any work on the app tier** (`globalstatus/**` route, flags). This is a PR to Lee's fork; Will's code is untouched
   and nothing merges into `feat/globalstatus-prod`.
8. **Confirming the AM/FM provenance** before those 2,586 clusters go in, and deciding whether designation layers get a
   caveat-only chunk or nothing.
9. **Opening RAG to the public** (prod promotion) and the tier rules for `member`.

## 7. Risks and unknowns

| Risk | Mitigation |
|---|---|
| `ai_search` and `sqlite-vec` are alpha / pre-v1 and the SQLite provider concatenates SQL | Not on the public path in this design. If adopted for staff Q&A, security-review the provider first |
| Loading a SQLite extension may not work in the FrankenPHP Alpine image | Only matters for option A; spike S2 checks it |
| Local model query embedding is not available server-side on 512 MB | Hosted query embedding (cents) or browser-side embedding |
| Embedding vendors see query words | Strip coordinates, no PII, paid tier only, same-model local fallback |
| Hallucinated or uncited claims | Closed prompt, per-sentence citation check, retrieval-only default |
| Prompt injection through community or wiki text | Data delimiters, no tool authority from content, read-only tools |
| Licence drift (a new source added with unclear terms) | Default-deny allow-list, fail-closed licence rule, leak test in the suite |
| Stale answers presented as current | Live data only through tools with `as_of`; index carries no live state |
| Index grows past what PHP brute force handles (about 100k chunks, or p95 over 150 ms) | Trigger to adopt Qdrant (Apache-2.0, native geo) as a new Fly app, with Lee's yes |
| Token counts are estimates (±20%) | Costs are pennies; recheck with the real tokenizer in S1 |
| Not verified | sqlite-vec loading under FrankenPHP; Typesense module vector/geo support; real local embedding speed; PHP retrieval latency; the ONNX hosting repo for browser embedding |

## 8. Spikes before any build (phase 0, no deploy)

| # | Question | Output |
|---|---|---|
| S1 | How fast is local `bge-small` and `nomic` on the box, and what is the real token count? | Numbers replacing the estimates in §2 |
| S2 | Does `sqlite-vec` load in our FrankenPHP Alpine image (local Docker only)? | Yes/no, kept only to decide whether option A stays on the table |
| S3 | PHP brute-force latency over 7.6k × 384 int8 with and without geo pre-filter | p50 and p95 on a 512 MB container |
| S4 | Recall@8 of local vs hosted on 100 golden queries | A model choice backed by data |
| S5 | `composer require drupal/ai` footprint on the image, in a scratch container | Added MB and packages |

## 9. Phased plan and recommendation

Gitflow as agreed: one feature per branch from `stage/cms` (or `stage/globalstatus` for app code), unit tests plus
Playwright per change, release, then stage, then master. Never merge into `feat/globalstatus-prod`; nothing in
`.github/workflows` changes in any phase (CI for the eval harness would be its own approved PR).

| Phase | Branch | Delivers | Tests | Needs yes? |
|---|---|---|---|---|
| 0 | `feat/cms-rag-design` (this PR) | This document and the corpus counter | `rag_corpus_estimate.py` runs clean | No |
| 0b | `feat/cms-rag-spike` | Spikes S1 to S5, a report in `docs/` | Scripted, reproducible | No (local only) |
| 1 | `feat/cms-rag-policy` | `gs_rag` module: allow-list, `RagPolicy`, chunker, chunk table, `drush gs:rag:preview`, **RAG coverage** admin screen (Next.js pane) | Policy matrix, leak test, golden chunk snapshots, Playwright on the coverage screen | No (no embeddings) |
| 2 | `feat/cms-rag-embed-export` | `EmbedderInterface`, adapter for `drupal/ai` providers, offline-file embedder, hash-based incremental queue, nightly reconcile, `rag.<h>.json` + vector file in the export with schema | Export test against schema, idempotence (re-run embeds nothing), model-swap test | Key only if a hosted embedder is chosen; `drupal/ai` install |
| 3 | `feat/app-rag-search` (app tier) | `/api/rag/search` route: geo prefilter, cosine plus keyword fusion, APCu rate limit and cache, tools (`nearby_live`, `infra_near`, `layer_status`), `rag_enabled` flag. Retrieval only | PHP unit for geo, ranking, limits; Playwright "Ask" panel; golden-query eval | App PR to Lee's fork, RUCKUS review |
| 4 | `feat/app-rag-answer` | LLM answers with closed prompt, citation check, refusals, daily budget, kill switch | Red-team suite, refusal and citation assertions, spend-cap test | **Yes**: model, key, ceiling |
| 5 | `feat/cms-rag-member-index` | `member` index and authenticated endpoint after app sign-in (`simple_oauth`) and tier gating | Tier matrix, leak test for `member` | After sign-in and gating exist |
| 6 | `feat/cms-rag-staff-and-more` | Staff-only index and editor "Ask" console (re-evaluate `ai_search` when stable), browser-side embedding, translations, `grid_targets`, embeddable cited-answers snippet for newsrooms | Per feature | Per feature |

**Recommended stack, in one line:** Drupal 11 + custom `gs_rag` (chunker, policy, hash-incremental embedding) + `drupal/ai`
1.5.x for the embedding-provider layer + static hashed `rag` export + exact pre-filtered brute-force search on the
existing app tier + tool calls for live data. Prototype with local `bge-small-en-v1.5`; production embedding provider
is Lee's choice. Retrieval-only first, capped LLM answers second.

**Triggers to revisit:** more than about 100k chunks, p95 retrieval over 150 ms, a need for member-private retrieval at
volume (move that index behind Qdrant or pgvector), or `ai_search` reaching a stable 2.x release with a vector provider that
does not need a loadable extension.

## Appendix A. Reproduce the counts

```bash
python3 cms/scripts/rag_corpus_estimate.py          # table
python3 cms/scripts/rag_corpus_estimate.py --json   # for scripts
```

Read-only; no network, no keys. The include and exclude rules in the script mirror §4.3 and must be kept in step.

## Appendix B. Sources checked on Dec 4, 2026

- Drupal AI: https://www.drupal.org/project/ai (releases, submodules, VDB list)
- AI Search: https://www.drupal.org/project/ai_search
- VDB providers: https://www.drupal.org/project/ai_vdb_provider_sqlite, `_postgres`, `_qdrant`, `_milvus`, `_mariadb`, `_opensearch`
- Search API Typesense: https://www.drupal.org/project/search_api_typesense; Search API Location: https://www.drupal.org/project/search_api_location
- Providers: https://www.drupal.org/project/ai_provider_openai, `ai_provider_openai_compatible`, `ai_provider_ollama`, `ai_provider_litellm`, `ai_provider_huggingface`; Key: https://www.drupal.org/project/key
- sqlite-vec: https://github.com/asg017/sqlite-vec (Apache-2.0 on the repo, MIT/Apache-2.0 per the author; v0.1.6 added metadata columns)
- Provider source read: https://git.drupalcode.org/project/ai_vdb_provider_sqlite
- Pricing: https://developers.openai.com/api/docs/pricing, https://docs.voyageai.com/docs/pricing, https://aistudio.google.com/docs/pricing, https://docs.mistral.ai/inference/pricing, https://fly.io/docs/about/pricing/
- Models: https://huggingface.co/Qwen/Qwen3-Embedding-0.6B and the model cards for `BAAI/bge-small-en-v1.5` and `nomic-ai/nomic-embed-text-v1.5`
- In this repo: `cms/docs/DATA-MODEL.md`, `APP-API.md`, `DATA-AUDIT.md` (§2d link-only and manual-only policy), `STACK-EVALUATION.md`, `FLY-DEPLOY.md`; `cms/fly.toml`; `cms/docker/settings.php`; `gs_privacy` (`Privacy.php`, node grants); the seed files under `cms/web/modules/custom/*/seed/`

---

## Phase 1 as built (retrieval only, search-only results)

Decided with Lee: start with search-only results using the free local model. No chat model, no
generated answers, no API keys, no new Fly resources.

**What shipped**

| Piece | Where | Notes |
|---|---|---|
| `gs_rag` module | `cms/web/modules/custom/gs_rag/` | Default-deny allow-list (`RagPolicy::ALLOWED`), Drupal anonymous `access('view')` check, chunks with context headers, xxh128 changed-chunk hashing, coverage screen at `/admin/reports/gs-rag`, drush `gs:rag:build`, `gs:rag:status`, `gs:rag:import-vectors`. Enabled by `gs_core_update_11016`. |
| Public export | `rag` and `rag-vectors` next to `/api/v1` | Hashed JSON, schemas in `gs_core/schema/`. Vectors are int8, base64 inside JSON (the app mirror only accepts `.json`). |
| Embeddings | `cms/scripts/rag/embed.py` on the box | bge-small-en-v1.5 (MIT), int8 ONNX, pinned by sha256 in `model.lock.json`. Reads the public export, embeds only chunks whose hash has no vector, `push-vectors.sh` uploads the delta and runs the import. **No `drupal/ai`.** |
| Search | `deploy/frankenphp/rag/` on the app tier | Python sidecar on 127.0.0.1:8791, proxied at `/api/rag/*`. Dense cosine + BM25 + RRF, exact geo filter (city radius 80 km, state polygon), tier filter, source-layer citations. Static `infra_near` for hospitals, fire, police, sheriff tiles. Live "as of" summary only for layers whose poller snapshot already exists under `data/`. |
| Page | `globalstatus/rag-search.html` | Standalone; `index.html` is untouched. |

**Query embedding: server-side sidecar versus browser ONNX versus PHP**

- *Sidecar (chosen).* One 34 MB int8 model on the server, nothing for the visitor to download, works
  in CarPlay and Android Auto. Cost: Alpine `python3 py3-numpy py3-onnxruntime` in the image and
  about 145 MB RSS while active (39 MB idle). The process loads everything on the first query, exits
  after 10 minutes idle (exit 75, `start.sh` restarts it empty because musl never returns heap),
  and answers keyword-only if `MemAvailable` is under 110 MB.
- *Browser ONNX.* About 45 MB first download per device and no support in the in-car shells. Kept as
  a later option for the web app.
- *PHP.* No ONNX runtime and no APCu in the app image.

**Measured** (Docker, Alpine, 512 MB, 1 CPU): cold first query 0.4 s; warm p50 20 ms, p95 80 ms at
about 109 q/s with 4 clients. Index: 4,164 chunks; `rag` 2.5 MB (428 KB gz), `rag-vectors` 2.2 MB
(1.3 MB gz). CMS build 4 s and 80 MB peak; embedding 4,156 chunks takes 22 s on 2 box threads.

**Rules actually enforced** (every one has a reason code on the coverage screen)

- Allow-list only: layers, sources, providers, pins, simulators (catalog, `zone_text` of rings,
  stages and steps; never parameters, radii, shares, deaths, infections, cohorts or CFR), sim
  places, blast zones, public help articles, alert categories, streams (link-only cards).
- Left out: unpublished, staff audience, anything anonymous cannot view, candidate sources, link-only
  and manual-export sources, free-tier-only sources (GPL borders), designator providers, layers with
  `designation` sensitivity (militia layers) and any layer that reads an excluded source, ideas,
  landing pages, wiki pages (the `pyrateradio` space and all staff pages), playlists (AM/FM clusters,
  held for unknown provenance), the `amfm` layer, and streams with no public layer.
- Belt and braces: any chunk that names SPLC, ADL, Broadcastify, RadioReference, NSOPW, GADM or
  historical-basemaps is dropped (`deny_term`), whatever the structured rules said.
- `tests/rag/rag-test.php` (leak test) runs in `scripts/admin-theme-test.sh`.

**Leftovers**

- Re-embedding is manual: run `embed.py` then `push-vectors.sh` after content changes. Until then new
  or edited chunks are keyword-searchable only. No routine was built.
- The hospitals, fire, police and sheriff layers have no credit or licence recorded in the CMS, so
  their cards say "credit: see the layer". Fill `field_credit` and a source on those layers.
- Scanner streams (611) and the AM/FM clusters stay held until their provenance is settled.
- `infra_near` reads the static tiles; it is not live data.
