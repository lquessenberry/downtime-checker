#!/bin/sh
# One-time: install Drupal into the volume DB, enable gs_core + gs_admin_ux, import the seed, open the read-only API.
# Run as user app:  flyctl ssh console -a globalstatus-cms-stage -u app -C gs-cms-first-install
# The admin password is random and never printed; log in with the one-time link at the end.
set -eu
URI="${1:-https://globalstatus-cms-stage.fly.dev}"
if drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  echo "gs-cms: site already installed, refusing to reinstall"; exit 1
fi
drush site:install minimal --site-name="Global Status CMS" \
  --account-pass="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')" -y 2>&1 | grep -vi password
drush en gs_core -y
drush en gs_admin_ux -y   # gs_admin admin theme + gestures + media library widgets + field/views/menu/help/config UIs
drush en search_api search_api_db -y   # Search and metadata admin (core search stays off)
drush en gs_tours -y   # Guided tours (contrib Tour + shipped gs_tours config)
drush migrate:import --group=gs_seed --execute-dependencies
drush en gs_wiring -y
drush migrate:import --group=gs_wiring --execute-dependencies
drush php:script /app/scripts/drush/link-licenses.php
drush en gs_support -y
drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
drush migrate:import --group=gs_support
drush en gs_crm -y
drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
drush en gs_billing -y
drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
drush en gs_marketing -y
drush php:eval 'if (node_access_needs_rebuild()) { node_access_rebuild(); }'
drush en gs_preview -y   # App preview pane + preview API (tokens, drafts, no cache)
drush role:perm:add anonymous 'access content'
gs-backup first-install
drush user:login --uri="$URI"
