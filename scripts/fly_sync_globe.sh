#!/usr/bin/env bash
# Sync ONE site's globe files onto its Fly machine(s) without touching Lee's landing page.
#
#   scripts/fly_sync_globe.sh <app> <local-dir> [globalstatus|site|noglobe]
#
# Safety rules baked in:
#   * never runs "fly deploy", never creates/updates/replaces a machine, never touches volumes
#   * only writes under /usr/share/nginx/html on the existing started machine(s)
#   * never writes brand-home.html or visuals/ (Lee's landing page + hero images)
#   * never deletes anything on the machine (old hashed assets stay, like FTP did)
#   * never touches /etc/nginx; checksums nginx config + landing files before/after and fails if changed
#   * never prints FLY_API_TOKEN (flyctl reads it from the environment)
#
# Transport: fly ssh sftp refuses to overwrite existing files, so the payload goes up as ONE new
# tarball in /tmp on the machine, and a small remote script extracts it to a staging dir and
# copies the files into the web root. Both temp files are removed afterwards.
#
# DRY_RUN=1 builds and lists the payload but does not contact Fly.
set -euo pipefail

APP="${1:?app name required}"
SRC="${2:?local dir required}"
KIND="${3:-site}"
DRY_RUN="${DRY_RUN:-0}"
WEB=/usr/share/nginx/html

case "$APP" in
  gsapp-sims|gsapp-bible|gsapp-war|gsapp-bigfoot|gsapp-history|gsapp-quietearth|gsapp-noglobe|gsapp-sdrmesh|gsapp-globalstatus) ;;
  *) echo "::error::refusing app '$APP' (only the nine gsapp-* site apps are allowed)"; exit 2 ;;
esac
[ -d "$SRC" ] || { echo "::error::missing local dir $SRC"; exit 2; }
[ -f "$SRC/index.html" ] || { echo "::error::$SRC/index.html missing; refusing to sync"; exit 2; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
PAY="$WORK/payload"
mkdir -p "$PAY"

# Build the payload with the same exclusions the old FTP deploys used.
if [ "$KIND" = "globalstatus" ]; then
  # Mirrors scripts/ftp_prod.py push (no --with-data): skip data/ caches, *.md, dev-router.php, lock files.
  ( cd "$SRC" && find . -type f \
      ! -path './data/*' \
      ! -path './.well-known/*' ! -path './cgi-bin/*' \
      ! -name '*.md' ! -name 'dev-router.php' \
      ! -name '.ftpquota' ! -name 'scan.lock' ! -name 'mil.lock' ! -name 'stop.flag' \
      -print0 ) | ( cd "$SRC" && tar --null -cf - -T - ) | ( cd "$PAY" && tar -xf - )
else
  # Mirrors the satellite / noglobe FTP uploads: every file in the folder.
  tar -C "$SRC" -cf - . | tar -C "$PAY" -xf -
fi

# Hard exclusions: Lee's landing page and hero images, and anything nginx-ish.
rm -f "$PAY/brand-home.html"
rm -rf "$PAY/visuals"
find "$PAY" -name 'brand-home.html' -delete
find "$PAY" -name 'hero-*.jpg' -path '*/visuals/*' -delete

if find "$PAY" \( -name 'brand-home.html' -o -path '*/visuals/*' \) | grep -q .; then
  echo "::error::payload still contains landing-page files"; exit 2
fi
COUNT=$(find "$PAY" -type f | wc -l)
echo "$APP: payload has $COUNT files ($(du -sh "$PAY" | cut -f1)) from $SRC"

TAG="gs-fly-sync-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-0}-$(date +%s)"
TGZ="$WORK/$TAG.tgz"
tar -C "$PAY" -czf "$TGZ" .

cat > "$WORK/$TAG.sh" <<'REMOTE'
#!/bin/sh
# Runs on the Fly machine as root. Args: <tag>
set -eu
TAG="$1"
WEB=/usr/share/nginx/html
TGZ="/tmp/$TAG.tgz"
STAGE="/tmp/$TAG.d"
[ -d "$WEB" ] || { echo "web root $WEB missing"; exit 3; }
[ -f "$TGZ" ] || { echo "payload $TGZ missing"; exit 3; }

snap() {
  for f in "$WEB/brand-home.html" /etc/nginx/conf.d/default.conf /etc/nginx/drupal-proxy.inc /etc/nginx/nginx.conf; do
    if [ -f "$f" ]; then echo "$(cksum "$f")"; else echo "absent $f"; fi
  done
  if [ -d "$WEB/visuals" ]; then
    find "$WEB/visuals" -type f | sort | while read -r v; do cksum "$v"; done
  else
    echo "absent $WEB/visuals"
  fi
}
snap > "/tmp/$TAG.before"

rm -rf "$STAGE"
mkdir -p "$STAGE"
tar -xzf "$TGZ" -C "$STAGE"

n=0
cd "$STAGE"
find . -type f | while read -r f; do
  rel="${f#./}"
  case "$rel" in
    brand-home.html|visuals|visuals/*|*/brand-home.html) echo "skip protected $rel"; continue ;;
  esac
  d=$(dirname "$rel")
  [ "$d" = "." ] || mkdir -p "$WEB/$d"
  cp -f "$STAGE/$rel" "$WEB/$rel.tmp-$TAG"
  mv -f "$WEB/$rel.tmp-$TAG" "$WEB/$rel"
done
n=$(find "$STAGE" -type f | wc -l)

snap > "/tmp/$TAG.after"
if ! cmp -s "/tmp/$TAG.before" "/tmp/$TAG.after"; then
  echo "PROTECTED FILE CHANGED on machine:"
  diff "/tmp/$TAG.before" "/tmp/$TAG.after" || true
  rc=4
else
  rc=0
fi
rm -rf "$STAGE" "$TGZ" "/tmp/$TAG.before" "/tmp/$TAG.after" "/tmp/$TAG.sh"
echo "synced $n files into $WEB (landing page + nginx config unchanged: $([ $rc = 0 ] && echo yes || echo NO))"
exit $rc
REMOTE

if [ "$DRY_RUN" = "1" ]; then
  echo "$APP: DRY_RUN=1, not contacting Fly. Sample payload paths:"
  ( cd "$PAY" && find . -type f | sort | head -15 )
  exit 0
fi

if [ -z "${FLY_API_TOKEN:-}" ]; then
  echo "::error::FLY_API_TOKEN is not set (add it as a GitHub Actions repository secret)"; exit 2
fi

# Every started machine gets the same files; stopped machines are reported, not started.
FLY_BIN="$(command -v flyctl || command -v fly || true)"
if [ -z "$FLY_BIN" ]; then
  echo "::error::Neither flyctl nor fly is on PATH"; exit 127
fi
"$FLY_BIN" machine list -a "$APP" --json > "$WORK/machines.json"
mapfile -t STARTED < <(python3 -c 'import json,sys; [print(m["id"]) for m in json.load(open(sys.argv[1])) if m.get("state")=="started"]' "$WORK/machines.json")
mapfile -t OTHER < <(python3 -c 'import json,sys; [print(m["id"]+" "+str(m.get("state"))) for m in json.load(open(sys.argv[1])) if m.get("state")!="started" and m.get("state")!="destroyed"]' "$WORK/machines.json")
if [ "${#STARTED[@]}" -eq 0 ]; then
  echo "::error::$APP has no started machine"; exit 3
fi
if [ "${#OTHER[@]}" -gt 0 ]; then
  echo "::warning::$APP has non-started machines that will NOT get this update: ${OTHER[*]}"
fi

for M in "${STARTED[@]}"; do
  echo "== $APP machine $M"
  "$FLY_BIN" ssh sftp put -a "$APP" --machine "$M" "$TGZ" "/tmp/$TAG.tgz" --quiet
  "$FLY_BIN" ssh sftp put -a "$APP" --machine "$M" "$WORK/$TAG.sh" "/tmp/$TAG.sh" --quiet
  "$FLY_BIN" ssh console -a "$APP" --machine "$M" --quiet -C "sh /tmp/$TAG.sh $TAG"
done
