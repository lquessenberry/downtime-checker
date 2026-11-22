#!/usr/bin/env bash
# Build the globe for the browser and measure every stage (raw, gzip -9, brotli 11).
# Local only: no network, no deploy. Needs wasm-bindgen-cli matching Cargo.lock and binaryen's wasm-opt.
#   WASM_OPT=/path/to/wasm-opt rust/tools/measure-wasm.sh OUT_DIR
set -euo pipefail
OUT=${1:-/tmp/gs-wasm}; WOPT=${WASM_OPT:-wasm-opt}
cd "$(dirname "$0")/.."
rm -rf "$OUT"; mkdir -p "$OUT"
sz() { python3 - "$1" <<'P'
import sys, gzip, brotli
b = open(sys.argv[1], 'rb').read()
print(f"{len(b)}\t{len(gzip.compress(b, 9))}\t{len(brotli.compress(b, quality=11))}")
P
}
cargo build -q -p downtime-globe-native --lib --target wasm32-unknown-unknown --profile wasm-release
W=${CARGO_TARGET_DIR:-target}/wasm32-unknown-unknown/wasm-release/downtime_globe_native.wasm
printf "stage\traw\tgzip9\tbrotli11\n"
printf "cargo wasm-release\t"; sz "$W"
wasm-bindgen --target web --no-typescript --remove-name-section --remove-producers-section --out-dir "$OUT" "$W"
printf "wasm-bindgen\t"; sz "$OUT/downtime_globe_native_bg.wasm"
printf "js glue\t"; sz "$OUT/downtime_globe_native.js"
FEAT="--enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals --enable-reference-types --enable-multivalue"
for o in Oz Os O3; do
  $WOPT -$o $FEAT --strip-debug --strip-producers "$OUT/downtime_globe_native_bg.wasm" -o "$OUT/globe-$o.wasm"
  printf "wasm-opt -$o\t"; sz "$OUT/globe-$o.wasm"
done
