<?php

/**
 * @file
 * Dev sandbox only: answers Caddy's forward_auth for files Drupal does not
 * serve itself (static module/theme files, the /api/v1 export, the 3D view and
 * the read-only bridge to the live apps).
 *
 * 204 when the request carries a valid Drupal session of an active account,
 * otherwise a redirect to Drupal's login page. Reads the sessions table only;
 * it never writes and never creates it.
 */

declare(strict_types=1);

header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');

if ((getenv('DRUPAL_ENV') ?: '') !== 'dev' || !in_array(getenv('FLY_APP_NAME') ?: '', ['', 'globalstatus-cms-dev'], TRUE)) {
  http_response_code(404);
  exit;
}

$deny = static function (): never {
  $uri = (string) ($_SERVER['HTTP_X_FORWARDED_URI'] ?? '/');
  $method = strtoupper((string) ($_SERVER['HTTP_X_FORWARDED_METHOD'] ?? 'GET'));
  $login = '/user/login';
  if (in_array($method, ['GET', 'HEAD'], TRUE) && str_starts_with($uri, '/') && !str_starts_with($uri, '//') && $uri !== '/' && !str_starts_with($uri, '/user/login')) {
    $login .= '?destination=' . rawurlencode($uri);
  }
  header('Location: ' . $login, TRUE, 302);
  exit;
};

// Same cookie name Drupal picks (SessionConfiguration::getUnprefixedName()).
$host = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
$suffix = substr(hash('sha256', $host), 0, 32);
$sid = '';
foreach (['SSESS' . $suffix, 'SESS' . $suffix] as $name) {
  if (!empty($_COOKIE[$name]) && is_string($_COOKIE[$name])) {
    $sid = $_COOKIE[$name];
    break;
  }
}
if ($sid === '' || !preg_match('/^[A-Za-z0-9,_-]{20,256}$/', $sid)) {
  $deny();
}

try {
  if ((getenv('DB_DRIVER') ?: 'sqlite') === 'sqlite') {
    $path = getenv('DRUPAL_SQLITE_PATH') ?: '/data/db/gs.sqlite';
    if (!is_file($path)) {
      $deny();
    }
    $pdo = new PDO('sqlite:' . $path, NULL, NULL, [PDO::ATTR_TIMEOUT => 3, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
  }
  else {
    $url = parse_url((string) getenv('DATABASE_URL'));
    $pdo = new PDO(sprintf('pgsql:host=%s;port=%d;dbname=%s', $url['host'] ?? '', $url['port'] ?? 5432, ltrim($url['path'] ?? '', '/')), urldecode($url['user'] ?? ''), urldecode($url['pass'] ?? ''), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 3]);
  }
  // Drupal stores Crypt::hashBase64($sid).
  $hashed = rtrim(strtr(base64_encode(hash('sha256', $sid, TRUE)), '+/', '-_'), '=');
  $stmt = $pdo->prepare('SELECT s.uid, s.timestamp, u.status FROM sessions s INNER JOIN users_field_data u ON u.uid = s.uid WHERE s.sid = ?');
  $stmt->execute([$hashed]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$row || (int) $row['uid'] <= 0 || (int) $row['status'] !== 1) {
    $deny();
  }
  if ((int) $row['timestamp'] < time() - 200000) {
    $deny();
  }
}
catch (Throwable $e) {
  $deny();
}

http_response_code(204);
