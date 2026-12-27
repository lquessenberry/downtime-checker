#!/bin/sh
# Run before a CMS deploy. Catches the KillSwitch import that fatals on boot.
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
php "$root/tests/cache-headers/killswitch-import-test.php"
php "$root/tests/wiki-front/fragment-html-test.php"
php "$root/tests/dam/dam-unit.php"
echo "predeploy checks passed"
