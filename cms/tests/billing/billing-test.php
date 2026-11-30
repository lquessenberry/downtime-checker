<?php

/**
 * @file
 * gs_billing: sign-up, coupons, test/manual payments, renewals, cancel, expiry,
 * plan tiers, revenue, privacy, retention.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/billing/billing-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_billing\Billing;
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

$ok('no billing records are seeded', (int) $q('gs_subscription')->count()->execute() === 0 && (int) $q('gs_plan')->count()->execute() === 0);
$ok('default payment method is test', $config->get('gateway') === 'test');

// Plans and a coupon.
$member = $mk(['type' => 'gs_plan', 'title' => 'Member', 'field_machine_name' => 'Member-Monthly', 'field_price_cents' => 900,
  'field_billing_interval' => 'month', 'field_min_tier' => $tier('member'), 'field_status' => 'active', 'field_features' => "All layers\nUnlimited simulator runs"]);
$ok('plan machine names are lowercased', $member->get('field_machine_name')->value === 'member-monthly');
$trialPlan = $mk(['type' => 'gs_plan', 'title' => 'Partner yearly', 'field_machine_name' => 'partner-yearly', 'field_price_cents' => 24000,
  'field_billing_interval' => 'year', 'field_trial_days' => 14, 'field_min_tier' => $tier('partner'), 'field_status' => 'active']);
$freePlan = $mk(['type' => 'gs_plan', 'title' => 'Free', 'field_machine_name' => 'free', 'field_price_cents' => 0,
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

// Clean up.
$all = [];
foreach (['gs_payment', 'gs_invoice', 'gs_subscription', 'gs_coupon', 'gs_plan', 'gs_touchpoint', 'gs_contact', 'gs_organization'] as $b) {
  $all = array_merge($all, array_values($q($b)->execute()));
}
$nodes->delete($nodes->loadMultiple($all));
$user->delete();
$mgr->delete();
$crmOnly->delete();
echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails billing test(s) failed");
}
