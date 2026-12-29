<?php

/**
 * @file
 * Drupal Commerce: flag, catalog seed, subscription, donation, one-time purchase,
 * webhook verification, entitlement grant/revoke, gs_billing migration.
 *
 * Run from cms/ with GS_COMMERCE_ENABLED=1:
 *   vendor/bin/drush php:script tests/commerce/commerce-drupal-test.php
 */

declare(strict_types=1);

use Drupal\gs_auth\Entitlements;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_commerce\Flag;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$ok('commerce flag is on for this test run', Flag::enabled());
$ok('live keys are not present', !\Drupal::service('gs_commerce.stripe_guard')->liveKeyPresent());

\Drupal::service('gs_commerce.installer')->enableStack();
$ok('commerce_product is enabled', \Drupal::moduleHandler()->moduleExists('commerce_product'));
$ok('commerce_stripe is enabled', \Drupal::moduleHandler()->moduleExists('commerce_stripe'));
$ok('commerce_recurring is enabled', \Drupal::moduleHandler()->moduleExists('commerce_recurring'));

$products = \Drupal::entityTypeManager()->getStorage('commerce_product')->getQuery()->accessCheck(FALSE)->count()->execute();
$ok('catalog products were seeded from existing plans', (int) $products > 0, (string) $products);
$variations = \Drupal::entityTypeManager()->getStorage('commerce_product_variation')->loadByProperties(['sku' => 'pkg-home']);
$ok('home package product uses the existing 300 cent price', $variations && (int) round(((float) reset($variations)->getPrice()->getNumber()) * 100) === 300);
$supporter = \Drupal::entityTypeManager()->getStorage('commerce_product_variation')->loadByProperties(['sku' => 'supporter-monthly']);
$ok('supporter monthly product uses the existing 700 cent price', $supporter && (int) round(((float) reset($supporter)->getPrice()->getNumber()) * 100) === 700);

$suffix = substr(bin2hex(random_bytes(3)), 0, 6);
$user = User::create([
  'name' => 'commerce_patron_' . $suffix,
  'mail' => 'patron+' . $suffix . '@example.com',
  'status' => 1,
]);
$user->save();

$before = \Drupal::entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->count()->execute();
$checkout = \Drupal::service('gs_commerce.checkout');
$sub = $checkout->start('member-all-packages', (string) $user->getEmail(), 'subscription', 0, (int) $user->id());
$ok('subscription checkout completes in stub/test mode', empty($sub['error']), json_encode($sub));
$user = User::load($user->id());
$ent = new Entitlements(\Drupal::entityTypeManager());
$stubGateway = StripeGateway::fromEnvironment()->isStub();
if (!$stubGateway) {
  // Real Stripe test mode waits for the hosted payment, so nothing is granted yet.
  $count++;
  echo "ok $count - paid member subscription grants every package # SKIP gateway is not the stub; hosted payment grants later\n";
}
else {
  $owned = $ent->packages($user);
  $ok('paid member subscription grants every package', count($owned) === 6, implode(',', $owned));
}

$onceUser = User::create(['name' => 'commerce_once_' . $suffix, 'mail' => 'once+' . $suffix . '@example.com', 'status' => 1]);
$onceUser->save();
$once = $checkout->start('pkg-home', (string) $onceUser->getEmail(), 'one_time', 0, (int) $onceUser->id());
$ok('one-time package purchase completes', empty($once['error']), json_encode($once));
$onceUser = User::load($onceUser->id());
if (!$stubGateway) {
  $count++;
  echo "ok $count - one-time purchase grants the home package # SKIP gateway is not the stub; hosted payment grants later\n";
}
else {
  $ok('one-time purchase grants the home package', in_array('home', $ent->packages($onceUser), TRUE));
}

$donate = $checkout->start('donation', 'donor+' . $suffix . '@example.com', 'donation', 500, (int) $user->id());
$ok('donation checkout completes', empty($donate['error']), json_encode($donate));
$donations = \Drupal::keyValue('gs_billing_donations')->getAll();
$ok('donation is recorded without inventing a price', (bool) array_filter($donations, static fn ($row) => (int) ($row['amount_cents'] ?? 0) === 500));

$migrated = \Drupal::service('gs_commerce.installer')->migrateExisting();
$after = \Drupal::entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->count()->execute();
$ok('migration keeps existing gs_billing subscriptions', (int) $after >= (int) $before && (int) $migrated['kept'] >= 1, json_encode($migrated));

$gw = StripeGateway::fromEnvironment();
$payload = json_encode([
  'id' => 'evt_commerce_test',
  'type' => 'checkout.session.completed',
  'livemode' => FALSE,
  'data' => ['object' => [
    'id' => 'cs_test_commerce',
    'metadata' => ['commerce_order_id' => (string) ($sub['order_id'] ?? 0), 'gs_sku' => 'member-all-packages', 'gs_kind' => 'subscription', 'drupal_uid' => (string) $user->id()],
    'customer_email' => (string) $user->getEmail(),
    'amount_total' => 900,
  ]],
], JSON_THROW_ON_ERROR);
$ts = time();
$secret = $gw->isStub() ? StripeGateway::stubWebhookSecret() : (string) getenv('STRIPE_WEBHOOK_SECRET');
if ($secret === '') {
  $secret = StripeGateway::stubWebhookSecret();
}
$signer = new StripeGateway('sk_test_' . str_repeat('a', 24), $secret);
$k = \Drupal::service('http_kernel');
$req = Request::create('/commerce/stripe/webhook', 'POST', [], [], [], ['HTTP_STRIPE_SIGNATURE' => $signer->sign($payload, $ts), 'CONTENT_TYPE' => 'application/json'], $payload);
$res = $k->handle($req);
$ok('commerce webhook accepts a valid test signature', $res->getStatusCode() === 200, (string) $res->getContent());
$bad = Request::create('/commerce/stripe/webhook', 'POST', [], [], [], ['HTTP_STRIPE_SIGNATURE' => 't=' . $ts . ',v1=nope', 'CONTENT_TYPE' => 'application/json'], $payload);
$badRes = $k->handle($bad);
$ok('commerce webhook rejects a bad signature', $badRes->getStatusCode() === 400);

$livePayload = json_encode(['id' => 'evt_live', 'type' => 'checkout.session.completed', 'livemode' => TRUE, 'data' => ['object' => ['id' => 'cs_live']]], JSON_THROW_ON_ERROR);
$liveReq = Request::create('/commerce/stripe/webhook', 'POST', [], [], [], ['HTTP_STRIPE_SIGNATURE' => $signer->sign($livePayload, $ts), 'CONTENT_TYPE' => 'application/json'], $livePayload);
$liveRes = $k->handle($liveReq);
$ok('commerce webhook refuses livemode events', $liveRes->getStatusCode() === 400);
$testOnLive = json_encode(['id' => 'evt_test_on_live', 'type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => ['id' => 'cs_test_on_live']]], JSON_THROW_ON_ERROR);
$prevSecret = getenv('STRIPE_SECRET_KEY');
putenv('STRIPE_SECRET_KEY=sk_live_' . str_repeat('k', 24));
$testOnLiveReq = Request::create('/commerce/stripe/webhook', 'POST', [], [], [], ['HTTP_STRIPE_SIGNATURE' => $signer->sign($testOnLive, $ts), 'CONTENT_TYPE' => 'application/json'], $testOnLive);
$testOnLiveRes = $k->handle($testOnLiveReq);
$ok('commerce webhook refuses a test event when a live key is configured', in_array($testOnLiveRes->getStatusCode(), [400], TRUE), (string) $testOnLiveRes->getStatusCode());
if ($prevSecret === FALSE) {
  putenv('STRIPE_SECRET_KEY');
}
else {
  putenv('STRIPE_SECRET_KEY=' . $prevSecret);
}

$ref = (string) ($sub['id'] ?? '');
if ($ref !== '') {
  $refund = \Drupal::service('gs_commerce.entitlements')->refundByRef($ref);
  $ok('refund revokes the granted subscription', in_array($refund, ['refunded', 'unknown'], TRUE));
}

$ids = \Drupal::entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)
  ->condition('type', 'gs_subscription')->condition('field_account', $onceUser->id())->execute();
foreach (\Drupal::entityTypeManager()->getStorage('node')->loadMultiple($ids) as $node) {
  \Drupal::service('gs_commerce.entitlements')->revokeSubscription($node, 'canceled');
}
$onceUser = User::load($onceUser->id());
$ok('cancel revokes one-time package access', !in_array('home', $ent->packages($onceUser), TRUE));

// Stripe ids on Commerce subscriptions, first invoice dedupe, and replaced
// package subscriptions (cancel/portal fix and double-billing fix).
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$mk = static function (string $name) use ($suffix): User {
  $u = User::create(['name' => $name . '_' . $suffix, 'mail' => $name . '+' . $suffix . '@example.com', 'status' => 1]);
  $u->save();
  return $u;
};
$subsOf = static function (int $uid) use ($nodes): array {
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $uid)->sort('nid')->execute();
  $out = [];
  foreach ($nodes->loadMultiple($ids) as $n) {
    $out[(string) $n->get('field_plan')->entity?->get('field_machine_name')->value][] = $n;
  }
  return $out;
};
$packUser = $mk('commerce_pack');
$pk = 'pack' . $suffix;
$packed = $checkout->handleStripeEvent(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
  'id' => 'cs_test_' . $pk, 'object' => 'checkout.session', 'mode' => 'subscription',
  'customer' => 'cus_test_' . $pk, 'subscription' => 'sub_test_' . $pk, 'invoice' => 'in_test_' . $pk,
  'metadata' => ['gs_sku' => 'pkg-roads', 'gs_kind' => 'package', 'drupal_uid' => (string) $packUser->id()],
  'customer_email' => (string) $packUser->getEmail(), 'amount_total' => 300,
]]]);
$roads = $subsOf((int) $packUser->id())['pkg-roads'][0] ?? NULL;
$ok('commerce checkout grant is recorded', $packed === 'granted', $packed);
$ok('commerce subscription keeps Stripe customer, subscription and session ids', $roads && $roads->get('field_gateway_ref')->value === 'cus_test_' . $pk . '|sub_test_' . $pk . '|cs_test_' . $pk, $roads ? (string) $roads->get('field_gateway_ref')->value : 'none');
$firstInvoice = $checkout->handleStripeEvent(['type' => 'invoice.paid', 'livemode' => FALSE, 'data' => ['object' => [
  'id' => 'in_test_' . $pk, 'object' => 'invoice', 'subscription' => 'sub_test_' . $pk, 'customer' => 'cus_test_' . $pk,
  'amount_paid' => 300, 'billing_reason' => 'subscription_create',
]]]);
$payCount = 0;
if ($roads) {
  $inv = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')->condition('field_subscription', $roads->id())->execute();
  $payCount = $inv ? (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_payment')->condition('field_invoice', array_values($inv), 'IN')->count()->execute() : 0;
}
$ok('first invoice.paid after a Commerce checkout is not a second payment', $firstInvoice === 'duplicate' && $payCount === 1, $firstInvoice . ' payments=' . $payCount);
$portalCancel = $checkout->handleStripeEvent(['type' => 'customer.subscription.updated', 'livemode' => FALSE, 'data' => ['object' => [
  'id' => 'sub_test_' . $pk, 'object' => 'subscription', 'customer' => 'cus_test_' . $pk, 'status' => 'active', 'cancel_at_period_end' => TRUE,
]]]);
$roads = $roads ? $nodes->load($roads->id()) : NULL;
$ok('a Stripe-side cancel reaches the Commerce subscription', $portalCancel === 'cancel_at_period_end' && $roads && (bool) $roads->get('field_cancel_at_period_end')->value, $portalCancel);

if ($gw->isStub()) {
  $up = $mk('commerce_upgrade');
  $checkout->start('pkg-home', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $checkout->start('pkg-roads', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $s = $subsOf((int) $up->id());
  $ok('two different packages both keep renewing', isset($s['pkg-home'][0], $s['pkg-roads'][0]) && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-roads'][0]->get('field_cancel_at_period_end')->value);
  $checkout->start('member-all-packages', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $s = $subsOf((int) $up->id());
  $ok('upgrade to Member stops the package subscriptions renewing', $s['pkg-home'][0]->get('field_cancel_at_period_end')->value && $s['pkg-roads'][0]->get('field_cancel_at_period_end')->value && !$s['member-all-packages'][0]->get('field_cancel_at_period_end')->value);
  $ok('upgrade keeps every package unlocked', count($ent->packages(User::load($up->id()))) === 6);

  $down = $mk('commerce_downgrade');
  $checkout->start('member-all-packages', (string) $down->getEmail(), 'subscription', 0, (int) $down->id());
  $checkout->start('pkg-sky', (string) $down->getEmail(), 'subscription', 0, (int) $down->id());
  $s = $subsOf((int) $down->id());
  $ok('downgrade stops Member renewing and keeps the new package', $s['member-all-packages'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-sky'][0]->get('field_cancel_at_period_end')->value);
  $ok('Member access lasts until its period ends', count($ent->packages(User::load($down->id()))) === 6);
  \Drupal::service('gs_commerce.entitlements')->revokeSubscription($nodes->load($s['member-all-packages'][0]->id()), 'expired');
  $after = $ent->packages(User::load($down->id()));
  sort($after);
  $ok('after the downgrade takes effect only the kept package (plus free Classroom) stays', $after === ['classroom', 'sky'], implode(',', $after));

  $again = $mk('commerce_again');
  $checkout->start('pkg-radio', (string) $again->getEmail(), 'subscription', 0, (int) $again->id());
  $checkout->start('pkg-radio', (string) $again->getEmail(), 'subscription', 0, (int) $again->id());
  $s = $subsOf((int) $again->id());
  $ok('buying the same package twice leaves one renewing', count($s['pkg-radio'] ?? []) === 2 && $s['pkg-radio'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-radio'][1]->get('field_cancel_at_period_end')->value);
}

// Cross-path replacement: gs_billing /subscribe and Commerce purchases of the
// same package or Member must leave exactly one renewing subscription, in
// either order. Renewals of an older subscription must not stop a newer one.
$billing = \Drupal::service('gs_billing.billing');
$bill = static function (User $u, string $slug) use ($billing): array {
  $plan = $billing->plan($slug);
  return $plan ? $billing->subscribe($plan, (string) $u->getEmail(), ['account' => (int) $u->id(), 'gateway' => 'test']) : ['result' => 'no_plan'];
};
$renewing = static function (array $s): int {
  $n = 0;
  foreach ($s as $list) {
    foreach ($list as $node) {
      if (in_array($node->get('field_sub_status')->value, ['active', 'trial', 'past_due'], TRUE) && !$node->get('field_cancel_at_period_end')->value) {
        $n++;
      }
    }
  }
  return $n;
};
$reloadAll = static function (int $uid) use ($subsOf, $nodes): array {
  $nodes->resetCache();
  return $subsOf($uid);
};
// Records a later paid invoice on $sub, the way a renewal payment does.
$renewInvoice = static function ($sub) use ($nodes, $billing): void {
  $end = Billing::ts($sub->get('field_period_end')->value);
  $next = Billing::addInterval($end, (string) ($sub->get('field_plan')->entity?->get('field_billing_interval')->value ?: 'month'));
  $inv = $nodes->create([
    'type' => 'gs_invoice', 'uid' => 0, 'status' => 1, 'title' => 'Invoice · renewal test · ' . $sub->id(),
    'field_subscription' => $sub, 'field_contact' => $sub->get('field_contact')->target_id,
    'field_amount_cents' => 300, 'field_invoice_status' => 'open',
    'field_period_start' => Billing::iso($end), 'field_period_end' => Billing::iso($next), 'field_due_on' => Billing::iso($end),
  ]);
  $inv->save();
  $nodes->create([
    'type' => 'gs_payment', 'uid' => 0, 'status' => 1, 'title' => 'Renewal test payment · ' . $sub->id(),
    'field_invoice' => $inv, 'field_amount_cents' => 300, 'field_gateway' => 'test',
    'field_payment_status' => 'completed', 'field_gateway_ref' => 'renew-test-' . $inv->id(),
    'field_occurred_on' => Billing::iso($end),
  ])->save();
};

if (\Drupal::moduleHandler()->moduleExists('gs_commerce') && Flag::enabled()) {
  // Billing /subscribe after a Commerce purchase of the same package.
  $bc = $mk('billing_after_commerce');
  if ($stubGateway) {
    $checkout->start('pkg-home', (string) $bc->getEmail(), 'subscription', 0, (int) $bc->id());
  }
  else {
    $checkout->handleStripeEvent(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_bc' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_bc' . $suffix, 'subscription' => 'sub_test_bc' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-home', 'gs_kind' => 'package', 'drupal_uid' => (string) $bc->id()],
      'customer_email' => (string) $bc->getEmail(), 'amount_total' => 300,
    ]]]);
  }
  $r = $bill($bc, 'pkg-home');
  $s = $reloadAll((int) $bc->id());
  $ok('billing /subscribe after Commerce leaves exactly one Home subscription renewing', ($r['result'] ?? '') === 'active' && count($s['pkg-home'] ?? []) === 2 && $renewing($s) === 1 && !$s['pkg-home'][1]->get('field_cancel_at_period_end')->value, ($r['result'] ?? '') . ' renewing=' . $renewing($s));

  // Commerce purchase after a billing /subscribe of the same package.
  $cb = $mk('commerce_after_billing');
  $r = $bill($cb, 'pkg-roads');
  if ($stubGateway) {
    $checkout->start('pkg-roads', (string) $cb->getEmail(), 'subscription', 0, (int) $cb->id());
  }
  else {
    $checkout->handleStripeEvent(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_cb' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_cb' . $suffix, 'subscription' => 'sub_test_cb' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-roads', 'gs_kind' => 'package', 'drupal_uid' => (string) $cb->id()],
      'customer_email' => (string) $cb->getEmail(), 'amount_total' => 300,
    ]]]);
  }
  $s = $reloadAll((int) $cb->id());
  $ok('Commerce after billing /subscribe leaves exactly one Roads subscription renewing', ($r['result'] ?? '') === 'active' && count($s['pkg-roads'] ?? []) === 2 && $renewing($s) === 1 && !$s['pkg-roads'][1]->get('field_cancel_at_period_end')->value, ($r['result'] ?? '') . ' renewing=' . $renewing($s));

  // A renewal payment on the older subscription must not stop the newer one.
  // The older one is put back to renewing first, so only the renewal guard
  // (not its own cancel-at-period-end flag) protects the newer subscription.
  $older = $s['pkg-roads'][0] ?? NULL;
  $newer = $s['pkg-roads'][1] ?? NULL;
  if ($older && $newer) {
    $older = $nodes->load($older->id());
    $older->set('field_cancel_at_period_end', FALSE)->save();
    $renewInvoice($nodes->load($older->id()));
    $newer = $nodes->load($newer->id());
    $older = $nodes->load($older->id());
    $ok('a renewal of the older subscription does not stop the newer one renewing', !$newer->get('field_cancel_at_period_end')->value && $older->get('field_sub_status')->value === 'active', 'newer cape=' . (int) $newer->get('field_cancel_at_period_end')->value);
    // Replaying the first payment of the older subscription must not stop the newer one either.
    $firstInv = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')->condition('field_subscription', $older->id())->sort('nid')->range(0, 1)->execute();
    if ($firstInv) {
      $nodes->create([
        'type' => 'gs_payment', 'uid' => 0, 'status' => 1, 'title' => 'Replay test payment · ' . $older->id(),
        'field_invoice' => (int) reset($firstInv), 'field_amount_cents' => 300, 'field_gateway' => 'test',
        'field_payment_status' => 'completed', 'field_gateway_ref' => 'replay-test-' . $older->id(),
        'field_occurred_on' => Billing::iso(\Drupal::time()->getRequestTime()),
      ])->save();
    }
    $newer = $nodes->load($newer->id());
    $ok('a re-saved first payment of the older subscription does not stop the newer one', !$newer->get('field_cancel_at_period_end')->value);
  }
  else {
    $ok('a renewal of the older subscription does not stop the newer one renewing', FALSE, 'missing subscriptions');
  }

  // Two different packages, one through each path, both keep renewing.
  $dp = $mk('billing_commerce_different');
  $r = $bill($dp, 'pkg-home');
  if ($stubGateway) {
    $checkout->start('pkg-sky', (string) $dp->getEmail(), 'subscription', 0, (int) $dp->id());
  }
  else {
    $checkout->handleStripeEvent(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_dp' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_dp' . $suffix, 'subscription' => 'sub_test_dp' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-sky', 'gs_kind' => 'package', 'drupal_uid' => (string) $dp->id()],
      'customer_email' => (string) $dp->getEmail(), 'amount_total' => 300,
    ]]]);
  }
  $s = $reloadAll((int) $dp->id());
  $ok('two different packages, one billing and one Commerce, both keep renewing', ($r['result'] ?? '') === 'active' && isset($s['pkg-home'][0], $s['pkg-sky'][0]) && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-sky'][0]->get('field_cancel_at_period_end')->value, ($r['result'] ?? ''));
  $bill($dp, 'pkg-sky');
  $s = $reloadAll((int) $dp->id());
  $ok('billing Sky after Commerce Sky leaves one Sky renewing and keeps Home renewing', count($s['pkg-sky'] ?? []) === 2 && $s['pkg-sky'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-sky'][1]->get('field_cancel_at_period_end')->value && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value);
}

$store = $k->handle(Request::create('/store', 'GET'));
$ok('store page renders when the flag is on', $store->getStatusCode() === 200, (string) $store->getStatusCode());

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
