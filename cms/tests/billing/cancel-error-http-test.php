<?php

/**
 * @file
 * Anonymous cancel failure must show its error after the redirect.
 *
 *   GS_CANCEL_BASE=http://127.0.0.1:18087 GS_CANCEL_PATH=/billing/cancel/NID/TOKEN php tests/billing/cancel-error-http-test.php
 */

declare(strict_types=1);

$base = rtrim((string) (getenv('GS_CANCEL_BASE') ?: ''), '/');
$path = (string) (getenv('GS_CANCEL_PATH') ?: '');
if ($base === '' || $path === '') {
  fwrite(STDERR, "Set GS_CANCEL_BASE and GS_CANCEL_PATH.\n");
  exit(1);
}

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$get = curl_init($base . $path);
curl_setopt_array($get, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
]);
$raw = (string) curl_exec($get);
$code = (int) curl_getinfo($get, CURLINFO_HTTP_CODE);
$size = (int) curl_getinfo($get, CURLINFO_HEADER_SIZE);
curl_close($get);
$headers = substr($raw, 0, $size);
$html = substr($raw, $size);
$cookie = '';
if (preg_match('/^Set-Cookie:\s*([^;]+)/mi', $headers, $m)) {
  $cookie = trim($m[1]);
}
$ok('anonymous cancel GET sets a session cookie', $code === 200 && $cookie !== '', (string) $code);

$fields = ['op' => 'Cancel my subscription'];
foreach (['form_build_id', 'form_id'] as $name) {
  if (preg_match('/name="' . $name . '" value="([^"]+)"/', $html, $m)) {
    $fields[$name] = html_entity_decode($m[1], ENT_QUOTES);
  }
}
$post = curl_init($base . $path);
curl_setopt_array($post, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HEADER => TRUE,
  CURLOPT_POST => TRUE,
  CURLOPT_POSTFIELDS => http_build_query($fields),
  CURLOPT_HTTPHEADER => ['Cookie: ' . $cookie],
  CURLOPT_FOLLOWLOCATION => FALSE,
]);
$postRaw = (string) curl_exec($post);
$postCode = (int) curl_getinfo($post, CURLINFO_HTTP_CODE);
curl_close($post);
$location = '';
if (preg_match('/^Location:\s*(.+)$/mi', $postRaw, $m)) {
  $location = trim($m[1]);
}
$ok('failed Stripe cancel redirects back to the cancel page', in_array($postCode, [302, 303], TRUE) && str_contains($location, '/billing/cancel/'), $postCode . ' ' . $location);

$follow = curl_init($location !== '' ? $location : $base . $path);
curl_setopt_array($follow, [
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_HTTPHEADER => ['Cookie: ' . $cookie],
]);
$page = (string) curl_exec($follow);
curl_close($follow);
$ok('the Stripe cancel error is shown after the anonymous redirect', str_contains($page, 'could not be canceled with Stripe'));

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
