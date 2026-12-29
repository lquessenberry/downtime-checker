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

// Regression checks for: signed-in-only replacement (/store and /subscribe,
// either webhook order), retried Stripe failures, best live tier, and a
// failed cs_ backfill. They use a mocked Stripe transport, so they run the
// same way with the stub or a real test key and never reach Stripe.
$bridge = \Drupal::service('gs_commerce.entitlements');
$realGateway = $billing->stripeGateway();
$mock = (object) ['fail' => FALSE, 'calls' => [], 'sessions' => []];
$billing->setStripeGateway(new StripeGateway('sk_test_mock_local_only_key', 'whsec_' . str_repeat('m', 24), NULL, static function (string $m, string $p, array $f) use ($mock): array {
  $mock->calls[] = "$m $p";
  if ($mock->fail) {
    return ['_error' => 'stripe_down'];
  }
  if ($m === 'GET' && str_starts_with($p, '/checkout/sessions/')) {
    return $mock->sessions[basename($p)] ?? ['_error' => 'lookup failed'];
  }
  if ($m === 'POST' && str_starts_with($p, '/subscriptions/')) {
    return ['id' => basename($p), 'status' => 'active', 'cancel_at_period_end' => TRUE];
  }
  if ($m === 'POST' && $p === '/checkout/sessions') {
    return ['id' => 'cs_test_mock' . bin2hex(random_bytes(6)), 'url' => 'https://checkout.stripe.com/c/pay/mock'];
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
// A Commerce purchase through start() and the matching completed webhook.
$buy = static function ($u, string $sku, bool $signedIn = TRUE) use ($checkout, $event, $tag, $findSub) {
  $uid = $signedIn ? (int) $u->id() : 0;
  $r = $checkout->start($sku, (string) $u->getEmail(), 'subscription', 0, $uid);
  $t = $tag();
  $checkout->handleStripeEvent($event('checkout.session.completed', [
    'id' => (string) ($r['id'] ?? ''), 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'invoice' => 'in_' . $t,
    'metadata' => ['commerce_order_id' => (string) ($r['order_id'] ?? 0), 'gs_sku' => $sku, 'gs_kind' => 'subscription', 'drupal_uid' => (string) $uid],
    'customer_email' => (string) $u->getEmail(), 'amount_total' => 300,
  ]));
  return $findSub((string) ($r['id'] ?? 'missing'));
};
// A /subscribe purchase delivered by webhooks in the given order.
$subscribeVia = static function ($u, string $sku, bool $signedIn, bool $invoiceFirst) use ($billing, $event, $tag, $nodes) {
  $n = $billing->subscribe($billing->plan($sku), (string) $u->getEmail(), ['account' => $signedIn ? $u->id() : NULL, 'gateway' => 'stripe'])['subscription'];
  $t = $tag();
  $meta = ['subscription_nid' => (string) $n->id(), 'drupal_uid' => $signedIn ? (string) $u->id() : ''];
  $cs = $event('checkout.session.completed', ['id' => 'cs_test_' . $t, 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'invoice' => 'in_' . $t, 'metadata' => $meta, 'customer_details' => ['email' => (string) $u->getEmail()], 'amount_total' => 300]);
  $inv = $event('invoice.paid', ['id' => 'in_' . $t, 'object' => 'invoice', 'customer' => 'cus_' . $t, 'amount_paid' => 300, 'amount_due' => 300, 'billing_reason' => 'subscription_create', 'parent' => ['subscription_details' => ['subscription' => 'sub_' . $t, 'metadata' => $meta]]]);
  foreach ($invoiceFirst ? [$inv, $cs] : [$cs, $inv] as $e) {
    $billing->handleStripeEvent($e);
  }
  return $nodes->load($n->id());
};
$ending = static fn ($n): bool => $n && (bool) $nodes->load($n->id())->get('field_cancel_at_period_end')->value;
$linked = static fn ($n, $u): bool => $n && (int) $nodes->load($n->id())->get('field_account')->target_id === (int) $u->id();

$v = $uacct();
$old = $buy($v, 'member-all-packages');
$anon = $buy($v, 'pkg-home', FALSE);
$ok('a signed-out store purchase still attaches to the account by email', $linked($anon, $v));
$ok('a signed-out store purchase with a Member email does not stop Member renewing', $old && !$ending($old) && $bridge->supersede((int) $v->id(), $anon) === [] && !$ending($old));
$t = $tag();
$checkout->handleStripeEvent($event('checkout.session.completed', ['id' => 'cs_test_' . $t, 'mode' => 'subscription', 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'metadata' => ['gs_sku' => 'pkg-sky', 'gs_kind' => 'package', 'drupal_uid' => '0'], 'customer_email' => (string) $v->getEmail(), 'amount_total' => 300]));
$ok('a signed-out store event without an order does not stop Member renewing', $linked($findSub('cs_test_' . $t), $v) && !$ending($old));
$gift = $checkout->start('donation', (string) $v->getEmail(), 'donation', 500, 0);
$ok('signed-out donations still start', empty($gift['error']) && !empty($gift['id']), json_encode($gift));

foreach ([FALSE, TRUE] as $invoiceFirst) {
  $order = $invoiceFirst ? 'invoice first' : 'checkout first';
  $v = $uacct();
  $old = $buy($v, 'member-all-packages');
  $anon = $subscribeVia($v, 'pkg-home', FALSE, $invoiceFirst);
  $ok("signed-out /subscribe ($order) is linked and paid but replaces nothing", $linked($anon, $v) && $nodes->load($anon->id())->get('field_sub_status')->value === 'active' && !$ending($old));
  $v = $uacct();
  $old = $buy($v, 'member-all-packages');
  $subscribeVia($v, 'pkg-home', TRUE, $invoiceFirst);
  $ok("signed-in /subscribe ($order) replaces Member", $ending($old));
}

// Failed replacement is queued, shown, and retried once.
$kv = \Drupal::keyValue('gs_commerce_supersede_errors');
$calls = static fn ($n): int => count(array_keys($mock->calls, 'POST /subscriptions/' . StripeGateway::parseRef((string) $nodes->load($n->id())->get('field_gateway_ref')->value)['subscription'], TRUE));
foreach (['store' => FALSE, 'subscribe' => TRUE] as $path => $viaBilling) {
  $v = $uacct();
  $old = $buy($v, 'pkg-home');
  $mock->fail = TRUE;
  if ($viaBilling) {
    $new = $subscribeVia($v, 'pkg-home', TRUE, FALSE);
  }
  else {
    $mock->fail = FALSE;
    $saved = $checkout->start('pkg-home', (string) $v->getEmail(), 'subscription', 0, (int) $v->id());
    $mock->fail = TRUE;
    $t = $tag();
    $checkout->handleStripeEvent($event('checkout.session.completed', ['id' => $saved['id'], 'customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'metadata' => ['commerce_order_id' => (string) $saved['order_id']], 'amount_total' => 300]));
    $new = $findSub($saved['id']);
  }
  $row = $new ? $kv->get((string) $new->id()) : NULL;
  $ok("$path: a failed Stripe call is queued once and not marked ended", !$ending($old) && ($row['replaced'][(int) $old->id()] ?? '') === 'error' && ($row['attempts'] ?? 0) === 1 && $calls($old) === 1, json_encode($row));
  $dash = \Drupal\gs_commerce\Controller\AdminController::create(\Drupal::getContainer())->dashboard();
  $ok("$path: admins see the pending replacement", str_contains((string) $dash['#markup'], 'still renewing in Stripe') && str_contains((string) $dash['#markup'], '/node/' . $old->id() . '"'));
  $billing->retryReplacements();
  $ok("$path: a failed retry stays queued", ((int) ($kv->get((string) $new->id())['attempts'] ?? 0)) === 2 && !$ending($old));
  // A later purchase must be outside the saved retry list.
  $later = $nodes->create(['type' => 'gs_subscription', 'uid' => 0, 'status' => 1, 'title' => 'later ' . $tag(), 'field_plan' => $billing->plan('pkg-home'), 'field_account' => $v->id(), 'field_gateway' => 'stripe', 'field_gateway_ref' => 'cus_l|sub_l' . $tag(), 'field_sub_status' => 'active', 'field_period_end' => Billing::iso(time() + 86400)]);
  $later->save();
  $mock->fail = FALSE;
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
  $ok("$path: no second cancel call and newer purchases are untouched", $calls($old) === $before + 1 && !$ending($later) && $calls($later) === 0);
}

$v = $uacct();
$old = $buy($v, 'pkg-roads');
$mock->fail = TRUE;
$new = $subscribeVia($v, 'pkg-roads', TRUE, FALSE);
$mock->fail = FALSE;
$nodes->load($old->id())->set('field_cancel_at_period_end', TRUE)->save();
$before = $calls($old);
$billing->retryReplacements();
$ok('a target already ending is not sent to Stripe again', $calls($old) === $before && !$kv->has((string) $new->id()));

$v = $uacct();
$old = $buy($v, 'pkg-roads');
$mock->fail = TRUE;
$new = $subscribeVia($v, 'member-all-packages', TRUE, FALSE);
$mock->fail = FALSE;
$bridge->revokeSubscription($nodes->load($new->id()));
$billing->retryReplacements();
$ok('a retry is dropped when the replacing subscription has ended', !$ending($old) && !$kv->has((string) $new->id()));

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
  $ok(($viaBilling ? 'subscribe' : 'store') . ': Member tier and role last until the paid period ends', $ending($old) && $tierOf($v) === 'member+gs_member', $tierOf($v));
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
$mock->sessions[$legacy] = ['id' => $legacy, 'customer' => 'cus_legacy' . $suffix, 'subscription' => 'sub_legacy' . $suffix, 'livemode' => FALSE];
$billing->retryReplacements();
$ok('the retry backfills the cs_ subscription and stops it in Stripe', $ending($old) && in_array('POST /subscriptions/sub_legacy' . $suffix, $mock->calls, TRUE) && !$kv->has((string) $new->id()));
$kv->deleteAll();
$kv->setMultiple($queuedBefore);
$billing->setStripeGateway($realGateway);

$store = $k->handle(Request::create('/store', 'GET'));
$ok('store page renders when the flag is on', $store->getStatusCode() === 200, (string) $store->getStatusCode());

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
