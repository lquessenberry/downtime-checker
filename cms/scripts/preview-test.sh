#!/usr/bin/env bash
# gs_preview end to end: CMS (php -S), a local copy of the app (dev-router.php)
# pointed at this CMS, and an "other origin" page. Local only, no Docker.
#
# Usage (from cms/):
#   GS_APP_DIR=/path/to/checkout/globalstatus scripts/preview-test.sh [playwright args]
# GS_APP_DIR must contain gs-cms-preview.js (the feat/app-cms-preview app).
# GS_SKIP_INSTALL=1 reuses the current throwaway site instead of reinstalling.
set -euo pipefail
cd "$(dirname "$0")/.."
CMS_PORT="${GS_PORT:-8931}"
APP_PORT="${GS_APP_PORT:-8932}"
EVIL_PORT="${GS_EVIL_PORT:-8933}"
APP_DIR="${GS_APP_DIR:-../globalstatus}"
export GS_BASE_URL="http://127.0.0.1:${CMS_PORT}"
export GS_APP_URL="http://127.0.0.1:${APP_PORT}/"
export GS_EVIL_URL="http://127.0.0.1:${EVIL_PORT}/"
T=tests/admin-theme
[ -f "$APP_DIR/gs-cms-preview.js" ] || { echo "GS_APP_DIR=$APP_DIR has no gs-cms-preview.js" >&2; exit 2; }

[ "${GS_SKIP_INSTALL:-0}" = 1 ] || scripts/install-test.sh
vendor/bin/drush en gs_preview -y >/dev/null 2>&1
vendor/bin/drush cset gs_preview.settings app_url "$GS_APP_URL" -y >/dev/null 2>&1
vendor/bin/drush php:script tests/preview/preview-test.php | tail -2
vendor/bin/drush cr >/dev/null 2>&1

WORK="$(mktemp -d "${TMPDIR:-/tmp}/gs-preview-XXXXXX")"
# The app copy: same files, but its preview origin meta points at this CMS.
cp -a "$APP_DIR/." "$WORK/app/" 2>/dev/null || { mkdir -p "$WORK/app" && cp -a "$APP_DIR/." "$WORK/app/"; }
sed -i "s#<meta name=\"gs-cms-preview-origin\" content=\"[^\"]*\"#<meta name=\"gs-cms-preview-origin\" content=\"${GS_BASE_URL}\"#" "$WORK/app/index.html"
mkdir -p "$WORK/evil" && echo '<!doctype html><title>Other origin</title><h1>Other origin</h1>' > "$WORK/evil/index.html"

( cd web && PHP_CLI_SERVER_WORKERS=4 exec php -d memory_limit=512M -S "127.0.0.1:${CMS_PORT}" .ht.router.php ) >/tmp/gs-preview-cms.log 2>&1 &
P1=$!
( cd "$WORK/app" && GS_CMS_PREVIEW_ORIGIN="$GS_BASE_URL" PHP_CLI_SERVER_WORKERS=4 exec php -S "127.0.0.1:${APP_PORT}" dev-router.php ) >/tmp/gs-preview-app.log 2>&1 &
P2=$!
( cd "$WORK/evil" && exec php -S "127.0.0.1:${EVIL_PORT}" ) >/tmp/gs-preview-evil.log 2>&1 &
P3=$!
cleanup() {
  kill "$P1" "$P2" "$P3" 2>/dev/null || true
  rm -rf "$WORK" "$T/.auth" "$T/test-results"
}
trap cleanup EXIT
for _ in $(seq 1 40); do
  curl -fs -o /dev/null "$GS_BASE_URL/user/login" && curl -fs -o /dev/null "$GS_APP_URL" && break
  sleep 0.25
done
# Framing headers from the app front door.
curl -fsS -D - -o /dev/null "${GS_APP_URL}?preview=1" | grep -i "frame-ancestors 'self' ${GS_BASE_URL}" >/dev/null && echo "ok app: preview page framable by the CMS only"
curl -fsS -D - -o /dev/null "$GS_APP_URL" | grep -i "x-frame-options: sameorigin" >/dev/null && echo "ok app: normal page not framable"

[ -d "$T/node_modules/@playwright/test" ] || (cd "$T" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund)
(cd "$T" && npx playwright test e2e/preview.spec.mjs --project=desktop --project=mobile --workers=1 "$@")
