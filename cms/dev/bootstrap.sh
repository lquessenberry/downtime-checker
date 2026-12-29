#!/usr/bin/env bash
# One-time creation of the dev sandbox by someone signed in to flyctl with
# access to the Fly org. Touches only globalstatus-cms-dev.
#   read -rs GS_DEV_AUTH_PASSWORD && export GS_DEV_AUTH_PASSWORD
#   bash cms/dev/bootstrap.sh            # app, volume, secrets
#   bash cms/dev/build.sh deploy         # first deploy (allocates public IPs)
#   bash cms/dev/bootstrap.sh certs      # certificates and the DNS records to add
set -euo pipefail
cd "$(dirname "$0")/.."
APP=globalstatus-cms-dev
ORG="${GS_DEV_ORG:-global-status}"
FLY="$(command -v flyctl || command -v fly)"

if [ "${1:-}" = certs ]; then
  for d in $(sed -nE "s/^  '([^']+)' =>.*/\1/p" dev/domains.php); do
    "$FLY" certs show "dev.$d" --app "$APP" > /dev/null 2>&1 || "$FLY" certs add "dev.$d" --app "$APP" > /dev/null
    echo "== dev.$d (add only; do not edit existing records)"
    "$FLY" certs setup "dev.$d" --app "$APP"
  done
  exit 0
fi

pw="${GS_DEV_AUTH_PASSWORD:-}"
if [ "${#pw}" -lt 16 ] || [ "${#pw}" -gt 72 ] || [[ "$pw" == *$'\n'* ]]; then
  echo "Set GS_DEV_AUTH_PASSWORD to 16-72 characters on one line first." >&2; exit 1
fi
if "$FLY" status --app "$APP" > /dev/null 2>&1; then
  echo "$APP already exists; leaving its volume and secrets alone."
  exit 0
fi
"$FLY" apps create "$APP" --org "$ORG"
"$FLY" volumes create gs_cms_dev_data --app "$APP" --region dfw --size 1 --snapshot-retention 1 --yes
# Passed on stdin so the values stay out of the process list and shell history.
printf 'DRUPAL_HASH_SALT=%s\nGS_DEV_AUTH_PASSWORD=%s\n' "$(openssl rand -hex 48)" "$pw" | "$FLY" secrets import --app "$APP" --stage
