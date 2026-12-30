<?php

/**
 * @file
 * Payment-failed replay, Stripe period end, and anonymous cancel errors.
 *
 * Run: vendor/bin/drush php:script tests/billing/replay-period-cancel-test.php
 */

declare(strict_types=1);

use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Gateway\StripeGateway;

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$billing = \Drupal::service('gs_billing.billing');
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$reload = static fn ($n) => $nodes->load($n->id());
$planId = static function (string $slug) use ($nodes): ?object {
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('field_machine_name', $slug)->range(0, 1)->execute();
  return $ids ? $nodes->load((int) reset($ids)) : NULL;
};

$monthly = $planId('supporter-monthly');
$yearly = $planId('supporter-yearly');
$ok('supporter monthly and yearly plans exist', (bool) $monthly && (bool) $yearly);

$calls = [];
$transport = static function (string $method, string $path, array $fields) use (&$calls): array {
  $calls[] = [$method, $path, $fields];
  return ['_error' => 'unexpected ' . $path];
};
$billing->setStripeGateway(new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456', NULL, $transport));

$now = \Drupal::time()->getRequestTime();
$sub = $billing->subscribe($monthly, 'replay-3ds@example-x.org');
$nid = (int) $sub['subscription']->id();
$failed = [
  'type' => 'invoice.payment_failed',
  'data' => ['object' => [
    'id' => 'in_3ds_replay',
    'payment_intent' => 'pi_3ds_replay',
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $nid]]],
  ]],
];
$paid = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_3ds_replay',
    'payment_intent' => 'pi_3ds_replay',
    'amount_paid' => 700,
    'period_start' => $now,
    'period_end' => $now + 30 * 86400,
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $nid]]],
  ]],
];
$ok('a 3-D Secure failure marks the subscription past due', $billing->handleStripeEvent($failed, $now) === 'past_due' && $reload($sub['subscription'])->get('field_sub_status')->value === 'past_due');
$ok('the later paid invoice activates the subscription', $billing->handleStripeEvent($paid, $now) === 'paid' && $reload($sub['subscription'])->get('field_sub_status')->value === 'active');
$ok('replaying the paid invoice keeps the subscription active', $billing->handleStripeEvent($paid, $now) === 'duplicate' && $reload($sub['subscription'])->get('field_sub_status')->value === 'active');
$ok('replaying the earlier payment failure does not downgrade the paid subscription', $billing->handleStripeEvent($failed, $now) === 'already_paid' && $reload($sub['subscription'])->get('field_sub_status')->value === 'active');
$ok('a stale past_due subscription update does not downgrade a paid invoice', $billing->handleStripeEvent([
  'type' => 'customer.subscription.updated',
  'data' => ['object' => [
    'id' => 'sub_3ds_replay',
    'status' => 'past_due',
    'latest_invoice' => 'in_3ds_replay',
    'metadata' => ['subscription_nid' => (string) $nid],
  ]],
], $now) === 'already_paid' && $reload($sub['subscription'])->get('field_sub_status')->value === 'active');

$later = [
  'type' => 'invoice.payment_failed',
  'data' => ['object' => [
    'id' => 'in_3ds_later_fail',
    'payment_intent' => 'pi_3ds_later_fail',
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $nid]]],
  ]],
];
$ok('a genuine new payment failure marks the subscription past due', $billing->handleStripeEvent($later, $now) === 'past_due' && $reload($sub['subscription'])->get('field_sub_status')->value === 'past_due');

$switch = $billing->subscribe($monthly, 'period-switch@example-x.org');
$switch['subscription']->set('field_sub_status', 'trial')->set('field_period_end', Billing::iso($now + 14 * 86400))->save();
$stripeEnd = strtotime('2027-12-27T00:00:00Z');
$ok('a plan switch stores Stripe current_period_end', $billing->handleStripeEvent([
  'type' => 'customer.subscription.updated',
  'data' => ['object' => [
    'id' => 'sub_period_switch',
    'status' => 'active',
    'current_period_end' => $stripeEnd,
    'metadata' => ['subscription_nid' => (string) $switch['subscription']->id(), 'plan' => 'supporter-yearly'],
    'items' => ['data' => [['price' => ['metadata' => ['gs_plan' => 'supporter-yearly']]]]],
  ]],
], $now) === 'plan_changed'
  && $reload($switch['subscription'])->get('field_plan')->entity?->get('field_machine_name')->value === 'supporter-yearly'
  && substr((string) $reload($switch['subscription'])->get('field_period_end')->value, 0, 10) === '2027-12-27');

$paidSwitch = $billing->handleStripeEvent([
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_period_switch',
    'amount_paid' => 6000,
    'period_start' => strtotime('2026-12-27T00:00:00Z'),
    'period_end' => $stripeEnd,
    'lines' => ['data' => [['period' => ['start' => strtotime('2026-12-27T00:00:00Z'), 'end' => $stripeEnd]]]],
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $switch['subscription']->id()]]],
  ]],
], $now);
$ok('the yearly invoice keeps Stripe period end instead of the leftover trial days', $paidSwitch === 'paid' && substr((string) $reload($switch['subscription'])->get('field_period_end')->value, 0, 10) === '2027-12-27', $paidSwitch . ' ' . $reload($switch['subscription'])->get('field_period_end')->value);

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
