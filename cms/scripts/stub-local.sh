#!/bin/sh
# One command: run the CMS locally with the Stripe stub (no Stripe key), mail dry-run and gating on.
# Usage: cd cms && scripts/stub-local.sh path/to/gs.sqlite [port]
set -eu
[ $# -ge 1 ] || { echo "usage: scripts/stub-local.sh path/to/gs.sqlite [port]"; exit 1; }
DB="$1"; PORT=8080; [ $# -ge 2 ] && PORT="$2"
[ -f "$DB" ] || { echo "usage: scripts/stub-local.sh path/to/gs.sqlite [port]"; exit 1; }
HERE=$(pwd); DATA="$HERE/.stub-local/data"
mkdir -p "$DATA/db"
[ -f "$DATA/db/gs.sqlite" ] || cp "$DB" "$DATA/db/gs.sqlite"
docker build -q -t gs-cms-stub:local . >/dev/null
docker rm -f gs-cms-stub >/dev/null 2>&1 || true
docker run -d --name gs-cms-stub -p "$PORT:8080" -v "$DATA:/data" \
  -e DRUPAL_HASH_SALT="local-stub-$(hostname)-salt-not-secret" \
  -e DRUPAL_ENV=local -e GS_STRIPE_STUB=1 -e GS_RESEND_DRY_RUN=1 -e GS_GATING_ENFORCED=1 -e GS_AUTH_KEY_DIR=/data/keys \
  gs-cms-stub:local >/dev/null
i=0; until curl -s -o /dev/null "http://localhost:$PORT/healthz.php"; do i=$((i+1)); [ $i -gt 60 ] && { echo "did not start"; exit 1; }; sleep 2; done
docker exec gs-cms-stub su-exec app drush state:set system.maintenance_mode 0 --input-format=integer >/dev/null 2>&1 || true
PASS=$(head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n')
for u in stub-free stub-radio stub-member; do
  docker exec gs-cms-stub su-exec app drush user:create "$u" --mail="$u@example.invalid" --password="$PASS" >/dev/null 2>&1 || docker exec gs-cms-stub su-exec app drush user:password "$u" "$PASS" >/dev/null 2>&1
done
docker exec gs-cms-stub su-exec app drush php:eval '$s = \Drupal\gs_billing\StripeStub::create(); $b = \Drupal::service("gs_billing.billing"); $u = \Drupal::entityTypeManager()->getStorage("user"); foreach (["stub-radio" => "pkg-radio", "stub-member" => "member-all-packages"] as $n => $p) { $a = current($u->loadByProperties(["name" => $n])); $s->reset((int) $a->id()); $s->purchase((int) $a->id(), $b->plan($p)); }' >/dev/null
umask 077; printf 'stub-free stub-radio stub-member  password: %s\n' "$PASS" > "$HERE/.stub-local/accounts.txt"
echo "Running on http://localhost:$PORT  (stub checkout via /pricing, console /admin/config/system/gs-billing/stub)"
echo "Test accounts: stub-free, stub-radio, stub-member; password in .stub-local/accounts.txt"
