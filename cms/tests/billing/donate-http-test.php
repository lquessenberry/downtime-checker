<?php

/**
 * @file
 * Anonymous and signed-in donations over HTTP, with CSRF checks.
 *
 * Start the site, then:
 *   GS_DONATE_BASE=http://127.0.0.1:18087 php tests/billing/donate-http-test.php
 *
 * The signed-in case needs GS_DONATE_USER and GS_DONATE_PASS.
 */

declare(strict_types=1);

$base = rtrim((string) (getenv('GS_DONATE_BASE') ?: 'http://127.0.0.1:18087'), '/');
$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$request = static function (string $method, string $url, array $fields = [], string $cookieFile = '') use ($base): array {
  $headers = [];
  $body = '';
  $ch = curl_init($url);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => TRUE,
    CURLOPT_HEADER => TRUE,
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_FOLLOWLOCATION => FALSE,
  ]);
  if ($cookieFile !== '') {
    curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
    curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);
  }
  if ($fields) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($fields));
  }
  $raw = (string) curl_exec($ch);
  $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
  $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
  curl_close($ch);
  $headers = substr($raw, 0, $headerSize);
  $body = substr($raw, $headerSize);
  $location = '';
  if (preg_match('/^Location:\s*(.+)$/mi', $headers, $m)) {
    $location = trim($m[1]);
  }
  return [$code, $headers, $body, $location];
};

$fieldsFrom = static function (string $html): array {
  $out = [];
  foreach (['form_build_id', 'form_token', 'form_id'] as $name) {
    if (preg_match('/name="' . $name . '" value="([^"]+)"/', $html, $m)) {
      $out[$name] = html_entity_decode($m[1], ENT_QUOTES);
    }
  }
  return $out;
};

$cookie = tempnam(sys_get_temp_dir(), 'gs-donate-');
[$code, $headers, $html] = $request('GET', $base . '/donate', [], $cookie);
$ok('GET /donate is private and uncached', $code === 200 && str_contains(strtolower($headers), 'cache-control:') && str_contains(strtolower($headers), 'private') && str_contains(strtolower($headers), 'no-store'), (string) $code);
$ok('GET /donate sets a session cookie', (bool) preg_match('/^Set-Cookie:\s*S?SESS/mi', $headers));
$form = $fieldsFrom($html);
$ok('GET /donate includes the anonymous form token', isset($form['form_token'], $form['form_build_id'], $form['form_id']));

[$postCode, , $postBody, $location] = $request('POST', $base . '/donate', $form + [
  'email' => 'http-donor@example-x.org',
  'name' => 'HTTP Donor',
  'amount' => '12',
  'website' => '',
  'op' => 'Donate',
], $cookie);
$ok('a normal anonymous donation redirects to Stripe Checkout', in_array($postCode, [302, 303], TRUE) && str_contains($location, 'checkout.stripe.com'), $postCode . ' ' . $location . (str_contains($postBody, 'outdated') ? ' outdated' : ''));

[$badCode, , $badBody, $badLocation] = $request('POST', $base . '/donate', [
  'form_id' => 'gs_billing_donate',
  'email' => 'http-donor@example-x.org',
  'amount' => '12',
  'op' => 'Donate',
]);
$ok('a donation POST with no token and no cookie does not open Checkout', !str_contains($badLocation, 'checkout.stripe.com') && !str_contains($badBody, 'checkout.stripe.com') && $badCode !== 303, (string) $badCode);

[$crossCode, , $crossBody, $crossLocation] = $request('POST', $base . '/donate', $form + [
  'email' => 'http-donor@example-x.org',
  'amount' => '12',
  'op' => 'Donate',
]);
$ok('a cross-site donation POST without the session cookie does not open Checkout', !str_contains($crossLocation, 'checkout.stripe.com') && !str_contains($crossBody, 'checkout.stripe.com'), $crossCode . ' ' . $crossLocation);

$user = (string) (getenv('GS_DONATE_USER') ?: '');
$pass = (string) (getenv('GS_DONATE_PASS') ?: '');
if ($user !== '' && $pass !== '') {
  $loginCookie = tempnam(sys_get_temp_dir(), 'gs-login-');
  [, , $loginHtml] = $request('GET', $base . '/user/login', [], $loginCookie);
  $login = $fieldsFrom($loginHtml);
  $request('POST', $base . '/user/login', $login + [
    'name' => $user,
    'pass' => $pass,
    'op' => 'Log in',
  ], $loginCookie);
  [, $donateHeaders, $donateHtml] = $request('GET', $base . '/donate', [], $loginCookie);
  $signedForm = $fieldsFrom($donateHtml);
  $ok('signed-in GET /donate includes a form token', isset($signedForm['form_token']));
  [$signedCode, , $signedBody, $signedLocation] = $request('POST', $base . '/donate', $signedForm + [
    'email' => 'signed-donor@example-x.org',
    'amount' => '15',
    'website' => '',
    'op' => 'Donate',
  ], $loginCookie);
  $ok('a signed-in donation redirects to Stripe Checkout', in_array($signedCode, [302, 303], TRUE) && str_contains($signedLocation, 'checkout.stripe.com'), $signedCode . ' ' . $signedLocation . (str_contains($signedBody, 'outdated') ? ' outdated' : ''));
  @unlink($loginCookie);
}

@unlink($cookie);
echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
