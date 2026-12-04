#!/usr/bin/env bash
# Upload a vectors.json delta to the CMS machine in 1.5 MB base64 chunks (flyctl machine exec),
# verify sha256 there, run `drush gs:rag:import-vectors`, then `gs:export`.
# Uses an existing app only. Usage: push-vectors.sh vectors.json MACHINE_ID APP
set -euo pipefail
export PATH="$HOME/.fly/bin:$PATH"
F="$1"; M="$2"; A="$3"; R=/tmp/gs-rag-vectors.json
X(){ timeout 150 flyctl machine exec "$M" -a "$A" --timeout 140 "$1" 2>&1; }
X "sh -c ': > $R.b64'" >/dev/null
base64 -w0 "$F" | fold -w 1500000 | while IFS= read -r chunk; do X "sh -c 'printf %s $chunk >> $R.b64'" >/dev/null; done
X "sh -c 'base64 -d $R.b64 > $R && rm $R.b64'" >/dev/null
SUM=$(sha256sum "$F" | cut -d' ' -f1); GOT=$(X "sha256sum $R" | grep -o '^[a-f0-9]\{64\}' | head -1)
[ "$SUM" = "$GOT" ] || { echo "UPLOAD MISMATCH"; exit 1; }
X "sh -c 'drush gs:rag:import-vectors $R && drush gs:export && rm -f $R'"
