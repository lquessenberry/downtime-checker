#!/bin/sh
# One process tree: the poll runner loops in the background (restarting if
# it ever exits) and FrankenPHP serves in the foreground.
# The runner honors last-poll timestamps in data/poll-status.json, which
# lives on the Fly volume so a restart does not immediately re-poll.
set -eu

if [ "$(id -u)" -eq 0 ]; then
  mkdir -p /app/public/data /data/caddy /config/caddy
  chown -R app:app /app/public/data /data/caddy /config/caddy
  exec su-exec app "$0" "$@"
fi

cd /app/public
mkdir -p data
# Host catalog is baked into the image. The volume hides /app/public/data,
# so seed targets.json onto the volume once if it is not already there.
if [ ! -s /app/public/data/targets.json ] && [ -s /app/share/targets.json ]; then
  cp /app/share/targets.json /app/public/data/targets.json
fi
(
  while true; do
    php poll-runner.php loop || true
    echo "poll-runner exited; restarting in 30s" >&2
    sleep 30
  done
) &
# Search sidecar (127.0.0.1:8791, proxied at /api/rag/*). Loads the model lazily,
# answers keyword-only if memory is short; a crash only costs search.
if [ -f /app/share/rag/server.py ] && [ "${GS_RAG:-1}" != "0" ]; then
  (
    while true; do
      rc=0
      python3 /app/share/rag/server.py || rc=$?
      # 75 = idle exit (frees the index and model); restart empty right away.
      [ "$rc" -eq 75 ] && continue
      echo "rag server exited ($rc); restarting in 30s" >&2
      sleep 30
    done
  ) &
fi
exec frankenphp run --config /etc/frankenphp/Caddyfile
