# Deploy checks, smoke tests, and rollback

These scripts are the CI entry points. Do not add GitHub workflow files for them
until Lee asks. Nothing in this document deploys by itself.

## Pre-deploy

```bash
cd cms && composer install --no-dev
DRUPAL_SQLITE_PATH=/path/to/gs.sqlite php scripts/predeploy-cms-check.php
php cms/tests/ops/readiness-config-test.php
php cms/tests/ops/public-seo-test.php
DRUPAL_SQLITE_PATH=/path/to/gs.sqlite php cms/tests/ops/readyz-boot-test.php
php cms/tests/cache-headers/proxy-config-test.php
php cms/tests/go-redirect/redirect-unit.php
cd cms/wiki-front && npm ci && npm test && npm run build
python3 scripts/smoke-live-domains.py --offline-config
python3 cms/tests/ops/gsapp-live-baseline-test.py
python3 cms/tests/ops/persist-gsapp-machine-test.py
python3 scripts/nginx-t-gsapp.py
python3 scripts/persist-gsapp-machine.py --all
```

Fly's repeating CMS check stays on `/healthz.php`. `/readyz.php` boots Drupal and
is for the pre-deploy step only. It fails if the expected database is missing
and logs exception details instead of returning them.

## After an approved deploy

```bash
python3 scripts/smoke-live-domains.py --live
curl -fsS https://globalstatus-cms-stage.fly.dev/healthz.php
DRUPAL_SQLITE_PATH=/data/db/gs.sqlite php /app/web/readyz.php
```

## Live gsapp machines

Live apps are Alpine/nginx, root `/usr/share/nginx/html`, `/entrypoint.sh`,
`php83`. Persist nginx and landings with:

```bash
python3 scripts/persist-gsapp-machine.py globalstatus.app
# only after Lee approves:
GS_ALLOW_FLY_UPDATE=1 python3 scripts/persist-gsapp-machine.py globalstatus.app --apply
```

The script is dry-run by default, fails if it cannot read the current machine,
and preserves every existing machine file, including landing media and visuals.
After `--apply` it re-reads the machine and fails if any file disappeared.
Keep BusyBox `crond` and the existing crontabs on globalstatus, noglobe, and
bigfoot. Volume apps keep nginx in the image. `nginx.gsa.conf` is for
`globalstatus-stage` only.

## Indexing switch

`GS_PUBLIC_INDEX` defaults to `0`. Staging hosts, login, and staff pages stay
noindex. Set `GS_PUBLIC_INDEX=1` only after Lee approves live wiki/news indexing.

## Cost

`cms/fly.toml` keeps auto-stop (`auto_stop_machines = 'stop'`,
`min_machines_running = 0`) so this change does not raise hosting cost.
Keeping `globalstatus-cms-stage` always on is an option for Lee: it uses the
existing 512 MB machine and `cms/docs/FLY-DEPLOY.md` estimates about
$3.90/month always-on versus about $0.60/month with auto-stop. Always-on would
avoid idle 502s while the CMS serves the nine live domains. No new machine,
volume, IP, or RAM is added.

## Rollback

```bash
scripts/rollback-fly.sh globalstatus-cms-stage
# only after Lee approves:
GS_ALLOW_ROLLBACK=1 scripts/rollback-fly.sh globalstatus-cms-stage
```
