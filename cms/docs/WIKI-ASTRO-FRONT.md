# Wiki Astro front pilot (Fly.io)

Staging pilot of a semi-decoupled wiki for **globalstatus.app**. Drupal stays the
content source. Astro wraps Drupal's semantic HTML. Finished public pages are
cached on the same Fly machine. Nothing in this change deploys itself.

## Why this shape

Lee asked to strip Drupal's theme markup because the theme system will chug
under wiki load, then chose Fly.io without requiring Cloudflare. The wiki
already has fielded pages, map screenshots, `/go/wiki` wrappers, and a
Drupal-controlled soft gate. Rebuilding that in Astro would duplicate editorial
rules. The cheaper split is:

1. Drupal emits a small JSON payload whose `html` field is clean semantic HTML
   (`article`, one `h1`, `figure`/`figcaption` for each map screenshot).
2. One Astro layout adds the brand header and footer, using the same tokens as
   `gs_brand_base` and the nine `gs_brand_*` themes.
3. Caddy on `globalstatus-cms-stage` sends only the globalstatus.app wiki URLs
   to Astro. Other domains keep the current Drupal wiki until they are added.

The Cesium globe is unchanged. Wiki pages do not load Cesium. `/index.html` is
untouched. `/go/wiki` and `/go/map` stay Drupal routes, so the soft-gate prompt
still runs after a map click.

## URLs

Existing URLs stay:

- `/wiki` on `globalstatus.app`
- `/wiki/{slug}` (staging article URLs included)
- `/wiki?brand_preview=globalstatus.app` and `/wiki/domain/globalstatus.app` on CMS staging

The unscoped CMS staging `/wiki` index still lists every domain and stays on
Drupal. Other brand domains keep the current Drupal wiki.

Canonical tags drop tracking parameters (`utm_*`, `fbclid`, `gclid`, and the
same family). Map links keep `/go/wiki/{slug}?kind=ref`.

## Search

The listing search box calls Drupal's Meilisearch endpoint
`GET /api/gs-search?q=…&type=gs_wiki_page&domain=globalstatus.app`.
Caddy now leaves `/api/gs-search` on Drupal instead of proxying `/api/*` to the
globe. If the endpoint is missing or returns an error, the page says search is
unavailable and still shows the full wiki list.

## Cache

The Astro process stores finished anonymous HTML under
`/data/wiki-front-cache`, keyed by **domain + path + non-tracking query**.
That directory is on the existing CMS volume, so a machine restart keeps the
cache.

Not stored:

- requests with a Drupal session cookie
- staff / operations / restricted fragments
- unpublished or missing pages (404)
- access-denied fragments (403)

Invalidation: `gs_wiki_front` hooks `entity_insert` / `update` / `delete` for
`gs_wiki_page`, `gs_wiki_reference`, `gs_news_digest`, and `gs_digest_entry`,
and also purges on cron after the daily digest. Drupal POSTs
`/_wiki-cache/purge` on localhost.

## Kill switch

Any one of these returns `/wiki` to Drupal:

- `GS_WIKI_ASTRO=0` in the machine env (needs a restart)
- `touch /data/wiki-front.off` (Astro proxies wiki URLs back to Drupal)
- Astro failing its health check at boot (`start.sh` then sets `GS_WIKI_ASTRO=0`)

## Memory and whether this fits the current machine

`globalstatus-cms-stage` is a **512 MB** shared-CPU machine. This pilot does
**not** add a Fly app, volume, or RAM.

Measured locally on this branch's Node 22 Astro process: about **85 MB RSS**
after serving wiki pages, plus the page cache on disk. FrankenPHP + Drupal
11 on the same 512 MB box already uses most of the machine under editor load
(SQLite, APCu, Caddy, optional `/globe` proxy). Adding Node is likely to sit
near the limit. A 1 GB machine, or a separate Fly app, would be the safer
runtime. Neither is approved here.

Practical reading:

- The setup is deployable onto the **existing** CMS staging app and volume.
- It may run if the machine is otherwise quiet, especially with
  `NODE_OPTIONS=--max-old-space-size=96`.
- If Fly reports OOM or the health check fails, boot falls back to Drupal.
  Do not raise RAM or create a second app unless Lee approves that separately.

## Deploy steps (Lee runs these; this branch does not)

From a checkout of this branch, with `flyctl` already authenticated to the
`global-status` org:

```bash
cd cms
# Image rebuild only. Same app, same 512 MB machine, same gs_cms_data volume.
flyctl deploy -c fly.toml --ha=false
```

`fly.toml` sets `GS_WIKI_ASTRO=1`. After the machine boots, `start.sh`:

1. Restores `/data/multisite` as today.
2. Enables `gs_wiki_front`.
3. Starts Node on `127.0.0.1:4321` if the health check passes.

Check:

```bash
flyctl ssh console -a globalstatus-cms-stage -C "wget -qO- http://127.0.0.1:4321/_wiki-cache/health"
curl -sI "https://globalstatus-cms-stage.fly.dev/wiki?brand_preview=globalstatus.app" | head
curl -s "https://globalstatus-cms-stage.fly.dev/wiki/chicago" | grep -E '<h1|go/wiki/chicago|wiki-refs'
```

Turn the pilot off without a rebuild:

```bash
flyctl ssh console -a globalstatus-cms-stage -C "touch /data/wiki-front.off"
```

Turn it back on:

```bash
flyctl ssh console -a globalstatus-cms-stage -C "rm -f /data/wiki-front.off"
```

Live `globalstatus.app/wiki` is proxied to this CMS. Deploying this image
changes staging first; live follows only if that proxy already points at the
updated CMS. This branch does not change the live globe apps.

## Tests

```bash
php cms/tests/wiki-front/fragment-html-test.php
cd cms/wiki-front && npm test && npm run build
```
