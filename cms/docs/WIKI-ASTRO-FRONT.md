# Wiki Astro front pilot (Fly.io)

Staging pilot of a semi-decoupled wiki. Drupal stays the content source.
Astro wraps Drupal's semantic HTML. The pilot is reachable only through
**https://globalstatus-cms-stage.fly.dev**. All nine live domains keep their
current Drupal wiki. Nothing in this change deploys itself, and this PR does
not create Fly apps, machines, volumes, or public IPs.

## Why this shape

Lee asked to strip Drupal's theme markup, then chose Fly.io without Cloudflare.
A later review held the first draft because deploying it would have switched
live `globalstatus.app/wiki` to Astro and sent the other live domains through
Node. Lee then decided Astro should run in its own small Fly app rather than
beside Drupal on the 512 MB CMS machine.

The split is:

1. Drupal on `globalstatus-cms-stage` emits authenticated JSON whose `html`
   field is clean semantic HTML.
2. `globalstatus-wiki-front-stage` renders one Astro layout with the nine brand
   token sets.
3. CMS Caddy forwards **only** the staging host's wiki URLs to that app over
   Fly private networking (`.internal`). Live Host headers stay on Drupal.

The Cesium globe is unchanged. Wiki pages do not load Cesium. `/index.html` is
untouched. `/go/wiki` and `/go/map` stay Drupal routes.

## URLs

- Staging article: `/wiki/{slug}` on `globalstatus-cms-stage.fly.dev`
- Staging listing preview: `/wiki?brand_preview=globalstatus.app`
- `/wiki/domain/globalstatus.app`

The unscoped staging `/wiki` index still lists every domain and stays on
Drupal. Live `/wiki` on all nine domains stays on Drupal.

Canonical tags use `https://` and drop tracking parameters. Map links keep
`/go/wiki/{slug}?kind=ref`. Cross-brand wiki links stay open.

## Private authenticated traffic

- Astro reads fragments from `http://globalstatus-cms-stage.internal:8080`.
- Drupal purges cache at `http://globalstatus-wiki-front-stage.internal:4321`.
- Both directions send `X-GS-Wiki-Front-Secret`. Missing or wrong secrets fail
  closed. Comparison is constant-time.
- Caddy returns 404 for `/gs-wiki-front/*` unless the client is on a private
  address.

## Cache

The Astro app keeps a bounded **in-memory** cache: 200 entries, 16 MB, 5 minute
TTL. No volume is required. Search queries (`q=`) are not cached. Signed-in,
restricted, unpublished, and error responses are not stored.

A content edit invalidates the listing and the affected wiki paths only.

## Kill switch and fallback

- `GS_WIKI_ASTRO=0` on the CMS app
- Astro down or unreachable: CMS Caddy serves Drupal wiki pages
- CMS RAM stays 512 MB. Astro is not started on the CMS machine.

## Memory

The CMS machine remains 512 MB. Moving Node off that machine avoids stacking
Astro RSS on Drupal. The proposed Astro machine is 256 MB. Neither a new app
nor that RAM size is provisioned by this PR.

## Deploy steps (Lee runs these; this branch does not)

Do **not** use a plain `flyctl deploy`. CMS deploys for this project build
locally on top of the running staging setup and must keep `/data/multisite`
and its restore script.

1. Create the Astro app only after Lee approves (not done here):

```bash
# Example only. This PR does not run these commands.
flyctl apps create globalstatus-wiki-front-stage --org global-status
flyctl secrets set -a globalstatus-wiki-front-stage GS_WIKI_FRONT_SECRET=...
flyctl secrets set -a globalstatus-cms-stage GS_WIKI_FRONT_SECRET=...
cd cms/wiki-front
flyctl deploy -c fly.toml --ha=false --local-only
# Confirm no public IPs if Fly assigned any:
flyctl ips list -a globalstatus-wiki-front-stage
```

2. Deploy the CMS image locally, same 512 MB machine and `gs_cms_data` volume:

```bash
cd cms
flyctl deploy -c fly.toml --ha=false --local-only
```

`start.sh` still restores `/data/multisite` first. It enables `gs_wiki_front`
on the control-plane database only. It does not start Node.

Check:

```bash
curl -sI "https://globalstatus.app/wiki" | head
curl -sI "https://noglobe.app/wiki" | head
curl -s "https://globalstatus-cms-stage.fly.dev/wiki/chicago" | grep -E '<h1|go/wiki/chicago|wiki-refs|canonical'
```

Live responses must still be Drupal (`x-generator: Drupal 11`). Staging
Chicago should show one `<h1>` and an `https://` canonical.

## Visual system and DAM

Staging wiki pages use full-width heroes and section patterns from `cms/docs/DAM.md`. Live Drupal wiki pages stay unchanged until `GS_DAM_VISUAL=1`. Demo videos open in a modal after a click. Wiki pages still do not load Cesium.

## Tests

```bash
php cms/tests/wiki-front/fragment-html-test.php
cd cms/wiki-front && npm test && npm run build && npm run test:integration
```
