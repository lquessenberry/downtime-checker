#!/usr/bin/env bash
# gs_funnel checks that need only PHP (no Drupal, no database, no network):
#   1. php -l on every PHP file the funnel adds or changes
#   2. the dry-run test (validation, CSRF guard, rendering for 19 personas, payload builder,
#      dry-run default, processor sequence). Nothing is ever sent.
#   3. a scan for hardcoded keys and for the forbidden word.
# Usage (from cms/):  tests/funnel/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
fail=0
echo "== php -l"
while IFS= read -r f; do
  php -l "$f" >/dev/null || { echo "syntax error: $f"; fail=1; }
done < <(find web/modules/custom/gs_funnel tests/funnel -name '*.php' -o -name '*.install' | sort; echo web/modules/custom/gs_marketing/src/Hook/LandingHooks.php)
echo "php -l done"
echo "== dry-run test"
php tests/funnel/funnel-dryrun-test.php || fail=1
echo "== secret scan"
word="$(printf 'o%s' 'sint')"
if grep -rInE "re_[A-Za-z0-9]{20,}|sk_(live|test)_[A-Za-z0-9]+|(api|secret)[_-]?key[\"' ]*[:=][\"' ]*[A-Za-z0-9]{16,}" web/modules/custom/gs_funnel tests/funnel docs/FUNNEL.md; then
  echo "secret-looking text found"; fail=1
else
  echo "no hardcoded keys"
fi
if grep -rIil "$word" web/modules/custom/gs_funnel tests/funnel docs/FUNNEL.md; then
  echo "forbidden word found"; fail=1
else
  echo "no forbidden word"
fi
exit $fail
