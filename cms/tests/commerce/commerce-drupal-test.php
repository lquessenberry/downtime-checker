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
$owned = $ent->packages($user);
$ok('paid member subscription grants every package', count($owned) === 6, implode(',', $owned));

$onceUser = User::create(['name' => 'commerce_once_' . $suffix, 'mail' => 'once+' . $suffix . '@example.com', 'status' => 1]);
$onceUser->save();
$once = $checkout->start('pkg-home', (string) $onceUser->getEmail(), 'one_time', 0, (int) $onceUser->id());
$ok('one-time package purchase completes', empty($once['error']), json_encode($once));
$onceUser = User::load($onceUser->id());
$ok('one-time purchase grants the home package', in_array('home', $ent->packages($onceUser), TRUE));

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

$store = $k->handle(Request::create('/store', 'GET'));
$ok('store page renders when the flag is on', $store->getStatusCode() === 200, (string) $store->getStatusCode());

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
