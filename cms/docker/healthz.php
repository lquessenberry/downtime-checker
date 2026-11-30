<?php

/**
 * @file
 * Health check for Fly: PHP is up, and the database answers if one exists.
 *
 * Returns 200 before the first site:install (so the first deploy can pass),
 * 503 only when a configured database cannot be reached.
 */

declare(strict_types=1);

header('Content-Type: application/json');
header('Cache-Control: no-store');
$status = ['php' => PHP_VERSION, 'db' => 'unknown'];
$code = 200;
try {
  if ((getenv('DB_DRIVER') ?: 'sqlite') === 'sqlite') {
    $path = getenv('DRUPAL_SQLITE_PATH') ?: '/data/db/gs.sqlite';
    if (!is_file($path) || filesize($path) === 0) {
      $status['db'] = 'not-installed';
    }
    else {
      (new PDO('sqlite:' . $path, NULL, NULL, [PDO::ATTR_TIMEOUT => 2]))->query('SELECT 1');
      $status['db'] = 'ok';
    }
  }
  else {
    $url = parse_url((string) getenv('DATABASE_URL'));
    if (empty($url['host'])) {
      $status['db'] = 'not-configured';
    }
    else {
      $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s', $url['host'], $url['port'] ?? 5432, ltrim($url['path'] ?? '/postgres', '/'));
      (new PDO($dsn, urldecode($url['user'] ?? ''), urldecode($url['pass'] ?? ''), [PDO::ATTR_TIMEOUT => 3]))->query('SELECT 1');
      $status['db'] = 'ok';
    }
  }
}
catch (Throwable $e) {
  $status['db'] = 'error';
  $code = 503;
}
http_response_code($code);
echo json_encode($status);
