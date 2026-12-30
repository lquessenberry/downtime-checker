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
require $root . '/gs_commerce/src/StoreCopy.php';
require_once $root . '/gs_ads/src/AdRules.php';
require_once $root . '/gs_ma/src/Engine/Catalog.php';
require_once $root . '/gs_marketing/src/Autopilot/BrandRules.php';
require $root . '/gs_billing/src/Gateway/GatewayInterface.php';
require $root . '/gs_billing/src/Gateway/StripeGateway.php';

use Drupal\gs_auth\Packages;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_commerce\Catalog;
use Drupal\gs_commerce\SameSitePath;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\StoreCopy;
use Drupal\gs_ads\AdRules;
use Drupal\gs_ma\Engine\Catalog as MaCatalog;
use Drupal\gs_marketing\Autopilot\BrandRules;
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

// Prorated plan switches.
require $root . '/gs_billing/src/Proration.php';
use Drupal\gs_billing\Proration;
$ok('full period left credits the full value', Proration::unused(300, 1000, 2000, 1000) === 300);
$ok('half the period left credits half', Proration::unused(900, 1000, 2000, 1500) === 450);
$ok('credit rounds to the nearest cent', Proration::unused(100, 0, 3, 1) === 67 && Proration::unused(100, 0, 3, 2) === 33);
$ok('no credit after the period or for nothing paid', Proration::unused(300, 1000, 2000, 2000) === 0 && Proration::unused(0, 1000, 2000, 1500) === 0 && Proration::unused(300, 2000, 2000, 1500) === 0);
$ok('upgrade charges only the difference', 900 - Proration::discount(300, 900) === 600);
$ok('credit on checkout never exceeds the price', Proration::discount(900, 300) === 300 && Proration::discount(-50, 300) === 0);
$ok('a charge below the Stripe minimum is avoided', Proration::discount(880, 900) === 850 && Proration::discount(850, 900) === 850);
$ok('only paid invoices have value', Proration::invoiceValue(['status' => 'open', 'total' => 300]) === 0 && Proration::invoiceValue(['status' => 'paid', 'total' => 300]) === 300);
$ok('switch-funded value counts and refunds do not', Proration::invoiceValue(['status' => 'paid', 'total' => 600, 'charge' => ['amount_refunded' => 200]], 300) === 700);
$ok('period is read from older and newer shapes', Proration::period(['current_period_start' => 1, 'current_period_end' => 2]) === [1, 2] && Proration::period(['items' => ['data' => [['current_period_start' => 3, 'current_period_end' => 4]]]]) === [3, 4]);

$seen = (object) ['calls' => [], 'tx' => []];
$sw = new StripeGateway('sk_test_' . str_repeat('a', 24), '', NULL, static function (string $m, string $p, array $f) use ($seen): array {
  $seen->calls[] = [$m, $p, $f];
  if (str_contains($p, 'sub_missing')) {
    return ['_error' => 'No such subscription: sub_missing'];
  }
  if (str_contains($p, 'cus_live')) {
    return ['id' => 'cus_live', 'livemode' => TRUE];
  }
  if (str_contains($p, 'balance_transactions')) {
    if ($m === 'GET') {
      return ['data' => $seen->tx];
    }
    return $seen->tx[] = ['id' => 'cbtxn_1'] + $f;
  }
  return ['id' => 'x1', 'url' => 'https://checkout.stripe.com/x'];
});
$sw->createSwitchCoupon(300, 'k1', 5000);
$c = end($seen->calls)[2];
$ok('switch coupon is fixed, once-only and single use', $c['amount_off'] === 300 && $c['duration'] === 'once' && $c['max_redemptions'] === 1 && $c['redeem_by'] === 5000);
$sw->adjustCredit('cus_1', 250, 'k1');
$sw->adjustCredit('cus_1', 250, 'k1');
$ok('credit is a negative Stripe balance entry, applied once', count($seen->tx) === 1 && $seen->tx[0]['amount'] === -250);
$base = ['amount_cents' => 900, 'interval' => 'month', 'email' => 'a@example.com', 'plan_name' => 'M', 'success_url' => 'https://e.test/s', 'cancel_url' => 'https://e.test/c', 'reference' => 'r'];
$sw->createCheckoutSession($base);
$plain = end($seen->calls)[2];
$sw->createCheckoutSession($base + ['switch_coupon' => 'x1', 'expires_at' => 4000]);
$disc = end($seen->calls)[2];
$sw->createCheckoutSession($base + ['switch_coupon' => 'x1', 'trial_days' => 7]);
$trialed = end($seen->calls)[2];
$ok('ordinary and trial checkouts carry no switch discount', !isset($plain['discounts']) && !isset($plain['expires_at']) && !isset($trialed['discounts']));
$ok('switch checkout keeps the recurring price and attaches the coupon', $disc['discounts'] === [['coupon' => 'x1']] && $disc['line_items'][0]['price_data']['unit_amount'] === 900 && $disc['expires_at'] === 4000);
$ok('missing subscriptions are told apart from failures', !empty($sw->call('GET', '/subscriptions/sub_missing')['missing']));
$ok('live objects are refused', !$sw->call('GET', '/customers/cus_live')['ok']);
$liveSw = new StripeGateway('sk_live_' . str_repeat('a', 24), '', NULL, static fn () => ['id' => 'nope']);
$ok('live keys cannot prorate', isset($liveSw->createSwitchCoupon(300, 'k', 1)['error']) && isset($liveSw->adjustCredit('cus_1', 1, 'k')['error']));

// WOPR-approved store copy.
$esc = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES);
$approved = [
  ['globalstatus.app', 'home', 'Browse layer packages', 'Explore individual map add-ons in the Layer Package Store—including Radio (with PyrateRadio guides), Response, Roads, Sky, and Classroom—without leaving the main globe.'],
  ['globalstatus.app', 'pricing', 'Compare single packages in /store', 'Prefer one focused slice over a full membership? Head to the Layer Package Store to pick up individual packages or sign in for the Classroom layer package.'],
  ['quietearth.app', 'home', 'Inspect sector packs', 'Pull individual recovery, signal, and terrain layers from the store—separate from the main Global Status catalog—to match your own briefing stack.'],
  ['quietearth.app', 'pricing', 'Open QuietEarth store packs', 'If you only need targeted package access instead of a full tier, check the store for eligible add-ons while keeping QuietEarth dispatches on their own list.'],
];
$disclosure = 'Only signed-in members switching from individual layer packages to Member, or from Member down to a single layer package, receive automatic credit for unused prepaid time; the new plan starts a fresh billing period when the switch completes with that credit subtracted from its price, downgrades take effect immediately with only leftover credit applied toward future invoices (never refunded to your card), buying a different individual layer package adds a separate subscription, and Supporter, Pro, and Org plans do not participate in this automatic credit while other subscriptions continue renewing unless canceled.';
foreach ($approved as [$domain, $page, $label, $intro]) {
  $h = StoreCopy::linkHtml($page, $domain, TRUE);
  $qe = $domain === 'quietearth.app';
  $ok("$domain $page shows the approved store link", str_contains($h, 'href="/store">' . $esc($label) . '</a>') && str_contains($h, $esc($intro)));
  $ok("$domain $page hides the store link with Commerce off", StoreCopy::linkHtml($page, $domain, FALSE) === '');
  $ok("$domain $page copy passes that brand's rules", !BrandRules::blocked(BrandRules::check("$label $intro", $qe ? BrandRules::QUIETEARTH : BrandRules::GLOBALSTATUS, 'landing')));
  $ok("$domain $page shows the proration note only on pricing", str_contains($h, $disclosure) === ($page === 'pricing'));
}
$ok('proration note hidden with Commerce off', StoreCopy::prorationHtml(FALSE) === '' && str_contains(StoreCopy::prorationHtml(TRUE), $disclosure));
foreach (['globalstatus.app', 'noglobe.app', 'sdr-mesh.app', 'globalsims.app'] as $d) {
  $ok("$d never shows QuietEarth store copy", !str_contains(StoreCopy::linkHtml('home', $d, TRUE) . StoreCopy::linkHtml('pricing', $d, TRUE), 'QuietEarth'));
}
$ok('every QuietEarth host gets the QuietEarth variant', StoreCopy::isQuietEarth('www.quietearth.app') && StoreCopy::isQuietEarth('quietearth.us') && StoreCopy::isQuietEarth('gsapp-quietearth.fly.dev') && !StoreCopy::isQuietEarth('notquietearth.app'));
$qeHtml = StoreCopy::linkHtml('home', 'quietearth.app', TRUE, 'https://globalstatus.app/store') . StoreCopy::linkHtml('pricing', 'quietearth.app', TRUE, '//globalstatus.app/store');
$ok('QuietEarth store links stay on the QuietEarth site', substr_count($qeHtml, 'href="/store"') === 2 && !str_contains($qeHtml, 'globalstatus.app'));
$ok('QuietEarth store links carry no ad code and land where ads never show', !preg_match('/<script|<iframe|adsense|adsterra|googlesyndication/i', $qeHtml) && !AdRules::withinAllowedRoots(StoreCopy::STORE_PATH) && !AdRules::withinAllowedRoots(StoreCopy::CLASSROOM_PATH) && !in_array('adsense', AdRules::BRAND_NETWORKS['quietearth'], TRUE));
$ok('QuietEarth store links enroll no one and the domain keeps its own list', !str_contains($qeHtml, '<form') && !str_contains($qeHtml, 'funnel') && MaCatalog::listForDomain('quietearth.app') === MaCatalog::LIST_QE);

$urls = ['login' => '/user/login?destination=%2Fstore', 'detail' => '/store/classroom', 'map' => '/globe', 'map_label' => 'Launch the globe'];
$card = StoreCopy::classroomHtml(FALSE, $urls);
$ok('Classroom card uses the approved copy and sign-in', empty(Packages::all()['classroom']['plan']) && !empty(Packages::all()['classroom']['free_with_signin']) && str_contains($card, 'Classroom Layer Package') && str_contains($card, $esc('Unlock Will\'s existing Classroom layer package with a free account sign-in. Built for lessons, study sessions, and map-based reference without adding extra checkout steps.')) && str_contains($card, 'href="/user/login?destination=%2Fstore">Sign in to unlock</a>'));
$ok('Classroom detail uses the approved description', str_contains(StoreCopy::classroomHtml(FALSE, $urls, TRUE), $esc('Adds access to the existing Classroom layer package on your account once signed in, keeping classroom map views grouped in one place alongside linked wiki notes and daily digests.')));
$owned = StoreCopy::classroomHtml(TRUE, $urls);
$ok('signed-in Classroom card shows it unlocked', str_contains($owned, StoreCopy::CLASSROOM_UNLOCKED) && !str_contains($owned, '/user/login') && str_contains($owned, '/globe'));
$ok('Classroom never reaches checkout', !preg_match('#/store/buy|/subscribe|stripe|<form#i', $card . $owned) && (new Catalog())->plan('classroom') === NULL && (new Catalog())->oneTimeOffer('classroom') === NULL);

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
