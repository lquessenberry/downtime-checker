#!/usr/bin/env bash
# Upload a vectors.json delta to the CMS machine, then `drush gs:rag:import-vectors` and `drush gs:export`.
# flyctl machine exec rejects payloads over ~12 KB, so the gzipped file goes up as 12 KB base64 pieces,
# is checked by sha256 on the machine, and removed afterwards. Existing app only.
# Usage: push-vectors.sh vectors.json MACHINE_ID APP
set -euo pipefail
export PATH="$HOME/.fly/bin:$PATH"
F="$1"; M="$2"; A="$3"; R=/tmp/gs-rag-vectors.json
X(){ for t in 1 2 3; do timeout 150 flyctl machine exec "$M" -a "$A" --timeout 140 "$1" 2>&1 && return 0; sleep 2; done; return 1; }
gzip -9 -c "$F" > "$F.gz"
X "sh -c ': > $R.b64'" >/dev/null
n=0
base64 -w0 "$F.gz" | fold -w 12000 | while IFS= read -r chunk || [ -n "$chunk" ]; do X "sh -c 'printf %s $chunk >> $R.b64'" >/dev/null || { echo "CHUNK $n FAILED"; exit 1; }; n=$((n+1)); done
X "sh -c 'base64 -d $R.b64 | gunzip > $R && rm $R.b64'" >/dev/null
SUM=$(sha256sum "$F" | cut -d' ' -f1); GOT=$(X "sha256sum $R" | grep -o '^[a-f0-9]\{64\}' | head -1)
[ "$SUM" = "$GOT" ] || { echo "UPLOAD MISMATCH"; exit 1; }
X "su app -s /bin/sh -c 'cd /app && drush gs:rag:import-vectors $R && drush gs:export'"
X "rm -f $R"
