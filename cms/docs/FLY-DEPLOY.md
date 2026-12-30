# Fly environment for the Global Status CMS

Status: **created Sun Nov 29, 2026, ~6:35–6:45 PM CT, with Lee's approval (t118s719)** for exactly the
§4 plan. Live at https://globalstatus-cms-stage.fly.dev.

| Resource | ID | Notes |
| --- | --- | --- |
| App | `globalstatus-cms-stage` (org `personal`) | |
| Volume | `vol_r7yk8x2289ppdygr` (`gs_cms_data`, 1 GB, dfw, encrypted, 14-day scheduled snapshots) | |
| Machine | `8279e6c7919548` (shared-cpu-1x, 512 MB, dfw, auto-stop, min 0) | |
| Secret | `DRUPAL_HASH_SALT` | generated inline, never printed |
| IPs | shared IPv4 + dedicated IPv6 (both free; flyctl adds them on first deploy) | no dedicated IPv4 |

The one-time admin login link from the first install is stored on the box at
`~/.geo-keys/cms-stage-login.txt` (chmod 600). It expires after first use. Get a new one with
`flyctl ssh console -a globalstatus-cms-stage -u app -C "drush user:login --uri=https://globalstatus-cms-stage.fly.dev"`.

Anything beyond these resources (dedicated IPv4, Postgres, buckets, more machines or volumes) still needs
Lee's explicit yes.

Prepared Sun Nov 29, 2026 (America/Chicago). Checked read-only with `flyctl status -a globalstatus-stage`:
staging runs one `shared-cpu-1x` machine in **dfw** (Dallas) under the `personal` org, so the CMS uses
`dfw` and `personal` too.

## 1. What gets deployed

| Piece | File | Notes |
| --- | --- | --- |
| Image | `cms/Dockerfile` | `dunglas/frankenphp:1-php8.4-alpine` (same base as globalstatus-stage), `composer install --no-dev`, opcache with `validate_timestamps=0`, APCu, runs as uid 10001 |
| Web server | `cms/docker/Caddyfile` | FrankenPHP `php_server`, zstd/br/gzip, blocks dotfiles, YAML, Twig, vendor, `install.php`, `update.php`, PHP in files |
| Settings | `cms/docker/settings.php` → `web/sites/default/settings.php` (read-only in the image) | All values come from env/secrets. JSON:API is forced read-only in code |
| Health | `/healthz` (Caddy, no PHP) and `/healthz.php` (PHP + DB `SELECT 1`) | Fly checks `/healthz.php`. It returns 200 before the first install and 503 only if a configured DB can't be reached |
| Boot | `cms/docker/start.sh` | Creates `/data/*` on a fresh volume. If the site is installed **and the image changed since the last boot** (`FLY_IMAGE_REF` vs `/data/.gs-booted-image`): backup, `drush updatedb`, `drush cr`. A plain wake from auto-stop skips them (about 1 s instead of ~18 s); set `DRUPAL_FORCE_UPDATES=1` to force. Then drops to user `app` |
| First install | `gs-cms-first-install` (`cms/docker/first-install.sh`) | site:install, enable gs_core, seed migrations, anonymous read access, backup, one-time login link. It won't run twice |
| Backups | `gs-backup` (`cms/docker/backup.sh`) | `sqlite3 .backup` (safe while running) → `/data/backups/*.sqlite.gz`, keeps 7 |
| Fly config | `cms/fly.toml` | app `globalstatus-cms-stage`, `dfw`, auto stop/start, `min_machines_running = 0`, `shared-cpu-1x` 512 MB, volume `gs_cms_data` at `/data` (1 GB, 14-day snapshots) |

The volume holds everything that persists: `/data/db/gs.sqlite`, `/data/files` (where
`web/sites/default/files` symlinks), `/data/private` and `/data/backups`.

### Env and secret names (never values)

| Name | Kind | Value source |
| --- | --- | --- |
| `DRUPAL_HASH_SALT` | **Fly secret** | generated inline with `openssl rand`, never printed |
| `DATABASE_URL` | **Fly secret**, only if `DB_DRIVER=pgsql` | from MPG/Neon when that option is chosen |
| `DB_DRIVER` | env (`fly.toml`) | `sqlite` |
| `DRUPAL_SQLITE_PATH` | env | `/data/db/gs.sqlite` |
| `DRUPAL_PRIVATE_PATH` | env | `/data/private` |
| `DRUPAL_TRUSTED_HOSTS` | env | `^globalstatus-cms-stage\.fly\.dev$` |
| `DRUPAL_ENV` | env | `stage` |
| `DRUPAL_RUN_UPDATES` | env | `1` (run `updatedb` on boot) |

### Hot path

globalstatus.app and the poller never call this CMS for each visitor. They read the static export
(`docs/DATA-MODEL.md` §5), which is why the machine can sleep. JSON:API is read-only by config, forced
again in `settings.php`, and POST returns 405. Anonymous JSON:API responses carry
`Cache-Control: public, max-age=300, stale-while-revalidate=600`.

### Keepalive during deploy boot

On Fly (`FLY_APP_NAME` set), when the image or tier settings changed since the last boot, `cms/docker/start.sh` starts a background keepalive before the pre-deploy backup. It requests `https://${FLY_APP_NAME}.fly.dev/livez.php` about every 20 seconds through the public Fly Proxy, using `curl` or `wget` with a short timeout, so the machine stays awake through backup, database updates and cache rebuilds. It stops before the web server starts or if boot fails, and it never runs for more than 30 minutes. Normal fast wakes and local Docker do not start it. Fly auto-stop remains enabled with `min_machines_running = 0`, so the CMS still stops when dormant.

During the same keepalive window, `cms/docker/start.sh` runs a temporary PHP server as the `app` user on port 8080, the `internal_port` of the Fly HTTP service (using `PORT` when set, as Caddy does). It listens on `[::]` for IPv4 and IPv6, with separate listeners if the system requires IPv6-only sockets and an IPv4 fallback when IPv6 is unavailable. This gives Fly Proxy, which connects over private IPv6, a server to connect to before FrankenPHP starts. `cms/docker/boot-router.php` returns 200 `booting` for `/livez.php`; every other path returns 503 with `Retry-After: 30` and `X-Robots-Tag: noindex`, without booting Drupal or serving files. Keepalive requests are held for 2 seconds. The temporary server is stopped and its port released before FrankenPHP starts, on boot failure or termination, and when the 30-minute cap expires.

Fly's [long-running tasks guide](https://docs.fly.io/blueprints/long-running-tasks) warns that self-pings are not reliable: its test found that a successful request every 60 seconds to the machine's own `fly.dev` hostname did not prevent autostop. Fly Proxy evaluates load periodically and cannot see background work inside the machine. The temporary listener lets these requests reach the machine, but it does not guarantee that Fly will keep the machine running. Check the logs on the next staging deployment.

## 2. Database decision

| Option | Monthly cost | Pros | Cons |
| --- | --- | --- | --- |
| **SQLite on the Fly volume (recommended now)** | ~$0.15 for the 1 GB volume (snapshots free under 10 GB) | Cheapest. No network hop. Nothing new to sign up for. Works with machines that sleep. Tested locally end to end | One machine only (a volume attaches to one machine). Writes are serialized. That's fine for a few editors and a read-only API. Fly volumes are single-host, so backups matter |
| Fly Managed Postgres, Developer plan | $4.00 (two-node cluster, ≤5 GB, 20 connections) | Same region and private network. Managed backups. Allows more than one CMS machine | +$4/mo. A new resource and a new bill line. Overkill for stage |
| Neon Free | $0 | Branching (good for multidev later). 1 GB per project. Scales to zero | New account signup. Cross-provider latency from dfw. Compute suspends after 5 min idle (cold queries). 100 CU-hours/month cap |
| Supabase Free | $0 | 500 MB. Familiar dashboard | New signup. **Pauses after 1 week of low activity**, which a sleepy CMS would hit. 2 projects max |

**Recommendation:** use SQLite on the volume for `globalstatus-cms-stage`. Move to Fly MPG Developer
($4/mo) when the CMS becomes production with several editors or needs more than one machine. The code
switch is `DB_DRIVER=pgsql` plus a `DATABASE_URL` secret; `settings.php` and `healthz.php` already handle it.

**Backups for SQLite:**
1. Fly volume snapshots run daily, kept 14 days (`snapshot_retention = 14`). The first 10 GB of
   snapshots each month are free.
2. `gs-backup` writes a consistent copy before every boot-time update, after first install, and on
   demand, keeping 7 copies in `/data/backups`. A plain file copy of a live SQLite DB can be torn, so
   `gs-backup` uses `sqlite3 .backup`.
3. Off-Fly copy: `flyctl ssh sftp get /data/backups/<file> -a globalstatus-cms-stage` to Lee's Mac
   (manual for now). Litestream to Tigris would make this continuous, but it's a new resource, so it
   waits for a yes.
4. Content is also rebuildable: the seed migrations recreate the catalog from the repo. Only hand edits
   made in Drupal need backups.

## 3. Cost estimate

Source: Fly.io resource pricing, https://fly.io/docs/about/pricing/ (read Nov 29, 2026). Machine prices
on that page are for `iad`/`ewr`, the cheapest regions; `dfw` may be slightly higher.

| Item | Rate | Stage estimate |
| --- | --- | --- |
| `shared-cpu-1x` 512 MB machine, started | $3.69 / 30 days always-on, billed per second | ~60 h/month of editor use → **~$0.31** |
| Stopped machine rootfs | $0.15/GB/month | image ~0.45 GB → **~$0.07** |
| Volume `gs_cms_data` 1 GB | $0.15/GB/month provisioned | **$0.15** |
| Volume snapshots | $0.08/GB/month, first 10 GB free | **$0.00** |
| Shared IPv4, IPv6, `*.fly.dev` cert | free (first 10 certs free) | **$0.00** |
| Egress | $0.02/GB North America | **< $0.05** |
| **Total (auto-stop, SQLite)** | | **≈ $0.60/month** |
| Same, machine always on (`min_machines_running = 1`) | | ≈ $3.90/month. Optional for Lee; `cms/fly.toml` keeps auto-stop so this PR does not raise cost. |
| + Fly MPG Developer, if chosen | $4.00/month | ≈ $4.60–$7.90/month |

The `personal` org is on the Free plan with $5 of usage each month (same page). globalstatus-stage
(always-on, 512 MB) and other personal apps already draw from that $5, so the CMS may push the org into
paid usage. Not adding a dedicated IPv4 saves $2/month.

## 4. Commands for Lee's approval (run from `cms/` in the worktree)

These are the exact resource-creating steps, in order. **None have been run.**

```bash
cd /workspace/gs-drupal-cms/cms
export PATH="$HOME/.fly/bin:$PATH"

# 1. Create the app (no machines yet, no dedicated IPv4).
flyctl apps create globalstatus-cms-stage --org personal

# 2. Create the 1 GB volume in dfw with 14-day daily snapshots.
flyctl volumes create gs_cms_data --app globalstatus-cms-stage --region dfw --size 1 \
  --snapshot-retention 14 --yes

# 3. Set the one secret (value generated here, never printed or committed).
flyctl secrets set --app globalstatus-cms-stage --stage \
  DRUPAL_HASH_SALT="$(openssl rand -hex 48)"

# 4. Build and deploy one machine (no HA pair: SQLite = one machine).
#    The Depot remote builder timed out on Nov 29, so the image was built with local docker instead:
flyctl deploy -c fly.toml --ha=false --local-only

# 5. First install + seed + one-time admin login link (link printed once; don't paste it in chat).
flyctl ssh console -a globalstatus-cms-stage -u app -C gs-cms-first-install

# 6. Verify.
curl -fsS https://globalstatus-cms-stage.fly.dev/healthz.php
curl -fsS -o /dev/null -w '%{http_code}\n' 'https://globalstatus-cms-stage.fly.dev/jsonapi/layer?page[limit]=1'
```

Later deploys: `flyctl deploy -c fly.toml --ha=false` (add `--local-only` if the remote builder times out). The first boot of a new image runs a backup, then `updatedb` and `cr`; later wakes skip them. Seed changes: `drush migrate:import --group=gs_seed` (never `--update`, it overwrites edits), then any new groups the release adds (`gs_wiring`, `gs_billing`, …) the same way, then `drush php:script scripts/drush/backfill-empty.php`, then `drush gs:export`.

### Rollback

```bash
flyctl releases -a globalstatus-cms-stage --image            # find the previous image tag
flyctl deploy -c fly.toml --image registry.fly.io/globalstatus-cms-stage:<previous-tag> --ha=false
# Database back to a gs-backup copy (stop traffic first):
flyctl ssh console -a globalstatus-cms-stage -u app -C 'sh -c "ls -1t /data/backups"'
flyctl ssh console -a globalstatus-cms-stage -u app -C \
  'sh -c "gunzip -c /data/backups/<file>.sqlite.gz > /data/db/gs.sqlite.restore && mv /data/db/gs.sqlite.restore /data/db/gs.sqlite && drush cr"'
# Whole volume back to a Fly snapshot (creates a NEW volume = needs a yes):
flyctl volumes list -a globalstatus-cms-stage
flyctl volumes snapshots list <volume-id>
flyctl volumes create gs_cms_data --app globalstatus-cms-stage --region dfw --snapshot-id <snapshot-id> --yes
```

### Teardown

```bash
flyctl ssh sftp get /data/backups/<newest>.sqlite.gz ./gs-cms-final.sqlite.gz -a globalstatus-cms-stage
flyctl apps destroy globalstatus-cms-stage --yes   # removes its machine and volume; stops all billing
```

## 5. Local verification (done)

```bash
cd cms
docker build -t globalstatus-cms:local .
docker run -d --name gs-cms -p 18080:8080 -v gs-cms-data:/data \
  -e DRUPAL_ENV=stage -e DRUPAL_HASH_SALT="$(openssl rand -hex 40)" \
  -e 'DRUPAL_TRUSTED_HOSTS=^localhost$' globalstatus-cms:local
docker exec -u app gs-cms gs-cms-first-install http://localhost:18080
curl -s 'http://localhost:18080/jsonapi/layer?filter[field_machine_name]=quakes&include=field_sources'
```

Result on the box (Sun Nov 29, 2026, ~6:30 PM CT): the image built (443 MB). `/healthz.php` returned
`not-installed` before install and `ok` after. First install imported all 9 seed migrations (4,369
rows, 0 failed). These returned 200: `/jsonapi`, `/jsonapi/layer` (quakes with its USGS source
included), `/jsonapi/pin`, `/jsonapi/simulator`, `/jsonapi/data-source` and `/jsonapi/terms/layer-group`.
POST to `/jsonapi/layer` returned 405, a wrong Host header returned 400, and `/jsonapi/user/user`,
`/sites/default/settings.php`, `/core/install.php`, `/update.php`, `composer.json` and module YAML all
returned 404. After a restart the data persisted, the pre-deploy backup ran, and `updatedb` reported
"No pending updates". `flyctl config validate -c fly.toml` reported the config as valid.
`flyctl deploy --build-only` was not used because it needs an existing app.

## 6. CI and multidev (later)

Lee adds the workflow files (this bot's token can't write `.github/workflows`):

1. **PR check** on `cms/**`: `composer validate`, regenerate seed/config/migrations and fail on drift
   (`git diff --exit-code`), `docker build`, run `gs-cms-first-install` in the container, then smoke-test
   JSON:API (the §5 steps).
2. **Stage deploy** on merge to the CMS release branch: `flyctl deploy -c cms/fly.toml` with an
   app-scoped deploy token (`flyctl tokens create deploy -a globalstatus-cms-stage`) stored as a GitHub
   secret.
3. **Multidev:** each PR gets `globalstatus-cms-pr-<n>`, with no volume (ephemeral SQLite inside the
   machine), auto-stop, the seed re-imported on boot, and destroyed when the PR closes. It costs cents
   while running. Neon branches are the Postgres equivalent if we move off SQLite.
4. **Prod:** `globalstatus-cms` on Fly MPG Developer, with a custom domain (for example
   `cms.globalstatus.app`). Config moves between stage and prod with `drush config:export/import`
   through `cms/config/sync`.
