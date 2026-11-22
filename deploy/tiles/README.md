# Fly tile server for Global Status (draft, not deployed)

Lee chose Fly.io for tile hosting. This folder is ready to deploy, but **nothing here has been run against Fly**. Every command under "Deploy" needs Lee's explicit go in his chat, because creating the app, the volume and the machine starts billing.

| File | Job |
| --- | --- |
| `Caddyfile` | Static server: byte ranges, CORS, precompressed wasm/js, cache headers, `/healthz` |
| `Dockerfile` | `caddy:2.11.9-alpine` plus the Caddyfile and the built site |
| `fly.tiles.toml` | App `globalstatus-tiles`, region `dfw`, 6 GB volume `gs_tiles` at `/tiles`, 256 MB shared machine with auto-stop |
| `build-site.sh` | Builds the WASM globe into `site/` (content-hashed `/pkg/<hash>/`, `.br` and `.gz` sidecars) |
| `index.template.html` | Page shell; `data-tiles` sets the pack folder |
| `local-test.sh` | Starts the Caddy binary locally and checks ranges, CORS and encodings with curl |

## Layout on the server

- `/` and `/pkg/<hash>/...`: the globe (baked into the image).
- `/tiles/<version>/<pack>.pmtiles`: packs on the volume. Never overwrite a pack; put a rebuild in a new version folder and bump `TILES` in `build-site.sh`. That is what makes the one-year `immutable` cache header safe.
- `/healthz`: Fly health check.

## Local test (no Fly, no Docker)

```sh
TILES=/tiles/v20261121 deploy/tiles/build-site.sh
CADDY=/path/to/caddy PACKS=/workspace/tiles-pipeline/out deploy/tiles/local-test.sh
```

## Deploy (only after Lee's go)

```sh
cd deploy/tiles
TILES=/tiles/v20261121 ./build-site.sh
fly apps create globalstatus-tiles --org personal
fly volumes create gs_tiles --app globalstatus-tiles --region dfw --size 6 --yes
fly deploy -c fly.tiles.toml --ha=false
fly ssh console -a globalstatus-tiles -C "mkdir -p /tiles/v20261121"
fly ssh sftp shell -a globalstatus-tiles
#   put /workspace/tiles-pipeline/out/bluemarble-z0-3.pmtiles /tiles/v20261121/bluemarble-z0-3.pmtiles
#   put /workspace/tiles-pipeline/out/citylights-z0-3.pmtiles /tiles/v20261121/citylights-z0-3.pmtiles
curl -sI -H "Range: bytes=0-126" https://globalstatus-tiles.fly.dev/tiles/v20261121/bluemarble-z0-3.pmtiles
```

Notes:
- `--ha=false` matters: a volume attaches to one machine, and Fly's default would try to start two.
- If the machine has auto-stopped, `fly ssh` needs it running: `fly machine start -a globalstatus-tiles` first.
- Volume `--yes` skips Fly's warning that a single volume has no replica. Packs are rebuildable from `rust/tools/tiles/`, and Fly keeps daily snapshots (first 10 GB free).
- Tear-down, if wanted: `fly apps destroy globalstatus-tiles` (also deletes the volume).

Optional later, each needing its own yes: a custom hostname (`fly certs add tiles.globalstatus.app -a globalstatus-tiles` plus a DNS record) and Cloudflare's free CDN in front (needs the domain's DNS on Cloudflare; see `docs/engine/HOSTING.md`).

## Estimated cost (see docs/engine/HOSTING.md)

Tier A, Fly alone: about $4.64 a month at 10k sessions, $13.64 at 100k and $103.64 at 1M. With Cloudflare's free cache in front at a 90% hit rate: about $3.74, $4.64 and $13.64. All estimates: always-on machine $2.74, volume $0.90, 5 MB per session at $0.02/GB.

## Still to build in the engine

The engine currently downloads each pack whole, which suits the small z0-3 starter packs. Tier A packs (hundreds of MB) need the engine to read PMTiles by byte range, which the server already supports.
