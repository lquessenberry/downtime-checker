#!/usr/bin/env bash
# Local check of the Fly tile server with the caddy binary (no Docker, no network).
#   CADDY=/path/to/caddy PACKS=/workspace/tiles-pipeline/out deploy/tiles/local-test.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CADDY=${CADDY:-caddy}; PACKS=${PACKS:-/workspace/tiles-pipeline/out}; PORT=${PORT:-8777}
T=$(mktemp -d); mkdir -p "$T/v20261121"; cp "$PACKS"/*.pmtiles "$T/v20261121/"
SITE_ROOT="$HERE/site" TILES_ROOT="$T" PORT=$PORT "$CADDY" run --config "$HERE/Caddyfile" --adapter caddyfile >"$T/caddy.log" 2>&1 &
PID=$!; trap 'kill $PID; rm -rf "$T"' EXIT
for _ in $(seq 50); do curl -fs "http://127.0.0.1:$PORT/healthz" >/dev/null && break; sleep 0.1; done
B=http://127.0.0.1:$PORT; P=$B/tiles/v20261121/bluemarble-z0-3.pmtiles; O="Origin: https://globalstatus.app"
show() { echo "== $1"; shift; curl -s -o /dev/null -D - "$@" | tr -d '\r' | grep -iE '^(HTTP|content-|accept-ranges|access-control|cache-control|cross-origin|vary|etag)' ; }
show "healthz" "$B/healthz"
show "PMTiles header range 0-126 (CORS GET)" -H "$O" -H "Range: bytes=0-126" "$P"
show "PMTiles mid-file range, br requested (must stay identity)" -H "$O" -H "Range: bytes=200000-216383" -H "Accept-Encoding: br, gzip" "$P"
show "PMTiles suffix range" -H "Range: bytes=-1024" "$P"
show "PMTiles out-of-range" -H "Range: bytes=99999999-" "$P"
show "PMTiles conditional (If-None-Match)" -H "If-None-Match: $(curl -sI "$P" | tr -d '\r' | awk -F': ' 'tolower($1)=="etag"{print $2}')" "$P"
show "CORS preflight for Range" -X OPTIONS -H "$O" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: range" "$P"
show "wasm with br" -H "Accept-Encoding: br, gzip" "$(grep -o '/pkg/[^"]*globe.wasm' "$HERE/site/index.html" | head -1 | sed "s#^#$B#")"
show "wasm with gzip only" -H "Accept-Encoding: gzip" "$(grep -o '/pkg/[^"]*globe.wasm' "$HERE/site/index.html" | head -1 | sed "s#^#$B#")"
show "glue.js with br" -H "Accept-Encoding: br" "$(grep -o '/pkg/[^"]*glue.js' "$HERE/site/index.html" | head -1 | sed "s#^#$B#")"
show "index.html" -H "Accept-Encoding: br" "$B/"
echo "== byte check: range body equals file bytes"
curl -s -H "Range: bytes=1000-1999" "$P" | cmp - <(dd if="$T/v20261121/bluemarble-z0-3.pmtiles" bs=1 skip=1000 count=1000 2>/dev/null) && echo "identical (1000 bytes)"
echo "== PMTiles magic"; curl -s -H "Range: bytes=0-7" "$P" | head -c 7; echo
