#!/usr/bin/env bash
# App API contract tests: fresh throwaway SQLite install (install-test.sh),
# drush gs:export, schema + behaviour tests (tests/app-api/export-test.php),
# then parity against globalstatus/ (tests/app-api/parity.py ->
# docs/PARITY-REPORT.md). Local only: no Docker, no network services.
# Usage (from cms/):  scripts/app-api-test.sh [--no-install]
set -euo pipefail
cd "$(dirname "$0")/.."
[ "${1:-}" = "--no-install" ] || scripts/install-test.sh
vendor/bin/drush cr >/dev/null 2>&1
vendor/bin/drush gs:export
vendor/bin/drush php:script tests/app-api/export-test.php
python3 tests/app-api/parity.py
node tests/app-api/adapter.test.mjs
