# CMS staging `/globe` upstream resolution

## Why `/globe` served the wrong build (Dec 26, 2026)

On `globalstatus-cms-stage`, `/globe` is served by `cms/docker/front/globe-shell.php` (and globe assets/APIs are proxied by Caddy via `gs_app_proxy`) using `GS_APP_UPSTREAM=globalstatus-stage.internal:8080`.

Even after `globalstatus-stage` deployed the direct-link splash skip (`v316` `franken-3f983330`, then `v317` `franken-f6ceab3a`), `https://globalstatus-cms-stage.fly.dev/globe?lat=37.3100&lon=26.5470&z=300000&splash=0&welcome=0` still returned the old HTML without the `splash=0` skip CSS/JS (nginx ETag `"6b2ff32c-2bf49-gsf2-br"`).

### Root cause

On every boot, `cms/docker/start.sh` runs `/data/multisite/restore.sh --from-start` from the persistent Fly volume (`gs_cms_data` mounted at `/data`).

1. `/data/multisite/globe.env` pinned:
   ```sh
   GS_GLOBE_IP=fdaa:147:483d:a7b:46d:30e2:769e:2
   ```
   That IP belongs to `gsapp-globalstatus` (the live production nginx machine, `84e29e1b2979d8`), not `globalstatus-stage` (`185d159f245458`, `fdaa:147:483d:a7b:47:2e1f:96ac:2`).
2. `/data/multisite/restore.sh` unconditionally wrote `$GS_GLOBE_IP globalstatus-stage.internal` into `/etc/hosts`, overriding Fly's private 6PN DNS (`fdaa::3`).
3. Both PHP (`globe-shell.php`) and Caddy (`gs_app_proxy`) therefore sent `globalstatus-cms-stage`'s `/globe` shell and proxied globe assets to `gsapp-globalstatus`, which did not have the `splash=0` skip fix.

Fly's private DNS (`fdaa::3`) resolves `globalstatus-stage.internal` directly to `globalstatus-stage` (`fdaa:147:483d:a7b:47:2e1f:96ac:2`).

## Persistent fix

Applied on the persistent volume `gs_cms_data` (so container restarts and future CMS image deploys preserve it):

- Backed up originals on the volume (nothing deleted):
  - `/data/multisite/globe.env.bak-20261226-splash-skip`
  - `/data/multisite/restore.sh.bak-20261226-splash-skip`
- Set `GS_GLOBE_IP=` (empty) in `/data/multisite/globe.env` with a comment explaining why it stays empty.
- Updated `/data/multisite/restore.sh` so that when `GS_GLOBE_IP` is empty, it strips any stale `globalstatus-stage.internal` entry from `/etc/hosts`, letting both PHP and Caddy resolve `globalstatus-stage.internal` via Fly 6PN DNS (`fdaa::3`).

`/data/multisite/front/globe-shell.php` continues to fetch `/index.html` (which returns 200 on `globalstatus-stage` with the same content as `/`, and also stays safe if an override ever points at an app whose `/` is a landing page).

## Verification & rollback

Rollback instructions and volume backups are recorded in `/workspace/franken-notes/ROLLBACK.md`.
