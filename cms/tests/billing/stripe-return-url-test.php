<?php

/**
 * @file
 * Stripe return URLs keep the originating host and local port.
 *
 * Run: vendor/bin/drush php:script tests/billing/stripe-return-url-test.php
 */

declare(strict_types=1);

use Drupal\gs_billing\StripeRedirect;
use Symfony\Component\HttpFoundation\Request;

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$local = Request::create('http://localhost:18087/subscribe/supporter-monthly', 'GET', [], [], [], [
  'HTTP_HOST' => 'localhost:18087',
  'SERVER_PORT' => '18087',
  'HTTP_X_FORWARDED_HOST' => 'evil.example',
  'HTTP_X_FORWARDED_PORT' => '443',
]);
$localUrl = StripeRedirect::absolute('/billing/stripe/success', $local);
$ok('local return URL keeps port 18087', $localUrl === 'http://localhost:18087/billing/stripe/success', $localUrl);
$ok('forwarded host is ignored', !str_contains($localUrl, 'evil.example'));

foreach (['sdr-mesh.app', 'globalsims.app', 'quietearth.app', 'noglobe.app'] as $brand) {
  $req = Request::create('https://' . $brand . '/subscribe/supporter-monthly', 'GET', [], [], [], [
    'HTTP_HOST' => $brand,
    'HTTPS' => 'on',
    'HTTP_X_FORWARDED_HOST' => 'evil.example',
  ]);
  $url = StripeRedirect::absolute('/billing/stripe/success', $req);
  $ok($brand . ' returns to its own https host', $url === 'https://' . $brand . '/billing/stripe/success', $url);
}

$stage = Request::create('https://globalstatus-cms-stage.fly.dev/subscribe/supporter-monthly', 'GET', [], [], [], [
  'HTTP_HOST' => 'globalstatus-cms-stage.fly.dev',
  'HTTPS' => 'on',
]);
$stageUrl = StripeRedirect::absolute('/billing/stripe/success', $stage);
$ok('CMS staging returns to its own https host', $stageUrl === 'https://globalstatus-cms-stage.fly.dev/billing/stripe/success', $stageUrl);

$bad = Request::create('http://evil.example/subscribe/supporter-monthly', 'GET', [], [], [], [
  'HTTP_HOST' => 'evil.example',
]);
$fallback = StripeRedirect::absolute('/billing/stripe/success', $bad);
$ok('unknown host does not become the return host', !str_contains($fallback, 'evil.example'), $fallback);

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
