#!/bin/sh
# Prepare the volume (first boot), run pending DB updates if the site is installed, then serve.
set -eu
# Fail the boot if the page-cache subscriber imports a class Drupal does not ship.
# RequestPolicy\KillSwitch caused a fatal error on staging; the real class is ResponsePolicy\KillSwitch.
subscriber=/app/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php
if [ -f "$subscriber" ] && grep -q 'Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch' "$subscriber"; then
  echo "gs-cms: PrivateCacheSubscriber imports missing RequestPolicy\\\\KillSwitch" >&2
  exit 1
fi
if [ -f /app/tests/cache-headers/killswitch-import-test.php ]; then
  php /app/tests/cache-headers/killswitch-import-test.php || exit 1
fi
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
brand_domains="noglobe.app quietearth.app sdr-mesh.app globalsims.app globalhistory.app globalbiblehistory.app globalwarhistory.app globalbigfootsightings.app"
if [ -n "$image" ] && [ -f "$marker" ] && [ "$(cat "$marker")" = "$image" ] && [ "${DRUPAL_FORCE_UPDATES:-0}" != "1" ]; then
  echo "gs-cms: same image as last boot, skipping backup/updatedb (fast wake)"
elif [ "$installed" = "1" ] && [ "${DRUPAL_RUN_UPDATES:-1}" = "1" ] && su-exec app drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  su-exec app gs-backup pre-deploy || echo "gs-cms: backup skipped"
  updates_ok=1
  if su-exec app drush updatedb -y; then
    :
  else
    echo "gs-cms: updatedb failed, serving anyway (will retry next boot)"
    updates_ok=0
  fi
  # Brand databases keep their own schema history. Default-site updatedb does
  # not apply gs_funnel_update_11001, gs_billing_update_11006, or gs_ma updates.
  for domain in $brand_domains; do
    if su-exec app drush --uri="https://${domain}" status --field=bootstrap 2>/dev/null | grep -q Successful; then
      su-exec app drush --uri="https://${domain}" updatedb -y || {
        echo "gs-cms: ${domain} updatedb failed"
        updates_ok=0
      }
    fi
  done
  if [ "$updates_ok" = "1" ]; then
    [ -n "$image" ] && printf '%s' "$image" > "$marker" && chown app:app "$marker"
  fi
  su-exec app drush cache:rebuild || true
fi

# Staging pilot only: enable preview modules on the control-plane database.
# Brand multisite databases stay on the live module set unless
# GS_BRAND_BOOTSTRAP=1. The CMS staging host can still preview the new routes.
if [ "$installed" = "1" ]; then
  su-exec app drush en gs_wiki_front -y >/dev/null 2>&1 || echo "gs-cms: gs_wiki_front enable skipped"
  su-exec app drush en gs_search -y >/dev/null 2>&1 || echo "gs-cms: gs_search enable skipped"
  su-exec app drush en gs_dam -y >/dev/null 2>&1 || echo "gs-cms: gs_dam enable skipped"
  su-exec app drush en gs_explore -y >/dev/null 2>&1 || echo "gs-cms: gs_explore enable skipped"
  su-exec app drush en gs_crm gs_billing gs_marketing gs_funnel gs_tools gs_digest gs_ma -y >/dev/null 2>&1 || echo "gs-cms: funnel modules enable skipped"
fi

# Brand sites keep their own SQLite router caches. After an image update they
# otherwise keep serving 404 for new gs_auth routes such as /go/wiki and
# /gs-auth/soft-gate even though /wiki and /gs-auth/session already work.
# Live brand sites keep the #823 module set (gs_auth, gs_search) by default.
if [ "$installed" = "1" ]; then
  brand_flag=$(printf '%s' "${GS_BRAND_BOOTSTRAP:-}" | tr '[:upper:]' '[:lower:]')
  for domain in $brand_domains; do
    if su-exec app drush --uri="https://${domain}" status --field=bootstrap 2>/dev/null | grep -q Successful; then
      su-exec app drush --uri="https://${domain}" en gs_auth gs_search -y >/dev/null 2>&1 || echo "gs-cms: ${domain} module enable skipped"
      case "$brand_flag" in
        1|true|yes|on)
          su-exec app drush --uri="https://${domain}" en gs_crm gs_billing gs_marketing gs_funnel gs_tools gs_digest gs_explore gs_ma -y >/dev/null 2>&1 || echo "gs-cms: ${domain} preview modules skipped"
          su-exec app drush --uri="https://${domain}" php:eval 'if (function_exists("gs_billing_seed_plans_if_empty")) { gs_billing_seed_plans_if_empty(); } if (function_exists("gs_marketing_seed_landings")) { gs_marketing_seed_landings(); }' >/dev/null 2>&1 || echo "gs-cms: ${domain} funnel seed skipped"
          ;;
      esac
      su-exec app drush --uri="https://${domain}" cr >/dev/null 2>&1 || echo "gs-cms: ${domain} cache rebuild skipped"
    fi
  done
fi

exec su-exec app frankenphp run --config /etc/frankenphp/Caddyfile
