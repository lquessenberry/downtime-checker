#!/bin/sh
# Seeds an empty dev database from the code in this image, then applies the
# idempotent brand setup. An existing database is kept and never reseeded.
set -eu
cd "$GS_DEV_APP"
DB="${DRUPAL_SQLITE_PATH:-$GS_DEV_DATA/db/gs.sqlite}"
SEEDING="$(dirname "$DB")/.gsdev-seeding"
URI="https://${GS_DEV_FLY_HOST:-globalstatus-cms-dev.fly.dev}"
# Keep one-time login links and passwords out of the logs.
quiet() { grep -viE 'password|user/reset|/login/' || true; }
has() { [ -f "web/modules/custom/$1/$1.info.yml" ]; }

if [ ! -s "$DB" ]; then
  echo "gs-dev: empty database, seeding from the repo (commit ${GS_DEV_COMMIT:-unknown})"
  touch "$SEEDING"
  # Run the stock first install without its closing login-link step.
  grep -v '^drush user:login' docker/first-install.sh > "$GS_DEV_RUN/first-install.sh"
  if ! sh "$GS_DEV_RUN/first-install.sh" "$URI" > "$GS_DEV_RUN/install.log" 2>&1; then
    quiet < "$GS_DEV_RUN/install.log" | tail -40
    rm -f "$GS_DEV_RUN/install.log"
    exit 1
  fi
  rm -f "$GS_DEV_RUN/install.log"
  # gs_app_data backs the /app views, gs_digest /news and /wiki, gs_ads /privacy and /terms.
  for m in gs_app_data gs_digest gs_ads; do
    if has "$m"; then
      drush pm:install "$m" -y
      drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
    fi
  done
fi

drush status --field=bootstrap | grep -q Successful
drush php:script scripts/enable-brand-themes.php
# The Website View module is enabled here on dev; gs_web_app does not edit
# the shared enable-brand-themes.php.
if has gs_web_app && has gs_app_data; then
  drush pm:install gs_web_app -y
  drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
fi
drush gs:export > /dev/null
drush cache:rebuild
rm -f "$SEEDING"
echo "gs-dev: database ready"
