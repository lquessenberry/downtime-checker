# CMS dev environment

One shared sandbox on Fly for trying CMS changes on all nine brands before review.
Dev deploys automatically. Stage (`globalstatus-cms-stage`) and production (`gsapp-*`) are not touched by anything here.

| Piece | Value |
| --- | --- |
| Fly app | `globalstatus-cms-dev` (org `global-status`, region `dfw`, auto-stop, 512 MB) |
| Volume | `gs_cms_dev_data`, 1 GB, its own SQLite database |
| Hosts | `dev.<domain>` for each of the nine domains |
| Before DNS | `https://globalstatus-cms-dev.fly.dev/_dev/` picks a brand |

## How it stays separate

Every file is new. `dev/build.sh` appends `dev/Dockerfile.append` to the unchanged `cms/Dockerfile`, so the stage image does not change.

- `dev/start-dev.sh` refuses to run on any other Fly app or without a password, then calls the unchanged `gs-cms-start`.
- `dev/render-caddy.php` moves that image's Caddyfile to a loopback port and puts a gate in front: basic auth, `X-Robots-Tag: noindex`, a disallow-all `robots.txt`, and private caching. Only `/healthz.php`, `/robots.txt` and `/_dev/ready` skip the password.
- `dev/settings.dev.php` becomes `settings.local.php` in the dev image only. It maps `dev.<domain>` to the existing `gs_app_domain` setting, so `gs_brand_theme` picks the theme. All nine brands share one database in control-plane mode. It also sets `/start` as the front page and turns off core mail.
- Mail is dry run and Stripe is stubbed. Mail, Stripe and ad keys are dropped at boot.
- `GS_DEV_UPSTREAM=public` sends the front door's app requests (images, feeds, 3D view) to each brand's public live app. Only GET and HEAD pass, without cookies or credentials. Set it to `off` to disable this, or to `host:port` for another upstream.

Limits: `/data/multisite` and its modules (`gs_apps`, `gs_start`) exist only on the stage volume, so dev does not have them. Some theme links on `dev.*` hosts point to the live domain because `BrandCatalog::domainFromHost()` does not know the `dev.` prefix; open `/app/` directly.

## Database

A new volume is seeded once from the code in the first image deployed: `docker/first-install.sh`, then `gs_app_data`, `gs_digest` and `gs_ads`. Later deploys keep the data and rerun `scripts/enable-brand-themes.php`, `gs:export` and a cache rebuild. Setup runs in the background behind a wait page. An interrupted seed is discarded and retried on the next boot.

There is no `master` branch, `main` and `feat/globalstatus-prod` contain no `cms/`, and `config/sync` is empty, so the repo seed is the closest copy of a clean CMS.

- To start from a chosen commit, make the first deploy from that commit.
- To reset, remove `/data/db/gs.sqlite` on the dev machine and restart it.
- Do not copy the stage database. It holds account and CRM data and depends on modules that are not in the repo.
- Admin login: `flyctl ssh console -a globalstatus-cms-dev -u app -C "drush user:login --no-browser --uri=https://dev.globalstatus.app"`.

## Gitflow

```
feature branch --PR--> feat/globalstatus-dev --PR--> stage/cms --PR--> production
                       (auto-deploy to dev)          (manual)          (manual)
```

`feat/globalstatus-dev` is the branch Lee's `dev` ruleset already protects. It does not contain `cms/` yet; Lee would bring the chosen CMS commit into it. Until then, PRs into `feat/multidomain-themes` deploy too.

`.github/workflows/deploy-cms-dev.yml` runs on pushes to `feat/globalstatus-dev` and on same-repository, non-draft PRs into either branch. There is one sandbox, so the latest deploy replaces the one before. It never merges anything.

## One-time setup

```bash
read -rs GS_DEV_AUTH_PASSWORD && export GS_DEV_AUTH_PASSWORD   # 16-72 characters
bash cms/dev/bootstrap.sh
bash cms/dev/build.sh deploy --local-only
bash cms/dev/bootstrap.sh certs
flyctl tokens create deploy --app globalstatus-cms-dev | gh secret set FLY_DEV_API_TOKEN -R lquessenberry/downtime-checker
```

- Fly secrets: `DRUPAL_HASH_SALT` (generated) and `GS_DEV_AUTH_PASSWORD`. The user name is `dev` unless `GS_DEV_AUTH_USER` is set. Keep the password in a password manager; Fly does not show secrets again. Rotating it signs everyone out.
- GitHub secret: `FLY_DEV_API_TOKEN`. Without it the deploy step is skipped. Setting the variable `GS_DEV_ALLOW_SHARED_FLY_TOKEN=true` allows the org-wide `FLY_API_TOKEN` instead, which is not recommended.
- DNS at GoDaddy: add one CNAME named `dev` in each domain, using the target that `bootstrap.sh certs` prints. Do not edit existing records.
