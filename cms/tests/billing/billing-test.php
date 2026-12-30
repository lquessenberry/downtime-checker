<?php

/**
 * @file
 * gs_billing: sign-up, coupons, test/manual/Stripe (test-mode) payments, renewals, cancel, expiry,
 * plan tiers, revenue, privacy, retention.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/billing/billing-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Controller\StripeController;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_billing\Form\SubscribeForm;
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
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$billing = \Drupal::service('gs_billing.billing');
$config = \Drupal::configFactory()->getEditable('gs_billing.settings');
$switcher = \Drupal::service('account_switcher');
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$made = [];
$mk = static function (array $v) use ($nodes, &$made) {
  $n = $nodes->create($v + ['status' => 1, 'uid' => 1]);
  $n->save();
  $made[] = $n->id();
  return $n;
};
$q = static fn (string $bundle) => $nodes->getQuery()->accessCheck(FALSE)->condition('type', $bundle);
$tier = static function (string $mn) use ($terms): int {
  $ids = $terms->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_plan_tier')->condition('field_machine_name', $mn)->execute();
  return (int) reset($ids);
};
$reload = static fn ($n) => $nodes->load($n->id());
$config->set('gateway', 'test')->set('grace_days', 14)->save();
$t0 = \Drupal::time()->getRequestTime();
if (\Drupal::database()->schema()->tableExists('flood')) {
  \Drupal::database()->delete('flood')->condition('event', SubscribeForm::FLOOD)->execute();
}

$ok('no subscriptions are seeded', (int) $q('gs_subscription')->count()->execute() === 0);
$seedSlugs = ['free', 'supporter-monthly', 'supporter-yearly', 'pro-monthly', 'pro-yearly', 'org-monthly', 'org-yearly'];
$seedIds = $q('gs_plan')->condition('field_machine_name', $seedSlugs, 'IN')->execute();
$ok('test pricing plans are seeded (Free / Supporter / Pro / Org)', count($seedIds) === 7, (string) count($seedIds));
$ok('default payment method is test', $config->get('gateway') === 'test');

// Plans and a coupon.
$member = $mk(['type' => 'gs_plan', 'title' => 'Member', 'field_machine_name' => 'Member-Monthly', 'field_price_cents' => 900,
  'field_billing_interval' => 'month', 'field_min_tier' => $tier('member'), 'field_status' => 'active', 'field_features' => "All layers\nUnlimited simulator runs"]);
$ok('plan machine names are lowercased', $member->get('field_machine_name')->value === 'member-monthly');
$trialPlan = $mk(['type' => 'gs_plan', 'title' => 'Partner yearly', 'field_machine_name' => 'partner-yearly', 'field_price_cents' => 24000,
  'field_billing_interval' => 'year', 'field_trial_days' => 14, 'field_min_tier' => $tier('partner'), 'field_status' => 'active']);
$freePlan = $mk(['type' => 'gs_plan', 'title' => 'Free ad hoc', 'field_machine_name' => 'free-adhoc', 'field_price_cents' => 0,
  'field_billing_interval' => 'month', 'field_min_tier' => $tier('free'), 'field_status' => 'active']);
$paused = $mk(['type' => 'gs_plan', 'title' => 'Old plan', 'field_machine_name' => 'old', 'field_price_cents' => 500,
  'field_billing_interval' => 'month', 'field_min_tier' => $tier('member'), 'field_status' => 'paused']);
$coupon = $mk(['type' => 'gs_coupon', 'title' => 'Storm 20', 'field_machine_name' => 'STORM20', 'field_percent_off' => 20,
  'field_max_uses' => 2, 'field_plans' => [$member], 'field_status' => 'active']);
$ok('coupon codes are lowercased', $coupon->get('field_machine_name')->value === 'storm20');
$why = '';
$ok('coupon works on its plan', $billing->coupon('Storm20', $member, $why) !== NULL);
$ok('coupon refused on other plans', $billing->coupon('storm20', $trialPlan, $why) === NULL && $why === 'other plans', $why);
$ok('price after 20% off = 720', Billing::priceFor($member, $coupon) === 720);

// Public pages.
$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/pricing');
$ok('/pricing lists active plans only, in test mode', $c === 200 && str_contains($html, 'Member') && str_contains($html, 'Partner yearly') && !str_contains($html, 'Old plan') && str_contains($html, 'Test mode'), (string) $c);
$ok('/pricing shows price and features', str_contains($html, '$9.00') && str_contains($html, 'Unlimited simulator runs') && str_contains($html, '14-day free trial'));
$ok('/pricing lists seeded test tiers and marks them as test', str_contains($html, 'Free (test)') && str_contains($html, 'Supporter (test)') && str_contains($html, 'Pro (test)') && str_contains($html, 'Org (test)') && str_contains($html, '$7.00') && str_contains($html, '$60.00'));
[$c] = $get('/subscribe/member-monthly');
$ok('/subscribe form opens for an active plan', $c === 200, (string) $c);
[$c] = $get('/subscribe/old');
$ok('/subscribe 404 for a paused plan', $c === 404, (string) $c);
$switcher->switchBack();

// Sign-up through the form (test gateway, coupon).
$submit = static function (string $slug, array $values) {
  $fs = new FormState();
  $fs->setValues($values + ['name' => '', 'coupon' => '', 'consent' => NULL, 'website' => '']);
  $fs->setProgrammed();
  $fs->addBuildInfo('args', [$slug]);
  \Drupal::formBuilder()->submitForm(SubscribeForm::class, $fs);
  return $fs;
};
$fs = $submit('member-monthly', ['email' => 'Robin@Acme-Utility.com', 'name' => 'Robin', 'coupon' => 'storm20', 'utm_campaign' => 'spring']);
$ok('form sign-up has no errors', !$fs->getErrors(), json_encode(array_map('strval', $fs->getErrors())));
$sub = $nodes->load($fs->get('subscription'));
$ok('form sign-up result is active (test payment)', $fs->get('result') === 'active', (string) $fs->get('result'));
$inv = $nodes->load(current($q('gs_invoice')->condition('field_subscription', $sub->id())->execute()));
$ok('first invoice = 720 and paid', (int) $inv->get('field_amount_cents')->value === 720 && $inv->get('field_invoice_status')->value === 'paid');
$pay = $nodes->load(current($q('gs_payment')->condition('field_invoice', $inv->id())->execute()));
$ok('a completed test payment is recorded with a TEST reference', $pay && $pay->get('field_payment_status')->value === 'completed' && str_starts_with((string) $pay->get('field_gateway_ref')->value, 'TEST-'));
$end = Billing::ts($sub->get('field_period_end')->value);
$ok('paid through about one month from now', $end > $t0 + 27 * 86400 && $end < $t0 + 32 * 86400, $sub->get('field_period_end')->value);
$contact = $sub->get('field_contact')->entity;
$ok('contact created, email normalized, now a customer', $contact && $contact->get('field_email')->value === 'robin@acme-utility.com' && $contact->get('field_lifecycle')->value === 'customer');
$touches = $nodes->loadMultiple($q('gs_touchpoint')->condition('field_contact', $contact->id())->execute());
$types = array_map(static fn ($t) => $t->get('field_touch_type')->value, $touches);
$vals = array_sum(array_map(static fn ($t) => (int) $t->get('field_value_cents')->value, $touches));
$ok('CRM gets a sign-up touch (with UTM) and a purchase touch worth 720', in_array('signup', $types, TRUE) && in_array('purchase', $types, TRUE) && $vals === 720, json_encode($types));
$ok('coupon use counted', (int) $reload($coupon)->get('field_uses')->value === 1);

// Coupon limit, declined card.
$billing->subscribe($member, 'second@example-x.org', ['coupon' => $reload($coupon)]);
$fs = $submit('member-monthly', ['email' => 'third@example-x.org', 'coupon' => 'storm20']);
$ok('a used-up coupon is refused with a plain message', isset($fs->getErrors()['coupon']) && str_contains((string) $fs->getErrors()['coupon'], 'used up'));
$fs = $submit('member-monthly', ['email' => 'please-decline@example-x.org']);
$dsub = $nodes->load($fs->get('subscription'));
$ok('declined test card: result declined, subscription waits for payment', $fs->get('result') === 'declined' && $dsub->get('field_sub_status')->value === 'incomplete');
$dinv = $nodes->load(current($q('gs_invoice')->condition('field_subscription', $dsub->id())->execute()));
$ok('declined: invoice stays open, failed payment kept', $dinv->get('field_invoice_status')->value === 'open' && (int) $q('gs_payment')->condition('field_invoice', $dinv->id())->condition('field_payment_status', 'failed')->count()->execute() === 1);

// Honeypot.
$fs = $submit('member-monthly', ['email' => 'bot@example-x.org', 'website' => 'http://spam']);
$ok('honeypot blocks bots', (bool) $fs->getErrors() && !$fs->get('subscription'));

// Plan tiers follow the subscription.
$user = User::create(['name' => 'billing-test-' . random_int(1000, 9999), 'status' => 1]);
$user->save();
$tsub = $billing->subscribe($trialPlan, 'trial@example-x.org', ['account' => $user])['subscription'];
$tsub = $reload($tsub);
$user = User::load($user->id());
$ok('trial: status trial, no invoice yet, paid through +14 days', $tsub->get('field_sub_status')->value === 'trial' && !$q('gs_invoice')->condition('field_subscription', $tsub->id())->execute()
  && abs(Billing::ts($tsub->get('field_period_end')->value) - ($t0 + 14 * 86400)) < 120);
$ok('trial unlocks the plan tier on the linked account', (int) $user->get('field_plan_tier')->target_id === $tier('partner'));

// Renewal after the trial: test gateway charges the yearly price.
$r = $billing->renew($t0 + 15 * 86400);
$tsub = $reload($tsub);
$ok('renewal charged the trial (renewed >= 1)', $r['renewed'] >= 1, json_encode($r));
$ok('after the trial: active, paid through about a year after the trial', $tsub->get('field_sub_status')->value === 'active'
  && Billing::ts($tsub->get('field_period_end')->value) > $t0 + 370 * 86400);

// Cancel link.
$token = Billing::cancelToken((int) $tsub->id(), 'trial@example-x.org');
$switcher->switchTo(new AnonymousUserSession());
[$c] = $get('/billing/cancel/' . $tsub->id() . '/' . str_repeat('0', 32));
$ok('cancel link with a wrong token is 404', $c === 404, (string) $c);
[$c, $html] = $get('/billing/cancel/' . $tsub->id() . '/' . $token);
$ok('cancel link opens a confirm page (no change on GET)', $c === 200 && str_contains($html, 'Cancel my subscription') && !$reload($tsub)->get('field_cancel_at_period_end')->value, (string) $c);
$switcher->switchBack();
$fs = new FormState();
$fs->setValues([]);
$fs->setProgrammed();
$fs->addBuildInfo('args', [(int) $tsub->id(), $token]);
\Drupal::formBuilder()->submitForm(\Drupal\gs_billing\Form\CancelForm::class, $fs);
$tsub = $reload($tsub);
$ok('confirming cancels at period end; access continues', $tsub->get('field_cancel_at_period_end')->value && $tsub->get('field_sub_status')->value === 'active');
$billing->renew(Billing::ts($tsub->get('field_period_end')->value) + 60);
$tsub = $reload($tsub);
$user = User::load($user->id());
$ok('at period end it is canceled without another invoice', $tsub->get('field_sub_status')->value === 'canceled' && (int) $q('gs_invoice')->condition('field_subscription', $tsub->id())->count()->execute() === 1);
$ok('ended subscription returns the account to Free', (int) $user->get('field_plan_tier')->target_id === $tier('free'));

// Manual payments.
$config->set('gateway', 'manual')->save();
$r = $billing->subscribe($member, 'manual@example-x.org');
$msub = $r['subscription'];
$ok('manual: result pending, invoice open, no payment yet', $r['result'] === 'pending' && $r['invoice']->get('field_invoice_status')->value === 'open'
  && !$q('gs_payment')->condition('field_invoice', $r['invoice']->id())->execute());
$mk(['type' => 'gs_payment', 'title' => 'Bank transfer', 'field_invoice' => $r['invoice'], 'field_amount_cents' => 900, 'field_gateway' => 'manual',
  'field_payment_status' => 'completed', 'field_gateway_ref' => 'BANK-123', 'field_occurred_on' => Billing::iso($t0)]);
$msub = $reload($msub);
$ok('recording a manual payment marks the invoice paid and activates', $reload($r['invoice'])->get('field_invoice_status')->value === 'paid' && $msub->get('field_sub_status')->value === 'active');
$r2 = $billing->renew(Billing::ts($msub->get('field_period_end')->value) + 60);
$msub = $reload($msub);
$ok('manual renewal: new open invoice, payment due', $r2['pending'] >= 1 && $msub->get('field_sub_status')->value === 'past_due', json_encode($r2));
$billing->renew(Billing::ts($msub->get('field_period_end')->value) + 15 * 86400);
$msub = $reload($msub);
$openLeft = (int) $q('gs_invoice')->condition('field_subscription', $msub->id())->condition('field_invoice_status', 'open')->count()->execute();
$ok('unpaid past the 14-day grace: expired, open invoice voided', $msub->get('field_sub_status')->value === 'expired' && $openLeft === 0 && !$msub->get('field_ended_on')->isEmpty());
$config->set('gateway', 'test')->save();

// Free plan.
$r = $billing->subscribe($freePlan, 'free@example-x.org');
$ok('free plan: active at once, 0 invoice paid without a payment', $r['result'] === 'active' && $reload($r['subscription'])->get('field_sub_status')->value === 'active'
  && (int) $r['invoice']->get('field_amount_cents')->value === 0 && !$q('gs_payment')->condition('field_invoice', $r['invoice']->id())->execute());

// Revenue.
$rep = $billing->report($t0);
$ok('MRR = 720 (coupon) + 720 (second, coupon) + 0 (free)', $rep['mrr'] === 1440, (string) $rep['mrr']);
// The declined sign-up expired once the renewal run passed its 14-day grace.
$ok('report counts canceled and expired (declined sign-up and unpaid manual)', $rep['counts']['canceled'] >= 1 && $rep['counts']['expired'] >= 2, json_encode($rep['counts']));
$ok('paid in the last 30 days includes test and manual payments', $rep['paid_30_cents'] >= 720 + 720 + 900, (string) $rep['paid_30_cents']);

// Privacy.
$switcher->switchTo(new AnonymousUserSession());
[$c] = $get('/node/' . $sub->id());
$ok('subscription page denied to visitors', $c === 403, (string) $c);
[$c] = $get('/node/' . $coupon->id());
$ok('coupon page denied to visitors', $c === 403, (string) $c);
foreach (['subscription', 'invoice', 'payment', 'coupon', 'plan', 'node/gs_subscription'] as $p) {
  [$c] = $get("/jsonapi/$p");
  $ok("/jsonapi/$p is not exposed", $c === 404, (string) $c);
}
foreach (['/admin/reports/gs-revenue', '/admin/config/services/gs-billing', '/admin/content/subscriptions'] as $p) {
  [$c] = $get($p);
  $ok("$p not public", $c === 403, (string) $c);
}
$switcher->switchBack();
$mgr = User::create(['name' => 'billing-mgr-' . random_int(1000, 9999), 'status' => 1, 'roles' => ['gs_billing_manager']]);
$mgr->save();
$switcher->switchTo($mgr);
$ok('billing managers see subscriptions', $sub->access('view') && $sub->access('update'));
[$c] = $get('/admin/reports/gs-revenue');
$ok('billing managers open the revenue report', $c === 200, (string) $c);
$switcher->switchBack();
$crmOnly = User::create(['name' => 'crm-only-' . random_int(1000, 9999), 'status' => 1, 'roles' => ['gs_marketer']]);
$crmOnly->save();
$switcher->switchTo($crmOnly);
$ok('marketers cannot see billing', !$sub->access('view'));
$switcher->switchBack();

// Export.
$files = \Drupal::service('gs_core.app_exporter')->build();
$blob = json_encode($files);
$ok('nothing from billing reaches the app export', !str_contains($blob, 'robin@acme-utility.com') && !str_contains($blob, 'storm20') && !str_contains($blob, 'BANK-123'));

// Retention.
$old = $mk(['type' => 'gs_payment', 'title' => 'Old', 'field_invoice' => $inv, 'field_amount_cents' => 1, 'field_gateway' => 'test',
  'field_payment_status' => 'failed', 'field_occurred_on' => Billing::iso($t0 - 8 * 366 * 86400)]);
$res = $billing->purge($t0);
$ok('billing records older than 7 years are deleted; recent ones kept', $nodes->load($old->id()) === NULL && $nodes->load($pay->id()) !== NULL, json_encode($res));
$ok('a failed payment on a paid invoice does not touch the subscription', $reload($sub)->get('field_sub_status')->value === 'active');


// Stripe test/sandbox gateway (stubbed HTTP; no real keys, no real charges).
$disabled = new StripeGateway('', '');
$ok('Stripe without a key is disabled', !$disabled->isConfigured() && $disabled->modeLabel() === 'disabled');
$ok('Stripe charge() never takes a card; it leaves the invoice pending', $disabled->charge(900, 'a@b.c', 'inv-1') === ['status' => 'pending', 'ref' => 'stripe-pending-inv-1']);
$ok('Checkout without a key returns not_configured', ($disabled->createCheckoutSession([
  'amount_cents' => 900, 'interval' => 'month', 'email' => 'a@b.c', 'plan_name' => 'X',
  'success_url' => 'https://example.test/ok', 'cancel_url' => 'https://example.test/no', 'reference' => 'sub-1',
])['error'] ?? '') === 'not_configured');
$live = new StripeGateway('sk_live_this_must_never_be_used_here', 'whsec_abcdefghijklmnopqrstuv');
$gwMode = new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456');
$ok('A test key expects test-mode webhook events', $gwMode->eventModeMatches(['livemode' => FALSE]) && !$gwMode->eventModeMatches(['livemode' => TRUE]) && !$gwMode->eventModeMatches([]));
$ok('A live key expects live-mode webhook events', $live->expectsLiveMode() && $live->eventModeMatches(['livemode' => TRUE]) && !$live->eventModeMatches(['livemode' => FALSE]));
$ok('Live Stripe keys are blocked', $live->blockedLiveKey() && !$live->isConfigured() && ($live->createCheckoutSession([
  'amount_cents' => 900, 'interval' => 'month', 'email' => 'a@b.c', 'plan_name' => 'X',
  'success_url' => 'https://example.test/ok', 'cancel_url' => 'https://example.test/no', 'reference' => 'sub-1',
])['error'] ?? '') === 'live_key_blocked');

$calls = [];
$transport = static function (string $method, string $path, array $fields) use (&$calls): array {
  $calls[] = [$method, $path, $fields];
  if ($path === '/checkout/sessions') {
    return ['id' => 'cs_test_abc', 'url' => 'https://checkout.stripe.com/c/pay/cs_test_abc'];
  }
  if ($path === '/billing_portal/sessions') {
    return ['id' => 'bps_test_abc', 'url' => 'https://billing.stripe.com/p/session/test_abc'];
  }
  if ($path === '/charges/ch_donate_late') {
    return ['id' => 'ch_donate_late', 'payment_intent' => 'pi_donate_late', 'metadata' => ['checkout_session' => 'cs_donate_late']];
  }
  if ($path === '/charges/ch_refund_only') {
    return ['id' => 'ch_refund_only', 'payment_intent' => 'pi_refund_only', 'invoice' => 'in_refund_only', 'metadata' => ['subscription_nid' => '']];
  }
  if ($path === '/charges/ch_early_refund') {
    return ['id' => 'ch_early_refund', 'payment_intent' => 'pi_early_refund', 'metadata' => ['checkout_session' => 'cs_early_refund']];
  }
  if ($path === '/payment_intents/pi_refund_only' || $path === '/payment_intents/pi_early_refund' || $path === '/payment_intents/pi_donate_late') {
    return ['id' => substr($path, strlen('/payment_intents/')), 'metadata' => []];
  }
  if ($path === '/checkout/sessions/cs_early_refund') {
    return ['id' => 'cs_early_refund', 'payment_intent' => 'pi_early_refund'];
  }
  if ($path === '/charges/ch_no_intent') {
    return ['id' => 'ch_no_intent', 'payment_intent' => 'pi_no_intent', 'metadata' => []];
  }
  if ($path === '/payment_intents/pi_no_intent') {
    return ['id' => 'pi_no_intent', 'metadata' => []];
  }
  if ($path === '/checkout/sessions/cs_no_intent') {
    return ['id' => 'cs_no_intent', 'payment_intent' => 'pi_no_intent', 'latest_charge' => 'ch_no_intent'];
  }
  if ($path === '/charges/ch_scan_only') {
    return ['id' => 'ch_scan_only', 'payment_intent' => 'pi_scan_only', 'metadata' => []];
  }
  if ($path === '/payment_intents/pi_scan_only') {
    return ['id' => 'pi_scan_only', 'metadata' => []];
  }
  if ($path === '/checkout/sessions/cs_scan_only') {
    return ['id' => 'cs_scan_only', 'payment_intent' => 'pi_scan_only', 'latest_charge' => 'ch_scan_only'];
  }
  if ($method === 'DELETE' && str_starts_with($path, '/subscriptions/sub_')) {
    return ['id' => substr($path, strlen('/subscriptions/')), 'status' => 'canceled'];
  }
  if ($path === '/charges/ch_partial_keep') {
    return ['id' => 'ch_partial_keep', 'payment_intent' => 'pi_partial_keep', 'amount' => 700, 'amount_refunded' => 100, 'refunded' => FALSE, 'metadata' => []];
  }
  return ['_error' => 'unexpected ' . $path];
};
$gw = new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456', NULL, $transport);
$ok('A test secret key configures the gateway', $gw->isConfigured() && $gw->modeLabel() === 'test' && $gw->hasWebhookSecret());
$session = $gw->createCheckoutSession([
  'amount_cents' => 700, 'interval' => 'month', 'email' => 'stripe@example-x.org', 'plan_name' => 'Supporter (test)',
  'success_url' => 'https://example.test/ok?session_id={CHECKOUT_SESSION_ID}', 'cancel_url' => 'https://example.test/no',
  'reference' => 'sub-42', 'trial_days' => 0, 'metadata' => ['subscription_nid' => '42'],
]);
$ok('Stubbed Checkout returns a test session URL', ($session['url'] ?? '') === 'https://checkout.stripe.com/c/pay/cs_test_abc' && ($session['id'] ?? '') === 'cs_test_abc');
$ok('Checkout session is a subscription with test metadata', ($calls[0][2]['mode'] ?? '') === 'subscription' && ($calls[0][2]['metadata']['gs_test'] ?? '') === '1');
$ok('Checkout copies Drupal metadata onto the Stripe subscription', ($calls[0][2]['subscription_data']['metadata']['subscription_nid'] ?? '') === '42');
$portal = $gw->createPortalSession('cus_test_1', 'https://example.test/pricing');
$ok('Stubbed customer portal returns a test URL', ($portal['url'] ?? '') === 'https://billing.stripe.com/p/session/test_abc');

$payload = json_encode([
  'id' => 'evt_test_1',
  'type' => 'checkout.session.completed',
  'livemode' => FALSE,
  'data' => ['object' => ['id' => 'cs_test_abc', 'customer' => 'cus_1', 'subscription' => 'sub_1', 'client_reference_id' => 'sub-99']],
], JSON_THROW_ON_ERROR);
$ts = $t0;
$ok('A valid Stripe-Signature is accepted', $gw->constructEvent($payload, $gw->sign($payload, $ts), $ts)['type'] === 'checkout.session.completed');
try {
  $gw->constructEvent($payload, 't=' . $ts . ',v1=' . str_repeat('0', 64), $ts);
  $sigFail = FALSE;
} catch (\RuntimeException $e) {
  $sigFail = $e->getMessage() === 'signature';
}
$ok('A bad Stripe-Signature is refused', $sigFail);
try {
  $gw->constructEvent($payload, $gw->sign($payload, $ts - 400), $ts);
  $tsFail = FALSE;
} catch (\RuntimeException $e) {
  $tsFail = $e->getMessage() === 'timestamp';
}
$ok('An expired Stripe-Signature is refused', $tsFail);

$config->set('gateway', 'stripe')->save();
$billing->setStripeGateway($gw);
$r = $billing->subscribe($member, 'stripe@example-x.org');
$ok('Stripe sign-up leaves the first invoice pending (Checkout, not a card charge)', $r['result'] === 'pending' && $r['invoice']->get('field_invoice_status')->value === 'open');
$success = 'https://example.test/billing/stripe/success?session_id={CHECKOUT_SESSION_ID}';
$co = $billing->startStripeCheckout($r['subscription'], $success, 'https://example.test/canceled');
$ok('startStripeCheckout stores the test session on the subscription', ($co['id'] ?? '') === 'cs_test_abc' && str_contains((string) $reload($r['subscription'])->get('field_gateway_ref')->value, 'cs_test_abc'));

$event = [
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_test_abc',
    'customer' => 'cus_test_1',
    'subscription' => 'sub_test_1',
    'client_reference_id' => 'sub-' . $r['subscription']->id(),
    'metadata' => ['subscription_nid' => (string) $r['subscription']->id()],
  ]],
];
$early = $billing->subscribe($member, 'early-invoice@example-x.org');
$billing->startStripeCheckout($early['subscription'], $success, 'https://example.test/canceled');
$earlyInvoice = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_early_1',
    'amount_paid' => 700,
    'parent' => ['subscription_details' => ['metadata' => ['gs_bind' => \Drupal::keyValue('gs_billing_checkout_sessions')->get($early['subscription']->id() . ':cs_test_abc')['bind'], 'subscription_nid' => (string) $early['subscription']->id()], 'subscription' => 'sub_early_1']],
  ]],
];
$ok('invoice.paid before checkout.session.completed still records the payment from parent metadata', $billing->handleStripeEvent($earlyInvoice, $t0) === 'paid');
$ok('early invoice.paid is idempotent', $billing->handleStripeEvent($earlyInvoice, $t0) === 'duplicate');
$earlyCheckout = [
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_test_abc',
    'customer' => 'cus_early_1',
    'subscription' => 'sub_early_1',
    'metadata' => ['subscription_nid' => (string) $early['subscription']->id()],
  ]],
];
$ok('checkout.session.completed after an early invoice still links the subscription', $billing->handleStripeEvent($earlyCheckout, $t0) === 'completed');

$pending = $billing->subscribe($member, 'pending-invoice@example-x.org');
$billing->startStripeCheckout($pending['subscription'], $success, 'https://example.test/canceled');
$orphan = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_pending_1',
    'amount_paid' => 700,
    'subscription' => 'sub_pending_1',
    'customer' => 'cus_pending_1',
  ]],
];
$ok('invoice.paid with no metadata is stored until Checkout links the subscription', $billing->handleStripeEvent($orphan, $t0) === 'pending_link');
$pendingCheckout = [
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_test_abc',
    'customer' => 'cus_pending_1',
    'subscription' => 'sub_pending_1',
    'metadata' => ['subscription_nid' => (string) $pending['subscription']->id()],
  ]],
];
$ok('stored invoice.paid is replayed after checkout.session.completed', $billing->handleStripeEvent($pendingCheckout, $t0) === 'completed' && (int) $q('gs_payment')->condition('field_gateway_ref', 'in_pending_1')->count()->execute() === 1);

$trialPlan = $billing->plan('supporter-monthly');
$trial = $billing->subscribe($trialPlan, 'trial-checkout@example-x.org');
$billing->startStripeCheckout($trial['subscription'], $success, 'https://example.test/canceled');
$trialEnd = $t0 + 14 * 86400;
$trialInvoice = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_trial_0',
    'object' => 'invoice',
    'amount_paid' => 0,
    'amount_due' => 0,
    'billing_reason' => 'subscription_create',
    'period_start' => $t0,
    'period_end' => $trialEnd,
    'lines' => ['data' => [['amount' => 0, 'period' => ['start' => $t0, 'end' => $trialEnd]]]],
    'parent' => ['subscription_details' => [
      'subscription' => 'sub_trial_1',
      'metadata' => ['gs_bind' => \Drupal::keyValue('gs_billing_checkout_sessions')->get($trial['subscription']->id() . ':cs_test_abc')['bind'], 'subscription_nid' => (string) $trial['subscription']->id(), 'plan' => 'supporter-monthly'],
    ]],
  ]],
];
$ok('a $0 trial invoice.paid keeps the subscription in trial', $billing->handleStripeEvent($trialInvoice, $t0) === 'trial' && $reload($trial['subscription'])->get('field_sub_status')->value === 'trial');
$ok('a $0 trial invoice records no 700-cent revenue', (int) $q('gs_payment')->condition('field_gateway_ref', 'in_trial_0')->count()->execute() === 1 && (int) $nodes->load((int) reset($q('gs_payment')->condition('field_gateway_ref', 'in_trial_0')->execute()))->get('field_amount_cents')->value === 0);
$ok('a $0 trial invoice uses the Stripe trial end, not one extra month', substr((string) $reload($trial['subscription'])->get('field_period_end')->value, 0, 10) === gmdate('Y-m-d', $trialEnd));
$ok('a $0 trial invoice.paid is idempotent', $billing->handleStripeEvent($trialInvoice, $t0) === 'duplicate' && $reload($trial['subscription'])->get('field_sub_status')->value === 'trial');
$collapsedTrial = $billing->subscribe($trialPlan, 'trial-collapsed@example-x.org');
$collapsedEnd = $t0 + 14 * 86400;
$collapsedInvoice = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_trial_collapsed',
    'created' => $t0,
    'amount_paid' => 0,
    'amount_due' => 0,
    'billing_reason' => 'subscription_create',
    'period_start' => $t0,
    'period_end' => $t0,
    'payment_intent' => 'pi_trial_collapsed',
    'lines' => ['data' => [['amount' => 0, 'period' => ['start' => $t0, 'end' => $collapsedEnd]]]],
    'parent' => ['subscription_details' => [
      'metadata' => ['subscription_nid' => (string) $collapsedTrial['subscription']->id()],
    ]],
  ]],
];
$ok('a collapsed $0 trial invoice uses the line-item trial end', $billing->handleStripeEvent($collapsedInvoice, $t0) === 'trial' && substr((string) $reload($collapsedTrial['subscription'])->get('field_trial_ends_on')->value, 0, 10) === gmdate('Y-m-d', $collapsedEnd));
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_donate_refund',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 2500,
    'payment_intent' => 'pi_donate_refund',
    'customer_email' => 'donor-refund@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$ok('donation charge.refunded matches payment_intent and marks the donation refunded', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_donate_refund', 'payment_intent' => 'pi_donate_refund', 'refunded' => TRUE]],
], $t0) === 'donation_refunded');
$refundPay = $q('gs_payment')->condition('field_gateway_ref', 'in_trial_collapsed')->range(0, 1)->execute();
$ok('subscription charge.refunded marks the matched payment refunded', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_trial_collapsed', 'payment_intent' => 'pi_trial_collapsed', 'refunded' => TRUE]],
], $t0) === 'refunded' && $refundPay && $nodes->load((int) reset($refundPay))->get('field_payment_status')->value === 'refunded');
$nested = $billing->subscribe($trialPlan, 'nested-refund@example-x.org');
$other = $billing->subscribe($trialPlan, 'nested-refund@example-x.org');
$nestedInvoice = [
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_nested_pay',
    'created' => $t0,
    'amount_paid' => 700,
    'amount_due' => 700,
    'payments' => ['data' => [['payment' => ['payment_intent' => 'pi_nested_pay']]]],
    'parent' => ['subscription_details' => [
      'metadata' => ['subscription_nid' => (string) $nested['subscription']->id()],
    ]],
  ]],
];
$ok('invoice.paid records a nested payment intent', $billing->handleStripeEvent($nestedInvoice, $t0) === 'paid');
$nestedPay = $q('gs_payment')->condition('field_gateway_ref', 'in_nested_pay')->range(0, 1)->execute();
$ok('refund by charge id matches the nested invoice payment and leaves the other subscription', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_nested_pay', 'payment_intent' => 'pi_nested_pay', 'refunded' => TRUE]],
], $t0) === 'refunded'
  && $nestedPay && $nodes->load((int) reset($nestedPay))->get('field_payment_status')->value === 'refunded'
  && $reload($nested['subscription'])->get('field_sub_status')->value === 'canceled'
  && $reload($other['subscription'])->get('field_sub_status')->value !== 'canceled');
$nestedInvoiceNode = $nestedPay ? $nodes->load((int) reset($nestedPay))->get('field_invoice')->entity : NULL;
$ok('a full refund records the refund on the Drupal invoice', $nestedInvoiceNode && $reload($nestedInvoiceNode)->get('field_invoice_status')->value === 'refunded');

$full = $billing->subscribe($member, 'full-refund-stripe@example-x.org');
$full['subscription']->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_full|sub_full_refund|cs_full')->set('field_sub_status', 'active')->save();
$billing->handleStripeEvent([
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_full_refund',
    'amount_paid' => 900,
    'payment_intent' => 'pi_full_refund',
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $full['subscription']->id()]]],
  ]],
], $t0);
$callsBefore = count($calls);
$ok('a full refund cancels the Stripe subscription', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_full_refund', 'payment_intent' => 'pi_full_refund', 'refunded' => TRUE, 'amount' => 900, 'amount_refunded' => 900]],
], $t0) === 'refunded'
  && $reload($full['subscription'])->get('field_sub_status')->value === 'canceled'
  && (bool) array_filter(array_slice($calls, $callsBefore), static fn ($c) => ($c[0] ?? '') === 'DELETE' && ($c[1] ?? '') === '/subscriptions/sub_full_refund'));
$callsBefore = count($calls);
$ok('a second full refund cancels Stripe again without reactivating', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_full_refund', 'payment_intent' => 'pi_full_refund', 'refunded' => TRUE]],
], $t0) === 'already_refunded'
  && (bool) array_filter(array_slice($calls, $callsBefore), static fn ($c) => ($c[0] ?? '') === 'DELETE' && ($c[1] ?? '') === '/subscriptions/sub_full_refund')
  && $reload($full['subscription'])->get('field_sub_status')->value === 'canceled');
$ok('customer.subscription.deleted after a refund leaves the subscription canceled', $billing->handleStripeEvent([
  'type' => 'customer.subscription.deleted',
  'data' => ['object' => ['id' => 'sub_full_refund', 'customer' => 'cus_full', 'metadata' => ['subscription_nid' => (string) $full['subscription']->id()]]],
], $t0) === 'canceled' && $reload($full['subscription'])->get('field_sub_status')->value === 'canceled');
$ok('a later invoice.paid does not reactivate a refunded subscription', $billing->handleStripeEvent([
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_full_refund_later',
    'amount_paid' => 900,
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $full['subscription']->id()]]],
  ]],
], $t0) === 'canceled' && $reload($full['subscription'])->get('field_sub_status')->value === 'canceled');
$ok('a later subscription update does not reactivate a refunded subscription', $billing->handleStripeEvent([
  'type' => 'customer.subscription.updated',
  'data' => ['object' => ['id' => 'sub_full_refund', 'status' => 'trialing', 'trial_end' => $t0 + 86400, 'metadata' => ['subscription_nid' => (string) $full['subscription']->id()]]],
], $t0) === 'canceled' && $reload($full['subscription'])->get('field_sub_status')->value === 'canceled');

$partial = $billing->subscribe($member, 'partial-refund@example-x.org');
$partial['subscription']->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_partial|sub_partial_keep|cs_partial')->set('field_sub_status', 'active')->save();
$billing->handleStripeEvent([
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_partial_keep',
    'amount_paid' => 700,
    'payment_intent' => 'pi_partial_keep',
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $partial['subscription']->id()]]],
  ]],
], $t0);
$partialPay = $q('gs_payment')->condition('field_gateway_ref', 'in_partial_keep')->range(0, 1)->execute();
$partialInvoice = $partialPay ? $nodes->load((int) reset($partialPay))->get('field_invoice')->entity : NULL;
$callsBefore = count($calls);
$billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_partial_keep', 'payment_intent' => 'pi_partial_keep', 'refunded' => FALSE, 'amount' => 700, 'amount_refunded' => 100]],
], $t0);
$ok('a partial refund does not cancel the subscription in Stripe', !(bool) array_filter(array_slice($calls, $callsBefore), static fn ($c) => ($c[0] ?? '') === 'DELETE'));
$ok('a partial refund does not mark the invoice fully refunded', $partialInvoice && $reload($partialInvoice)->get('field_invoice_status')->value !== 'refunded');
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_donate_late',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 1500,
    'customer_email' => 'late-donor@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$billing->handleStripeEvent([
  'type' => 'charge.succeeded',
  'data' => ['object' => [
    'id' => 'ch_donate_late',
    'payment_intent' => 'pi_donate_late',
    'receipt_email' => 'late-donor@example-x.org',
    'metadata' => ['checkout_session' => 'cs_donate_late'],
  ]],
], $t0);
$ok('donation refund matches a charge attached after checkout', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_donate_late', 'refunded' => TRUE]],
], $t0) === 'donation_refunded');
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_same_email_a',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 1100,
    'payment_intent' => 'pi_same_email_a',
    'customer_email' => 'same-donor@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_same_email_b',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 1200,
    'payment_intent' => 'pi_same_email_b',
    'customer_email' => 'same-donor@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$billing->handleStripeEvent([
  'type' => 'charge.succeeded',
  'data' => ['object' => [
    'id' => 'ch_unrelated',
    'payment_intent' => 'pi_unrelated',
    'receipt_email' => 'same-donor@example-x.org',
  ]],
], $t0);
$billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_same_email_b', 'payment_intent' => 'pi_same_email_b', 'refunded' => TRUE]],
], $t0);
$donations = \Drupal::keyValue('gs_billing_donations');
$ok('refunding one donation leaves the other donation from the same email untouched', ($donations->get('cs_same_email_a')['status'] ?? '') !== 'refunded' && ($donations->get('cs_same_email_a')['payment_intent'] ?? '') === 'pi_same_email_a' && ($donations->get('cs_same_email_b')['status'] ?? '') === 'refunded');
$refundSub = $billing->subscribe($trialPlan, 'charge-only-refund@example-x.org');
$billing->handleStripeEvent([
  'type' => 'invoice.paid',
  'data' => ['object' => [
    'id' => 'in_refund_only',
    'amount_paid' => 700,
    'payment_intent' => 'pi_refund_only',
    'parent' => ['subscription_details' => ['metadata' => ['subscription_nid' => (string) $refundSub['subscription']->id()]]],
  ]],
], $t0);
$ok('charge-only refund retrieves the charge and cancels that subscription', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_refund_only', 'refunded' => TRUE]],
], $t0) === 'refunded' && $reload($refundSub['subscription'])->get('field_sub_status')->value === 'canceled');
foreach (['cs_early_refund', 'pi_early_refund', 'ch_early_refund', 'cs_no_intent', 'pi_no_intent', 'ch_no_intent', 'cs_scan_only', 'pi_scan_only', 'ch_scan_only'] as $stale) {
  \Drupal::keyValue('gs_billing_donations')->delete($stale);
  \Drupal::keyValue('gs_billing_unmatched_refunds')->delete($stale);
}
$ok('refund before the donation is linked stays unmatched', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_early_refund', 'refunded' => TRUE]],
], $t0) === 'unknown');
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_early_refund',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 900,
    'customer_email' => 'early-refund@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$ok('stored refund applies when the donation checkout is recorded', ($donations->get('cs_early_refund')['status'] ?? '') === 'refunded');
$billing->handleStripeEvent([
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_no_intent',
    'mode' => 'payment',
    'payment_status' => 'paid',
    'amount_total' => 800,
    'customer_email' => 'no-intent@example-x.org',
    'metadata' => ['donation' => '1'],
  ]],
], $t0);
$ok('charge-only refund retrieves the checkout session when the donation had no payment intent', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_no_intent', 'refunded' => TRUE]],
], $t0) === 'donation_refunded' && ($donations->get('cs_no_intent')['status'] ?? '') === 'refunded' && ($donations->get('cs_same_email_a')['status'] ?? '') !== 'refunded');
$donations->set('cs_scan_only', ['session' => 'cs_scan_only', 'email' => 'scan-only@example-x.org', 'amount_cents' => 500]);
$ok('refund retrieves a stored checkout session that never received a payment intent', $billing->handleStripeEvent([
  'type' => 'charge.refunded',
  'data' => ['object' => ['id' => 'ch_scan_only', 'refunded' => TRUE]],
], $t0) === 'donation_refunded' && ($donations->get('cs_scan_only')['payment_intent'] ?? '') === 'pi_scan_only');
$trialCheckout = [
  'type' => 'checkout.session.completed',
  'data' => ['object' => [
    'id' => 'cs_test_abc',
    'amount_total' => 0,
    'customer' => 'cus_trial_1',
    'subscription' => 'sub_trial_1',
    'metadata' => ['subscription_nid' => (string) $trial['subscription']->id()],
  ]],
];
$ok('trial checkout.session.completed leaves the subscription in trial', $billing->handleStripeEvent($trialCheckout, $t0) === 'trial' && $reload($trial['subscription'])->get('field_sub_status')->value === 'trial');
$trialing = [
  'type' => 'customer.subscription.updated',
  'data' => ['object' => [
    'id' => 'sub_trial_1',
    'status' => 'trialing',
    'trial_end' => $trialEnd,
    'metadata' => ['subscription_nid' => (string) $trial['subscription']->id()],
  ]],
];
$ok('customer.subscription.updated trialing keeps trial and Stripe trial_end', $billing->handleStripeEvent($trialing, $t0) === 'trial' && $reload($trial['subscription'])->get('field_sub_status')->value === 'trial');

$ok('checkout.session.completed marks the test payment paid', $billing->handleStripeEvent($event, $t0) === 'completed');
$ssub = $reload($r['subscription']);
$ok('Webhook activates the subscription and stores cus_/sub_ refs', $ssub->get('field_sub_status')->value === 'active'
  && str_contains((string) $ssub->get('field_gateway_ref')->value, 'cus_test_1')
  && str_contains((string) $ssub->get('field_gateway_ref')->value, 'sub_test_1'));
$ok('Webhook is idempotent on the same Checkout session', $billing->handleStripeEvent($event, $t0) === 'completed' && (int) $q('gs_payment')->condition('field_gateway_ref', 'cs_test_abc')->count()->execute() === 1);

$failed = [
  'type' => 'invoice.payment_failed',
  'data' => ['object' => ['id' => 'in_fail_1', 'subscription' => 'sub_test_1', 'customer' => 'cus_test_1']],
];
$ok('invoice.payment_failed sets payment due', $billing->handleStripeEvent($failed, $t0) === 'past_due' && $reload($ssub)->get('field_sub_status')->value === 'past_due');
$updated = [
  'type' => 'customer.subscription.updated',
  'data' => ['object' => ['id' => 'sub_test_1', 'customer' => 'cus_test_1', 'cancel_at_period_end' => TRUE, 'status' => 'active']],
];
$ok('customer.subscription.updated honors cancel at period end', $billing->handleStripeEvent($updated, $t0) === 'cancel_at_period_end' && (int) $reload($ssub)->get('field_cancel_at_period_end')->value === 1);
$deleted = [
  'type' => 'customer.subscription.deleted',
  'data' => ['object' => ['id' => 'sub_test_1', 'customer' => 'cus_test_1']],
];
$ok('customer.subscription.deleted cancels the subscription', $billing->handleStripeEvent($deleted, $t0) === 'canceled' && $reload($ssub)->get('field_sub_status')->value === 'canceled');

$route = \Drupal::service('router.route_provider')->getRouteByName('gs_billing.stripe_webhook');
$ok('Webhook route is POST-only at /billing/stripe/webhook', $route->getPath() === '/billing/stripe/webhook' && $route->getMethods() === ['POST']);
$ctl = StripeController::create(\Drupal::getContainer());
$badReq = Request::create('/billing/stripe/webhook', 'POST', [], [], [], [], $payload);
$badReq->headers->set('Stripe-Signature', 't=' . $ts . ',v1=deadbeef');
$res = $ctl->webhook($badReq);
$ok('Webhook HTTP with a bad signature is 400', $res->getStatusCode() === 400, (string) $res->getStatusCode());
$goodReq = Request::create('/billing/stripe/webhook', 'POST', [], [], [], [], $payload);
$goodReq->headers->set('Stripe-Signature', $gw->sign($payload, $ts));
$res = $ctl->webhook($goodReq);
$ok('Webhook HTTP with a valid signature is 200 (unknown sub is acknowledged)', $res->getStatusCode() === 200 && str_contains((string) $res->getContent(), 'received'), (string) $res->getStatusCode() . ' ' . $res->getContent());
$livePayload = json_encode([
  'id' => 'evt_live_mismatch',
  'type' => 'customer.subscription.updated',
  'livemode' => TRUE,
  'data' => ['object' => ['id' => 'sub_test_1', 'status' => 'trialing', 'metadata' => ['subscription_nid' => (string) $r['subscription']->id()]]],
], JSON_THROW_ON_ERROR);
$beforeLive = $reload($r['subscription'])->get('field_sub_status')->value;
$liveReq = Request::create('/billing/stripe/webhook', 'POST', [], [], [], [], $livePayload);
$liveReq->headers->set('Stripe-Signature', $gw->sign($livePayload, $ts));
$liveRes = $ctl->webhook($liveReq);
$ok('a signed live-mode event is rejected on a test key and changes nothing', $liveRes->getStatusCode() === 400 && str_contains((string) $liveRes->getContent(), 'livemode') && $reload($r['subscription'])->get('field_sub_status')->value === $beforeLive, (string) $liveRes->getStatusCode() . ' ' . $liveRes->getContent());

$switcher->switchTo($mgr);
[$c, $html] = $get('/admin/config/services/gs-billing');
$ok('Billing settings mention Stripe test keys and the webhook path', $c === 200 && str_contains($html, 'Stripe (test/sandbox') && str_contains($html, '/billing/stripe/webhook') && str_contains($html, 'STRIPE_SECRET_KEY'), (string) $c);
$switcher->switchBack();

$config->set('gateway', 'test')->save();

// Clean up. Keep the seeded test pricing plans so /pricing stays populated.
$all = [];
foreach (['gs_payment', 'gs_invoice', 'gs_subscription', 'gs_coupon', 'gs_touchpoint', 'gs_contact', 'gs_organization'] as $b) {
  $all = array_merge($all, array_values($q($b)->execute()));
}
$plan_ids = $q('gs_plan')->execute();
foreach ($plan_ids as $pid) {
  if (!in_array((string) $pid, array_map('strval', $seedIds), TRUE)) {
    $all[] = $pid;
  }
}
$nodes->delete($nodes->loadMultiple($all));
$user->delete();
$mgr->delete();
$crmOnly->delete();
echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails billing test(s) failed");
}
