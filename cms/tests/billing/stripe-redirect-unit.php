<?php

/**
 * @file
 * Stripe redirects are limited to the two Stripe HTTPS hosts.
 *
 * Run: php tests/billing/stripe-redirect-unit.php
 */

declare(strict_types=1);

require dirname(__DIR__, 2) . '/web/modules/custom/gs_billing/src/StripeRedirect.php';

use Drupal\gs_billing\StripeRedirect;

$fail = 0;
$ok = static function (string $label, bool $pass) use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . "\n";
  if (!$pass) {
    $fail++;
  }
};

$ok('checkout.stripe.com https is allowed', StripeRedirect::allowed('https://checkout.stripe.com/c/pay/cs_test_123'));
$ok('billing.stripe.com https is allowed', StripeRedirect::allowed('https://billing.stripe.com/p/session/test'));
$ok('http Stripe URL is rejected', !StripeRedirect::allowed('http://checkout.stripe.com/c/pay/cs_test_123'));
$ok('lookalike host is rejected', !StripeRedirect::allowed('https://checkout.stripe.com.evil.example/c/pay'));
$ok('arbitrary https host is rejected', !StripeRedirect::allowed('https://evil.example/phish'));
$ok('credentials in the URL are rejected', !StripeRedirect::allowed('https://user:pass@checkout.stripe.com/c/pay'));

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
