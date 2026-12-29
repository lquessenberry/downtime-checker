#!/usr/bin/env bash
# Smoke test for a running dev environment.
#   BASE=https://globalstatus-cms-dev.fly.dev dev/smoke.sh public
#   BASE=http://127.0.0.1:8080 dev/smoke.sh full   (full needs DRUSH, e.g. DRUSH='docker exec dev drush')
set -uo pipefail
cd "$(dirname "$0")/.."
MODE="${1:-public}"
BASE="${BASE:?set BASE}"
FLY_HOST="${GS_DEV_FLY_HOST:-globalstatus-cms-dev.fly.dev}"
fails=0
ok() { echo "ok   $*"; }
no() { echo "FAIL $*"; fails=$((fails + 1)); }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

# get HOST PATH [curl args]: leaves body in $tmp/b and headers in $tmp/h, prints the status.
get() {
  local host=$1 path=$2; shift 2
  local extra=() url="$BASE$path"
  case "$BASE" in
    http://*)
      # Address the host by name (mapped to the local port) so curl keeps that
      # host's Drupal session cookie, which it drops for a bare 127.0.0.1 URL.
      extra=(-H "X-Forwarded-Proto: https" --resolve "$host:${BASE##*:}:127.0.0.1")
      url="http://$host:${BASE##*:}$path" ;;
  esac
  curl -sS -m 90 -o "$tmp/b" -D "$tmp/h" -w '%{http_code}' "${extra[@]}" "$@" "$url" || true
}
expect() { [ "$2" = "$3" ] && ok "$1 -> $3" || no "$1 -> $3 (wanted $2)"; }
# signed-in request: uses the Drupal session cookie jar made by login().
authed() {
  local host=$1 path=$2; shift 2
  local pick=""
  if [ "${1:-}" = -H ] && [[ "${2:-}" == Cookie:\ gsdev_site=* ]]; then pick="; ${2#Cookie: }"; shift 2; fi
  get "$host" "$path" -b "$tmp/jar-$host$pick" "$@"
}
DRUSH="${DRUSH:-drush}"
# login HOST: follows a one-time Drupal login link for user 1 into a cookie jar.
login() {
  local host=$1 link
  link=$($DRUSH user:login --no-browser --uri="https://$host" 2>/dev/null | grep -o 'https\?://[^ ]*/user/reset/[^ ]*' | head -1)
  [ -n "$link" ] || { no "no one-time login link for $host"; return; }
  link=${link/http:\/\//https:\/\/}
  local path=${link#https://$host}
  # Follow redirects by hand so an https:// Location stays on $BASE (plain http in CI).
  local code loc n=0
  code=$(get "$host" "$path" -c "$tmp/jar-$host" -b "$tmp/jar-$host")
  while [ "$code" = 301 ] || [ "$code" = 302 ] || [ "$code" = 303 ]; do
    n=$((n + 1)); [ $n -gt 5 ] && break
    loc=$(grep -i '^location:' "$tmp/h" | tr -d '\r' | cut -d' ' -f2)
    loc=${loc#http://$host}; loc=${loc#https://$host}
    case "$loc" in /*) ;; *) break ;; esac
    case "$loc" in /user/login*) break ;; esac
    code=$(get "$host" "$loc" -c "$tmp/jar-$host" -b "$tmp/jar-$host")
  done
  if grep -q 'SESS' "$tmp/jar-$host"; then ok "Drupal login on $host"; else
    no "Drupal login on $host failed"
    echo "  debug: link path prefix $(printf %s "$path" | cut -c1-12), last status $code, last location $(grep -i '^location:' "$tmp/h" | tr -d '\r' | sed -E 's#/user/reset/[^ ]*#/user/reset/...#'), set-cookie names: $(grep -i '^set-cookie:' "$tmp/h" | cut -d: -f2 | cut -d= -f1 | tr '\n' ' '), jar lines $(grep -c . "$tmp/jar-$host" 2>/dev/null)"
  fi
}

deadline=$((SECONDS + ${WAIT_SECONDS:-1500}))
while :; do
  body=$(curl -s -m 60 -H "Host: $FLY_HOST" "$BASE/_dev/ready" || true)
  [ "$body" = ok ] && { ok "dev database ready"; break; }
  [ "$body" = failed ] && { no "dev database setup failed"; exit 1; }
  [ $SECONDS -ge $deadline ] && { no "timed out waiting for /_dev/ready"; exit 1; }
  sleep 10
done

expect "health" 200 "$(get "$FLY_HOST" /healthz.php)"
grep -qi '^x-robots-tag: noindex' "$tmp/h" && ok "X-Robots-Tag noindex" || no "X-Robots-Tag missing"
expect "robots.txt" 200 "$(get "$FLY_HOST" /robots.txt)"
grep -q 'Disallow: /$' "$tmp/b" && ok "robots.txt disallows all" || no "robots.txt"
for p in /start /app /app/ /api/v1/app-config.json /_dev/ /globe; do
  code=$(get "$FLY_HOST" "$p")
  if [ "$code" = 302 ] && grep -qi '^location: /user/login' "$tmp/h"; then ok "anonymous $p -> Drupal login"; else no "anonymous $p -> $code (wanted redirect to /user/login)"; fi
  if grep -qi '^www-authenticate:' "$tmp/h"; then no "$p still sends a basic-auth challenge"; fi
  grep -qi '^x-robots-tag: noindex' "$tmp/h" || no "$p missing X-Robots-Tag"
done
expect "login page" 200 "$(get "$FLY_HOST" /user/login)"

if [ "$MODE" = full ]; then
  login "$FLY_HOST"
  for d in $(sed -nE "s/^  '([^']+)' =>.*/\1/p" dev/domains.php); do login "dev.$d"; done
  pages="/ /start"
  [ -d web/modules/custom/gs_web_app ] && pages="$pages /app/"
  for d in $(sed -nE "s/^  '([^']+)' =>.*/\1/p" dev/domains.php); do
    for p in $pages; do
      code=$(authed "dev.$d" "$p")
      if [ "$code" = 200 ] && grep -q "data-gs-brand=\"$d\"" "$tmp/b"; then ok "dev.$d$p -> $d"; else no "dev.$d$p -> $code"; fi
    done
    grep -qi '^x-robots-tag: noindex' "$tmp/h" || no "dev.$d missing X-Robots-Tag"
    # Same host, different picks: proves brands do not leak through the cache.
    code=$(authed "$FLY_HOST" /start -H "Cookie: gsdev_site=$d")
    if [ "$code" = 200 ] && grep -q "data-gs-brand=\"$d\"" "$tmp/b"; then ok "picker $d"; else no "picker $d -> $code"; fi
  done
  code=$(authed "$FLY_HOST" /start -H "Cookie: gsdev_site=globalstatus.app")
  grep -q 'data-gs-brand="globalstatus.app"' "$tmp/b" || no "picker leaked a previous brand"
  expect "unknown host" 421 "$(authed noglobe.app /start)"
  expect "export" 200 "$(authed dev.noglobe.app /api/v1/app-config.json)"
  code=$(get dev.noglobe.app /start -H "Cookie: SSESS$(printf %s dev.noglobe.app | sha256sum | cut -c1-32)=forged")
  [ "$code" = 302 ] && ok "forged session -> login" || no "forged session -> $code"
fi
[ "$fails" = 0 ] || { echo "$fails check(s) failed"; exit 1; }
echo "all checks passed"
