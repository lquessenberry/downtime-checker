<?php

/**
 * @file
 * Readiness: boot Drupal and prove the container can instantiate CMS services.
 *
 * /healthz.php only checks PHP and SQLite, so a bad service class can stay
 * "healthy" while every Drupal route returns 500. Fly should check this file.
 *
 * Returns 200 before the first site:install so a fresh volume can boot.
 * Returns 503 when Drupal is installed but the kernel or a required service fails.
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

try {
  if ((getenv('DB_DRIVER') ?: 'sqlite') === 'sqlite') {
    $path = getenv('DRUPAL_SQLITE_PATH') ?: '/data/db/gs.sqlite';
    if (!is_file($path) || filesize($path) === 0) {
      $status['db'] = 'not-installed';
      $status['drupal'] = 'not-installed';
      $status['container'] = 'skipped';
      http_response_code(200);
      echo json_encode($status);
      return;
    }
    (new PDO('sqlite:' . $path, NULL, NULL, [PDO::ATTR_TIMEOUT => 2]))->query('SELECT 1');
    $status['db'] = 'ok';
  }
  else {
    $url = parse_url((string) getenv('DATABASE_URL'));
    if (empty($url['host'])) {
      $status['db'] = 'not-configured';
      $status['drupal'] = 'not-installed';
      $status['container'] = 'skipped';
      http_response_code(200);
      echo json_encode($status);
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
    if ($container->has($service)) {
      $container->get($service);
    }
  }
  $status['container'] = 'ok';
}
catch (Throwable $e) {
  $status['drupal'] = $status['drupal'] === 'ok' ? 'ok' : 'error';
  $status['container'] = 'error';
  $status['error'] = $e->getMessage();
  $code = 503;
}

http_response_code($code);
echo json_encode($status);
if (PHP_SAPI === 'cli') {
  exit($code === 200 ? 0 : 1);
}
