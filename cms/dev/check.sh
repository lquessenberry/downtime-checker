#!/usr/bin/env bash
# Static checks that the dev files still match the CMS they wrap.
set -euo pipefail
cd "$(dirname "$0")/.."
fail=0
bad() { echo "dev check: $*" >&2; fail=1; }

grep -qE "^app = 'globalstatus-cms-dev'" fly.dev.toml || bad "fly.dev.toml must target globalstatus-cms-dev"
grep -q "source = 'gs_cms_dev_data'" fly.dev.toml || bad "fly.dev.toml must use its own volume"
[ "$(grep -cE '^:\{\$PORT:8080\} \{' docker/Caddyfile)" = 1 ] || bad "docker/Caddyfile site block changed; update dev/render-caddy.php"
grep -q 'exec su-exec app frankenphp run --config' docker/start.sh || bad "docker/start.sh no longer starts FrankenPHP as expected"
grep -q 'settings.local.php' docker/settings.php || bad "docker/settings.php no longer includes settings.local.php"
grep -q 'CMD \["gs-cms-start"\]' Dockerfile || bad "Dockerfile entrypoint changed"

catalog=web/modules/custom/gs_brand_theme/src/BrandCatalog.php
grep -q "Settings::get('gs_app_domain'" "$catalog" || bad "BrandCatalog no longer reads gs_app_domain"
want=$(grep -oE "'fly_host' => '[^']+'" "$catalog" | grep -oE "[a-z0-9.-]+fly[.]dev" | sort)
have=$(sed -nE "s/^  '[^']+' => '([^']+)',/\1/p" dev/domains.php | sort)
[ "$want" = "$have" ] || bad "dev/domains.php is out of step with BrandCatalog"
[ "$(echo "$have" | wc -l)" = 9 ] || bad "expected 9 domains"

trusted=$(sed -nE "s/^ *DRUPAL_TRUSTED_HOSTS = '([^']+)'/\1/p" fly.dev.toml | tr ',' '|')
for d in $(sed -nE "s/^  '([^']+)' =>.*/\1/p" dev/domains.php); do
  grep -q "^    '$d' => \[" "$catalog" || bad "$d missing from BrandCatalog"
  echo "dev.$d" | grep -qE "$trusted" || bad "dev.$d is not a trusted host"
done
for h in noglobe.app globalstatus-cms-stage.fly.dev dev.example.app; do
  if echo "$h" | grep -qE "$trusted"; then bad "$h must not be a trusted dev host"; fi
done

for f in dev/*.sh; do bash -n "$f" || fail=1; done
for f in dev/start-dev.sh dev/serve-dev.sh dev/setup-db.sh dev/shim/frankenphp; do sh -n "$f" || fail=1; done
if command -v php >/dev/null; then for f in dev/*.php; do php -l "$f" >/dev/null || fail=1; done; fi
[ "$fail" = 0 ] && echo "dev check: ok"
exit "$fail"
