#!/usr/bin/env bash
# Capture Playwright screenshots for docs/EMAIL-AND-ACCOUNTS-TESTING.md.
# Never prints a one-time login URL, password or API key.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="${GS_BASE_URL:-http://127.0.0.1:8898}"
SHOTS="${GS_SHOTS:-$PWD/docs/walkthrough/shots/email-accounts}"
WORKDIR="${GS_CAPTURE_TMP:-$PWD/private/email-accounts-preview}"
CHROME="${GS_CHROME:-/usr/bin/google-chrome}"
DRUSH="${PWD}/vendor/bin/drush"
export NODE_PATH="${GS_NODE_MODULES:-$PWD/tests/admin-theme/node_modules}"

mkdir -p "$WORKDIR" "$SHOTS"
chmod 700 "$WORKDIR"

create_user() {
  local name="$1" mail="$2"
  if "$DRUSH" user:information "$name" --fields=name --format=string >/dev/null 2>&1; then
    "$DRUSH" user:cancel "$name" --delete-content -y >/dev/null 2>&1 || true
  fi
  local pass
  pass=$(openssl rand -hex 16)
  "$DRUSH" user:create "$name" --mail="$mail" --password="$pass" >/dev/null
  unset pass
  "$DRUSH" user:role:add administrator "$name" >/dev/null
}

create_user docs-admin-demo admin-demo@cms.test
"$DRUSH" user:block docs-admin-demo >/dev/null
demo_uid=$("$DRUSH" user:information docs-admin-demo --fields=uid --format=string)
"$DRUSH" gs:welcome "$demo_uid" --dry-run --name=Alex --out="$WORKDIR/preview" --uri="$BASE" >/dev/null

GS_PREVIEW_DIR="$WORKDIR" "$DRUSH" php:eval '
  $body = \Drupal::config("user.mail")->get("password_reset.body") ?? "";
  $subj = \Drupal::config("user.mail")->get("password_reset.subject") ?? "";
  $repl = [
    "[user:display-name]" => "Alex",
    "[site:name]" => "Global Status CMS",
    "[site:url-brief]" => "cms.example",
    "[user:one-time-login-url]" => "[[ONE_TIME_LOGIN]]",
    "[site:login-url]" => "https://example.invalid/user/login",
  ];
  $body = strtr($body, $repl);
  $subj = strtr($subj, $repl);
  $html = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>"
    . htmlspecialchars($subj, ENT_QUOTES, "UTF-8")
    . "</title><style>body{margin:0;background:#f4f4f5;font:16px/1.5 Georgia,serif;color:#111}"
    . ".card{max-width:640px;margin:24px auto;padding:32px 28px;background:#fff;border:1px solid #e4e4e7}"
    . "pre{white-space:pre-wrap;font:inherit}</style></head><body><div class=\"card\"><pre>"
    . htmlspecialchars($body, ENT_QUOTES, "UTF-8")
    . "</pre></div></body></html>";
  $dir = getenv("GS_PREVIEW_DIR") ?: "private/email-accounts-preview";
  if (!is_dir($dir) && !mkdir($dir, 0700, TRUE) && !is_dir($dir)) {
    throw new \RuntimeException("Could not create preview directory.");
  }
  file_put_contents($dir . "/password-reset.html", $html);
' >/dev/null

create_user docs-tour-demo tour-demo@cms.test
"$DRUSH" user:unblock docs-tour-demo >/dev/null

uli_admin="$WORKDIR/uli-admin.txt"
uli_tour="$WORKDIR/uli-tour.txt"
umask 077
"$DRUSH" user:login --name=admin --no-browser --uri="$BASE" > "$uli_admin"
chmod 600 "$uli_admin"

# Build the throwaway login from drush user:login (never echoed) and add the tour destination.
raw_uli=$("$DRUSH" user:login --name=docs-tour-demo --no-browser --uri="$BASE")
python3 - "$uli_tour" "$raw_uli" << 'PY'
import sys, pathlib
from urllib.parse import urlparse, urlencode, parse_qsl, urlunparse
dest, raw = sys.argv[1], sys.argv[2].strip()
u = urlparse(raw)
if not u.path.endswith("/login"):
    raise SystemExit("unexpected one-time login path")
q = dict(parse_qsl(u.query, keep_blank_values=True))
q["destination"] = "/admin?tour=1"
pathlib.Path(dest).write_text(urlunparse((u.scheme, u.netloc, u.path, u.params, urlencode(q), "")) + "\n")
pathlib.Path(dest).chmod(0o600)
PY

export GS_BASE_URL="$BASE"
export GS_ULI_FILE="$uli_admin"
export GS_TOUR_ULI_FILE="$uli_tour"
export GS_PREVIEW_DIR="$WORKDIR"
export GS_SHOTS="$SHOTS"
export GS_CHROME="$CHROME"

node "$PWD/tests/mail/capture-email-accounts.mjs"

"$DRUSH" user:cancel docs-tour-demo --delete-content -y >/dev/null
"$DRUSH" user:cancel docs-admin-demo --delete-content -y >/dev/null
"$DRUSH" user:login --name=admin --no-browser --uri="$BASE" > "$uli_admin"
chmod 600 "$uli_admin"
GS_CLEANUP_SHOT=1 node "$PWD/tests/mail/capture-email-accounts.mjs"

rm -f "$uli_admin" "$uli_tour"
if grep -R -l "user/reset" "$WORKDIR" >/dev/null 2>&1; then
  echo "preview still contained a reset path; refusing to leave it" >&2
  find "$WORKDIR" -type f -exec shred -u {} + 2>/dev/null || rm -rf "$WORKDIR"
  exit 1
fi
echo "shots written under $SHOTS"
