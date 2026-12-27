#!/bin/sh
# Keep this image's module code after the volume restore copies older overlays.
# The image copy stays in temporary storage, not on the CMS volume.
# Only the three overlay files are backed up, and only once per unique content.
# Existing backups and /data/multisite are left in place.
set -eu

image_root=${GS_IMAGE_ROOT:-/app}
backup_root=${GS_OVERLAY_BACKUP:-/data/backups/multisite-overlay}
tmp_root=${GS_IMAGE_TMP:-/tmp/gs-image-code}

save_image() {
  rm -rf "$tmp_root"
  mkdir -p "$tmp_root/gs_marketing" "$tmp_root/gs_search"
  if [ -d "$image_root/web/modules/custom/gs_marketing" ]; then
    cp -a "$image_root/web/modules/custom/gs_marketing/." "$tmp_root/gs_marketing/"
  fi
  if [ -d "$image_root/web/modules/custom/gs_search" ]; then
    cp -a "$image_root/web/modules/custom/gs_search/." "$tmp_root/gs_search/"
  fi
}

backup_overlay_file() {
  src=$1
  name=$2
  if [ ! -f "$src" ]; then
    return 0
  fi
  hash=$(sha256sum "$src" | awk '{print $1}')
  dest_dir="$backup_root/$name"
  mkdir -p "$dest_dir"
  dest="$dest_dir/$hash"
  if [ ! -f "$dest" ]; then
    cp -a "$src" "$dest"
  fi
}

restore_image() {
  if [ ! -d "$tmp_root/gs_marketing" ]; then
    echo "gs-cms: no saved image module copy; leaving restored files unchanged" >&2
    return 0
  fi
  marketing="$image_root/web/modules/custom/gs_marketing"
  backup_overlay_file "$marketing/src/Landing.php" Landing.php
  backup_overlay_file "$marketing/js/hero.js" hero.js
  backup_overlay_file "$marketing/templates/gs-product-landing.html.twig" gs-product-landing.html.twig
  if [ -d "$marketing" ]; then
    rm -rf "$marketing"
    mkdir -p "$marketing"
    cp -a "$tmp_root/gs_marketing/." "$marketing/"
  fi
  if [ -d "$tmp_root/gs_search" ] && [ -d "$image_root/web/modules/custom/gs_search" ]; then
    rm -rf "$image_root/web/modules/custom/gs_search"
    mkdir -p "$image_root/web/modules/custom/gs_search"
    cp -a "$tmp_root/gs_search/." "$image_root/web/modules/custom/gs_search/"
  fi
  echo "gs-cms: restored image gs_marketing and gs_search after multisite overlay"
}

case "${1:-}" in
  save-image) save_image ;;
  restore-image) restore_image ;;
  *)
    echo "usage: keep-image-code.sh save-image|restore-image" >&2
    exit 2
    ;;
esac
