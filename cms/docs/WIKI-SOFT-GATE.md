# Wiki Map-Link Soft Gate (Drupal Wrapper Routes)

> **Status (Dec 26, 2026):** copied from `origin/feat/news-wiki-digest`. The wiki map link wrapper and the Drupal-controlled, dismissible soft-gate prompt are on **CMS staging**. The Donate button stays hidden while no donation URL is set. The sign-up prompt is **on hold for the live sites**, and the live rollout of the wiki map link fix is paused after pins were reported disappearing; four live sites that had received it were reverted by an unknown actor. Open fixes on staging: the prompt title (it showed "Unlock Ancient Ruins of Asia20"), a brief flash of a restricted layer for first-time visitors, and making sure only one prompt shows at a time alongside the license dialog. See [../../docs/CURRENT-STATUS.md](../../docs/CURRENT-STATUS.md).

## Why
Wiki and news map links now pass through Drupal wrapper routes instead of linking directly to raw globe URLs:
- `/go/wiki/{slug}` (optional `?kind=link|ref&ref=N&brand_preview=<domain>`)
- `/go/map?u=<globe_url>&slug=...&domain=...&brand_preview=...`

Stored `field_globe_url` and `field_globe_links` values remain canonical in Drupal; wrapping happens at render time in `gs_digest` (`DomainRegistry::wrapWikiUrl`, `DomainRegistry::wrapMapUrl`, `DigestController`).

## How it works
1. **Open-redirect protection:** `SoftGateEvaluator::validateTargetUrl()` allows only relative `/globe` URLs or `https://<one-of-9-domains>/[globe]`. Protocol-relative URLs, backslashes, control chars, traversal, and external hosts return `400 Bad Request`.
2. **Server-side policy & signed cookie:** `MapWrapperController` extracts layer keys from query params (`on=`, `sim=`, `sdr=`) and referenced `gs_layer` nodes (`field_machine_name`, `field_legacy_key`), signs a short-lived (300 s) `HttpOnly; SameSite=Lax` HMAC cookie (`gs_sg`) with the site's `hash_salt`, and redirects `302` immediately with `splash=0&welcome=0`. On staging (`fly.dev`), all 9 domains stay same-origin on `/globe` with `brand_preview=<domain>` when enabled.
3. **Reuse of existing Drupal gating:** `SoftGateEvaluator::evaluate()` checks in order:
   - `gs_auth.soft_gate` enabled & source (`wiki` vs direct `/globe`)
   - exempt domains, exempt UIDs
   - per-role & per-account layer/domain rules (`layer_rules`; deny rules override general exempt roles except `administrator`, supporting patterns like `alpr-*` or `domain:globalstatus.app` for noglobe-only users)
   - exempt layers, exempt roles (`gs_member`, `gs_partner`, `administrator`)
   - `gs_layer.field_min_tier` (`free`, `trial`, `member`, `partner`)
   - existing `gs_auth\Packages` gating (`Entitlements::packages()`, `Packages::gatingEnforced()`)
   - `default_gate_anonymous` for free layers on wrapped wiki links
4. **Live decision endpoint:** `globe-shell.php` adds `data-gs-sg="1"` to `globe-nav.js` (and disables caching for that response) only when the `gs_sg` cookie is present. `globe-nav.js` calls `GET /gs-auth/soft-gate`, skips embedded/preview/screenshot/iframe views, waits until `#licence-ack` and `.gs-unlock` are closed, waits `delay_seconds`, then shows a dismissible modal persisted in `localStorage` for `cooldown_hours`.
5. **Existing hard/package gating intact:** `authz.php` and `.gs-unlock` are untouched.

## Admin URLs
- Settings: `/admin/config/system/gs-soft-gate` (enable/disable, delay, cooldown, copy, Donate URL, Sign up/Sign in/Plans URLs, exempt roles/UIDs/domains/layers, staging proxy flag).
- Per-role & per-account layer rules: `/admin/config/system/gs-soft-gate/layers` (also lists `gs_layer` nodes with non-free `field_min_tier`).

## Donate URL
No default donation destination is configured (`donate_url: ''`). When blank, the modal hides Donate and shows Sign up / See plans (`/pricing`) / Sign in / Keep using map. Admins can enter an `https://` or relative `/path` URL when ready.
