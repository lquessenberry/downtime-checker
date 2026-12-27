<?php

/**
 * @file
 * Donation checkout stays in Stripe test/payment mode.
 *
 * Run: php cms/tests/billing/donation-unit.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2) . '/web/modules/custom/gs_billing/src';
require $root . '/Gateway/GatewayInterface.php';
require $root . '/Gateway/StripeGateway.php';

use Drupal\gs_billing\Gateway\StripeGateway;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
  }
};

$calls = [];
$gw = new StripeGateway('sk_test_' . str_repeat('a', 24), 'whsec_' . str_repeat('b', 16), NULL, static function (string $method, string $path, array $fields) use (&$calls): array {
  $calls[] = [$method, $path, $fields];
  return ['id' => 'cs_test_donate', 'url' => 'https://checkout.stripe.test/donate'];
});
$session = $gw->createDonationSession([
  'amount_cents' => 500,
  'email' => 'donor@example.com',
  'success_url' => 'https://globalstatus.app/donate/thanks',
  'cancel_url' => 'https://globalstatus.app/donate',
  'reference' => 'donate-test',
]);
$ok('donation session returns a checkout URL', ($session['url'] ?? '') === 'https://checkout.stripe.test/donate');
$ok('donation checkout uses payment mode', ($calls[0][2]['mode'] ?? '') === 'payment');
$ok('donation checkout has no recurring price', empty($calls[0][2]['line_items'][0]['price_data']['recurring']));

$live = new StripeGateway('sk_live_' . str_repeat('c', 24), 'whsec_' . str_repeat('d', 16), NULL, static function (): array {
  throw new RuntimeException('live gateway must not be called');
});
$blocked = $live->createDonationSession([
  'amount_cents' => 500,
  'email' => 'donor@example.com',
  'success_url' => 'https://example.com/ok',
  'cancel_url' => 'https://example.com/no',
  'reference' => 'donate-live',
]);
$ok('live keys cannot open a donation checkout', ($blocked['error'] ?? '') === 'live_key_blocked');
$donateForm = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_billing/src/Form/DonateForm.php');
$ok('donation form rate-limits attempts before Checkout', str_contains($donateForm, "FLOOD = 'gs_billing.donate'") && str_contains($donateForm, 'flood->register'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
