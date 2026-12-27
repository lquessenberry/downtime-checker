<?php

/**
 * @file
 * HTTP check: a mocked Stripe checkout redirects to checkout.stripe.com.
 *
 * Run: php tests/billing/stripe-redirect-http-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$cms = dirname(__DIR__, 2);
$drush = $cms . '/vendor/bin/drush';
$previous = trim((string) shell_exec('cd ' . escapeshellarg($cms) . ' && ' . escapeshellarg($drush) . ' php:eval ' . escapeshellarg('echo (string) \\Drupal::config("gs_billing.settings")->get("gateway");')));
shell_exec('cd ' . escapeshellarg($cms) . ' && ' . escapeshellarg($drush) . ' php:eval ' . escapeshellarg('\\Drupal::configFactory()->getEditable("gs_billing.settings")->set("gateway", "stripe")->save();'));

$port = 18099;
$env = 'GS_STRIPE_MOCK=1 GS_STRIPE_STUB=0 DRUPAL_ENV=local';
foreach (['DRUPAL_HASH_SALT', 'DRUPAL_PRIVATE_PATH', 'GS_AUTH_KEY_DIR', 'DRUPAL_SQLITE_PATH'] as $key) {
  $value = getenv($key);
  if (is_string($value) && $value !== '') {
    $env .= ' ' . $key . '=' . escapeshellarg($value);
  }
}
$log = sys_get_temp_dir() . '/gs-stripe-mock.log';
$cmd = 'cd ' . escapeshellarg($cms . '/web') . ' && ' . $env . ' php -S 127.0.0.1:' . $port . ' .ht.router.php >' . escapeshellarg($log) . ' 2>&1 & echo $!';
$pid = (int) trim((string) shell_exec($cmd));
usleep(400000);

$base = 'http://127.0.0.1:' . $port;
$cookie = tempnam(sys_get_temp_dir(), 'gs-stripe-');
$get = curl_init($base . '/subscribe/supporter-monthly');
curl_setopt_array($get, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
  CURLOPT_COOKIEJAR => $cookie,
  CURLOPT_COOKIEFILE => $cookie,
  CURLOPT_HTTPHEADER => ['Host: localhost:' . $port],
]);
$raw = (string) curl_exec($get);
$code = (int) curl_getinfo($get, CURLINFO_HTTP_CODE);
curl_close($get);
$ok('subscribe form loads', $code === 200, (string) $code);

preg_match('/name="form_build_id" value="([^"]+)"/', $raw, $build);
preg_match('/name="form_token" value="([^"]+)"/', $raw, $token);
preg_match('/name="form_id" value="([^"]+)"/', $raw, $formId);

$post = curl_init($base . '/subscribe/supporter-monthly');
curl_setopt_array($post, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
  CURLOPT_COOKIEJAR => $cookie,
  CURLOPT_COOKIEFILE => $cookie,
  CURLOPT_POST => TRUE,
  CURLOPT_FOLLOWLOCATION => FALSE,
  CURLOPT_HTTPHEADER => ['Host: localhost:' . $port],
  CURLOPT_POSTFIELDS => http_build_query([
    'email' => 'stripe-redirect-' . bin2hex(random_bytes(3)) . '@example.test',
    'name' => 'Redirect Test',
    'form_build_id' => $build[1] ?? '',
    'form_token' => $token[1] ?? '',
    'form_id' => $formId[1] ?? '',
    'op' => 'Start free trial',
  ]),
]);
$posted = (string) curl_exec($post);
$postCode = (int) curl_getinfo($post, CURLINFO_HTTP_CODE);
curl_close($post);
@unlink($cookie);

$location = '';
if (preg_match('/^Location:\s*(\S+)/mi', $posted, $loc)) {
  $location = trim($loc[1]);
}
$ok('mocked checkout redirects to Stripe', in_array($postCode, [302, 303], TRUE) && str_starts_with($location, 'https://checkout.stripe.com/'), $postCode . ' ' . $location);
$ok('submit is not the external-redirect 400', $postCode !== 400 && !str_contains($posted, 'TrustedRedirectResponse'), (string) $postCode);

if ($pid > 0) {
  posix_kill($pid, SIGTERM);
}
$restore = $previous !== '' ? $previous : 'test';
shell_exec('cd ' . escapeshellarg($cms) . ' && ' . escapeshellarg($drush) . ' php:eval ' . escapeshellarg('\\Drupal::configFactory()->getEditable("gs_billing.settings")->set("gateway", ' . var_export($restore, TRUE) . ')->save();'));

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
