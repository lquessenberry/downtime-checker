<?php

/**
 * @file
 * Multisite-aware login check for the Caddy front door.
 *
 * Caddy calls this with forward_auth on a loopback-only listener before it
 * serves anything gated, including static files and cached pages. 204 when
 * the request carries a valid session of an active account in that brand's
 * own database; otherwise a redirect to Drupal's login. Read-only.
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/hosts.php';

header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');

if (!gs_env_login_gate() || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
  http_response_code(403);
  exit;
}

$deny = static function (): never {
  $uri = (string) ($_SERVER['HTTP_X_FORWARDED_URI'] ?? '/');
  $method = strtoupper((string) ($_SERVER['HTTP_X_FORWARDED_METHOD'] ?? 'GET'));
  $login = '/user/login';
  if (in_array($method, ['GET', 'HEAD'], TRUE) && str_starts_with($uri, '/') && !str_starts_with($uri, '//') && !str_starts_with($uri, '/\\') && $uri !== '/' && !str_starts_with($uri, '/user/login')) {
    $login .= '?destination=' . rawurlencode($uri);
  }
  header('Location: ' . $login, TRUE, 302);
  exit;
};

$host = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
$domain = gs_env_domain_from_host($host);
if ($domain === NULL) {
  // On dev the gate also covers the fly.dev and bare hosts; choose the
  // database Drupal would choose for that host.
  if (gs_env_tier() !== 'dev' || $host === '') {
    $deny();
  }
  $domain = gs_env_any_domain($host);
}
$appRoot = dirname(__DIR__, 3) . '/web';

// Same cookie name Drupal picks (SessionConfiguration::getUnprefixedName()).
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
  $db = gs_env_db($domain, $appRoot);
  if (gs_env('DB_DRIVER', 'sqlite') === 'sqlite' || $domain !== 'globalstatus.app' && str_contains($db, '/db/sites/')) {
    if ($db === '' || !is_file($db)) {
      $deny();
    }
    $pdo = new PDO('sqlite:' . $db, NULL, NULL, [PDO::ATTR_TIMEOUT => 3, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
  }
  else {
    if ($db === '') {
      $deny();
    }
    $url = parse_url(gs_env('DATABASE_URL')) ?: [];
    $pdo = new PDO(sprintf('pgsql:host=%s;port=%d;dbname=%s', $url['host'] ?? '', $url['port'] ?? 5432, ltrim($url['path'] ?? '', '/')), urldecode($url['user'] ?? ''), urldecode($url['pass'] ?? ''), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 3]);
  }
  // Drupal stores Crypt::hashBase64($sid).
  $hashed = rtrim(strtr(base64_encode(hash('sha256', $sid, TRUE)), '+/', '-_'), '=');
  $stmt = $pdo->prepare('SELECT s.uid, s.timestamp, u.status FROM sessions s INNER JOIN users_field_data u ON u.uid = s.uid WHERE s.sid = ?');
  $stmt->execute([$hashed]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$row || (int) $row['uid'] <= 0 || (int) $row['status'] !== 1 || (int) $row['timestamp'] < time() - 200000) {
    $deny();
  }
}
catch (Throwable $e) {
  $deny();
}

http_response_code(204);
