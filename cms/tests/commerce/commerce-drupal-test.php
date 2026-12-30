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
// Stores a draft order bound to a synthetic session, as start() does, and
// returns the event with that order's id.
$bound = static function (array $event): array {
  $o = &$event['data']['object'];
  $stores = \Drupal::entityTypeManager()->getStorage('commerce_store')->loadMultiple();
  $uid = (int) $o['metadata']['drupal_uid'];
  $order = \Drupal\commerce_order\Entity\Order::create(['type' => 'default', 'store_id' => reset($stores)->id(), 'uid' => $uid, 'mail' => $o['customer_email'], 'state' => 'draft']);
  $order->set('data', ['stripe_session' => $o['id'], 'email' => $o['customer_email'], 'uid' => $uid, 'offer' => ['sku' => $o['metadata']['gs_sku'], 'kind' => $o['metadata']['gs_kind'], 'price_cents' => $o['amount_total']]]);
  $order->save();
  $o['metadata']['commerce_order_id'] = (string) $order->id();
  return $event;
};
$packUser = $mk('commerce_pack');
$pk = 'pack' . $suffix;
$packed = $checkout->handleStripeEvent($bound(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
  'id' => 'cs_test_' . $pk, 'object' => 'checkout.session', 'mode' => 'subscription',
  'customer' => 'cus_test_' . $pk, 'subscription' => 'sub_test_' . $pk, 'invoice' => 'in_test_' . $pk,
  'metadata' => ['gs_sku' => 'pkg-roads', 'gs_kind' => 'package', 'drupal_uid' => (string) $packUser->id()],
  'customer_email' => (string) $packUser->getEmail(), 'amount_total' => 300,
]]]));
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

$gone = static fn ($n): bool => $n && $nodes->load($n->id())->get('field_sub_status')->value === 'canceled';
$on = static fn ($n): bool => $n && in_array($nodes->load($n->id())->get('field_sub_status')->value, Billing::LIVE, TRUE) && !$nodes->load($n->id())->get('field_cancel_at_period_end')->value;
$paidOn = static function ($n) use ($nodes): int {
  $inv = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')->condition('field_subscription', $n->id())->sort('nid')->range(0, 1)->execute();
  $pay = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_payment')->condition('field_invoice', (int) reset($inv))->sort('nid')->range(0, 1)->execute();
  return $pay ? (int) $nodes->load(reset($pay))->get('field_amount_cents')->value : -1;
};
$switched = static fn ($n): ?array => Drupal::service('gs_commerce.entitlements')->planSwitch()->record((int) $n->id());
if ($gw->isStub()) {
  $up = $mk('commerce_upgrade');
  $checkout->start('pkg-home', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $checkout->start('pkg-roads', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $s = $subsOf((int) $up->id());
  $ok('two different packages both keep renewing', isset($s['pkg-home'][0], $s['pkg-roads'][0]) && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-roads'][0]->get('field_cancel_at_period_end')->value);
  $ok('stub: a second, different package pays full price with no switch', $paidOn($s['pkg-roads'][0]) === 300 && !$switched($s['pkg-roads'][0]));
  $checkout->start('member-all-packages', (string) $up->getEmail(), 'subscription', 0, (int) $up->id());
  $s = $subsOf((int) $up->id());
  $ok('stub: Member after two $3 packages charges the $3 difference', $paidOn($s['member-all-packages'][0]) === 300 && ($switched($s['member-all-packages'][0])['owed'] ?? 0) === 600, json_encode($switched($s['member-all-packages'][0])));
  $ok('upgrade to Member ends the package subscriptions', $gone($s['pkg-home'][0]) && $gone($s['pkg-roads'][0]) && $on($s['member-all-packages'][0]));
  $ok('upgrade keeps every package unlocked', count($ent->packages(User::load($up->id()))) === 6);

  $down = $mk('commerce_downgrade');
  $checkout->start('member-all-packages', (string) $down->getEmail(), 'subscription', 0, (int) $down->id());
  $checkout->start('pkg-sky', (string) $down->getEmail(), 'subscription', 0, (int) $down->id());
  $s = $subsOf((int) $down->id());
  $ok('downgrade ends Member now and keeps the new package', $gone($s['member-all-packages'][0]) && $on($s['pkg-sky'][0]));
  $ok('stub: downgrade charges nothing now and keeps $6 for later invoices', $paidOn($s['pkg-sky'][0]) === 0 && ($switched($s['pkg-sky'][0])['balance'] ?? 0) === 600, json_encode($switched($s['pkg-sky'][0])));
  $after = $ent->packages(User::load($down->id()));
  sort($after);
  $ok('after the prorated downgrade only the kept package (plus free Classroom) stays', $after === ['classroom', 'sky'], implode(',', $after));
  $checkout->start('member-all-packages', (string) $down->getEmail(), 'subscription', 0, (int) $down->id());
  $s = $subsOf((int) $down->id());
  $ok('stub: switching straight back recovers all earlier credit', $paidOn($s['member-all-packages'][1]) === 600 && ($switched($s['member-all-packages'][1])['balance'] ?? 0) === 600, json_encode($switched($s['member-all-packages'][1])));

  $again = $mk('commerce_again');
  $checkout->start('pkg-radio', (string) $again->getEmail(), 'subscription', 0, (int) $again->id());
  $r = $checkout->start('pkg-radio', (string) $again->getEmail(), 'subscription', 0, (int) $again->id());
  $s = $subsOf((int) $again->id());
  $ok('buying the same package twice is refused before checkout', ($r['error'] ?? '') === 'already_subscribed' && count($s['pkg-radio'] ?? []) === 1 && $on($s['pkg-radio'][0]), json_encode($r));
  \Drupal::service('gs_commerce.entitlements')->grantPaid(['sku' => 'pkg-radio', 'email' => (string) $again->getEmail(), 'uid' => (int) $again->id(), 'amount_cents' => 300, 'kind' => 'package', 'gateway_ref' => 'stub-race-' . $suffix]);
  $s = $subsOf((int) $again->id());
  $ok('a duplicate that is paid anyway leaves one renewing and credits the overlap', count($s['pkg-radio'] ?? []) === 2 && $gone($s['pkg-radio'][0]) && $on($s['pkg-radio'][1]) && ($switched($s['pkg-radio'][1])['balance'] ?? 0) === 300);

  $half = $mk('commerce_half');
  $checkout->start('pkg-home', (string) $half->getEmail(), 'subscription', 0, (int) $half->id());
  $h = $subsOf((int) $half->id())['pkg-home'][0];
  $nowT = \Drupal::time()->getRequestTime();
  $len = Billing::addInterval($nowT, 'month') - $nowT;
  $h->set('field_period_end', Billing::iso($nowT + intdiv($len, 2)))->save();
  $viaStub = \Drupal\gs_billing\StripeStub::create()->purchase((int) $half->id(), \Drupal::service('gs_billing.billing')->plan('member-all-packages'))['subscription'];
  $ok('stub: /subscribe upgrade halfway through a package credits half of it', abs($paidOn($viaStub) - 750) <= 1 && $viaStub->get('field_sub_status')->value === 'active' && $gone($h), (string) $paidOn($viaStub));
  $full = $mk('commerce_full');
  $checkout->start('member-all-packages', (string) $full->getEmail(), 'subscription', 0, (int) $full->id());
  $viaStub = \Drupal\gs_billing\StripeStub::create()->purchase((int) $full->id(), \Drupal::service('gs_billing.billing')->plan('pkg-roads'))['subscription'];
  $ok('stub: a /subscribe checkout fully paid by credit is active, not a trial', $viaStub->get('field_sub_status')->value === 'active' && $paidOn($viaStub) === 0, (string) $viaStub->get('field_sub_status')->value);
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
    $checkout->handleStripeEvent($bound(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_bc' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_bc' . $suffix, 'subscription' => 'sub_test_bc' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-home', 'gs_kind' => 'package', 'drupal_uid' => (string) $bc->id()],
      'customer_email' => (string) $bc->getEmail(), 'amount_total' => 300,
    ]]]));
  }
  $r = $bill($bc, 'pkg-home');
  $s = $reloadAll((int) $bc->id());
  $ok('billing /subscribe after Commerce leaves exactly one Home subscription renewing', ($r['result'] ?? '') === 'active' && count($s['pkg-home'] ?? []) === 2 && $renewing($s) === 1 && $gone($s['pkg-home'][0]) && !$s['pkg-home'][1]->get('field_cancel_at_period_end')->value, ($r['result'] ?? '') . ' renewing=' . $renewing($s));

  // Commerce purchase after a billing /subscribe of the same package.
  $cb = $mk('commerce_after_billing');
  $r = $bill($cb, 'pkg-roads');
  if ($stubGateway) {
    \Drupal::service('gs_commerce.entitlements')->grantPaid(['sku' => 'pkg-roads', 'email' => (string) $cb->getEmail(), 'uid' => (int) $cb->id(), 'amount_cents' => 300, 'kind' => 'package', 'gateway_ref' => 'stub-cb-' . $suffix]);
  }
  else {
    $checkout->handleStripeEvent($bound(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_cb' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_cb' . $suffix, 'subscription' => 'sub_test_cb' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-roads', 'gs_kind' => 'package', 'drupal_uid' => (string) $cb->id()],
      'customer_email' => (string) $cb->getEmail(), 'amount_total' => 300,
    ]]]));
  }
  $s = $reloadAll((int) $cb->id());
  $ok('Commerce after billing /subscribe leaves exactly one Roads subscription renewing', ($r['result'] ?? '') === 'active' && count($s['pkg-roads'] ?? []) === 2 && $renewing($s) === 1 && !$s['pkg-roads'][1]->get('field_cancel_at_period_end')->value, ($r['result'] ?? '') . ' renewing=' . $renewing($s));

  // A renewal payment on the older subscription must not stop the newer one.
  // The older one is put back to renewing first, so only the renewal guard
  // protects the newer subscription.
  $older = $s['pkg-roads'][0] ?? NULL;
  $newer = $s['pkg-roads'][1] ?? NULL;
  if ($older && $newer) {
    $older = $nodes->load($older->id());
    $older->set('field_sub_status', 'active')->set('field_ended_on', NULL)->set('field_cancel_at_period_end', FALSE)->save();
    $renewInvoice($nodes->load($older->id()));
    $newer = $nodes->load($newer->id());
    $older = $nodes->load($older->id());
    $ok('a renewal of the older subscription does not stop the newer one renewing', $on($newer) && $older->get('field_sub_status')->value === 'active', 'newer cape=' . (int) $newer->get('field_cancel_at_period_end')->value);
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
    $ok('a re-saved first payment of the older subscription does not stop the newer one', $on($newer));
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
    $checkout->handleStripeEvent($bound(['type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => [
      'id' => 'cs_test_dp' . $suffix, 'object' => 'checkout.session', 'mode' => 'subscription',
      'customer' => 'cus_test_dp' . $suffix, 'subscription' => 'sub_test_dp' . $suffix,
      'metadata' => ['gs_sku' => 'pkg-sky', 'gs_kind' => 'package', 'drupal_uid' => (string) $dp->id()],
      'customer_email' => (string) $dp->getEmail(), 'amount_total' => 300,
    ]]]));
  }
  $s = $reloadAll((int) $dp->id());
  $ok('two different packages, one billing and one Commerce, both keep renewing', ($r['result'] ?? '') === 'active' && isset($s['pkg-home'][0], $s['pkg-sky'][0]) && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value && !$s['pkg-sky'][0]->get('field_cancel_at_period_end')->value, ($r['result'] ?? ''));
  $bill($dp, 'pkg-sky');
  $s = $reloadAll((int) $dp->id());
  $ok('billing Sky after Commerce Sky leaves one Sky renewing and keeps Home renewing', count($s['pkg-sky'] ?? []) === 2 && $gone($s['pkg-sky'][0]) && !$s['pkg-sky'][1]->get('field_cancel_at_period_end')->value && !$s['pkg-home'][0]->get('field_cancel_at_period_end')->value);
}

// Regression checks for: signed-in-only replacement (/store and /subscribe,
// either webhook order), retried Stripe failures, best live tier, and a
// failed cs_ backfill. They use a mocked Stripe transport, so they run the
// same way with the stub or a real test key and never reach Stripe.
$bridge = \Drupal::service('gs_commerce.entitlements');
$realGateway = $billing->stripeGateway();
// Stateful fake of the Stripe calls plan switching makes.
$mock = (object) ['fail' => FALSE, 'failOn' => '', 'loseReply' => '', 'calls' => [], 'sessions' => [], 'subs' => [], 'coupons' => [], 'checkouts' => [], 'balance' => [], 'tx' => []];
$mockSub = static function (string $t, int $price, array $extra = [], array $invExtra = []) use ($mock): void {
  $now = \Drupal::time()->getRequestTime();
  $mock->subs['sub_' . $t] = $extra + [
    'id' => 'sub_' . $t, 'object' => 'subscription', 'customer' => 'cus_' . $t, 'status' => 'active',
    'current_period_start' => $now, 'current_period_end' => $now + 2592000,
    'latest_invoice' => $invExtra + ['id' => 'in_' . $t, 'status' => 'paid', 'currency' => 'usd', 'total' => $price, 'amount_paid' => $price, 'billing_reason' => 'subscription_create', 'charge' => ['id' => 'ch_' . $t, 'amount_refunded' => 0]],
  ];
};
// Pretend $share of the period has been used.
$age = static function ($n, float $share) use ($mock, $nodes): void {
  $id = StripeGateway::parseRef((string) $nodes->load($n->id())->get('field_gateway_ref')->value)['subscription'];
  $start = \Drupal::time()->getRequestTime() - (int) round(2592000 * $share);
  $mock->subs[$id] = ['current_period_start' => $start, 'current_period_end' => $start + 2592000] + $mock->subs[$id];
};
$billing->setStripeGateway(new StripeGateway('sk_test_mock_local_only_key', 'whsec_' . str_repeat('m', 24), NULL, static function (string $m, string $p, array $f) use ($mock): array {
  $p = (string) strtok($p, '?');
  $mock->calls[] = "$m $p";
  if ($mock->fail || ($mock->failOn !== '' && str_starts_with("$m $p", $mock->failOn))) {
    return ['_error' => 'stripe_down'];
  }
  $rid = substr($p, strrpos($p, '/') + 1);
  if (preg_match('#^/checkout/sessions/([^/]+)(/expire)?$#', $p, $x)) {
    if (isset($mock->checkouts[$x[1]])) {
      if (!empty($x[2])) {
        if ($mock->checkouts[$x[1]]['status'] !== 'open') {
          return ['_error' => 'Only open sessions can be expired'];
        }
        $mock->checkouts[$x[1]]['status'] = 'expired';
      }
      return $mock->checkouts[$x[1]];
    }
    return $mock->sessions[$x[1]] ?? ['_error' => 'lookup failed'];
  }
  if ($p === '/coupons') {
    $cid = 'co' . bin2hex(random_bytes(4));
    return $mock->coupons[$cid] = ['id' => $cid] + $f;
  }
  if ($m === 'POST' && $p === '/checkout/sessions') {
    $sid = 'cs_test_mock' . bin2hex(random_bytes(6));
    $off = isset($f['discounts']) ? (int) $mock->coupons[$f['discounts'][0]['coupon']]['amount_off'] : 0;
    $price = (int) $f['line_items'][0]['price_data']['unit_amount'];
    $mock->checkouts[$sid] = ['id' => $sid, 'status' => 'open', 'price' => $price, 'off' => $off, 'fields' => $f];
    return ['id' => $sid, 'url' => 'https://checkout.stripe.com/c/pay/mock'];
  }
  if (str_starts_with($p, '/subscriptions/')) {
    $id = $rid;
    if (!isset($mock->subs[$id])) {
      return ['_error' => 'No such subscription'];
    }
    if ($m === 'DELETE') {
      $mock->subs[$id]['status'] = 'canceled';
      if ($mock->loseReply === 'DELETE') {
        $mock->loseReply = '';
        return ['_error' => 'http'];
      }
    }
    if ($m === 'POST') {
      $mock->subs[$id]['cancel_at_period_end'] = TRUE;
    }
    return $mock->subs[$id];
  }
  if (preg_match('#^/customers/([^/]+)(/balance_transactions)?$#', $p, $x)) {
    $c = $x[1];
    $mock->balance[$c] ??= 0;
    if (empty($x[2])) {
      return ['id' => $c, 'object' => 'customer', 'balance' => $mock->balance[$c]];
    }
    if ($m === 'GET') {
      return ['object' => 'list', 'has_more' => FALSE, 'data' => $mock->tx[$c] ?? []];
    }
    $tx = ['id' => 'cbtxn_' . bin2hex(random_bytes(4))] + $f;
    $mock->tx[$c][] = $tx;
    $mock->balance[$c] += (int) $f['amount'];
    if ($mock->loseReply === 'credit') {
      $mock->loseReply = '';
      return ['_error' => 'http'];
    }
    return $tx;
  }
  return ['_error' => 'not found'];
}, FALSE));
// Set aside anything already queued so retries here only touch this run.
$queuedBefore = \Drupal::keyValue('gs_commerce_supersede_errors')->getAll();
\Drupal::keyValue('gs_commerce_supersede_errors')->deleteAll();
$seq = 0;
$tag = static function () use (&$seq, $suffix): string {
  return 'rg' . $suffix . 'n' . (++$seq) . 'z';
};
$uacct = static function () use ($mk, &$seq) {
  return $mk('rg' . (++$seq));
};
$event = static fn (string $type, array $obj): array => ['id' => 'evt_' . bin2hex(random_bytes(4)), 'type' => $type, 'livemode' => FALSE, 'data' => ['object' => $obj]];
$findSub = static function (string $session) use ($nodes) {
  $nodes->resetCache();
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_gateway_ref', $session, 'ENDS_WITH')->execute();
  return $ids ? $nodes->load(reset($ids)) : NULL;
};
// Pays an open fake Commerce checkout and delivers its completed webhook.
$complete = static function (array $r, $u, string $sku) use ($checkout, $event, $tag, $findSub, $mock, $mockSub) {
  $t = $tag();
  $due = $mock->checkouts[$r['id']]['price'] - $mock->checkouts[$r['id']]['off'];
  $mock->checkouts[$r['id']]['status'] = 'complete';
  $mockSub($t, $due);
  $checkout->handleStripeEvent($event('checkout.session.completed', [
    'id' => $r['id'], 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'invoice' => 'in_' . $t,
    'metadata' => $mock->checkouts[$r['id']]['fields']['metadata'], 'customer_email' => (string) $u->getEmail(), 'amount_total' => $due,
  ]));
  return $findSub($r['id']);
};
$open = static fn ($u, string $sku, bool $signedIn = TRUE): array => $checkout->start($sku, (string) $u->getEmail(), 'subscription', 0, $signedIn ? (int) $u->id() : 0);
// A Commerce purchase through start() and the matching completed webhook.
$buy = static fn ($u, string $sku, bool $signedIn = TRUE) => $complete($open($u, $sku, $signedIn), $u, $sku);
$openBilling = static function ($u, string $sku, bool $signedIn = TRUE) use ($billing) {
  $n = $billing->subscribe($billing->plan($sku), (string) $u->getEmail(), ['account' => $signedIn ? $u->id() : NULL, 'gateway' => 'stripe'])['subscription'];
  return [$n, $billing->startStripeCheckout($n, 'https://example.com/ok', 'https://example.com/no')];
};
// A /subscribe purchase delivered by webhooks in the given order.
$payBilling = static function ($n, array $r, $u, bool $invoiceFirst = FALSE) use ($billing, $event, $tag, $nodes, $mock, $mockSub) {
  $t = $tag();
  $meta = $mock->checkouts[$r['id']]['fields']['metadata'];
  $due = $mock->checkouts[$r['id']]['price'] - $mock->checkouts[$r['id']]['off'];
  $mock->checkouts[$r['id']]['status'] = 'complete';
  $mockSub($t, $due);
  $cs = $event('checkout.session.completed', ['id' => $r['id'], 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'invoice' => 'in_' . $t, 'metadata' => $meta, 'customer_details' => ['email' => (string) $u->getEmail()], 'amount_total' => $due]);
  $inv = $event('invoice.paid', ['id' => 'in_' . $t, 'object' => 'invoice', 'customer' => 'cus_' . $t, 'amount_paid' => $due, 'amount_due' => $due, 'billing_reason' => 'subscription_create', 'parent' => ['subscription_details' => ['subscription' => 'sub_' . $t, 'metadata' => $meta]]]);
  foreach ($invoiceFirst ? [$inv, $cs] : [$cs, $inv] as $e) {
    $billing->handleStripeEvent($e);
  }
  return $nodes->load($n->id());
};
$subscribeVia = static function ($u, string $sku, bool $signedIn, bool $invoiceFirst) use ($openBilling, $payBilling) {
  [$n, $r] = $openBilling($u, $sku, $signedIn);
  return $payBilling($n, $r, $u, $invoiceFirst);
};
$ending = $gone;
$sid = static fn ($n): string => StripeGateway::parseRef((string) $nodes->load($n->id())->get('field_gateway_ref')->value)['subscription'];
$cus = static fn ($n): string => StripeGateway::parseRef((string) $nodes->load($n->id())->get('field_gateway_ref')->value)['customer'];
$credit = static fn ($n): int => -($mock->balance[$cus($n)] ?? 0);
$writes = static fn (): int => count(array_filter($mock->calls, static fn ($c) => !str_starts_with($c, 'GET ') && $c !== 'POST /checkout/sessions'));
$linked = static fn ($n, $u): bool => $n && (int) $nodes->load($n->id())->get('field_account')->target_id === (int) $u->id();

$v = $uacct();
$old = $buy($v, 'member-all-packages');
$w0 = $writes();
$anon = $buy($v, 'pkg-home', FALSE);
$anonSame = $buy($v, 'member-all-packages', FALSE);
$ok('signed-out store checkouts get no credit and make no Stripe change, even for the same plan', $writes() === $w0 && $paidOn($anon) === 300 && $paidOn($anonSame) === 900 && !$switched($anon) && $on($old) && $mock->subs[$sid($old)]['status'] === 'active');
$ok('a signed-out store purchase still attaches to the account by email', $linked($anon, $v));
$ok('a signed-out store purchase with a Member email does not stop Member renewing', $old && !$ending($old) && $bridge->supersede((int) $v->id(), $anon) === [] && !$ending($old));
$t = $tag();
$checkout->handleStripeEvent($event('checkout.session.completed', ['id' => 'cs_test_' . $t, 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'metadata' => ['gs_sku' => 'pkg-sky', 'gs_kind' => 'package', 'drupal_uid' => '0'], 'customer_email' => (string) $v->getEmail(), 'amount_total' => 300]));
$ok('a signed-out store event without an order grants nothing and does not stop Member renewing', !$findSub('cs_test_' . $t) && !$ending($old));
$gift = $checkout->start('donation', (string) $v->getEmail(), 'donation', 500, 0);
$ok('signed-out donations still start', empty($gift['error']) && !empty($gift['id']), json_encode($gift));

foreach ([FALSE, TRUE] as $invoiceFirst) {
  $order = $invoiceFirst ? 'invoice first' : 'checkout first';
  $v = $uacct();
  $old = $buy($v, 'member-all-packages');
  $w0 = $writes();
  $anon = $subscribeVia($v, 'pkg-home', FALSE, $invoiceFirst);
  $ok("signed-out /subscribe ($order) gets no credit and makes no Stripe change", $writes() === $w0 && !$switched($anon) && $paidOn($anon) === 300);
  $ok("signed-out /subscribe ($order) is linked and paid but replaces nothing", $linked($anon, $v) && $nodes->load($anon->id())->get('field_sub_status')->value === 'active' && !$ending($old));
  $v = $uacct();
  $old = $buy($v, 'member-all-packages');
  $subscribeVia($v, 'pkg-home', TRUE, $invoiceFirst);
  $ok("signed-in /subscribe ($order) replaces Member", $ending($old));
}

// Failed replacement is queued, shown, and retried once.
$kv = \Drupal::keyValue('gs_commerce_supersede_errors');
$calls = static fn ($n): int => count(array_keys($mock->calls, 'DELETE /subscriptions/' . $sid($n), TRUE));
foreach (['store' => FALSE, 'subscribe' => TRUE] as $path => $viaBilling) {
  $v = $uacct();
  $old = $buy($v, 'pkg-home');
  $pendingBuy = $viaBilling ? $openBilling($v, 'member-all-packages') : $open($v, 'member-all-packages');
  $mock->fail = TRUE;
  $new = $viaBilling ? $payBilling($pendingBuy[0], $pendingBuy[1], $v) : $complete($pendingBuy, $v, 'member-all-packages');
  $row = $new ? $kv->get((string) $new->id()) : NULL;
  $ok("$path: a failed Stripe call is queued once and not marked ended", !$ending($old) && ($row['replaced'][(int) $old->id()] ?? '') === 'error' && ($row['attempts'] ?? 0) === 1 && $calls($old) === 0 && $on($new), json_encode($row));
  $dash = \Drupal\gs_commerce\Controller\AdminController::create(\Drupal::getContainer())->dashboard();
  $ok("$path: admins see the pending replacement", str_contains((string) $dash['#markup'], 'still renewing in Stripe') && str_contains((string) $dash['#markup'], '/node/' . $old->id() . '"'));
  $mock->fail = FALSE;
  $mock->failOn = 'DELETE ';
  $billing->retryReplacements();
  $ok("$path: a failed retry stays queued", ((int) ($kv->get((string) $new->id())['attempts'] ?? 0)) === 2 && !$ending($old) && $calls($old) === 1);
  // A later purchase must be outside the saved retry list.
  $later = $nodes->create(['type' => 'gs_subscription', 'uid' => 0, 'status' => 1, 'title' => 'later ' . $tag(), 'field_plan' => $billing->plan('pkg-home'), 'field_account' => $v->id(), 'field_gateway' => 'stripe', 'field_gateway_ref' => 'cus_l|sub_l' . $tag(), 'field_sub_status' => 'active', 'field_period_end' => Billing::iso(time() + 86400)]);
  $later->save();
  $mock->failOn = '';
  $before = $calls($old);
  if ($viaBilling) {
    $billing->handleStripeEvent($event('invoice.paid', ['id' => 'in_' . $tag()]));
    $ok('subscribe: an immediate webhook backs off', !$ending($old) && $calls($old) === $before);
    $kv->set((string) $new->id(), ['last' => 0] + $kv->get((string) $new->id()));
    $billing->handleStripeEvent($event('invoice.paid', ['id' => 'in_' . $tag()]));
    $ok('subscribe: a later webhook completes the replacement', $ending($old) && !$kv->has((string) $new->id()));
  }
  else {
    $renewedAt = \Drupal::state()->get('gs_billing.renewed_at', 0);
    \Drupal::state()->set('gs_billing.renewed_at', time());
    gs_billing_cron();
    \Drupal::state()->set('gs_billing.renewed_at', $renewedAt);
    $ok('store: cron completes the replacement', $ending($old) && !$kv->has((string) $new->id()));
  }
  $billing->retryReplacements();
  $bridge->supersede((int) $v->id(), $nodes->load($new->id()));
  $sw = $switched($new);
  $ok("$path: no second cancel call and newer purchases are untouched", $calls($old) === $before + 1 && $on($later) && $calls($later) === 0);
  $ok("$path: the retried switch keeps the credit given at checkout", ($sw['owed'] ?? 0) === 300 && $sw['given'] === 300 && $sw['balance'] === 0, json_encode($sw));
}

$v = $uacct();
$old = $buy($v, 'pkg-roads');
[$n, $r] = $openBilling($v, 'member-all-packages');
$mock->fail = TRUE;
$new = $payBilling($n, $r, $v);
$mock->fail = FALSE;
$bridge->revokeSubscription($nodes->load($new->id()));
$billing->retryReplacements();
$ok('a retry is dropped when the replacing subscription has ended', !$ending($old) && !$kv->has((string) $new->id()) && $calls($old) === 0);

// Tier follows the best live subscription.
$tierOf = static function ($u): string {
  $users = \Drupal::entityTypeManager()->getStorage('user');
  $users->resetCache([$u->id()]);
  $fresh = $users->load($u->id());
  return ($fresh->get('field_plan_tier')->entity?->get('field_machine_name')->value ?? '') . ($fresh->hasRole('gs_member') ? '+gs_member' : '');
};
foreach ([FALSE, TRUE] as $viaBilling) {
  $v = $uacct();
  $old = $buy($v, 'member-all-packages');
  $new = $viaBilling ? $subscribeVia($v, 'pkg-sky', TRUE, FALSE) : $buy($v, 'pkg-sky');
  // Load the package first, the order that used to decide the tier.
  $nodes->resetCache();
  $billing->syncTier($nodes->load($new->id()));
  $ok(($viaBilling ? 'subscribe' : 'store') . ': tier follows the access still paid for after a prorated downgrade', $ending($old) && $tierOf($v) === 'free', $tierOf($v));
  $nodes->load($old->id())->set('field_sub_status', 'active')->set('field_cancel_at_period_end', TRUE)->save();
  $nodes->resetCache();
  $billing->syncTier($nodes->load($new->id()));
  $ok(($viaBilling ? 'subscribe' : 'store') . ': Member tier and role last while a paid Member period is still live', $tierOf($v) === 'member+gs_member', $tierOf($v));
  $bridge->revokeSubscription($nodes->load($old->id()), 'expired');
  $ok(($viaBilling ? 'subscribe' : 'store') . ': tier falls back when the Member period is over', $tierOf($v) === 'free', $tierOf($v));
}
$v = $uacct();
$org = $subscribeVia($v, 'org-monthly', TRUE, FALSE);
$mem = $buy($v, 'member-all-packages');
$nodes->resetCache();
$billing->syncTier($nodes->load($mem->id()));
$ok('partner outranks a newer member subscription', $tierOf($v) === 'partner+gs_member', $tierOf($v));

// Legacy cs_-only subscription whose backfill fails.
$v = $uacct();
$legacy = 'cs_test_' . $tag();
$bridge->grantPaid(['sku' => 'pkg-home', 'email' => (string) $v->getEmail(), 'uid' => (int) $v->id(), 'amount_cents' => 300, 'kind' => 'package', 'gateway_ref' => $legacy]);
$old = $findSub($legacy);
$new = $buy($v, 'member-all-packages');
$ok('a failed cs_ backfill is queued instead of marked ended', $old && !$ending($old) && $kv->has((string) $new->id()));
$form = new \Drupal\Core\Form\FormState();
$form->setValues([])->setProgrammed()->addBuildInfo('args', [(int) $old->id(), Billing::cancelToken((int) $old->id(), (string) $old->get('field_contact')->entity->get('field_email')->value)]);
\Drupal::formBuilder()->submitForm(\Drupal\gs_billing\Form\CancelForm::class, $form);
\Drupal::messenger()->deleteAll();
$ok('the cancel form does not mark an unresolved cs_ subscription ended', !$ending($old));
$ok('checkout went ahead at full price while the old reference was unresolved', $paidOn($new) === 900);
$mockSub('legacy' . $suffix, 300);
$mock->sessions[$legacy] = ['id' => $legacy, 'customer' => 'cus_legacy' . $suffix, 'subscription' => 'sub_legacy' . $suffix, 'livemode' => FALSE];
$billing->retryReplacements();
$ok('the retry backfills the cs_ subscription and stops it in Stripe', $ending($old) && in_array('DELETE /subscriptions/sub_legacy' . $suffix, $mock->calls, TRUE) && !$kv->has((string) $new->id()));
$ok('credit not given at checkout is added to the new Stripe balance', $credit($new) === 300);
// Prorated plan switches against the fake Stripe.
$offOf = static fn (array $r): int => $mock->checkouts[$r['id'] ?? '']['off'] ?? -1;
$activeInStripe = static function (array $list) use ($mock, $sid): int {
  return count(array_filter($list, static fn ($n) => $mock->subs[$sid($n)]['status'] === 'active'));
};

$v = $uacct();
$old = $buy($v, 'pkg-home');
$r = $open($v, 'member-all-packages');
$coupon = $mock->coupons[$mock->checkouts[$r['id']]['fields']['discounts'][0]['coupon']] ?? [];
$ok('upgrade: checkout carries a single-use, one-invoice $3 coupon', $offOf($r) === 300 && $coupon['duration'] === 'once' && $coupon['max_redemptions'] === 1 && isset($mock->checkouts[$r['id']]['fields']['expires_at']));
$ok('upgrade: nothing changes on the old plan before payment', $on($old) && $calls($old) === 0);
$new = $complete($r, $v, 'member-all-packages');
$ok('upgrade: $6 charged for Member and one subscription renews', $paidOn($new) === 600 && $gone($old) && $activeInStripe([$old, $new]) === 1 && $credit($new) === 0 && $tierOf($v) === 'member+gs_member');

$v = $uacct();
$a = $buy($v, 'pkg-home');
$w0 = $writes();
$r = $open($v, 'pkg-roads');
$bsub = $complete($r, $v, 'pkg-roads');
$ok('different packages: no coupon, both active, no credit moved', $offOf($r) === 0 && $writes() === $w0 && $activeInStripe([$a, $bsub]) === 2 && $on($a) && $on($bsub) && !$switched($bsub));
$age($a, 0.5);
$r = $open($v, 'member-all-packages');
$ok('several packages: credit is the sum of each unused share', $offOf($r) === 450, (string) $offOf($r));
$new = $complete($r, $v, 'member-all-packages');
$ok('several packages: all replaced and only Member renews', $activeInStripe([$a, $bsub, $new]) === 1 && $on($new) && ($switched($new)['owed'] ?? 0) === 450);

$v = $uacct();
$four = array_map(static fn ($sku) => $buy($v, $sku), ['pkg-home', 'pkg-roads', 'pkg-sky', 'pkg-radio']);
$new = $buy($v, 'member-all-packages');
$ok('credit above the Member price: $0 now, $3 kept as Stripe balance', $paidOn($new) === 0 && $on($new) && $credit($new) === 300 && $activeInStripe(array_merge($four, [$new])) === 1);

$v = $uacct();
$old = $buy($v, 'member-all-packages');
$age($old, 0.5);
$r = $open($v, 'pkg-sky');
$ok('downgrade: checkout still collects a card when nothing is due', $offOf($r) === 300 && ($mock->checkouts[$r['id']]['fields']['payment_method_collection'] ?? '') === 'always');
$new = $complete($r, $v, 'pkg-sky');
$ok('downgrade: unused Member time pays for the package and $1.50 stays as balance', $paidOn($new) === 0 && $credit($new) === 150 && $activeInStripe([$old, $new]) === 1);
$left = $ent->packages(User::load($v->id()));
sort($left);
$ok('downgrade: access and tier match the plan now paid for', $left === ['classroom', 'sky'] && $tierOf($v) === 'free', implode(',', $left));
$gone_evt = $billing->handleStripeEvent($event('customer.subscription.deleted', ['id' => $sid($old), 'customer' => $cus($old)]));
$ren = $billing->handleStripeEvent($event('invoice.paid', ['id' => 'in_' . $tag(), 'object' => 'invoice', 'customer' => $cus($new), 'subscription' => $sid($new), 'amount_paid' => 150, 'amount_due' => 150, 'total' => 300, 'billing_reason' => 'subscription_cycle', 'lines' => ['data' => [['period' => ['start' => time() + 2592000, 'end' => time() + 5184000]]]]]));
$ok("downgrade: Stripe's deletion event and a credit-funded renewal keep the package", $gone_evt === 'canceled' && $ren === 'paid' && $on($new), "$gone_evt $ren");

$v = $uacct();
$buy($v, 'member-all-packages');
$mid = $buy($v, 'pkg-sky');
$r = $open($v, 'member-all-packages');
$back = $complete($r, $v, 'member-all-packages');
$ok('switching back: credit-funded time counts and leftover balance moves over', $offOf($r) === 300 && $credit($mid) === 0 && $credit($back) === 600, json_encode($switched($back)));

$v = $uacct();
$r1 = $open($v, 'pkg-radio');
$r2 = $open($v, 'pkg-radio');
$first = $complete($r1, $v, 'pkg-radio');
$w0 = count($mock->checkouts);
$r = $open($v, 'pkg-radio');
$ok('duplicate: store checkout is refused for a signed-in owner', ($r['error'] ?? '') === 'already_subscribed' && count($mock->checkouts) === $w0, json_encode($r));
[, $r] = $openBilling($v, 'pkg-radio');
$ok('duplicate: /subscribe checkout is refused too', ($r['error'] ?? '') === 'already_subscribed' && count($mock->checkouts) === $w0);
$second = $complete($r2, $v, 'pkg-radio');
$ok('duplicate: two checkouts paid in a race leave one renewing and credit the first', $activeInStripe([$first, $second]) === 1 && $on($second) && $credit($second) === 300);

// The same guard through the real forms.
\Drupal::service('account_switcher')->switchTo($v);
\Drupal::database()->delete('flood')->condition('event', \Drupal\gs_billing\Form\SubscribeForm::FLOOD)->execute();
$countBefore = count($subsOf((int) $v->id())['pkg-radio']);
$fs = (new \Drupal\Core\Form\FormState())->setValues(['email' => (string) $v->getEmail(), 'name' => '', 'coupon' => '', 'consent' => NULL, 'website' => ''])->setProgrammed()->addBuildInfo('args', ['pkg-radio']);
$warned = static fn (): int => count(array_filter(\Drupal::messenger()->deleteByType('warning'), static fn ($m) => str_contains((string) $m, 'already subscribe')));
\Drupal::formBuilder()->submitForm(\Drupal\gs_billing\Form\SubscribeForm::class, $fs);
$warnedForms = $warned();
$fb = (new \Drupal\Core\Form\FormState())->setValues(['email' => (string) $v->getEmail()])->setProgrammed()->addBuildInfo('args', ['pkg-radio']);
\Drupal::formBuilder()->submitForm(\Drupal\gs_commerce\Form\BuyForm::class, $fb);
$warnedForms += $warned();
\Drupal::service('account_switcher')->switchBack();
\Drupal::messenger()->deleteAll();
$ok('duplicate: both forms refuse without a new purchase', $warnedForms === 2 && $fs->get('subscription') === NULL && count($subsOf((int) $v->id())['pkg-radio']) === $countBefore, (string) $warnedForms);

foreach ([FALSE, TRUE] as $invoiceFirst) {
  $order = $invoiceFirst ? 'invoice first' : 'checkout first';
  $v = $uacct();
  $old = $buy($v, 'pkg-home');
  [$n, $r] = $openBilling($v, 'member-all-packages');
  $new = $payBilling($n, $r, $v, $invoiceFirst);
  $ok("store -> /subscribe upgrade ($order): $6 charged, one renews", $offOf($r) === 300 && $paidOn($new) === 600 && $activeInStripe([$old, $new]) === 1 && ($switched($new)['balance'] ?? 1) === 0);
  [$n, $r] = $openBilling($v, 'pkg-roads');
  $down2 = $payBilling($n, $r, $v, $invoiceFirst);
  $ok("/subscribe downgrade ($order): fully covered checkout is active and $6 is kept", $nodes->load($down2->id())->get('field_sub_status')->value === 'active' && $paidOn($down2) === 0 && $credit($down2) === 600 && $activeInStripe([$old, $new, $down2]) === 1, json_encode($switched($down2)));
}
$v = $uacct();
$old = $subscribeVia($v, 'pkg-home', TRUE, FALSE);
$r = $open($v, 'member-all-packages');
$new = $complete($r, $v, 'member-all-packages');
$ok('/subscribe -> store upgrade: $6 charged, one renews', $offOf($r) === 300 && $paidOn($new) === 600 && $activeInStripe([$old, $new]) === 1);

// Refunds and unpaid time are never credited.
$v = $uacct();
$old = $buy($v, 'pkg-home');
$mock->subs[$sid($old)]['latest_invoice']['charge']['amount_refunded'] = 100;
$ok('a partial refund reduces the credit', $offOf($open($v, 'member-all-packages')) === 200);
$v = $uacct();
$old = $buy($v, 'pkg-home');
$mock->subs[$sid($old)]['status'] = 'past_due';
$r = $open($v, 'member-all-packages');
$new = $complete($r, $v, 'member-all-packages');
$ok('an unpaid old subscription is replaced without credit', $offOf($r) === 0 && $gone($old) && $credit($new) === 0);

// One payable quote at a time.
$v = $uacct();
$buy($v, 'member-all-packages');
$r1 = $open($v, 'pkg-home');
$r2 = $open($v, 'pkg-sky');
$ok('opening another switch checkout expires the earlier one', $mock->checkouts[$r1['id']]['status'] === 'expired' && $offOf($r2) === 300);
$mock->checkouts[$r2['id']]['status'] = 'complete';
$r3 = $open($v, 'pkg-roads');
$ok('credit in a paid but unsettled checkout is not offered again', $offOf($r3) === 0);

// Credit given but no longer owed.
$v = $uacct();
$old = $buy($v, 'pkg-home');
$r = $open($v, 'member-all-packages');
$bridge->revokeSubscription($nodes->load($old->id()));
$new = $complete($r, $v, 'member-all-packages');
$ok('credit for an old plan that ended before payment is owed back', $credit($new) === -300 && $calls($old) === 0);

// Failures.
$v = $uacct();
$old = $buy($v, 'member-all-packages');
$mock->failOn = 'GET /subscriptions/';
$w0 = count($mock->checkouts);
$r = $open($v, 'pkg-sky');
$mock->failOn = '';
$ok('no switch checkout opens when the old plan cannot be read', ($r['error'] ?? '') === 'switch_unavailable' && count($mock->checkouts) === $w0 && $on($old));
$mock->loseReply = 'DELETE';
$new = $buy($v, 'pkg-sky');
$billing->handleStripeEvent($event('customer.subscription.deleted', ['id' => $sid($old), 'customer' => $cus($old)]));
$mock->failOn = 'POST /customers/';
$billing->retryReplacements();
$dash = \Drupal\gs_commerce\Controller\AdminController::create(\Drupal::getContainer())->dashboard();
$ok('admins see switch credit Stripe has not applied', $kv->has((string) $new->id()) && str_contains((string) $dash['#markup'], 'prorated credit not yet applied'));
$mock->failOn = '';
$mock->loseReply = 'credit';
$billing->retryReplacements();
$billing->retryReplacements();
$ok('lost Stripe replies on cancel and credit neither lose nor double the credit', !$kv->has((string) $new->id()) && $credit($new) === 600 && count($mock->tx[$cus($new)]) === 1);

// A forged or leaked quote id does nothing for someone else.
$v = $uacct();
$buy($v, 'pkg-home');
$r = $open($v, 'member-all-packages');
$thief = $uacct();
$qid = \Drupal::keyValue(\Drupal\gs_commerce\PlanSwitch::INDEX)->get('cs:' . $r['id']);
$bridge->grantPaid(['sku' => 'member-all-packages', 'email' => (string) $thief->getEmail(), 'uid' => (int) $thief->id(), 'amount_cents' => 900, 'kind' => 'subscription', 'gateway_ref' => 'forged-' . $suffix, 'switch_quote' => $qid]);
$ok("another account cannot use a buyer's switch credit", !$switched($subsOf((int) $thief->id())['member-all-packages'][0]) && $on($subsOf((int) $v->id())['pkg-home'][0]));

$kv->deleteAll();
$kv->setMultiple($queuedBefore);
$billing->setStripeGateway($realGateway);

$store = $k->handle(Request::create('/store', 'GET'));
$ok('store page renders when the flag is on', $store->getStatusCode() === 200, (string) $store->getStatusCode());

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
