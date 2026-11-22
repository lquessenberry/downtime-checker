# Self-hosted FOSS tiles: Fly.io is the chosen host

Status: **prepared only.** Lee chose Fly.io on 21 Nov 2026 ("we use fly.io"). Nothing is created, deployed or paid: no `fly apps create`, no volume, no deploy until Lee gives an explicit go in his chat on the plan and price below.

Prices were read from the providers' own pages on 21 Nov 2026 (America/Chicago). Sizes marked measured come from the sample pipeline or local tests; everything else is an estimate and says so.

## The Fly plan (draft in `deploy/tiles/` on `feat/rust-globe-engine`)

- **App:** `globalstatus-tiles`, region **dfw** (Dallas), the same region as `downtime-globe` and `globalstatus-stage` in the repo's `fly.toml` and `fly.gsa.toml`, on Lee's personal Fly org.
- **Server:** Caddy 2.11.9 (`caddy:2.11.9-alpine`) on one `shared-cpu-1x` 256 MB machine, auto-stop when idle, auto-start on a request.
- **Storage:** one 6 GB volume `gs_tiles` at `/tiles` for tier A (about 5 GB, estimate). Packs go in versioned folders (`/tiles/v20261121/...`) and are never overwritten, so they can be cached for a year.
- **Also serves the WASM globe:** `/` plus content-hashed `/pkg/<hash>/globe.wasm` and `glue.js`, precompressed to brotli and gzip at build time (`build-site.sh`).
- **Headers:** `Access-Control-Allow-Origin: *` with `Content-Range`, `Accept-Ranges`, `ETag` exposed; preflight answers `Range`; `Cross-Origin-Resource-Policy: cross-origin`; `Cache-Control: public, max-age=31536000, immutable` on packs and hashed files, `no-cache` on HTML. COOP/COEP are off because the engine uses no wasm threads (the Caddyfile says how to turn them on).
- **PMTiles are never compressed in transit**, so byte offsets stay exact.

### Local test results (measured 21 Nov 2026, Caddy 2.11.9 binary, no Docker on the box)

| Check | Result |
| --- | --- |
| `Range: bytes=0-126` on bluemarble-z0-3.pmtiles | 206, `Content-Range: bytes 0-126/745235`, `Content-Type: application/vnd.pmtiles`, CORS `*` |
| Mid-file range with `Accept-Encoding: br, gzip` | 206, 16,384 bytes, no `Content-Encoding` (identity, as required) |
| Suffix range `bytes=-1024` | 206, `bytes 744211-745234/745235` |
| Range past the end | 416, `Content-Range: bytes */745235` |
| `If-None-Match` with the ETag | 304 |
| CORS preflight for `Range` | 204, allows GET/HEAD/OPTIONS and `Range`, max-age 86400 |
| Range body vs file bytes | identical (1,000 bytes compared); first bytes are the `PMTiles` magic |
| `globe.wasm` with `br` / gzip only | 200, `Content-Encoding: br` 925,827 B / `gzip` 1,181,373 B, `application/wasm`, immutable |
| `glue.js` with `br`; `index.html` | 200, br 18,161 B; 200, br 409 B, `no-cache` |
| Headless Chrome, page on :8785, tiles on :8786 (cross-origin) | both packs loaded (745,235 B and 368,903 B), no console errors, WebGL2 globe drawn with imagery (`shots/fly-local-crossorigin.png`) |
| Same origin, no `?tiles=` (uses the page's `data-tiles`) | both packs loaded in about 118 ms on localhost |

Found while testing: Caddy 2.10.2 answered plain GETs for precompressed files with `206` and a full `Content-Range`; 2.11.9 answers `200`. The Dockerfile pins 2.11.9.

### Estimated monthly cost on Fly (dfw)

Prices: `shared-cpu-1x` 256 MB is $2.19/month in the cheapest regions and Fly's own price table applies a 1.25x multiplier for dfw, so about $2.74 always on; volumes $0.15/GB-month; outbound $0.02/GB in North America and Europe, $0.04/GB Asia-Pacific and South America, $0.12/GB Africa and India; volume snapshots first 10 GB free; shared IPv4 and the first 10 certificates free. Source: https://fly.io/docs/about/pricing/.

| Tier A (6 GB volume), sessions/month | Fly alone | Fly behind Cloudflare free (90% cache hits, estimate) |
| --- | --- | --- |
| 10k | $4.64 | $3.74 |
| 100k | $13.64 | $4.64 |
| 1M | $103.64 | $13.64 |

Every cell is an estimate: machine always on ($2.74, a ceiling since it stops when idle), volume $0.90, and 5 MB of tiles per session billed at the North America rate. A first visit also downloads the globe once (about 0.95 MB brotli, measured), then it is cached for a year. Tier B (30 GB volume) adds $3.60 a month and tier C (180 GB) adds $26.10 a month on top of the same bandwidth.

### Cutting bandwidth with a free CDN in front

- **Cloudflare's free plan** can cache Fly's responses at no charge. Cloudflare caches files up to 512 MB on Free, Pro and Business plans and checks that limit against the whole file even for a small range (https://developers.cloudflare.com/cache/concepts/default-cache-behavior/). Its Origin Range Requests feature, on all plans since 23 Oct 2026, fetches 1 MiB aligned chunks from the origin and caches them (https://blog.cloudflare.com/origin-range-requests/).
- To use it: split tier A into packs under 512 MB each (for example z0-6 global plus z7-8 by region), add a Cache Rule that caches `*.pmtiles` with Origin Range Requests on, and point a hostname such as `tiles.globalstatus.app` at Fly through Cloudflare.
- Catch: Cloudflare's free plan needs the domain's DNS moved to Cloudflare's nameservers (globalstatus.app is on GoDaddy today), or a separate domain. That is a DNS change Lee would have to approve on its own.
- Without a CDN, add regions only if latency needs it: every extra region needs its own volume copy and machine.

### Native offline packs stay on GitHub Releases

Keep native offline packs (desktop, Android, F-Droid) on **GitHub Releases**: free, files under 2 GiB, no bandwidth limit. Apps don't need CORS, which GitHub release downloads don't send (measured). Fly serves only the web.

### Commands Lee would approve (none have been run)

See `deploy/tiles/README.md` for the same list with notes.

```sh
cd deploy/tiles
TILES=/tiles/v20261121 ./build-site.sh                      # local build, no network
fly apps create globalstatus-tiles --org personal
fly volumes create gs_tiles --app globalstatus-tiles --region dfw --size 6 --yes
fly deploy -c fly.tiles.toml --ha=false
fly ssh console -a globalstatus-tiles -C "mkdir -p /tiles/v20261121"
fly ssh sftp shell -a globalstatus-tiles
#   put /workspace/tiles-pipeline/out/bluemarble-z0-3.pmtiles /tiles/v20261121/bluemarble-z0-3.pmtiles
#   put /workspace/tiles-pipeline/out/citylights-z0-3.pmtiles /tiles/v20261121/citylights-z0-3.pmtiles
curl -sI -H "Range: bytes=0-126" https://globalstatus-tiles.fly.dev/tiles/v20261121/bluemarble-z0-3.pmtiles
```

Optional later, each needing its own yes: `fly certs add tiles.globalstatus.app -a globalstatus-tiles` plus a DNS record, and the Cloudflare setup above.

---

## Background: the options compared before Lee chose Fly

## What we would host

| Tier | Contents | Size | Basis |
| --- | --- | --- | --- |
| A, global light | Blue Marble z0-8, night lights z0-8, global terrain z0-9, Natural Earth | about 5 GB | Estimate. Blue Marble z0-3 = 745,235 B measured; 40 random z8 tiles averaged 3,515 B measured, so z0-8 is about 0.33 GB; night lights about half of that (z0-3 measured 368,903 B); terrain z0-9 about 3.9 GB scaled from the measured 1 x 1 degree Ozarks pack (land only) |
| B, plus detail | Tier A + terrain z0-10 + a US or regional OSM vector basemap | about 25 GB | Estimate; the Ozarks z0-12 vector extract is 2,619,904 B measured and terrain z6-11 is 2,277,180 B measured per square degree |
| C, whole planet | Tier B + the full Protomaps OSM planet z0-15 + terrain z0-11 | about 175 GB | The planet file is 139,673,703,223 B (measured from Protomaps builds.json, build 20261121); terrain about 34 GB estimated |

Traffic assumptions (estimates, to be checked against real use): 5 MB of tiles and about 150 range requests per web session. Native apps download offline packs separately.

## Options

| Option | Published price | Fits | Problems |
| --- | --- | --- | --- |
| Cloudflare R2 | Storage $0.015/GB-month; Class B (reads) $0.36 per million; Class A $4.50 per million; egress free; free tier 10 GB-month, 1M Class A, 10M Class B per month. Source: https://developers.cloudflare.com/r2/pricing/ | Web tiles (range requests, CORS can be set per bucket) | Needs a Cloudflare account and likely a card on file even for the free tier (confirm at signup); billed per read, so very busy months cost in reads, not bandwidth |
| Backblaze B2 | $6.95/TB/month; first 10 GB free; egress free up to 3x average stored, then $0.01/GB; free egress through partner CDNs including Cloudflare; Class A, B, C calls free on pay-as-you-go. Source: https://www.backblaze.com/cloud-storage/pricing | Web tiles, alone or behind Cloudflare | Behind Cloudflare's free CDN, very large PMTiles files are not cached, so each range read goes to B2 (free egress, but slower); check Cloudflare's CDN terms for large binary files |
| GitHub Pages | Free. Site no larger than 1 GB, soft bandwidth limit 100 GB/month, not for commercial or SaaS sites. Source: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits | Only a small starter pack (z0-6 imagery) for the free build | Too small for tiers A-C; the commercial clause conflicts with paid tiers |
| GitHub Releases | Free. Each file under 2 GiB, no limit on total size or bandwidth. Source: https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases | Native offline packs (desktop, Android, F-Droid) | Measured: release downloads redirect to release-assets.githubusercontent.com and answer range requests (206) but send no Access-Control-Allow-Origin header, so browsers cannot read them |
| Fly.io volume + machine (**chosen**) | Volume $0.15/GB-month; smallest machine $2.19/month ($2.74 in dfw); outbound $0.02/GB in North America and Europe. Source: https://fly.io/docs/about/pricing/ | Works; same place as staging | Pays for bandwidth, so the most expensive at scale unless a CDN sits in front |
| Existing globalstatus.app host (GoDaddy, Apache) | No new bill if the plan allows the space | Tier A same-origin (no CORS needed) | Measured: range requests work (HTTP 206 on Cesium.js). Plan storage, inode and bandwidth limits are unknown; Lee would need to check the plan |

## Estimated monthly cost (USD)

| Tier, sessions/month | R2 | B2 alone | B2 behind Cloudflare | Fly (iad prices; dfw above) |
| --- | --- | --- | --- | --- |
| A (5 GB), 10k | $0.00 | $0.35 | $0.00 | $3.94 |
| A, 100k | $1.80 | $4.85 | $0.00 | $12.94 |
| A, 1M | $50.40 | $49.85 | $0.00 | $102.94 |
| B (25 GB), 10k | $0.22 | $0.10 | $0.10 | $6.94 |
| B, 100k | $2.02 | $4.35 | $0.10 | $15.94 |
| B, 1M | $50.62 | $49.35 | $0.10 | $105.94 |
| C (175 GB), 10k | $2.48 | $1.15 | $1.15 | $29.44 |
| C, 100k | $4.28 | $1.15 | $1.15 | $38.44 |
| C, 1M | $52.88 | $45.90 | $1.15 | $128.44 |

Every cell is an estimate from the published prices and the assumptions above (5 MB and 150 reads per session; R2 rounds storage and reads up to the next unit).

## Earlier recommendation (superseded)

Before Lee chose Fly, the suggestion was R2 for web tiles. Fly is now the plan; R2 or B2 stay as a fallback if bandwidth costs climb and no CDN is used.
