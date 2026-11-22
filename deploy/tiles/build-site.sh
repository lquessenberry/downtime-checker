#!/usr/bin/env bash
# Build the WASM globe into a static site folder. Local only (no upload).
#   TILES=/tiles/v20261121 deploy/tiles/build-site.sh
# Options (env): OUT (default deploy/tiles/site), BASE (URL path the site is
# served under, default ""), TILES (PMTiles folder or URL), DAY / NIGHT
# (comma-separated packs to try, best first), API (origin for /api/*, ""
# means same origin).
# Needs the wasm32 target, wasm-bindgen-cli matching Cargo.lock, python3 + brotli.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
RUST="$HERE/../../rust"
TILES=${TILES:-/tiles/v20261121}
DAY=${DAY:-bluemarble-z0-7.pmtiles,bluemarble-z0-3.pmtiles}
NIGHT=${NIGHT:-citylights-z0-6.pmtiles,citylights-z0-3.pmtiles}
API=${API:-}
BASE=${BASE:-}
OUT=${OUT:-$HERE/site}
TARGET=${CARGO_TARGET_DIR:-$RUST/target}
( cd "$RUST" && CARGO_TARGET_DIR="$TARGET" cargo build -q -p downtime-globe-native --lib \
    --target wasm32-unknown-unknown --profile wasm-release )
TMP=$(mktemp -d)
wasm-bindgen --target web --no-typescript --remove-name-section --remove-producers-section \
  --out-dir "$TMP" "$TARGET/wasm32-unknown-unknown/wasm-release/downtime_globe_native.wasm"
# wasm-opt is skipped on purpose: it made the brotli file bigger in every test.
HASH=$(cat "$TMP/downtime_globe_native_bg.wasm" "$TMP/downtime_globe_native.js" | sha256sum | cut -c1-12)
rm -rf "$OUT"; mkdir -p "$OUT/pkg/$HASH"
mv "$TMP/downtime_globe_native_bg.wasm" "$OUT/pkg/$HASH/globe.wasm"
sed 's/downtime_globe_native_bg\.wasm/globe.wasm/g' "$TMP/downtime_globe_native.js" > "$OUT/pkg/$HASH/glue.js"
sed -e "s#__BASE__#$BASE#g" -e "s#__HASH__#$HASH#g" -e "s#__TILES__#$TILES#g" \
    -e "s#__DAY__#$DAY#g" -e "s#__NIGHT__#$NIGHT#g" -e "s#__API__#$API#g" \
    "$HERE/index.template.html" > "$OUT/index.html"
rm -rf "$TMP"
python3 - "$OUT" <<'P'
import sys, os, gzip, brotli
for root, _, files in os.walk(sys.argv[1]):
    for f in files:
        if f.endswith(('.wasm', '.js', '.html')):
            p = os.path.join(root, f); b = open(p, 'rb').read()
            open(p + '.br', 'wb').write(brotli.compress(b, quality=11))
            open(p + '.gz', 'wb').write(gzip.compress(b, 9, mtime=0))
            print(f"{os.path.relpath(p, sys.argv[1])}\t{len(b)}\tbr {os.path.getsize(p + '.br')}\tgz {os.path.getsize(p + '.gz')}")
P
echo "site built in $OUT: pkg/$HASH, base '$BASE', tiles $TILES ($DAY | $NIGHT), api '${API:-same origin}'"
