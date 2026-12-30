# Live Global Status fixes: redirects, cache headers, search

This change is stacked on the Astro wiki pilot. It does not deploy, merge, or
create Fly resources.

## What was verified on the live sites

- `https://globalstatus.app/go/wiki/chicago?kind=ref` returns HTTP 400:
  `Redirects to external URLs are not allowed by default`. The Chicago wiki
  reference points at the noglobe.app map, so the controller builds a
  cross-domain URL and Drupal rejects a plain `RedirectResponse`.
- The same URL on `https://globalstatus-cms-stage.fly.dev` returns 302 to
  `/globe?flat=1&lat=41.8781&lon=-87.6298&z=120000&splash=0&welcome=0&brand_preview=noglobe.app`.
- Same-domain `https://globalstatus.app/go/map?u=https://globalstatus.app/globe?...`
  already 302s to `/globe`. Arbitrary external `u=` values already 400.
- The other eight live domains **do** route `/go/*` to the CMS: the response is
  a Drupal 404, not a globe 404. `/wiki`, `/user/login`, and `/start` on those
  hosts are Drupal. `/gs-auth/session` works, but `/go/wiki` and
  `/gs-auth/soft-gate` 404 because those brand SQLite router caches were not
  rebuilt after the wrapper routes landed.
- Live domains serve the same Cesium HTML at `/globe`, `/app/`, and
  `/index.html`. Redirects keep landing on `/globe`, which preserves camera and
  layer query parameters. `/index.html` is unchanged.
- Anonymous live `/user/login` and `/start` return
  `Cache-Control: max-age=300, public` with `Vary: Cookie`.
- Live `/api/gs-search` currently hits the globe PHP app (JSON 404). CMS
  staging already serves Drupal `/api/gs-search`.

## Redirects

`MapWrapperController` now returns `TrustedRedirectResponse` only for the nine
verified HTTPS domains. Staging control hosts still keep every brand on
same-origin `/globe` with `brand_preview`. Live cross-domain wiki links hop to
`https://<target>/go/map?...` so the destination host sets the `gs_sg` cookie
and then opens `/globe` with the same lat/lon/layer/pin query. Soft-gate checks
and published-node lookup are unchanged. External URLs stay rejected.

## Cache headers

Drupal, CMS Caddy, and the live Nginx configs mark `/user/login`, `/start`,
`/go/wiki/*`, `/go/map`, and `/api/gs-search` as `Cache-Control: private, no-store`
with `Vary: Cookie`. Nginx forwards `Host` and `Cookie` and does not cache
400/302 responses. Caddy has no response cache for these paths.

Performance tradeoff: anonymous login and `/start` pages were eligible for
Drupal's 5-minute public page cache. They now render on every request. Wiki
articles and static globe files keep their existing cache headers.

## Search

Astro wiki search and the Cesium globe share `GET /api/gs-search` (`gs-search-v1`).
Drupal enforces published, public, and access-tier filters, then drops any
leaked hit in PHP. Domain filtering is optional marketing segmentation: a
request with `domain=` stays on that domain; an unscoped staging search can
still return other brands. Hits include `go_url` (`/go/wiki/{slug}?kind=ref` or
`/go/map?u=...`) so both surfaces open the same map state as wiki map links.
PyrateRadio pages stay indexed. QuietEarth stays off AdSense; memorial pages
stay ad-free. Globe layers and package gating are unchanged.

## What a CMS staging deploy would change on live domains

All nine live domains already proxy CMS paths to `globalstatus-cms-stage`.
Deploying this CMS image to staging would therefore affect live traffic for:

- `/go/wiki` and `/go/map` (redirect fix, including brand-host 404s after
  router rebuild)
- `/user/login` and `/start` cache headers
- `/api/gs-search` **on the CMS host**. Live domain `/api/gs-search` stays on
  the globe app until the live Nginx/gsapp image is updated.

A CMS staging deploy would **not** by itself change live `/`, `/index.html`,
`/globe`, or globe `/api/*` except `/api/gs-search` after the Nginx change.

## Staging verification (no production deploy)

On CMS staging, after a local-only CMS deploy:

```bash
curl -sSI "https://globalstatus-cms-stage.fly.dev/go/wiki/chicago?kind=ref" | head
curl -sSI "https://globalstatus-cms-stage.fly.dev/user/login" | grep -i cache-control
curl -sSI "https://globalstatus-cms-stage.fly.dev/start" | grep -i cache-control
curl -sS "https://globalstatus-cms-stage.fly.dev/api/gs-search?q=chicago&domain=globalstatus.app" | head
curl -sSI -H "Host: noglobe.app" "https://globalstatus-cms-stage.fly.dev/go/wiki/chicago?kind=ref" | head
```

Expect 302 (not 400) for Chicago, `private, no-store` on login/start, search
hits with `contract: gs-search-v1` and `go_url`, and a non-404 brand `/go/wiki`
when the Host header is `noglobe.app`.

Do not deploy live gsapp Nginx from this PR unless Lee asks. This branch does
not merge into `feat/globalstatus-prod`.
