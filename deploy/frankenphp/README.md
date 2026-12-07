# FrankenPHP stage for globalstatus/

This runs the same globalstatus/ Cesium site and PHP router as GoDaddy, but
on FrankenPHP (Caddy + PHP 8.4, OPcache on, classic mode), with Will's live
poller from `deploy/globalstatus-live`.

## Poll runner

`start.sh` runs `php poll-runner.php loop` in the background:

- Due HTTP sources (aircraft, jamming, Space & Weather, outages, mesh,
  disease, animal) run as parallel `--solo` child processes, at most
  three at a time, each with its own lock and cadence.
- Adaptive cadence slows a source after several unchanged payload
  hashes, but never faster than its set limit (5 min most, 15 min
  mil/jamming, 3 h wildfires). 5-minute sources stretch to at most
  10 minutes so visitors are never more than about 10 minutes stale.
- Snapshots are hashed (xxh128, else sha1) and written atomically only
  when the normalized payload changes. A small `/api/manifest` lists
  each layer's hash and timestamp so the client fetches only what changed.
- `poll-runner.php grid` every 10 minutes, exclusive of the HTTP wave.
  The image includes `iputils` so the pass uses real ICMP ping.
- Last-poll timestamps and caches live on a 1 GB Fly volume mounted at
  `/app/public/data`, so a restart does not immediately re-poll.
- The machine is always on (`auto_stop` off, `min_machines_running` 1).
- HTTP visitors only read caches, except search and the HF forecast.
  They never hit an upstream for a live layer.

## What changes for visitors

- **Plain JSON routes** are served straight from files, precompressed with
  zstd/br/gzip, and cached for 5 minutes. They never touch PHP:
  `/api/catalog`, `streams`, `amfm`, `designations`, `violence`, `conflicts`,
  `hunger`, `websdr`, `gpsjam`, `radio`, `zones`, `claims`.
- **Live layers** (`/api/outages`, `mil`, `mesh`, `disease`, `animal`,
  `jamming`, `aircraft`, plus `/api/space/*` and `/api/poll-status`):
  runner snapshots are served by Caddy `file_server` with hash-stable
  ETags (write-only-on-change), zstd/gzip precompression, and
  `Cache-Control: public, max-age=60, stale-while-revalidate=600`
  (`max-age=15` on the manifest and poll-status). Until the first poll
  lands, they fall back to the PHP router, which answers "Awaiting poller".
- **`/api/manifest`**: tiny layer → hash, ts index. The client skips
  unchanged layers (mesh and the old `/api/feeds` jamming poll were the
  main waste).
- **Blocked routes:**

  | Request | Response |
  |---|---|
  | `*.php`, `data/`, dotfiles, `*.md` | 404 |
  | `/api/events` (retired stream) | 410 |
  | `POST /api/stop` | 403 |

## Local

```sh
docker build -f deploy/frankenphp/Dockerfile -t globalstatus-franken:local .
docker run --rm -p 8090:8080 globalstatus-franken:local
```

## Fly (staging only)

```sh
flyctl volumes create gsa_data --region dfw --size 1 -a globalstatus-stage --yes
flyctl deploy -c fly.frankenphp.toml -a globalstatus-stage --ha=false
```

`fly.frankenphp.toml`: auto_stop off, min_machines_running 1, 512 MB
shared-cpu-1x, 1 GB volume `gsa_data` at `/app/public/data`. Always
pass `-a globalstatus-stage` and `--ha=false` (no second machine).

## Search sidecar (retrieval only)

`rag/server.py` answers `GET /api/rag/search?q=...[&lat=&lon=&radius_km=&tier=&limit=]` on 127.0.0.1:8791;
Caddy proxies `/api/rag/*` to it (before the `/api/*` PHP route). `GET /api/rag/health` shows RSS, load state
and counters. It ranks the CMS `rag` export that the poller mirrors to `data/cms/v1` (dense bge-small-en-v1.5
int8 + BM25 + geo and tier filters) and never writes answers. Every card cites its source layer.

- Image: `python3 py3-numpy py3-onnxruntime`; the model and vocab are fetched with `ADD --checksum` (same pins as
  `cms/scripts/rag/model.lock.json`). Set `GS_RAG=0` to not start it.
- Memory: about 39 MB idle; about 145 MB with index and model loaded. Loads on the first query, exits after
  `GS_RAG_IDLE_S` (600) idle and `start.sh` restarts it empty. Under `GS_RAG_MIN_AVAIL_MB` (110) free it answers
  keyword-only. Rate limit `GS_RAG_RATE` (30/min per salted-hash client IP, in memory only).
- Live data: only a short "as of" summary of an existing poller file named by a layer's source; nothing is fetched.
- Tests: `python3 -m unittest discover -s deploy/frankenphp/rag/tests`; Playwright in `rag/tests/e2e`
  (`GS_RAG_BASE=http://127.0.0.1:18080 npm test`, Playwright 1.56 for current Chrome).
- Page: `/rag-search.html`.

## HF forecast (VOACAP)

`GET /api/hf/circuit` runs [voacapl](https://github.com/jawatson/voacapl) 0.7.7 in the
image (ITS model, US public domain; Watson's port is CC0) and returns one
Method 30 circuit for the path already in the radio field panel. Nine amateur
band centers, plus the typed frequency, for the current UTC hour. The sunspot
number is the latest NOAA SWPC monthly value, cached for twelve hours. A
repeated path is cached for six hours under `data/voacap-cache/`.

The result is a monthly median. It does not know today's Kp. Antennas are
0 dBi isotropic and the required SNR is 10 dB. Where the binary is absent the
route answers `available: false` and the panel keeps the geometric hops.
Production static hosting does not run this engine.
