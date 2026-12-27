<?php

/**
 * @file
 * HTTP check: submitting subscribe must not fail with Drupal's external redirect error.
 *
 * Run: php tests/billing/stripe-redirect-http-test.php
 * Optional: GS_TEST_BASE=http://127.0.0.1:8099
 */

declare(strict_types=1);

$base = rtrim((string) (getenv('GS_TEST_BASE') ?: 'http://127.0.0.1:8099'), '/');
$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$cookie = tempnam(sys_get_temp_dir(), 'gs-stripe-');
$get = curl_init($base . '/subscribe/supporter-monthly');
curl_setopt_array($get, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
  CURLOPT_COOKIEJAR => $cookie,
  CURLOPT_COOKIEFILE => $cookie,
  CURLOPT_HTTPHEADER => ['Host: localhost:8099'],
]);
$raw = (string) curl_exec($get);
$code = (int) curl_getinfo($get, CURLINFO_HTTP_CODE);
curl_close($get);
$ok('subscribe form loads', $code === 200, (string) $code);

preg_match('/name="form_build_id" value="([^"]+)"/', $raw, $build);
preg_match('/name="form_token" value="([^"]+)"/', $raw, $token);
preg_match('/name="form_id" value="([^"]+)"/', $raw, $formId);
$ok('subscribe form has a build id', isset($build[1]));

$post = curl_init($base . '/subscribe/supporter-monthly');
curl_setopt_array($post, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
  CURLOPT_COOKIEJAR => $cookie,
  CURLOPT_COOKIEFILE => $cookie,
  CURLOPT_POST => TRUE,
  CURLOPT_HTTPHEADER => ['Host: localhost:8099'],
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

$ok('subscribe submit is not the external-redirect 400', $postCode !== 400 && !str_contains($posted, 'TrustedRedirectResponse') && !str_contains($posted, 'Redirects to external URLs are not allowed'), (string) $postCode);
if (preg_match('/^Location:\s*(\S+)/mi', $posted, $loc)) {
  $location = trim($loc[1]);
  $stripe = str_starts_with($location, 'https://checkout.stripe.com/') || str_starts_with($location, 'https://billing.stripe.com/');
  $local = str_starts_with($location, '/') || str_contains($location, 'localhost');
  $ok('redirect target is local or an allowed Stripe host', $stripe || $local, $location);
}
else {
  $ok('test gateway can finish without an external redirect', $postCode >= 200 && $postCode < 400, (string) $postCode);
}

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
