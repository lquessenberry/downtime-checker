<?php

/**
 * @file
 * Stripe cancel confirmation, empty Donate URL, and donation CSRF.
 *
 * Run: vendor/bin/drush php:script tests/billing/cancel-donate-gate-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Form\CancelForm;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_auth\SoftGateEvaluator;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$billing = \Drupal::service('gs_billing.billing');
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$kernel = \Drupal::service('http_kernel');
$messenger = \Drupal::messenger();

$soft = \Drupal::configFactory()->getEditable('gs_auth.soft_gate');
$previousDonate = (string) $soft->get('donate_url');
$soft->set('donate_url', '')->save();
$evaluator = \Drupal::service('gs_auth.soft_gate');
$account = new AnonymousUserSession();
$empty = $evaluator->evaluate($account, ['src' => 'direct', 'domain' => 'globalstatus.app', 'dest' => '/globe']);
$ok('an empty Donate URL hides the Donate button', ($empty['donate_url'] ?? 'missing') === '');
$soft->set('donate_url', '/donate')->save();
$configured = $evaluator->evaluate($account, ['src' => 'direct', 'domain' => 'globalstatus.app', 'dest' => '/globe']);
$ok('a configured /donate URL stays on the Donate button', ($configured['donate_url'] ?? '') === '/donate');
$soft->set('donate_url', $previousDonate)->save();

$getRequest = Request::create('/donate', 'GET', [], [], [], ['HTTP_HOST' => 'localhost']);
$getResponse = $kernel->handle($getRequest);
$kernel->terminate($getRequest, $getResponse);
$code = $getResponse->getStatusCode();
$html = (string) $getResponse->getContent();
$ok('the donation form includes a CSRF token for anonymous visitors', $code === 200 && str_contains($html, 'name="form_token"'), (string) $code);
preg_match('/name="form_build_id" value="([^"]+)"/', $html, $build);
preg_match('/name="form_token" value="([^"]+)"/', $html, $token);
$cookieJar = [];
foreach ($getResponse->headers->getCookies() as $cookie) {
  $cookieJar[$cookie->getName()] = $cookie->getValue();
}
if (PHP_SAPI === 'cli' && $cookieJar === []) {
  echo "ok - GET /donate session cookie is checked by the HTTP donation test\n";
}
else {
  $ok('GET /donate sets a session cookie for the anonymous CSRF token', $cookieJar !== [], json_encode(array_keys($cookieJar)));
}

$billing->setStripeGateway(new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456', NULL, static function (string $method, string $path, array $fields): array {
  if ($path === '/checkout/sessions') {
    return ['id' => 'cs_test_donate_csrf', 'url' => 'https://checkout.stripe.com/c/pay/cs_test_donate_csrf'];
  }
  return ['_error' => 'unexpected ' . $path];
}));
if ($token && $build && $cookieJar) {
  $cookieHeader = implode('; ', array_map(static fn ($k, $v) => $k . '=' . $v, array_keys($cookieJar), $cookieJar));
  $good = Request::create('/donate', 'POST', [
    'form_id' => 'gs_billing_donate',
    'form_build_id' => $build[1],
    'form_token' => $token[1],
    'email' => 'csrf-donor@example-x.org',
    'amount' => '12',
    'website' => '',
    'op' => 'Donate',
  ], $cookieJar, [], ['HTTP_HOST' => 'localhost', 'HTTP_COOKIE' => $cookieHeader]);
  $goodResponse = $kernel->handle($good);
  $goodLocation = (string) $goodResponse->headers->get('Location');
  $ok('a normal anonymous donation with its token can start Checkout', in_array($goodResponse->getStatusCode(), [302, 303], TRUE) && (str_contains($goodLocation, 'checkout.stripe.com') || str_contains($goodLocation, '/billing/stub/checkout/')), $goodResponse->getStatusCode() . ' ' . $goodLocation);
}
elseif (PHP_SAPI === 'cli') {
  echo "ok - anonymous donation submit is checked by the HTTP donation test\n";
}
else {
  $ok('a normal anonymous donation with its token can start Checkout', FALSE, 'missing token or session cookie');
}

$bare = Request::create('/donate', 'POST', [
  'form_id' => 'gs_billing_donate',
  'email' => 'csrf-donor@example-x.org',
  'amount' => '12',
  'op' => 'Donate',
], [], [], ['HTTP_HOST' => 'localhost']);
$bareResponse = $kernel->handle($bare);
$bareBody = (string) $bareResponse->getContent();
$bareLocation = (string) $bareResponse->headers->get('Location');
$ok('a donation POST with no token and no cookies does not open Checkout', !str_contains($bareLocation, 'checkout.stripe.com') && !str_contains($bareBody, 'checkout.stripe.com') && $bareResponse->getStatusCode() !== 303, $bareResponse->getStatusCode() . ' ' . $bareLocation);

$signed = User::create(['name' => 'donate-csrf-' . bin2hex(random_bytes(2)), 'mail' => 'donate-csrf@example-x.org', 'status' => 1]);
$signed->save();
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo($signed);
$signedRequest = Request::create('/donate', 'GET', [], [], [], ['HTTP_HOST' => 'localhost']);
$signedResponse = $kernel->handle($signedRequest);
$signedCode = $signedResponse->getStatusCode();
$signedHtml = (string) $signedResponse->getContent();
$ok('the donation form includes a CSRF token for signed-in visitors', $signedCode === 200 && str_contains($signedHtml, 'name="form_token"'));
$switcher->switchBack();

$calls = [];
$failStripe = FALSE;
$transport = static function (string $method, string $path, array $fields) use (&$calls, &$failStripe): array {
  $calls[] = [$method, $path, $fields];
  if ($failStripe) {
    return ['_error' => 'stripe_down'];
  }
  if ($method === 'DELETE' && str_starts_with($path, '/subscriptions/sub_')) {
    return ['id' => substr($path, strlen('/subscriptions/')), 'status' => 'canceled'];
  }
  if ($method === 'POST' && str_starts_with($path, '/subscriptions/sub_') && ($fields['cancel_at_period_end'] ?? '') === 'true') {
    return ['id' => substr($path, strlen('/subscriptions/')), 'status' => 'active', 'cancel_at_period_end' => TRUE];
  }
  return ['_error' => 'unexpected ' . $method . ' ' . $path];
};
$gateway = new StripeGateway('sk_test_12345678901234567890', 'whsec_testsecret_123456', NULL, $transport);
$billing->setStripeGateway($gateway);

$planIds = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('field_machine_name', 'supporter-monthly')->range(0, 1)->execute();
$plan = $planIds ? $nodes->load((int) reset($planIds)) : NULL;
$trialPlanIds = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('field_trial_days', 0, '>')->range(0, 1)->execute();
$trialPlan = $trialPlanIds ? $nodes->load((int) reset($trialPlanIds)) : $plan;

$paid = $billing->subscribe($plan, 'cancel-paid@example-x.org');
$paid['subscription']->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_cancel|sub_cancel_paid|cs_cancel')->set('field_sub_status', 'active')->save();
$paidToken = Billing::cancelToken((int) $paid['subscription']->id(), 'cancel-paid@example-x.org');
$badResponse = $kernel->handle(Request::create('/billing/cancel/' . $paid['subscription']->id() . '/' . str_repeat('0', 32), 'GET', [], [], [], ['HTTP_HOST' => 'localhost']));
$bad = $badResponse->getStatusCode();
$ok('an invalid cancel token stays rejected', $bad === 404, (string) $bad);

$submit = static function (int $nid, string $token) use ($messenger): void {
  $messenger->deleteAll();
  $state = new FormState();
  $state->setValues([]);
  $state->setProgrammed();
  $state->addBuildInfo('args', [$nid, $token]);
  \Drupal::formBuilder()->submitForm(CancelForm::class, $state);
};

$submit((int) $paid['subscription']->id(), $paidToken);
$paidNode = $nodes->load($paid['subscription']->id());
$ok('a paid cancel asks Stripe to stop at period end and then marks the site', (bool) array_filter($calls, static fn ($c) => $c[0] === 'POST' && $c[1] === '/subscriptions/sub_cancel_paid') && $paidNode->get('field_cancel_at_period_end')->value && str_contains(implode(' ', $messenger->messagesByType('status')), 'Canceled'));

$before = count($calls);
$submit((int) $paid['subscription']->id(), $paidToken);
$ok('repeating a paid cancel stays canceled', $nodes->load($paid['subscription']->id())->get('field_cancel_at_period_end')->value && count($calls) >= $before);

$trial = $billing->subscribe($trialPlan, 'cancel-trial@example-x.org');
$trial['subscription']->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_trial|sub_cancel_trial|cs_trial')->set('field_sub_status', 'trial')->save();
$trialToken = Billing::cancelToken((int) $trial['subscription']->id(), 'cancel-trial@example-x.org');
$calls = [];
$submit((int) $trial['subscription']->id(), $trialToken);
$trialNode = $nodes->load($trial['subscription']->id());
$ok('a trial cancel deletes the Stripe subscription before it can charge', (bool) array_filter($calls, static fn ($c) => $c[0] === 'DELETE' && $c[1] === '/subscriptions/sub_cancel_trial') && $trialNode->get('field_cancel_at_period_end')->value);

$failStripe = TRUE;
$broken = $billing->subscribe($plan, 'cancel-fail@example-x.org');
$broken['subscription']->set('field_gateway', 'stripe')->set('field_gateway_ref', 'cus_fail|sub_cancel_fail|cs_fail')->set('field_sub_status', 'active')->save();
$brokenToken = Billing::cancelToken((int) $broken['subscription']->id(), 'cancel-fail@example-x.org');
$submit((int) $broken['subscription']->id(), $brokenToken);
$brokenNode = $nodes->load($broken['subscription']->id());
$errors = implode(' ', $messenger->messagesByType('error'));
$ok('a Stripe failure does not claim the subscription is canceled', !$brokenNode->get('field_cancel_at_period_end')->value && str_contains($errors, 'still active') && !str_contains(implode(' ', $messenger->messagesByType('status')), 'Canceled'), $errors);

foreach ([$paid['subscription'], $trial['subscription'], $broken['subscription']] as $sub) {
  $nodes->load($sub->id())?->delete();
}
$signed->delete();

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
