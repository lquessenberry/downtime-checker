#!/usr/bin/env bash
# Throwaway SQLite install for Commerce tests. Does not deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
DRUSH=vendor/bin/drush
chmod -R u+w web/sites/default 2>/dev/null || true
rm -f web/sites/default/settings.php private/gs-commerce-test.sqlite
rm -rf web/sites/default/files
mkdir -p private
$DRUSH site:install minimal --db-url="sqlite://localhost/$PWD/private/gs-commerce-test.sqlite" \
  --site-name="Global Status Commerce test" --account-pass="$(openssl rand -hex 16)" -y >/dev/null
$DRUSH en gs_core gs_admin_ux gs_tours -y >/dev/null
$DRUSH en gs_support gs_crm gs_billing gs_auth -y >/dev/null
$DRUSH migrate:import --group=gs_billing --execute-dependencies >/dev/null || true
$DRUSH php:eval 'require_once DRUPAL_ROOT . "/modules/custom/gs_auth/gs_auth.install"; if (function_exists("_gs_auth_ensure_plans")) { _gs_auth_ensure_plans(); }'
GS_COMMERCE_ENABLED=1 $DRUSH en gs_commerce -y
echo "commerce test site ready"
