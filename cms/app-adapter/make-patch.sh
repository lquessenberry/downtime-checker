#!/usr/bin/env bash
# Rebuilds globalstatus-cms-loader.patch from gs-cms-loader.js + three small
# edits, against the globalstatus/ tree in this checkout. Never writes to
# globalstatus/ (works in a temp dir). Check: git apply --check <patch>.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/a/globalstatus" "$T/b/globalstatus"
for f in index.html extra-layers.js custom-packs-loader.js; do
  cp "$repo/globalstatus/$f" "$T/a/globalstatus/"; cp "$repo/globalstatus/$f" "$T/b/globalstatus/"
done
cp "$here/gs-cms-loader.js" "$T/b/globalstatus/"
python3 - "$T/b/globalstatus" <<'PY'
import sys
from pathlib import Path
d = Path(sys.argv[1])
def sub(f, a, b):
    p = d / f; s = p.read_text(); assert s.count(a) == 1, (f, a); p.write_text(s.replace(a, b))
sub("index.html", '  <script src="/extra-layers-registry.js?v=20261127a"></script>\n',
    '  <!-- CMS catalogs (static export). Empty content = bundled catalogs only. -->\n'
    '  <meta name="gs-cms-base" content="" />\n'
    '  <script src="/gs-cms-loader.js?v=20261129cms1"></script>\n'
    '  <script src="/extra-layers-registry.js?v=20261127a"></script>\n')
sub("extra-layers.js", "  const REG = root.GSX_REGISTRY || { layers: [], newGroups: [] };",
    "  // CMS export (cached by gs-cms-loader.js on an earlier visit) wins; bundled registry is the fallback.\n"
    "  const REG = root.GSX_CMS_REGISTRY || root.GSX_REGISTRY || { layers: [], newGroups: [] };")
sub("custom-packs-loader.js", '''      const p = fetch("/layers-data/" + file, { cache: "force-cache" }).then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });''', '''      const load = (url) => fetch(url, { cache: "force-cache" }).then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
      const bundled = "/layers-data/" + file;
      // CMS pack (content-hashed, immutable) when known; the bundled file if it fails.
      const url = window.GsCms ? window.GsCms.packUrl(file) : bundled;
      const p = url === bundled ? load(bundled) : load(url).catch(() => load(bundled));''')
PY
(cd "$T" && git diff --no-index a/globalstatus b/globalstatus || true) \
  | sed -e 's#a/a/globalstatus#a/globalstatus#g; s#b/b/globalstatus#b/globalstatus#g; s#a/b/globalstatus#a/globalstatus#g' \
  > "$here/globalstatus-cms-loader.patch"
(cd "$repo" && git apply --check "$here/globalstatus-cms-loader.patch") && echo "patch ok: $here/globalstatus-cms-loader.patch"
