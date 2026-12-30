#!/bin/sh
# Consistent copy of the SQLite DB (VACUUM INTO is safe while Drupal is running).
# Keeps the newest 7 copies in /data/backups. Postgres deployments use the provider's backups instead.
set -eu
[ "${DB_DRIVER:-sqlite}" = "sqlite" ] || { echo "gs-backup: DB_DRIVER=$DB_DRIVER, nothing to do"; exit 0; }
DB="${DRUPAL_SQLITE_PATH:-/data/db/gs.sqlite}"
[ -f "$DB" ] || { echo "gs-backup: no database yet"; exit 0; }
OUT="/data/backups/gs-$(date -u +%Y%m%dT%H%M%SZ)-${1:-manual}.sqlite"
# sqlite3 .backup copies pages, so it is consistent while Drupal runs and needs no Drupal collations.
sqlite3 "$DB" ".backup '$OUT'"
# Drupal indexes use its own NOCASE_UTF8 collation, which the sqlite3 CLI lacks, so
# PRAGMA integrity_check can't run here. Check that the copy opens and has the tables.
tables=$(sqlite3 "$OUT" "SELECT count(*) FROM sqlite_master WHERE type='table';" 2>/dev/null || echo 0)
[ "$tables" -gt 50 ] || { echo "gs-backup: copy looks empty ($tables tables)"; rm -f "$OUT"; exit 1; }
gzip -9 "$OUT"
ls -1t /data/backups/gs-*.sqlite.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
echo "gs-backup: wrote $OUT.gz"
