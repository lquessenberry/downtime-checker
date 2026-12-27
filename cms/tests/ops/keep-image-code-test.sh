#!/bin/sh
# Overlay restore must not leave older marketing or search code in place,
# and must not delete /data/multisite.
set -eu
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
export GS_IMAGE_ROOT="$root/app"
export GS_OVERLAY_BACKUP="$root/backups"
mkdir -p "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src" \
  "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src" \
  "$root/multisite/overlay/gs_marketing"
printf 'image-landing\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php"
printf 'image-search-limit\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php"
printf 'overlay-landing\n' > "$root/multisite/overlay/gs_marketing/Landing.php"
script=$(dirname "$0")/../../docker/keep-image-code.sh
"$script" save-image
# Simulate restore.sh copying the older overlay over the image.
cp "$root/multisite/overlay/gs_marketing/Landing.php" "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php"
printf 'old-search\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php"
"$script" restore-image
fail=0
grep -q image-landing "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php" || { echo "not ok - image Landing.php was not restored"; fail=1; }
grep -q image-search-limit "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php" || { echo "not ok - image search module was not restored"; fail=1; }
test -f "$root/multisite/overlay/gs_marketing/Landing.php" || { echo "not ok - multisite overlay was deleted"; fail=1; }
test -f "$GS_OVERLAY_BACKUP/latest-overlay" || { echo "not ok - overlay backup missing"; fail=1; }
if [ "$fail" -eq 0 ]; then
  echo "ok - image code wins over the volume overlay and multisite stays"
fi
exit "$fail"
