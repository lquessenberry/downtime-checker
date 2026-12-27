#!/bin/sh
# Overlay restore must keep image code, back up each overlay file once,
# and must not delete /data/multisite or write the image copy onto the volume.
set -eu
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
export GS_IMAGE_ROOT="$root/app"
export GS_OVERLAY_BACKUP="$root/backups"
export GS_IMAGE_TMP="$root/tmp-image"
mkdir -p "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src" \
  "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/js" \
  "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/templates" \
  "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src" \
  "$root/multisite/overlay/gs_marketing"
printf 'image-landing\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php"
printf 'image-hero\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/js/hero.js"
printf 'image-twig\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/templates/gs-product-landing.html.twig"
printf 'image-search-limit\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php"
script=$(dirname "$0")/../../docker/keep-image-code.sh
"$script" save-image
printf 'overlay-landing\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php"
printf 'overlay-hero\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/js/hero.js"
printf 'overlay-twig\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/templates/gs-product-landing.html.twig"
printf 'old-search\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php"
printf 'keep-multisite\n' > "$root/multisite/overlay/gs_marketing/Landing.php"
"$script" restore-image
# A second boot with the same overlay content must not add another backup copy.
"$script" save-image
printf 'overlay-landing\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php"
printf 'overlay-hero\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/js/hero.js"
printf 'overlay-twig\n' > "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/templates/gs-product-landing.html.twig"
"$script" restore-image
fail=0
grep -q image-landing "$GS_IMAGE_ROOT/web/modules/custom/gs_marketing/src/Landing.php" || { echo "not ok - image Landing.php was not restored"; fail=1; }
grep -q image-search-limit "$GS_IMAGE_ROOT/web/modules/custom/gs_search/src/SearchController.php" || { echo "not ok - image search module was not restored"; fail=1; }
test -f "$root/multisite/overlay/gs_marketing/Landing.php" || { echo "not ok - multisite overlay was deleted"; fail=1; }
test ! -d "$GS_OVERLAY_BACKUP"/image-* || { echo "not ok - image copy was written to the backup volume"; fail=1; }
count=$(find "$GS_OVERLAY_BACKUP/Landing.php" -type f | wc -l)
test "$count" -eq 1 || { echo "not ok - overlay backup was not unique ($count)"; fail=1; }
if [ "$fail" -eq 0 ]; then
  echo "ok - image code wins, overlay files are backed up once, and multisite stays"
fi
exit "$fail"
