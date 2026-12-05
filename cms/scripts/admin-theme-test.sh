#!/usr/bin/env bash
# gs_admin theme test run: fresh throwaway SQLite install (install-test.sh),
# media fixtures, PHP built-in server on 127.0.0.1, then unit + Playwright.
# No Docker, no network services touched. Screenshots go to $GS_SHOTS
# (default /workspace/gs-admin-theme-shots).
# Usage (from cms/):  scripts/admin-theme-test.sh [extra playwright args]
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${GS_PORT:-8899}"
export GS_BASE_URL="http://127.0.0.1:${PORT}"
T=tests/admin-theme

scripts/install-test.sh
vendor/bin/drush php:script "$T/fixtures.php"
# gs_wiring behaviour (seed counts, cadence limits, licenses, privacy).
vendor/bin/drush php:script tests/wiring/wiring-test.php | tail -2
# gs_support + gs_privacy (portal, private tickets, retention).
vendor/bin/drush php:script tests/support/support-test.php | tail -2
# gs_crm (inbound forms, scoring, attribution, ABM, privacy, retention).
vendor/bin/drush php:script tests/crm/crm-test.php | tail -2
# gs_billing (plans, coupons, test/manual payments, renewals, tiers, privacy).
vendor/bin/drush php:script tests/billing/billing-test.php | tail -2
# gs_marketing (landing pages, sitemap, calendar privacy, funnel dashboard).
vendor/bin/drush php:script tests/marketing/marketing-test.php | tail -2
# gs_persona (seed, hypothesis, add-only, tags, privacy, coverage, admin views).
vendor/bin/drush php:script tests/persona/persona-test.php | tail -2
# gs_rag (allow-list, anonymous access, leak test, changed-chunk hashing, export schemas).
vendor/bin/drush php:script tests/rag/rag-test.php | tail -2
# Resend mail transport (disabled without a key; stubbed sends).
vendor/bin/drush php:script tests/mail/mail-test.php | tail -2
vendor/bin/drush php:script tests/mail/welcome-test.php | tail -2
vendor/bin/drush php:script tests/licence/licence-test.php | tail -2
# gs_app_data (Nuke Simulator catalog, rings, presets, settings, export).
vendor/bin/drush php:script tests/app-data/app-data-test.php | tail -2
php tests/tours/tours-config.test.php | tail -2
php tests/persona/persona-unit.test.php | tail -2
# gs_preview (tokens, preview API, CORS, no-store, drafts, save counter).
vendor/bin/drush php:script tests/preview/preview-test.php | tail -2
vendor/bin/drush cr >/dev/null 2>&1
# Next.js admin panels (WOR-34): unit tests, then build into web/admin-ui/ if missing.
if [ ! -f web/admin-ui/nuke/index.html ] || [ "${GS_ADMIN_UI_REBUILD:-0}" = 1 ]; then
  ( cd admin-ui && { [ -d node_modules/next ] || npm ci --no-audit --no-fund; } && npx vitest run && NEXT_TELEMETRY_DISABLED=1 npx next build >/dev/null && node scripts/install-into-drupal.mjs )
fi

( cd web && PHP_CLI_SERVER_WORKERS=4 exec php -d memory_limit=512M -S "127.0.0.1:${PORT}" .ht.router.php ) >/tmp/gs-admin-theme-server.log 2>&1 &
SERVER=$!
cleanup() {
  kill "$SERVER" 2>/dev/null || true
  rm -rf "$T/.auth" "$T/test-results"
}
trap cleanup EXIT
for _ in $(seq 1 40); do
  curl -fs -o /dev/null "$GS_BASE_URL/user/login" && break
  sleep 0.25
done

[ -d "$T/node_modules/@playwright/test" ] || (cd "$T" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund)
(cd "$T" && npm run -s test:unit)
(cd "$T" && npx playwright test "$@")
