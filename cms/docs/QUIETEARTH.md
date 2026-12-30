# QuietEarth (staging stub)

QuietEarth is the codename for a darker twin brand. On staging it is a path on the same CMS, not a new app.

- **Front:** `/quietearth` (module `gs_quietearth`). It's a standalone dark page that frames the same, unmodified globe (`/globe?embed=1`) and links to `/globe`. It is noindex. The credit line nods to the defunct QuietEarth.us review site: inspiration only, nothing copied.
- **Ads:** `gs_ads\Ads\AdProviders::forPath()` picks `altnet` for `/quietearth` and `/quietearth/*`, and `adsense` everywhere else.
  - AdSense never loads on QuietEarth paths. The page is a raw Response, and `AdsHooks::pageAttachments` also returns early there.
  - `altnet` loads no script. It shows fixed-size boxes labeled "Ad (test placeholder)", and only when `GS_ALTNET_ADS=1` (off by default).
  - Network shortlist: /workspace/marketing/quietearth/ad-networks.md (Adsterra recommended; nothing signed up).
- **Subscriber add-ons:** `gs_auth\Addons`.
  - Only current paying subscribers (a live subscription on a paid plan) get them.
  - Everyone else never sees them: the `addons` key is absent from `/gs-auth/session`, and there is no section on `/account` or `/quietearth`.
  - The add-ons are new extras of ours. None of Will's layers or features are among them.
- **Drip:** `gs_auth\AddonDrip`. Day 0, 3 and 7 emails to subscribers go through `gs_core.mail`, which is a dry run while `GS_RESEND_DRY_RUN=1`.
  - Admin page: `/admin/config/system/gs-addons/drip`. Its run button only shows in dry run.
  - Not on cron.
- **Tests:** `drush php:script tests/quietearth/qe-test.php` (26 checks) and `tests/quietearth/qe-http.sh <base-url>`.

## Related proposals (PROPOSED)

- [feature-catalog.md](feature-catalog.md): proposed GlobalStatus vs QuietEarth split of every app feature.
- [multisite-architecture.md](multisite-architecture.md): proposed design for serving both brands from one Drupal site.
