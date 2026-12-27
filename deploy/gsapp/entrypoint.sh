#!/bin/sh
# Live Alpine gsapp entrypoint. Keep BusyBox crond and the existing crontabs.
# php83-fpm is the live PHP runtime. Do not replace this with Debian cron.
set -eu
ROOT=/usr/share/nginx/html
mkdir -p "$ROOT/data"
chmod a+rwX "$ROOT/data" || true
if [ ! -e "$ROOT/data/mesh.lock" ]; then
  touch "$ROOT/data/mesh.lock" || true
fi
chmod a+rw "$ROOT/data/mesh.lock" 2>/dev/null || true

if command -v php-fpm83 >/dev/null 2>&1; then
  php-fpm83 -D
elif command -v php-fpm >/dev/null 2>&1; then
  php-fpm -D
fi

# Preserve per-app BusyBox crontabs already written on the machine/volume.
if [ -f /etc/crontabs/root ]; then
  crond
fi

if ! nginx -t; then
  echo "nginx -t failed" >&2
  exit 1
fi
exec nginx -g 'daemon off;'
