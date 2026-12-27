# Deploy checks, smoke tests, and rollback

These scripts are the CI entry points. Do not add GitHub workflow files for them
until Lee asks. Nothing in this document deploys by itself.

## Pre-deploy

```bash
cd cms && composer install --no-dev
php scripts/predeploy-cms-check.php
php cms/tests/ops/readiness-config-test.php
php cms/tests/cache-headers/proxy-config-test.php
php cms/tests/go-redirect/redirect-unit.php
cd cms/wiki-front && npm ci && npm test && npm run build
python3 scripts/smoke-live-domains.py --offline-config
```

`scripts/predeploy-cms-check.php` fails if `PrivateCacheSubscriber` imports the
nonexistent `RequestPolicy\KillSwitch` class. When `DRUPAL_SQLITE_PATH` points at
an installed database, it also boots Drupal through `/readyz.php`.

## After an approved deploy

```bash
python3 scripts/smoke-live-domains.py
curl -fsS https://globalstatus-cms-stage.fly.dev/readyz.php
```

`/healthz.php` only checks PHP and SQLite. Fly should check `/readyz.php`, which
boots Drupal and instantiates `gs_auth.private_cache_subscriber`.

## Landing persistence

Live landing and methodology pages currently live in Fly machine files. After
editing `deploy/gsapp-landings/<domain>/`:

```bash
python3 scripts/persist-landing-files.py globalstatus.app
```

Pass those `--file-local` paths on the next approved machine update, or bake the
same files into the image. Do not copy them only onto the ephemeral root disk.

## Rollback

```bash
scripts/rollback-fly.sh globalstatus-cms-stage
# only after Lee approves:
GS_ALLOW_ROLLBACK=1 scripts/rollback-fly.sh globalstatus-cms-stage
```

## Risks

- `globalstatus-cms-stage` still serves all nine live domains. Keeping that
  machine awake reduces idle 502s and uses the existing 512 MB machine.
- Live nginx on the nine apps is still the currently deployed config until an
  approved machine/image update. Repo config alone does not change production.
- `/news` and `/api/gs-search` stay broken on live hosts until that nginx update.
- Brand sitemap 500s need the Drupal field-safety and digest sitemap hooks on
  the CMS image, plus nginx proxying `/sitemap.xml`.
