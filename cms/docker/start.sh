#!/bin/sh
# Prepare the volume (first boot), run pending DB updates if the site is installed, then serve.
set -eu
mkdir -p /data/db /data/files /data/private /data/backups /data/tmp /data/caddy-data
chown -R app:app /data
chmod 0700 /data/db /data/private /data/backups

# Per-domain multisite kept on the volume (/data/multisite): restore the site
# folders, sites.php, trusted hosts, Caddy multisite rules and the extra modules
# (cesium_ion, gs_apps, gs_start, key) on every boot, before drush updatedb and
# before FrankenPHP starts. A new image otherwise starts without them, and the
# public domains then fail Drupal's trusted-host check. Never touches the
# SQLite databases under /data/db.
if [ -x /data/multisite/restore.sh ]; then
  /data/multisite/restore.sh --from-start || echo "gs-cms: multisite restore failed"
fi

installed=1
if [ "${DB_DRIVER:-sqlite}" = "sqlite" ] && [ ! -s "${DRUPAL_SQLITE_PATH:-/data/db/gs.sqlite}" ]; then installed=0; fi
# Backup + updatedb + cache rebuild only when the image changed (a deploy), not on
# every wake from auto-stop: a wake then serves in about a second instead of ~18 s.
# Fly sets FLY_IMAGE_REF; without it (local Docker) the old always-run behaviour stays.
marker=/data/.gs-booted-image
image="${FLY_IMAGE_REF:-}"
if [ -n "$image" ] && [ -f "$marker" ] && [ "$(cat "$marker")" = "$image" ] && [ "${DRUPAL_FORCE_UPDATES:-0}" != "1" ]; then
  echo "gs-cms: same image as last boot, skipping backup/updatedb (fast wake)"
elif [ "$installed" = "1" ] && [ "${DRUPAL_RUN_UPDATES:-1}" = "1" ] && su-exec app drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  su-exec app gs-backup pre-deploy || echo "gs-cms: backup skipped"
  if su-exec app drush updatedb -y; then
    [ -n "$image" ] && printf '%s' "$image" > "$marker" && chown app:app "$marker"
  else
    echo "gs-cms: updatedb failed, serving anyway (will retry next boot)"
  fi
  su-exec app drush cache:rebuild || true
fi

# Enable the wiki fragment module on the control plane and any restored
# brand sites. Safe to re-run; Drupal skips already-enabled modules.
if [ "$installed" = "1" ]; then
  su-exec app drush en gs_wiki_front -y >/dev/null 2>&1 || echo "gs-cms: gs_wiki_front enable skipped"
  if [ -f /app/web/sites/sites.php ]; then
    for dir in /app/web/sites/*/; do
      site=$(basename "$dir")
      [ "$site" = "default" ] && continue
      [ -f "$dir/settings.php" ] || continue
      su-exec app drush --uri="https://$site" en gs_wiki_front -y >/dev/null 2>&1 || true
    done
  fi
fi

mkdir -p /data/wiki-front-cache
chown -R app:app /data/wiki-front-cache

# Astro wiki front: localhost only. If it fails to start, Drupal keeps /wiki.
if [ "${GS_WIKI_ASTRO:-0}" = "1" ] && [ ! -f /data/wiki-front.off ]; then
  if [ -f /app/wiki-front/server.mjs ]; then
    su-exec app env GS_WIKI_ASTRO=1 NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=96}" \
      node /app/wiki-front/server.mjs >/data/tmp/wiki-front.log 2>&1 &
    echo $! > /data/tmp/wiki-front.pid
    chown app:app /data/tmp/wiki-front.pid /data/tmp/wiki-front.log 2>/dev/null || true
    ok=0
    i=0
    while [ "$i" -lt 20 ]; do
      if wget -qO- http://127.0.0.1:4321/_wiki-cache/health >/dev/null 2>&1; then ok=1; break; fi
      i=$((i + 1))
      sleep 1
    done
    if [ "$ok" != "1" ]; then
      echo "gs-cms: wiki Astro did not become healthy; Drupal will serve /wiki"
      export GS_WIKI_ASTRO=0
    else
      echo "gs-cms: wiki Astro pilot listening on 127.0.0.1:4321"
    fi
  else
    echo "gs-cms: wiki Astro build missing; Drupal will serve /wiki"
    export GS_WIKI_ASTRO=0
  fi
fi

exec su-exec app frankenphp run --config /etc/frankenphp/Caddyfile
