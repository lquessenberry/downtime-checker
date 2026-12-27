<?php

/**
 * @file
 * Full Drupal readiness probe for pre-deploy checks.
 *
 * Fly's repeating health check should stay on /healthz.php. Booting the Drupal
 * kernel every 30s is too heavy for the 512 MB staging machine. Run this file
 * before an approved deploy:
 *   php web/readyz.php
 *
 * Fails when the expected database is missing. Exception details are logged,
 * not returned to HTTP clients.
 */

declare(strict_types=1);

header('Content-Type: application/json');
header('Cache-Control: no-store');

$status = [
  'php' => PHP_VERSION,
  'db' => 'unknown',
  'drupal' => 'unknown',
  'container' => 'unknown',
];
$code = 200;

$fail = static function (string $public, ?Throwable $e = NULL) use (&$status, &$code): void {
  $status['drupal'] = $status['drupal'] === 'ok' ? 'ok' : 'error';
  $status['container'] = 'error';
  $status['error'] = $public;
  $code = 503;
  if ($e) {
    error_log('gs-cms readyz: ' . $e->getMessage());
  }
};

try {
  if ((getenv('DB_DRIVER') ?: 'sqlite') === 'sqlite') {
    $path = getenv('DRUPAL_SQLITE_PATH') ?: '/data/db/gs.sqlite';
    if (!is_file($path) || filesize($path) === 0) {
      $status['db'] = 'missing';
      $fail('database missing');
      http_response_code($code);
      echo json_encode($status);
      if (PHP_SAPI === 'cli') {
        exit(1);
      }
      return;
    }
    (new PDO('sqlite:' . $path, NULL, NULL, [PDO::ATTR_TIMEOUT => 2]))->query('SELECT 1');
    $status['db'] = 'ok';
  }
  else {
    $url = parse_url((string) getenv('DATABASE_URL'));
    if (empty($url['host'])) {
      $status['db'] = 'missing';
      $fail('database missing');
      http_response_code($code);
      echo json_encode($status);
      if (PHP_SAPI === 'cli') {
        exit(1);
      }
      return;
    }
    $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s', $url['host'], $url['port'] ?? 5432, ltrim($url['path'] ?? '/postgres', '/'));
    (new PDO($dsn, urldecode($url['user'] ?? ''), urldecode($url['pass'] ?? ''), [PDO::ATTR_TIMEOUT => 3]))->query('SELECT 1');
    $status['db'] = 'ok';
  }

  $autoload = dirname(__DIR__) . '/vendor/autoload.php';
  if (!is_file($autoload)) {
    $autoload = '/app/vendor/autoload.php';
  }
  $classLoader = require $autoload;

  if (!class_exists(\Drupal\Core\PageCache\ResponsePolicy\KillSwitch::class)) {
    throw new RuntimeException('Drupal ResponsePolicy\\KillSwitch is missing');
  }

  $request = \Symfony\Component\HttpFoundation\Request::create('/readyz.php', 'GET');
  $kernel = \Drupal\Core\DrupalKernel::createFromRequest($request, $classLoader, 'prod');
  $kernel->boot();
  $container = $kernel->getContainer();
  $status['drupal'] = 'ok';

  foreach ([
    'gs_auth.private_cache_subscriber',
    'gs_auth.soft_gate',
  ] as $service) {
    if (!$container->has($service)) {
      throw new RuntimeException('Required service missing: ' . $service);
    }
    $container->get($service);
  }
  $status['container'] = 'ok';
}
catch (Throwable $e) {
  $fail('not ready', $e);
}

http_response_code($code);
echo json_encode($status);
if (PHP_SAPI === 'cli') {
  exit($code === 200 ? 0 : 1);
}
