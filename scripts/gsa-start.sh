#!/bin/sh
set -eu
# Volume-backed apps (globalstatus, noglobe, bigfoot) keep crond. Other apps
# can set GS_ENABLE_CROND=0. PHP-FPM needs a writable data dir for mesh.lock.
mkdir -p /app/data
chmod a+rwX /app/data || true
if [ ! -e /app/data/mesh.lock ]; then
  touch /app/data/mesh.lock || true
fi
chmod a+rw /app/data/mesh.lock 2>/dev/null || true

php-fpm --nodaemonize &
sleep 0.4
php /app/poll-runner.php loop &
if [ "${GS_ENABLE_CROND:-1}" != "0" ]; then
  if command -v cron >/dev/null 2>&1; then
    cron
  elif command -v crond >/dev/null 2>&1; then
    crond
  fi
fi
if ! nginx -t; then
  echo "nginx -t failed" >&2
  cat /etc/nginx/nginx.conf >&2
  ls -la /etc/nginx/conf.d >&2
  exit 1
fi
exec nginx -g 'daemon off;'
