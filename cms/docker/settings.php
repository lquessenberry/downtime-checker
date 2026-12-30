<?php

/**
 * @file
 * Drupal settings for the Global Status CMS container (Fly or local docker).
 *
 * Everything sensitive comes from environment variables, which on Fly are
 * Fly secrets. This file holds variable NAMES only, never values.
 *
 * Secrets (flyctl secrets set ...):
 *   DRUPAL_HASH_SALT        required, 64+ random chars
 *   DATABASE_URL            only when DB_DRIVER=pgsql, postgres://user:pass@host:5432/db
 * Plain env (fly.toml [env]):
 *   DB_DRIVER               sqlite (default) | pgsql
 *   DRUPAL_SQLITE_PATH      /data/db/gs.sqlite
 *   DRUPAL_PRIVATE_PATH     /data/private
 *   DRUPAL_TRUSTED_HOSTS    comma-separated host regexes, e.g. ^globalstatus-cms-stage\.fly\.dev$
 *   DRUPAL_ENV              stage | prod | local
 */

declare(strict_types=1);

$env = static fn (string $name, string $default = ''): string => (string) (getenv($name) !== FALSE ? getenv($name) : $default);

// Database.
if ($env('DB_DRIVER', 'sqlite') === 'pgsql') {
  $url = parse_url($env('DATABASE_URL'));
  $databases['default']['default'] = [
    'driver' => 'pgsql',
    'namespace' => 'Drupal\\pgsql\\Driver\\Database\\pgsql',
    'autoload' => 'core/modules/pgsql/src/Driver/Database/pgsql/',
    'host' => $url['host'] ?? '',
    'port' => (int) ($url['port'] ?? 5432),
    'database' => ltrim($url['path'] ?? '', '/'),
    'username' => urldecode($url['user'] ?? ''),
    'password' => urldecode($url['pass'] ?? ''),
    'prefix' => '',
  ];
}
else {
  $databases['default']['default'] = [
    'driver' => 'sqlite',
    'namespace' => 'Drupal\\sqlite\\Driver\\Database\\sqlite',
    'autoload' => 'core/modules/sqlite/src/Driver/Database/sqlite/',
    'database' => $env('DRUPAL_SQLITE_PATH', '/data/db/gs.sqlite'),
    'prefix' => '',
  ];
}

// Hash salt. Refuse to run with a missing or weak salt outside local.
$settings['hash_salt'] = $env('DRUPAL_HASH_SALT');
if (strlen($settings['hash_salt']) < 32 && $env('DRUPAL_ENV', 'local') !== 'local' && PHP_SAPI !== 'cli') {
  http_response_code(503);
  exit('DRUPAL_HASH_SALT is not set.');
}

// Hosts. Fly's proxy is the only thing that can reach the machine, so its
// forwarded headers are trusted for the client IP and https scheme.
$settings['trusted_host_patterns'] = array_values(array_filter(array_map('trim', explode(',', $env('DRUPAL_TRUSTED_HOSTS', '^localhost$')))));
$settings['reverse_proxy'] = TRUE;
$settings['reverse_proxy_addresses'] = isset($_SERVER['REMOTE_ADDR']) ? [$_SERVER['REMOTE_ADDR']] : [];

// Files. Public files live on the volume via the web/sites/default/files symlink.
$settings['file_public_path'] = 'sites/default/files';
$settings['file_private_path'] = $env('DRUPAL_PRIVATE_PATH', '/data/private');
$settings['file_temp_path'] = '/data/tmp';
$settings['config_sync_directory'] = '../config/sync';

// Code is immutable in the image: no module installs or updates from the UI.
$settings['allow_authorize_operations'] = FALSE;
$settings['update_free_access'] = FALSE;
$settings['skip_permissions_hardening'] = TRUE;
$settings['file_scan_ignore_directories'] = ['node_modules', 'bower_components'];
$settings['entity_update_batch_size'] = 50;
$settings['entity_update_backup'] = TRUE;
$settings['state_cache'] = TRUE;

// The public API stays read-only no matter what anyone toggles in the UI.
$config['jsonapi.settings']['read_only'] = TRUE;

// Hot path rule: globalstatus.app never calls this CMS per visitor. The app and
// the poller read a static export (see docs/DATA-MODEL.md section 5), so
// anonymous responses here can be cached hard and Drupal can sleep (auto-stop).
$config['system.performance']['cache']['page']['max_age'] = 300;
$config['system.performance']['css']['preprocess'] = TRUE;
$config['system.performance']['js']['preprocess'] = TRUE;
$config['system.logging']['error_level'] = $env('DRUPAL_ENV', 'local') === 'local' ? 'verbose' : 'hide';

// Optional per-environment overrides baked into the image (none committed).
if (file_exists($app_root . '/' . $site_path . '/settings.local.php')) {
  include $app_root . '/' . $site_path . '/settings.local.php';
}
