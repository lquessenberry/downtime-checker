#!/usr/bin/env bash
# Build the globe for wasm32 and measure each stage. No network, no deploy.
set -euo pipefail
export PATH=$HOME/.cargo/bin:$PATH CARGO_TARGET_DIR=/workspace/rust-globe-engine/target-wasm
WOPT=/tmp/binaryen-version_123/bin/wasm-opt
cd /workspace/rust-globe-engine/rust
out=/workspace/rust-globe-engine/wasm-out; rm -rf $out; mkdir -p $out
sz(){ python3 - "$1" <<'P'
import sys,gzip,brotli
b=open(sys.argv[1],'rb').read()
print(f"{len(b)}\t{len(gzip.compress(b,9))}\t{len(brotli.compress(b,quality=11))}")
P
}
printf "stage\traw\tgzip9\tbrotli11\n"
for prof in release wasm-release; do
  t0=$(date +%s); cargo build -q -p downtime-globe-native --lib --target wasm32-unknown-unknown --profile $prof 2>/dev/null; t1=$(date +%s)
  dir=$prof; [ $prof = release ] && dir=release
  w=$CARGO_TARGET_DIR/wasm32-unknown-unknown/$dir/downtime_globe_native.wasm
  printf "$prof cargo (${t1}-${t0}s)\t"; sz $w
  wasm-bindgen --target web --no-typescript --out-dir $out/$prof $w
  printf "$prof wasm-bindgen\t"; sz $out/$prof/downtime_globe_native_bg.wasm
  printf "$prof js glue\t"; sz $out/$prof/downtime_globe_native.js
  $WOPT -Oz --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals --enable-reference-types --enable-multivalue $out/$prof/downtime_globe_native_bg.wasm -o $out/$prof/opt.wasm
  printf "$prof wasm-opt -Oz\t"; sz $out/$prof/opt.wasm
done
