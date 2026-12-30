# Feature-drop signal pipeline

Watches Will Casey's prod branch (`origin/feat/globalstatus-prod`) and turns each new commit or PR merge into a structured **feature-drop signal** for the Global Status marketing stack. It only ingests, classifies, lists and drafts. **Nothing is posted, emailed or published automatically**; every draft waits for Lee's approval.

## Flow

```
GitHub lquessenberry/downtime-checker  feat/globalstatus-prod
   │  (a) routine: git fetch + cursor      (b) routine passes GitHub push/PR event JSON
   │  (c) optional GitHub repo webhook ─────────────► CMS POST /api/feature-drops/github
   ▼                                                   (X-Hub-Signature-256; records a
scripts/feature-drop/watch.mjs                          pending_classification placeholder)
   │  first-parent walk: PR merge commit OR squash commit = one unit
   ▼
lib/classify.mjs   changed files + diff + sites/site-layers.json delta + message
   │  apps (9 domains) · kind (new_layer / new_feature / data_source / ui_ux / internal_chore)
   │  layer names + toggle ids · PR · SHA · author · time · brand routing
   ▼
lib/guardrails.mjs  blocks OSINT / NUKEMAP / invented claims / unverified "free" /
   │                addresses / race targeting; keeps PyrateRadio; edgy → QuietEarth or drip
   ▼
sinks
   ├─ /workspace/feature-drop-signals/signals.jsonl, signals/<sha>.json, CHANGELOG.md, state.json
   ├─ CMS POST /api/feature-drops/ingest (X-GS-Signature HMAC)
   │     └─ table gs_feature_drop → /admin/marketing/feature-drops (+ /feature-drops), GET /api/feature-drops
   │     └─ unpublished gs_content_item drafts (X + newsletter) in the content calendar review queue
   └─ optional fan-out (fanout.example.json), dry-run by default
```

## Commands

```sh
# one-time: set the cursor at the current head without emitting
node scripts/feature-drop/watch.mjs --fetch --init

# normal run (routine): fetch and process everything new since the cursor
scripts/feature-drop/run-on-event.sh

# event run: a GitHub push or pull_request payload saved to a file
scripts/feature-drop/run-on-event.sh /path/to/event.json

# replay specific commits (still idempotent unless --force)
node scripts/feature-drop/watch.mjs --sha e74dc463 --sha b594e8a0

# preview
node scripts/feature-drop/watch.mjs --backfill 10 --dry-run
```

CMS delivery happens when `FEATURE_DROP_CMS_URL` and a secret (`FEATURE_DROP_INGEST_SECRET_FILE` or `FEATURE_DROP_INGEST_SECRET`) are set, or when `$FEATURE_DROP_OUT/cms-url` and `$FEATURE_DROP_OUT/.ingest-secret` exist (used by `run-on-event.sh`).

State: `state.json` holds `cursor` (last processed head) and `processed` (every emitted SHA). Re-running never emits a commit twice. A lock file prevents overlapping runs.

## CMS secrets

On the CMS host, either set env vars `FEATURE_DROP_INGEST_SECRET` / `FEATURE_DROP_GITHUB_SECRET`, or put the secrets in files on the private volume:
`/data/private/feature-drop-ingest.secret` and `/data/private/feature-drop-github.secret`. With no secret configured the endpoints answer 503.

## Tests

```sh
node --test scripts/feature-drop/test/pipeline.test.mjs      # classifier, guardrails, cursor, events, HMAC
cd cms && php tests/feature-drops/guardrails-test.php        # server-side guardrails + HMAC verification
```
