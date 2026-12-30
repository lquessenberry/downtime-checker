<?php

/**
 * @file
 * Assert readiness, proxy, robots, and sitemap safety configs.
 *
 * Run: php cms/tests/ops/readiness-config-test.php
 */

declare(strict_types=1);

$repo = dirname(__DIR__, 3);
$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$fly = file_get_contents($repo . '/cms/fly.toml');
$docker = file_get_contents($repo . '/cms/Dockerfile');
$readyz = file_get_contents($repo . '/cms/docker/readyz.php');
$caddy = file_get_contents($repo . '/cms/docker/Caddyfile');
$nginx = file_get_contents($repo . '/nginx.gsa.conf');
$proxy = file_get_contents($repo . '/scripts/gs-cms-proxy.conf');
$discovery = file_get_contents($repo . '/cms/web/modules/custom/gs_tools/src/Discovery.php');
$digest = file_get_contents($repo . '/cms/web/modules/custom/gs_digest/gs_digest.module');
$layout = file_get_contents($repo . '/cms/wiki-front/src/layouts/WikiLayout.astro');

$ok('Fly CMS check stays on lightweight /healthz.php', str_contains($fly, "path = '/healthz.php'"));
$ok('Fly CMS does not point the repeating check at /readyz.php', !str_contains($fly, "path = '/readyz.php'"));
$ok('Live indexing stays behind GS_PUBLIC_INDEX', str_contains($fly, "GS_PUBLIC_INDEX = '0'"));
$ok('Fly CMS keeps auto-stop to avoid raising hosting cost', str_contains($fly, "auto_stop_machines = 'stop'") && str_contains($fly, 'min_machines_running = 0'));
$ok('Fly CMS does not raise RAM in this change', str_contains($fly, "memory = '512mb'"));
$ok('Dockerfile copies readyz.php', str_contains($docker, 'readyz.php'));
$ok('readyz boots Drupal', str_contains($readyz, 'DrupalKernel'));
$ok('readyz fails when the database is missing', str_contains($readyz, 'database missing'));
$ok('readyz does not return exception text', !str_contains($readyz, "\$status['error'] = \$e->getMessage()"));
$live = file_get_contents($repo . '/deploy/gsapp/gsapp-globalstatus/default.conf');
$ok('Live gsapp nginx uses /usr/share/nginx/html', str_contains($live, 'root /usr/share/nginx/html'));
$ok('Live gsapp nginx proxies news and search', str_contains($live, 'location = /news') && str_contains($live, '/api/gs-search'));
$ok('Live gsapp nginx keeps /index.html', str_contains($live, '/index.html'));
$ok('Live gsapp nginx keeps 64m uploads and map fallback', str_contains($live, 'client_max_body_size 64m') && str_contains($live, 'try_files $uri $uri/ /index.html'));
$entry = file_get_contents($repo . '/deploy/gsapp/gsapp-globalstatus/entrypoint.sh');
$ok('Live entrypoint keeps BusyBox crond', str_contains($entry, 'crond') && str_contains($entry, '/etc/crontabs/root'));
$cron = file_get_contents($repo . '/deploy/gsapp/gsapp-globalstatus/crontab');
$ok('globalstatus crontab keeps aircraft and grid jobs', str_contains($cron, 'poll-runner.php aircraft') && str_contains($cron, 'poll-runner.php grid'));
$theme = file_get_contents($repo . '/cms/web/themes/custom/gs_brand_base/gs_brand_base.theme');
$ok('Drupal JSON-LD uses JSON_HEX_TAG escaping', str_contains($theme, 'JSON_HEX_TAG') && str_contains($theme, 'JSON_HEX_AMP'));
$ok('Astro JSON-LD uses jsonLdSafe escaping', str_contains($layout, 'jsonLdSafe(jsonLd)'));
$ok('Caddy wiki matcher is a single path_regexp', str_contains($caddy, 'path_regexp ^/wiki(/|/domain/globalstatus\\.app|/[a-z0-9][a-z0-9\\-]{0,160})?$'));
$ok('Caddy wiki fallback uses the same matcher', substr_count($caddy, 'path_regexp ^/wiki(/|/domain/globalstatus\\.app|/[a-z0-9][a-z0-9\\-]{0,160})?$') >= 2);
$ok('Nginx proxies robots and sitemap', str_contains($nginx, 'location = /robots.txt') && str_contains($nginx, 'location = /sitemap.xml'));
$ok('Nginx proxies news', str_contains($nginx, '|news|') || str_contains($nginx, 'wiki|news|'));
$ok('Nginx 301s www hosts', str_contains($nginx, 'return 301 https://$gs_apex_host$request_uri'));
$ok('Proxy avoids CMS .internal DNS', !str_contains($proxy, 'proxy_pass http://globalstatus-cms-stage.internal') && str_contains($proxy, 'https://globalstatus-cms-stage.fly.dev'));
$ok('Brand hosts are treated as public for robots.txt', str_contains($discovery, 'globalbiblehistory.app') && str_contains($discovery, 'sdr-mesh.app'));
$ok('Digest sitemap adds wiki and news URLs', str_contains($digest, 'gs_digest_gs_marketing_sitemap_alter') && str_contains($digest, '/wiki/'));
$ok('Astro staging stays noindex', str_contains($layout, "staging ? 'noindex, nofollow' : 'index, follow'"));
$ok('Astro theme preview link is preview-only', str_contains($layout, 'preview ? [{ title: \'All 9 themes\''));

$home = file_get_contents($repo . '/deploy/gsapp-landings/globalstatus.app/brand-home.html');
$ok('Persisted globalstatus landing links wiki and news', str_contains($home, 'href="/wiki"') && str_contains($home, 'href="/news"'));
$ok('Persisted landing keeps PyrateRadio', str_contains($home, 'PyrateRadio'));
$ok('Persisted landing Open button goes to /app/', str_contains($home, 'href="/app/"'));
$ok('Persisted landing does not replace the map shell', !str_contains($home, 'id="cesiumContainer"'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
