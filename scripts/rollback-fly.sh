#!/bin/sh
# Dry-run rollback helper. This repository change does not deploy.
# CI or Lee can call:
#   scripts/rollback-fly.sh globalstatus-cms-stage
#   GS_ALLOW_ROLLBACK=1 scripts/rollback-fly.sh globalstatus-cms-stage
set -eu
app="${1:-}"
if [ -z "$app" ]; then
  echo "usage: $0 <fly-app>" >&2
  exit 2
fi
echo "Rollback plan for $app"
echo "1. flyctl releases -a $app"
echo "2. flyctl releases rollback -a $app"
echo "3. Re-run php scripts/predeploy-cms-check.php and python3 scripts/smoke-live-domains.py"
if [ "${GS_ALLOW_ROLLBACK:-0}" != "1" ]; then
  echo "Dry run only. Set GS_ALLOW_ROLLBACK=1 to execute flyctl releases rollback."
  exit 0
fi
flyctl releases rollback -a "$app"
