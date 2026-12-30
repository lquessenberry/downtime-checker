# gs_preview — live app preview in the CMS admin

Authors see the Global Status app next to what they edit, with their changes applied (WOR-33, t141u).

## Where it is

- **App preview page:** `/admin/gs/preview` (left navigation, *App preview*). Device sizes (Desktop,
  Tablet, Phone), Live and Drafts switches, Reload, Open in new tab, a status line, and a guided tour.
- **Side pane on edit forms:** every app catalog form (layers, sources, providers, pins, simulators,
  layer groups and other catalog vocabularies, wiring items such as feature flags, UI text, basemaps,
  streams, and the Nuke Simulator catalog and settings) has an **App preview** button in the action bar
  (**Alt+P**). From 64rem it opens beside the form (drag the left edge to resize); on phones it fills the
  screen and **Close** goes back to the form. On wide screens it stays open on the next form until
  closed; on phones it waits for the button so it never covers a form on load.
  CRM, support, billing and marketing forms do not get it.

## What updates when

| Change | When it shows in the frame |
| --- | --- |
| Typing a layer title, swatch color or weight; a layer group name or weight; the `site.title` UI text | Live, about 0.3 s after you stop typing (no reload) |
| Other typed values (description, credit, legend, caveat, UI text, feature flag) | After **Reload** (unsaved values are kept for the frame) or after Save |
| Any save of an app catalog item or app settings | Within ~2 s (the frame polls a save counter). Renames, headings and order apply in place; added/removed/switched-off layers or runtime changes reload the frame once |
| Item types the app does not read yet (simulator rings, stages, ...) | The pane says so; the app shows them once it reads that data |

**Drafts** (on by default) includes unpublished items. There is no content moderation, so the
"latest revision" is the saved one; unsaved form values are layered on top in the frame only.

## How it works

1. The pane gets a per-user token (`PreviewToken`: HMAC-SHA256 over `{v, scope:"app-preview", uid,
   issued, expires, nonce}`, key derived from the hash salt + private key, 15 min). It is renewed with
   `POST /admin/gs/preview/token` (session + CSRF header) two minutes before expiry.
2. The frame loads `<app_url>?preview=1&welcome=0&load=N#gs-preview=<token>`. The token is in the
   **fragment**, so it never reaches a server, proxy or log; the app moves it to sessionStorage and
   strips it from its address bar.
3. The app (`globalstatus/gs-cms-preview.js`) POSTs the token as `text/plain` (no preflight) to
   `POST /gs/preview/v1/snapshot` (catalog files built in memory by `AppExporter::buildPreview()`) and
   `POST /gs/preview/v1/rev` (save counter, state `gs_preview.rev`, bumped on node/term/media saves and
   `gs_core|gs_wiring|gs_app_data` config saves).
4. Live values go from the form to the frame by `postMessage` (target origin = app origin only). The
   app accepts messages only from the CMS origin and only from its parent frame or opener.

## Security

- Preview API: POST only; `Origin` must equal the app origin (else 403, no CORS headers); token checked
  on every call, including that the account is active and still has *Use the app preview*; failed
  tokens are flood-limited per IP (60 per 5 min); `Cache-Control: no-store`, no ETag, `noindex`.
- Same public shapes as the export (schemas with `additionalProperties: false`), so private bundles and
  operator fields never appear. Unpublished items only with a valid token.
- The public API is unchanged: anonymous `POST /jsonapi/layer` 405, `/jsonapi/user/user` 404, private
  bundles 404, `/api/v1` export published-only and cached as before.
- App side (FrankenPHP `deploy/frankenphp/Caddyfile`): `/?preview=1` sends
  `Content-Security-Policy: frame-ancestors 'self' $GS_CMS_PREVIEW_ORIGIN` and `no-store`; every other
  page load sends `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN`.
- Tokens are never logged or printed by this module or its tests.

## Settings

`gs_preview.settings`: `app_url` (default `https://globalstatus-stage.fly.dev/`; env
`GS_PREVIEW_APP_URL` overrides), `token_ttl` (900 s, 60–3600), `poll_ms` (2000), `extra_bundles`.
Permission: *Use the app preview* (granted on install to staff roles that use the admin theme).

## Tests

- `vendor/bin/drush php:script tests/preview/preview-test.php` — 47 checks: tokens (tamper, expiry,
  scope, blocked user, missing permission), API (origin, no-store, no ETag, CORS, drafts on/off, private
  bundles, no secrets, save counter), public API unchanged, pane wiring.
- `GS_APP_DIR=<checkout>/globalstatus scripts/preview-test.sh` — Playwright: label typed in the form
  shows in the frame; saved change reaches the App preview page in place; device toggles; expired token
  renewed; other origin cannot frame the app, read the API or send messages; guided tour; phone sheet.
- App side: `node scripts/cms-runtime/test_cms_preview.mjs`.
