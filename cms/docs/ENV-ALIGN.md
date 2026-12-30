# CMS environment alignment

One CMS image serves every tier. Boot-time switches in `docker/env/` (run by `docker/start.sh`) adapt it per environment. With the switches off, the image boots as before. The staging and production Fly apps get their own values, described under [Per-tier config](#per-tier-config).

The tier (`dev`, `stage`, `prod`) comes from `FLY_APP_NAME` (`globalstatus-cms-<tier>`). Off Fly it comes from `GS_ENV`, then `DRUPAL_ENV`. The new switches accept `1`, `true`, `yes` or `on`.

## Flags

| Flag | Default | Effect |
| --- | --- | --- |
| `GS_ENV_HOSTS` | off | On dev and stage, serves `<tier>.<domain>` for the 9 brands, each mapped to its own site. Those hosts send `X-Robots-Tag: noindex, nofollow` and a disallow-all `robots.txt` (on dev this covers the whole app). Has no effect on prod. |
| `GS_ENV_LOGIN_GATE` | off on stage, always on for dev | `=1` requires a Drupal login on `stage.<domain>`. Stage stays open by default, with noindex only, per the wiki page *Drupal-Multisite-and-SDC-Standards.md*, so anonymous release checks such as the staff wiki 403 check keep working. `dev.*` hosts are always gated. |
| `GS_WEB_APP_ENABLE` | off | Applies `recipes/gs_web_app` to all 9 multisite databases in a background worker, so `/app/` serves the Website View. Needs `DRUPAL_RUN_UPDATES=1` and an installed site. |
| `GS_APP_BRIDGE` | off | Replaces `GS_APP_UPSTREAM` with a loopback Caddy bridge (`127.0.0.1:8092`) that picks each brand's `gsapp-*.fly.dev` app and maps `/` to `/globe/index.html`. Cookies and auth headers are stripped. On dev and stage it allows only GET and HEAD. Prepared for prod. |
| `GS_PROD_ENV_OVERRIDES` | off | Prod only. Trusts `globalstatus-cms-prod.fly.dev`, sets `gs_preview.settings:app_url` to `https://<domain>/globe/` and limits CORS to the brand's own hosts. |
| `GS_PUSH_DRY_RUN` | on | Web push is dry-run unless set to `0`, `false`, `no` or `off`. Must be exactly `1` with `GS_ENV_HOSTS`. |
| `GS_RESEND_DRY_RUN` | on | Resend email is logged, not sent, unless set to `0`, `false`, `no` or `off`. Must be exactly `1` with `GS_ENV_HOSTS`. |
| `GS_COMMERCE_ENABLED` | `0` | Enables `gs_commerce` on the default site only when on. On for staging in Stripe test mode; keep it `0` on prod. |
| `GS_FLAGS_TIER` | unset | Names the tier a fly config's switches belong to. |

## Guards and behavior

- With `GS_ENV_HOSTS=1`, boot stops if either dry-run flag is not `1`, if any variable holds a live Stripe key, or if `DRUPAL_HASH_SALT` is shorter than 32 characters.
- `boot.php` appends its includes to the in-container `sites.php` and `settings.php` copies and renders the Caddyfile to `/tmp/gs-env/Caddyfile`. `/data/multisite` is not edited.
- The active switches are part of the boot marker, so changing one reruns updates and cache rebuilds.
- The Website View wrapper is the `gs_web_app:website-view-shell` SDC. `ImportScope` keeps the Bible history genealogy and scripture imports in that brand's database on a multisite.
- These flags do not create DNS records or TLS certificates.

## Per-tier config

| Tier | Fly config | Defaults in the image |
| --- | --- | --- |
| stage | `fly.toml` | `docker/env/tiers/globalstatus-cms-stage.env` |
| prod | `fly.prod.toml` | `docker/env/tiers/globalstatus-cms-prod.env` |

| Flag | stage | prod |
| --- | --- | --- |
| `GS_FLAGS_TIER` (fly config only) | `stage` | `prod` |
| `GS_ENV_HOSTS` | `1` | `0` |
| `GS_WEB_APP_ENABLE` | `1` | `0` |
| `GS_PUSH_DRY_RUN` | `1` | `1` |
| `GS_RESEND_DRY_RUN` | `1` | `1` |
| `GS_COMMERCE_ENABLED` | `1` | `0` |

- `boot.php defaults` picks the tier file by the exact `FLY_APP_NAME` and exports any flag the environment left unset. A value set in the fly config or as a Fly secret wins. Tier files accept only `GS_NAME=0` or `GS_NAME=1`.
- If `GS_FLAGS_TIER` names a different tier than the app it runs on, the feature switches (`GS_ENV_HOSTS`, `GS_ENV_LOGIN_GATE`, `GS_WEB_APP_ENABLE`, `GS_APP_BRIDGE`, `GS_PROD_ENV_OVERRIDES`, `GS_COMMERCE_ENABLED`) are replaced by that app's own defaults, or `0`. Deploying `fly.toml` to prod therefore cannot turn on the staging switches. The dry-run flags are not replaced.
- On stage, direct requests to `globalstatus-cms-stage.fly.dev` also get `X-Robots-Tag: noindex, nofollow` when `GS_ENV_HOSTS=1`. Prod never renders this front door.
- Other Fly apps and local runs get no defaults.
- `GS_WEB_APP_ENABLE` stays off on prod until the production promotion is approved. `fly.prod.toml` mirrors the prod machine as recorded on Dec 28, 2026; compare it with `flyctl config show -a globalstatus-cms-prod` before using it.
- Change both files of a tier together. `php cms/tests/ops/env-tier-config-test.php` fails when they differ.

## Background recipe worker

The first install of all 9 sites is too slow for the blocking boot path, so `docker/env/recipe-worker.php` does it after the web server starts.

- On every boot, including a wake from autostop, `recipe-worker.php plan` reads each site's progress straight from its SQLite database. A site is `done`, `verify` (all modules present but not yet checked) or `pending`.
- If any site is not `done`, `start.sh` launches `recipe-worker.php run` at low priority. It runs `drush php:script docker/env/apply-recipe.php` for one site at a time. Progress is logged with the prefix `gs-env:`.
- Completion is stored in each site's Drupal state (`gs_env.recipe_done`), so restoring a backup restores the matching progress. Finished sites are skipped. Bump `GS_RECIPE_VERSION` in `recipe-lib.php` to send every site through the installer again.
- A kernel lock on `/data/private/gs-recipe/worker.lock` allows one worker at a time and is released when the process dies.
- Failed sites are retried, then left for the next boot. `GS_RECIPE_DELAY` (default 5 s), `GS_RECIPE_TRIES` (3) and `GS_RECIPE_BACKOFF` (30 s, multiplied by the try number) tune this.
- While a site is `pending`, its Website View routes (`/app/`, the `/app/*.json` feeds and the Website View settings page) answer `503` with `Retry-After: 60` and `X-GS-Website-View: pending`. All other paths are served normally. The hold is lifted as soon as that site finishes. It is part of the generated front door, so it applies only when `GS_ENV_HOSTS` or `GS_APP_BRIDGE` is active.
- Sites already installed by an earlier build start as `verify` and are never held.
- `su-exec app php /app/docker/env/recipe-worker.php status` prints each site's progress.
- With a non-SQLite database every site is treated as `verify` on each boot.

## Repairing an interrupted install

Drupal marks a module enabled before it creates the module's tables, config and install data. Before installing, `apply-recipe.php` records the module and its missing dependencies in `gs_env.recipe_journal`. The next run finishes any enabled module still listed there:

1. Clear cached definitions and create missing tables and entity schema.
2. Create missing simple config and record the latest schema version.
3. Create missing config entities, without overwriting existing ones, and rerun the install step: `gs_app_data_sync()`, `gs_web_app_sync()` plus the Scripture Connections import, or the repeatable hooks of `gs_core`, `media`, `image` and `views`. Other install hooks are skipped and logged for a manual check.
4. Add optional config and reapply the `gs_core` editor config and `gs_tours` grants.

All imports go through the modules' own routines, so `ImportScope` still applies.

- **Before `updatedb`.** On a boot that runs database updates, `recipe-worker.php repair` first finishes journaled installs. Otherwise Drupal can record schema 8000 for several half-installed modules and replay their old update hooks. This is the one case where install work runs during boot. If a repair fails, `updatedb` is skipped for that site and retried on the next boot. This step runs only while `GS_WEB_APP_ENABLE` is on.
- **Installs without a journal.** On a site's first pass, `gs_core`, `gs_app_data` and `gs_web_app` are checked for signs of an earlier interrupted install, such as missing config or unfinished imports, and repaired the same way.
- **Final check.** If `gs_web_app` is still incomplete at the end, it is journaled so the next try repairs it.
- `GS_RECIPE_FORCE_SYNC=1 drush --uri=https://<domain> php:script /app/docker/env/apply-recipe.php` reruns both syncs by hand.
