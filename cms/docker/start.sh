#!/bin/sh
# Prepare the volume (first boot), run pending DB updates if the site is installed, then serve.
set -eu
mkdir -p /data/db /data/files /data/private /data/backups /data/tmp /data/caddy-data
chown -R app:app /data
chmod 0700 /data/db /data/private /data/backups

installed=1
if [ "${DB_DRIVER:-sqlite}" = "sqlite" ] && [ ! -s "${DRUPAL_SQLITE_PATH:-/data/db/gs.sqlite}" ]; then installed=0; fi
if [ "$installed" = "1" ] && [ "${DRUPAL_RUN_UPDATES:-1}" = "1" ] && su-exec app drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  su-exec app gs-backup pre-deploy || echo "gs-cms: backup skipped"
  su-exec app drush updatedb -y || echo "gs-cms: updatedb failed, serving anyway"
  su-exec app drush cache:rebuild || true
fi

exec su-exec app frankenphp run --config /etc/frankenphp/Caddyfile
