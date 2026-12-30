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
# Save this image's marketing and search modules before the volume restore.
# restore.sh copies older overlay and gs_search trees over the image on every
# start. After restore, put the image copies back. /data/multisite stays.
if [ -x /app/docker/keep-image-code.sh ]; then
  /app/docker/keep-image-code.sh save-image || echo "gs-cms: could not save image module copy"
fi
if [ -x /data/multisite/restore.sh ]; then
  /data/multisite/restore.sh --from-start || echo "gs-cms: multisite restore failed"
fi
if [ -x /app/docker/keep-image-code.sh ]; then
  /app/docker/keep-image-code.sh restore-image || echo "gs-cms: could not restore image module copy"
fi

# Tier switches, all off by default (see docs/ENV-ALIGN.md): GS_ENV_HOSTS,
# GS_WEB_APP_ENABLE, GS_APP_BRIDGE and GS_PROD_ENV_OVERRIDES. A failure here
# stops the boot rather than serving tier hosts without their front door.
env_stamp=""
if [ -f /app/docker/env/boot.php ]; then
  # Per-tier defaults from docker/env/tiers/<FLY_APP_NAME>.env.
  env_defaults=$(php /app/docker/env/boot.php defaults)
  eval "$env_defaults"
  php /app/docker/env/boot.php prepare
  env_stamp=$(php /app/docker/env/boot.php stamp)
fi

installed=1
if [ "${DB_DRIVER:-sqlite}" = "sqlite" ] && [ ! -s "${DRUPAL_SQLITE_PATH:-/data/db/gs.sqlite}" ]; then installed=0; fi
# Backup + updatedb + cache rebuild only when the image changed (a deploy), not on
# every wake from auto-stop: a wake then serves in about a second instead of ~18 s.
# Fly sets FLY_IMAGE_REF; without it (local Docker) the old always-run behaviour stays.
marker=/data/.gs-booted-image
image="${FLY_IMAGE_REF:-}"
# Changing a tier switch without a new image must also rerun updates and caches.
if [ -n "$image" ] && [ -n "$env_stamp" ]; then
  image="$image+$env_stamp"
fi
brand_domains="noglobe.app quietearth.app sdr-mesh.app globalsims.app globalhistory.app globalbiblehistory.app globalwarhistory.app globalbigfootsightings.app"
brand_flag=$(printf '%s' "${GS_BRAND_BOOTSTRAP:-}" | tr '[:upper:]' '[:lower:]')
commerce_flag=$(printf '%s' "${GS_COMMERCE_ENABLED:-0}" | tr '[:upper:]' '[:lower:]')

boot_keepalive_pid=""
boot_keepalive_active=""
boot_listener_pids=""
boot_listener_port=""
boot_listener_failed=0

# Linux /proc lists listening sockets for both IPv4 and IPv6.
boot_port_listening() {
  boot_hex_port=$(printf '%04X' "$boot_listener_port")
  set --
  [ ! -r /proc/net/tcp ] || set -- "$@" /proc/net/tcp
  [ ! -r /proc/net/tcp6 ] || set -- "$@" /proc/net/tcp6
  [ "$#" -gt 0 ] || return 1
  awk -v p="$boot_hex_port" '
    $4 == "0A" {
      n = split($2, addr, ":")
      if (addr[n] == p) found = 1
    }
    END { exit(found ? 0 : 1) }
  ' "$@"
}

# An exited child is a zombie until its parent reaps it; its sockets are closed.
boot_pid_active() {
  [ -r "/proc/$1/stat" ] || return 1
  boot_statline=""
  IFS= read -r boot_statline 2>/dev/null < "/proc/$1/stat" || return 1
  boot_stat=${boot_statline##*) }
  case "$boot_stat" in
    Z*|X*) return 1 ;;
  esac
  return 0
}

boot_listeners_active() {
  for boot_check_pid in $boot_listener_pids; do
    if boot_pid_active "$boot_check_pid"; then return 0; fi
  done
  return 1
}

# Used by both the parent and the keepalive loop when it reaches the time cap.
boot_release_listeners() {
  [ -n "$boot_listener_pids" ] || return 0
  for boot_lp in $boot_listener_pids; do
    if boot_pid_active "$boot_lp"; then kill -TERM "$boot_lp" 2>/dev/null || :; fi
  done
  boot_n=0
  while boot_listeners_active && [ "$boot_n" -lt 20 ]; do
    sleep 0.1
    boot_n=$((boot_n + 1))
  done
  for boot_lp in $boot_listener_pids; do
    if boot_pid_active "$boot_lp"; then kill -KILL "$boot_lp" 2>/dev/null || :; fi
  done
  boot_n=0
  while { boot_listeners_active || boot_port_listening; } && [ "$boot_n" -lt 20 ]; do
    sleep 0.1
    boot_n=$((boot_n + 1))
  done
  if boot_listeners_active || boot_port_listening; then
    echo "gs-cms: temporary boot listener did not release port $boot_listener_port" >&2
    return 1
  fi
  return 0
}

stop_boot_keepalive() {
  if [ -n "$boot_keepalive_active" ]; then
    if [ -n "$boot_keepalive_pid" ]; then
      kill "$boot_keepalive_pid" 2>/dev/null || :
      wait "$boot_keepalive_pid" 2>/dev/null || :
      boot_keepalive_pid=""
    fi
    if [ -n "$boot_listener_pids" ]; then
      boot_release_listeners || boot_listener_failed=1
      for boot_lp in $boot_listener_pids; do
        if ! boot_pid_active "$boot_lp"; then
          wait "$boot_lp" 2>/dev/null || :
        fi
      done
      boot_listener_pids=""
    fi
    boot_keepalive_active=""
    trap - 0 HUP INT TERM
    echo "gs-cms: boot keepalive stopped"
  fi
  return 0
}

boot_keepalive_exit() {
  boot_keepalive_status=$?
  stop_boot_keepalive
  exit "$boot_keepalive_status"
}

# Fly Proxy sees inbound requests, not backup or database work. Send a cheap
# request through its public address only while a deploy is preparing the CMS.
start_boot_keepalive() {
  [ -n "${FLY_APP_NAME:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    boot_keepalive_client=curl
  elif command -v wget >/dev/null 2>&1; then
    boot_keepalive_client=wget
  else
    echo "gs-cms: boot keepalive skipped, neither curl nor wget is available" >&2
    return 0
  fi
  echo "gs-cms: boot keepalive started for https://${FLY_APP_NAME}.fly.dev/livez.php (limit 30 min)"
  # Same port as Caddy and the Fly http_service internal_port (8080 by default).
  boot_listener_port="${PORT:-8080}"
  boot_keepalive_active=1
  trap boot_keepalive_exit 0
  trap 'exit 129' HUP
  trap 'exit 130' INT
  trap 'exit 143' TERM

  # Fly Proxy connects over private IPv6. Like Caddy's :PORT, accept both
  # IPv6 and IPv4 connections.
  if [ -r /proc/net/if_inet6 ] && [ "$(cat /proc/sys/net/ipv6/conf/all/disable_ipv6 2>/dev/null || echo 0)" != 1 ]; then
    boot_listener_hosts='[::]'
    if [ "$(cat /proc/sys/net/ipv6/bindv6only 2>/dev/null || echo 0)" = 1 ]; then
      boot_listener_hosts="$boot_listener_hosts 0.0.0.0"
    fi
  else
    boot_listener_hosts=0.0.0.0
  fi
  if boot_port_listening; then
    echo "gs-cms: temporary boot listener skipped, port $boot_listener_port is already in use" >&2
  else
    set -f
    for boot_host in $boot_listener_hosts; do
      # A single process releases the listening socket when this PID stops.
      env PHP_CLI_SERVER_WORKERS=1 su-exec app php -S "$boot_host:$boot_listener_port" /app/docker/boot-router.php </dev/null >/dev/null 2>&1 &
      boot_listener_pids="$boot_listener_pids $!"
    done
    set +f
    echo "gs-cms: temporary boot listener started on $boot_listener_hosts port $boot_listener_port"
  fi

  (
    ka_url="https://${FLY_APP_NAME}.fly.dev/livez.php?gs_boot_keepalive=1"
    ka_parent=$$
    ka_child=""
    trap '
      if [ -n "$ka_child" ]; then
        kill "$ka_child" 2>/dev/null || :
        wait "$ka_child" 2>/dev/null || :
      fi
      exit 0
    ' TERM INT HUP
    ka_start=$(date +%s)
    ka_count=0

    if [ -n "$boot_listener_pids" ]; then
      ka_ready=0
      while ! boot_port_listening && [ "$ka_ready" -lt 30 ] && boot_listeners_active; do
        sleep 0.1
        ka_ready=$((ka_ready + 1))
      done
      if ! boot_port_listening; then
        echo "gs-cms: temporary boot listener is not ready on port $boot_listener_port" >&2
      fi
    fi

    ka_run() {
      "$@" </dev/null >/dev/null 2>&1 &
      ka_child=$!
      wait "$ka_child" || :
      ka_child=""
    }

    while [ "$ka_count" -lt 90 ]; do
      ka_now=$(date +%s)
      ka_elapsed=$((ka_now - ka_start))
      [ "$ka_elapsed" -ge $((ka_count * 20)) ] || ka_elapsed=$((ka_count * 20))
      ka_left=$((1800 - ka_elapsed))
      [ "$ka_left" -gt 0 ] || break
      kill -0 "$ka_parent" 2>/dev/null || break
      ka_timeout=5
      [ "$ka_left" -ge "$ka_timeout" ] || ka_timeout=$ka_left
      if [ "$boot_keepalive_client" = curl ]; then
        ka_run curl --silent --show-error --output /dev/null --connect-timeout 3 --max-time "$ka_timeout" "$ka_url"
      else
        ka_run wget -q -T "$ka_timeout" -O /dev/null "$ka_url"
      fi
      ka_count=$((ka_count + 1))
      ka_after=$(date +%s)
      ka_sleep=$((20 - (ka_after - ka_now)))
      [ "$ka_sleep" -le 20 ] || ka_sleep=20
      [ "$ka_sleep" -ge 0 ] || ka_sleep=0
      ka_left=$((1800 - (ka_after - ka_start)))
      [ "$ka_sleep" -le "$ka_left" ] || ka_sleep=$ka_left
      if [ "$ka_count" -lt 90 ] && [ "$ka_sleep" -gt 0 ]; then
        ka_run sleep "$ka_sleep"
      fi
    done
    # The cap ends the whole keepalive window, including the temporary listener.
    boot_release_listeners || :
  ) </dev/null &
  boot_keepalive_pid=$!
}

# Run a drush command and keep the real error in the boot log. A skipped
# enable used to hide missing dependencies on brand databases.
drush_logged() {
  uri=$1
  shift
  if [ -n "$uri" ]; then
    if su-exec app drush --uri="$uri" "$@"; then
      return 0
    fi
  else
    if su-exec app drush "$@"; then
      return 0
    fi
  fi
  echo "gs-cms: drush ${uri:-default} $* failed" >&2
  return 1
}

if [ -n "$image" ] && [ -f "$marker" ] && [ "$(cat "$marker")" = "$image" ] && [ "${DRUPAL_FORCE_UPDATES:-0}" != "1" ]; then
  echo "gs-cms: same image as last boot, skipping backup/updatedb (fast wake)"
elif [ "$installed" = "1" ] && [ "${DRUPAL_RUN_UPDATES:-1}" = "1" ] && su-exec app drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  start_boot_keepalive
  su-exec app gs-backup pre-deploy || echo "gs-cms: backup skipped"
  updates_ok=1
  # Finish any Website View module install cut short on an earlier boot before
  # updatedb sees it. A site that cannot be repaired skips updatedb this boot.
  unrepaired=""
  case "-$env_stamp-" in
    *-webapp-*)
      unrepaired=$(su-exec app php /app/docker/env/recipe-worker.php repair) || {
        echo "gs-env: recipe repair check failed" >&2
        unrepaired=""
      }
      ;;
  esac
  if [ -n "$unrepaired" ]; then
    echo "gs-env: skipping updatedb until repaired: $unrepaired" >&2
    updates_ok=0
  fi
  case " $unrepaired " in
    *" globalstatus.app "*) ;;
    *)
      if su-exec app drush updatedb -y; then
        :
      else
        echo "gs-cms: updatedb failed, serving anyway (will retry next boot)"
        updates_ok=0
      fi
      ;;
  esac
  # Brand databases keep their own schema history. Default-site updatedb does
  # not apply gs_funnel_update_11001, gs_billing_update_11006, or gs_ma updates.
  for domain in $brand_domains; do
    case " $unrepaired " in
      *" $domain "*) continue ;;
    esac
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
# Brand multisite databases stay on their current module set unless
# GS_BRAND_BOOTSTRAP=1. A normal boot must not enable gs_search or rewrite
# brand config. The CMS staging host can still preview the new routes.
if [ "$installed" = "1" ]; then
  drush_logged "" en gs_wiki_front -y >/dev/null || echo "gs-cms: gs_wiki_front enable failed"
  drush_logged "" en gs_search -y >/dev/null || echo "gs-cms: gs_search enable failed"
  drush_logged "" en gs_dam -y >/dev/null || echo "gs-cms: gs_dam enable failed"
  drush_logged "" en gs_explore -y >/dev/null || echo "gs-cms: gs_explore enable failed"
  drush_logged "" en gs_crm gs_billing gs_marketing gs_funnel gs_tools gs_digest gs_ma -y >/dev/null || echo "gs-cms: funnel modules enable failed"
  # Commerce stays off unless Lee sets GS_COMMERCE_ENABLED=1.
  case "$commerce_flag" in
    1|true|yes|on)
      drush_logged "" en gs_commerce -y >/dev/null || echo "gs-cms: commerce enable failed"
      ;;
  esac
fi

# Brand sites keep their own SQLite router caches. After an image update they
# otherwise keep serving 404 for new routes even though /wiki already works.
# Default boot: cache rebuild only. No module enable, no seed, no config write.
if [ "$installed" = "1" ]; then
  for domain in $brand_domains; do
    if su-exec app drush --uri="https://${domain}" status --field=bootstrap 2>/dev/null | grep -q Successful; then
      case "$brand_flag" in
        1|true|yes|on)
          if [ -f /app/docker/brand-rollout.php ]; then
            su-exec app drush --uri="https://${domain}" php:script /app/docker/brand-rollout.php || {
              echo "gs-cms: ${domain} brand rollout failed"
            }
          else
            echo "gs-cms: ${domain} brand rollout script missing"
          fi
          ;;
      esac
      su-exec app drush --uri="https://${domain}" cr >/dev/null 2>&1 || echo "gs-cms: ${domain} cache rebuild skipped"
    fi
  done
fi

# GS_WEB_APP_ENABLE=1 applies recipes/gs_web_app in the background. Checked on
# every boot, so work cut short by autostop or a restart resumes by itself.
recipe_left=""
case "-$env_stamp-" in
  *-webapp-*)
    if [ "$installed" = "1" ] && [ "${DRUPAL_RUN_UPDATES:-1}" = "1" ]; then
      mkdir -p /tmp/gs-env/pending
      chown app:app /tmp/gs-env/pending
      recipe_left=$(su-exec app php /app/docker/env/recipe-worker.php plan) || echo "gs-env: recipe plan failed" >&2
    else
      echo "gs-env: GS_WEB_APP_ENABLE needs database updates on boot (DRUPAL_RUN_UPDATES=1) and an installed site" >&2
    fi
    ;;
esac

caddyfile=/etc/frankenphp/Caddyfile
case "-$env_stamp-" in
  *-hosts-*|*-bridge-*)
    env_serve=$(php /app/docker/env/boot.php serve)
    GS_ENV_CADDYFILE=""
    GS_ENV_UPSTREAM=""
    eval "$env_serve"
    caddyfile=$GS_ENV_CADDYFILE
    if [ -n "$GS_ENV_UPSTREAM" ]; then
      GS_APP_UPSTREAM=$GS_ENV_UPSTREAM
      export GS_APP_UPSTREAM
    fi
    ;;
esac

if [ -n "$recipe_left" ]; then
  echo "gs-env: Website View install continues in the background: $recipe_left"
  su-exec app nice -n 10 php /app/docker/env/recipe-worker.php run </dev/null &
fi

# exec does not run exit traps, so stop here before serving normally.
stop_boot_keepalive
if [ "$boot_listener_failed" = 1 ]; then
  echo "gs-cms: cannot start FrankenPHP while the boot listener port is occupied" >&2
  exit 1
fi

exec su-exec app frankenphp run --config "$caddyfile"
