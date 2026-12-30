#!/usr/bin/env bash
# Download the pinned embedding model into $1 (default ./model) and verify sha256.
set -euo pipefail
D="${1:-$(dirname "$0")/model}"; mkdir -p "$D"
python3 - "$D" "$(dirname "$0")/model.lock.json" <<'PY'
import hashlib, json, os, sys, urllib.request
d, lock = sys.argv[1], json.load(open(sys.argv[2]))
for name, f in lock["files"].items():
    p = os.path.join(d, name)
    if not (os.path.exists(p) and hashlib.sha256(open(p, "rb").read()).hexdigest() == f["sha256"]):
        urllib.request.urlretrieve(f["url"], p)
    got = hashlib.sha256(open(p, "rb").read()).hexdigest()
    assert got == f["sha256"], f"{name}: sha256 mismatch {got}"
    print("ok", name)
PY
