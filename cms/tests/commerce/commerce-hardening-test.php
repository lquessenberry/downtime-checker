<?php

/**
 * @file
 * Regression checks: Checkout session binding, no stored gateway secrets,
 * and the closed native Commerce storefront.
 *
 * Run from cms/ on a throwaway site with gs_commerce installed:
 *   GS_COMMERCE_ENABLED=1 vendor/bin/drush php:script tests/commerce/commerce-hardening-test.php
 * Uses a mocked Stripe transport and never reaches Stripe.
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\Core\Site\Settings;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_commerce\GatewaySecrets;
use Drupal\gs_commerce\StoreCopy;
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

$etm = \Drupal::entityTypeManager();
$nodes = $etm->getStorage('node');
$orders = $etm->getStorage('commerce_order');
$billing = \Drupal::service('gs_billing.billing');
$checkout = \Drupal::service('gs_commerce.checkout');
$installer = \Drupal::service('gs_commerce.installer');
$installer->enableStack();
$sfx = bin2hex(random_bytes(3));
$n = 0;
$tag = static function () use (&$n, $sfx): string {
  return 'hd' . $sfx . 'n' . (++$n) . 'z';
};
$mk = static function () use ($tag): User {
  $t = $tag();
  $u = User::create(['name' => $t, 'mail' => "$t@example.com", 'status' => 1]);
  $u->save();
  return $u;
};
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

$event = static fn (string $type, array $obj): array => ['id' => 'evt_' . bin2hex(random_bytes(4)), 'type' => $type, 'livemode' => FALSE, 'data' => ['object' => $obj]];
$findSub = static function (string $session) use ($nodes) {
  $nodes->resetCache();
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_gateway_ref', $session, 'ENDS_WITH')->execute();
  return $ids ? $nodes->load(reset($ids)) : NULL;
};
$status = static fn ($s): string => $s ? (string) $nodes->loadUnchanged($s->id())->get('field_sub_status')->value : '';
$state = static fn (int $id): string => (string) $orders->loadUnchanged($id)->getState()->getId();
$open = static fn ($u, string $sku, string $kind = 'subscription', int $cents = 0, bool $in = TRUE): array => $checkout->start($sku, (string) $u->getEmail(), $kind, $cents, $in ? (int) $u->id() : 0);
// The completed session Stripe would send for a checkout this site opened.
$paid = static function (array $r, $u) use ($mock, $mockSub, $tag): array {
  $c = $mock->checkouts[$r['id']];
  $due = $c['price'] - $c['off'];
  $mock->checkouts[$r['id']]['status'] = 'complete';
  $t = $tag();
  $o = ['id' => $r['id'], 'object' => 'checkout.session', 'mode' => $c['fields']['mode'], 'status' => 'complete', 'payment_status' => 'paid',
    'client_reference_id' => $c['fields']['client_reference_id'], 'metadata' => $c['fields']['metadata'],
    'customer_email' => (string) $u->getEmail(), 'customer_details' => ['email' => (string) $u->getEmail()], 'amount_total' => $due];
  if ($o['mode'] === 'payment') {
    return $o + ['payment_intent' => 'pi_' . $t];
  }
  $mockSub($t, $due);
  return $o + ['customer' => 'cus_' . $t, 'subscription' => 'sub_' . $t, 'invoice' => 'in_' . $t];
};
$send = static fn (array $o): string => $checkout->handleStripeEvent($event('checkout.session.completed', $o));

// 1. Commerce checkout binding.
$buyer = $mk();
$other = $mk();
$r = $open($buyer, 'pkg-home');
$good = $paid($r, $buyer);
$oid = (int) $r['order_id'];
$with = static fn (array $meta): array => ['metadata' => $meta + $good['metadata']] + $good;
$noUid = $good;
unset($noUid['metadata']['drupal_uid']);
$noOrder = $good;
unset($noOrder['metadata']['commerce_order_id']);
$noId = $good;
unset($noId['id']);
$cases = [
  'a foreign session reusing the order id' => ['id' => 'cs_test_foreign' . $sfx] + $good,
  'a session without an id' => $noId + ['payment_intent' => 'pi_x' . $sfx],
  'a session without an order id' => $noOrder,
  'an unknown order id' => $with(['commerce_order_id' => '99999999']),
  'a malformed order id' => $with(['commerce_order_id' => $oid . 'abc']),
  'another user id' => $with(['drupal_uid' => (string) $other->id()]),
  'a signed-out user id on a signed-in order' => $with(['drupal_uid' => '0']),
  'a missing user id' => $noUid,
  'another client reference' => ['client_reference_id' => 'commerce-' . ($oid + 1)] + $good,
  'another product' => $with(['gs_sku' => 'member-all-packages']),
];
foreach ($cases as $name => $o) {
  $res = $send($o);
  $ok("$name is rejected", $res === 'rejected', $res);
}
$ok('rejected sessions leave the order open and grant nothing', $state($oid) === 'draft' && !$findSub($r['id']) && !$findSub('cs_test_foreign' . $sfx));

$stores = $etm->getStorage('commerce_store')->loadMultiple();
$bare = \Drupal\commerce_order\Entity\Order::create(['type' => 'default', 'store_id' => reset($stores)->id(), 'uid' => $buyer->id(), 'state' => 'draft']);
$bare->set('data', ['offer' => ['sku' => 'pkg-home', 'kind' => 'package', 'price_cents' => 300], 'email' => (string) $buyer->getEmail(), 'uid' => (int) $buyer->id()]);
$bare->save();
$ok('an order with no stored session cannot be completed', $send(['id' => 'cs_test_bare' . $sfx, 'client_reference_id' => 'commerce-' . $bare->id()] + $with(['commerce_order_id' => (string) $bare->id()])) === 'rejected');

$res = $send($good);
$first = $findSub($r['id']);
$ok('the matching session completes the purchase', $res === 'granted' && $state($oid) === 'completed' && $status($first) === 'active' && (int) $first->get('field_account')->target_id === (int) $buyer->id(), $res);
$ok('a replay is idempotent', $send($good) === 'duplicate' && (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $buyer->id())->count()->execute() === 1);

$up = $open($buyer, 'member-all-packages');
$res = $send($paid($up, $buyer));
$member = $findSub($up['id']);
$ok('an upgrade still applies', $res === 'granted' && $mock->checkouts[$up['id']]['off'] > 0 && $status($member) === 'active' && $status($first) === 'canceled', $res);
$down = $open($buyer, 'pkg-sky');
$o = ['payment_status' => 'no_payment_required'] + $paid($down, $buyer);
$res = $send($o);
$ok('a $0 downgrade still applies', $res === 'granted' && $o['amount_total'] === 0 && $status($findSub($down['id'])) === 'active' && $status($member) === 'canceled', $res);

$once = $open($other, 'pkg-home', 'one_time');
$res = $send($paid($once, $other));
$ok('a one-time purchase still applies', $res === 'granted', $res);
$gift = $open($other, 'donation', 'donation', 500, FALSE);
$o = $paid($gift, $other);
$res = $send($o);
$ok('a donation still applies once', $res !== 'rejected' && $state((int) $gift['order_id']) === 'completed' && $send($o) === 'duplicate', $res);
$guest = $mk();
$g = $open($guest, 'pkg-roads', 'subscription', 0, FALSE);
$o = $paid($g, $guest);
$ok('a signed-out order cannot claim a user id', $send(['metadata' => ['drupal_uid' => (string) $other->id()] + $o['metadata']] + $o) === 'rejected');
$res = $send($o);
$ok('a signed-out purchase still attaches by the stored email', $res === 'granted' && (int) $findSub($g['id'])?->get('field_account')->target_id === (int) $guest->id(), $res);

// 2. gs_billing checkout binding.
$b = $mk();
$sub = $billing->subscribe($billing->plan('pkg-home'), (string) $b->getEmail(), ['account' => $b->id(), 'gateway' => 'stripe'])['subscription'];
$r = $billing->startStripeCheckout($sub, 'https://example.com/ok', 'https://example.com/no');
$good = $paid($r, $b);
$bsend = static fn (string $type, array $o): string => $billing->handleStripeEvent($event($type, $o));
$ok('billing: a foreign session is ignored', $bsend('checkout.session.completed', ['id' => 'cs_test_bforeign' . $sfx] + $good) === 'unknown');
$ok('billing: another user id is ignored', $bsend('checkout.session.completed', ['metadata' => ['drupal_uid' => (string) $other->id()] + $good['metadata']] + $good) === 'unknown');
$ok('billing: a mismatched client reference is ignored', $bsend('checkout.session.completed', ['client_reference_id' => 'sub-' . ($sub->id() + 1)] + $good) === 'unknown');
$foreignMeta = ['subscription_nid' => (string) $sub->id(), 'drupal_uid' => (string) $b->id()];
$inv = ['id' => 'in_f' . $sfx, 'object' => 'invoice', 'customer' => 'cus_f' . $sfx, 'amount_paid' => 300, 'amount_due' => 300, 'billing_reason' => 'subscription_create', 'parent' => ['subscription_details' => ['subscription' => 'sub_f' . $sfx, 'metadata' => $foreignMeta]]];
$ok('billing: an early foreign invoice is not applied', $bsend('invoice.paid', $inv) === 'pending_link');
$inv['id'] = 'in_g' . $sfx;
$inv['parent']['subscription_details']['metadata']['gs_bind'] = bin2hex(random_bytes(16));
$ok('billing: an early invoice with an unknown binding is not applied', $bsend('invoice.paid', $inv) === 'pending_link');
$ok('billing: a foreign cancel before linking is ignored', $bsend('customer.subscription.deleted', ['id' => 'sub_f' . $sfx, 'metadata' => $foreignMeta]) === 'unknown');
$ok('billing: ignored events leave the subscription unpaid', $status($sub) !== 'active' && $status($sub) !== 'canceled', $status($sub));
$early = ['id' => $good['invoice'], 'object' => 'invoice', 'customer' => $good['customer'], 'amount_paid' => 300, 'amount_due' => 300, 'billing_reason' => 'subscription_create', 'parent' => ['subscription_details' => ['subscription' => $good['subscription'], 'metadata' => $good['metadata']]]];
$res = $bsend('invoice.paid', $early);
$ok('billing: an early invoice from this checkout still applies', $res === 'paid', $res);
$res = $bsend('checkout.session.completed', $good);
$ok('billing: the matching session completes', $res === 'completed' && $status($sub) === 'active', $res);
$ok('billing: a replay still works', $bsend('checkout.session.completed', $good) === 'completed');
$ok('billing: a foreign cancel after linking is ignored', $bsend('customer.subscription.deleted', ['id' => 'sub_f' . $sfx, 'metadata' => $foreignMeta]) === 'unknown' && $status($sub) === 'active');
$ok('billing: the real cancel still applies', $bsend('customer.subscription.deleted', ['id' => $good['subscription'], 'metadata' => $good['metadata']]) === 'canceled' && $status($sub) === 'canceled');

// 3. No stored gateway secrets.
$storage = \Drupal::service('config.storage');
$stored = static function () use ($storage): string {
  $c = $storage->read(GatewaySecrets::CONFIG)['configuration'] ?? [];
  return implode('', array_map(static fn ($k) => (string) ($c[$k] ?? ''), GatewaySecrets::KEYS));
};
$env = [];
foreach (['STRIPE_SECRET_KEY' => 'sk_test_' . str_repeat('d', 24), 'STRIPE_PUBLISHABLE_KEY' => 'pk_test_' . str_repeat('d', 24), 'STRIPE_WEBHOOK_SECRET' => 'whsec_' . str_repeat('d', 24)] as $k => $v) {
  $env[$k] = getenv($k);
  putenv("$k=$v");
}
$installer->ensureGateway();
$ok('ensureGateway stores no secrets', $stored() === '');
$gateways = $etm->getStorage('commerce_payment_gateway');
$gw = $gateways->load(GatewaySecrets::GATEWAY);
$gw->set('configuration', ['secret_key' => getenv('STRIPE_SECRET_KEY'), 'webhook_signing_secret' => getenv('STRIPE_WEBHOOK_SECRET')] + $gw->get('configuration'));
$gw->save();
$ok('saving the gateway entity cannot store secrets', $stored() === '');
$plant = static function () use ($storage): void {
  $d = $storage->read(GatewaySecrets::CONFIG);
  $d['configuration']['secret_key'] = 'sk_test_legacy' . str_repeat('l', 20);
  $d['configuration']['webhook_signing_secret'] = 'whsec_legacy' . str_repeat('l', 20);
  $storage->write(GatewaySecrets::CONFIG, $d);
  \Drupal::configFactory()->reset(GatewaySecrets::CONFIG);
};
$plant();
$ok('legacy secrets were planted', $stored() !== '');
\Drupal::moduleHandler()->loadInclude('gs_commerce', 'install');
gs_commerce_update_11001();
$ok('the update hook clears legacy secrets', $stored() === '' && ($storage->read(GatewaySecrets::CONFIG)['configuration']['mode'] ?? '') === 'test');
$ok('the update hook is safe to rerun', !GatewaySecrets::scrub());
$db = \Drupal::database();
if ($db->driver() === 'sqlite') {
  $file = (string) $db->getConnectionOptions()['database'];
  $raw = (string) @file_get_contents($file) . (is_file("$file-wal") ? (string) @file_get_contents("$file-wal") : '');
  $ok('legacy secrets are gone from the SQLite file', $raw !== '' && !str_contains($raw, 'sk_test_legacyllll'));
}
$plant();
gs_commerce_cron();
$ok('cron clears legacy secrets', $stored() === '');
foreach ($env as $k => $v) {
  putenv($v === FALSE ? $k : "$k=$v");
}
$installer->ensureGateway();
if (Settings::get('gs_commerce_gateway_override', FALSE)) {
  $gateways->resetCache();
  $live = $gateways->load(GatewaySecrets::GATEWAY)->getPlugin()->getConfiguration();
  $ok('the runtime override supplies the secret key', ($live['secret_key'] ?? '') === getenv('STRIPE_SECRET_KEY'));
  $ok('the runtime override supplies the webhook secret', ($live['webhook_signing_secret'] ?? '') === (string) getenv('STRIPE_WEBHOOK_SECRET'));
  $gateways->load(GatewaySecrets::GATEWAY)->save();
  $ok('resaving an overridden gateway stores no secrets', $stored() === '');
}

// 4. Native storefront.
$k = \Drupal::service('http_kernel');
$switcher = \Drupal::service('account_switcher');
$req = static function (string $path, string $method = 'GET') use ($k): array {
  $res = $k->handle(Request::create('http://localhost' . $path, $method));
  return [$res->getStatusCode(), (string) parse_url((string) $res->headers->get('Location', ''), PHP_URL_PATH), (string) $res->getContent()];
};
$products = $etm->getStorage('commerce_product');
$ids = $products->getQuery()->accessCheck(FALSE)->sort('product_id')->execute();
$pid = (int) reset($ids);
foreach ($products->loadMultiple($ids) as $p) {
  if ($p->getDefaultVariation()?->getPrice()?->isZero()) {
    $pid = (int) $p->id();
    break;
  }
}
$alias = '/hardening-alias-' . $sfx;
\Drupal\path_alias\Entity\PathAlias::create(['path' => "/product/$pid", 'alias' => $alias])->save();
foreach (['anonymous' => new AnonymousUserSession(), 'signed-in' => $other] as $who => $acct) {
  $switcher->switchTo($acct);
  [$c, $loc] = $req("/checkout/$oid/order_information");
  $ok("$who: native checkout is closed", $c === 403 || ($c === 302 && $loc === '/store'), "$c $loc");
  foreach (['/cart', "/product/$pid", $alias] as $path) {
    [$c, $loc, $html] = $req($path);
    $ok("$who: $path redirects to /store", $c === 302 && $loc === '/store' && !str_contains($html, 'Add to cart'), "$c $loc");
  }
  [$c] = $req("/product/$pid", 'POST');
  $ok("$who: posting to a native product page is denied", $c === 403, (string) $c);
  foreach (['/store', StoreCopy::CLASSROOM_PATH, '/store/thanks'] as $path) {
    [$c] = $req($path);
    $ok("$who: $path still renders", $c === 200, (string) $c);
  }
  $switcher->switchBack();
}
$switcher->switchTo($other);
[$c] = $req('/store/buy/pkg-radio');
$ok('the custom checkout form still renders', $c === 200, (string) $c);
$ok('the free Classroom item is still granted by signing in', in_array(StoreCopy::CLASSROOM, \Drupal::service('gs_auth.entitlements')->packages($other), TRUE));
$switcher->switchBack();
$switcher->switchTo(User::load(1));
foreach (['/cart', "/product/$pid", '/admin/commerce/products'] as $path) {
  [$c] = $req($path);
  $ok("admin: $path stays available", $c === 200, (string) $c);
}
$switcher->switchBack();
$switcher->switchTo(new AnonymousUserSession());
putenv('GS_COMMERCE_ENABLED=0');
[$c] = $req('/cart');
putenv('GS_COMMERCE_ENABLED=1');
$ok('with Commerce off the native cart is closed', $c === 404, (string) $c);
$switcher->switchBack();

$billing->setStripeGateway($realGateway);
echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
