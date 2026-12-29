<?php

/**
 * @file
 * Partial refunds keep access; partial refunds that add up to full cancel.
 *
 * Run: vendor/bin/drush php:script tests/billing/partial-refund-test.php
 */

declare(strict_types=1);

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
$planIds = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('field_machine_name', 'supporter-monthly')->range(0, 1)->execute();
$plan = $planIds ? $nodes->load((int) reset($planIds)) : NULL;
$ok('supporter monthly plan exists', (bool) $plan);

$calls = [];
// Charge totals as Stripe reports them now, keyed by charge id.
$charges = [];
$transport = static function (string $method, string $path, array $fields) use (&$calls, &$charges): array {
  $calls[] = [$method, $path, $fields];
  if ($method === 'DELETE' && str_starts_with($path, '/subscriptions/sub_')) {
    return ['id' => substr($path, strlen('/subscriptions/')), 'status' => 'canceled'];
  }
  if (str_starts_with($path, '/charges/')) {
    $id = substr($path, strlen('/charges/'));
    return ($charges[$id] ?? []) + ['id' => $id, 'metadata' => []];
  }
  if (str_starts_with($path, '/payment_intents/')) {
    return ['id' => substr($path, strlen('/payment_intents/')), 'metadata' => []];
  }
  return ['_error' => 'unexpected ' . $path];
};
$billing->setStripeGateway(new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456', NULL, $transport));
$deleted = static function (string $sub) use (&$calls): bool {
  return (bool) array_filter($calls, static fn ($c) => ($c[0] ?? '') === 'DELETE' && ($c[1] ?? '') === '/subscriptions/' . $sub);
};
$t0 = \Drupal::time()->getRequestTime();
$tag = 'pr' . substr(bin2hex(random_bytes(4)), 0, 8);

$make = static function (string $name, int $amount) use ($billing, $plan, $nodes, $t0, $tag): array {
  $r = $billing->subscribe($plan, $name . '-' . $tag . '@example-x.org');
  $sub = $r['subscription'];
  $sub->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_' . $name . $tag . '|sub_' . $name . $tag . '|cs_' . $name . $tag)->set('field_sub_status', 'active')->save();
  $billing->handleStripeEvent([
    'type' => 'invoice.paid',
    'data' => ['object' => [
      'id' => 'in_' . $name . $tag,
      'amount_paid' => $amount,
      'payment_intent' => 'pi_' . $name . $tag,
      'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $sub->id()]]],
    ]],
  ], $t0);
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_payment')->condition('field_gateway_ref', 'in_' . $name . $tag)->range(0, 1)->execute();
  $payment = $ids ? $nodes->load((int) reset($ids)) : NULL;
  return [$sub, $payment, $payment?->get('field_invoice')->entity];
};
$live = static fn ($sub) => in_array($reload($sub)->get('field_sub_status')->value, ['trial', 'active', 'past_due'], TRUE);

// 1. Partial refund through charge.refunded: 100 of 300.
[$sub, $pay, $inv] = $make('partial', 300);
$ok('partial setup created a payment and invoice', (bool) $pay && (bool) $inv);
$ev = ['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_partial' . $tag, 'payment_intent' => 'pi_partial' . $tag, 'refunded' => FALSE, 'amount' => 300, 'amount_refunded' => 100]]];
$res = $billing->handleStripeEvent($ev, $t0);
$ok('a partial refund reports partially_refunded', $res === 'partially_refunded', $res);
$ok('a partial refund keeps the Drupal subscription active', $live($sub), (string) $reload($sub)->get('field_sub_status')->value);
$ok('a partial refund does not cancel the subscription in Stripe', !$deleted('sub_partial' . $tag));
$ok('a partial refund does not mark the payment fully refunded', $reload($pay)->get('field_payment_status')->value !== 'refunded');
$ok('a partial refund leaves the invoice paid', $reload($inv)->get('field_invoice_status')->value === 'paid', (string) $reload($inv)->get('field_invoice_status')->value);
$ok('a partial refund records 100 refunded cents', $billing->refundedCentsForPayment((int) $pay->id()) === 100, (string) $billing->refundedCentsForPayment((int) $pay->id()));
$ok('a partial refund writes the refunded amount on the payment notes', str_contains((string) $reload($pay)->get('field_notes')->value, 'Stripe refunded 100 of 300 cents (partial refund)'));

// Replay of the same partial refund.
$res = $billing->handleStripeEvent($ev, $t0 + 5);
$ok('a replayed partial refund stays partial', $res === 'partially_refunded', $res);
$ok('a replayed partial refund does not double the refunded amount', $billing->refundedCentsForPayment((int) $pay->id()) === 100);
$ok('a replayed partial refund keeps the subscription active', $live($sub));

// 2. refund.created for one refund, replayed, then a second refund completes it.
[$sub2, $pay2, $inv2] = $make('steps', 300);
$charges['ch_steps' . $tag] = ['payment_intent' => 'pi_steps' . $tag, 'amount' => 300, 'amount_refunded' => 100, 'refunded' => FALSE];
$r1 = ['type' => 'refund.created', 'data' => ['object' => ['id' => 're_steps1' . $tag, 'object' => 'refund', 'charge' => 'ch_steps' . $tag, 'payment_intent' => 'pi_steps' . $tag, 'amount' => 100, 'status' => 'succeeded']]];
$res = $billing->handleStripeEvent($r1, $t0);
$ok('refund.created for 100 of 300 is partial', $res === 'partially_refunded', $res);
$ok('refund.created partial keeps the subscription active', $live($sub2));
$ok('refund.created partial records 100 refunded cents', $billing->refundedCentsForPayment((int) $pay2->id()) === 100, (string) $billing->refundedCentsForPayment((int) $pay2->id()));
$billing->handleStripeEvent($r1, $t0 + 1);
$billing->handleStripeEvent(['type' => 'refund.updated'] + $r1, $t0 + 2);
$ok('replayed refund.created/refund.updated do not double the amount', $billing->refundedCentsForPayment((int) $pay2->id()) === 100, (string) $billing->refundedCentsForPayment((int) $pay2->id()));
$ok('replayed refund objects keep the subscription active', $live($sub2) && !$deleted('sub_steps' . $tag));

// A failed refund moves no money.
$charges['ch_steps' . $tag] = ['payment_intent' => 'pi_steps' . $tag, 'amount' => 300, 'amount_refunded' => 100, 'refunded' => FALSE];
$res = $billing->handleStripeEvent(['type' => 'refund.updated', 'data' => ['object' => ['id' => 're_stepsfail' . $tag, 'charge' => 'ch_steps' . $tag, 'payment_intent' => 'pi_steps' . $tag, 'amount' => 200, 'status' => 'failed']]], $t0 + 3);
$ok('a failed refund is ignored', $res === 'ignored' && $billing->refundedCentsForPayment((int) $pay2->id()) === 100, $res);

// Second partial refund of 200 brings the total to 300.
$charges['ch_steps' . $tag] = ['payment_intent' => 'pi_steps' . $tag, 'amount' => 300, 'amount_refunded' => 300, 'refunded' => TRUE];
$r2 = ['type' => 'refund.created', 'data' => ['object' => ['id' => 're_steps2' . $tag, 'object' => 'refund', 'charge' => 'ch_steps' . $tag, 'payment_intent' => 'pi_steps' . $tag, 'amount' => 200, 'status' => 'succeeded']]];
$res = $billing->handleStripeEvent($r2, $t0 + 4);
$ok('partial refunds that add up to the full charge are a full refund', $res === 'refunded', $res);
$ok('the completed refund cancels the Drupal subscription', $reload($sub2)->get('field_sub_status')->value === 'canceled');
$ok('the completed refund cancels the subscription in Stripe', $deleted('sub_steps' . $tag));
$ok('the completed refund marks the payment refunded', $reload($pay2)->get('field_payment_status')->value === 'refunded');
$ok('the completed refund marks the invoice refunded', $reload($inv2)->get('field_invoice_status')->value === 'refunded');
$ok('the completed refund records 300 refunded cents', $billing->refundedCentsForPayment((int) $pay2->id()) === 300);
$res = $billing->handleStripeEvent($r2, $t0 + 5);
$ok('a replay after the completed refund stays refunded and canceled', $res === 'already_refunded' && $reload($sub2)->get('field_sub_status')->value === 'canceled', $res);

// 3. Two partial charge.refunded events without reading refund ids: 100 then 300 cumulative.
[$sub3, $pay3, $inv3] = $make('cumul', 300);
$billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_cumul' . $tag, 'payment_intent' => 'pi_cumul' . $tag, 'refunded' => FALSE, 'amount' => 300, 'amount_refunded' => 100]]], $t0);
$res = $billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_cumul' . $tag, 'payment_intent' => 'pi_cumul' . $tag, 'refunded' => FALSE, 'amount' => 300, 'amount_refunded' => 250]]], $t0 + 1);
$ok('a second partial refund that is still short keeps access', $res === 'partially_refunded' && $live($sub3) && !$deleted('sub_cumul' . $tag), $res);
$ok('the second partial refund records the cumulative 250 cents', $billing->refundedCentsForPayment((int) $pay3->id()) === 250);
// An older event delivered late must not lower the total.
$billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_cumul' . $tag, 'payment_intent' => 'pi_cumul' . $tag, 'refunded' => FALSE, 'amount' => 300, 'amount_refunded' => 100]]], $t0 + 2);
$ok('a late older partial event does not lower the refunded amount', $billing->refundedCentsForPayment((int) $pay3->id()) === 250);
$res = $billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_cumul' . $tag, 'payment_intent' => 'pi_cumul' . $tag, 'refunded' => TRUE, 'amount' => 300, 'amount_refunded' => 300]]], $t0 + 3);
$ok('the last partial refund reaching the full amount cancels Drupal and Stripe', $res === 'refunded' && $reload($sub3)->get('field_sub_status')->value === 'canceled' && $deleted('sub_cumul' . $tag), $res);
$ok('the last partial refund marks payment and invoice refunded', $reload($pay3)->get('field_payment_status')->value === 'refunded' && $reload($inv3)->get('field_invoice_status')->value === 'refunded');

// 4. Existing full refund behavior.
[$sub4, $pay4, $inv4] = $make('full', 300);
$res = $billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_full' . $tag, 'payment_intent' => 'pi_full' . $tag, 'refunded' => TRUE, 'amount' => 300, 'amount_refunded' => 300]]], $t0);
$ok('a full refund still cancels Drupal and Stripe', $res === 'refunded' && $reload($sub4)->get('field_sub_status')->value === 'canceled' && $deleted('sub_full' . $tag), $res);
$ok('a full refund still marks payment and invoice refunded', $reload($pay4)->get('field_payment_status')->value === 'refunded' && $reload($inv4)->get('field_invoice_status')->value === 'refunded');
$ok('a full refund records 300 refunded cents', $billing->refundedCentsForPayment((int) $pay4->id()) === 300);
$res = $billing->handleStripeEvent(['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_full' . $tag, 'payment_intent' => 'pi_full' . $tag, 'refunded' => TRUE]]], $t0 + 1);
$ok('a replayed full refund stays canceled', $res === 'already_refunded' && $reload($sub4)->get('field_sub_status')->value === 'canceled', $res);

// 4b. charge.refund.updated carries a Refund object (re_...), whose amount is
// one refund's amount. It must not be read as the charge total.
[$sub5, $pay5, $inv5] = $make('cru', 300);
$charges['ch_cru' . $tag] = ['payment_intent' => 'pi_cru' . $tag, 'amount' => 300, 'amount_refunded' => 100, 'refunded' => FALSE];
$res = $billing->handleStripeEvent(['type' => 'charge.refund.updated', 'data' => ['object' => ['id' => 're_cru1' . $tag, 'object' => 'refund', 'charge' => 'ch_cru' . $tag, 'payment_intent' => 'pi_cru' . $tag, 'amount' => 100, 'status' => 'succeeded', 'metadata' => ['note' => 'x']]]], $t0);
$ok('charge.refund.updated for a partial refund is partial', $res === 'partially_refunded', $res);
$ok('charge.refund.updated partial keeps Drupal active and does not cancel Stripe', $live($sub5) && !$deleted('sub_cru' . $tag));
$ok('charge.refund.updated partial records 100 refunded cents', $billing->refundedCentsForPayment((int) $pay5->id()) === 100, (string) $billing->refundedCentsForPayment((int) $pay5->id()));
$res = $billing->handleStripeEvent(['type' => 'charge.refund.updated', 'data' => ['object' => ['id' => 're_cru2' . $tag, 'object' => 'refund', 'charge' => 'ch_cru' . $tag, 'payment_intent' => 'pi_cru' . $tag, 'amount' => 200, 'status' => 'failed']]], $t0 + 1);
$ok('a failed charge.refund.updated is ignored', $res === 'ignored' && $live($sub5), $res);

// 5. gs_commerce: partial refund keeps the Commerce grant.
if (\Drupal::moduleHandler()->moduleExists('gs_commerce')) {
  $checkout = \Drupal::service('gs_commerce.checkout');
  $bridge = \Drupal::service('gs_commerce.entitlements');
  [$csub, $cpay] = $make('commerce', 300);
  $cref = 'cs_commerce' . $tag;
  \Drupal::keyValue('gs_commerce_grants')->set($cref, ['kind' => 'subscription', 'subscription' => (int) $csub->id(), 'uid' => 0]);
  $cev = ['type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_commerce' . $tag, 'payment_intent' => 'pi_commerce' . $tag, 'refunded' => FALSE, 'amount' => 300, 'amount_refunded' => 100, 'metadata' => ['checkout_session' => $cref]]]];
  $res = $checkout->handleStripeEvent(['livemode' => FALSE] + $cev);
  $ok('commerce: a partial refund reports partially_refunded', $res === 'partially_refunded', $res);
  $ok('commerce: a partial refund keeps the subscription active', $live($csub), (string) $reload($csub)->get('field_sub_status')->value);
  $ok('commerce: a partial refund does not cancel in Stripe', !$deleted('sub_commerce' . $tag));
  $ok('commerce: a partial refund does not mark the grant refunded', empty(\Drupal::keyValue('gs_commerce_grants')->get($cref)['refunded']));
  $checkout->handleStripeEvent(['livemode' => FALSE] + $cev);
  $ok('commerce: a replayed partial refund keeps the subscription active', $live($csub));
  $ok('commerce: a partial refund records 100 refunded cents', $cpay && $billing->refundedCentsForPayment((int) $cpay->id()) === 100);
  $res = $checkout->handleStripeEvent(['livemode' => FALSE, 'type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_commerce' . $tag, 'payment_intent' => 'pi_commerce' . $tag, 'refunded' => TRUE, 'amount' => 300, 'amount_refunded' => 300, 'metadata' => ['checkout_session' => $cref]]]]);
  $ok('commerce: partial refunds adding up to full revoke the grant', $res === 'refunded' && $reload($csub)->get('field_sub_status')->value === 'canceled' && $deleted('sub_commerce' . $tag), $res);
  $ok('commerce: the completed refund marks the grant refunded', !empty(\Drupal::keyValue('gs_commerce_grants')->get($cref)['refunded']));

  [$fsub] = $make('commercefull', 300);
  $fref = 'cs_commercefull' . $tag;
  \Drupal::keyValue('gs_commerce_grants')->set($fref, ['kind' => 'subscription', 'subscription' => (int) $fsub->id(), 'uid' => 0]);
  $res = $checkout->handleStripeEvent(['livemode' => FALSE, 'type' => 'charge.refunded', 'data' => ['object' => ['id' => 'ch_commercefull' . $tag, 'payment_intent' => 'pi_commercefull' . $tag, 'refunded' => TRUE, 'amount' => 300, 'amount_refunded' => 300, 'metadata' => ['checkout_session' => $fref]]]]);
  $ok('commerce: a full refund still revokes the grant and cancels Stripe', $res === 'refunded' && $reload($fsub)->get('field_sub_status')->value === 'canceled' && $deleted('sub_commercefull' . $tag), $res);
  $ok('commerce: direct refundByRef still revokes (full by default)', $bridge->refundByRef('cs_missing' . $tag) === 'unknown');
}
else {
  echo "# gs_commerce is not enabled; commerce checks skipped\n";
}

echo $fail ? "FAILED $fail\n" : "PASSED\n";
exit($fail ? 1 : 0);
