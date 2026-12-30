#!/bin/sh
# Runs as user app after gs-cms-start. Setup happens in the background so Fly's
# health check passes during a first install; the gate shows a wait page.
set -eu
RUN="$GS_DEV_RUN"
MARK="$GS_DEV_DATA/db/.gsdev-ready"
ID="${FLY_IMAGE_REF:-local-$(date +%s)}"

if [ "${GS_DEV_FRANKENPHP_CLI:-0}" = 1 ]; then phprun() { "$GS_DEV_FRANKENPHP" php-cli "$@"; }; else phprun() { php "$@"; }; fi
if [ -d "$GS_DEV_APP/web/modules/custom/gs_digest" ]; then export GS_DEV_HAS_DIGEST=1; fi
phprun "$GS_DEV_APP/dev/render-caddy.php" "$1" "$RUN/Caddyfile"

if [ ! -f "$MARK" ] || [ "$(cat "$MARK")" != "$ID" ]; then
  touch "$RUN/busy"
  (
    if "$GS_DEV_APP/dev/setup-db.sh"; then
      printf '%s' "$ID" > "$MARK"
    else
      echo "gs-dev: database setup failed"
      touch "$RUN/failed"
    fi
    rm -f "$RUN/busy"
  ) &
fi

exec "$GS_DEV_FRANKENPHP" run --config "$RUN/Caddyfile" --adapter caddyfile
