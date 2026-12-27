<?php

/**
 * @file
 * Assert CMS Caddy and live Nginx configs keep private responses uncached
 * and forward Host plus session cookies.
 *
 * Run: php cms/tests/cache-headers/proxy-config-test.php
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

$caddy = file_get_contents($repo . '/cms/docker/Caddyfile');
$nginx = file_get_contents($repo . '/nginx.gsa.conf');
$proxy = file_get_contents($repo . '/scripts/gs-cms-proxy.conf');
$private = file_get_contents($repo . '/scripts/gs-cms-proxy-private.conf');

$ok('Caddy marks login/start/go/search private', str_contains($caddy, '@gsPrivateCms') && str_contains($caddy, 'Cache-Control "private, no-store"'));
$privateBlock = '';
if (preg_match('/@gsPrivateCms \{([^}]+)\}/', $caddy, $m)) {
  $privateBlock = $m[1];
}
$ok('Caddy private headers apply on every domain', $privateBlock !== '' && !str_contains($privateBlock, 'host '));
$ok('Caddy private matcher includes /user/login', str_contains($caddy, '/user/login'));
$ok('Caddy private matcher includes /start', str_contains($caddy, '/start'));
$ok('Caddy private matcher includes billing and donation paths', str_contains($caddy, '/subscribe/*') && str_contains($caddy, '/donate') && str_contains($caddy, '/billing/*') && str_contains($caddy, '/account'));
$ok('Caddy private matcher includes /go/wiki', str_contains($caddy, '/go/wiki/*'));
$ok('Caddy still routes /api/gs-search to Drupal', str_contains($caddy, '/api/gs-search'));
$ok('Caddy does not enable a cache handler', !preg_match('/\bcache\b/', $caddy) || !str_contains($caddy, 'cache {') && !str_contains($caddy, 'souin'));

$ok('Nginx proxies /user/login privately', str_contains($nginx, 'location = /user/login') && str_contains($nginx, 'gs-cms-proxy-private.conf'));
$ok('Nginx proxies /start privately', str_contains($nginx, 'location = /start'));
$ok('Nginx proxies /go/map privately', str_contains($nginx, 'location = /go/map'));
$ok('Nginx proxies /go/wiki privately', str_contains($nginx, 'location /go/wiki/'));
$ok('Nginx proxies /api/gs-search to CMS before globe /api/', strpos($nginx, 'location = /api/gs-search') < strpos($nginx, 'location /api/'));
$ok('Nginx preserves /index.html', str_contains($nginx, 'index\\.html'));
$ok('Nginx proxies /news to the CMS', str_contains($nginx, 'wiki|news|'));
$ok('Nginx proxies /robots.txt and /sitemap.xml', str_contains($nginx, 'location = /robots.txt') && str_contains($nginx, 'location = /sitemap.xml'));
$ok('CMS proxy does not use auto-stop .internal DNS', !str_contains($proxy, '.internal:8080'));

$ok('CMS proxy forwards original Host', str_contains($proxy, 'proxy_set_header Host $host;'));
$ok('CMS proxy forwards session cookies', str_contains($proxy, 'proxy_set_header Cookie $http_cookie;'));
$ok('CMS proxy does not cache', str_contains($proxy, 'proxy_cache off;') && str_contains($proxy, 'proxy_no_cache 1;'));
$ok('CMS proxy targets staging CMS', str_contains($proxy, 'globalstatus-cms-stage.fly.dev'));

$ok('private Nginx header is private, no-store', str_contains($private, 'Cache-Control "private, no-store" always'));
$ok('private Nginx header applies on errors and redirects', str_contains($private, 'always'));
$ok('private Nginx hides upstream Cache-Control', str_contains($private, 'proxy_hide_header Cache-Control;'));

$start = file_get_contents($repo . '/cms/docker/start.sh');
$ok('CMS boot rebuilds brand routers for /go/wiki', str_contains($start, 'noglobe.app') && str_contains($start, 'drush --uri="https://${domain}" cr'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
