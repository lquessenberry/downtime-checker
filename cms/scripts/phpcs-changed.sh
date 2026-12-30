#!/usr/bin/env bash
# Lint new and changed PHP/Drupal files under web/modules/custom (excluding gs_brand_*).
# Existing custom modules carry ~3,966 pre-existing phpcs errors across 319 files;
# linting changed files enforces Drupal + DrupalPractice on all new/modified code
# without forcing an unrelated mass-reformat. Pass explicit paths to lint any target.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ "$#" -gt 0 ]; then
  exec vendor/bin/phpcs --standard=phpcs.xml.dist "$@"
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  # Inside DDEV, /var/www/html is cms/ so the parent repo .git is not mounted.
  # Lint all PHPUnit test suites under web/modules/custom/*/tests/src by default.
  shopt -s nullglob
  test_dirs=(web/modules/custom/*/tests/src)
  if [ "${#test_dirs[@]}" -eq 0 ]; then
    echo "phpcs-changed: .git not visible in container and no PHPUnit test dirs found; pass file paths explicitly."
    exit 0
  fi
  echo "phpcs-changed: .git not mounted in container; linting PHPUnit test suites:"
  printf '  %s
' "${test_dirs[@]}"
  exec vendor/bin/phpcs --standard=phpcs.xml.dist "${test_dirs[@]}"
fi

BASE_REF=""
if git rev-parse --verify origin/feat/globalstatus-dev >/dev/null 2>&1; then
  BASE_REF="origin/feat/globalstatus-dev"
elif git rev-parse --verify feat/globalstatus-dev >/dev/null 2>&1; then
  BASE_REF="feat/globalstatus-dev"
fi

declare -A seen=()
files=()

add_file() {
  local p="$1"
  p="${p#cms/}"
  case "$p" in
    web/modules/custom/*) ;;
    *) return ;;
  esac
  case "$p" in
    *gs_brand_*|*/node_modules/*|*/vendor/*|*/seed/*) return ;;
  esac
  case "$p" in
    *.php|*.module|*.inc|*.install|*.test|*.profile|*.theme) ;;
    *) return ;;
  esac
  if [ -f "$p" ] && [ -z "${seen[$p]+x}" ]; then
    seen["$p"]=1
    files+=("$p")
  fi
}

if [ -n "$BASE_REF" ]; then
  while IFS= read -r f; do
    [ -n "$f" ] && add_file "$f"
  done < <(git diff --name-only --diff-filter=ACMRTUXB "$BASE_REF"...HEAD -- web/modules/custom 2>/dev/null || true)
fi

while IFS= read -r f; do
  [ -n "$f" ] && add_file "$f"
done < <(git diff --name-only --diff-filter=ACMRTUXB -- web/modules/custom 2>/dev/null || true)

while IFS= read -r f; do
  [ -n "$f" ] && add_file "$f"
done < <(git diff --cached --name-only --diff-filter=ACMRTUXB -- web/modules/custom 2>/dev/null || true)

while IFS= read -r f; do
  [ -n "$f" ] && add_file "$f"
done < <(git ls-files --others --exclude-standard -- web/modules/custom 2>/dev/null || true)

if [ "${#files[@]}" -eq 0 ]; then
  echo "phpcs-changed: no new or changed PHP files under web/modules/custom."
  exit 0
fi

echo "phpcs-changed: linting ${#files[@]} file(s):"
printf '  %s
' "${files[@]}"
exec vendor/bin/phpcs --standard=phpcs.xml.dist "${files[@]}"
