# Live gsapp packaging

These files match the live Alpine/nginx machines:

- root `/usr/share/nginx/html`
- `/entrypoint.sh`
- `php83`
- nginx `default.conf` and `drupal-proxy.inc` injected as Fly machine files

`nginx.gsa.conf` and `Dockerfile.gsa` are for `globalstatus-stage` only.

Volume apps keep BusyBox `crond` and their crontabs:

- `gsapp-globalstatus`: aircraft every 5 minutes, grid every 10 minutes
- `gsapp-noglobe` and `gsapp-bigfoot`: daily SQLite board backups

`Dockerfile.sdrmesh` adds the missing PHP 8.3 extensions and writable
`/usr/share/nginx/html/data`. It does not change Will's mesh messaging code.

Nothing here deploys. Persist machine files with
`python3 scripts/persist-gsapp-machine.py <domain>` (dry-run by default).
