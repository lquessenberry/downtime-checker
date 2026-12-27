#!/bin/sh
# Keep this image's module code after the volume restore copies older overlays.
# /data/multisite itself is never deleted. Overlay files stay in place as a backup.
set -eu

image_root=${GS_IMAGE_ROOT:-/app}
backup_root=${GS_OVERLAY_BACKUP:-/data/backups/multisite-overlay}
stamp=$(date -u +%Y%m%dT%H%M%SZ)
saved="$backup_root/image-$stamp"
overlay_copy="$backup_root/overlay-$stamp"

save_image() {
  mkdir -p "$saved/gs_marketing" "$saved/gs_search"
  if [ -d "$image_root/web/modules/custom/gs_marketing" ]; then
    cp -a "$image_root/web/modules/custom/gs_marketing/." "$saved/gs_marketing/"
  fi
  if [ -d "$image_root/web/modules/custom/gs_search" ]; then
    cp -a "$image_root/web/modules/custom/gs_search/." "$saved/gs_search/"
  fi
  printf '%s\n' "$saved" > "$backup_root/latest-image"
}

restore_image() {
  latest=$(cat "$backup_root/latest-image" 2>/dev/null || true)
  if [ -z "$latest" ] || [ ! -d "$latest/gs_marketing" ]; then
    echo "gs-cms: no saved image module copy; leaving restored files unchanged" >&2
    return 0
  fi
  mkdir -p "$overlay_copy"
  if [ -d "$image_root/web/modules/custom/gs_marketing" ]; then
    mkdir -p "$overlay_copy/gs_marketing"
    cp -a "$image_root/web/modules/custom/gs_marketing/." "$overlay_copy/gs_marketing/"
    rm -rf "$image_root/web/modules/custom/gs_marketing"
    mkdir -p "$image_root/web/modules/custom/gs_marketing"
    cp -a "$latest/gs_marketing/." "$image_root/web/modules/custom/gs_marketing/"
  fi
  if [ -d "$latest/gs_search" ] && [ -d "$image_root/web/modules/custom/gs_search" ]; then
    mkdir -p "$overlay_copy/gs_search"
    cp -a "$image_root/web/modules/custom/gs_search/." "$overlay_copy/gs_search/"
    rm -rf "$image_root/web/modules/custom/gs_search"
    mkdir -p "$image_root/web/modules/custom/gs_search"
    cp -a "$latest/gs_search/." "$image_root/web/modules/custom/gs_search/"
  fi
  printf '%s\n' "$overlay_copy" > "$backup_root/latest-overlay"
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
