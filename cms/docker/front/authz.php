<?php

/**
 * Caddy forward_auth for locked layers' data URLs (no Drupal bootstrap).
 *
 * Reads the original path from X-Forwarded-Uri, finds the packages that unlock it
 * (gs_auth Packages::packagesForPath), and checks the gs_at cookie: an RS256 token
 * from /gs-auth/session, verified locally with the public key. 204 lets the request
 * through to the app. Gating is decided by GatingSwitch::enforcedFor(): it is on
 * unless GS_GATING_ENFORCED is explicitly off AND this is the dev sandbox or a local
 * run. A missing or empty value keeps gating on.
 */

declare(strict_types=1);

require_once '/app/web/modules/custom/gs_auth/src/Packages.php';
require_once '/app/web/modules/custom/gs_auth/src/GatingSwitch.php';

use Drupal\gs_auth\Packages;

header('Cache-Control: no-store, private');

$env = static function (string $k): string {
  $v = getenv($k);
  if ($v === FALSE || $v === '') {
    $v = $_SERVER[$k] ?? $_ENV[$k] ?? '';
  }
  return (string) $v;
};
$deny = static function (int $code, array $body): void {
  http_response_code($code);
  header('Content-Type: application/json');
  header('Vary: Cookie');
  echo json_encode($body + ['pricing' => '/pricing', 'sign_in' => '/user/login?destination=/globe'], JSON_UNESCAPED_SLASHES);
  exit;
};

// Fails closed: only an explicit off value on the dev sandbox opens gating.
// A missing or empty value keeps gating on, here and in Drupal.
$gating = $env('GS_GATING_ENFORCED');
$enforced = \Drupal\gs_auth\GatingSwitch::enforcedFor($gating === '' ? NULL : $gating, $env('FLY_APP_NAME'), $env('DRUPAL_ENV'));
$uri = (string) ($_SERVER['HTTP_X_FORWARDED_URI'] ?? '');
$path = (string) (parse_url($uri, PHP_URL_PATH) ?: '');
$need = $path !== '' ? Packages::packagesForPath(rawurldecode($path)) : [];
if (!$enforced || !$need) {
  http_response_code(204);
  exit;
}
$catalog = Packages::all();
$labels = array_values(array_map(fn ($k) => $catalog[$k]['label'], $need));

$claims = NULL;
$jwt = (string) ($_COOKIE['gs_at'] ?? '');
$dir = rtrim($env('GS_AUTH_KEY_DIR') ?: '/data/keys', '/');
$parts = explode('.', $jwt);
if (count($parts) === 3 && is_readable($dir . '/public.key')) {
  $b64 = static fn (string $s) => base64_decode(strtr($s, '-_', '+/'), TRUE);
  $sig = $b64($parts[2]);
  $pub = openssl_pkey_get_public((string) file_get_contents($dir . '/public.key'));
  if ($sig !== FALSE && $pub && openssl_verify($parts[0] . '.' . $parts[1], $sig, $pub, OPENSSL_ALGO_SHA256) === 1) {
    $c = json_decode((string) $b64($parts[1]), TRUE);
    if (is_array($c) && ($c['aud'] ?? '') === 'globe' && (int) ($c['exp'] ?? 0) >= time()) {
      $claims = $c;
    }
  }
}
if (!$claims) {
  $free = (bool) array_filter($need, fn ($k) => !empty($catalog[$k]['free_with_signin']));
  $deny(401, [
    'error' => 'sign_in_required',
    'message' => $free
      ? 'This layer is free with an account. Sign in or sign up to turn it on.'
      : 'This layer comes with ' . implode(' or ', $labels) . '. Sign in, or see the packages at /pricing. The globe and its core live layers stay free.',
    'packages' => $need,
  ]);
}
if (array_intersect($need, (array) ($claims['pk'] ?? []))) {
  http_response_code(204);
  exit;
}
$deny(403, [
  'error' => 'package_required',
  'message' => 'This layer comes with ' . implode(' or ', $labels) . '. See the packages at /pricing to unlock it.',
  'packages' => $need,
]);
