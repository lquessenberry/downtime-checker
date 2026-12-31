#!/usr/bin/env bash
# Write the list of new and changed custom-module PHP files for phpcs-changed.sh.
# DDEV runs this on the host before every "ddev composer" command, because the
# container mounts cms/ only and cannot see the repository's .git directory.
set -euo pipefail

cd "$(dirname "$0")/.." 2>/dev/null || {
  echo "phpcs-changed: ERROR: Cannot open the CMS directory." >&2
  exit 0
}
CMS_DIR="$(pwd -P)"
MANIFEST="$CMS_DIR/.phpcs-changed.list"
BASE_REF="refs/remotes/origin/feat/globalstatus-dev"
TMP_DIR=""
ERROR_MESSAGE="Could not determine changed files."
PUBLISHED=0

# This script runs before every DDEV Composer command. Record generation errors
# in the manifest and exit 0 so unrelated commands can continue. phpcs-changed.sh
# reads the manifest and fails closed for lint and check.
cleanup() {
  if [ "$PUBLISHED" -ne 1 ]; then
    if ! {
      printf 'phpcs-changed-v1\n'
      printf 'ERROR\t%s\n' "$ERROR_MESSAGE"
    } > "$MANIFEST"; then
      rm -f -- "$MANIFEST" 2>/dev/null || true
      echo "phpcs-changed: ERROR: Could not record the changed-file list error." >&2
    fi
  fi
  if [ -n "$TMP_DIR" ]; then
    rm -rf -- "$TMP_DIR" || true
  fi
  exit 0
}

fail() {
  ERROR_MESSAGE="$1"
  echo "phpcs-changed: ERROR: $1" >&2
  exit 1
}

trap cleanup EXIT

# Remove any previous result first so an old list can never be reused.
rm -f -- "$MANIFEST" 2>/dev/null || fail "Could not remove the previous changed-file list."
TMP_DIR="$(mktemp -d "$CMS_DIR/.phpcs-changed.tmp.XXXXXX")" \
  || fail "Could not create a temporary directory for the changed-file list."

command -v git >/dev/null 2>&1 || fail "git is not available; cannot determine changed files."
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || fail "Cannot find the Git repository; cannot determine changed files."
ROOT="$(cd "$ROOT" && pwd -P)" || fail "Cannot resolve the Git repository root."
[ "$ROOT/cms" = "$CMS_DIR" ] || fail "Unexpected Git repository root: $ROOT"

BASE_SHA="$(git -C "$ROOT" rev-parse --verify --quiet "$BASE_REF^{commit}")" \
  || fail "Base ref origin/feat/globalstatus-dev is missing. Run: git fetch origin feat/globalstatus-dev"
HEAD_SHA="$(git -C "$ROOT" rev-parse --verify --quiet 'HEAD^{commit}')" \
  || fail "Cannot resolve HEAD."
MERGE_BASE="$(git -C "$ROOT" merge-base "$BASE_SHA" "$HEAD_SHA")" \
  || fail "Cannot find a merge base between HEAD and origin/feat/globalstatus-dev."
[ -n "$MERGE_BASE" ] || fail "Cannot find a merge base between HEAD and origin/feat/globalstatus-dev."

DIFF_OPTS=(--no-ext-diff --no-textconv --name-only -z --find-renames --diff-filter=ACMRT)

# Working tree (including staged and committed changes) against the merge base.
git -C "$ROOT" diff "${DIFF_OPTS[@]}" "$MERGE_BASE" -- cms/web/modules/custom > "$TMP_DIR/worktree" \
  || fail "git diff failed while comparing the working tree with the merge base."
git -C "$ROOT" diff "${DIFF_OPTS[@]}" "$MERGE_BASE" "$HEAD_SHA" -- cms/web/modules/custom > "$TMP_DIR/committed" \
  || fail "git diff failed while comparing HEAD with the merge base."
git -C "$ROOT" diff --cached "${DIFF_OPTS[@]}" "$MERGE_BASE" -- cms/web/modules/custom > "$TMP_DIR/staged" \
  || fail "git diff failed while comparing the index with the merge base."
git -C "$ROOT" ls-files --others --exclude-standard -z -- cms/web/modules/custom > "$TMP_DIR/untracked" \
  || fail "git ls-files failed while listing untracked files."

seen=()
count=0
{
  printf 'phpcs-changed-v1\n'
  printf 'OK\t%s\t%s\n' "$HEAD_SHA" "$MERGE_BASE"
} > "$TMP_DIR/list"

for part in worktree committed staged untracked; do
  while IFS= read -r -d '' p || [ -n "$p" ]; do
    case "$p" in
      cms/web/modules/custom/*) p="${p#cms/}" ;;
      *) continue ;;
    esac
    case "$p" in
      *gs_brand_*|*/node_modules/*|*/vendor/*|*/seed/*) continue ;;
    esac
    case "$p" in
      *.php|*.module|*.inc|*.install|*.test|*.profile|*.theme) ;;
      *) continue ;;
    esac
    if [[ "$p" == *$'\n'* || "$p" == *$'\r'* ]]; then
      fail "Cannot pass a changed filename containing a newline or carriage return."
    fi
    # A file changed earlier on the branch may have been deleted since.
    if [ ! -e "$p" ] && [ ! -L "$p" ]; then
      continue
    fi
    { [ -f "$p" ] && [ -r "$p" ]; } || fail "Changed file is not readable: $p"
    # Indexed arrays work on macOS Bash 3.2.
    duplicate=0
    for ((j=0; j<count; j++)); do
      if [ "${seen[$j]}" = "$p" ]; then
        duplicate=1
        break
      fi
    done
    if [ "$duplicate" -eq 0 ]; then
      seen[$count]="$p"
      printf 'FILE\t%s\n' "$p" >> "$TMP_DIR/list"
      count=$((count + 1))
    fi
  done < "$TMP_DIR/$part"
done

printf 'END\t%s\n' "$count" >> "$TMP_DIR/list"
chmod a+r "$TMP_DIR/list"
mv -f -- "$TMP_DIR/list" "$MANIFEST"
PUBLISHED=1
