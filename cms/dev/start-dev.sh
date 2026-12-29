#!/bin/sh
# Dev entrypoint. Prepares the dev-only environment, then hands over to the
# unchanged gs-cms-start. gs-dev-serve (dev/serve-dev.sh) runs when that script
# starts FrankenPHP, so dev setup always follows its backup and updatedb.
set -eu
APP="${GS_DEV_APP:-/app}"
DATA="${GS_DEV_DATA:-/data}"
RUN="${GS_DEV_RUN:-/run/gs-dev}"

case "${FLY_APP_NAME:-}" in
  ""|globalstatus-cms-dev) ;;
  *) echo "gs-dev: refusing to run on Fly app ${FLY_APP_NAME}"; exit 1 ;;
esac
[ "${DRUPAL_ENV:-}" = "dev" ] || { echo "gs-dev: DRUPAL_ENV must be dev"; exit 1; }
pw="${GS_DEV_AUTH_PASSWORD:-}"
[ "${#pw}" -ge 16 ] && [ "${#pw}" -le 72 ] || { echo "gs-dev: GS_DEV_AUTH_PASSWORD (16-72 chars) is required"; exit 1; }
salt="${DRUPAL_HASH_SALT:-}"
[ "${#salt}" -ge 32 ] || { echo "gs-dev: DRUPAL_HASH_SALT is required"; exit 1; }

# Sandbox guards: no real mail, payments or ads.
unset RESEND_API_KEY STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET GS_ADS_ENABLED GS_ALTNET_ADS
export GS_RESEND_DRY_RUN=1 GS_STRIPE_STUB=1

export GS_DEV_APP="$APP" GS_DEV_DATA="$DATA" GS_DEV_RUN="$RUN"
export GS_DEV_PORT="${GS_DEV_PORT:-8080}" GS_DEV_BRIDGE_PORT="${GS_DEV_BRIDGE_PORT:-8082}"
export PORT="${GS_DEV_INNER_PORT:-8081}"
case "${GS_DEV_UPSTREAM:-public}" in
  public) export GS_APP_UPSTREAM="127.0.0.1:$GS_DEV_BRIDGE_PORT" ;;
  off) export GS_APP_UPSTREAM="" ;;
  *) export GS_APP_UPSTREAM="$GS_DEV_UPSTREAM" ;;
esac

mkdir -p "$DATA/db" "$RUN"
rm -f "$RUN/busy" "$RUN/failed" "$RUN/Caddyfile"
if [ "$(id -u)" = 0 ]; then chown app:app "$DATA/db" "$RUN"; fi
chmod 0700 "$RUN"

# A seed cut short by a stop or failure is discarded and started again.
DB="${DRUPAL_SQLITE_PATH:-$DATA/db/gs.sqlite}"
if [ -f "$DATA/db/.gsdev-seeding" ]; then
  echo "gs-dev: discarding an unfinished seed"
  rm -f "$DB" "$DB-wal" "$DB-shm" "$DB-journal" "$DATA/db/.gsdev-seeding"
  rm -rf "$DATA/files/gs-export"
fi

# gs-cms-start ends in "exec ... frankenphp run"; this shim intercepts that one call.
GS_DEV_FRANKENPHP="$(command -v frankenphp)"
export GS_DEV_FRANKENPHP
export PATH="$APP/dev/shim:$PATH"
exec gs-cms-start
