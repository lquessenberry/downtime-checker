#!/bin/sh
# Run: sh cms/tests/ops/boot-keepalive-test.sh
# Exercise the CMS boot with fake commands and a local-only HTTP listener.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
source_script="$here/../../docker/start.sh"
root=$(mktemp -d)
real_sleep=$(command -v sleep)
real_php=$(command -v php || true)
real_python=$(command -v python3 || true)
real_curl=$(command -v curl || true)
export real_php real_python real_curl

port_listening() {
  set -- /proc/net/tcp
  [ ! -r /proc/net/tcp6 ] || set -- "$@" /proc/net/tcp6
  awk -v p="$(printf '%04X' "$TEST_PORT")" '
    $4 == "0A" { n=split($2,a,":"); if (a[n] == p) found=1 }
    END { exit(found ? 0 : 1) }
  ' "$@"
}

ok() { echo "ok - $1"; }
fail() {
  echo "not ok - $1" >&2
  [ ! -f "$TEST_DIR/log" ] || cat "$TEST_DIR/log" >&2
  exit 1
}

setup() {
  TEST_DIR=$(mktemp -d "$root/case.XXXXXX")
  export TEST_DIR
  TEST_MODE=normal
  export TEST_MODE
  mkdir -p "$TEST_DIR/bin" "$TEST_DIR/data/db"
  printf 'db' > "$TEST_DIR/data/db/gs.sqlite"
  echo old > "$TEST_DIR/data/.gs-booted-image"
  echo 1000 > "$TEST_DIR/clock"
  : > "$TEST_DIR/requests"
  : > "$TEST_DIR/children"
  : > "$TEST_DIR/listeners"
  mkdir -p "$TEST_DIR/app/docker"
  cp "$here/../../docker/boot-router.php" "$TEST_DIR/app/docker/boot-router.php"
  if [ -n "$real_php" ]; then
    TEST_PORT=$("$real_php" -r '$s = stream_socket_server("tcp://127.0.0.1:0"); echo substr(strrchr(stream_socket_get_name($s, false), ":"), 1);')
  elif [ -n "$real_python" ]; then
    TEST_PORT=$("$real_python" -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
  else
    fail "PHP or Python is required to allocate a local test port"
  fi
  export TEST_PORT

  cat > "$TEST_DIR/boot.sh" <<'HEAD'
#!/bin/sh
set -eu
env_stamp="${TEST_ENV_STAMP:-}"
echo "$$" > "$TEST_DIR/boot.pid"
HEAD
  awk '
    /^installed=1$/ { copy=1 }
    copy { print }
  ' "$source_script" |
  sed -e "s|/data|$TEST_DIR/data|g" \
      -e "s|/app/docker|$TEST_DIR/app/docker|g" \
      -e "s|/etc/frankenphp|$TEST_DIR/frankenphp|g" \
      -e 's|^  boot_keepalive_pid=$!$|  boot_keepalive_pid=$!\
  echo "$boot_keepalive_pid" > "$TEST_DIR/loop.pid"|' \
      >> "$TEST_DIR/boot.sh"

  cat > "$TEST_DIR/bin/date" <<'MOCK'
#!/bin/sh
cat "$TEST_DIR/clock"
MOCK
  cat > "$TEST_DIR/bin/chown" <<'MOCK'
#!/bin/sh
exit 0
MOCK
  cat > "$TEST_DIR/bin/php" <<'MOCK'
#!/bin/sh
if [ "${1:-}" = -S ]; then
  echo "$$" >> "$TEST_DIR/listeners"
  printf '%s\n' "$*" >> "$TEST_DIR/listener-args"
  if [ -n "$real_php" ]; then
    exec "$real_php" "$@"
  fi
  exec "$real_python" -c '
import socket, sys, time
address = sys.argv[1]
port = int(address.rsplit(":", 1)[1])
family = socket.AF_INET6 if address.startswith("[") else socket.AF_INET
s = socket.socket(family, socket.SOCK_STREAM)
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
if family == socket.AF_INET6:
    s.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
s.bind(("::" if family == socket.AF_INET6 else "0.0.0.0", port))
s.listen()
while True:
    time.sleep(60)
' "$2"
fi
exit 7
MOCK

  cat > "$TEST_DIR/bin/curl" <<'MOCK'
#!/bin/sh
echo "$$" >> "$TEST_DIR/children"
printf '%s %s\n' "$0" "$*" >> "$TEST_DIR/requests"
case "$TEST_MODE" in
  wall)
    echo 2800 > "$TEST_DIR/clock"
    ;;
  hang-request)
    exec /bin/sleep 30
    ;;
esac
# The web server is not listening during boot; request failures are harmless.
exit 7
MOCK
  cp "$TEST_DIR/bin/curl" "$TEST_DIR/bin/wget"

  cat > "$TEST_DIR/bin/sleep" <<MOCK
#!/bin/sh
echo "\$\$" >> "\$TEST_DIR/children"
echo "\$1" >> "\$TEST_DIR/sleeps"
case "\$1:\$TEST_MODE" in
  0.1:*) exec $real_sleep 0.1 ;;
esac
case "\$TEST_MODE" in
  cap)
    now=\$(cat "\$TEST_DIR/clock")
    echo \$((now + \$1)) > "\$TEST_DIR/clock"
    exit 0
    ;;
  *) exec $real_sleep 30 ;;
esac
MOCK

  cat > "$TEST_DIR/bin/su-exec" <<MOCK
#!/bin/sh
shift
case "\$*" in
  *status*) echo Successful; exit 0 ;;
esac
phase=""
case "\$*" in
  "gs-backup pre-deploy") phase=backup ;;
  "drush cache:rebuild") phase=cache ;;
  *"globalbigfootsightings.app cr") phase=brand-cache ;;
  "frankenphp run"*) phase=serve ;;
esac
[ -n "\$phase" ] || exit 0
echo "\$phase" >> "\$TEST_DIR/phases"
if [ "\$phase" = serve ]; then
  if [ -f "\$TEST_DIR/loop.pid" ] && kill -0 "\$(cat "\$TEST_DIR/loop.pid")" 2>/dev/null; then
    echo alive > "\$TEST_DIR/serve-state"
  else
    echo stopped > "\$TEST_DIR/serve-state"
  fi
  exit 0
fi
if [ -f "\$TEST_DIR/loop.pid" ]; then
  n=0
  while [ ! -s "\$TEST_DIR/requests" ] && [ "\$n" -lt 100 ]; do
    $real_sleep 0.05
    n=\$((n + 1))
  done
  if [ "\$TEST_MODE" = cap ] || [ "\$TEST_MODE" = wall ]; then
    n=0
    while kill -0 "\$(cat "\$TEST_DIR/loop.pid")" 2>/dev/null && [ "\$n" -lt 200 ]; do
      $real_sleep 0.05
      n=\$((n + 1))
    done
  elif [ "\$TEST_MODE" != hang-request ]; then
    n=0
    while [ ! -s "\$TEST_DIR/sleeps" ] && [ "\$n" -lt 100 ]; do
      $real_sleep 0.05
      n=\$((n + 1))
    done
  fi
  if kill -0 "\$(cat "\$TEST_DIR/loop.pid")" 2>/dev/null; then
    echo "\$phase alive" >> "\$TEST_DIR/states"
  else
    echo "\$phase stopped" >> "\$TEST_DIR/states"
  fi
fi
if [ "\$phase" = backup ]; then
  case "\$TEST_MODE" in
    term) kill -TERM "\$(cat "\$TEST_DIR/boot.pid")" ;;
    int) kill -INT "\$(cat "\$TEST_DIR/boot.pid")" ;;
  esac
fi
exit 0
MOCK
  cat > "$TEST_DIR/probe" <<'PROBE'
#!/bin/sh
# Record listener state from inside the simulated boot phases.
port_listening() {
  set -- /proc/net/tcp
  [ ! -r /proc/net/tcp6 ] || set -- "$@" /proc/net/tcp6
  awk -v p="$(printf '%04X' "$TEST_PORT")" '
    $4 == "0A" { n=split($2,a,":"); if (a[n] == p) found=1 }
    END { exit(found ? 0 : 1) }
  ' "$@"
}
phase=$1
if port_listening; then
  echo "$phase listening" >> "$TEST_DIR/listener-states"
else
  echo "$phase free" >> "$TEST_DIR/listener-states"
fi
if [ -n "$real_php" ] && [ -n "$real_curl" ] && port_listening; then
  if [ "$phase" = backup ] && [ "$TEST_MODE" = normal ]; then
    fetch() {
      name=$1
      url=$2
      "$real_curl" --noproxy '*' --silent --show-error -g --max-time 5 \
        -D "$TEST_DIR/$name.headers" -o "$TEST_DIR/$name.body" "$url" 2>> "$TEST_DIR/probe-errors" || :
    }
    fetch live4 "http://127.0.0.1:$TEST_PORT/livez.php"
    fetch other "http://127.0.0.1:$TEST_PORT/"
    fetch file "http://127.0.0.1:$TEST_PORT/boot-router.php"
    if [ -r /proc/net/if_inet6 ]; then
      fetch live6 "http://[::1]:$TEST_PORT/livez.php"
    fi
    if [ "${TEST_HOLD:-}" = 1 ]; then
      fetch held "http://127.0.0.1:$TEST_PORT/livez.php?gs_boot_keepalive=1"
    fi
  fi
  if [ "$phase" = backup ] && [ "$TEST_MODE" = held-term ]; then
    "$real_curl" --noproxy '*' --silent --max-time 5 \
      "http://127.0.0.1:$TEST_PORT/livez.php?gs_boot_keepalive=1" >/dev/null 2>&1 &
    /bin/sleep 0.3
    kill -TERM "$(cat "$TEST_DIR/boot.pid")"
  fi
fi
exit 0
PROBE
  chmod +x "$TEST_DIR/probe"

  # Wrap the phase runner to inspect the real listener without changing its behavior.
  mv "$TEST_DIR/bin/su-exec" "$TEST_DIR/su-exec-original"
  chmod +x "$TEST_DIR/su-exec-original"
  cat > "$TEST_DIR/bin/su-exec" <<'MOCK'
#!/bin/sh
case "$*" in
  *" php -S "*) printf '%s\n' "$*" >> "$TEST_DIR/su-listeners" ;;
esac
# The original script performs the phase; then inspect the listener.
case "$*" in
  *" gs-backup pre-deploy")
    "$TEST_DIR/su-exec-original" "$@"
    result=$?
    if [ -s "$TEST_DIR/listeners" ]; then "$TEST_DIR/probe" backup; fi
    exit "$result"
    ;;
  *" frankenphp run"*)
    "$TEST_DIR/probe" serve
    ;;
esac
case "$*" in
  *" php -S "*) shift; exec "$@" ;;
esac
exec "$TEST_DIR/su-exec-original" "$@"
MOCK
  chmod +x "$TEST_DIR/bin/"*
}

run_boot() {
  fly=$1
  boot_status=0
  run_path="$TEST_DIR/bin:$PATH"
  [ -z "${TEST_PATH:-}" ] || run_path=$TEST_PATH
  if [ "$fly" = yes ]; then
    env PORT="$TEST_PORT" FLY_APP_NAME=globalstatus-cms-stage FLY_IMAGE_REF=new DRUPAL_SQLITE_PATH="$TEST_DIR/data/db/gs.sqlite" PATH="$run_path" \
      ${TEST_SHELL:-sh} "$TEST_DIR/boot.sh" > "$TEST_DIR/log" 2>&1 || boot_status=$?
  else
    env -u FLY_APP_NAME PORT="$TEST_PORT" FLY_IMAGE_REF=new DRUPAL_SQLITE_PATH="$TEST_DIR/data/db/gs.sqlite" PATH="$run_path" \
      ${TEST_SHELL:-sh} "$TEST_DIR/boot.sh" > "$TEST_DIR/log" 2>&1 || boot_status=$?
  fi
}

count() { wc -l < "$1" | tr -d ' '; }

assert_listeners_stopped() {
  [ -s "$TEST_DIR/listeners" ] || fail "temporary listener did not start"
  if port_listening; then fail "temporary listener port $TEST_PORT is still listening"; fi
  while read -r listener; do
    if kill -0 "$listener" 2>/dev/null; then
      fail "temporary listener $listener is still running"
    fi
  done < "$TEST_DIR/listeners"
  grep -q '^app php -S ' "$TEST_DIR/su-listeners" || fail "listener did not run as app user"
  grep -q "$TEST_PORT" "$TEST_DIR/listener-args" || fail "listener used the wrong port"
  if grep -q '^serve ' "$TEST_DIR/listener-states" 2>/dev/null; then
    grep -qx 'serve free' "$TEST_DIR/listener-states" || fail "listener port was occupied when serving started"
  fi
}

assert_stopped() {
  assert_listeners_stopped
  [ -s "$TEST_DIR/loop.pid" ] || fail "keepalive did not start"
  if kill -0 "$(cat "$TEST_DIR/loop.pid")" 2>/dev/null; then
    fail "keepalive loop is still running"
  fi
  while read -r child; do
    if kill -0 "$child" 2>/dev/null; then
      # A terminated child may take a moment to disappear.
      "$real_sleep" 0.1
      if kill -0 "$child" 2>/dev/null; then
        kill "$child" 2>/dev/null || :
        fail "keepalive child $child is still running"
      fi
    fi
  done < "$TEST_DIR/children"
  [ "$(grep -c 'boot keepalive started' "$TEST_DIR/log" || true)" -eq 1 ] || fail "expected one start log"
  [ "$(grep -c 'boot keepalive stopped' "$TEST_DIR/log" || true)" -eq 1 ] || fail "expected one stop log"
}

assert_skipped() {
  [ ! -s "$TEST_DIR/listeners" ] || fail "temporary listener started unexpectedly"
  ! port_listening || fail "unexpected listener on skipped boot"
  ! grep -q 'temporary boot listener' "$TEST_DIR/log" || fail "unexpected listener log"
  [ "$boot_status" -eq 0 ] || fail "boot failed"
  [ ! -e "$TEST_DIR/loop.pid" ] || fail "keepalive started unexpectedly"
  [ ! -s "$TEST_DIR/requests" ] || fail "unexpected keepalive request"
  ! grep -q 'boot keepalive' "$TEST_DIR/log" || fail "unexpected keepalive log"
  grep -q serve "$TEST_DIR/phases" || fail "web server was not started"
}

setup
run_boot yes
[ "$boot_status" -eq 0 ] || fail "changed-image boot failed"
assert_stopped
for phase in backup cache brand-cache; do
  grep -q "$phase alive" "$TEST_DIR/states" || fail "keepalive was not active during $phase"
done
grep -q stopped "$TEST_DIR/serve-state" || fail "keepalive was not stopped before serving"
grep -q -- '--max-time 5 https://globalstatus-cms-stage.fly.dev/livez.php?gs_boot_keepalive=1' "$TEST_DIR/requests" || fail "wrong request URL or timeout"
grep -q '^20$' "$TEST_DIR/sleeps" || fail "wrong keepalive interval"
ok "changed image starts a timed public keepalive and stops it before serving"
grep -qx 'backup listening' "$TEST_DIR/listener-states" || fail "listener was not active during backup"
grep -qx 'serve free' "$TEST_DIR/listener-states" || fail "listener was not stopped before serving"
if [ -n "$real_php" ] && [ -n "$real_curl" ]; then
  check_response() {
    name=$1
    status=$2
    grep -Eq "^HTTP/[0-9.]+ $status" "$TEST_DIR/$name.headers" 2>/dev/null || fail "$name did not return $status"
    [ "$(cat "$TEST_DIR/$name.body")" = booting ] || fail "$name returned unexpected body"
    grep -qi '^X-Robots-Tag: noindex' "$TEST_DIR/$name.headers" || fail "$name missing noindex"
  }
  check_response live4 200
  check_response other 503
  check_response file 503
  for name in other file; do
    grep -qi '^Retry-After: 30' "$TEST_DIR/$name.headers" || fail "$name missing Retry-After"
  done
  if [ -r /proc/net/if_inet6 ]; then check_response live6 200; fi
  ok "real PHP listener answers liveness over IPv4 and IPv6 and returns 503 for other paths"
else
  echo "skip - HTTP response checks require PHP and curl"
fi

awk '/^\[http_service\]/ { found=1; next } /^\[/ { found=0 } found && /internal_port/ { print $3 }' "$here/../../fly.toml" | grep -qx 8080 ||
  fail "Fly internal_port differs from the default boot listener port"
ok "default listener port matches Fly internal_port"

# The next wake uses the marker written by the successful deploy.
first_marker=$(cat "$TEST_DIR/data/.gs-booted-image")
setup
echo "$first_marker" > "$TEST_DIR/data/.gs-booted-image"
run_boot yes
assert_skipped
grep -q 'fast wake' "$TEST_DIR/log" || fail "expected fast wake"
! grep -q backup "$TEST_DIR/phases" || fail "fast wake ran backup"
ok "fast wake skips keepalive"

setup
: > "$TEST_DIR/data/.gs-booted-image"
run_boot no
assert_skipped
grep -q backup "$TEST_DIR/phases" || fail "local boot did not run backup"
ok "boot without FLY_APP_NAME skips keepalive"

setup
mv "$TEST_DIR/data/.gs-booted-image" "$TEST_DIR/old-marker"
run_boot yes
[ "$boot_status" -eq 0 ] || fail "first boot failed"
assert_stopped
ok "boot without a marker starts and stops keepalive"

setup
TEST_ENV_STAMP=hosts
export TEST_ENV_STAMP
run_boot yes
unset TEST_ENV_STAMP
[ "$boot_status" -eq 7 ] || fail "fatal boot failure did not preserve exit status (got $boot_status)"
assert_stopped
ok "fatal boot failure stops keepalive and preserves exit status"

setup
TEST_MODE=term
run_boot yes
[ "$boot_status" -eq 143 ] || fail "SIGTERM exit status was $boot_status"
assert_stopped
ok "SIGTERM stops keepalive"

setup
TEST_MODE=hang-request
run_boot yes
[ "$boot_status" -eq 0 ] || fail "hanging request affected boot"
assert_stopped
ok "stopping keepalive also stops an in-flight request"

setup
TEST_MODE=cap
run_boot yes
[ "$boot_status" -eq 0 ] || fail "capped boot failed"
assert_stopped
grep -q 'backup stopped' "$TEST_DIR/states" || fail "keepalive did not reach its cap"
grep -qx 'backup free' "$TEST_DIR/listener-states" || fail "time cap did not release the listener during boot"
[ "$(count "$TEST_DIR/requests")" -eq 90 ] || fail "expected 90 requests over 30 minutes"
[ "$(cat "$TEST_DIR/clock")" -eq 2780 ] || fail "unexpected simulated end time"
ok "keepalive stops after 30 minutes"

setup
TEST_MODE=wall
run_boot yes
[ "$boot_status" -eq 0 ] || fail "wall-clock boot failed"
assert_stopped
[ "$(count "$TEST_DIR/requests")" -eq 1 ] || fail "elapsed time did not stop keepalive"
ok "elapsed wall-clock time enforces the cap"

setup
mkdir -p "$TEST_DIR/wget-bin"
mv "$TEST_DIR/bin/curl" "$TEST_DIR/curl-unused"
for cmd in sh env awk sed cat grep tr wc mv cp mkdir chmod date sleep chown php wget su-exec mktemp printf; do
  if [ -x "$TEST_DIR/bin/$cmd" ]; then
    ln -s "$TEST_DIR/bin/$cmd" "$TEST_DIR/wget-bin/$cmd"
  elif command -v "$cmd" >/dev/null 2>&1; then
    ln -s "$(command -v "$cmd")" "$TEST_DIR/wget-bin/$cmd"
  fi
done
TEST_PATH="$TEST_DIR/wget-bin"
run_boot yes
TEST_PATH=""
[ "$boot_status" -eq 0 ] || fail "wget boot failed"
assert_stopped
grep -q '/wget -q -T 5 -O /dev/null https://globalstatus-cms-stage.fly.dev/livez.php?gs_boot_keepalive=1' "$TEST_DIR/requests" || fail "wget fallback did not use the public URL with a timeout"
ok "wget fallback sends timed requests"

setup
TEST_MODE=wall
run_boot yes
assert_listeners_stopped
grep -qx 'backup free' "$TEST_DIR/listener-states" || fail "wall-clock cap did not release the listener during boot"
ok "time cap releases the listener before boot finishes"

setup
TEST_MODE=held-term
run_boot yes
[ "$boot_status" -eq 143 ] || fail "SIGTERM during held request exit status was $boot_status"
assert_stopped
! grep -q serve "$TEST_DIR/phases" || fail "terminated boot started serving"
ok "SIGTERM stops the listener during a held keepalive request"

if [ -n "$real_php" ] && [ -n "$real_curl" ]; then
  setup
  TEST_HOLD=1
  export TEST_HOLD
  start_time=$(/bin/date +%s)
  run_boot yes
  end_time=$(/bin/date +%s)
  unset TEST_HOLD
  [ "$boot_status" -eq 0 ] || fail "held keepalive boot failed"
  assert_stopped
  grep -Eq '^HTTP/[0-9.]+ 200' "$TEST_DIR/held.headers" || fail "held keepalive did not return 200"
  [ "$((end_time - start_time))" -ge 1 ] || fail "keepalive response was not held open"
  [ "$((end_time - start_time))" -lt 5 ] || fail "keepalive response was held too long"
  ok "tagged keepalive holds the connection briefly"
fi

exit 0
