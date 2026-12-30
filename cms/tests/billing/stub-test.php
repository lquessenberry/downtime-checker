<?php

/**
 * Stripe stub lifecycle. Run from cms/ on a test site with gs_auth enabled:
 *   vendor/bin/drush php:script tests/billing/stub-test.php
 * Needs no Stripe key (the stub is on by default without one). Creates and deletes
 * its own users (stub-t-*). Mail stays dry-run.
 */

declare(strict_types=1);

use Drupal\gs_auth\Packages;
use Drupal\gs_billing\Controller\StripeController;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_billing\StripeStub;
use Symfony\Component\HttpFoundation\Request;

$n = 0; $failed = 0;
$ok = function (string $name, bool $cond) use (&$n, &$failed): void { $n++; if (!$cond) { $failed++; } echo ($cond ? 'ok ' : 'not ok ') . $n . ' - ' . $name . "\n"; };

// Switch rules.
$key = 'sk_test_' . str_repeat('x', 24);
$ok('stub stays off on staging even with no key', !StripeGateway::stubWanted('', '', 'stage'));
$ok('stub on in local with no key', StripeGateway::stubWanted('', '', 'local'));
$ok('stub off with GS_STRIPE_STUB=0', !StripeGateway::stubWanted('', '0', 'local'));
$ok('stub off when a test key is set', !StripeGateway::stubWanted($key, '1', 'local'));
$ok('stub forced with a test key and force', StripeGateway::stubWanted($key, 'force', 'local'));
$ok('never with sk_live_, even forced', !StripeGateway::stubWanted('sk_live_' . str_repeat('x', 24), 'force', 'local'));

putenv('STRIPE_SECRET_KEY'); putenv('GS_STRIPE_STUB');
$billing = \Drupal::service('gs_billing.billing');
$billing->setStripeGateway(StripeGateway::fromEnvironment());
$gw = $billing->stripeGateway();
$ok('gateway reports stub mode', $gw->isStub() && $gw->modeLabel() === 'stub');
$stub = StripeStub::create();
$ent = \Drupal::service('gs_auth.entitlements');
$users = \Drupal::entityTypeManager()->getStorage('user');
$mk = function (string $name) use ($users, $stub) {
  foreach ($users->loadByProperties(['name' => $name]) as $u) { $stub->reset((int) $u->id()); $u->delete(); }
  $u = $users->create(['name' => $name, 'mail' => $name . '@example.invalid', 'status' => 1]);
  $u->save();
  return (int) $u->id();
};
$fresh = fn (int $uid) => $users->load($uid);

// Signature check stays on the real path.
$payload = json_encode(['id' => 'evt_x', 'type' => 'invoice.paid', 'data' => ['object' => []]]);
$bad = Request::create('/billing/stripe/webhook', 'POST', [], [], [], ['HTTP_STRIPE_SIGNATURE' => 't=' . time() . ',v1=deadbeef'], $payload);
$ok('webhook rejects a bad signature (400)', StripeController::create(\Drupal::getContainer())->webhook($bad)->getStatusCode() === 400);

// 1. Single package.
$a = $mk('stub-t-pkg');
$r = $stub->purchase($a, $billing->plan('pkg-radio'));
$ok('checkout session opened at the stub URL', is_string($r['session']) && str_starts_with($r['session'], 'cs_test_stub_'));
$sub = $r['subscription'];
$ok('package purchase active after checkout.session.completed', $sub->get('field_sub_status')->value === 'active');
$ok('payer linked to the account', (int) $sub->get('field_account')->target_id === $a);
$ok('gateway ref holds stub customer and subscription', str_contains((string) $sub->get('field_gateway_ref')->value, 'cus_stub_') && str_contains((string) $sub->get('field_gateway_ref')->value, 'sub_stub_'));
$ok('package entitlement granted', $ent->packages($fresh($a)) === ['radio', 'classroom']);
$ok('no Member role for a single package', !$fresh($a)->hasRole('gs_member'));

// 2. Upgrade package -> Member plan via the portal (customer.subscription.updated).
$res = $stub->switchPlan($sub, $billing->plan('member-all-packages'));
$ok('plan switch webhook 200', $res['code'] === 200);
$ok('upgrade gives Member role', $fresh($a)->hasRole('gs_member'));
$ok('upgrade gives all six packages', count($ent->packages($fresh($a))) === 6);

// 3. Renewal (invoice.paid) extends the period.
$before = (string) \Drupal::entityTypeManager()->getStorage('node')->load($sub->id())->get('field_period_end')->value;
$stub->renew(\Drupal::entityTypeManager()->getStorage('node')->load($sub->id()));
$after = (string) \Drupal::entityTypeManager()->getStorage('node')->load($sub->id())->get('field_period_end')->value;
$ok('renewal extends the period end', $after > $before);

// 4. Failed payment -> past_due (grace: access kept), then renewal recovers.
$stub->fail(\Drupal::entityTypeManager()->getStorage('node')->load($sub->id()));
$s = \Drupal::entityTypeManager()->getStorage('node')->load($sub->id());
$ok('failed payment sets past_due', $s->get('field_sub_status')->value === 'past_due');
$ok('past_due keeps access during grace', count($ent->packages($fresh($a))) === 6);
$stub->renew($s);
$ok('renewal after failure is active again', \Drupal::entityTypeManager()->getStorage('node')->load($sub->id())->get('field_sub_status')->value === 'active');

// 5. Cancel.
$stub->cancel(\Drupal::entityTypeManager()->getStorage('node')->load($sub->id()));
$ok('cancel sets canceled', \Drupal::entityTypeManager()->getStorage('node')->load($sub->id())->get('field_sub_status')->value === 'canceled');
$ok('cancel removes Member role', !$fresh($a)->hasRole('gs_member'));
$ok('cancel leaves only Classroom', $ent->packages($fresh($a)) === ['classroom']);

// 6. Member plan directly.
$m = $mk('stub-t-member');
$r = $stub->purchase($m, $billing->plan('member-all-packages'));
$ok('Member plan purchase active', $r['subscription']->get('field_sub_status')->value === 'active');
$ok('Member plan gives role and all packages', $fresh($m)->hasRole('gs_member') && count($ent->packages($fresh($m))) === 6);
$tok = \Drupal::service('gs_auth.tokens')->issue($fresh($m));
$ok('globe token carries all packages', count($tok['claims']['pk']) === 6);

// 7. Decline at checkout.
$d = $mk('stub-t-decline');
$r = $stub->purchase($d, $billing->plan('pkg-sky'), TRUE);
$ok('declined checkout leaves the subscription unpaid', !in_array($r['subscription']->get('field_sub_status')->value, ['active', 'trial'], TRUE));
$ok('declined checkout grants nothing beyond Classroom', $ent->packages($fresh($d)) === ['classroom']);
$ok('declined session can still be paid later', $stub->session($r['session'])['status'] === 'open');
$stub->complete($r['session']);
$ok('paying after a decline grants the package', in_array('sky', $ent->packages($fresh($d)), TRUE));

// 8. Gating on and off (data-URL rules read the same switch).
putenv('GS_GATING_ENFORCED=1');
$ok('gating on: ALPR data path needs a package', Packages::gatingEnforced() && Packages::packagesForPath('/layers-data/alpr/cameras.json.gz') !== []);
$ok('gating on: open layer stays open', Packages::packagesForPath('/api/aircraft') === []);
putenv('GS_GATING_ENFORCED=0');
$ok('gating off: switch reads off', !Packages::gatingEnforced());
putenv('GS_GATING_ENFORCED');

// 9. Reset.
$ok('reset removes test subscriptions', $stub->reset($m) >= 1 && $stub->latest($m) === NULL && !$fresh($m)->hasRole('gs_member'));

foreach (['stub-t-pkg', 'stub-t-member', 'stub-t-decline'] as $name) {
  foreach ($users->loadByProperties(['name' => $name]) as $u) { $stub->reset((int) $u->id()); $u->delete(); }
}
echo $n . ' tests, ' . $failed . " failed\n";
