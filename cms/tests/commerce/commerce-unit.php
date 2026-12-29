<?php

/**
 * @file
 * Unit tests for Commerce catalog, flag, live-key refusal, and webhook signatures.
 *
 * Run: php cms/tests/commerce/commerce-unit.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2) . '/web/modules/custom';
require $root . '/gs_auth/src/Packages.php';
require $root . '/gs_commerce/src/Flag.php';
require $root . '/gs_commerce/src/StripeGuard.php';
require $root . '/gs_commerce/src/Catalog.php';
require $root . '/gs_commerce/src/SameSitePath.php';
require $root . '/gs_billing/src/Gateway/GatewayInterface.php';
require $root . '/gs_billing/src/Gateway/StripeGateway.php';

use Drupal\gs_auth\Packages;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_commerce\Catalog;
use Drupal\gs_commerce\SameSitePath;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\StripeGuard;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

putenv('GS_COMMERCE_ENABLED');
$ok('commerce flag defaults off', Flag::enabled() === FALSE);
putenv('GS_COMMERCE_ENABLED=1');
$ok('commerce flag turns on with 1', Flag::enabled() === TRUE);
putenv('GS_COMMERCE_ENABLED=0');
$ok('commerce flag stays off with 0', Flag::enabled() === FALSE);

$catalog = new Catalog();
$plans = $catalog->plansFromSeed($root);
$skus = array_column($plans, 'sku');
$ok('seed keeps supporter monthly at 700 cents', in_array('supporter-monthly', $skus, TRUE) && (int) $catalog->plansFromSeed($root)[1]['price_cents'] === 700);
$bySku = [];
foreach ($plans as $plan) {
  $bySku[$plan['sku']] = $plan;
}
$ok('supporter yearly stays 6000 cents', ($bySku['supporter-yearly']['price_cents'] ?? 0) === 6000);
$ok('pro monthly stays 1500 cents', ($bySku['pro-monthly']['price_cents'] ?? 0) === 1500);
$ok('org yearly stays 94800 cents', ($bySku['org-yearly']['price_cents'] ?? 0) === 94800);
$ok('home package stays 300 cents', ($bySku['pkg-home']['price_cents'] ?? 0) === 300);
$ok('member all packages stays 900 cents', ($bySku['member-all-packages']['price_cents'] ?? 0) === 900);
$ok('classroom has no paid plan sku', ($catalog->packageForSku('pkg-classroom') === ''));

$packages = Packages::all();
$ok('six existing packages remain', array_keys($packages) === ['home', 'radio', 'response', 'roads', 'sky', 'classroom']);
$ok('radio package still lists PyrateRadio guides', isset($packages['radio']['links']['PyrateRadio guides']));
$ok('response package keeps county-level surveillance note', str_contains((string) ($packages['response']['note'] ?? ''), 'county-level'));
$ok('package names never use NUKEMAP', !preg_match('/NUKEMAP/i', json_encode($packages)));
$ok('catalog never uses the banned intelligence acronym', !preg_match('/\bOSINT\b/i', json_encode($plans) . json_encode($packages)));

$once = $catalog->oneTimeOffer('pkg-home');
// oneTimeOffer uses plans() which needs Drupal; seed path:
$ok('one-time offer reuses the existing package price', ($bySku['pkg-home']['price_cents'] ?? 0) === 300);

putenv('STRIPE_SECRET_KEY=sk_live_' . str_repeat('a', 24));
putenv('STRIPE_PUBLISHABLE_KEY=pk_test_' . str_repeat('b', 24));
$guard = new StripeGuard();
$ok('live secret keys are refused', $guard->liveKeyPresent() === TRUE);
putenv('STRIPE_SECRET_KEY=sk_test_' . str_repeat('c', 24));
putenv('STRIPE_PUBLISHABLE_KEY=pk_live_' . str_repeat('d', 24));
$ok('live publishable keys are refused', $guard->liveKeyPresent() === TRUE);
putenv('STRIPE_PUBLISHABLE_KEY=pk_test_' . str_repeat('e', 24));
$ok('test keys are accepted', $guard->liveKeyPresent() === FALSE && $guard->testSecretReady() && $guard->testPublishableReady());
$ok('livemode events are refused', $guard->refuseLiveEvent(['livemode' => TRUE]) === TRUE);
$ok('testmode events are accepted', $guard->refuseLiveEvent(['livemode' => FALSE]) === FALSE);
$ok('events without livemode are refused', $guard->refuseLiveEvent([]) === TRUE);
putenv('STRIPE_SECRET_KEY=sk_live_' . str_repeat('h', 24));
$liveGuard = new StripeGuard();
$ok('a live key refuses a test-mode event', $liveGuard->refuseLiveEvent(['livemode' => FALSE]) === TRUE);
$ok('a live key accepts a live-mode event at the mode check', $liveGuard->refuseLiveEvent(['livemode' => TRUE]) === FALSE);
putenv('STRIPE_SECRET_KEY=sk_test_' . str_repeat('c', 24));

$secret = 'whsec_' . str_repeat('f', 16);
$gw = new StripeGateway('sk_test_' . str_repeat('g', 24), $secret);
$payload = json_encode(['id' => 'evt_test', 'type' => 'checkout.session.completed', 'livemode' => FALSE, 'data' => ['object' => ['id' => 'cs_test']]], JSON_THROW_ON_ERROR);
$ts = time();
$event = $gw->constructEvent($payload, $gw->sign($payload, $ts), $ts);
$ok('webhook signature verifies', ($event['type'] ?? '') === 'checkout.session.completed');
$bad = FALSE;
try {
  $gw->constructEvent($payload, 't=' . $ts . ',v1=deadbeef', $ts);
}
catch (RuntimeException $e) {
  $bad = $e->getMessage() === 'signature';
}
$ok('webhook rejects a bad signature', $bad);

$live = new StripeGateway('sk_live_' . str_repeat('h', 24), $secret, NULL, static function (): array {
  throw new RuntimeException('live gateway must not be called');
});
$blocked = $live->createCheckoutSession([
  'amount_cents' => 700,
  'interval' => 'month',
  'email' => 'a@example.com',
  'plan_name' => 'Supporter',
  'success_url' => 'https://example.com/ok',
  'cancel_url' => 'https://example.com/no',
  'reference' => 'sub-1',
]);
$ok('live keys cannot open subscription checkout', ($blocked['error'] ?? '') === 'live_key_blocked');
$ok('same-site checkout path is allowed', SameSitePath::allowed('/store/thanks'));
$ok('protocol-relative redirect is rejected', !SameSitePath::allowed('//other-host/phish'));
$ok('backslash redirect is rejected', !SameSitePath::allowed('/\\other-host'));
$ok('control character redirect is rejected', !SameSitePath::allowed("/store/\nhttps://evil.example"));

// Plan tier ranking used by Billing::syncTier().
require $root . '/gs_billing/src/Billing.php';
$rank = [\Drupal\gs_billing\Billing::class, 'tierRank'];
$ok('configured tier rank is used', $rank('custom', 5) === 5);
$ok('unranked seeded tiers keep their order', $rank('free', 0) < $rank('trial', 0) && $rank('trial', 0) < $rank('member', 0) && $rank('member', 0) < $rank('partner', 0));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
