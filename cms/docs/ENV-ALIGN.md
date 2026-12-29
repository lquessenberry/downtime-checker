# CMS environment alignment

One CMS image serves every tier. Boot-time switches in `docker/env/` (run by `docker/start.sh`) adapt it per environment. With the switches off, the image boots as before.

The tier (`dev`, `stage`, `prod`) comes from `FLY_APP_NAME` (`globalstatus-cms-<tier>`). Off Fly it comes from `GS_ENV`, then `DRUPAL_ENV`. The new switches accept `1`, `true`, `yes` or `on`.

## Flags

| Flag | Default | Effect |
| --- | --- | --- |
| `GS_ENV_HOSTS` | off | On dev and stage, serves `<tier>.<domain>` for the 9 brands, each mapped to its own site. Those hosts send `X-Robots-Tag: noindex, nofollow` and a disallow-all `robots.txt` (on dev this covers the whole app). Has no effect on prod. |
| `GS_ENV_LOGIN_GATE` | off on stage, always on for dev | `=1` requires a Drupal login on `stage.<domain>`. Stage stays open by default, with noindex only, per the wiki page *Drupal-Multisite-and-SDC-Standards.md*, so anonymous release checks such as the staff wiki 403 check keep working. `dev.*` hosts are always gated. |
| `GS_WEB_APP_ENABLE` | off | Applies `recipes/gs_web_app` to all 9 multisite databases once per image, so `/app/` serves the Website View. Needs `DRUPAL_RUN_UPDATES=1` and an installed site. The first boot takes longer. |
| `GS_APP_BRIDGE` | off | Replaces `GS_APP_UPSTREAM` with a loopback Caddy bridge (`127.0.0.1:8092`) that picks each brand's `gsapp-*.fly.dev` app and maps `/` to `/globe/index.html`. Cookies and auth headers are stripped. On dev and stage it allows only GET and HEAD. Prepared for prod. |
| `GS_PROD_ENV_OVERRIDES` | off | Prod only. Trusts `globalstatus-cms-prod.fly.dev`, sets `gs_preview.settings:app_url` to `https://<domain>/globe/` and limits CORS to the brand's own hosts. |
| `GS_PUSH_DRY_RUN` | on | Web push is dry-run unless set to `0`, `false`, `no` or `off`. Must be exactly `1` with `GS_ENV_HOSTS`. |
| `GS_RESEND_DRY_RUN` | on | Resend email is logged, not sent, unless set to `0`, `false`, `no` or `off`. Must be exactly `1` with `GS_ENV_HOSTS`. |
| `GS_COMMERCE_ENABLED` | `0` | Enables `gs_commerce` on the default site only when on. Keep it `0`. |

## Guards and behavior

- With `GS_ENV_HOSTS=1`, boot stops if either dry-run flag is not `1`, if any variable holds a live Stripe key, or if `DRUPAL_HASH_SALT` is shorter than 32 characters.
- `boot.php` appends its includes to the in-container `sites.php` and `settings.php` copies and renders the Caddyfile to `/tmp/gs-env/Caddyfile`. `/data/multisite` is not edited.
- The active switches are part of the boot marker, so changing one reruns updates and cache rebuilds.
- The Website View wrapper is the `gs_web_app:website-view-shell` SDC. `ImportScope` keeps the Bible history genealogy and scripture imports in that brand's database on a multisite.
- These flags do not create DNS records or TLS certificates.

## Staging values

```
GS_ENV_HOSTS=1
GS_WEB_APP_ENABLE=1
GS_PUSH_DRY_RUN=1
GS_RESEND_DRY_RUN=1
GS_COMMERCE_ENABLED=0
```
