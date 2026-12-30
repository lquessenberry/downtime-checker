#!/bin/sh
# Start one rebuilt gsapp nginx config in a container and check /healthz.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
APP=${1:-gsapp-history}
IMAGE=${GSAPP_TEST_IMAGE:-nginx:1.27-alpine}
NAME=gsapp-config-test
WORKDIR=$(mktemp -d)
DOCKER=${DOCKER:-docker}
if ! $DOCKER info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi
trap '$DOCKER rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf "$WORKDIR"' EXIT

mkdir -p "$WORKDIR/html" "$WORKDIR/conf.d"
printf 'map shell\n' > "$WORKDIR/html/index.html"
printf 'landing\n' > "$WORKDIR/html/brand-home.html"
sed "s#include /etc/nginx/drupal-proxy.inc;#include /etc/nginx/drupal-proxy.inc;#" \
  "$ROOT/deploy/gsapp/$APP/default.conf" > "$WORKDIR/conf.d/default.conf"
cp "$ROOT/deploy/gsapp/$APP/drupal-proxy.inc" "$WORKDIR/drupal-proxy.inc"

$DOCKER rm -f "$NAME" >/dev/null 2>&1 || true
$DOCKER run -d --name "$NAME" \
  -p 18080:8080 \
  -v "$WORKDIR/html:/usr/share/nginx/html:ro" \
  -v "$WORKDIR/conf.d/default.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$WORKDIR/drupal-proxy.inc:/etc/nginx/drupal-proxy.inc:ro" \
  "$IMAGE" >/dev/null

i=0
while [ "$i" -lt 20 ]; do
  if curl -fsS http://127.0.0.1:18080/healthz >/dev/null 2>&1; then
    break
  fi
  i=$((i + 1))
  sleep 0.25
done

health=$(curl -fsS http://127.0.0.1:18080/healthz)
unknown=$(curl -sS -o /tmp/gsapp-unknown.out -w '%{http_code}' http://127.0.0.1:18080/this-path-is-not-a-file)
www=$(curl -sSI -H 'Host: www.globalstatus.app' http://127.0.0.1:18080/news | tr -d '\r')
echo "healthz: $health"
echo "unknown status: $unknown"
echo "$www" | head -n 5
test "$health" = "ok"
test "$unknown" = "200"
echo "$www" | grep -q "HTTP/1.1 301"
echo "container startup ok for $APP"
