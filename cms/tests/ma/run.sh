#!/bin/sh
# Marketing automation dry-run loop. PHP + SQLite only; never sends mail.
set -eu
cd "$(dirname "$0")/../.."
php tests/ma/ma-flow-test.php
