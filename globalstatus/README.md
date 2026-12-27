# Globe app (globalstatus.app)

> **Current state (Dec 26, 2026):** globalstatus.app and the eight sister domains are served from Fly.io apps (`gsapp-*`), not from GoDaddy. Each domain serves its landing page at `/` and the globe at `/app/`. Staging is https://globalstatus-stage.fly.dev. See [../docs/CURRENT-STATUS.md](../docs/CURRENT-STATUS.md) and [../DEPLOY.md](../DEPLOY.md) for the Fly deploy rules (persist landing and methodology pages in the machine config; keep crond, PHP extensions and volume mounts).

The folder holds the static Cesium page plus `router.php` for `/api`.

## Historical: GoDaddy FTP sync

The commands below were used when production was GoDaddy shared hosting. They are kept for reference.


Static Cesium page plus `router.php` for `/api` on GoDaddy shared hosting.

```bash
# pull a fresh copy of live production
python3 scripts/ftp_prod.py pull

# see what would be uploaded
python3 scripts/ftp_prod.py push --dry-run

# production deploy (does not touch .well-known, cgi-bin, or scan locks)
python3 scripts/ftp_prod.py push
```

Credentials: `~/.config/globalstatus/netrc` or `GLOBALSTATUS_FTP_*` env vars. The same names are GitHub Actions secrets on the `production` environment of `lquessenberry/downtime-checker`. Do not commit the password file.

`api/*.json` overlays are refreshed by `node scripts/refresh_static_data.mjs` and the **Refresh static data** Action. See [docs/DATA-SOURCES.md](../docs/DATA-SOURCES.md).

Staging is Fly:

```bash
scripts/deploy-staging-fly.sh
```
