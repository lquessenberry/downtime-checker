#!/bin/sh
# CLI/runner trigger for the feature-drop pipeline.
# Use from a Grok Bot routine on a GitHub push / PR-merge event, or at the end of the sync routine.
#
#   scripts/feature-drop/run-on-event.sh                 # fetch + process new first-parent commits since the cursor
#   scripts/feature-drop/run-on-event.sh event.json      # process a GitHub push / pull_request webhook payload
#
# Env (optional): FEATURE_DROP_REPO (default: this repo), FEATURE_DROP_OUT (default /workspace/feature-drop-signals),
#   FEATURE_DROP_CMS_URL (e.g. https://globalstatus-cms-stage.fly.dev),
#   FEATURE_DROP_INGEST_SECRET_FILE (e.g. /workspace/feature-drop-signals/.ingest-secret)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=${FEATURE_DROP_REPO:-$(cd "$HERE/../.." && pwd)}
OUT=${FEATURE_DROP_OUT:-/workspace/feature-drop-signals}
mkdir -p "$OUT"
if [ -z "${FEATURE_DROP_CMS_URL:-}" ] && [ -f "$OUT/cms-url" ]; then FEATURE_DROP_CMS_URL=$(cat "$OUT/cms-url"); export FEATURE_DROP_CMS_URL; fi
if [ -z "${FEATURE_DROP_INGEST_SECRET_FILE:-}" ] && [ -f "$OUT/.ingest-secret" ]; then FEATURE_DROP_INGEST_SECRET_FILE="$OUT/.ingest-secret"; export FEATURE_DROP_INGEST_SECRET_FILE; fi
if [ "$#" -ge 1 ]; then
  exec node "$HERE/watch.mjs" --repo "$REPO" --out "$OUT" --fetch --event "$1"
else
  exec node "$HERE/watch.mjs" --repo "$REPO" --out "$OUT" --fetch
fi
