# Live gsapp packaging

These files were rebuilt from the live Fly machines. Each app keeps its own
nginx config, CMS upstream, entrypoint, and crontab.

Live layout:

- Alpine/nginx, root `/usr/share/nginx/html`, `/entrypoint.sh`, `php83`
- `gsapp-globalstatus`, `gsapp-noglobe`, `gsapp-bigfoot`: nginx comes from the
  image; volumes stay mounted; BusyBox `crond` stays in the entrypoint
- the other six apps inject `default.conf` and `drupal-proxy.inc` as machine files
- bible and sdrmesh proxy the CMS over `https://globalstatus-cms-stage.fly.dev`
- the other seven apps keep `http://globalstatus-cms-stage.internal:8080`

Additive nginx changes only:

- `/news` and `/news/`
- `/api/gs-search` and `/api/gs-search/`
- `www` hosts 301 to the apex domain

Existing `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`
proxies stay as they are. Live domains do not get new private cache headers.

`nginx.gsa.conf` and `Dockerfile.gsa` are for `globalstatus-stage` only.

`Dockerfile.sdrmesh` starts from the pinned live sdrmesh image and adds the
missing PHP 8.3 extensions plus writable `/usr/share/nginx/html/data`. It does
not change Will's mesh messaging code.

Nothing here deploys. Persist machine files with
`python3 scripts/persist-gsapp-machine.py <domain>` (dry-run by default).
The persist script fails if it cannot read the current machine, keeps every
existing machine file, and checks after apply that none were lost.

Saved live baselines live in `deploy/gsapp/live-baselines/`. Regression tests:

```bash
python3 cms/tests/ops/gsapp-live-baseline-test.py
python3 scripts/nginx-t-gsapp.py
```
